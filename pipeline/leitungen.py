"""Freileitungen und Seilbahnen aus OpenStreetMap (ODbL) -> ../leitung/{ix}_{iz}.json, je Region (8 km) die Linien, die sie beruehren.

Strom: power=line (Hochspannung, Gittermasten) und power=minor_line (Holz- oder Betonmasten); ohne Erdkabel (power=cable) und ohne Leitungen
innerhalb von Unterwerken (line=busbar/bay). Seilbahnen: aerialway = cable_car, gondola, mixed_lift, chair_lift, drag_lift, t-bar, j-bar,
platter, rope_tow. Jeder Punkt der Linie ist ein Mast bzw. eine Stuetze, bei Seilbahnen sind die Enden Stationen.
Eintrag: [art, spannung_kV, leiter, bauart, x0, z0, h0, x1, z1, h1, ...], Koordinaten in Dezimetern relativ zur Region, h = Masthoehe in dm
aus height (0 = unbekannt, das Spiel nimmt dann eine uebliche Hoehe), -1 = Station.
bauart (je Leitung die haeufigste Angabe ihrer Masten in OSM; Masten einer Leitung sind meist gleich gebaut, genaehert):
  Bits 0-2 design: 0 unbekannt, 1 barrel (Tonnenmast, drei Traversen), 2 donau / two-level (zwei Ebenen), 3 one-level (eine Ebene),
         4 four-level (vier Ebenen), 5 triangle/delta (Dreieck);
  Bit 3: Vollwandmast (structure = solid/tubular oder material = concrete bei Hochspannung) statt Gittermast;
  Bits 4-5 Material der Masten kleiner Leitungen: 0 unbekannt, 1 Holz, 2 Beton, 3 Stahl.
Feld 'u': Unterwerke (power=substation, Flaechen ab 400 m2) als kleinstes umschliessendes Rechteck [typ, cx, cz, winkel_mrad, laenge_dm, breite_dm];
  typ 1 Uebertragung (substation=transmission, auch mit distribution), 2 Verteilung/Bahnstrom/Kraftwerk/sonst. Das Spiel stellt eine genaeherte
  Ausstattung hinein (Portale, Sammelschienen, Transformatoren); OSM kennt nur die Flaeche.
Bei Seilbahnen: Feld spannung_kV = Plaetze je Kabine bzw. Sessel (aerialway:occupancy, 0 = unbekannt), Feld bauart = Abstand der Kabinen in m
  = 3600 s x Plaetze / Foerderleistung (aerialway:capacity) x Fahrgeschwindigkeit (genaehert: Gondelbahn 6 m/s, kuppelbare Sesselbahn 5 m/s,
  feste Sesselbahn 2,3 m/s); 0 = unbekannt.
art: 1 Hochspannung, 2 Niederspannung/Mittelspannung auf Masten, 4 Gondelbahn, 8 Sesselbahn, 16 Schlepplift, 32 Luftseilbahn (Pendelbahn)."""
import os, re, json, math, collections
import osmium
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'leitung'); os.makedirs(OUT, exist_ok=True)
import sys
PBF = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'data', 'ch.osm.pbf')   # Auszug; mit Randzone (planet.osm.ch switzerland-padded) auch jenseits der Grenze
wx = lambda lon: (lon - 8.225) * 76300
wz = lambda lat: -(lat - 46.81) * 111200
SEIL = {'cable_car': 32, 'gondola': 4, 'mixed_lift': 4, 'chair_lift': 8, 'drag_lift': 16, 't-bar': 16, 'j-bar': 16, 'platter': 16, 'rope_tow': 16}
def zahl(v, lo, hi):
    try: f = float(str(v).replace(',', '.').replace('m', '').strip()); return f if lo <= f <= hi else None
    except (TypeError, ValueError): return None
# 1) Masthoehen aus den Knoten (power=tower/pole, aerialway=pylon); dazu Einzelbauwerke:
#    Windkraftanlagen (power=generator, generator:source=wind), Funk- und Lichtmasten (man_made=mast) -> Feld 'p': [typ, hoehe_dm, rotor_dm, x, z]
#    typ 1 Windrad, Groesse (Nabenhoehe, Rotordurchmesser) nach dem Verzeichnis der Windenergieanlagen des BFE (geo.admin-Ebene
#      ch.bfe.windenergieanlagen, alle grossen Anlagen der Schweiz mit Rotordurchmesser und Nabenhoehe je Turbine):
#      - bis 8 km um eine BFE-Anlage: rotor:diameter bzw. height aus OSM, sonst die haeufigste Turbine der Anlage; ist height deutlich
#        hoeher als die Nabenhoehe der Anlage (> 1,25-fach), gilt height als Gesamthoehe (Nabe = height - Rotor/2);
#      - grosse Anlagen ausserhalb des Verzeichnisses (generator:output:electricity ab 0,5 MW, height ab 50 m oder rotor:diameter ab 40 m;
#        z. B. der neue Windpark Sur Grati) und alle ausserhalb der Schweiz (Landesgrenze BORDER aus src/a_core.js): OSM, sonst Rotor aus der
#        Leistung (60 m x MW^0,6, genaehert; 2 MW -> 91 m, 4,2 MW -> 142 m), sonst 80 m; height ueber 150 m gilt als Gesamthoehe;
#      - in der Schweiz weit weg von jeder BFE-Anlage: Kleinwindanlage (das BFE fuehrt alle grossen), OSM, sonst Nabe 12 m und Rotor 8 m (genaehert).
#      Der Rotorradius bleibt immer unter der Nabenhoehe. 2 Funkmast (sonst 30 m),
#    3 Lichtmast (sonst 18 m), 4 anderer Mast (sonst 20 m). Funktuerme und Kamine fehlen bewusst: meist schon Gebaeude in swissBUILDINGS3D.
hoehe = {}; punkte = collections.defaultdict(list); bau = {}
DESIGN = {'barrel': 1, 'donau': 2, 'two-level': 2, 'donau;one-level': 2, 'h-frame_two-level': 2, 'one-level': 3, 'portal': 3, 'h-frame': 3, 'four-level': 4,
          'triangle': 5, 'delta': 5, 'armless_triangle': 5, 'three-level': 1, 'asymmetric': 1}
MAT = {'wood': 1, 'concrete': 2, 'reinforced_concrete': 2, 'steel': 3, 'metal': 3}
def _bfe():
    f = os.path.join(ROOT, 'data', 'wea_bfe.json')
    if not os.path.exists(f):
        import urllib.request
        u = ('https://api3.geo.admin.ch/rest/services/api/MapServer/identify?geometryType=esriGeometryEnvelope&geometry=2480000,1070000,2840000,1300000'
             '&imageDisplay=1000,1000,96&mapExtent=2480000,1070000,2840000,1300000&tolerance=0&layers=all:ch.bfe.windenergieanlagen&returnGeometry=true&sr=2056&limit=200')
        q = urllib.request.Request(u, headers={'User-Agent': 'helvetia-geodaten/1.0 (Spielprojekt; Fassadenfarben)'})
        os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'wb').write(urllib.request.urlopen(q, timeout=60).read())
    out = []
    for r in json.load(open(f))['results']:
        E, N = r['geometry']['x'], r['geometry']['y']; y = (E - 2600000) / 1e6; x = (N - 1200000) / 1e6     # swisstopo-Naeherungsformel LV95 -> WGS84
        lon = (2.6779094 + 4.728982 * y + 0.791484 * y * x + 0.1306 * y * x * x - 0.0436 * y ** 3) * 100 / 36
        lat = (16.9023892 + 3.238272 * x - 0.270978 * y * y - 0.002528 * x * x - 0.0447 * y * y * x - 0.0140 * x ** 3) * 100 / 36
        T = collections.Counter(re.findall(r'<tur_diameter>([\d.]+)</tur_diameter><tur_hubheight>([\d.]+)</tur_hubheight>', r['attributes']['turbines']))
        if T: (d, h), _ = T.most_common(1)[0]; out.append((wx(lon), wz(lat), float(d), float(h), r['attributes']['fac_name']))
    return out
BFE = _bfe()
from shapely.geometry import Point, Polygon
_b = open(os.path.join(ROOT, 'src', 'a_core.js')).read(); _b = _b[_b.index('const BORDER = ') + 15:]; _b = _b[:_b.index(']]') + 2]
LAND = Polygon([(wx(a), wz(b)) for a, b in json.loads(_b)])
wind_st = collections.Counter()
def windrad(t, x, z):
    r0 = zahl(t.get('rotor:diameter') or t.get('rotor_diameter'), 2, 200); h0 = zahl(t.get('height'), 5, 260)
    m = re.match(r'\s*([\d.,]+)\s*(MW|kW|W)\b', t.get('generator:output:electricity') or '', re.I)
    P = float(m.group(1).replace(',', '.')) * {'mw': 1, 'kw': 1e-3, 'w': 1e-6}[m.group(2).lower()] if m else None   # Leistung in MW
    dm, f = min(((math.hypot(x - a, z - b), (a, b, d, h, n)) for a, b, d, h, n in BFE), default=(1e9, None))
    if dm <= 8000:
        r = r0 or f[2]; h = (h0 - r / 2 if h0 > f[3] * 1.25 else h0) if h0 else f[3]; wind_st['BFE-Anlage ' + f[4]] += 1
    elif (P or 0) >= .5 or (h0 or 0) >= 50 or (r0 or 0) >= 40 or not LAND.contains(Point(x, z)):
        r = r0 or (60 * P ** .6 if P and P >= .5 else 80); h = (h0 - r / 2 if h0 > 150 else h0) if h0 else r * 1.05
        wind_st['gross, nicht im BFE-Verzeichnis' if LAND.contains(Point(x, z)) else 'ausserhalb der Schweiz'] += 1
    else:
        r = r0 or 8; h = h0 or 12; wind_st['Kleinwindanlage' + (' (OSM-Masse)' if r0 or h0 else ' (genaehert)')] += 1
    if r / 2 >= h * .9: r = h * 1.2; wind_st['Rotor gekuerzt'] += 1
    return r, h
class Kn(osmium.SimpleHandler):
    def node(self, n):
        t = n.tags
        if t.get('power') in ('tower', 'pole', 'portal') or t.get('aerialway') == 'pylon':
            h = zahl(t.get('height'), 3, 140)
            if h: hoehe[n.id] = h
            d = DESIGN.get(t.get('design')); m = MAT.get(t.get('material')); sv = t.get('structure') in ('solid', 'tubular')
            if d or m or sv: bau[n.id] = (d or 0, sv, m or 0)
        typ = None
        if t.get('power') == 'generator' and t.get('generator:source') == 'wind':
            r, h = windrad(t, wx(n.location.lon), wz(n.location.lat)); typ = 1
        elif t.get('man_made') == 'mast':
            tt = t.get('tower:type') or ''; typ = 2 if 'communication' in tt else 3 if tt == 'lighting' else 4
            h = zahl(t.get('height'), 4, 300) or {2: 30, 3: 18, 4: 20}[typ]; r = 0
        if typ:
            x, z = wx(n.location.lon), wz(n.location.lat); ix, iz = math.floor(x / 8000), math.floor(z / 8000)
            punkte[(ix, iz)].append([typ, round(h * 10), round(r * 10), round((x - ix * 8000) * 10), round((z - iz * 8000) * 10)])
Kn().apply_file(PBF, locations=True)
# 1b) Unterwerke
uw = collections.defaultdict(list)
from shapely.geometry import Polygon
class Uw(osmium.SimpleHandler):
    def area(self, a):
        t = a.tags
        if t.get('power') != 'substation' or t.get('location') in ('underground', 'indoor') or t.get('building'): return
        try: rings = [[(wx(n.lon), wz(n.lat)) for n in r] for r in a.outer_rings()]
        except Exception: return
        for R in rings:
            if len(R) < 4: continue
            P = Polygon(R)
            if not P.is_valid: P = P.buffer(0)
            if P.is_empty or P.geom_type != 'Polygon' or P.area < 400: continue
            Q = list(P.minimum_rotated_rectangle.exterior.coords)[:4]; e1 = (Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]); e2 = (Q[2][0] - Q[1][0], Q[2][1] - Q[1][1])
            l1, l2 = math.hypot(*e1), math.hypot(*e2); e, L, W = (e1, l1, l2) if l1 >= l2 else (e2, l2, l1)
            c = P.centroid; ix, iz = math.floor(c.x / 8000), math.floor(c.y / 8000); typ = 1 if 'transmission' in (t.get('substation') or '') else 2
            uw[(ix, iz)].append([typ, round((c.x - ix * 8000) * 10), round((c.y - iz * 8000) * 10), round(math.atan2(e[1], e[0]) * 1000), round(L * 10), round(W * 10)])
Uw().apply_file(PBF, locations=True)
print('Unterwerke', sum(len(v) for v in uw.values()))
# 2) Linien
reg = collections.defaultdict(list); st = collections.Counter(); ab_seil = 0
fp = osmium.FileProcessor(PBF, osmium.osm.NODE | osmium.osm.WAY).with_locations().with_filter(osmium.filter.KeyFilter('power', 'aerialway'))
for o in fp:
    if not o.is_way(): continue
    t = o.tags; pw = t.get('power'); aw = t.get('aerialway')
    if pw in ('line', 'minor_line'):
        if t.get('line') in ('busbar', 'bay') or t.get('location') in ('underground', 'underwater'): st['ohne (Unterwerk/Kabel)'] += 1; continue
        kv = max([zahl(v, 100, 1e6) or 0 for v in (t.get('voltage') or '').split(';')] or [0]) / 1000
        art = 1 if pw == 'line' and (kv == 0 or kv >= 50) else 2
        lt = zahl((t.get('cables') or '').split(';')[0], 1, 24)
        leiter = int(lt) if lt else (6 if art == 1 else 3)
    elif aw in SEIL:
        art, leiter = SEIL[aw], 2
        occ = zahl(t.get('aerialway:occupancy'), 1, 200); cap = zahl(t.get('aerialway:capacity'), 50, 10000)
        kv = int(occ) if occ else 0                                        # Seilbahnen: Feld 2 = Plaetze je Kabine bzw. Sessel (0 = unbekannt)
        v = 6.0 if art == 4 else 5.0 if art == 8 and t.get('aerialway:detachable') == 'yes' else 2.3 if art == 8 else 0
        ab_seil = int(round(3600 * occ / cap * v)) if occ and cap and v and art in (4, 8) else 0   # Abstand der Kabinen in m aus Foerderleistung und Platzzahl
        if ab_seil and not 8 <= ab_seil <= 400: ab_seil = 0
        st['Seilbahn mit Plaetzen'] += bool(occ); st['Seilbahn mit Abstand'] += bool(ab_seil)
    else: continue
    try: P = [(wx(n.lon), wz(n.lat), n.ref) for n in o.nodes]
    except Exception: st['ohne Koordinaten'] += 1; continue
    if len(P) < 2: continue
    B = [bau[r] for _, _, r in P if r in bau]; ba = ab_seil if art >= 4 else 0
    if B and art in (1, 2):
        dz = collections.Counter(b[0] for b in B if b[0]); mz = collections.Counter(b[2] for b in B if b[2])
        d = dz.most_common(1)[0][0] if dz else 0; m = mz.most_common(1)[0][0] if mz else 0
        sv = sum(1 for b in B if b[1] or (art == 1 and b[2] == 2)) * 2 > len(B)
        ba = d | (8 if sv else 0) | (m << 4); st['Bauart ' + ('Hochspannung' if art == 1 else 'klein')] += 1
    H = []
    for i, (x, z, ref) in enumerate(P):
        if art >= 4 and i in (0, len(P) - 1): H.append(-1)
        else: H.append(round(hoehe.get(ref, 0) * 10))
    keys = {(math.floor(x / 8000), math.floor(z / 8000)) for x, z, _ in P}
    for ix, iz in keys:
        x0, z0 = ix * 8000, iz * 8000
        reg[(ix, iz)].append([art, round(kv), leiter, ba] + [v for (x, z, _), h in zip(P, H) for v in (round((x - x0) * 10), round((z - z0) * 10), h)])
    st[{1: 'Hochspannung', 2: 'Masten klein', 4: 'Gondelbahn', 8: 'Sesselbahn', 16: 'Schlepplift', 32: 'Luftseilbahn'}[art]] += 1
for k in set(reg) | set(punkte) | set(uw):
    ix, iz = k
    json.dump({'quelle': 'OpenStreetMap-Mitwirkende, ODbL', 'l': reg.get(k, []), 'p': punkte.get(k, []), 'u': uw.get(k, [])}, open(os.path.join(OUT, f'{ix}_{iz}.json'), 'w'), separators=(',', ':'))
print(dict(wind_st)); print(dict(st), len(set(reg) | set(punkte)), 'Regionen', len(hoehe), 'Masthoehen', collections.Counter(p[0] for v in punkte.values() for p in v))
