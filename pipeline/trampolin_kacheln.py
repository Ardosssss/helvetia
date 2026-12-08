"""Trampolin-Kandidaten in allen SWISSIMAGE-10-cm-Kacheln der vier Ortsteile (Beromünster, Gunzwil, Neudorf, Schwarzenbach) für die Sichtprüfung.
Kacheln: wie umgebung.py (mindestens 40 GWR-Gebäude der Ortsteile), Liste aus data/beromuenster/si10/*.json. Jede Kachel wird geladen, ausgewertet und wieder gelöscht.
Suche: pipeline/trampolin_suche.py (runde dunkle Matte, Garten rundum, nicht auf Häusern, höchstens 40 m vom nächsten Haus).
Ausgabe: data/beromuenster/tramp10/{e}-{n}.json (Kandidaten [x, z, Radius, Rundheit, Polsterfarbe, Grünanteil]) und {e}-{n}.jpg (Ausschnitte 12 m, nummeriert).
Aufruf: cd pipeline && python3 trampolin_kacheln.py"""
import os, sys, json, math, zlib, time, glob, urllib.request
import numpy as np, tifffile
from PIL import Image, ImageDraw
from scipy import ndimage
from shapely.geometry import LineString, MultiPoint, box
from shapely.ops import polygonize, unary_union
from shapely.strtree import STRtree
from pyproj import Transformer
from geo import wx, wz, lon_of, lat_of
from trampolin_suche import suche
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SI = os.path.join(ROOT, 'data', 'swissimage10'); OUT = os.path.join(ROOT, 'data', 'beromuenster', 'tramp10'); os.makedirs(SI, exist_ok=True); os.makedirs(OUT, exist_ok=True)
TO84 = Transformer.from_crs(2056, 4326, always_xy=True); TO95 = Transformer.from_crs(4326, 2056, always_xy=True)
KACHELN = sorted(tuple(int(v) for v in os.path.basename(f)[:-5].split('-')) for f in glob.glob(os.path.join(ROOT, 'data', 'beromuenster', 'si10', '*.json')))
def lese_b3z(ix, iz):
    raw = zlib.decompress(open(os.path.join(ROOT, 'r', f'{ix}_{iz}.b3z'), 'rb').read()); h = np.frombuffer(raw, '<u4', 2); nC = int(h[1])
    dr = np.frombuffer(raw, '<u4', nC * 4, 8).reshape(nC, 4); U = np.frombuffer(raw, '<u2', offset=8 + nC * 16).astype(np.int64); out = []
    for c in dr:
        p = int(c[2])
        for _ in range(int(c[1])):
            nV, nT, nE, nI = (int(U[p + k]) for k in range(2, 6))
            bx = (U[p + 6] + U[p + 7] * 65536 - 100000) / 10; bz = (U[p + 8] + U[p + 9] * 65536 - 100000) / 10
            v0 = p + 12; V = np.array([(bx + U[v0 + i * 3] / 10 + ix * 8000, bz + U[v0 + i * 3 + 2] / 10 + iz * 8000) for i in range(nV)])
            t0 = v0 + nV * 3; e0 = t0 + nT * 3; E = U[e0:e0 + nE * 2].reshape(-1, 2); p = e0 + nE * 2 + nI * 2; out.append((V, E))
    return out
FP = []
for ix, iz in [(-1, -7), (-1, -6), (-1, -5), (0, -7), (0, -6), (0, -5)]:
    if not os.path.exists(os.path.join(ROOT, 'r', f'{ix}_{iz}.b3z')): continue
    for V, E in lese_b3z(ix, iz):
        if len(V) < 3: continue
        ls = [LineString([tuple(V[a]), tuple(V[b])]) for a, b in E if a != b]; P = list(polygonize(unary_union(ls))) if ls else []
        G = unary_union(P).buffer(0) if P else MultiPoint([tuple(v) for v in V]).convex_hull
        if G.area > 2: FP.append(G)
tree = STRtree(FP); print('Grundrisse', len(FP), '| Kacheln', len(KACHELN))
PX = 5.0                                                                        # 0,2 m
for e, n in KACHELN:
    oj = os.path.join(OUT, f'{e}-{n}.json')
    if os.path.exists(oj): continue
    f = os.path.join(SI, f'swissimage-dop10_2024_{e}-{n}_0.1_2056.tif'); t0 = time.time()
    if not os.path.exists(f):
        url = f'https://data.geo.admin.ch/ch.swisstopo.swissimage-dop10/swissimage-dop10_2024_{e}-{n}/swissimage-dop10_2024_{e}-{n}_0.1_2056.tif'
        for v in range(3):
            try: urllib.request.urlretrieve(url, f + '.tmp'); os.replace(f + '.tmp', f); break
            except Exception as ex: print('Versuch', v + 1, str(ex)[:60]); time.sleep(3 * (v + 1))
        else: print('Kachel fehlt', e, n); continue
    voll = tifffile.imread(f)[..., :3]; a = voll.reshape(5000, 2, 5000, 2, 3).mean(axis=(1, 3))
    img = Image.new('L', (5000, 5000), 0); dr = ImageDraw.Draw(img)
    lo0, la0 = TO84.transform(e * 1000 - 20, n * 1000 - 20); lo1, la1 = TO84.transform(e * 1000 + 1020, n * 1000 + 1020)
    for q in tree.query(box(wx(lo0), wz(la1), wx(lo1), wz(la0))):
        for gg in getattr(FP[q], 'geoms', [FP[q]]):
            xs, zs = np.array(gg.exterior.coords).T; E_, N_ = TO95.transform(lon_of(xs), lat_of(zs)); dr.polygon(list(zip((E_ - e * 1000) * PX, (n * 1000 + 1000 - N_) * PX)), fill=255)
    haus = np.asarray(img) > 0
    nah = ndimage.distance_transform_edt(~haus) / PX <= 40                     # Gärten: höchstens 40 m vom nächsten Haus
    haus = ndimage.binary_dilation(haus, iterations=3) | ~nah
    K = suche(a, PX, haus, min_rund=13, min_innen=.7, min_gruen=.15)
    res = []
    for i, j, R, rund, pol, gu in K:
        E_, N_ = e * 1000 + (j + .5) / PX, n * 1000 + 1000 - (i + .5) / PX; lo, la = TO84.transform(E_, N_)
        res.append([round(float(wx(lo)), 2), round(float(wz(la)), 2), R, rund, pol, gu, int(i * 2), int(j * 2)])
    json.dump({'kachel': [e, n], 'kandidaten': res}, open(oj, 'w'))
    T = 110; cols = 10; rows = max(1, (len(res) + cols - 1) // cols); sh = Image.new('RGB', (cols * T, rows * T), 'white'); d = ImageDraw.Draw(sh)
    for k, c in enumerate(res):
        yi, xj = c[6], c[7]; w = 60
        cr = Image.fromarray(np.ascontiguousarray(voll[max(0, yi - w):yi + w, max(0, xj - w):xj + w])).resize((T, T)); sh.paste(cr, ((k % cols) * T, (k // cols) * T)); d.text(((k % cols) * T + 2, (k // cols) * T + 1), str(k), fill='yellow')
    sh.save(os.path.join(OUT, f'{e}-{n}.jpg'), quality=85)
    del voll, a; os.remove(f)
    print(e, n, 'Kandidaten', len(res), round(time.time() - t0), 's', flush=True)
print('fertig')
