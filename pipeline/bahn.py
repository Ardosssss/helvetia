"""Bahngleise aus OpenStreetMap (ODbL) -> ../bahn/{ix}_{iz}.json, je Region (8 km) die Gleisachsen, die sie beruehren.

Uebernommen: railway = rail, narrow_gauge, light_rail, tram, funicular; jedes Gleis ist in OSM meist ein eigener Weg.
Weggelassen: Tunnel (tunnel=yes/building_passage/covered, covered=yes), stillgelegte und geplante Strecken (andere railway-Werte).
Eintrag: [flags, spurweite_mm, x0, z0, x1, z1, ...], Koordinaten in Dezimetern relativ zur Region (ix*8000, iz*8000).
flags: 1 Bruecke, 2 Fahrleitung (electrified=contact_line), 4 Strassenbahn (im Strassenraum), 8 Nebengleis (service=yard/siding/spur/crossover),
       16 Standseilbahn, 32 Zahnstange (railway:rack), 64 Stadtbahn (light_rail).
Spurweite: erste Zahl aus gauge, sonst 1435 (Normalspur) bzw. 1000 (narrow_gauge, Tram; die Schweizer Trams fahren auf Meterspur)."""
import os, re, json, math, collections
import osmium
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'bahn'); os.makedirs(OUT, exist_ok=True)
wx = lambda lon: (lon - 8.225) * 76300
wz = lambda lat: -(lat - 46.81) * 111200
ARTEN = {'rail', 'narrow_gauge', 'light_rail', 'tram', 'funicular'}
reg = collections.defaultdict(list); st = collections.Counter()
fp = osmium.FileProcessor(os.path.join(ROOT, 'data', 'ch.osm.pbf'), osmium.osm.NODE | osmium.osm.WAY).with_locations().with_filter(osmium.filter.KeyFilter('railway'))
for o in fp:
    if not o.is_way(): continue
    t = o.tags; art = t.get('railway')
    if art not in ARTEN: continue
    if t.get('tunnel') in ('yes', 'building_passage', 'covered') or t.get('covered') == 'yes': st['Tunnel'] += 1; continue
    try: P = [(wx(n.lon), wz(n.lat)) for n in o.nodes]
    except Exception: st['ohne Koordinaten'] += 1; continue
    if len(P) < 2: continue
    m = re.match(r'\s*(\d{3,4})', t.get('gauge') or '')
    spur = int(m.group(1)) if m else (1000 if art in ('narrow_gauge', 'tram') else 1435)
    fl = (1 if t.get('bridge') not in (None, 'no') else 0) | (2 if t.get('electrified') == 'contact_line' else 0) | (4 if art == 'tram' else 0) \
        | (8 if t.get('service') in ('yard', 'siding', 'spur', 'crossover') else 0) | (16 if art == 'funicular' else 0) \
        | (32 if t.get('railway:rack') not in (None, 'no') else 0) | (64 if art == 'light_rail' else 0)
    keys = {(math.floor(x / 8000), math.floor(z / 8000)) for x, z in P}
    for ix, iz in keys:
        x0, z0 = ix * 8000, iz * 8000
        reg[(ix, iz)].append([fl, spur] + [v for x, z in P for v in (round((x - x0) * 10), round((z - z0) * 10))])
    st['Gleise'] += 1
n = 0
for (ix, iz), L in reg.items():
    json.dump({'quelle': 'OpenStreetMap-Mitwirkende, ODbL', 'g': L}, open(os.path.join(OUT, f'{ix}_{iz}.json'), 'w'), separators=(',', ':')); n += 1
print(dict(st), n, 'Regionen')
