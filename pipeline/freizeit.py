"""Sportplaetze und Schwimmbecken fuer die ganze Schweiz aus OpenStreetMap (ODbL) -> ../freizeit/{ix}_{iz}.json, je Region (8 km).

p: Sportplaetze (leisure=pitch, Flaechen) als kleinstes umschliessendes Rechteck: [sport, cx, cz, winkel_mrad, laenge_dm, breite_dm];
   Winkel der Laengsachse gegen +x. sport: 1 soccer, 2 tennis, 3 basketball, 4 beachvolleyball, 5 volleyball, 6 table_tennis, 7 multi.
   Das Spiel stellt darauf Tore, Netze, Koerbe bzw. Tische (src/freizeit.js, genaehert).
b: Schwimmbecken (leisure=swimming_pool, Flaechen; ohne indoor/covered/location=indoor und ohne building) als Umriss [x0, z0, x1, z1, ...],
   auf 0,15 m vereinfacht; Loecher weggelassen. Nicht im Umgebungsfeld Beromuenster (8.14-8.24 / 47.16-47.25), dort gilt ort/umgebung.json.
Koordinaten in Dezimetern relativ zur Region (ix*8000, iz*8000)."""
import os, json, math, collections
import osmium
from shapely.geometry import Polygon
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'freizeit'); os.makedirs(OUT, exist_ok=True)
wx = lambda lon: (lon - 8.225) * 76300
wz = lambda lat: -(lat - 46.81) * 111200
UMG = (wx(8.14), wx(8.24), wz(47.25), wz(47.16))
SPORT = {'soccer': 1, 'tennis': 2, 'basketball': 3, 'beachvolleyball': 4, 'volleyball': 5, 'table_tennis': 6, 'multi': 7}
reg = collections.defaultdict(lambda: {'p': [], 'b': []}); st = collections.Counter()
class Hd(osmium.SimpleHandler):
    def area(self, a):
        t = a.tags; le = t.get('leisure')
        if le not in ('pitch', 'swimming_pool'): return
        try: rings = [[(wx(n.lon), wz(n.lat)) for n in r] for r in a.outer_rings()]
        except Exception: return
        for R in rings:
            if len(R) < 4: continue
            P = Polygon(R)
            if not P.is_valid: P = P.buffer(0)
            if P.is_empty or P.geom_type != 'Polygon': continue
            c = P.centroid; ix, iz = math.floor(c.x / 8000), math.floor(c.y / 8000); x0, z0 = ix * 8000, iz * 8000
            if le == 'pitch':
                s = SPORT.get((t.get('sport') or '').split(';')[0])
                if not s or P.area < (2 if s == 6 else 20): continue
                Q = list(P.minimum_rotated_rectangle.exterior.coords)[:4]
                e1 = (Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]); e2 = (Q[2][0] - Q[1][0], Q[2][1] - Q[1][1])
                l1, l2 = math.hypot(*e1), math.hypot(*e2); e, L, W = (e1, l1, l2) if l1 >= l2 else (e2, l2, l1)
                reg[(ix, iz)]['p'].append([s, round((c.x - x0) * 10), round((c.y - z0) * 10), round(math.atan2(e[1], e[0]) * 1000), round(L * 10), round(W * 10)]); st['Platz %d' % s] += 1
            else:
                if t.get('indoor') not in (None, 'no') or t.get('covered') not in (None, 'no') or t.get('location') in ('indoor', 'roof', 'underground') or t.get('building'): st['Becken innen'] += 1; continue
                if UMG[0] < c.x < UMG[1] and UMG[2] < c.y < UMG[3]: st['Becken Beromuenster'] += 1; continue
                if P.area < 3 or P.area > 5000: st['Becken Groesse'] += 1; continue
                S = P.simplify(.15); C = list(S.exterior.coords)[:-1]
                if len(C) < 3: continue
                reg[(ix, iz)]['b'].append([v for x, z in C for v in (round((x - x0) * 10), round((z - z0) * 10))]); st['Becken'] += 1
Hd().apply_file(os.path.join(ROOT, 'data', 'ch.osm.pbf'), locations=True)
for f in os.listdir(OUT):
    if f.endswith('.json'): os.remove(os.path.join(OUT, f))
for (ix, iz), d in reg.items():
    json.dump({'quelle': 'OpenStreetMap-Mitwirkende, ODbL', **d}, open(os.path.join(OUT, f'{ix}_{iz}.json'), 'w'), separators=(',', ':'))
print(dict(sorted(st.items())), len(reg), 'Regionen')
