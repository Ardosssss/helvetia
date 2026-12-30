#!/usr/bin/env python3
"""Ackerflächen für das Spiel.

  python3 acker.py laden      Lebensraumkarte der Schweiz v1.2 (BAFU/WSL, data.geo.admin.ch, je Kanton eine File-Geodatabase):
                              die Feldkulturen (TypoCH 8.2) als WKB nach data/acker/<kt>.pkl, dazu Ufer und Feuchtgebiete (2), Gebüsche und
                              Zwergsträucher (5) sowie Obst-, Reb- und Baumschulflächen (8.1), auf 1 m vereinfacht, nach data/acker/lr_<kt>.pkl; das Paket wird danach gelöscht.
  python3 acker.py felder [i,j …]   Felder je 6,4-km-Kachel nach acker/<i>_<j>.akr und Liste acker/index.json: Jeder Block wird nach der Farbe des Luftbilds (Landschaftskacheln 1,56 m)
                              in Felder geteilt; dazu Kultur, Richtung der Fahrspuren (Strukturtensor, sonst längste Seite) und eine Zufallszahl.

Belegt sind Lage und Umriss der Äcker und die Farbe im Luftbild. Die Kultur ist daraus abgeleitet und genähert: beige und gelblich -> Getreide, dunkelgrün -> Mais, mittelgrün -> Mais, Zuckerrüben oder Kartoffeln,
hellgrün -> Kunstwiese, Rüben oder Kartoffeln, braun oder grau -> offener Boden mit junger Reihenkultur.

Dazu aus derselben Karte ohne Teilung nach Farbe: Schilf (TypoCH 2.1, 2.1.2.x), Zwergstrauchheiden mit Alpenrosen (5.4.x), Grünerlen und andere Gebüsche (5.3, 5.3.9).
Obstanlagen (8.1, 8.1.5, 8.1.7): nur Flächen, in denen das Luftbild Reihen zeigt. Richtung und Abstand kommen aus der stärksten Welle im Frequenzbild (2,6 bis 7 m); hellgraue Flächen tragen ein Hagelnetz.

Format .akr (deflate): 'AKR1', uint16 Zahl der Felder; je Feld uint8 Kultur (1 Getreide, 2 Mais, 3 offener Boden, 4 Kunstwiese, 5 Rüben, 6 Kartoffeln, 7 Schilf, 8 Zwergsträucher, 9 Gebüsch, 10 Obstanlage, 11 Obstanlage mit Netz), uint8 Richtung (0–255 = 0–180°, gegen x, z nach Süden),
uint8 Zufall (bei 10 und 11: Reihenabstand in 4 cm), uint8 Zahl der Ringe; je Ring uint16 Punktzahl, dann int16 x, z in Viertelmetern ab der Kachelecke.
"""
import os, sys, glob, json, pickle, shutil, subprocess, urllib.request
HIER = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(HIER, '..', 'data', 'acker'); UA = {'User-Agent': 'helvetia-geodaten/1.0 (Spielprojekt; Fassadenfarben)'}
STAC = 'https://data.geo.admin.ch/api/stac/v1/collections/ch.bafu.lebensraumkarte-schweiz/items?limit=60'

def laden():
    import pyogrio
    from shapely import from_wkb, to_wkb, simplify
    os.makedirs(D, exist_ok=True)
    d = json.load(urllib.request.urlopen(urllib.request.Request(STAC, headers=UA), timeout=60)); L = []
    for f in d['features']:
        kt = f['id'].rsplit('_', 1)[1]
        for a in f['assets'].values(): L.append((kt, a['href']))
    for kt, u in sorted(L):
        ziel = os.path.join(D, kt + '.pkl'); zl = os.path.join(D, 'lr_' + kt + '.pkl')
        if os.path.exists(ziel) and os.path.exists(zl): continue
        t = os.path.join(D, 'tmp_' + kt); shutil.rmtree(t, ignore_errors=True); os.makedirs(t)
        subprocess.run(['curl', '-sS', '--fail', '--retry', '4', '-A', UA['User-Agent'], '-o', t + '/p.zip', u], check=True)
        subprocess.run(['unzip', '-oq', t + '/p.zip', '-d', t], check=True); os.remove(t + '/p.zip')
        g = glob.glob(t + '/**/*.gdb', recursive=True)[0]; lay = [l[0] for l in pyogrio.list_layers(g) if l[0].startswith('HabitatMap')][0]
        m, fid, geo, f = pyogrio.raw.read(g, layer=lay, columns=['TypoCH_NUM', 'Probability', 'SHAPE_Area'], where='TypoCH_NUM IN (82, 821, 822)')
        pickle.dump({'wkb': list(geo), 'num': f[0], 'p': f[1], 'area': f[2]}, open(ziel, 'wb'))
        m, fid, geo, h = pyogrio.raw.read(g, layer=lay, columns=['TypoCH_NUM', 'TypoCH', 'SHAPE_Area'], where="(TypoCH LIKE '2%' OR TypoCH LIKE '5%' OR TypoCH LIKE '8.1%') AND SHAPE_Area > 60")
        pickle.dump({'wkb': list(to_wkb(simplify(from_wkb(geo), 1.0))), 'num': h[0], 'typ': h[1], 'area': h[2]}, open(zl, 'wb')); shutil.rmtree(t)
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

LR = {'8.1': 10, '8.1.5': 10, '8.1.7': 10, '2.1': 7, '2.1.2.1': 7, '2.1.2.2': 7, '5.4': 8, '5.4.2': 8, '5.3.9': 9, '5.3': 9}
def _natur():
    """Schilf, Zwergsträucher und Gebüsch in Spielkoordinaten, je Kachel [(Art, Fläche)]"""
    import numpy as np
    from shapely import from_wkb, transform, make_valid, get_parts
    sys.path.insert(0, HIER); from geo import wgs, wx, wz
    p = os.path.join(D, 'natur2.pkl')
    if os.path.exists(p): return pickle.load(open(p, 'rb'))
    def T(c): lo, la = wgs(c[:, 0], c[:, 1]); return np.c_[wx(lo), wz(la)]
    K = {}
    for f in sorted(glob.glob(D + '/lr_??.pkl')):
        d = pickle.load(open(f, 'rb'))
        for b, t, a in zip(d['wkb'], d['typ'], d['area']):
            k = LR.get(t)
            if not k or a < (150 if k == 7 else 1200 if k == 10 else 500 if t != '5.3' else 900): continue
            g = transform(make_valid(from_wkb(b)), T).buffer(-.8).simplify(1.6 if k == 7 else 1.0 if k == 10 else 2.6)
            for g in get_parts(g):
                if g.geom_type != 'Polygon' or g.area < (120 if k == 7 else 400): continue
                x0, z0, x1, z1 = g.bounds
                for i in range(int(x0 // S), int(x1 // S) + 1):
                    for j in range(int(z0 // S), int(z1 // S) + 1): K.setdefault((i, j), []).append((k, g))
    pickle.dump(K, open(p, 'wb')); return K

def _reihen(q, X0, Z0, A, G0):
    """Reihen im Luftbild: (Richtung 0-255, Abstand in 4 cm, Netz) oder None"""
    import numpy as np, cv2, math
    from rasterio.features import rasterize
    from affine import Affine
    p = q.buffer(-3); m_ = S / 4096
    if p.is_empty: return None
    x0, z0, x1, z1 = p.bounds; a0, b0, a1, b1 = [int(v) for v in ((x0 - X0) / m_, (z0 - Z0) / m_, (x1 - X0) / m_ + 1, (z1 - Z0) / m_ + 1)]; a0, b0 = max(a0, 0), max(b0, 0); a1, b1 = min(a1, 4096), min(b1, 4096)
    if a1 - a0 < 8 or b1 - b0 < 8: return None
    M = rasterize([p], (b1 - b0, a1 - a0), transform=Affine(m_, 0, X0 + a0 * m_, 0, m_, Z0 + b0 * m_)).astype(bool)
    if M.sum() < 250: return None
    N_ = 256; H_ = G0[b0:b1, a0:a1]
    if max(M.shape) > N_:   # grosse Fläche: Ausschnitt um den Punkt mit dem grössten Abstand vom Rand
        d = cv2.distanceTransform(np.pad(M, 1).astype(np.uint8), cv2.DIST_L2, 3)[1:-1, 1:-1]; b, a = np.unravel_index(d.argmax(), d.shape); b = min(max(0, b - 128), max(0, M.shape[0] - N_)); a = min(max(0, a - 128), max(0, M.shape[1] - N_)); M = M[b:b + N_, a:a + N_]; H_ = H_[b:b + N_, a:a + N_]; b0 += b; a0 += a
    w = cv2.GaussianBlur(cv2.erode(M.astype(np.float32), np.ones((3, 3))), (0, 0), 1.5); v = (H_ - (H_ * w).sum() / max(w.sum(), 1)) * w; F = np.abs(np.fft.fft2(v, (512, 512))) ** 2; f = np.fft.fftfreq(512, m_); fx, fz = np.meshgrid(f, f); r = np.hypot(fx, fz); band = (r > 1 / 7.0) & (r < 1 / 2.6)
    F *= (r / .25) ** 1.5; P = np.where(band, F, 0); k = P.argmax(); b, a = np.unravel_index(k, P.shape); nah_ = np.hypot(fx - fx[b, a], fz - fz[b, a]) < .012 + .5 / math.sqrt(M.sum() * m_ * m_); nah_ |= np.hypot(fx + fx[b, a], fz + fz[b, a]) < .012 + .5 / math.sqrt(M.sum() * m_ * m_)
    anteil = P[nah_].sum() / max(P.sum(), 1e-9); erwartet = nah_.sum() / band.sum()
    if anteil < .19 or anteil < 7 * erwartet: return None
    ab = 1 / r[b, a]; wi = (math.atan2(fz[b, a], fx[b, a]) + math.pi / 2) % math.pi; c = A[b0:b0 + M.shape[0], a0:a0 + M.shape[1]][M].mean(0); netz = c[2] > c[0] - 6 and c.mean() > 105 and abs(c[1] - c[0]) < 14
    return int(round(wi / math.pi * 256)) % 256, int(min(255, round(ab / .04))), bool(netz)

def _feld(k, w, z, q, X0, Z0):
    import struct, numpy as np
    from shapely.geometry import Polygon
    R = [q.exterior] + [h for h in q.interiors if Polygon(h).area > 60]
    return struct.pack('<4B', k, w, z, min(len(R), 255)) + b''.join(struct.pack('<H', len(h.coords) - 1) + np.round((np.array(h.coords)[:-1] - (X0, Z0)) * 4).clip(-32000, 32000).astype('<i2').tobytes() for h in R[:255])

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
    import struct, zlib, numpy as np
    from shapely import box, get_parts
    (i, j), G, Na, fein = a; X0, Z0 = i * S, j * S; out, z = _aecker((i, j), G, fein) if G else ([], None); rand = box(X0, Z0, X0 + S, Z0 + S); rng = np.random.default_rng((i + 500) * 1000 + j + 7500); z = z or [0.0] * 6; na = [0.0] * 5
    if any(k == 10 for k, g in Na):
        import cv2; im = _bild(i, j, fein); A = np.asarray(im) if im else None; G0 = cv2.cvtColor(A, cv2.COLOR_RGB2GRAY).astype(np.float32) if im else None; G0 = G0 - cv2.GaussianBlur(G0, (0, 0), 5) if im else None
    for k, g in Na:
        for q in get_parts(g.intersection(rand)):
            if q.geom_type != 'Polygon' or q.area <= 60: continue
            if k == 10:
                e = _reihen(q, X0, Z0, A, G0) if A is not None and q.area > 1500 else None
                if e: out.append(_feld(11 if e[2] else 10, e[0], e[1], q, X0, Z0)); na[4 if e[2] else 3] += q.area / 1e4
            else: out.append(_feld(k, 0, int(rng.integers(256)), q, X0, Z0)); na[k - 7] += q.area / 1e4
    if not out: return (i, j), None
    dat = zlib.compress(b'AKR1' + struct.pack('<H', len(out)) + b''.join(out), 9); os.makedirs(os.path.join(HIER, '..', 'acker'), exist_ok=True); open(os.path.join(HIER, '..', 'acker', f'{i}_{j}.akr'), 'wb').write(dat)
    return (i, j), (len(out), len(dat), [round(v, 1) for v in z + na])

def _aecker(ij, G, fein):
    import numpy as np, cv2, math, struct, zlib
    from shapely import box, get_parts, make_valid
    cv2.setNumThreads(1)
    from shapely.geometry import shape
    from rasterio.features import rasterize, shapes
    from affine import Affine
    from PIL import Image
    i, j = ij; im = _bild(i, j, fein)
    if im is None: return [], None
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
            erg.append((q.area, k)); out.append(_feld(k, int(round((w_ % math.pi) / math.pi * 256)) % 256, z, q, X0, Z0))
    return out, [sum(a for a, q in erg if q == k) / 1e4 for k in range(1, 7)]

def felder():
    from multiprocessing import Pool
    K = _bloecke(); Na = _natur(); R = json.load(open(os.environ['INDEX'])); fein = {tuple(v) for v in R.get('fein', [])}; nur = [tuple(map(int, a.split(','))) for a in sys.argv[2:]]; J = [(k, K.get(k, []), Na.get(k, []), fein) for k in sorted(set(K) | set(Na)) if not nur or k in nur]
    ok, sm, by, fe = [], [0] * 11, 0, 0
    with Pool(int(os.environ.get('N', 3))) as P:
        for k, r in P.imap_unordered(_kachel, J):
            if r: ok.append(list(k)); fe += r[0]; by += r[1]; sm = [a + b for a, b in zip(sm, r[2])]
            if nur or len(ok) % 50 == 0: print(k, r, flush=True)
    print(len(ok), 'Kacheln', fe, 'Felder', by, 'Byte; ha je Kultur', [round(v) for v in sm])
    if not nur: json.dump(sorted(ok), open(os.path.join(HIER, '..', 'acker', 'index.json'), 'w'), separators=(',', ':'))

if __name__ == '__main__':
    {'laden': laden, 'felder': felder}[sys.argv[1]]()
