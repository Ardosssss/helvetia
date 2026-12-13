#!/usr/bin/env python3
"""Landschaft zwischen den Orten mit 1,56 m je Pixel (Wunsch 12.12.2026): SWISSIMAGE (swisstopo, offene Daten), WMTS Zoom 16 (≈ 1,6 m auf 47° N),
Kacheln 6,4 km mit 4096 px, lb/f_{i}_{j}.jpg (eigener Ordner; f/ sind die Fotos); Spiel: index.json «fein» (Priorität 2 wie w/l_*, als kleineres Bild bevorzugt; eigene Räumgrenze).
Gebiet: Landesgrenze (src/a_core.js BORDER) plus 1 km. Leere Stellen im Ausland aus der 6,25-m-Ebene (w/l_*) gefüllt.
Platz: in Paketen erzeugen, hochladen (upload.py lb), öffentlich per MD5 prüfen, lokal löschen; Fortschritt in ../data/fein_fertig.json.
  cd pipeline && python3 landbild_fein.py [zaehlen | pilot i,j ... | --paket N]"""
import sys, os, io, math, json, hashlib, subprocess
import numpy as np, cv2
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from shapely.geometry import box
import landbild as LB
from geo import lon_of, lat_of
Image.MAX_IMAGE_PIXELS = None
OUT = '../lb/'; S = 6400; Z = 16; PX = 4096; FERTIG = '../data/fein_fertig.json'
WMTS = 'https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/{z}/{x}/{y}.jpeg'
ex = ThreadPoolExecutor(24)
def fx(lon): return (lon + 180) / 360 * 2 ** Z
def fy(lat): return (1 - np.arcsinh(np.tan(np.radians(lat))) / np.pi) / 2 * 2 ** Z
def kachel(i, j):
    lo0, la0, lo1, la1 = lon_of(i * S) - .001, lat_of((j + 1) * S) - .001, lon_of((i + 1) * S) + .001, lat_of(j * S) + .001
    tx0, tx1 = int(fx(lo0)), int(fx(lo1)); ty0, ty1 = int(fy(la1)), int(fy(la0))
    jobs = [(x, y) for y in range(ty0, ty1 + 1) for x in range(tx0, tx1 + 1)]
    datas = list(ex.map(lambda q: LB.holen(WMTS.format(z=Z, x=q[0], y=q[1])), jobs))
    mos = Image.new('RGB', ((tx1 - tx0 + 1) * 256, (ty1 - ty0 + 1) * 256), (255, 255, 255)); miss = 0
    for (x, y), d in zip(jobs, datas):
        if d is None: miss += 1; continue
        try: mos.paste(Image.open(io.BytesIO(d)).convert('RGB'), ((x - tx0) * 256, (y - ty0) * 256))
        except Exception: miss += 1
    mx0, mx1 = (fx(lon_of(i * S)) - tx0) * 256, (fx(lon_of((i + 1) * S)) - tx0) * 256
    lats = lat_of(j * S + (np.arange(PX) + .5) / PX * S); my = (fy(lats) - ty0) * 256
    y0, y1 = int(math.floor(my.min())) - 1, int(math.ceil(my.max())) + 1
    strip = mos.crop((int(round(mx0)), y0, int(round(mx1)), y1)).resize((PX, y1 - y0), Image.LANCZOS); del mos
    o = np.asarray(strip)[np.clip(np.round(my - y0 - .5).astype(int), 0, y1 - y0 - 1)]
    return o, miss, len(jobs)
def fuellen(o, i, j):
    m = LB.leer(o)
    if m.mean() < 1e-5: return o, 0.0
    li, lj = math.floor(i * S / 25600), math.floor(j * S / 25600); lf = f'../w/l_{li}_{lj}.jpg'
    if not os.path.exists(lf): return o, float(m.mean())
    L = Image.open(lf).convert('RGB'); k = 4096 * S / 25600; c0 = (i * S - li * 25600) / 25600 * 4096; r0 = (j * S - lj * 25600) / 25600 * 4096
    F = np.asarray(L.transform((PX, PX), Image.EXTENT, (c0, r0, c0 + k, r0 + k), Image.BICUBIC))
    w = cv2.GaussianBlur(cv2.dilate(m.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=4).astype(np.float32), (0, 0), 3)[..., None]
    return (o * (1 - w) + F * w).clip(0, 255).astype(np.uint8), float(m.mean())
def liste():
    ch = LB.grenze().buffer(-2000); x0, z0, x1, z1 = ch.bounds                               # grenze() hat 3 km Rand, hier 1 km
    return [(i, j) for j in range(math.floor(z0 / S), math.floor(z1 / S) + 1) for i in range(math.floor(x0 / S), math.floor(x1 / S) + 1) if ch.intersects(box(i * S, j * S, (i + 1) * S, (j + 1) * S))]
def erzeugen(i, j, ordner=None):
    """ordner: Zielordner (Standard lb/); landbild_ortho.py legt hier die unveränderten Kacheln für die Dachfarben ab"""
    o, miss, n = kachel(i, j)
    if (o.min(2) > 250).mean() > .97: return None, miss, n, 0
    o, l0 = fuellen(o, i, j); out = os.path.join(ordner or OUT, f'f_{i}_{j}.jpg')
    Image.fromarray(o).save(out + '.tmp', 'JPEG', quality=74, optimize=True, progressive=True); os.replace(out + '.tmp', out); return out, miss, n, l0
def main():
    os.makedirs(OUT, exist_ok=True); T = liste(); D = json.load(open(FERTIG)) if os.path.exists(FERTIG) else {}
    print('Kacheln', len(T), 'fertig', len(D), flush=True)
    if 'zaehlen' in sys.argv: return
    if 'pilot' in sys.argv:
        for a in sys.argv[sys.argv.index('pilot') + 1:]:
            i, j = map(int, a.split(',')); import time; t = time.time(); out, miss, n, l0 = erzeugen(i, j)
            print('pilot', i, j, n, 'WMTS', miss, 'fehlend', os.path.getsize(out) // 1024 if out else 0, 'KB', round(time.time() - t), 's', flush=True)
        return
    N = int(sys.argv[sys.argv.index('--paket') + 1]) if '--paket' in sys.argv else 40
    todo = [t for t in T if f'{t[0]}_{t[1]}' not in D]
    for p in range(0, len(todo), N):
        paket = []
        for i, j in todo[p:p + N]:
            out, miss, n, l0 = erzeugen(i, j)
            if out is None: D[f'{i}_{j}'] = None; continue
            paket.append((i, j, out)); print('f', i, j, n, 'WMTS', miss, 'fehlend', os.path.getsize(out) // 1024, 'KB', 'leer', round(l0, 4), flush=True)
        if paket:
            r = subprocess.run([sys.executable, 'upload.py', 'lb'], capture_output=True, text=True); print(r.stdout.strip().splitlines()[-1] if r.stdout.strip() else r.stderr[-300:], flush=True)
            for i, j, out in paket:
                lok = hashlib.md5(open(out, 'rb').read()).hexdigest()
                pub = hashlib.md5(subprocess.run(['curl', '-s', f'https://pub-fb46c74520864c0ab68934bf502da03f.r2.dev/lb/f_{i}_{j}.jpg?v={lok[:6]}'], capture_output=True).stdout).hexdigest()
                if pub == lok: D[f'{i}_{j}'] = lok; os.remove(out)
                else: print('MD5 ungleich, bleibt lokal', i, j, flush=True)
        json.dump(D, open(FERTIG, 'w')); print('Stand', sum(1 for v in D.values() if v), 'hochgeladen,', len(D), 'erledigt von', len(T), flush=True)
    I = json.load(open('../w/index.json')); I['fein'] = sorted([list(map(int, k.split('_'))) for k, v in D.items() if v])
    json.dump(I, open('../w/index.json', 'w'), ensure_ascii=False, separators=(',', ':')); print('index.json fein', len(I['fein']), flush=True)
if __name__ == '__main__':
    main()
