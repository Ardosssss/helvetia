"""Mauern und Zäune der Gemeinde Beromünster aus belegten Quellen -> ort/mauern.json

Quellen:
  - Lage: OpenStreetMap (lokaler Schweiz-Auszug data/ch.osm.pbf, ODbL), barrier=wall / retaining_wall / city_wall / fence (Linien).
  - Lage und Höhe der grossen Mauern: swissBUILDINGS3D 3.0, Ebene «Floor», Objektart «Mauer gross» (© swisstopo, OGD), Kacheln wie in
    data/beromuenster/stac_manifest.json. Cache: data/beromuenster/mauern_b3d.json.
  - Höhe der OSM-Mauern: Punktwolke swissSURFACE3D 2026 (COPC, © swisstopo, OGD). Je 0,5 m entlang der Linie: Oberkante = 90. Perzentil
    der Punkte (Klassen 1 und 2) im Umkreis von 0,3 m; Boden = Median der Bodenpunkte 0,6 bis 2,5 m links und rechts. Bei Stützmauern ist
    der Höhensprung zwischen den beiden Seiten gemessen.
  - Farbe der Mauerkrone: Luftbild SWISSIMAGE 10 cm (Fokusbilder z/f_*.jpg) bzw. 20 cm (z/g_*.jpg), am um den Bildversatz verschobenen Ort
    (ort/neigung.json: Bildpunkt = Ort + k * Höhe).
  - Genähert: Mauerstärke je Art, Wandfarbe unter einer Ziegelabdeckung (heller Kalkputz), Zaunform.
Aufruf: python3 mauern.py   (braucht Netz für die Punktwolke und beim ersten Lauf für swissBUILDINGS3D)
"""
import os, sys, json, math, zipfile, shutil, pickle
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..'); sys.path.insert(0, HERE)
from kamine_lidar import punkte_lv, lv, game
os.environ.setdefault('CURL_CA_BUNDLE', '/root/.ccr/ca-bundle.crt')
PBF = os.path.join(ROOT, 'data', 'ch.osm.pbf'); CACHE = os.path.join(ROOT, 'data', 'beromuenster'); OUT = os.path.join(ROOT, 'ort', 'mauern.json')
LON0, LON1, LAT0, LAT1 = 8.14, 8.24, 47.16, 47.25
ART = {'wall': 'mauer', 'city_wall': 'mauer', 'retaining_wall': 'stuetzmauer', 'fence': 'zaun'}
DICKE = {'mauer': .35, 'stuetzmauer': .4, 'zaun': .05}                 # genähert
H_NAEH = {'mauer': 1.2, 'stuetzmauer': 1.0, 'zaun': 1.2}               # genähert, nur wo die Punktwolke nichts zeigt

def osm():
    import osmium
    out = []
    fp = osmium.FileProcessor(PBF).with_locations().with_filter(osmium.filter.KeyFilter('barrier'))
    for o in fp:
        b = o.tags.get('barrier')
        if b not in ART or not o.is_way(): continue
        try: pts = [(n.location.lon, n.location.lat) for n in o.nodes]
        except Exception: continue
        if len(pts) < 2 or not any(LON0 < a < LON1 and LAT0 < c < LAT1 for a, c in pts): continue
        out.append(dict(q='osm', id='w%d' % o.id, art=ART[b], material=o.tags.get('material'), hoehe_osm=o.tags.get('height'),
                        p=[[round((lo - 8.225) * 76300, 2), round(-(la - 46.81) * 111200, 2)] for lo, la in pts]))
    return out

def b3d_mauern():
    """swissBUILDINGS3D «Mauer gross» / «Mauer gross gedeckt»: Teilflächen (Floor) je UUID vereinigt, nur im Rechteck der Gemeindehäuser (+200 m)"""
    from shapely.geometry import Polygon
    from shapely.ops import unary_union
    from collections import defaultdict
    G = defaultdict(list)
    for b in b3d_roh(): G[b['id']].append(b)
    H = json.load(open(os.path.join(ROOT, 'ort', 'beromuenster.json'))); xs, zs = [], []
    for k, L in H['haeuser'].items():
        ix, iz = map(int, k.split('_'))
        for h in L: xs.append(ix * 8000 + h[1] / 10); zs.append(iz * 8000 + h[2] / 10)
    out = []
    for u, L in G.items():
        P = unary_union([Polygon(b['ring']).buffer(0) for b in L]).buffer(.02, join_style=2).buffer(-.02, join_style=2); c = P.centroid
        if not (min(xs) - 200 < c.x < max(xs) + 200 and min(zs) - 200 < c.y < max(zs) + 200): continue
        for g in (P.geoms if P.geom_type == 'MultiPolygon' else [P]):
            if g.area < .3: continue
            out.append(dict(id=u, objektart=L[0]['objektart'], h=L[0]['h'], poly=g))
    return out

def b3d_roh():
    pk = os.path.join(CACHE, 'mauern_b3d.json')
    if os.path.exists(pk): return json.load(open(pk))
    import pyogrio, requests
    from b3d_gdb import rings
    man = json.load(open(os.path.join(CACHE, 'stac_manifest.json'))); out = []; tmp = os.path.join(CACHE, 'mauern_tmp'); os.makedirs(tmp, exist_ok=True)
    for k, m in sorted(man.items()):
        z = os.path.join(tmp, k + '.gdb.zip'); d = os.path.join(tmp, k)
        r = requests.get(m['asset'].replace('.citygml.zip', '.gdb.zip'), timeout=300, verify=os.environ['CURL_CA_BUNDLE']); r.raise_for_status(); open(z, 'wb').write(r.content)
        with zipfile.ZipFile(z) as zf: zf.extractall(d)
        g0 = os.path.abspath(next(os.path.join(d, n) for n in os.listdir(d) if n.endswith('.gdb'))); v = os.path.join(d, 'floor.vrt')
        open(v, 'w').write('<OGRVRTDataSource><OGRVRTLayer name="Floor"><SrcDataSource relativeToVRT="0">%s</SrcDataSource><SrcLayer>Floor</SrcLayer><GeometryType>wkbMultiPolygon25D</GeometryType></OGRVRTLayer></OGRVRTDataSource>' % g0)
        meta, _, geom, fl = pyogrio.raw.read(v, layer='Floor', columns=['UUID', 'OBJEKTART', 'GESAMTHOEHE'])
        for q, wkb in enumerate(geom):
            if wkb is None or not str(fl[1][q]).startswith('Mauer'): continue
            for poly in rings(wkb):
                r0 = poly[0]; x, zz = game(r0[:, 0], r0[:, 1])
                out.append(dict(q='b3d', id=str(fl[0][q]), objektart=str(fl[1][q]), h=float(fl[2][q]) if fl[2][q] == fl[2][q] else None, ring=[[round(float(a), 2), round(float(b), 2)] for a, b in zip(x, zz)]))
        os.remove(z); shutil.rmtree(d, ignore_errors=True); print('  swissBUILDINGS3D', k, 'Mauern bisher', len(out), flush=True)
    shutil.rmtree(tmp, ignore_errors=True); json.dump(out, open(pk, 'w')); return out

# ------------------------------------------------------------------ Luftbild am verschobenen Ort
FO = json.load(open(os.path.join(ROOT, 'ort', 'fokus.json')))['bilder']; NG = json.load(open(os.path.join(ROOT, 'ort', 'neigung.json')))['bilder']; _im = {}
def bild_farbe(pts):
    """pts: [(x, z, h)] -> Median-RGB der Bildpunkte (Fokusbild vor Gemeindebild), None wenn kein Bild"""
    col = []
    for x, z, h in pts:
        fo = next((f for f in FO if f.get('art') != 'gemeinde' and f['x0'] < x < f['x1'] and f['z0'] < z < f['z1']), None) or next((f for f in FO if f['x0'] < x < f['x1'] and f['z0'] < z < f['z1']), None)
        if not fo: continue
        if fo['name'] not in _im: _im[fo['name']] = np.asarray(Image.open(os.path.join(ROOT, fo.get('datei_roh', fo['datei']))).convert('RGB'))
        A = _im[fo['name']]; s = A.shape[1] / (fo['x1'] - fo['x0']); ng = NG.get(fo['name']); kx = kz = 0
        if ng:
            i = min(2, max(0, int((x - fo['x0']) // ng['zelle']))); j = min(2, max(0, int((z - fo['z0']) // ng['zelle']))); kx, kz = ng['k'].get(f'{i}_{j}', [0, 0])
        px = int((x + kx * h - fo['x0']) * s); pz = int((z + kz * h - fo['z0']) * s)
        if 0 <= px < A.shape[1] and 0 <= pz < A.shape[0]: col.append(A[pz, px])
    if len(col) < 3: return None
    return np.median(np.array(col, float), 0)

def hexf(c): return '#%02x%02x%02x' % tuple(int(round(v)) for v in c)

# ------------------------------------------------------------------ Höhe aus der Punktwolke
def dicht(P, schritt=.5):
    out = []
    for (ax, az), (bx, bz) in zip(P[:-1], P[1:]):
        L = math.hypot(bx - ax, bz - az); n = max(1, int(L / schritt))
        for k in range(n): t = k / n; out.append((ax + (bx - ax) * t, az + (bz - az) * t, (bz - az) / (L or 1), -(bx - ax) / (L or 1)))
    out.append((P[-1][0], P[-1][1], out[-1][2], out[-1][3])); return out

def messen(m):
    from scipy.spatial import cKDTree
    P = m['p']; xs = [p[0] for p in P]; zs = [p[1] for p in P]
    Es, Ns = lv(np.array([min(xs) - 4, max(xs) + 4]), np.array([min(zs) - 4, max(zs) + 4])); r = punkte_lv(float(Es.min()), float(Ns.min()), float(Es.max()), float(Ns.max()))
    S = dicht(P); werte = []
    if r is not None:
        E, N, Z, C = r; gx, gz = game(E, N); t = cKDTree(np.c_[gx, gz]); ob = np.isin(C, (1, 2)); bo = C == 2
        for x, z, nx, nz in S:
            i = [j for j in t.query_ball_point([x, z], .3) if ob[j]]
            sl = [j for j in t.query_ball_point([x + nx * 1.5, z + nz * 1.5], .9) if bo[j]]; sr = [j for j in t.query_ball_point([x - nx * 1.5, z - nz * 1.5], .9) if bo[j]]
            if len(i) < 3 or not sl or not sr: werte.append(None); continue
            top = float(np.percentile(Z[i], 90)); gl = float(np.median(Z[sl])); gr = float(np.median(Z[sr])); werte.append((top - (gl + gr) / 2, abs(gl - gr)))
    ok = [w for w in werte if w and w[0] > .15]
    m['gemessen'] = round(len(ok) / max(1, len(werte)), 2)
    if not ok:
        hm = H_NAEH[m['art']]; m['p'] = [[x, z, hm, 0] for x, z in P]; m['h_genaehert'] = True; return m, []
    med = (float(np.median([w[0] for w in ok])), float(np.median([w[1] for w in ok])))
    W = np.array([w if (w and w[0] > .15) else med for w in werte]); k = 5                          # glätten (gleitender Median über 2,5 m)
    Wg = np.array([np.median(W[max(0, i - k // 2):i + k // 2 + 1], 0) for i in range(len(W))])
    out = []; last = None                                                                             # Stützpunkte alle 2 m und an jedem Knick
    for idx, (x, z, _, _) in enumerate(S):
        neu = last is None or math.hypot(x - last[0], z - last[1]) >= 2 or idx == len(S) - 1 or any(abs(x - px) < .01 and abs(z - pz) < .01 for px, pz in P)
        if neu:
            hm = float(np.clip(Wg[idx][0], .3, 4.5)); st = float(np.clip(Wg[idx][1], 0, 4)) if m['art'] == 'stuetzmauer' else 0.
            out.append([round(x, 2), round(z, 2), round(hm, 2), round(st, 2)]); last = (x, z)
    m['p'] = out; return m, [(x, z, hm + st / 2) for x, z, hm, st in out]

def ring_dicht(coords, schritt=2.0):
    c = list(coords)[:-1]; out = []
    for i in range(len(c)):
        a, b = c[i], c[(i + 1) % len(c)]; L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, int(math.ceil(L / schritt)))
        for k in range(n): out.append((a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n))
    return out

def messen_flaeche(m):
    """Oberkante über Boden je Eckpunkt: Punkte (Klassen 1, 2, 6) in der Mauerfläche im Umkreis von 1,5 m, Boden = Bodenpunkte 0,5 bis 3 m ausserhalb"""
    from scipy.spatial import cKDTree
    from shapely.geometry import Point
    from shapely import contains_xy
    P = m['poly']; x0, z0, x1, z1 = P.bounds; Es, Ns = lv(np.array([x0 - 4, x1 + 4]), np.array([z0 - 4, z1 + 4]))
    r = punkte_lv(float(Es.min()), float(Ns.min()), float(Es.max()), float(Ns.max())); Hg = m['h'] or 1.5
    ringe = [ring_dicht(P.exterior.coords)] + [ring_dicht(i.coords) for i in P.interiors]
    if r is None: return [[[round(x, 2), round(z, 2), round(Hg, 2)] for x, z in R] for R in ringe], 0.
    E, N, Z, C = r; gx, gz = game(E, N); innen = contains_xy(P.buffer(.1), gx, gz); aussen = (~contains_xy(P.buffer(.5), gx, gz)) & (C == 2)
    ti = cKDTree(np.c_[gx[innen], gz[innen]]); zi = Z[innen]; ci = C[innen]; ta = cKDTree(np.c_[gx[aussen], gz[aussen]]); za = Z[aussen]
    out = []; n_ok = n = 0
    for R in ringe:
        rr = []
        for x, z in R:
            n += 1; i = [j for j in ti.query_ball_point([x, z], 1.5) if ci[j] in (1, 2, 6)]; a = ta.query_ball_point([x, z], 3.0)
            h = None
            if len(i) >= 3 and len(a) >= 3:
                h = float(np.percentile(zi[i], 90) - np.median(za[a]))
                if not (.3 <= h <= Hg + .8): h = None
            if h is not None: n_ok += 1
            rr.append([round(x, 2), round(z, 2), round(h if h is not None else Hg, 2)])
        out.append(rr)
    return out, round(n_ok / max(1, n), 2)

def farbe_flaeche(P, ringe):
    """Median-Farbe innerhalb der Mauerfläche (um 0,15 m verkleinert), am verschobenen Ort; grünlich (Bewuchs) zählt nicht"""
    from shapely import contains_xy
    Q = P.buffer(-.15)
    if Q.is_empty: Q = P
    x0, z0, x1, z1 = Q.bounds; X, Z = np.meshgrid(np.arange(x0, x1, .1), np.arange(z0, z1, .1)); X = X.ravel(); Z = Z.ravel(); m = contains_xy(Q, X, Z)
    if m.sum() < 5: return None
    hs = np.median([v[2] for R in ringe for v in R]); f = bild_farbe([(x, z, hs) for x, z in zip(X[m][::max(1, m.sum() // 400)], Z[m][::max(1, m.sum() // 400)])])
    if f is None or (f[1] > f[0] + 4 and f[1] > f[2] + 4) or f.mean() < 60: return None              # Bewuchs oder Schatten
    return f

def fahrbahn():
    """Fahrbahnen der Dorfstrassen im Spiel (strassen/dorf.json, pipeline/strassen_dorf.py): halbe Breite + 25 cm"""
    from shapely.geometry import LineString
    from shapely.ops import unary_union
    d = json.load(open(os.path.join(ROOT, 'strassen', 'dorf.json'))); R = []
    for L in d['roads'].values():
        for s in L:
            a = [int(v) / 10 for v in s[1].split(',')]; b = [int(v) / 10 for v in s[2].split(',')]
            R.append(LineString([a, b]).buffer(s[3] / 2 + .25))
    return unary_union(R)

def main():
    L = osm(); print('OSM-Mauern und -Zäune:', len(L), flush=True)
    B = b3d_mauern(); print('swissBUILDINGS3D-Mauern:', len(B), flush=True)
    from shapely.geometry import Polygon, LineString
    from shapely.ops import unary_union
    U = unary_union([b['poly'] for b in B]).buffer(1.5)
    vor = len(L); L = [m for m in L if LineString(m['p']).intersection(U).length < .5 * LineString(m['p']).length]   # doppelt mit swissBUILDINGS3D: die Fläche gilt
    print('OSM-Linien ohne swissBUILDINGS3D-Fläche:', len(L), 'von', vor, flush=True)
    RD = fahrbahn(); B2 = []; weg = 0                                                                   # nicht auf der Spielfahrbahn (deren Lage und Breite sind genähert)
    for b in B:
        g = b['poly'].difference(RD); weg += b['poly'].area - g.area
        for q in getattr(g, 'geoms', [g]):
            if q.geom_type == 'Polygon' and q.area >= .3: B2.append(dict(b, poly=q))
    print('Auf der Spielfahrbahn weggeschnitten:', round(weg, 1), 'm² von', round(sum(b['poly'].area for b in B), 1), 'm² | Teile', len(B2), flush=True); B = B2
    L = [m for m in L if LineString(m['p']).intersection(RD).length < .3]
    mauern = []
    for m in L:
        m, _ = messen(m)                                                                               # Farbe genähert: die schmale Linie trifft die Krone im Bild nicht sicher
        mauern.append(dict(q=m['q'], id=m['id'], art=m['art'], d=DICKE[m['art']] if m['art'] != 'mauer' or (m.get('material') != 'stone') else .5,
                           gemessen=m['gemessen'], h_genaehert=bool(m.get('h_genaehert')), material=m.get('material'), p=m['p']))
        print('  ', m['id'], m['art'], 'Länge', round(LineString([p[:2] for p in m['p']]).length), 'm, Höhe', [p[2] for p in m['p']][:8], 'Sprung', [p[3] for p in m['p']][:4], flush=True)
    polys = []
    for b in B:
        ringe, anteil = messen_flaeche(b); f = farbe_flaeche(b['poly'], ringe)
        polys.append(dict(q='b3d', id=b['id'], gedeckt=b['objektart'].endswith('gedeckt'), h=round(b['h'], 2) if b['h'] else None, gemessen=anteil, krone=hexf(f) if f is not None else None,
                          ring=ringe[0], loecher=ringe[1:]))
        print('  ', b['id'][:9], b['objektart'], 'Fläche', round(b['poly'].area, 1), 'Höhe GESAMTHOEHE', b['h'], 'gemessen', anteil, 'Median', np.median([v[2] for v in ringe[0]]), 'Krone', polys[-1]['krone'], flush=True)
    json.dump(dict(v=1, gemeinde='Beromünster (BFS 1081) und Umgebung',
                   quelle='Lage: OpenStreetMap (ODbL) barrier=wall/retaining_wall/city_wall/fence; swissBUILDINGS3D 3.0 «Mauer gross» (© swisstopo, OGD). '
                          'Höhe: swissSURFACE3D 2026 (© swisstopo, OGD), bei swissBUILDINGS3D die Gesamthöhe. Krone: SWISSIMAGE (© swisstopo, OGD), lagekorrigiert. '
                          'Genähert: Stärke, Wandfarbe unter Ziegelabdeckung, Zaunform (pipeline/mauern.py)',
                   felder='mauern[] = {art mauer|stuetzmauer|zaun, d Stärke m, krone/wand Farbe, ziegel, p = [[x, z, Höhe über Boden m, Höhensprung m], ...]}; '
                          'polys[] = {gedeckt, h Gesamthöhe m (swissBUILDINGS3D), krone, ring/loecher [[x, z, Oberkante über Boden m], ...]}',
                   mauern=mauern, polys=polys), open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('ort/mauern.json:', len(mauern), 'Linien,', len(polys), 'Flächen')

if __name__ == '__main__': main()
