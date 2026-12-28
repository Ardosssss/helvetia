"""Fahnenmasten aus OpenStreetMap (ODbL) -> ../fahnen/fahnen.json für src/fahnen.js.

Übernommen: Punkte mit man_made=flagpole; mit dem Auszug samt Randzone und der Regionsliste (index.json) auch jenseits der Grenze, dann nur in den Spielregionen.
Eintrag: [x, z, art, höhe], x/z/höhe in Dezimetern im Spielsystem (x = (lon - 8.225) * 76300, z = -(lat - 46.81) * 111200); höhe 0 = unbekannt (Tag height).
art: 1 Schweiz, 2 Werbe-/Firmenfahne (advertising, commercial, company, organisation), 3 nur Mast, 4 Deutschland, 5 Frankreich, 6 Italien, 7 Österreich, 8 Europa,
     9 Savoyen (regional, FR-74/FR-73). Landesfahne bei flag:type=national nach country bzw. flag:name, sonst nach dem Land des Punktes (land_osm.py).
     Ohne jede Angabe: in der Schweiz die Schweizer Fahne (genähert), im Ausland nur der Mast. Übrige (regional, municipal, governmental, andere Länder): nur Mast.
Aufruf: python3 fahnen.py [auszug.osm.pbf [index.json]]
"""
import json, math, os, re, sys, osmium
from land_osm import laender

HIER = os.path.dirname(os.path.abspath(__file__))
PBF = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HIER, '..', 'data', 'ch.osm.pbf')
REG = {(r[0], r[1]) for r in json.load(open(sys.argv[2]))['regions']} if len(sys.argv) > 2 else None
ZIEL = os.path.join(HIER, '..', 'fahnen', 'fahnen.json')
NAME = {**dict.fromkeys(('switzerland', 'schweiz', 'suisse', 'svizzera', 'ch'), 1), **dict.fromkeys(('germany', 'deutschland', 'de'), 4), **dict.fromkeys(('france', 'frankreich', 'fr'), 5),
        **dict.fromkeys(('italy', 'italia', 'italien', 'it'), 6), **dict.fromkeys(('austria', 'österreich', 'at'), 7),
        **dict.fromkeys(('europe', 'europa', 'eu', 'european union', 'europäische union', 'union européenne'), 8), **dict.fromkeys(('fr-74', 'fr-73', 'savoie', 'haute-savoie'), 9)}
LAND = laender(PBF); NR = {'CH': 1, 'LI': 3, 'DE': 4, 'FR': 5, 'IT': 6, 'AT': 7}

def xy(lon, lat): return ((lon - 8.225) * 76300, -(lat - 46.81) * 111200)
def zahl(s):
    m = re.search(r'[\d.]+', (s or '').replace(',', '.'))
    try: return float(m.group(0)) if m else 0.0
    except ValueError: return 0.0

out, zahlen = [], {k: 0 for k in range(1, 10)}
for o in osmium.FileProcessor(PBF, osmium.osm.NODE).with_filter(osmium.filter.KeyFilter('man_made')):
    t = o.tags
    if t.get('man_made') != 'flagpole': continue
    lon, lat = o.location.lon, o.location.lat; x, z = xy(lon, lat)
    if REG and (math.floor(x / 8000), math.floor(z / 8000)) not in REG: continue
    typ, name = (t.get('flag:type') or '').lower(), (t.get('flag:name') or t.get('country') or '').lower()
    if name in NAME: art = NAME[name]
    elif (t.get('country') or '').lower() in NAME and typ == 'national': art = NAME[t.get('country').lower()]
    elif typ == 'national' and not name: art = NR[LAND(lon, lat)]
    elif not typ and not name: art = 1 if LAND(lon, lat) == 'CH' else 3
    elif typ in ('advertising', 'commercial', 'company', 'organisation'): art = 2
    else: art = 3
    h = zahl(t.get('height'))
    out.append([round(x * 10), round(z * 10), art, round(min(h, 40) * 10)]); zahlen[art] += 1
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
json.dump({'quelle': 'OpenStreetMap-Mitwirkende, ODbL; man_made=flagpole', 'f': out}, open(ZIEL, 'w'), separators=(',', ':'))
print(len(out), 'Masten:', ', '.join(f'{n} {zahlen[k]}' for k, n in enumerate(('Schweiz', 'Werbung', 'nur Mast', 'Deutschland', 'Frankreich', 'Italien', 'Österreich', 'Europa', 'Savoyen'), 1)) + ';', os.path.getsize(ZIEL), 'Bytes')
