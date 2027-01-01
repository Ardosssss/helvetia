"""Plaetze fuer parkierte Autos in der ganzen Schweiz aus OpenStreetMap (ODbL) -> ../parken/{ix}_{iz}.json, je Region (8 km).

Quellen in OSM:
  amenity=parking (Flaechen, ohne Tiefgarage, Parkhaus, Dach, gedeckt): die einzelnen Felder sind meist nicht erfasst und werden hier
    hineingelegt (genaehert): entlang der erfassten Fahrgassen (service=parking_aisle und Zufahrten in der Flaeche) auf beiden Seiten,
    sonst entlang der Raender, bei breiten Flaechen in Doppelreihen. Laengs-, Quer- oder Schraegparkieren nach orientation, sonst nach
    der Tiefe des Streifens. Hoechstens capacity Felder, wo die Zahl erfasst ist. Nicht in Gebaeuden und nicht auf Strassen.
  amenity=parking_space (einzeln erfasste Felder): unveraendert als kleinstes Rechteck.
  service=driveway: hoechstens ein Auto am Ende einer Hauszufahrt vor dem Haus (genaehert, nicht jede Zufahrt).
Ob ein Platz besetzt ist, welches Auto und welche Farbe, entscheidet das Spiel (src/parken.js) mit festem Zufall nach Lage und Tageszeit.

Datei: {"r": [x, z, winkel, n, schritt, laenge, art, ...]} je Reihe 7 ganze Zahlen:
  x, z     Mitte des ersten Platzes in dm relativ zur Region (ix*8000, iz*8000)
  winkel   Richtung der Reihe in mrad gegen +x (nach +z)
  n        Zahl der Plaetze, schritt: Abstand in cm
  laenge   Laenge des Platzes in dm (Tiefe beim Quer- und Schraegparkieren)
  art      Stellung (0 quer, 1 laengs, 2 schraeg 60 Grad, 3 schraeg 120 Grad) + 4 * Seite (1: Front zur linken Seite der Reihe)
           + 8 * Zutritt (0 oeffentlich, 1 privat, 2 Kunden, 3 Strassenrand, 4 Hauszufahrt) + 64 Linien zeichnen + 128 blaue Zone
           + 256 einzeln erfasst (Linien zeichnet freizeit.js) + 512 Behindertenparkplatz
       {"f": [stoff, ringe, n, x, z, dx, dz, ..., n, ...]} Umrisse der Parkflaechen fuer den Bodenbelag, in dm, je Ring n Ecken, die erste
  absolut, die folgenden als Differenz; stoff 1 Hartbelag oder unbekannt, 2 Kies (surface). Ohne Rasen und Rasengitter.
Aufruf: PBF=auszug.osm.pbf INDEX=index.json python3 parken.py lesen|legen [x z radius]"""
import os, sys, json, math, pickle, collections, hashlib
import numpy as np, shapely
from shapely.geometry import Polygon, LineString, MultiLineString, Point
from shapely.ops import unary_union, linemerge
from shapely.strtree import STRtree
ROOT = os.environ.get('ROOT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'parken'); ROH = os.path.join(ROOT, 'data', 'parken', 'roh.pkl')
wx = lambda lon: (lon - 8.225) * 76300
wz = lambda lat: -(lat - 46.81) * 111200
HW = {'motorway': 0, 'motorway_link': 0, 'trunk': 0, 'trunk_link': 0, 'primary': 1, 'primary_link': 1, 'secondary': 2, 'secondary_link': 2, 'tertiary': 3, 'tertiary_link': 3,
      'residential': 4, 'unclassified': 4, 'living_street': 4, 'service': 5, 'road': 5, 'busway': 3, 'pedestrian': 6}
DEFW = [9, 9, 8, 7, 5.6, 3.6, 5]
NICHT = ('underground', 'multi-storey', 'rooftop', 'garage_boxes', 'carports', 'sheds', 'boat')
RAND = ('street_side', 'lane', 'half_on_kerb', 'on_kerb', 'layby', 'shoulder')
KIES = ('gravel', 'fine_gravel', 'compacted', 'pebblestone', 'unpaved', 'ground', 'dirt', 'sand', 'earth', 'rock', 'gravel;ground')
GRUEN = ('grass', 'grass_paver', 'grass_pavers', 'wood', 'woodchips', 'mud')
FEST = ('paved', 'asphalt', 'concrete', 'paving_stones', 'sett', 'concrete:plates', 'concrete:lanes', 'cobblestone')
KEYS = ('parking', 'access', 'capacity', 'orientation', 'surface', 'markings', 'covered', 'location', 'level', 'layer', 'building', 'indoor', 'parking_space')

def zahl(s):
    try: return float((s or '').replace(',', '.').split(';')[0].replace('m', '').strip())
    except ValueError: return None

def lesen():
    import osmium
    PK = []; SP = []; BD = []; WG = []
    class Hd(osmium.SimpleHandler):
        def area(self, a):
            t = a.tags; am = t.get('amenity')
            if am in ('parking', 'parking_space'):
                try: R = [([(wx(n.lon), wz(n.lat)) for n in r], [[(wx(n.lon), wz(n.lat)) for n in i] for i in a.inner_rings(r)]) for r in a.outer_rings()]
                except Exception: return
                d = {k: t.get(k) for k in KEYS if t.get(k)}
                if any(k.v in ('disc', 'blue') or k.k.startswith('authentication:disc') and k.v != 'no' for k in t) or (t.get('zone') or '').isdigit() and len(t.get('zone')) == 4 or t.get('zone') == 'blau': d['blau'] = 1
                (PK if am == 'parking' else SP).append((d, R)); return
            if t.get('building') and t.get('building') != 'no':
                try:
                    for r in a.outer_rings(): BD.append(np.array([(wx(n.lon), wz(n.lat)) for n in r], 'f4'))
                except Exception: return
        def way(self, w):
            t = w.tags; c = HW.get(t.get('highway'))
            if c is None or t.get('area') == 'yes' or t.get('tunnel', 'no') != 'no': return
            try: P = [(wx(n.lon), wz(n.lat)) for n in w.nodes]
            except Exception: return
            if len(P) < 2: return
            la = zahl(t.get('lanes')); hw = t.get('highway')
            b = min(16, la * 3.2 + .8) if la else 5 if hw.endswith('_link') else 6.6 if t.get('oneway') == 'yes' and c <= 3 else DEFW[c]    # wie pipeline/regions.py
            WG.append((c, sys.intern(t.get('service') or ''), b, t.get('bridge', 'no') != 'no', np.array(P, 'f4')))
    Hd().apply_file(os.environ['PBF'], locations=True, idx='flex_mem')
    os.makedirs(os.path.dirname(ROH), exist_ok=True); pickle.dump((PK, SP, BD, WG), open(ROH, 'wb'), protocol=5); print(len(PK), 'Parkflaechen', len(SP), 'Parkfelder', len(BD), 'Gebaeude', len(WG), 'Strassen und Zufahrten')

# ------------------------------------------------------------------ Geometrie
def h01(x, z, k=0): return int(hashlib.md5(b'%d,%d,%d' % (round(x * 10), round(z * 10), k)).hexdigest()[:8], 16) / 4294967296
def poly(P, I=()):
    q = Polygon(P, [i for i in I if len(i) > 3]); return q if q.is_valid else q.buffer(0)
def ketten(ring, grad=32):
    """Rand in Ketten zerlegen: an Ecken ueber grad Grad getrennt. Umlaufsinn so, dass das Innere links liegt (x, z rechtshaendig gelesen)."""
    P = np.asarray(ring.coords)[:-1]; n = len(P)
    if n < 3: return []
    if not shapely.is_ccw(ring): P = P[::-1]
    d = np.roll(P, -1, 0) - P; w = np.arctan2(d[:, 1], d[:, 0]); dw = np.abs((w - np.roll(w, 1) + np.pi) % (2 * np.pi) - np.pi)
    E = [i for i in range(n) if dw[i] > math.radians(grad)]
    if not E: return [np.vstack([P, P[:1]])]
    K = []
    for a, b in zip(E, E[1:] + [E[0] + n]): K.append(np.array([P[i % n] for i in range(a, b + 1)]))
    return sorted(K, key=lambda k: -np.hypot(*np.diff(k, axis=0).T).sum())
def lauf(K, s):
    """Punkt und Richtung auf einem Linienzug bei der Laenge s (Feld)."""
    d = np.diff(K, axis=0); l = np.hypot(d[:, 0], d[:, 1]); c = np.concatenate([[0], np.cumsum(l)]); i = np.clip(np.searchsorted(c, s, 'right') - 1, 0, len(l) - 1)
    u = d[i] / np.maximum(l[i], 1e-9)[:, None]; return K[i] + u * (s - c[i])[:, None], u
WIN = {0: 90, 1: 0, 2: 60, 3: 120}
def felder(M, u, st, L, B):
    """Vierecke der Plaetze: Mitte M, Reihenrichtung u, Stellung st, Laenge L, Breite B (Auto)."""
    a = math.radians(WIN[st]); ca, sa = math.cos(a), math.sin(a); v = np.stack([u[:, 0] * ca - u[:, 1] * sa, u[:, 0] * sa + u[:, 1] * ca], 1); w = np.stack([-v[:, 1], v[:, 0]], 1)
    hl, hb = L / 2, B / 2; return shapely.polygons(np.stack([M + v * hl + w * hb, M - v * hl + w * hb, M - v * hl - w * hb, M + v * hl - w * hb], 1))
class Lage:
    """Eine Parkflaeche: freie Flaeche F, bisher gelegte Plaetze."""
    def __init__(s, F): s.F = F; shapely.prepare(F); s.G = []; s.R = []; s.n = 0; s.T = None
    def frei(s, Q):
        ok = shapely.covers(s.F, Q)
        if s.G and ok.any():
            if s.T is None: s.T = STRtree(s.G)
            i, _ = s.T.query(Q, predicate='intersects'); ok[np.unique(i)] = False
        return ok
    def reihe(s, K, seite, tief, st, L, schritt, front=None, vor=None, nase=None):
        """Reihe entlang des Linienzugs K: Platzmitte um tief nach links (seite 1) oder rechts (-1). Beste Teilung gewinnt. vor: Weg davor (m), der frei sein muss."""
        ges = np.hypot(*np.diff(K, axis=0).T).sum(); hb = (L if st == 1 else schritt) / 2
        if ges < 2 * hb * .9: return 0
        best = None
        for ph in np.arange(0, schritt, max(.5, schritt / 6)):
            S = np.arange(hb + ph, ges - hb + .05, schritt)
            if not len(S): S = np.array([ges / 2])
            P, u = lauf(K, S); nl = np.stack([-u[:, 1], u[:, 0]], 1) * seite; M = P + nl * tief
            Q = felder(M, u, st, L - .5, 1.9 if st != 1 else 1.85); ok = s.frei(Q)
            if len(K) > 2:                                                                          # Kurven frei lassen, keine Ueberlappung innerhalb der Reihe
                _, ua = lauf(K, np.maximum(S - 2.2, 0)); _, ub = lauf(K, np.minimum(S + 2.2, ges)); ok &= np.abs(ua[:, 0] * ub[:, 1] - ua[:, 1] * ub[:, 0]) < .24
                for i in np.nonzero(shapely.intersects(Q[:-1], Q[1:]))[0]:
                    if ok[i]: ok[i + 1] = False
            if vor and ok.any():
                t = felder(M - nl * (tief if vor is True else 0) + nl * ((L if st != 1 else 2.1) / 2 + 2.2) * (1 if front is None else front), u, st, 2.5, 1.2); ok &= shapely.covers(s.F2, t)
            k = int(ok.sum())
            if best is None or k > best[0]: best = (k, M, u, ok)
        k, M, u, ok = best
        if not k: return 0
        s.R.append((M, u, ok, st, L, schritt, nase or seite)); s.G += list(felder(M[ok], u[ok], st, L - .1, 2.2 if st != 1 else 1.9)); s.T = None; s.n += k; return k

def gassen(P, W, F2):
    """Fahrgassen in der Flaeche als zusammengefuegte Linien."""
    G = []
    for q in W:
        g = q.intersection(P)
        if g.is_empty: continue
        G += [x for x in (g.geoms if hasattr(g, 'geoms') else [g]) if x.geom_type == 'LineString' and x.length > 3]
    if not G: return []
    m = linemerge(MultiLineString(G)) if len(G) > 1 else G[0]; return [np.asarray(x.simplify(.35).coords) for x in (m.geoms if hasattr(m, 'geoms') else [m])]
def tiefe(P, K, seite):
    """Abstand vom Linienzug zum Rand der Flaeche auf einer Seite (Median)."""
    ges = np.hypot(*np.diff(K, axis=0).T).sum(); S = np.linspace(ges * .08, ges * .92, max(3, min(15, int(ges / 4)))); p, u = lauf(K, S); n = np.stack([-u[:, 1], u[:, 0]], 1) * seite; B = P.boundary; D = []
    for a, b in zip(p, n):
        x = LineString([a, a + b * 40]).intersection(B)
        if not x.is_empty: D.append(shapely.distance(Point(a), x))
    return float(np.median(D)) if D else 40.
def legen(P, d, bau, wege, gas):
    """Plaetze in eine Parkflaeche legen. bau: Gebaeude, wege: [(Linie, halbe Breite)], gas: Fahrgassen und Zufahrten (Linien)."""
    art = d.get('parking'); ori = (d.get('orientation') or '').split(';')[0]; cap = zahl(d.get('capacity')); rand = art in RAND
    st0 = {'parallel': 1, 'perpendicular': 0, 'diagonal': 2}.get(ori)
    zu = unary_union([b.buffer(.25) for b in bau]) if bau else None
    F = P.buffer(.45, join_style=2) if rand else P.buffer(.3, join_style=2)
    if zu is not None: F = F.difference(zu)
    F2 = P.buffer(6 if rand else 1)
    if zu is not None: F2 = F2.difference(zu)
    if not rand and wege: F = F.difference(unary_union([l.buffer(b, cap_style=2) for l, b in wege]))
    if F.is_empty or F.area < 9: return None
    A = Lage(F); A.F2 = F2; shapely.prepare(F2)
    u, a = P.length / 2, P.area; w = (u - math.sqrt(max(0, u * u - 4 * a))) / 2                    # mittlere Breite eines Streifens
    K = [k for k in ketten(P.simplify(.25).exterior) if len(k) > 1]
    if not K: return None
    kl = lambda k: np.hypot(*np.diff(k, axis=0).T).sum()
    voll = lambda: cap and A.n >= cap
    schmal = w < 7.6 and kl(K[0]) > 1.2 * w or a < 45
    G = [] if rand or schmal and not gas else gassen(P, gas, F2)
    if schmal and not G:
        st = st0 if st0 is not None else 1 if w < 3.5 else 0
        if st == 1: A.reihe(K[0], 1, w / 2, 1, 5.0, 5.8 if w < 3.5 else 5.4)
        elif st == 2:
            L = 4.9; A.reihe(K[0], 1, w / 2, 2 if h01(*K[0][0]) < .5 else 3, L, 2.9)
        else:
            L = min(5.0, max(4.5, w)); A.reihe(K[0], 1, max(w / 2, 2.2), 0, L, 2.5)
            if w > 5.6 and not rand and A.n < 2 and a > 60: pass
        if not A.n and a >= 11:                                                                 # kleine Flaeche: ein Auto in der Laengsachse
            q = P.minimum_rotated_rectangle; c = np.asarray(q.exterior.coords)[:4]; e = [c[1] - c[0], c[2] - c[1]]; l = [np.hypot(*x) for x in e]; i = int(l[1] > l[0]); m = np.asarray(q.centroid.coords)[0]; v = e[i] / max(l[i], 1e-6)
            if l[i] >= 4.2 and l[1 - i] >= 1.9: A.reihe(np.array([m - v * 2.6, m + v * 2.6]), 1, 0, 1, 5.0, 5.2)
        return A
    ges = 0
    for k in sorted(G, key=lambda k: -kl(k)):                                                       # 1. entlang der Fahrgassen
        for s in (1, -1):
            if voll(): break
            t = tiefe(P, k, s); st = st0
            if st is None: st = 0 if t >= 6.4 else 1
            if st == 1:
                if t < 3.6: continue
                A.reihe(k, s, max(2.4, min(t - 1.05, 4.1)) if t < 6.4 else 4.0, 1, 5.0, 5.7)
            else:
                L = 5.0 if st == 0 else 4.9; ab = t - L / 2 if t < 10.4 else 2.9 + L / 2; A.reihe(k, s, max(ab, 1.9 + L / 2), st, L, 2.5 if st == 0 else 2.9)
        ges += kl(k)
    if not voll():                                                                                  # 2. entlang der Raender, Front zum Rand
        for k in K:
            if voll() or kl(k) < 4.8: break
            st = st0 if st0 is not None else 0
            if st == 0: A.reihe(k, 1, 2.5, 0, 5.0, 2.5, front=1, vor=1, nase=-1)
            elif st == 2: A.reihe(k, 1, 2.45, 2, 4.9, 2.9, front=1, vor=1, nase=-1)
            else: A.reihe(k, 1, 1.15, 1, 5.0, 5.7)
    if not voll() and not G and w > 17:                                                            # 3. breite Flaechen ohne erfasste Gassen: Doppelreihen im Abstand 16 m
        k = K[0]; e = np.array([k[0], k[-1]]); v = (e[1] - e[0]) / max(np.hypot(*(e[1] - e[0])), 1e-6); e = np.array([e[0] - v * 60, e[1] + v * 60])
        for r in range(1, 40):
            if voll(): break
            t = r * 16.0; vor = A.n
            if tiefe_max(P, e) < t - 2: break
            A.reihe(e, 1, t - 2.5, 0, 5.0, 2.5); A.reihe(e, 1, t + 2.5, 0, 5.0, 2.5, nase=-1)
    return A
def tiefe_max(P, e):
    v = e[1] - e[0]; v = v / np.hypot(*v); C = np.asarray(P.exterior.coords); return float((-(C[:, 0] - e[0][0]) * v[1] + (C[:, 1] - e[0][1]) * v[0]).max())
def kuerzen(A, cap):
    """Mehr Plaetze als erfasst: vom Ende her weglassen."""
    zuviel = int(A.n - cap)
    for r in reversed(A.R):
        ok = r[2]; i = np.nonzero(ok)[0][::-1][:max(0, zuviel)]; ok[i] = False; zuviel -= len(i); A.n -= len(i)
        if zuviel <= 0: break
def reihen(A, bits):
    """Gelegte Plaetze als gerade Reihen mit gleichem Abstand."""
    O = []
    for M, u, ok, st, L, schritt, seite in A.R:
        i = 0; n = len(M)
        while i < n:
            if not ok[i]: i += 1; continue
            j = i + 1
            while j < n and ok[j] and abs(u[i][0] * u[j][1] - u[i][1] * u[j][0]) < .03 and u[i] @ u[j] > 0 and np.hypot(*(M[j] - M[i] - u[i] * schritt * (j - i))) < .22: j += 1
            O.append((M[i][0], M[i][1], math.atan2(u[i][1], u[i][0]), j - i, schritt, L, st + (4 if seite > 0 else 0) + bits)); i = j
    return O

def teil(auf):
    """Ein Feld von 4 x 4 km bearbeiten."""
    PK, SP, DW, BD, WG = auf; Z = []; FL = []; st = collections.Counter()
    bp = [poly(b) for b in BD if len(b) > 3]; bt = STRtree(bp) if bp else None
    wl = [LineString(w[4]) for w in WG]; wt = STRtree(wl) if wl else None
    spg = []
    for d, R in SP:                                                                                # einzeln erfasste Felder
        for P, I in R:
            p = poly(P)
            if p.is_empty or p.geom_type != 'Polygon' or not 7 <= p.area <= 60: continue
            q = np.asarray(p.minimum_rotated_rectangle.exterior.coords)[:4]; e1, e2 = q[1] - q[0], q[2] - q[1]; l1, l2 = np.hypot(*e1), np.hypot(*e2); e, L, W = (e1, l1, l2) if l1 >= l2 else (e2, l2, l1)
            if L < 4 or W < 1.7: st['Feld zu klein'] += 1; continue
            c = p.centroid
            if bt is not None and len(bt.query(c, predicate='within')): st['Feld im Gebaeude'] += 1; continue
            spg.append(p); w = math.atan2(e[1], e[0])
            Z.append((c.x, c.y, w, 1, 5.0, L, 1 + (4 if h01(c.x, c.y) < .5 else 0) + 256 + (512 if d.get('parking_space') == 'disabled' else 0) + (128 if d.get('blau') else 0))); st['Feld erfasst'] += 1
    spt = STRtree(spg) if spg else None
    for d, R in PK:
        art = d.get('parking')
        if art in NICHT or d.get('covered', 'no') != 'no' or d.get('indoor', 'no') != 'no' or d.get('building', 'no') != 'no' or d.get('location') in ('underground', 'indoor', 'rooftop', 'roof') or d.get('level') not in (None, '0') or (zahl(d.get('layer')) or 0) < 0: st['nicht im Freien'] += 1; continue
        for P, I in R:
            p = poly(P, I)
            if p.geom_type == 'MultiPolygon': p = max(p.geoms, key=lambda g: g.area)
            if p.is_empty or p.geom_type != 'Polygon' or not 9 <= p.area <= 120000: st['Flaeche unbrauchbar'] += 1; continue
            if p.area >= 18 and d.get('surface') not in GRUEN:                                        # Umriss fuer den Bodenbelag
                q = p.simplify(.25)
                if q.geom_type == 'Polygon' and not q.is_empty: FL.append((2 if d.get('surface') in KIES else 1, [list(x.coords)[:-1] for x in [q.exterior] + [i for i in q.interiors if Polygon(i).area > 6]])); st['Belag %d' % FL[-1][0]] += 1
            if spt is not None:
                k = spt.query(p, predicate='intersects'); f = sum(spg[i].area for i in k)
                if f > .12 * p.area: st['Felder schon erfasst'] += 1; continue
            bau = [bp[i] for i in bt.query(p, predicate='intersects')] if bt is not None else []
            wege = []; gas = []
            for i in (wt.query(p.buffer(9), predicate='intersects') if wt is not None else []):
                c, sv, b, br, _ = WG[i]; g = wl[i]
                if c == 5 and sv in ('parking_aisle', 'driveway', '', 'alley'):
                    if g.intersection(p).length > 4: gas.append(g)
                    if sv != 'driveway': wege.append((g, 1.7))
                elif not br: wege.append((g, b / 2 + .2))
            try: A = legen(p, d, bau, wege, gas)
            except Exception as e: st['Fehler ' + type(e).__name__] += 1; continue
            if A is None or not A.n: st['kein Platz'] += 1; continue
            cap = zahl(d.get('capacity'))
            if cap and cap >= 1 and A.n > cap: kuerzen(A, cap)
            zut = 3 if art in RAND else {'private': 1, 'no': 1, 'permit': 1, 'residents': 1, 'customers': 2, 'visitors': 2}.get(d.get('access'), 0)
            sf = d.get('surface'); lin = d.get('markings') != 'no' and (sf in FEST or sf is None and (A.n >= 4 and zut != 1 or zut == 3))
            r = reihen(A, 8 * zut + (64 if lin else 0) + (128 if d.get('blau') else 0)); Z += r; st['Flaechen belegt'] += 1; st['Plaetze Zutritt %d' % zut] += A.n
            if cap: st['mit capacity'] += 1; st['capacity'] += cap; st['gelegt bei capacity'] += A.n
    PT = STRtree([LineString([(r[0], r[1]), (r[0] + math.cos(r[2]) * r[4] * max(r[3] - 1, .01), r[1] + math.sin(r[2]) * r[4] * max(r[3] - 1, .01))]) for r in Z]) if Z else None
    for w in DW:                                                                                   # Hauszufahrten: ein Auto vor dem Haus
        P = np.asarray(w[4]); 
        for K in (P, P[::-1]):
            if h01(*K[-1], 1) > .5: continue
            e = K[-1]; q = Point(e); near = bt.query(q, predicate='dwithin', distance=9) if bt is not None else []
            if not len(near): continue
            ges = np.hypot(*np.diff(K, axis=0).T).sum()
            if ges < 7: continue
            if any(wl[i].distance(q) < 4 and WG[i][1] != 'driveway' for i in wt.query(q.buffer(4), predicate='intersects')): continue
            m, u = lauf(K, np.array([ges - 2.9])); B = felder(m, u, 1, 4.6, 1.9)[0]
            b = [bp[i] for i in bt.query(B.buffer(12))]
            if any(x.intersects(B) for x in b): m, u = lauf(K, np.array([max(3, ges - 4.6)])); B = felder(m, u, 1, 4.6, 1.9)[0]
            if any(x.intersects(B) for x in b): st['Zufahrt im Haus'] += 1; continue
            if PT is not None and len(PT.query(Point(m[0]), predicate='dwithin', distance=6)): continue
            if any(WG[i][1] != 'driveway' and wl[i].distance(B) < WG[i][2] / 2 + .2 for i in wt.query(B.buffer(9))): st['Zufahrt an Strasse'] += 1; continue
            Z.append((m[0][0], m[0][1], math.atan2(u[0][1], u[0][0]), 1, 5.0, 5.0, 1 + (4 if h01(*e, 2) < .7 else 0) + 32)); st['Hauszufahrt'] += 1
    return Z, FL, st

def haupt():
    PK, SP, BD, WG = pickle.load(open(ROH, 'rb')); idx = json.load(open(os.environ['INDEX'])); REG = {(q[0], q[1]) for q in idx['regions']}; T = 4000.; nur = None
    if len(sys.argv) > 4: nur = [float(v) for v in sys.argv[2:5]]
    F = collections.defaultdict(lambda: ([], [], [], [], [])); k = lambda x, z: (math.floor(x / T), math.floor(z / T))
    def dabei(x, z): return (math.floor(x / 8000), math.floor(z / 8000)) in REG and (nur is None or math.hypot(x - nur[0], z - nur[1]) < nur[2])
    for l, i in ((PK, 0), (SP, 1)):
        for d, R in l:
            x, z = R[0][0][0]
            if dabei(x, z): F[k(x, z)][i].append((d, R))
    for w in WG:
        if w[1] == 'driveway' and dabei(*w[4][-1]): F[k(*w[4][-1])][2].append(w)
    akt = set(F); PK = SP = None
    def rings(P, r=60): return {(a, b) for x, z in (P[0], P[len(P) // 2]) for a in {math.floor((x - r) / T), math.floor((x + r) / T)} for b in {math.floor((z - r) / T), math.floor((z + r) / T)}}
    for b in BD:
        for q in rings(b):
            if q in akt: F[q][3].append(b)
    for w in WG:
        P = w[4]; s = {q for i in range(0, len(P), 3) for q in rings([P[i]], 130)} | rings([P[-1]], 130)
        for q in s:
            if q in akt: F[q][4].append(w)
    BD = WG = None; import gc; gc.collect(); gc.freeze()
    from multiprocessing import Pool
    st = collections.Counter(); reg = collections.defaultdict(list); fl = collections.defaultdict(list); n = 0; auf = sorted(F.values(), key=lambda f: -len(f[0]) - len(f[2]) / 9)
    with Pool(int(os.environ.get('KERNE', 3))) as pool:
        for Z, FL, s in pool.imap_unordered(teil, auf, chunksize=1):
            st.update(s); n += 1
            for stoff, ringe in FL:
                ix, iz = math.floor(ringe[0][0][0] / 8000), math.floor(ringe[0][0][1] / 8000)
                if (ix, iz) not in REG: continue
                o = fl[(ix, iz)]; o += [stoff, len(ringe)]
                for R in ringe:
                    o.append(len(R)); vx = vz = 0
                    for x, z in R: a, b = round((x - ix * 8000) * 10), round((z - iz * 8000) * 10); o += [a - vx, b - vz]; vx, vz = a, b
            for x, z, w, m, schritt, L, art in Z:
                ix, iz = math.floor(x / 8000), math.floor(z / 8000)
                if (ix, iz) in REG: reg[(ix, iz)] += [round((x - ix * 8000) * 10), round((z - iz * 8000) * 10), round(w * 1000), m, round(schritt * 100), round(L * 10), art]
            if n % 100 == 0: print(n, '/', len(auf), flush=True)
    os.makedirs(OUT, exist_ok=True)
    if nur is None:
        for f in os.listdir(OUT): os.remove(os.path.join(OUT, f))
    for q in (REG if nur is None else reg): json.dump({'quelle': 'OpenStreetMap-Mitwirkende, ODbL', 'r': reg.get(q, []), 'f': fl.get(q, [])}, open(os.path.join(OUT, '%d_%d.json' % q), 'w'), separators=(',', ':'))
    print(json.dumps(dict(sorted(st.items())), ensure_ascii=False), sum(len(v) // 7 for v in reg.values()), 'Reihen', sum(sum(v[3::7]) for v in reg.values()), 'Plaetze')
if __name__ == '__main__': lesen() if sys.argv[1] == 'lesen' else haupt()
