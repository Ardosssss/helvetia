"""Strände, Strandbäder und Badestellen aus OpenStreetMap (ODbL) -> ../strand/strand.json für src/strand.js.

Übernommen (lokaler Auszug ../data/ch.osm.pbf): Flächen mit natural=beach, leisure=beach_resort oder leisure=swimming_area, ab 100 m² und bis 200 000 m²;
dazu Punkte mit leisure=beach_resort oder amenity=public_bath + bath:type=lake/river als Kreis von 15 m Halbmesser.
Eintrag: [art, n, x0, z0, x1, z1, ...] mit art 1 Strand, 2 Strandbad, 3 Badestelle/-fläche; Umriss vereinfacht auf höchstens 24 Punkte, in Dezimetern im Spielsystem.
Aufruf: python3 strand.py
"""
import json, math, os, osmium

HIER = os.path.dirname(os.path.abspath(__file__))
import sys
PBF = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HIER, '..', 'data', 'ch.osm.pbf')   # Auszug; mit Randzone (planet.osm.ch switzerland-padded) auch jenseits der Grenze
ZIEL = os.path.join(HIER, '..', 'strand', 'strand.json')

def xy(lon, lat): return ((lon - 8.225) * 76300, -(lat - 46.81) * 111200)
def flaeche(P): return abs(sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in range(len(P)))) / 2
def art_von(t):
    if t.get('leisure') == 'beach_resort' or t.get('amenity') == 'public_bath': return 2
    if t.get('natural') == 'beach': return 1
    if t.get('leisure') == 'swimming_area': return 3
    return 0

out, zahl = [], {1: 0, 2: 0, 3: 0}
for o in osmium.FileProcessor(PBF, osmium.osm.NODE | osmium.osm.WAY).with_locations().with_areas():
    t = o.tags; a = art_von(t)
    if not a: continue
    if a == 2 and t.get('amenity') == 'public_bath' and t.get('bath:type') not in ('lake', 'river'): continue
    if o.type_str() == 'n':
        if t.get('leisure') != 'beach_resort' and t.get('amenity') != 'public_bath': continue
        cx, cz = xy(o.location.lon, o.location.lat); P = [(cx + 15 * math.cos(k * math.pi / 6), cz + 15 * math.sin(k * math.pi / 6)) for k in range(12)]
    elif o.is_area():
        rings = list(o.outer_rings())
        if not rings: continue
        P = [xy(n.lon, n.lat) for n in rings[0]]
        if len(P) > 1 and P[0] == P[-1]: P = P[:-1]
        if len(P) < 3: continue
        A = flaeche(P)
        if A < 100 or A > 200000: continue
        if len(P) > 24: s = len(P) / 24; P = [P[int(i * s)] for i in range(24)]
    else: continue
    out.append([a, len(P)] + [round(v * 10) for p in P for v in p]); zahl[a] += 1
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
json.dump({'quelle': 'OpenStreetMap-Mitwirkende, ODbL; natural=beach, leisure=beach_resort/swimming_area, amenity=public_bath (See/Fluss)', 'f': out}, open(ZIEL, 'w'), separators=(',', ':'))
print(len(out), 'Flächen:', zahl[1], 'Strände,', zahl[2], 'Strandbäder,', zahl[3], 'Badeflächen;', os.path.getsize(ZIEL), 'Bytes')
