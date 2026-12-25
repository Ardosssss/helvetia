"""Schiffslinien aus OpenStreetMap (ODbL) -> ../schiffe/faehren.json fuer die Kursschiffe im Spiel (src/schiffe.js).

Uebernommen: Wege mit route=ferry (Kursschiffe, Faehren) in der Schweiz und auf den Grenzseen, soweit ein Punkt in der Schweiz-Huelle liegt.
Eintrag: [art, name, x0, z0, x1, z1, ...], Koordinaten in Dezimetern im Spielsystem (x = (lon - 8.225) * 76300, z = -(lat - 46.81) * 111200).
art: 1 Autofaehre (motor_vehicle bzw. motorcar = yes/designated), 0 sonst. Punkte ausgeduennt (Douglas-Peucker, 3 m); das Spiel unterteilt selbst.
Aufruf: python3 faehren.py   (liest ../data/ch.osm.pbf)
"""
import json, math, os, osmium

HIER = os.path.dirname(os.path.abspath(__file__))
PBF = os.path.join(HIER, '..', 'data', 'ch.osm.pbf')
ZIEL = os.path.join(HIER, '..', 'schiffe', 'faehren.json')

def xy(lon, lat): return ((lon - 8.225) * 76300, -(lat - 46.81) * 111200)

def dp(P, eps):
    if len(P) < 3: return P
    a, b = P[0], P[-1]; dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz) or 1; best, bi = 0, 0
    for i in range(1, len(P) - 1):
        d = abs((P[i][0] - a[0]) * dz - (P[i][1] - a[1]) * dx) / L
        if d > best: best, bi = d, i
    if best < eps: return [a, b]
    return dp(P[:bi + 1], eps)[:-1] + dp(P[bi:], eps)

class H(osmium.SimpleHandler):
    def __init__(self): super().__init__(); self.out = []; self.n = 0
    def way(self, w):
        t = w.tags
        if t.get('route') != 'ferry': return
        try: P = [xy(n.lon, n.lat) for n in w.nodes]
        except osmium.InvalidLocationError: return
        if len(P) < 2: return
        P = dp(P, 3.0)
        Q = P
        auto = 1 if t.get('motor_vehicle') in ('yes', 'designated') or t.get('motorcar') in ('yes', 'designated') else 0
        name = t.get('name') or ''
        self.out.append([auto, name] + [v for x, z in Q for v in (round(x * 10), round(z * 10))]); self.n += 1

h = H(); h.apply_file(PBF, locations=True, idx='flex_mem')
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
json.dump({'quelle': 'OpenStreetMap-Mitwirkende, ODbL; route=ferry', 'w': h.out}, open(ZIEL, 'w'), separators=(',', ':'), ensure_ascii=False)
L = sum(sum(math.hypot((e[2 + i * 2 + 2] - e[2 + i * 2]) / 10, (e[2 + i * 2 + 3] - e[2 + i * 2 + 1]) / 10) for i in range((len(e) - 2) // 2 - 1)) for e in h.out)
print('Linien', h.n, 'Laenge km', round(L / 1000), 'Datei kB', os.path.getsize(ZIEL) // 1024)
