"""Kleinobjekte im Ortsbild: Brunnen, Skulpturen, Statuen, Denkmäler, Gedenksteine, Wegkreuze, Bildstöcke, Grenz- und Meilensteine,
Findlinge, Gipfel- und Feldkreuze, Fahnenmasten, Uhren, dazu Kirchen und Kapellen (nur als Glockenstandort für die Geräusche) - aus OpenStreetMap (../data/ch.osm.pbf) für alle Detailgebiete.
Ergänzt bzw. überschrieben durch von Menschen gepflegte Angaben in ../stil/objekte/*.json (Aussehen, Masse, Farben, Name, zusätzliche Objekte).
Ergebnis: ../o/{ix}_{iz}.json je Region (vom Spiel mit der Region geladen, im R2-Bucket unter o/).
  python3 objekte.py            alles neu erzeugen
  python3 objekte.py --probe    nur zählen und Beispiele zeigen, nichts schreiben"""
import glob, json, math, os, pickle, re, sys
import osmium
from shapely.geometry import Point
from shapely.prepared import prep
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geo import wx, wz, REG
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
probe = '--probe' in sys.argv
regs = set(map(tuple, json.load(open(os.path.join(ROOT, 'data', 'regions.json')))))
cov = prep(pickle.load(open(os.path.join(ROOT, 'data', 'coverage.pkl'), 'rb'))['cov'].buffer(150))
TYPEN = ['brunnen', 'trinkbrunnen', 'skulptur', 'statue', 'denkmal', 'gedenkstein', 'gedenktafel', 'wegkreuz', 'bildstock', 'grenzstein',
         'meilenstein', 'findling', 'kreuz', 'fahnenmast', 'uhr', 'obelisk', 'saeule', 'stele', 'wasserrad', 'bank', 'kirche']
def num(s):
    try: return float(re.sub(r'[^0-9.]', '', (s or '').replace(',', '.')) or 'x')
    except ValueError: return None
def typ_von(t):
    a = t.get('amenity'); h = t.get('historic'); mm = t.get('man_made'); tour = t.get('tourism'); nat = t.get('natural')
    if t.get('building') in ('church', 'chapel', 'cathedral') or a == 'place_of_worship' and t.get('religion') == 'christian': return 'kirche'
    if a == 'fountain' or h == 'fountain' or mm == 'water_well' and t.get('pump') != 'powered': return 'brunnen'
    if a == 'drinking_water' or mm == 'water_tap': return 'trinkbrunnen'
    if h == 'wayside_cross': return 'wegkreuz'
    if h == 'wayside_shrine': return 'bildstock'
    if h == 'boundary_stone': return 'grenzstein'
    if h == 'milestone' or h == 'mile_stone': return 'meilenstein'
    if h in ('memorial', 'monument'):
        m = (t.get('memorial') or t.get('memorial:type') or '').lower()
        if m in ('plaque', 'blue_plaque'): return 'gedenktafel'
        if m in ('stone', 'stolperstein', 'boulder', 'rock'): return 'gedenkstein'
        if m in ('statue', 'bust', 'sculpture'): return 'statue'
        if m in ('obelisk',): return 'obelisk'
        if m in ('stele', 'cross'): return 'stele' if m == 'stele' else 'kreuz'
        if m in ('column', 'pillar'): return 'saeule'
        return 'denkmal'
    if tour == 'artwork':
        k = (t.get('artwork_type') or '').lower()
        if k in ('statue', 'bust'): return 'statue'
        if k in ('mural', 'graffiti', 'painting', 'relief', 'mosaic'): return None          # an Wänden: nicht als Körper darstellbar
        if k in ('stone',): return 'gedenkstein'
        if k in ('fountain',): return 'brunnen'
        return 'skulptur'
    if mm == 'cross' or t.get('summit:cross') == 'yes' and t.get('natural') == 'peak': return 'kreuz'
    if mm == 'flagpole': return 'fahnenmast'
    if mm == 'obelisk': return 'obelisk'
    if mm == 'water_wheel': return 'wasserrad'
    if nat == 'stone': return 'findling'
    if a == 'clock' and t.get('support') in ('pole', 'ground_mounted', 'column', None) and t.get('support') != 'wall_mounted': return 'uhr'
    return None
out = {}; seen = set(); n = 0
def add(k, o):
    global n
    out.setdefault(k, []).append(o); n += 1
def eintrag(t, lon, lat, oid, g=None):
    ty = typ_von(t)
    if not ty: return
    x, z = wx(lon), wz(lat); k = (math.floor(x / REG), math.floor(z / REG))
    if k not in regs or not cov.contains(Point(x, z)): return
    key = (ty, round(x), round(z))
    if key in seen: return
    seen.add(key)
    o = {'t': ty, 'x': round(x, 1), 'z': round(z, 1), 'id': oid}
    nm = t.get('name') or t.get('name:de') or t.get('inscription') and None
    if nm: o['n'] = nm[:80]
    for tag, f in (('height', 'h'), ('width', 'b')):
        v = num(t.get(tag))
        if v and 0.2 <= v <= 60: o[f] = round(v, 1)
    for tag in ('material', 'colour', 'fountain', 'artwork_type', 'memorial', 'artist_name', 'start_date', 'water', 'drinking_water'):
        if t.get(tag): o[tag[:12]] = t[tag][:60]
    if ty == 'kirche':                                            # Glockenstandort: Grösse (m) und Bauart bestimmen Tonhöhe und Zahl der Glocken
        o = {'t': ty, 'x': o['x'], 'z': o['z'], 'id': oid, **({'n': o['n']} if 'n' in o else {})}
        if g: o['g'] = round(g)
        o['bau'] = t.get('building') if t.get('building') in ('church', 'chapel', 'cathedral') else 'pow'
    add(k, o)
class H(osmium.SimpleHandler):
    def node(self, o):
        t = o.tags
        if len(t) and o.location.valid(): eintrag(t, o.location.lon, o.location.lat, 'n%d' % o.id)
    def area(self, o):           # Brunnen als Fläche (Becken) oder kleine Kunstwerke als Fläche: Mittelpunkt
        t = o.tags
        if not typ_von(t): return
        try:
            for outer in o.outer_rings():
                pts = [(n.lon, n.lat) for n in outer if n.location.valid()]
                if len(pts) < 3: continue
                lon = sum(p[0] for p in pts) / len(pts); lat = sum(p[1] for p in pts) / len(pts)
                xs = [wx(p[0]) for p in pts]; zs = [wz(p[1]) for p in pts]
                g = max(max(xs) - min(xs), max(zs) - min(zs))
                if g > (160 if typ_von(t) == 'kirche' else 40): continue          # grosse Wasserflächen/Anlagen: keine Kleinobjekte
                eintrag(t, lon, lat, ('w' if o.from_way() else 'r') + str(o.orig_id()), g); break
        except RuntimeError: pass
H().apply_file(os.path.join(ROOT, 'data', 'ch.osm.pbf'), locations=True, idx='flex_mem')
osm_n = n
# ---- IVS-Wegbegleiter (ASTRA, Inventar historischer Verkehrswege, Inventarkarte 2016; Geodaten des Bundes, frei nutzbar mit Quellenangabe):
#      Wegkreuze, Bildstöcke, Distanz- und Grenzsteine entlang historischer Wege. ../data/ivs_wegbegleiter_ch.json ist der Export der ASTRA-Datei
#      https://data.geo.admin.ch/ch.astra.ivs-nat_wegbegleiter/ivs-nat_wegbegleiter/ivs-nat_wegbegleiter_21781.mdb.zip (Felder id, typ, lat, lon).
#      Lage auf einige Meter genau: das Spiel rückt diese Objekte an den Rand des nächsten Wegs. Liegt ein OSM-Objekt derselben Familie < 35 m, gilt OSM.
IVS_TYP = {'wegkreuz': 'wegkreuz', 'bildstock': 'bildstock', 'meilenstein': 'meilenstein', 'stein (meist Grenz-/Marchstein)': 'grenzstein'}
FAM = {'wegkreuz': 'K', 'kreuz': 'K', 'bildstock': 'K', 'meilenstein': 'S', 'grenzstein': 'S', 'gedenkstein': 'S', 'findling': 'S'}
ivs_n = 0; ivs_datei = os.path.join(ROOT, 'data', 'ivs_wegbegleiter_ch.json')
if os.path.exists(ivs_datei):
    for p in json.load(open(ivs_datei, encoding='utf-8'))['punkte']:
        ty = IVS_TYP.get(p.get('typ'))
        if not ty: continue
        x, z = wx(p['lon']), wz(p['lat']); k = (math.floor(x / REG), math.floor(z / REG))
        if k not in regs: continue
        L = out.get(k, [])
        if any(FAM.get(o['t']) == FAM[ty] and math.hypot(o['x'] - x, o['z'] - z) < 35 for o in L): continue
        out.setdefault(k, []).append({'t': ty, 'x': round(x, 1), 'z': round(z, 1), 'id': 'ivs%d' % p['id'], 'ivs': 1}); ivs_n += 1
    print(ivs_n, 'Wegbegleiter aus dem IVS (ASTRA) hinzugefügt')
else: print('IVS-Datei fehlt (data/ivs_wegbegleiter_ch.json): ohne Wegbegleiter weiter')
# Kirchen: Gebäude und Kirchenpunkt (amenity=place_of_worship) liegen oft doppelt vor -> je 45 m nur einen Glockenstandort behalten
dopp = 0
for k, L in out.items():
    K = sorted((o for o in L if o['t'] == 'kirche'), key=lambda o: (-o.get('g', 0), 'n' not in o))
    behalten = []
    for o in K:
        q = next((b for b in behalten if math.hypot(b['x'] - o['x'], b['z'] - o['z']) < 45), None)
        if q is None: behalten.append(o); continue
        if 'n' in o and 'n' not in q: q['n'] = o['n']
        o['weg'] = 1; dopp += 1
    if dopp: out[k] = [o for o in L if not o.get('weg')]
osm_n -= dopp
# ---- von Menschen gepflegte Angaben (stil/objekte/*.json): Objekte anhand der OSM-Kennung oder der Lage (<= 6 m, gleicher Typ) ergänzen, sonst hinzufügen
pflege = 0; neu = 0; hinweise = []
for f in sorted(glob.glob(os.path.join(ROOT, 'stil', 'objekte', '*.json'))):
    try: d = json.load(open(f, encoding='utf-8'))
    except Exception as e: hinweise.append(f'{os.path.relpath(f, ROOT)}: kein gültiges JSON ({e})'); continue
    for i, e in enumerate(d.get('objekte') or []):
        w = f'{os.path.relpath(f, ROOT)} objekte[{i}] {e.get("name", "")}'
        if e.get('typ') not in TYPEN: hinweise.append(f'{w}: unbekannter typ "{e.get("typ")}"'); continue
        if not (isinstance(e.get('lat'), (int, float)) and isinstance(e.get('lon'), (int, float))): hinweise.append(f'{w}: lat/lon fehlt'); continue
        x, z = wx(e['lon']), wz(e['lat']); k = (math.floor(x / REG), math.floor(z / REG))
        if k not in regs: hinweise.append(f'{w}: liegt in keiner Detailregion'); continue
        L = out.setdefault(k, []); ziel = None
        if e.get('osm'): ziel = next((o for o in L if o.get('id') == e['osm']), None)
        if ziel is None:
            c = [o for o in L if o['t'] == e['typ'] and math.hypot(o['x'] - x, o['z'] - z) <= 6]
            ziel = min(c, key=lambda o: math.hypot(o['x'] - x, o['z'] - z)) if c else None
        if ziel is None: ziel = {'t': e['typ'], 'x': round(x, 1), 'z': round(z, 1), 'id': 'stil'}; L.append(ziel); neu += 1
        else: pflege += 1
        ziel['t'] = e['typ']
        if e.get('lage_genau') or ziel.pop('ivs', None): ziel['x'], ziel['z'] = round(x, 1), round(z, 1)     # gepflegte Lage ist genauer als das IVS-Kartensymbol
        for src, dst in (('name', 'n'), ('form', 'form'), ('material', 'material'), ('farbe', 'c'), ('farbe2', 'c2'), ('hoehe', 'h'), ('breite', 'b'),
                         ('laenge', 'l'), ('richtung', 'r'), ('figur', 'fig'), ('glocken', 'gl'), ('schlagton', 'ton'),
                         ('farbe_stock', 'c3'), ('farbe_kapitell', 'c4'), ('farbe_stufe', 'c5'), ('farbe_kopf', 'c6'), ('stufe', 'stufe')):
            if e.get(src) is not None: ziel[dst] = e[src]
        ziel['q'] = 1                                             # gepflegt (Quelle in stil/objekte)
tot = sum(len(v) for v in out.values())
from collections import Counter
cnt = Counter(o['t'] for v in out.values() for o in v)
print(f'{osm_n} Objekte aus OpenStreetMap, {pflege} ergänzt und {neu} hinzugefügt aus stil/objekte, zusammen {tot} in {len(out)} Regionen')
print(' ', dict(cnt.most_common()))
if hinweise: print(len(hinweise), 'Hinweise:'); [print('  -', h) for h in hinweise]
if probe: sys.exit()
os.makedirs(os.path.join(ROOT, 'o'), exist_ok=True)
for f in glob.glob(os.path.join(ROOT, 'o', '*.json')): os.remove(f)
groesse = 0
for k in regs: out.setdefault(k, [])
for (ix, iz), L in sorted(out.items()):
    L.sort(key=lambda o: (o['x'], o['z']))
    s = json.dumps({'v': 1, 'o': L}, ensure_ascii=False, separators=(',', ':')); open(os.path.join(ROOT, 'o', f'{ix}_{iz}.json'), 'w', encoding='utf-8').write(s); groesse += len(s)
print(f'geschrieben: o/ ({len(out)} Dateien, {groesse // 1024} KB)')
