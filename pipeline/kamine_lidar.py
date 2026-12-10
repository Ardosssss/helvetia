#!/usr/bin/env python3
"""Kaminlage aus der Laser-Punktwolke swissSURFACE3D 2026 (swisstopo, COPC), mit Gegenprobe im 10-cm-Luftbild der Fokusflächen.

Quelle: swisstopo STAC, Collection ch.swisstopo.swisssurface3d, Items swisssurface3d_2026_<E>-<N> (.copc.laz, rund 19 Punkte/m²),
frei nutzbar mit Quellenangabe. Gelesen wird nur der Ausschnitt der Fokusfläche (COPC-Bereichsabfrage), Zwischenspeicher
data/beromuenster/lidar/<fokus>.npz.

Verfahren je Haus (Grundriss Feld 15 aus ort/beromuenster.json, Dachdreiecke aus r/*.b3z):
  1. Gebäudepunkte (Klassen 1, 6, 26) im Grundriss, 30 cm eingerückt; Höhe über der Dachfläche aus swissBUILDINGS3D,
     Höhenversatz je Dachebene aus dem Median der Punkte ausgeglichen.
  2. Erhebungen 0,4 bis 4,5 m: Punkte mit 60 cm Abstand zusammenfassen; mindestens 4 Punkte, höchstens 1,6 m gross.
  3. Gegenprobe mit der Umgebung 0,5 bis 2,6 m: bis drei Dachebenen (RANSAC, 12 cm Toleranz), mindestens 60 % der Umgebung
     muss auf diesen Ebenen liegen; Kaminkopf 0,6 bis 3,5 m über der nächsten Ebene (Grat und First fallen so heraus).
  4. Gegenprobe im Luftbild: Das 10-cm-Luftbild ist kein senkrechtes Bild; Dächer liegen darin um k · Höhe über Boden versetzt.
     k wird je 140-m-Feld aus dem Vergleich der Kanten von Höhenmodell und Luftbild bestimmt (Felder ohne klaren Gewinn:
     Median der übrigen Felder). An der versetzten Stelle muss
     ein heller Kopf (95%-Wert 45 über dem Umgebungsmedian), Kontrast (Streuung >= 30) und kein Grün (Pflanze) sein.
  Sichtprüfung (Fläcke, Chappelhof) und Trefferquote in ort/QUELLEN.md.

  cd pipeline && python3 kamine_lidar.py        alle Fokusflächen; danach beromuenster.py neu laufen lassen
  python3 kamine_lidar.py --nur-gemeinde        übrige Häuser der Gemeinde: Gegenprobe im SWISSIMAGE 10 cm (COG-Ausschnitte, neuestes Jahr),
                                                Neigung je Zelle 140 m, verlässlich bei deutlicher Spitze (guete >= 0,045, nicht am Suchrand),
                                                sonst Median der verlässlichen Zellen im Umkreis von 600 m
Ausgabe: data/beromuenster/kamine_lidar.json  {EGID: [[x, z, Höhe über Dach, Grösse, Punkte(, 'g')], ...]} in Spielkoordinaten;
'g' = ausserhalb der Fokusflächen (Sichtprüfung rund 70 % Kamine): nur Lage eines Kamins, den das GWR belegt
"""
import os, sys, json, math, zlib
import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial import cKDTree
from shapely.geometry import Polygon
from shapely import contains_xy
from pyproj import Transformer
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geo import wx, wz
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
CACHE = os.path.join(ROOT, 'data', 'beromuenster', 'lidar'); os.makedirs(CACHE, exist_ok=True)
STAC = 'https://data.geo.admin.ch/api/stac/v0.9/collections/ch.swisstopo.swisssurface3d/items'
Image.MAX_IMAGE_PIXELS = None
T4 = Transformer.from_crs(2056, 4326, always_xy=True); TW = Transformer.from_crs(4326, 2056, always_xy=True)
def game(E, N): lo, la = T4.transform(E, N); return wx(np.asarray(lo)), wz(np.asarray(la))
def lv(x, z): return TW.transform(8.225 + np.asarray(x) / 76300, 46.81 - np.asarray(z) / 111200)
HELL, STREU, GRUEN = 45, 30, 2                                                         # Schwellen der Luftbild-Gegenprobe
G_GEM = .4                                                                             # Raster der Neigungssuche ausserhalb der Fokusflächen (m)
rng = np.random.default_rng(1)

def lese_b3z(ix, iz):
    """Dachdreiecke der Spielgebäude: {p0: (V, T)} mit V in Spielkoordinaten (y = Höhe ü. M.)"""
    raw = zlib.decompress(open(os.path.join(ROOT, 'r', f'{ix}_{iz}.b3z'), 'rb').read()); h = np.frombuffer(raw, '<u4', 2); nC = int(h[1])
    dr = np.frombuffer(raw, '<u4', nC * 4, 8).reshape(nC, 4); U = np.frombuffer(raw, '<u2', offset=8 + nC * 16).astype(np.int64); out = {}
    for c in dr:
        p = int(c[2])
        for _ in range(int(c[1])):
            p0 = p; nV, nT, nE, nI = (int(U[p + k]) for k in range(2, 6))
            bx = (U[p + 6] + U[p + 7] * 65536 - 100000) / 10; bz = (U[p + 8] + U[p + 9] * 65536 - 100000) / 10; by = U[p + 10] / 10
            v0 = p + 12; V = np.array([(bx + U[v0 + i * 3] / 10 + ix * 8000, by + U[v0 + i * 3 + 1] / 10, bz + U[v0 + i * 3 + 2] / 10 + iz * 8000) for i in range(nV)])
            t0 = v0 + nV * 3; out[p0] = (V, U[t0:t0 + nT * 3].reshape(-1, 3)); p = t0 + nT * 3 + nE * 2 + nI * 2
    return out

def punkte(name, fo):
    f = os.path.join(CACHE, name + '.npz')
    if os.path.exists(f):
        d = np.load(f); return d['E'], d['N'], d['z'], d['c']
    import requests, laspy
    E0, N0 = lv(fo['x0'], fo['z1']); E1, N1 = lv(fo['x1'], fo['z0']); lo0, la0 = T4.transform(E0, N0); lo1, la1 = T4.transform(E1, N1)
    r = requests.get(STAC, params={'bbox': f'{lo0},{la0},{lo1},{la1}', 'limit': 100}, timeout=60).json(); X, Y, Z, C = [], [], [], []
    for it in r['features']:
        if '_2026_' not in it['id']: continue
        u = [a['href'] for a in it['assets'].values() if a['href'].endswith('.copc.laz')][0]
        with laspy.CopcReader.open(u) as rd:
            p = rd.query(laspy.copc.Bounds(mins=np.array([E0 - 5, N0 - 5]), maxs=np.array([E1 + 5, N1 + 5])))
            c = np.array(p.classification); k = c != 7                                     # ohne Rauschen
            X.append(np.array(p.x)[k]); Y.append(np.array(p.y)[k]); Z.append(np.array(p.z)[k].astype(np.float32)); C.append(c[k].astype(np.uint8))
    E, N, z, c = np.concatenate(X), np.concatenate(Y), np.concatenate(Z), np.concatenate(C)
    np.savez_compressed(f, E=E, N=N, z=z, c=c); return E, N, z, c

def dach(V, T, px, pz):
    """Dachhöhe und Dachebene (Index) je Punkt"""
    tri = V[T]; A = tri[:, 0][:, [0, 2]]; B = tri[:, 1][:, [0, 2]]; C = tri[:, 2][:, [0, 2]]
    d = (B[:, 1] - C[:, 1]) * (A[:, 0] - C[:, 0]) + (C[:, 0] - B[:, 0]) * (A[:, 1] - C[:, 1]); ok = np.abs(d) > 1e-6; d = np.where(ok, d, 1)
    y_ = np.full(len(px), np.nan); f_ = np.full(len(px), -1)
    for s in range(0, len(px), 3000):
        x = px[s:s + 3000, None]; z = pz[s:s + 3000, None]
        w0 = ((B[:, 1] - C[:, 1]) * (x - C[:, 0]) + (C[:, 0] - B[:, 0]) * (z - C[:, 1])) / d; w1 = ((C[:, 1] - A[:, 1]) * (x - C[:, 0]) + (A[:, 0] - C[:, 0]) * (z - C[:, 1])) / d; w2 = 1 - w0 - w1
        m = ok & (np.minimum(np.minimum(w0, w1), w2) >= -1e-3); y = np.where(m, w0 * tri[:, 0, 1] + w1 * tri[:, 1, 1] + w2 * tri[:, 2, 1], -1e9)
        k = y.argmax(1); v = y[np.arange(len(k)), k]; y_[s:s + 3000] = np.where(v > -1e8, v, np.nan); f_[s:s + 3000] = np.where(v > -1e8, k, -1)
    n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); n *= np.sign(n[:, 1:2] + 1e-12)
    _, eb = np.unique(np.round(np.c_[n * 20, (n * tri[:, 0]).sum(1) * 2]).astype(int), axis=0, return_inverse=True)
    return y_, np.where(f_ >= 0, eb.ravel()[np.maximum(f_, 0)], -1)

def ebenen(P, tol=.12, minin=10, maxn=3):
    """RANSAC: bis drei Ebenen z = a x + b y + c"""
    out = []; rest = np.arange(len(P))
    for _ in range(maxn):
        if len(rest) < minin: break
        best = None; Q = P[rest]
        for _ in range(150):
            i = rng.choice(len(Q), 3, replace=False)
            try: co = np.linalg.solve(np.c_[Q[i, :2], np.ones(3)], Q[i, 2])
            except np.linalg.LinAlgError: continue
            if math.hypot(co[0], co[1]) > 2.2: continue
            inl = np.abs(Q[:, 0] * co[0] + Q[:, 1] * co[1] + co[2] - Q[:, 2]) < tol
            if best is None or inl.sum() > best[1].sum(): best = (co, inl)
        if best is None or best[1].sum() < minin: break
        co, inl = best; co = np.linalg.lstsq(np.c_[Q[inl, :2], np.ones(inl.sum())], Q[inl, 2], rcond=None)[0]
        out.append((co, Q[inl])); rest = rest[~inl]
    return out

def erhebungen(V, T, F, gx, gz, z, cl):
    inner = F.buffer(-.3)
    if inner.is_empty: return []
    m = np.isin(cl, (1, 6, 26)) & contains_xy(inner, gx, gz)
    if m.sum() < 30: return []
    x, y, h = gx[m], gz[m], z[m]; r, eb = dach(V, T, x, y); ok = ~np.isnan(r); x, y, h, r, eb = x[ok], y[ok], h[ok], r[ok], eb[ok]
    if len(h) < 30: return []
    dz = h - r; corr = np.full(len(dz), np.median(dz))
    for e in np.unique(eb):
        s = eb == e
        if s.sum() >= 15: corr[s] = np.median(dz[s])
    dz = dz - corr; hoch = (dz > .4) & (dz < 4.5)
    if hoch.sum() < 3: return []
    P = np.c_[x[hoch], y[hoch]]; Pz = h[hoch]; par = np.arange(len(P))
    def f(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    for i, j in cKDTree(P).query_pairs(.6): par[f(i)] = f(j)
    lab = np.array([f(i) for i in range(len(P))]); ta = cKDTree(np.c_[x, y]); out = []
    for k in np.unique(lab):
        s = lab == k; Q = P[s]; n = int(s.sum())
        if n < 4: continue
        ext = float(max(np.ptp(Q[:, 0]), np.ptp(Q[:, 1])))
        if ext > 1.6: continue
        cx, cz = Q.mean(0)
        nb = np.array([i for i in ta.query_ball_point([cx, cz], 2.6) if math.hypot(x[i] - cx, y[i] - cz) > ext / 2 + .5])
        if len(nb) < 20: continue
        R = np.c_[x[nb], y[nb], h[nb]]; E = ebenen(R)
        if not E: continue
        inl = np.vstack([e[1] for e in E]); pid = np.concatenate([[j] * len(e[1]) for j, e in enumerate(E)])
        if len(inl) < .6 * len(R): continue
        _, nn = cKDTree(inl[:, :2]).query(Q); co = np.array([E[pid[j]][0] for j in nn])
        res = Pz[s] - (co[:, 0] * Q[:, 0] + co[:, 1] * Q[:, 1] + co[:, 2]); top = float(np.sort(res)[-2])
        if top < .6 or top > 3.5 or (res > .4).sum() < 4: continue
        out.append((float(cx), float(cz), top, ext, n))
    return out

def neigung(gx, gz, z, cl, a, ax0, az0, g=.2):
    """Versatz der Dächer im Luftbild je Meter Höhe über Boden (kx, kz), aus dem Kantenvergleich Höhenmodell/Luftbild"""
    nz, nx = a.shape
    def ras(sel):
        if not sel.any(): return None
        Zr = np.full((nz, nx), np.nan); ix = np.clip(((gx[sel] - ax0) / g).astype(int), 0, nx - 1); iz = np.clip(((gz[sel] - az0) / g).astype(int), 0, nz - 1); zz = z[sel]; o = np.argsort(zz); Zr[iz[o], ix[o]] = zz[o]
        idx = ndimage.distance_transform_edt(np.isnan(Zr), return_distances=False, return_indices=True); return Zr[tuple(idx)]
    Zs = ras(np.ones(len(z), bool)); Gs = ras(cl == 2)
    if Zs is None or Gs is None: return None
    Zs = ndimage.median_filter(Zs, 3); hr = np.clip(Zs - ndimage.uniform_filter(Gs, 15), 0, 40)
    eA = ndimage.gaussian_gradient_magnitude(a, 1.5); eZ = np.clip(ndimage.gaussian_gradient_magnitude(Zs, 1.5), 0, 5)
    eA = (eA - eA.mean()) / (eA.std() + 1e-9); eZ = (eZ - eZ.mean()) / (eZ.std() + 1e-9); yy, xx = np.mgrid[0:nz, 0:nx]
    def score(kx, kz):
        tx = np.clip(np.round(xx + kx * hr / g).astype(int), 0, nx - 1); tz = np.clip(np.round(yy + kz * hr / g).astype(int), 0, nz - 1)
        W = np.full((nz, nx), -1e9); np.maximum.at(W, (tz, tx), eZ); m = W > -1e8; return float((W[m] * eA[m]).mean())
    grob = [(score(kx, kz), kx, kz) for kx in np.arange(-.4, .41, .05) for kz in np.arange(-.4, .41, .05)]; b = max(grob, key=lambda t: t[0])
    b = max(((score(kx, kz), kx, kz) for kx in np.arange(b[1] - .04, b[1] + .041, .02) for kz in np.arange(b[2] - .04, b[2] + .041, .02)), key=lambda t: t[0])
    # gewinn: besser als ohne Versatz; guete: Spitze über dem Median aller Versätze (gilt auch, wenn der Versatz nahe null ist)
    return dict(kx=round(float(b[1]), 3), kz=round(float(b[2]), 3), gewinn=round(b[0] - score(0, 0), 4), guete=round(b[0] - float(np.median([t[0] for t in grob])), 4))

def flaeche(fo, H):
    name = fo['name']; im = Image.open(os.path.join(ROOT, 'z', f'f_{name}.jpg')); sx = im.size[0] / (fo['x1'] - fo['x0']); sz = im.size[1] / (fo['z1'] - fo['z0'])
    E, N, z, cl = punkte(name, fo); gx, gz = game(E, N); z = z.astype(float)
    A = np.asarray(im.convert('RGB')); W_ = fo['x1'] - fo['x0']; Lg = np.asarray(im.convert('L').resize((int(W_ / .2), int((fo['z1'] - fo['z0']) / .2))), float)
    K = {}; n = 3; w = W_ / n
    for i in range(n):
        for j in range(n):
            ax0 = fo['x0'] + i * w; az0 = fo['z0'] + j * w; s = (gx >= ax0) & (gx < ax0 + w) & (gz >= az0) & (gz < az0 + w)
            K[(i, j)] = neigung(gx[s], gz[s], z[s], cl[s], Lg[int(j * w / .2):int((j + 1) * w / .2), int(i * w / .2):int((i + 1) * w / .2)], ax0, az0)
    gut = [k for k in K.values() if k and k['gewinn'] >= .02]                            # Felder mit wenig Kanten (Wiese, Wald): Median der guten Felder
    if gut:
        med = dict(kx=float(np.median([k['kx'] for k in gut])), kz=float(np.median([k['kz'] for k in gut])), gewinn=0, ersatz=True)
        for k_ in K:
            if not K[k_] or K[k_]['gewinn'] < .02: K[k_] = med
    tg = cKDTree(np.c_[gx[cl == 2], gz[cl == 2]]); zg = z[cl == 2]; ta = cKDTree(np.c_[gx, gz])
    def versatz(x, y):
        i = ta.query_ball_point([x, y], .5) or [ta.query([x, y])[1]]; top = z[i].max(); j = tg.query_ball_point([x, y], 15); g0 = np.median(zg[j]) if j else top - 10
        k = K.get((min(n - 1, max(0, int((x - fo['x0']) // w))), min(n - 1, max(0, int((y - fo['z0']) // w)))))
        return (k['kx'] * (top - g0), k['kz'] * (top - g0)) if k else None
    def bild(cx, cz):
        def box(r): return A[max(0, int((cz - r - fo['z0']) * sz)):int((cz + r - fo['z0']) * sz), max(0, int((cx - r - fo['x0']) * sx)):int((cx + r - fo['x0']) * sx)].astype(float)
        a = box(.6); b = box(1.8)
        if a.size == 0 or b.size == 0: return None
        L = a.mean(2); return dict(streu=float(L.std()), hell=float(np.percentile(L, 95) - np.median(b.mean(2))), gruen=float((a[..., 1] - (a[..., 0] + a[..., 2]) / 2).mean()))
    reg = {}; alle = []
    for key, L in H['haeuser'].items():
        ix, iz = map(int, key.split('_'))
        for h in L:
            x = ix * 8000 + h[1] / 10; zz = iz * 8000 + h[2] / 10
            if not (fo['x0'] + 3 < x < fo['x1'] - 3 and fo['z0'] + 3 < zz < fo['z1'] - 3) or len(h) < 16 or not h[15]: continue
            if key not in reg: reg[key] = lese_b3z(ix, iz)
            if h[0] not in reg[key]: continue
            V, T = reg[key][h[0]]; rg = h[15][0]; F = Polygon([(ix * 8000 + (h[1] + rg[i]) / 10, iz * 8000 + (h[2] + rg[i + 2]) / 10) for i in range(0, len(rg), 3)])
            if not F.is_valid: F = F.buffer(0)
            try: ks = erhebungen(V, T, F, gx, gz, z, cl)
            except Exception as e: print('  Haus', h[3], e); continue
            for (ex, ez, top, ext, cnt) in ks:
                v = versatz(ex, ez); b = bild(ex + v[0], ez + v[1]) if v else None
                if b is None: continue
                ok = b['hell'] >= HELL and b['streu'] >= STREU and b['gruen'] <= GRUEN
                alle.append(dict(egid=h[3], x=round(ex, 2), z=round(ez, 2), ueber=round(top, 2), ext=round(ext, 2), n=cnt, dx=round(v[0], 2), dz=round(v[1], 2), ok=ok, **{k_: round(v_, 1) for k_, v_ in b.items()}))
    return K, alle

# ---------------------------------------------------------------- ganze Gemeinde: SWISSIMAGE 10 cm (COG) statt Fokusbild, Zellen 140 m
SWI = 'https://data.geo.admin.ch/api/stac/v0.9/collections/ch.swisstopo.swissimage-dop10/items'
_bild_url = {}; _copc = {}
def bild_url(e, n):
    """neuestes SWISSIMAGE-10-cm-Item der km-Kachel (COG)"""
    k = (e, n)
    if k not in _bild_url:
        import requests
        lo, la = T4.transform(e * 1000 + 500, n * 1000 + 500); r = requests.get(SWI, params={'bbox': f'{lo},{la},{lo},{la}', 'limit': 50}, timeout=60).json(); best = None
        for it in r.get('features', []):
            if not it['id'].endswith(f'_{e}-{n}'): continue
            for a in it['assets'].values():
                if a['href'].endswith('_0.1_2056.tif') and (best is None or it['id'] > best[0]): best = (it['id'], a['href'])
        _bild_url[k] = best[1] if best else None
    return _bild_url[k]
def bild_lv(E0, N0, E1, N1):
    """RGB-Ausschnitt 10 cm (Zeilen von Norden), aus allen berührten km-Kacheln"""
    import rasterio
    from rasterio.windows import from_bounds
    nx, ny = int(round((E1 - E0) / .1)), int(round((N1 - N0) / .1)); out = np.zeros((ny, nx, 3), np.uint8)
    for e in range(int(E0 // 1000), int((E1 - 1e-6) // 1000) + 1):
        for n in range(int(N0 // 1000), int((N1 - 1e-6) // 1000) + 1):
            u = bild_url(e, n)
            if not u: continue
            a0, b0, a1, b1 = max(E0, e * 1000), max(N0, n * 1000), min(E1, e * 1000 + 1000), min(N1, n * 1000 + 1000)
            with rasterio.open('/vsicurl/' + u) as ds:
                w = from_bounds(a0, b0, a1, b1, ds.transform); d = ds.read(window=w, out_shape=(3, int(round((b1 - b0) / .1)), int(round((a1 - a0) / .1))))
            c0 = int(round((a0 - E0) / .1)); r0 = int(round((N1 - b1) / .1)); d = np.transpose(d, (1, 2, 0))[:ny - r0, :nx - c0]   # Rundung an Kachelgrenzen
            out[r0:r0 + d.shape[0], c0:c0 + d.shape[1]] = d
    return out
def punkte_lv(E0, N0, E1, N1):
    import laspy
    X, Y, Z, C = [], [], [], []
    for e in range(int(E0 // 1000), int((E1 - 1e-6) // 1000) + 1):
        for n in range(int(N0 // 1000), int((N1 - 1e-6) // 1000) + 1):
            k = f'{e}-{n}'
            if k not in _copc:
                try: _copc[k] = laspy.CopcReader.open(f'https://data.geo.admin.ch/ch.swisstopo.swisssurface3d/swisssurface3d_2026_{k}/swisssurface3d_2026_{k}_2056_5728.copc.laz')
                except Exception: _copc[k] = None
            if _copc[k] is None: continue
            p = _copc[k].query(laspy.copc.Bounds(mins=np.array([max(E0, e * 1000), max(N0, n * 1000)]), maxs=np.array([min(E1, e * 1000 + 1000), min(N1, n * 1000 + 1000)])))
            c = np.array(p.classification); m = c != 7; X.append(np.array(p.x)[m]); Y.append(np.array(p.y)[m]); Z.append(np.array(p.z)[m]); C.append(c[m])
    if not X: return None
    return np.concatenate(X), np.concatenate(Y), np.concatenate(Z), np.concatenate(C)
def merkmale(A, E0, N1, E, N):
    def box(r): return A[max(0, int((N1 - N - r) / .1)):max(0, int((N1 - N + r) / .1)), max(0, int((E - r - E0) / .1)):max(0, int((E + r - E0) / .1))].astype(float)
    a = box(.6); b = box(1.8)
    if a.size == 0 or b.size == 0: return None
    L = a.mean(2); return dict(streu=float(L.std()), hell=float(np.percentile(L, 95) - np.median(b.mean(2))), gruen=float((a[..., 1] - (a[..., 0] + a[..., 2]) / 2).mean()))
def verlaesslich(k): return bool(k) and k.get('guete', 0) >= .045 and abs(k['kx']) <= .36 and abs(k['kz']) <= .36   # deutliche Spitze, nicht am Suchrand
def gemeinde(H, FO):
    """Häuser ausserhalb der Fokusflächen, je Zelle 140 m (Spielkoordinaten). Zwischenstand je Zelle in data/beromuenster/lidar/gemeinde.json"""
    f_ = os.path.join(CACHE, 'gemeinde.json'); st = json.load(open(f_)) if os.path.exists(f_) else {}
    Z = {}; reg = {}
    for key, L in H['haeuser'].items():
        ix, iz = map(int, key.split('_'))
        for h in L:
            if len(h) < 16 or not h[15]: continue
            x = ix * 8000 + h[1] / 10; z = iz * 8000 + h[2] / 10
            if any(f['x0'] + 3 < x < f['x1'] - 3 and f['z0'] + 3 < z < f['z1'] - 3 for f in FO): continue
            Z.setdefault(f'{int(x // 140)}_{int(z // 140)}', []).append((key, h))
    print('Gemeinde: Zellen', len(Z), 'Häuser', sum(len(v) for v in Z.values()), 'schon fertig', sum(k in st for k in Z), flush=True)
    for zi, (zk, hs) in enumerate(sorted(Z.items())):
        if zk in st: continue
        cx, cz = map(int, zk.split('_')); x0, z0 = cx * 140 - 20, cz * 140 - 20; x1, z1 = x0 + 180, z0 + 180
        Es, Ns = lv(np.array([x0, x1, x0, x1]), np.array([z0, z0, z1, z1])); E0, E1, N0, N1 = Es.min(), Es.max(), Ns.min(), Ns.max()
        try: P = punkte_lv(E0, N0, E1, N1)
        except Exception as e: print('  Zelle', zk, 'Punktwolke', e, flush=True); continue
        if P is None: st[zk] = dict(funde=[], neigung=None); continue
        E, N, zz, cl = P; gx, gz = game(E, N); funde = []
        for key, h in hs:
            ix, iz = map(int, key.split('_'))
            if key not in reg: reg[key] = lese_b3z(ix, iz)
            if h[0] not in reg[key]: continue
            V, T = reg[key][h[0]]; rg = h[15][0]; F = Polygon([(ix * 8000 + (h[1] + rg[i]) / 10, iz * 8000 + (h[2] + rg[i + 2]) / 10) for i in range(0, len(rg), 3)])
            if not F.is_valid: F = F.buffer(0)
            try: ks = erhebungen(V, T, F, gx, gz, zz, cl)
            except Exception as e: print('  Haus', h[3], e); continue
            for (ex, ez, top, ext, cnt) in ks: funde.append(dict(egid=h[3], x=round(ex, 2), z=round(ez, 2), ueber=round(top, 2), ext=round(ext, 2), n=cnt))
        k = None
        if funde:
            try: A = bild_lv(E0, N0, E1, N1)
            except Exception as e: print('  Zelle', zk, 'Luftbild', e, flush=True); continue
            Lg = np.asarray(Image.fromarray(A).convert('L').resize((int((E1 - E0) / G_GEM), int((N1 - N0) / G_GEM))), float)
            k = neigung(E, -N, zz, cl, Lg, E0, -N1, g=G_GEM)                                   # Bildzeilen laufen nach Süden: z = -N
            tg = cKDTree(np.c_[E[cl == 2], N[cl == 2]]); zg = zz[cl == 2]; ta = cKDTree(np.c_[E, N])
            for f in funde:
                Ef, Nf = lv(f['x'], f['z']); Ef, Nf = float(Ef), float(Nf)
                i = ta.query_ball_point([Ef, Nf], .5) or [ta.query([Ef, Nf])[1]]; top = float(zz[i].max()); j = tg.query_ball_point([Ef, Nf], 15); g0 = float(np.median(zg[j])) if j else top - 10
                f.update(E=round(Ef, 2), N=round(Nf, 2), hoehe=round(top - g0, 2))
                if verlaesslich(k):
                    b = merkmale(A, E0, N1, Ef + k['kx'] * f['hoehe'], Nf - k['kz'] * f['hoehe'])
                    if b: f.update(ok=b['hell'] >= HELL and b['streu'] >= STREU and b['gruen'] <= GRUEN, **{k_: round(v_, 1) for k_, v_ in b.items()})
        st[zk] = dict(funde=funde, neigung=k)
        if zi % 10 == 0:
            json.dump(st, open(f_, 'w')); print(' ', zi, '/', len(Z), 'Zelle', zk, 'Funde', len(funde), 'Neigung', k, flush=True)
    # Zellen ohne klare Neigung: Median der guten Zellen im Umkreis von 600 m, Luftbild nur um den Fund lesen
    gute = [(tuple(map(int, k_.split('_'))), v['neigung']) for k_, v in st.items() if verlaesslich(v.get('neigung'))]
    for zk, v in st.items():
        if verlaesslich(v.get('neigung')): continue
        cx, cz = map(int, zk.split('_')); nb = [n_ for (a, b), n_ in gute if math.hypot(a - cx, b - cz) * 140 <= 600]
        if not nb: continue
        kx, kz = float(np.median([n_['kx'] for n_ in nb])), float(np.median([n_['kz'] for n_ in nb])); v['ersatz'] = dict(kx=kx, kz=kz, zellen=len(nb))
        for f in v['funde']:
            if 'E' not in f or 'ok' in f: continue
            Ec, Nc = f['E'] + kx * f['hoehe'], f['N'] - kz * f['hoehe']
            try: A = bild_lv(Ec - 2, Nc - 2, Ec + 2, Nc + 2)
            except Exception: continue
            b = merkmale(A, Ec - 2, Nc + 2, Ec, Nc)
            if b: f.update(ok=b['hell'] >= HELL and b['streu'] >= STREU and b['gruen'] <= GRUEN, **{k_: round(v_, 1) for k_, v_ in b.items()})
    json.dump(st, open(f_, 'w'))
    return st

if __name__ == '__main__':
    H = json.load(open(os.path.join(ROOT, 'ort', 'beromuenster.json'))); FO = [b for b in json.load(open(os.path.join(ROOT, 'ort', 'fokus.json')))['bilder'] if b.get('name') and b.get('art') != 'gemeinde']
    pf = os.path.join(CACHE, 'protokoll.json'); prot = json.load(open(pf)) if os.path.exists(pf) else {}
    wahl = [a for a in sys.argv[1:] if not a.startswith('--')] or ([] if '--nur-gemeinde' in sys.argv else [b['name'] for b in FO])
    for fo in FO:
        if fo['name'] not in wahl: continue
        K, alle = flaeche(fo, H); prot[fo['name']] = dict(neigung={f'{a}_{b}': v for (a, b), v in K.items()}, funde=alle)
        print(fo['name'], 'Erhebungen', len(alle), 'Kamine', sum(f['ok'] for f in alle), flush=True)
    json.dump(prot, open(pf, 'w'))
    FOn = {b['name']: b for b in FO}                                                       # Bildversatz je Fokusfeld fürs Spiel: Dachtextur lagekorrigiert (src/c_zone.js)
    ngp = os.path.join(ROOT, 'ort', 'neigung.json'); NG = json.load(open(ngp)) if os.path.exists(ngp) else {'bilder': {}}   # Einträge der Gemeindebilder (gemeinde_bilder.py) bleiben
    NG['quelle'] = 'Bildversatz der Dächer im Luftbild je Meter Höhe über Boden, je 140-m-Feld (pipeline/kamine_lidar.py, Kantenvergleich Punktwolke swissSURFACE3D 2026 / Luftbild)'
    NG['bilder'].update({n: {'zelle': round((FOn[n]['x1'] - FOn[n]['x0']) / 3, 2), 'k': {k: [round(c['kx'], 3), round(c['kz'], 3)] for k, c in v['neigung'].items() if c}} for n, v in prot.items() if n in FOn})
    json.dump(NG, open(ngp, 'w'), ensure_ascii=False, indent=0)
    erg = {}
    for v in prot.values():
        for f in v['funde']:
            if f['ok']: erg.setdefault(str(f['egid']), []).append([f['x'], f['z'], f['ueber'], f['ext'], f['n']])
    if '--gemeinde' in sys.argv or '--nur-gemeinde' in sys.argv:
        st = gemeinde(H, FO); n_ = 0
        for v in st.values():
            for f in v['funde']:
                if f.get('ok'): erg.setdefault(str(f['egid']), []).append([f['x'], f['z'], f['ueber'], f['ext'], f['n'], 'g']); n_ += 1   # 'g': nur für Häuser mit Feuerung laut GWR
        print('Gemeinde ausserhalb der Fokusflächen: Erhebungen', sum(len(v['funde']) for v in st.values()), 'Kamine', n_)
    json.dump(erg, open(os.path.join(ROOT, 'data', 'beromuenster', 'kamine_lidar.json'), 'w'))
    print('Häuser mit gemessenem Kamin', len(erg), 'Kamine', sum(len(v) for v in erg.values()))
