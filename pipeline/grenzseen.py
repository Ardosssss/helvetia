#!/usr/bin/env python3
"""Wasserflächen, die im Schweizer OSM-Auszug keine Fläche ergeben (OpenStreetMap, ODbL) -> ../wasser/{ix}_{iz}.json und ../wasser/index.json.

Im Auszug data/ch.osm.pbf fehlen bei Multipolygonen, die über die Landesgrenze reichen, die Uferwege ausserhalb der Schweiz. osmium baut daraus
keine Fläche, und den Regionsdaten (regions.py) fehlen so der Genfersee, der Bodensee, der Lago Maggiore und der Lago di Lugano. Dieses Skript
baut dieselben Wasserflächen (Regeln wie regions.py: natural=water, waterway=riverbank/dock, landuse=reservoir/basin; ohne Schwimmbecken, Brunnen,
Klärbecken, Tunnel, gedeckt) aus dem Auszug mit Randzone (planet.osm.ch switzerland-padded.osm.pbf) und nimmt nur die, die im Schweizer Auszug
fehlen. Zuschnitt je Spielregion (8 km, nur Regionen aus w/index.json), vereinigt, auf 1 m vereinfacht, Teile ab 150 m², Löcher ab 60 m².
Eintrag wie water in r/*.json: {"o": [x, z, ...], "h": [[...], ...]} in Dezimetern relativ zur Region (ix*8000, iz*8000). Das Spiel hängt sie beim
Bau der Region an d.water an (src/c_zone.js).
  cd pipeline && python3 grenzseen.py <switzerland-padded.osm.pbf> <w/index.json>"""
import os, sys, json, math
import osmium
from shapely.geometry import Polygon, box
from shapely.ops import unary_union
from shapely.validation import make_valid
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geo import wx, wz, REG

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PAD, IDX = sys.argv[1], sys.argv[2]
OUT = os.path.join(ROOT, 'wasser'); os.makedirs(OUT, exist_ok=True)
REGS = {(q[0], q[1]) for q in json.load(open(IDX))['regions']}


def istwasser(t):
    nat, lu = t.get('natural'), t.get('landuse')
    isw = nat == 'water' or t.get('waterway') in ('riverbank', 'dock') or lu in ('reservoir', 'basin')
    if not isw: return False
    return not (t.get('leisure') == 'swimming_pool' or t.get('water') in ('pool', 'fountain', 'wastewater') or t.get('tunnel') or t.get('covered') == 'yes')


def flaechen(pbf, mitGeometrie):
    out = {}
    for o in osmium.FileProcessor(pbf).with_areas().with_filter(osmium.filter.KeyFilter('natural', 'waterway', 'landuse')):
        if not o.is_area() or not istwasser(dict(o.tags)): continue
        if not mitGeometrie: out[o.id] = None; continue
        pgs = []
        for outer in o.outer_rings():
            ring = [(wx(n.lon), wz(n.lat)) for n in outer if n.location.valid()]
            if len(ring) < 4: continue
            xs = [p[0] for p in ring]; zs = [p[1] for p in ring]
            ks = [(i, j) for i in range(math.floor(min(xs) / REG), math.floor(max(xs) / REG) + 1) for j in range(math.floor(min(zs) / REG), math.floor(max(zs) / REG) + 1) if (i, j) in REGS]
            if not ks: continue
            try:
                pg = Polygon(ring, [[(wx(n.lon), wz(n.lat)) for n in inner if n.location.valid()] for inner in o.inner_rings(outer)])
                if not pg.is_valid: pg = make_valid(pg)
            except Exception: continue
            pgs.append((pg, ks))
        if pgs: out[o.id] = (dict(o.tags).get('name', ''), pgs)
    return out


ch = flaechen(os.path.join(ROOT, 'data', 'ch.osm.pbf'), False)
pad = flaechen(PAD, True)
fehlt = {k: v for k, v in pad.items() if k not in ch}
print('Flächen: Schweizer Auszug', len(ch), 'mit Randzone in Spielregionen', len(pad), 'fehlen', len(fehlt), flush=True)
for k, (name, pgs) in sorted(fehlt.items(), key=lambda kv: -sum(p.area for p, _ in kv[1][1]))[:25]:
    print('  ', k, name, round(sum(p.area for p, _ in pgs) / 1e6, 3), 'km²', flush=True)

proR = {}
for name, pgs in fehlt.values():
    for pg, ks in pgs:
        for k in ks:
            try: q = pg.intersection(box(k[0] * REG, k[1] * REG, (k[0] + 1) * REG, (k[1] + 1) * REG))
            except Exception: continue
            if q.is_empty or q.area < 120: continue
            proR.setdefault(k, []).append(q)


def dm(v): return int(round(v * 10))


def ring_out(coords, ox, oz):
    out = []; last = None
    for x, y in coords:
        p = (dm(x - ox), dm(y - oz))
        if p != last: out.extend(p); last = p
    if len(out) >= 4 and out[0] == out[-2] and out[1] == out[-1]: out = out[:-2]
    return out


def polys(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    if hasattr(g, 'geoms'): return [p for x in g.geoms for p in polys(x)]
    return []


for f in os.listdir(OUT):
    if f.endswith('.json'): os.remove(os.path.join(OUT, f))
idx = []; tot = 0
for k, qs in sorted(proR.items()):
    u = unary_union(qs).simplify(1.0); ox, oz = k[0] * REG, k[1] * REG; w = []
    for pg in polys(u):
        if pg.area < 150: continue
        w.append({'o': ring_out(list(pg.exterior.coords), ox, oz), 'h': [ring_out(list(r.coords), ox, oz) for r in pg.interiors if Polygon(r).area > 60]})
    if not w: continue
    s = json.dumps({'water': w}, separators=(',', ':')); open(os.path.join(OUT, f'{k[0]}_{k[1]}.json'), 'w').write(s)
    idx.append([k[0], k[1]]); tot += len(s)
json.dump(idx, open(os.path.join(OUT, 'index.json'), 'w'), separators=(',', ':'))
print('Regionen', len(idx), round(tot / 1e6, 2), 'MB', flush=True)
