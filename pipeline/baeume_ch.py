#!/usr/bin/env python3
"""Echte Einzelbäume für die ganze Schweiz (Regionen ohne Bäume aus trees.py).

Wie trees.py: Oberflächenmodell swissSURFACE3D Raster minus Geländemodell swissALTI3D (2 m), Gebäude ausgespart, Kronen-
spitzen als lokale Maxima (ab 3,5 m), Nadelbaum, wenn die Krone spitz ist. Unterschiede:
- Oberflächenmodell nur die 1-m-Stufe des COG (Übersicht im selben TIFF, per HTTP-Bereichsabfrage gelesen, etwa ein Viertel
  der Daten). Probe Bern 2597-1194: 95 % der Bäume decken sich mit der vollen Auflösung (≤ 2 m), 6 % weniger Bäume.
- Gebäude aus den Spielregionen (r/*.b3z und Grundrisse ohne Vermessungsdach aus r/*.json), 2 m Rand.
- Farbprobe (nur Grünes oder Schatten, keine Kräne/Masten) aus den unveränderten Landschaftskacheln 1,56 m (data/lb_roh).
- Zusätzlich gegen Fehlstellen: Krone mindestens 0,8 m über der Umgebung (7 m), nicht grau/weiss (Fels, Eis), unter 2350 m ü. M.
- Nadel/Laub nach dem Waldmischungsgrad LFI (BAFU, 10 m, Laubbaumanteil): die Kronenform-Regel erkennt in dichten Beständen
  kaum Nadelbäume (Vallée de Joux: 4 % statt rund 90 %). Gilt auch für die Bäume aus trees.py (mischung_alt).
- Regionen mit Bäumen aus trees.py (Kanton Luzern und Orte, volle Auflösung, Farbe 0,6 m) bleiben unverändert.
Zwischenstand je Kilometerkachel in ../data/baeume/ (fortsetzbar). Ergebnis: ../r/{ix}_{iz}.trz, Index w/index.json (4. Feld).
  cd pipeline && python3 baeume_ch.py liste | probe E-N ... | lauf | schreiben"""
import os, sys, json, math, glob, random, time, zlib, pickle
import numpy as np, cv2
from scipy import ndimage
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from PIL import Image
from pyproj import Transformer
from shapely.geometry import Polygon, box
from shapely.prepared import prep
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geo import fetch, wx, wz, lon_of, lat_of, REG
os.environ.setdefault('CURL_CA_BUNDLE', '/root/.ccr/ca-bundle.crt')
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MULTIRANGE='YES', GDAL_HTTP_MERGE_CONSECUTIVE_RANGES='YES', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='2')
D = '../data/'; OUT = D + 'baeume/'; LISTE = D + 'baeume_kacheln.json'; CH = 400; CAP = 2400
BAUMGRENZE = 2350                                                                             # m ü. M.; darüber nur vereinzelte Lärchen/Arven
TO84 = Transformer.from_crs(2056, 4326, always_xy=True); TO95 = Transformer.from_crs(4326, 2056, always_xy=True)


def ziel_regionen():
    """Regionen ohne Bäume aus trees.py (deren Dateien sind in data/trz_vor_mischung gesichert)"""
    regs = {tuple(r) for r in json.load(open(D + 'regions.json'))}; alt = D + 'trz_vor_mischung/'
    if os.path.isdir(alt): return regs - {tuple(map(int, f[:-4].split('_'))) for f in os.listdir(alt) if f.endswith('.trz')}
    return {r for r in regs if not os.path.exists(f'../r/{r[0]}_{r[1]}.trz')}


def kmpoly(e, n):
    lon, lat = TO84.transform([e * 1000, e * 1000 + 1000, e * 1000 + 1000, e * 1000], [n * 1000, n * 1000, n * 1000 + 1000, n * 1000 + 1000])
    return Polygon([(wx(a), wz(b)) for a, b in zip(lon, lat)])


def stac(coll, suffix, r):
    ix, iz = r; lo0, lo1 = lon_of(ix * REG) - .004, lon_of((ix + 1) * REG) + .004; la1, la0 = lat_of(iz * REG) + .003, lat_of((iz + 1) * REG) - .003
    url = f'https://data.geo.admin.ch/api/stac/v0.9/collections/{coll}/items?bbox={lo0:.5f},{la0:.5f},{lo1:.5f},{la1:.5f}&limit=100'; out = {}
    while url:
        d = fetch(url)
        if d is None: print('Liste fehlgeschlagen', coll, r, flush=True); break
        d = json.loads(d)
        for f in d['features']:
            p = f['id'].split('_'); year, key = p[-2], p[-1]
            href = next((a['href'] for a in f['assets'].values() if a['href'].endswith(suffix)), None)
            if href and (key not in out or year > out[key][0]): out[key] = (year, href)
        url = next((l['href'] for l in d.get('links', []) if l['rel'] == 'next'), None)
    return out


def liste():
    regs = sorted(ziel_regionen()); cov = prep(pickle.load(open(D + 'coverage.pkl', 'rb'))['cov']); dsm, dtm = {}, {}
    with ThreadPoolExecutor(6) as ex:
        for a, b in zip(ex.map(lambda r: stac('ch.swisstopo.swisssurface3d-raster', '_0.5_2056_5728.tif', r), regs), ex.map(lambda r: stac('ch.swisstopo.swissalti3d', '_2_2056_5728.tif', r), regs)):
            for k, v in a.items():
                if k not in dsm or v[0] > dsm[k][0]: dsm[k] = v
            for k, v in b.items():
                if k not in dtm or v[0] > dtm[k][0]: dtm[k] = v
    Z = set(regs); T = {}
    for k, (y, h) in dsm.items():
        if k not in dtm: continue
        e, n = map(int, k.split('-')); p = kmpoly(e, n)
        if not cov.intersects(p): continue
        x0, z0, x1, z1 = p.bounds
        if not any((ix, iz) in Z for ix in range(math.floor(x0 / REG), math.floor(x1 / REG) + 1) for iz in range(math.floor(z0 / REG), math.floor(z1 / REG) + 1)): continue
        T[k] = dict(dsm=h, dtm=dtm[k][1], jahr=y)
    json.dump(T, open(LISTE, 'w')); print('Zielregionen', len(regs), 'Kilometerkacheln', len(T), flush=True)


# ---------------------------------------------------------------- je Prozess: Gebäude (LV95) und Landschaftskacheln zwischenspeichern
_geb = {}; _lb = {}
def gebaeude95(ix, iz):
    k = (ix, iz)
    if k not in _geb:
        import landbild_ortho as L
        polys = []
        for t, h in L.gebaeude(ix, iz):
            P = t.reshape(-1, 2); E, N = TO95.transform(lon_of(P[:, 0]), lat_of(P[:, 1]))
            polys.append(np.c_[E, N].reshape(t.shape))
        if len(_geb) > 8: _geb.clear()
        _geb[k] = polys
    return _geb[k]


def farbe(X, Z):
    """Farbe in den unveränderten Landschaftskacheln 1,56 m; None, wo keine Kachel"""
    out = np.full((len(X), 3), -1, np.int16)
    I = np.floor(X / 6400).astype(int); J = np.floor(Z / 6400).astype(int)
    for i, j in set(zip(I, J)):
        k = (i, j)
        if k not in _lb:
            p = f'{D}lb_roh/f_{i}_{j}.jpg'
            if len(_lb) > 2: _lb.clear()
            _lb[k] = np.asarray(Image.open(p).convert('RGB')) if os.path.exists(p) else None
        A = _lb[k]
        if A is None: continue
        m = (I == i) & (J == j); n = A.shape[0]
        c = ((X[m] - i * 6400) / 6400 * n).astype(int).clip(0, n - 1); r = ((Z[m] - j * 6400) / 6400 * n).astype(int).clip(0, n - 1); out[m] = A[r, c]
    return out


def lesen(url, overview=None, tries=4):
    import rasterio
    for t in range(tries):
        try:
            with rasterio.open('/vsicurl/' + url, **({'overview_level': overview} if overview is not None else {})) as r: return r.read(1).astype(np.float32)
        except Exception as ex:
            if t == tries - 1: raise
            time.sleep(2 + 3 * t)


def raster_km(url, e, n, px):
    """Randkachel (an der Landesgrenze beschnitten, teils ohne Übersicht): auf das volle Kilometerraster mit px Metern legen, Rest -9999"""
    import rasterio
    from rasterio.enums import Resampling
    N = int(1000 / px); out = np.full((N, N), -9999, np.float32)
    with rasterio.open('/vsicurl/' + url) as r:
        l, b_, rr, t = r.bounds; w, h = int(round((rr - l) / px)), int(round((t - b_) / px))
        if w < 1 or h < 1: return out
        a = r.read(1, out_shape=(h, w), resampling=Resampling.average).astype(np.float32)
    c0, r0 = int(round((l - e * 1000) / px)), int(round((n * 1000 + 1000 - t) / px))
    ys, xs = slice(max(0, r0), min(N, r0 + h)), slice(max(0, c0), min(N, c0 + w))
    out[ys, xs] = a[ys.start - r0:ys.stop - r0, xs.start - c0:xs.stop - c0]; return out


def kachel(key, T):
    f = OUT + key + '.npz'
    if os.path.exists(f): return key, 'da'
    e, n = map(int, key.split('-'))
    try:
        try: dsm = lesen(T['dsm'], 0)
        except Exception: dsm = raster_km(T['dsm'], e, n, 1)
        if dsm.shape != (1000, 1000): dsm = raster_km(T['dsm'], e, n, 1)
        dtm = lesen(T['dtm'])
        if dtm.shape != (500, 500): dtm = raster_km(T['dtm'], e, n, 2)
    except Exception as ex: return key, 'Fehler ' + str(ex)[:120]
    bad = dtm < -500; dtm[bad] = np.nan
    dtm1 = cv2.resize(dtm, (1000, 1000), interpolation=cv2.INTER_LINEAR)
    nd = dsm - dtm1; nd[(dsm < -500) | ~np.isfinite(nd)] = 0
    # Gebäude der Spielregionen
    p = kmpoly(e, n); x0, z0, x1, z1 = p.bounds; M = np.zeros((1000, 1000), np.uint8)
    for ix in range(math.floor((x0 - 60) / REG), math.floor((x1 + 60) / REG) + 1):
        for iz in range(math.floor((z0 - 60) / REG), math.floor((z1 + 60) / REG) + 1):
            for t in gebaeude95(ix, iz):
                if t[..., 0].max() < e * 1000 - 5 or t[..., 0].min() > e * 1000 + 1005 or t[..., 1].max() < n * 1000 - 5 or t[..., 1].min() > n * 1000 + 1005: continue
                px = np.round(np.stack([(t[..., 0] - e * 1000), (n * 1000 + 1000 - t[..., 1])], -1) * 4).astype(np.int32)
                if px.ndim == 2: cv2.fillPoly(M, [px], 1, shift=2)
                else:
                    for q in px: cv2.fillConvexPoly(M, q, 1, shift=2)
    nd[ndimage.maximum_filter(M, 5) > 0] = 0
    sm = ndimage.gaussian_filter(nd, 1.0); mean5 = ndimage.uniform_filter(nd, 5); pk = ndimage.maximum_filter(nd, 3)
    relief = sm - ndimage.minimum_filter(sm, size=7)                                          # Krone hebt sich ab (flache Fehlstellen: Gletscher, Seen, Lücken im Geländemodell)
    cand = (sm == ndimage.maximum_filter(sm, size=5)) & (sm >= 3.5) & (pk < 55) & (mean5 > .45 * pk) & (relief > .8) & (dtm1 < BAUMGRENZE)
    ys, xs = np.nonzero(cand)
    if len(ys):
        E = e * 1000 + xs + .5; N = n * 1000 + 1000 - ys - .5; lon, lat = TO84.transform(E, N); X = wx(np.asarray(lon)); Z = wz(np.asarray(lat))
        c = farbe(X, Z); r_, g_, b_ = c[:, 0].astype(int), c[:, 1].astype(int), c[:, 2].astype(int)
        mx = np.maximum(np.maximum(r_, g_), b_); mn = np.minimum(np.minimum(r_, g_), b_)
        grau = (mx - mn < 14) & (r_ + g_ + b_ > 260)                                              # Fels, Eis, Schnee, Beton
        ok = (r_ < 0) | ((((g_ >= r_ * .98) & (g_ >= b_)) | (r_ + g_ + b_ < 230)) & ~grau)        # nur Grünes oder Schatten
        h = pk[ys, xs]; fir = (mean5[ys, xs] < .78 * h) & (h > 6)
        X, Z, h, fir = X[ok], Z[ok], h[ok], fir[ok]
    else: X = Z = h = np.zeros(0); fir = np.zeros(0, bool)
    np.savez_compressed(f + '.tmp.npz', x=X.astype(np.float32) if len(X) else X, z=Z.astype(np.float32) if len(Z) else Z, h=np.asarray(h, np.float32), fir=np.asarray(fir, bool))
    os.replace(f + '.tmp.npz', f); return key, len(X)


def _job(a): return kachel(*a)


def lauf():
    os.makedirs(OUT, exist_ok=True); T = json.load(open(LISTE))
    keys = sorted(T, key=lambda k: (int(k.split('-')[1]) // 6, int(k.split('-')[0]) // 6, k))     # benachbarte Kacheln nacheinander (Zwischenspeicher)
    todo = [k for k in keys if not os.path.exists(OUT + k + '.npz')]; t0 = time.time(); nb = 0; fehl = []
    print('Kacheln', len(T), 'offen', len(todo), flush=True)
    with ProcessPoolExecutor(int(os.environ.get('JOBS', 10))) as ex:
        for i, (k, r) in enumerate(ex.map(_job, [(k, T[k]) for k in todo], chunksize=4), 1):
            if isinstance(r, int): nb += r
            elif r != 'da': fehl.append((k, r))
            if i % 200 == 0 or i == len(todo): print(i, '/', len(todo), nb, 'Bäume', len(fehl), 'Fehler', round(time.time() - t0), 's', flush=True)
    if fehl: print('Fehler', fehl[:10], flush=True); json.dump(fehl, open(D + 'baeume_fehler.json', 'w'))


MISCH = D + 'wald/waldmischungsgrad_2056.tif'                                                 # Waldmischungsgrad LFI (BAFU, Sentinel-1/2, 10 m, Laubbaumanteil 0-100 %)


def laubanteil(X, Z):
    """Laubbaumanteil (0-1) am Ort jedes Baums (Spielkoordinaten); NaN ausserhalb des Rasters"""
    import rasterio
    with rasterio.open(MISCH) as r:
        A = r.read(1); tr = r.transform
    out = np.full(len(X), np.nan, np.float32)
    for s0 in range(0, len(X), 5_000_000):
        x, z = X[s0:s0 + 5_000_000], Z[s0:s0 + 5_000_000]; E, N = TO95.transform(lon_of(x), lat_of(z))
        c = np.floor((np.asarray(E) - tr.c) / tr.a).astype(np.int64); r_ = np.floor((np.asarray(N) - tr.f) / tr.e).astype(np.int64)
        ok = (c >= 0) & (c < A.shape[1]) & (r_ >= 0) & (r_ < A.shape[0]); v = np.full(len(x), -128, np.int16); v[ok] = A[r_[ok], c[ok]]
        out[s0:s0 + len(x)] = np.where(v >= 0, v / 100.0, np.nan)
    return out


def nadel(X, Z, fir_alt, seed=11):
    """Nadel/Laub nach dem Waldmischungsgrad: Nadelbaum mit Wahrscheinlichkeit 1 - Laubanteil; ohne Wert bleibt die Kronenform-Regel"""
    p = laubanteil(X, Z); u = np.random.default_rng(seed).random(len(X))
    return np.where(np.isnan(p), fir_alt, u >= p)


def mischung_alt():
    """Bäume aus trees.py (136 Regionen): Nadel/Laub nach dem Waldmischungsgrad, Kronenradius entsprechend (Verbreiterung im dichten Wald bleibt)"""
    for g in sorted(glob.glob(D + 'trz_vor_mischung/*.trz')):                                    # aus der Sicherung lesen, nach r/ schreiben (wiederholbar)
        f = '../r/' + os.path.basename(g); ix, iz = map(int, os.path.basename(f)[:-4].split('_')); raw = zlib.decompress(open(g, 'rb').read())
        hd = np.frombuffer(raw, '<u4', 2); nC = int(hd[1]); dr = np.frombuffer(raw, '<u4', nC * 4, 8).reshape(nC, 4).copy(); U = np.frombuffer(raw, '<u2', offset=8 + nC * 16).astype(np.int64).copy()
        x = np.empty(len(U) // 3); z = np.empty(len(U) // 3)
        for ci_cj, n, off, _ in dr:
            ci, cj = int(ci_cj) & 255, int(ci_cj) >> 8; k = slice(int(off) // 3, int(off) // 3 + int(n))
            x[k] = ix * REG + ci * CH + U[int(off)::3][:int(n)] / 4; z[k] = iz * REG + cj * CH + U[int(off) + 1::3][:int(n)] / 4
        w = U[2::3]; h = (w & 255) / 4; r = ((w >> 8) & 63) / 4; f_alt = (w >> 14) & 1
        base = lambda hh, ff: np.where(ff, np.clip(.7 + .13 * hh, 1.2, 4.0), np.clip(.9 + .22 * hh, 1.6, 7.5))
        grow = np.clip(r / base(h, f_alt.astype(bool)), 1.0, 1.6); f_neu = nadel(x, z, f_alt.astype(bool), seed=(ix + 500) * 1000 + iz + 500)
        r_neu = base(h, f_neu) * grow
        U[2::3] = np.minimum(255, np.round(h * 4).astype(int)) | (np.minimum(63, np.round(r_neu * 4).astype(int)) << 8) | (f_neu.astype(int) << 14)
        open(f, 'wb').write(zlib.compress(np.array([0x31455254, nC], '<u4').tobytes() + dr.astype('<u4').tobytes() + U.astype('<u2').tobytes(), 9))
        print(os.path.basename(f), len(h), 'Nadel', round(float(f_alt.mean()), 2), '->', round(float(f_neu.mean()), 2), flush=True)


def schreiben():
    """Je Region eine .trz wie trees.py (400-m-Teile, höchstens CAP Bäume je Teil); alles mit Arrays (rund 90 Mio. Bäume)."""
    Z = ziel_regionen(); xs, zs, hs, fs = [], [], [], []
    for f in sorted(glob.glob(OUT + '*.npz')):
        a = np.load(f)
        if len(a['x']): xs.append(a['x'].astype(np.float64)); zs.append(a['z'].astype(np.float64)); hs.append(a['h'].astype(np.float32)); fs.append(a['fir'].astype(bool))
    X = np.concatenate(xs); Zc = np.concatenate(zs); H = np.concatenate(hs); FI = np.concatenate(fs); del xs, zs, hs, fs
    RX = np.floor(X / REG).astype(np.int32); RZ = np.floor(Zc / REG).astype(np.int32)
    keep = np.array([(a, b) in Z for a, b in zip(RX, RZ)]) if len(X) < 1000 else np.isin(RX * 10000 + RZ, np.array([a * 10000 + b for a, b in Z]))
    X, Zc, H, FI, RX, RZ = X[keep], Zc[keep], H[keep], FI[keep], RX[keep], RZ[keep]
    FI = nadel(X, Zc, FI); print('Nadelbäume', round(float(FI.mean()), 3), flush=True)                    # Waldmischungsgrad LFI statt Kronenform
    o = np.lexsort((RZ, RX)); X, Zc, H, FI, RX, RZ = X[o], Zc[o], H[o], FI[o], RX[o], RZ[o]
    gk = RX.astype(np.int64) * 100000 + RZ; cut = np.flatnonzero(np.diff(gk)) + 1; starts = np.r_[0, cut]; ends = np.r_[cut, len(gk)]
    rng = np.random.default_rng(7); tot = 0; regs = set(); groesse = 0
    for s0, s1 in zip(starts, ends):
        ix, iz = int(RX[s0]), int(RZ[s0]); x = X[s0:s1] - ix * REG; z = Zc[s0:s1] - iz * REG; h = H[s0:s1]; fi = FI[s0:s1]
        ci = np.minimum(19, (x // CH).astype(int)); cj = np.minimum(19, (z // CH).astype(int)); ck = ci * 256 + cj
        hd = [0x31455254, 0]; pay = []; off = 0
        for c in np.unique(ck):                                                              # sortiert nach (ci, cj) wie trees.py
            idx = np.flatnonzero(ck == c); idx = idx[rng.permutation(len(idx))]; grow = 1.0
            if len(idx) > CAP: grow = min(1.6, math.sqrt(len(idx) / CAP)); idx = idx[:CAP]     # dichter Wald: weniger, dafür breitere Kronen
            a_, b_ = int(c // 256), int(c % 256); hh = h[idx]; ff = fi[idx]
            r = np.where(ff, np.clip(.7 + .13 * hh, 1.2, 4.0), np.clip(.9 + .22 * hh, 1.6, 7.5)) * grow
            px = np.minimum(1599, ((x[idx] - a_ * CH) * 4).astype(int)); pz = np.minimum(1599, ((z[idx] - b_ * CH) * 4).astype(int))
            w = np.minimum(255, np.round(hh * 4).astype(int)) | (np.minimum(63, np.round(r * 4).astype(int)) << 8) | (ff.astype(int) << 14)
            pay.append(np.stack([px, pz, w], 1).reshape(-1)); hd += [a_ | b_ << 8, len(idx), off, 0]; off += len(idx) * 3; tot += len(idx)
        hd[1] = (len(hd) - 2) // 4
        b = zlib.compress(np.array(hd, dtype='<u4').tobytes() + np.concatenate(pay).astype('<u2').tobytes(), 9)
        open(f'../r/{ix}_{iz}.trz', 'wb').write(b); regs.add((ix, iz)); groesse += len(b)
    ip = '../w/index.json'; idx = json.load(open(ip)); alt = sum(1 for r in idx['regions'] if len(r) > 3 and r[3])
    idx['regions'] = [[r[0], r[1], r[2] if len(r) > 2 else 0, 1 if (len(r) > 3 and r[3]) or (r[0], r[1]) in regs else 0] for r in idx['regions']]
    json.dump(idx, open(ip, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('geschrieben', tot, 'Bäume in', len(regs), 'Regionen,', round(groesse / 1e6, 1), 'MB; Regionen mit Bäumen', alt, '->', sum(1 for r in idx['regions'] if r[3]), flush=True)


def aufraeumen(regs):
    """Bäume entfernen, die in einem Gebäude stehen (nach dem Ergänzen älterer Gebäudejahrgänge, b3d_jahre.py)"""
    import landbild_ortho as L
    weg = 0
    for ix, iz in regs:
        f = f'../r/{ix}_{iz}.trz'
        if not os.path.exists(f): continue
        RG = int(REG); M = np.zeros((RG, RG), np.uint8)
        for t, h in L.gebaeude(ix, iz):
            px = np.round((t - [ix * REG, iz * REG]) * 4).astype(np.int32)
            if px.ndim == 2: cv2.fillPoly(M, [px], 1, shift=2)
            else:
                for q in px: cv2.fillConvexPoly(M, q, 1, shift=2)
        raw = zlib.decompress(open(f, 'rb').read()); nC = int(np.frombuffer(raw, '<u4', 2)[1])
        dr = np.frombuffer(raw, '<u4', nC * 4, 8).reshape(nC, 4); U = np.frombuffer(raw, '<u2', offset=8 + nC * 16).reshape(-1, 3)
        hd = [0x31455254, 0]; pay = []; off = 0; n0 = len(U)
        for cc, n, o, _ in dr:
            ci, cj = int(cc) & 255, int(cc) >> 8; T = U[int(o) // 3:int(o) // 3 + int(n)]
            x = (ci * CH + T[:, 0] / 4).astype(int).clip(0, RG - 1); z = (cj * CH + T[:, 1] / 4).astype(int).clip(0, RG - 1); T = T[M[z, x] == 0]
            if len(T): pay.append(T.reshape(-1)); hd += [int(cc), len(T), off, 0]; off += len(T) * 3
        hd[1] = (len(hd) - 2) // 4; n1 = off // 3; weg += n0 - n1
        if n1 != n0: open(f, 'wb').write(zlib.compress(np.array(hd, '<u4').tobytes() + (np.concatenate(pay).astype('<u2').tobytes() if pay else b''), 9))
    print('Bäume in Gebäuden entfernt', weg, 'in', len(regs), 'Regionen', flush=True)


if __name__ == '__main__':
    a = sys.argv[1] if len(sys.argv) > 1 else ''
    if a == 'liste': liste()
    elif a == 'probe':
        T = json.load(open(LISTE)); os.makedirs(OUT, exist_ok=True)
        for k in sys.argv[2:]: t = time.time(); print(k, kachel(k, T[k]), round(time.time() - t, 1), 's', flush=True)
    elif a == 'lauf': lauf()
    elif a == 'schreiben': schreiben()
    elif a == 'mischung_alt': mischung_alt()
    elif a == 'aufraeumen': aufraeumen([tuple(map(int, k.split('_'))) for k in sys.argv[2].split(',')])
    else: print(__doc__)
