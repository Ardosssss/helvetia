#!/usr/bin/env python3
"""Beromünster LU (Gemeinde 1081): wiederholbarer, räumlich begrenzter Gebäudeimport für die Fassaden im Spiel.

Quellen (alle frei nutzbar mit Quellenangabe, Einzelheiten in ort/QUELLEN.md):
  swissBUILDINGS3D 3.0   swisstopo STAC, Collection ch.swisstopo.swissbuildings3d_3_0 (je Kachel das neueste Item)
  GWR LU                 BFS, https://public.madd.bfs.admin.ch/lu.zip
  Bauinventar LU         Kanton Luzern, https://download.geo.lu.ch/produkt/bilukdvx_col_v4 (Open-By)
  stil/orte/beromuenster.json  gepflegte Farben aus Fotos (Startliste)

Ablauf (nur benötigte Kacheln, Zwischenspeicher, höchstens 3 Versuche je Download):
  1. GWR: neu laden nur, wenn der Server eine neuere Datei hat (Last-Modified); Gebäude und Eingänge der Gemeinde 1081
  2. STAC: Kacheln mit Gebäuden der Gemeinde; Cache data/b3d/t2/<kachel>.pkl nur erneuern, wenn das Asset neuer ist (b3d_fetch.work)
  3. Bauinventar: Paket nur laden, wenn es fehlt oder älter als 30 Tage ist
  4. Abgleich: Spielgebäude (r/*.b3z) -> EGID (GWR-Gebäudepunkt im Grundriss, sonst gleiche Dachpunkte in swissBUILDINGS3D) -> GWR, Bauinventar, Foto-Farben
  5. Fassadenplan je Aussenwand: Geschosse, Achsen, Fenstertyp, Läden, Sockel, Türen an den GWR-Eingängen, Läden im Erdgeschoss
  Ausgabe: ort/beromuenster.json (Spiel), ort/bilanz.json (Abdeckung je Ortsteil)

  cd pipeline && python3 beromuenster.py            alles (Downloads nur bei Bedarf)
  python3 kamine_lidar.py && python3 beromuenster.py  Kamine der Fokusflächen an der gemessenen Stelle (data/beromuenster/kamine_lidar.json)
  python3 solar_luftbild.py && python3 beromuenster.py  Lage der Solarmodule aus dem Luftbild (data/beromuenster/solar_luftbild.json)
  python3 beromuenster.py --offline                 nur Cache
"""
import os, sys, json, math, calendar, zlib, csv, io, zipfile, pickle, time, collections, email.utils, re, http.cookiejar, urllib.request, urllib.parse
import numpy as np
from shapely.geometry import Point, Polygon, LineString, MultiPoint, shape
from shapely.ops import polygonize, unary_union
from shapely.strtree import STRtree
from shapely import from_wkb
from scipy.spatial import cKDTree
from pyproj import Transformer
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geo import wx, wz, opener
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
CACHE = os.path.join(ROOT, 'data', 'beromuenster'); os.makedirs(CACHE, exist_ok=True)
OFFLINE = '--offline' in sys.argv
GDE = '1081'
TW = Transformer.from_crs(2056, 4326, always_xy=True)
def game(E, N):
    lo, la = TW.transform(E, N); return wx(lo), wz(la)

def laden(url, ziel, tries=3, timeout=600, headers=None, cj=None):
    """Download mit höchstens tries Versuchen; schreibt atomar."""
    op = opener
    for k in range(tries):
        try:
            r = op.open(urllib.request.Request(url, headers=headers or {}), timeout=timeout); d = r.read()
            open(ziel + '.tmp', 'wb').write(d); os.replace(ziel + '.tmp', ziel); return r
        except Exception as e:
            print('  Versuch', k + 1, 'fehlgeschlagen:', str(e)[:120]); time.sleep(3 * (k + 1))
    return None

# ------------------------------------------------------------------ 1. GWR LU
GWRZ = os.path.join(ROOT, 'data', 'gwr', 'gwr_lu.zip')
if not OFFLINE:
    try:
        lm = opener.open(urllib.request.Request('https://public.madd.bfs.admin.ch/lu.zip', method='HEAD'), timeout=60).headers.get('Last-Modified')
        neu = not os.path.exists(GWRZ) or email.utils.parsedate_to_datetime(lm).timestamp() > os.path.getmtime(GWRZ)
    except Exception as e:
        print('GWR: Server nicht erreichbar, Cache wird benutzt:', str(e)[:80]); neu = not os.path.exists(GWRZ)
    if neu: print('GWR LU: neue Fassung wird geladen'); laden('https://public.madd.bfs.admin.ch/lu.zip', GWRZ)
zg = zipfile.ZipFile(GWRZ)
with zg.open('gebaeude_batiment_edificio.csv') as fh:
    GEB = {int(r['EGID']): r for r in csv.DictReader(io.TextIOWrapper(fh, 'utf-8'), delimiter='\t') if r['GGDENR'] == GDE and r['EGID'].isdigit()}
with zg.open('eingang_entree_entrata.csv') as fh:
    EIN = collections.defaultdict(list)
    for r in csv.DictReader(io.TextIOWrapper(fh, 'utf-8'), delimiter='\t'):
        if r['EGID'].isdigit() and int(r['EGID']) in GEB and r['DKODE']: EIN[int(r['EGID'])].append(r)
GWR_STAND = time.strftime('%Y-%m-%d', time.gmtime(os.path.getmtime(GWRZ)))
print('GWR', GWR_STAND, '| Gebäude Gemeinde', GDE, len(GEB), '| mit Eingang', len(EIN))
def ortsteil(egid):
    e = EIN.get(egid)
    if not e: return None
    n = collections.Counter(r['DPLZNAME'] for r in e).most_common(1)[0][0]
    return {'Beromünster': 'Beromünster', 'Gunzwil': 'Gunzwil', 'Neudorf': 'Neudorf', 'Schwarzenbach LU': 'Schwarzenbach'}.get(n, 'Weiler')
GPT = [(e, *game(float(r['GKODE']), float(r['GKODN']))) for e, r in GEB.items() if r['GKODE'] and r['GSTAT'] == '1004']

# ------------------------------------------------------------------ 1b. Läden und Gaststätten aus OpenStreetMap (lokaler Auszug data/ch.osm.pbf, ODbL)
# Zuordnung zum Gebäude über die Adresse (Strasse, Nummer, PLZ = GWR-Eingang) oder über die Lage des OSM-Punkts im Grundriss
OSMF = os.path.join(ROOT, 'data', 'ch.osm.pbf'); OSMC = os.path.join(ROOT, 'data', 'beromuenster', 'osm_laeden.json')
LADEN_AMENITY = {'restaurant', 'cafe', 'bar', 'pub', 'fast_food', 'bank', 'pharmacy', 'post_office', 'ice_cream', 'biergarten'}
ADR = {}
for eg_, lst in EIN.items():
    for e in lst: ADR.setdefault((e['STRNAME'], e['DEINR'], e['DPLZ4']), eg_)
ADR_OHNE_PLZ = collections.defaultdict(set)
for (st, nr, _), eg_ in ADR.items(): ADR_OHNE_PLZ[(st, nr)].add(eg_)
if os.path.exists(OSMF) and (not os.path.exists(OSMC) or os.path.getmtime(OSMC) < os.path.getmtime(OSMF)):
    import osmium
    print('OSM: Läden und Gaststätten werden aus', os.path.basename(OSMF), 'gelesen')
    PLZ = {k[2] for k in ADR}; OSML = []
    for o in osmium.FileProcessor(OSMF).with_filter(osmium.filter.KeyFilter('shop', 'amenity', 'craft')):
        t = o.tags; art = 'shop=' + t['shop'] if 'shop' in t else 'amenity=' + t['amenity'] if t.get('amenity') in LADEN_AMENITY else 'craft=' + t['craft'] if 'craft' in t else None
        if not art or t.get('shop') in ('vacant', 'no'): continue
        rec = {'art': art, 'osm': o.type_str() + str(o.id), 'str': t.get('addr:street'), 'nr': t.get('addr:housenumber'), 'plz': t.get('addr:postcode')}
        if o.is_node():
            if not (8.10 < o.location.lon < 8.28 and 47.15 < o.location.lat < 47.27): continue
            rec['lon'], rec['lat'] = round(o.location.lon, 7), round(o.location.lat, 7)
        elif not (rec['plz'] in PLZ and rec['str']): continue
        OSML.append(rec)
    os.makedirs(os.path.dirname(OSMC), exist_ok=True); json.dump(OSML, open(OSMC, 'w'), ensure_ascii=False)
OSML = json.load(open(OSMC)) if os.path.exists(OSMC) else []
# Schaufenster nur, wo sie zur Nutzung passen: Läden, Bank, Post, Apotheke, Café, Imbiss; nicht Hofladen, Werkstatt, Handwerk, Restaurant/Bar (Gasthäuser haben Fenster)
SCHAUFENSTER = lambda a: (a.startswith('shop=') and a not in ('shop=farm', 'shop=car_repair')) or a in ('amenity=bank', 'amenity=post_office', 'amenity=pharmacy', 'amenity=cafe', 'amenity=ice_cream', 'amenity=fast_food')
OSML = [o_ for o_ in OSML if SCHAUFENSTER(o_['art'])]
OSM_STAND = time.strftime('%Y-%m-%d', time.gmtime(os.path.getmtime(OSMF))) if os.path.exists(OSMF) else None
OSM_EGID = collections.defaultdict(list); OSM_PT = []
for o_ in OSML:
    eg_ = ADR.get((o_['str'], o_['nr'], o_['plz'])) if o_['str'] and o_['nr'] else None
    if not eg_ and o_['str'] and o_['nr'] and len(ADR_OHNE_PLZ.get((o_['str'], o_['nr']), ())) == 1 and 'lon' in o_: eg_ = next(iter(ADR_OHNE_PLZ[(o_['str'], o_['nr'])]))
    if eg_: OSM_EGID[eg_].append(o_)
    elif 'lon' in o_: OSM_PT.append(((o_['lon'] - 8.225) * 76300, -(o_['lat'] - 46.81) * 111200, o_))
osm_tree = cKDTree(np.array([(x, z) for x, z, _ in OSM_PT])) if OSM_PT else None
print('OSM', OSM_STAND, '| Läden/Gaststätten im Gebiet', len(OSML), '| per Adresse', sum(len(v) for v in OSM_EGID.values()), '| per Lage zu prüfen', len(OSM_PT))

# ------------------------------------------------------------------ 1c. Solaranlagen: BFE-Register der Elektrizitätsproduktionsanlagen (opendata.swiss, «BY»)
# https://data.geo.admin.ch/ch.bfe.elektrizitaetsproduktionsanlagen/… (CSV, LV95). Je Anlage EGID, Leistung kW, teils Neigung und Ausrichtung je Teilfläche (PlantDetail).
BFEZ = os.path.join(ROOT, 'data', 'bfe', 'epa.csv.zip')
if not OFFLINE and (not os.path.exists(BFEZ) or time.time() - os.path.getmtime(BFEZ) > 30 * 86400):
    os.makedirs(os.path.dirname(BFEZ), exist_ok=True); print('BFE-Register wird geladen')
    laden('https://data.geo.admin.ch/ch.bfe.elektrizitaetsproduktionsanlagen/elektrizitaetsproduktionsanlagen/elektrizitaetsproduktionsanlagen_2056.csv.zip', BFEZ)
PV = collections.defaultdict(lambda: {'kw': 0.0, 'teile': [], 'art': ''}); BFE_STAND = None
if os.path.exists(BFEZ):
    BFE_STAND = time.strftime('%Y-%m-%d', time.gmtime(os.path.getmtime(BFEZ)))
    with zipfile.ZipFile(BFEZ) as zb:
        anl = {r['xtf_id']: r for r in csv.DictReader(io.TextIOWrapper(zb.open('ElectricityProductionPlant.csv'), 'utf-8-sig'))
               if r['SubCategory'] == 'subcat_2' and r['EGID'].isdigit() and int(r['EGID']) in GEB}   # Feld Municipality = Ortschaft: Gemeinde über die EGID
        for r in anl.values(): e_ = int(r['EGID']); PV[e_]['kw'] += float(r['TotalPower'] or 0); PV[e_]['art'] = PV[e_]['art'] or r['PlantCategory']
        for r in csv.DictReader(io.TextIOWrapper(zb.open('PlantDetail.csv'), 'utf-8-sig')):
            a_ = anl.get(r['ElectricityProductionPlantR'])
            if a_ and r['Power']: PV[int(a_['EGID'])]['teile'].append((float(r['Power']), float(r['Inclination'] or 0), r['Orientation']))
print('BFE-Register', BFE_STAND, '| Solaranlagen mit EGID in der Gemeinde:', len(PV))

# ------------------------------------------------------------------ 2. swissBUILDINGS3D über STAC
STAC = 'https://data.geo.admin.ch/api/stac/v1/collections/ch.swisstopo.swissbuildings3d_3_0/items'
TILES = json.load(open(os.path.join(ROOT, 'data', 'b3d_tiles.json')))
pts_wgs = [TW.transform(float(r['GKODE']), float(r['GKODN'])) for r in GEB.values() if r['GKODE']]
noetig = sorted({k for k, v in TILES.items() if re.match(r'^\d{4}-\d{2}$', k) for lo, la in pts_wgs if v['bbox'][0] <= lo <= v['bbox'][2] and v['bbox'][1] <= la <= v['bbox'][3]})
MAN = os.path.join(CACHE, 'stac_manifest.json'); man = json.load(open(MAN)) if os.path.exists(MAN) else {}
if not OFFLINE:
    lo = [p[0] for p in pts_wgs]; la = [p[1] for p in pts_wgs]
    url = STAC + '?' + urllib.parse.urlencode({'bbox': f'{min(lo) - .002},{min(la) - .002},{max(lo) + .002},{max(la) + .002}', 'limit': 100})
    try:
        items = json.load(opener.open(url, timeout=60))['features']
        best = {}
        for f in items:
            m = re.match(r'swissbuildings3d_3_0_(\d{4})_(\d{4}-\d{2})$', f['id'])
            if m and m.group(2) in noetig and int(m.group(1)) >= best.get(m.group(2), (0,))[0]: best[m.group(2)] = (int(m.group(1)), f)
        import b3d_fetch
        for k, (jahr, f) in sorted(best.items()):
            a = next((a for n, a in f['assets'].items() if n.endswith('citygml.zip')), None) or next(a for n, a in f['assets'].items() if n.endswith('gdb.zip'))
            pk = os.path.join(ROOT, 'data', 'b3d', 't2', k + '.pkl'); upd = calendar.timegm(time.strptime(a['updated'][:19], '%Y-%m-%dT%H:%M:%S'))
            aktuell = os.path.exists(pk) and os.path.getmtime(pk) > upd
            man[k] = {'item': f['id'], 'jahr': jahr, 'asset': a['href'], 'aktualisiert': a['updated'], 'pruefsumme': a.get('file:checksum'), 'cache': 'aktuell' if aktuell else 'neu geladen'}
            if not aktuell:
                print('swissBUILDINGS3D', k, 'neuer als Cache: wird geladen'); TILES[k].update({'url': a['href'] if a['href'].endswith('citygml.zip') else None, 'latest': str(jahr)})
                if os.path.exists(pk): os.remove(pk)
                b3d_fetch.work((k, TILES[k]))
        json.dump(man, open(MAN, 'w'), indent=1)
    except Exception as e: print('STAC nicht erreichbar, Cache wird benutzt:', str(e)[:100])
print('swissBUILDINGS3D-Kacheln mit Gebäuden der Gemeinde:', noetig, '| Manifest', {k: v['cache'] for k, v in man.items()})
B3D = []
for k in noetig:
    for o in pickle.load(open(os.path.join(ROOT, 'data', 'b3d', 't2', k + '.pkl'), 'rb')):
        V = o['V']; c = V[:, :2].mean(0); gx, gz = game(c[0], c[1]); B3D.append((gx, gz, float(V[:, 2].max()), int(o.get('egid') or 0)))
b3tree = cKDTree(np.array([(b[0], b[1]) for b in B3D]))

# ------------------------------------------------------------------ 2b. Gemessene Grundrisse: swissBUILDINGS3D 3.0, Ebene «Floor» der FileGDB (gleiche Kachel wie oben)
# Die Wände stehen auf dem Grundriss, das Dach ragt um den gemessenen Dachvorsprung darüber hinaus. Cache je Kachel: data/beromuenster/floor/<kachel>.pkl
# (Liste von (EGID, [Ringe als LV95-Koordinaten])); neu geladen nur, wenn das STAC-Asset neuer ist. Die GDB wird nach dem Lesen gelöscht.
FLC = os.path.join(CACHE, 'floor'); os.makedirs(FLC, exist_ok=True)
def floor_kachel(k):
    pk = os.path.join(FLC, k + '.pkl'); m = man.get(k)
    neu = m and os.path.exists(pk) and os.path.getmtime(pk) < calendar.timegm(time.strptime(m['aktualisiert'][:19], '%Y-%m-%dT%H:%M:%S'))
    if os.path.exists(pk) and (OFFLINE or not neu): return pickle.load(open(pk, 'rb'))
    if OFFLINE or not m: return []
    import pyogrio, shutil
    from b3d_gdb import rings
    z = os.path.join(FLC, k + '.gdb.zip'); d = os.path.join(FLC, k + '_gdb')
    if not laden(m['asset'].replace('.citygml.zip', '.gdb.zip'), z): return pickle.load(open(pk, 'rb')) if os.path.exists(pk) else []
    with zipfile.ZipFile(z) as zf: zf.extractall(d)
    g0 = os.path.abspath(next(os.path.join(d, n) for n in os.listdir(d) if n.endswith('.gdb'))); v = os.path.join(d, 'floor.vrt')
    open(v, 'w').write('<OGRVRTDataSource><OGRVRTLayer name="Floor"><SrcDataSource relativeToVRT="0">%s</SrcDataSource><SrcLayer>Floor</SrcLayer><GeometryType>wkbMultiPolygon25D</GeometryType></OGRVRTLayer></OGRVRTDataSource>' % g0)
    meta, _, geom, fl = pyogrio.raw.read(v, layer='Floor', columns=['EGID']); out = []
    for q, wkb in enumerate(geom):
        if wkb is None: continue
        eg = fl[0][q]; out.append((int(eg) if eg is not None and eg == eg else 0, [[r[:, :2].copy() for r in p] for p in rings(wkb)]))
    pickle.dump(out, open(pk + '.tmp', 'wb'), protocol=4); os.replace(pk + '.tmp', pk); os.remove(z); shutil.rmtree(d, ignore_errors=True)
    print('  Grundrisse', k, len(out)); return out
FLOOR = []
for k in noetig:
    for eg, polys in floor_kachel(k):
        for p in polys:
            ri = []
            for r in p:
                lo, la = TW.transform(r[:, 0], r[:, 1]); ri.append(list(zip(wx(np.asarray(lo)), wz(np.asarray(la)))))
            try: pg = Polygon(ri[0], ri[1:]).buffer(0)
            except Exception: continue
            if pg.area > 4: FLOOR.append((eg, pg))
floor_tree = STRtree([p for _, p in FLOOR]) if FLOOR else None
print('Gemessene Grundrisse (Floor):', len(FLOOR))

# ------------------------------------------------------------------ 3. Bauinventar LU
BIZ = os.path.join(ROOT, 'data', 'bauinventar_lu', 'BILUKDVX_COL_V4_shp.zip')
if not OFFLINE and (not os.path.exists(BIZ) or time.time() - os.path.getmtime(BIZ) > 30 * 86400):
    print('Bauinventar LU wird geladen (öffentlicher Download, Open-By)'); os.makedirs(os.path.dirname(BIZ), exist_ok=True)
    cj = http.cookiejar.CookieJar(); op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj), *[h for h in opener.handlers if isinstance(h, (urllib.request.ProxyHandler, urllib.request.HTTPSHandler))])
    seite = op.open('https://download.geo.lu.ch/produkt/bilukdvx_col_v4', timeout=60).read().decode('utf-8', 'ignore')
    i = seite.find('id="download-form-right"'); tok = re.search(r'name="authenticity_token" value="([^"]+)"', seite[i:]).group(1)
    class Kein(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, *a, **k): return None
    op2 = urllib.request.build_opener(Kein, urllib.request.HTTPCookieProcessor(cj), *[h for h in opener.handlers if isinstance(h, (urllib.request.ProxyHandler, urllib.request.HTTPSHandler))])
    try: r = op2.open(urllib.request.Request('https://download.geo.lu.ch/download/bilukdvx_col_v4', data=urllib.parse.urlencode({'authenticity_token': tok, 'format': 'shp'}).encode(), headers={'Referer': 'https://download.geo.lu.ch/produkt/bilukdvx_col_v4'}), timeout=60); hdr = r.headers
    except urllib.error.HTTPError as e: hdr = e.headers
    ziel = hdr.get('x-ajax-redirect-url'); d = op.open(ziel, timeout=300).read(); open(BIZ + '.tmp', 'wb').write(d); os.replace(BIZ + '.tmp', BIZ)
import pyogrio
meta, _, geom, flds = pyogrio.raw.read(f'/vsizip/{BIZ}/daten/DKPFBINV_V3_PY.shp'); F = dict(zip(meta['fields'], flds))
BINV = []
for i in range(len(geom)):
    if not F['GEMEINDE'][i] or 'Berom' not in str(F['GEMEINDE'][i]): continue
    pg = from_wkb(geom[i]); pts = [game(x, y) for x, y in pg.exterior.coords] if pg.geom_type == 'Polygon' else [game(x, y) for x, y in max(pg.geoms, key=lambda q: q.area).exterior.coords]
    BINV.append({'pg': Polygon(pts).buffer(0), 'egid': int(F['EGID'][i]) if F['EGID'][i] and F['EGID'][i] > 0 else 0, 'bew': int(F['BEWERTUNG'][i] or 0), 'gattung': str(F['BAUGATTUNG'][i] or '').split(' ([')[0], 'name': F['OBJEKTNAME'][i] or ''})
BI_EGID = {b['egid']: b for b in BINV if b['egid']}; bi_tree = STRtree([b['pg'] for b in BINV])
meta, _, geom, flds = pyogrio.raw.read(f'/vsizip/{BIZ}/daten/DKPFBAGR_V2_PY.shp'); F = dict(zip(meta['fields'], flds)); BAGR = []          # Baugruppen (Ortsbild)
for i in range(len(geom)):
    if F['GEMEINDE'][i] and 'Berom' in str(F['GEMEINDE'][i]):
        pg = from_wkb(geom[i]); parts = [pg] if pg.geom_type == 'Polygon' else list(pg.geoms)
        BAGR.append((re.sub(r'^\[\w\] ', '', F['BAGR_NAME'][i]), unary_union([Polygon([game(x, y) for x, y in q.exterior.coords]).buffer(0) for q in parts])))
def baugruppe(x, z): return next((n for n, pg in BAGR if pg.contains(Point(x, z))), None)
BI_STAND = time.strftime('%Y-%m-%d', time.gmtime(os.path.getmtime(BIZ)))
print('Bauinventar', BI_STAND, '| Beromünster', len(BINV), 'Objekte,', len(BI_EGID), 'mit EGID')

# ------------------------------------------------------------------ Fotos/Farben (Startliste stil/orte/beromuenster.json)
STIL = json.load(open(os.path.join(ROOT, 'stil', 'orte', 'beromuenster.json')))
LM = [w for w in STIL['wahrzeichen'] if w.get('lat') and w.get('fassade') is not None]
for w in LM: w['gx'], w['gz'] = wx(w['lon']), wz(w['lat'])
PILOT = json.load(open(os.path.join(ROOT, 'pilot', 'flaecke.json')))

# ------------------------------------------------------------------ 4. Spielgebäude (r/*.b3z) der Gemeinde
def lese_b3z(ix, iz):
    raw = zlib.decompress(open(os.path.join(ROOT, 'r', f'{ix}_{iz}.b3z'), 'rb').read()); h = np.frombuffer(raw, '<u4', 2); nC = int(h[1])
    dr = np.frombuffer(raw, '<u4', nC * 4, 8).reshape(nC, 4); U = np.frombuffer(raw, '<u2', offset=8 + nC * 16).astype(np.int64); out = []
    for c in dr:
        p = int(c[2])
        for _ in range(int(c[1])):
            p0 = p; ty = int(U[p] & 7); fl = int(U[p] >> 8); nfl = int(U[p] >> 3 & 31); nV, nT, nE, nI = (int(U[p + k]) for k in range(2, 6))
            bx = (U[p + 6] + U[p + 7] * 65536 - 100000) / 10; bz = (U[p + 8] + U[p + 9] * 65536 - 100000) / 10; by = U[p + 10] / 10; gr = U[p + 11] / 10
            v0 = p + 12; V = np.array([(bx + U[v0 + i * 3] / 10 + ix * 8000, by + U[v0 + i * 3 + 1] / 10, bz + U[v0 + i * 3 + 2] / 10 + iz * 8000) for i in range(nV)])
            t0 = v0 + nV * 3; T = U[t0:t0 + nT * 3].reshape(-1, 3); e0 = t0 + nT * 3; E = U[e0:e0 + nE * 2].reshape(-1, 2); p = e0 + nE * 2 + nI * 2; I = U[e0 + nE * 2:p].reshape(-1, 2)
            out.append({'r': f'{ix}_{iz}', 'p0': p0, 'by': by, 'ty': ty, 'fl': fl, 'nfl': nfl, 'gr': gr, 'bx': int(round(bx * 10)), 'bz': int(round(bz * 10)), 'V': V, 'T': T, 'E': E, 'I': I})
    return out
REGS = sorted({(math.floor(x / 8000), math.floor(z / 8000)) for _, x, z in GPT})
GB = [b for ix, iz in REGS for b in lese_b3z(ix, iz)]
gpt_tree = cKDTree(np.array([(x, z) for _, x, z in GPT])); GPT_E = [e for e, _, _ in GPT]
STR = []                                                                                # Strassen der Spielregionen (r/*.json): Lage der Garagentore
for ix_, iz_ in REGS:
    try: rj = json.load(open(os.path.join(ROOT, 'r', f'{ix_}_{iz_}.json')))
    except Exception: continue
    for a in rj.get('roads', []):
        pts = [(ix_ * 8000 + a[6 + 2 * k] / 10, iz_ * 8000 + a[7 + 2 * k] / 10) for k in range((len(a) - 6) // 2)]
        if len(pts) >= 2: STR.append(LineString(pts))
str_tree = STRtree(STR) if STR else None
def grundriss(b):
    V = b['V']; ls = [LineString([(V[a][0], V[a][2]), (V[c][0], V[c][2])]) for a, c in b['E'] if a != c]
    P = list(polygonize(unary_union(ls))) if ls else []
    ecken = {int(i) for e in b['E'] for i in e}                                      # Wandecken, nicht Dachpunkte (Dachüberstand)
    H = MultiPoint([(V[i][0], V[i][2]) for i in ecken]).convex_hull
    if P:
        G = unary_union(P).buffer(0)
        if G.area >= .5 * H.area: return G                                            # Wandring geschlossen
    return H                                                                            # offener Wandring (z. B. Gärbigass 5): Hülle der Wandecken
IM = []                                                                                 # Spielgebäude im Gemeindegebiet
for b in GB:
    if b['fl'] & 1 or len(b['E']) < 3: continue
    xs, zs = b['V'][:, 0], b['V'][:, 2]; cx, cz = (xs.min() + xs.max()) / 2, (zs.min() + zs.max()) / 2
    d, j = gpt_tree.query((cx, cz))
    if d > 35: continue
    b['cx'], b['cz'] = cx, cz; b['P'] = grundriss(b); IM.append(b)
fp_tree = STRtree([b['P'] for b in IM])
print('Spielgebäude im Gemeindegebiet:', len(IM), 'aus Regionen', REGS)

# EGID: GWR-Gebäudepunkt im Grundriss, sonst swissBUILDINGS3D mit gleichen Dachpunkten
stat = collections.Counter()
for b in IM:
    inn = [GPT_E[j] for j in gpt_tree.query_ball_point((b['cx'], b['cz']), 40) if b['P'].buffer(.5).contains(Point(GPT[j][1], GPT[j][2]))]
    eg = 0
    if len(inn) == 1: eg = inn[0]; stat['EGID aus GWR-Punkt'] += 1
    elif len(inn) > 1: eg = min(inn, key=lambda e: math.hypot(game(float(GEB[e]['GKODE']), float(GEB[e]['GKODN']))[0] - b['cx'], game(float(GEB[e]['GKODE']), float(GEB[e]['GKODN']))[1] - b['cz'])); stat['EGID aus GWR-Punkt (mehrere)'] += 1
    else:
        dd, j = b3tree.query((b['cx'], b['cz']))
        if dd < 4 and abs(B3D[j][2] - b['V'][:, 1].max()) < .6 and B3D[j][3] in GEB: eg = B3D[j][3]; stat['EGID aus swissBUILDINGS3D'] += 1
        else: stat['ohne EGID'] += 1
    b['egid'] = eg
print('Abgleich:', dict(stat))

# Wände auf dem gemessenen Grundriss: Floor-Fläche innerhalb des Dachumrisses des Spielgebäudes (bei geteilten Blöcken nur der eigene Teil).
# Oberkante jeder Wand = Dachfläche senkrecht darüber; Knicke (First, Grat, Dachstufe) werden als eigene Wandpunkte eingefügt.
# Ohne passenden Grundriss (Fläche < 45 % des Dachs, mittlerer Vorsprung > 3,5 m) bleiben die Wände an der Dachkante (wie bisher, Vorsprung geschätzt).
def dach_profil(b):
    V = b['V']; tri = V[b['T']]; n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); nl = np.linalg.norm(n, axis=1); ok = nl > 1e-6
    tri = tri[ok & (np.abs(n[:, 1]) > .2 * np.where(nl > 0, nl, 1))]                   # fast senkrechte Dachteile tragen keine Wand
    A, B, C = tri[:, 0][:, [0, 2]], tri[:, 1][:, [0, 2]], tri[:, 2][:, [0, 2]]; hA, hB, hC = tri[:, 0, 1], tri[:, 1, 1], tri[:, 2, 1]
    d = (B[:, 1] - C[:, 1]) * (A[:, 0] - C[:, 0]) + (C[:, 0] - B[:, 0]) * (A[:, 1] - C[:, 1]); d = np.where(np.abs(d) > 1e-9, d, 1e-9)
    def h(x, z):
        w0 = ((B[:, 1] - C[:, 1]) * (x - C[:, 0]) + (C[:, 0] - B[:, 0]) * (z - C[:, 1])) / d; w1 = ((C[:, 1] - A[:, 1]) * (x - C[:, 0]) + (A[:, 0] - C[:, 0]) * (z - C[:, 1])) / d; w2 = 1 - w0 - w1
        m = np.minimum(np.minimum(w0, w1), w2); hv = w0 * hA + w1 * hB + w2 * hC; inn = m >= -1e-3
        return float(hv[inn].max()) if inn.any() else float(hv[np.argmax(m)])
    kanten = np.concatenate([np.stack([A, B], 1), np.stack([B, C], 1), np.stack([C, A], 1)])
    return tri, h, kanten
def schnitt_t(p, q, K):
    """Parameter t auf p->q, wo die Strecke Dreieckskanten (Grundriss) kreuzt."""
    r = q - p; s = K[:, 1] - K[:, 0]; den = r[0] * s[:, 1] - r[1] * s[:, 0]; ok = np.abs(den) > 1e-9; den = np.where(ok, den, 1)
    w = K[:, 0] - p; t = (w[:, 0] * s[:, 1] - w[:, 1] * s[:, 0]) / den; u = (w[:, 0] * r[1] - w[:, 1] * r[0]) / den
    return t[ok & (t > .002) & (t < .998) & (u >= -1e-6) & (u <= 1 + 1e-6)]
def profil_vereinfachen(P, tol=.08):
    """Douglas-Peucker auf (Strecke s, Höhe y); Endpunkte bleiben."""
    if len(P) <= 2: return P
    s0, y0 = P[0]; s1, y1 = P[-1]; best, bi = -1, 0
    for i in range(1, len(P) - 1):
        s, y = P[i]; yl = y0 + (y1 - y0) * (s - s0) / (s1 - s0) if s1 > s0 else y0; e = abs(y - yl)
        if e > best: best, bi = e, i
    if best <= tol: return [P[0], P[-1]]
    return profil_vereinfachen(P[:bi + 1], tol)[:-1] + profil_vereinfachen(P[bi:], tol)
def fuss(b):
    if floor_tree is None or b['fl'] & 1: return None
    tri, h, K = dach_profil(b)
    if not len(tri): return None
    Rr = unary_union([q for q in (Polygon(t[:, [0, 2]]).buffer(0) for t in b['V'][b['T']]) if q.area > 1e-4]).buffer(0)
    if Rr.is_empty or Rr.area < 12: return None
    cand = [FLOOR[j][1] for j in floor_tree.query(Rr) if FLOOR[j][1].intersection(Rr).area > .3 * min(FLOOR[j][1].area, Rr.area)]
    if not cand: return None
    try: F = unary_union(cand).buffer(.06, join_style=2).buffer(-.06, join_style=2).buffer(0).intersection(Rr.buffer(.02)).buffer(0)
    except Exception: return None   # Spalten < 12 cm zwischen Gebäudeteilen schliessen
    teile = [g.simplify(.08) for g in ([F] if F.geom_type == 'Polygon' else getattr(F, 'geoms', [])) if g.geom_type == 'Polygon']
    teile = [Polygon(g.exterior, [r for r in g.interiors if Polygon(r).area >= 4]) for g in teile if g.geom_type == 'Polygon' and g.area >= 4]
    if not teile: return None
    F = unary_union(teile).buffer(0); fa = F.area
    if not (.45 * Rr.area <= fa <= 1.001 * Rr.area) or (Rr.area - fa) / max(F.length, 1) > 3.5: return None
    FV, FE = [], []
    for g in ([F] if F.geom_type == 'Polygon' else F.geoms):
        for ring in [g.exterior, *g.interiors]:
            c = np.array(ring.coords)[:-1]
            if len(c) < 3: continue
            i = int(np.argmax(np.hypot(*(np.roll(c, -1, 0) - c).T))); p, q = c[i], c[(i + 1) % len(c)]; L = math.hypot(*(q - p))
            if g.contains(Point((p[0] + q[0]) / 2 - (q[1] - p[1]) / L * .05, (p[1] + q[1]) / 2 + (q[0] - p[0]) / L * .05)): c = c[::-1]   # (-dz, dx) soll nach aussen zeigen
            k0 = len(FV)
            for i in range(len(c)):
                p, q = c[i], c[(i + 1) % len(c)]; L = math.hypot(*(q - p))
                ts = [0.0]
                for t in sorted(schnitt_t(p, q, K).tolist()):
                    if (t - ts[-1]) * L > .03 and (1 - t) * L > .03: ts.append(t)       # Kreuzungen näher als 3 cm zusammenfassen
                pr = []
                for t in ts:
                    if t == 0: pr.append((0.0, h(*p))); continue
                    e = min(.02 / L, t / 2); ya, yb = h(*(p + (q - p) * (t - e))), h(*(p + (q - p) * min(1, t + e)))
                    if abs(ya - yb) > .3: pr += [((t - e) * L, ya), ((t + e) * L, yb)]                 # Dachstufe: senkrechter Sprung
                    else: pr.append((t * L, h(*(p + (q - p) * t))))
                pr.append((L, h(*q))); pr = profil_vereinfachen(pr)[:-1]
                for s, y in pr: FV.append((p[0] + (q[0] - p[0]) * s / L, y, p[1] + (q[1] - p[1]) * s / L))
            n = len(FV) - k0; FE += [(k0 + j, k0 + (j + 1) % n) for j in range(n)]
    if len(FE) < 3: return None
    return np.array(FV), FE, F, (Rr.area - fa) / max(F.length, 1)
FSTAT = collections.Counter(); UEB = []
for b in IM:
    r_ = fuss(b)
    if r_ is None: FSTAT['ohne gemessenen Grundriss'] += 1; continue
    b['FV'], b['FE'], b['F'], ue = r_; UEB.append(ue); FSTAT['Wände auf gemessenem Grundriss'] += 1
print('Grundrisse:', dict(FSTAT), '| mittlerer Dachvorsprung m (Median, 90 %):', np.percentile(UEB, [50, 90]).round(2) if UEB else '-')

# ------------------------------------------------------------------ 5. Fassadenplan
# Fenstertypen (Atlas im Spiel, src/ort.js): Breite x Höhe der Öffnung (m), Abstand der Achsen (m), Brüstung (m), Läden
TYP = {   # i: [name, b, h, achse, bruestung, laeden_standard, sockel_h, sockel_farbe, rand]
  'alt':       [0, 0.95, 1.45, 2.05, 0.85, 1, 0.6, '#a39f96', 0.9],
  'zwischen':  [1, 1.10, 1.40, 2.55, 0.85, 1, 0.5, '#b3b0a8', 1.0],
  'nachkrieg': [2, 1.40, 1.35, 3.00, 0.90, 0, 0.35, '#b9b7b1', 1.0],
  'neu':       [3, 1.60, 1.50, 3.30, 0.80, 0, 0.2, '#9c9c9a', 1.0],
  'gross':     [4, 2.10, 1.75, 3.20, 0.80, 0, 0.3, '#9c9c9a', 1.0],
  'scheune':   [5, 0.60, 0.60, 4.50, 1.40, 0, 0.5, '#9e9a90', 1.5],
  'garage':     [6, 0.00, 0.00, 99, 0.00, 0, 0.15, '#9c9c9a', 1.0],   # GWR 1242: keine Wohnfenster, Tore (Eingang laut GWR, sonst zur Strasse)
  'unterstand': [7, 0.00, 0.00, 99, 0.00, 0, 0.00, None, 1.0],        # GWR 1242 «Auto-Unterstand», «Carport», «Unterstand»: offen auf Stützen
  'nebenbau':   [8, 0.00, 0.00, 99, 0.00, 0, 0.20, '#9c9c9a', 1.0],   # GWR 1274 (sonstige Hochbauten), Veloraum: keine Wohnfenster, Türen nur an GWR-Eingängen
}
def bauzeit(r):
    j = int(r['GBAUJ']) if r['GBAUJ'].isdigit() else 0
    if j == 1923: return 0                                                              # 355 Gebäude der Gemeinde mit genau 1923 (GBAUP 8012): Platzhalter, Bauzeit unbekannt
    if not j:
        p = int(r['GBAUP']) if r['GBAUP'].isdigit() else 0
        j = {8011: 1900, 8012: 1930, 8013: 1955, 8014: 1965, 8015: 1975, 8016: 1983, 8017: 1988, 8018: 1993, 8019: 1998, 8020: 2003, 8021: 2008, 8022: 2013, 8023: 2018, 8024: 2022}.get(p, 0)
    return j
NEBEN = ('garage', 'unterstand', 'nebenbau')
ORIENT = {'orient_1': 180, 'orient_2': 135, 'orient_3': 90, 'orient_4': 45, 'orient_5': 0, 'orient_6': -45, 'orient_7': -90, 'orient_8': -135}   # Grad, 0 = Süden (+z), 90 = Osten (+x)
M2_KW = 5.5                                                                              # Modulfläche je kW (genähert: übliche Module 180-200 W/m², mit Rand)
def solar(b, pv):
    """Modulfelder auf Dachflächen: Fläche aus der Leistung, Dachfläche nach Ausrichtung (Register), sonst die sonnigste. Rechteck in der Dachfläche, 35 cm vom Rand."""
    V = b['V']; T = b['T']; gruppen = []                                                  # Dachflächen: Dreiecke gleicher Ebene (Normale ±5°, Abstand < 30 cm)
    for t in T:
        A, B, C = V[t[0]], V[t[1]], V[t[2]]; n = np.cross(B - A, C - A); l = np.linalg.norm(n)
        if l < 1e-6: continue
        n = n / l
        if n[1] < 0: n = -n
        if n[1] < .45: continue                                                          # steiler als ~63°: keine Module
        g = next((g for g in gruppen if float(np.dot(g[0][3], n)) > .996 and abs(float(np.dot(g[0][3], A - g[0][0]))) < .3), None)
        if g is None: gruppen.append([(A, B, C, n)])
        else: g.append((A, B, C, n))
    flaechen = []
    for tris in gruppen:
        n = np.mean([q[3] for q in tris], 0); n /= np.linalg.norm(n); P = unary_union([Polygon([(q[i][0], q[i][2]) for i in range(3)]).buffer(.01) for q in tris]).buffer(0)
        if P.area < 6: continue
        az = math.degrees(math.atan2(n[0], n[2])) if n[1] < .97 else None; flaechen.append({'n': n, 'P': P, 'az': az, 'p0': tris[0][0], 'frei': P.area})
    if not flaechen: return []
    teile = pv['teile'] or [(pv['kw'], 0, '')]; out = []
    for kw, nei, ori in teile:
        a_soll = min(kw * M2_KW, 400.0)
        if ori in ORIENT:
            cand = [f for f in flaechen if f['az'] is not None and abs((f['az'] - ORIENT[ori] + 180) % 360 - 180) <= 67.5] or [f for f in flaechen if f['az'] is None]
        else: cand = flaechen
        if not cand: continue
        f = max(cand, key=lambda f: f['frei'] * ((1.3 + math.cos(math.radians(f['az']))) if f['az'] is not None else 2.0))
        n = f['n']; ny = n[1]
        if f['az'] is None: d = np.array([0.0, 1.0]); e = np.array([1.0, 0.0])            # Flachdach: Felder ost-west ausgerichtet
        else: d = np.array([n[0], n[2]]) / math.hypot(n[0], n[2]); e = np.array([-d[1], d[0]])
        Pf = f['P'] if f['P'].geom_type == 'Polygon' else max(getattr(f['P'], 'geoms', []), key=lambda g: g.area, default=None)
        if Pf is None or Pf.geom_type != 'Polygon': continue
        Q = Polygon([(float(np.dot((x, z), e)), float(np.dot((x, z), d))) for x, z in Pf.exterior.coords])
        I = Q.buffer(-.35)
        if I.is_empty: continue
        if I.geom_type != 'Polygon': I = max(I.geoms, key=lambda g: g.area)
        c = I.representative_point() if not I.contains(I.centroid) else I.centroid; x0_, y0_, x1_, y1_ = I.bounds; w0, h0 = x1_ - x0_, y1_ - y0_
        ziel = a_soll * (ny if f['az'] is not None else 1.0)                              # Grundrissfläche (geneigte Fläche * ny)
        lo, hi = 0.0, 1.0
        for _ in range(24):
            m = (lo + hi) / 2; w_, h_ = w0 * m, h0 * m
            if I.contains(Polygon([(c.x - w_ / 2, c.y - h_ / 2), (c.x + w_ / 2, c.y - h_ / 2), (c.x + w_ / 2, c.y + h_ / 2), (c.x - w_ / 2, c.y + h_ / 2)])) and w_ * h_ <= ziel: lo = m
            else: hi = m
        w_, h_ = w0 * lo, h0 * lo
        if w_ * h_ < 3: continue
        hoch = .12 if pv['art'] != 'plantcat_9' else .04
        ecken = []
        for su, sv in ((-1, 1), (1, 1), (1, -1), (-1, -1)):                              # oben links, oben rechts, unten rechts, unten links (unten = Traufe)
            u, v = c.x + su * w_ / 2, c.y + sv * h_ / 2; x, z = u * e[0] + v * d[0], u * e[1] + v * d[1]
            y = f['p0'][1] - (n[0] * (x - f['p0'][0]) + n[2] * (z - f['p0'][2])) / ny + hoch + (.25 if f['az'] is None else 0)
            ecken.append((x, y, z))
        out.append(ecken); f['frei'] -= w_ * h_
    return out
BRENN = {'7520', '7530', '7540', '7541', '7542', '7543'}                                   # Gas, Heizöl, Holz (GWR-Energieträger)
SOLAR_SOLL = {}
try: SOLAR_LB = json.load(open(os.path.join(CACHE, 'solar_luftbild.json')))            # Modullage aus dem Luftbild (solar_luftbild.py): {EGID: [{ecken, flach}, ...]}
except Exception: SOLAR_LB = {}
try: KAMIN_LIDAR = json.load(open(os.path.join(CACHE, 'kamine_lidar.json')))          # gemessene Kamine (kamine_lidar.py): {EGID: [[x, z, Höhe über Dach, Grösse, Punkte], ...]}
except Exception: KAMIN_LIDAR = {}
def haustechnik(b, r, walls, EW, VW, bauj, eg=None):
    """Kamine, Aussengerät der Luft-Wärmepumpe, Sonnenkollektoren nach GWR (Wärmeerzeuger/Energieträger Heizung und Warmwasser). Lage genähert,
    in den Fokusflächen Kamine an der gemessenen Stelle (Punktwolke swissSURFACE3D 2026, Gegenprobe im Luftbild).
    Ergebnis: (Liste, Anzahl gemessener Kamine); Liste [Art, ...] mit Art 1 Kamin gemauert [1, x, y0, z, y1, Breite], 2 Kaminrohr [2, x, y0, z, y1],
    3 Wärmepumpe [3, x, z, Winkel], 4 Kollektorfeld [4, Ecken]."""
    gem = sorted(KAMIN_LIDAR.get(str(eg), []), key=lambda k: -k[4]) if eg else []
    if not r and not gem: return [], 0
    g = lambda k: (r.get(k) if r else '') or ''
    out = []; kamine = []; n_gem = 0
    def _kamine():
        k_ = []
        if g('GWAERZH1') in ('7430', '7431', '7436') and g('GENH1') in BRENN: k_.append(g('GENH1'))
        elif g('GWAERZW1') == '7630' and g('GENW1') in BRENN: k_.append(g('GENW1'))
        if g('GWAERZH2') in ('7430', '7431', '7436') and g('GENH2') in BRENN: k_.append(g('GENH2'))
        return k_
    if any(len(k) > 5 for k in gem):                                                       # ausserhalb der Fokusflächen: nur so viele Funde wie GWR-Feuerungen
        gem = [k[:5] for k in gem][:len(_kamine())]
    if g('GWAERZH1') in ('7430', '7431', '7436') and g('GENH1') in BRENN: kamine.append(g('GENH1'))
    elif g('GWAERZW1') == '7630' and g('GENW1') in BRENN: kamine.append(g('GENW1'))
    if g('GWAERZH2') in ('7430', '7431', '7436') and g('GENH2') in BRENN: kamine.append(g('GENH2'))
    if gem:                                                                             # gemessene Kamine; Art nach GWR, Grösse und Höhe aus der Punktwolke
        tri, h, K = dach_profil(b)
        if len(tri):
            for k, (x_, z_, ueber, ext, n_) in enumerate(gem[:4]):  # stärkste Funde zuerst
                y = h(x_, z_)
                if y is None or not np.isfinite(y): continue
                en = kamine[k] if k < len(kamine) else ''
                gemauert = ext >= .5 or en.startswith('754') or (en and ((bauj and bauj < 1990) or not bauj)) or (not en and (not bauj or bauj < 1990))
                ue = min(2.5, max(.5, ueber))
                out.append([1, x_, y - .7, z_, y + ue, min(.8, max(.4, ext * .8))] if gemauert else [2, x_, y - .5, z_, y + ue]); n_gem += 1
    if kamine and not n_gem:                                                            # sonst Lage genähert (weitere Feuerungen nutzen den gemessenen Kamin)
        tri, h, K = dach_profil(b); F = b.get('F') or b['P']
        if len(tri):
            V = b['V']; ym = V[:, 1].max(); top = V[V[:, 1] > ym - .25]                  # Firstpunkte
            ax_ = None
            if len(top) >= 2:
                q = top[:, [0, 2]]; c = q.mean(0); u, s_, vt = np.linalg.svd(q - c); ax_ = vt[0]
            else: c = np.array([F.representative_point().x, F.representative_point().y])
            for k, en in enumerate(kamine[:2]):
                p = c + (ax_ * (2.4 if k else -.8) if ax_ is not None else np.array([k * 2.0, 0.0]))
                if not F.buffer(-.6).contains(Point(p[0], p[1])): p = np.array([F.representative_point().x, F.representative_point().y]) + (np.array([1.6, 0.0]) if k else 0)
                y = h(p[0], p[1])
                gemauert = en in ('7540', '7541', '7542', '7543') or (bauj and bauj < 1990) or not bauj
                out.append([1, p[0], y - .7, p[1], y + (.75 if gemauert else .95), .55 if en.startswith('754') else .45] if gemauert else [2, p[0], y - .5, p[1], y + 1.0])
    if g('GWAERZH1') in ('7410', '7411') and g('GENH1') == '7501':                     # Luft-Wasser-Wärmepumpe: Aussengerät auf der Gartenseite
        q_ = None
        if str_tree is not None:
            L_ = STR[str_tree.nearest(Point(b['cx'], b['cz']))]; q_ = L_.interpolate(L_.project(Point(b['cx'], b['cz'])))
        best = None
        for w in walls:
            if len(w) < 3 or w[1] & (ROLLE_BRAND | ROLLE_EINGANG | ROLLE_LADEN): continue
            a, c2 = EW[w[0]]; L = math.hypot(VW[c2][0] - VW[a][0], VW[c2][2] - VW[a][2])
            if L < 2.2: continue
            nx, nz = -(VW[c2][2] - VW[a][2]) / L, (VW[c2][0] - VW[a][0]) / L; mx, mz = (VW[a][0] + VW[c2][0]) / 2, (VW[a][2] + VW[c2][2]) / 2
            sc = -((q_.x - mx) * nx + (q_.y - mz) * nz) / (math.hypot(q_.x - mx, q_.y - mz) or 1) if q_ is not None else 0
            sc += L / 80
            if best is None or sc > best[0]: best = (sc, a, c2, L, nx, nz)
        if best:
            _, a, c2, L, nx, nz = best; t_ = .28
            out.append([3, VW[a][0] + (VW[c2][0] - VW[a][0]) * t_ + nx * .45, VW[a][2] + (VW[c2][2] - VW[a][2]) * t_ + nz * .45, math.atan2(nx, nz)])
    if '7570' in (g('GENW1'), g('GENW2')) or g('GWAERZW1') == '7620':                  # thermische Solaranlage: rund 5 m² Kollektoren
        for q in solar(b, {'kw': 5.0 / M2_KW, 'teile': [], 'art': ''}): out.append([4, q])
    return out, n_gem
def nebentyp(r):
    """Nebenbauten nach GWR-Gebäudeklasse und Gebäudebezeichnung (GBEZ)."""
    if not r or not r['GKLAS'].isdigit(): return None
    kl, gb = int(r['GKLAS']), r.get('GBEZ') or ''
    if kl == 1242:
        if re.search(r'(?i)unterstand|carport', gb) and not re.search(r'(?i)garage|halle|raum', gb): return 'unterstand'
        if re.search(r'(?i)velo', gb): return 'nebenbau'
        return 'garage'
    if kl == 1274: return 'nebenbau'
    return None
def gebtyp(r, bi, bg=None):
    kl = int(r['GKLAS']) if r and r['GKLAS'].isdigit() else 0; j = bauzeit(r) if r else 0; g = bi['gattung'] if bi else ''
    if 1100 <= kl < 1200: g = ''                                                         # Wohngebäude laut GWR: Inventarobjekt kann ein ganzer Hof mit Scheune sein
    if bg and (not j or j < 1946) and kl not in (1271, 1252, 1242) and not re.search(r'Scheune|Speicher|Ofenhaus', g): return 'alt'   # Baugruppe des Bauinventars (Ortsbild): Altbau
    if kl in (1271, 1252, 1276, 1277, 1278) or re.search(r'Scheune|Speicher|Ofenhaus|Stall|Schopf', g): return 'scheune'   # Landwirtschaft (1276 Tierhaltung, 1277 Pflanzenbau, 1278 andere)
    if kl in (1220, 1263, 1230, 1251, 1264, 1265, 1241) and j >= 1950: return 'gross'
    if bi and bi['bew'] >= 2 and (not j or j < 1946): return 'alt'
    if not j: return 'zwischen'
    return 'alt' if j < 1919 else 'zwischen' if j < 1961 else 'nachkrieg' if j < 1986 else 'neu'
ROLLE_BRAND, ROLLE_FLIP, ROLLE_LADEN, ROLLE_EINGANG, ROLLE_BALKON = 1, 2, 4, 8, 32
BELEG = {'geometrie': 1, 'egid': 2, 'geschosse': 4, 'bauzeit': 8, 'nutzung': 16, 'eingang': 32, 'bauinventar': 64, 'farbe_foto': 128, 'fassade_foto': 256, 'eg_farbe_foto': 512, 'laden_osm': 1024, 'grundriss': 2048, 'solar': 4096, 'haustechnik': 8192, 'kamin_gemessen': 16384, 'solar_lage': 32768}
pilot_waende = [h['wand'] for h in PILOT['haeuser']]
# Schriftzüge an Fassaden, nur wo Fotos sie zeigen (Lage am Haus genähert: über dem Erdgeschoss, mittig an der Eingangswand)
SCHILD = {('Fläcke', '18'): ['GASTHOF OCHSEN', '#b4572e', 'serif', 'Panorama Nordseite, beromuenster.ch (Startseite)'],
          ('Fläcke', '20'): ['Trattoria Sonne', '#b0272b', 'serif-italic', 'Panorama Nordseite, beromuenster.ch; Michel News 4.4.2025'],
          ('Fläcke', '3'): ['Rosengarten', '#8e2f2a', 'serif', 'Commons «Luzernerstrasse-Brücke über die Wyna» 2.6.2020; stil/orte/beromuenster.json']}
SCHILD_EGID = {int(e['EGID']): v[:3] for (st, nr), v in SCHILD.items() for lst in EIN.values() for e in lst if e['STRNAME'] == st and e['DEINR'] == nr and e['DPLZNAME'] == 'Beromünster'}
BG = collections.defaultdict(collections.Counter)
HAEUSER = collections.defaultdict(list); BIL = collections.defaultdict(collections.Counter); QUART = collections.defaultdict(collections.Counter); BEISPIEL = []
for b in IM:
    eg = b['egid']; r = GEB.get(eg); bi = BI_EGID.get(eg)
    if not bi:
        for j in bi_tree.query(Point(b['cx'], b['cz'])):
            if BINV[j]['pg'].contains(Point(b['cx'], b['cz'])): bi = BINV[j]; break
    teil = ortsteil(eg) if eg else None
    if not teil: d, j = gpt_tree.query((b['cx'], b['cz'])); teil = ortsteil(GPT_E[j]) or 'Weiler'
    kl = int(r['GKLAS']) if r and r['GKLAS'].isdigit() else 0
    BIL[teil]['Spielgebäude'] += 1
    if kl == 1272 or (bi and re.search(r'Kirche|Kapelle', bi['gattung'])):   # Kirchen und Kapellen: eigene Darstellung bleibt
        BIL[teil]['Kirche/Kapelle (unverändert)'] += 1; continue
    area = b['P'].area
    if area < 12: BIL[teil]['Kleinbau < 12 m² (unverändert)'] += 1; continue
    bg = baugruppe(b['cx'], b['cz'])
    typ = nebentyp(r) or ('scheune' if b['ty'] == 7 and not (r and r['GKLAS'].isdigit() and int(r['GKLAS']) < 1270) else gebtyp(r, bi, bg)); T_ = TYP[typ]; beleg = BELEG['geometrie']
    if eg: beleg |= BELEG['egid']
    gs = int(r['GASTW']) if r and r['GASTW'].isdigit() and int(r['GASTW']) > 0 else 0
    if gs: beleg |= BELEG['geschosse']
    if r and bauzeit(r): beleg |= BELEG['bauzeit']
    if kl: beleg |= BELEG['nutzung']
    if bi or bg: beleg |= BELEG['bauinventar']
    gkat = int(r['GKAT']) if r and r['GKAT'].isdigit() else 0
    gewerbe = kl in (1230, 1231)                                                         # Laden/Restaurant im Erdgeschoss nur bei Handel und Gastronomie (GWR), an der Eingangswand
    osm_l = list(OSM_EGID.get(eg, [])) if eg else []                                     # oder: Laden/Gaststätte in OpenStreetMap (Adresse oder Punkt im Grundriss)
    if osm_tree is not None:
        for j in osm_tree.query_ball_point((b['cx'], b['cz']), 60):
            x_, z_, o_ = OSM_PT[j]
            if b['P'].buffer(.5).contains(Point(x_, z_)): osm_l.append(dict(o_, gx=x_, gz=z_))
    laden_osm = bool(osm_l) and typ != 'scheune'
    if laden_osm: beleg |= BELEG['laden_osm']
    # Foto-Farben: Wahrzeichen im Grundriss
    lm = next((w for w in LM if b['P'].buffer(1.5).contains(Point(w['gx'], w['gz']))), None)
    if lm: beleg |= BELEG['farbe_foto']
    if lm and lm.get('sockel'): beleg |= BELEG['eg_farbe_foto']
    V = b['V']; ein = [game(float(e['DKODE']), float(e['DKODN'])) for e in EIN.get(eg, [])]
    if ein: beleg |= BELEG['eingang']
    # Wände
    andere = [IM[j].get('F', IM[j]['P']).buffer(-.15) for j in fp_tree.query(b['P'].buffer(1)) if IM[j] is not b]
    if 'FE' in b and any(any(math.hypot(V[a][0] - w[0], V[a][2] - w[1]) < .4 and math.hypot(V[c][0] - w[2], V[c][2] - w[3]) < .4 for w in pilot_waende) for a, c in b['E']):
        for k_ in ('FE', 'FV', 'F'): b.pop(k_)                                            # Pilotfassade hängt an der Dachkante: Wände dort lassen
    VW, EW = (b['FV'], b['FE']) if 'FE' in b else (V, b['E'])                            # Wandpunkte und -kanten: gemessener Grundriss oder Dachkante
    walls = []; tueren = 0; hat_pilot = False
    eave_ref = V[:, 1].min()
    # Wandfluchten: aufeinanderfolgende Grundrisskanten in einer Linie (Richtung < 3°, seitlich < 5 cm) bilden eine Fassade. Geschosshöhe und Fensterachsen
    # gelten für die ganze Flucht; jedes Stück bekommt die Achsen, die auf ihm liegen (Liste statt Anzahl). Ohne Grundriss ist jede Dachkante eine eigene Flucht (wie bisher).
    zuege = []
    for ei, (a, c) in enumerate(EW):
        ax, ay, az = VW[a]; qx, qy, qz = VW[c]; L = math.hypot(qx - ax, qz - az)
        if 'FE' in b and zuege and L >= .01:
            z_ = zuege[-1]; pa, pc, ps = z_[0][1], z_[-1][2], z_[-1][2]
            ux_, uz_ = VW[pc][0] - VW[pa][0], VW[pc][2] - VW[pa][2]; lu = math.hypot(ux_, uz_)
            if z_[-1][2] == a and lu > .01 and ((qx - ax) * ux_ + (qz - az) * uz_) / (L * lu) > .9986 and abs((qx - VW[pa][0]) * uz_ - (qz - VW[pa][2]) * ux_) / lu < .05:
                z_.append((ei, a, c, L)); continue
        zuege.append([(ei, a, c, L)])
    for z_ in zuege:
        Lr = sum(q[3] for q in z_); s0 = 0; stuecke = []
        for ei, a, c, L in z_:
            ax, ay, az = VW[a]; qx, qy, qz = VW[c]; st = (ei, a, c, L, s0); s0 += L
            if L < (1.6 if len(z_) == 1 else .05): continue
            if any(math.hypot(ax - w[0], az - w[1]) < .4 and math.hypot(qx - w[2], qz - w[3]) < .4 for w in pilot_waende): hat_pilot = True; continue   # Pilotfassade
            nx, nz = -(qz - az) / L, (qx - ax) / L                                         # Aussennormale wie im Spiel (b3Build): (-dz, dx)
            if sum(1 for t_ in (.25, .5, .75) if any(o.contains(Point(ax + (qx - ax) * t_ + nx * .6, az + (qz - az) * t_ + nz * .6)) for o in andere)) >= 2: walls.append([ei, ROLLE_BRAND]); continue   # Brandmauer
            stuecke.append(st)
        if not stuecke: continue
        tops = [min(VW[a][1], VW[c][1]) - b['gr'] for ei, a, c, L, _ in stuecke]           # Traufhöhe über Gelände (GELAENDEPUNKT)
        top = min([t_ for t_, q in zip(tops, stuecke) if q[3] >= 1] or tops)
        if top < (1.9 if typ in NEBEN else 2.2): continue
        fh = 3.6 if typ == 'gross' else 2.75 if typ in ('alt', 'nachkrieg') else 2.85
        n_unter = max(1, min(gs or 9, int((top - .3) / (2.45 if typ == 'alt' else 2.55))))
        if gs and n_unter > gs: n_unter = gs
        fh = max(2.45, min(4.2, (top - .35) / n_unter)) if n_unter else fh
        if typ == 'scheune': n_unter = 1; fh = min(top, 4)
        rand = T_[8]; nA = max(1, int((Lr - 2 * rand) / T_[3]) + 1) if Lr >= T_[1] + 2 * .45 and typ not in NEBEN else 0
        achsen = [Lr / 2] if nA == 1 else [rand + (Lr - 2 * rand) * k / (nA - 1) for k in range(nA)]
        ende = z_[-1][0]; nr = {q[0] for q in stuecke}
        for ei, a, c, L, s0 in stuecke:
            if len(z_) == 1: walls.append([ei, 0, nA, round(rand, 1), n_unter, round(fh, 2), []]); continue
            ax_ = [round(p_ - s0, 2) for p_ in achsen if s0 <= p_ < s0 + L or (ei == ende and abs(p_ - s0 - L) < .01)]
            offen = (1 if s0 > .01 and ei - 1 in nr else 0) | (2 if ei != ende and ei + 1 in nr else 0)   # Fenster darf über eine innere Stückgrenze ragen (gleiche Wandebene), nicht über die Hausecke
            walls.append([ei, 0, ax_, offen, n_unter, round(fh, 2), []])
    # Türen an den GWR-Eingängen (Lage belegt): jeder Eingang an die nächste Aussenwand, höchstens 3 m entfernt
    for ex, ez in ein:
        best = None
        for w in walls:
            if len(w) < 3: continue
            a, c = EW[w[0]]; ax, az, qx, qz = VW[a][0], VW[a][2], VW[c][0], VW[c][2]; L = math.hypot(qx - ax, qz - az); ux, uz = (qx - ax) / L, (qz - az) / L
            s_ = (ex - ax) * ux + (ez - az) * uz; d_ = LineString([(ax, az), (qx, qz)]).distance(Point(ex, ez))
            if -.3 <= s_ <= L + .3 and d_ < 3 and (best is None or d_ < best[0]): best = (d_, w, min(max(s_, .65), L - .65))
        if best: best[1][6].append(round(best[2], 1)); best[1][1] |= ROLLE_EINGANG; tueren += 1
    if typ == 'garage' and not tueren and str_tree is not None:                         # Garage ohne GWR-Eingang: Tore an der Wand zur nächsten Strasse (Lage genähert)
        q_ = STR[str_tree.nearest(Point(b['cx'], b['cz']))].interpolate(STR[str_tree.nearest(Point(b['cx'], b['cz']))].project(Point(b['cx'], b['cz'])))
        best = None
        for w in walls:
            if len(w) < 3 or w[1] & ROLLE_BRAND: continue
            a, c = EW[w[0]]; L = math.hypot(VW[c][0] - VW[a][0], VW[c][2] - VW[a][2])
            if L < 2.8: continue
            mx_, mz_ = (VW[a][0] + VW[c][0]) / 2, (VW[a][2] + VW[c][2]) / 2; dx_, dz_ = q_.x - mx_, q_.y - mz_; dl = math.hypot(dx_, dz_) or 1
            sc = (-(VW[c][2] - VW[a][2]) / L * dx_ + (VW[c][0] - VW[a][0]) / L * dz_) / dl + L / 60
            if best is None or sc > best[0]: best = (sc, w, L)
        if best and best[0] > .3:
            n_ = max(1, int((best[2] - .4) / 2.9)); best[1][6] += [round(best[2] / 2 + (k - (n_ - 1) / 2) * 2.9, 1) for k in range(n_)]; tueren += n_
            BIL[teil]['Garagentore (Lage genähert)'] += n_
    if hat_pilot and laden_osm: laden_osm = False; beleg &= ~BELEG['laden_osm']             # Pilothaus: Ladenfront steckt in der Pilotfassade
    for w in walls:
        if len(w) > 2 and (gewerbe or laden_osm) and typ != 'scheune' and w[1] & ROLLE_EINGANG: w[1] |= ROLLE_LADEN
    if laden_osm and not any(len(w) > 2 and w[1] & ROLLE_LADEN for w in walls):            # Eingang nicht an einer Fensterwand: Wand beim OSM-Punkt, sonst die längste
        pt = next(((o_['gx'], o_['gz']) for o_ in osm_l if 'gx' in o_), None); kand = [w for w in walls if len(w) > 2 and w[2]]
        def wd(w):
            a, c = EW[w[0]]; ls = LineString([(VW[a][0], VW[a][2]), (VW[c][0], VW[c][2])])
            return ls.distance(Point(pt)) if pt else -ls.length
        if kand: min(kand, key=wd)[1] |= ROLLE_LADEN
    ib = V[:, 1].min() - .3                                                                # Stufenwände (höherer Teil über tieferem Dach): Fenster setzt das Spiel nach Fenstertyp
    stufe = any(math.hypot(V[c][0] - V[a][0], V[c][2] - V[a][2]) >= T_[1] + .9 and min(V[a][1], V[c][1]) - ib >= 2.2 for a, c in b['I'])
    # Balkone (genähert, keine Daten vorhanden): Wohnhäuser nach Bauzeit mit Wahrscheinlichkeit, an der Wand zur Sonne (Süd bis West), nicht an Eingang, Laden oder Brandmauer
    p_balk = {'neu': .85, 'nachkrieg': .7, 'zwischen': .35}.get(typ, 0) * (.75 if kl == 1110 else 1)
    if kl in (1110, 1121, 1122, 1130) and eg and (eg * 2654435761 % 1000) / 1000 < p_balk:
        best = None
        for w in walls:
            if len(w) < 3 or w[1] & (ROLLE_BRAND | ROLLE_EINGANG | ROLLE_LADEN) or w[4] < 2 or not w[2]: continue
            a, c = EW[w[0]]; L = math.hypot(VW[c][0] - VW[a][0], VW[c][2] - VW[a][2])
            if L < 5: continue
            nx_, nz_ = -(VW[c][2] - VW[a][2]) / L, (VW[c][0] - VW[a][0]) / L
            sc = nz_ - .45 * nx_ + L / 40
            if sc > .25 and (best is None or sc > best[0]): best = (sc, w)
        if best: best[1][1] |= ROLLE_BALKON; BIL[teil]['Balkone (genähert)'] += 1
    if typ not in NEBEN and not any(len(w) > 2 and w[2] for w in walls):
        if not stufe: BIL[teil]['ohne fenstertaugliche Wand'] += 1; continue
        BIL[teil]['davon nur Stufenwände mit Fenstern'] += 1
    farbe = [lm.get('wand'), lm.get('laeden'), lm.get('sockel')] if lm else [None, None, None]
    laeden = T_[5] if not (lm and lm.get('laeden') is None and lm.get('fassade') not in ('putz', 'altstadt_laeden')) else 0
    if lm and lm.get('laeden'): laeden = 1
    rec = [b['p0'], b['bx'], b['bz'], eg, T_[0], laeden, bi['bew'] if bi else 0, gs, round(T_[6], 2), farbe[0], farbe[1], farbe[2] or (T_[7] if typ != 'neu' else None), beleg, walls]
    if eg in SCHILD_EGID: rec.append(SCHILD_EGID[eg]); BIL[teil]['Schriftzug nach Foto'] += 1
    sol = solar(b, PV[eg]) if eg in PV else []
    if sol: SOLAR_SOLL[str(eg)] = round(sum(float(np.linalg.norm(np.cross(np.subtract(q[1], q[0]), np.subtract(q[3], q[0])))) for q in sol), 1)   # Fläche aus der Leistung (Prüfmass für solar_luftbild.py)
    if sol and str(eg) in SOLAR_LB:                                                      # Modullage aus dem lagekorrigierten 10-cm-Luftbild (solar_luftbild.py)
        hoch_ = .12 if PV[eg]['art'] != 'plantcat_9' else .04
        sol = [[(x_, y_ + hoch_ + (.25 if f_['flach'] else 0), z_) for x_, y_, z_ in f_['ecken']] for f_ in SOLAR_LB[str(eg)]]; beleg |= BELEG['solar_lage']; BIL[teil]['Solarmodule: Lage aus Luftbild'] += 1
    ht, n_gem = haustechnik(b, r, walls, EW, VW, bauzeit(r) if r else 0, eg) if typ not in NEBEN else ([], 0)
    if ht: beleg |= BELEG['haustechnik']
    if n_gem: beleg |= BELEG['kamin_gemessen']; BIL[teil]['Kamine an gemessener Stelle (Punktwolke)'] += n_gem
    for x_ in ht: BIL[teil][['', 'Kamine gemauert (GWR)', 'Kaminrohre (GWR)', 'Wärmepumpen aussen (GWR)', 'Sonnenkollektoren (GWR)'][x_[0]]] += 1
    if sol: beleg |= BELEG['solar']; BIL[teil]['Solaranlagen (BFE)'] += 1
    if 'FE' in b:                                                                        # Wände auf dem gemessenen Grundriss: Ringe [x, y, z, ...] in dm ab (bx, by, bz) der Regionsdatei
        ix_, iz_ = map(int, b['r'].split('_')); fr = []; vor = None
        for a, c in b['FE']:
            if a != vor: fr.append([])                                                    # neuer Ring
            vor = c
            x_, y_, z_ = b['FV'][a]; fr[-1] += [int(round(x_ * 10 - ix_ * 80000 - b['bx'])), int(round((y_ - b['by']) * 10)), int(round(z_ * 10 - iz_ * 80000 - b['bz']))]
        while len(rec) < 15: rec.append(0)
        rec.append(fr); beleg |= BELEG['grundriss']
    if sol:                                                                              # Solarmodule: Felder [x, y, z] * 4 in dm ab (bx, by, bz), Ecken oben links, oben rechts, unten rechts, unten links
        ix_, iz_ = map(int, b['r'].split('_'))
        while len(rec) < 16: rec.append(0)
        rec.append([[int(round(v_)) for x_, y_, z_ in q for v_ in (x_ * 10 - ix_ * 80000 - b['bx'], (y_ - b['by']) * 10, z_ * 10 - iz_ * 80000 - b['bz'])] for q in sol])
    if ht:                                                                               # Haustechnik (Index 17): Werte in dm ab (bx, by, bz), Winkel in Grad
        ix_, iz_ = map(int, b['r'].split('_')); X = lambda x_: int(round(x_ * 10 - ix_ * 80000 - b['bx'])); Z = lambda z_: int(round(z_ * 10 - iz_ * 80000 - b['bz'])); Y = lambda y_: int(round((y_ - b['by']) * 10))
        hl = []
        for x_ in ht:
            if x_[0] == 1: hl.append([1, X(x_[1]), Y(x_[2]), Z(x_[3]), Y(x_[4]), int(round(x_[5] * 100))])
            elif x_[0] == 2: hl.append([2, X(x_[1]), Y(x_[2]), Z(x_[3]), Y(x_[4])])
            elif x_[0] == 3: hl.append([3, X(x_[1]), Z(x_[2]), int(round(math.degrees(x_[3])))])
            else: hl.append([4] + [v_ for x2, y2, z2 in x_[1] for v_ in (X(x2), Y(y2), Z(z2))])
        while len(rec) < 17: rec.append(0)
        rec.append(hl)
    rec[12] = beleg
    HAEUSER[b['r']].append(rec)
    BIL[teil]['verbessert'] += 1; BIL[teil]['Türen an GWR-Eingängen'] += tueren
    if laden_osm: BIL[teil]['Läden nach OSM'] += 1; BIL[teil]['davon zusätzlich zu GWR-Nutzung'] += 0 if gewerbe else 1
    for k_, m_ in BELEG.items():
        if beleg & m_: BIL[teil]['beleg: ' + k_] += 1
    if teil == 'Beromünster':
        BG[bg or 'übriger Ort und Wohnquartiere']['verbessert'] += 1
        st = collections.Counter(e['STRNAME'] for e in EIN.get(eg, [])).most_common(1); QUART[st[0][0] if st else '(ohne Adresse)']['verbessert'] += 1
# Detailfassaden (Pilot)
for h in PILOT['haeuser']: BIL['Beromünster']['Detailfassade nach Foto'] += 1
bil = {'stand': {'gwr': GWR_STAND, 'bauinventar': BI_STAND, 'osm': OSM_STAND, 'bfe_solar': BFE_STAND, 'swissbuildings3d': {k: v.get('item') for k, v in man.items()}}, 'abgleich': dict(stat),
       'ortsteile': {k: dict(v) for k, v in BIL.items()}, 'gwr_gebaeude': dict(collections.Counter(ortsteil(e) or 'ohne Eingang' for e, r in GEB.items() if r['GSTAT'] == '1004')),
       'beromuenster_baugruppen': {k: dict(v) for k, v in BG.items()}, 'beromuenster_strassen': {k: v['verbessert'] for k, v in sorted(QUART.items(), key=lambda kv: -kv[1]['verbessert'])}}
os.makedirs(os.path.join(ROOT, 'ort'), exist_ok=True)
out = {'v': 1, 'gemeinde': 'Beromünster LU (BFS 1081)', 'stand': bil['stand'],
       'quellen': 'swissBUILDINGS3D 3.0 © swisstopo (OGD); GWR © BFS (OGD); Bauinventar Kanton Luzern (Open-By); Läden: © OpenStreetMap-Mitwirkende (ODbL); Solaranlagen: BFE, Elektrizitätsproduktionsanlagen (opendata.swiss, BY); Farben aus Fotos: stil/orte/beromuenster.json. Herkunft und Regeln: ort/QUELLEN.md',
       'typen': {k: v[:6] for k, v in TYP.items()}, 'beleg': BELEG,
       'felder': 'haeuser[region] = [b3z-Offset, bx dm, bz dm, EGID, Fenstertyp, Läden 0/1, Bauinventar 0/2/3, Geschosse GWR, Sockelhöhe m, Wandfarbe, Ladenfarbe, Sockelfarbe, Beleg-Bits, Wände(, Schriftzug oder 0, Grundriss)]; Grundriss = Ringe [x, y, z, ...] in dm ab (bx, by, bz), y = Wandoberkante unter dem Dach; Kante k zählt die Grundrisskanten Ring für Ring, sonst die Dachkanten der Regionsdatei; Wand = [Kante, Rolle (1 Brandmauer, 2 umgedreht, 4 Laden im EG, 8 Eingang), Achsen, Rand m, Geschosse unter der Traufe, Geschosshöhe m, Türen u m]; Solarmodule (Index 16) = Felder [x, y, z] * 4 in dm ab (bx, by, bz): oben links, oben rechts, unten rechts, unten links; Typen 6 garage, 7 unterstand (offen), 8 nebenbau; Haustechnik (Index 17) = [1 Kamin gemauert x, y0, z, y1, Breite cm | 2 Kaminrohr x, y0, z, y1 | 3 Wärmepumpe x, z, Winkel | 4 Kollektorfeld Ecken]',
       'haeuser': HAEUSER}
s = json.dumps(out, ensure_ascii=False, separators=(',', ':')); open(os.path.join(ROOT, 'ort', 'beromuenster.json'), 'w', encoding='utf-8').write(s)
json.dump(SOLAR_SOLL, open(os.path.join(CACHE, 'solar_soll.json'), 'w'))
json.dump(bil, open(os.path.join(ROOT, 'ort', 'bilanz.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('geschrieben: ort/beromuenster.json', len(s) // 1024, 'KB |', {k: v.get('verbessert', 0) for k, v in BIL.items()})
print(json.dumps(bil['ortsteile'], ensure_ascii=False, indent=1))
