"""Wasserfälle aus OpenStreetMap (ODbL) -> ../wasserfall/faelle.json für src/wasserfall.js.

Übernommen: Punkte und Linien mit waterway=waterfall oder natural=waterfall in der Schweiz (lokaler Auszug ../data/ch.osm.pbf).
Punkt: [x, z, höhe, breite, rx, rz, name]   Linie: [x0, z0, x1, z1, höhe, rx, rz, name]
  x, z, höhe, breite in Dezimetern im Spielsystem (x = (lon - 8.225) * 76300, z = -(lat - 46.81) * 111200); höhe/breite 0 = unbekannt (Tag height/width).
  rx, rz: Fliessrichtung * 1000, vom Gewässer (waterway=river/stream/...), auf dem der Punkt liegt (OSM-Gewässer sind in Fliessrichtung gezeichnet); 0, 0 = unbekannt.
Aufruf: python3 wasserfaelle.py
"""
import json, math, os, re, osmium

HIER = os.path.dirname(os.path.abspath(__file__))
PBF = os.path.join(HIER, '..', 'data', 'ch.osm.pbf')
ZIEL = os.path.join(HIER, '..', 'wasserfall', 'faelle.json')
GEW = {'river', 'stream', 'canal', 'brook', 'ditch', 'torrent', 'drain'}

def xy(lon, lat): return ((lon - 8.225) * 76300, -(lat - 46.81) * 111200)
def zahl(s):
    m = re.search(r'[\d.]+', (s or '').replace(',', '.'))
    try: return float(m.group(0)) if m else 0.0
    except ValueError: return 0.0
def ist_fall(t): return t.get('waterway') == 'waterfall' or t.get('natural') == 'waterfall'

class Punkte(osmium.SimpleHandler):
    def __init__(self): super().__init__(); self.P = {}; self.L = []
    def node(self, n):
        if ist_fall(n.tags): x, z = xy(n.location.lon, n.location.lat); self.P[n.id] = [x, z, zahl(n.tags.get('height')), zahl(n.tags.get('width')), 0.0, 0.0, n.tags.get('name', '')]
    def way(self, w):
        if not ist_fall(w.tags): return
        try: A = [xy(n.lon, n.lat) for n in w.nodes]
        except osmium.InvalidLocationError: return
        if len(A) >= 2: self.L.append([A[0][0], A[0][1], A[-1][0], A[-1][1], zahl(w.tags.get('height')), 0.0, 0.0, w.tags.get('name', '')])

class Richtung(osmium.SimpleHandler):                     # Fliessrichtung der Punkte auf einem Gewässer
    def __init__(self, P): super().__init__(); self.P = P
    def way(self, w):
        if w.tags.get('waterway') not in GEW: return
        ids = [n.ref for n in w.nodes]
        if not any(i in self.P for i in ids): return
        try: A = [xy(n.lon, n.lat) for n in w.nodes]
        except osmium.InvalidLocationError: return
        for k, i in enumerate(ids):
            if i not in self.P or self.P[i][4] or self.P[i][5]: continue
            a, b = (A[k], A[k + 1]) if k + 1 < len(A) else (A[k - 1], A[k]) if k > 0 else (None, None)
            if a is None: continue
            dx, dz = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dz)
            if l > 0: self.P[i][4], self.P[i][5] = dx / l, dz / l

h = Punkte(); h.apply_file(PBF, locations=True)
r = Richtung(h.P); r.apply_file(PBF, locations=True)
P = [[round(p[0] * 10), round(p[1] * 10), round(p[2] * 10), round(p[3] * 10), round(p[4] * 1000), round(p[5] * 1000), p[6]] for p in h.P.values()]
L = [[round(l[0] * 10), round(l[1] * 10), round(l[2] * 10), round(l[3] * 10), round(l[4] * 10), 0, 0, l[7]] for l in h.L]
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
json.dump({'quelle': 'OpenStreetMap-Mitwirkende, ODbL; waterway=waterfall, natural=waterfall', 'p': P, 'l': L}, open(ZIEL, 'w'), ensure_ascii=False, separators=(',', ':'))
mitR = sum(1 for p in P if p[4] or p[5])
print(len(P), 'Punkte, davon', mitR, 'mit Fliessrichtung,', sum(1 for p in P if p[2]), 'mit Höhe;', len(L), 'Linien;', os.path.getsize(ZIEL), 'Bytes')
