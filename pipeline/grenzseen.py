#!/usr/bin/env python3
"""Wasserflächen, die im Schweizer OSM-Auszug keine Fläche ergeben (OpenStreetMap, ODbL) -> ../wasser/{ix}_{iz}.json und ../wasser/index.json.

Im Auszug data/ch.osm.pbf fehlen bei Multipolygonen, die über die Landesgrenze reichen, die Uferwege ausserhalb der Schweiz. osmium baut daraus
keine Fläche, und den Regionsdaten (regions.py) fehlen so der Genfersee, der Bodensee, der Lago Maggiore und der Lago di Lugano. Dieses Skript
baut dieselben Wasserflächen (Regeln wie regions.py: natural=water, waterway=riverbank/dock, landuse=reservoir/basin; ohne Schwimmbecken, Brunnen,
Klärbecken, Tunnel, gedeckt) aus dem Auszug mit Randzone (planet.osm.ch switzerland-padded.osm.pbf) und nimmt nur die, die im Schweizer Auszug
fehlen. Zuschnitt je Spielregion (8 km, nur Regionen aus w/index.json), vereinigt, auf 1 m vereinfacht, Teile ab 150 m², Löcher ab 60 m².
Gewässer, die auch über den Auszug mit Randzone hinausreichen (Comersee, Rhône unterhalb von Genf, Dranse ...), ergeben dort ebenfalls keine Fläche. Ihre
Uferlinien enden am Rand des Auszugs. offene() setzt die vorhandenen Uferstücke zu Ketten zusammen und verbindet je die zwei nächsten offenen Enden (linkes und
rechtes Ufer an der Schnittstelle). Liegt eine solche Verbindung über 300 m lang in einer Spielregion (falsches gerades Ufer), bleibt das Gewässer weg.
Eintrag wie water in r/*.json: {"o": [x, z, ...], "h": [[...], ...]} in Dezimetern relativ zur Region (ix*8000, iz*8000). Das Spiel hängt sie beim
Bau der Region an d.water an (src/c_zone.js).
  cd pipeline && python3 grenzseen.py <switzerland-padded.osm.pbf> <w/index.json>"""
import os, sys, json, math
import osmium
from shapely.geometry import Polygon, box
from shapely.ops import unary_union
from shapely.validation import make_valid
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geo import wx, wz, REG

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PAD, IDX = sys.argv[1], sys.argv[2]
OUT = os.path.join(ROOT, 'wasser'); os.makedirs(OUT, exist_ok=True)
REGS = {(q[0], q[1]) for q in json.load(open(IDX))['regions']}


def istwasser(t):
    nat, lu = t.get('natural'), t.get('landuse')
    isw = nat == 'water' or t.get('waterway') in ('riverbank', 'dock') or lu in ('reservoir', 'basin')
    if not isw: return False
    return not (t.get('leisure') == 'swimming_pool' or t.get('water') in ('pool', 'fountain', 'wastewater') or t.get('tunnel') or t.get('covered') == 'yes')


def flaechen(pbf, mitGeometrie):
    out = {}
    for o in osmium.FileProcessor(pbf).with_areas().with_filter(osmium.filter.KeyFilter('natural', 'waterway', 'landuse')):
        if not o.is_area() or not istwasser(dict(o.tags)): continue
        if not mitGeometrie: out[o.id] = None; continue
        pgs = []
        for outer in o.outer_rings():
            ring = [(wx(n.lon), wz(n.lat)) for n in outer if n.location.valid()]
            if len(ring) < 4: continue
            xs = [p[0] for p in ring]; zs = [p[1] for p in ring]
            ks = [(i, j) for i in range(math.floor(min(xs) / REG), math.floor(max(xs) / REG) + 1) for j in range(math.floor(min(zs) / REG), math.floor(max(zs) / REG) + 1) if (i, j) in REGS]
            if not ks: continue
            try:
                pg = Polygon(ring, [[(wx(n.lon), wz(n.lat)) for n in inner if n.location.valid()] for inner in o.inner_rings(outer)])
                if not pg.is_valid: pg = make_valid(pg)
            except Exception: continue
            pgs.append((pg, ks))
        if pgs: out[o.id] = (dict(o.tags).get('name', ''), pgs)
    return out


ch = flaechen(os.path.join(ROOT, 'data', 'ch.osm.pbf'), False)
pad = flaechen(PAD, True)
fehlt = {k: v for k, v in pad.items() if k not in ch}
print('Flächen: Schweizer Auszug', len(ch), 'mit Randzone in Spielregionen', len(pad), 'fehlen', len(fehlt), flush=True)
for k, (name, pgs) in sorted(fehlt.items(), key=lambda kv: -sum(p.area for p, _ in kv[1][1]))[:25]:
    print('  ', k, name, round(sum(p.area for p, _ in pgs) / 1e6, 3), 'km²', flush=True)


def offene(pbf, schon):                                    # Gewässer mit fehlenden Uferwegen oder -punkten: (Name, [(Fläche, Regionen)])
    rel, wegT = {}, {}
    for o in osmium.FileProcessor(pbf, osmium.osm.RELATION):
        t = dict(o.tags)
        if t.get('type') == 'multipolygon' and istwasser(t): rel[o.id] = (t.get('name', ''), [(m.ref, m.role) for m in o.members if m.type == 'w'])
    need = {w for _, L in rel.values() for w, _ in L}; W = {}
    for o in osmium.FileProcessor(pbf, osmium.osm.NODE | osmium.osm.WAY).with_locations():
        if not o.is_way(): continue
        eigen = o.id not in need and len(o.nodes) > 3 and o.nodes[0].ref == o.nodes[-1].ref and istwasser(dict(o.tags))
        if o.id not in need and not eigen: continue
        N = [(n.ref, (wx(n.lon), wz(n.lat)) if n.location.valid() else None) for n in o.nodes]
        if o.id in need: W[o.id] = N
        elif any(q is None for _, q in N): wegT[o.id] = (dict(o.tags).get('name', ''), N)
    ork = lambda q: (math.floor(q[0] / REG), math.floor(q[1] / REG))
    faelle = [('r%d' % i, n, [W.get(w) for w, ro in L if ro != 'inner'], [W[w] for w, ro in L if ro == 'inner' and w in W]) for i, (n, L) in rel.items()]
    faelle += [('w%d' % i, n, [N], []) for i, (n, N) in wegT.items()]
    out = []
    for i, name, aussen, innen in faelle:
        if all(N and all(q for _, q in N) for N in aussen): continue                                      # vollständig: hat schon eine Fläche
        K = []                                                                                            # Ketten: [(Punktnummer, (x, z)), ...]
        for N in aussen:
            k = []
            for ref, q in (N or []) + [(0, None)]:
                if q is None:
                    if len(k) > 1: K.append(k)
                    k = []
                else: k.append((ref, q))
        if not any(ork(q) in REGS for k in K for _, q in k): continue
        z = True
        while z:                                                                                          # gleiche Endpunkte zusammenhängen
            z = False
            for a in range(len(K)):
                if K[a][0][0] == K[a][-1][0]: continue
                for b in range(len(K)):
                    if a == b or K[b][0][0] == K[b][-1][0]: continue
                    A, B = K[a], K[b]
                    if A[-1][0] == B[0][0]: neu = A + B[1:]
                    elif A[-1][0] == B[-1][0]: neu = A + B[-2::-1]
                    elif A[0][0] == B[0][0]: neu = A[::-1] + B[1:]
                    else: continue
                    K = [k for j, k in enumerate(K) if j not in (a, b)] + [neu]; z = True; break
                if z: break
        zu = [k for k in K if k[0][0] == k[-1][0]]; auf = [k for k in K if k[0][0] != k[-1][0]]; naht = []
        while auf:                                                                                        # die zwei nächsten offenen Enden verbinden
            E = [(j, e, k[e][1]) for j, k in enumerate(auf) for e in (0, -1)]
            d, u, v = min(((math.hypot(p[2][0] - q[2][0], p[2][1] - q[2][1]), p, q) for a, p in enumerate(E) for q in E[a + 1:]), key=lambda m: m[0])
            naht.append((d, u[2], v[2]))
            if u[0] == v[0]: zu.append(auf[u[0]]); auf = [k for j, k in enumerate(auf) if j != u[0]]; continue
            A, B = auf[u[0]], auf[v[0]]
            if u[1] == 0: A = A[::-1]
            if v[1] == -1: B = B[::-1]
            auf = [k for j, k in enumerate(auf) if j not in (u[0], v[0])] + [A + B]
        ring = [Polygon([q for _, q in k]) for k in zu if len(k) > 3]
        ring = [g if g.is_valid else make_valid(g) for g in ring]
        if not ring: continue
        g = unary_union(ring)
        loch = [Polygon([q for _, q in N if q]) for N in innen if len(N) > 3 and N[0][0] == N[-1][0] and all(q for _, q in N)]
        if loch: g = g.difference(unary_union([h if h.is_valid else make_valid(h) for h in loch]))
        x0, z0, x1, z1 = g.bounds
        ks = [k for k in REGS if k[0] * REG < x1 and (k[0] + 1) * REG > x0 and k[1] * REG < z1 and (k[1] + 1) * REG > z0]
        inR = [round(d) for d, p, q in naht if ork(p) in REGS or ork(q) in REGS or ork(((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) in REGS]
        print('  offen', i, name, 'Ketten', len(K), 'Nähte m', [round(d) for d, _, _ in naht][:8], 'davon in Spielregionen', inR, round(g.area / 1e6, 3), 'km²', '-> weggelassen' if max(inR, default=0) > 300 else '', flush=True)
        if max(inR, default=0) <= 300: out.append((name, [(g, ks)]))                                     # längere Naht im Spiel: gerades, falsches Ufer
    return out


proR = {}
for name, pgs in list(fehlt.values()) + offene(PAD, fehlt):
    for pg, ks in pgs:
        for k in ks:
            try: q = pg.intersection(box(k[0] * REG, k[1] * REG, (k[0] + 1) * REG, (k[1] + 1) * REG))
            except Exception: continue
            if q.is_empty or q.area < 120: continue
            proR.setdefault(k, []).append(q)


def dm(v): return int(round(v * 10))


def ring_out(coords, ox, oz):
    out = []; last = None
    for x, y in coords:
        p = (dm(x - ox), dm(y - oz))
        if p != last: out.extend(p); last = p
    if len(out) >= 4 and out[0] == out[-2] and out[1] == out[-1]: out = out[:-2]
    return out


def polys(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    if hasattr(g, 'geoms'): return [p for x in g.geoms for p in polys(x)]
    return []


for f in os.listdir(OUT):
    if f.endswith('.json'): os.remove(os.path.join(OUT, f))
idx = []; tot = 0
for k, qs in sorted(proR.items()):
    u = unary_union(qs).simplify(1.0); ox, oz = k[0] * REG, k[1] * REG; w = []
    for pg in polys(u):
        if pg.area < 150: continue
        w.append({'o': ring_out(list(pg.exterior.coords), ox, oz), 'h': [ring_out(list(r.coords), ox, oz) for r in pg.interiors if Polygon(r).area > 60]})
    if not w: continue
    s = json.dumps({'water': w}, separators=(',', ':')); open(os.path.join(OUT, f'{k[0]}_{k[1]}.json'), 'w').write(s)
    idx.append([k[0], k[1]]); tot += len(s)
json.dump(idx, open(os.path.join(OUT, 'index.json'), 'w'), separators=(',', ':'))
print('Regionen', len(idx), round(tot / 1e6, 2), 'MB', flush=True)
