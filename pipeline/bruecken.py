"""Bauart, Material, Belag, Trottoir, Handlauf und gemessene Fahrbahnhöhe der Strassen- und Wegbrücken für src/bruecke.js: bruecken/<ix>_<iz>.json
Aufruf: INDEX=<Regionenindex> PBF=<OSM-Auszug> python3 bruecken.py   (vorher bruecken_hoehen.py liste und messen; braucht die Regionsdateien ../data/portale/r/ aus portale.py und ../data/stil/kgs.json aus kgs.py)
Quellen: OpenStreetMap (ODbL): highway mit bridge=*, dazu die Brückenflächen man_made=bridge (bridge:structure, material); Kulturgüterschutz-Inventar (BABS, OGD) für historische Steinbrücken;
swissSURFACE3D Raster und swissALTI3D (swisstopo, OGD) für die Fahrbahnhöhe (bruecken_hoehen.py, bruecken_fahrbahn.py).
Jedes Brückenstück des Strassennetzes: [x0, z0, x1, z1, Kennzahl, Höhe Anfang, Höhe Ende, Wölbung in der Mitte] in dm (Lage ab Regionsecke, Höhe ü. M.; Höhen 0 = nicht gemessen). Kennzahl, von hinten je eine Ziffer:
 Bauart 0 unbekannt, 1 Balken, 2 Bogen, 3 Hängesteg, 4 Fachwerk, 5 Schrägseil/Hängebrücke, 6 gedeckt, 7 Bohlenweg | Material 1 Holz, 2 Stein, 3 Beton, 4 Metall |
 Belag 1 Holz, 2 Metall, 3 Gitterrost, 4 Asphalt, 5 Beton, 6 Pflaster, 7 Naturbelag | Trottoir 1 keines, 2 beidseitig, 3 links, 4 rechts | Handlauf 1 keiner, 2 beidseitig, 3 links, 4 rechts |
 Wegart 1 Pfad, 2 Fussweg, 3 Veloweg, 4 Feldweg, 5 Treppe, 6 Fussgängerzone/Reitweg | 1 = Breite aus OSM."""
import collections, json, math, os, osmium
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree
from geo import wx, wz
HIER = os.path.dirname(os.path.abspath(__file__)); PBF = os.environ.get('PBF', HIER + '/../data/ch.osm.pbf'); AUS = HIER + '/../bruecken/'
ART = {'beam': 1, 'box_girder': 1, 'arch': 2, 'humpback': 2, 'simple-suspension': 3, 'simple_suspension': 3, 'truss': 4, 'cable-stayed': 5, 'suspension': 5}
MAT = {'wood': 1, 'log': 1, 'stone': 2, 'brick': 2, 'concrete': 3, 'reinforced_concrete': 3, 'beton': 3, 'steel': 4, 'metal': 4, 'iron': 4, 'aluminium': 4}
BEL = {'wood': 1, 'metal': 2, 'metal_grid': 3, 'asphalt': 4, 'paved': 4, 'concrete': 5, 'concrete:plates': 5, 'concrete:lanes': 5, 'sett': 6, 'paving_stones': 6, 'cobblestone': 6, 'unhewn_cobblestone': 6, 'pebblestone': 7, 'gravel': 7,
       'fine_gravel': 7, 'compacted': 7, 'ground': 7, 'dirt': 7, 'unpaved': 7, 'grass': 7, 'earth': 7, 'mud': 7, 'sand': 7}
WEG = {'path': 1, 'footway': 2, 'corridor': 2, 'cycleway': 3, 'track': 4, 'steps': 5, 'pedestrian': 6, 'bridleway': 6}
# historische Steinbogenbrücken im Kulturgüterschutz-Inventar (Objektnummern; Teufelsbrücke Schöllenen: zwei Bogen)
KGS_STEIN = {659, 716, 2095, 2096, 2346, 10500, 2729, 3035, 3614, 4136, 4777, 4943, 5804, 10498, 10365, 16941, 7634, 7972, 1588}
# Bogenbrücken aus Stahl (Kirchenfeld, Kornhaus) und Beton (Halen, Schwandbach, Rossgraben, Gmündertobel, Salginatobel, Chauderon) im selben Inventar
KGS_BOGEN = {701: 4, 702: 4, 693: 3, 10504: 3, 1185: 3, 9775: 3, 1318: 3, 9074: 3, 10511: 3, 3243: 3, 6197: 3}
def lesen():
    W = []; F = []
    for o in osmium.FileProcessor(PBF).with_locations().with_areas().with_filter(osmium.filter.KeyFilter('highway', 'man_made')):
        t = o.tags
        if o.is_area() and t.get('man_made') == 'bridge':
            a, m = ART.get(t.get('bridge:structure', ''), 0), MAT.get(t.get('bridge:material') or t.get('material') or '', 0)
            if t.get('bridge') == 'covered' or t.get('covered') == 'yes': a = 6
            if not a and not m: continue
            for r in o.outer_rings():
                P = [(wx(n.lon), wz(n.lat)) for n in r]
                if len(P) > 3: F.append((Polygon(P).buffer(0), a, m))
        elif o.is_way() and t.get('highway') and t.get('bridge', 'no') != 'no':
            P = [(wx(n.lon), wz(n.lat)) for n in o.nodes if n.location.valid()]
            if len(P) < 2: continue
            hw, br = t.get('highway'), t.get('bridge'); a = ART.get(t.get('bridge:structure', ''), 0); m = MAT.get(t.get('bridge:material') or t.get('material') or '', 0); b = BEL.get(t.get('surface', '').split(';')[0], 0); w = WEG.get(hw, 0)
            if br == 'suspension_bridge' or a == 5 and w and hw != 'track': a = 3
            if br == 'covered' or t.get('covered') == 'yes' and br == 'yes' and b == 1: a = 6
            if br == 'boardwalk': a = 7; m = m or 1; b = b or 1
            if br == 'log_bridge': m = 1; b = b or 1
            sw = t.get('sidewalk') or t.get('sidewalk:both') or ''; s = {'no': 1, 'none': 1, 'separate': 1, 'both': 2, 'yes': 2, 'left': 3, 'right': 4}.get(sw, 0)
            if not s: l, r = t.get('sidewalk:left', ''), t.get('sidewalk:right', ''); s = 2 if l == 'yes' and r == 'yes' else 3 if l == 'yes' else 4 if r == 'yes' else 0
            h = {'no': 1, 'yes': 2, 'both': 2, 'left': 3, 'right': 4}.get(t.get('handrail', ''), 0)
            if not h: l, r = t.get('handrail:left', ''), t.get('handrail:right', ''); h = 2 if l == 'yes' and r == 'yes' else 3 if l == 'yes' else 4 if r == 'yes' else 0
            W.append([P, a, m, b, s, h, w, 1 if w and t.get('width') else 0, t.get('name', '')])
    return W, F
if __name__ == '__main__':
    W, F = lesen(); print('Brückenwege', len(W), 'Brückenflächen mit Angaben', len(F)); L = [LineString(w[0]) for w in W]
    T = STRtree([f[0] for f in F]); n = 0
    for w, l in zip(W, L):
        if w[1] and w[2]: continue
        for i in T.query(l):
            if l.intersection(F[i][0]).length > .5 * l.length:
                w[1] = w[1] or F[i][1]; w[2] = w[2] or F[i][2]; n += 1
                if w[1] == 5 and w[6] and w[6] != 4: w[1] = 3
                break
    print('aus Brückenflächen ergänzt', n); T = STRtree(L); n = 0
    for o in json.load(open(HIER + '/../data/stil/kgs.json')):
        if o['nr'] not in KGS_STEIN and o['nr'] not in KGS_BOGEN: continue
        p = Point(o['x'], o['z']); c = [(L[i].distance(p), i) for i in T.query(p.buffer(120)) if L[i].distance(p) < 120 and L[i].length > 8]
        if not c: print('  ohne Weg:', o['nr'], o['name']); continue
        d, i = min(c); nm = W[i][8]; G = [j for _, j in c if j == i or nm and W[j][8] == nm or L[j].distance(L[i]) < 1.5]                                   # alle Stücke derselben Brücke
        for j in G: W[j][1] = 2; W[j][2] = KGS_BOGEN.get(o['nr'], 2); n += 1
        print('  KGS', o['nr'], o['name'][:40], '->', nm or '-', round(d), 'm', len(G), 'Wege')
    K = {}
    for i, w in enumerate(W):
        P = [(round(x * 10), round(z * 10)) for x, z in w[0]]
        for a in range(len(P) - 1): K[P[a], P[a + 1]] = i
    os.makedirs(AUS, exist_ok=True); R = json.load(open(os.environ['INDEX']))['regions']; ges = dirk = nah = kb = 0; Z = collections.Counter(); da = []; EA = {}
    for q in R:
        ix, iz = q[0], q[1]; E = []
        for a in json.load(open(f'{HIER}/../data/portale/r/{ix}_{iz}.json'))['roads']:
            if not a[1] & 1: continue
            ges += 1; X = [(ix * 80000 + a[i], iz * 80000 + a[i + 1]) for i in range(6, len(a) - 1, 2)]; i = K.get((X[0], X[1]))
            if i is None:
                l = LineString([(x / 10, z / 10) for x, z in X]); m = l.interpolate(.5, normalized=True); c = [(L[j].distance(m), j) for j in T.query(m.buffer(1))]; c = [e for e in c if e[0] < 1]; i = min(c)[1] if c else None; nah += i is not None
            else: dirk += 1
            if i is None: E.append([a[6], a[7], a[-2], a[-1], 0]); continue
            _, art, mat, bel, tr, hl, weg, br, _ = W[i]
            if a[0] == 6 and not weg: weg = 6
            k = art + 10 * mat + 100 * bel + 1000 * tr + 10000 * hl + 100000 * weg + 1000000 * br
            for nm, v in (('Bauart', art), ('Material', mat), ('Belag', bel), ('Trottoir', tr), ('Handlauf', hl), ('Weg', weg)):
                if v: Z[nm, v] += 1
            E.append([a[6], a[7], a[-2], a[-1], k])
        if E: EA[ix, iz] = sorted(E)
    from bruecken_fahrbahn import fahrbahnen
    Y, St = fahrbahnen({(ix, iz, *e[:4]) for (ix, iz), E in EA.items() for e in E if e[4] % 10 == 6}); print('Fahrbahn', len(Y), dict(St))
    for (ix, iz), E in EA.items():
        s = json.dumps([v for e in E for v in e + [round(10 * h) for h in Y.get((ix, iz, *e[:4]), (0, 0, 0))]], separators=(',', ':')); open(f'{AUS}{ix}_{iz}.json', 'w').write(s); kb += len(s); da.append([ix, iz])
    json.dump(dict(v=1, stand='2026-12', regionen=da), open(AUS + 'index.json', 'w'), separators=(',', ':'))
    print('Stücke', ges, 'genau', dirk, 'nah', nah, 'Dateien', len(da), 'kB', kb // 1000); print(sorted(Z.items()))
