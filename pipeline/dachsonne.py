#!/usr/bin/env python3
"""Sonnenstand der Befliegung je Luftbildkachel (z/h_<i>_<j>.jpg, 800 m), gemessen an den Dächern.

Das Luftbild zeigt die Dächer so, wie die Sonne beim Flug stand: die eine Dachseite hell, die andere dunkel. Das Spiel beleuchtet
die Dächer nach der Spielzeit; ohne Ausgleich schattiert es ein zweites Mal, und die Schattenseiten werden fast schwarz.

Verfahren je Kachel:
  1. Dachflächen aus den Gebäudedaten des Spiels (r/<ix>_<iz>.b3z, swissBUILDINGS3D), im Bild um den Versatz aus ort/dachversatz.bin verschoben (zuerst
     dachversatz.py laufen lassen), gleiche Richtung je Haus zusammengefasst, ab 25 m².
     Farbe: Median der Bildpunkte in der Fläche (linear), am Rand 4,5 % ausgelassen.
  2. Paare aus zwei verschieden geneigten Dachflächen desselben Hauses: gleiche Ziegel, also zeigt das Verhältnis nur die Beleuchtung.
     Modell: E(n) = a * (1 + n.y) / 2 + max(0, n·s), s Richtung zur Sonne, a Himmelslicht im Verhältnis zur Sonne.
     Gesucht sind Azimut, Höhe und a mit der kleinsten Abweichung |log(L1/L2) - log(E1/E2)| (bei 1,2 gekappt, gewichtet mit der Wurzel der Fläche).
  3. a danach je Farbkanal: der Himmel ist blau, die Schattenseite darum bläulich.
  4. Kacheln mit weniger als 60 Paaren oder weniger als 8 % Verbesserung übernehmen den Wert der nächsten guten Kachel (höchstens 4 km), sonst keinen Eintrag.
  5. Fokus- und Gemeindebilder (ort/fokus.json, 420 m): Sonnenstand aus der Schattenmaske (ort/schatten.json, schatten.py), nur a wird gemessen (ab 25 Paaren),
     sonst der Median der übrigen Bilder.
Ausgabe: ort/dachsonne.json {"<i>_<j>": [Azimut, Höhe, a Rot, a Grün, a Blau (je mal 100)], "<Bildname>": …}; Messwerte je Kachel nach data/dachsonne_roh.json.
Das Spiel (dachZiegel in src/b_world.js) teilt die Dachfarbe durch E(n) und multipliziert mit E einer ebenen Fläche.

  cd pipeline && python3 dachsonne.py <index.json> [Zahl der Prozesse]
"""
import concurrent.futures as cf, io, json, math, os, struct, sys, time, urllib.request, zlib
import numpy as np
from PIL import Image
URL = 'https://pub-fb46c74520864c0ab68934bf502da03f.r2.dev/'; UA = 'helvetia-geodaten/1.0 (Spielprojekt; Fassadenfarben)'
W3 = np.array([.3, .6, .1]); A = np.geomspace(.08, 3, 16)

def lade(p):
    for k in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(URL + p, headers={'User-Agent': UA}), timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
        except Exception: pass
        time.sleep(2 ** k)
    return None

def haeuser(ix, iz):
    from dachversatz import dachflaechen
    return dachflaechen(ix, iz)

RNG = np.random.default_rng(1).random((400, 2)); RNG = np.where(RNG.sum(1, keepdims=True) > 1, 1 - RNG, RNG) * .86 + .045
def versatz():
    """{(i, j): k (2 Spalten, 16 Zeilen)} aus ort/dachversatz.bin"""
    b = open('../ort/dachversatz.bin', 'rb').read(); return {(v[0], v[1]): np.array(v[2:]).reshape(2, 16) / 100 for v in struct.iter_unpack('<hh32b', b)}
def paare(O, L, X0, Z0, B=800, K=None):
    N = L.shape[0]; P = []
    for x0, x1, z0, z1, a, b, c, n, l in O:
        if x0 < X0 + 2 or x1 > X0 + B - 2 or z0 < Z0 + 2 or z1 > Z0 + B - 2: continue
        G = {}; k = 0 if K is None else K[int(((x0 + x1) / 2 - X0) // 400), int(((z0 + z1) / 2 - Z0) // 50)]
        for i in range(len(l)): G.setdefault(tuple(np.round(n[i] * 6).astype(int)), []).append(i)
        S = []
        for I in G.values():
            F = l[I].sum()
            if F < 25: continue
            C = []
            for i in I:
                u = RNG[:max(8, min(400, int(l[i] * 6)))]; q = a[i] + u[:, :1] * (b[i] - a[i]) + u[:, 1:] * (c[i] - a[i])
                C.append(L[((q[:, 2] + k * q[:, 1] - Z0) / B * N).astype(int).clip(0, N - 1), ((q[:, 0] - X0) / B * N).astype(int).clip(0, N - 1)])
            m = (n[I] * l[I, None]).sum(0); S.append((F, m / np.linalg.norm(m), np.median(np.concatenate(C), 0)))
        for i in range(len(S)):
            for j in range(i):
                if S[i][1] @ S[j][1] < .93 and min(S[i][1][1], S[j][1][1]) < .95: P.append((*S[i][1], *S[j][1], *S[i][2], *S[j][2], min(S[i][0], S[j][0])))
    return np.array(P)

def richtung(az, h): az, h = math.radians(az), math.radians(h); return np.array([math.sin(az) * math.cos(h), math.sin(h), -math.cos(az) * math.cos(h)])
def passe(P):
    if len(P) > 900: P = P[np.random.default_rng(2).choice(len(P), 900, False)]
    n1, n2 = P[:, :3], P[:, 3:6]; w = np.sqrt(P[:, 12]); w /= w.sum(); y = np.log((P[:, 6:9] @ W3 + .004) / (P[:, 9:12] @ W3 + .004)); k1, k2 = (1 + n1[:, 1]) / 2, (1 + n2[:, 1]) / 2
    def f(az, h, AA, y):
        s = richtung(az, h); d1, d2 = np.maximum(0, n1 @ s), np.maximum(0, n2 @ s)
        r = np.abs(y - np.log((AA[:, None] * k1 + d1) / (AA[:, None] * k2 + d2))); v = np.minimum(r, 1.2) @ w; i = int(v.argmin()); return v[i], i
    best = min((*f(az, h, A[::2], y), az, h) for az in range(80, 291, 15) for h in (20, 30, 40, 50, 60)); az0, h0 = best[2:]
    best = min((*f(az, h, A, y), az, h) for az in range(az0 - 12, az0 + 13, 4) for h in range(max(15, h0 - 8), min(67, h0 + 8) + 1, 4)); az, h = best[2:]
    a = [float(A[f(az, h, A, np.log((P[:, 6 + k] + .004) / (P[:, 9 + k] + .004)))[1]]) for k in range(3)]
    return [az, h, *a, len(P), float(np.minimum(np.abs(y), 1.2) @ w), float(best[0])]

def bild(b):
    R = {}; O = []
    for ix in range(math.floor(b['x0'] / 8000), math.floor(b['x1'] / 8000) + 1):
        for iz in range(math.floor(b['z0'] / 8000), math.floor(b['z1'] / 8000) + 1):
            for x0, x1, z0, z1, p, q, r, n, l in haeuser(ix, iz): o = np.array([ix * 8000., 0, iz * 8000.]); O.append((x0 + o[0], x1 + o[0], z0 + o[2], z1 + o[2], p + o, q + o, r + o, n, l))
    d = lade(b['datei'])
    if not d: return b['name'], None
    P = paare(O, LUT[np.asarray(Image.open(io.BytesIO(d)).convert('RGB'))], b['x0'], b['z0'], b['x1'] - b['x0'])
    if len(P) < 25: return b['name'], [b['az'], b['h'], 0, 0, 0, len(P)]
    n1, n2 = P[:, :3], P[:, 3:6]; w = np.sqrt(P[:, 12]); w /= w.sum(); s = richtung(b['az'], b['h']); d1, d2 = np.maximum(0, n1 @ s), np.maximum(0, n2 @ s); a = []
    for k in range(3):
        y = np.log((P[:, 6 + k] + .004) / (P[:, 9 + k] + .004)); v = np.minimum(np.abs(y - np.log((A[:, None] * (1 + n1[:, 1]) / 2 + d1) / (A[:, None] * (1 + n2[:, 1]) / 2 + d2))), 1.2) @ w; a.append(float(A[v.argmin()]))
    return b['name'], [b['az'], b['h'], *a, len(P)]

LUT = np.arange(256, dtype=np.float32) / 255; LUT = np.where(LUT <= .04045, LUT / 12.92, ((LUT + .055) / 1.055) ** 2.4).astype(np.float32)
def region(q):
    (ix, iz), K = q; R = {}; KV = versatz()
    try: O = haeuser(ix, iz)
    except Exception as e: return (ix, iz), {}, repr(e)
    if not O: return (ix, iz), {}, 'keine Häuser'
    with cf.ThreadPoolExecutor(4) as T:
        for (i, j), b in zip(K, T.map(lambda k: lade(f'z/h_{k[0]}_{k[1]}.jpg'), K)):
            if not b: continue
            try:
                P = paare(O, LUT[np.asarray(Image.open(io.BytesIO(b)).convert('RGB'))], i * 800 - ix * 8000, j * 800 - iz * 8000, K=KV.get((i, j)))
                R[f'{i}_{j}'] = passe(P) if len(P) >= 60 else [0, 0, 0, 0, 0, len(P), 0, 0]
            except Exception as e: print('Fehler', i, j, repr(e), flush=True)
    return (ix, iz), R, ''

if __name__ == '__main__':
    os.makedirs('../data', exist_ok=True); roh = '../data/dachsonne_roh.json'; M = json.load(open(roh)) if os.path.exists(roh) else {}
    G = {}
    for i, j in json.load(open(sys.argv[1]))['hi']:
        if f'{i}_{j}' not in M: G.setdefault((i // 10, j // 10), []).append((i, j))
    t = time.time()
    with cf.ProcessPoolExecutor(int(sys.argv[2]) if len(sys.argv) > 2 else 4) as X:
        for n, (k, R, e) in enumerate(X.map(region, sorted(G.items())), 1):
            M.update(R); json.dump(M, open(roh, 'w')); print(f'{n}/{len(G)} Region {k} Kacheln {len(R)} {e} {time.time() - t:.0f} s', flush=True)
    gut = {tuple(map(int, k.split('_'))): v for k, v in M.items() if v[5] >= 60 and v[7] < .92 * v[6]}; A_ = {}
    for k, v in M.items():
        i, j = map(int, k.split('_')); g = gut.get((i, j))
        if g is None:
            n = min(((p[0] - i) ** 2 + (p[1] - j) ** 2, p) for p in gut) if gut else None
            if n is None or n[0] > 25: continue
            g = gut[n[1]]
        A_[k] = [round(g[0]), round(g[1])] + [round(c * 100) for c in g[2:5]]
    sch = json.load(open('../ort/schatten.json'))['bilder']; BB = [dict(b, az=sch[b['name']]['az'], h=sch[b['name']]['h']) for b in json.load(open('../ort/fokus.json'))['bilder'] if b['name'] in sch]
    with cf.ProcessPoolExecutor(int(sys.argv[2]) if len(sys.argv) > 2 else 4) as X: F = dict(X.map(bild, BB))
    F = {k: v for k, v in F.items() if v}; med = np.median([v[2:5] for v in F.values() if v[2] > 0], 0)
    for k, v in F.items(): A_[k] = [v[0], v[1]] + [round(c * 100) for c in (v[2:5] if v[2] > 0 else med)]
    print('Bilder', len(F), 'gemessen', sum(v[2] > 0 for v in F.values()), 'Median a', med)
    json.dump(A_, open('../ort/dachsonne.json', 'w'), separators=(',', ':')); print('gemessen', len(gut), 'von', len(M), ', mit Wert', len(A_))
