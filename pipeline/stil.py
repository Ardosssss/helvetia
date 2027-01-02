"""Ortsbild: stil/kantone/*.json und stil/orte/*.json pruefen und fuer das Spiel zusammenfassen -> ../media/stil.json
Wahrzeichen werden auf das Spielgebaeude unter ihrer Koordinate gesetzt (Umkreis 25 m); was auf keinem Gebaeude liegt, wird gemeldet.
Wandfarben werden nach Material sortiert: helle/farbige -> Verputz, dunkle Brauntoene -> Holz, gedeckte mittlere Toene -> Stein und Verputz
(ausdruecklich angegebene Listen "holz" und "stein" haben Vorrang). Reihenfolge = Haeufigkeit: das Spiel waehlt vordere Farben oefter.
"fassaden" darf je Gebaeudeart eine Liste sein (Mischung im Ort).
  python3 stil.py            alles pruefen und schreiben
  python3 stil.py --probe    nur pruefen und mit dem bisherigen Ergebnis vergleichen, nichts schreiben
  python3 stil.py --streng   bei Fehlern abbrechen statt die fehlerhaften Eintraege auszulassen
Fehlen die Gebaeudedaten (Ordner r/), so dass bisherige Wahrzeichen wegfielen, wird nichts ueberschrieben (ausser mit --erzwingen)."""
import colorsys, glob, json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ref import TYN, VARIANTEN, _buildings, in_huelle
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
K = json.load(open(os.path.join(ROOT, 'data', 'stil', 'kantone_codes.json'))) if os.path.exists(os.path.join(ROOT, 'data', 'stil', 'kantone_codes.json')) else None
CODES = ['', 'ZH', 'BE', 'LU', 'UR', 'SZ', 'OW', 'NW', 'GL', 'ZG', 'FR', 'SO', 'BS', 'BL', 'SH', 'AR', 'AI', 'SG', 'GR', 'AG', 'TG', 'TI', 'VD', 'VS', 'NE', 'GE', 'JU']
wx = lambda lon: (lon - 8.225) * 76300
wz = lambda lat: -(lat - 46.81) * 111200
warn = []; streng = '--streng' in sys.argv
def hexok(c): return isinstance(c, str) and len(c) == 7 and c[0] == '#' and all(ch in '0123456789abcdefABCDEF' for ch in c[1:])
def klasse(c):
    r, g, b = (int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)); h, l, s = colorsys.rgb_to_hls(r, g, b); deg = h * 360
    if l < .45 and 5 <= deg <= 60 and s > .1: return 'holz'
    if .35 <= l < .74 and s < .3: return 'stein'
    return 'putz'
def profil(p, where):
    out = {}
    if p.get('fassaden'):
        f = {}
        for k, v in p['fassaden'].items():
            if k not in TYN: warn.append(f'{where}: unbekannte Gebaeudeart "{k}"'); continue
            vs = v if isinstance(v, list) else [v]          # Liste = Mischung, das Spiel waehlt je Haus zufaellig (Wiederholung = haeufiger)
            bad = [x for x in vs if x not in VARIANTEN]
            if bad: warn.append(f'{where}: unbekannte Fassadenart {bad} bei {k}')
            vs = [x for x in vs if x in VARIANTEN]
            if vs: f[k] = vs[0] if len(vs) == 1 else vs
        if f: out['fassaden'] = f
    for k in ('laeden', 'dach'):
        cs = [c for c in (p.get(k) or []) if hexok(c)]
        if len(cs) != len(p.get(k) or []): warn.append(f'{where}: ungueltige Farbe in "{k}"')
        if cs: out[k] = cs
    wand = [c for c in (p.get('wand') or []) if hexok(c if isinstance(c, str) else c.get('farbe', '') if isinstance(c, dict) else '')]
    wand = [c if isinstance(c, str) else c['farbe'] for c in wand]
    sort = {'putz': [], 'holz': [], 'stein': []}
    for c in wand:
        k = klasse(c); sort[k].append(c)
        if k == 'stein': sort['putz'].append(c)                    # gedeckte Toene taugen als Stein UND als grauer/gruenlicher Verputz
    for k in ('putz', 'holz', 'stein'):                             # "putz" = aus Messungen zusammengestellte Liste (pipeline/putzfarben.py), hat Vorrang vor der geschaetzten
        if p.get(k): sort[k] = [c for c in p[k] if hexok(c)]
    if not sort['putz'] and wand: sort['putz'] = wand[:]          # nur Stein/Holz angegeben: als Verputzfarben trotzdem brauchbar
    for k, v in sort.items():
        if v: out[k] = v
    if p.get('id'): out['id'] = p['id']
    if p.get('name'): out['name'] = p['name']
    return out
_bcache = {}
def gebaeude_bei(lat, lon, r=25):
    x, z = wx(lon), wz(lat); ix, iz = math.floor(x / 8000), math.floor(z / 8000)
    if not os.path.exists(os.path.join(ROOT, 'r', f'{ix}_{iz}.json')): return None, 'kein Detailgebiet'
    if (ix, iz) not in _bcache: _bcache[(ix, iz)] = _buildings(ix, iz)
    best = None; naechst = 1e9
    for b in _bcache[(ix, iz)]:
        d = math.hypot(max(b['xa'] - x, 0, x - b['xb']), max(b['za'] - z, 0, z - b['zb']))
        naechst = min(naechst, d)
        if d > r: continue
        key = (d > 0, d, (b['xb'] - b['xa']) * (b['zb'] - b['za']))
        if best is None or key < best[0]: best = (key, b)
    if best: return best[1], None
    # weit und breit kein Gebaeude: der Punkt liegt ausserhalb der geladenen Ortschaften (kein Fehler der Datei)
    return None, ('kein Detailgebiet' if naechst > 150 else 'kein Gebaeude im Umkreis von 25 m')
_hcache = {}
def haus_bei(lat, lon):
    # Spielhaus, dessen Grundriss (konvexe Huelle) den Punkt enthaelt, das kleinste davon. Fuer "haus": [lat, lon], einen Punkt sicher im
    # richtigen Haus (z. B. GWR-Gebaeudepunkt), wenn der Adresspunkt am Rand liegt und das kleinste umschliessende Rechteck zum Nachbarhaus gehoert.
    x, z = wx(lon), wz(lat); ix, iz = math.floor(x / 8000), math.floor(z / 8000)
    if not os.path.exists(os.path.join(ROOT, 'r', f'{ix}_{iz}.json')): return None
    if (ix, iz) not in _hcache: _hcache[(ix, iz)] = _buildings(ix, iz, huelle=True)
    H = [b for b in _hcache[(ix, iz)] if b['xa'] - .1 <= x <= b['xb'] + .1 and b['za'] - .1 <= z <= b['zb'] + .1 and in_huelle(x, z, b['h'])]
    return min(H, key=lambda b: (b['xb'] - b['xa']) * (b['zb'] - b['za'])) if H else None
kantone, bereiche, wahr, aussen = {}, [], [], []
files = sorted(glob.glob(os.path.join(ROOT, 'stil', 'kantone', '*.json'))) + sorted(glob.glob(os.path.join(ROOT, 'stil', 'orte', '*.json')))
for f in files:
    rel = os.path.relpath(f, ROOT)
    try: d = json.load(open(f, encoding='utf-8'))
    except Exception as e: warn.append(f'{rel}: kein gueltiges JSON ({e})'); continue
    kt = (d.get('kanton') or '').upper()
    if kt not in CODES[1:]: warn.append(f'{rel}: unbekanntes Kantonskuerzel "{kt}"'); continue
    if '/kantone/' in f.replace('\\', '/'):
        if not d.get('profil'): warn.append(f'{rel}: Kantonsdatei ohne "profil"')
        else: kantone[kt] = profil(d['profil'], f'{rel} profil') | {'id': d.get('id', kt.lower()), 'name': d.get('name', kt)}
    for i, b in enumerate(d.get('bereiche') or []):
        w = f'{rel} bereiche[{i}] {b.get("id", "")}'
        m = b.get('mitte'); r = b.get('radius')
        if not (isinstance(m, list) and len(m) == 2 and 45.7 < m[0] < 47.9 and 5.9 < m[1] < 10.6 and isinstance(r, (int, float)) and 30 <= r <= 30000): warn.append(f'{w}: mitte/radius ungueltig'); continue
        e = profil(b, w) | {'kanton': kt, 'x': round(wx(m[1]), 1), 'z': round(wz(m[0]), 1), 'r': round(float(r), 1), 'quelle': rel}
        if '/kantone/' in f.replace('\\', '/'): e['nk'] = 1          # Bereiche aus Kantonsdateien gelten nur im eigenen Kanton
        bereiche.append(e)
    for i, l in enumerate(d.get('wahrzeichen') or []):
        w = f'{rel} wahrzeichen[{i}] {l.get("name", "")}'
        if not (isinstance(l.get('lat'), (int, float)) and isinstance(l.get('lon'), (int, float))): warn.append(f'{w}: Koordinate fehlt'); continue
        fas = l.get('fassade')        # "fassade": null = nur Name in der Ortsanzeige, das Aussehen bleibt beim Ortsprofil (braucht einen Namen)
        if not ((fas is None and 'fassade' in l and l.get('name')) or fas in VARIANTEN): warn.append(f'{w}: unbekannte Fassadenart "{fas}"'); continue
        b, why = gebaeude_bei(l['lat'], l['lon'])
        hp = l.get('haus')
        if hp is not None:
            if isinstance(hp, list) and len(hp) == 2 and all(isinstance(q, (int, float)) for q in hp):
                hb = haus_bei(*hp)
                if hb: b, why = hb, None
                else: warn.append(f'{w}: "haus" liegt in keinem Spielhaus')
            else: warn.append(f'{w}: ungueltiges "haus"')
        if not b:
            if why != 'kein Detailgebiet': warn.append(f'{w}: {why}')
            else: aussen.append(l.get('name', ''))
            continue
        e = {'name': l.get('name', ''), 'x0': round(b['xa'], 1), 'z0': round(b['za'], 1), 'x1': round(b['xb'], 1), 'z1': round(b['zb'], 1), 'fassade': fas,
             '_p': (round(wx(l['lon']), 1), round(wz(l['lat']), 1))}
        an = l.get('anteil')       # Anteil dieses Hauses am Spielgebaeude, das es mit dem Nachbarhaus teilt (entlang der Achse der beiden Adresspunkte)
        if isinstance(an, (int, float)) and .1 <= an <= .9: e['_an'] = round(float(an), 2)
        elif an is not None: warn.append(f'{w}: ungueltiger "anteil"')
        gr = l.get('grenze')       # Punkt auf der Grenzwand zum Nachbarhaus auf demselben Spielgebaeude [lat, lon] (z. B. aus GWR-Gebaeudepunkten)
        if isinstance(gr, list) and len(gr) == 2 and all(isinstance(q, (int, float)) for q in gr): e['_gr'] = [round(wx(gr[1]), 1), round(wz(gr[0]), 1)]
        elif gr is not None: warn.append(f'{w}: ungueltige "grenze"')
        if fas is None: del e['fassade']
        for k in ('wand', 'laeden', 'dach', 'sockel'):      # sockel = eigene Farbe des Erdgeschosses
            if l.get(k) is not None:
                if hexok(l[k]): e[k] = l[k]
                else: warn.append(f'{w}: ungueltige Farbe "{k}"')
        wahr.append(e)
# Zwei Wahrzeichen auf demselben Spielgebaeude (swissBUILDINGS3D hat zwei Reihenhaeuser zu einem Koerper verschmolzen): beide bekommen ihren
# Adresspunkt (px, pz); das Spiel teilt die Waende an der Mittelsenkrechten der beiden Punkte und faerbt jede Haelfte nach ihrem Eintrag.
_grp = {}
for e in wahr: _grp.setdefault((e['x0'], e['z0'], e['x1'], e['z1']), []).append(e)
for v in _grp.values():
    if len(v) > 1 and math.dist(v[0]['_p'], v[1]['_p']) > 1:
        for e in v[:2]: e['px'], e['pz'] = e['_p']
        # bekannter Anteil (z. B. aus getrennten OSM-Umrissen) statt der Hausmitte; das Spiel braucht ihn fuer den ersten Eintrag
        if v[0].get('_an'): v[0]['ta'] = v[0]['_an']
        elif v[1].get('_an'): v[0]['ta'] = round(1 - v[1]['_an'], 2)
        gr = v[0].get('_gr') or v[1].get('_gr')       # bekannter Punkt der Grenzwand hat Vorrang vor dem Anteil
        if gr: v[0]['tg'] = gr; v[0].pop('ta', None)
for e in wahr: e.pop('_p', None); e.pop('_an', None); e.pop('_gr', None)
# automatisch erkannte Kirchen (pipeline/kirchen.py, OpenStreetMap): Fassade "kirche", weisser Verputz; ausdrückliche Wahrzeichen haben Vorrang
auto = 0; kf = os.path.join(ROOT, 'stil', 'auto', 'kirchen.json')
if os.path.exists(kf):
    nah = lambda a, b, d: a['x0'] - d < b['x1'] and b['x0'] - d < a['x1'] and a['z0'] - d < b['z1'] and b['z0'] - d < a['z1']
    grid = {}
    for e in wahr: grid.setdefault((math.floor(e['x0'] / 200), math.floor(e['z0'] / 200)), []).append(e)
    def bei(k):    # ausdrückliches Wahrzeichen auf oder direkt neben diesem Gebäude (Turm/Schiff derselben Kirche)?
        i, j = math.floor(k['x0'] / 200), math.floor(k['z0'] / 200)
        return any(nah(k, e, 12) for a in range(i - 1, i + 2) for b in range(j - 1, j + 2) for e in grid.get((a, b), []))
    for k in json.load(open(kf, encoding='utf-8'))['kirchen']:
        if bei(k): continue
        wahr.append({'name': k.get('name', ''), 'x0': k['x0'], 'z0': k['z0'], 'x1': k['x1'], 'z1': k['z1'], 'fassade': 'kirche', 'wand': '#eeeae1'}); auto += 1
# Fassadenfarben aus OpenStreetMap (pipeline/osm_farben.py, building:colour): nur Wandfarbe, bei Holz/Riegel/Backstein/Stein auch die Fassadenart
# (ohne Farbe nur die Fassadenart, Farbe aus der Kantonspalette);
# ausdrückliche Wahrzeichen und Kirchen haben Vorrang. Ohne Namen: keine Anzeige in der Ortsanzeige.
osm = 0; of = os.path.join(ROOT, 'stil', 'auto', 'osm_farben.json')
if os.path.exists(of):
    belegt = {(e['x0'], e['z0'], e['x1'], e['z1']) for e in wahr}
    for k in json.load(open(of, encoding='utf-8'))['gebaeude']:
        kk = (k['x0'], k['z0'], k['x1'], k['z1'])
        if kk in belegt or not (hexok(k.get('wand')) or k.get('fassade') in VARIANTEN): continue
        e = {'name': '', 'x0': k['x0'], 'z0': k['z0'], 'x1': k['x1'], 'z1': k['z1']}
        if hexok(k.get('wand')): e['wand'] = k['wand']
        if k.get('fassade') in VARIANTEN: e['fassade'] = k['fassade']
        wahr.append(e); belegt.add(kk); osm += 1
bereiche.sort(key=lambda b: b['r'])
out = dict(codes=CODES, raster=dict(x0=-180000, z0=-118000, step=500), kantone=kantone, bereiche=bereiche, wahrzeichen=wahr)
# Vergleich mit dem bisherigen Ergebnis. Schutz: fehlen hier die Gebaeudedaten (Ordner r/, liegt nicht im Repository), fielen alle Wahrzeichen
# dieser Regionen stillschweigend weg - dann wird media/stil.json NICHT ueberschrieben.
ziel = os.path.join(ROOT, 'media', 'stil.json'); probe = '--probe' in sys.argv; alt = None
if os.path.exists(ziel):
    try: alt = json.load(open(ziel, encoding='utf-8')).get('wahrzeichen', [])
    except Exception: alt = None
if alt is not None:
    rk = lambda e: (e['x0'], e['z0'], e['x1'], e['z1']); A, N = {}, {}
    for e in alt: A.setdefault(rk(e), []).append(json.dumps(e, sort_keys=True, ensure_ascii=False))
    for e in wahr: N.setdefault(rk(e), []).append(json.dumps(e, sort_keys=True, ensure_ascii=False))
    weg = [k for k in A if k not in N]; neu = [k for k in N if k not in A]; anders = [k for k in A if k in N and sorted(A[k]) != sorted(N[k])]
    nm = lambda D, ks: ', '.join(json.loads(D[k][0]).get('name') or '(ohne Name)' for k in ks[:8]) + (' ...' if len(ks) > 8 else '')
    print(f'Gegenueber dem bisherigen media/stil.json: {len(neu)} neu, {len(anders)} geaendert, {len(weg)} entfallen')
    if neu: print('  neu:', nm(N, neu))
    if anders: print('  geaendert:', nm(N, anders))
    if weg: print('  entfallen:', nm(A, weg))
    ohne = [k for k in weg if not os.path.exists(os.path.join(ROOT, 'r', f'{math.floor((k[0] + k[2]) / 2 / 8000)}_{math.floor((k[1] + k[3]) / 2 / 8000)}.json'))]
    if ohne and '--erzwingen' not in sys.argv:
        print(f'ABBRUCH: {len(ohne)} Wahrzeichen entfielen nur, weil hier die Gebaeudedaten (Ordner r/) fehlen. media/stil.json bleibt unveraendert (mit --erzwingen trotzdem schreiben).'); sys.exit(2)
if probe: print(f'Probelauf, nichts geschrieben: {len(files)} Dateien, {len(kantone)} Kantone, {len(bereiche)} Bereiche, {len(wahr)} Wahrzeichen auf Spielgebaeuden')
else:
    json.dump(out, open(ziel, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'{len(files)} Dateien: {len(kantone)} Kantone, {len(bereiche)} Bereiche, {len(wahr)} Wahrzeichen auf Spielgebaeuden -> media/stil.json ({os.path.getsize(ziel) // 1024} KB)')
if auto: print(f'{auto} Kirchen automatisch erkannt (stil/auto/kirchen.json)')
if osm: print(f'{osm} Fassadenfarben aus OpenStreetMap (stil/auto/osm_farben.json)')
if aussen: print(f'{len(aussen)} Wahrzeichen liegen ausserhalb der Ortschaften mit Gebaeudedaten (werden aktiv, sobald dort Gebaeude geladen sind)')
if warn:
    print(len(warn), 'Hinweise:'); [print('  -', w) for w in warn]
    if streng: sys.exit(1)
