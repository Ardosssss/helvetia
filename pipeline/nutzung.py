"""Nutzung grosser und offener Bauten aus OpenStreetMap (ODbL) für die Spielgebäude: nutzung/<Region>.json

Das Gebäuderegister kennt viele Nebenbauten nicht; sie galten im Spiel als Garage, Halle oder Scheune. OSM building=* und amenity=* sagen mehr. Je Gebäude eine Zahl:
  1 Treibhaus (Glas), 2 offenes Dach auf Stützen (building=roof, carport; Dachkörper unter 8 m hoch), 3 öffentlicher Bau oder Büro statt Halle, 4 Scheune statt Halle, 5 kleines Bahnhofsgebäude statt Halle,
  6 Trafostation (Gebäude mit power=substation/transformer), 7 Trafoturm (building=transformer_tower). Diese auch für die Bauten nur aus OSM (bld in r/<Region>.json); dort war die Höhe geschätzt
Zuordnung: Die Mitte des Spielgebäudes liegt im OSM-Umriss, und beide Grundflächen passen zusammen (Verhältnis 0,45 bis 2,2; bei mehreren Umrissen der ähnlichste; ein Umriss darf mehrere Treibhäuser umfassen).
Datei: [Sx, Sz, Zahl, …] oder { z: diese Liste, b: zusätzliche Bauten wie bld in r/<Region>.json } (im Spiel fehlende Trafostationen); Sx, Sz: Summe der West- und Ostkante bzw. Nord- und Südkante in Dezimetern ab Regionsecke (Kennung des Gebäudes im Spiel, src/nutzung.js).
Aufruf: PBF=<Auszug> INDEX=<w/index.json> python3 nutzung.py [Ordner der Gebäudedateien r/*.b3z, fehlende werden von R2 gelesen]"""
import collections, json, math, os, sys, urllib.request, zlib
import numpy as np
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); R2 = 'https://pub-fb46c74520864c0ab68934bf502da03f.r2.dev/r/'
GLAS = {'greenhouse', 'glasshouse'}; DACH = {'roof', 'carport'}; STALL = {'barn', 'farm_auxiliary', 'stable', 'cowshed', 'sty'}
AMT = {'school', 'kindergarten', 'college', 'university', 'hospital', 'clinic', 'office', 'hotel', 'civic', 'public', 'government', 'townhall', 'museum', 'theatre', 'retail', 'supermarket', 'commercial', 'transportation', 'train_station', 'dormitory', 'community_centre', 'mall', 'department_store', 'library'}
ZUSATZ = {'amenity': {'school', 'kindergarten', 'college', 'university', 'hospital', 'clinic', 'townhall', 'theatre', 'community_centre', 'library'}, 'tourism': {'hotel', 'museum'}, 'shop': {'supermarket', 'mall', 'department_store'}}
def osm(pbf):
    import osmium
    O = collections.defaultdict(list)
    class S(osmium.SimpleHandler):
        def area(s, a):
            b = a.tags.get('building')
            if b is None: return
            k = 'trafoturm' if b == 'transformer_tower' else 'trafo' if a.tags.get('power') in ('substation', 'transformer') else b if b in GLAS | DACH | STALL | AMT else None
            if not k or k in ('yes',): k = next((a.tags[t] for t, v in ZUSATZ.items() if a.tags.get(t) in v), None) or ('train_station' if a.tags.get('railway') == 'station' else None)
            if not k: return
            for r in a.outer_rings():
                P = [((q.lon - 8.225) * 76300, -(q.lat - 46.81) * 111200) for q in r if q.location.valid()]
                if len(P) < 4: continue
                A = abs(sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(P, P[1:]))) / 2
                if A < (4 if k.startswith('trafo') else 12): continue
                xs = [p[0] for p in P]; zs = [p[1] for p in P]; e = (k, A, np.array(P))
                for i in range(math.floor(min(xs) / 50), math.floor(max(xs) / 50) + 1):
                    for j in range(math.floor(min(zs) / 50), math.floor(max(zs) / 50) + 1): O[i, j].append(e)
    S().apply_file(pbf, locations=True, idx='flex_mem'); return O
def drin(P, x, z):
    a, b = P[:-1], P[1:]; m = (a[:, 1] > z) != (b[:, 1] > z); a, b = a[m], b[m]
    return int(np.count_nonzero(x < (b[:, 0] - a[:, 0]) * (z - a[:, 1]) / (b[:, 1] - a[:, 1]) + a[:, 0])) % 2 == 1
def bauten(ordner, ix, iz):
    p = os.path.join(ordner, f'{ix}_{iz}.b3z')
    if not os.path.exists(p):
        r = urllib.request.Request(R2 + f'{ix}_{iz}.b3z', headers={'User-Agent': 'helvetia-geodaten/1.0 (Spielprojekt; Fassadenfarben)'})
        with urllib.request.urlopen(r, timeout=180) as f: b = f.read()
        open(p + '.teil', 'wb').write(b); os.replace(p + '.teil', p)
    raw = zlib.decompress(open(p, 'rb').read()); nC = int(np.frombuffer(raw, '<u4', 2)[1]); dr = np.frombuffer(raw, '<u4', nC * 4, 8).reshape(nC, 4); U = np.frombuffer(raw, '<u2', offset=8 + nC * 16).astype(np.int64)
    for c in dr:
        p = int(c[2])
        for _ in range(int(c[1])):
            nV, nT, nE, nI = (int(U[p + k]) for k in range(2, 6)); bx = int(U[p + 6] + U[p + 7] * 65536 - 100000); bz = int(U[p + 8] + U[p + 9] * 65536 - 100000); V = U[p + 12:p + 12 + nV * 3].reshape(-1, 3); e0 = p + 12 + nV * 3 + nT * 3; T = U[p + 12 + nV * 3:e0].reshape(-1, 3)
            d1 = V[T[:, 1]] - V[T[:, 0]]; d2 = V[T[:, 2]] - V[T[:, 0]]; A = float(np.abs(d1[:, 0] * d2[:, 2] - d1[:, 2] * d2[:, 0]).sum()) / 200          # Grundfläche: Dachdreiecke von oben
            yield int(U[p] & 7), int(U[p] >> 8), 2 * bx + int(V[:, 0].min() + V[:, 0].max()), 2 * bz + int(V[:, 2].min() + V[:, 2].max()), A, float(np.ptp(V[:, 1])) / 10, float(np.ptp(V[:, 0])) / 20, float(np.ptp(V[:, 2])) / 20; p = e0 + (nE + nI) * 2
def einfache(ix, iz):
    p = os.path.join(ROOT, 'data', 'bld', f'{ix}_{iz}.json')
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p), exist_ok=True); r = urllib.request.Request(R2 + f'{ix}_{iz}.json', headers={'User-Agent': 'helvetia-geodaten/1.0 (Spielprojekt; Fassadenfarben)'})
        with urllib.request.urlopen(r, timeout=180) as f: json.dump(json.load(f)['bld'], open(p, 'w'))
    for b in json.load(open(p)):
        X, Y = b[5::2], b[6::2]; m = min(len(X), len(Y)); A = abs(sum(X[i] * Y[(i + 1) % m] - X[(i + 1) % m] * Y[i] for i in range(m))) / 200
        yield min(X) + max(X), min(Y) + max(Y), A, ix * 8000 + sum(X) / m / 10, iz * 8000 + sum(Y) / m / 10
def trafos(O):
    T = collections.defaultdict(list); da = set()
    for L in O.values():
        for k, A, P in L:
            if not k.startswith('trafo') or A >= 90 or id(P) in da: continue
            da.add(id(P)); x, y = P[:-1].mean(0); T[math.floor(x / 8000), math.floor(y / 8000)].append((k, P))
    return T
def zahl(k, ty, offen, A, dh):
    if k.startswith('trafo'): return (7 if k == 'trafoturm' else 6) if ty != 4 and A < 90 else 0
    if k in GLAS: return 1 if A > 15 else 0
    if k in DACH: return 0 if offen or ty == 4 or dh > 8 else 2
    if offen or ty not in (3, 7): return 0
    if k in STALL: return 4 if ty == 3 else 0
    if k == 'train_station' and A < 600: return 5
    return 3 if A > 60 else 0
if __name__ == '__main__':
    ordner = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'data', 'baum', 'r'); O = osm(os.environ['PBF']); print('OSM gelesen', flush=True); T = trafos(O); z = os.path.join(ROOT, 'nutzung'); os.makedirs(z, exist_ok=True); reg = []; n = collections.Counter(); W = {(round((w['x0'] + w['x1']) / 4), round((w['z0'] + w['z1']) / 4)) for w in json.load(open(os.path.join(ROOT, 'media', 'stil.json')))['wahrzeichen'] if w.get('fassade')}
    wahr = lambda x, y: any((round(x / 2) + i, round(y / 2) + j) in W for i in (-1, 0, 1) for j in (-1, 0, 1))                                             # Wahrzeichen behalten ihre Fassade (KKL Luzern: in OSM nur das Vordach)
    for q in json.load(open(os.environ['INDEX']))['regions']:
        ix, iz = q[0], q[1]; L = []; N = []; da = []
        for ty, fl, sx, sz, A, dh, bx, bz in bauten(ordner, ix, iz) if q[2] else ():
            x, y = ix * 8000 + sx / 20, iz * 8000 + sz / 20; b = None; bv = 2.2; da.append((x, y, bx, bz))
            for e in O.get((math.floor(x / 50), math.floor(y / 50)), ()):
                v = max(e[1] / max(A, 1), A / e[1])
                if e[0] in GLAS and e[1] > A > 15: v = min(v, 1.6)                                            # ein Umriss für mehrere aneinandergebaute Treibhäuser
                if v < bv and drin(e[2], x, y): bv = v; b = e
            if b is None: continue
            c = zahl(b[0], ty, fl & 1, A, dh) if not wahr(x, y) else 0
            if c: L += [sx, sz, c]; n[c] += 1
        for sx, sz, A, x, y in list(einfache(ix, iz)):                                                                  # Bauten nur aus OSM
            e = next((e for e in O.get((math.floor(x / 50), math.floor(y / 50)), ()) if e[0].startswith('trafo') and A < 90 and .6 < e[1] / max(A, 1) < 1.7 and drin(e[2], x, y)), None)
            da.append((x, y, math.sqrt(A) / 2, math.sqrt(A) / 2))
            if e: c = 7 if e[0] == 'trafoturm' else 6; L += [sx, sz, c]; n[f'OSM {c}'] += 1
        if T.get((ix, iz)):                                                                                       # fehlt ganz im Spiel: Umriss aus OSM, Höhe nach Bauart (Kabine 2,6 m, Turm 9 m)
            D = np.array(da or [(1e9, 1e9, 0, 0)])
            for k, P in T[ix, iz]:
                x, y = P[:-1].mean(0)
                if (np.maximum(np.abs(D[:, 0] - x) - D[:, 2], np.abs(D[:, 1] - y) - D[:, 3]) < .8).any(): continue
                X = [round((v - ix * 8000) * 10) for v in P[:-1, 0]]; Y = [round((v - iz * 8000) * 10) for v in P[:-1, 1]]; c = 7 if k == 'trafoturm' else 6
                N.append([90 if c == 7 else 26, 3, 0, 0, 0] + [v for p in zip(X, Y) for v in p]); L += [min(X) + max(X), min(Y) + max(Y), c]; n[f'neu {c}'] += 1
        f = os.path.join(z, f'{ix}_{iz}.json')
        if L: json.dump({'z': L, 'b': N} if N else L, open(f, 'w'), separators=(',', ':')); reg.append([ix, iz])
        elif os.path.exists(f): os.remove(f)
        if len(reg) % 50 == 0: print(len(reg), dict(n), flush=True)
    json.dump({'v': 1, 'regionen': sorted(reg)}, open(os.path.join(z, 'index.json'), 'w'), separators=(',', ':')); print(len(reg), 'Regionen', dict(n))
