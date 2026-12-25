"""Wegweiser aus OpenStreetMap (ODbL) -> ../wegweiser/{ix}_{iz}.json je Region (8 km) für src/wegweiser.js.

Übernommen: Punkte mit information=guidepost in der Schweiz (lokaler Auszug ../data/ch.osm.pbf).
Eintrag: [x, z, art], x/z in Dezimetern relativ zur Region (ix*8000, iz*8000) im Spielsystem (x = (lon - 8.225) * 76300, z = -(lat - 46.81) * 111200).
art: 1 Wanderweg (hiking=yes oder ohne Angabe: gelbe Schilder), 2 Veloroute (bicycle=yes ohne hiking: rote Schilder), 3 beides.
Aufruf: python3 wegweiser.py
"""
import json, os, glob, osmium
from collections import defaultdict

HIER = os.path.dirname(os.path.abspath(__file__))
PBF = os.path.join(HIER, '..', 'data', 'ch.osm.pbf')
ZIEL = os.path.join(HIER, '..', 'wegweiser')
REG = 8000

def xy(lon, lat): return ((lon - 8.225) * 76300, -(lat - 46.81) * 111200)

R, zahl = defaultdict(list), {1: 0, 2: 0, 3: 0}
for o in osmium.FileProcessor(PBF, osmium.osm.NODE).with_filter(osmium.filter.KeyFilter('information')):
    t = o.tags
    if t.get('information') != 'guidepost': continue
    wandern, velo = t.get('hiking') == 'yes', t.get('bicycle') == 'yes'
    art = 3 if wandern and velo else 2 if velo else 1
    x, z = xy(o.location.lon, o.location.lat); ix, iz = int(x // REG), int(z // REG)
    R[(ix, iz)].append([round((x - ix * REG) * 10), round((z - iz * REG) * 10), art]); zahl[art] += 1
os.makedirs(ZIEL, exist_ok=True)
for f in glob.glob(os.path.join(ZIEL, '*.json')): os.remove(f)
for (ix, iz), L in R.items(): json.dump(L, open(os.path.join(ZIEL, f'{ix}_{iz}.json'), 'w'), separators=(',', ':'))
for f in glob.glob(os.path.join(HIER, '..', 'moebel', '*.json')):          # leere Dateien für die übrigen Regionen (keine 404-Antworten im Spiel)
    k = os.path.basename(f)
    if not os.path.exists(os.path.join(ZIEL, k)): open(os.path.join(ZIEL, k), 'w').write('[]')
gr = sum(os.path.getsize(f) for f in glob.glob(os.path.join(ZIEL, '*.json')))
print(len(glob.glob(os.path.join(ZIEL, '*.json'))), 'Dateien;', sum(zahl.values()), 'Wegweiser:', zahl[1], 'Wandern,', zahl[2], 'Velo,', zahl[3], 'beides;', len(R), 'Regionen,', gr, 'Bytes')
