"""Kulturgueterschutz-Inventar (BABS, OGD, data.geo.admin.ch): alle Objekte mit Koordinaten, Art, EGID und Bildern
-> ../data/stil/kgs.json (Liste), fuer die Recherche der Wahrzeichen je Ort."""
import json, os, re, zipfile, xml.etree.ElementTree as ET, math
from geo import fetch
D = '../data/kgs/'; os.makedirs(D, exist_ok=True); Z = D + 'kgs.zip'
if not os.path.exists(Z): fetch('https://data.geo.admin.ch/ch.babs.kulturgueter/kulturgueter/kulturgueter_2056.xtf.zip', Z, timeout=300)
zf = zipfile.ZipFile(Z); xtf = next(n for n in zf.namelist() if n.endswith('.xtf')); cat = next(n for n in zf.namelist() if 'Catalogues' in n)
NS = '{http://www.interlis.ch/INTERLIS2.3}'
art = {}
for el in ET.fromstring(zf.read(cat)).iter(NS + 'KGS_PBC_V2_2.KGS_Codelisten.Objektarten_Catalogue'):
    t = next((lt.find(NS + 'Text').text for lt in el.iter(NS + 'LocalisationCH_V1.LocalisedText') if lt.find(NS + 'Language').text == 'de'), '')
    art[el.get('TID')] = t
def lv95_to_wgs(E, N):   # swisstopo Naeherungsformeln
    y = (E - 2600000) / 1e6; x = (N - 1200000) / 1e6
    lon = 2.6779094 + 4.728982 * y + 0.791484 * y * x + 0.1306 * y * x * x - 0.0436 * y ** 3
    lat = 16.9023892 + 3.238272 * x - 0.270978 * y * y - 0.002528 * x * x - 0.0447 * y * y * x - 0.0140 * x ** 3
    return lat * 100 / 36, lon * 100 / 36
objs = {}; imgs = {}
root = ET.fromstring(zf.read(xtf))
for el in root.iter():
    tag = el.tag.replace(NS, '')
    if tag == 'KGS_PBC_V2_2.KGS_Inventar.KGS_Objekt':
        g = lambda k: (el.find(NS + k).text if el.find(NS + k) is not None else '')
        c = el.find(f'{NS}Punktkoordinate/{NS}COORD'); E = float(c.find(NS + 'C1').text); N = float(c.find(NS + 'C2').text)
        ref = el.find(f'.//{NS}Reference'); lat, lon = lv95_to_wgs(E, N)
        objs[el.get('TID')] = dict(nr=int(g('Objekt_Nr')), kat=g('KGS_Kategorie'), art=art.get(ref.get('REF'), '') if ref is not None else '', name=g('Beschreibung'),
            gemeinde=g('Gemeinde'), kanton=g('Kanton'), lat=round(lat, 6), lon=round(lon, 6), x=round((lon - 8.225) * 76300, 1), z=round(-(lat - 46.81) * 111200, 1),
            egid=[int(e.text) for e in el.iter(NS + 'EGID') if e.text and e.text.strip().isdigit()], adresse='; '.join(a.text or '' for a in el.iter(NS + 'Adresse')), bilder=[])
    elif tag == 'KGS_PBC_V2_2.KGS_Inventar.KGS_Image':
        r = el.find(f'{NS}R5_KGSobj'); imgs.setdefault(r.get('REF'), []).append(dict(url=el.find(NS + 'Bild_URL').text, foto=(el.find(NS + 'Fotograf').text if el.find(NS + 'Fotograf') is not None else ''), copyright=(el.find(NS + 'Copyright').text if el.find(NS + 'Copyright') is not None else '')))
for k, v in imgs.items():
    if k in objs: objs[k]['bilder'] = v
out = sorted(objs.values(), key=lambda o: (o['kanton'], o['gemeinde'], o['nr']))
json.dump(out, open('../data/stil/kgs.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
import collections
print(len(out), 'Objekte', collections.Counter(o['kat'] for o in out).most_common(5)); print(collections.Counter(o['art'] for o in out).most_common(25))
