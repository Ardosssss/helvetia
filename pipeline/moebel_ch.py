"""Strassenmoeblierung fuer die ganze Schweiz aus OpenStreetMap (ODbL) -> ../moebel/{ix}_{iz}.json, je Region (8 km).

Lage aus OSM. Form und Farbe zeichnet das Spiel genaehert in Schweizer Normalausfuehrung (src/moebel.js); Punkte auf der Spielfahrbahn
rueckt es an den Rand, Signale stellt es rechts der Fahrtrichtung zur naeheren Kreuzung.
Eintrag: [typ, x, z, a], x/z in Dezimetern relativ zur Region (ix*8000, iz*8000).
typ: 1 Strassenlampe (highway=street_lamp; a = Hoehe in dm aus height, 0 = unbekannt, negativ = Wandarm nach support/lamp_mount),
     2 Sitzbank (amenity=bench; a = Blickrichtung in Grad + 1 aus direction, 0 = unbekannt; + 1000 ohne Lehne, backrest=no),
     3 Hydrant (emergency=fire_hydrant, nur ueber Flur: ohne fire_hydrant:type = underground/wall/pipe; a = Farbe 0 rot, 1 gelb, 2 gruen, 3 blau, 4 grau),
     4 Wanderwegweiser (tourism=information + information=guidepost),
     5 Bushaltestelle (highway=bus_stop; a = 1 mit Unterstand, shelter=yes),
     6 Signal Kein Vortritt (highway=give_way), 7 Signal Stop (highway=stop),
     8 Abfalleimer (amenity=waste_basket), 9 Briefkasten (amenity=post_box), 10 Poller (barrier=bollard),
     11 Sammelstelle (amenity=recycling mit recycling_type=container; a = Zahl der Sorten aus recycling:*=yes, hoechstens 6),
     12 Fussgaengerstreifen (highway=crossing bzw. crossing=* mit crossing:markings = zebra/yes/ladder..., crossing = zebra/marked oder
        crossing_ref = zebra; nicht bei crossing:markings = no). Das Spiel zeichnet die gelben Balken quer ueber die naechste Spielfahrbahn,
     13 Lichtsignal (highway=traffic_signals). Das Spiel stellt je Zufahrt der Strassen am Knoten einen Ampelmast rechts vor die Kreuzung,
     14 Bahnuebergang (railway=level_crossing) mit belegten Schranken oder Lichtern; a = Schranke (crossing:barrier) 1 half/yes, 2 double_half,
        3 full, 0 keine; + 8 mit Licht (crossing:light=yes; bei Schranken immer). Ohne Angabe zu Schranke und Licht nicht uebernommen,
     15 Spielgeraet (playground=*, Punkte; Linien und Flaechen am Schwerpunkt, Richtung der laengsten Kante); a = Geraet + 32 x (Richtung in Grad + 1,
        0 = unbekannt). Geraet: 1 Schaukel (swing, basketswing), 2 Rutsche, 3 Sandkasten, 4 Spielturm (structure, playhouse), 5 Federtier,
        6 Wippe, 7 Klettergeruest, 8 Karussell (roundabout, basketrotator), 9 Kletterlandschaft (climbingwall). Nicht im Umgebungsfeld Beromuenster,
     16 Veloabstellplatz (amenity=bicycle_parking, ohne shed/building/underground; a = Plaetze aus capacity, 0 = unbekannt),
     17 Robidog (vending_machine, vending=excrement_bags), 18 Parkuhr (parking_tickets), 19 Billettautomat (public_transport_tickets),
     20 anderer Automat (drinks, food, sweets, coffee, snacks, newspapers, cigarettes), 21 Ladestation (amenity=charging_station),
     22 Picknicktisch (leisure=picnic_table; nicht im Umgebungsfeld Beromuenster), 23 Feuer- bzw. Grillstelle (leisure=firepit, amenity=bbq),
     24 Informationstafel (information=board), 25 Hochsitz (amenity=hunting_stand), 26 Abfallsammelstelle (amenity=waste_disposal).
Weggelassen im Gebiet der Strassenmoeblierung Beromuenster (ort/moebel.json, Ausdehnung plus 200 m) die Typen 1, 3, 5-9 und im Umgebungsfeld
(8.14-8.24 / 47.16-47.25, ort/umgebung.json) die Baenke."""
import os, re, json, math, collections
import osmium
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'moebel'); os.makedirs(OUT, exist_ok=True)
wx = lambda lon: (lon - 8.225) * 76300
wz = lambda lat: -(lat - 46.81) * 111200
_m = json.load(open(os.path.join(ROOT, 'ort', 'moebel.json')))
_P = [v for k in ('lampen', 'hydranten', 'abfall', 'post', 'halt', 'signale') for v in _m[k]]
MOEB = (min(p[0] for p in _P) - 200, max(p[0] for p in _P) + 200, min(p[1] for p in _P) - 200, max(p[1] for p in _P) + 200)
UMG = (wx(8.14), wx(8.24), wz(47.25), wz(47.16))
inbox = lambda b, x, z: b[0] < x < b[1] and b[2] < z < b[3]
FARBE = {'red': 0, 'yellow': 1, 'green': 2, 'blue': 3, 'grey': 4, 'gray': 4, 'silver': 4}
DIR = {'N': 0, 'NNE': 22, 'NE': 45, 'ENE': 67, 'E': 90, 'ESE': 112, 'SE': 135, 'SSE': 157, 'S': 180, 'SSW': 202, 'SW': 225, 'WSW': 247, 'W': 270, 'WNW': 292, 'NW': 315, 'NNW': 337}
def zahl(v, lo, hi):
    try: f = float(str(v).replace(',', '.').replace('m', '').strip()); return f if lo <= f <= hi else None
    except (TypeError, ValueError): return None
def typ(t):
    hw = t.get('highway'); am = t.get('amenity')
    if hw == 'street_lamp':
        if t.get('support') == 'suspension' or t.get('lamp_mount') == 'suspension': return None
        h = zahl(t.get('height'), 2, 20); wand = t.get('support') in ('wall_mounted', 'wall') or t.get('lamp_mount') in ('wall', 'wall_mounted')
        return 1, (-1 if wand else 1) * int(round((h or 0) * 10)) or (-1 if wand else 0)
    if am == 'bench':
        d = t.get('direction'); g = DIR.get((d or '').upper()); g = g if g is not None else zahl(d, 0, 360)
        return 2, (int(round(g)) % 360 + 1 if g is not None else 0) + (1000 if t.get('backrest') == 'no' else 0)
    if t.get('emergency') == 'fire_hydrant':
        if (t.get('fire_hydrant:type') or t.get('fire_hydrant:position') or '') in ('underground', 'wall', 'pipe', 'pond', 'sidewalk_underground'): return None
        return 3, FARBE.get((t.get('colour') or '').lower(), 0)
    if t.get('tourism') == 'information' and t.get('information') == 'guidepost': return 4, 0
    if hw == 'bus_stop': return 5, 1 if t.get('shelter') == 'yes' else 0
    if hw == 'give_way': return 6, 0
    if hw == 'stop': return 7, 0
    if am == 'waste_basket': return 8, 0
    if am == 'post_box': return 9, 0
    if am == 'bicycle_parking':
        if t.get('bicycle_parking') in ('shed', 'building', 'underground', 'floor') or t.get('covered') == 'yes' or t.get('location') in ('underground', 'indoor'): return None
        c = zahl(t.get('capacity'), 1, 200); return 16, int(c) if c else 0
    if am == 'vending_machine':
        v = (t.get('vending') or '').split(';')[0]
        if t.get('indoor') == 'yes' or t.get('level') not in (None, '0'): return None
        return {'excrement_bags': (17, 0), 'parking_tickets': (18, 0), 'public_transport_tickets': (19, 0)}.get(v) or ((20, 0) if v in ('drinks', 'food', 'sweets', 'coffee', 'snacks', 'newspapers', 'cigarettes') else None)
    if am == 'charging_station': return 21, 0
    if t.get('leisure') == 'picnic_table': return 22, 0
    if t.get('leisure') == 'firepit' or am == 'bbq': return 23, 0
    if t.get('information') == 'board' and t.get('indoor') != 'yes': return 24, 0
    if am == 'hunting_stand': return 25, 0
    if am == 'waste_disposal': return 26, 0
    if t.get('barrier') == 'bollard': return 10, 0
    if hw == 'traffic_signals': return 13, 0
    if t.get('railway') == 'level_crossing':
        b = {'half': 1, 'yes': 1, 'double_half': 2, 'full': 3}.get(t.get('crossing:barrier'), 0); li = t.get('crossing:light') == 'yes' or b > 0
        return (14, b + (8 if li else 0)) if b or li else None
    if hw == 'crossing' or t.get('crossing'):
        mk = (t.get('crossing:markings') or '').lower()
        if mk in ('no', 'surface', 'pictograms', 'dashes', 'lines'): return None
        if mk.startswith(('zebra', 'yes', 'ladder')) or t.get('crossing') in ('zebra', 'marked') or t.get('crossing_ref') == 'zebra': return 12, 0
        return None
    if am == 'recycling' and t.get('recycling_type') == 'container':
        return 11, max(1, min(6, sum(1 for k, v in t if k.startswith('recycling:') and v == 'yes')))
    return None
reg = collections.defaultdict(list); st = collections.Counter()
for o in osmium.FileProcessor(os.path.join(ROOT, 'data', 'ch.osm.pbf'), osmium.osm.NODE):
    t = o.tags
    if not t: continue
    r = typ(t)
    if not r: continue
    k, a = r; x, z = wx(o.location.lon), wz(o.location.lat)
    if k in (1, 3, 5, 6, 7, 8, 9) and inbox(MOEB, x, z) or k in (2, 22) and inbox(UMG, x, z): st['Beromuenster'] += 1; continue
    ix, iz = math.floor(x / 8000), math.floor(z / 8000)
    reg[(ix, iz)].append([k, round((x - ix * 8000) * 10), round((z - iz * 8000) * 10), a]); st[k] += 1
GER = {'swing': 1, 'basketswing': 1, 'slide': 2, 'sandpit': 3, 'structure': 4, 'playhouse': 4, 'springy': 5, 'seesaw': 6, 'climbingframe': 7, 'roundabout': 8, 'basketrotator': 8, 'climbingwall': 9}
for o in osmium.FileProcessor(os.path.join(ROOT, 'data', 'ch.osm.pbf'), osmium.osm.NODE | osmium.osm.WAY).with_locations().with_filter(osmium.filter.KeyFilter('playground')):
    g = GER.get(o.tags.get('playground'))
    if not g: continue
    if o.is_node(): x, z, ang = wx(o.location.lon), wz(o.location.lat), 0
    elif o.is_way():
        try: P = [(wx(n.lon), wz(n.lat)) for n in o.nodes]
        except Exception: continue
        if len(P) < 2: continue
        x, z = sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P)
        a, b = max(zip(P, P[1:]), key=lambda e: math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]))
        ang = int(round(math.degrees(math.atan2(b[0] - a[0], -(b[1] - a[1]))))) % 360 + 1      # Kompassrichtung der laengsten Kante
    else: continue
    if inbox(UMG, x, z): st['Beromuenster'] += 1; continue
    ix, iz = math.floor(x / 8000), math.floor(z / 8000)
    reg[(ix, iz)].append([15, round((x - ix * 8000) * 10), round((z - iz * 8000) * 10), g + 32 * ang]); st[15] += 1
for f in os.listdir(OUT):
    if f.endswith('.json'): os.remove(os.path.join(OUT, f))
for (ix, iz), m in reg.items():
    json.dump({'quelle': 'OpenStreetMap-Mitwirkende, ODbL', 'm': m}, open(os.path.join(OUT, f'{ix}_{iz}.json'), 'w'), separators=(',', ':'))
print(dict(sorted(st.items(), key=lambda kv: str(kv[0]))), len(reg), 'Regionen')
