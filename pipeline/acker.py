#!/usr/bin/env python3
"""Ackerflächen für das Spiel.

  python3 acker.py laden      Lebensraumkarte der Schweiz v1.2 (BAFU/WSL, data.geo.admin.ch, je Kanton eine File-Geodatabase):
                              nur die Feldkulturen (TypoCH 8.2) als WKB nach data/acker/<kt>.pkl; das Paket wird danach gelöscht.
  python3 acker.py felder [i,j …]   Felder je 6,4-km-Kachel nach acker/<i>_<j>.akr und Liste acker/index.json: Jeder Block wird nach der Farbe des Luftbilds (Landschaftskacheln 1,56 m)
                              in Felder geteilt; dazu Kultur, Richtung der Fahrspuren (Strukturtensor, sonst längste Seite) und eine Zufallszahl.

Belegt sind Lage und Umriss der Äcker und die Farbe im Luftbild. Die Kultur ist daraus abgeleitet und genähert: beige und gelblich -> Getreide, dunkelgrün -> Mais, mittelgrün -> Mais, Zuckerrüben oder Kartoffeln,
hellgrün -> Kunstwiese, Rüben oder Kartoffeln, braun oder grau -> offener Boden mit junger Reihenkultur.

Format .akr (deflate): 'AKR1', uint16 Zahl der Felder; je Feld uint8 Kultur (1 Getreide, 2 Mais, 3 offener Boden, 4 Kunstwiese, 5 Rüben, 6 Kartoffeln), uint8 Richtung (0–255 = 0–180°, gegen x, z nach Süden),
uint8 Zufall, uint8 Zahl der Ringe; je Ring uint16 Punktzahl, dann int16 x, z in Viertelmetern ab der Kachelecke.
"""
import os, sys, glob, json, pickle, shutil, subprocess, urllib.request
HIER = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(HIER, '..', 'data', 'acker'); UA = {'User-Agent': 'helvetia-geodaten/1.0 (Spielprojekt; Fassadenfarben)'}
STAC = 'https://data.geo.admin.ch/api/stac/v1/collections/ch.bafu.lebensraumkarte-schweiz/items?limit=60'

def laden():
    import pyogrio
    os.makedirs(D, exist_ok=True)
    d = json.load(urllib.request.urlopen(urllib.request.Request(STAC, headers=UA), timeout=60)); L = []
    for f in d['features']:
        kt = f['id'].rsplit('_', 1)[1]
        for a in f['assets'].values(): L.append((kt, a['href']))
    for kt, u in sorted(L):
        ziel = os.path.join(D, kt + '.pkl')
        if os.path.exists(ziel): continue
        t = os.path.join(D, 'tmp_' + kt); shutil.rmtree(t, ignore_errors=True); os.makedirs(t)
        subprocess.run(['curl', '-sS', '--fail', '--retry', '4', '-A', UA['User-Agent'], '-o', t + '/p.zip', u], check=True)
        subprocess.run(['unzip', '-oq', t + '/p.zip', '-d', t], check=True); os.remove(t + '/p.zip')
        g = glob.glob(t + '/**/*.gdb', recursive=True)[0]; lay = [l[0] for l in pyogrio.list_layers(g) if l[0].startswith('HabitatMap')][0]
        m, fid, geo, f = pyogrio.raw.read(g, layer=lay, columns=['TypoCH_NUM', 'Probability', 'SHAPE_Area'], where='TypoCH_NUM IN (82, 821, 822)')
        pickle.dump({'wkb': list(geo), 'num': f[0], 'p': f[1], 'area': f[2]}, open(ziel, 'wb')); shutil.rmtree(t)
        print(kt, len(geo), round(sum(f[2]) / 1e4), 'ha', flush=True)

S, N, M = 6400, 2048, 3.125
def _bloecke():
    """alle Blöcke in Spielkoordinaten, je Kachel"""
    import numpy as np
    from shapely import wkb, transform, make_valid
    sys.path.insert(0, HIER); from geo import wgs, wx, wz
    p = os.path.join(D, 'bloecke.pkl')
    if os.path.exists(p): return pickle.load(open(p, 'rb'))
    def T(c): lo, la = wgs(c[:, 0], c[:, 1]); return np.c_[wx(lo), wz(la)]
    K = {}
    for f in sorted(glob.glob(D + '/??.pkl')):
        for b in pickle.load(open(f, 'rb'))['wkb']:
            g = transform(wkb.loads(b), T); g = g if g.is_valid else make_valid(g); g = g.simplify(.4); x0, z0, x1, z1 = g.bounds
            for i in range(int(x0 // S), int(x1 // S) + 1):
                for j in range(int(z0 // S), int(z1 // S) + 1): K.setdefault((i, j), []).append(g)
    pickle.dump(K, open(p, 'wb')); return K

def _bild(i, j, fein):
    from PIL import Image
    p = os.path.join(HIER, '..', 'data', 'baum', 'lb_roh', f'f_{i}_{j}.jpg'); q = os.path.join(D, 'lb', f'f_{i}_{j}.jpg')
    if not os.path.exists(p):
        p = q
        if not os.path.exists(p):
            if (i, j) not in fein: return None
            os.makedirs(D + '/lb', exist_ok=True); subprocess.run(['curl', '-sS', '--fail', '--retry', '4', '-A', UA['User-Agent'], '-o', p, f'https://pub-fb46c74520864c0ab68934bf502da03f.r2.dev/lb/f_{i}_{j}.jpg'], check=True)
    return Image.open(p).convert('RGB')

def _kachel(a):
    import numpy as np, cv2, math, struct, zlib
    from shapely import box, get_parts, make_valid
    cv2.setNumThreads(1)
    from shapely.geometry import shape
    from rasterio.features import rasterize, shapes
    from affine import Affine
    from PIL import Image
    (i, j), G, fein = a; im = _bild(i, j, fein)
    if im is None: return (i, j), None
    voll = np.asarray(im); A = np.asarray(im.resize((N, N), Image.BOX)); X0, Z0 = i * S, j * S; tf = Affine(M, 0, X0, 0, M, Z0)
    B = rasterize([(g, n + 1) for n, g in enumerate(G)], (N, N), transform=tf, all_touched=True, dtype='int32')
    F = cv2.medianBlur(cv2.medianBlur(A, 5), 5).astype(np.int32); r, g, b = F[..., 0], F[..., 1], F[..., 2]; L = (r + g + b) / 3
    gruen = g > r + 5; K = np.where(gruen, 2, np.where((r - g > 9) & (L < 132) | (r - g > 13) & (L < 158) | (L < 150) & (b > .9 * r) | (b > .885 * r), 3, 1)).astype(np.uint8)
    # Mehrheit im Umkreis von rund 10 m, nur innerhalb der Blöcke. Grün danach in dunkel, mittel, hell geteilt (weicher, rund 25 m), damit ein Feld nicht wegen heller Stellen zerfällt
    in_ = B > 0; bl_ = lambda m, s_: cv2.GaussianBlur((m & in_).astype(np.float32), (0, 0), s_)
    K = np.array([1, 2, 3], np.uint8)[np.stack([bl_(K == k, 3.0) for k in (1, 2, 3)]).argmax(0)]; g2 = (K == 2) & in_; w2 = np.maximum(bl_(g2, 7.0), 1e-3); Lg = cv2.GaussianBlur((L * g2).astype(np.float32), (0, 0), 7.0) / w2
    K = np.where(K == 2, np.where(Lg < 84, 2, np.where(Lg < 100, 5, 4)), K).astype(np.uint8); K[~in_] = 0
    grau = cv2.cvtColor(voll, cv2.COLOR_RGB2GRAY).astype(np.float32); grau -= cv2.GaussianBlur(grau, (0, 0), 6); gx = cv2.Sobel(grau, cv2.CV_32F, 1, 0); gy = cv2.Sobel(grau, cv2.CV_32F, 0, 1)
    J = [cv2.resize(q, (N, N), interpolation=cv2.INTER_AREA) for q in (gx * gx, gy * gy, gx * gy)]; out = []
    fp, erg = np.zeros((N, N), np.int32), []
    # zusammenhängende Teile; kleine (unter 700 m²) gehen an den grössten Nachbarn im selben Block
    Nb = [set() for _ in range(len(G) + 1)]   # Blöcke, die sich berühren, bekommen verschiedene Farben, damit sie nicht zu einem Feld verschmelzen
    for a_, b_ in ((B[:, :-1], B[:, 1:]), (B[:-1], B[1:])):
        m = (a_ != b_) & (a_ > 0) & (b_ > 0)
        for p_, q_ in np.unique(np.c_[a_[m], b_[m]], axis=0): Nb[p_].add(q_); Nb[q_].add(p_)
    Fb = np.zeros(len(G) + 1, np.int32)
    for t in range(1, len(G) + 1):
        v = {Fb[q] for q in Nb[t]}; Fb[t] = next(c for c in range(1, 99) if c not in v)
    FB = Fb[B]
    def teile():
        n = 0; T = np.zeros((N, N), np.int32)
        for k in range(1, 6):
            for c_ in range(1, Fb.max() + 1):
                m = ((K == k) & (FB == c_)).astype(np.uint8); c, l = cv2.connectedComponents(m, connectivity=4); l[l > 0] += n; T += l; n += c - 1
        return T, n
    for _ in range(2):
        T, n = teile(); fl = np.bincount(T.ravel(), minlength=n + 1) * M * M; kk = np.zeros(n + 1, int); kk[T.ravel()] = K.ravel(); klein = (fl < np.where(np.isin(kk, (2, 4, 5)), 2200, 900)) & (np.arange(n + 1) > 0); m = klein[T]
        if not m.any(): break
        w = np.stack([cv2.GaussianBlur(((K == k) & ~m).astype(np.float32), (0, 0), 7.0) for k in range(1, 6)]); K = np.where(m & (w.max(0) > 1e-4), w.argmax(0) + 1, K).astype(np.uint8); K[B == 0] = 0
    # grüne Teile desselben Blocks, die sich berühren und fast gleich hell sind (Unterschied unter 15), sind ein Feld
    T, n = teile(); c = np.maximum(np.bincount(T.ravel(), minlength=n + 1), 1); mg = np.bincount(T.ravel(), weights=L.ravel(), minlength=n + 1) / c; gn = np.isin(K, (2, 4, 5)); v = list(range(n + 1))
    def wurzel(a):
        while v[a] != a: v[a] = v[v[a]]; a = v[a]
        return a
    P_ = []
    for sl in ((np.s_[:, :-1], np.s_[:, 1:]), (np.s_[:-1], np.s_[1:])):
        m = (T[sl[0]] != T[sl[1]]) & (B[sl[0]] == B[sl[1]]) & gn[sl[0]] & gn[sl[1]]; P_.append(np.c_[T[sl[0]][m], T[sl[1]][m]])
    for a_, b_ in np.unique(np.concatenate(P_), axis=0):
        a_, b_ = wurzel(a_), wurzel(b_)
        if a_ != b_ and abs(mg[a_] - mg[b_]) < 15: mg[a_] = (mg[a_] * c[a_] + mg[b_] * c[b_]) / (c[a_] + c[b_]); c[a_] += c[b_]; v[b_] = a_
    w_ = np.array([wurzel(a) for a in range(n + 1)]); mm = mg[w_][T]; K = np.where(gn, np.where(mm < 84, 2, np.where(mm < 100, 5, 4)), K).astype(np.uint8)
    T, n = teile(); fl = np.bincount(T.ravel(), minlength=n + 1) * M * M; kern = cv2.erode(T.astype(np.float32), np.ones((5, 5))) == cv2.dilate(T.astype(np.float32), np.ones((5, 5)))
    idx = T.ravel(); w = (kern & (T > 0)).ravel().astype(np.float64); s = lambda q: np.bincount(idx, weights=q.ravel() * w, minlength=n + 1); nn = np.maximum(s(np.ones((N, N))), 1); xx, yy, xy = [s(q) / nn for q in J]; mL = s(L) / nn; ms = [s(q) / nn for q in (r, g, b)]
    bl = np.zeros(n + 1, np.int64); bl[idx] = B.ravel(); kl = np.zeros(n + 1, np.int64); kl[idx] = K.ravel(); rand = box(X0, Z0, X0 + S, Z0 + S); rng = np.random.default_rng((i + 500) * 1000 + j + 500); Gk = [g_.simplify(.6).buffer(-1.0) for g_ in G]
    for geo, v in shapes(T, mask=T > 0, transform=tf):
        v = int(v)
        if fl[v] < 700: continue
        p = make_valid(shape(geo).simplify(2.6)).intersection(Gk[bl[v] - 1]).intersection(rand).buffer(-2, join_style='mitre').buffer(2, join_style='mitre')
        for q in get_parts(p):
            if q.geom_type != 'Polygon' or q.area < 500: continue
            q = q.simplify(.8); k = kl[v]; z = int(rng.integers(256)); koh = math.hypot(xx[v] - yy[v], 2 * xy[v]) / max(xx[v] + yy[v], 1e-6)
            if koh > .22: w_ = .5 * math.atan2(2 * xy[v], xx[v] - yy[v]) + math.pi / 2   # Linien stehen quer zum Gradienten
            else:
                c = np.array(q.minimum_rotated_rectangle.exterior.coords); e = np.diff(c[:3], axis=0); e = e[np.argmax((e ** 2).sum(1))]; w_ = math.atan2(e[1], e[0])
            u = z / 256; LL = mL[v]
            if k == 5: k = 2 if u < .45 else 5 if u < .78 else 6
            elif k == 4: k = 5 if u < .22 else 6 if u < .34 else 2 if LL < 106 and u < .5 else 4
            rings = [q.exterior] + [h for h in q.interiors if abs(shape({'type': 'Polygon', 'coordinates': [list(h.coords)]}).area) > 60]; erg.append((q.area, k))
            out.append(struct.pack('<4B', k, int(round((w_ % math.pi) / math.pi * 256)) % 256, z, len(rings)) + b''.join(struct.pack('<H', len(h.coords) - 1) + np.round((np.array(h.coords)[:-1] - (X0, Z0)) * 4).clip(-32000, 32000).astype('<i2').tobytes() for h in rings))
    if not out: return (i, j), None
    dat = zlib.compress(b'AKR1' + struct.pack('<H', len(out)) + b''.join(out), 9); os.makedirs(os.path.join(HIER, '..', 'acker'), exist_ok=True); open(os.path.join(HIER, '..', 'acker', f'{i}_{j}.akr'), 'wb').write(dat)
    return (i, j), (len(out), len(dat), [round(sum(a for a, q in erg if q == k) / 1e4, 1) for k in range(1, 7)])

def felder():
    from multiprocessing import Pool
    K = _bloecke(); R = json.load(open(os.environ['INDEX'])); fein = {tuple(v) for v in R.get('fein', [])}; nur = [tuple(map(int, a.split(','))) for a in sys.argv[2:]]; J = [(k, v, fein) for k, v in sorted(K.items()) if not nur or k in nur]
    ok, sm, by, fe = [], [0] * 6, 0, 0
    with Pool(int(os.environ.get('N', 3))) as P:
        for k, r in P.imap_unordered(_kachel, J):
            if r: ok.append(list(k)); fe += r[0]; by += r[1]; sm = [a + b for a, b in zip(sm, r[2])]
            if nur or len(ok) % 50 == 0: print(k, r, flush=True)
    print(len(ok), 'Kacheln', fe, 'Felder', by, 'Byte; ha je Kultur', [round(v) for v in sm])
    if not nur: json.dump(sorted(ok), open(os.path.join(HIER, '..', 'acker', 'index.json'), 'w'), separators=(',', ':'))

if __name__ == '__main__':
    {'laden': laden, 'felder': felder}[sys.argv[1]]()
