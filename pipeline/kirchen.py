"""Kirchen und Kapellen automatisch erkennen: OpenStreetMap-Gebäude mit building=church/cathedral/chapel/... oder amenity=place_of_worship
(und Glockentürme); jedes Spielgebäude, dessen Mitte im OSM-Umriss liegt, bekommt im Spiel die Fassade "kirche" (src/stil.js, ausdrückliche Wahrzeichen haben Vorrang).
Spielgebäude: swissBUILDINGS3D (.b3z) und die nur in OpenStreetMap erfassten (data/bld, grenzbauten/).
  PBF=<Auszug> R=<Ordner mit .b3z> python3 kirchen.py   -> ../media/kirchen.json: [[x0, z0, x1, z1, Name oder fehlend], ...] (Hüllrechteck wie im Spiel)
  ohne PBF und R wie früher nur die Regionen in ../r -> ../stil/auto/kirchen.json (gelesen von stil.py)"""
import json, math, os, sys, glob, re
import osmium
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ref
from ref import _buildings
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); RD = os.environ.get('R') or os.path.join(ROOT, 'r'); ALLE = 'PBF' in os.environ
wx = lambda lon: (lon - 8.225) * 76300
wz = lambda lat: -(lat - 46.81) * 111200
KB = {'church', 'cathedral', 'chapel', 'basilica', 'bell_tower', 'campanile', 'monastery', 'convent'}
regs = {tuple(map(int, re.findall(r'(-?\d+)_(-?\d+)', os.path.basename(f))[0])) for f in glob.glob(os.path.join(RD, '*.b3z')) + (glob.glob(os.path.join(ROOT, 'data', 'bld', '*.json')) + glob.glob(os.path.join(ROOT, 'grenzbauten', '*_*.json')) if ALLE else [])}
PROFAN = re.compile(r'pfarrh|pfarrei(zentrum|heim|haus|saal)|pfarrer|zentrum|heilsarmee|königreich|sala del regno|salle du royaume|begegnung|gemeindehaus|gemeindesaal|saal\b|cremator|krematori|aufbahrung|abdankung|friedhofhalle|einsegnung|centre|\bcure\b|maison|ringmauer|lazzaretto|monumento|\bfeg\b|freie? (evangel|mission)|haus\b')
SAKRAL = re.compile(r'kirche|kapel|münster|église|eglise|chapelle|chiesa|cappell|temple|gotteshaus|beinhaus|heiliggeist')
polys = []
class H(osmium.SimpleHandler):
    def area(self, o):
        t = o.tags; b = t.get('building') or t.get('building:part')
        if not b or b == 'no': return
        rel = t.get('religion'); pw = t.get('amenity') == 'place_of_worship'; nm = (t.get('name') or '').lower()
        # nur echte Kirchenbauten: building=church/... oder ein Gotteshaus, dessen Name nach Kirche klingt (keine Gemeindezentren, Freikirchen in Bürohäusern)
        kirchlich = b in KB - {'monastery', 'convent'} or (t.get('man_made') == 'tower' and t.get('tower:type') == 'bell_tower')
        if not kirchlich and pw and rel in (None, 'christian') and b in ('yes', 'religious', 'public'):
            kirchlich = bool(re.search(r'kirche|kapelle|münster|kathedrale|église|eglise|chapelle|chiesa|oratorio|basilica|basilika|collégiale|cathédrale|temple|cappella|baselgia|chapel', nm)) \
                and not re.search(r'zentrum|centre|center|haus|saal|maison|gemeinde|freie|evangelisch-methodist|adventist|apostol|chrischona|heilsarmee|neuapostol', nm)
        if not kirchlich or rel not in (None, 'christian'): return
        if PROFAN.search(nm) and not SAKRAL.search(nm): return                                       # Pfarrhäuser, Säle, Krematorien …, die als building=church erfasst sind
        for outer in o.outer_rings():
            pts = [(wx(n.lon), wz(n.lat)) for n in outer if n.location.valid()]
            if len(pts) < 4: continue
            cx = sum(p[0] for p in pts[:-1]) / (len(pts) - 1); cz = sum(p[1] for p in pts[:-1]) / (len(pts) - 1)
            if (math.floor(cx / 8000), math.floor(cz / 8000)) not in regs: continue
            polys.append(dict(pts=pts, name=t.get('name', ''), b=b, rel=rel or ''))
H().apply_file(os.environ.get('PBF') or os.path.join(ROOT, 'data', 'ch.osm.pbf'), locations=True, idx='flex_mem')
print(len(polys), 'Kirchen-Umrisse in Detailregionen')
def inside(x, z, pts):
    c = False; n = len(pts)
    for i in range(n - 1):
        (x1, z1), (x2, z2) = pts[i], pts[i + 1]
        if (z1 > z) != (z2 > z) and x < (x2 - x1) * (z - z1) / (z2 - z1) + x1: c = not c
    return c
if ALLE:
    import tempfile
    T = tempfile.mkdtemp(); os.symlink(os.path.abspath(RD), os.path.join(T, 'r')); ref.ROOT = T
def haeuser(ix, iz):                                                    # Spielgebäude einer Region; nur in OpenStreetMap erfasste zusätzlich aus data/bld und grenzbauten/
    L = _buildings(ix, iz)
    if ALLE:
        L = [b for b in L if b['quelle'] != 'OpenStreetMap']
        for f in (f'data/bld/{ix}_{iz}.json', f'grenzbauten/{ix}_{iz}.json'):
            p = os.path.join(ROOT, f)
            if not os.path.exists(p): continue
            d = json.load(open(p))
            for b in d if isinstance(d, list) else d.get('bld', []):
                xs, zs = [v / 10 + ix * 8000 for v in b[5::2]], [v / 10 + iz * 8000 for v in b[6::2]]; L.append(dict(xa=min(xs), xb=max(xs), za=min(zs), zb=max(zs), hoehe=b[0] / 10))
    return L
cache = {}; out = []; seen = set()
for p in polys:
    xs = [q[0] for q in p['pts']]; zs = [q[1] for q in p['pts']]
    for ix in {math.floor(min(xs) / 8000), math.floor(max(xs) / 8000)}:
        for iz in {math.floor(min(zs) / 8000), math.floor(max(zs) / 8000)}:
            if (ix, iz) not in regs: continue
            if (ix, iz) not in cache: cache[(ix, iz)] = haeuser(ix, iz)
            for b in cache[(ix, iz)]:
                if b['xb'] < min(xs) or b['xa'] > max(xs) or b['zb'] < min(zs) or b['za'] > max(zs): continue
                mx, mz = (b['xa'] + b['xb']) / 2, (b['za'] + b['zb']) / 2
                if (b['xb'] - b['xa']) * (b['zb'] - b['za']) < 20 or not inside(mx, mz, p['pts']): continue
                k = (round(b['xa'], 1), round(b['za'], 1), round(b['xb'], 1), round(b['zb'], 1))
                if k in seen: continue
                seen.add(k); out.append(dict(name=p['name'], x0=k[0], z0=k[1], x1=k[2], z1=k[3], h=round(b.get('hoehe', 0), 1)))
if ALLE:
    out.sort(key=lambda k: (k['x0'], k['z0'])); z = os.path.join(ROOT, 'media', 'kirchen.json'); json.dump([[k['x0'], k['z0'], k['x1'], k['z1']] + ([k['name']] if k['name'] else []) for k in out], open(z, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); print(len(out), 'Spielgebäude als Kirche erkannt ->', 'media/kirchen.json', os.path.getsize(z) // 1024, 'KB'); sys.exit()
os.makedirs(os.path.join(ROOT, 'stil', 'auto'), exist_ok=True)
json.dump(dict(quelle='OpenStreetMap (ODbL), automatisch aus pipeline/kirchen.py', kirchen=out), open(os.path.join(ROOT, 'stil', 'auto', 'kirchen.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'Spielgebäude als Kirche erkannt ->', 'stil/auto/kirchen.json')
