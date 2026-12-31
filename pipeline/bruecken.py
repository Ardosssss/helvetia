"""Bauart, Material, Belag, Trottoir, Handlauf und gemessene Fahrbahnhöhe der Strassen- und Wegbrücken für src/bruecke.js: bruecken/<ix>_<iz>.json
Aufruf: INDEX=<Regionenindex> PBF=<OSM-Auszug> python3 bruecken.py   (vorher bruecken_hoehen.py liste und messen; braucht die Regionsdateien ../data/portale/r/ aus portale.py und ../data/stil/kgs.json aus kgs.py)
Quellen: OpenStreetMap (ODbL): highway mit bridge=*, dazu die Brückenflächen man_made=bridge (bridge:structure, material); Kulturgüterschutz-Inventar (BABS, OGD) für historische Steinbrücken;
swissSURFACE3D Raster und swissALTI3D (swisstopo, OGD) für die Fahrbahnhöhe (bruecken_hoehen.py, bruecken_fahrbahn.py).
Jedes Brückenstück des Strassennetzes und jedes Gleis auf einer Brücke (../bahn/, Höhe = Gelände unter dem Schotterbett): [x0, z0, x1, z1, Kennzahl, Höhe Anfang, Höhe Ende, Wölbung in der Mitte] in dm (Lage ab Regionsecke, Höhe ü. M.; Höhen 0 = nicht gemessen). Kennzahl, von hinten je eine Ziffer:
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
# Bahnviadukte im selben Inventar: (Bauart, Material). Rümlingen, Gümmenen und Landwasser aus Stein, Grandfey und Langwies aus Beton, Koblenz als eisernes Fachwerk
# Bekannte Bahnviadukte: (Name in OSM oder None, x, z, Bauart, Material, Hauptöffnung in m, Form). Allgemein bekannte Angaben aus der Fachliteratur, Spannweiten gerundet.
# Form: 0 eine Hauptöffnung, daneben kleine · 1 alle Öffnungen etwa gleich · 2 Fachwerk unter der Fahrbahn, gemauerte Pfeiler · 3 eine Hauptöffnung mit Fachwerk unter der Fahrbahn, daneben Steinbögen · 4 Fachwerk unter der Fahrbahn auf eisernen Gerüstpfeilern
BAHN_BEKANNT = [('Viaduc de Grandfey', -80661, -1835, 2, 3, 42, 1), ('Langwieser Viadukt', 112824, -786, 2, 3, 100, 0), ('Gründjitobel-Viadukt', 111996, -1626, 2, 3, 86, 0), ('Lorraineviadukt', -59780, -15957, 2, 3, 150, 0),
    ('Wiesner Viadukt', 113493, 12868, 2, 2, 55, 0), ('Soliser Viadukt', 99638, 14517, 2, 2, 42, 0), ('Landwasserviadukt', 110724, 14356, 2, 2, 20, 1), ('Bietschtalbrücke', -31383, 54145, 2, 4, 95, 0), (None, 36312, 70024, 2, 4, 90, 0),
    (None, 21720, -85223, 4, 4, 90, 3), ('Sitterviadukt', 83889, -65596, 4, 4, 120, 3), ('Hinterrheinbrücke', 92941, 12817, 4, 4, 80, 3), (None, 38073, -88079, 4, 4, 65, 4), (None, 46540, -96058, 4, 4, 65, 2),
    ('Epfenhofer Viadukt', 24913, -112119, 4, 4, 55, 4), ('Biesenbach-Viadukt', 25007, -112948, 4, 4, 50, 4), ('Talübergang Fützen', 22983, -110351, 4, 4, 50, 2), ('Wutachbrücke', None, None, 4, 4, 35, 2)] + [
    (n, None, None, 2, 2, 0, 0) for n in ('Weissenbachviadukt', 'Glattalviadukt', 'Waldbachviadukt', 'Walkentobelviadukt', 'Spitzmühleviadukt', 'Aeschviadukt', 'Kirchtobelviadukt', 'Rheinfallbrücke', 'Luogelkinviadukt', 'Viaduc du Day',
    'Viaduc de Longeray', "Viaduc de l'Évalude", 'Viaduc de Morez', 'Viaduc des Crottes', 'Viaduc de Romand', 'Viaduc de Morbier')] + [(None, -106534, -16435, 2, 2, 0, 0)]                          # zuletzt: Boudry
KGS_BAHN = {1520: (2, 2), 10460: (2, 2), 1081: (2, 2), 3009: (2, 2), 10499: (2, 2), 10505: (2, 3), 9076: (2, 3), 9075: (2, 3), 9072: (4, 4), 10514: (4, 4), 9875: (4, 4)}
def bahn(F, T):
    """Bahnbrücken: {Schlüssel aus ../bahn/ (dm absolut, Anfang und Ende): Kennzahl}"""
    W = []
    for o in osmium.FileProcessor(PBF).with_locations().with_filter(osmium.filter.KeyFilter('railway')):
        t = o.tags
        if not o.is_way() or t.get('bridge', 'no') == 'no': continue
        P = [(wx(n.lon), wz(n.lat)) for n in o.nodes if n.location.valid()]
        if len(P) > 1: W.append([P, ART.get(t.get('bridge:structure', ''), 0), MAT.get(t.get('bridge:material') or t.get('material') or '', 0), t.get('bridge:name'), 0])
    L = [LineString(w[0]) for w in W]
    for w, l in zip(W, L):
        for i in T.query(l):
            if (not w[1] or not w[2]) and l.intersection(F[i][0]).length > .5 * l.length: w[1] = w[1] or F[i][1]; w[2] = w[2] or F[i][2]
    B = STRtree(L); n = 0
    for o in json.load(open(HIER + '/../data/stil/kgs.json')):
        if o['nr'] not in KGS_BAHN: continue
        p = Point(o['x'], o['z']); c = [(L[i].distance(p), i) for i in B.query(p.buffer(250)) if L[i].distance(p) < 250 and L[i].length > 40]
        if not c: print('  ohne Gleis:', o['nr'], o['name']); continue
        d, i = min(c)
        for j in [j for _, j in c if L[j].distance(L[i]) < 8]: W[j][1], W[j][2] = KGS_BAHN[o['nr']]; n += 1
        print('  KGS Bahn', o['nr'], o['name'][:50], round(d), 'm')
    for nm, x, z, art, mat, sw, form in BAHN_BEKANNT:
        p = None if x is None else Point(x, z); t = [i for i, l in enumerate(L) if l.length > 30 and (nm and W[i][3] == nm and (p is None or l.distance(p) < 400) or p is not None and l.distance(p) < 12)]
        t = [i for i in range(len(W)) if L[i].length > 20 and any(i == j or L[i].distance(L[j]) < 6 and L[i].length > .5 * L[j].length for j in t)]
        for i in t: W[i][1], W[i][2], W[i][4] = art, mat, 100 * sw + 100000 * form
        print('  bekannt', nm or (x, z), len(t), 'Wege', [round(L[i].length) for i in t])
    print('Bahnbrückenwege', len(W), 'Bauart bekannt', sum(1 for w in W if w[1]), 'Bogen', sum(1 for w in W if w[1] == 2)); return W, L, B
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
    from bruecken_fahrbahn import fahrbahnen; ENDEN = {}
    Y, St = fahrbahnen({(ix, iz, *e[:4]) for (ix, iz), E in EA.items() for e in E if e[4] % 10 == 6}, merk=ENDEN); print('Fahrbahn', len(Y), dict(St))
    WB, LB, TB = bahn(F, STRtree([f[0] for f in F])); YB, St = fahrbahnen(set(), True, ENDEN); json.dump(ENDEN, open(HIER + '/../data/bruecken/enden.json', 'w')); print('Gleise auf Brücken', len(YB), dict(St)); gl = set(); nb = 0; GB = []; NS = {k: len(E) for k, E in EA.items()}
    for q in R:
        ix, iz = q[0], q[1]; f = f'{HIER}/../bahn/{ix}_{iz}.json'
        for e in (json.load(open(f)).get('g') or []) if os.path.exists(f) else []:
            if not e[0] & 1: continue
            k = (ix, iz, e[2], e[3], e[-2], e[-1]); a = (ix * 80000 + e[2], iz * 80000 + e[3], ix * 80000 + e[-2], iz * 80000 + e[-1]); gl.add(a); v = YB.get(k)
            if v is None:                                                                            # an der Grenze: in der Nachbarregion gemessen
                for dx in (-1, 0, 1):
                    for dz in (-1, 0, 1): v = v or YB.get((ix + dx, iz + dz, e[2] - dx * 80000, e[3] - dz * 80000, e[-2] - dx * 80000, e[-1] - dz * 80000))
            m = LineString([(ix * 8000 + e[i] / 10, iz * 8000 + e[i + 1] / 10) for i in range(2, len(e) - 1, 2)]).interpolate(.5, normalized=True); c = [(LB[j].distance(m), j) for j in TB.query(m.buffer(1.5))]; c = [x for x in c if x[0] < 1.5]
            kz = WB[min(c)[1]][1] + 10 * WB[min(c)[1]][2] + WB[min(c)[1]][4] if c else 0; EA.setdefault((ix, iz), []).append([e[2], e[3], e[-2], e[-1], kz]); Y[ix, iz, e[2], e[3], e[-2], e[-1]] = v or (0, 0, 0); nb += 1
            if v: GB.append((ix, iz, e[2], e[3], e[-2], e[-1], *v))
    print('Bahnbrücken', len(gl), 'Einträge', nb)
    # Weg seitlich an der Bahnbrücke (2,2 bis 7 m neben der Gleisachse), der nach dem Gelände mehr als 1 m tiefer läge: Höhe des Gleises
    GL = []; nw = 0
    for (ix, iz, x0, z0, x1, z1, y0, y1, w) in GB: GL.append((LineString([(ix * 8000 + x0 / 10, iz * 8000 + z0 / 10), (ix * 8000 + x1 / 10, iz * 8000 + z1 / 10)]), y0, y1))
    TG = STRtree([g[0] for g in GL])
    for (ix, iz), E in EA.items():
        for e in E[:NS.get((ix, iz), 0)]:
            if (e[4] // 100000) % 10 == 0: continue
            A, B = Point(ix * 8000 + e[0] / 10, iz * 8000 + e[1] / 10), Point(ix * 8000 + e[2] / 10, iz * 8000 + e[3] / 10); k = (ix, iz, *e[:4]); y = Y.get(k)
            if A.distance(B) < 12: continue
            for i in TG.query(A.buffer(7)):
                g, y0, y1 = GL[i]; d1, d2 = g.distance(A), g.distance(B)
                if not (2.2 < d1 < 7 and 2.2 < d2 < 7): continue
                h = lambda p: y0 + (y1 - y0) * g.project(p, normalized=True); ha, hb = h(A) + .25, h(B) + .25
                if y is None or (y[0] + y[1]) / 2 < (ha + hb) / 2 - 1: Y[k] = (ha, hb, 0.); nw += 1; break
    print('Wege an Bahnbrücken', nw)
    # Feldwegbrücken (bruecken_feld.py): Höhe und Bauart wie die übrigen, dazu als letztes Element der Datei ihre Lage [[Breite dm, x0, z0, x1, z1, ...], ...]
    FW = collections.defaultdict(list); f = HIER + '/../data/bruecken/feld.json'
    if os.path.exists(f) and os.path.exists(HIER + '/../data/bruecken/mess_feld.npz'):
        YF, St = fahrbahnen({(a[0], a[1], a[4], a[5], a[-2], a[-1]) for a in json.load(open(f)) if a[3] % 10 == 6}, datei='mess_feld.npz'); print('Feldwege', len(YF), dict(St)); Y.update(YF); hat = {(k, *e[:4]) for k, E in EA.items() for e in E}
        for a in json.load(open(f)):
            k = (a[0], a[1]); e = [a[4], a[5], a[-2], a[-1]]
            if (k, *e) in hat or (k, *e[2:], *e[:2]) in hat: continue
            EA.setdefault(k, []).append(e + [a[3]]); FW[k].append([a[2], *a[4:]])
    for (ix, iz), E in EA.items():
        s = json.dumps([v for e in E for v in e + [round(10 * h) for h in Y.get((ix, iz, *e[:4]), (0, 0, 0))]] + ([FW[ix, iz]] if FW.get((ix, iz)) else []), separators=(',', ':')); open(f'{AUS}{ix}_{iz}.json', 'w').write(s); kb += len(s); da.append([ix, iz])
    json.dump(dict(v=1, stand='2026-12', regionen=da), open(AUS + 'index.json', 'w'), separators=(',', ':'))
    print('Stücke', ges, 'genau', dirk, 'nah', nah, 'Dateien', len(da), 'kB', kb // 1000); print(sorted(Z.items()))
