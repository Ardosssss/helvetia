"""Durchgänge unter Häusern (Stadttore, Durchfahrten, Passagen) für src/durchgang.js: durchgaenge/<ix>_<iz>.json
Aufruf: INDEX=<Regionenindex> PBF=<OSM-Auszug> python3 durchgaenge.py
Quellen: OpenStreetMap (ODbL): Wege, Strassen und Gleise mit tunnel=building_passage im Erdgeschoss; dazu die Tunnelstücke unter Häusern aus portale.py (haus.json, messung.json).
Breite und Höhe aus OSM (width, maxheight), sonst nach Wegart (genähert). Eintrag: [Art, Breite dm, Höhe dm, x, z, …] in dm ab Regionsecke.
Art: 0 Fussweg, 1 Treppe, 2 Zufahrt, 3 Strasse, 4 Gleis."""
import collections, json, math, os, osmium
from geo import wx, wz, REG
from portale import zahl
HIER = os.path.dirname(os.path.abspath(__file__)); D = HIER + '/../data/portale/'
ART = dict(footway=(0, 2.4, 2.8), path=(0, 2.2, 2.7), cycleway=(0, 2.8, 2.8), bridleway=(0, 2.4, 2.8), corridor=(0, 2.2, 2.7), pedestrian=(0, 3.6, 3.2), steps=(1, 2.2, 2.8), service=(2, 3.6, 3.3), track=(2, 3.4, 3.4), living_street=(3, 4.4, 3.8),
           residential=(3, 4.8, 3.8), unclassified=(3, 5.2, 4.0), tertiary=(3, 6.4, 4.3), secondary=(3, 7.0, 4.5), primary=(3, 7.4, 4.5))
def lesen():
    L = []; zaehl = collections.Counter()
    for o in osmium.FileProcessor(os.environ.get('PBF', HIER + '/../data/ch.osm.pbf')).with_locations().with_filter(osmium.filter.KeyFilter('highway', 'railway')):
        if not o.is_way(): continue
        t = o.tags
        if t.get('tunnel') != 'building_passage' or t.get('indoor') == 'yes' or t.get('area') == 'yes': continue
        if any(zahl(v) not in (None, 0.) for v in t.get('level', '0').split(';')) or (zahl(t.get('layer')) or 0) < 0: continue      # Untergeschoss oder obere Stockwerke
        nd = [(wx(n.lon), wz(n.lat)) for n in o.nodes if n.location.valid()]
        if len(nd) < 2: continue
        if t.get('highway') in ART: a, b, h = ART[t.get('highway')]
        elif t.get('railway') in ('tram', 'rail', 'narrow_gauge', 'light_rail'): a, b, h = 4, 3.8, 5.2
        else: continue
        if t.get('service') == 'driveway' and a == 2: b = 3.2
        b = min(12, max(1.2, zahl(t.get('width')) or b)); h = min(6, max(2.1, zahl(t.get('maxheight')) or h)); L.append((a, b, h, nd)); zaehl[t.get('highway') or 'Gleis'] += 1
    T = json.load(open(D + 'messung.json'))
    for k, art in json.load(open(D + 'haus.json')):
        t = T[k]
        if art == 2 or t['L'] > 90: continue                                                 # offene Dächer brauchen keine Öffnung, lange Hallen bleiben zu
        e = t['e'][0]; L.append((4 if t.get('bahn') else 3, 2 * max(q['wi'] for q in t['e']), 5.0 if t.get('bahn') else 4.2, t['P'])); zaehl['Tunnelstück'] += 1
    print(len(L), dict(zaehl)); return L
if __name__ == '__main__':
    R = {tuple(e[:2]) for e in json.load(open(os.environ['INDEX']))['regions']}; A = collections.defaultdict(list)
    for a, b, h, nd in lesen():
        P = [nd[0]]
        for p in nd[1:]:
            if math.hypot(p[0] - P[-1][0], p[1] - P[-1][1]) > .3: P.append(p)
        if len(P) < 2: continue
        X = [p[0] for p in P]; Z = [p[1] for p in P]
        for ix in range(math.floor((min(X) - 30) / REG), math.floor((max(X) + 30) / REG) + 1):                     # nahe der Grenze in beiden Regionen: ein Haus kann hüben oder drüben stehen
            for iz in range(math.floor((min(Z) - 30) / REG), math.floor((max(Z) + 30) / REG) + 1):
                if (ix, iz) in R: A[ix, iz].append([a, round(b * 10), round(h * 10)] + [round((v - o) * 10) for x, z in P for v, o in ((x, ix * REG), (z, iz * REG))])
    os.makedirs(HIER + '/../durchgaenge', exist_ok=True); n = 0
    for (ix, iz), L in A.items(): s = json.dumps(sorted(L), separators=(',', ':')); open(f'{HIER}/../durchgaenge/{ix}_{iz}.json', 'w').write(s); n += len(s)
    json.dump(dict(v=1, stand='2026-12', regionen=sorted(A)), open(HIER + '/../durchgaenge/index.json', 'w'), separators=(',', ':')); print('Dateien', len(A), 'kB', n // 1000)
