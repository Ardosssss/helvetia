"""Feld-, Wald- und Wanderwege aus OpenStreetMap (ODbL) für den Boden aus der Nähe (src/wege.js): ../wege/<ix>_<iz>.bin
Aufruf: INDEX=<Regionenindex> PBF=<Auszug> python3 wege.py
Datei: je Wegstück Art (1 Byte), Breite dm (1 Byte), Punktzahl (Varint), Punkte in 0,25 m ab Region, erster absolut, dann Differenzen (Zickzack-Varint, x und z).
Art = Stoff + 16 · Grasstreifen (0 bis 5): Stoff 1 Asphalt/Beton, 2 Kies, 3 Erde mit Gras (zwei Spuren), 4 schmaler Pfad. Ohne Angabe nach tracktype und Wegart (genähert)."""
import collections, json, math, os
import osmium
from shapely.geometry import LineString
from geo import wx, wz, REG
HIER = os.path.dirname(os.path.abspath(__file__)); PBF = os.environ.get('PBF', HIER + '/../data/ch.osm.pbf'); AUS = HIER + '/../wege/'; EIN = 4     # Einheiten je m
FEST = {'asphalt', 'paved', 'concrete', 'concrete:plates', 'concrete:lanes', 'chipseal', 'paving_stones', 'sett', 'cobblestone', 'unhewn_cobblestone', 'metal', 'wood'}
KIES = {'gravel', 'compacted', 'fine_gravel', 'pebblestone', 'unpaved', 'stone', 'rock', 'scree', 'crushed_limestone'}
ERDE = {'ground', 'dirt', 'earth', 'grass', 'mud', 'sand', 'woodchips', 'grass_paver', 'soil', 'clay'}
def zahl(t):
    try: return float(t.replace(',', '.').split()[0])
    except (ValueError, IndexError): return 0
def art(t):
    """(Stoff, Grasstreifen 0-5, Breite m) oder None"""
    h, s, w = t.get('highway'), t.get('surface', '').split(';')[0], zahl(t.get('width', '')); g = t.get('tracktype', '')
    if t.get('tunnel', 'no') != 'no' or t.get('bridge', 'no') != 'no' or t.get('area') == 'yes' or t.get('indoor') or t.get('covered') == 'yes' or s in ('wood', 'metal'): return None
    if h == 'track':
        if s in FEST or not s and g == 'grade1': return 1, 3 if s == 'concrete:lanes' else 0, w or 3.0
        if s in ('grass', 'mud') or g in ('grade4', 'grade5') and s not in KIES: return 3, 5, w or 2.6
        if s in ERDE: return 3, 3, w or 2.6
        return 2, {'grade1': 0, 'grade2': 2, 'grade3': 4, 'grade4': 5, 'grade5': 5}.get(g, 2), w or 2.8
    if h in ('path', 'bridleway'):
        if t.get('trail_visibility') in ('bad', 'horrible', 'no') or t.get('sac_scale') in ('difficult_alpine_hiking',): return None
        b = w or (2.0 if t.get('bicycle') == 'designated' or h == 'bridleway' else .8 if t.get('sac_scale') and t.get('sac_scale') != 'hiking' else 1.1)
        return (1, 0, w or 2.0) if s in FEST else (2, 0, max(b, 1.2)) if s in KIES and b >= 1.2 else (4, 0, b)
    if h == 'cycleway': return (2, 0, w or 2.4) if s in KIES else (1, 0, w or 2.4)
    if h == 'footway' and t.get('footway') not in ('sidewalk', 'crossing', 'access_aisle', 'link', 'traffic_island'): return (1, 0, w or 1.8) if s in FEST else (2, 0, w or 1.8) if s in KIES else (4, 0, w or 1.2) if s in ERDE else None
def varint(o, v):
    while v > 127: o.append(v & 127 | 128); v >>= 7
    o.append(v)
zz = lambda v: v * 2 if v >= 0 else -v * 2 - 1
if __name__ == '__main__':
    R = {tuple(q[:2]) for q in json.load(open(os.environ['INDEX']))['regions']}; B = collections.defaultdict(bytearray); Z = collections.Counter(); km = collections.Counter()
    for o in osmium.FileProcessor(PBF).with_locations().with_filter(osmium.filter.KeyFilter('highway')):
        if not o.is_way() or o.tags.get('highway') not in ('track', 'path', 'footway', 'cycleway', 'bridleway'): continue
        a = art(o.tags)
        if not a: Z['weggelassen'] += 1; continue
        P = [(wx(n.lon), wz(n.lat)) for n in o.nodes if n.location.valid()]
        if len(P) < 2: continue
        P = list(LineString(P).simplify(1.5 if a[0] == 4 else 1.0).coords); T = []; akt = None                     # an Regionsgrenzen geteilt (Stück gehört zur Region seiner Mitte)
        for p, q in zip(P, P[1:]):
            k = (math.floor((p[0] + q[0]) / 2 / REG), math.floor((p[1] + q[1]) / 2 / REG))
            if k != akt: T.append((k, [p])); akt = k
            T[-1][1].append(q)
        for k, Q in T:
            if k not in R: continue
            b = B[k]; b.append(a[0] + 16 * a[1]); b.append(max(5, min(60, round(a[2] * 10)))); L = []
            for x, z in Q:
                v = (round((x - k[0] * REG) * EIN), round((z - k[1] * REG) * EIN))
                if not L or v != L[-1]: L.append(v)
            if len(L) < 2: L.append((L[0][0] + 1, L[0][1]))
            varint(b, len(L)); v0 = (0, 0)
            for v in L: varint(b, zz(v[0] - v0[0])); varint(b, zz(v[1] - v0[1])); v0 = v
            Z['Stücke'] += 1; Z['Punkte'] += len(L); km[a[0]] += sum(math.dist(p, q) for p, q in zip(Q, Q[1:])) / 1000
    os.makedirs(AUS, exist_ok=True); kb = 0
    for (ix, iz), b in B.items(): open(f'{AUS}{ix}_{iz}.bin', 'wb').write(b); kb += len(b)
    json.dump(dict(v=1, stand='2026-12', regionen=sorted(map(list, B))), open(AUS + 'index.json', 'w'), separators=(',', ':'))
    print(dict(Z), {k: round(v) for k, v in km.items()}, 'km je Stoff; Dateien', len(B), 'MB', round(kb / 1e6, 1), 'grösste kB', round(max(map(len, B.values())) / 1000))
