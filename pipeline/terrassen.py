"""Gaststätten mit Plätzen im Freien aus OpenStreetMap (ODbL) -> ../terrassen/terrassen.json für src/terrassen.js.

Übernommen: amenity=restaurant, cafe, ice_cream, bar, pub, biergarten in der Schweiz (lokaler Auszug ../data/ch.osm.pbf), wenn outdoor_seating=yes
(Biergärten auch ohne diese Angabe; beer_garden=yes zählt wie outdoor_seating). Punkte direkt, Flächen mit ihrer Mitte.
Eintrag: [x, z, art], x/z in Dezimetern im Spielsystem (x = (lon - 8.225) * 76300, z = -(lat - 46.81) * 111200).
art: 1 Restaurant, 2 Café/Glace, 3 Bar/Pub, 4 Biergarten.
Aufruf: python3 terrassen.py
"""
import json, os, osmium

HIER = os.path.dirname(os.path.abspath(__file__))
import sys
PBF = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HIER, '..', 'data', 'ch.osm.pbf')   # Auszug; mit Randzone (planet.osm.ch switzerland-padded) auch jenseits der Grenze
ZIEL = os.path.join(HIER, '..', 'terrassen', 'terrassen.json')
ART = {'restaurant': 1, 'cafe': 2, 'ice_cream': 2, 'bar': 3, 'pub': 3, 'biergarten': 4}

def xy(lon, lat): return ((lon - 8.225) * 76300, -(lat - 46.81) * 111200)

out, zahl = [], {1: 0, 2: 0, 3: 0, 4: 0}
for o in osmium.FileProcessor(PBF, osmium.osm.NODE | osmium.osm.WAY).with_locations().with_areas().with_filter(osmium.filter.KeyFilter('amenity')):
    t = o.tags; a = ART.get(t.get('amenity'))
    if not a: continue
    if not (t.get('outdoor_seating') == 'yes' or t.get('beer_garden') == 'yes' or a == 4): continue
    if o.type_str() == 'n': x, z = xy(o.location.lon, o.location.lat)
    elif o.is_area():
        pts = [xy(n.lon, n.lat) for ring in o.outer_rings() for n in ring]
        if not pts: continue
        x, z = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
    else: continue
    out.append([round(x * 10), round(z * 10), a]); zahl[a] += 1
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
json.dump({'quelle': 'OpenStreetMap-Mitwirkende, ODbL; amenity=restaurant/cafe/ice_cream/bar/pub/biergarten mit outdoor_seating=yes', 't': out}, open(ZIEL, 'w'), separators=(',', ':'))
print(len(out), 'Gaststätten mit Terrasse:', zahl[1], 'Restaurants,', zahl[2], 'Cafés,', zahl[3], 'Bars,', zahl[4], 'Biergärten;', os.path.getsize(ZIEL), 'Bytes')
