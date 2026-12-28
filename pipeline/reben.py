"""Rebberge aus OpenStreetMap (ODbL) -> ../reben/{ix}_{iz}.json, je Region (8 km) die Rebflaechen, die sie beruehren.
landuse=vineyard als Flaechen und Multipolygone (mit Loechern), Umriss auf 0,5 m vereinfacht.
Eintrag: [[x0, z0, x1, z1, ...], [Loch ...], ...] in Dezimetern relativ zur Region (ix*8000, iz*8000)."""
import os, sys, json, math, collections
import osmium
from shapely.geometry import Polygon
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'reben'); os.makedirs(OUT, exist_ok=True)
PBF = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'data', 'ch.osm.pbf')   # Auszug; mit Randzone (planet.osm.ch switzerland-padded) auch jenseits der Grenze
wx = lambda lon: (lon - 8.225) * 76300
wz = lambda lat: -(lat - 46.81) * 111200
reg = collections.defaultdict(list); st = collections.Counter()
fp = osmium.FileProcessor(PBF, osmium.osm.NODE | osmium.osm.WAY | osmium.osm.RELATION).with_locations().with_areas().with_filter(osmium.filter.KeyFilter('landuse'))
for o in fp:
    if not o.is_area() or o.tags.get('landuse') != 'vineyard': continue
    for r in o.outer_rings():
        try:
            P = Polygon([(wx(n.lon), wz(n.lat)) for n in r], [[(wx(n.lon), wz(n.lat)) for n in h] for h in o.inner_rings(r)]).buffer(0).simplify(.5)
        except Exception: st['fehlerhaft'] += 1; continue
        for g in (P.geoms if P.geom_type == 'MultiPolygon' else [P]):
            if g.is_empty or g.area < 50: continue
            rings = [list(g.exterior.coords)[:-1]] + [list(h.coords)[:-1] for h in g.interiors]
            keys = {(math.floor(x / 8000), math.floor(z / 8000)) for x, z in rings[0]}
            for ix, iz in keys:
                x0, z0 = ix * 8000, iz * 8000
                reg[(ix, iz)].append([[v for x, z in R for v in (round((x - x0) * 10), round((z - z0) * 10))] for R in rings])
            st['Flaechen'] += 1; st['m2'] += g.area
for (ix, iz), L in reg.items():
    json.dump({'quelle': 'OpenStreetMap-Mitwirkende, ODbL', 'r': L}, open(os.path.join(OUT, f'{ix}_{iz}.json'), 'w'), separators=(',', ':'))
print(st['Flaechen'], 'Flaechen', round(st['m2'] / 1e6, 1), 'km2', len(reg), 'Regionen', st['fehlerhaft'], 'fehlerhaft')
