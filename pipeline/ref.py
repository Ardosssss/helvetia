"""Referenz-Recherche fuer das Aussehen der Orte (nur freie bzw. amtliche Quellen, hoeflich und gedrosselt).
  python3 ref.py kgs <Gemeinde|Kanton> [Art]       Kulturgueter (BABS) mit Koordinaten, EGID, Bild-URLs
  python3 ref.py kgsbild <Objekt_Nr> [Zielordner]  amtliche Fotos eines Kulturguts laden (nur als Referenz ansehen, (c) Fotograf)
  python3 ref.py nahe <lat> <lon> [Radius_m]       Wikidata-Objekte mit Bild in der Naehe (Name, Typ, Koordinate, Commons-Bild)
  python3 ref.py kategorie "Category:Beromünster" [max]   Dateien einer Commons-Kategorie (Titel)
  python3 ref.py geo <lat> <lon> [Radius_m] [max]  Commons-Dateien mit Standort in der Naehe (falls die Commons-Suche gerade antwortet)
  python3 ref.py bild "File:Name.jpg" [Breite] [Zielordner]   Commons-Bild als Vorschau laden (+ Autor/Lizenz)
  python3 ref.py wiki <de|fr|it> "Titel"           Wikipedia-Artikel als Text (gekuerzt)
  python3 ref.py seite <URL>                       Webseite (freigegebene Gemeinde-/Tourismusseiten) als Text + Bild-URLs
  python3 ref.py laden <URL> <Datei>               beliebige Datei von einer freigegebenen Adresse laden
  python3 ref.py gebaeude <lat> <lon> [Radius_m]   welche Spielgebaeude liegen an dieser Stelle? (prueft Wahrzeichen-Koordinaten)
  python3 ref.py pruefe <stil-datei.json>          Stil-Datei auf Format, Farben und Fassadenarten pruefen
  python3 ref.py bogen <bild1> [bild2 ...] <ziel.jpg>   bis zu 12 Bilder als nummerierter Kontaktbogen (spart Aufwand beim Ansehen)
Ergebnisse werden in ../data/stil/cache zwischengespeichert. Zwischen Anfragen an Wikimedia liegt mindestens 1 s."""
import hashlib, html, json, math, os, re, sys, time, urllib.parse, urllib.request, ssl, fcntl, signal
signal.signal(signal.SIGPIPE, signal.SIG_DFL)   # Ausgabe in head o. ae. ohne Fehlermeldung abbrechen
UA = 'HelvetiaGameResearch/0.1 (non-commercial reference research for a hobby game; low request rate)'
C = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'stil', 'cache'); os.makedirs(C, exist_ok=True)
ctx = ssl.create_default_context(cafile=os.environ.get('SSL_CERT_FILE') or '/root/.ccr/ca-bundle.crt')
op = urllib.request.build_opener(urllib.request.ProxyHandler({'https': os.environ.get('HTTPS_PROXY', '')}) if os.environ.get('HTTPS_PROXY') else urllib.request.ProxyHandler(), urllib.request.HTTPSHandler(context=ctx))
def _pace(host):      # gemeinsame Drossel ueber alle Prozesse (Agenten laufen parallel)
    if 'wiki' not in host: return
    lf = os.path.join(C, '.pace'); fd = os.open(lf, os.O_RDWR | os.O_CREAT)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX); raw = os.read(fd, 64); last = float(raw or b'0')
        w = last + 1.0 - time.time()
        if w > 0: time.sleep(w)
        os.lseek(fd, 0, 0); os.ftruncate(fd, 0); os.write(fd, str(time.time()).encode())
    finally: fcntl.flock(fd, fcntl.LOCK_UN); os.close(fd)
def get(url, binary=False, cache=True, tries=6):
    key = os.path.join(C, hashlib.sha1(url.encode()).hexdigest()[:20])
    if cache and os.path.exists(key): d = open(key, 'rb').read(); return d if binary else d.decode('utf-8', 'replace')
    host = urllib.parse.urlparse(url).hostname or ''
    for k in range(tries):
        _pace(host)
        try:
            r = op.open(urllib.request.Request(url, headers={'User-Agent': UA, 'Accept-Encoding': 'identity'}), timeout=60); d = r.read()
            if b'too-busy' in d[:2000] or b'"maxlag"' in d[:2000]: raise IOError('busy')
            if cache: open(key, 'wb').write(d)
            return d if binary else d.decode('utf-8', 'replace')
        except urllib.error.HTTPError as e:
            if e.code in (404, 403, 410): raise SystemExit(f'HTTP {e.code} fuer {url}')
            wait = float(e.headers.get('Retry-After') or 0) or min(60, 4 * 2 ** k)
        except Exception as e:
            wait = min(60, 4 * 2 ** k)
        time.sleep(wait)
    raise SystemExit(f'nicht erreichbar (mehrfach versucht): {url}')
def api(base, **p): p.setdefault('format', 'json'); p.setdefault('formatversion', '2'); return json.loads(get(base + '?' + urllib.parse.urlencode(p)))
COM = 'https://commons.wikimedia.org/w/api.php'
def cmd_kgs(q, art=''):
    K = json.load(open(os.path.join(C, '..', 'kgs.json'), encoding='utf-8')); ql = q.lower()
    for o in K:
        if (o['gemeinde'].lower() == ql or o['kanton'].lower() == ql or ql in o['gemeinde'].lower()) and art.lower() in o['art'].lower() and o['art'] not in ('Sammlungen',):
            print(json.dumps({k: o[k] for k in ('nr', 'name', 'art', 'gemeinde', 'kanton', 'lat', 'lon', 'egid', 'adresse')} | {'bilder': [b['url'] for b in o['bilder']]}, ensure_ascii=False))
def cmd_kgsbild(nr, out='.'):
    K = json.load(open(os.path.join(C, '..', 'kgs.json'), encoding='utf-8')); o = next(o for o in K if o['nr'] == int(nr)); os.makedirs(out, exist_ok=True)
    for b in o['bilder']:
        p = os.path.join(out, os.path.basename(b['url'])); open(p, 'wb').write(get(b['url'], True)); print(p, '|', b['foto'], b['copyright'])
def cmd_nahe(lat, lon, r='800'):
    q = f'''SELECT ?i ?iLabel ?typLabel ?coord ?bild WHERE {{ SERVICE wikibase:around {{ ?i wdt:P625 ?coord. bd:serviceParam wikibase:center "Point({lon} {lat})"^^geo:wktLiteral; wikibase:radius "{float(r)/1000}". }}
      OPTIONAL {{ ?i wdt:P18 ?bild }} OPTIONAL {{ ?i wdt:P31 ?typ }} SERVICE wikibase:label {{ bd:serviceParam wikibase:language "de,fr,it,en". }} }} LIMIT 300'''
    d = json.loads(get('https://query.wikidata.org/sparql?' + urllib.parse.urlencode({'query': q, 'format': 'json'}))); seen = {}
    for b in d['results']['bindings']:
        i = b['i']['value'].rsplit('/', 1)[1]; e = seen.setdefault(i, {'id': i, 'name': b.get('iLabel', {}).get('value'), 'typ': set(), 'coord': b['coord']['value'], 'bild': None})
        if 'typLabel' in b: e['typ'].add(b['typLabel']['value'])
        if 'bild' in b: e['bild'] = 'File:' + urllib.parse.unquote(b['bild']['value'].rsplit('/', 1)[1])
    for e in seen.values(): e['typ'] = sorted(e['typ']); print(json.dumps(e, ensure_ascii=False))
def cmd_kategorie(cat, mx='60'):
    d = api(COM, action='query', list='categorymembers', cmtitle=cat, cmlimit=min(500, int(mx)), cmtype='file|subcat')
    for m in d['query']['categorymembers']: print(m['title'])
def cmd_geo(lat, lon, r='500', mx='50'):
    d = api(COM, action='query', list='geosearch', gscoord=f'{lat}|{lon}', gsradius=min(10000, int(float(r))), gsnamespace=6, gslimit=min(500, int(mx)))
    for m in d['query']['geosearch']: print(json.dumps({'titel': m['title'], 'lat': m['lat'], 'lon': m['lon'], 'dist_m': m['dist']}, ensure_ascii=False))
def cmd_bild(title, w='960', out='.'):
    if not title.startswith('File:'): title = 'File:' + title
    d = api(COM, action='query', titles=title, prop='imageinfo', iiprop='url|extmetadata|size', iiurlwidth=int(w))
    pg = d['query']['pages'][0]
    if 'imageinfo' not in pg: raise SystemExit(f'Datei nicht gefunden: {title}')
    ii = pg['imageinfo'][0]; md = ii.get('extmetadata', {}); os.makedirs(out, exist_ok=True)
    url = ii.get('thumburl') or ii['url']; p = os.path.join(out, re.sub(r'[^\w.-]+', '_', title[5:])[:120])
    if not re.search(r'\.(jpe?g|png|webp)$', p, re.I): p += '.jpg'
    open(p, 'wb').write(get(url, True))
    strip = lambda s: re.sub('<[^>]+>', '', html.unescape(s or '')).strip()[:160]
    print(json.dumps({'datei': p, 'autor': strip(md.get('Artist', {}).get('value')), 'lizenz': strip(md.get('LicenseShortName', {}).get('value')), 'quelle': ii.get('descriptionurl'),
                      'beschreibung': strip(md.get('ImageDescription', {}).get('value')), 'datum': strip(md.get('DateTimeOriginal', {}).get('value'))}, ensure_ascii=False))
def cmd_wiki(lang, title):
    d = api(f'https://{lang}.wikipedia.org/w/api.php', action='query', prop='extracts|coordinates|pageimages', explaintext=1, titles=title, redirects=1, piprop='name')
    pg = d['query']['pages'][0]; print('#', pg.get('title'), pg.get('coordinates'), 'Bild:', pg.get('pageimage')); print((pg.get('extract') or '')[:9000])
def cmd_seite(url):
    t = get(url); imgs = sorted(set(urllib.parse.urljoin(url, m) for m in re.findall(r'<img[^>]+src="([^"]+)"', t)))
    txt = re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', re.sub(r'(?s)<(script|style)[^>]*>.*?</\1>', ' ', t))))
    links = sorted(set(urllib.parse.urljoin(url, m) for m in re.findall(r'href="([^"#]+)"', t)))
    print(txt[:7000]); print('\nBILDER:'); [print(i) for i in imgs[:60]]; print('\nLINKS:'); [print(l) for l in links[:150]]
def cmd_laden(url, path): os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True); open(path, 'wb').write(get(url, True)); print(path)

TYN = ['altes_wohnhaus', 'wohnblock', 'buero', 'industrie', 'altstadt', 'holzhaus', 'modernes_haus', 'scheune']
VARIANTEN = ['putz', 'putz_glatt', 'altstadt', 'bemalt', 'laube', 'sandstein', 'kalkstein', 'riegel', 'chalet', 'holz_hell', 'holz_dunkel', 'schindel', 'engadin',
             'stein', 'mediterran', 'romand', 'gruenderzeit', 'hotel', 'kirche', 'dom', 'dom_rund', 'palast', 'burg_kranz', 'burg_ziegel', 'wohnblock', 'buero', 'industrie', 'modern', 'scheune', 'backstein', 'fabrik', 'riegel_dunkel', 'schindel_holz', 'altstadt_laeden', 'burg']
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
def _huelle(P):          # konvexe Huelle (Grundriss von oben inkl. Dachvorsprung)
    P = sorted(set((round(x, 2), round(z, 2)) for x, z in P)); cr = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); lo, up = [], []
    if len(P) < 3: return P
    for q in P:
        while len(lo) >= 2 and cr(lo[-2], lo[-1], q) <= 0: lo.pop()
        lo.append(q)
    for q in reversed(P):
        while len(up) >= 2 and cr(up[-2], up[-1], q) <= 0: up.pop()
        up.append(q)
    return lo[:-1] + up[:-1]
def in_huelle(x, z, H):
    return len(H) >= 3 and all((H[(i + 1) % len(H)][0] - H[i][0]) * (z - H[i][1]) - (H[(i + 1) % len(H)][1] - H[i][1]) * (x - H[i][0]) >= -0.05 for i in range(len(H)))
def _buildings(ix, iz, huelle=False):
    import zlib, struct
    out = []; x0, z0 = ix * 8000, iz * 8000
    f = os.path.join(ROOT, 'r', f'{ix}_{iz}.b3z')
    if os.path.exists(f):
        raw = zlib.decompress(open(f, 'rb').read()); nC = struct.unpack_from('<I', raw, 4)[0]; dir_ = struct.unpack_from(f'<{nC * 4}I', raw, 8); base = 8 + nC * 16
        import array; U = array.array('H'); U.frombytes(raw[base:base + (len(raw) - base) // 2 * 2])
        for c in range(nC):
            p = dir_[c * 4 + 2]
            for _ in range(dir_[c * 4 + 1]):
                ty = U[p] & 7; nfl = U[p] >> 3 & 31; nV, nT, nE, nI = U[p + 2], U[p + 3], U[p + 4], U[p + 5]
                bx = (U[p + 6] + U[p + 7] * 65536 - 100000) / 10; bz = (U[p + 8] + U[p + 9] * 65536 - 100000) / 10; by = U[p + 10] / 10; g = U[p + 11] / 10
                v = U[p + 12:p + 12 + nV * 3]; xs = [bx + v[i * 3] / 10 for i in range(nV)]; ys = [by + v[i * 3 + 1] / 10 for i in range(nV)]; zs = [bz + v[i * 3 + 2] / 10 for i in range(nV)]
                out.append(dict(quelle='swissBUILDINGS3D', art=TYN[ty], stockwerke=nfl or None, xa=min(xs) + x0, xb=max(xs) + x0, za=min(zs) + z0, zb=max(zs) + z0, hoehe=round(max(ys) - (g or min(ys)), 1)))
                if huelle: out[-1]['h'] = _huelle([(xs[i] + x0, zs[i] + z0) for i in range(nV)])
                p += 12 + nV * 3 + nT * 3 + nE * 2 + nI * 2
    f = os.path.join(ROOT, 'r', f'{ix}_{iz}.json')
    if os.path.exists(f):
        for b in json.load(open(f)).get('bld', []):
            n = (len(b) - 5) // 2; xs = [b[5 + i * 2] / 10 + x0 for i in range(n)]; zs = [b[6 + i * 2] / 10 + z0 for i in range(n)]
            if n >= 3:
                out.append(dict(quelle='OpenStreetMap', art=TYN[b[1] & 7], stockwerke=None, xa=min(xs), xb=max(xs), za=min(zs), zb=max(zs), hoehe=b[0] / 10))
                if huelle: out[-1]['h'] = _huelle(list(zip(xs, zs)))
    return out
def cmd_gebaeude(lat, lon, r='40'):
    lat, lon, r = float(lat), float(lon), float(r); x = (lon - 8.225) * 76300; z = -(lat - 46.81) * 111200; ix, iz = math.floor(x / 8000), math.floor(z / 8000)
    if not os.path.exists(os.path.join(ROOT, 'r', f'{ix}_{iz}.json')): print(json.dumps({'hinweis': 'Hier hat das Spiel (noch) keine Einzelgebaeude (kein Detailgebiet).'}, ensure_ascii=False)); return
    res = []
    for b in _buildings(ix, iz):
        dx = max(b['xa'] - x, 0, x - b['xb']); dz = max(b['za'] - z, 0, z - b['zb']); d = math.hypot(dx, dz)
        if d <= r: cx, cz = (b['xa'] + b['xb']) / 2, (b['za'] + b['zb']) / 2; res.append((d, b, cx, cz))
    res.sort(key=lambda t: (t[0], (t[1]['xb'] - t[1]['xa']) * (t[1]['zb'] - t[1]['za'])))
    if not res: print(json.dumps({'hinweis': f'kein Gebaeude im Umkreis von {r:.0f} m – Koordinate pruefen'}, ensure_ascii=False))
    for d, b, cx, cz in res[:6]:
        print(json.dumps({'abstand_m': round(d, 1), 'auf_gebaeude': d == 0, 'mitte': [round(46.81 - cz / 111200, 6), round(8.225 + cx / 76300, 6)], 'groesse_m': [round(b['xb'] - b['xa']), round(b['zb'] - b['za'])],
                          'hoehe_m': b['hoehe'], 'art_im_spiel': b['art'], 'stockwerke': b['stockwerke'], 'quelle': b['quelle']}, ensure_ascii=False))
def cmd_pruefe(path):
    d = json.load(open(path, encoding='utf-8')); errs = []; HEX = re.compile(r'^#[0-9a-fA-F]{6}$')
    def prof(p, where):
        for k in ('wand', 'laeden', 'dach'):
            for c in p.get(k) or []:
                if not HEX.match(str(c)): errs.append(f'{where}.{k}: "{c}" ist keine Farbe #rrggbb')
        for k, v in (p.get('fassaden') or {}).items():
            if k not in TYN: errs.append(f'{where}.fassaden: unbekannte Gebaeudeart "{k}"')
            for x in (v if isinstance(v, list) and v else [v]):
                if x not in VARIANTEN: errs.append(f'{where}.fassaden.{k}: unbekannte Fassadenart "{x}"')
    for k in ('id', 'name', 'kanton'):
        if not d.get(k): errs.append(f'Feld "{k}" fehlt')
    if d.get('profil'): prof(d['profil'], 'profil')
    for i, b in enumerate(d.get('bereiche') or []):
        w = f'bereiche[{i}] {b.get("id")}'
        if not (isinstance(b.get('mitte'), list) and len(b['mitte']) == 2 and 45.7 < b['mitte'][0] < 47.9 and 5.9 < b['mitte'][1] < 10.6): errs.append(f'{w}: "mitte" muss [Breite, Laenge] in der Schweiz sein')
        if not (isinstance(b.get('radius'), (int, float)) and 30 <= b['radius'] <= 30000): errs.append(f'{w}: "radius" (Meter) fehlt oder unplausibel')
        prof(b, w)
    for i, l in enumerate(d.get('wahrzeichen') or []):
        w = f'wahrzeichen[{i}] {l.get("name")}'
        if not (isinstance(l.get('lat'), (int, float)) and isinstance(l.get('lon'), (int, float)) and 45.7 < l['lat'] < 47.9 and 5.9 < l['lon'] < 10.6): errs.append(f'{w}: lat/lon fehlt oder ausserhalb der Schweiz')
        if l.get('fassade') is None and 'fassade' in l:        # null = nur Name in der Ortsanzeige, Aussehen bleibt beim Ortsprofil
            if not l.get('name'): errs.append(f'{w}: ein Wahrzeichen ohne Fassadenart ("fassade": null) braucht einen Namen')
        elif l.get('fassade') not in VARIANTEN: errs.append(f'{w}: unbekannte Fassadenart "{l.get("fassade")}"')
        for k in ('wand', 'laeden', 'dach', 'sockel'):
            if l.get(k) is not None and not HEX.match(str(l[k])): errs.append(f'{w}.{k}: "{l[k]}" ist keine Farbe #rrggbb')
        if l.get('sicherheit') not in ('hoch', 'mittel', 'tief'): errs.append(f'{w}: "sicherheit" muss hoch, mittel oder tief sein')
    print('OK' if not errs else '\n'.join(errs)); sys.exit(1 if errs else 0)

def cmd_bogen(*args):
    from PIL import Image, ImageDraw
    files, out = list(args[:-1])[:12], args[-1]; W, H = 400, 300; cols = 4 if len(files) > 6 else 3 if len(files) > 4 else 2; rows = (len(files) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * W, rows * H), (40, 40, 40)); d = ImageDraw.Draw(sheet)
    for i, f in enumerate(files):
        try: im = Image.open(f).convert('RGB'); im.thumbnail((W - 6, H - 6))
        except Exception: continue
        x, y = (i % cols) * W + 3, (i // cols) * H + 3; sheet.paste(im, (x, y)); d.rectangle((x, y, x + 26, y + 20), fill=(0, 0, 0)); d.text((x + 6, y + 4), str(i + 1), fill=(255, 255, 0))
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True); sheet.save(out, quality=82); print(out); [print(i + 1, f) for i, f in enumerate(files)]

if __name__ == '__main__':
    if len(sys.argv) < 2 or sys.argv[1] not in [n[4:] for n in globals() if n.startswith('cmd_')]: print(__doc__); sys.exit(1)
    globals()['cmd_' + sys.argv[1]](*sys.argv[2:])
