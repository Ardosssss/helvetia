#!/usr/bin/env python3
"""Strassen jenseits der Landesgrenze in den Spielregionen (OpenStreetMap, ODbL) -> ../grenzstrassen/{ix}_{iz}.json und ../grenzstrassen/index.json.

Wie grenzbauten.py: Der Schweizer OSM-Auszug endet an der Grenze, in den Spielregionen jenseits davon lagen keine Strassen (nur im Luftbild).
Aus dem Auszug mit Randzone (planet.osm.ch switzerland-padded.osm.pbf) alle highway-Wege, die im Schweizer Auszug fehlen, mit denselben Regeln
wie regions.py: Klassen und Breiten, ohne Flächen, lange Tunnel und kurze Tunnel kleiner Strassen weg, Fusswege nur als Brücke, ohne private
Wege und Zufahrten; geteilt an Knoten, die mehrere Wege haben (auch Schweizer Wege an der Grenze); Brücken als gerade Fahrbahn zwischen den
Widerlagern (Höhe aus dem Geländegitter der Region, r/{ix}_{iz}.json, lesend von R2); jedes Stück in die Region seiner Mitte, auf 0,35 m
vereinfacht. Eintrag wie roads in r/*.json: [Klasse, Flags, Name, Breite dm, y0 dm, y1 dm, x, z, ...], dazu names.
Das Spiel hängt sie beim Bau der Region an d.roads an (src/c_zone.js).
  cd pipeline && python3 grenzstrassen.py <switzerland-padded.osm.pbf> <w/index.json> <Ordner für r/*.json>"""
import os, sys, json, math, re, base64, heapq, urllib.request
from collections import defaultdict
import numpy as np
import osmium
from shapely.geometry import LineString
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geo import wx, wz, REG

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PAD, IDX, RJ = sys.argv[1], sys.argv[2], sys.argv[3]
OUT = os.path.join(ROOT, 'grenzstrassen'); os.makedirs(OUT, exist_ok=True); os.makedirs(RJ, exist_ok=True)
REGS = {(q[0], q[1]) for q in json.load(open(IDX))['regions']}
HW = {'motorway': 0, 'motorway_link': 0, 'trunk': 0, 'trunk_link': 0, 'primary': 1, 'primary_link': 1, 'secondary': 2, 'secondary_link': 2, 'tertiary': 3, 'tertiary_link': 3,
      'residential': 4, 'unclassified': 4, 'living_street': 4, 'service': 5, 'pedestrian': 6, 'footway': 7, 'path': 7, 'cycleway': 7, 'steps': 7}
DEFW = [9, 9, 8, 7, 5.6, 3.6, 5, 3]
LATT, NL = 25, 321


def num(s, d=None):
    if not s: return d
    m = re.match(r'\s*([\d.]+)', s)
    try: return float(m.group(1)) if m else d
    except ValueError: return d


def rkey(x, z): return (math.floor(x / REG), math.floor(z / REG))


# 1. Wege im Schweizer Auszug (Nummern) und Knotenzähler über alle Strassen mit Randzone
ch = set()
for o in osmium.FileProcessor(os.path.join(ROOT, 'data', 'ch.osm.pbf'), osmium.osm.WAY).with_filter(osmium.filter.KeyFilter('highway')):
    ch.add(o.id)
print('Strassen im Schweizer Auszug', len(ch), flush=True)
import array
alle = array.array('q'); fremd = array.array('q')
for o in osmium.FileProcessor(PAD, osmium.osm.WAY).with_filter(osmium.filter.KeyFilter('highway')):   # Knotenzähler: alle Strassenknoten, Knoten fehlender Wege
    t = o.tags
    if HW.get(t.get('highway')) is None or t.get('area') == 'yes': continue
    refs = [n.ref for n in o.nodes]; alle.extend(refs)
    if o.id not in ch: fremd.extend(refs)
A = np.frombuffer(alle, np.int64); F = np.unique(np.frombuffer(fremd, np.int64)); A = A[np.isin(A, F)]; u, cn = np.unique(A, return_counts=True)
KNOTEN = set(u[cn > 1].tolist()); del alle, fremd, A, F, u, cn
print('Knoten mit mehreren Wegen an fehlenden Strassen', len(KNOTEN), flush=True)
class Z:   # cnt[ref] wie in regions.py: > 1 heisst Knoten mehrerer Wege
    def __getitem__(self, r): return 2 if r in KNOTEN else 1
cnt = Z(); roads = []
for o in osmium.FileProcessor(PAD, osmium.osm.NODE | osmium.osm.WAY).with_locations().with_filter(osmium.filter.KeyFilter('highway')):
    if not o.is_way(): continue
    if o.id in ch: continue
    t = dict(o.tags); hw = t.get('highway'); c = HW.get(hw)
    if c is None or t.get('area') == 'yes': continue
    nd = [(n.ref, wx(n.lon), wz(n.lat)) for n in o.nodes if n.location.valid()]
    if len(nd) < 2: continue
    if not any(rkey(x, z) in REGS for _, x, z in nd[::4] + [nd[-1]]): continue
    tun = t.get('tunnel', 'no'); br = t.get('bridge', 'no') != 'no'
    one = t.get('oneway') == 'yes' or hw.startswith('motorway') or t.get('junction') == 'roundabout'
    name = t.get('name') or t.get('ref') or ''
    if tun not in ('no', 'building_passage'): continue
    if c == 7 and not br: continue
    if c == 5 and t.get('service') in ('driveway', 'parking_aisle', 'drive-through', 'emergency_access'): continue
    if c >= 5 and t.get('access') in ('private', 'no'): continue
    lanes = num(t.get('lanes')); w = num(t.get('width')) if c == 7 else None
    if w is None:
        if lanes: w = min(16, lanes * 3.2 + 0.8)
        elif hw.endswith('_link'): w = 5
        elif one and c <= 3: w = 6.6
        else: w = DEFW[c]
    roads.append((c, (1 if br else 0) | (2 if one else 0) | (4 if t.get('covered') == 'yes' else 0), name, w, nd))
print('Strassen jenseits der Grenze', len(roads), flush=True)

pieces = []
for c, fl, name, w, nd in roads:
    cur = [nd[0]]
    for i in range(1, len(nd)):
        cur.append(nd[i])
        if cnt[nd[i][0]] > 1 and i < len(nd) - 1: pieces.append([c, fl, name, w, cur, 0.0, 0.0]); cur = [nd[i]]
    if len(cur) > 1: pieces.append([c, fl, name, w, cur, 0.0, 0.0])
del roads


def plen(nd): return sum(math.hypot(nd[i + 1][1] - nd[i][1], nd[i + 1][2] - nd[i][2]) for i in range(len(nd) - 1))


# 2. Geländegitter der Regionen mit Brücken (r/*.json von R2, nur gelesen)
DEM = {}
def dem(k):
    if k in DEM: return DEM[k]
    f = os.path.join(RJ, f'{k[0]}_{k[1]}.json')
    try:
        if not os.path.exists(f):
            import subprocess
            subprocess.run(['curl', '-s', '-f', '-m', '180', '--retry', '3', '-A', 'helvetia-geodaten/1.0 (Spielprojekt; Fassadenfarben)', '-o', f, f'https://pub-fb46c74520864c0ab68934bf502da03f.r2.dev/r/{k[0]}_{k[1]}.json'], check=True)
        d = json.load(open(f))
    except Exception: DEM[k] = None; return None
    raw = base64.b64decode(d['dem']); out = np.zeros(NL * NL, np.float32); p = 0
    for r in range(NL):
        prev = 0
        for c in range(NL):
            u = 0; sh = 0
            while True:
                b = raw[p]; p += 1; u |= (b & 127) << sh; sh += 7
                if not b & 128: break
            prev += (u >> 1) ^ -(u & 1); out[r * NL + c] = prev / 10
    DEM[k] = out.reshape(NL, NL); return DEM[k]
def hdem(x, z):
    k = rkey(x, z); g = dem(k)
    if g is None: return 0.0
    fx = min(max((x - k[0] * REG) / LATT, 0), NL - 1.001); fz = min(max((z - k[1] * REG) / LATT, 0), NL - 1.001); i = int(fx); j = int(fz); fx -= i; fz -= j
    return float(g[j, i] * (1 - fx) * (1 - fz) + g[j, i + 1] * fx * (1 - fz) + g[j + 1, i] * (1 - fx) * fz + g[j + 1, i + 1] * fx * fz)


inc = defaultdict(list)
for i, p in enumerate(pieces): inc[p[4][0][0]].append(i); inc[p[4][-1][0]].append(i)
seen = set(); nb = 0
for i, p in enumerate(pieces):
    if not (p[1] & 1) or i in seen: continue
    comp = []; stack = [i]; seen.add(i)
    while stack:
        j = stack.pop(); comp.append(j)
        for end in (pieces[j][4][0][0], pieces[j][4][-1][0]):
            for k in inc[end]:
                if k not in seen and pieces[k][1] & 1: seen.add(k); stack.append(k)
    nodes = {}
    for j in comp:
        for q in (pieces[j][4][0], pieces[j][4][-1]): nodes[q[0]] = (q[1], q[2])
    anchors = [n for n in nodes if any(not (pieces[k][1] & 1) for k in inc[n]) or len(inc[n]) == 1] or list(nodes)[:1]
    adj = defaultdict(list)
    for j in comp:
        a, b = pieces[j][4][0][0], pieces[j][4][-1][0]; L = max(.1, plen(pieces[j][4])); adj[a].append((b, L)); adj[b].append((a, L))
    ws = defaultdict(float); acc = defaultdict(float)
    for a in anchors:
        ha = hdem(*nodes[a]); dist = {a: 0.0}; pq = [(0.0, a)]
        while pq:
            d, u = heapq.heappop(pq)
            if d > dist.get(u, 1e18): continue
            for v, L in adj[u]:
                if d + L < dist.get(v, 1e18): dist[v] = d + L; heapq.heappush(pq, (d + L, v))
        for n, d in dist.items():
            wgt = 1e9 if d < .01 else 1 / d; ws[n] += wgt; acc[n] += wgt * ha
    for j in comp:
        a, b = pieces[j][4][0][0], pieces[j][4][-1][0]
        pieces[j][5] = max(acc[a] / ws[a], hdem(*nodes[a])) if ws[a] else hdem(*nodes[a]); pieces[j][6] = max(acc[b] / ws[b], hdem(*nodes[b])) if ws[b] else hdem(*nodes[b])
    nb += 1
print('Stücke', len(pieces), 'Brückengruppen', nb, 'Regionen mit Gelände geladen', len(DEM), flush=True)


def dm(v): return int(round(v * 10))


RR = defaultdict(list)
for c, fl, name, w, nd, y0, y1 in pieces:
    xy = [(x, z) for _, x, z in nd]; L = plen(nd)
    if L < 0.5: continue
    ls = LineString(xy); m = ls.interpolate(L / 2); k = rkey(m.x, m.y)
    if k not in REGS: continue
    if c == 5 and L < 18 and cnt[nd[0][0]] + cnt[nd[-1][0]] < 4: continue
    RR[k].append((c, fl, name, w, y0, y1, list(ls.simplify(0.35, preserve_topology=False).coords)))

for f in os.listdir(OUT):
    if f.endswith('.json'): os.remove(os.path.join(OUT, f))
idx = []; tot = 0; n = 0
for k, L in sorted(RR.items()):
    ox, oz = k[0] * REG, k[1] * REG; names = []; nidx = {}; rout = []
    for c, fl, name, w, y0, y1, co in L:
        if name not in nidx: nidx[name] = len(names); names.append(name)
        ring = []; last = None
        for x, y in co:
            p = (dm(x - ox), dm(y - oz))
            if p != last: ring.extend(p); last = p
        if len(ring) < 4: continue
        rout.append([c, fl, nidx[name], dm(w), dm(y0) if fl & 1 else 0, dm(y1) if fl & 1 else 0] + ring)
    if not rout: continue
    s = json.dumps({'names': names, 'roads': rout}, separators=(',', ':'), ensure_ascii=False); open(os.path.join(OUT, f'{k[0]}_{k[1]}.json'), 'w').write(s)
    idx.append([k[0], k[1], len(rout)]); tot += len(s); n += len(rout)
json.dump(idx, open(os.path.join(OUT, 'index.json'), 'w'), separators=(',', ':'))
print('geschrieben', n, 'Stücke in', len(idx), 'Regionen,', round(tot / 1e6, 1), 'MB', flush=True)
