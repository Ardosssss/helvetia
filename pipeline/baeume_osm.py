#!/usr/bin/env python3
"""Bäume aus OpenStreetMap (natural=tree, ODbL) als Ergänzung zu den Einzelbäumen aus swissSURFACE3D (r/*.trz, trees.py und baeume_ch.py).

Die Kronenerkennung im Oberflächenmodell verfehlt viele Strassen- und Parkbäume: Die Befliegung war teils ohne Laub, Kronen nahe an
Gebäuden fallen in den ausgesparten 2-m-Rand (Bahnhofstrasse Zürich: 25 Alleebäume in OSM, 7 erkannte Bäume im Umkreis von 60 m).
Übernommen wird ein OSM-Baum nur, wenn
- kein erkannter Baum näher als 5 m steht (derselbe Baum; OSM-Punkte liegen oft 3 bis 6 m neben der gemessenen Kronenspitze), und
- im Umkreis von 8 m höchstens 2 erkannte Bäume stehen (dichter Bestand ist schon da).
Höhe aus height (2 bis 40 m), sonst genähert: Naturdenkmal/markanter Baum 20 m, Parkbaum 14 m, Allee- und Stadtbaum 12 m, sonst 11 m, Nadelbaum
+3 m, je Baum 85 bis 115 % (fest aus der OSM-Nummer). Nadelbaum aus leaf_type=needleleaved oder Gattung/Art (Nadelholz-Gattungen),
Kronendurchmesser aus diameter_crown (2 bis 24 m), sonst 0 (das Spiel nimmt die Krone aus der Höhe).
Benötigt die r/*.trz der Regionen (lesend von R2 geladen, Ordner als 1. Argument) und data/ch.osm.pbf.
Ergebnis: ../baeume/{ix}_{iz}.json {"t": [x, z, h, k, ...]} mit x, z in Dezimetern relativ zur Region (ix*8000, iz*8000), h Höhe in dm,
k = Nadelbaum (1) + 2 x Kronenradius in dm; ../baeume/index.json [[ix, iz, Zahl], ...].
  cd pipeline && python3 baeume_osm.py <ordner mit {ix}_{iz}.trz>"""
import os, sys, json, math, re, zlib, glob
from collections import defaultdict
import numpy as np
import osmium
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geo import wx, wz, REG

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
TRZ = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'r')
OUT = os.path.join(ROOT, 'baeume'); os.makedirs(OUT, exist_ok=True)
NADEL = {'abies', 'picea', 'pinus', 'larix', 'taxus', 'cedrus', 'thuja', 'pseudotsuga', 'juniperus', 'sequoiadendron', 'sequoia',
         'tsuga', 'chamaecyparis', 'cupressus', 'metasequoia', 'taxodium', 'cryptomeria', 'araucaria', 'ginkgo_no'}


def zahl(s, lo, hi):
    if not s: return 0
    m = re.match(r'\s*([0-9]+(?:[.,][0-9]+)?)\s*(m|cm)?\s*$', s)
    if not m: return 0
    v = float(m.group(1).replace(',', '.')) / (100 if m.group(2) == 'cm' else 1)
    return v if lo <= v <= hi else 0


def nadel(t):
    if t.get('leaf_type') == 'needleleaved': return 1
    if t.get('leaf_type') == 'broadleaved': return 0
    for k in ('genus', 'species', 'genus:la', 'species:la'):
        v = (t.get(k) or '').strip().lower().split(' ')[0]
        if v in NADEL: return 1
    return 0


# 1. OSM-Bäume je Region
osm = defaultdict(list)
for o in osmium.FileProcessor(os.path.join(ROOT, 'data', 'ch.osm.pbf'), osmium.osm.NODE).with_filter(osmium.filter.TagFilter(('natural', 'tree'))):
    t = {k: v for k, v in o.tags}; x, z = wx(o.location.lon), wz(o.location.lat); n = nadel(t)
    h = zahl(t.get('height'), 2, 40)
    if not h:
        d = t.get('denotation', ''); h = 20 if d in ('natural_monument', 'landmark') else 14 if d == 'park' else 12 if d in ('avenue', 'urban') else 11
        h = (h + 3 * n) * (.85 + .3 * ((o.id * 2654435761) % 1000) / 999)
    r = zahl(t.get('diameter_crown'), 2, 24) / 2
    osm[(math.floor(x / REG), math.floor(z / REG))].append((x, z, h, n, r))
print('OSM-Bäume', sum(len(v) for v in osm.values()), 'in', len(osm), 'Regionen', flush=True)


# 2. Abgleich mit den erkannten Bäumen
def erkannte(ix, iz):
    f = os.path.join(TRZ, f'{ix}_{iz}.trz')
    if not os.path.exists(f): return np.zeros((0, 2))
    raw = zlib.decompress(open(f, 'rb').read()); h = np.frombuffer(raw, '<u4', 2)
    if h[0] != 0x31455254: return np.zeros((0, 2))
    nC = int(h[1]); dr = np.frombuffer(raw, '<u4', nC * 4, 8).reshape(nC, 4); U = np.frombuffer(raw, '<u2', offset=8 + nC * 16).reshape(-1, 3)
    P = np.zeros((len(U), 2))
    for ck, n, off, _ in dr:
        ci, cj, o = ck & 255, ck >> 8, off // 3; P[o:o + n, 0] = ci * 400 + U[o:o + n, 0] / 4; P[o:o + n, 1] = cj * 400 + U[o:o + n, 1] / 4   # off zählt u16-Werte
    return P + [ix * REG, iz * REG]


idx = []; tot = 0; weg_nah = weg_dicht = 0; groesse = 0
for f in glob.glob(os.path.join(OUT, '*_*.json')): os.remove(f)
for (ix, iz), L in sorted(osm.items()):
    P = erkannte(ix, iz); G = defaultdict(list)
    for i, (x, z) in enumerate(P): G[(int(x // 8), int(z // 8))].append(i)
    out = []
    for x, z, h, n, r in L:
        gi, gj = int(x // 8), int(z // 8); nah = 1e9; dicht = 0
        for a in (gi - 1, gi, gi + 1):
            for b in (gj - 1, gj, gj + 1):
                for i in G.get((a, b), ()):
                    d = math.hypot(P[i, 0] - x, P[i, 1] - z); nah = min(nah, d); dicht += d < 8
        if nah < 5: weg_nah += 1; continue
        if dicht > 2: weg_dicht += 1; continue
        out += [round((x - ix * REG) * 10), round((z - iz * REG) * 10), round(h * 10), n + 2 * round(r * 10)]
    if not out: continue
    s = json.dumps({'t': out}, separators=(',', ':')); open(os.path.join(OUT, f'{ix}_{iz}.json'), 'w').write(s)
    idx.append([ix, iz, len(out) // 4]); tot += len(out) // 4; groesse += len(s)
json.dump(idx, open(os.path.join(OUT, 'index.json'), 'w'), separators=(',', ':'))
print('übernommen', tot, 'in', len(idx), 'Regionen,', round(groesse / 1e6, 1), 'MB; weg: derselbe Baum', weg_nah, 'dichter Bestand', weg_dicht, flush=True)
