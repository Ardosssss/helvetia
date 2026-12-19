"""Fassadenfarben aus OpenStreetMap: Gebäude mit building:colour (und building:material) aus ../data/ch.osm.pbf.
Ein Spielgebäude bekommt die Farbe nur, wenn der Schwerpunkt des OSM-Umrisses in ihm liegt und die Umrisse gut übereinstimmen
(Überlappung der Rechtecke mindestens 50 %). Übernommen werden Hex-Werte und gedeckte Farbnamen; kräftige Grundfarben
(red, yellow, blue, green, brown ...), sehr kräftige Hex-Werte und fast Schwarz (ausser Holz) nicht. Reines Weiss (#ffffff,
«white») wird auf den Median der Weisstöne aus den Fotoablesungen gesetzt, weil Verputz nie reinweiss ist.
Das Material legt nur bei Holz, Riegel, Backstein und Stein die Fassadenart fest; sonst bleibt die Fassadenart des Ortsprofils.
Gebäude ohne Farbe, aber mit einem dieser Materialien bekommen nur die Fassadenart; die Farbe kommt dann aus der Kantonspalette.
Ergebnis: ../stil/auto/osm_farben.json (wird von stil.py gelesen; ausdrückliche Wahrzeichen und Kirchen haben Vorrang).
Farben genähert, Sicherheit «tief»: building:colour ist eine Angabe der OSM-Mitwirkenden, oft nur ein Farbname.
  python3 osm_farben.py"""
import json, math, os, sys, re, collections, colorsys
import osmium
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ref import _buildings
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
wx = lambda lon: (lon - 8.225) * 76300
wz = lambda lat: -(lat - 46.81) * 111200
WEISS = '#eeede8'   # Median von 1772 weissen Verputzfassaden aus den Fotoablesungen (media/stil.json, Stand 18.12.2026)
CSS = {'white': '#ffffff', 'whitesmoke': '#f5f5f5', 'snow': '#fffafa', 'ivory': '#fffff0', 'linen': '#faf0e6', 'beige': '#f5f5dc', 'cornsilk': '#fff8dc',
       'lightyellow': '#ffffe0', 'lightgrey': '#d3d3d3', 'lightgray': '#d3d3d3', 'gainsboro': '#dcdcdc', 'silver': '#c0c0c0', 'grey': '#808080', 'gray': '#808080',
       'darkgrey': '#a9a9a9', 'darkgray': '#a9a9a9', 'tan': '#d2b48c', 'wheat': '#f5deb3', 'antiquewhite': '#faebd7', 'papayawhip': '#ffefd5',
       'blanchedalmond': '#ffebcd', 'bisque': '#ffe4c4', 'seashell': '#fff5ee', 'oldlace': '#fdf5e6', 'floralwhite': '#fffaf0', 'mistyrose': '#ffe4e1',
       'lavenderblush': '#fff0f5', 'honeydew': '#f0fff0', 'mintcream': '#f5fffa', 'azure': '#f0ffff', 'aliceblue': '#f0f8ff', 'lemonchiffon': '#fffacd',
       'lightgoldenrodyellow': '#fafad2', 'navajowhite': '#ffdead', 'moccasin': '#ffe4b5', 'peachpuff': '#ffdab9', 'burlywood': '#deb887', 'khaki': '#f0e68c',
       'palegoldenrod': '#eee8aa', 'rosybrown': '#bc8f8f', 'lightsteelblue': '#b0c4de', 'lightslategrey': '#778899', 'slategrey': '#708090'}
def farbe(v):
    v = (v or '').strip().lower().replace(' ', '')
    if re.fullmatch(r'#[0-9a-f]{6}', v): return v
    if re.fullmatch(r'#[0-9a-f]{3}', v): return '#' + ''.join(c * 2 for c in v[1:])
    return CSS.get(v)
roh = []
fp = osmium.FileProcessor(os.path.join(ROOT, 'data', 'ch.osm.pbf'), osmium.osm.NODE | osmium.osm.WAY).with_locations().with_filter(osmium.filter.KeyFilter('building:colour', 'building:material'))
for o in fp:
    if not o.is_way() or 'building' not in o.tags: continue
    try: pts = [(n.lon, n.lat) for n in o.nodes]
    except Exception: continue
    if len(pts) < 4: continue
    A = cx = cy = 0
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        c = x1 * y2 - x2 * y1; A += c; cx += (x1 + x2) * c; cy += (y1 + y2) * c
    if abs(A) < 1e-14: continue
    roh.append((o.id, cy / (3 * A), cx / (3 * A), min(p[1] for p in pts), min(p[0] for p in pts), max(p[1] for p in pts), max(p[0] for p in pts),
                o.tags.get('building:colour'), (o.tags.get('building:material') or '').lower()))
cache = {}
def geb(lat, lon):
    x, z = wx(lon), wz(lat); ix, iz = math.floor(x / 8000), math.floor(z / 8000)
    if not os.path.exists(os.path.join(ROOT, 'r', f'{ix}_{iz}.json')): return None, 'kein Detailgebiet'
    if (ix, iz) not in cache:
        g = collections.defaultdict(list)
        for b in _buildings(ix, iz): g[(math.floor(b['xa'] / 50), math.floor(b['za'] / 50))].append(b)
        cache[(ix, iz)] = g
    g = cache[(ix, iz)]; i, j = math.floor(x / 50), math.floor(z / 50)
    for a in range(i - 2, i + 2):
        for c in range(j - 2, j + 2):
            for b in g.get((a, c), []):
                if b['xa'] <= x <= b['xb'] and b['za'] <= z <= b['zb']: return b, None
    return None, 'kein Spielgebaeude am Schwerpunkt'
st = collections.Counter(); out = {}
for oid, lat, lon, la0, lo0, la1, lo1, col, mat in roh:
    MAT = {'wood': 'holz_dunkel', 'timber_framing': 'riegel_dunkel', 'brick': 'backstein', 'stone': 'stein', 'sandstone': 'sandstein'}
    if not col and mat not in MAT: continue                 # nur Material ohne Aussagekraft (Verputz, Beton, Glas ...)
    h = farbe(col) if col else None
    if col and not h: st['Farbe nicht uebernommen (kraeftiger Farbname)'] += 1; continue
    b, why = geb(lat, lon)
    if not b: st[why] += 1; continue
    ox0, ox1, oz0, oz1 = wx(lo0), wx(lo1), wz(la1), wz(la0)
    inter = max(0, min(ox1, b['xb']) - max(ox0, b['xa'])) * max(0, min(oz1, b['zb']) - max(oz0, b['za']))
    uni = (ox1 - ox0) * (oz1 - oz0) + (b['xb'] - b['xa']) * (b['zb'] - b['za']) - inter
    if uni <= 0 or inter / uni < .5: st['Umriss passt nicht'] += 1; continue
    fas = MAT.get(mat)
    e = {'x0': round(b['xa'], 1), 'z0': round(b['za'], 1), 'x1': round(b['xb'], 1), 'z1': round(b['zb'], 1), 'osm': oid}
    if h:
        if h == '#ffffff': h = WEISS
        _, l, s = colorsys.rgb_to_hls(*(int(h[k:k + 2], 16) / 255 for k in (1, 3, 5)))
        if mat == 'wood' and l >= .45: fas = 'holz_hell'
        if s > .6 and .3 < l < .85: st['zu kraeftig'] += 1; continue
        if l < .2 and fas != 'holz_dunkel': st['fast schwarz'] += 1; continue
        e['wand'] = h
    if fas: e['fassade'] = fas
    out.setdefault((e['x0'], e['z0'], e['x1'], e['z1']), e); st['uebernommen mit Farbe' if h else 'uebernommen nur Fassadenart'] += 1
os.makedirs(os.path.join(ROOT, 'stil', 'auto'), exist_ok=True)
json.dump({'quelle': 'OpenStreetMap-Mitwirkende, ODbL (building:colour, building:material), Auszug data/ch.osm.pbf',
           'gebaeude': sorted(out.values(), key=lambda e: (e['x0'], e['z0']))},
          open(os.path.join(ROOT, 'stil', 'auto', 'osm_farben.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(roh), 'OSM-Gebaeude mit building:colour oder building:material;', dict(st), '->', len(out), 'Spielgebaeude (stil/auto/osm_farben.json)')
