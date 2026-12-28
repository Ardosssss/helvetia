"""Schiffslinien aus OpenStreetMap (ODbL) -> ../schiffe/faehren.json fuer die Kursschiffe im Spiel (src/schiffe.js).

Uebernommen: Wege mit route=ferry (Kursschiffe, Faehren). Mit dem Auszug samt Randzone auch die Linien ganz jenseits der Grenze (Konstanz-Meersburg, Comersee ...);
dann mit der Regionsliste als zweitem Argument nur Linien mit mindestens einem Punkt in den Spielregionen (ausserhalb behaelt das Schiff im Spiel seine
letzte Wasserhoehe). Im Schweizer Auszug fehlen die Punkte jenseits der Grenze; Linien wie Lausanne-Evian fallen dort ganz weg.
Eintrag: [art, name, x0, z0, x1, z1, ...], Koordinaten in Dezimetern im Spielsystem (x = (lon - 8.225) * 76300, z = -(lat - 46.81) * 111200).
art: Bit 0 Autofaehre (motor_vehicle bzw. motorcar = yes/designated); Bits 1 bis 3 Land fuer die Fahne am Heck: 0 Schweiz, 1 Deutschland, 2 Frankreich,
3 Italien, 4 Oesterreich. Zuerst nach dem Betreiber (operator). Ohne Betreiber: Schweiz, wenn ein Ende der Linie in der Schweiz liegt, sonst das Land des Anfangs
(land_osm.py).
Punkte ausgeduennt (Douglas-Peucker, 3 m); das Spiel unterteilt selbst.
Aufruf: python3 faehren.py [auszug.osm.pbf [index.json]]
"""
import json, math, os, re, unicodedata, osmium

HIER = os.path.dirname(os.path.abspath(__file__))
import sys
PBF = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HIER, '..', 'data', 'ch.osm.pbf')   # Auszug; mit Randzone (planet.osm.ch switzerland-padded) auch jenseits der Grenze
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

REG = {(r[0], r[1]) for r in json.load(open(sys.argv[2]))['regions']} if len(sys.argv) > 2 else None
from land_osm import laender
LAND = laender(PBF); NR = {'CH': 0, 'LI': 0, 'DE': 1, 'FR': 2, 'IT': 3, 'AT': 4}
BETREIBER = [(0, 'generale de navigation|sbs schifffahrt|schweizerische'), (1, 'bodensee-schiffsbetriebe|stadtwerke konstanz|cms schifffahrt|giess|schifffahrtsbetrieb held|meersburger|katamaran-reederei|baumann|stenzel|bad sackingen'),
             (2, 'bateaux du leman'), (3, 'navigazione (lago di como|lago maggiore|isole|laghi)|gestione navigazione')]
def land(t, w):
    op = ''.join(c for c in unicodedata.normalize('NFD', (t.get('operator') or '').lower()) if not unicodedata.combining(c))
    if op:
        for la, mu in BETREIBER:
            if re.search(mu, op): return la, 'operator'
    a, b = (NR[LAND(n.lon, n.lat)] for n in (w.nodes[0], w.nodes[-1]))
    return 0 if op or not a or not b else a, 'lage'

class H(osmium.SimpleHandler):
    def __init__(self): super().__init__(); self.out = []; self.n = 0; self.weg = 0; self.info = []
    def way(self, w):
        t = w.tags
        if t.get('route') != 'ferry': return
        try: P = [xy(n.lon, n.lat) for n in w.nodes]
        except osmium.InvalidLocationError: return
        if len(P) < 2: return
        if REG and not any((math.floor(x / 8000), math.floor(z / 8000)) in REG for x, z in P): self.weg += 1; return
        P = dp(P, 3.0)
        Q = P
        auto = 1 if t.get('motor_vehicle') in ('yes', 'designated') or t.get('motorcar') in ('yes', 'designated') else 0
        name = t.get('name') or ''; la, wie = land(t, w)
        if la or wie == 'operator': self.info.append((la, wie, auto, name, t.get('operator') or '', round(w.nodes[0].lon, 3), round(w.nodes[0].lat, 3)))
        self.out.append([auto + 2 * la, name] + [v for x, z in Q for v in (round(x * 10), round(z * 10))]); self.n += 1

h = H(); h.apply_file(PBF, locations=True, idx='flex_mem')
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
json.dump({'quelle': 'OpenStreetMap-Mitwirkende, ODbL; route=ferry', 'w': h.out}, open(ZIEL, 'w'), separators=(',', ':'), ensure_ascii=False)
L = sum(sum(math.hypot((e[2 + i * 2 + 2] - e[2 + i * 2]) / 10, (e[2 + i * 2 + 3] - e[2 + i * 2 + 1]) / 10) for i in range((len(e) - 2) // 2 - 1)) for e in h.out)
print('Linien', h.n, 'Laenge km', round(L / 1000), 'Datei kB', os.path.getsize(ZIEL) // 1024)
print('ganz ausserhalb der Regionen, weggelassen:', h.weg)
for k in range(5): print(['CH', 'DE', 'FR', 'IT', 'AT'][k], sum(1 for e in h.out if e[0] >> 1 == k))
if os.environ.get('LISTE'): [print(i) for i in sorted(h.info)]
