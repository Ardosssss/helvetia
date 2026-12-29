#!/usr/bin/env python3
"""Gemessene Bäume ergänzen, wo eine Region nur teilweise abgedeckt ist.

136 Regionen haben ihre Bäume aus dem ersten Lauf (trees.py: Kanton Luzern und Rechtecke um einzelne Orte). baeume_ch.py hat diese Regionen
ausgelassen. Ausserhalb der Rechtecke standen darum nur die groben Ersatzbäume aus der Region (dunkles Grün im Luftbild): zu wenige und an
falschen Stellen, z. B. bei Göschenen oder im Norden von Zürich.

  liste      Felder von 400 m ohne gemessene Bäume in der Schweiz (media/kantone.png). Eine Region ist eine Lücke, wenn mindestens 60 ihrer Ersatzbäume
             und mehr als 15 % davon in solchen Feldern stehen. (In den Regionen aus baeume_ch.py stehen sie praktisch nie dort: Region -4_3 1 von 3445.)
             Dazu die Kilometerkacheln swissSURFACE3D Raster und swissALTI3D, die diese Felder berühren.
  lauf       Bäume je Kilometerkachel wie baeume_ch.kachel (1 m, Gebäude ausgespart, Farbprobe aus lb/f_*.jpg). Fortsetzbar.
  schreiben  Nur leere Felder füllen; vorhandene bleiben Byte für Byte gleich. Nadel/Laub nach dem Waldmischungsgrad LFI (BAFU). Ergebnis data/baum/r_neu/<ix>_<iz>.trz

  cd pipeline && python3 baeume_luecken.py liste|lauf|schreiben     (Zwischenspeicher data/baum/, INDEX=<w/index.json>, JOBS=<Prozesse>)
"""
import concurrent.futures as cf, json, math, os, struct, sys, time, urllib.request, zlib
import numpy as np
from PIL import Image
import baeume_ch as B, landbild_ortho as L
from dachsonne import lade, URL, UA
D = '../data/baum/'; B.D = D; B.OUT = D + 'km/'; B.MISCH = D + 'wald/waldmischungsgrad_2056.tif'; L.ROOT = os.path.abspath(D); LISTE = D + 'luecken.json'; REG = 8000; CH = 400
for o in ('km', 'r', 'r_neu', 'lb_roh'): os.makedirs(D + o, exist_ok=True)

def hole(p, ziel):
    if not os.path.exists(ziel):
        b = lade(p)
        if b is None: return False
        open(ziel + '.tmp', 'wb').write(b); os.replace(ziel + '.tmp', ziel)
    return True

def felder(r):
    """belegte 400-m-Felder einer Region (nur der Kopf der Datei)"""
    for k in range(4):
        try:
            b = urllib.request.urlopen(urllib.request.Request(URL + f'r/{r[0]}_{r[1]}.trz', headers={'User-Agent': UA, 'Range': 'bytes=0-16383'}), timeout=60).read(); q = zlib.decompressobj().decompress(b)
            nc = struct.unpack('<I', q[4:8])[0]; d = np.frombuffer(q[8:8 + nc * 16], '<u4').reshape(-1, 4); return r, {(int(x[0]) & 255, int(x[0]) >> 8) for x in d}
        except Exception: time.sleep(2 ** k)
    return r, None

def schweiz():
    s = json.load(open('../media/stil.json'))['raster']; K = np.asarray(Image.open('../media/kantone.png').convert('RGB'))[:, :, 0]
    return lambda x, z: (lambda i, j: 0 <= i < K.shape[1] and 0 <= j < K.shape[0] and K[j, i] > 0)(int((x - s['x0']) // s['step']), int((z - s['z0']) // s['step']))

def liste():
    I = json.load(open(os.environ['INDEX'])); ch = schweiz(); R = [tuple(r[:2]) for r in I['regions'] if len(r) > 3 and r[3]]; G = {}
    with cf.ThreadPoolExecutor(16) as X:
        for r, c in X.map(felder, R):
            if c is None: print('Kopf fehlt', r); continue
            m = [(i, j) for i in range(20) for j in range(20) if (i, j) not in c and ch(r[0] * REG + i * CH + 200, r[1] * REG + j * CH + 200)]
            if len(m) >= 20: G[r] = m
    print('Regionen mit leeren Feldern', len(G), flush=True); Z = {}
    def pruefe(r):
        z = f'{D}r/{r[0]}_{r[1]}.json'
        if not hole(f'r/{r[0]}_{r[1]}.json', z): return r, 0, 0
        T = np.array(json.load(open(z))['trees']).reshape(-1, 3); m = set(G[r]); n = sum((int(a) * 2 // CH, int(b) * 2 // CH) in m for a, b in T[:, :2]) if len(T) else 0; return r, n, len(T)
    with cf.ThreadPoolExecutor(8) as X:
        for r, n, a in X.map(pruefe, sorted(G)):
            if n >= 60 and n > .15 * a: Z[r] = G[r]
            else: os.path.exists(f'{D}r/{r[0]}_{r[1]}.json') and os.remove(f'{D}r/{r[0]}_{r[1]}.json')
    print('Lücken in', len(Z), 'Regionen,', sum(map(len, Z.values())), 'Felder,', round(sum(map(len, Z.values())) * .16), 'km²', flush=True); dsm, dtm = {}, {}; regs = sorted(Z)
    with cf.ThreadPoolExecutor(6) as X:
        for a, b in zip(X.map(lambda r: B.stac('ch.swisstopo.swisssurface3d-raster', '_0.5_2056_5728.tif', r), regs), X.map(lambda r: B.stac('ch.swisstopo.swissalti3d', '_2_2056_5728.tif', r), regs)):
            for q, o in ((a, dsm), (b, dtm)):
                for k, v in q.items():
                    if k not in o or v[0] > o[k][0]: o[k] = v
    F = {(ix * 20 + i, iz * 20 + j) for (ix, iz), m in Z.items() for i, j in m}; T = {}
    for k, (y, h) in dsm.items():
        if k not in dtm: continue
        x0, z0, x1, z1 = B.kmpoly(*map(int, k.split('-'))).bounds
        if any((i, j) in F for i in range(math.floor(x0 / CH), math.floor(x1 / CH) + 1) for j in range(math.floor(z0 / CH), math.floor(z1 / CH) + 1)): T[k] = dict(dsm=h, dtm=dtm[k][1], jahr=y)
    json.dump(dict(regionen=[[*r, m] for r, m in sorted(Z.items())], kacheln=T), open(LISTE, 'w')); print('Kilometerkacheln', len(T), flush=True)

def lauf():
    J = json.load(open(LISTE)); T = J['kacheln']; todo = [k for k in sorted(T, key=lambda k: (int(k.split('-')[1]) // 6, int(k.split('-')[0]) // 6, k)) if not os.path.exists(B.OUT + k + '.npz')]
    Rn, Lb = set(), set(); idx = json.load(open(os.environ['INDEX'])); da = {tuple(r[:2]) for r in idx['regions']}; fein = {tuple(f) for f in idx['fein']}
    for k in todo:
        x0, z0, x1, z1 = B.kmpoly(*map(int, k.split('-'))).bounds
        Rn |= {(a, b) for a in range(math.floor((x0 - 60) / REG), math.floor((x1 + 60) / REG) + 1) for b in range(math.floor((z0 - 60) / REG), math.floor((z1 + 60) / REG) + 1)} & da
        Lb |= {(a, b) for a in range(math.floor(x0 / 6400), math.floor(x1 / 6400) + 1) for b in range(math.floor(z0 / 6400), math.floor(z1 / 6400) + 1)} & fein
    print('offen', len(todo), 'Regionen laden', len(Rn), 'Landschaftskacheln', len(Lb), flush=True)
    with cf.ThreadPoolExecutor(8) as X:
        list(X.map(lambda r: (hole(f'r/{r[0]}_{r[1]}.b3z', f'{D}r/{r[0]}_{r[1]}.b3z'), hole(f'r/{r[0]}_{r[1]}.json', f'{D}r/{r[0]}_{r[1]}.json')), sorted(Rn))); list(X.map(lambda f: hole(f'lb/f_{f[0]}_{f[1]}.jpg', f'{D}lb_roh/f_{f[0]}_{f[1]}.jpg'), sorted(Lb)))
    print('geladen', flush=True); t0 = time.time(); nb = 0; F = []
    with cf.ProcessPoolExecutor(int(os.environ.get('JOBS', 6))) as X:
        for i, (k, r) in enumerate(X.map(B._job, [(k, T[k]) for k in todo], chunksize=4), 1):
            if isinstance(r, int): nb += r
            elif r != 'da': F.append((k, r))
            if i % 100 == 0 or i == len(todo): print(i, '/', len(todo), nb, 'Bäume', len(F), 'Fehler', round(time.time() - t0), 's', flush=True)
    if F: print('Fehler', F[:8], flush=True)

def schreiben():
    J = json.load(open(LISTE)); Z = {(a, b): {tuple(q) for q in m} for a, b, m in J['regionen']}; A = {r: [] for r in Z}
    for k in J['kacheln']:
        f = B.OUT + k + '.npz'
        if not os.path.exists(f): continue
        a = np.load(f); x, z = a['x'].astype(float), a['z'].astype(float)
        if not len(x): continue
        rx, rz = np.floor(x / REG).astype(int), np.floor(z / REG).astype(int)
        for r in {*zip(rx.tolist(), rz.tolist())} & set(Z): s = (rx == r[0]) & (rz == r[1]); A[r].append(np.c_[x[s] - r[0] * REG, z[s] - r[1] * REG, a['h'][s], a['fir'][s]])
    rng = np.random.default_rng(7); neu = 0; alt_b = neu_b = 0; V = []
    for r, L_ in sorted(A.items()):
        if not L_: continue
        a = np.concatenate(L_); ci = np.minimum(19, a[:, 0] // CH).astype(int); cj = np.minimum(19, a[:, 1] // CH).astype(int); s = np.array([(i, j) in Z[r] for i, j in zip(ci.tolist(), cj.tolist())])
        if not s.any(): continue
        a, ci, cj = a[s], ci[s], cj[s]; fi = B.nadel(a[:, 0] + r[0] * REG, a[:, 1] + r[1] * REG, a[:, 3] > 0, seed=(r[0] + 500) * 1000 + r[1] + 500)
        q = lade(f'r/{r[0]}_{r[1]}.trz'); raw = zlib.decompress(q); nC = struct.unpack('<I', raw[4:8])[0]; hd = list(np.frombuffer(raw, '<u4', nC * 4, 8)); pay = [np.frombuffer(raw, '<u2', offset=8 + nC * 16)]; off = len(pay[0]); ck = ci * 256 + cj; n0 = neu
        for c in np.unique(ck):
            i = np.flatnonzero(ck == c); i = i[rng.permutation(len(i))]; g = 1.
            if len(i) > B.CAP: g = min(1.6, math.sqrt(len(i) / B.CAP)); i = i[:B.CAP]
            u, v = int(c // 256), int(c % 256); h, f = a[i, 2], fi[i]; k = np.where(f, np.clip(.7 + .13 * h, 1.2, 4.), np.clip(.9 + .22 * h, 1.6, 7.5)) * g
            w = np.minimum(255, np.round(h * 4).astype(int)) | np.minimum(63, np.round(k * 4).astype(int)) << 8 | f.astype(int) << 14
            pay.append(np.stack([np.minimum(1599, ((a[i, 0] - u * CH) * 4).astype(int)), np.minimum(1599, ((a[i, 1] - v * CH) * 4).astype(int)), w], 1).reshape(-1)); hd += [u | v << 8, len(i), off, 0]; off += len(i) * 3; neu += len(i)
        b = zlib.compress(np.array([0x31455254, len(hd) // 4] + [int(v) for v in hd], '<u4').tobytes() + np.concatenate(pay).astype('<u2').tobytes(), 9); open(f'{D}r_neu/{r[0]}_{r[1]}.trz', 'wb').write(b); alt_b += len(q); neu_b += len(b); V.append((r, neu - n0))
    print('neu', neu, 'Bäume in', len(V), 'Regionen; Dateien', round(alt_b / 1e6, 1), '->', round(neu_b / 1e6, 1), 'MB'); print(sorted(V, key=lambda v: -v[1])[:8])

if __name__ == '__main__': globals()[sys.argv[1]]()
