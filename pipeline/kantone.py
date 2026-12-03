"""Kantonsraster fuer das Ortsbild: jede 500-m-Zelle der Schweiz bekommt die Nummer ihres Kantons.
Grenzen: swissBOUNDARIES3D (swisstopo, OGD). -> ../media/kantone.png (Graustufen, Wert = BFS-Kantonsnummer 1..26, 0 = ausserhalb)"""
import glob, os, zipfile, json, numpy as np, shapely, pyogrio
from PIL import Image
from geo import fetch
D = '../data/grenzen/'; Z = D + 'sb3d.gpkg.zip'
if not os.path.exists(Z): fetch('https://data.geo.admin.ch/ch.swisstopo.swissboundaries3d/swissboundaries3d_2026-01/swissboundaries3d_2026-01_2056_5728.gpkg.zip', Z, timeout=600)
if not glob.glob(D + 'x/**/*.gpkg', recursive=True): zipfile.ZipFile(Z).extractall(D + 'x')
G = glob.glob(D + 'x/**/*.gpkg', recursive=True)[0]
CODES = ['', 'ZH', 'BE', 'LU', 'UR', 'SZ', 'OW', 'NW', 'GL', 'ZG', 'FR', 'SO', 'BS', 'BL', 'SH', 'AR', 'AI', 'SG', 'GR', 'AG', 'TG', 'TI', 'VD', 'VS', 'NE', 'GE', 'JU']
X0, Z0, STEP, NX, NZ = -180000, -118000, 500, 720, 472
def lv95_to_world(c):   # swisstopo-Naeherungsformeln, dann Spielkoordinaten (wie geo.wx/wz)
    y = (c[:, 0] - 2600000) / 1e6; x = (c[:, 1] - 1200000) / 1e6
    lon = (2.6779094 + 4.728982 * y + 0.791484 * y * x + 0.1306 * y * x * x - 0.0436 * y ** 3) * 100 / 36
    lat = (16.9023892 + 3.238272 * x - 0.270978 * y * y - 0.002528 * x * x - 0.0447 * y * y * x - 0.0140 * x ** 3) * 100 / 36
    return np.column_stack([(lon - 8.225) * 76300, -(lat - 46.81) * 111200])
meta, fids, geom, fields = pyogrio.raw.read(G, layer='tlm_kantonsgebiet', columns=['kantonsnummer', 'name'])
nums = fields[0]; gx, gz = np.meshgrid(X0 + (np.arange(NX) + .5) * STEP, Z0 + (np.arange(NZ) + .5) * STEP); ras = np.zeros((NZ, NX), np.uint8)
for n, wkb in zip(nums, geom):
    g = shapely.force_2d(shapely.from_wkb(wkb)); g = shapely.transform(g, lv95_to_world)
    m = shapely.contains_xy(g, gx, gz); ras[m & (ras == 0)] = int(n)
Image.fromarray(ras, 'L').save('../media/kantone.png', optimize=True)
json.dump(dict(codes=CODES, x0=X0, z0=Z0, step=STEP), open('../data/stil/kantone_codes.json', 'w'))
print('Zellen je Kanton', {CODES[i]: int((ras == i).sum()) for i in range(1, 27)})
