#!/usr/bin/env python3
"""swissBUILDINGS3D: ältere Jahrgänge dort ergänzen, wo der neueste nur einen Teil der Kachel enthält.

Je Kachel (1:25 000-Blatt, Viertel) veröffentlicht swisstopo mehrere Jahrgänge. b3d_list.py nimmt nur den neuesten, der aber
oft nur den neu beflogenen Streifen enthält (etwa 1184-41: 27 von 2682 GWR-Gebäuden mit Dach). Hier:
  1. kandidaten: Kacheln mit mindestens 50 GWR-Gebäuden, von denen weniger als 80 % ein Dach haben, und mehreren Jahrgängen.
  2. laden: die älteren Jahrgänge (CityGML, sonst FileGDB) nach ../data/b3d/jahre/{kachel}@{jahr}.pkl.
  3. mischen: vom neuesten zum ältesten; ein älteres Gebäude kommt dazu, wenn es kein neueres Gebäude überdeckt (mehr als 10 %
     seiner Fläche) und entweder seine EGID im GWR steht und im Neueren fehlt, oder es ausserhalb des neu beflogenen Gebiets
     liegt (Umkreis 40 m um die neueren Gebäude). So kommen abgebrochene Häuser im neu beflogenen Gebiet nicht zurück.
     Ergebnis ersetzt ../data/b3d/t2/{kachel}.pkl (Original in ../data/b3d/t2_vor_jahre/).
Danach die betroffenen Regionen neu bauen (ganze_schweiz.py mit eigenem Plan), Wandkorrektur, Bodenkacheln, Bäume.
  cd pipeline && python3 b3d_jahre.py kandidaten | laden | mischen | plan"""
import os, sys, json, re, pickle, math, shutil, time
import numpy as np, cv2, shapely, shapely.prepared
from concurrent.futures import ProcessPoolExecutor
from pyproj import Transformer
from shapely.geometry import box
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geo import wx, wz, REG
D = '../data/'; T2 = D + 'b3d/t2/'; JA = D + 'b3d/jahre/'; VOR = D + 'b3d/t2_vor_jahre/'; KAND = D + 'b3d_jahre.json'
JAHRE = D + 'b3d_jahre_stac.json'                       # alle Jahrgänge je Kachel (STAC), siehe liste_jahre()
T95 = Transformer.from_crs(4326, 2056, always_xy=True); PX = 2.0


def liste_jahre():
    from geo import fetch, lon_of, lat_of
    from concurrent.futures import ThreadPoolExecutor
    regs = json.load(open(D + 'regions.json')); T = {}
    def listing(r):
        ix, iz = r; lo0, lo1 = lon_of(ix * REG) - .004, lon_of((ix + 1) * REG) + .004; la1, la0 = lat_of(iz * REG) + .003, lat_of((iz + 1) * REG) - .003
        url = f'https://data.geo.admin.ch/api/stac/v0.9/collections/ch.swisstopo.swissbuildings3d_3_0/items?bbox={lo0:.5f},{la0:.5f},{lo1:.5f},{la1:.5f}&limit=100'; out = []
        while url:
            d = fetch(url)
            if d is None: break
            d = json.loads(d)
            for f in d['features']: out.append((f['id'], f['bbox'], {k.rsplit('.', 2)[-2]: v['href'] for k, v in f['assets'].items()}))
            url = next((l['href'] for l in d.get('links', []) if l['rel'] == 'next'), None)
        return out
    with ThreadPoolExecutor(6) as ex:
        for res in ex.map(listing, regs):
            for fid, bb, a in res:
                p = fid.split('_'); y, k = p[-2], p[-1]
                if k[0].isdigit(): T.setdefault(k, {'bbox': bb, 'jahre': {}})['jahre'][y] = a
    json.dump(T, open(JAHRE, 'w')); return T


def _abdeckung(k):
    G = np.load(D + 'gwr_xy.npz'); GE, GN = G['e'], G['n']; t = TILES[k]; bb = t['bbox']
    (e0, n0), (e1, n1) = T95.transform(bb[0], bb[1]), T95.transform(bb[2], bb[3])
    m = (GE >= e0) & (GE < e1) & (GN >= n0) & (GN < n1); ng = int(m.sum()); p = T2 + k + '.pkl'
    if ng == 0 or not os.path.exists(p): return k, ng, None
    W, H = int((e1 - e0) / PX) + 1, int((n1 - n0) / PX) + 1; M = np.zeros((H, W), np.uint8)
    for b in pickle.load(open(p, 'rb')):
        tri = b['V'][b['T']][:, :, :2]; px = np.round(np.stack([(tri[..., 0] - e0) / PX, (n1 - tri[..., 1]) / PX], -1) * 4).astype(np.int32)
        for q in px: cv2.fillConvexPoly(M, q, 1, shift=2)
    M = cv2.dilate(M, np.ones((3, 3), np.uint8)); c = ((GE[m] - e0) / PX).astype(int).clip(0, W - 1); r = ((n1 - GN[m]) / PX).astype(int).clip(0, H - 1)
    return k, ng, int(M[r, c].sum())


TILES = {k: v for k, v in json.load(open(D + 'b3d_tiles.json')).items() if re.match(r'^\d{4}-\d{2}$', k)}


def kandidaten():
    J = json.load(open(JAHRE)) if os.path.exists(JAHRE) else liste_jahre(); out = {}
    with ProcessPoolExecutor(4) as ex:
        for k, ng, hit in ex.map(_abdeckung, sorted(TILES), chunksize=8): out[k] = [ng, hit]
    K = {}
    for k, (ng, hit) in out.items():
        if hit is None or ng < 50 or hit / ng >= .8: continue
        jahre = sorted(J.get(k, {}).get('jahre', {}), reverse=True); genutzt = TILES[k].get('gml') or TILES[k].get('latest')
        aelter = [y for y in jahre if y < str(genutzt)]
        if aelter: K[k] = dict(gwr=ng, mit_dach=hit, genutzt=genutzt, aelter=aelter, assets={y: J[k]['jahre'][y] for y in aelter})
    json.dump(K, open(KAND, 'w'), indent=0)
    print('Kacheln', len(out), 'GWR', sum(v[0] for v in out.values()), 'mit Dach', sum(v[1] or 0 for v in out.values()), '| Kandidaten', len(K), 'fehlend', sum(v['gwr'] - v['mit_dach'] for v in K.values()), flush=True)


def _laden(a):
    k, y, assets = a; key = f'{k}@{y}'; p = JA + key + '.pkl'
    if os.path.exists(p): return key, -1
    import b3d_fetch, b3d_gdb
    b3d_fetch.OUT = b3d_gdb.OUT = JA
    if assets.get('citygml'): r = b3d_fetch.work((key, {'url': assets['citygml']}))
    elif assets.get('gdb'): r = b3d_gdb.work((key, {'gdb': assets['gdb']}))
    else: return key, 'kein CityGML/FileGDB'
    return key, r[1]


def laden():
    os.makedirs(JA, exist_ok=True); K = json.load(open(KAND)); jobs = [(k, y, v['assets'][y]) for k, v in K.items() for y in v['aelter']]
    t0 = time.time(); fehl = []
    with ProcessPoolExecutor(4) as ex:
        for i, (key, n) in enumerate(ex.map(_laden, jobs), 1):
            if not isinstance(n, int): fehl.append((key, n))
            if i % 25 == 0 or i == len(jobs): print(i, '/', len(jobs), round(time.time() - t0), 's', 'Fehler', len(fehl), flush=True)
    if fehl: print('Fehler', fehl[:10], flush=True)


def _fp(b):
    tri = b['V'][b['T']][:, :, :2]; P = shapely.polygons(tri); P = P[shapely.area(P) > 1e-4]
    return shapely.union_all(shapely.buffer(P, .05)) if len(P) else None


def _mischen(k):
    G = set(np.load(D + 'gwr_xy.npz')['egid'].tolist()); K = json.load(open(KAND))[k]
    src = VOR + k + '.pkl' if os.path.exists(VOR + k + '.pkl') else T2 + k + '.pkl'
    neu = pickle.load(open(src, 'rb')); dazu = 0; je = {}
    for y in K['aelter']:                                                                       # vom neuesten zum ältesten
        p = JA + f'{k}@{y}.pkl'
        if not os.path.exists(p): continue
        fps = [f for f in (_fp(b) for b in neu) if f is not None]
        N = shapely.union_all(fps) if fps else shapely.Polygon(); zone = N.buffer(40); Np = shapely.prepared.prep(N); Zp = shapely.prepared.prep(zone)
        eg = {b.get('egid') for b in neu if b.get('egid')}; n0 = len(neu)
        for b in pickle.load(open(p, 'rb')):
            f = _fp(b)
            if f is None or f.area < 4: continue
            if Np.intersects(f) and f.intersection(N).area > .1 * f.area: continue                # überdeckt ein neueres Gebäude
            e = b.get('egid') or 0
            if (e and e in G and e not in eg) or not Zp.contains(f.centroid):
                b = dict(b); b['jahr'] = y; neu.append(b)
        je[y] = len(neu) - n0; dazu += je[y]
    return k, neu, dazu, je


def mischen():
    os.makedirs(VOR, exist_ok=True); K = json.load(open(KAND)); tot = 0; B = {}
    with ProcessPoolExecutor(4) as ex:
        for k, neu, dazu, je in ex.map(_mischen, sorted(K)):
            if not os.path.exists(VOR + k + '.pkl'): shutil.copy(T2 + k + '.pkl', VOR + k + '.pkl')
            pickle.dump(neu, open(T2 + k + '.pkl.tmp', 'wb'), protocol=4); os.replace(T2 + k + '.pkl.tmp', T2 + k + '.pkl')
            tot += dazu; B[k] = je; print(k, 'dazu', dazu, je, flush=True)
    json.dump(B, open(D + 'b3d_jahre_bilanz.json', 'w')); print('Gebäude aus älteren Jahrgängen', tot, 'in', len(K), 'Kacheln', flush=True)


def plan():
    """Regionen, die eine geänderte Kachel berühren, als Plan für ganze_schweiz.py lauf (Beromünster-Regionen ausgenommen)"""
    import ganze_schweiz as GS
    K = json.load(open(KAND)); regs = [tuple(r) for r in json.load(open(D + 'regions.json'))]; todo = set()
    for k in K:
        bb = TILES[k]['bbox']; b = box(wx(bb[0]), wz(bb[3]), wx(bb[2]), wz(bb[1]))
        todo |= {r for r in regs if b.intersects(GS.rbox(r, 200))}
    ort = sorted(todo & GS.ORT); todo = sorted(todo - GS.ORT, key=lambda k: (k[0] // 3, k[1], k[0]))
    P = [todo[i:i + GS.PAKET] for i in range(0, len(todo), GS.PAKET)]
    for f in ('gs_plan.json', 'gs_fertig.json'):
        if os.path.exists(D + f): shutil.move(D + f, D + f.replace('.json', '_vor_jahre.json'))
    json.dump(dict(pakete=P, unveraendert=[]), open(D + 'gs_plan.json', 'w'))
    print('Regionen neu zu bauen', len(todo), 'in', len(P), 'Paketen; Beromünster-Regionen ausgelassen', ort, flush=True)


if __name__ == '__main__':
    a = sys.argv[1] if len(sys.argv) > 1 else ''
    {'kandidaten': kandidaten, 'laden': laden, 'mischen': mischen, 'plan': plan, 'liste': liste_jahre}.get(a, lambda: print(__doc__))()
