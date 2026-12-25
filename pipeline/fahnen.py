"""Fahnenmasten aus OpenStreetMap (ODbL) -> ../fahnen/fahnen.json für src/fahnen.js.

Übernommen: Punkte mit man_made=flagpole in der Schweiz (lokaler Auszug ../data/ch.osm.pbf).
Eintrag: [x, z, art, höhe], x/z/höhe in Dezimetern im Spielsystem (x = (lon - 8.225) * 76300, z = -(lat - 46.81) * 111200); höhe 0 = unbekannt (Tag height).
art: 1 Schweizer Fahne (flag:type=national oder flag:name/country Schweiz, sowie ohne Angabe), 2 Werbe-/Firmenfahne (advertising, commercial, organisation),
     3 nur Mast (regional, municipal, governmental und übrige: deren Fahnen zeichnet das Spiel nicht).
Aufruf: python3 fahnen.py
"""
import json, os, re, osmium

HIER = os.path.dirname(os.path.abspath(__file__))
PBF = os.path.join(HIER, '..', 'data', 'ch.osm.pbf')
ZIEL = os.path.join(HIER, '..', 'fahnen', 'fahnen.json')
CH = {'switzerland', 'schweiz', 'suisse', 'svizzera', 'ch'}

def xy(lon, lat): return ((lon - 8.225) * 76300, -(lat - 46.81) * 111200)
def zahl(s):
    m = re.search(r'[\d.]+', (s or '').replace(',', '.'))
    try: return float(m.group(0)) if m else 0.0
    except ValueError: return 0.0

out, zahlen = [], {1: 0, 2: 0, 3: 0}
for o in osmium.FileProcessor(PBF, osmium.osm.NODE).with_filter(osmium.filter.KeyFilter('man_made')):
    t = o.tags
    if t.get('man_made') != 'flagpole': continue
    typ, name = (t.get('flag:type') or '').lower(), (t.get('flag:name') or t.get('country') or '').lower()
    if typ == 'national' and (not name or name in CH) or name in CH or (not typ and not name): art = 1
    elif typ in ('advertising', 'commercial', 'organisation'): art = 2
    else: art = 3
    x, z = xy(o.location.lon, o.location.lat); h = zahl(t.get('height'))
    out.append([round(x * 10), round(z * 10), art, round(min(h, 40) * 10)]); zahlen[art] += 1
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
json.dump({'quelle': 'OpenStreetMap-Mitwirkende, ODbL; man_made=flagpole', 'f': out}, open(ZIEL, 'w'), separators=(',', ':'))
print(len(out), 'Masten:', zahlen[1], 'Schweizer Fahne,', zahlen[2], 'Werbefahne,', zahlen[3], 'nur Mast;', os.path.getsize(ZIEL), 'Bytes')
