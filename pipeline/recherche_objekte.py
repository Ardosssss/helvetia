"""Rechercheergebnisse (data/stil/recherche2/*.json) zu gepflegten Kleinobjekten zusammenführen: stil/objekte/<gebiet>.json.
  python3 recherche_objekte.py <gebiet> <ort1,ort2,...> [--probe]
Nimmt nur Einträge mit Koordinaten und bekanntem Typ. Doppelte (gleiche OSM-Kennung, gleicher Typ <= 15 m oder gleicher Name <= 60 m)
werden zu einem Eintrag mit allen Quellen zusammengefasst. Liegt ein OSM-Objekt gleichen Typs <= 15 m entfernt, wird dessen Kennung
gesetzt, damit objekte.py das OSM-Objekt ergänzt statt ein zweites hinzuzufügen. Farben nur, wenn gemessen (Hexwert);
geschätzte Farben, Formen und Materialien ohne Beleg werden nicht übernommen."""
import glob, json, math, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geo import wx, wz, REG
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
gebiet, orte = sys.argv[1], [o.strip().lower() for o in sys.argv[2].split(',')]
probe = '--probe' in sys.argv
teil = next((a[len('--teilen='):] for a in sys.argv if a.startswith('--teilen=')), None)     # z. B. beromuenster:47.2058,8.1907,1300 (näher = eigene Datei)
TYPEN = {'brunnen', 'trinkbrunnen', 'skulptur', 'statue', 'denkmal', 'gedenkstein', 'gedenktafel', 'wegkreuz', 'bildstock', 'grenzstein',
         'meilenstein', 'findling', 'kreuz', 'fahnenmast', 'uhr', 'obelisk', 'saeule', 'stele', 'wasserrad', 'bank', 'kirche'}
RANG = {'hoch': 3, 'mittel': 2, 'tief': 1}
LEER = re.compile(r'^\s*(nicht belegt|unbekannt|keine?|unklar|-|\?)\b', re.I)
def text(v): return v if isinstance(v, str) and v.strip() and not LEER.match(v) else None
def zahl(v, lo, hi):
    if isinstance(v, (int, float)) and lo <= v <= hi: return round(float(v), 2)
    if isinstance(v, str):
        m = re.search(r'(\d+(?:[.,]\d+)?)', v)
        if m and lo <= float(m.group(1).replace(',', '.')) <= hi: return round(float(m.group(1).replace(',', '.')), 2)
    return None
def form_von(t, typ):
    t = (t or '').lower()
    if typ not in ('brunnen',): return None
    for k, v in (('achteck', 'trog_achteck'), ('schale', 'schale'), ('rund', 'trog_rund'), ('kreis', 'trog_rund'), ('oval', 'trog_rund'), ('monolith', 'stein_block'),
                 ('steinblock', 'stein_block'), ('block', 'stein_block'), ('modern', 'modern'), ('rechteck', 'trog_rechteck')):
        if k in t: return v
    return None
def material_von(t):                                  # zuerst genanntes Material = Hauptmaterial ("Holzkreuz auf Betonsockel" -> holz)
    t = (t or '').lower(); best = None
    for k, v in (('sandstein', 'sandstein'), ('granit', 'granit'), ('kalkstein', 'kalkstein'), ('jurakalk', 'kalkstein'), ('marmor', 'marmor'), ('kunststein', 'beton'),
                 ('beton', 'beton'), ('bronze', 'bronze'), ('gusseisen', 'eisen'), ('schmiedeeisen', 'eisen'), ('eisen', 'eisen'), ('stahl', 'stahl'), ('kupfer', 'kupfer'),
                 ('metall', 'metall'), ('holz', 'holz'), ('naturstein', 'stein'), ('stein', 'stein')):
        i = t.find(k)
        if i >= 0 and (best is None or i < best[0]): best = (i, v)
    return best[1] if best else None
def ort_passt(o): s = ((o.get('ort') or '') + ' ' + (o.get('lage') or '')).lower(); return any(re.search(r'(?<![a-zäöüé])' + re.escape(x) + r'(?![a-zäöüé])', s) for x in orte)   # ganze Wörter ("port" nicht in "Portal")
roh = []
for f in sorted(glob.glob(os.path.join(ROOT, 'data', 'stil', 'recherche2', '*.json'))):
    try: d = json.load(open(f, encoding='utf-8'))
    except Exception as e: print('übersprungen', os.path.basename(f), e); continue
    for o in d.get('objekte') or []:
        if o.get('typ') not in TYPEN or not isinstance(o.get('lat'), (int, float)) or not isinstance(o.get('lon'), (int, float)) or not ort_passt(o): continue
        a = o.get('aussehen') or {}
        e = {'typ': o['typ'], 'name': (o.get('name') or '').strip()[:80], 'lat': round(o['lat'], 7), 'lon': round(o['lon'], 7), 'x': wx(o['lon']), 'z': wz(o['lat'])}
        if isinstance(o.get('osm'), str) and re.fullmatch(r'[nwr]\d+', o['osm']): e['osm'] = o['osm']
        fm = form_von(text(a.get('form')), o['typ']); mt = material_von(text(a.get('material')))
        b_, l_ = zahl(a.get('breite_m'), .2, 15), zahl(a.get('laenge_m'), .2, 25)
        if fm in ('trog_rund', 'schale', 'trog_achteck') and b_ and l_ and l_ >= 1.8 * b_: fm = 'trog_rechteck'     # langer Trog, auch wenn die Enden gerundet sind
        if fm == 'schale' and b_ and b_ > 5: fm = 'trog_rund'                                                     # grosses Becken am Boden statt Schale auf Fuss
        if fm: e['form'] = fm
        if mt: e['material'] = mt
        fg = a.get('farbe_gemessen')
        if isinstance(fg, str) and re.fullmatch(r'#[0-9a-fA-F]{6}', fg.strip()): e['farbe'] = fg.strip().lower()
        for src, dst, lo, hi in (('hoehe_m', 'hoehe', .2, 30), ('breite_m', 'breite', .2, 15), ('laenge_m', 'laenge', .2, 25)):
            v = zahl(a.get(src), lo, hi)
            if v: e[dst] = v
        if e['typ'] == 'brunnen' and text(a.get('figur')) and e.get('hoehe', 0) > 3.2: e['hoehe'] = round(e['hoehe'] - 1.6, 1)   # Gesamthöhe -> Höhe des Brunnenstocks (Figur kommt obendrauf)
        fi = text(a.get('figur'))
        if fi and re.search(r'keine figur|ohne figur|^kugel|in der nähe', fi, re.I): fi = None              # keine Figur auf dem Stock
        if fi and o['typ'] in ('brunnen', 'statue', 'saeule'): e['figur'] = fi[:80]
        q = [x.get('url') for x in (o.get('quellen') or []) if isinstance(x, dict) and isinstance(x.get('url'), str) and x['url'].startswith('http')]
        e['quellen'] = q; e['sicherheit'] = o.get('sicherheit') if o.get('sicherheit') in RANG else 'tief'
        e['lage_quelle'] = (o.get('lage_quelle') or '')[:160]; e['herkunft'] = [d.get('key') or os.path.basename(f)[:-5]]
        e['beschreibung'] = ' / '.join(x for x in (text(a.get('form')), text(a.get('material')), text(a.get('farben')), text(a.get('inschrift'))) if x)[:400]
        nm = e['name'].lower()
        if 'windsack' in nm: continue                                                        # kein Fahnenmast
        weg = re.sub(r'\d+(?:[.,]\d+)?(?:\s*(?:bis|–|-)\s*\d+(?:[.,]\d+)?)?\s*(?:m|km|meter)\b(?:\s+\w+){0,2}\s+entfernt', '', (o.get('notiz') or '') + ' ' + (o.get('lage') or '') + ' ' + e['beschreibung'], flags=re.I)   # "130 m entfernt" ist eine Distanz
        e['zweifel'] = bool(re.search(r'nicht mehr (sichtbar|vorhanden|da)|entfernt|abgebrochen|verschwunden|abgerissen|existiert nicht', weg, re.I))   # heute nicht mehr da (oder ungewiss)
        if o['typ'] == 'bildstock' and re.search(r'kapelle', nm) and 'gwr' in e['lage_quelle'].lower(): continue   # Wegkapelle = Gebäude, steht schon im Spiel
        roh.append(e)
# Doppelte zusammenfassen
import difflib
ALLG = set('wegkreuz kreuz holzkreuz steinkreuz bildstock brunnen dorfbrunnen grenzstein distanzstein kreuzwegstation wegkapelle beim bei der des dem den und von auf nach nördlich südlich östlich westlich oberhalb unterhalb ivs grosses grosser kleines alte alten ehemaligen zweites strasse weg'.split())
def worte(n): return {w for w in re.findall(r'[a-zäöüé]{4,}', n.lower()) if w not in ALLG}
def gleich(a, b):
    if a.get('osm') and b.get('osm'): return a['osm'] == b['osm']                          # zwei verschiedene OSM-Objekte bleiben getrennt
    d = math.hypot(a['x'] - b['x'], a['z'] - b['z'])
    if a['typ'] == b['typ'] and d <= 30 and not (a['typ'] == 'bildstock' and 'kreuzweg' in (a['name'] + b['name']).lower()): return True
    n1, n2 = re.sub(r'\W+', ' ', a['name'].lower()).strip(), re.sub(r'\W+', ' ', b['name'].lower()).strip()
    if a['typ'] == b['typ'] and d <= 45 and worte(n1) & worte(n2): return True
    return bool(n1) and d <= 60 and a['typ'] == b['typ'] and difflib.SequenceMatcher(None, n1, n2).ratio() > .8
gruppen = []
for e in sorted(roh, key=lambda e: -RANG[e['sicherheit']]):
    g = next((g for g in gruppen if gleich(g[0], e)), None)
    (g.append(e) if g else gruppen.append([e]))
aus = []; zweifel = 0
for g in gruppen:
    if any(e['zweifel'] for e in g): zweifel += 1; continue                     # eine Quelle meldet: nicht mehr da oder ungewiss -> weglassen
    h = dict(g[0])
    for e in g[1:]:
        for k in ('osm', 'form', 'material', 'farbe', 'hoehe', 'breite', 'laenge', 'figur'):
            if k not in h and k in e: h[k] = e[k]
        h['quellen'] = list(dict.fromkeys(h['quellen'] + e['quellen'])); h['herkunft'] = list(dict.fromkeys(h['herkunft'] + e['herkunft']))
        if len(e['beschreibung']) > len(h['beschreibung']): h['beschreibung'] = e['beschreibung']
    if len(g) > 1 and len({e['herkunft'][0] for e in g}) > 1 and h['sicherheit'] == 'mittel': h['sicherheit'] = 'hoch'     # unabhängig zweimal belegt
    h.pop('zweifel', None); aus.append(h)
print(zweifel, 'Objekte weggelassen (laut einer Quelle nicht mehr da oder ungewiss)')
# mit OSM abgleichen (o/ ist von objekte.py erzeugt)
osm = {}
for f in glob.glob(os.path.join(ROOT, 'o', '*.json')):
    for o in json.load(open(f, encoding='utf-8'))['o']:
        if o.get('id', '').startswith(('n', 'w', 'r')): osm.setdefault((math.floor(o['x'] / REG), math.floor(o['z'] / REG)), []).append(o)
FAM = {'wegkreuz': 'K', 'kreuz': 'K', 'bildstock': 'K', 'brunnen': 'B', 'trinkbrunnen': 'B', 'grenzstein': 'S', 'meilenstein': 'S', 'gedenkstein': 'D', 'denkmal': 'D', 'statue': 'D', 'saeule': 'D', 'skulptur': 'D'}
neu = erg = 0
for h in aus:
    L = osm.get((math.floor(h['x'] / REG), math.floor(h['z'] / REG)), [])
    if not h.get('osm'):                                  # gleicher Typ <= 15 m oder verwandter Typ (Kreuz/Wegkreuz/Bildstock, Brunnen/Trinkbrunnen …) <= 20 m
        c = [o for o in L if (o['t'] == h['typ'] and math.hypot(o['x'] - h['x'], o['z'] - h['z']) <= 15) or (FAM.get(o['t'], 1) == FAM.get(h['typ'], 2) and math.hypot(o['x'] - h['x'], o['z'] - h['z']) <= 20)]
        if c: h['osm'] = min(c, key=lambda o: math.hypot(o['x'] - h['x'], o['z'] - h['z']))['id']
    if h.get('osm') and any(o['id'] == h['osm'] for o in L): erg += 1
    else: neu += 1
aus = [h for h in aus if not (h['typ'] == 'bank' and (h['sicherheit'] == 'tief' or any(o is not h and o['typ'] != 'bank' and math.hypot(o['x'] - h['x'], o['z'] - h['z']) < 3 for o in aus)))]
teile = {gebiet: aus}
if teil:
    n2, rest = teil.split(':'); la, lo, r = map(float, rest.split(',')); cx, cz = wx(lo), wz(la)
    teile = {n2: [h for h in aus if math.hypot(h['x'] - cx, h['z'] - cz) <= r], gebiet: [h for h in aus if math.hypot(h['x'] - cx, h['z'] - cz) > r]}
for h in aus: h.pop('x'); h.pop('z')
print(f'{len(roh)} Einträge -> {len(aus)} Objekte ({erg} ergänzen OSM, {neu} neu), Typen:', {t: sum(1 for h in aus if h["typ"] == t) for t in sorted({h["typ"] for h in aus})})
if probe: sys.exit()
os.makedirs(os.path.join(ROOT, 'stil', 'objekte'), exist_ok=True)
for name, L in teile.items():
    L.sort(key=lambda h: (h['typ'], h['lat'], h['lon']))
    json.dump({'gebiet': name, 'hinweis': 'aus der Recherche zusammengeführt (pipeline/recherche_objekte.py), Farben nur gemessen; Quellen je Objekt',
               'objekte': L}, open(os.path.join(ROOT, 'stil', 'objekte', name + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('geschrieben: stil/objekte/' + name + '.json', len(L), 'Objekte')
