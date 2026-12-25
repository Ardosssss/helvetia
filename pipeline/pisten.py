"""Pisten der Landesflughäfen Zürich und Genf aus OpenStreetMap (ODbL) -> ../flugzeuge/pisten.json für src/flugzeuge.js.

Übernommen: Wege mit aeroway=runway und ref (z. B. «14/32») innerhalb der Flugplätze LSZH und LSGG (lokaler Auszug ../data/ch.osm.pbf),
die Lage der Flugplätze aus aeroway=aerodrome (icao) und ihre Höhe aus dem Tag ele; fehlt ein Flugplatz im Auszug (Genf), gelten Lage an der Piste und Höhe nach AIP.
Jede Piste ergibt zwei Pistenenden: Name (Pistennummer), Schwelle x/z und Richtung beim Start/bei der Landung (vom Anfangs- zum Endpunkt des Wegs oder umgekehrt,
je nachdem, welche Richtung zur Pistennummer passt), Länge. Koordinaten in Metern im Spielsystem (x = (lon - 8.225) * 76300, z = -(lat - 46.81) * 111200).
Aufruf: python3 pisten.py
"""
import json, math, os, osmium

HIER = os.path.dirname(os.path.abspath(__file__))
PBF = os.path.join(HIER, '..', 'data', 'ch.osm.pbf')
ZIEL = os.path.join(HIER, '..', 'flugzeuge', 'pisten.json')
ICAO = ('LSZH', 'LSGG')

def xy(lon, lat): return ((lon - 8.225) * 76300, -(lat - 46.81) * 111200)
def zahl(s):
    try: return float((s or '').split()[0].replace(',', '.'))
    except (ValueError, IndexError): return None

plaetze, pisten = {}, []
for o in osmium.FileProcessor(PBF, osmium.osm.NODE | osmium.osm.WAY).with_locations().with_areas():
    t = o.tags
    if t.get('aeroway') == 'aerodrome' and t.get('icao') in ICAO:
        if o.is_area():
            pts = [xy(n.lon, n.lat) for ring in o.outer_rings() for n in ring]
            if pts: plaetze[t['icao']] = {'x': sum(p[0] for p in pts) / len(pts), 'z': sum(p[1] for p in pts) / len(pts), 'ele': zahl(t.get('ele')), 'name': t.get('name')}
        elif o.type_str() == 'n':
            x, z = xy(o.location.lon, o.location.lat); plaetze.setdefault(t['icao'], {'x': x, 'z': z, 'ele': zahl(t.get('ele')), 'name': t.get('name')})
    if o.type_str() == 'w' and t.get('aeroway') == 'runway' and '/' in (t.get('ref') or ''):
        try: pts = [xy(n.lon, n.lat) for n in o.nodes]
        except osmium.InvalidLocationError: continue
        if len(pts) >= 2: pisten.append((t['ref'], pts[0], pts[-1]))

ERSATZ = {'LSGG': {'lon': 6.109, 'lat': 46.238, 'ele': 430.0, 'name': 'Aéroport de Genève'}}   # fehlt im Auszug (Fläche reicht über die Landesgrenze): Lage an der Piste, Höhe nach AIP (430 m)
for icao, e in ERSATZ.items():
    if icao not in plaetze: x, z = xy(e['lon'], e['lat']); plaetze[icao] = {'x': x, 'z': z, 'ele': e['ele'], 'name': e['name']}
out = []
for icao, p in plaetze.items():
    enden = []
    for ref, a, b in pisten:
        if math.hypot(a[0] - p['x'], a[1] - p['z']) > 5000: continue
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L < 1500: continue
        r1, r2 = ref.split('/')[:2]; peil = math.degrees(math.atan2(b[0] - a[0], -(b[1] - a[1]))) % 360   # Peilung von a nach b (Norden = -z)
        n1 = int(''.join(c for c in r1 if c.isdigit()) or 0) * 10
        ab = abs((peil - n1 + 180) % 360 - 180) < 45                                                     # a ist die Schwelle von r1
        s1, s2 = (a, b) if ab else (b, a); ux, uz = (s2[0] - s1[0]) / L, (s2[1] - s1[1]) / L
        enden.append({'n': r1, 'x': round(s1[0], 1), 'z': round(s1[1], 1), 'ux': round(ux, 5), 'uz': round(uz, 5), 'L': round(L)})
        enden.append({'n': r2, 'x': round(s2[0], 1), 'z': round(s2[1], 1), 'ux': round(-ux, 5), 'uz': round(-uz, 5), 'L': round(L)})
    out.append({'icao': icao, 'name': p['name'], 'x': round(p['x']), 'z': round(p['z']), 'ele': p['ele'], 'pisten': enden})
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
json.dump({'quelle': 'OpenStreetMap-Mitwirkende, ODbL; aeroway=runway, aeroway=aerodrome', 'f': out}, open(ZIEL, 'w'), separators=(',', ':'), ensure_ascii=False)
for f in out: print(f['icao'], f['ele'], [(e['n'], e['L']) for e in f['pisten']])
