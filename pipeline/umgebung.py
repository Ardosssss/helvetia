"""Umgebung der Gemeinde Beromünster (BFS 1081) aus Geodaten: Pools, Gebüsch und Hecken, Spielplätze, Bänke, Obstgärten.

Quellen (alle lokal im Cache, keine Abrufe):
  - OpenStreetMap: data/beromuenster/osm_umgebung.json (aus umgebung_osm.py, © OpenStreetMap-Mitwirkende, ODbL)
  - Luftbild SWISSIMAGE (© swisstopo): die Luftbildkacheln des Spiels z/h_{i}_{j}.jpg (800 m, 2048 px, 0,39 m/px)
  - swissSURFACE3D Raster 0,5 m minus swissALTI3D 2 m (© swisstopo): data/dsm, data/alti
  - Gebäude: die Spielregionen r/*.b3z (swissBUILDINGS3D), GWR-Gebäudepunkte der Gemeinde (© BFS)
Ergebnis: ort/umgebung.json. Jedes Objekt trägt seine Herkunft (osm, luftbild, hoehenmodell) oder «genaehert».
Aufruf: cd pipeline && python3 umgebung.py"""
import os, json, math, zlib, zipfile, csv, io, collections, time
import numpy as np, tifffile
from PIL import Image, ImageDraw
from scipy import ndimage
from scipy.spatial import cKDTree
from shapely.geometry import Polygon, Point, LineString, MultiPoint
from shapely.ops import polygonize, unary_union
from shapely.strtree import STRtree
from pyproj import Transformer
from geo import wx, wz, lon_of, lat_of

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
REGS = [(-1, -7), (-1, -6), (-1, -5), (0, -7), (0, -6), (0, -5)]
NAH = 250                                    # m: nur was so nah bei einem Gebäude der Gemeinde liegt
TO84 = Transformer.from_crs(2056, 4326, always_xy=True); TO95 = Transformer.from_crs(4326, 2056, always_xy=True)
t00 = time.time()

# ------------------------------------------------------------------ Gemeinde: GWR-Gebäudepunkte
zg = zipfile.ZipFile(os.path.join(ROOT, 'data', 'gwr', 'gwr_lu.zip'))
GP = []
with zg.open('gebaeude_batiment_edificio.csv') as fh:
    for r in csv.DictReader(io.TextIOWrapper(fh, 'utf-8'), delimiter='\t'):
        if r['GGDENR'] == '1081' and r['GKODE'] and r['GSTAT'] == '1004':
            lon, lat = TO84.transform(float(r['GKODE']), float(r['GKODN'])); GP.append((wx(lon), wz(lat)))
GP = np.array(GP); gtree = cKDTree(GP)
def nah(x, z, d=NAH): return gtree.query((x, z))[0] <= d
print('Gebäudepunkte Gemeinde', len(GP))

# ------------------------------------------------------------------ Spielgebäude (Grundrisse) aus r/*.b3z
def lese_b3z(ix, iz):
    raw = zlib.decompress(open(os.path.join(ROOT, 'r', f'{ix}_{iz}.b3z'), 'rb').read()); h = np.frombuffer(raw, '<u4', 2); nC = int(h[1])
    dr = np.frombuffer(raw, '<u4', nC * 4, 8).reshape(nC, 4); U = np.frombuffer(raw, '<u2', offset=8 + nC * 16).astype(np.int64); out = []
    for c in dr:
        p = int(c[2])
        for _ in range(int(c[1])):
            nV, nT, nE, nI = (int(U[p + k]) for k in range(2, 6))
            bx = (U[p + 6] + U[p + 7] * 65536 - 100000) / 10; bz = (U[p + 8] + U[p + 9] * 65536 - 100000) / 10; by = U[p + 10] / 10
            v0 = p + 12; V = np.array([(bx + U[v0 + i * 3] / 10 + ix * 8000, by + U[v0 + i * 3 + 1] / 10, bz + U[v0 + i * 3 + 2] / 10 + iz * 8000) for i in range(nV)])
            t0 = v0 + nV * 3; T = U[t0:t0 + nT * 3].reshape(-1, 3); e0 = t0 + nT * 3; E = U[e0:e0 + nE * 2].reshape(-1, 2); p = e0 + nE * 2 + nI * 2
            out.append({'V': V, 'T': T, 'E': E})
    return out
def grundriss(b):
    V = b['V']; ls = [LineString([(V[a][0], V[a][2]), (V[c][0], V[c][2])]) for a, c in b['E'] if a != c]
    P = list(polygonize(unary_union(ls))) if ls else []
    pts = [(V[i][0], V[i][2]) for i in range(len(V))]
    H = MultiPoint(pts).convex_hull if len(pts) >= 3 else None
    if P:
        G = unary_union(P).buffer(0)
        if H is None or G.area >= .5 * H.area: return G
    return H
FP = []
for ix, iz in REGS:
    if not os.path.exists(os.path.join(ROOT, 'r', f'{ix}_{iz}.b3z')): continue
    for b in lese_b3z(ix, iz):
        if len(b['V']) < 3: continue
        g = grundriss(b)
        if g is not None and g.area > 2 and nah(g.centroid.x, g.centroid.y, NAH + 100): FP.append(g)
fp_tree = STRtree(FP); print('Grundrisse', len(FP), round(time.time() - t00), 's')
def in_haus(x, z, rand=0.0):
    for j in fp_tree.query(Point(x, z).buffer(rand + .01)):
        if FP[j].buffer(rand).contains(Point(x, z)): return True
    return False

# ------------------------------------------------------------------ Luftbild (Spielkacheln z/h_*)
HT = {}
def htile(i, j):
    k = (i, j)
    if k not in HT:
        p = os.path.join(ROOT, 'z', f'h_{i}_{j}.jpg'); HT[k] = np.asarray(Image.open(p).convert('RGB')).astype(np.int16) if os.path.exists(p) else None
    return HT[k]
PXM = 2048 / 800.0
def farbe(x, z):
    a = htile(math.floor(x / 800), math.floor(z / 800))
    if a is None: return None
    return a[min(2047, int((z - math.floor(z / 800) * 800) * PXM)), min(2047, int((x - math.floor(x / 800) * 800) * PXM))]

# ------------------------------------------------------------------ OSM
OSM = json.load(open(os.path.join(ROOT, 'data', 'beromuenster', 'osm_umgebung.json')))
def osm_poly(o):
    if o['t'] != 'w' or not o['zu'] or len(o['p']) < 4: return None
    g = Polygon(o['p']).buffer(0); return g if g.area > 1 else None
def mitte(o): return (o['p'][0], o['p'][1]) if o['t'] == 'n' else tuple(np.mean(np.array(o['p']), axis=0))

# ------------------------------------------------------------------ 1. Pools: OSM, ergänzt aus dem Luftbild (türkise Flächen ausserhalb der Häuser)
def rechteck(g):
    r = g.minimum_rotated_rectangle; c = list(r.exterior.coords)[:4]
    a = math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]); b_ = math.hypot(c[2][0] - c[1][0], c[2][1] - c[1][1])
    ang = math.atan2(c[1][1] - c[0][1], c[1][0] - c[0][0]) if a >= b_ else math.atan2(c[2][1] - c[1][1], c[2][0] - c[1][0])
    return r.centroid.x, r.centroid.y, max(a, b_), min(a, b_), ang, g.area / max(r.area, 1e-6)
def wasserfarbe(x, z, B):                                                    # mittlere Farbe im Kern der Fläche (Luftbild)
    i, j = math.floor(x / 800), math.floor(z / 800); a = htile(i, j)
    if a is None: return None
    cx, cz = int((x - i * 800) * PXM), int((z - j * 800) * PXM); r = max(2, int(B * PXM * .3))
    c = a[max(0, cz - r):cz + r + 1, max(0, cx - r):cx + r + 1].reshape(-1, 3).mean(0)
    return [int(v) for v in c]
POOLS = []
for o in OSM:
    if o['a'] != 'leisure=swimming_pool': continue
    t = o['tags']
    if t.get('location') == 'indoor' or t.get('indoor') == 'yes' or t.get('covered') == 'yes': continue
    g = osm_poly(o)
    if g is None or not nah(g.centroid.x, g.centroid.y): continue
    cx, cz, L, B, ang, fill = rechteck(g)
    rund = fill < .86 and abs(L - B) < .25 * L
    mc = wasserfarbe(cx, cz, B); f = '#%02x%02x%02x' % tuple(mc) if mc and mc[2] - mc[0] > 15 and mc[1] - mc[0] > 20 else None   # Farbe aus dem Luftbild, wenn es dort Wasser zeigt
    POOLS.append({'q': 'osm', 'id': 'w' + str(o['id']), 'x': round(cx, 2), 'z': round(cz, 2), 'l': round(L, 2), 'b': round(B, 2), 'a': round(ang, 3), 'rund': rund, 'f': f,
                  'p': [[round(x, 2), round(z, 2)] for x, z in g.simplify(.15).exterior.coords] if fill < .9 and not rund else None})
n_osm = len(POOLS)
tiles = {(math.floor(x / 800), math.floor(z / 800)) for x, z in GP}
for (i, j) in sorted(tiles):
    a = htile(i, j)
    if a is None: continue
    r, g_, b_ = a[:, :, 0], a[:, :, 1], a[:, :, 2]; mx = np.maximum(np.maximum(r, g_), b_); mn = np.minimum(np.minimum(r, g_), b_)
    m = (g_ > r + 25) & (b_ > r + 12) & (b_ >= g_ - 25) & (mx > 95) & ((mx - mn) > .22 * mx)        # türkis bis blau (auch grünliches Wasser), nicht Wiese (dort ist Blau < Rot)
    if not m.any(): continue
    m = ndimage.binary_opening(m, iterations=1); lab, n = ndimage.label(m)
    for k, sl in enumerate(ndimage.find_objects(lab), 1):
        if sl is None: continue
        ys, xs = np.nonzero(lab[sl] == k); npx = len(ys)
        if npx < 60 or npx > 1600: continue                                  # 9 bis 240 m²
        X = i * 800 + (xs + sl[1].start + .5) / PXM; Z = j * 800 + (ys + sl[0].start + .5) / PXM
        cx, cz = float(X.mean()), float(Z.mean())
        if not nah(cx, cz) or in_haus(cx, cz, .5): continue
        if any(math.hypot(p['x'] - cx, p['z'] - cz) < max(3, p['l'] / 2) for p in POOLS): continue
        g = MultiPoint(list(zip(X[::3], Z[::3]))).convex_hull.buffer(.2)
        px, pz, L, B, ang, fill = rechteck(g)
        voll = npx / PXM ** 2 / max(g.area, 1e-6)                                # Anteil der Hülle, der wirklich blau ist: Trampoline sind nur ein Ring
        if fill < .62 or voll < .62 or B < 2.0 or L / B > 4.5 or L * B > 110: continue   # kompakt, kein Auto, Bachlauf, Planenstreifen oder Sportplatz
        mc = wasserfarbe(px, pz, B)
        if mc is None or mc[1] - mc[0] < 36 or mc[2] - mc[0] < 45 or sum(mc) / 3 < 112: continue   # Wasser: deutlich grüner und blauer als rot, hell (nicht Solardach, Container, Folientunnel)
        rund = fill < .86 and abs(L - B) < .25 * L
        POOLS.append({'q': 'luftbild', 'x': round(px, 2), 'z': round(pz, 2), 'l': round(L, 2), 'b': round(B, 2), 'a': round(ang, 3), 'rund': rund, 'p': None, 'f': '#%02x%02x%02x' % tuple(mc)})
print('Pools: OSM', n_osm, '| Luftbild zusätzlich', len(POOLS) - n_osm)
n1_pools = len(POOLS)
GEPRUEFT = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'umgebung_geprueft.json')))['pools_dunkel'] if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'umgebung_geprueft.json')) else []
for (i, j) in sorted(tiles):                                                # zweiter Durchgang: dunkleres oder grünliches Wasser, dafür streng rechteckig
    a = htile(i, j)
    if a is None: continue
    r, g_, b_ = a[:, :, 0], a[:, :, 1], a[:, :, 2]; mx = np.maximum(np.maximum(r, g_), b_)
    m = (g_ > r + 12) & (b_ > r + 18) & (b_ >= g_ - 22) & (mx > 75)
    if not m.any(): continue
    m = ndimage.binary_opening(m, iterations=1); lab, n = ndimage.label(m)
    for k, sl in enumerate(ndimage.find_objects(lab), 1):
        if sl is None: continue
        ys, xs = np.nonzero(lab[sl] == k); npx = len(ys)
        if npx < 80 or npx > 600: continue                                   # 12 bis 90 m²
        X = i * 800 + (xs + sl[1].start + .5) / PXM; Z = j * 800 + (ys + sl[0].start + .5) / PXM
        cx, cz = float(X.mean()), float(Z.mean())
        if not nah(cx, cz) or in_haus(cx, cz, .8): continue
        if any(math.hypot(p['x'] - cx, p['z'] - cz) < max(3, p['l'] / 2 + 1) for p in POOLS): continue
        g = MultiPoint(list(zip(X[::2], Z[::2]))).convex_hull.buffer(.2)
        px, pz, L, B, ang, fill = rechteck(g); voll = npx / PXM ** 2 / max(g.area, 1e-6)
        if fill < .8 or voll < .75 or B < 2.4 or L / B > 3.2: continue
        mc = wasserfarbe(px, pz, B)
        if mc is None or mc[2] - mc[0] < 25 or mc[1] - mc[0] < 15 or sum(mc) / 3 < 80 or sum(mc) / 3 >= 112 and mc[1] - mc[0] >= 36 and mc[2] - mc[0] >= 45: continue
        if not any(math.hypot(px - gx_, pz - gz_) < 2.5 for gx_, gz_ in GEPRUEFT): continue   # dunkles Wasser ist von Planen, Solardächern, Folientunneln kaum zu trennen: nur im Luftbild geprüfte Treffer
        POOLS.append({'q': 'luftbild', 'dunkel': True, 'geprueft': True, 'x': round(px, 2), 'z': round(pz, 2), 'l': round(L, 2), 'b': round(B, 2), 'a': round(ang, 3), 'rund': False, 'p': None, 'f': '#%02x%02x%02x' % tuple(mc)})
print('Pools: zweiter Durchgang (dunkles Wasser)', len(POOLS) - n1_pools)

# ------------------------------------------------------------------ Bäume der Spielregionen (r/*.trz aus trees.py) für Kronenbreite und Kronenfarbe
BAEUME = []
for ix, iz in REGS:
    fp_ = os.path.join(ROOT, 'r', f'{ix}_{iz}.trz')
    if not os.path.exists(fp_): continue
    raw = zlib.decompress(open(fp_, 'rb').read()); hd = np.frombuffer(raw, '<u4', 2); nC = int(hd[1]); dr_ = np.frombuffer(raw, '<u4', nC * 4, 8).reshape(nC, 4); U = np.frombuffer(raw, '<u2', offset=8 + nC * 16)
    for c in dr_:
        ci, cj, n_, off = int(c[0]) & 255, int(c[0]) >> 8, int(c[1]), int(c[2])
        for k in range(n_):
            q = off + k * 3; x = ix * 8000 + ci * 400 + U[q] / 4; z = iz * 8000 + cj * 400 + U[q + 1] / 4
            if gtree.query((x, z))[0] > NAH + 150: continue
            BAEUME.append((f'{ix}_{iz}', q // 3, x, z, (int(U[q + 2]) & 255) / 4, (int(U[q + 2]) >> 8 & 63) / 4))
BE, BN = TO95.transform(lon_of(np.array([b[2] for b in BAEUME])), lat_of(np.array([b[3] for b in BAEUME]))) if BAEUME else (np.array([]), np.array([]))
KRONE = {}                                                                     # (Region, Nummer) -> gemessener Kronenradius (m)
print('Bäume in der Gemeinde', len(BAEUME))

# ------------------------------------------------------------------ 2. Gebüsch und Hecken: Vegetation 0,7 bis 3,5 m im Höhenmodell, grün im Luftbild, nicht bei Bäumen und Häusern
need = set()
for x, z in GP:
    E, N = TO95.transform(lon_of(x), lat_of(z))
    for de in (-1, 0, 1):
        for dn in (-1, 0, 1): need.add((int((E + de * 250) // 1000), int((N + dn * 250) // 1000)))
BUSCH = []; n_hecke = 0; komp = 0
for (e, n) in sorted(need):
    dp, ap = os.path.join(ROOT, 'data', 'dsm', f'{e}-{n}.tif'), os.path.join(ROOT, 'data', 'alti', f'{e}-{n}.tif')
    if not (os.path.exists(dp) and os.path.exists(ap)): continue
    dsm = tifffile.imread(dp).astype(np.float32); dtm = tifffile.imread(ap).astype(np.float32)
    if dsm.shape != (2000, 2000) or dtm.shape != (500, 500): continue
    dtm[dtm < -500] = np.nan; dtm = ndimage.zoom(np.pad(dtm, 1, mode='edge'), 4, order=1)[2:-6, 2:-6]
    nd = dsm - dtm; nd[(dsm < -500) | ~np.isfinite(nd)] = 0
    n1 = nd.reshape(1000, 2, 1000, 2).max(axis=(1, 3))                      # 1-m-Raster, Zeile 0 = Norden
    # Häuser ausmaskieren (Grundrisse + 1,5 m)
    img = Image.new('L', (1000, 1000), 0); dr = ImageDraw.Draw(img)
    lo0, la0 = TO84.transform(e * 1000 - 50, n * 1000 - 50); lo1, la1 = TO84.transform(e * 1000 + 1050, n * 1000 + 1050)
    from shapely.geometry import box as _box
    kach = _box(wx(lo0), wz(la1), wx(lo1), wz(la0))
    for j_ in fp_tree.query(kach):
        g = FP[j_]
        for gg in getattr(g, 'geoms', [g]):
            xs_, zs_ = np.array(gg.exterior.coords).T; E_, N_ = TO95.transform(lon_of(xs_), lat_of(zs_))
            dr.polygon(list(zip(E_ - e * 1000, n * 1000 + 1000 - N_)), fill=255)
    haus = ndimage.maximum_filter(np.asarray(img), 4) > 0
    sel = np.nonzero((BE >= e * 1000) & (BE < e * 1000 + 1000) & (BN >= n * 1000) & (BN < n * 1000 + 1000))[0]
    for q in sel:                                                              # Kronenradius: in 8 Richtungen bis die Höhe unter 35 % der Baumhöhe fällt (Median)
        bx_, by_ = int(BE[q] - e * 1000), int(n * 1000 + 1000 - BN[q]); hb = BAEUME[q][4]; gr_ = max(1.5, .35 * hb); rs = []
        for dx_, dy_ in ((1, 0), (-1, 0), (0, 1), (0, -1), (.707, .707), (-.707, .707), (.707, -.707), (-.707, -.707)):
            rr_ = 10
            for t_ in range(1, 11):
                xx_, yy_ = int(round(bx_ + dx_ * t_)), int(round(by_ + dy_ * t_))
                if not (0 <= xx_ < 1000 and 0 <= yy_ < 1000) or n1[yy_, xx_] < gr_: rr_ = t_ - .5; break
            rs.append(rr_)
        KRONE[(BAEUME[q][0], BAEUME[q][1])] = float(np.clip(np.median(rs), .8, 9.0))
    baum = ndimage.maximum_filter(n1, 7) >= 4.0                             # Kronenrand der Bäume (die zeichnet trees.py)
    low = (n1 >= .7) & (n1 < 3.5) & ~haus & ~baum
    low = ndimage.binary_opening(low, structure=np.ones((2, 2)))
    if not low.any(): continue
    ys, xs = np.nonzero(low); E_ = e * 1000 + xs + .5; N_ = n * 1000 + 1000 - ys - .5
    lon, lat = TO84.transform(E_, N_); X = wx(np.asarray(lon)); Z = wz(np.asarray(lat))
    ok = gtree.query(np.c_[X, Z])[0] <= NAH
    gruen = np.zeros(len(ys), bool)
    for q in np.nonzero(ok)[0]:
        c = farbe(X[q], Z[q])
        if c is None: continue
        r_, g2, b2 = int(c[0]), int(c[1]), int(c[2])
        gruen[q] = g2 >= r_ * 1.02 and g2 >= b2 - 4 and g2 > 40                     # grün (auch im Schatten), nicht graue Mauerkrone oder Zaun
    keep = np.zeros_like(low); keep[ys[ok & gruen], xs[ok & gruen]] = True
    lab, nk = ndimage.label(keep); komp += nk
    for k, sl in enumerate(ndimage.find_objects(lab), 1):
        if sl is None: continue
        yy, xx = np.nonzero(lab[sl] == k); npx = len(yy)
        if npx < 3: continue
        yy = yy + sl[0].start; xx = xx + sl[1].start
        hh = n1[yy, xx]; dy, dx = yy - yy.mean(), xx - xx.mean(); cov = np.cov(np.vstack([dx, dy])) if npx > 2 else np.eye(2)
        ev = np.sort(np.linalg.eigvalsh(cov))[::-1]; lang = math.sqrt(max(ev[0], 1e-6)) * 3.4; breit = npx / max(lang, 1)
        hecke = lang >= 5 and breit <= 3.2
        if hecke: n_hecke += 1
        # Sträucher auf einem 2-m-Raster, mindestens einer je Fleck; Höhe = örtliches Maximum
        sel = (yy % 2 == 0) & (xx % 2 == 0)
        if not sel.any(): sel = np.zeros(npx, bool); sel[int(np.argmax(hh))] = True
        for q in np.nonzero(sel)[0]:
            y0, x0 = yy[q], xx[q]; h = float(n1[max(0, y0 - 1):y0 + 2, max(0, x0 - 1):x0 + 2].max())
            En, Nn = e * 1000 + x0 + .5, n * 1000 + 1000 - y0 - .5; lo, la = TO84.transform(En, Nn)
            BUSCH.append((round(wx(lo), 1), round(wz(la), 1), round(h, 1), 1 if hecke else 0))
print('Kronenbreiten gemessen', len(KRONE))
print('Gebüsch: Kacheln', len(need), '| Flecken', komp, '| Hecken', n_hecke, '| Sträucher', len(BUSCH), round(time.time() - t00), 's')

# OSM-Hecken (Linien), wo das Höhenmodell keine zeigt (z. B. frisch geschnitten unter 0,7 m)
btree = cKDTree(np.array([(b[0], b[1]) for b in BUSCH])) if BUSCH else None
n_osmh = 0
for o in OSM:
    if o['a'] != 'barrier=hedge' or o['t'] != 'w': continue
    ls = LineString(o['p']) if not o['zu'] else Polygon(o['p']).exterior
    if not nah(ls.centroid.x, ls.centroid.y) or ls.length < 2: continue
    for s in np.arange(0, ls.length, 1.6):
        p = ls.interpolate(s)
        if btree is not None and btree.query((p.x, p.y))[0] < 1.6: continue
        if in_haus(p.x, p.y, .3): continue
        BUSCH.append((round(p.x, 1), round(p.y, 1), 1.3, 2)); n_osmh += 1
print('Hecken aus OSM ergänzt:', n_osmh, 'Sträucher')

# ------------------------------------------------------------------ 2b. Blumen und Beete: farbige Flecken (rot, rosa, orange, gelb, violett) mitten im Grün der Gärten (Luftbild)
BLUMEN = []
def hausmaske(i, j):                                                           # Häuser (Grundrisse + 0,8 m) im Pixelraster einer Luftbildkachel
    img = Image.new('L', (2048, 2048), 0); dr = ImageDraw.Draw(img)
    from shapely.geometry import box as _box
    for q in fp_tree.query(_box(i * 800 - 5, j * 800 - 5, i * 800 + 805, j * 800 + 805)):
        for gg in getattr(FP[q], 'geoms', [FP[q]]):
            dr.polygon([((x - i * 800) * PXM, (z - j * 800) * PXM) for x, z in gg.exterior.coords], fill=255)
    return ndimage.maximum_filter(np.asarray(img), 5) > 0
for (i, j) in sorted(tiles):
    a = htile(i, j)
    if a is None: continue
    r, g_, b_ = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    gruen = (g_ > r + 4) & (g_ >= b_) & (g_ > 60)
    umfeld = ndimage.uniform_filter(gruen.astype(np.float32), 9) >= .55         # rundum Rasen oder Beet (3,5 m)
    bunt = (((r > 150) & (r > g_ + 55) & (r > b_ + 25)) | ((r > 175) & (g_ > 150) & (b_ < 95) & (r - b_ > 95)) | ((b_ > 125) & (r > 115) & (g_ < r - 25) & (g_ < b_ - 15))) & umfeld
    if not bunt.any(): continue
    bunt &= ~hausmaske(i, j)
    lab, nb_ = ndimage.label(bunt)
    for k, sl in enumerate(ndimage.find_objects(lab), 1):
        if sl is None: continue
        ys, xs = np.nonzero(lab[sl] == k); npx = len(ys)
        if npx < 2 or npx > 45: continue                                      # 0,3 bis 7 m²: Beet oder Strauchrose, kein Sonnenschirm oder Trampolin
        X = i * 800 + (xs + sl[1].start + .5) / PXM; Z = j * 800 + (ys + sl[0].start + .5) / PXM; cx, cz = float(X.mean()), float(Z.mean())
        if gtree.query((cx, cz))[0] > 60: continue                              # nur Gärten bei Häusern
        c = a[ys + sl[0].start, xs + sl[1].start].mean(0).astype(int)
        BLUMEN.append([round(cx, 1), round(cz, 1), round(max(.35, math.sqrt(npx / PXM ** 2 / math.pi)), 2), '#%02x%02x%02x' % tuple(c)])
print('Blumen/Beete aus dem Luftbild', len(BLUMEN))

# ------------------------------------------------------------------ 2c. Gärten im Luftbild SWISSIMAGE 10 cm: Trampoline, Sonnenschirme (darunter Tisch und Stühle), Blumenbeete
# Kacheln der Ortsteile mit mindestens 40 Gebäuden; je Kachel wird das Ergebnis gespeichert (data/beromuenster/si10/), das Bild danach gelöscht (wenig Platz)
import urllib.request, tempfile
SI = os.path.join(ROOT, 'data', 'swissimage10'); SIC = os.path.join(ROOT, 'data', 'beromuenster', 'si10'); os.makedirs(SI, exist_ok=True); os.makedirs(SIC, exist_ok=True)
zk = collections.Counter()
with zg.open('eingang_entree_entrata.csv') as fh:
    PLZN = {r['EGID']: r['DPLZNAME'] for r in csv.DictReader(io.TextIOWrapper(fh, 'utf-8'), delimiter='\t')}
with zg.open('gebaeude_batiment_edificio.csv') as fh:
    for r in csv.DictReader(io.TextIOWrapper(fh, 'utf-8'), delimiter='\t'):
        if r['GGDENR'] == '1081' and r['GKODE'] and PLZN.get(r['EGID']) in ('Beromünster', 'Gunzwil', 'Neudorf', 'Schwarzenbach LU'): zk[(int(float(r['GKODE']) // 1000), int(float(r['GKODN']) // 1000))] += 1
SI_KACHELN = sorted(k for k, v in zk.items() if v >= 40)
TRAMP, SCHIRM, BLUMEN10 = [], [], []
def si_auswerten(e, n):
    cp = os.path.join(SIC, f'{e}-{n}.json')
    if os.path.exists(cp): return json.load(open(cp))
    f = os.path.join(SI, f'swissimage-dop10_2024_{e}-{n}_0.1_2056.tif')
    if not os.path.exists(f):
        url = f'https://data.geo.admin.ch/ch.swisstopo.swissimage-dop10/swissimage-dop10_2024_{e}-{n}/swissimage-dop10_2024_{e}-{n}_0.1_2056.tif'
        for versuch in range(3):
            try: urllib.request.urlretrieve(url, f + '.tmp'); os.replace(f + '.tmp', f); break
            except Exception as ex: print('SWISSIMAGE', e, n, 'Versuch', versuch + 1, str(ex)[:60]); time.sleep(3 * (versuch + 1))
        else: return None
    a = tifffile.imread(f)[..., :3]; a = a.reshape(5000, 2, 5000, 2, 3).mean(axis=(1, 3)).astype(np.int16)   # 0,2 m
    r, g_, b_ = a[:, :, 0], a[:, :, 1], a[:, :, 2]; br = (r + g_ + b_) / 3; mx = np.maximum(np.maximum(r, g_), b_); mn = np.minimum(np.minimum(r, g_), b_)
    img = Image.new('L', (5000, 5000), 0); dr = ImageDraw.Draw(img)                 # Häuser im 0,2-m-Raster
    lo0, la0 = TO84.transform(e * 1000 - 20, n * 1000 - 20); lo1, la1 = TO84.transform(e * 1000 + 1020, n * 1000 + 1020)
    from shapely.geometry import box as _box
    for q in fp_tree.query(_box(wx(lo0), wz(la1), wx(lo1), wz(la0))):
        for gg in getattr(FP[q], 'geoms', [FP[q]]):
            xs_, zs_ = np.array(gg.exterior.coords).T; E_, N_ = TO95.transform(lon_of(xs_), lat_of(zs_)); dr.polygon(list(zip((E_ - e * 1000) * 5, (n * 1000 + 1000 - N_) * 5)), fill=255)
    haus = ndimage.maximum_filter(np.asarray(img), 3) > 0
    gruen = (g_ > r + 4) & (g_ >= b_) & (g_ > 50); umf = ndimage.uniform_filter(gruen.astype(np.float32), 15)
    def zu_spiel(py, px):
        E_, N_ = e * 1000 + (px + .5) * .2, n * 1000 + 1000 - (py + .5) * .2; lo, la = TO84.transform(E_, N_); return round(wx(lo), 2), round(wz(la), 2)
    out = {'tramp': [], 'schirm': [], 'blumen': []}
    def runde(mask, amin, amax, circ):
        lab, _ = ndimage.label(mask); res = []
        for k, sl in enumerate(ndimage.find_objects(lab), 1):
            if sl is None: continue
            hh, ww = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
            if not (amin <= hh * ww * .8 and hh * ww <= amax * 1.6) or max(hh, ww) > 1.3 * min(hh, ww): continue
            ys, xs = np.nonzero(lab[sl] == k); npx = len(ys)
            fr_ = npx / (math.pi * (max(hh, ww) / 2) ** 2)
            if npx < amin or npx > amax or fr_ < circ or fr_ > 1.1: continue       # rund: Kreis oder Achteck (Quadrate füllen den Umkreis zu mehr als 100 %)
            res.append((ys.mean() + sl[0].start, xs.mean() + sl[1].start, max(hh, ww) / 2 * .2))
        return res
    # Trampolin: dunkle, kreisrunde Matte (2,4-4,6 m) mitten im Rasen, nicht im Haus
    umf41 = ndimage.uniform_filter(gruen.astype(np.float32), 41)
    polster = (b_ > r + 30) & (b_ >= g_ - 15) & ((mx - mn) > 30)                  # blau-türkises Randpolster
    yy_, xx_ = np.mgrid[-14:15, -14:15]; dd_ = np.hypot(yy_, xx_)
    for py, px, rad in runde((br < 100) & ((mx - mn) < 35) & ~haus, 110, 420, .8):
        iy, ix = int(py), int(px); R_ = rad / .2
        if iy < 14 or ix < 14 or iy > 4985 or ix > 4985: continue
        ring = (dd_ > R_ + .2) & (dd_ < R_ + 2.3)
        if not ring.any() or polster[iy - 14:iy + 15, ix - 14:ix + 15][ring].mean() < .3: continue
        out['tramp'].append([*zu_spiel(py, px), round(rad, 2)])
    # Sonnenschirm: helle oder kräftig farbige runde Fläche 1,8-3,6 m, nicht auf dem Dach, höchstens 25 m vom Haus
    schirm = (((br > 195) & ((mx - mn) < 40)) | ((mx - mn) > 110) & (br > 90)) & ~haus
    dist = ndimage.distance_transform_edt(~haus)
    grau = ((mx - mn) < 22) & (br > 80) & (br < 200); grau15 = ndimage.uniform_filter(grau.astype(np.float32), 25)
    for py, px, rad in runde(schirm, 60, 260, .8):
        if dist[int(py), int(px)] > 125 or umf41[int(py), int(px)] < .35 or grau15[int(py), int(px)] > .4: continue
        c = a[int(py) - 1:int(py) + 2, int(px) - 1:int(px) + 2].reshape(-1, 3).mean(0).astype(int)
        out['schirm'].append([*zu_spiel(py, px), round(rad, 2), '#%02x%02x%02x' % tuple(np.clip(c, 0, 255))])
    # Blumen: kräftig rot, rosa, orange, gelb oder violett mitten im Grün (Rasen, Beet), 0,1-6 m²
    rot = (r > 150) & (r > g_ + 50) & (r > b_ + 20)                                 # rot/rosa: oft Spielzeug, Rutschen, Fahrzeuge -> nur mit Laub dazwischen (unten)
    bunt = (((r > 170) & (g_ > 140) & (b_ < 100) & (r - b_ > 85)) | ((b_ > 120) & (r > 110) & (g_ < r - 20) & (g_ < b_ - 10) & (b_ >= r - 5))) & ~haus & (umf > .45)   # gelbe und violette Blüten (violett: Blau mindestens wie Rot, nicht Rosa); rote/rosa Flecken sind im Luftbild meist Gegenstände (geprüft) und fallen weg
    lab, _ = ndimage.label(bunt)
    for k, sl in enumerate(ndimage.find_objects(lab), 1):
        if sl is None: continue
        ys, xs = np.nonzero(lab[sl] == k); npx = len(ys)
        if npx < 3 or npx > 150: continue
        cc = a[ys + sl[0].start, xs + sl[1].start]; bb = gruen[sl]
        hh, ww = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        if cc.std(0).mean() < 14 or (npx > 12 and bb.mean() < .15) or max(hh, ww) > 2.5 * min(hh, ww): continue   # einfarbig glatt (Spielzeug, Auto, Plane), ohne Laub, länglich (Rutsche, Schlauch)
        if rot[ys + sl[0].start, xs + sl[1].start].mean() > .5 and bb.mean() < .4: continue   # rote Flecken nur, wenn viel Laub dazwischen ist (Rosen, Blutbuche-Hecke), nicht Gegenstände
        py, px = ys.mean() + sl[0].start, xs.mean() + sl[1].start; c = cc.mean(0).astype(int)
        out['blumen'].append([*zu_spiel(py, px), round(max(.25, math.sqrt(npx * .04 / math.pi)), 2), '#%02x%02x%02x' % tuple(np.clip(c, 0, 255))])
    json.dump(out, open(cp, 'w'))
    if not os.environ.get('SI_BEHALTEN'): os.remove(f)
    return out
for (e, n) in SI_KACHELN:
    o_ = si_auswerten(e, n)
    if not o_: continue
    TRAMP += [t for t in o_['tramp'] if nah(t[0], t[1])]; SCHIRM += [t for t in o_['schirm'] if nah(t[0], t[1])]; BLUMEN10 += [t for t in o_['blumen'] if nah(t[0], t[1], 80)]
_tv = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'trampoline_geprueft.json')   # von Auge bestätigte Trampoline (trampolin_kacheln.py, trampolin_uebernehmen.py)
if os.path.exists(_tv):
    _TV = json.load(open(_tv))['trampoline']; TRAMP = [t for t in TRAMP if all(math.hypot(t[0] - v[0], t[1] - v[1]) > 3 for v in _TV)] + [v[:4] for v in _TV]
print('SWISSIMAGE 10 cm: Kacheln', len(SI_KACHELN), '| Trampoline', len(TRAMP), '| Sonnenschirme', len(SCHIRM), '| Blumenflecken', len(BLUMEN10), round(time.time() - t00), 's')

# ------------------------------------------------------------------ 3. Spielplätze (OSM); Geräte nach Grösse genähert, OSM nennt in der Gemeinde keine einzelnen Geräte
def boden(g):                                                                  # Untergrund eines Spielplatzes im Luftbild: Sand, Belag (grau), Wiese
    c = g.centroid; i, j = math.floor(c.x / 800), math.floor(c.y / 800); a = htile(i, j)
    if a is None: return None
    x0, z0, x1, z1 = g.bounds; px0, pz0 = max(0, int((x0 - i * 800) * PXM)), max(0, int((z0 - j * 800) * PXM)); px1, pz1 = min(2048, int((x1 - i * 800) * PXM) + 1), min(2048, int((z1 - j * 800) * PXM) + 1)
    if px1 - px0 < 3 or pz1 - pz0 < 3: return None
    img = Image.new('L', (px1 - px0, pz1 - pz0), 0); ImageDraw.Draw(img).polygon([((x - i * 800) * PXM - px0, (z - j * 800) * PXM - pz0) for x, z in g.exterior.coords], fill=255); m = np.asarray(img) > 0
    sub = a[pz0:pz1, px0:px1]; r, g_, b_ = sub[:, :, 0], sub[:, :, 1], sub[:, :, 2]; br = (r + g_ + b_) / 3; mx = np.maximum(np.maximum(r, g_), b_); mn = np.minimum(np.minimum(r, g_), b_)
    sand = (r > 135) & (r >= g_) & (g_ > b_ + 12) & (r - b_ > 30) & (br > 130) & m
    grau = ((mx - mn) < 24) & (br > 70) & (br < 190) & m; gruen = (g_ > r + 3) & (g_ >= b_) & m; n = max(1, m.sum())
    lab, _ = ndimage.label(ndimage.binary_closing(sand, iterations=1)); sp = []
    for k, sl in enumerate(ndimage.find_objects(lab), 1):
        if sl is None: continue
        ys, xs = np.nonzero(lab[sl] == k)
        if len(ys) < 26: continue
        X = i * 800 + (xs + sl[1].start + px0 + .5) / PXM; Z = j * 800 + (ys + sl[0].start + pz0 + .5) / PXM
        sp.append(MultiPoint(list(zip(X, Z))).convex_hull.buffer(.3))
    sp.sort(key=lambda q: -q.area)
    def ist_grau(x, z):
        px, pz = int((x - i * 800) * PXM) - px0, int((z - j * 800) * PXM) - pz0
        return 0 <= px < grau.shape[1] and 0 <= pz < grau.shape[0] and bool(ndimage.uniform_filter(grau.astype(np.float32), 5)[pz, px] > .5)
    return {'sand': sp, 'sand_a': float(sand.sum() / n), 'grau': float(grau.sum() / n), 'gruen': float(gruen.sum() / n), 'ist_grau': ist_grau}
GERAET = [('sandkasten', 0, 2.4), ('schaukel', 80, 3.8), ('rutsche', 150, 3.4), ('federtier', 120, 1.3), ('klettergeruest', 300, 3.4), ('wippe', 500, 2.8), ('karussell', 800, 2.2)]
GEPRUEFT_ALL = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'umgebung_geprueft.json')))
SPIEL = []; GERAET_R = [(n_, r_) for n_, _, r_ in GERAET]
for o in OSM:
    if o['a'] != 'leisure=playground': continue
    g = osm_poly(o) if o['t'] == 'w' else Point(o['p']).buffer(7)
    if g is None or not nah(g.centroid.x, g.centroid.y): continue
    cx, cz, L, B, ang, fill = rechteck(g); A = g.area
    innen = g.buffer(-1.5)
    if innen.is_empty or innen.area < 10: innen = g
    bo = boden(g); plaetze = []; sandpl = []; mark = []
    if bo:                                                                    # Sandflächen aus dem Luftbild: dort stehen die Geräte
        for k, sp in enumerate(bo['sand'][:3]):
            name = ('schaukel' if sp.area >= 18 else 'sandkasten') if k == 0 else ('klettergeruest' if sp.area >= 12 else 'sandkasten') if k == 1 else 'rutsche'
            c_ = sp.centroid; _, _, _, _, a_, _ = rechteck(sp); plaetze.append([name, round(c_.x, 2), round(c_.y, 2), round(a_, 3), dict(GERAET_R)[name]])
            sandpl.append([[round(x, 1), round(z, 1)] for x, z in sp.simplify(.25).exterior.coords])
        if bo['grau'] >= .5:                                                  # Pausenplatz mit Belag: Hüpfspiel aufgemalt
            for s_ in range(60):
                u = ((s_ * 0.618034) % 1) - .5; v = ((s_ * 0.754877) % 1) - .5
                x = cx + math.cos(ang) * u * L * .8 - math.sin(ang) * v * B * .8; z = cz + math.sin(ang) * u * L * .8 + math.cos(ang) * v * B * .8
                if innen.buffer(-2).contains(Point(x, z)) and bo['ist_grau'](x, z): mark.append([round(x, 2), round(z, 2), round(ang, 3)]); break
    A_eff = A * (1 - (bo['grau'] if bo else 0))
    gk = f'{round(cx)}_{round(cz)}'; GEPR_SP = GEPRUEFT_ALL.get('spielgeraete', {})
    if gk in GEPR_SP:                                                         # im 10-cm-Luftbild gesichtet: diese Geräte an dieser Lage, keine genäherten dazu
        plaetze = [[t_, round(cx + (u - 220) / 10, 2), round(cz + (v - 220) / 10, 2), round(math.radians(w_) if w_ is not None else ang, 3), 0] for t_, u, v, w_ in GEPR_SP[gk] if not t_.startswith('markierung')]
        mark = [[round(cx + (u - 220) / 10, 2), round(cz + (v - 220) / 10, 2), round(math.radians(w_ or 0), 3), 1 if t_ == 'markierung_bunt' else 0] for t_, u, v, w_ in GEPR_SP[gk] if t_.startswith('markierung')]   # nur gesichtete Markierungen
        A_eff = -1
    for name, amin, rad in GERAET:
        if A_eff < amin or any(p[0] == name for p in plaetze): continue
        best = None
        for s in range(90):                                                   # Raster-Suche, deterministisch
            u = ((s * 0.618034) % 1) - .5; v = ((s * 0.754877) % 1) - .5
            x = cx + math.cos(ang) * u * L * .9 - math.sin(ang) * v * B * .9; z = cz + math.sin(ang) * u * L * .9 + math.cos(ang) * v * B * .9
            if not innen.buffer(-min(rad * .5, 2)).contains(Point(x, z)) and not (A < 120 and innen.contains(Point(x, z))): continue
            if in_haus(x, z, rad * .6) or (bo and bo['ist_grau'](x, z)): continue
            dmin = min([math.hypot(x - p[1], z - p[2]) - rad - p[4] for p in plaetze] or [99])
            if dmin < .6: continue
            sc = dmin if dmin < 99 else 0
            if best is None or sc > best[0]: best = (sc, x, z)
            if not plaetze and best: break
        if best: plaetze.append([name, round(best[1], 2), round(best[2], 2), round(ang, 3), rad])
    SPIEL.append({'q': 'osm', 'id': o['t'] + str(o['id']), 'name': o['tags'].get('name'), 'x': round(cx, 1), 'z': round(cz, 1), 'flaeche': round(A),
                  'p': [[round(x, 1), round(z, 1)] for x, z in g.simplify(.3).exterior.coords], 'geraete': [p[:4] for p in plaetze], 'geraete_q': 'luftbild10' if A_eff == -1 else 'genaehert',
                  'sand': sandpl, 'markierung': mark, 'boden': {k: round(v, 2) for k, v in (bo or {}).items() if k in ('sand_a', 'grau', 'gruen')}})
for sp in GEPRUEFT_ALL.get('spielplaetze_ohne_osm', []):                          # im 10-cm-Luftbild gesehene Spielplätze ohne OSM-Eintrag (Schulen, Kindergärten)
    SPIEL.append({'q': 'luftbild10', 'id': 'ohne_osm_' + str(len(SPIEL)), 'name': sp['name'], 'x': sp['x'], 'z': sp['z'], 'geraete': [[t, x, z, round(math.radians(w), 3), 0] for t, x, z, w in sp['geraete']], 'geraete_q': 'luftbild10'})
print('Spielplätze', len(SPIEL), '| Geräte', sum(len(s['geraete']) for s in SPIEL))

# ------------------------------------------------------------------ 4. Bänke und Picknicktische (OSM), ohne Doppel zu den Kleinobjekten (o/*.json)
alt = []
for ix, iz in REGS:
    p = os.path.join(ROOT, 'o', f'{ix}_{iz}.json')
    if os.path.exists(p): alt += [(q['x'], q['z']) for q in json.load(open(p))['o'] if q.get('t') == 'bank']
BANK = []
for o in OSM:
    if o['t'] != 'n' or o['a'] not in ('amenity=bench', 'amenity=picnic_table'): continue
    x, z = o['p']
    if not nah(x, z) or in_haus(x, z, .4) or any(math.hypot(x - a, z - b) < 2 for a, b in alt): continue
    BANK.append([round(x, 2), round(z, 2), 1 if o['a'] == 'amenity=picnic_table' else 0])
print('Bänke/Tische', len(BANK))

# ------------------------------------------------------------------ 5. Obstgärten (OSM): Bäume darin zeichnet das Spiel als Obstbäume
OBST = []
for o in OSM:
    if o['a'] != 'landuse=orchard': continue
    g = osm_poly(o)
    if g is None or not nah(g.centroid.x, g.centroid.y, NAH + 300): continue
    OBST.append([[round(x, 1), round(z, 1)] for x, z in g.simplify(.5).exterior.coords])
print('Obstgärten', len(OBST))

# ------------------------------------------------------------------ 6. Baumfarben: Kronenfarbe jedes Baums im Luftbild (Bäume selbst: trees.py, aus swissSURFACE3D)
# Je Region: base64 von Einträgen zu 5 Byte (Baum-Nummer in r/{ix}_{iz}.trz als u24, Farbfaktor r,g,b je 5 Bit als u16). Faktor = Kronenfarbe / mittlere Kronenfarbe der Gemeinde.
import base64
BAUMF = {}; roh = []
for (rk, idx, x, z, h, r) in BAEUME:
    i, j = math.floor(x / 800), math.floor(z / 800); a = htile(i, j); m = None
    if a is not None:
        px, pz = int((x - i * 800) * PXM), int((z - j * 800) * PXM); rr = max(1, int(KRONE.get((rk, idx), r) * .45 * PXM))
        if px - rr >= 0 and pz - rr >= 0 and px + rr < 2048 and pz + rr < 2048: m = a[pz - rr:pz + rr + 1, px - rr:px + rr + 1].reshape(-1, 3).mean(0)
    if m is not None or (rk, idx) in KRONE: roh.append((rk, idx, m))
if roh:
    ref = np.median(np.array([m for _, _, m in roh if m is not None]), axis=0); print('Baumfarben/Kronen: Bäume', len(roh), '| mittlere Kronenfarbe', ref.astype(int))
    per = collections.defaultdict(bytearray)
    for rk, idx, m in roh:
        if m is None: v = 13 | 13 << 5 | 13 << 10                                # Farbe unbekannt: neutral (Faktor 1)
        else:
            f = np.clip(m / np.maximum(ref, 1), .55, 1.6); qv = np.round((f - .55) / 1.05 * 31).astype(int); v = int(qv[0]) | int(qv[1]) << 5 | int(qv[2]) << 10
        kr = min(255, int(round(KRONE.get((rk, idx), 0) * 4)))                  # 0 = Krone nicht gemessen
        per[rk] += bytes([idx & 255, idx >> 8 & 255, idx >> 16 & 255, v & 255, v >> 8, kr])
    BAUMF = {k: base64.b64encode(bytes(v)).decode() for k, v in per.items()}

out = {'v': 1, 'gemeinde': 'Beromünster LU (BFS 1081)',
       'quellen': 'OpenStreetMap © OpenStreetMap-Mitwirkende (ODbL); Luftbild SWISSIMAGE, swissSURFACE3D, swissALTI3D, swissBUILDINGS3D © swisstopo; GWR © BFS. Herkunft und Regeln: ort/QUELLEN.md',
       'felder': {'pools': 'q (osm|luftbild), x, z, l, b (m), a (Winkel der Längsseite), rund, p (Umriss, wenn nicht rechteckig)',
                  'busch': '[x, z, Höhe m, Art (0 Strauch, 1 Hecke aus dem Höhenmodell, 2 Hecke aus OSM)]',
                  'spielplaetze': 'q, Umriss p, geraete [Name, x, z, Winkel] (Art genähert; auf Sandflächen aus dem Luftbild gestellt), sand [Umrisse aus dem Luftbild], markierung [x, z, Winkel] (Hüpfspiel auf Belag), boden (Anteile Sand/Belag/Wiese)', 'baenke': '[x, z, 0 Bank | 1 Picknicktisch]', 'blumen': '[x, z, Radius m, Farbe aus dem Luftbild]', 'obst': 'Umrisse der Obstgärten', 'baumfarbe': 'je Region base64: 6 Byte je Baum (Nummer in der .trz als u24, Farbfaktor r,g,b je 5 Bit: 0,55 + q/31 * 1,05, gemessener Kronenradius in 0,25 m, 0 = nicht gemessen)'},
       'pools': POOLS, 'busch': BUSCH, 'blumen': BLUMEN + BLUMEN10, 'trampoline': TRAMP, 'schirme': SCHIRM, 'spielplaetze': SPIEL, 'baenke': BANK, 'obst': OBST, 'baumfarbe': BAUMF}
json.dump(out, open(os.path.join(ROOT, 'ort', 'umgebung.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print('geschrieben: ort/umgebung.json', os.path.getsize(os.path.join(ROOT, 'ort', 'umgebung.json')) // 1000, 'KB', round(time.time() - t00), 's')
