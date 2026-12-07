"""Strassen in Beromünster, Gunzwil, Neudorf und Hildisrieden (Kanton Luzern): belegte Angaben als Zusatz zum Spielnetz.
Die Regionsdaten (r/*.json, aus OSM) bleiben unverändert; das Spiel liest ../strassen/dorf.json zusätzlich ein (src/strassen.js).

Quellen (alle offen, Herkunft in ../strassen/QUELLEN.md):
  - OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL), lokaler Auszug ../data/ch.osm.pbf: Trottoirs (sidewalk:*), Velostreifen (cycleway:*),
    Spurmarkierung (lane_markings), Höchstgeschwindigkeit (ausserorts/innerorts), Fussgängerstreifen (crossing), getrennt erfasste Trottoirs, Breite (width)
  - swissTLM3D Strassen und Wege (© swisstopo, OGD), über api3.geo.admin.ch (Ebene ch.swisstopo.swisstlm3d-strassen): Breitenklasse je Strasse
  - swissALTI3D 2 m (© swisstopo, OGD), lokal ../data/alti: Höhe der Strassenachse
  - SWISSIMAGE (© swisstopo, OGD) nur zum Nachmessen: Breite je TLM-Klasse an 10 Stellen, Markierungen (siehe QUELLEN.md)
Gebiet: Kreise von 1000 m um die vier Dorfkerne und die kürzesten Verbindungen zwischen ihnen im Spielnetz.
  python3 strassen_dorf.py            alles erzeugen (TLM wird bei Bedarf geladen und unter ../data/strassen/ zwischengespeichert)
  python3 strassen_dorf.py --probe    nur Kennzahlen, nichts schreiben"""
import json, math, os, sys, glob, heapq, base64, collections, subprocess, time
import numpy as np, tifffile
from pyproj import Transformer
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
from shapely.strtree import STRtree
from scipy.sparse import lil_matrix
from scipy.sparse.linalg import lsqr
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geo import wx, wz, lon_of, lat_of, REG
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); CACHE = os.path.join(ROOT, 'data', 'strassen'); os.makedirs(CACHE, exist_ok=True)
probe = '--probe' in sys.argv
T2056 = Transformer.from_crs(4326, 2056, always_xy=True); T4326 = Transformer.from_crs(2056, 4326, always_xy=True)
DORF = {'Beromünster': (8.19244, 47.20764), 'Gunzwil': (8.18005, 47.21167), 'Neudorf': (8.20975, 47.17712), 'Hildisrieden': (8.22668, 47.15136)}
DC = {k: (wx(lo), wz(la)) for k, (lo, la) in DORF.items()}; RAD = 1000
REGS = [(ix, iz) for ix in range(-2, 2) for iz in range(-7, -3)]
# Breite je swissTLM3D-Klasse (Objektart): Nennklassen, nachgemessen im Orthofoto SWISSIMAGE (QUELLEN.md); Mittel der Messungen, sonst Klassenmitte (genähert)
TLM_ART = {0: 'Ausfahrt', 1: 'Einfahrt', 2: 'Autobahn', 4: 'Verbindung', 6: 'Dienstzufahrt', 8: '10m Strasse', 9: '6m Strasse', 10: '4m Strasse', 11: '3m Strasse', 12: 'Platz',
           15: '2m Weg', 16: '1m Weg', 17: '1m Wegfragment', 18: '2m Wegfragment', 19: 'Markierte Spur', 20: '8m Strasse'}
TLM_W = {15: 3.0, 11: 3.8, 10: 5.9, 9: 7.0, 20: 9.0, 8: 11.0}
GEMESSEN = {15: [3.0], 11: [4.2, 3.6], 10: [6.3, 5.7, 5.8, 5.9], 9: [7.0, 6.9]}     # m, Orthofoto
SW_W = 1.8                                                                           # Trottoirbreite ohne Angabe (genähert)

# ------------------------------------------------------------------ Spielnetz (wie makeRoadSet in src/c_zone.js)
R = []
for ix, iz in REGS:
    f = os.path.join(ROOT, 'r', f'{ix}_{iz}.json')
    if not os.path.exists(f): continue
    d = json.load(open(f, encoding='utf-8')); ox, oz = ix * 8000, iz * 8000
    for q, a in enumerate(d['roads']):
        n = (len(a) - 6) // 2
        if n < 2: continue
        pts = [(ox + a[6 + i * 2] / 10, oz + a[7 + i * 2] / 10) for i in range(n)]
        L = sum(math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) for i in range(n - 1))
        if L < .3: continue
        R.append({'reg': f'{ix}_{iz}', 'q': q, 'cls': a[0], 'fl': a[1], 'name': d['names'][a[2]], 'w': a[3] / 10, 'pts': pts, 'len': L,
                  'k0': f'{ox * 10 + a[6]},{oz * 10 + a[7]}', 'k1': f'{ox * 10 + a[-2]},{oz * 10 + a[-1]}'})
adj = collections.defaultdict(list)
for i, r in enumerate(R):
    if not 1 <= r['cls'] <= 5: continue
    f = {1: 1, 2: 1, 3: 1.1, 4: 1.6, 5: 3}[r['cls']]
    adj[r['k0']].append((r['k1'], r['len'] * f, i)); adj[r['k1']].append((r['k0'], r['len'] * f, i))
kxy = lambda k: tuple(int(v) / 10 for v in k.split(','))
def knoten(c):
    return min((math.hypot(kxy(k)[0] - c[0], kxy(k)[1] - c[1]), k) for r in R if 1 <= r['cls'] <= 3 for k in (r['k0'], r['k1']))[1]
def weg(a, b):
    dist = {a: 0}; prev = {}; pq = [(0, a)]
    while pq:
        d0, u = heapq.heappop(pq)
        if u == b: break
        if d0 > dist[u]: continue
        for v, w, i in adj[u]:
            if d0 + w < dist.get(v, 1e18): dist[v] = d0 + w; prev[v] = (u, i); heapq.heappush(pq, (d0 + w, v))
    out = []; u = b
    while u != a: u, i = prev[u]; out.append(i)
    return out[::-1]
WEGE = {f'{a}-{b}': weg(knoten(DC[a]), knoten(DC[b])) for a, b in [('Gunzwil', 'Beromünster'), ('Beromünster', 'Neudorf'), ('Neudorf', 'Hildisrieden')]}
amweg = {i for w in WEGE.values() for i in w}
def imdorf(pts): return any(math.hypot(x - c[0], z - c[1]) < RAD for c in DC.values() for x, z in pts[::max(1, len(pts) // 6)] + [pts[-1]])
STUD = [i for i, r in enumerate(R) if 1 <= r['cls'] <= 5 and (i in amweg or imdorf(r['pts']))]
print('Spielstücke im Gebiet', len(STUD), '| Verbindungen:', {k: round(sum(R[i]['len'] for i in w)) for k, w in WEGE.items()}, flush=True)
xs = [x for i in STUD for x, _ in R[i]['pts']]; zs = [z for i in STUD for _, z in R[i]['pts']]
BX = (min(xs) - 60, min(zs) - 60, max(xs) + 60, max(zs) + 60)

# ------------------------------------------------------------------ OSM (lokaler Auszug, zwischengespeichert)
osmf = os.path.join(CACHE, 'osm.json')
if not os.path.exists(osmf):
    import osmium
    lo0, lo1, la0, la1 = lon_of(BX[0]), lon_of(BX[2]), lat_of(BX[3]), lat_of(BX[1]); ways, nodes, blds = [], [], []
    class Hd(osmium.SimpleHandler):
        def way(self, w):
            t = w.tags
            if 'highway' not in t and 'building' not in t: return
            pts = [(n.ref, n.lon, n.lat) for n in w.nodes if n.location.valid()]
            if not pts or not any(lo0 <= lo <= lo1 and la0 <= la <= la1 for _, lo, la in pts): return
            (ways if 'highway' in t else blds).append({'id': w.id, 'tags': dict(t), 'nd': pts})
        def node(self, n):
            if not n.location.valid() or not (lo0 <= n.location.lon <= lo1 and la0 <= n.location.lat <= la1): return
            t = dict(n.tags)
            if t.get('highway') == 'crossing' or 'crossing' in t: nodes.append({'id': n.id, 'lon': n.location.lon, 'lat': n.location.lat, 'tags': t})
    Hd().apply_file(os.path.join(ROOT, 'data', 'ch.osm.pbf'), locations=True)
    json.dump({'ways': ways, 'nodes': nodes, 'blds': blds}, open(osmf, 'w'))
O = json.load(open(osmf)); print('OSM', len(O['ways']), 'Wege', len(O['nodes']), 'Querungen', len(O['blds']), 'Gebäude', flush=True)
nidx = collections.defaultdict(list)                     # gerundete Lage (dm, wie die Spieldaten) -> (Weg, Position)
for wi, w in enumerate(O['ways']):
    for p, (_, lo, la) in enumerate(w['nd']): nidx[(round(wx(lo) * 10), round(wz(la) * 10))].append((wi, p))
def osmweg(r):
    a = tuple(int(v) for v in r['k0'].split(',')); b = tuple(int(v) for v in r['k1'].split(','))
    def near(k): return [e for dx in (-1, 0, 1) for dz in (-1, 0, 1) for e in nidx.get((k[0] + dx, k[1] + dz), [])]
    A, B = near(a), near(b); best = None; stueck = LineString(r['pts'])
    for wa, pa in A:
        for wb, pb in B:
            if wa != wb or pa == pb: continue
            W = O['ways'][wa]; t = W['tags']; hw = t.get('highway')
            if hw in ('footway', 'path', 'cycleway', 'steps', 'track', 'platform'): continue
            nd = W['nd']; zu = len(nd) > 3 and nd[0][0] == nd[-1][0]; n = len(nd) - 1 if zu else len(nd)
            wege = [(list(range(pa, pb + 1)) if pb > pa else list(range(pa, pb - 1, -1)), 1 if pb > pa else -1)]
            if zu: wege.append(([k % n for k in (range(pa, pb + n + 1) if pb < pa else range(pa + n, pb - 1, -1))], -1 if pb > pa else 1))   # geschlossener Weg: auch über den Anfang
            for idx, d in wege:
                ab = LineString([(wx(nd[k][1]), wz(nd[k][2])) for k in idx]); hd = ab.hausdorff_distance(stueck)   # der Abschnitt muss das Stück sein, nicht eine Schlaufe derselben Strasse
                if hd < 3 and (best is None or hd < best[0]): best = (hd, wa, d)
    if best is None: return None, 1
    return O['ways'][best[1]], best[2]

# ------------------------------------------------------------------ swissTLM3D (api3.geo.admin.ch, 1-km-Kacheln, zwischengespeichert)
def lv(x, z): return T2056.transform(lon_of(x), lat_of(z))
E0, N1 = lv(BX[0], BX[1]); E1, N0 = lv(BX[2], BX[3])
TL = {}
for E in range(int(E0 // 1000) * 1000, int(E1 // 1000) * 1000 + 1, 1000):
    for N in range(int(N0 // 1000) * 1000, int(N1 // 1000) * 1000 + 1, 1000):
        off = 0
        while True:
            p = os.path.join(CACHE, f'tlm_{E}_{N}_{off}.json')
            if not os.path.exists(p):
                url = (f'https://api3.geo.admin.ch/rest/services/api/MapServer/identify?geometryType=esriGeometryEnvelope&geometry={E},{N},{E + 1000},{N + 1000}'
                       f'&imageDisplay=1000,1000,96&mapExtent={E},{N},{E + 1000},{N + 1000}&tolerance=0&layers=all:ch.swisstopo.swisstlm3d-strassen'
                       f'&returnGeometry=true&geometryFormat=geojson&sr=2056&limit=200&offset={off}&lang=de')
                subprocess.run(['curl', '-sS', '-m', '120', '--retry', '4', '-o', p, url], check=True); time.sleep(.3)
            res = json.load(open(p)).get('results', [])
            for f in res: TL[f['featureId']] = f
            if len(res) < 200: break
            off += 200
TLL = []
for f in TL.values():
    for part in f['geometry']['coordinates']:
        lo, la = T4326.transform([c[0] for c in part], [c[1] for c in part])
        TLL.append((f['properties']['objektart'], [(wx(a), wz(b)) for a, b in zip(lo, la)]))
tl_ls = [LineString(p) for _, p in TLL]; tl_tree = STRtree(tl_ls)
print('swissTLM3D', len(TL), 'Objekte', flush=True)
def richtung(ls, d):
    a, b = ls.interpolate(max(0, d - 1)), ls.interpolate(min(ls.length, d + 1)); L = math.hypot(b.x - a.x, b.y - a.y) or 1
    return (b.x - a.x) / L, (b.y - a.y) / L
def tlmklasse(r):
    ls = LineString(r['pts']); cnt = collections.Counter()
    for k in range(0, int(r['len'] / 4) + 1):
        d = min(r['len'], k * 4); pt = ls.interpolate(d); tx, tz = richtung(ls, d); best, bd = None, 6
        for j in tl_tree.query(pt.buffer(6)):                                         # nur ungefähr parallele TLM-Linien: an Kreuzungen zählt die Querstrasse nicht
            dj = tl_ls[j].distance(pt)
            if dj >= bd: continue
            ux, uz = richtung(tl_ls[j], tl_ls[j].project(pt))
            if abs(tx * ux + tz * uz) > .8: best, bd = j, dj
        cnt[TLL[best][0] if best is not None else None] += 1
    art, n = cnt.most_common(1)[0]; return art, n / sum(cnt.values())

# ------------------------------------------------------------------ Merkmale je Spielstück
def num(s):
    try: return float(str(s).replace(',', '.').split()[0])
    except Exception: return None
def seiten(t, key):
    """OSM key (sidewalk / cycleway): Wert je Seite [links, rechts] bezogen auf die Wegrichtung"""
    v = t.get(key); both = t.get(f'{key}:both'); l = t.get(f'{key}:left'); r_ = t.get(f'{key}:right')
    if both is not None: l = l or both; r_ = r_ or both
    if v is not None:
        if v == 'left': l = l or 'yes'; r_ = r_ or 'no'
        elif v == 'right': r_ = r_ or 'yes'; l = l or 'no'
        else: l = l or v; r_ = r_ or v
    return [l, r_]
def ausserorts(t):
    ms = str(t.get('maxspeed', '')); n = num(ms)
    return ms in ('CH:rural', 'CH:motorway') or (n is not None and n >= 60)
ATTR = {}; STAT = collections.Counter(); BELEG = collections.Counter()
for i in STUD:
    r = R[i]; w_osm, dirn = osmweg(r); t = w_osm['tags'] if w_osm else {}
    art, ant = tlmklasse(r); w = r['w']; quelle = 'Spiel'
    if num(t.get('width')) and r['cls'] <= 5: w = num(t.get('width')); quelle = 'OSM width'
    elif art in TLM_W and ant >= .6 and not (r['fl'] & 2):
        w = TLM_W[art]; quelle = f'TLM {TLM_ART[art]}'
        if num(t.get('lanes')) and num(t.get('lanes')) >= 2: w = max(w, 5.5)            # zweispurig markiert: nie schmaler als 5.5 m
    sw = seiten(t, 'sidewalk'); cy = seiten(t, 'cycleway')
    swl = [(num(t.get(f'sidewalk:{s}:width')) or num(t.get('sidewalk:both:width')) or SW_W) if v in ('yes', 'both') else 0 for s, v in zip(('left', 'right'), sw)]   # je OSM-Seite
    if dirn < 0: sw = sw[::-1]; cy = cy[::-1]; swl = swl[::-1]
    velo = [1 if v in ('lane',) else 0 for v in cy]
    lm = t.get('lane_markings'); aus = ausserorts(t); oneway = r['fl'] & 2
    if lm == 'no': mitte = 0
    elif lm == 'yes': mitte = 1
    else: mitte = 1 if r['cls'] <= 3 and not oneway and w >= 5.5 else 0
    if all(velo) and w < 7.6 and lm != 'yes': mitte = 0                                 # Kernfahrbahn: Velostreifen beidseits, keine Mittellinie (Orthofoto Neudorf)
    rand = 1 if r['cls'] <= 3 and aus and not (r['fl'] & 1) else 0
    if r['name'] == 'Fläcke': swl = [0, 0]                                            # Fläcke: Trottoirs an den Hausfronten, dazwischen Parkierung; der ganze Strassenraum ist befestigt (flaechen)
    ATTR[i] = {'w': round(w, 2), 'sw': swl, 'velo': velo, 'mitte': mitte, 'rand': rand, 'q': quelle, 'tlm': TLM_ART.get(art), 'osm': w_osm['id'] if w_osm else None, 'aus': aus}
    STAT[quelle] += 1; BELEG['OSM gefunden' if w_osm else 'OSM fehlt'] += 1
    BELEG[f'Trottoir: {sw[0]}/{sw[1]}'] += 0
print('Breite aus', dict(STAT), '|', dict(BELEG), flush=True)

# ------------------------------------------------------------------ Fussgängerstreifen (OSM) auf Spielstücken
studset = set(STUD); segs = []
for i in STUD:
    r = R[i]
    for a in range(len(r['pts']) - 1): segs.append((i, a))
seg_ls = [LineString([R[i]['pts'][a], R[i]['pts'][a + 1]]) for i, a in segs]; seg_tree = STRtree(seg_ls)
ZEBRA = []
for n in O['nodes']:
    t = n['tags']; mk = str(t.get('crossing:markings', '')); cr = t.get('crossing', '')
    STREIFEN = ('zebra', 'ladder', 'ladder:skewed', 'ladder:paired', 'yes')           # gemalte Balken; 'surface' (nur farbiger Belag), 'dots', 'lines', 'no' zählen nicht
    if mk: ok = mk in STREIFEN
    else: ok = cr in ('zebra', 'marked', 'uncontrolled')
    if not ok or cr == 'unmarked': continue
    p = Point(wx(n['lon']), wz(n['lat'])); c = seg_tree.query(p.buffer(1.5)); best = min(c, key=lambda j: seg_ls[j].distance(p), default=None)
    if best is None or seg_ls[best].distance(p) > 1.0: continue
    i, a = segs[best]; r = R[i]
    if r['cls'] > 4: continue
    (x1, z1), (x2, z2) = r['pts'][a], r['pts'][a + 1]; L = math.hypot(x2 - x1, z2 - z1) or 1
    ZEBRA.append([round(p.x, 2), round(p.y, 2), round((x2 - x1) / L, 4), round((z2 - z1) / L, 4), ATTR[i]['w'], n['id']])
print('Fussgängerstreifen', len(ZEBRA), flush=True)

# ------------------------------------------------------------------ getrennt erfasste Trottoirs (footway=sidewalk)
TROT = []
for w in O['ways']:
    t = w['tags']
    if t.get('footway') != 'sidewalk' or t.get('highway') not in ('footway', 'path'): continue
    pts = [(round(wx(lo), 2), round(wz(la), 2)) for _, lo, la in w['nd']]
    if not imdorf(pts) and not any(LineString(pts).distance(LineString(R[i]['pts'])) < 15 for i in amweg if R[i]['len'] > 0): continue
    if t.get('tunnel') not in (None, 'no') or t.get('bridge') not in (None, 'no') or t.get('layer', '0') not in ('0',): continue
    TROT.append([num(t.get('width')) or SW_W, w['id']] + [v for p in pts for v in p])
def tlinie(T): return LineString([(T[2 + k * 2], T[3 + k * 2]) for k in range((len(T) - 2) // 2)])
lang0 = sum(tlinie(T).length for T in TROT)
# mit den Spielstrassen abgleichen: (1) parallel zu nah an der Achse -> nach aussen neben die Fahrbahn schieben (die Breite ist gemessen, die OSM-Lage des Trottoirs ungenau);
# (2) wo die Strasse selbst ein Trottoir auf dieser Seite hat (sidewalk=yes), nicht doppelt zeichnen; (3) über Fahrbahnen hinweg unterbrechen
alle = [i for i, r in enumerate(R) if r['cls'] <= 5 and not r['fl'] & 1 and r['len'] > 0]
a_ls = [LineString(R[i]['pts']) for i in alle]; a_tree = STRtree(a_ls); bw = lambda i: ATTR[i]['w'] if i in ATTR else R[i]['w']
def seitenzone(i, k):                                                                   # Fläche des eigenen Trottoirs der Strasse i auf Seite k (0 links, 1 rechts in Stückrichtung)
    P = R[i]['pts']; hw = ATTR[i]['w'] / 2; sw = ATTR[i]['sw'][k]; sg = -1 if k == 0 else 1; L = []
    for (x1, z1), (x2, z2) in zip(P, P[1:]):
        l = math.hypot(x2 - x1, z2 - z1) or 1; nx, nz = -(z2 - z1) / l * sg, (x2 - x1) / l * sg   # (-tz, tx) = rechts
        L.append(Polygon([(x1, z1), (x2, z2), (x2 + nx * (hw + sw + 1), z2 + nz * (hw + sw + 1)), (x1 + nx * (hw + sw + 1), z1 + nz * (hw + sw + 1))]).buffer(.01))
    return unary_union(L)
zonen = unary_union([seitenzone(i, k) for i in ATTR for k in (0, 1) if ATTR[i]['sw'][k] > 0 and not R[i]['fl'] & 1])
fahrb = unary_union([a_ls[j].buffer(bw(i) / 2, cap_style=2) for j, i in enumerate(alle)])
NEU = []; geschoben = 0
for T in TROT:
    ls = tlinie(T); b = T[0] / 2; n = max(2, int(ls.length / 2) + 1); pts = []
    for k in range(n):
        d = ls.length * k / (n - 1); p = ls.interpolate(d); ux, uz = richtung(ls, d); best = None
        for j in a_tree.query(p.buffer(12)):
            dj = a_ls[j].distance(p)
            if best is None or dj < best[0]: best = (dj, j)
        x, z = p.x, p.y
        if best is not None:
            dj, j = best; i = alle[j]; ll = a_ls[j]; pr = ll.project(p); tx, tz = richtung(ll, pr); soll = bw(i) / 2 + b + .05
            if abs(ux * tx + uz * tz) > .85 and .3 < dj < soll:                          # parallel und zu nah: senkrecht zur Achse nach aussen
                q = ll.interpolate(pr); x, z = q.x + (p.x - q.x) / dj * soll, q.y + (p.y - q.y) / dj * soll; geschoben += 1
        pts.append((x, z))
    rest = LineString(pts).difference(zonen).difference(fahrb)
    for g in getattr(rest, 'geoms', [rest]):
        if g.geom_type == 'LineString' and g.length >= 2: NEU.append([T[0], T[1]] + [round(v, 2) for c in g.simplify(.15).coords for v in c])
print('getrennte Trottoirs', len(TROT), 'Wege', round(lang0), 'm → nach Abgleich', len(NEU), 'Stücke', round(sum(tlinie(T).length for T in NEU)), 'm;', geschoben, 'Punkte nach aussen geschoben', flush=True)
TROT = NEU

# ------------------------------------------------------------------ Fläcke Beromünster: ganzer Strassenraum zwischen den Hausfluchten befestigt (Orthofoto)
FL = [i for i in STUD if R[i]['name'] == 'Fläcke']
bl = [Polygon([(wx(lo), wz(la)) for _, lo, la in b['nd']]) for b in O['blds'] if len(b['nd']) >= 4]
bl = [p if p.is_valid else p.buffer(0) for p in bl]
achse = unary_union([LineString(R[i]['pts']) for i in FL])
raum = achse.buffer(12.5, cap_style=2).difference(unary_union([p.buffer(-.3) for p in bl if p.distance(achse) < 30]))
# Grünflächen (Garten, Beete) ausnehmen: Luftbild des Spiels (z/h_*.jpg, SWISSIMAGE), 1-m-Zellen, deutlich grün = g > r+8 und g > b+8, kleine Flecken (< 6 m²) bleiben
from PIL import Image
from scipy import ndimage
x0_, z0_, x1_, z1_ = [int(math.floor(v)) for v in raum.bounds[:2]] + [int(math.ceil(v)) for v in raum.bounds[2:]]
gr_ = np.zeros((z1_ - z0_, x1_ - x0_), bool); BILD = {}
for zz in range(z0_, z1_):
    for xx in range(x0_, x1_):
        i_, j_ = math.floor(xx / 800), math.floor(zz / 800); f_ = os.path.join(ROOT, 'z', f'h_{i_}_{j_}.jpg')
        if (i_, j_) not in BILD: BILD[(i_, j_)] = np.asarray(Image.open(f_).convert('RGB')).astype(int) if os.path.exists(f_) else None
        im = BILD[(i_, j_)]
        if im is None: continue
        px = im.shape[1] / 800; u0, v0 = int((xx - i_ * 800) * px), int((zz - j_ * 800) * px); blk = im[v0:v0 + max(1, int(px)), u0:u0 + max(1, int(px))].reshape(-1, 3).mean(0)
        gr_[zz - z0_, xx - x0_] = blk[1] > blk[0] + 8 and blk[1] > blk[2] + 8
gr_ = ndimage.binary_opening(gr_, np.ones((2, 2))); lab, nlab = ndimage.label(gr_); gruen = []
for k in range(1, nlab + 1):
    zs_, xs_ = np.nonzero(lab == k)
    if len(zs_) >= 6: gruen += [box(x0_ + a, z0_ + b, x0_ + a + 1, z0_ + b + 1) for a, b in zip(xs_, zs_)]
gruen = unary_union(gruen).buffer(.3).difference(achse.buffer(4)) if gruen else None          # die Fahrbahn bleibt
if gruen is not None: print('Fläcke: Grün im Luftbild', round(gruen.intersection(raum).area), 'm² ausgenommen', flush=True); raum = raum.difference(gruen)
if raum.geom_type == 'MultiPolygon': raum = max(raum.geoms, key=lambda g: g.intersection(achse.buffer(4)).area)
raum = raum.simplify(.3)
FLAECHEN = [[round(v, 2) for p in list(raum.exterior.coords)[:-1] for v in p]] if not raum.is_empty else []
print('Fläcke: befestigter Strassenraum', round(raum.area), 'm²', flush=True)

# ------------------------------------------------------------------ Gelände an den Strassen: 25-m-Gitter an swissALTI3D angleichen (kleinste Quadrate)
NL, LAT = 321, 25.0
DEMS, WAT = {}, {}
def dem(ix, iz):
    if (ix, iz) not in DEMS:
        J = json.load(open(os.path.join(ROOT, 'r', f'{ix}_{iz}.json'))); raw = base64.b64decode(J['dem']); out = np.zeros(NL * NL, np.float64); p = 0
        for row in range(NL):
            prev = 0
            for c in range(NL):
                u = 0; sh = 0
                while True:
                    b = raw[p]; p += 1; u |= (b & 127) << sh; sh += 7
                    if not b & 128: break
                prev += (u >> 1) ^ -(u & 1); out[row * NL + c] = prev / 10
        DEMS[(ix, iz)] = out.reshape(NL, NL)
        polys = []
        for w in J['water']:
            co = [(w['o'][k] / 10 + ix * 8000, w['o'][k + 1] / 10 + iz * 8000) for k in range(0, len(w['o']), 2)]
            if len(co) >= 3:
                pg = Polygon(co, [[(h[k] / 10 + ix * 8000, h[k + 1] / 10 + iz * 8000) for k in range(0, len(h), 2)] for h in (w.get('h') or []) if len(h) >= 6])
                polys.append(pg if pg.is_valid else pg.buffer(0))
        WAT[(ix, iz)] = unary_union(polys).buffer(4) if polys else None
    return DEMS[(ix, iz)]
def hv(I, J): rx, rz = I // 320, J // 320; return dem(rx, rz)[J - rz * 320, I - rx * 320]
def nass(I, J): rx, rz = I // 320, J // 320; dem(rx, rz); W = WAT[(rx, rz)]; return W is not None and W.contains(Point(I * LAT, J * LAT))
def tri(x, z):
    fx, fz = x / LAT, z / LAT; i, j = math.floor(fx), math.floor(fz); u, v = fx - i, fz - j
    if u + v <= 1: return [((i, j), 1 - u - v), ((i + 1, j), u), ((i, j + 1), v)]
    return [((i + 1, j + 1), u + v - 1), ((i, j + 1), 1 - u), ((i + 1, j), 1 - v)]
TIF = {}
def alti(x, z):
    E, N = lv(x, z); k = (int(E // 1000), int(N // 1000))
    if k not in TIF:
        p = os.path.join(ROOT, 'data', 'alti', f'{k[0]}-{k[1]}.tif'); TIF[k] = tifffile.imread(p).astype(np.float64) if os.path.exists(p) else None
    a = TIF[k]
    if a is None: return None
    fx = (E - k[0] * 1000) / 2 - .5; fy = (k[1] * 1000 + 1000 - N) / 2 - .5; i, j = int(np.clip(fx, 0, 498)), int(np.clip(fy, 0, 498)); u, v = fx - i, fy - j
    val = a[j, i] * (1 - u) * (1 - v) + a[j, i + 1] * u * (1 - v) + a[j + 1, i] * (1 - u) * v + a[j + 1, i + 1] * u * v
    return None if val < -500 else float(val)
brk = [LineString(r['pts']) for r in R if r['fl'] & 1 and any(math.hypot(x - c[0], z - c[1]) < RAD + 3000 for c in DC.values() for x, z in r['pts'][:1])]
br_tree = STRtree(brk)
samp = []
for i in STUD:
    r = R[i]
    if r['cls'] > 4 or r['fl'] & 1: continue
    ls = LineString(r['pts'])
    for k in range(int(r['len'] / 2.5) + 1):
        p = ls.interpolate(min(r['len'], k * 2.5)); c = br_tree.query(p.buffer(20))
        if any(brk[j].distance(p) < 20 for j in c): continue
        tr = tri(p.x, p.y)
        if any(nass(*n) for n, _ in tr): continue
        h = alti(p.x, p.y)
        if h is None: continue
        g = sum(hv(*n) * b for n, b in tr)
        if abs(g - h) > 4: continue
        samp.append((tr, h, g, i))
# Hausecken (swissBUILDINGS3D, r/*.b3z) nahe den Strassen: das Gitter soll auch dort dem echten Gelände folgen, sonst sinken oder steigen die Häuser mit der Strasse
import zlib
def b3haeuser(ix, iz):
    f = os.path.join(ROOT, 'r', f'{ix}_{iz}.b3z')
    if not os.path.exists(f): return []
    raw = zlib.decompress(open(f, 'rb').read()); h = np.frombuffer(raw, '<u4', 2)
    if h[0] != 0x31443342: return []
    nC = int(h[1]); dr = np.frombuffer(raw, '<u4', nC * 4, 8).reshape(nC, 4); U = np.frombuffer(raw, '<u2', offset=8 + nC * 16); out = []
    for c in dr:
        p = int(c[2])
        for _ in range(int(c[1])):
            nV, nT, nE, nI = int(U[p + 2]), int(U[p + 3]), int(U[p + 4]), int(U[p + 5]); bx = (int(U[p + 6]) + int(U[p + 7]) * 65536 - 100000) / 10 + ix * 8000; bz = (int(U[p + 8]) + int(U[p + 9]) * 65536 - 100000) / 10 + iz * 8000
            gr = int(U[p + 11]) / 10; v0 = p + 12; e0 = v0 + nV * 3 + nT * 3
            ecken = [(bx + int(U[v0 + int(U[e0 + i * 2]) * 3]) / 10, bz + int(U[v0 + int(U[e0 + i * 2]) * 3 + 2]) / 10) for i in range(0, nE, 2 if nE > 10 else 1)]
            if ecken and not (int(U[p]) >> 8 & 1): out.append((gr, ecken))
            p += 12 + nV * 3 + nT * 3 + nE * 2 + nI * 2
    return out
HAUS = [hs for ix, iz in REGS for hs in b3haeuser(ix, iz)]
stud_ls = unary_union([LineString(R[i]['pts']) for i in STUD if R[i]['cls'] <= 4]); stud_buf = stud_ls.buffer(40)
from shapely.prepared import prep
pbuf = prep(stud_buf); HAUS = [hs for hs in HAUS if pbuf.contains(Point(hs[1][0]))]
W_HAUS = float(os.environ.get('W_HAUS', '.6'))                   # Hausecken 0.6 gegen Strassenachse 1: Strassenhöhe, Steigung und Gelände an den Hausecken mindestens so gut wie vorher; der Abstand Hausboden–GELAENDEPUNKT wird etwas grösser (QUELLEN.md)
hsamp = []
for gr, ecken in HAUS:
    for x, z in ecken:
        tr = tri(x, z)
        if any(nass(*n) for n, _ in tr): continue
        h = alti(x, z)
        if h is None: continue
        g = sum(hv(*n) * b for n, b in tr)
        if abs(g - h) > 4: continue
        hsamp.append((tr, h, g, -1))
print('Hausecken nahe den Strassen', len(hsamp), 'aus', len(HAUS), 'Gebäuden', flush=True)
fest = set()                                                                          # Gitterpunkte bei Brücken bleiben (Widerlager: Deckhöhe ist fest, keine Stufe)
for n in {n for tr, _, _, _ in samp + hsamp for n, _ in tr}:
    p = Point(n[0] * LAT, n[1] * LAT)
    if any(brk[j].distance(p) < 35 for j in br_tree.query(p.buffer(35))): fest.add(n)
nodes = sorted({n for tr, _, _, _ in samp + hsamp for n, _ in tr} - fest); col = {n: k for k, n in enumerate(nodes)}
LAMBDA, MU = .15, .35
rows = len(samp) + len(hsamp) + len(nodes) + 4 * len(nodes); A = lil_matrix((rows, len(nodes))); bvec = np.zeros(rows); r0 = 0
for tr, h, g, _ in samp:
    for n, b in tr:
        if n in col: A[r0, col[n]] = b
    bvec[r0] = h - g; r0 += 1
for tr, h, g, _ in hsamp:
    for n, b in tr:
        if n in col: A[r0, col[n]] = b * W_HAUS
    bvec[r0] = (h - g) * W_HAUS; r0 += 1
for n in nodes: A[r0, col[n]] = LAMBDA; r0 += 1
for n in nodes:
    for dn in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        m = (n[0] + dn[0], n[1] + dn[1]); A[r0, col[n]] = MU
        if m in col: A[r0, col[m]] = -MU
        r0 += 1
delta = np.clip(lsqr(A.tocsr()[:r0], bvec[:r0], atol=1e-8, btol=1e-8, iter_lim=20000)[0], -3, 3)
dmap = {n: float(dv) for n, dv in zip(nodes, delta)}
def H2(x, z): return sum((hv(*n) + dmap.get(n, 0)) * b for n, b in tri(x, z))
e0 = np.array([g - h for _, h, g, _ in samp]); e1 = np.array([sum((hv(*n) + dmap.get(n, 0)) * b for n, b in tr) - h for tr, h, _, _ in samp])
print(f'Gelände an den Strassen ({len(samp)} Proben, {len(nodes)} Gitterpunkte, {len(fest)} bei Brücken fest): |Abw| Median {np.median(abs(e0)):.2f} → {np.median(abs(e1)):.2f} m, '
      f'90% {np.percentile(abs(e0), 90):.2f} → {np.percentile(abs(e1), 90):.2f} m, max {abs(e0).max():.2f} → {abs(e1).max():.2f} m; Gitteränderung max {abs(delta).max():.2f} m', flush=True)
def hb(fn): return np.array([abs(min(fn(x, z) for x, z in ecken) - gr) for gr, ecken in HAUS if gr > 0])
b0 = hb(lambda x, z: sum(hv(*n) * b for n, b in tri(x, z))); b1 = hb(H2)
print(f'Gebäude nahe den Strassen ({len(b0)}): |Boden Spiel − echt| Median {np.median(b0):.2f} → {np.median(b1):.2f} m, 90% {np.percentile(b0, 90):.2f} → {np.percentile(b1, 90):.2f} m; besser {int((b1 < b0 - .05).sum())}, schlechter {int((b1 > b0 + .05).sum())}', flush=True)
# Haus gegenüber der nächsten Strasse (das sieht man im Spiel: das Haus sitzt auf dem Spielgelände, b3Build)
H0 = lambda x, z: sum(hv(*n) * b for n, b in tri(x, z))
nah_ls = [LineString(R[i]['pts']) for i in STUD if R[i]['cls'] <= 4 and not R[i]['fl'] & 1]; nah_tree = STRtree(nah_ls)
def hrel(fn):
    out = []
    for gr, ecken in HAUS:
        if gr <= 0: continue
        x, z = min(ecken, key=lambda e: fn(*e)); p = Point(x, z); j = nah_tree.nearest(p); q = nah_ls[j].interpolate(nah_ls[j].project(p)); ar = alti(q.x, q.y)
        if ar is None: continue
        out.append((fn(x, z) - fn(q.x, q.y)) - (gr - ar))
    return np.abs(np.array(out))
r0_, r1_ = hrel(H0), hrel(H2)
print(f'Gebäude gegenüber der nächsten Strasse ({len(r0_)}): |Abw| Median {np.median(r0_):.2f} → {np.median(r1_):.2f} m, 90% {np.percentile(r0_, 90):.2f} → {np.percentile(r1_, 90):.2f} m; besser {int((r1_ < r0_ - .05).sum())}, schlechter {int((r1_ > r0_ + .05).sum())}', flush=True)
# Gitterpunkte selbst gegen swissALTI3D (auch neben der Strasse, wo keine Probe liegt)
gk = [(abs(hv(*n) - a), abs(hv(*n) + dmap[n] - a)) for n in nodes for a in [alti(n[0] * LAT, n[1] * LAT)] if a is not None]; gk = np.array(gk)
print(f'Gitterpunkte gegen swissALTI3D ({len(gk)}): Median {np.median(gk[:, 0]):.2f} → {np.median(gk[:, 1]):.2f} m, 90% {np.percentile(gk[:, 0], 90):.2f} → {np.percentile(gk[:, 1], 90):.2f} m; mehr als 1 m schlechter: {int((gk[:, 1] > gk[:, 0] + 1).sum())}', flush=True)
# Brückenenden: Gelände unverändert (sonst Stufe am Widerlager)
bmax = max(abs(H2(x, z) - H0(x, z)) for b in brk for (x, z) in (b.coords[0], b.coords[-1]))
print(f'Brückenenden: Geländeänderung max {bmax:.3f} m', flush=True); assert bmax < .02, 'Gelände an einem Brückenende verändert'
GEL = [[n[0], n[1], round(dv, 2)] for n, dv in dmap.items() if abs(dv) >= .05]

# Steigung über 30 m entlang der Verbindungen: vorher/nachher gegen swissALTI3D
def steig(fn):
    out = []
    for i in amweg:
        r = R[i]
        if r['fl'] & 1: continue
        ls = LineString(r['pts'])
        for k in range(0, int((r['len'] - 30) / 10) + 1):
            a, b = ls.interpolate(k * 10), ls.interpolate(k * 10 + 30); ha, hb = alti(a.x, a.y), alti(b.x, b.y)
            if ha is None or hb is None: continue
            out.append(((fn(b.x, b.y) - fn(a.x, a.y)) / 30 * 100, (hb - ha) / 30 * 100))
    o = np.array(out); return np.abs(o[:, 0] - o[:, 1])
s0 = steig(lambda x, z: sum(hv(*n) * b for n, b in tri(x, z))); s1 = steig(H2)
print(f'Steigung über 30 m an den Verbindungen: Fehler Median {np.median(s0):.2f} → {np.median(s1):.2f} %-Punkte, 90% {np.percentile(s0, 90):.2f} → {np.percentile(s1, 90):.2f}, max {s0.max():.2f} → {s1.max():.2f}', flush=True)

# ------------------------------------------------------------------ schreiben
roads = collections.defaultdict(list)
for i, a in ATTR.items():
    r = R[i]; roads[r['reg']].append([r['q'], r['k0'], r['k1'], a['w'], a['sw'][0], a['sw'][1], a['mitte'], a['rand'], a['velo'][0], a['velo'][1], 1 if r['name'] == 'Fläcke' else 0])
out = {'v': 1, 'gebiet': [[round(c[0]), round(c[1]), RAD] for c in DC.values()],
       'quellen': '© OpenStreetMap-Mitwirkende (ODbL); swissTLM3D, swissALTI3D, SWISSIMAGE © swisstopo (OGD). Herkunft und Regeln: strassen/QUELLEN.md',
       'felder': 'roads: [Stück q, k0, k1, Breite, Trottoir links, rechts (m, 0 = keins), Mittellinie, Randlinien, Velostreifen links, rechts, Fläcke]; zebra: [x, z, Richtung x, z, Breite, OSM-Knoten]; trottoir: [Breite, OSM-Weg, x, z, ...]; flaechen: [x, z, ...]; gelaende: [Gitter i, j, Änderung m]',
       'roads': roads, 'zebra': ZEBRA, 'trottoir': TROT, 'flaechen': FLAECHEN, 'gelaende': GEL}
bericht = {'wege': {k: [[R[i]['reg'], R[i]['q'], R[i]['name'], R[i]['cls'], round(R[i]['len'])] for i in w] for k, w in WEGE.items()},
           'attr': {f"{R[i]['reg']}:{R[i]['q']}": dict(a, name=R[i]['name'], cls=R[i]['cls'], w_alt=R[i]['w'], len=round(R[i]['len'])) for i, a in ATTR.items()}}
if not probe:
    os.makedirs(os.path.join(ROOT, 'strassen'), exist_ok=True)
    s = json.dumps(out, ensure_ascii=False, separators=(',', ':')); open(os.path.join(ROOT, 'strassen', 'dorf.json'), 'w', encoding='utf-8').write(s)
    json.dump(bericht, open(os.path.join(CACHE, 'bericht.json'), 'w'), ensure_ascii=False)
    print('geschrieben: strassen/dorf.json', len(s) // 1024, 'KB', flush=True)
