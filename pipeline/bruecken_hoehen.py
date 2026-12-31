"""Fahrbahnhöhen der Brücken messen (für bruecken.py): ../data/bruecken/mess.npz
Aufruf: INDEX=<Regionenindex> python3 bruecken_hoehen.py liste | messen; mit BAHN=1 die Bahnbrücken aus ../bahn/ (mess_bahn.npz), mit FELD=1 die Feldwegbrücken von bruecken_feld.py (mess_feld.npz)
Quellen: swisstopo (OGD) swissSURFACE3D Raster 0,5 m (enthält die Brückenfahrbahnen) längs jeder Brücke alle 4 m an drei Stellen quer, swissALTI3D 2 m (Gelände) an denselben Stellen und bis 9 m vor den Enden.
Gelesen werden nur die Bildblöcke um die Brücken."""
import collections, json, math, os, sys, time, threading
from concurrent.futures import ThreadPoolExecutor
import numpy as np
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='2', GDAL_HTTP_TIMEOUT='60', GDAL_HTTP_USERAGENT='helvetia-geodaten/1.0 (Spielprojekt; Brueckenhoehen)', GDAL_CACHEMAX='256', VSI_CACHE='FALSE', CPL_VSIL_CURL_CACHE_SIZE='33554432')
from portale import lv
from baeume_ch import stac
from geo import REG
HIER = os.path.dirname(os.path.abspath(__file__)); D = HIER + '/../data/bruecken/'; ALT = HIER + '/../data/portale/alti/'; os.makedirs(D, exist_ok=True)
SCH, VOR = 4., (3., 6., 9.); BAHN, FELD = bool(os.environ.get('BAHN')), bool(os.environ.get('FELD')); NAME = 'mess_bahn' if BAHN else 'mess_feld' if FELD else 'mess'
def regionen(): return [tuple(q[:2]) for q in json.load(open(os.environ['INDEX']))['regions']]
def stuecke():
    """[ix, iz, Schlüssel (x0, z0, x1, z1 in dm), Breite, Punkte in m]"""
    if FELD:
        for a in json.load(open(D + 'feld.json')): yield a[0], a[1], (a[4], a[5], a[-2], a[-1]), 6, a[2] / 10, [(a[0] * REG + a[i] / 10, a[1] * REG + a[i + 1] / 10) for i in range(4, len(a) - 1, 2)]
        return
    if BAHN:                                                                      # Gleise stehen an der Regionsgrenze in beiden Dateien: einmal messen
        ges = set()
        for ix, iz in regionen():
            f = f'{HIER}/../bahn/{ix}_{iz}.json'
            for e in (json.load(open(f)).get('g') or []) if os.path.exists(f) else []:
                k = (ix * 80000 + e[2], iz * 80000 + e[3], ix * 80000 + e[-2], iz * 80000 + e[-1])
                if not e[0] & 1 or k in ges: continue
                ges.add(k); yield ix, iz, (e[2], e[3], e[-2], e[-1]), 20 + (e[0] & 4), 4.4 if e[1] > 1200 else 3.6, [(ix * REG + e[i] / 10, iz * REG + e[i + 1] / 10) for i in range(2, len(e) - 1, 2)]
        return
    for ix, iz in regionen():
        for a in json.load(open(f'{HIER}/../data/portale/r/{ix}_{iz}.json'))['roads']:
            if a[1] & 1: yield ix, iz, (a[6], a[7], a[-2], a[-1]), a[0], a[3] / 10, [(ix * REG + a[i] / 10, iz * REG + a[i + 1] / 10) for i in range(6, len(a) - 1, 2)]
def liste():
    f = D + 'liste.json'
    if os.path.exists(f): return json.load(open(f))
    R = regionen(); L = [{}, {}]
    with ThreadPoolExecutor(8) as ex:
        for k, (c, s) in enumerate((('ch.swisstopo.swisssurface3d-raster', '_0.5_2056_5728.tif'), ('ch.swisstopo.swissalti3d', '_2_2056_5728.tif'))):
            for o in ex.map(lambda r: stac(c, s, r), R):
                for q, v in o.items():
                    if q not in L[k] or v[0] > L[k][q][0]: L[k][q] = v
            print(c, len(L[k]), flush=True)
    json.dump(L, open(f, 'w')); return L
def stellen():
    """je Stück: Stellen s längs (auch vor und nach dem Stück), quer -1/4, 0, 1/4 der Breite. Ergebnis: Kopf je Stück, Punkte x, z"""
    K = []; X = []; Z = []; n = 0
    for ix, iz, k, cls, w, P in stuecke():
        c = [0.]
        for a, b in zip(P, P[1:]): c.append(c[-1] + math.dist(a, b))
        L = c[-1]
        if L < .3: continue
        m = max(2, int(math.ceil(L / SCH))); S = [-v for v in VOR[::-1]] + [L * i / m for i in range(m + 1)] + [L + v for v in VOR]; q = max(.4, w / 4)
        for s in S:
            t = min(max(s, 0), L); i = 0
            while i < len(P) - 2 and c[i + 1] < t: i += 1
            d = c[i + 1] - c[i] or 1; tx, tz = (P[i + 1][0] - P[i][0]) / d, (P[i + 1][1] - P[i][1]) / d; x, z = P[i][0] + tx * (s - c[i]), P[i][1] + tz * (s - c[i])
            for g in (-q, 0, q): X.append(x - tz * g); Z.append(z + tx * g)
        K.append((ix, iz, *k, cls, w, L, n, len(S))); n += len(S)
    return np.array(K), np.array(X), np.array(Z)
def messen():
    import rasterio
    from rasterio.windows import Window
    dsm, dtm = liste(); K, X, Z = stellen(); E, N = lv(X, Z); km = np.stack([E // 1000, N // 1000], 1).astype(int); print('Stücke', len(K), 'Punkte', len(X), flush=True)
    A = [np.full(len(X), np.nan, np.float32) for _ in (0, 1)]; o = np.lexsort((km[:, 1], km[:, 0])); g = np.flatnonzero(np.any(np.diff(km[o], axis=0) != 0, axis=1)) + 1; G = np.split(o, g); T0 = time.time(); z = [0, 0, 0]; sch = threading.Lock(); nur = int(os.environ.get('NUR', 0))
    def bild(q, I, pfad):
        with rasterio.open(pfad) as r:
            l, _, _, t = r.bounds; a = r.res[0]; c = ((E[I] - l) / a).astype(int); y = ((t - N[I]) / a).astype(int); ok = (c >= 0) & (y >= 0) & (c < r.width) & (y < r.height); bh, bw = r.block_shapes[0]; B = collections.defaultdict(list)
            for i in np.flatnonzero(ok): B[y[i] // bh, c[i] // bw].append(i)
            for (by, bx), J in B.items():
                J = np.array(J); d = r.read(1, window=Window(bx * bw, by * bh, min(bw, r.width - bx * bw), min(bh, r.height - by * bh))); v = d[y[J] - by * bh, c[J] - bx * bw].astype(np.float32); v[v < -100] = np.nan; A[q][I[J]] = v
    def eine(I):
        e, n = km[I[0]]; k = f'{e}-{n}'
        for q, L in ((0, dsm), (1, dtm)):
            if k not in L: z[2] += 1; continue
            lok = f'{ALT}{k}.tif'; p = lok if q and os.path.exists(lok) else '/vsicurl/' + L[k][1]
            for v in range(3):
                try: bild(q, I, p); break
                except Exception as ex:
                    if v == 2: z[1] += 1; print('  Fehler', k, q, str(ex)[:90], flush=True)
                    time.sleep(1 + 3 * v)
        with sch:
            z[0] += 1
            if z[0] % 500 == 0: print(z[0], 'von', len(G), 'Kacheln', round(time.time() - T0), 's, Fehler', z[1], 'ohne Daten', z[2], flush=True)
    if nur: G = G[::max(1, len(G) // nur)][:nur]
    with ThreadPoolExecutor(int(os.environ.get('FAEDEN', 24))) as ex: list(ex.map(eine, G))
    np.savez_compressed(D + ('probe.npz' if nur else NAME + '.npz'), K=K, dsm=A[0].reshape(-1, 3), dtm=A[1].reshape(-1, 3)); print('fertig', z, round(time.time() - T0), 's', 'DSM', round(float(np.isfinite(A[0]).mean()), 3), 'DTM', round(float(np.isfinite(A[1]).mean()), 3))
if __name__ == '__main__': {'liste': liste, 'messen': messen}[sys.argv[1]]()
