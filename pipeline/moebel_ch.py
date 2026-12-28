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
     24 Informationstafel (information=board), 25 Hochsitz (amenity=hunting_stand), 26 Abfallsammelstelle (amenity=waste_disposal),
     Verkehrsberuhigung als Knoten einer Fahrbahn (traffic_calming): 27 Verkehrsinsel (island), 28 Plateau (table, choked_table), 29 Schwelle (hump),
     30 kurze Schwelle (bump, mini_bumps), 31 Kissen (cushion); a = 0 Zweirichtung, sonst Einbahn-Fahrtrichtung in Grad + 1.
     32 Viehrost (barrier=cattle_grid), 33 Schlagbaum (barrier=lift_gate), als Knoten eines Wegs (auch track, path); a = Wegrichtung in Grad + 1.
Feld t: Tempo-Signale [x, z, fahrtrichtung_mrad, typ, wert]; typ 1 Hoechstgeschwindigkeit (CH:2.30[N] bzw. maxspeed), 2 «50 generell» (CH:2.30.1),
     3 Zonensignal (CH:2.59.1); Fahrtrichtung aus der Strassenseite (Rechtsverkehr), sonst forward/backward, sonst Winkel als Blickrichtung (genaehert).
Feld v: Velostreifen (cycleway, cycleway:both, cycleway:right, cycleway:left = lane; ohne Bruecken und Tunnel) [art, seite, x0, z0, x1, z1, ...] in Wegrichtung
     (oneway=-1 umgedreht); art 1 unterbrochene Linie (advisory oder ohne Angabe), 2 durchgezogen (exclusive), + 4 Einbahnstrasse, + 8 Busspur
     (busway[:both|:right|:left]=lane oder bus:lanes/psv:lanes mit designated am Rand); seite 1 rechts, -1 links.
Feld l: Laeden und Gaststaetten mit Namen (Erdgeschoss, nicht im Umgebungsfeld Beromuenster) [x, z, art, name, strasse?] (strasse aus addr:street); art 1 Laden (shop), 2 Gaststaette
     (restaurant, cafe, bar, pub, fast_food, ice_cream), 3 Apotheke, 4 Bank, 5 Post, 6 Hotel; Flaechen am Mittelpunkt der Eckpunkte.
Feld tw: Trottoirs an der Strasse (sidewalk=both/left/right/yes/separate bzw. sidewalk:<seite>=yes/separate an primary bis residential, ohne Bruecken
     und Tunnel) [seiten, x0, z0, x1, z1, ...] in Wegrichtung; seiten 1 rechts, 2 links, 3 beide. Bei separate liegt das Trottoir im Spiel am Fahrbahnrand;
     die Geometrie der separat erfassten Wege (footway=sidewalk) wird nicht verwendet.
Feld pf: Richtungspfeile (turn:lanes bei Einbahn, turn:lanes:forward/backward) [x, z, fahrtrichtung_mrad, haelfte (0 ganze Breite, 1 rechte Haelfte), n,
     code je Spur von links]: Punkt 15 m vor dem Wegende in Fahrtrichtung; code 1 links, 2 geradeaus, 4 rechts, 8 leicht links, 16 leicht rechts (Summe), 0 ohne Pfeil.
Feld hn: Namen der Bushaltestellen (typ 5 mit name) [x, z, name], gleiche Lage wie der Eintrag in m.
Feld o: Ortstafeln (traffic_sign=city_limit mit name) [x, z, fahrtrichtung_mrad, blau, name, zweite_zeile]; Fahrtrichtung des einfahrenden Verkehrs
     (traffic_sign:direction bzw. direction forward/backward, sonst zum gleichnamigen place-Knoten bis 6 km, sonst zum naechsten Ort bis 2,5 km);
     blau = Hauptstrasse (trunk, primary oder secondary mit Nummer), sonst weiss (genaehert). Zweite Zeile: Gemeindezusatz (Gde ..., Commune de ...) oder Zusatz in Klammern.
Weggelassen im Gebiet der Strassenmoeblierung Beromuenster (ort/moebel.json, Ausdehnung plus 200 m) die Typen 1, 3, 5-9 und im Umgebungsfeld
(8.14-8.24 / 47.16-47.25, ort/umgebung.json) die Baenke.
Aufruf: python3 moebel_ch.py [auszug.osm.pbf]; mit dem Auszug mit Randzone (planet.osm.ch switzerland-padded.osm.pbf) auch jenseits der Grenze."""
import os, re, json, math, collections
import osmium
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'moebel'); os.makedirs(OUT, exist_ok=True)
import sys
PBF = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'data', 'ch.osm.pbf')   # Auszug; mit Randzone (planet.osm.ch switzerland-padded) auch jenseits der Grenze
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
reg = collections.defaultdict(list); ort = collections.defaultdict(list); hname = collections.defaultdict(list); st = collections.Counter()
for o in osmium.FileProcessor(PBF, osmium.osm.NODE):
    t = o.tags
    if not t: continue
    r = typ(t)
    if not r: continue
    k, a = r; x, z = wx(o.location.lon), wz(o.location.lat)
    if k in (1, 3, 5, 6, 7, 8, 9) and inbox(MOEB, x, z) or k in (2, 22) and inbox(UMG, x, z): st['Beromuenster'] += 1; continue
    ix, iz = math.floor(x / 8000), math.floor(z / 8000)
    e = [k, round((x - ix * 8000) * 10), round((z - iz * 8000) * 10), a]; reg[(ix, iz)].append(e); st[k] += 1
    if k == 5 and t.get('name'): hname[(ix, iz)].append([e[1], e[2], t.get('name').strip()]); st['Haltestellenname'] += 1
GER = {'swing': 1, 'basketswing': 1, 'slide': 2, 'sandpit': 3, 'structure': 4, 'playhouse': 4, 'springy': 5, 'seesaw': 6, 'climbingframe': 7, 'roundabout': 8, 'basketrotator': 8, 'climbingwall': 9}
for o in osmium.FileProcessor(PBF, osmium.osm.NODE | osmium.osm.WAY).with_locations().with_filter(osmium.filter.KeyFilter('playground')):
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
# Ortstafeln (traffic_sign=city_limit, mit name): Strasse unter der Tafel, Fahrtrichtung des einfahrenden Verkehrs zum gleichnamigen Ortskern
def tempo(t):                                      # Tempo-Signal: (typ, wert); 1 Hoechstgeschwindigkeit 2.30, 2 «50 generell» 2.30.1, 3 Zonen-Signal 2.59.1
    ts = t.get('traffic_sign') or ''
    m = re.search(r'CH:2\.30\[(\d+)\]', ts)
    if m: return 1, int(m.group(1))
    if 'CH:2.30.1' in ts: return 2, 50
    if re.search(r'CH:2\.59\.1', ts): m = re.search(r'CH:2\.59\.1a?\[(\d+)\]', ts); return 3, int(m.group(1)) if m else 30
    if re.search(r'(^|;)\s*(maxspeed|CH:2\.30)\s*(;|$)', ts) and (t.get('maxspeed') or '').isdigit(): return 1, int(t.get('maxspeed'))
    return None
ORT, PLACE, PL = collections.defaultdict(list), collections.defaultdict(list), []   # ORT: Knoten -> Tafeln (Ortstafel und/oder Tempo-Signal)
KALM = {}                                         # Verkehrsberuhigung auf der Fahrbahn: Knoten -> [typ, x, z, einbahn-richtung]
KTYP = {'island': 27, 'table': 28, 'choked_table': 28, 'hump': 29, 'bump': 30, 'cushion': 31, 'mini_bumps': 30}
BTYP = {'cattle_grid': 32, 'lift_gate': 33}             # Viehrost, Schlagbaum: Knoten eines Wegs, a = Wegrichtung in Grad + 1
for o in osmium.FileProcessor(PBF, osmium.osm.NODE).with_filter(osmium.filter.KeyFilter('traffic_sign', 'place', 'traffic_calming', 'barrier')):
    t = o.tags; x, z = wx(o.location.lon), wz(o.location.lat)
    kt = KTYP.get(t.get('traffic_calming')) or BTYP.get(t.get('barrier'))
    if kt: KALM[o.id] = [kt, x, z, None]
    tw = tempo(t)
    if tw: ORT[o.id].append({'x': x, 'z': z, 'art': 'tempo', 'typ': tw[0], 'wert': tw[1], 'dir': (t.get('traffic_sign:direction') or t.get('direction') or '').lower()})
    if 'city_limit' in (t.get('traffic_sign') or ''):
        if t.get('name'): ORT[o.id].append({'x': x, 'z': z, 'name': t.get('name').strip(), 'dir': (t.get('traffic_sign:direction') or t.get('direction') or '').lower()})
        else: st['Ortstafel ohne Namen'] += 1
    p = t.get('place')
    if t.get('name') and p in ('city', 'town', 'village', 'hamlet', 'suburb', 'quarter', 'neighbourhood', 'isolated_dwelling', 'locality'):
        PLACE[t.get('name').strip()].append((x, z))
        if p in ('city', 'town', 'village', 'hamlet'): PL.append((x, z))
KNOTEN = set()                                    # Tafeln, die Knoten eines Wegs sind (Rest: neben der Strasse)
for o in osmium.FileProcessor(PBF, osmium.osm.WAY).with_filter(osmium.filter.KeyFilter('highway')):
    for n in o.nodes:
        if n.ref in ORT: KNOTEN.add(n.ref)
FREI_Z = collections.defaultdict(list)
for i, L in ORT.items():
    if i not in KNOTEN:
        for e in L: FREI_Z[(math.floor(e['x'] / 50), math.floor(e['z'] / 50))].append(e)
FREI = {(cx + a, cz + b) for (cx, cz) in FREI_Z for a in (-1, 0, 1) for b in (-1, 0, 1)}
VELO = collections.defaultdict(list)
TW = collections.defaultdict(list)
TW_HW = {'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'primary_link', 'secondary_link', 'tertiary_link'}
def trottoir(o):                                   # Trottoirs an der Strasse (sidewalk=both/left/right/yes, sidewalk:<seite>=yes): [seiten, x0, z0, ...]; seiten 1 rechts, 2 links
    t = o.tags
    if t.get('highway') not in TW_HW or t.get('area') == 'yes' or t.get('tunnel') not in (None, 'no', 'building_passage') or t.get('bridge') not in (None, 'no'): return
    sw = t.get('sidewalk') or ''; b = {'both': 3, 'yes': 3, 'right': 1, 'left': 2, 'separate': 3}.get(sw, 0)   # separate: Trottoir als eigener Weg erfasst, hier am Fahrbahnrand gezeichnet
    if t.get('sidewalk:both') in ('yes', 'separate'): b |= 3
    if t.get('sidewalk:right') in ('yes', 'separate'): b |= 1
    if t.get('sidewalk:left') in ('yes', 'separate'): b |= 2
    if sw == 'separate' and (t.get('sidewalk:right') == 'no' or t.get('sidewalk:left') == 'no'): b &= ~(1 if t.get('sidewalk:right') == 'no' else 2)
    if b and (sw == 'separate' or 'separate' in (t.get('sidewalk:both'), t.get('sidewalk:right'), t.get('sidewalk:left'))): st['Trottoir separat'] += 1
    if not b: return
    try: P = [(wx(n.lon), wz(n.lat)) for n in o.nodes]
    except Exception: return
    if len(P) < 2: return
    ix, iz = math.floor(P[0][0] / 8000), math.floor(P[0][1] / 8000); e = [b]
    for x, z in P: e += [round((x - ix * 8000) * 10), round((z - iz * 8000) * 10)]
    TW[(ix, iz)].append(e); st['Trottoir'] += 1; st['Trottoir km'] += sum(math.hypot(q[0] - p_[0], q[1] - p_[1]) for p_, q in zip(P, P[1:])) / 1000 * (2 if b == 3 else 1)
PFEIL = collections.defaultdict(list)
PCODE = {'left': 1, 'through': 2, 'right': 4, 'slight_left': 8, 'slight_right': 16, 'sharp_left': 1, 'sharp_right': 4}
def pfeile(o):                                     # Richtungspfeile (turn:lanes[:forward|:backward]): [x, z, fahrtrichtung_mrad, haelfte, n, code1, ...] 15 m vor dem Wegende
    t = o.tags
    if t.get('area') == 'yes' or t.get('tunnel') not in (None, 'no') or t.get('bridge') not in (None, 'no'): return
    try: P = [(wx(n.lon), wz(n.lat)) for n in o.nodes]
    except Exception: return
    if len(P) < 2: return
    one = t.get('oneway') in ('yes', '1')
    for k_, rev, half in (('turn:lanes', False, 0 if one else -1), ('turn:lanes:forward', False, 1), ('turn:lanes:backward', True, 1)):
        v = t.get(k_)
        if not v or half < 0: continue
        Q = P[::-1] if rev else P
        if t.get('oneway') == '-1' and k_ == 'turn:lanes': Q = P[::-1]
        L = [sum(PCODE.get(x, 0) for x in l.split(';')) for l in v.split('|')]
        if not any(L) or len(L) > 8: continue
        d, i = 0, len(Q) - 1                       # vom Ende rueckwaerts 15 m
        while i > 0:
            sl = math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])
            if d + sl >= 15: f = (15 - d) / sl; x, z = Q[i][0] + (Q[i - 1][0] - Q[i][0]) * f, Q[i][1] + (Q[i - 1][1] - Q[i][1]) * f; hx, hz = Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]; break
            d += sl; i -= 1
        else: continue
        ix, iz = math.floor(x / 8000), math.floor(z / 8000)
        PFEIL[(ix, iz)].append([round((x - ix * 8000) * 10), round((z - iz * 8000) * 10), round(math.atan2(hx, hz) * 1000), half, len(L)] + L); st['Pfeilgruppe'] += 1
def velo(o):                                      # Velostreifen (cycleway[:both|:right|:left]=lane): [art, seite, x0, z0, x1, z1, ...]
    t = o.tags
    if t.get('area') == 'yes' or t.get('tunnel') not in (None, 'no', 'building_passage') or t.get('bridge') not in (None, 'no'): return
    S = []
    for k_, seiten in (('cycleway', (1, -1)), ('cycleway:both', (1, -1)), ('cycleway:right', (1,)), ('cycleway:left', (-1,))):
        if t.get(k_) == 'lane':
            lane = t.get(k_ + ':lane') or t.get('cycleway:lane') or ''
            for sd in seiten:
                if sd not in [q[1] for q in S]: S.append((2 if lane == 'exclusive' else 1, sd))
    for k_, seiten in (('busway', (1, -1)), ('busway:both', (1, -1)), ('busway:right', (1,)), ('busway:left', (-1,))):   # Busspuren: art + 8
        if t.get(k_) == 'lane':
            for sd in seiten:
                if sd not in [q[1] for q in S if q[0] & 8]: S.append((2 + 8, sd))
    for k_ in ('bus:lanes', 'psv:lanes'):
        L = (t.get(k_) or '').split('|')
        if len(L) > 1:
            for sd, v in ((1, L[-1]), (-1, L[0])):
                if v == 'designated' and sd not in [q[1] for q in S if q[0] & 8]: S.append((2 + 8, sd))
    if not S: return
    try: P = [(wx(n.lon), wz(n.lat)) for n in o.nodes]
    except Exception: return
    if len(P) < 2: return
    one = 4 if t.get('oneway') in ('yes', '1') or t.get('junction') == 'roundabout' else 0
    if t.get('oneway') == '-1': P = P[::-1]; one = 4
    ix, iz = math.floor(P[0][0] / 8000), math.floor(P[0][1] / 8000)
    for art, sd in S:
        e = [art + one, sd]
        for x, z in P: e += [round((x - ix * 8000) * 10), round((z - iz * 8000) * 10)]
        VELO[(ix, iz)].append(e); nm = 'Busspur' if art & 8 else 'Velostreifen'; st[nm] += 1; st[nm + ' km'] += sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(P, P[1:])) / 1000
FAHR = {'motorway': 0, 'trunk': 1, 'primary': 2, 'secondary': 3, 'tertiary': 4, 'unclassified': 5, 'residential': 6, 'living_street': 7, 'service': 8}
for o in osmium.FileProcessor(PBF, osmium.osm.NODE | osmium.osm.WAY).with_locations().with_filter(osmium.filter.KeyFilter('highway')):
    if not o.is_way(): continue
    hw = o.tags.get('highway'); k = FAHR.get(hw)
    velo(o); trottoir(o); pfeile(o)
    if KALM:                                      # Viehroste und Schlagbaeume auf allen Wegen (auch track, path): Richtung des Wegs am Knoten
        for i, n in enumerate(o.nodes):
            e = KALM.get(n.ref)
            if not e or e[0] < 32 or e[3] is not None and k is None: continue
            try: a_, b_ = o.nodes[max(0, i - 1)].location, o.nodes[min(len(o.nodes) - 1, i + 1)].location; tx, tz = wx(b_.lon) - wx(a_.lon), wz(b_.lat) - wz(a_.lat)
            except Exception: continue
            if math.hypot(tx, tz) > .01: e[3] = int(round(math.degrees(math.atan2(tx, tz)))) % 360 + 1
    if k is None: continue
    if KALM:
        one = o.tags.get('oneway') in ('yes', '1', '-1') or o.tags.get('junction') == 'roundabout' or hw == 'motorway'
        for i, n in enumerate(o.nodes):
            e = KALM.get(n.ref)
            if not e or e[0] >= 32: continue
            e[3] = e[3] or 0
            if one:
                try: a_, b_ = o.nodes[max(0, i - 1)].location, o.nodes[min(len(o.nodes) - 1, i + 1)].location; tx, tz = wx(b_.lon) - wx(a_.lon), wz(b_.lat) - wz(a_.lat)
                except Exception: continue
                if o.tags.get('oneway') == '-1': tx, tz = -tx, -tz
                e[3] = int(round(math.degrees(math.atan2(tx, tz)))) % 360 + 1
    N = list(o.nodes)
    try: XZ = [(wx(n.lon), wz(n.lat)) for n in N]
    except Exception: XZ = None
    if XZ and FREI:                               # Tafeln neben der Strasse: naechstes Segment bis 25 m
        for i in range(len(XZ) - 1):
            (ax, az), (bx, bz) = XZ[i], XZ[i + 1]
            if (math.floor(ax / 50), math.floor(az / 50)) not in FREI and (math.floor(bx / 50), math.floor(bz / 50)) not in FREI: continue
            dx, dz = bx - ax, bz - az; l2 = dx * dx + dz * dz
            if l2 < 1e-4: continue
            for cx in range(math.floor(min(ax, bx) / 50) - 1, math.floor(max(ax, bx) / 50) + 2):
                for cz in range(math.floor(min(az, bz) / 50) - 1, math.floor(max(az, bz) / 50) + 2):
                    for e in FREI_Z.get((cx, cz), ()):
                        u = max(0, min(1, ((e['x'] - ax) * dx + (e['z'] - az) * dz) / l2)); d = math.hypot(ax + dx * u - e['x'], az + dz * u - e['z'])
                        if d < 25 and (d + 3 * k) < e.get('frei_d', 1e9):
                            l = math.sqrt(l2); ref = o.tags.get('ref') or ''
                            e.update(frei_d=d + 3 * k, k=k, tx=dx / l, tz=dz / l, lat=((e['x'] - ax - dx * u) * -dz + (e['z'] - az - dz * u) * dx) / l, blau=1 if hw in ('trunk', 'primary') or hw == 'secondary' and re.fullmatch(r'\d+[a-z]?', ref) else 0)
    for i, n in enumerate(N):
        if n.ref not in ORT: continue
        try: a, b = N[max(0, i - 1)].location, N[min(len(N) - 1, i + 1)].location; tx, tz = wx(b.lon) - wx(a.lon), wz(b.lat) - wz(a.lat)
        except Exception: continue
        l = math.hypot(tx, tz)
        if l < .01: continue
        ref = o.tags.get('ref') or ''
        for e in ORT[n.ref]:
          if e.get('k', 99) <= k: continue
          e.update(k=k, tx=tx / l, tz=tz / l, blau=1 if hw in ('trunk', 'primary') or hw == 'secondary' and re.fullmatch(r'\d+[a-z]?', ref) else 0)
def zeilen(n):                                    # Hauptname und kleine zweite Zeile (Gemeinde), wie auf der Tafel
    m = re.match(r'^(.*?)\s+((?:Gde\.?|Gemeinde|Gmde\.?|Comune di|Commune de|Comm\.?|Cne)\s.*)$', n)
    if m: return m.group(1), m.group(2)
    m = re.match(r'^(.*?)\s*\(([^()]+)\)$', n)            # Zusatz in Klammern, z. B. Lugnorre (Cne Mont-Vully), Berg (TG)
    return (m.group(1), m.group(2)) if m else (n, '')
def seite(e):                                    # Rechtsverkehr: die Tafel steht rechts der Fahrbahn fuer die Fahrtrichtung, fuer die sie gilt
    l = e.get('lat')
    if l is None or abs(l) < 1.5: return None
    return (e['tx'], e['tz']) if l > 0 else (-e['tx'], -e['tz'])
def kompass(d):
    g = DIR.get(d.upper()); g = g if g is not None else zahl(d, 0, 360)
    return None if g is None else (math.sin(math.radians(g)), -math.cos(math.radians(g)))
tempo_out = collections.defaultdict(list)
ALLE = [e for L in ORT.values() for e in L]
for e in ALLE:
    if e.get('art') != 'tempo': continue
    if 'k' not in e: st['Tempo ohne Strasse'] += 1; continue
    v = None; kv = kompass(e['dir']); sv = seite(e)
    if kv and sv: st['Tempo Winkel wie Fahrtrichtung' if kv[0] * sv[0] + kv[1] * sv[1] > .5 else ('Tempo Winkel gegen Fahrtrichtung' if kv[0] * sv[0] + kv[1] * sv[1] < -.5 else 'Tempo Winkel quer')] += 1
    if e['dir'] in ('forward', 'fw') and 'lat' not in e: v = (e['tx'], e['tz']); st['Tempo Richtung aus Tag'] += 1
    elif e['dir'] in ('backward', 'bw') and 'lat' not in e: v = (-e['tx'], -e['tz']); st['Tempo Richtung aus Tag'] += 1
    elif sv: v = sv; st['Tempo Richtung aus Strassenseite'] += 1
    elif kv: v = (-kv[0], -kv[1]); st['Tempo Richtung aus Winkel'] += 1       # Winkel = Blickrichtung der Tafel (zum Fahrer), meist; genaehert
    if not v: st['Tempo ohne Richtung'] += 1; continue
    x, z = e['x'], e['z']; ix, iz = math.floor(x / 8000), math.floor(z / 8000)
    tempo_out[(ix, iz)].append([round((x - ix * 8000) * 10), round((z - iz * 8000) * 10), round(math.atan2(v[0], v[1]) * 1000), e['typ'], e['wert']]); st['Tempo'] += 1
for e in ALLE:
    if e.get('art') == 'tempo': continue
    if 'k' not in e: st['Ortstafel ohne Strasse'] += 1; continue
    tx, tz = e['tx'], e['tz']
    if e['dir'] in ('backward', 'bw'): tx, tz = -tx, -tz
    elif e['dir'] not in ('forward', 'fw'):
        n1 = zeilen(e['name'])[0]; best = None
        for nm in (e['name'], n1, n1.split(' (')[0], n1.split('/')[0].strip()):
            for (px, pz) in PLACE.get(nm, []):
                d = math.hypot(px - e['x'], pz - e['z'])
                if d < 6000 and (best is None or d < best[0]): best = (d, px, pz)
            if best: break
        if not best:
            for (px, pz) in PL:
                d = math.hypot(px - e['x'], pz - e['z'])
                if d < 2500 and (best is None or d < best[0]): best = (d, px, pz)
            if best: st['Ortstafel Kern genaehert'] += 1
        if not best or best[0] < 20: st['Ortstafel ohne Kern'] += 1; continue
        if (best[1] - e['x']) * tx + (best[2] - e['z']) * tz < 0: tx, tz = -tx, -tz
        sv = seite(e)
        if sv: st['Ortstafel Seite wie Kern' if sv[0] * tx + sv[1] * tz > 0 else 'Ortstafel Seite gegen Kern'] += 1
    x, z = e['x'], e['z']; ix, iz = math.floor(x / 8000), math.floor(z / 8000); z1, z2 = zeilen(e['name'])
    ort[(ix, iz)].append([round((x - ix * 8000) * 10), round((z - iz * 8000) * 10), round(math.atan2(tx, tz) * 1000), e['blau'], z1, z2]); st['Ortstafel'] += 1; st['Ortstafel blau'] += e['blau']
for kt, x, z, ri in KALM.values():                # nur Knoten auf einer Fahrbahn
    if ri is None: st['Beruhigung neben der Strasse'] += 1; continue
    ix, iz = math.floor(x / 8000), math.floor(z / 8000)
    reg[(ix, iz)].append([kt, round((x - ix * 8000) * 10), round((z - iz * 8000) * 10), ri]); st[kt] += 1
# Laeden und Gaststaetten mit Namen (Schild an der naechsten Hauswand im Spiel): [x, z, art, name]
LART = {'restaurant': 2, 'cafe': 2, 'bar': 2, 'pub': 2, 'fast_food': 2, 'ice_cream': 2, 'pharmacy': 3, 'bank': 4, 'post_office': 5}
laden = collections.defaultdict(list)
for o in osmium.FileProcessor(PBF, osmium.osm.NODE | osmium.osm.WAY).with_locations().with_filter(osmium.filter.KeyFilter('shop', 'amenity', 'tourism')):
    t = o.tags; nm = (t.get('name') or '').strip()
    if not nm or t.get('level') not in (None, '0', '0;1') or t.get('location') in ('underground', 'indoor'): continue
    art = LART.get(t.get('amenity')) or (3 if t.get('healthcare') == 'pharmacy' and t.get('amenity') == 'pharmacy' else None) or (6 if t.get('tourism') == 'hotel' else None) or (1 if t.get('shop') and t.get('shop') != 'vacant' else None)
    if not art: continue
    if o.is_node(): x, z = wx(o.location.lon), wz(o.location.lat)
    elif o.is_way():
        try: P = [(wx(n.lon), wz(n.lat)) for n in o.nodes]
        except Exception: continue
        if len(P) < 3: continue
        P = P[:-1] if P[0] == P[-1] else P; x, z = sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P)
    else: continue
    if inbox(UMG, x, z): st['Laden Beromuenster'] += 1; continue
    ix, iz = math.floor(x / 8000), math.floor(z / 8000)
    ad = (t.get('addr:street') or t.get('addr:place') or '').strip(); st['Laden mit Strasse'] += bool(ad)
    laden[(ix, iz)].append([round((x - ix * 8000) * 10), round((z - iz * 8000) * 10), art, nm[:40]] + ([ad] if ad else [])); st['Laden'] += 1; st['Laden art %d' % art] += 1
for f in os.listdir(OUT):
    if f.endswith('.json'): os.remove(os.path.join(OUT, f))
for (ix, iz) in set(reg) | set(ort) | set(tempo_out) | set(VELO) | set(laden) | set(TW) | set(PFEIL):
    json.dump({'quelle': 'OpenStreetMap-Mitwirkende, ODbL', 'm': reg.get((ix, iz), []), 'o': ort.get((ix, iz), []), 't': tempo_out.get((ix, iz), []), 'hn': hname.get((ix, iz), []), 'v': VELO.get((ix, iz), []), 'l': laden.get((ix, iz), []), 'tw': TW.get((ix, iz), []), 'pf': PFEIL.get((ix, iz), [])}, open(os.path.join(OUT, f'{ix}_{iz}.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
print(dict(sorted(st.items(), key=lambda kv: str(kv[0]))), len(reg), 'Regionen')
print({k: (round(v) if isinstance(v, float) else v) for k, v in st.items() if str(k).startswith(('Ortstafel', 'Tempo', 'Haltestelle', 'Velo', 'Laden', 'Bus', 'Trottoir', 'Pfeil'))})
# leere Regionsdateien gleich mit anlegen (sonst 404 im Spiel fuer Regionen ohne Moebel)
import subprocess, sys
subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'leere_regionen.py')], check=False)
