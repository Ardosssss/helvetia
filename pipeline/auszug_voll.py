"""Auszug für alle Spielregionen: switzerland-padded.osm.pbf (planet.osm.ch) plus die Randlücken aus Regionalauszügen (download.openstreetmap.fr), OpenStreetMap, ODbL.

Der Auszug mit Randzone folgt einem Umriss (switzerland-padded.poly). Einige Spielregionen am Rand ragen darüber hinaus. Dieses Skript nimmt aus den Regionalauszügen die
Objekte in diesen Lücken: jeden Weg und jeden Punkt mit Merkmalen in einer Lücke, dazu Multipolygone (Gebäude, Wasser, Nutzung) mit einem solchen Weg samt allen Wegen und
Punkten. Zusammen mit dem Auszug mit Randzone entsteht eine nach Nummern sortierte Datei ohne Doppelte (bei gleicher Nummer die neuere Fassung).
  python3 auszug_voll.py <switzerland-padded.osm.pbf> <switzerland-padded.poly> <index.json> <ziel.osm.pbf> <region1.osm.pbf> [region2 ...]"""
import json, math, os, sys
import osmium
from shapely.geometry import Polygon, Point, box
from shapely.ops import unary_union
from shapely.prepared import prep

PAD, POLY, IDX, ZIEL, *TEILE = sys.argv[1:]
wx = lambda lon: (lon - 8.225) * 76300
wz = lambda lat: -(lat - 46.81) * 111200
ringe, cur = [], None
for l in open(POLY).read().split('\n')[1:]:
    t = l.split()
    if not t: continue
    if t[0] == 'END':
        if cur: ringe.append(cur)
        cur = None
    elif len(t) == 1: cur = []
    elif cur is not None: cur.append((wx(float(t[0])), wz(float(t[1]))))
umriss = unary_union([Polygon(r).buffer(0) for r in ringe if len(r) > 3])
regs = {(q[0], q[1]) for q in json.load(open(IDX))['regions']}
luecke = unary_union([box(a * 8000, b * 8000, a * 8000 + 8000, b * 8000 + 8000) for a, b in regs]).difference(umriss).buffer(60)   # 60 m Überlappung mit dem Umriss
L = prep(luecke); zellen = {(int(x // 1000), int(z // 1000)) for x0, z0, x1, z1 in [luecke.bounds] for x in range(int(x0 // 1000) * 1000, int(x1) + 1000, 1000) for z in range(int(z0 // 1000) * 1000, int(z1) + 1000, 1000)
                                    if L.intersects(box(x, z, x + 1000, z + 1000))}
drin = lambda lon, lat: (math.floor(wx(lon) / 1000), math.floor(wz(lat) / 1000)) in zellen and L.contains(Point(wx(lon), wz(lat)))
print('Lücken', round(luecke.area / 1e6, 1), 'km² in', len(zellen), 'Zellen', flush=True)
stuecke = []
for t in TEILE:
    punkte = set()
    for o in osmium.FileProcessor(t, osmium.osm.NODE):
        if drin(o.location.lon, o.location.lat): punkte.add(o.id)
    if not punkte: print(os.path.basename(t), 'nichts in den Lücken', flush=True); continue
    wege = {o.id for o in osmium.FileProcessor(t, osmium.osm.WAY) if any(n.ref in punkte for n in o.nodes)}
    rel = {}
    for o in osmium.FileProcessor(t, osmium.osm.RELATION):
        if o.tags.get('type') == 'multipolygon' and any(m.type == 'w' and m.ref in wege for m in o.members): rel[o.id] = [m.ref for m in o.members if m.type == 'w']
    alle = wege | {w for v in rel.values() for w in v}; brauch = set(punkte)
    for o in osmium.FileProcessor(t, osmium.osm.WAY):
        if o.id in alle: brauch.update(n.ref for n in o.nodes)
    f = ZIEL + '.' + os.path.basename(t).split('.')[0] + '.osm.pbf'
    if os.path.exists(f): os.remove(f)
    with osmium.SimpleWriter(f) as w:
        for o in osmium.FileProcessor(t):
            if o.is_node() and o.id in brauch: w.add_node(o)
            elif o.is_way() and o.id in alle: w.add_way(o)
            elif o.is_relation() and o.id in rel: w.add_relation(o)
    stuecke.append(f); print(os.path.basename(t), 'Punkte', len(brauch), 'Wege', len(alle), 'Multipolygone', len(rel), flush=True)
if os.path.exists(ZIEL): os.remove(ZIEL)
m = osmium.MergeInputReader()                              # Teile einsortieren, je Nummer gilt die höchste Fassung
for f in stuecke: m.add_file(f)
w = osmium.io.Writer(ZIEL); m.apply_to_reader(osmium.io.Reader(PAD), w); w.close()
for f in stuecke: os.remove(f)
print('geschrieben', round(os.path.getsize(ZIEL) / 1e6), 'MB', flush=True)
