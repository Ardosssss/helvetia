"""Aussentreppen aus OpenStreetMap (highway=steps, ODbL) für src/treppen.js: ../treppen/<ix>_<iz>.json
Aufruf: INDEX=<Regionenindex> PBF=<Auszug> python3 treppen.py
Datei: flach je Treppe [Punktzahl, Breite dm, Stufen (0 = unbekannt), Angaben, x0, z0, x1, z1, ...] in dm ab Region. Angaben: 1 Handlauf links, 2 rechts, 4 Mitte, + 8 · Stoff (0 Beton, 1 Naturstein, 2 Holz, 3 Metall, 4 Erde oder Kies mit Holztritten).
Ohne Breite 1,6 m, im Gelände 1,2 m (genähert). Weggelassen: Innentreppen, Unterführungen, Rolltreppen, Treppen auf Brücken."""
import collections, json, math, os
import osmium
from shapely.geometry import LineString
from geo import wx, wz, REG
HIER = os.path.dirname(os.path.abspath(__file__)); PBF = os.environ.get('PBF', HIER + '/../data/ch.osm.pbf'); AUS = HIER + '/../treppen/'
STOFF = {**{s: 1 for s in ('stone', 'sett', 'cobblestone', 'unhewn_cobblestone', 'rock', 'granite')}, 'wood': 2, 'metal': 3, 'metal_grid': 3, **{s: 4 for s in ('ground', 'dirt', 'earth', 'grass', 'gravel', 'fine_gravel', 'compacted', 'unpaved', 'pebblestone', 'woodchips')}}
def zahl(t):
    try: return float(t.replace(',', '.').split()[0])
    except (ValueError, IndexError): return 0
if __name__ == '__main__':
    R = {tuple(q[:2]) for q in json.load(open(os.environ['INDEX']))['regions']}; B = collections.defaultdict(list); Z = collections.Counter()
    for o in osmium.FileProcessor(PBF).with_locations().with_filter(osmium.filter.KeyFilter('highway')):
        t = o.tags
        if not o.is_way() or t.get('highway') != 'steps': continue
        if t.get('indoor', 'no') != 'no' or t.get('tunnel', 'no') != 'no' or t.get('bridge', 'no') != 'no' or t.get('conveying', 'no') != 'no' or '-' in t.get('level', '') or t.get('layer', '0').startswith('-'): Z['weggelassen'] += 1; continue
        P = [(wx(n.lon), wz(n.lat)) for n in o.nodes if n.location.valid()]
        if len(P) < 2: continue
        P = list(LineString(P).simplify(.25).coords); L = sum(math.dist(a, b) for a, b in zip(P, P[1:]))
        if L < .8: Z['zu kurz'] += 1; continue
        m = P[len(P) // 2]; k = (math.floor(m[0] / REG), math.floor(m[1] / REG))
        if k not in R: Z['ausserhalb'] += 1; continue
        s = STOFF.get(t.get('surface', '').split(';')[0], 0); n = int(zahl(t.get('step_count', ''))); w = zahl(t.get('width', '')) or (1.2 if s in (2, 4) else 1.6)
        h = (1 if t.get('handrail:left', 'no') != 'no' else 0) | (2 if t.get('handrail:right', 'no') != 'no' else 0) | (4 if t.get('handrail:center', 'no') != 'no' else 0)
        if not h and t.get('handrail', 'no') != 'no': h = 3 if w > 2.4 else 2
        B[k] += [len(P), max(6, min(200, round(w * 10))), n if 1 < n < 600 else 0, h + 8 * s] + [round((v - k[i] * REG) * 10) for p in P for i, v in enumerate(p)]; Z['Treppen'] += 1; Z['Stufenzahl bekannt'] += 1 < n < 600; Z['Handlauf'] += h > 0
    os.makedirs(AUS, exist_ok=True); kb = 0
    for (ix, iz), b in B.items(): s = json.dumps(b, separators=(',', ':')); open(f'{AUS}{ix}_{iz}.json', 'w').write(s); kb += len(s)
    json.dump(dict(v=1, stand='2026-12', regionen=sorted(map(list, B))), open(AUS + 'index.json', 'w'), separators=(',', ':')); print(dict(Z), 'Dateien', len(B), 'kB', kb // 1000)
