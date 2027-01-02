#!/usr/bin/env python3
"""Sonnenuhren aus OpenStreetMap (ODbL, display=sundial) für src/sonnenuhr.js, samt Inschrift, wo eine erfasst ist.
Nur Regionen des Spiels. Aufruf: INDEX=<Regionenindex> PBF=<Auszug> python3 sonnenuhr.py -> ../media/sonnenuhr.json: [[x, z, Art, Inschrift oder "", Wand oder fehlend], ...]; Art 0 am Boden oder auf einem Sockel, 1 an einer Wand, 3 unbekannt (entscheidet das Spiel am Ort).
Wand [x, z, Normale x, z, Höhe m, Hausmitte x, z]: nächste nach Süden schauende Kante (bis 6 m, bei unbekannter Art 2 m) eines Hauses, das nur OpenStreetMap kennt (data/bld, grenzbauten/); die übrigen Hauswände findet das Spiel selbst."""
import collections, json, math, os, re
import osmium
from geo import wx, wz, REG
ART = {'wall': 1, 'wall_mounted': 1, 'garage': 1, 'ground': 0, 'pedestal': 0, 'pole': 0, 'column': 0}
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); _h = {}
def haeuser(k):
    if k not in _h:
        L = []
        for f in (f'data/bld/{k[0]}_{k[1]}.json', f'grenzbauten/{k[0]}_{k[1]}.json'):
            p = os.path.join(ROOT, f)
            if os.path.exists(p): d = json.load(open(p)); L += d if isinstance(d, list) else d.get('bld', [])
        _h[k] = [(b[0] / 10 - b[3] / 10, [(k[0] * REG + p / 10, k[1] * REG + q / 10) for p, q in zip(b[5::2], b[6::2])]) for b in L]
    return _h[k]
def fronten(P):                                                              # gerade Fronten aus mehreren Kanten wie wandFronten in src/front.js: je Kante (Anfang, Ende) der Front
    n = len(P); E = [(P[i], P[(i + 1) % n]) for i in range(n)]; l = [math.dist(a, b) for a, b in E]; F = list(E)
    def gerade(i, j): (a, b), (c, d) = E[i], E[j]; return l[i] > .05 and l[j] > .05 and ((b[0] - a[0]) * (d[0] - c[0]) + (b[1] - a[1]) * (d[1] - c[1])) / l[i] / l[j] > .99
    for i in range(n):
        if gerade(i - 1, i) or not gerade(i, (i + 1) % n): continue
        Q = [i]
        while len(Q) < n and gerade(Q[-1], (Q[-1] + 1) % n): Q.append((Q[-1] + 1) % n)
        while len(Q) > 1:
            e = 1; a = E[Q[0]][0]
            for m in range(2, len(Q) + 1):
                b = E[Q[m - 1]][1]; L = math.dist(a, b)
                if L <= .5 or any(abs((E[c][1][0] - a[0]) * (b[1] - a[1]) - (E[c][1][1] - a[1]) * (b[0] - a[0])) / L >= .2 for c in Q[:m - 1]): break
                e = m
            for c in Q[:e]: F[c] = (a, E[Q[e - 1]][1])
            Q = Q[e:]
    return F
def wand(x, z, maxd):
    best = None
    for h, P in haeuser((math.floor(x / REG), math.floor(z / REG))):
        if h < 2.6 or min(p[0] for p in P) > x + maxd or max(p[0] for p in P) < x - maxd or min(p[1] for p in P) > z + maxd or max(p[1] for p in P) < z - maxd: continue
        F = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:] + P[:1]))
        for a, b in sorted(set(fronten(P))):
            dx, dz = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dz)
            if l < 1.6: continue
            nx, nz = (dz / l, -dx / l) if F > 0 else (-dz / l, dx / l); e = min(.5, .8 / l); t = min(1 - e, max(e, ((x - a[0]) * dx + (z - a[1]) * dz) / l / l)); d = math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); n = math.floor(l / 3.4 + .5)
            if n > 1: t = min(n - 1, max(1, math.floor(t * n + .5))) / n         # auf den Mauerpfeiler zwischen zwei Fensterachsen (Teilung wie in src/c_zone.js)
            px, pz = a[0] + dx * t, a[1] + dz * t
            if nz >= .3 and d < maxd and (best is None or d < best[0]): best = (d, [round(px, 2), round(pz, 2), round(nx, 3), round(nz, 3), round(h, 1), round(sum(p[0] for p in P) / len(P), 1), round(sum(p[1] for p in P) / len(P), 1)])
    if not best: return None
    w = best[1]; v = 0                                                      # zwei Grundrisse knapp übereinander: auf die äussere, gleich gerichtete Wand
    for h, P in haeuser((math.floor(x / REG), math.floor(z / REG))):
        for a, b in zip(P, P[1:] + P[:1]):
            dx, dz = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dz)
            if l < 1 or abs(dx * w[2] + dz * w[3]) > .2 * l: continue
            t = ((w[0] - a[0]) * dx + (w[1] - a[1]) * dz) / l / l; s = (a[0] + dx * t - w[0]) * w[2] + (a[1] + dz * t - w[1]) * w[3]
            if 0 < t < 1 and v < s < .8: v = s
    w[0] = round(w[0] + w[2] * v, 2); w[1] = round(w[1] + w[3] * v, 2); return w
if __name__ == '__main__':
    L, Z = [], collections.Counter(); R = {tuple(q[:2]) for q in json.load(open(os.environ['INDEX']))['regions']}
    for n in osmium.FileProcessor(os.environ['PBF'], osmium.osm.NODE).with_filter(osmium.filter.KeyFilter('display')):
        t = n.tags
        if t.get('display') != 'sundial' or not n.location.valid(): continue
        if t.get('indoor', 'no') != 'no': Z['Innenraum'] += 1; continue
        x, z = round(wx(n.location.lon), 1), round(wz(n.location.lat), 1)
        if (math.floor(x / REG), math.floor(z / REG)) not in R: Z['ausserhalb'] += 1; continue
        if any(math.hypot(e[0] - x, e[1] - z) < 1 for e in L): Z['doppelt'] += 1; continue
        a = ART.get(t.get('support'), 3); s = re.sub(r'\s+', ' ', t.get('inscription', '')).strip(' "«»„“”'); Z['Art %d' % a] += 1; Z['Inschrift'] += 0 < len(s) <= 60
        w = wand(x, z, 6 if a == 1 else 2) if a else None; Z['Wand nur OSM'] += w is not None; s = s if len(s) <= 60 else ''; L.append([x, z, a] + ([s, w] if w else [s] if s else []))
    json.dump(L, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'media', 'sonnenuhr.json'), 'w'), separators=(',', ':'), ensure_ascii=False); print(len(L), dict(Z)); print([e[3] for e in L if len(e) > 3 and e[3]])
