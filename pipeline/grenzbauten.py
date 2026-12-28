#!/usr/bin/env python3
"""Gebäude jenseits der Landesgrenze in den Spielregionen (OpenStreetMap, ODbL) -> ../grenzbauten/{ix}_{iz}.json und ../grenzbauten/index.json.

Der Schweizer OSM-Auszug (data/ch.osm.pbf) endet an der Grenze; in den Spielregionen, die über die Grenze reichen, standen darum keine Häuser
(Konstanz, Weil am Rhein, Saint-Louis, Annemasse, Como, Bregenz ...). Dieses Skript nimmt aus dem Auszug mit Randzone (planet.osm.ch
switzerland-padded.osm.pbf) alle Gebäudeumrisse (building=*), die im Schweizer Auszug fehlen, und kodiert sie wie bld in r/*.json
(regions.py): [Höhe dm, Typ, Dach dm, Sockel dm, Dachfarbe 0, x, z, ...] relativ zur Region. Höhe aus height bzw. building:levels, sonst nach Art
und Grösse wie regions.py (genähert); Gebäudeteile (building:part) nicht, die Dachfarbe nimmt das Spiel aus seiner Palette (kein Luftbild).
Nur Regionen aus w/index.json. Das Spiel hängt sie beim Bau der Region an d.bld an (src/c_zone.js).
  cd pipeline && python3 grenzbauten.py <switzerland-padded.osm.pbf> <w/index.json>"""
import os, sys, json, math, re
import osmium
from shapely.geometry import Polygon
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geo import wx, wz, REG

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PAD, IDX = sys.argv[1], sys.argv[2]
OUT = os.path.join(ROOT, 'grenzbauten'); os.makedirs(OUT, exist_ok=True)
REGS = {(q[0], q[1]) for q in json.load(open(IDX))['regions']}
BT4 = {'church', 'cathedral', 'chapel', 'monastery', 'temple', 'mosque', 'synagogue', 'castle', 'tower', 'city_gate'}
BT3 = {'industrial', 'warehouse', 'garage', 'garages', 'hangar', 'greenhouse', 'service', 'roof', 'carport', 'kiosk', 'transformer_tower', 'bunker', 'storage_tank', 'silo'}
BT5 = {'farm', 'barn', 'farm_auxiliary', 'stable', 'cowshed', 'cabin', 'chalet', 'hut', 'shed', 'sty'}
BT2 = {'commercial', 'retail', 'office', 'supermarket', 'hotel', 'public', 'civic', 'school', 'university', 'college', 'hospital', 'train_station', 'government', 'transportation', 'sports_hall', 'stadium', 'kindergarten', 'parking', 'museum', 'fire_station'}
BT1 = {'apartments', 'residential', 'dormitory', 'terrace'}
LOW = {'garage', 'garages', 'shed', 'roof', 'carport', 'hut', 'kiosk', 'greenhouse', 'sty'}


def num(s, d=None):
    if not s: return d
    m = re.match(r'\s*([\d.]+)', s)
    try: return float(m.group(1)) if m else d
    except ValueError: return d


def dm(v): return int(round(v * 10))


# 1. Gebäude im Schweizer Auszug (nur Nummern)
ch = set()
for o in osmium.FileProcessor(os.path.join(ROOT, 'data', 'ch.osm.pbf'), osmium.osm.WAY | osmium.osm.RELATION).with_filter(osmium.filter.KeyFilter('building')):
    ch.add(('w' if o.is_way() else 'r', o.id))
print('Gebäude im Schweizer Auszug', len(ch), flush=True)

# 2. Gebäude mit Randzone, die dort fehlen
proR = {}; n = 0
for o in osmium.FileProcessor(PAD).with_areas().with_filter(osmium.filter.KeyFilter('building')):
    if not o.is_area(): continue
    t = dict(o.tags); b = t.get('building')
    if not b or b == 'no': continue
    if (('w' if o.from_way() else 'r'), o.orig_id()) in ch: continue
    for outer in o.outer_rings():
        pts = [(wx(nd.lon), wz(nd.lat)) for nd in outer if nd.location.valid()]
        if len(pts) < 4: continue
        cx = sum(p[0] for p in pts[:-1]) / (len(pts) - 1); cz = sum(p[1] for p in pts[:-1]) / (len(pts) - 1); k = (math.floor(cx / REG), math.floor(cz / REG))
        if k not in REGS: continue
        try:
            pg = Polygon(pts[:-1])
            if not pg.is_valid: pg = pg.buffer(0)
            if pg.geom_type != 'Polygon': pg = max(getattr(pg, 'geoms', [pg]), key=lambda p: p.area)
            pg = pg.simplify(0.3)
        except Exception: continue
        if pg.is_empty or pg.area < 10: continue
        a = pg.area; oid = o.orig_id(); h = num(t.get('height')); lev = num(t.get('building:levels')); base = num(t.get('min_height'), 0) or (num(t.get('building:min_level'), 0) or 0) * 3.1
        hist = t.get('amenity') == 'place_of_worship' or 'historic' in t; church = b in ('church', 'cathedral') or (t.get('amenity') == 'place_of_worship' and b != 'chapel')
        if hist or b in BT4: ty = 4
        elif b in BT5: ty = 5
        elif b in BT3: ty = 3
        elif b in BT2: ty = 2
        elif b in BT1: ty = 1
        elif b in ('house', 'detached', 'semidetached_house', 'bungalow'): ty = 0
        else: ty = (2 if a > 1500 else 1) if a > 330 else 0
        j = 0.88 + ((oid * 2654435761) % 1000) / 1000 * 0.26
        if h is None:
            if lev: h = lev * 3.1 + (1.2 if ty in (0, 4, 5) else 0.6)
            elif b in LOW: h = 3.0
            elif ty == 0: h = 7.4 * j
            elif ty == 5: h = (5.0 if b in ('shed', 'sty', 'hut', 'cabin') else 7.5) * j
            elif ty == 1: h = 12.5 * j
            elif ty == 2: h = 11 * j
            elif ty == 3: h = 6.5 * j
            else: h = (22 if b == 'cathedral' else 15 if b in ('church', 'tower') else 8) * j
        rshape, rh = t.get('roof:shape'), num(t.get('roof:height')); roof = 0
        if rshape in ('pyramidal', 'dome', 'cone', 'hipped', 'onion', 'round') and rh: roof = rh; h = max(h - rh, base + 0.5)
        elif rshape in ('gabled', 'half-hipped', 'gambrel', 'mansard', 'saltbox') and rh: roof = -rh; h = max(h - rh, base + 0.5)
        elif rshape == 'flat': roof = 0.01
        if h - base < 0.8: continue
        ox, oz = k[0] * REG, k[1] * REG; co = []; last = None
        for x, y in list(pg.exterior.coords)[:-1]:
            p = (dm(x - ox), dm(y - oz))
            if p != last: co.extend(p); last = p
        if len(co) < 6: continue
        proR.setdefault(k, []).append([dm(h), ty | (8 if church else 0), dm(roof), dm(base), 0] + co); n += 1
print('Gebäude jenseits der Grenze in Spielregionen', n, 'in', len(proR), 'Regionen', flush=True)

for f in os.listdir(OUT):
    if f.endswith('.json'): os.remove(os.path.join(OUT, f))
idx = []; tot = 0
for k, B in sorted(proR.items()):
    s = json.dumps({'bld': B}, separators=(',', ':')); open(os.path.join(OUT, f'{k[0]}_{k[1]}.json'), 'w').write(s)
    idx.append([k[0], k[1], len(B)]); tot += len(s)
json.dump(idx, open(os.path.join(OUT, 'index.json'), 'w'), separators=(',', ':'))
print('geschrieben', round(tot / 1e6, 1), 'MB', flush=True)
