"""Fokusgebiet mit Luftbild in voller Auflösung: SWISSIMAGE 10 cm (© swisstopo, offene Daten) auf Spielkoordinaten umgerechnet.
Ergebnis: z/f_{name}.jpg (4096 px, gleiche Lage wie die übrigen Luftbildkacheln: oben = Norden = kleineres z) und ort/fokus.json (Liste der Fokusbilder).
Das Spiel legt das Bild auf Gelände und Dächer, wo es feiner ist als die 0,39-m-Kacheln (src/umgebung.js, b_world.js pickImg).
Aufruf: cd pipeline && python3 fokus.py chappelhof -2113.7 -43857.5 210 (weitere: beromuenster -2491.7 -43994.1, gunzwil -3465.1 -44565.4, neudorf -1167.5 -40844.3, schwarzenbach -1058.6 -47028.2)"""
import os, sys, json, math, urllib.request, time
import numpy as np, tifffile
from PIL import Image
from scipy import ndimage
from pyproj import Transformer
from geo import lon_of, lat_of
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
name, cx, cz, R = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4]); N = 4096
TO95 = Transformer.from_crs(4326, 2056, always_xy=True)
x0, z0, x1, z1 = cx - R, cz - R, cx + R, cz + R
# Abbildung Spiel -> LV95 auf einem groben Gitter, dazwischen linear (über 420 m genauer als 1 cm)
G = 65; gx = np.linspace(x0, x1, G); gz = np.linspace(z0, z1, G); GX, GZ = np.meshgrid(gx, gz)
GE, GN = TO95.transform(lon_of(GX), lat_of(GZ))
kach = {(int(e // 1000), int(n // 1000)) for e, n in zip(GE.ravel(), GN.ravel())}
SI = os.path.join(ROOT, 'data', 'swissimage10'); os.makedirs(SI, exist_ok=True); bild = {}
for e, n in sorted(kach):
    f = os.path.join(SI, f'swissimage-dop10_2024_{e}-{n}_0.1_2056.tif')
    if not os.path.exists(f):
        url = f'https://data.geo.admin.ch/ch.swisstopo.swissimage-dop10/swissimage-dop10_2024_{e}-{n}/swissimage-dop10_2024_{e}-{n}_0.1_2056.tif'
        for v in range(3):
            try: urllib.request.urlretrieve(url, f + '.tmp'); os.replace(f + '.tmp', f); break
            except Exception as ex: print('Versuch', v + 1, ex); time.sleep(3)
    bild[(e, n)] = tifffile.imread(f)[..., :3]
print('Kacheln', sorted(kach))
# Zielpixel -> LV95 (bilinear aus dem Gitter) -> Quellpixel
u = np.linspace(0, G - 1, N); UU, VV = np.meshgrid(u, u)
E = ndimage.map_coordinates(GE, [VV, UU], order=1); Nn = ndimage.map_coordinates(GN, [VV, UU], order=1)
out = np.zeros((N, N, 3), np.uint8)
for (e, n), a in bild.items():
    m = (E >= e * 1000) & (E < e * 1000 + 1000) & (Nn >= n * 1000) & (Nn < n * 1000 + 1000)
    if not m.any(): continue
    px = (E[m] - e * 1000) * 10 - .5; py = (n * 1000 + 1000 - Nn[m]) * 10 - .5
    for c in range(3): out[..., c][m] = ndimage.map_coordinates(a[..., c], [py, px], order=1, mode='nearest')
os.makedirs(os.path.join(ROOT, 'z'), exist_ok=True)
Image.fromarray(out).save(os.path.join(ROOT, 'z', f'f_{name}.jpg'), quality=88, optimize=True)
fp = os.path.join(ROOT, 'ort', 'fokus.json'); L = json.load(open(fp)) if os.path.exists(fp) else {'v': 1, 'bilder': []}
L['bilder'] = [b for b in L['bilder'] if b['name'] != name] + [{'name': name, 'datei': f'z/f_{name}.jpg', 'x0': round(x0, 2), 'z0': round(z0, 2), 'x1': round(x1, 2), 'z1': round(z1, 2), 'px': N,
    'quelle': 'SWISSIMAGE 10 cm, Befliegung 2024, © swisstopo (offene Daten), auf Spielkoordinaten umgerechnet (pipeline/fokus.py)'}]
json.dump(L, open(fp, 'w'), ensure_ascii=False, indent=1)
if not os.environ.get('SI_BEHALTEN'):                                             # Kacheln (je rund 70 MB) wieder löschen
    for e, n in kach:
        f = os.path.join(SI, f'swissimage-dop10_2024_{e}-{n}_0.1_2056.tif')
        if os.path.exists(f): os.remove(f)
print('geschrieben', f'z/f_{name}.jpg', os.path.getsize(os.path.join(ROOT, 'z', f'f_{name}.jpg')) // 1000, 'KB')
