#!/usr/bin/env python3
"""Öffentliche Uhren aus OpenStreetMap (ODbL): amenity=clock mit Befestigung (support) und Blickrichtung (direction), für src/bahnuhr.js.
Weggelassen:
- digitale, Binär- und Sonnenuhren, Uhren in Innenräumen und Untergeschossen
- weitherum sichtbare Uhren an Bauten (visibility=area ohne Mast: Turmuhren, siehe src/turmuhren.js) und Wanduhren abseits der Bahnhöfe ohne Angabe der Sichtweite (oft hoch oben an Türmen)
- Uhren im Grundriss eines Hauses, das nur OpenStreetMap kennt (data/bld, grenzbauten/): Innenraum und Dach sind dort nicht bekannt
Treffer unter 1,5 m Abstand (beide Seiten derselben Uhr einzeln erfasst) werden zusammengelegt.
Aufruf: PBF=<Auszug> python3 bahnuhr.py -> ../media/bahnuhr.json: [[x, z, Art, bei einem Bahnhof (1/0), Richtung in Grad oder fehlend], ...]
Art 0 Mast, 1 Wand, 2 unter einem Dach, 3 unbekannt (entscheidet das Spiel am Ort). Bei einem Bahnhof: bis 80 m von railway=station|halt."""
import collections, glob, json, math, os
import osmium
from geo import wx, wz, REG
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ART = {'pole': 0, 'pillar': 0, 'billboard': 0, 'ground_mounted': 0, 'column': 0, 'ground': 0, 'wall_mounted': 1, 'wall': 1, 'shed_mounted': 1, 'roof': 2, 'ceiling': 2}
WIND = {k: i * 22.5 for i, k in enumerate('N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW'.split())}

def zahl(t):
    try: return float(t.split(';')[0])
    except (ValueError, AttributeError): return None
def grund(t, bahn):                                                     # warum eine Uhr nicht gezeichnet wird, sonst None
    a = ART.get(t.get('support'), 3)
    if t.get('display', 'analog') not in ('analog', 'unorthodox'): return 'Anzeige ' + t['display']
    if t.get('indoor', 'no') != 'no' or t.get('location') in ('indoor', 'underground'): return 'Innenraum'
    if (zahl(t.get('level')) or 0) < 0 or (zahl(t.get('layer')) or 0) < 0: return 'Untergeschoss'
    if t.get('visibility') == 'area' and a: return 'Turmuhr'
    if a == 1 and not bahn and t.get('visibility') not in ('house', 'street'): return 'Wanduhr ohne Sichtweite'
_h = {}
def im_haus(x, z):                                                      # im Grundriss eines nur in OpenStreetMap erfassten Hauses?
    k = (math.floor(x / REG), math.floor(z / REG))
    if k not in _h:
        L = []
        for f in (f'data/bld/{k[0]}_{k[1]}.json', f'grenzbauten/{k[0]}_{k[1]}.json'):
            p = os.path.join(ROOT, f)
            if os.path.exists(p): d = json.load(open(p)); L += d if isinstance(d, list) else d.get('bld', [])
        _h[k] = L
    X, Z = (x - k[0] * REG) * 10, (z - k[1] * REG) * 10
    for b in _h[k]:
        P = list(zip(b[5::2], b[6::2])); i = False
        for (ax, az), (bx, bz) in zip(P, P[1:] + P[:1]):
            if (az > Z) != (bz > Z) and X < (bx - ax) * (Z - az) / (bz - az) + ax: i = not i
        if i: return True
    return False
if __name__ == '__main__':
    U, G, Z = [], collections.defaultdict(list), collections.Counter()
    for n in osmium.FileProcessor(os.environ['PBF'], osmium.osm.NODE).with_filter(osmium.filter.KeyFilter('amenity', 'railway')):
        if not n.location.valid(): continue
        x, z, t = wx(n.location.lon), wz(n.location.lat), {k.k: k.v for k in n.tags}
        if t.get('railway') in ('station', 'halt'): G[int(x // 200), int(z // 200)].append((x, z))
        if t.get('amenity') == 'clock': U.append((x, z, t))
    L = []; print(len(U), 'Uhren')
    for x, z, t in U:
        i, j = int(x // 200), int(z // 200); bahn = any(math.hypot(a - x, b - z) < 80 for p in range(i - 1, i + 2) for q in range(j - 1, j + 2) for a, b in G.get((p, q), [])); Z['bei Bahnhof'] += bahn
        g = grund(t, bahn) or ('im Haus (nur OSM)' if im_haus(x, z) else None) or ('doppelt' if any(math.hypot(e[0] - x, e[1] - z) < 1.5 for e in L) else None)
        if g: Z[g] += 1; continue
        r = WIND.get(t.get('direction', ''), zahl(t.get('direction'))); a = ART.get(t.get('support'), 3); L.append([round(x, 1), round(z, 1), a, int(bahn)] + ([round(r % 360)] if r is not None else [])); Z['Art %d%s' % (a, ' Bahnhof' if bahn else '')] += 1; Z['mit Richtung'] += r is not None
    json.dump(L, open(os.path.join(ROOT, 'media', 'bahnuhr.json'), 'w'), separators=(',', ':')); print(len(L), dict(Z))
    print('höchstens', max(sum(math.hypot(a[0] - b[0], a[1] - b[1]) < 260 for b in L) for a in L), 'Uhren in 260 m')
