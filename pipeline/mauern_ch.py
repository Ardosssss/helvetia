"""Mauern, Zaeune, Hecken und Leitplanken aus OpenStreetMap (ODbL) -> ../mauern/{ix}_{iz}.json, je Region (8 km).

Uebernommen: barrier = wall, retaining_wall, city_wall, fence, hedge, guard_rail, jersey_barrier (Linien; geschlossene Wege als Umriss).
Weggelassen: kerb und handrail (Trottoirkanten zeichnet das Spiel selbst), Wege mit location=underground, tunnel oder indoor,
             auf Bruecken (bridge oder layer ab 1),
             und alles im Umgebungsfeld Beromuenster (8.14-8.24 / 47.16-47.25), wo ort/mauern.json und ort/umgebung.json gelten.
Luecken: an Toren und Durchgaengen auf der Linie (Knoten mit barrier=gate, lift_gate, swing_gate, entrance, stile, kissing_gate, ...;
         Breite aus width, sonst nach Art) und dort, wo ein Weg oder eine Strasse die Linie in einem gemeinsamen Knoten kreuzt
         (Breite nach Strassenart).
Eintrag: [art, hoehe_dm, x0, z0, x1, z1, ...], Koordinaten in Dezimetern relativ zur Region (ix*8000, iz*8000); jedes Segment liegt
         in der Region seines Mittelpunkts.
art: 1 Mauer (Beton/unbekannt), 2 Steinmauer (stone, dry_stone, masonry, gabion), 3 Backsteinmauer, 4 Stuetzmauer,
     5 Stadt-/Burgmauer (barrier=city_wall, historic=citywalls, wall=castle_wall),
     6 Laermschutzwand, 7 Zaun unbekannt (gezeichnet als Maschendraht), 8 Maschendraht/Gitter, 9 Holzzaun, 10 Weidezaun (Draht, Elektro),
     11 Gelaender, 12 Lattenzaun quer (split_rail, post_and_rail, knee_rail), 13 Hecke, 14 Leitplanke, 15 Betonleitwand (jersey_barrier),
     16 Lawinen- und Steinschlagverbau (fence_type=avalance, rockfall_net).
Hoehe: height in OSM (0,2 bis 12 m), sonst der Median der OSM-Hoehenangaben desselben Untertyps (fence_type bzw. wall, ab 10 Angaben),
       sonst derselben Art (ab 50 Angaben), sonst ein genaeherter Wert (VOR). Alles ohne eigene Angabe ist genaehert."""
import os, re, json, math, collections, statistics
import osmium
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'mauern'); os.makedirs(OUT, exist_ok=True)
import sys
PBF = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'data', 'ch.osm.pbf')   # Auszug; mit Randzone (planet.osm.ch switzerland-padded) auch jenseits der Grenze
wx = lambda lon: (lon - 8.225) * 76300
wz = lambda lat: -(lat - 46.81) * 111200
BERO = (8.14, 8.24, 47.16, 47.25)
STEIN = {'stone', 'dry_stone', 'masonry', 'gabion', 'limestone', 'sandstone', 'granite', 'stone_wall', 'rock'}
def art(t):
    b = t.get('barrier'); w = (t.get('wall') or '').lower(); m = (t.get('material') or '').lower(); f = (t.get('fence_type') or '').lower()
    if b == 'city_wall' or b in ('wall', 'retaining_wall') and (t.get('historic') in ('citywalls', 'city_wall', 'city_walls') or w == 'city_wall'): return 5
    if b == 'wall':
        if w == 'noise_barrier': return 6
        if w in ('castle_wall',): return 5
        if w in ('dry_stone', 'stone', 'stone_wall', 'gabion') or m in STEIN: return 2
        if w == 'brick' or m == 'brick': return 3
        return 1
    if b == 'retaining_wall': return 4
    if b == 'hedge': return 13
    if b == 'guard_rail': return 14
    if b == 'jersey_barrier': return 15
    if b == 'fence':
        if f in ('chain_link', 'metal', 'wire_mesh', 'bars', 'mesh', 'metal_bars'): return 8
        if f in ('wood', 'palisade', 'panel', 'hedge'): return 9
        if f in ('avalance', 'avalanche', 'snow_fence', 'rockfall_net'): return 16
        if f in ('wire', 'electric', 'barbed_wire', 'pole', 'barbed', 'electric_fence', 'knotted_wire_netting'): return 10
        if f in ('railing',): return 11
        if f in ('split_rail', 'post_and_rail', 'rail', 'knee_rail'): return 12
        return 7
    return 0
def untertyp(t):
    b = t.get('barrier')
    if b == 'fence': return 'fence:' + (t.get('fence_type') or '').lower()
    if b == 'wall': return 'wall:' + (t.get('wall') or '').lower()
    return b
def zahl(s):
    m = re.match(r'\s*(\d+(?:[.,]\d+)?)\s*(m|cm)?\s*$', s or '')
    if not m: return None
    v = float(m.group(1).replace(',', '.')); v = v / 100 if m.group(2) == 'cm' else v
    return v if .2 <= v <= 12 else None
# Lueckenbreite an Knoten (m), nach barrier-Art des Knotens
TOR = {'gate': 3, 'lift_gate': 3.5, 'swing_gate': 3, 'hampshire_gate': 3, 'sally_port': 3, 'entrance': 2, 'yes': 2, 'cattle_grid': 3.5,
       'kissing_gate': 1.2, 'stile': 1, 'turnstile': 1, 'full-height_turnstile': 1.2, 'wicket_gate': 1.2, 'motorcycle_barrier': 1.5,
       'cycle_barrier': 2, 'chain': 3, 'bollard': 1.5, 'border_control': 6, 'toll_booth': 6, 'spikes': 3, 'sliding_gate': 4, 'bump_gate': 3}
# Lueckenbreite, wo ein Weg die Linie in einem gemeinsamen Knoten kreuzt (m)
WEG = {'motorway': 14, 'trunk': 10, 'primary': 9, 'secondary': 8, 'tertiary': 7, 'unclassified': 5.5, 'residential': 6, 'living_street': 5,
       'service': 4, 'track': 3.5, 'pedestrian': 4, 'footway': 1.8, 'path': 1.6, 'cycleway': 2.2, 'bridleway': 2, 'steps': 1.8,
       'motorway_link': 8, 'trunk_link': 7, 'primary_link': 7, 'secondary_link': 7, 'tertiary_link': 6, 'road': 5, 'busway': 6}
st = collections.Counter()
ARTEN = {'wall', 'retaining_wall', 'city_wall', 'fence', 'hedge', 'guard_rail', 'jersey_barrier'}
def weg_ok(t):
    if t.get('barrier') not in ARTEN: return False
    if t.get('location') in ('underground', 'indoor') or t.get('indoor') not in (None, 'no') or t.get('tunnel') not in (None, 'no'): return False
    if t.get('bridge') not in (None, 'no'): return False                  # auf Bruecken: das Spiel kennt die Brueckenhoehe hier nicht
    try:
        if float((t.get('layer') or '0').split(';')[0]) >= 1: return False
    except ValueError: pass
    return True
# 1) Tore und Linienknoten
luecke = {}; knoten = set(); hoehen = collections.defaultdict(list); hoehen_u = collections.defaultdict(list)
for o in osmium.FileProcessor(PBF, osmium.osm.NODE | osmium.osm.WAY).with_filter(osmium.filter.KeyFilter('barrier')):
    t = o.tags
    if o.is_node():
        b = t.get('barrier')
        if b in TOR: luecke[o.id] = zahl(t.get('width')) or TOR[b]
        continue
    if not weg_ok(t): continue
    for n in o.nodes: knoten.add(n.ref)
    h = zahl(t.get('height'))
    if h: hoehen[art(t)].append(h); hoehen_u[(art(t), untertyp(t))].append(h)
st['Torknoten'] = len(luecke)
# 2) Kreuzungen mit Wegen und Strassen
kreuz = {}
for o in osmium.FileProcessor(PBF, osmium.osm.WAY).with_filter(osmium.filter.KeyFilter('highway')):
    t = o.tags; hw = t.get('highway')
    if hw not in WEG or t.get('tunnel') not in (None, 'no') or t.get('bridge') not in (None, 'no'): continue
    w = zahl(t.get('width')) or WEG[hw]
    for n in o.nodes:
        if n.ref in knoten: kreuz[n.ref] = max(kreuz.get(n.ref, 0), w)
st['Kreuzungsknoten'] = len(kreuz)
MED = {a: round(statistics.median(v), 2) for a, v in hoehen.items() if len(v) >= 50}
MED_U = {k: round(statistics.median(v), 2) for k, v in hoehen_u.items() if len(v) >= 10 and k[1].startswith(('fence:', 'wall:'))}
VOR = {1: 1.2, 2: 1.0, 3: 1.5, 4: 1.5, 5: 5, 6: 3, 7: 1.5, 8: 1.8, 9: 1.2, 10: 1.1, 11: 1.0, 12: 1.2, 13: 1.8, 14: .75, 15: .8, 16: 3.5}
DEF = {a: MED.get(a, VOR[a]) for a in VOR}
print('Median je Untertyp:', {k: (v, len(hoehen_u[k])) for k, v in sorted(MED_U.items())})
print('Median der OSM-Hoehen je Art:', {a: (MED.get(a), len(hoehen.get(a, []))) for a in VOR})
# 3) Linien mit Koordinaten, an Luecken aufgetrennt
reg = collections.defaultdict(list); laenge = collections.Counter(); mit_h = collections.Counter()
def schneide(P, ids):
    """Linie P (Liste von (x, z)) an Lueckenknoten auftrennen; gibt Teillinien zurueck."""
    d = [0.0]
    for (ax, az), (bx, bz) in zip(P, P[1:]): d.append(d[-1] + math.hypot(bx - ax, bz - az))
    L = d[-1]; aus = []
    for i, r in enumerate(ids):
        w = max(luecke.get(r, 0), kreuz.get(r, 0))
        if w: aus.append((d[i] - w / 2, d[i] + w / 2))
    if not aus: return [P]
    aus.sort(); frei = []; s = 0.0
    for a, b in aus:
        if a > s: frei.append((s, a))
        s = max(s, b)
    if s < L: frei.append((s, L))
    def punkt(t):
        for i in range(1, len(d)):
            if d[i] >= t:
                f = (t - d[i - 1]) / max(d[i] - d[i - 1], 1e-9); return (P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f)
        return P[-1]
    teile = []
    for a, b in frei:
        if b - a < .4: continue
        Q = [punkt(a)] + [P[i] for i in range(len(P)) if a < d[i] < b] + [punkt(b)]
        teile.append(Q)
    return teile
def vereinfache(P, eps=.15):
    if len(P) < 3: return P
    ax, az = P[0]; bx, bz = P[-1]; dx, dz = bx - ax, bz - az; l = math.hypot(dx, dz) or 1e-9; m, k = -1, 0
    for i in range(1, len(P) - 1):
        e = abs((P[i][0] - ax) * dz - (P[i][1] - az) * dx) / l
        if e > m: m, k = e, i
    if m <= eps: return [P[0], P[-1]]
    return vereinfache(P[:k + 1], eps)[:-1] + vereinfache(P[k:], eps)
for o in osmium.FileProcessor(PBF, osmium.osm.NODE | osmium.osm.WAY).with_locations().with_filter(osmium.filter.KeyFilter('barrier')):
    if not o.is_way(): continue
    t = o.tags
    if not weg_ok(t): continue
    try: LL = [(n.lon, n.lat) for n in o.nodes]; ids = [n.ref for n in o.nodes]
    except Exception: st['ohne Koordinaten'] += 1; continue
    if len(LL) < 2: continue
    if any(BERO[0] < lo < BERO[1] and BERO[2] < la < BERO[3] for lo, la in LL): st['im Umgebungsfeld Beromuenster'] += 1; continue
    a = art(t); h0 = zahl(t.get('height')); h = h0 or MED_U.get((a, untertyp(t))) or DEF[a]
    if h0: mit_h[a] += 1
    P = [(wx(lo), wz(la)) for lo, la in LL]
    for Q in schneide(P, ids):
        Q = vereinfache(Q)
        # Segmente der Region ihres Mittelpunkts zuordnen, aufeinanderfolgende Segmente derselben Region als ein Eintrag
        cur = None; key = None
        for p, q in zip(Q, Q[1:]):
            k = (math.floor((p[0] + q[0]) / 2 / 8000), math.floor((p[1] + q[1]) / 2 / 8000))
            laenge[a] += math.hypot(q[0] - p[0], q[1] - p[1])
            if k != key:
                if cur: reg[key].append(cur)
                key = k; x0, z0 = k[0] * 8000, k[1] * 8000
                cur = [a, int(round(h * 10)), round((p[0] - x0) * 10), round((p[1] - z0) * 10)]
            cur += [round((q[0] - x0) * 10), round((q[1] - z0) * 10)]
        if cur: reg[key].append(cur)
    st['Linien'] += 1
for f in os.listdir(OUT):
    if f.endswith('.json'): os.remove(os.path.join(OUT, f))
for (ix, iz), m in reg.items():
    json.dump({'quelle': 'OpenStreetMap-Mitwirkende, ODbL', 'm': m}, open(os.path.join(OUT, f'{ix}_{iz}.json'), 'w'), separators=(',', ':'))
print(dict(st), len(reg), 'Regionen')
print('Laenge km je Art:', {a: round(v / 1000) for a, v in sorted(laenge.items())})
print('mit Hoehe aus OSM (Linien):', dict(sorted(mit_h.items())))
print('Standardhoehe je Art:', DEF)
# leere Regionsdateien gleich mit anlegen (sonst 404 im Spiel fuer Regionen ohne Eintraege)
import subprocess, sys
subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'leere_regionen.py')], check=False)
