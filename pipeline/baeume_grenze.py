#!/usr/bin/env python3
"""Bäume aus OpenStreetMap jenseits der Landesgrenze (ODbL) als Ergänzung zu baeume/ (pipeline/baeume_osm.py).

baeume_osm.py liest den Schweizer Auszug, der an der Grenze endet. Dieses Skript nimmt aus dem Auszug mit Randzone (planet.osm.ch
switzerland-padded.osm.pbf) die natural=tree, die im Schweizer Auszug fehlen, in den Spielregionen (w/index.json), mit denselben Regeln wie
baeume_osm.py (Abgleich mit r/*.trz: kein gemessener Baum näher als 5 m, nicht im dichten Bestand; Höhe, Nadel/Laub und Krone wie dort) und
hängt sie an die Regionsdateien in ../baeume/ an (neue Regionen werden angelegt, baeume/index.json neu geschrieben).
  cd pipeline && python3 baeume_grenze.py <switzerland-padded.osm.pbf> <w/index.json> <Ordner für r/*.trz>"""
import os, sys, json, math, zlib, subprocess
from collections import defaultdict
import numpy as np
import osmium
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geo import wx, wz, REG
from baeume_osm_regeln import nadel, zahl, hoehe

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PAD, IDX, TRZ = sys.argv[1], sys.argv[2], sys.argv[3]
OUT = os.path.join(ROOT, 'baeume'); os.makedirs(TRZ, exist_ok=True)
REGS = {(q[0], q[1]): (len(q) > 3 and q[3]) for q in json.load(open(IDX))['regions']}

ch = set()
for o in osmium.FileProcessor(os.path.join(ROOT, 'data', 'ch.osm.pbf'), osmium.osm.NODE).with_filter(osmium.filter.TagFilter(('natural', 'tree'))):
    ch.add(o.id)
osm = defaultdict(list)
for o in osmium.FileProcessor(PAD, osmium.osm.NODE).with_filter(osmium.filter.TagFilter(('natural', 'tree'))):
    if o.id in ch: continue
    x, z = wx(o.location.lon), wz(o.location.lat); k = (math.floor(x / REG), math.floor(z / REG))
    if k not in REGS: continue
    t = {kk: v for kk, v in o.tags}; n = nadel(t)
    osm[k].append((x, z, hoehe(t, n, o.id), n, zahl(t.get('diameter_crown'), 2, 24) / 2))
print('Bäume im Schweizer Auszug', len(ch), 'jenseits der Grenze in Spielregionen', sum(len(v) for v in osm.values()), 'in', len(osm), 'Regionen', flush=True)


def erkannte(ix, iz):
    if not REGS.get((ix, iz)): return np.zeros((0, 2))
    f = os.path.join(TRZ, f'{ix}_{iz}.trz')
    if not os.path.exists(f):
        subprocess.run(['curl', '-s', '-f', '-m', '300', '--retry', '3', '-A', 'helvetia-geodaten/1.0 (Spielprojekt; Fassadenfarben)', '-o', f, f'https://pub-fb46c74520864c0ab68934bf502da03f.r2.dev/r/{ix}_{iz}.trz'])
    if not os.path.exists(f): return np.zeros((0, 2))
    raw = zlib.decompress(open(f, 'rb').read()); h = np.frombuffer(raw, '<u4', 2)
    if h[0] != 0x31455254: return np.zeros((0, 2))
    nC = int(h[1]); dr = np.frombuffer(raw, '<u4', nC * 4, 8).reshape(nC, 4).astype(np.int64); U = np.frombuffer(raw, '<u2', offset=8 + nC * 16).reshape(-1, 3)
    P = np.zeros((len(U), 2))
    for ck, n, off, _ in dr:
        ci, cj, o = ck & 255, ck >> 8, off // 3; P[o:o + n, 0] = ci * 400 + U[o:o + n, 0] / 4; P[o:o + n, 1] = cj * 400 + U[o:o + n, 1] / 4   # off zählt u16-Werte
    return P + [ix * REG, iz * REG]


idx = {(q[0], q[1]): q[2] for q in json.load(open(os.path.join(OUT, 'index.json')))}
neu = weg_nah = weg_dicht = 0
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
    f = os.path.join(OUT, f'{ix}_{iz}.json'); alt = json.load(open(f))['t'] if os.path.exists(f) else []
    open(f, 'w').write(json.dumps({'t': alt + out}, separators=(',', ':'))); idx[(ix, iz)] = (len(alt) + len(out)) // 4; neu += len(out) // 4
json.dump([[k[0], k[1], v] for k, v in sorted(idx.items())], open(os.path.join(OUT, 'index.json'), 'w'), separators=(',', ':'))
print('angehängt', neu, 'Bäume; weg: derselbe Baum', weg_nah, 'dichter Bestand', weg_dicht, '; Regionen gesamt', len(idx), flush=True)
