"""Sportplaetze und Schwimmbecken fuer die ganze Schweiz aus OpenStreetMap (ODbL) -> ../freizeit/{ix}_{iz}.json, je Region (8 km).

p: Sportplaetze (leisure=pitch, Flaechen) als kleinstes umschliessendes Rechteck: [sport, cx, cz, winkel_mrad, laenge_dm, breite_dm];
   Winkel der Laengsachse gegen +x. sport: 1 soccer, 2 tennis, 3 basketball, 4 beachvolleyball, 5 volleyball, 6 table_tennis, 7 multi.
   Das Spiel stellt darauf Tore, Netze, Koerbe bzw. Tische (src/freizeit.js, genaehert).
b: Schwimmbecken (leisure=swimming_pool, Flaechen; ohne indoor/covered/location=indoor und ohne building) als Umriss [x0, z0, x1, z1, ...],
   auf 0,15 m vereinfacht; Loecher weggelassen. Nicht im Umgebungsfeld Beromuenster (8.14-8.24 / 47.16-47.25), dort gilt ort/umgebung.json.
s: Stege (man_made=pier, Wege): [art, breite_dm, x0, z0, x1, z1, ...]; art 1 Linie (Breite aus width, sonst 2 m, genaehert), 2 Flaeche (geschlossener
   Weg, Umriss), + 4 schwimmend (floating=yes). Auf 0,1 m vereinfacht. Das Spiel legt das Deck ueber den Wasserspiegel und macht es begehbar.
pp: Parkfelder (amenity=parking_space, Flaechen 5 bis 60 m2) als kleinstes umschliessendes Rechteck [art, cx, cz, winkel_mrad, laenge_dm, breite_dm];
   art 1 normal, 2 Behindertenparkplatz (parking_space=disabled). Das Spiel zeichnet die Umrandung (genaehert: weiss bzw. gelb, 12 cm).
f: Friedhoefe (landuse=cemetery, amenity=grave_yard, Flaechen) als Umriss [x0, z0, x1, z1, ...], auf 0,5 m vereinfacht, Loecher weggelassen.
   Das Spiel legt darin Grabreihen an (genaehert).
Koordinaten in Dezimetern relativ zur Region (ix*8000, iz*8000)."""
import os, json, math, collections
import osmium
from shapely.geometry import Polygon
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'freizeit'); os.makedirs(OUT, exist_ok=True)
import sys
PBF = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'data', 'ch.osm.pbf')   # Auszug; mit Randzone (planet.osm.ch switzerland-padded) auch jenseits der Grenze
wx = lambda lon: (lon - 8.225) * 76300
wz = lambda lat: -(lat - 46.81) * 111200
UMG = (wx(8.14), wx(8.24), wz(47.25), wz(47.16))
SPORT = {'soccer': 1, 'tennis': 2, 'basketball': 3, 'beachvolleyball': 4, 'volleyball': 5, 'table_tennis': 6, 'multi': 7}
reg = collections.defaultdict(lambda: {'p': [], 'b': [], 's': [], 'f': [], 'pp': []}); st = collections.Counter()
class Hd(osmium.SimpleHandler):
    def area(self, a):
        t = a.tags; le = t.get('leisure')
        if t.get('landuse') == 'cemetery' or t.get('amenity') == 'grave_yard': le = 'friedhof'
        if t.get('amenity') == 'parking_space' and t.get('location') not in ('underground', 'indoor', 'rooftop') and t.get('level') in (None, '0'): le = 'parkfeld'
        if le not in ('pitch', 'swimming_pool', 'friedhof', 'parkfeld'): return
        try: rings = [[(wx(n.lon), wz(n.lat)) for n in r] for r in a.outer_rings()]
        except Exception: return
        for R in rings:
            if len(R) < 4: continue
            P = Polygon(R)
            if not P.is_valid: P = P.buffer(0)
            if P.is_empty or P.geom_type != 'Polygon': continue
            c = P.centroid; ix, iz = math.floor(c.x / 8000), math.floor(c.y / 8000); x0, z0 = ix * 8000, iz * 8000
            if le == 'parkfeld':
                if not 5 <= P.area <= 60: continue
                Q = list(P.minimum_rotated_rectangle.exterior.coords)[:4]; e1 = (Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]); e2 = (Q[2][0] - Q[1][0], Q[2][1] - Q[1][1])
                l1, l2 = math.hypot(*e1), math.hypot(*e2); e, L, W = (e1, l1, l2) if l1 >= l2 else (e2, l2, l1)
                reg[(ix, iz)]['pp'].append([2 if t.get('parking_space') == 'disabled' else 1, round((c.x - x0) * 10), round((c.y - z0) * 10), round(math.atan2(e[1], e[0]) * 1000), round(L * 10), round(W * 10)]); st['Parkfeld'] += 1
                continue
            if le == 'friedhof':
                if P.area < 50: continue
                C = list(P.simplify(.5).exterior.coords)[:-1]
                if len(C) < 3: continue
                reg[(ix, iz)]['f'].append([v for x, z in C for v in (round((x - x0) * 10), round((z - z0) * 10))]); st['Friedhof'] += 1
                continue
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
Hd().apply_file(PBF, locations=True)
from shapely.geometry import LineString
for o in osmium.FileProcessor(PBF, osmium.osm.NODE | osmium.osm.WAY).with_locations().with_filter(osmium.filter.KeyFilter('man_made')):
    if not o.is_way(): continue
    t = o.tags
    if t.get('man_made') != 'pier' or t.get('location') in ('underground', 'indoor'): continue
    try: P = [(wx(n.lon), wz(n.lat)) for n in o.nodes]
    except Exception: continue
    if len(P) < 2: continue
    zu = len(P) > 3 and o.nodes[0].ref == o.nodes[-1].ref and t.get('area') != 'no'
    fl = 4 if t.get('floating') == 'yes' else 0
    try: w = float((t.get('width') or '').replace(',', '.').replace('m', '').strip())
    except ValueError: w = 2.0
    if not .8 <= w <= 30: w = 2.0
    G = Polygon(P) if zu else LineString(P)
    if zu and not G.is_valid: G = G.buffer(0)
    if G.is_empty or G.geom_type not in ('Polygon', 'LineString'): continue
    S = G.simplify(.1); C = list(S.exterior.coords)[:-1] if zu else list(S.coords)
    if len(C) < (3 if zu else 2): continue
    c = G.centroid; ix, iz = math.floor(c.x / 8000), math.floor(c.y / 8000); x0, z0 = ix * 8000, iz * 8000
    reg[(ix, iz)]['s'].append([(2 if zu else 1) + fl, round(w * 10)] + [v for x, z in C for v in (round((x - x0) * 10), round((z - z0) * 10))]); st['Steg ' + ('Flaeche' if zu else 'Linie') + (' schwimmend' if fl else '')] += 1
for f in os.listdir(OUT):
    if f.endswith('.json'): os.remove(os.path.join(OUT, f))
for (ix, iz), d in reg.items():
    json.dump({'quelle': 'OpenStreetMap-Mitwirkende, ODbL', **d}, open(os.path.join(OUT, f'{ix}_{iz}.json'), 'w'), separators=(',', ':'))
print(dict(sorted(st.items())), len(reg), 'Regionen')
# leere Regionsdateien gleich mit anlegen (sonst 404 im Spiel fuer Regionen ohne Eintraege)
import subprocess, sys
subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'leere_regionen.py')], check=False)
