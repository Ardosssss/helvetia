"""Pisten, Rollwege, Haltepunkte, Standplätze und Windsäcke aus OpenStreetMap (ODbL) -> ../flugplatz/{nr}.json und ../flugplatz/index.json für src/flugplatz.js.

  python3 flugplaetze.py <auszug.osm.pbf> <index.json>          (Auszug mit Randzone bzw. ch_voll.osm.pbf aus auszug_voll.py; nur Spielregionen)
index.json: [[nr, x, z, radius, icao], ...] in Metern (x = (lon - 8.225) * 76300, z = -(lat - 46.81) * 111200). Je Flugplatz eine Datei, Koordinaten in Dezimetern relativ zu seiner Mitte:
r: Pisten [belag, breite_dm, name_a, name_e, versatz_a_dm, versatz_e_dm, xa, za, xe, ze]; belag 1 Asphalt, 2 Beton, 3 Gras (weisse Randmarken; in Beromünster weggelassen, dort zeigt sie das Luftbild). name_a gilt für Anflüge auf das Ende a (Richtung a nach e).
   Teilstücke gleicher Nummer auf einer Geraden sind zusammengesetzt; versatz: Schwelle so weit hinter dem Pistenende (runway=displaced_threshold bzw. aeroway=threshold).
t: Rollwege [breite_dm (0 nur Linie: taxilane und auf Vorfeldern), belag, x0, z0, x1, z1, ...]
h: Haltepunkte [art (1 Piste, 2 ILS), x, z, winkel_mrad (Rollrichtung zur Piste gegen +x), breite_dm, piste]
p: Standplätze nur LSZH, LSGG, LFSB [x, z, winkel_mrad] Lage der Nase und Richtung, in die sie zeigt (Ende ohne Anschluss an einen Rollweg)
w: Windsäcke [x, z]
s: Stoppflächen vor den Pistenenden (aeroway=stopway, runway=blast_pad) [breite_dm, belag, x0, z0 (Pistenende), x1, z1]
v: Vorfelder (aeroway=apron) als Umriss [x0, z0, x1, z1, ...], im Spiel ohne Gras
Breiten ohne Angabe genähert: Piste nach Länge 45/30/23/18 m, Gras 30 m; Rollweg 23 m bei Pisten ab 2200 m, sonst 15 bzw. 10 m."""
import collections, json, math, os, re, sys
import osmium
from shapely.geometry import LineString, Polygon
from shapely.ops import unary_union

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PBF, IDX = sys.argv[1], sys.argv[2]
OUT = os.path.join(ROOT, 'flugplatz'); os.makedirs(OUT, exist_ok=True)
REGS = {(q[0], q[1]) for q in json.load(open(IDX))['regions']}
GROSS = {'LSZH', 'LSGG', 'LFSB'}
def xy(l): return ((l.lon - 8.225) * 76300, -(l.lat - 46.81) * 111200)
def drin(p): return (math.floor(p[0] / 8000), math.floor(p[1] / 8000)) in REGS
def zahl(s):
    m = re.search(r'[\d.]+', (s or '').replace(',', '.'))
    try: return float(m.group(0)) if m else 0.0
    except ValueError: return 0.0
def belag(t): s = (t.get('surface') or '').split(':')[0]; return {'asphalt': 1, 'paved': 1, 'concrete': 2, 'grass': 3, 'ground': 3, 'unpaved': 3, 'dirt': 3, 'earth': 3, 'gravel': 3}.get(s, 0)

pisten, flaechen, roll, halt, stand, sack, schwelle, plaetze, stopp = [], [], [], [], [], [], [], [], []
for o in osmium.FileProcessor(PBF, osmium.osm.NODE | osmium.osm.WAY).with_locations().with_filter(osmium.filter.KeyFilter('aeroway')):
    t = {k: v for k, v in o.tags}; a = t['aeroway']
    if t.get('disused') == 'yes' or t.get('abandoned') == 'yes': continue
    if o.is_node():
        p = xy(o.location)
        if not drin(p): continue
        if a == 'holding_position': halt.append((o.id, p, t))
        elif a == 'windsock': sack.append(p)
        elif a == 'threshold': schwelle.append(p)
        elif a == 'aerodrome': plaetze.append((p, t.get('icao') or ''))
        continue
    N = [(n.ref, xy(n.location)) for n in o.nodes if n.location.valid()]
    if len(N) < 2 or not any(drin(p) for _, p in N): continue
    P = [p for _, p in N]; zu = o.nodes[0].ref == o.nodes[-1].ref
    if a == 'stopway' or a == 'runway' and t.get('runway') in ('blast_pad', 'stopway'): stopp.append((P, t, zu))
    elif a == 'runway':
        if zu: flaechen.append((P, t))
        else: pisten.append((P, t))
    elif a in ('taxiway', 'taxilane') and not zu and t.get('area') != 'yes': roll.append((N, t, a))
    elif a == 'parking_position' and not zu and t.get('military') is None: stand.append((N, t))
    elif a == 'aerodrome': plaetze.append(((sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P)), t.get('icao') or ''))

for q in json.load(open(os.path.join(ROOT, 'flugzeuge', 'pisten.json')))['f']: plaetze.append(((q['x'], q['z']), q['icao']))   # Zürich und Genf sind in OSM Relationen
vf = []; filt = osmium.filter.TagFilter(('aeroway', 'apron'))   # Vorfelder: dort liegt schon Belag, Rollwege nur als Linie
for o in osmium.FileProcessor(PBF).with_areas(filt).with_filter(filt):
    if o.is_area(): vf += [Polygon([xy(n.location) for n in q if n.location.valid()]).buffer(0) for q in o.outer_rings() if len(q) > 3]
vorfeld = unary_union([v for v in vf if not v.is_empty]); print('Vorfelder', len(vf), round(vorfeld.area / 1e6, 2), 'km²')
# Pisten zusammensetzen: gleiche Nummer, gleiche Gerade (Teilstücke, versetzte Schwellen, Stoppflächen)
class Piste: pass
S = []
for P, t in pisten:
    r = Piste(); r.a, r.e = P[0], P[-1]; r.t = t; r.ref = t.get('ref') or ''; r.b = belag(t); r.w = zahl(t.get('width')); r.art = t.get('runway') or ''; r.L = math.dist(r.a, r.e); r.x0 = r.x1 = 0.0
    if r.L > 20: S.append(r)
print('Teilstücke', len(S), collections.Counter(r.art for r in S))
def einheit(r): L = math.dist(r.a, r.e) or 1; return ((r.e[0] - r.a[0]) / L, (r.e[1] - r.a[1]) / L)
S.sort(key=lambda r: (bool(r.art), -r.L)); G = []
for r in S:
    for g in G:
        u = einheit(g); q = [((p[0] - g.a[0]) * u[0] + (p[1] - g.a[1]) * u[1], abs((p[0] - g.a[0]) * u[1] - (p[1] - g.a[1]) * u[0])) for p in (r.a, r.e)]; L = math.dist(g.a, g.e)
        if max(q[0][1], q[1][1]) > 14 or (r.ref and g.ref and r.ref != g.ref): continue
        lo, hi = min(q[0][0], q[1][0]), max(q[0][0], q[1][0])
        if hi < -60 or lo > L + 60: continue
        vers = r.art in ('displaced_threshold',)
        if lo < -5: g.x0 += -lo if vers else 0; g.a = (g.a[0] + u[0] * lo, g.a[1] + u[1] * lo)
        if hi > L + 5: g.x1 += hi - L if vers else 0; g.e = (g.e[0] + u[0] * (hi - L), g.e[1] + u[1] * (hi - L))
        g.ref = g.ref or r.ref; g.w = g.w or r.w; g.b = g.b or r.b; break
    else:
        if r.art not in ('blast_pad', 'stopway', 'closed'): G.append(r)
for P, t in flaechen:                                      # Pisten als Fläche: Längsachse des kleinsten Rechtecks, wenn dort noch keine liegt
    try: R = list(Polygon(P).minimum_rotated_rectangle.exterior.coords)[:4]
    except Exception: continue
    l1, l2 = math.dist(R[0], R[1]), math.dist(R[1], R[2])
    A, B, C, D = (R[0], R[1], R[2], R[3]) if l1 >= l2 else (R[1], R[2], R[3], R[0])
    r = Piste(); r.a, r.e = ((A[0] + D[0]) / 2, (A[1] + D[1]) / 2), ((B[0] + C[0]) / 2, (B[1] + C[1]) / 2); r.L = max(l1, l2); r.t = t; r.ref = t.get('ref') or ''; r.b = belag(t); r.w = min(l1, l2); r.art = ''; r.x0 = r.x1 = 0.0
    m = ((r.a[0] + r.e[0]) / 2, (r.a[1] + r.e[1]) / 2); nah = False
    for g in G:
        u = einheit(g); s = (m[0] - g.a[0]) * u[0] + (m[1] - g.a[1]) * u[1]; nah |= -50 < s < math.dist(g.a, g.e) + 50 and abs((m[0] - g.a[0]) * u[1] - (m[1] - g.a[1]) * u[0]) < 40
    if not nah and r.L >= 200 and r.w < 90 and r.L > 6 * r.w: G.append(r)
def abstand(p, r):
    L = math.dist(r.a, r.e); u = einheit(r); s = max(0, min(L, (p[0] - r.a[0]) * u[0] + (p[1] - r.a[1]) * u[1])); return math.dist(p, (r.a[0] + u[0] * s, r.a[1] + u[1] * s))
gut = []
for r in G:
    r.L = math.dist(r.a, r.e)
    if not r.b: r.b = 1 if r.L > 1200 else 0                # Belag unbekannt: lange (Militär-)Pisten Asphalt, kurze bleiben Luftbild
    if not r.b or r.L < 200: continue
    if r.b == 3 and 8.14 < r.a[0] / 76300 + 8.225 < 8.24 and 47.16 < -r.a[1] / 111200 + 46.81 < 47.25: r.b = 4     # Beromünster: echte Randmarken im Luftbild 10/20 cm
    r.w = r.w or (30 if r.b == 3 else 45 if r.L > 2200 else 30 if r.L > 1400 else 23 if r.L > 700 else 18); u = einheit(r)
    for p in schwelle:
        s, q = (p[0] - r.a[0]) * u[0] + (p[1] - r.a[1]) * u[1], abs((p[0] - r.a[0]) * u[1] - (p[1] - r.a[1]) * u[0])
        if q < 25:
            if 20 < s < r.L * .4 and not r.x0: r.x0 = s
            elif 20 < r.L - s < r.L * .4 and not r.x1: r.x1 = r.L - s
    k = math.degrees(math.atan2(u[0], -u[1])) % 360; r.na = r.ne = ''; T = r.ref.replace(' ', '').split('/')
    if len(T) == 2 and all(re.match(r'^\d{1,2}[LCR]?$', x) for x in T):
        ab = lambda x: abs((int(re.match(r'\d+', x).group(0)) * 10 - k + 180) % 360 - 180)
        r.na, r.ne = (T[0], T[1]) if ab(T[0]) < ab(T[1]) else (T[1], T[0])
        if min(ab(T[0]), ab(T[1])) > 35: r.na = r.ne = ''
    gut.append(r)
# Doppelt erfasste Pisten (fast deckungsgleich): die mit Nummer bzw. die längere bleibt
gut.sort(key=lambda r: (not r.na, r.b >= 3, -r.L)); einzel = []
for r in gut:
    m = ((r.a[0] + r.e[0]) / 2, (r.a[1] + r.e[1]) / 2); u = einheit(r)
    if any(abs(u[0] * einheit(g)[1] - u[1] * einheit(g)[0]) < .22 and abstand(m, g) < max(20, (r.w + g.w) / 2) for g in einzel): print('doppelt', r.ref, round(r.L), 'm bei', round(m[0]), round(m[1])); continue
    einzel.append(r)
gut = einzel
# Flugplätze: Pisten näher als 1,5 km gehören zusammen
F = []
for r in sorted(gut, key=lambda r: -r.L):
    m = ((r.a[0] + r.e[0]) / 2, (r.a[1] + r.e[1]) / 2)
    f = next((f for f in F if any(min(math.dist(p, q) for p in (r.a, m, r.e) for q in (g.a, ((g.a[0] + g.e[0]) / 2, (g.a[1] + g.e[1]) / 2), g.e)) < 1500 for g in f['r'])), None)
    if f: f['r'].append(r)
    else: F.append({'r': [r], 't': [], 'h': [], 'p': [], 'w': [], 's': [], 'v': []})
def zu(p, weit=2600):
    b = min(((abstand(p, r), f) for f in F for r in f['r']), key=lambda q: q[0], default=(1e9, None)); return b[1] if b[0] < weit else None
knoten = {}
for N, t, a in roll:
    f = zu(N[len(N) // 2][1])
    if not f: continue
    Lm = max(r.L for r in f['r'] if r.b < 3) if any(r.b < 3 for r in f['r']) else 0; b = belag(t) or (1 if Lm else 3)
    w = 0 if a == 'taxilane' else zahl(t.get('width')) or (23 if Lm > 2200 else 15 if Lm > 1200 else 10); 
    l = LineString([p for _, p in N])
    for teil, tw in ((l.difference(vorfeld), w), (l.intersection(vorfeld), 0)):
        for g in getattr(teil, 'geoms', [teil]):
            if g.geom_type == 'LineString' and g.length > 1: f['t'].append((tw, b, list(g.coords)))
    for i, (nr, p) in enumerate(N): v, n = N[max(0, i - 1)][1], N[min(len(N) - 1, i + 1)][1]; knoten.setdefault(nr, (math.atan2(n[1] - v[1], n[0] - v[0]), w or 23))
for nr, p, t in halt:
    f = zu(p)
    if not f or nr not in knoten: continue
    ht = (t.get('holding_position:type') or 'runway').lower()
    if ht not in ('runway', 'ils', 'cat_ii', 'cat_iii'): continue
    r = min((r for r in f['r'] if r.b < 3), key=lambda r: abstand(p, r), default=None)
    if not r: continue
    wi, w = knoten[nr]; L = math.dist(r.a, r.e); u = einheit(r); s = max(0, min(L, (p[0] - r.a[0]) * u[0] + (p[1] - r.a[1]) * u[1])); q = (r.a[0] + u[0] * s - p[0], r.a[1] + u[1] * s - p[1])
    if math.cos(wi) * q[0] + math.sin(wi) * q[1] < 0: wi += math.pi
    f['h'].append([1 if ht == 'runway' else 2, p, round(((wi + math.pi) % (2 * math.pi) - math.pi) * 1000), round(w * 10), '-'.join(x for x in (r.na, r.ne) if x)])
for f in F:                                                # Haltepunkte mehrerer Rollwegäste auf derselben Fläche: eine Linie, quer zur mittleren Rollrichtung
    H, f['h'] = f['h'], []
    while H:
        g = [H.pop(0)]; neu = True
        while neu:
            neu = [h for h in H if h[0] == g[0][0] and any(math.dist(h[1], q[1]) < 22 for q in g)]; g += neu; H = [h for h in H if h not in neu]
        c, si = sum(math.cos(h[2] / 1000) for h in g), sum(math.sin(h[2] / 1000) for h in g); wi = math.atan2(si, c); n = (-math.sin(wi), math.cos(wi)); m = (sum(h[1][0] for h in g) / len(g), sum(h[1][1] for h in g) / len(g))
        q = [(h[1][0] - m[0]) * n[0] + (h[1][1] - m[1]) * n[1] for h in g]; mi = (min(q) + max(q)) / 2; f['h'].append([g[0][0], (m[0] + n[0] * mi, m[1] + n[1] * mi), round(wi * 1000), round(max(h[3] for h in g) + (max(q) - min(q)) * 10), g[0][4]])
for f in F:
    m = f['r'][0]; m = ((m.a[0] + m.e[0]) / 2, (m.a[1] + m.e[1]) / 2); f['icao'] = min(((math.dist(m, p), c) for p, c in plaetze if c), default=(1e9, ''))[1] if any(math.dist(m, p) < 3500 for p, c in plaetze if c) else ''
for N, t in stand:
    f = zu(N[0][1])
    if not f or f['icao'] not in GROSS: continue
    if N[-1][0] in knoten and N[0][0] not in knoten: N = N[::-1]
    a, e = N[-2][1], N[-1][1]
    if math.dist(N[0][1], e) < 12: continue
    if any(math.dist(e, q[0]) < 30 for q in f['p']): continue                                        # Mehrfachlinien desselben Standplatzes
    f['p'].append((e, math.atan2(e[1] - a[1], e[0] - a[0])))
for P, t, fl in stopp:                                     # Stoppflächen vor den Pistenenden: Achse der Piste, vom Ende nach aussen
    m = (sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P)); f = zu(m, 700)
    if not f: continue
    r = min((r for r in f['r'] if r.b < 3), key=lambda r: abstand(m, r), default=None)
    if not r: continue
    u = einheit(r); S = [(p[0] - r.a[0]) * u[0] + (p[1] - r.a[1]) * u[1] for p in P]; Q = [abs((p[0] - r.a[0]) * u[1] - (p[1] - r.a[1]) * u[0]) for p in P]; L = math.dist(r.a, r.e)
    if min(Q) > 12: continue
    if max(S) < L * .5 and min(S) < -15: e, l, v = r.a, -min(S), (-u[0], -u[1])
    elif min(S) > L * .5 and max(S) > L + 15: e, l, v = r.e, max(S) - L, u
    else: continue
    if l < 600: f['s'].append((max(zahl(t.get('width')), 2 * max(Q) if fl else 0) or r.w, belag(t) or 1, e, (e[0] + v[0] * l, e[1] + v[1] * l)))
for g in getattr(vorfeld, 'geoms', [vorfeld]):
    g = g.simplify(1); f = zu(g.centroid.coords[0]) if g.area > 100 else None
    if f: f['v'].append(g)
for p in sack:
    f = zu(p, 1200)
    if f: f['w'].append(p)
for x in os.listdir(OUT): os.remove(os.path.join(OUT, x))
idx = []; z = collections.Counter(); gr = 0
F.sort(key=lambda f: (f['r'][0].a, ))
for i, f in enumerate(F):
    A = [p for r in f['r'] for p in (r.a, r.e)] + [p for _, _, P in f['t'] for p in P]; cx, cz = round((min(p[0] for p in A) + max(p[0] for p in A)) / 2), round((min(p[1] for p in A) + max(p[1] for p in A)) / 2)
    d = lambda p: [round((p[0] - cx) * 10), round((p[1] - cz) * 10)]
    D = {'quelle': 'OpenStreetMap-Mitwirkende, ODbL', 'r': [[r.b, round(r.w * 10), r.na, r.ne, round(r.x0 * 10), round(r.x1 * 10)] + d(r.a) + d(r.e) for r in f['r'] if r.b != 4], 't': [[round(w * 10), b] + [v for p in P for v in d(p)] for w, b, P in f['t']],
         'h': [[h[0]] + d(h[1]) + h[2:] for h in f['h']], 'p': [d(p) + [round(w * 1000)] for p, w in f['p']], 'w': [d(p) for p in f['w']], 's': [[round(w * 10), b] + d(p) + d(q) for w, b, p, q in f['s']], 'v': [[v for p in list(g.exterior.coords)[:-1] for v in d(p)] for g in f['v']]}
    s = json.dumps(D, separators=(',', ':'), ensure_ascii=False); open(os.path.join(OUT, f'{i}.json'), 'w', encoding='utf-8').write(s); gr += len(s)
    idx.append([i, cx, cz, round(max(math.dist(p, (cx, cz)) for p in A)), f['icao']]); z.update({k: len(D[k]) for k in 'rthpwsv'})
    if f['icao'] in GROSS or f['r'][0].L > 2000: print(i, f['icao'], [(r.na + '/' + r.ne, round(r.L), round(r.w), r.b, round(r.x0), round(r.x1)) for r in f['r']], {k: len(D[k]) for k in 'thpw'})
json.dump(idx, open(os.path.join(OUT, 'index.json'), 'w'), separators=(',', ':'))
print('Flugplätze', len(F), dict(z), 'Belag', collections.Counter(r.b for r in gut), round(gr / 1024), 'kB')
