#!/usr/bin/env python3
"""Echte Einzelbäume für die ganze Schweiz (Regionen ohne Bäume aus trees.py).

Wie trees.py: Oberflächenmodell swissSURFACE3D Raster minus Geländemodell swissALTI3D (2 m), Gebäude ausgespart, Kronen-
spitzen als lokale Maxima (ab 3,5 m), Nadelbaum, wenn die Krone spitz ist. Unterschiede:
- Oberflächenmodell nur die 1-m-Stufe des COG (Übersicht im selben TIFF, per HTTP-Bereichsabfrage gelesen, etwa ein Viertel
  der Daten). Probe Bern 2597-1194: 95 % der Bäume decken sich mit der vollen Auflösung (≤ 2 m), 6 % weniger Bäume.
- Gebäude aus den Spielregionen (r/*.b3z und Grundrisse ohne Vermessungsdach aus r/*.json), 2 m Rand.
- Farbprobe (nur Grünes oder Schatten, keine Kräne/Masten) aus den unveränderten Landschaftskacheln 1,56 m (data/lb_roh).
- Zusätzlich gegen Fehlstellen: Krone mindestens 0,8 m über der Umgebung (7 m), nicht grau/weiss (Fels, Eis), unter 2350 m ü. M.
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
    regs = {tuple(r) for r in json.load(open(D + 'regions.json'))}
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


def kachel(key, T):
    f = OUT + key + '.npz'
    if os.path.exists(f): return key, 'da'
    e, n = map(int, key.split('-'))
    try: dsm = lesen(T['dsm'], 0); dtm = lesen(T['dtm'])
    except Exception as ex: return key, 'Fehler ' + str(ex)[:120]
    if dsm.shape != (1000, 1000) or dtm.shape != (500, 500): return key, f'Form {dsm.shape} {dtm.shape}'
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


def schreiben():
    Z = ziel_regionen(); trees = {}
    for f in glob.glob(OUT + '*.npz'):
        a = np.load(f)
        for x, z, h, fir in zip(a['x'], a['z'], a['h'], a['fir']):
            k = (math.floor(x / REG), math.floor(z / REG))
            if k in Z: trees.setdefault(k, []).append((float(x), float(z), float(h), bool(fir)))
    rnd = random.Random(7); tot = 0; regs = set(); groesse = 0
    for (ix, iz), L in sorted(trees.items()):
        ch = {}
        for x, z, h, fir in L: ch.setdefault((min(19, int((x - ix * REG) // CH)), min(19, int((z - iz * REG) // CH))), []).append((x, z, h, fir))
        hd = [0x31455254, len(ch)]; pay = []; off = 0
        for (ci, cj), C in sorted(ch.items()):
            rnd.shuffle(C); grow = 1.0
            if len(C) > CAP: grow = min(1.6, math.sqrt(len(C) / CAP)); C = C[:CAP]                  # dichter Wald: weniger, dafür breitere Kronen (wie trees.py)
            for x, z, h, fir in C:
                r = (min(4.0, max(1.2, .7 + .13 * h)) if fir else min(7.5, max(1.6, .9 + .22 * h))) * grow
                pay += [min(1599, int((x - ix * REG - ci * CH) * 4)), min(1599, int((z - iz * REG - cj * CH) * 4)), min(255, round(h * 4)) | min(63, round(r * 4)) << 8 | (1 if fir else 0) << 14]
            hd += [ci | cj << 8, len(C), off, 0]; off += len(C) * 3; tot += len(C)
        b = zlib.compress(np.array(hd, dtype='<u4').tobytes() + np.array(pay, dtype='<u2').tobytes(), 9); open(f'../r/{ix}_{iz}.trz', 'wb').write(b); regs.add((ix, iz)); groesse += len(b)
    ip = '../w/index.json'; idx = json.load(open(ip)); alt = sum(1 for r in idx['regions'] if len(r) > 3 and r[3])
    idx['regions'] = [[r[0], r[1], r[2] if len(r) > 2 else 0, 1 if (len(r) > 3 and r[3]) or (r[0], r[1]) in regs else 0] for r in idx['regions']]
    json.dump(idx, open(ip, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('geschrieben', tot, 'Bäume in', len(regs), 'Regionen,', round(groesse / 1e6, 1), 'MB; Regionen mit Bäumen', alt, '->', sum(1 for r in idx['regions'] if r[3]), flush=True)


if __name__ == '__main__':
    a = sys.argv[1] if len(sys.argv) > 1 else ''
    if a == 'liste': liste()
    elif a == 'probe':
        T = json.load(open(LISTE)); os.makedirs(OUT, exist_ok=True)
        for k in sys.argv[2:]: t = time.time(); print(k, kachel(k, T[k]), round(time.time() - t, 1), 's', flush=True)
    elif a == 'lauf': lauf()
    elif a == 'schreiben': schreiben()
    else: print(__doc__)
