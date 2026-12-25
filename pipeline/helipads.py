"""Helikopterlandeplätze aus OpenStreetMap (ODbL) -> ../helikopter/plaetze.json für src/helikopter.js.

Übernommen (lokaler Auszug ../data/ch.osm.pbf): Punkte und Flächen (Mitte) mit aeroway=helipad oder aeroway=heliport.
Eintrag: [x, z, art], x/z in Dezimetern im Spielsystem (x = (lon - 8.225) * 76300, z = -(lat - 46.81) * 111200);
art 1: Landeplatz eines Spitals (emergency=yes, healthcare/amenity=hospital oder Name mit Spital/Hôpital/Ospedale/Klinik), 2: Heliport, 3: übriger Landeplatz.
Aufruf: python3 helipads.py
"""
import json, os, re, osmium

HIER = os.path.dirname(os.path.abspath(__file__))
PBF = os.path.join(HIER, '..', 'data', 'ch.osm.pbf')
ZIEL = os.path.join(HIER, '..', 'helikopter', 'plaetze.json')
SPITAL = re.compile(r'spital|hôpital|hopital|ospedale|klinik|clinique|clinica|kantonsspital|universitätsspital', re.I)

def xy(lon, lat): return ((lon - 8.225) * 76300, -(lat - 46.81) * 111200)

out, zahl = [], {1: 0, 2: 0, 3: 0}
for o in osmium.FileProcessor(PBF, osmium.osm.NODE | osmium.osm.WAY).with_locations().with_areas().with_filter(osmium.filter.KeyFilter('aeroway')):
    t = o.tags; aw = t.get('aeroway')
    if aw not in ('helipad', 'heliport'): continue
    if o.type_str() == 'n': x, z = xy(o.location.lon, o.location.lat)
    elif o.is_area():
        pts = [xy(n.lon, n.lat) for ring in o.outer_rings() for n in ring]
        if not pts: continue
        x, z = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
    else: continue
    name = ' '.join(t.get(k) or '' for k in ('name', 'operator'))
    art = 1 if t.get('emergency') == 'yes' or t.get('amenity') == 'hospital' or t.get('healthcare') == 'hospital' or SPITAL.search(name) else 2 if aw == 'heliport' else 3
    out.append([round(x * 10), round(z * 10), art]); zahl[art] += 1
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
json.dump({'quelle': 'OpenStreetMap-Mitwirkende, ODbL; aeroway=helipad/heliport', 'p': out}, open(ZIEL, 'w'), separators=(',', ':'))
print(len(out), 'Landeplätze:', zahl[1], 'Spital,', zahl[2], 'Heliport,', zahl[3], 'übrige;', os.path.getsize(ZIEL), 'Bytes')
