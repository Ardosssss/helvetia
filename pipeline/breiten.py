"""Breite und Belag der Strassen aus swissTLM3D (swisstopo, OGD) -> ../breite/{ix}_{iz}.json, je Region (8 km).

Die Strassenstuecke der Regionen (r/{ix}_{iz}.json, aus OpenStreetMap) tragen ohne Angabe eine Standardbreite je Klasse (Quartier- und Landstrasse 5,6 m,
Verbindungsstrasse 7 m ...). swissTLM3D teilt jede Strasse in eine Breitenklasse ein. Die Grenzen sind an 16 939 OSM-Wegen mit gemessener Breite geprueft (Median):
  10m Strasse ueber 10,2 m (11,5), 8m 8,2 bis 10,2 (9), 6m 6,2 bis 8,2 (7), 4m 4,2 bis 6,2 (5), 3m 2,8 bis 4,2 (3,2), 2m Weg 1,8 bis 2,8 m.
Jedes Strassenstueck bekommt die Klasse der nahen, gleich gerichteten Achse (Abstand hoechstens 5,5 m, alle 8 m geprueft), entlang der Strasse geglaettet.
Standardbreiten werden durch den Median der Klasse und des Strassentyps ersetzt, Breiten aus der Spurzahl nur in die Klasse hineingeschoben
(nie schmaler als 2,8 m je Spur, Einbahnstuecke nie auf die Breite der ganzen Strasse).
Unveraendert: Autobahnen und Autostrassen, Auf- und Ausfahrten, getrennte Fahrbahnen, Kreisel, Stuecke ohne Achse in der Naehe.
Datei: {"n": Zahl der Stuecke, "w": [Stueck, Breite in dm, ...], "k": [Stuecke mit Naturbelag]}.
Aufruf: TLM=ordner_mit_swissTLM3D_TLM_STRASSE.shp REG=ordner_mit_r-json python3 breiten.py [ix_iz ...]"""
import json, math, os, sys, glob, collections, numpy as np, shapely
from shapely.strtree import STRtree
from pyproj import Transformer
from pyogrio.raw import read
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); OUT = os.path.join(ROOT, 'breite')
SHP = os.path.join(os.environ.get('TLM', ''), 'swissTLM3D_TLM_STRASSE.shp'); REG = os.environ.get('REG', os.path.join(ROOT, 'data', 'portale', 'r'))
T = Transformer.from_crs(4326, 2056, always_xy=True)
KL = {'10m Strasse': 10, '8m Strasse': 8, '6m Strasse': 6, '4m Strasse': 4, '3m Strasse': 3, '2m Weg': 2}
DEFW = [9, 9, 8, 7, 5.6, 3.6, 5, 3]                                                               # wie pipeline/regions.py
BER = {10: (10.6, 99), 8: (8.5, 10.0), 6: (6.5, 8.0), 4: (4.5, 6.0), 3: (3.0, 4.0), 2: (2.4, 2.8)}   # Klasse mit etwas Abstand zu den Grenzen
MED = {1: {10: 11.0, 8: 9.0, 6: 7.0, 4: 5.4, 3: 4.0}, 2: {10: 11.0, 8: 9.0, 6: 7.0, 4: 5.5, 3: 4.0}, 3: {10: 11.0, 8: 9.0, 6: 7.0, 4: 5.4, 3: 4.0},
       4: {10: 11.0, 8: 9.0, 6: 7.0, 4: 5.0, 3: 3.3, 2: 2.9}, 5: {10: 8.0, 8: 7.0, 6: 5.8, 4: 4.4, 3: 3.1, 2: 2.6}}   # Median je Strassentyp (OSM width)

def lv(x, z): return T.transform(8.225 + np.asarray(x) / 76300, 46.81 - np.asarray(z) / 111200)
def region(f):
    R = json.load(open(f)); ix, iz = R['ix'], R['iz']; rd = R['roads']; st = collections.Counter(); N = len(rd); leer = {'n': N, 'w': [], 'k': []}
    if not rd: return (ix, iz), leer, st
    c = lv([ix * 8000 - 50, ix * 8000 + 8050] * 2, [iz * 8000 - 50, iz * 8000 - 50, iz * 8000 + 8050, iz * 8000 + 8050])
    m, _, g, F = read(SHP, columns=['OBJEKTART', 'KUNSTBAUTE', 'BELAGSART'], bbox=(min(c[0]), min(c[1]), max(c[0]), max(c[1])))
    k = [i for i, o in enumerate(F[0]) if o in KL and F[1][i] not in ('Treppe', 'Tunnel', 'Unterfuehrung')]
    if not k: return (ix, iz), leer, st
    G = shapely.force_2d(shapely.from_wkb(g[k])); cl = np.array([KL[F[0][i]] for i in k]); na = np.array([F[2][i] == 'Natur' for i in k]); t = STRtree(G)
    XY = []; P = []; own = []; dirs = []; lang = np.zeros(N)
    for n, r in enumerate(rd):
        X, Y = lv(np.array(r[6::2]) / 10 + ix * 8000, np.array(r[7::2]) / 10 + iz * 8000); d = np.hypot(np.diff(X), np.diff(Y)); s = np.concatenate([[0], np.cumsum(d)]); L = lang[n] = s[-1]; XY.append((X, Y))
        if L < 1 or r[0] in (0, 6, 7): continue
        q = np.arange(min(4, L / 2), L, 8.) if L > 8 else np.array([L / 2]); i = np.clip(np.searchsorted(s, q) - 1, 0, len(d) - 1)
        P += list(zip(np.interp(q, s, X), np.interp(q, s, Y))); own += [n] * len(q); dirs += list(np.arctan2(np.diff(Y)[i], np.diff(X)[i]))
    if not P: return (ix, iz), leer, st
    P = shapely.points(np.array(P)); own = np.array(own); dirs = np.array(dirs); pi, gi = t.query(P, predicate='dwithin', distance=5.5); dd = shapely.distance(P[pi], G[gi])
    s = shapely.line_locate_point(G[gi], P[pi]); A = shapely.line_interpolate_point(G[gi], np.maximum(s - 2, 0)); B = shapely.line_interpolate_point(G[gi], s + 2)
    w = np.abs(np.sin(np.arctan2(shapely.get_y(B) - shapely.get_y(A), shapely.get_x(B) - shapely.get_x(A)) - dirs[pi])); ok = w < .35; pi, gi, dd = pi[ok], gi[ok], dd[ok]
    o = np.lexsort((dd, pi)); pi, gi = pi[o], gi[o]; f1 = np.unique(pi, return_index=True)[1]; V = [collections.Counter() for _ in rd]; nat = np.zeros(N); np_ = np.bincount(own, minlength=N)
    for p, q in zip(pi[f1], gi[f1]): V[own[p]][int(cl[q])] += 1; nat[own[p]] += na[q]
    K = [None] * N
    for n, v in enumerate(V):
        if v and sum(v.values()) >= .5 * np_[n]: K[n] = v.most_common(1)[0][0]
    # Nachbarn: am Ende jedes Stuecks das geradeste mit gleicher Klasse und gleichem Namen
    E = collections.defaultdict(list)
    for n, r in enumerate(rd):
        if r[0] in (0, 6, 7) or len(r) < 10: continue
        for e, (a, b) in ((0, (6, 8)), (1, (-2, -4))):
            dx, dz = r[a] - r[b], r[a + 1] - r[b + 1]; l = math.hypot(dx, dz) or 1; E[(r[a], r[a + 1])].append((n, e, dx / l, dz / l))   # Richtung aus dem Stueck hinaus
    NB = [[None, None] for _ in rd]
    for L in E.values():
        for n, e, ux, uz in L:
            b = [(ux * vx + uz * vz, q) for q, _, vx, vz in L if q != n and rd[q][0] == rd[n][0] and rd[q][2] == rd[n][2]]
            if b and min(b)[0] < -.5: NB[n][e] = min(b)[1]
    for _ in range(3):                                                                             # kurze Ausreisser an die Nachbarn angleichen
        neu = list(K)
        for n in range(N):
            if K[n] is None and not any(q is not None and K[q] for q in NB[n]): continue
            g_ = collections.Counter()
            if K[n]: g_[K[n]] += min(lang[n], 250)
            for q in NB[n]:
                if q is not None and K[q]: g_[K[q]] += .62 * min(lang[q], 120)
            if g_: neu[n] = g_.most_common(1)[0][0] if K[n] or lang[n] < 60 else None
        K = neu
    # getrennte Fahrbahnen: Einbahnstueck mit entgegengesetztem Einbahnstueck daneben
    ein = [n for n, r in enumerate(rd) if r[1] & 2 and r[0] not in (0, 6, 7) and lang[n] > 1]; dual = set()
    if ein:
        LS = [shapely.linestrings(np.stack(XY[n], 1)) for n in ein]; et = STRtree(LS); mi = [shapely.line_interpolate_point(l, .5, normalized=True) for l in LS]; qi, qj = et.query(mi, predicate='dwithin', distance=16)
        rich = lambda l, p: (lambda s: (shapely.get_coordinates(shapely.line_interpolate_point(l, s + 2)) - shapely.get_coordinates(shapely.line_interpolate_point(l, max(0, s - 2))))[0])(shapely.line_locate_point(l, p))
        for a, b in zip(qi, qj):
            if a == b: continue
            u, v = rich(LS[a], mi[a]), rich(LS[b], mi[a]); l = math.hypot(*u) * math.hypot(*v)
            if l > 0 and (u @ v) / l < -.8: dual.add(ein[a]); dual.add(ein[b])
    W = []; kies = []
    for n, r in enumerate(rd):
        if r[0] in (0, 6, 7): continue
        if nat[n] > .5 * np_[n] and nat[n] and r[0] >= 3 and not r[1] & 1: kies.append(n); st['km Naturbelag'] += lang[n] / 1000
        if not K[n]: st['km ohne Achse'] += lang[n] / 1000; continue
        c, w0 = r[0], r[3] / 10; X, Y = XY[n]; h = np.unwrap(np.arctan2(np.diff(Y), np.diff(X)))
        if r[1] & 2 and (n in dual or abs(w0 - 5) < .01 and c <= 3 or len(h) and np.ptp(h) > 1.0): st['km getrennt, Kreisel'] += lang[n] / 1000; continue
        k_ = K[n]; lo, hi = BER[k_]
        if c <= 4 and k_ == 2 and c < 4: k_ = 3; lo, hi = BER[3]
        w1 = MED[c].get(k_, lo) if abs(w0 - DEFW[c]) < .01 or c <= 3 and abs(w0 - 6.6) < .01 else min(max(w0, lo), hi)
        sp = round((w0 - .8) / 3.2) if abs((w0 - .8) / 3.2 - round((w0 - .8) / 3.2)) < .02 else 0        # Breite aus der Spurzahl (regions.py): die Spuren muessen Platz haben,
        if sp > 1 and w1 < 2.8 * sp or r[1] & 2 and (sp == 1 and c <= 3 or w1 > w0 + 1.5): st['km Spurzahl gilt'] += lang[n] / 1000; continue   # und ein Einbahnstueck bekommt nicht die Breite der ganzen Strasse
        if abs(w1 - w0) >= .25: W += [n, round(w1 * 10)]; st['km geaendert'] += lang[n] / 1000; st['km %d: %s' % (c, 'breiter' if w1 > w0 else 'schmaler')] += lang[n] / 1000
        else: st['km gleich'] += lang[n] / 1000
    return (ix, iz), {'n': N, 'w': W, 'k': kies}, st
if __name__ == '__main__':
    from multiprocessing import Pool
    F = sorted(glob.glob(os.path.join(REG, '*.json')))
    if len(sys.argv) > 1: F = [f for f in F if os.path.basename(f)[:-5] in sys.argv[1:]]
    os.makedirs(OUT, exist_ok=True); S = collections.Counter()
    with Pool(int(os.environ.get('KERNE', 3))) as p:
        for (ix, iz), d, st in p.imap_unordered(region, F, chunksize=2): S.update(st); json.dump(d, open(os.path.join(OUT, f'{ix}_{iz}.json'), 'w'), separators=(',', ':'))
    print(len(F), 'Regionen', {k: round(v) for k, v in sorted(S.items())})
