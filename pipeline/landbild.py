#!/usr/bin/env python3
"""Landschaft zwischen den Orten: SWISSIMAGE (swisstopo, offene Daten) mit 6,25 m je Pixel für die ganze Schweiz, wie bisher nur der Kanton
Luzern (nat.py, Stufe lu14). Kacheln 25,6 km, 4096 px, w/l_{i}_{j}.jpg; Spiel: index.json «lu» (Priorität über dem Landesbild 25 m/px).
WMTS Zoom 14 (≈ 6,5 m je Pixel auf 47° N), auf das Spielraster umgerechnet wie nat.reproject. Ohne Zwischenspeicher der WMTS-Kacheln (Platz).
Gebiet: Landesgrenze des Spiels (src/a_core.js BORDER) plus 3 km. Vorhandene Kacheln bleiben.
  cd pipeline && python3 landbild.py [zaehlen | reparieren]
Leere Stellen im Ausland (reinweiss ohne Struktur) werden aus der Landesebene 25 m bzw. dem Landesbild 91 m gefüllt (fuellen)."""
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
def leer(a):
    """Stellen ohne WMTS-Bild (Ausland): reinweiss und ohne Struktur (Schnee hat Struktur)"""
    import cv2
    g = a.min(2).astype(np.float32); sd = np.sqrt(np.maximum(cv2.blur(g * g, (7, 7)) - cv2.blur(g, (7, 7)) ** 2, 0)); return (g >= 250) & (sd < 1.5)
def fuellen(o, i, j):
    """Leere Stellen aus der Landesebene 25 m (w/n_*.jpg), sonst aus dem Landesbild 91 m (w/ortho.jpg); weicher Rand"""
    import cv2
    m = leer(o)
    if m.mean() < 1e-5: return o, 0.0, 0.0
    nf = OUT + f'n_{i // 4}_{j // 4}.jpg'
    if os.path.exists(nf): n = np.asarray(Image.open(nf).convert('RGB')); k = n.shape[0] // 4; F = cv2.resize(n[(j % 4) * k:(j % 4 + 1) * k, (i % 4) * k:(i % 4 + 1) * k], (PX, PX), interpolation=cv2.INTER_CUBIC)
    else: F = np.full_like(o, 255)                                                          # keine Kachel der Landesebene hier
    rest = leer(F) & m
    if rest.any():                                                                          # Landesbild: MAP0 wie im Spiel (src/e_game.js)
        M0 = dict(x0=-186582.5, z0=-125312, w=373600, h=251200); O = Image.open(OUT + 'ortho.jpg').convert('RGB'); W0, H0 = O.size
        c0, c1 = (i * S - M0['x0']) / M0['w'] * W0, ((i + 1) * S - M0['x0']) / M0['w'] * W0; r0, r1 = (j * S - M0['z0']) / M0['h'] * H0, ((j + 1) * S - M0['z0']) / M0['h'] * H0
        G = np.asarray(O.transform((PX, PX), Image.EXTENT, (c0, r0, c1, r1), Image.BICUBIC)); F = np.where(rest[..., None] & ~leer(G)[..., None], G, F)
    w = cv2.GaussianBlur(cv2.dilate(m.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=4).astype(np.float32), (0, 0), 3)[..., None]
    out = (o * (1 - w) + F * w).clip(0, 255).astype(np.uint8); return out, float(m.mean()), float(leer(out).mean())
def grenze():
    t = open('../src/a_core.js', encoding='utf8').read(); m = re.search(r'const BORDER = (\[\[.*?\]\]);', t)
    return Polygon([(wx(lo), wz(la)) for lo, la in json.loads(m.group(1))]).buffer(3000)
def main():
    ch = grenze(); x0, z0, x1, z1 = ch.bounds
    T = [(i, j) for i in range(math.floor(x0 / S), math.floor(x1 / S) + 1) for j in range(math.floor(z0 / S), math.floor(z1 / S) + 1) if ch.intersects(box(i * S, j * S, (i + 1) * S, (j + 1) * S))]
    neu = [(i, j) for i, j in T if not os.path.exists(OUT + f'l_{i}_{j}.jpg')]
    print('Kacheln', len(T), 'neu', len(neu), flush=True)
    if 'zaehlen' in sys.argv: return
    if 'reparieren' in sys.argv:                                                            # vorhandene Kacheln: leere Stellen füllen
        for i, j in T:
            out = OUT + f'l_{i}_{j}.jpg'
            if not os.path.exists(out): continue
            o = np.asarray(Image.open(out).convert('RGB')); o2, l0, l1 = fuellen(o, i, j)
            if l0 < 1e-5: continue
            Image.fromarray(o2).save(out + '.tmp', 'JPEG', quality=74, optimize=True, progressive=True); os.replace(out + '.tmp', out); print('gefüllt', i, j, 'leer vorher', round(l0, 4), 'nachher', round(l1, 4), flush=True)
        return
    for i, j in neu:
        out = OUT + f'l_{i}_{j}.jpg'
        mos, tx0, ty0, miss, n = mosaik(lon_of(i * S) - .003, lat_of((j + 1) * S) - .003, lon_of((i + 1) * S) + .003, lat_of(j * S) + .003)
        o = reproject(mos, tx0, ty0, i * S, j * S); del mos
        if (o.min(2) > 250).mean() > .97: print('leer', i, j, flush=True); continue          # ausserhalb der Abdeckung: keine Kachel
        o, l0, l1 = fuellen(o, i, j)
        Image.fromarray(o).save(out + '.tmp', 'JPEG', quality=74, optimize=True, progressive=True); os.replace(out + '.tmp', out)
        print('l', i, j, n, 'WMTS-Kacheln', miss, 'fehlend', os.path.getsize(out) // 1024, 'KB', flush=True)
    I = json.load(open(OUT + 'index.json')); alt = len(I['lu'])
    I['lu'] = sorted([int(v) for v in f[2:-4].split('_')] for f in os.listdir(OUT) if f.startswith('l_') and f.endswith('.jpg'))
    json.dump(I, open(OUT + 'index.json', 'w'), ensure_ascii=False, separators=(',', ':')); print('index.json lu', alt, '->', len(I['lu']), flush=True)
if __name__ == '__main__':
    main()
