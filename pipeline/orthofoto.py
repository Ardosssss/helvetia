#!/usr/bin/env python3
"""Echtes Orthofoto für die Fokusbilder: Gebäude an ihre wahre Lage, verdeckter Boden aufgefüllt.

Das 10-cm-Luftbild (SWISSIMAGE) ist kein senkrechtes Bild. Dächer liegen darin um k · Höhe über Boden versetzt
(k je 140-m-Feld gemessen, ort/neigung.json, pipeline/kamine_lidar.py). Neben jedem Haus liegt im Bild deshalb
Dach und Fassade auf dem Boden, und das Spiel legt dieses Bild auf das Gelände.

Verfahren (Gebäude; in den Fokusbildern auch Baumkronen, je Krone als Ganzes):
  1. Gebäudehöhe über Boden aus der Punktwolke swissSURFACE3D 2026 (Klasse 6, höchster Punkt je 0,2-m-Zelle),
     Boden (Klasse 2) als Geländemodell. Umriss geschlossen und geglättet, Flächen unter 4 m² weg.
     Randzellen (oft Fassadenpunkte, zu tief) bekommen die Dachhöhe der Nachbarzellen.
  2. Dachpixel p: Farbe aus dem Bild an p + k · h(p). Fassaden fallen damit weg.
  3. Sichtbarkeit: Jedes Gebäudepixel überdeckt im Bild die Strecke p → p + k · h(p) (Fassade + Dach).
     Bodenpixel unter dieser Strecke sind im Bild verdeckt (Saum 0,4 m). Dachpixel, die ein höherer Bauteil
     um mehr als 1 m überdeckt, werden mit dem sichtbaren Dach daneben gefüllt (gespiegelt wie der Boden).
  4. Verdeckter Boden: der nächste sichtbare Boden wird über die Lochkante gespiegelt (Rasen bleibt Rasen,
     Belag bleibt Belag; Struktur statt Verwischen), leicht weichgezeichnet. Gebäude liefern keine Farbe.
  5. Sichtbarer Boden bleibt Pixel für Pixel das Original.

Ausgabe: z/f_<name>_o.jpg; ort/fokus.json: datei = Orthofoto, datei_roh = Originalbild, ortho = true.
Das Spiel nimmt für ortho-Bilder keinen Bildversatz mehr (Dach liegt schon an der wahren Stelle).
Messende Skripte (Kamine, Solar, Mauern, Kleinbauten, Fokusobjekte) lesen weiter das Originalbild (datei_roh).
Nach einem neuen Lauf von fokus.py muss dieses Skript erneut laufen.

  cd pipeline && python3 orthofoto.py [name ...]      ohne Namen: alle Fokusbilder mit Punktwolke
  python3 orthofoto.py --gemeinde                     20-cm-Gemeindekacheln: Dachhöhe aus den Spieldächern (r/*.b3z, swissBUILDINGS3D)
                                                      über swissALTI3D 2 m (COG-Ausschnitt, neuestes Jahr je km-Kachel);
                                                      Baumkronen aus swissSURFACE3D 2026 (COPC-Bereichsabfrage, 0,7 m);
                                                      Kacheln mit Bildversatz null bleiben unverändert
"""
import os, sys, json, time
import numpy as np, cv2
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kamine_lidar import game, lv, lese_b3z, T4
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
LID = os.path.join(ROOT, 'data', 'beromuenster', 'lidar')
Image.MAX_IMAGE_PIXELS = None
G = .2
ALTI = 'https://data.geo.admin.ch/api/stac/v0.9/collections/ch.swisstopo.swissalti3d/items'


def gelaende(gx, gz, z, c, fo, n, g=G):
    ix = np.clip(((gx - fo['x0']) / g).astype(int), 0, n - 1); iz = np.clip(((gz - fo['z0']) / g).astype(int), 0, n - 1)
    s = c == 2; T = np.full((n, n), np.nan, np.float32); k = (iz * n + ix)[s]; o = np.lexsort((z[s], k)); k = k[o]; f = np.r_[True, k[1:] != k[:-1]]
    T.flat[k[f]] = z[s][o][f]                                                     # tiefster Bodenpunkt je Zelle
    idx = ndimage.distance_transform_edt(np.isnan(T), return_distances=False, return_indices=True)
    return ndimage.uniform_filter(T[tuple(idx)], max(3, int(round(1.8 / g)) | 1)), ix, iz


def gebaeude(gx, gz, z, c, fo, n):
    T, ix, iz = gelaende(gx, gz, z, c, fo, n)
    s = c == 6; HB = np.full((n, n), -1., np.float32); np.maximum.at(HB, (iz[s], ix[s]), z[s] - T[iz[s], ix[s]])
    m = HB > 1.0
    m = ndimage.binary_closing(m, np.ones((3, 3)), iterations=2); m = ndimage.binary_fill_holes(m)
    lab, nl = ndimage.label(m); gr = ndimage.sum(m, lab, range(1, nl + 1)); m &= np.r_[False, gr >= 100][lab]     # >= 4 m²
    idx = ndimage.distance_transform_edt(~(HB > 1.0), return_distances=False, return_indices=True)
    HB = np.where(m, HB[tuple(idx)], 0).astype(np.float32)
    HB = np.where(m, ndimage.median_filter(HB, 3), 0)
    rand = m & ~ndimage.binary_erosion(m, np.ones((3, 3)), iterations=2)
    HB = np.where(rand, ndimage.grey_dilation(HB, size=(5, 5)), HB)
    HB = ndimage.grey_dilation(HB, size=(5, 5)) * (~m) + HB * m                   # Höhe über den Rand fortsetzen: glatte Kante
    return HB, m


def baeume(gx, gz, z, c, fo, n, g=G):
    """Baumkronen (Klasse 3, über 3 m, 8 bis 500 m²): je Krone eine Höhe (75%-Wert), damit die Krone als Ganzes verschoben wird"""
    T, ix, iz = gelaende(gx, gz, z, c, fo, n, g)
    s = c == 3; HV = np.full((n, n), -1., np.float32); np.maximum.at(HV, (iz[s], ix[s]), z[s] - T[iz[s], ix[s]])
    it = max(1, int(round(.6 / g)))
    m = HV > 3.0; m = ndimage.binary_closing(m, np.ones((3, 3)), iterations=it); m = ndimage.binary_opening(m, np.ones((3, 3)), iterations=max(1, it * 2 // 3))
    lab, nl = ndimage.label(m); gr = ndimage.sum(m, lab, range(1, nl + 1)) * g * g; m &= np.r_[False, (gr >= 8) & (gr <= 500)][lab]   # Einzelbäume und Gruppen; Wald bleibt, wie er im Bild ist
    idx = ndimage.distance_transform_edt(~(HV > 0), return_distances=False, return_indices=True); HV = np.where(m, HV[tuple(idx)], 0)
    lab, nl = ndimage.label(m)
    hk = np.r_[0, ndimage.labeled_comprehension(HV, lab, np.arange(1, nl + 1), lambda v: np.percentile(v, 75), np.float32, 0)] if nl else np.zeros(1)
    return hk[lab].astype(np.float32), m


def hoehe_fokus(fo, W, px):
    """Höhe über Boden je Bildpixel aus der Punktwolke (Fokusbilder): Gebäude, dazu Baumkronen ausserhalb der Gebäude"""
    d = np.load(os.path.join(LID, f"{fo['name']}.npz")); gx, gz = game(d['E'], d['N']); z = d['z'].astype(np.float32)
    n = int(round((fo['x1'] - fo['x0']) / G)); yy = ((np.arange(W) + .5) * px / G).astype(int).clip(0, n - 1)
    def auf(H, m, sig):
        Mi = cv2.GaussianBlur(cv2.resize(m.astype(np.float32), (W, W), interpolation=cv2.INTER_LINEAR), (0, 0), sig) > .5
        return np.where(Mi, H[yy][:, yy], 0).astype(np.float32)
    HB, m = gebaeude(gx, gz, z, d['c'], fo, n); Hb = auf(HB, m, 1.6)
    HV, mv = baeume(gx, gz, z, d['c'], fo, n); Hv = auf(HV, mv, 2.0)
    return np.where(Hb > 0, Hb, Hv).astype(np.float32)


_alti = {}
def alti_url(e, n):
    """neuestes swissALTI3D-Item (2 m, COG) der km-Kachel"""
    if (e, n) not in _alti:
        import requests
        lo, la = T4.transform(e * 1000 + 500, n * 1000 + 500); best = None
        r = requests.get(ALTI, params={'bbox': f'{lo},{la},{lo},{la}', 'limit': 50}, timeout=60).json()
        for it in r.get('features', []):
            if not it['id'].endswith(f'_{e}-{n}'): continue
            for a in it['assets'].values():
                if a['href'].endswith('_2_2056_5728.tif') and (best is None or it['id'] > best[0]): best = (it['id'], a['href'])
        _alti[(e, n)] = best[1] if best else None
    return _alti[(e, n)]


def gelaende_lv(E, N):
    """Geländehöhe (swissALTI3D 2 m) an LV95-Punkten; gelesen nur der umschliessende Ausschnitt je km-Kachel"""
    import rasterio
    from rasterio.windows import from_bounds
    E0, E1, N0, N1 = E.min() - 4, E.max() + 4, N.min() - 4, N.max() + 4
    nx, ny = int(np.ceil((E1 - E0) / 2)), int(np.ceil((N1 - N0) / 2)); D = np.full((ny, nx), np.nan, np.float32)
    for e in range(int(E0 // 1000), int(E1 // 1000) + 1):
        for n in range(int(N0 // 1000), int(N1 // 1000) + 1):
            u = alti_url(e, n)
            if not u: continue
            a0, b0, a1, b1 = max(E0, e * 1000), max(N0, n * 1000), min(E1, e * 1000 + 1000), min(N1, n * 1000 + 1000)
            if a1 <= a0 or b1 <= b0: continue
            c0, r0 = int(round((a0 - E0) / 2)), int(round((N1 - b1) / 2)); w_, h_ = int(round((a1 - a0) / 2)), int(round((b1 - b0) / 2))
            if w_ < 1 or h_ < 1: continue
            with rasterio.open('/vsicurl/' + u) as ds:
                d = ds.read(1, window=from_bounds(a0, b0, a1, b1, ds.transform), out_shape=(h_, w_), boundless=True, fill_value=np.nan).astype(np.float32)
            D[r0:r0 + d.shape[0], c0:c0 + d.shape[1]] = d[:ny - r0, :nx - c0]
    m = np.isnan(D)
    if m.all(): return None
    if m.any(): D = D[tuple(ndimage.distance_transform_edt(m, return_distances=False, return_indices=True))]
    return ndimage.map_coordinates(D, [(N1 - N) / 2 - .5, (E - E0) / 2 - .5], order=1, mode='nearest')


_b3z = {}
def hoehe_gemeinde(fo, W, px):
    """Dachhöhe über Gelände je Bildpixel aus den Spieldächern (r/*.b3z, swissBUILDINGS3D) und swissALTI3D"""
    x0, z0, x1, z1 = fo['x0'], fo['z0'], fo['x1'], fo['z1']; Y = np.full((W, W), -1e9, np.float32)
    for ix in range(int((x0 - 40) // 8000), int((x1 + 40) // 8000) + 1):
        for iz in range(int((z0 - 40) // 8000), int((z1 + 40) // 8000) + 1):
            if (ix, iz) not in _b3z: _b3z[(ix, iz)] = lese_b3z(ix, iz) if os.path.exists(os.path.join(ROOT, 'r', f'{ix}_{iz}.b3z')) else {}
            for V, T in _b3z[(ix, iz)].values():
                if V[:, 0].max() < x0 or V[:, 0].min() > x1 or V[:, 2].max() < z0 or V[:, 2].min() > z1: continue
                for t in T:
                    P = V[t]; u = (P[:, 0] - x0) / px - .5; v = (P[:, 2] - z0) / px - .5
                    c0, c1 = max(0, int(np.floor(u.min()))), min(W - 1, int(np.ceil(u.max()))); r0, r1 = max(0, int(np.floor(v.min()))), min(W - 1, int(np.ceil(v.max())))
                    if c1 < c0 or r1 < r0: continue
                    d = (v[1] - v[2]) * (u[0] - u[2]) + (u[2] - u[1]) * (v[0] - v[2])
                    if abs(d) < 1e-9: continue
                    rr, cc = np.mgrid[r0:r1 + 1, c0:c1 + 1]
                    w0 = ((v[1] - v[2]) * (cc - u[2]) + (u[2] - u[1]) * (rr - v[2])) / d; w1 = ((v[2] - v[0]) * (cc - u[2]) + (u[0] - u[2]) * (rr - v[2])) / d; w2 = 1 - w0 - w1
                    ins = (w0 >= -.02) & (w1 >= -.02) & (w2 >= -.02)
                    if not ins.any(): continue
                    y = (w0 * P[0, 1] + w1 * P[1, 1] + w2 * P[2, 1]).astype(np.float32)
                    sub = Y[r0:r1 + 1, c0:c1 + 1]; np.maximum(sub, np.where(ins, y, -1e9), out=sub)
    if (Y > -1e8).sum() == 0: return np.zeros((W, W), np.float32)
    g = 33; gx, gz = np.meshgrid(np.linspace(x0, x1, g), np.linspace(z0, z1, g)); E, N = lv(gx, gz)
    Gr = gelaende_lv(np.asarray(E).ravel(), np.asarray(N).ravel())                     # Gelände auf grobem Raster (LV95 ↔ Spiel fast affin)
    if Gr is None: return np.zeros((W, W), np.float32)
    El = cv2.resize(np.asarray(E, np.float64).reshape(g, g), (W, W), interpolation=cv2.INTER_LINEAR); Nl = cv2.resize(np.asarray(N, np.float64).reshape(g, g), (W, W), interpolation=cv2.INTER_LINEAR)
    m = Y > -1e8; Hg = np.zeros((W, W), np.float32)
    Hg[m] = gelaende_lv(El[m], Nl[m])                                                   # Gelände unter den Dachpixeln, 2-m-Raster bilinear
    Hi = np.where(m, Y - Hg, 0).astype(np.float32)
    Hb = np.where(Hi > .8, Hi, 0).astype(np.float32)
    Hv = kronen_gemeinde(fo, W, px)
    return Hb if Hv is None else np.where(Hb > 0, Hb, Hv).astype(np.float32)


def kronen_gemeinde(fo, W, px, g=.5):
    """Baumkronen einer Gemeindekachel aus swissSURFACE3D 2026 (COPC, Bereichsabfrage in 0,7-m-Auflösung)"""
    x0, z0, x1, z1 = fo['x0'], fo['z0'], fo['x1'], fo['z1']
    Es, Ns = lv(np.array([x0, x1, x0, x1]), np.array([z0, z0, z1, z1])); E0, E1, N0, N1 = Es.min() - 5, Es.max() + 5, Ns.min() - 5, Ns.max() + 5
    P = punkte_lv_grob(E0, N0, E1, N1)
    if P is None: return None
    E, N, z, c = P; gx, gz = game(E, N); n = int(round((x1 - x0) / g))
    HV, mv = baeume(gx, gz, z.astype(np.float32), c, fo, n, g)
    yy = ((np.arange(W) + .5) * px / g).astype(int).clip(0, n - 1)
    Mi = cv2.GaussianBlur(cv2.resize(mv.astype(np.float32), (W, W), interpolation=cv2.INTER_LINEAR), (0, 0), 1.2) > .5
    return np.where(Mi, HV[yy][:, yy], 0).astype(np.float32)


def punkte_lv_grob(E0, N0, E1, N1, res=.7):
    import laspy
    X, Y, Z, C = [], [], [], []
    for e in range(int(E0 // 1000), int((E1 - 1e-6) // 1000) + 1):
        for n in range(int(N0 // 1000), int((N1 - 1e-6) // 1000) + 1):
            k = f'{e}-{n}'
            try: rd = laspy.CopcReader.open(f'https://data.geo.admin.ch/ch.swisstopo.swisssurface3d/swisssurface3d_2026_{k}/swisssurface3d_2026_{k}_2056_5728.copc.laz')
            except Exception: continue
            with rd:
                p = rd.query(laspy.copc.Bounds(mins=np.array([max(E0, e * 1000), max(N0, n * 1000)]), maxs=np.array([min(E1, e * 1000 + 1000), min(N1, n * 1000 + 1000)])), resolution=res)
            c = np.array(p.classification); m = (c == 2) | (c == 3)
            X.append(np.array(p.x)[m]); Y.append(np.array(p.y)[m]); Z.append(np.array(p.z)[m]); C.append(c[m])
    if not X or sum(len(x) for x in X) == 0: return None
    return np.concatenate(X), np.concatenate(Y), np.concatenate(Z), np.concatenate(C)


def rechne(I, Hi, ng, px):
    """Orthofoto aus Bild I (Zeilen nach Süden) und Gebäudehöhe Hi je Pixel; k je Feld aus ng"""
    W = I.shape[0]; B = Hi > 0
    kx = np.zeros((W, W), np.float32); kz = np.zeros((W, W), np.float32); zel = ng['zelle']
    for key, (a, b) in ng['k'].items():
        i, j = map(int, key.split('_')); sl = (slice(int(j * zel / px), int((j + 1) * zel / px)), slice(int(i * zel / px), int((i + 1) * zel / px))); kx[sl] = a; kz[sl] = b
    kx = cv2.GaussianBlur(kx, (0, 0), 6 / px); kz = cv2.GaussianBlur(kz, (0, 0), 6 / px)    # weicher Übergang zwischen den Feldern (6 m)
    rr, cc = np.mgrid[0:W, 0:W].astype(np.float32)
    sc = cc + kx * Hi / px; sr = rr + kz * Hi / px
    Hw = np.full((W, W), -1, np.float32); br, bc = np.nonzero(B); hb = Hi[br, bc]; dx = kx[br, bc] * hb / px; dz = kz[br, bc] * hb / px
    N = int(np.ceil(np.abs(np.r_[dx, dz]).max())) + 2 if len(hb) else 1
    for f in np.linspace(0, 1, N):
        np.maximum.at(Hw, (np.clip(np.round(br + dz * f).astype(np.int32), 0, W - 1), np.clip(np.round(bc + dx * f).astype(np.int32), 0, W - 1)), hb * f)
    del rr, cc
    dach_sicht = B & (Hi >= Hw[np.clip(np.round(sr).astype(np.int32), 0, W - 1), np.clip(np.round(sc).astype(np.int32), 0, W - 1)] - 1.0)
    loch = (~B) & (Hw > .3)
    r = max(1, int(round(.4 / px)))                                                       # Saum 0,4 m: Dachrand im Bild reicht über die Rechnung hinaus
    loch = cv2.dilate(loch.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))).astype(bool) & ~B
    O = cv2.remap(I, sc, sr, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT); del sc, sr
    unb = loch | cv2.dilate(B.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
    qi, qj = ndimage.distance_transform_edt(unb, return_distances=False, return_indices=True)
    hr, hc = np.nonzero(loch); q_r = qi[hr, hc]; q_c = qj[hr, hc]; del qi, qj
    m_r = np.clip(2 * q_r - hr, 0, W - 1); m_c = np.clip(2 * q_c - hc, 0, W - 1)
    ok = ~unb[m_r, m_c]; m_r = np.where(ok, m_r, q_r); m_c = np.where(ok, m_c, q_c)
    F = O.copy(); F[hr, hc] = I[m_r, m_c]; Fb = cv2.GaussianBlur(F, (0, 0), .8); F[hr, hc] = Fb[hr, hc]
    O = np.where(loch[..., None], F, O)
    O = np.where(((~B) & ~loch)[..., None], I, O)
    dl = B & ~dach_sicht                                                                  # im Bild verdeckte Dachteile (hinter höherem Bau): sichtbares Dach daneben spiegeln
    if dl.any():
        unb = ~(B & dach_sicht); qi, qj = ndimage.distance_transform_edt(unb, return_distances=False, return_indices=True)
        hr, hc = np.nonzero(dl); q_r = qi[hr, hc]; q_c = qj[hr, hc]; del qi, qj
        m_r = np.clip(2 * q_r - hr, 0, W - 1); m_c = np.clip(2 * q_c - hc, 0, W - 1)
        ok = ~unb[m_r, m_c]; m_r = np.where(ok, m_r, q_r); m_c = np.where(ok, m_c, q_c)
        F = O.copy(); F[hr, hc] = O[m_r, m_c]; Fb = cv2.GaussianBlur(F, (0, 0), .8); O[hr, hc] = Fb[hr, hc]
    return O, dict(gebaeude=round(float(B.mean()), 3), boden_verdeckt=round(float(loch.mean()), 3), dach_verdeckt=round(float(dl.mean()), 4))


def ortho(fo, ng):
    roh = fo.get('datei_roh', fo['datei'])
    I = np.asarray(Image.open(os.path.join(ROOT, roh)).convert('RGB')); W = I.shape[0]; px = (fo['x1'] - fo['x0']) / W
    Hi = hoehe_gemeinde(fo, W, px) if fo.get('art') == 'gemeinde' else hoehe_fokus(fo, W, px)
    O, st = rechne(I, Hi, ng, px)
    aus = roh[:-4] + '_o.jpg'
    Image.fromarray(O).save(os.path.join(ROOT, aus), quality=88 if fo.get('art') != 'gemeinde' else 85, optimize=True)
    return aus, roh, st


def main():
    FJ = os.path.join(ROOT, 'ort', 'fokus.json'); L = json.load(open(FJ)); NG = json.load(open(os.path.join(ROOT, 'ort', 'neigung.json')))['bilder']
    arg = sys.argv[1:]
    if arg == ['--gemeinde']: namen = [b['name'] for b in L['bilder'] if b.get('art') == 'gemeinde']
    else: namen = arg or [b['name'] for b in L['bilder'] if b.get('art') != 'gemeinde' and os.path.exists(os.path.join(LID, b['name'] + '.npz'))]
    for b in L['bilder']:
        if b['name'] not in namen: continue
        if b['name'] not in NG: print(b['name'], 'ohne Bildversatz, übersprungen'); continue
        if not any(abs(u) + abs(v) > 0 for u, v in NG[b['name']]['k'].values()): continue    # Versatz null: Bild ist schon lagerichtig
        t = time.time(); aus, roh, st = ortho(b, NG[b['name']])
        if b.get('art') == 'gemeinde' and st['boden_verdeckt'] < .0005:                    # Versatz unter 1 Bildpunkt: Original behalten
            os.remove(os.path.join(ROOT, aus)); print(b['name'], 'ohne nennenswerte Änderung', st); continue
        b['datei'] = aus; b['datei_roh'] = roh; b['ortho'] = True
        print(b['name'], aus, st, int(time.time() - t), 's')
    json.dump(L, open(FJ, 'w'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
