#!/usr/bin/env python3
"""Landschaft zwischen den Orten: SWISSIMAGE (swisstopo, offene Daten) mit 6,25 m je Pixel für die ganze Schweiz, wie bisher nur der Kanton
Luzern (nat.py, Stufe lu14). Kacheln 25,6 km, 4096 px, w/l_{i}_{j}.jpg; Spiel: index.json «lu» (Priorität über dem Landesbild 25 m/px).
WMTS Zoom 14 (≈ 6,5 m je Pixel auf 47° N), auf das Spielraster umgerechnet wie nat.reproject. Ohne Zwischenspeicher der WMTS-Kacheln (Platz).
Gebiet: Landesgrenze des Spiels (src/a_core.js BORDER) plus 3 km. Vorhandene Kacheln bleiben.
  cd pipeline && python3 landbild.py [zaehlen]"""
import sys, os, io, math, re, json
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from shapely.geometry import Polygon, box
from geo import lon_of, lat_of, wx, wz, opener
Image.MAX_IMAGE_PIXELS = None
OUT = '../w/'; S = 25600; Z = 14; PX = 4096
WMTS = 'https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/{z}/{x}/{y}.jpeg'
ex = ThreadPoolExecutor(16)
def fx(lon, z): return (lon + 180) / 360 * 2 ** z
def fy(lat, z): return (1 - np.arcsinh(np.tan(np.radians(lat))) / np.pi) / 2 * 2 ** z
def holen(url, tries=4):
    import time
    for k in range(tries):
        try: return opener.open(url, timeout=60).read()
        except Exception as e:
            if '404' in str(e): return None
            time.sleep(1.5 * (k + 1))
    return None
def mosaik(lo0, la0, lo1, la1):
    tx0, tx1 = int(fx(lo0, Z)), int(fx(lo1, Z)); ty0, ty1 = int(fy(la1, Z)), int(fy(la0, Z))
    jobs = [(x, y) for y in range(ty0, ty1 + 1) for x in range(tx0, tx1 + 1)]
    datas = list(ex.map(lambda q: holen(WMTS.format(z=Z, x=q[0], y=q[1])), jobs))
    mos = Image.new('RGB', ((tx1 - tx0 + 1) * 256, (ty1 - ty0 + 1) * 256), (255, 255, 255)); miss = 0
    for (x, y), d in zip(jobs, datas):
        if d is None: miss += 1; continue
        try: mos.paste(Image.open(io.BytesIO(d)).convert('RGB'), ((x - tx0) * 256, (y - ty0) * 256))
        except Exception: miss += 1
    return mos, tx0, ty0, miss, len(jobs)
def reproject(mos, tx0, ty0, x0, z0):
    lo0, lo1 = lon_of(x0), lon_of(x0 + S); mx0, mx1 = (fx(lo0, Z) - tx0) * 256, (fx(lo1, Z) - tx0) * 256
    lats = lat_of(z0 + (np.arange(PX) + .5) / PX * S); my = (fy(lats, Z) - ty0) * 256
    y0, y1 = int(math.floor(my.min())) - 1, int(math.ceil(my.max())) + 1
    strip = mos.crop((int(round(mx0)), y0, int(round(mx1)), y1)).resize((PX, (y1 - y0)), Image.LANCZOS)
    rows = np.clip(np.round(my - y0 - .5).astype(int), 0, y1 - y0 - 1)
    return np.asarray(strip)[rows]
def grenze():
    t = open('../src/a_core.js', encoding='utf8').read(); m = re.search(r'const BORDER = (\[\[.*?\]\]);', t)
    return Polygon([(wx(lo), wz(la)) for lo, la in json.loads(m.group(1))]).buffer(3000)
def main():
    ch = grenze(); x0, z0, x1, z1 = ch.bounds
    T = [(i, j) for i in range(math.floor(x0 / S), math.floor(x1 / S) + 1) for j in range(math.floor(z0 / S), math.floor(z1 / S) + 1) if ch.intersects(box(i * S, j * S, (i + 1) * S, (j + 1) * S))]
    neu = [(i, j) for i, j in T if not os.path.exists(OUT + f'l_{i}_{j}.jpg')]
    print('Kacheln', len(T), 'neu', len(neu), flush=True)
    if 'zaehlen' in sys.argv: return
    for i, j in neu:
        out = OUT + f'l_{i}_{j}.jpg'
        mos, tx0, ty0, miss, n = mosaik(lon_of(i * S) - .003, lat_of((j + 1) * S) - .003, lon_of((i + 1) * S) + .003, lat_of(j * S) + .003)
        o = reproject(mos, tx0, ty0, i * S, j * S); del mos
        if (o.min(2) > 250).mean() > .97: print('leer', i, j, flush=True); continue          # ausserhalb der Abdeckung: keine Kachel
        Image.fromarray(o).save(out + '.tmp', 'JPEG', quality=74, optimize=True, progressive=True); os.replace(out + '.tmp', out)
        print('l', i, j, n, 'WMTS-Kacheln', miss, 'fehlend', os.path.getsize(out) // 1024, 'KB', flush=True)
    I = json.load(open(OUT + 'index.json')); alt = len(I['lu'])
    I['lu'] = sorted([int(v) for v in f[2:-4].split('_')] for f in os.listdir(OUT) if f.startswith('l_') and f.endswith('.jpg'))
    json.dump(I, open(OUT + 'index.json', 'w'), ensure_ascii=False, separators=(',', ':')); print('index.json lu', alt, '->', len(I['lu']), flush=True)
if __name__ == '__main__':
    main()
