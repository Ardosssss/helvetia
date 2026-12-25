"""Helle Sterne aus dem HYG-Katalog -> ../sterne/sterne.json für src/himmel.js.

Quelle: HYG Database v4.1 (David Nash, astronexus; https://github.com/astronexus/HYG-Database), Lizenz CC BY-SA 4.0.
Übernommen: alle Sterne bis zur scheinbaren Helligkeit 5,2 (ohne die Sonne): Rektaszension, Deklination (Epoche und Äquinoktium J2000), Helligkeit, Farbindex B−V.
Eintrag: [ra, dec, mag, ci] mit ra in Zehntausendstel Stunden, dec in Tausendstel Grad, mag und ci in Hundertsteln.
Aufruf: python3 -I sterne.py <Pfad zu hygdata_v41.csv>
"""
import csv, json, os, sys

HIER = os.path.dirname(os.path.abspath(__file__))
ZIEL = os.path.join(HIER, '..', 'sterne', 'sterne.json')
GRENZE = 5.2

out = []
with open(sys.argv[1], newline='', encoding='utf-8') as f:
    for r in csv.DictReader(f):
        try: mag = float(r['mag']); ra = float(r['ra']); dec = float(r['dec'])
        except (ValueError, KeyError): continue
        if r.get('proper') == 'Sol' or mag > GRENZE: continue
        try: ci = float(r['ci'])
        except ValueError: ci = 0.6
        out.append([round(ra * 1e4), round(dec * 1e3), round(mag * 100), round(max(-.4, min(2.0, ci)) * 100)])
out.sort(key=lambda s: s[2])
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
json.dump({'quelle': 'HYG Database v4.1 (astronexus), CC BY-SA 4.0; Sterne bis Helligkeit 5,2', 's': out}, open(ZIEL, 'w'), separators=(',', ':'))
print(len(out), 'Sterne;', os.path.getsize(ZIEL), 'Bytes')
