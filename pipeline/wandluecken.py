#!/usr/bin/env python3
"""Wandlücken an Anbau-Stössen schliessen (r/*.b3z, ohne die Regionen neu zu rechnen).

Fehler in regions.py wall_edges: eine Randkante des Dachnetzes wird nur dann Aussenwand, wenn ihre MITTE am Gebäudeumriss
liegt. Läuft eine lange Dachkante an einem Anbau vorbei (T-Stoss: der Anbau teilt die Kante, das Hauptdach nicht), liegt
die Mitte innerhalb des Umrisses (Anbau) und die ganze Kante bekommt keine Wand – auch die Stücke links und rechts des
Anbaus, die am Umriss liegen. Dort sieht man im Spiel unter das Dach ins Haus.

Abhilfe hier: für jede solche Kante die Stücke bestimmen, die am Umriss liegen (≤ 9 cm, wie in regions.py), und als
zusätzliche Aussenwände ANHÄNGEN (neue Eckpunkte am Ende, neue Kanten am Ende der Aussenkanten). Bestehende Eckpunkt- und
Kantennummern bleiben gleich, denn die Beromünster-Fassadenpläne (ort/beromuenster.json) zählen Wände nach Kantennummer.
Ist dieselbe Kante eine Stufenwand (innen), behält sie nur die Stücke abseits des Umrisses (sonst doppelte Wand).
Neue Wände stehen ohne Dachvorsprung an der Dachkante (die Nachbarwände am T-Stoss sind dort auch nicht zurückversetzt).
Löcher im Umriss unter 1 m² (Spalten zwischen Dachteilen) bekommen keine Wand.

Da sich die Länge der Gebäudedatensätze ändert, verschieben sich die Startstellen (p0) der folgenden Gebäude. Die Tabelle
alt → neu wird für jede Region geschrieben und in ort/beromuenster.json (Hausliste je Region, h[0] = p0) übernommen.

Aufruf: python3 wandluecken.py [--schreiben] [ix_iz,...]   (ohne --schreiben nur zählen)"""
import os, sys, json, zlib, math
import numpy as np, shapely
from shapely.geometry import LineString, Polygon
from collections import Counter
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); TOL = .09; MINL = .3


def lesen(ix, iz):
    raw = zlib.decompress(open(os.path.join(ROOT, 'r', f'{ix}_{iz}.b3z'), 'rb').read()); nC = int(np.frombuffer(raw, '<u4', 2)[1])
    dr = np.frombuffer(raw, '<u4', nC * 4, 8).reshape(nC, 4).copy(); U = np.frombuffer(raw, '<u2', offset=8 + nC * 16).astype(np.int64)
    return dr, U


def umriss(V, T):
    fp = shapely.union_all(shapely.buffer(shapely.polygons(V[T][:, :, [0, 2]]), 0.03))
    polys = list(fp.geoms) if fp.geom_type == 'MultiPolygon' else [fp] if fp.geom_type == 'Polygon' else []
    ringe = []
    for p in polys:
        ringe.append(p.exterior)
        for r in p.interiors:
            if Polygon(r).area >= 1.0: ringe.append(r)
    return shapely.union_all([LineString(r.coords) for r in ringe]) if ringe else None, fp


def stuecke(a, b, rand):
    """Teile der Strecke a→b (Parameter 0..1), die am Umriss liegen, und die übrigen."""
    seg = LineString([a, b]); L = seg.length
    if L < MINL: return [], []
    zone = rand.buffer(TOL); an = seg.intersection(zone); T = []
    for g in getattr(an, 'geoms', [an]):
        if g.is_empty or g.geom_type != 'LineString' or g.length < MINL: continue
        t0, t1 = sorted((seg.project(shapely.Point(g.coords[0])) / L, seg.project(shapely.Point(g.coords[-1])) / L)); T.append((t0, t1))
    T.sort(); rest = []; t = 0.0
    for t0, t1 in T:
        if (t0 - t) * L >= MINL: rest.append((t, t0))
        t = max(t, t1)
    if (1 - t) * L >= MINL: rest.append((t, 1.0))
    return T, rest


def gebaeude(U, p):
    nV, nT, nE, nI = (int(U[p + k]) for k in range(2, 6)); v0 = p + 12; t0 = v0 + nV * 3; e0 = t0 + nT * 3; i0 = e0 + nE * 2
    return nV, nT, nE, nI, v0, t0, e0, i0, i0 + nI * 2


def bedeckt(A, B, Ws, wer=None):
    """Parameterbereiche (0..1) der Wand A→B (je [x, y_oben, z], m), vor denen eine andere Wand aus Ws in gleicher Richtung
    (≤ 12 cm daneben, parallel) steht und nach der Regel wer(j, Höhenunterschied am Anfang, am Ende) zählt
    (ohne Regel: oben höchstens 30 cm tiefer)."""
    dx, dz = B[0] - A[0], B[2] - A[2]; L = math.hypot(dx, dz); out = []
    if L < 1e-6: return out
    ux, uz = dx / L, dz / L
    for j, (C, D) in enumerate(Ws):
        ex, ez = D[0] - C[0], D[2] - C[2]; M = math.hypot(ex, ez)
        if M < .05 or (ex * ux + ez * uz) / M < .95: continue
        qc, qd = (C[0] - A[0]) * -uz + (C[2] - A[2]) * ux, (D[0] - A[0]) * -uz + (D[2] - A[2]) * ux   # Abstand quer zur Wand A→B
        if abs(qc) > .12 and abs(qd) > .12 and qc * qd > 0: continue
        if abs(qd - qc) > 1e-9:                                                                  # schräg: nur der Teil von C→D, der ≤ 12 cm daneben liegt
            sa, sb = sorted(((-.12 - qc) / (qd - qc), (.12 - qc) / (qd - qc))); sa, sb = max(0.0, sa), min(1.0, sb)
            if sb - sa < 1e-6: continue
            C, D = C + (D - C) * sa, C + (D - C) * sb
        elif abs(qc) > .12: continue
        tc = ((C[0] - A[0]) * ux + (C[2] - A[2]) * uz) / L; td = ((D[0] - A[0]) * ux + (D[2] - A[2]) * uz) / L; t0, t1 = max(0.0, min(tc, td)), min(1.0, max(tc, td))
        if (t1 - t0) * L < .05: continue
        hi = lambda t: A[1] + (B[1] - A[1]) * t; hj = lambda t: C[1] + (D[1] - C[1]) * ((t - tc) / (td - tc) if abs(td - tc) > 1e-9 else 0)
        if (wer or (lambda j, da, db: min(da, db) >= -.3))(j, hj(t0) - hi(t0), hj(t1) - hi(t1)): out.append((t0, t1))
    return out


def ohne(an, bed, L, minl):
    """Stücke an (Parameter) ohne die Bereiche bed; Reste kürzer als minl Meter fallen weg."""
    bed = sorted(bed); out = []
    for s0, s1 in an:
        t = s0
        for b0, b1 in bed:
            if b1 <= t or b0 >= s1: continue
            if (b0 - t) * L >= minl: out.append((t, b0))
            t = max(t, b1)
        if (s1 - t) * L >= minl: out.append((t, s1))
    return out


def flicken(U, p, ort=False):
    """Neuer Datensatz (uint16) und Zählung; None = unverändert.
    1) Lücken: Umriss-Stücke von Dachkanten, deren Mitte nicht am Umriss liegt, als Aussenwände anhängen.
    2) Doppelte Aussenwände (gleiche Stelle, gleiche Richtung): die tiefere bzw. spätere wird um das überdeckte Stück gekürzt
       (Kantennummer bleibt; ganz überdeckt = Länge 0, das Spiel lässt sie weg). Nicht bei geplanten Beromünster-Häusern."""
    fl = int(U[p] >> 8); nV, nT, nE, nI, v0, t0, e0, i0, pe = gebaeude(U, p); Z = dict(luecke=0.0, doppelt=0.0, geschuetzt=0)
    if fl & 1 or nT == 0 or nE == 0: return None, Z
    R = U[v0:t0].reshape(-1, 3).astype(np.float64); T = U[t0:e0].reshape(-1, 3); E = [tuple(map(int, e)) for e in U[e0:i0].reshape(-1, 2)]; I = U[i0:pe].reshape(-1, 2)
    VV = [r for r in R]                                                                         # Eckpunkte (×10, örtlich); neue hinten anhängen
    m = lambda k: VV[k] / 10.0
    def punkt(a, b, t):
        if t < 1e-6: return a
        if t > 1 - 1e-6: return b
        VV.append(np.round(VV[a] + (VV[b] - VV[a]) * t)); return len(VV) - 1
    cnt = Counter(); dritte = {}
    for ti, t in enumerate(T):
        for k in range(3):
            a, b, c = int(t[k]), int(t[(k + 1) % 3]), int(t[(k + 2) % 3]); key = (min(a, b), max(a, b)); cnt[key] += 1; dritte[key] = (c, ti)
    rand_e = [e for e, n in cnt.items() if n == 1]; V = R / 10.0; innen = {(int(a), int(b)): k for k, (a, b) in enumerate(I)}; ersetzI = {}; neuE = []
    try: rand, fp = umriss(V, T) if rand_e else (None, None)
    except Exception: rand = None
    # Schutz vor fehlerhaften Rohdaten (z. B. Genf, aus FileGDB): Dreiecke, die sich stark überdecken oder als Spitzen
    # weit hinausragen. Dort keine Wände ergänzen (sonst stehen Wandflossen unter den Fehlern). Saubere Dächer: Summe der
    # Dreiecksflächen ≈ Grundfläche (Median 1,00); fehlerhafte: Genf bei 34 % der Gebäude über 1,3.
    tri = shapely.polygons(V[T][:, :, [0, 2]]) if rand is not None else None
    q_ = shapely.area(tri).sum() / fp.area if rand is not None else 0; pruefen = q_ > 1.05             # nur bei überlappenden Dreiecken einzeln prüfen
    if q_ > 1.2: rand = None; Z['geschuetzt'] = 1
    baum = shapely.STRtree(tri) if rand is not None else None
    def ueberdeckt(ti):
        A0 = shapely.area(tri[ti])
        if A0 < 1e-6: return 1.0
        q = [int(j) for j in baum.query(tri[ti]) if int(j) != ti]
        return min(1.0, sum(shapely.area(shapely.intersection(tri[ti], tri[j])) for j in q) / A0) if q else 0.0
    def spitz(ti):
        P = V[T[ti]][:, [0, 2]]; L = max(np.hypot(*(P[k] - P[(k + 1) % 3])) for k in range(3)); return L > 0 and 2 * shapely.area(tri[ti]) / (L * L) < .02
    if rand is not None:
        for a, b in rand_e:
            if shapely.distance(fp.boundary, shapely.Point((V[a, 0] + V[b, 0]) / 2, (V[a, 2] + V[b, 2]) / 2)) < TOL: continue   # schon Aussenwand (Regel von regions.py)
            an, rest = stuecke((V[a, 0], V[a, 2]), (V[b, 0], V[b, 2]), rand)
            if not an: continue
            c, ti = dritte[(a, b)]
            if pruefen and (spitz(ti) or ueberdeckt(ti) > .5): continue                       # Spitze oder Dreieck grösstenteils unter anderen
            dx, dz = V[b, 0] - V[a, 0], V[b, 2] - V[a, 2]; L = math.hypot(dx, dz)
            if (V[c, 0] - V[a, 0]) * -dz + (V[c, 2] - V[a, 2]) * dx > 0: a, b = b, a; an = [(1 - s1, 1 - s0) for s0, s1 in an][::-1]; rest = [(1 - s1, 1 - s0) for s0, s1 in rest][::-1]   # Normale (-dz, dx) zeigt vom Dach weg
            for s0, s1 in ohne(an, bedeckt(m(a), m(b), [(m(x), m(y)) for x, y in E + neuE]), L, MINL):
                neuE.append((punkt(a, b, s0), punkt(a, b, s1))); Z['luecke'] += (s1 - s0) * L
            k = innen.get((a, b), innen.get((b, a)))
            if k is not None:                                                                   # Stufenwand: nur abseits des Umrisses behalten, Richtung wie bisher
                st = [(punkt(a, b, s0), punkt(a, b, s1)) for s0, s1 in rest]
                ersetzI[k] = st if (int(I[k, 0]), int(I[k, 1])) == (a, b) else [(y, x) for x, y in st]
    nI2 = []
    for k, (a, b) in enumerate(I): nI2 += ersetzI[k] if k in ersetzI else [(int(a), int(b))]
    # Stufenwände vor einer Aussenwand: von einer gleich hohen oder höheren verdeckt -> weg; selbst höher -> als Aussenwand (bis zum Boden),
    # die tiefere Aussenwand kürzt danach Schritt 2 (bei geplanten Beromünster-Häusern bleibt es beim Kürzen)
    E2 = E + neuE; anh = []; nI3 = []; Ws = [(m(x), m(y)) for x, y in E2]
    for a, b in nI2:
        A, B = m(a), m(b); L = math.hypot(B[0] - A[0], B[2] - A[2])
        if L < .05: continue
        st = ohne([(0.0, 1.0)], bedeckt(A, B, Ws, wer=lambda j, da, db: (da + db) / 2 >= -.05), L, .1)
        if len(st) != 1 or st[0] != (0.0, 1.0): Z['doppelt'] += L - sum((s1 - s0) * L for s0, s1 in st)
        for s0, s1 in st:
            hoch = [] if ort else bedeckt(A + (B - A) * s0, A + (B - A) * s1, Ws, wer=lambda j, da, db: True)
            if hoch: E2.append((punkt(a, b, s0), punkt(a, b, s1)))
            else: nI3.append((punkt(a, b, s0), punkt(a, b, s1)))
    nI2 = nI3
    if not ort:
        Ws = [(m(x), m(y)) for x, y in E2]
        for i, (a, b) in enumerate(E2):
            A, B = Ws[i]; L = math.hypot(B[0] - A[0], B[2] - A[2])
            if L < .05: continue
            bed = bedeckt(A, B, [w if j != i else (A, A) for j, w in enumerate(Ws)], wer=lambda j, da, db, i=i: (da + db) / 2 > .05 or ((da + db) / 2 >= -.05 and j < i))
            if not bed: continue
            st = ohne([(0.0, 1.0)], bed, L, .1); Z['doppelt'] += L - sum((s1 - s0) * L for s0, s1 in st)
            if not st: E2[i] = (a, a); continue
            E2[i] = (punkt(a, b, st[0][0]), punkt(a, b, st[0][1])); anh += [(punkt(a, b, s0), punkt(a, b, s1)) for s0, s1 in st[1:]]
    E2 += anh
    if E2 == E and nI2 == [(int(a), int(b)) for a, b in I]: return None, Z
    neuV = np.array(VV[nV:], np.int64).reshape(-1, 3)
    if len(VV) > 65000 or (len(neuV) and (neuV.min() < 0 or neuV.max() > 65000)): return None, Z
    kopf = U[p:p + 12].copy(); kopf[2] = len(VV); kopf[4] = len(E2); kopf[5] = len(nI2)
    rec = np.concatenate([kopf, U[v0:t0], neuV.ravel(), U[t0:e0], np.array(E2, np.int64).ravel(), np.array(nI2, np.int64).ravel() if nI2 else np.zeros(0, np.int64)])
    return rec, Z


def region(ix, iz, schreiben, B, ortp=frozenset()):
    dr, U = lesen(ix, iz); teile = []; neu_dr = []; off = 0; remap = {}; gesehen = set(); B.setdefault('gleich_entfernt', 0)
    for c in dr:
        p = int(c[2]); stueck = []
        for _ in range(int(c[1])):
            pe = gebaeude(U, p)[-1]; key = U[p:pe].tobytes()
            if key in gesehen and p not in ortp: B['gleich_entfernt'] += 1; p = pe; continue      # dasselbe Gebäude zweimal (flimmert): nur einmal behalten
            gesehen.add(key); rec, z = flicken(U, p, p in ortp); B['n'] += 1; B['luecke_m'] += z['luecke']; B['doppelt_m'] += z['doppelt']; B['geschuetzt'] += z['geschuetzt']
            if rec is None: rec = U[p:pe]
            else: B['geaendert'] += 1
            remap[p] = off + sum(len(r) for r in stueck); stueck.append(rec); p = pe
        n = sum(len(r) for r in stueck); neu_dr.append([int(c[0]), len(stueck), off, n]); off += n; teile += stueck
    if schreiben:
        pay = np.concatenate(teile).astype(np.uint16); hd = np.array([0x31443342, len(neu_dr)] + [v for d in neu_dr for v in d], np.uint32)
        open(os.path.join(ROOT, 'r', f'{ix}_{iz}.b3z'), 'wb').write(zlib.compress(hd.tobytes() + pay.tobytes(), 9))
    return remap


def _arbeit(a):
    f, schreiben, ortp = a; ix, iz = map(int, f.split('_')); B = dict(n=0, geaendert=0, luecke_m=0.0, doppelt_m=0.0, geschuetzt=0, gleich_entfernt=0)
    return f, region(ix, iz, schreiben, B, ortp), B


def main():
    from concurrent.futures import ProcessPoolExecutor
    schreiben = '--schreiben' in sys.argv; args = [a for a in sys.argv[1:] if not a.startswith('--')]
    files = [a for a in args[0].split(',')] if args else sorted(f[:-4] for f in os.listdir(os.path.join(ROOT, 'r')) if f.endswith('.b3z'))
    files = [f for f in files if os.path.exists(os.path.join(ROOT, 'r', f + '.b3z'))]                # Regionen ohne Gebäude haben keine Datei
    B = dict(n=0, geaendert=0, luecke_m=0.0, doppelt_m=0.0, geschuetzt=0, gleich_entfernt=0); remaps = {}; je = {}
    op = os.path.join(ROOT, 'ort', 'beromuenster.json'); O = json.load(open(op, encoding='utf-8')); ortp = {rk: frozenset(h[0] for h in lst) for rk, lst in O['haeuser'].items()}
    with ProcessPoolExecutor(max(1, min(4, os.cpu_count() or 1))) as ex:
        for k, (f, rm, b) in enumerate(ex.map(_arbeit, [(f, schreiben, ortp.get(f, frozenset())) for f in files])):
            remaps[f] = rm; je[f] = b
            for x in B: B[x] += b[x]
            print(k + 1, len(files), f, b['n'], b['geaendert'], round(b['luecke_m']), round(b['doppelt_m']), b['geschuetzt'], flush=True)
    if schreiben:
        fehl = 0
        for rk, lst in O['haeuser'].items():
            if rk not in remaps: continue
            for h in lst:
                if h[0] in remaps[rk]: h[0] = remaps[rk][h[0]]
                else: fehl += 1
        open(op, 'w', encoding='utf-8').write(json.dumps(O, ensure_ascii=False, separators=(',', ':')))
        json.dump({rk: {str(a): b for a, b in m.items() if a != b} for rk, m in remaps.items()}, open(os.path.join(ROOT, 'data', 'wandluecken_p0.json'), 'w'))
        json.dump(dict(summe=B, regionen=je), open(os.path.join(ROOT, 'data', 'wandluecken_bilanz.json'), 'w'), indent=0)
        print('Beromünster-Häuser umgeschrieben, nicht gefunden:', fehl)
    print(json.dumps(B))


if __name__ == '__main__':
    main()
