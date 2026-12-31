#!/usr/bin/env python3
"""Tunnelportale der Strassen: genaues Gelände (swissALTI3D 2 m, swisstopo OGD) und Lage der Portale für src/portale.js.
Das Spielgelände hat ein 25-m-Gitter; an Portalen klettert die Strasse darin den Hang hinauf und der Berg dahinter ist zu niedrig.
  portale.py laden      Regionsdaten (R2, nur lesen) und Höhenkacheln rund um alle Portale nach data/portale/
  portale.py rechnen    fein/<ix>_<iz>.json: feine Geländefelder (2,5 m) und Portale mit Breite, Höhe und Lage der Stirnwand"""
import os, sys, json, math, base64, collections, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geo import fetch, wx, wz, lon_of, lat_of, REG
from pyproj import Transformer
HIER = os.path.dirname(os.path.abspath(__file__)); D = HIER + '/../data/portale/'; R2 = 'https://pub-fb46c74520864c0ab68934bf502da03f.r2.dev/'
INDEX = os.environ.get('INDEX', HIER + '/../w/index.json'); LATT = 25; NL = 321; NF = 10; FS = LATT / NF   # feines Gitter 2,5 m
TO95 = Transformer.from_crs(4326, 2056, always_xy=True)
def lv(x, z): return TO95.transform(lon_of(np.asarray(x, float)), lat_of(np.asarray(z, float)))
def rk(x, z): return int(math.floor(x / REG)), int(math.floor(z / REG))
def portale():
    """beide Enden aller Tunnel: (x, z, out, Länge, Name, Tunnelnummer, Seite)"""
    T = json.load(open(INDEX))['tunnels']; P = []
    for i, t in enumerate(T): P += [(t[0], t[1], t[2], t[6], t[7], i, 0), (t[3], t[4], t[5], t[6], t[7], i, 1)]
    return P
def r2(ix, iz):
    f = f'{D}r/{ix}_{iz}.json'
    if os.path.exists(f): return True
    try: b = urllib.request.urlopen(urllib.request.Request(R2 + f'r/{ix}_{iz}.json', headers={'User-Agent': 'helvetia-geodaten/1.0 (Spielprojekt; Fassadenfarben)'}), timeout=90).read()
    except Exception as e: print('fehlt', ix, iz, e, flush=True); return False
    os.makedirs(D + 'r', exist_ok=True); open(f, 'wb').write(b); return True
def region(ix, iz): return json.load(open(f'{D}r/{ix}_{iz}.json')) if r2(ix, iz) else None
AUS, EIN, SEITE = 130, 45, 40        # Umkreis um ein Portal: hinaus, hinein, seitlich (m)
def umkreis(p):
    ox, oz = math.sin(p[2]), math.cos(p[2]); return [(p[0] + ox * s - oz * q, p[1] + oz * s + ox * q) for s in range(-EIN - 10, AUS + 11, 15) for q in range(-SEITE - 10, SEITE + 11, 15)]
def laden():
    P = portale() + ([(g['x'], g['z'], g['a']) for g in bahnknoten()] if os.path.exists(D + 'bahn_osm.json') else []); regs = sorted({rk(p[0], p[1]) for p in P} | {rk(x, z) for p in P for x, z in umkreis(p)}); print('Portale', len(P), 'Regionen', len(regs), flush=True)
    with ThreadPoolExecutor(8) as ex: ok = list(ex.map(lambda r: r2(*r), regs))
    print('Regionen da', sum(ok), flush=True)
    need = set()
    for p in P:
        U = umkreis(p); E, N = lv([u[0] for u in U], [u[1] for u in U]); need |= {(int(e // 1000), int(n // 1000)) for e, n in zip(E, N)}
    print('Kacheln', len(need), flush=True); lf = D + 'liste.json'; L = json.load(open(lf)) if os.path.exists(lf) else {}
    from baeume_ch import stac
    offen = sorted({r for r in regs if f'{r[0]}_{r[1]}' not in L})
    with ThreadPoolExecutor(6) as ex:
        for r, o in zip(offen, ex.map(lambda r: stac('ch.swisstopo.swissalti3d', '_2_2056_5728.tif', r), offen)): L[f'{r[0]}_{r[1]}'] = {k: v for k, v in o.items()}
    json.dump(L, open(lf, 'w')); A = {}
    for o in L.values():
        for k, (y, h) in o.items():
            if k not in A or y > A[k][0]: A[k] = (y, h)
    hol = [(f'{e}-{n}', A[f'{e}-{n}'][1]) for e, n in sorted(need) if f'{e}-{n}' in A]; print('verfügbar', len(hol), flush=True); n = 0
    with ThreadPoolExecutor(10) as ex:
        for b in ex.map(lambda t: fetch(t[1], f'{D}alti/{t[0]}.tif') is not None, hol):
            n += b
            if n % 200 == 0: print(n, flush=True)
    print('geladen', n, flush=True)
# ------------------------------------------------------------------ Höhen und Strassen
_K = {}
def kachel(e, n):
    k = (e, n)
    if k not in _K:
        import tifffile
        f = f'{D}alti/{e}-{n}.tif'; _K[k] = tifffile.imread(f).astype(np.float32) if os.path.exists(f) else None
        if len(_K) > 60: _K.pop(next(iter(_K)))
    return _K[k]
def alti(x, z):
    """swissALTI3D an Spielkoordinaten (bilinear, 2-m-Raster), nan ohne Daten"""
    x = np.atleast_1d(np.asarray(x, float)); z = np.atleast_1d(np.asarray(z, float)); E, N = lv(x, z); px = E / 2 - .5; py = N / 2 - .5; i = np.floor(px).astype(int); j = np.floor(py).astype(int); u = px - i; v = py - j; out = np.zeros(x.shape)
    def wert(i, j):                                                                    # Pixel (i, j) = Mitte (2i+1, 2j+1) in LV95
        r = np.full(i.shape, np.nan); ek, nk = i // 500, j // 500
        for e, n in {(a, b) for a, b in zip(ek.ravel(), nk.ravel())}:
            K = kachel(int(e), int(n))
            if K is None: continue
            m = (ek == e) & (nk == n); r[m] = K[499 - (j[m] - n * 500), i[m] - e * 500]
        r[r < -100] = np.nan; return r
    return wert(i, j) * (1 - u) * (1 - v) + wert(i + 1, j) * u * (1 - v) + wert(i, j + 1) * (1 - u) * v + wert(i + 1, j + 1) * u * v
_R = {}
def netz(ix, iz):
    if (ix, iz) not in _R:
        d = region(ix, iz); S = []; E = collections.defaultdict(list)
        for a in (d or {}).get('roads', []):
            q = np.array(a[6:], float).reshape(-1, 2) / 10 + [ix * REG, iz * REG]
            if len(q) < 2: continue
            k = len(S); S.append((a[0], a[1], d['names'][a[2]] if a[2] >= 0 else '', a[3] / 10, q, a[4] / 10, a[5] / 10)); E[tuple(np.round(q[0], 1))].append((k, 0)); E[tuple(np.round(q[-1], 1))].append((k, 1))
        _R[ix, iz] = (S, E, d and base64.b64decode(d['dem']))
    return _R[ix, iz]
_EB = {}
def brueckenende(x, z, bahn):
    """gemessene Fahrbahn einer Brücke, die hier beginnt (../data/bruecken/enden.json von bruecken.py): [Höhe, Gefälle in die Brücke hinein] oder None"""
    if not _EB: f = HIER + '/../data/bruecken/enden.json'; _EB.update(json.load(open(f)) if os.path.exists(f) else {'': 0})
    a, b = round(x * 10), round(z * 10)
    for i in (0, -1, 1):
        for j in (0, -1, 1):
            v = _EB.get(('g' if bahn else '') + f'{a + i},{b + j}')
            if v: return v
def anschluss(x, z, r=.45):
    ix, iz = rk(x, z); L = []
    for a in (ix - 1, ix, ix + 1):
        for b in (iz - 1, iz, iz + 1):
            if not (a * REG - 1 <= x <= a * REG + REG + 1 and b * REG - 1 <= z <= b * REG + REG + 1): continue
            S, E, _ = netz(a, b)
            for dx in np.arange(-.4, .41, .1):
                for dz in np.arange(-.4, .41, .1):
                    for k, e in E.get((round(x + dx, 1), round(z + dz, 1)), ()):
                        L.append((S[k], e))
    return L
PORT = set(); BM = {}                                                                         # BM: Portal -> gemessenes Ende der ersten Brücke davor
def achse(p, weit=AUS):
    """Strassenachse vom Portal nach aussen: [(x, z, s)], Strasse, Meter bis zur ersten Brücke"""
    x, z = p[0], p[1]; d = np.array([math.sin(p[2]), math.cos(p[2])]); pts = [(x, z)]; s = 0; erste = None; bruecke = None; vor = None
    while s < weit:
        best = None
        for (c, fl, name, w, q, y0, y1), e in anschluss(x, z):
            if c > 5 or q is vor: continue
            Q = q[::-1] if e else q; t = Q[1] - Q[0]; t = t / (np.hypot(*t) or 1); co = float(t @ d)
            if co > -.2 and (best is None or co - .02 * c > best[0]): best = (co - .02 * c, (c, fl, name, w), Q, q)
        if best is None: break
        _, st, Q, vor = best
        if erste is None: erste = st
        if st[1] & 1 and bruecke is None: bruecke = s; BM[round(p[0], 1), round(p[1], 1)] = brueckenende(x, z, False)
        if s > 0 and (round(x, 1), round(z, 1)) in PORT: break
        for a in Q[1:]:
            s += math.hypot(a[0] - pts[-1][0], a[1] - pts[-1][1]); pts.append((float(a[0]), float(a[1])))
        x, z = pts[-1]; t = Q[-1] - Q[-2]; d = t / (np.hypot(*t) or 1)
    return pts, erste, bruecke
def auf(pts, S):
    """Punkte und Richtungen auf dem Linienzug bei den Längen S (negativ: geradeaus in den Berg)"""
    P = np.array(pts); L = np.hypot(*np.diff(P, axis=0).T); c = np.concatenate([[0], np.cumsum(L)]); o = []
    for s in S:
        i = min(max(0, int(np.searchsorted(c, s, 'right')) - 1), len(P) - 2); t = (P[i + 1] - P[i]) / (L[i] or 1); o.append((*(P[i] + t * (s - c[i])), *t))
    return np.array(o)
def profil():
    P = portale(); out = []
    for n, p in enumerate(P):
        pts, st, br = achse(p)
        if st is None or len(pts) < 2: ox, oz = math.sin(p[2]), math.cos(p[2]); pts = [(p[0], p[1]), (p[0] + ox, p[1] + oz)]
        else:                                                                      # auf den ersten 8 m gerade nach den Portaldaten hineinverlängern
            pass
        S = np.arange(-44, 131, 2.); A = auf(pts, S); ox, oz = math.sin(p[2]), math.cos(p[2]); m = S < 0; A[m, 0] = p[0] + ox * S[m]; A[m, 1] = p[1] + oz * S[m]; h = alti(A[:, 0], A[:, 1])
        out.append(dict(i=p[5], e=p[6], len=p[3], name=p[4], x=p[0], z=p[1], out=p[2], st=st, br=br, lang=round(float(np.hypot(*np.diff(np.array(pts), axis=0).T).sum()), 1), h=[None if np.isnan(v) else round(float(v), 2) for v in h]))
        if n % 400 == 0: print(n, flush=True)
    json.dump(out, open(D + 'profil.json', 'w'))
# ------------------------------------------------------------------ Tunnelachsen aus OSM (pipeline/portale.py osm)
def osm():
    """Tunnelstrassen mit Achse und Angaben (maxheight, lanes) aus dem OSM-Auszug nach data/portale/osm.json"""
    import osmium
    W = []
    for o in osmium.FileProcessor(os.environ.get('PBF', HIER + '/../data/ch.osm.pbf')).with_locations().with_filter(osmium.filter.KeyFilter('highway')):
        if not o.is_way(): continue
        t = o.tags; tun = t.get('tunnel', 'no')
        if tun in ('no', 'building_passage', 'culvert'): continue
        nd = [(n.ref, round(wx(n.lon), 2), round(wz(n.lat), 2)) for n in o.nodes if n.location.valid()]
        if len(nd) > 1: W.append(dict(tun=tun, hw=t.get('highway'), nd=nd, t={k: t.get(k) for k in ('lanes', 'maxheight', 'oneway', 'name', 'tunnel:name') if t.get(k)}))
    json.dump(W, open(D + 'osm.json', 'w')); print('Tunnelstücke', len(W)); B = []
    for o in osmium.FileProcessor(os.environ.get('PBF', HIER + '/../data/ch.osm.pbf')).with_locations().with_filter(osmium.filter.KeyFilter('railway')):
        if not o.is_way() or o.tags.get('railway') not in ('rail', 'narrow_gauge', 'light_rail', 'tram', 'funicular'): continue
        t = o.tags; nd = [(n.ref, round(wx(n.lon), 2), round(wz(n.lat), 2)) for n in o.nodes if n.location.valid()]
        if len(nd) > 1: B.append(dict(art=t.get('railway'), tun=t.get('tunnel') or ('covered' if t.get('covered', 'no') != 'no' else 'no'), nd=nd, br=t.get('bridge', 'no') != 'no', t={k: t.get(k) for k in ('gauge', 'electrified', 'name', 'tunnel:name', 'service', 'maxspeed', 'rack') if t.get(k)}))
    json.dump(B, open(D + 'bahn_osm.json', 'w')); print('Gleise', len(B))
def zahl(v):
    try: return float(str(v).replace(',', '.').split()[0])
    except Exception: return None
def achsen():
    """je Tunnel: Achse von A nach B, Arten, maxheight"""
    T = json.load(open(INDEX))['tunnels']; W = [w for w in json.load(open(D + 'osm.json')) if w['tun'] != 'covered']; E = collections.defaultdict(list); X = collections.defaultdict(list)
    for k, w in enumerate(W):
        for e in (0, -1): E[w['nd'][e][0]].append(k); X[round(w['nd'][e][1]), round(w['nd'][e][2])].append((k, w['nd'][e]))
    bei = lambda x, z: [(k, n) for a in (-1, 0, 1) for b in (-1, 0, 1) for k, n in X.get((round(x) + a, round(z) + b), ()) if math.hypot(n[1] - x, n[2] - z) < .3]; out = []
    for t in T:
        B = {n[0] for k, n in bei(t[3], t[4])}; gef = None
        for k, n in bei(t[0], t[1]):
            st = [(n[0], [])]; seen = set()
            while st and not gef:
                r, L = st.pop()
                if r in B: gef = L; break
                for q in E[r]:
                    if q in seen: continue
                    seen.add(q); w = W[q]; v = w['nd'][0][0] == r; st.append((w['nd'][-1 if v else 0][0], L + [(q, v)]))
            if gef: break
        if not gef: out.append(dict(P=[(t[0], t[1]), (t[3], t[4])], arten=[], mh=None, lanes=None, ohne=1)); continue
        P = []
        for q, v in gef:
            nd = [(a[1], a[2]) for a in W[q]['nd']]; P += (nd if v else nd[::-1])[1 if P else 0:]
        mh = [zahl(W[q]['t'].get('maxheight')) for q, v in gef]; mh = [m for m in mh if m and 2 < m < 6]; la = [zahl(W[q]['t'].get('lanes')) for q, v in gef]; la = [a for a in la if a]
        out.append(dict(P=P, arten=sorted({W[q]['tun'] for q, v in gef}), mh=min(mh) if mh else None, lanes=int(la[0]) if la else None))
    return out
# ------------------------------------------------------------------ Messung je Portal
FAHR = 260                                    # bis zu dieser Länge ist der Tunnel im Spiel durchgehend befahrbar
def grob_dem(ix, iz, _c={}):
    if (ix, iz) not in _c:
        raw = netz(ix, iz)[2]
        if raw is None: _c[ix, iz] = None; return None
        o = np.zeros(NL * NL, np.float64); p = 0
        for r in range(NL):
            prev = 0
            for c in range(NL):
                u = 0; sh = 0
                while True:
                    b = raw[p]; p += 1; u |= (b & 127) << sh; sh += 7
                    if not b & 128: break
                prev += (u >> 1) ^ -(u & 1); o[r * NL + c] = prev / 10
        o = o.reshape(NL, NL); f = HIER + '/../strassen/dorf.json'
        if os.path.exists(f):
            for i, j, dh in json.load(open(f))['gelaende']:
                a, b = i - ix * 320, j - iz * 320
                if 0 <= a <= 320 and 0 <= b <= 320: o[b, a] += dh
        _c[ix, iz] = o
    return _c[ix, iz]
def grob(x, z):
    """Spielgelände im 25-m-Gitter (wie H in src/a_core.js)"""
    x = np.atleast_1d(np.asarray(x, float)); z = np.atleast_1d(np.asarray(z, float)); o = np.full(x.shape, np.nan); rx = np.floor(x / REG).astype(int); rz = np.floor(z / REG).astype(int)
    for a, b in {(int(p), int(q)) for p, q in zip(rx.ravel(), rz.ravel())}:
        M = grob_dem(a, b)
        if M is None: continue
        m = (rx == a) & (rz == b); fx = (x[m] - a * REG) / LATT; fz = (z[m] - b * REG) / LATT; i = np.clip(np.floor(fx).astype(int), 0, NL - 2); j = np.clip(np.floor(fz).astype(int), 0, NL - 2); u = fx - i; v = fz - j; A, B, C, E = M[j, i], M[j, i + 1], M[j + 1, i], M[j + 1, i + 1]
        o[m] = np.where(u + v <= 1, A + (B - A) * u + (C - A) * v, E + (C - E) * (1 - u) + (B - E) * (1 - v))
    return o
def lage(P, x, z):
    """Lage zu einem Linienzug: Länge t ab Anfang und Querabstand q (rechts in Laufrichtung positiv)"""
    P = np.asarray(P, float); L = np.hypot(*np.diff(P, axis=0).T); c = np.concatenate([[0], np.cumsum(L)]); bd = np.full(np.shape(x), 1e18); t = np.zeros(np.shape(x)); q = np.zeros(np.shape(x))
    for i in range(len(P) - 1):
        if L[i] < 1e-6: continue
        tx, tz = (P[i + 1] - P[i]) / L[i]; a = (x - P[i, 0]) * tx + (z - P[i, 1]) * tz; b = -(x - P[i, 0]) * tz + (z - P[i, 1]) * tx; ac = np.clip(a, 0 if i else -1e9, L[i] if i < len(P) - 2 else 1e9); d = np.hypot(a - ac, b); m = d < bd; bd = np.where(m, d, bd); t = np.where(m, c[i] + ac, t); q = np.where(m, np.where(np.abs(a - ac) > 1e-9, np.sign(b) * d, b), q)
    return t, q
def ende(x, z, a, L, mh, arten, pts, st, br, bh=None, bahn=None, bm=None):
    """ein Portal messen: Lage der Stirnwand, Höhe der Fahrbahn, lichte Höhe; pts = Achse nach aussen, bh = Höhe einer Brücke am Portal, bahn = Angaben der Gleise"""
    ox, oz = math.sin(a), math.cos(a); an = lambda s, q: (x + ox * s - oz * q, z + oz * s + ox * q); c, fl, nm, w = st if st else (4, 0, '', 5.); hw = w / 2
    if len(pts) < 2: pts = [(x, z), an(20, 0)]
    S = np.arange(4, 15, 1.); X = auf(pts, S); h = alti(X[:, 0], X[:, 1]); ok = ~np.isnan(h)
    if br is not None and br < 14: ok &= S < max(br, 5)
    g, y = np.polyfit(S[ok], h[ok], 1) if ok.sum() > 3 else (0, float(np.nanmedian(h)) if ok.any() else float(grob(x, z)[0])); gm = (.5 if bahn['zahn'] else .075) if bahn else .13; g = float(np.clip(g, -gm, gm)); y = float(np.median(h[ok] - g * S[ok])) if ok.any() else y   # Zahnradbahnen bis 48 %
    if bm and br is not None and br < 30: g = float(np.clip(bm[1], -gm, gm)); y = bm[0] - g * br   # Brücke dicht vor dem Portal: deren gemessene Fahrbahn gilt, nicht der Hang darunter
    else: bm = None
    s = np.arange(-14, 6.1, .5); u = np.median([alti(*an(s, q)) for q in (-1.5, 0, 1.5)], axis=0) - (y + g * s); hoch = np.where(u > .6)[0]; s0 = 0.; stufe = 0.
    if len(hoch):
        f = s[hoch[-1]] + .3; oben = u[(s <= f - 2) & (s >= f - 5)]
        if len(oben) and np.nanmax(oben) > 2.5: s0 = float(np.clip(f, -9, 5)); stufe = 1
    if bm and br < 3 and not stufe: stufe = 1
    if bm is None and br is not None and br < 3 and bh is not None: y, g, s0, stufe = bh, 0., 0., 1         # Portal direkt an einer Brücke: Höhe der Fahrbahn aus den Brückendaten
    y0 = y + g * s0; qs = np.arange(-15, 15.1, 1.); oben = alti(*an(s0 - 2.4, qs)); unten = alti(*an(s0 + 1.5, qs)); mi = np.abs(qs) <= max(1.5, hw); hs = float(np.nanmedian(oben[mi]) - y0) if stufe else 0.
    if np.isnan(hs): hs = 0.
    if bm and hs < -1.5: return ende(x, z, a, L, mh, arten, pts, st, br, bh, bahn)                # Gelände dahinter tiefer als die Fahrbahn: überdeckte oder doppelstöckige Brücke gemessen
    gal = 'avalanche_protector' in arten or 'noiseprotection galerie' in arten
    if bahn:
        wi = bahn['wi']; cr0 = bahn['cr']; bogen = hs >= cr0 + .35 and not gal; cr = float(np.clip(hs - .85, cr0 - .3, cr0 + (.7 if len(bahn['gl']) > 1 else .3))) if bogen else cr0 - .3
    else:
        b = .95 if c <= 1 else .65; wi = hw + b; alpin = c in (1, 2, 3, 4) and y0 > 850 and not fl & 2; bogen = hs >= 5.2 and not gal and (L >= 70 or alpin)
        minh = max(3.4, (mh or (3.8 if c > 3 else 4.2)) + .35); cr = float(np.clip(hs - .85, max(minh, 4.7), 7.0 if c == 0 else 5.6 if alpin else 6.2)) if bogen else float(np.clip(hs - .85, minh, max(minh, 5.3)))
    r = dict(x=round(x, 2), z=round(z, 2), a=round(a, 4), c=c, fl=fl, w=round(w, 2), wi=round(wi, 2), y=round(y0, 2), g=round(g, 3), s0=round(s0, 2), hs=round(hs, 2), cr=round(cr, 2), bogen=int(bogen), br=br, pts=[(round(px, 2), round(pz, 2)) for px, pz in pts], auf=int(stufe), gal=int(gal), _o=oben, _u=unten)
    if br is not None and br < 6 and hs > 3 and np.nanmedian(np.r_[alti(*an(s0 + 4, qs[np.abs(qs) < hw + 2])), y0]) < y0 - 3: r['klippe'] = 1   # Portal in der Felswand über einer Brücke: schmale Stirnwand
    if bahn: r['bahn'] = {k: bahn[k] for k in ('gl', 'sp', 'el', 'v')}
    return r
def messen():
    P = portale(); A = achsen(); T = []; PORT.update((p[0], p[1]) for p in P)
    for k, a in enumerate(A):
        t = dict(P=[(round(x, 2), round(z, 2)) for x, z in a['P']], L=round(float(np.hypot(*np.diff(np.array(a['P']), axis=0).T).sum()), 1), mh=a['mh'], lanes=a['lanes'], arten=a['arten'], ohne=a.get('ohne', 0), name=P[2 * k][4], e=[])
        for e in (0, 1):
            p = P[2 * k + e]; pts, st, br = achse(p); bh = next(((m[5], m[6])[en] for m, en in anschluss(p[0], p[1]) if m[1] & 1 and m[0] <= 5), None) if br is not None and br < 3 else None
            r = ende(p[0], p[1], p[2], t['L'], a['mh'], a['arten'], pts, st, br, bh, bm=BM.get((round(p[0], 1), round(p[1], 1)))); r['zu'] = int(len(pts) > 1 and (round(pts[-1][0], 1), round(pts[-1][1], 1)) in PORT); t['e'].append(r)
        T.append(t)
        if k % 300 == 0: print('Messung', k, flush=True)
    nS = len(T); T += [t for t in bahntunnel() if len(t['e']) == 2 or t['e'][0]['auf'] or t['name']]   # einzelne Enden ohne Namen und ohne Geländekante: Hallen, Unterführungen von Anschlussgleisen
    print('Strassentunnel', nS, 'Bahnröhren', len(T) - nS, flush=True)
    for t in T:
        if len(t['e']) == 2:
            if t['L'] < 200 or t.get('bahn') and t['L'] <= FAHR: cr = min(e['cr'] for e in t['e']); [e.update(cr=cr) for e in t['e']]
            if t['L'] <= FAHR: b = min(e['bogen'] for e in t['e']); wi = max(e['wi'] for e in t['e']); [e.update(bogen=b, wi=wi) for e in t['e']]
    # Breite der Stirnwand je Seite: soweit die Stufe reicht, höchstens bis zur Mitte zum Nachbarportal
    E = [e for t in T for e in t['e']]; gr = collections.defaultdict(list)
    for n, e in enumerate(E): gr[int(e['x'] // 60), int(e['z'] // 60)].append(n)
    for n, e in enumerate(E):
        ox, oz = math.sin(e['a']), math.cos(e['a']); o, u = e.pop('_o'), e.pop('_u'); qs = np.arange(-15, 15.1, 1.); lim = [e['wi'] + 11, e['wi'] + 11]
        for a in range(-1, 2):
            for b in range(-1, 2):
                for m in gr.get((int(e['x'] // 60) + a, int(e['z'] // 60) + b), ()):
                    q = E[m]
                    if m == n or math.cos(q['a'] - e['a']) < .75: continue
                    dx, dz = q['x'] - e['x'], q['z'] - e['z']; ds = dx * ox + dz * oz; dq = -dx * oz + dz * ox
                    if abs(ds) < 25 and 3 < abs(dq) < 45: i = 1 if dq > 0 else 0; mitte = abs(dq) / 2 + (e['wi'] - q['wi']) / 2; lim[i] = min(lim[i], max(e['wi'] + .35, mitte)); e.setdefault('nb', [0, 0])[i] = 1
        r = []
        for sg, li in ((-1, lim[0]), (1, lim[1])):
            q = e['wi'] + 1.6
            while q < li and np.interp(sg * q, qs, np.nan_to_num(o - u)) > .7: q += .5
            if e.get('klippe'): q = e['wi'] + 1.6
            r.append(round(float(min(max(q, e['wi'] + 1.6), li)), 2))
        e['qL'], e['qR'] = r
    json.dump(T, open(D + 'messung.json', 'w')); print('Portale gemessen', len(E))
# ------------------------------------------------------------------ Bahntunnel (OSM railway=*, tunnel=yes/avalanche_protector)
_B = {}
def bahnnetz():
    if not _B:
        W = json.load(open(D + 'bahn_osm.json')); N = collections.defaultdict(list)
        for k, w in enumerate(W):
            w['t0'] = w['tun'] in ('yes', 'avalanche_protector')
            for e in (0, -1): N[w['nd'][e][0]].append((k, e))
        _B.update(W=W, N=N)
    return _B['W'], _B['N']
BART = ('rail', 'narrow_gauge', 'light_rail', 'tram')
def bahnknoten():
    """Knoten, an denen ein offenes Gleis in einen Tunnel führt"""
    W, N = bahnnetz(); G = []; ART = BART
    for r, l in N.items():
        t = [(k, e) for k, e in l if W[k]['t0'] and W[k]['art'] in ART]; o = [(k, e) for k, e in l if not W[k]['t0'] and W[k]['art'] in ART]
        if not t or not o: continue
        k, e = t[0]; nd = W[k]['nd']; n, m = (nd[0], nd[1]) if e == 0 else (nd[-1], nd[-2]); j = 2
        while math.hypot(n[1] - m[1], n[2] - m[2]) < 6 and j < len(nd): m = nd[j] if e == 0 else nd[-1 - j]; j += 1
        sp = zahl(str(W[k]['t'].get('gauge', '')).split(';')[0]) or (1000 if W[k]['art'] in ('narrow_gauge', 'tram') else 1435); G.append(dict(r=r, x=n[1], z=n[2], a=math.atan2(n[1] - m[1], n[2] - m[2]), k=k, o=o[0], sp=sp / 1000, el=int(W[k]['t'].get('electrified') == 'contact_line'), v=zahl(W[k]['t'].get('maxspeed')) or 0, name=W[k]['t'].get('tunnel:name') or W[k]['t'].get('name') or '', zahn=W[k]['t'].get('rack', 'no') != 'no', art=W[k]['tun'], tram=W[k]['art'] == 'tram'))
    return G
def bahntunnel():
    """parallele Gleise mit gemeinsamem Portal bilden eine Röhre; kurze Tunnel (zwei Portale) durchgehend, lange als zwei Stümpfe"""
    W, N = bahnnetz(); G = bahnknoten(); ART = BART
    par = list(range(len(G))); gr = collections.defaultdict(list)
    def wz_(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    for i, g in enumerate(G): gr[int(g['x'] // 20), int(g['z'] // 20)].append(i)
    for i, g in enumerate(G):
        ox, oz = math.sin(g['a']), math.cos(g['a'])
        for a in (-1, 0, 1):
            for b in (-1, 0, 1):
                for j in gr.get((int(g['x'] // 20) + a, int(g['z'] // 20) + b), ()):
                    if j <= i: continue
                    h = G[j]; dx, dz = h['x'] - g['x'], h['z'] - g['z']
                    if math.cos(h['a'] - g['a']) > .96 and abs(dx * ox + dz * oz) < 9 and abs(-dx * oz + dz * ox) < 6.6: par[wz_(i)] = wz_(j)
    grp = collections.defaultdict(list)
    for i in range(len(G)): grp[wz_(i)].append(i)
    R = []; von = {}
    for l in grp.values():
        a = math.atan2(sum(math.sin(G[i]['a']) for i in l), sum(math.cos(G[i]['a']) for i in l)); ox, oz = math.sin(a), math.cos(a); g0 = G[l[0]]; qs = [-(G[i]['x'] - g0['x']) * oz + (G[i]['z'] - g0['z']) * ox for i in l]; ss = [(G[i]['x'] - g0['x']) * ox + (G[i]['z'] - g0['z']) * oz for i in l]; qc = (min(qs) + max(qs)) / 2; sc = sum(ss) / len(ss); mi = min(range(len(l)), key=lambda n: abs(qs[n] - qc)); sp = max(G[i]['sp'] for i in l); breit = max(qs) - min(qs)
        r = dict(l=l, a=a, x=g0['x'] + ox * sc - oz * qc, z=g0['z'] + oz * sc + ox * qc, qs=[round(q - qc, 2) for q in qs], mi=l[mi], off=qc - qs[mi], sp=sp, el=max(G[i]['el'] for i in l), v=max(G[i]['v'] for i in l), wi=breit / 2 + (2.65 if sp > 1.2 else 2.25), cr=6.1 if sp > 1.2 else 5.2, name=next((G[i]['name'] for i in l if G[i]['name']), '')); R.append(r)
        for i in l: von[G[i]['r']] = len(R) - 1
    PN = {g['r']: i for i, g in enumerate(G)}
    def lauf(i):                                                                              # von einem Portalknoten durch den Tunnel zu den anderen: {Knoten: Linienzug}
        g = G[i]; st = [(g['r'], [(g['x'], g['z'])], 0., [])]; aus = {}; seen = set()
        while st:
            r, P, L, art = st.pop()
            if r != g['r'] and r in PN: aus[r] = (P, L, art); continue
            if L > 30000: continue
            for k, e in N[r]:
                w = W[k]
                if not w['t0'] or k in seen or w['art'] not in ART: continue
                seen.add(k); nd = w['nd'] if e == 0 else w['nd'][::-1]; q = [(n[1], n[2]) for n in nd]; st.append((nd[-1][0], P + q[1:], L + sum(math.dist(q[n], q[n + 1]) for n in range(len(q) - 1)), art + [w['tun']]))
        return aus
    def aussen(r):                                                                            # offene Strecke vom Portal weg
        g = G[r['mi']]; x, z, ref = g['x'], g['z'], g['r']; d = np.array([math.sin(r['a']), math.cos(r['a'])]); pts = [(x, z)]; s = 0; br = None; zu = 0; vor = None
        while s < AUS:
            best = None
            for k, e in N[ref]:
                w = W[k]
                if w['t0'] or k == vor or w['art'] not in ART: continue
                q = np.array([(n[1], n[2]) for n in (w['nd'] if e == 0 else w['nd'][::-1])]); t = q[min(len(q) - 1, 1)] - q[0]; t = t / (np.hypot(*t) or 1); co = float(t @ d)
                if co > .7 and (best is None or co > best[0]): best = (co, k, e, q, w)
            if best is None: break
            _, vor, e, q, w = best
            if w['br'] and br is None: br = s; r['bm'] = brueckenende(x if s == 0 else pts[-1][0], z if s == 0 else pts[-1][1], True)
            for a in q[1:]: s += math.hypot(a[0] - pts[-1][0], a[1] - pts[-1][1]); pts.append((float(a[0]), float(a[1])))
            ref = w['nd'][-1 if e == 0 else 0][0]; t = q[-1] - q[-2]; d = t / (np.hypot(*t) or 1)
            if ref in PN: zu = 1; break
        return versatz(pts, r['off'], 1), br, zu
    def versatz(P, off, sinn, off2=None):                                                       # Linienzug quer verschieben (q-Achse des Portals; sinn 1 = nach aussen, -1 = hinein)
        P = np.array(P, float); t = np.gradient(P, axis=0) if len(P) > 2 else np.repeat([P[-1] - P[0]], len(P), 0); t /= np.maximum(1e-9, np.hypot(t[:, 0], t[:, 1]))[:, None]; f = np.linspace(0, 1, len(P)); o = off if off2 is None else off * (1 - f) + off2 * f; o = np.broadcast_to(o, len(P)); return [(float(p[0] - q[1] * v * sinn), float(p[1] + q[0] * v * sinn)) for p, q, v in zip(P, t, o)]
    T = []; fertig = set(); cache = {}
    def eines(ri, L, arten):
        r = R[ri]
        if ri not in cache:
            pts, br, zu = aussen(r); bh = None
            if br is not None and br < 3:                                                       # Brücke am Portal: im Spiel gerade zwischen den Geländehöhen ihrer Enden
                g = G[r['mi']]; bh = float(alti(np.array([g['x']]), np.array([g['z']]))[0]); bg = float(grob(g['x'], g['z'])[0]); bh = bg if math.isnan(bh) else min(bh, bg)
            cache[ri] = (pts, br, zu, bh)
        pts, br, zu, bh = cache[ri]; e = ende(r['x'], r['z'], r['a'], L, None, arten, pts, (8, 0, r['name'], 2 * r['wi'] - 2.2), br, bh, dict(wi=r['wi'], cr=r['cr'], gl=r['qs'], sp=r['sp'], el=r['el'], v=int(r['v']), zahn=any(G[i]['zahn'] for i in r['l'])), bm=r.get('bm')); e['zu'] = zu; return e
    for ri, r in enumerate(R):
        if ri in fertig: continue
        ziel = collections.Counter(); wege = {}
        for i in r['l']:
            for ref, (P, L, art) in lauf(i).items(): ziel[von[ref]] += 1; wege.setdefault(von[ref], {})[i] = (P, L, art, ref)
        fertig.add(ri); paar = next(iter(ziel)) if len(ziel) == 1 and next(iter(ziel)) not in fertig and next(iter(ziel)) != ri else None
        if paar is not None:
            m = wege[paar]; i = r['mi'] if r['mi'] in m else next(iter(m)); P, L, art, ref = m[i]; b = R[paar]; q1 = r['off'] if i == r['mi'] else -r['qs'][r['l'].index(i)]; g2 = G[PN[ref]]; o2 = b['qs'][b['l'].index(PN[ref])]   # Gleis -> Mitte an beiden Enden (dort zeigt die q-Achse umgekehrt)
            if L <= FAHR or len(ziel) == 1: fertig.add(paar); A = versatz(P, q1, -1, o2); A[0] = (r['x'], r['z']); A[-1] = (b['x'], b['z']); T.append(dict(P=[(round(x, 2), round(z, 2)) for x, z in A], L=round(L, 1), mh=None, lanes=None, arten=sorted(set(art)), ohne=0, name=r['name'] or b['name'], bahn=1, e=[eines(ri, L, art), eines(paar, L, art)])); continue
        ox, oz = math.sin(r['a']), math.cos(r['a']); T.append(dict(P=[(round(r['x'], 2), round(r['z'], 2)), (round(r['x'] - ox * 1000, 2), round(r['z'] - oz * 1000, 2))], L=1000., mh=None, lanes=None, arten=[], ohne=0, name=r['name'], bahn=1, e=[eines(ri, 1000., [])]))
    return T
def enden(t):
    """beide Enden; ein einzelnes Portal bekommt ein gedachtes Gegenstück 1000 m weiter"""
    if len(t['e']) == 2: return t['e']
    A = t['e'][0]; return [A, dict(A, x=t['P'][-1][0], z=t['P'][-1][1], a=A['a'] + math.pi, s0=0., g=0.)]
# ------------------------------------------------------------------ Feines Gelände
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt
glatt = lambda v: (lambda a: a * a * (3 - 2 * a))(np.clip(v, 0, 1))
class Feld:
    """Geländehöhe mit genügend Deckung über den Tunneln (deck) und Galerien auf Strassenhöhe"""
    def __init__(s, T): T = [t for t in T if not t.get('haus')]; s.T = T; s.B = [(min(p[0] for p in t['P']) - 30, max(p[0] for p in t['P']) + 30, min(p[1] for p in t['P']) - 30, max(p[1] for p in t['P']) + 30) for t in T]
    def __call__(s, x, z, h=None):
        eng = h is not None; h = h.copy() if eng else alti(x, z)                                   # eng: nur über der Röhre selbst, ohne Böschung daneben
        x = np.atleast_1d(np.asarray(x, float)); z = np.atleast_1d(np.asarray(z, float)); x0, x1, z0, z1 = x.min(), x.max(), z.min(), z.max()
        for t, b in zip(s.T, s.B):
            if b[0] > x1 or b[1] < x0 or b[2] > z1 or b[3] < z0: continue
            m = np.where((x > b[0]) & (x < b[1]) & (z > b[2]) & (z < b[3]))[0]
            if not len(m): continue
            A, E = enden(t); tt, q = lage(t['P'], x[m], z[m]); L = t['L']; sA, sB = [(x[m] - e['x']) * math.sin(e['a']) + (z[m] - e['z']) * math.cos(e['a']) for e in (A, E)]; drin = ((sA < A['s0']) | (tt > 25)) & ((sB < E['s0']) | (tt < L - 25)) & (tt > -9) & (tt < L + 9)
            lin = L <= FAHR or t.get('tal')
            if not lin: drin &= (tt < 62) | (tt > L - 62)
            f = np.clip(tt / L, 0, 1); wi = np.maximum(A['wi'], E['wi']); y = (A['y'] * (1 - f) + E['y'] * f) if lin else np.where(tt < L / 2, A['y'] - A['g'] * tt, E['y'] - E['g'] * (L - tt)); cr = np.where(tt < L / 2, A['cr'], E['cr']); aq = np.abs(q)
            if t.get('tal'):                                                                 # Galerie mit offener Talseite: Gelände auf Strassenhöhe, das Dach baut das Spiel
                tal = q * t['tal']; k = drin & (tal > -wi - 3.9) & (tal < wi + 1.2); h[m[k]] = y[k] - .05; k = drin & (tal >= wi + 1.2) & (tal < wi + 7); h[m[k]] = np.fmin(h[m[k]], y[k] - .1 - .25 * (tal[k] - wi - 1.2)); continue
            need = y + cr + .6 - .7 * np.maximum(0, aq - wi - 1.6); k = drin & (aq < wi + (1.7 if eng else 12)); h[m[k]] = np.fmax(h[m[k]], need[k])
        return h
def talseite(t):
    """Galerie: Seite mit freier Aussicht (+1 rechts von A nach B, -1 links), 0 = keine"""
    if not any(e['gal'] for e in t['e']) or t['L'] > 900: return 0
    P = t['P']; L = t['L']; S = np.arange(4, L - 3, 4.)
    if len(S) < 2: return 0
    A = auf(P, S); y = enden(t)[0]['y'] + (enden(t)[1]['y'] - enden(t)[0]['y']) * S / L; wi = t['e'][0]['wi']; r = {}
    for sg in (1, -1): r[sg] = np.nanmean([(alti(A[:, 0] - A[:, 3] * sg * q, A[:, 1] + A[:, 2] * sg * q) - y < 1.2) for q in (wi + 3.5, wi + 5.5)])
    b = max(r, key=r.get); return b if r[b] > .6 else 0
def haeuser():
    """Tunnelstücke unter Häusern statt unter einem Berg (Stadttore, Durchfahrten, Depots): mindestens zur Hälfte unter einem OSM-Gebäude und an keinem Ende 3 m Gelände darüber; [Nummer, 1 Haus oder 2 offenes Dach] nach haus.json"""
    import osmium
    from shapely.geometry import LineString, Polygon
    T = json.load(open(D + 'messung.json')); G = collections.defaultdict(list); LS = {}; U = collections.Counter(); DA = collections.Counter()
    for k, t in enumerate(T):
        if len(t['e']) != 2 or any(e['hs'] >= 3 for e in t['e']): continue
        LS[k] = LineString(t['P']); x0, z0, x1, z1 = LS[k].bounds
        for a in range(int((x0 - 60) // 200), int((x1 + 60) // 200) + 1):
            for b in range(int((z0 - 60) // 200), int((z1 + 60) // 200) + 1): G[a, b].append(k)
    for o in osmium.FileProcessor(os.environ.get('PBF', HIER + '/../data/ch.osm.pbf')).with_locations().with_filter(osmium.filter.KeyFilter('building', 'building:part')):
        if not o.is_way() or o.tags.get('building') == 'no': continue
        nd = [(wx(n.lon), wz(n.lat)) for n in o.nodes if n.location.valid()]
        for k in {k for x, z in nd for k in G.get((int(x // 200), int(z // 200)), ())} if len(nd) > 3 else ():
            try: v = Polygon(nd).buffer(0).intersection(LS[k]).length / max(LS[k].length, .1)
            except Exception: continue
            U[k] += v; DA[k] += v * (o.tags.get('building') in ('roof', 'carport'))
    H = [[k, 2 if DA[k] > v / 2 else 1] for k, v in sorted(U.items()) if v >= .5]; json.dump(H, open(D + 'haus.json', 'w')); print('unter Häusern', len(H), 'von', len(LS))
def felder_von(t, k):
    """Fahrkorridor und Tunnelumgebung: Menge der 25-m-Felder und Übergangslänge je Portal"""
    if t.get('haus'): x, z, _, _ = auf(t['P'], np.array([t['L'] / 2]))[0]; return {(int(x // LATT), int(z // LATT))}      # Durchfahrt unter einem Haus: nur das Feld in der Mitte, damit der Tunnel in der Datei steht
    C = set(); add = lambda x, z: C.update(zip(np.floor(x / LATT).astype(int).tolist(), np.floor(z / LATT).astype(int).tolist()))
    for e in t['e']:
        ln = float(np.hypot(*np.diff(np.array(e['pts']), axis=0).T).sum()); ende = min(AUS - 20, ln, (e['br'] if e['br'] is not None else 1e9)); S = np.arange(2, max(3, ende), 2.); X = auf(e['pts'], S); d = np.nan_to_num(alti(X[:, 0], X[:, 1]) - grob(X[:, 0], X[:, 1])); se = 12.
        for i in range(len(S)):
            if np.abs(d[i:i + 10]).max() > .4: se = S[i] + 4
        se = min(se, ende); e['se'] = float(se); e['de'] = float(d[min(len(d) - 1, int(se / 2))]) if len(d) else 0.; e['frei'] = int((e['br'] is not None and se >= e['br'] - 3) or (e['zu'] and se >= ln - 6)); e['ue'] = float(min(14 * abs(e['de']) + 10, max(12, .7 * (se + 12))))
        for q in range(-21, 22, 6): X = auf(e['pts'], np.arange(0, se + 22, 6.)); add(X[:, 0] - X[:, 3] * q, X[:, 1] + X[:, 2] * q)
        ox, oz = math.sin(e['a']), math.cos(e['a']); Q, S = np.meshgrid(np.arange(-e['qL'] - 13, e['qR'] + 13.1, 4), np.arange(-18, 9, 4.)); add(e['x'] + ox * S.ravel() - oz * Q.ravel(), e['z'] + oz * S.ravel() + ox * Q.ravel())
    L = t['L']; S = np.arange(0, L + .1, 5.) if L <= FAHR or t.get('tal') else np.concatenate([np.arange(0, 66, 5.)] + ([np.arange(L - 65, L + .1, 5.)] if len(t['e']) == 2 else [])); X = auf(t['P'], S); r = t['e'][0]['wi'] + 17                                  # 12,5 m Übergang neben mindestens 4 m voller Deckung
    for q in np.arange(-r, r + .1, 5): add(X[:, 0] - X[:, 3] * q, X[:, 1] + X[:, 2] * q)
    return C
def bruecke_vor(h, s, L, e, p, bahn):
    """kurzes Stück zwischen Portal und gemessener Brücke: gerade verbunden"""
    b = brueckenende(float(p[0]), float(p[1]), bahn) if L < 60 else None
    if b: k = s >= e['s0']; h[k] = e['y'] + (b[0] - e['y']) * (s[k] - e['s0']) / max(L - e['s0'], .1)
def strassen_proben(reg, F, cells):
    """Achshöhen aller Strassen (Klasse bis 5, ohne Brücken) in den feinen Feldern: x, z, Höhe, halbe Breite, Tangente, Gefälle"""
    O = []; ends = {}
    for t in F.T:
        for e in t['e']: ends[round(e['x'], 1), round(e['z'], 1)] = e
    for r in reg:
        for c, fl, nm, w, q, y0, y1 in netz(*r)[0]:
            if c > 5 or fl & 1: continue
            L = float(np.hypot(*np.diff(q, axis=0).T).sum()); S = np.arange(0, L + 2, 2.); S[-1] = L; X = auf(q, S); m = np.array([(int(a), int(b)) in cells for a, b in zip(np.floor(X[:, 0] / LATT), np.floor(X[:, 1] / LATT))])
            if not m.any(): continue
            h = F(X[:, 0], X[:, 1])
            for i, u in ((0, 1), (-1, -1)):                                                    # Ende am Portal: Höhe von aussen fortsetzen
                e = ends.get((round(float(q[i][0]), 1), round(float(q[i][1]), 1)))
                if e: s = S if i == 0 else L - S; k = s < max(3.5, e['s0'] + 2.5); h[k] = e['y'] + e['g'] * (s[k] - e['s0']); bruecke_vor(h, s, L, e, q[-1 if i == 0 else 0], False)
            n = len(h); ok = ~np.isnan(h)
            if ok.sum() < 2: continue
            h = np.interp(np.arange(n), np.where(ok)[0], h[ok]); hg = np.zeros(n); wg = np.zeros(n)
            for d in range(-4, 5): a = np.clip(np.arange(n) + d, 0, n - 1); g = math.exp(-(d * 2) ** 2 / 32) * ((np.arange(n) + d >= 0) & (np.arange(n) + d < n)); hg += h[a] * g; wg += g
            hg /= wg; fr = np.minimum(1, np.minimum(S, L - S) / 6); hg = hg * fr + h * (1 - fr); g = np.gradient(hg, S) if n > 1 else np.zeros(n)
            O.append(np.column_stack([X[:, 0], X[:, 1], hg, np.full(n, w / 2), X[:, 2], X[:, 3], np.clip(g, -.3, .3)])[m])
    O += gleis_proben(F, cells, ends)
    return np.concatenate(O) if O else np.zeros((0, 7))
def gleis_proben(F, cells, ends):
    """offene Gleise in den feinen Feldern: eben quer zum Gleis, längs geglättet"""
    if not os.path.exists(D + 'bahn_osm.json'): return []
    W, N = bahnnetz(); O = []
    if 'gr' not in _B:
        g = collections.defaultdict(set)
        for k, w in enumerate(W):
            if w['t0'] or w['br'] or w['art'] == 'funicular': continue
            for (_, x0, z0), (_, x1, z1) in zip(w['nd'], w['nd'][1:]):
                m = max(1, int(math.hypot(x1 - x0, z1 - z0) / 40) + 1)
                for i in range(m + 1): g[int((x0 + (x1 - x0) * i / m) // 200), int((z0 + (z1 - z0) * i / m) // 200)].add(k)
        _B['gr'] = g
    ks = set(); ge = {(c[0] * LATT // 200, c[1] * LATT // 200) for c in cells}
    for a, b in ge:
        for i in (-1, 0, 1):
            for j in (-1, 0, 1): ks |= _B['gr'].get((a + i, b + j), set())
    tun = [(e['x'], e['z'], e) for t in F.T if t.get('bahn') for e in t['e']]
    for k in sorted(ks):
        w = W[k]; q = np.array([(n[1], n[2]) for n in w['nd']]); L = float(np.hypot(*np.diff(q, axis=0).T).sum())
        if L < .5: continue
        S = np.append(np.arange(0, L, 2.), L); X = auf(q, S); m = np.array([(int(a), int(b)) in cells for a, b in zip(np.floor(X[:, 0] / LATT), np.floor(X[:, 1] / LATT))])
        if not m.any(): continue
        h = F(X[:, 0], X[:, 1])
        for i in (0, -1):
            if not any(W[n]['t0'] for n, _ in N[w['nd'][i][0]]): continue
            e = min(tun, key=lambda v: (v[0] - q[i][0]) ** 2 + (v[1] - q[i][1]) ** 2, default=None)
            if e and math.hypot(e[0] - q[i][0], e[1] - q[i][1]) < 14: e = e[2]; s = S if i == 0 else L - S; v = s < max(3.5, e['s0'] + 3.5); h[v] = e['y'] + e['g'] * (s[v] - e['s0']); bruecke_vor(h, s, L, e, q[-1 if i == 0 else 0], True)
        ok = ~np.isnan(h); n = len(h)
        if ok.sum() < 2: continue
        h = np.interp(np.arange(n), np.where(ok)[0], h[ok]); hg = np.zeros(n); wg = np.zeros(n)
        for d in range(-6, 7): a = np.clip(np.arange(n) + d, 0, n - 1); g = math.exp(-(d * 2) ** 2 / 60) * ((np.arange(n) + d >= 0) & (np.arange(n) + d < n)); hg += h[a] * g; wg += g
        hg /= wg; fr = np.minimum(1, np.minimum(S, L - S) / 6); hg = hg * fr + h * (1 - fr); g = np.gradient(hg, S) if n > 1 else np.zeros(n)
        O.append(np.column_stack([X[:, 0], X[:, 1], hg, np.full(n, 1.3), X[:, 2], X[:, 3], np.clip(g, -.3, .3)])[m])
    return O
def hoehe(F, SP, baum, x, z, nur_feld=False):
    """Gelände mit ebener Fahrbahn"""
    h = F(x, z)
    if baum is None or nur_feld: return h
    d, i = baum.query(np.column_stack([x, z]), k=6, distance_upper_bound=12); best = np.full(len(h), 1e9); hs = np.zeros(len(h))
    for a in range(6):
        ok = i[:, a] < len(SP); s = SP[np.where(ok, i[:, a], 0)]; dx, dz = x - s[:, 0], z - s[:, 1]; al = dx * s[:, 4] + dz * s[:, 5]; l = np.clip(al, -1.2, 1.2); qu = np.abs(dz * s[:, 4] - dx * s[:, 5]) - s[:, 3]; ue = np.abs(al) - 1.2; r = np.where(ok, np.where(ue > 0, np.hypot(ue, np.maximum(0, qu)), qu), 1e9); m = r < best; best = np.where(m, r, best); hs = np.where(m, s[:, 2] + s[:, 6] * l, hs)
    w = 1 - np.clip((best - 2.6) / 1.2, 0, 1); return F(x, z, np.where(w > 0, hs * w + np.nan_to_num(h, nan=0) * (1 - w), h))      # Deckung und Galerien haben Vorrang vor Strassen daneben
def rechnen():
    T = json.load(open(D + 'messung.json')); import multiprocessing as mp, zlib
    for t in T: t['tal'] = talseite(t)
    H = json.load(open(D + 'haus.json')) if os.path.exists(D + 'haus.json') else []; nur = None                  # Durchfahrten unter Häusern (haeuser)
    if os.environ.get('NUR') == 'haus':                                                      # nur Regionen neu rechnen, die solche Stücke berühren; dazu eine unberührte als Probe
        nur = {(c[0] // 320, c[1] // 320) for k, _ in H for a, b in felder_von(T[k], k) for c in ((a + i, b + j) for i in (-1, 0, 1) for j in (-1, 0, 1))}
    for k, art in H: T[k]['haus'] = art; T[k]['tal'] = 0
    print('Galerien mit offener Talseite', sum(1 for t in T if t['tal']), flush=True); Z = {}
    for k, t in enumerate(T):
        for c in felder_von(t, k): Z.setdefault(c, set()).add(k)
    regs = collections.defaultdict(list)
    for c in Z: regs[c[0] // 320, c[1] // 320].append(c)
    if nur is not None: probe = next(k for k in sorted(regs, key=lambda k: len(regs[k])) if len(regs[k]) > 40 and k not in nur); regs = {k: v for k, v in regs.items() if k in nur or k == probe}; print('Probe', probe)
    print('Felder', len(Z), 'Regionen', len(regs), flush=True); json.dump(T, open(D + 'messung2.json', 'w'))
    global _T, _Z; _T, _Z = T, Z
    with mp.Pool(int(os.environ.get('N', 4))) as pool:
        res = pool.map(eine, sorted(regs.items()), chunksize=1)
    os.makedirs(HIER + '/../portale', exist_ok=True); idx = []; ges = 0
    for r in res:
        if r is None: continue
        (ix, iz), b, n = r; open(f'{HIER}/../portale/{ix}_{iz}.prt', 'wb').write(b); idx.append([ix, iz]); ges += len(b)
    if nur is None: json.dump(dict(v=1, stand='2026-12', regionen=idx), open(HIER + '/../portale/index.json', 'w'), separators=(',', ':'))
    print('Dateien', len(idx), 'MB', round(ges / 1e6, 2))
def eine(a):
    (ix, iz), cs = a; T, Z = _T, _Z; import zlib
    ks = sorted({k for c in cs for k in Z[c]}); N1 = NF + 1; cset = set(Z)
    um = {(i + a, j + b) for i, j in cs for a in range(-1, 2) for b in range(-1, 2)}; nah = sorted({k for c in um if c in cset for k in Z[c]} | set(ks)); F = Feld([T[k] for k in nah])
    SP = strassen_proben([(ix + a, iz + b) for a in range(-1, 2) for b in range(-1, 2) if (ix + a, iz + b) == (ix, iz) or any((c[0] // 320, c[1] // 320) == (ix + a, iz + b) for c in um)], F, um & cset | set(cs)); baum = cKDTree(SP[:, :2]) if len(SP) else None
    cs = sorted(cs, key=lambda c: (c[1], c[0])); i0, i1, j0, j1 = min(c[0] for c in cs) - 1, max(c[0] for c in cs) + 1, min(c[1] for c in cs) - 1, max(c[1] for c in cs) + 1
    X, Zz = [], []
    for i, j in cs: u, v = np.meshgrid(np.arange(N1) * FS, np.arange(N1) * FS); X.append((i * LATT + u).ravel()); Zz.append((j * LATT + v).ravel())
    X = np.concatenate(X); Zz = np.concatenate(Zz); XX, ZZ = X.copy(), Zz.copy(); imrect = np.zeros(len(X), bool)
    fr = [(k, e, T[k]['e'][e]) for k in nah if not T[k].get('haus') for e in range(len(T[k]['e']))]
    for k, n, e in fr:                                                                        # Knoten knapp hinter der Stirnwand zeigen das Gelände davor (die Kante baut das Spiel genau auf der Wand)
        if T[k]['tal']: continue
        ox, oz = math.sin(e['a']), math.cos(e['a']); s = (X - e['x']) * ox + (Zz - e['z']) * oz - e['s0']; q = -(X - e['x']) * oz + (Zz - e['z']) * ox; m = (q > -e['qL']) & (q < e['qR']) & (s > -3.9) & (s < 1.5); d = 1.5 - s[m]; XX[m] = X[m] + ox * d; ZZ[m] = Zz[m] + oz * d; imrect |= m
    h = hoehe(F, SP, baum, XX, ZZ); g = grob(X, Zz); d = np.nan_to_num(h - g)
    # Übergang ins 25-m-Gitter: 12 m vom Rand der feinen Felder, entlang der Strasse höchstens 8 % zusätzliches Gefälle
    W = np.ones(len(X)); nc = len(cs); P2 = X.reshape(nc, -1), Zz.reshape(nc, -1); wr = np.zeros((nc, N1, N1)); gx, gz = np.meshgrid(np.arange(N1) * FS, np.arange(N1) * FS)
    for n, (i, j) in enumerate(cs):
        dist = np.full((N1, N1), 99.)
        for a in range(-1, 2):
            for b in range(-1, 2):
                if (a or b) and (i + a, j + b) not in cset: dx = np.maximum(0, np.maximum(a * LATT - gx, gx - (a + 1) * LATT)); dz = np.maximum(0, np.maximum(b * LATT - gz, gz - (b + 1) * LATT)); dist = np.minimum(dist, np.hypot(dx, dz))
        wr[n] = glatt(dist / 12.5)
    W *= wr.ravel()
    lo, hi = np.ones(len(X)), np.zeros(len(X))                                                   # hi: Einfahrt eines anderen Portals auf derselben Strasse
    for k in nah:
        if T[k].get('haus'): continue
        for e in T[k]['e']:
            bx = np.array(e['pts']); m = np.where((X > bx[:, 0].min() - 40) & (X < bx[:, 0].max() + 40) & (Zz > bx[:, 1].min() - 40) & (Zz < bx[:, 1].max() + 40))[0]
            if not len(m): continue
            t, q = lage(e['pts'], X[m], Zz[m]); n = np.abs(q) < 26; v = np.ones(len(m)) if e['frei'] else glatt((e['se'] + 12 - t) / e['ue']); k1 = n & (t < e['se'] + 12); hi[m[k1]] = np.maximum(hi[m[k1]], v[k1])
            if not e['frei']: k2 = n & (t > e['se'] + 8 - e['ue']); lo[m[k2]] = np.minimum(lo[m[k2]], v[k2])
    W *= np.maximum(lo, hi)
    d = np.round(d * W * 50).astype(int)                                                      # 2-cm-Schritte
    d = np.clip(d, -32000, 32000).reshape(nc, N1, N1)
    # Stirnwände mit dem Gelände dahinter, Tunnel dieser Region
    out = []
    for k in ks:
        t = T[k]; bei = any(rk(e['x'], e['z']) == (ix, iz) for e in t['e']) or any(c in Z and k in Z[c] for c in cs)
        if not bei: continue
        L = t['L']; o = dict(k=k, b=t.get('bahn', 0), n=t['name'], L=round(L), g=t['tal'], mh=t['mh'], P=None, e=[])
        if t.get('haus'): o['haus'] = t['haus']
        PP = t['P'] if L <= FAHR or t['tal'] or t.get('haus') else None
        if PP: q = np.array(PP); o['P'] = [round(float(v), 1) for v in q.ravel()]
        for e in t['e']:
            ox, oz = math.sin(e['a']), math.cos(e['a']); r = {a: e[a] for a in ('x', 'z', 'a', 'c', 'fl', 'w', 'wi', 'y', 'g', 's0', 'cr', 'bogen', 'qL', 'qR')}; r['hs'] = e['hs']; r['nb'] = e.get('nb', [0, 0])
            if e.get('bahn'): r['bahn'] = e['bahn']
            if not t['tal'] and not t.get('haus'):
                tief = 9.
                S = np.array([0, -2., -4., -6.5, -tief]); nq = max(5, int(round((e['qL'] + e['qR']) / 2)) + 1); Q = np.linspace(-e['qL'], e['qR'], nq); SS, QQ = np.meshgrid(S, Q, indexing='ij'); s = np.minimum(SS.ravel(), -1.6) + e['s0']; q = QQ.ravel(); pz = hoehe(F, SP, baum, e['x'] + ox * s - oz * q, e['z'] + oz * s + ox * q, nur_feld=True)
                if L <= 9: pass
                pz = np.where(np.isnan(pz), e['y'] + e['cr'] + 1, pz); r['nq'] = nq; r['S'] = S.tolist(); r['h'] = np.round((pz - e['y']) * 20).astype(int).tolist()       # 5-cm-Schritte über der Fahrbahn
                r['m'] = mauern(e, F)
            o['e'].append(r)
        out.append(o)
    kopf = json.dumps(dict(c=[v for i, j in cs for v in (i - ix * 320, j - iz * 320)], t=out), ensure_ascii=False, separators=(',', ':')).encode(); b = bytearray(len(kopf).to_bytes(4, 'little')) + kopf
    for n in range(nc):
        for r in range(N1):
            prev = int(d[n, r - 1, 0]) if r else 0
            for c in range(N1):
                v = int(d[n, r, c]) - prev; prev = int(d[n, r, c]); u = (v << 1) ^ (v >> 31); u &= 0xffffffff
                while u > 127: b.append(u & 127 | 128); u >>= 7
                b.append(u)
    return (ix, iz), zlib.compress(bytes(b), 9), nc
def mauern(e, F):
    """Stützmauern an der Einfahrt: je Seite, wo das Gelände neben der Strasse auf 2 m um mehr als 2,6 m steigt (Mauer oder Felswand, keine Böschung): [x, z, Höhe oben, ...] in dm ab Portal"""
    ox, oz = math.sin(e['a']), math.cos(e['a']); hw = e['w'] / 2; ln = float(np.hypot(*np.diff(np.array(e['pts']), axis=0).T).sum()); S = np.arange(e['s0'] + .6, min(70, ln, e['br'] if e['br'] is not None else 1e9), 3.); r = []
    if len(S) < 2: return r
    X = auf(e['pts'], S); qs = np.arange(0, 14.1, 1.)
    for sg in (-1, 1):
        q = hw + .4 + qs; x = X[:, 0:1] - X[:, 3:4] * sg * q; z = X[:, 1:2] + X[:, 2:3] * sg * q; h = alti(x.ravel(), z.ravel()).reshape(x.shape); st = h[:, 2:] - h[:, :-2]; st = np.nan_to_num(st); best = st[:, :8].argmax(1); hoch = st[np.arange(len(S)), best]; L = []; fels = np.array([np.nan_to_num(h[i, min(best[i] + 5, h.shape[1] - 1)] - h[i, max(0, best[i] - 1)]) > 8.5 for i in range(len(S))]); hoch = np.where(fels, 0, hoch)   # höher als 8,5 m: Felswand
        for i in range(len(S)):
            j = int(best[i])
            if hoch[i] > 2.6 and (not L or abs(q[j] - L[-1][3]) < 1.3): L.append((X[i, 0] - X[i, 3] * sg * max(q[j] - .3, hw + .35) - e['x'], X[i, 1] + X[i, 2] * sg * max(q[j] - .3, hw + .35) - e['z'], h[i, j + 2], q[j]))
            else:
                if len(L) >= 5: r.append([round(float(v) * 10) for p in L for v in (p[0], p[1], p[2] - e['y'])])
                L = [(X[i, 0] - X[i, 3] * sg * max(q[j] - .3, hw + .35) - e['x'], X[i, 1] + X[i, 2] * sg * max(q[j] - .3, hw + .35) - e['z'], h[i, j + 2], q[j])] if hoch[i] > 2.6 else []
        if len(L) >= 5: r.append([round(float(v) * 10) for p in L for v in (p[0], p[1], p[2] - e['y'])])
    return r
if __name__ == '__main__': globals()[sys.argv[1]]()
