#!/usr/bin/env python3
"""Luftbild 20 cm für die übrigen Siedlungsgebiete der Gemeinde Beromünster (ausserhalb der fünf 10-cm-Fokusbilder).

Quelle: SWISSIMAGE 10 cm (© swisstopo, offene Daten), neuestes Jahr je km-Kachel, gelesen als Ausschnitt aus der COG-Datei
(Bereichsabfrage, Übersichtsstufe 20 cm), auf Spielkoordinaten umgerechnet wie pipeline/fokus.py.
Kacheln: 420 × 420 m auf dem Raster x // 420, z // 420 (Spielkoordinaten), mit mindestens 10 Häusern aus ort/beromuenster.json.
Je Kachel 2048 px (20,5 cm). 20 statt 10 cm, weil das Spiel im Umkreis der Kamera mehrere solcher Bilder zugleich hält (Grafikspeicher).

Bildversatz der Dächer (ort/neigung.json): je 140-m-Feld aus kamine_lidar.py --nur-gemeinde (data/beromuenster/lidar/gemeinde.json),
verlässliche Felder oder Median der verlässlichen im Umkreis von 600 m. Das 140-m-Raster ist an derselben Stelle verankert (x // 140).

  cd pipeline && python3 kamine_lidar.py --nur-gemeinde && python3 gemeinde_bilder.py
Ausgabe: z/g_<i>_<j>.jpg, Einträge mit art 'gemeinde' in ort/fokus.json, Bildversatz in ort/neigung.json
"""
import os, sys, json, math, collections
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kamine_lidar import bild_url, lv, verlaesslich, ROOT, CACHE
W, N, MIN_H = 420.0, 2048, 10

def kacheln(H, FO):
    T = collections.Counter()
    for key, L in H['haeuser'].items():
        ix, iz = map(int, key.split('_'))
        for h in L:
            x = ix * 8000 + h[1] / 10; z = iz * 8000 + h[2] / 10
            if any(f['x0'] < x < f['x1'] and f['z0'] < z < f['z1'] for f in FO): continue
            T[(int(x // W), int(z // W))] += 1
    return sorted(k for k, v in T.items() if v >= MIN_H)

def bild(x0, z0):
    import rasterio
    from rasterio.windows import from_bounds
    G = 33; gx = np.linspace(x0, x0 + W, G); gz = np.linspace(z0, z0 + W, G); GX, GZ = np.meshgrid(gx, gz); GE, GN = lv(GX, GZ)
    u = np.linspace(0, G - 1, N); UU, VV = np.meshgrid(u, u)
    E = ndimage.map_coordinates(GE, [VV, UU], order=1); Nn = ndimage.map_coordinates(GN, [VV, UU], order=1); out = np.zeros((N, N, 3), np.uint8); r = .2
    for e in range(int(GE.min() // 1000), int(GE.max() // 1000) + 1):
        for n in range(int(GN.min() // 1000), int(GN.max() // 1000) + 1):
            m = (E >= e * 1000) & (E < e * 1000 + 1000) & (Nn >= n * 1000) & (Nn < n * 1000 + 1000)
            if not m.any(): continue
            url = bild_url(e, n)
            if not url: continue
            a0, b0, a1, b1 = max(GE.min() - 2, e * 1000), max(GN.min() - 2, n * 1000), min(GE.max() + 2, e * 1000 + 1000), min(GN.max() + 2, n * 1000 + 1000)
            with rasterio.open('/vsicurl/' + url) as ds:
                d = ds.read(window=from_bounds(a0, b0, a1, b1, ds.transform), out_shape=(3, int(round((b1 - b0) / r)), int(round((a1 - a0) / r))))
            px = (E[m] - a0) / r - .5; py = (b1 - Nn[m]) / r - .5
            for c in range(3): out[..., c][m] = ndimage.map_coordinates(d[c], [py, px], order=1, mode='nearest')
    return out

if __name__ == '__main__':
    H = json.load(open(os.path.join(ROOT, 'ort', 'beromuenster.json'))); fp = os.path.join(ROOT, 'ort', 'fokus.json'); F = json.load(open(fp))
    FO = [b for b in F['bilder'] if b.get('art') != 'gemeinde']; K = kacheln(H, FO); print('Kacheln', len(K), flush=True)
    st = json.load(open(os.path.join(CACHE, 'gemeinde.json'))); gute = {}
    for k_, v in st.items():
        n_ = v.get('neigung') if verlaesslich(v.get('neigung')) else v.get('ersatz')
        if n_: gute[tuple(map(int, k_.split('_')))] = n_
    ng_p = os.path.join(ROOT, 'ort', 'neigung.json'); NG = json.load(open(ng_p)); neu = []
    for (i, j) in K:
        name = f'g_{i}_{j}'; x0, z0 = i * W, j * W; f = os.path.join(ROOT, 'z', f'{name}.jpg')
        if not os.path.exists(f):
            try: Image.fromarray(bild(x0, z0)).save(f, quality=85, optimize=True)
            except Exception as e: print('  Kachel', name, e, flush=True); continue
        neu.append({'name': name, 'art': 'gemeinde', 'datei': f'z/{name}.jpg', 'x0': x0, 'z0': z0, 'x1': x0 + W, 'z1': z0 + W, 'px': N,
                    'quelle': 'SWISSIMAGE 10 cm (neuestes Jahr), © swisstopo (offene Daten), als 20-cm-Ausschnitt aus der COG-Datei, auf Spielkoordinaten umgerechnet (pipeline/gemeinde_bilder.py)'})
        k = {}
        for a in range(3):
            for b in range(3):
                cx, cz = i * 3 + a, j * 3 + b; n_ = gute.get((cx, cz))
                if not n_:
                    nb = [q for (p, s), q in gute.items() if math.hypot(p - cx, s - cz) * 140 <= 600]
                    if not nb: continue
                    n_ = dict(kx=float(np.median([q['kx'] for q in nb])), kz=float(np.median([q['kz'] for q in nb])))
                k[f'{a}_{b}'] = [round(n_['kx'], 3), round(n_['kz'], 3)]
        if k: NG['bilder'][name] = {'zelle': 140.0, 'k': k}
        print(' ', name, len(neu), '/', len(K), flush=True)
    F['bilder'] = FO + neu; json.dump(F, open(fp, 'w'), ensure_ascii=False, indent=1)
    json.dump(NG, open(ng_p, 'w'), ensure_ascii=False, indent=0)
    print('Gemeindebilder', len(neu), 'mit Bildversatz', sum(1 for b in neu if b['name'] in NG['bilder']))
