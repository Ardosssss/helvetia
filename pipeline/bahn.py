"""Bahngleise aus OpenStreetMap (ODbL) -> ../bahn/{ix}_{iz}.json, je Region (8 km) die Gleisachsen, die sie beruehren.

Uebernommen: railway = rail, narrow_gauge, light_rail, tram, funicular; jedes Gleis ist in OSM meist ein eigener Weg.
Weggelassen: Tunnel (tunnel=yes/building_passage/covered, covered=yes), stillgelegte und geplante Strecken (andere railway-Werte).
Eintrag: [flags, spurweite_mm, x0, z0, x1, z1, ...], Koordinaten in Dezimetern relativ zur Region (ix*8000, iz*8000).
flags: 1 Bruecke, 2 Fahrleitung (electrified=contact_line), 4 Strassenbahn (im Strassenraum), 8 Nebengleis (service=yard/siding/spur/crossover),
       16 Standseilbahn, 32 Zahnstange (rack), 64 Stadtbahn (light_rail), 128 Stein- bzw. Bogenbruecke (bridge:structure=arch oder
       material/bridge:material = stone/masonry; das Spiel zeichnet dann Steinpfeiler mit Boegen).
Feld 's': Signale und Prellboecke [typ, x, z, fahrtrichtung_mrad, seite] (Dezimeter relativ zur Region). typ 1 Haupt- bzw. kombiniertes Signal
(railway:signal:main/combined), 2 Vorsignal (nur distant), 3 Zwergsignal (minor), 5 Prellbock (railway=buffer_stop, Richtung zum Gleisende).
Fahrtrichtung: Richtung des Gleises am Knoten, bei railway:signal:direction=backward umgekehrt; seite -1 links, 1 rechts (railway:signal:position,
ohne Angabe links: in OSM die haeufigere Angabe). Signale ohne Signalart, mit direction=both und reine Geschwindigkeitstafeln fehlen.
Feld 'bn': je Eintrag in 'b' der Name der naechsten Station (railway=station/halt mit name) bis 500 m vom Mittelpunkt des Bahnsteigs, sonst ''.
Spurweite: erste Zahl aus gauge, sonst 1435 (Normalspur) bzw. 1000 (narrow_gauge, Tram; die Schweizer Trams fahren auf Meterspur).
Aufruf: python3 bahn.py [auszug.osm.pbf]; mit dem Auszug mit Randzone (planet.osm.ch switzerland-padded.osm.pbf) auch die Gleise jenseits der Grenze."""
import os, re, json, math, collections
import osmium
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'bahn'); os.makedirs(OUT, exist_ok=True)
import sys
PBF = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'data', 'ch.osm.pbf')   # Auszug; mit Randzone (planet.osm.ch switzerland-padded) auch die Gleise jenseits der Grenze
wx = lambda lon: (lon - 8.225) * 76300
wz = lambda lat: -(lat - 46.81) * 111200
ARTEN = {'rail', 'narrow_gauge', 'light_rail', 'tram', 'funicular'}
reg = collections.defaultdict(list); st = collections.Counter(); sig = {}; sigreg = collections.defaultdict(list); gesetzt = set()
def sigtyp(t):
    if t.get('railway') == 'buffer_stop': return 5, 1, 0
    if t.get('railway') != 'signal': return None
    d = t.get('railway:signal:direction'); dr = 1 if d == 'forward' else -1 if d == 'backward' else 0
    if not dr: return None
    sd = 1 if t.get('railway:signal:position') == 'right' else -1
    if t.get('railway:signal:main') or t.get('railway:signal:combined'): return 1, dr, sd
    if t.get('railway:signal:distant'): return 2, dr, sd
    if t.get('railway:signal:minor'): return 3, dr, sd
    return None
fp = osmium.FileProcessor(PBF, osmium.osm.NODE | osmium.osm.WAY).with_locations().with_filter(osmium.filter.KeyFilter('railway'))
for o in fp:
    if o.is_node():
        q = sigtyp(o.tags)
        if q: sig[o.id] = q
        continue
    if not o.is_way(): continue
    t = o.tags; art = t.get('railway')
    if art not in ARTEN: continue
    if t.get('tunnel') in ('yes', 'building_passage', 'covered') or t.get('covered') == 'yes': st['Tunnel'] += 1; continue
    try: P = [(wx(n.lon), wz(n.lat)) for n in o.nodes]
    except Exception: st['ohne Koordinaten'] += 1; continue
    if len(P) < 2: continue
    for i, n in enumerate(o.nodes):
        q = sig.get(n.ref)
        if not q or n.ref in gesetzt: continue
        typ, dr, sd = q
        if typ == 5:
            if i not in (0, len(P) - 1): continue
            a, b = (P[1], P[0]) if i == 0 else (P[-2], P[-1])                          # Richtung zum Gleisende
        else:
            a, b = P[max(0, i - 1)], P[min(len(P) - 1, i + 1)]
            if dr < 0: a, b = b, a
        h = math.atan2(b[1] - a[1], b[0] - a[0]); x, z = P[i]; ix, iz = math.floor(x / 8000), math.floor(z / 8000)
        sigreg[(ix, iz)].append([typ, round((x - ix * 8000) * 10), round((z - iz * 8000) * 10), round(h * 1000), sd]); gesetzt.add(n.ref); st['Signal %d' % typ] += 1
    m = re.match(r'\s*(\d{3,4})', t.get('gauge') or '')
    spur = int(m.group(1)) if m else (1000 if art in ('narrow_gauge', 'tram') else 1435)
    fl = (1 if t.get('bridge') not in (None, 'no') else 0) | (2 if t.get('electrified') == 'contact_line' else 0) | (4 if art == 'tram' else 0) \
        | (8 if t.get('service') in ('yard', 'siding', 'spur', 'crossover') else 0) | (16 if art == 'funicular' else 0) \
        | (32 if (t.get('rack') or t.get('railway:rack')) not in (None, 'no') else 0) | (64 if art == 'light_rail' else 0) \
        | (128 if t.get('bridge') not in (None, 'no') and (t.get('bridge:structure') == 'arch' or (t.get('material') or t.get('bridge:material')) in ('stone', 'masonry')) else 0)
    keys = {(math.floor(x / 8000), math.floor(z / 8000)) for x, z in P}
    for ix, iz in keys:
        x0, z0 = ix * 8000, iz * 8000
        reg[(ix, iz)].append([fl, spur] + [v for x, z in P for v in (round((x - x0) * 10), round((z - z0) * 10))])
    st['Gleise'] += 1
# Bahnsteige (railway=platform): Flächen und Multipolygone als Umriss, Linien mit width (sonst 3,5 m) gepuffert; ohne Tunnel und Untergeschosse.
# Eintrag: [hoehe_cm, x0, z0, x1, z1, ...] (äusserer Ring), Höhe über Schienenoberkante aus height, sonst 55 cm (Schweizer Norm).
from shapely.geometry import LineString
bst = collections.defaultdict(list)
def unten(t):
    try: lv = float((t.get('level') or '0').split(';')[0]); ly = float(t.get('layer') or 0)
    except ValueError: lv = ly = 0
    return t.get('tunnel') == 'yes' or t.get('location') == 'underground' or lv < 0 or ly < 0
def hoehe(t):
    try: h = float((t.get('height') or '').replace(',', '.').replace('m', '').strip()); return int(round(h * 100)) if .15 <= h <= 1.2 else 55
    except ValueError: return 55
PLAT, STAT = [], []                               # Bahnsteige (Ring, Hoehe); Stationen (railway=station/halt mit name) fuer die Stationsschilder
def ablegen(ring, h):
    if len(ring) < 3: return
    PLAT.append((ring, h)); st['Bahnsteige'] += 1
bnam = collections.defaultdict(list)
fp = osmium.FileProcessor(PBF, osmium.osm.NODE | osmium.osm.WAY | osmium.osm.RELATION).with_locations().with_areas().with_filter(osmium.filter.KeyFilter('railway'))
for o in fp:
    t = o.tags
    if o.is_node() and t.get('railway') in ('station', 'halt') and t.get('name') and not unten(t): STAT.append((wx(o.location.lon), wz(o.location.lat), t.get('name').strip())); continue
    if t.get('railway') != 'platform' or unten(t): continue
    try:
        if o.is_area():
            for r in o.outer_rings(): ablegen([(wx(n.lon), wz(n.lat)) for n in r][:-1], hoehe(t))
        elif o.is_way() and not (len(o.nodes) > 3 and o.nodes[0].ref == o.nodes[-1].ref):
            P = [(wx(n.lon), wz(n.lat)) for n in o.nodes]
            if len(P) < 2: continue
            try: w = float((t.get('width') or '').replace(',', '.').replace('m', '').strip())
            except ValueError: w = 3.5
            if not 1.5 <= w <= 20: w = 3.5
            g = LineString(P).buffer(w / 2, cap_style=2, join_style=2)
            if g.geom_type == 'Polygon': ablegen(list(g.exterior.coords)[:-1], hoehe(t))
    except Exception: st['Bahnsteig fehlerhaft'] += 1
SG = collections.defaultdict(list)
for x, z, nm in STAT: SG[(math.floor(x / 500), math.floor(z / 500))].append((x, z, nm))
for ring, h in PLAT:                              # Name der naechsten Station bis 500 m vom Mittelpunkt des Bahnsteigs
    mx, mz = sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring); best = None
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for x, z, nm in SG.get((math.floor(mx / 500) + a, math.floor(mz / 500) + b), ()):
                d = math.hypot(x - mx, z - mz)
                if d < 500 and (best is None or d < best[0]): best = (d, nm)
    nm = best[1] if best else ''; st['Bahnsteig mit Stationsname'] += bool(nm)
    for ix, iz in {(math.floor(x / 8000), math.floor(z / 8000)) for x, z in ring}:
        x0, z0 = ix * 8000, iz * 8000
        bst[(ix, iz)].append([h] + [v for x, z in ring for v in (round((x - x0) * 10), round((z - z0) * 10))]); bnam[(ix, iz)].append(nm)
n = 0
for k in set(reg) | set(bst) | set(sigreg):
    ix, iz = k
    json.dump({'quelle': 'OpenStreetMap-Mitwirkende, ODbL', 'g': reg.get(k, []), 'b': bst.get(k, []), 'bn': bnam.get(k, []), 's': sigreg.get(k, [])}, open(os.path.join(OUT, f'{ix}_{iz}.json'), 'w'), separators=(',', ':'), ensure_ascii=False); n += 1
print(dict(st), n, 'Regionen')
