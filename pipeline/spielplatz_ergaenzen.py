"""Spielplätze ohne OSM-Eintrag (pipeline/umgebung_geprueft.json, «spielplaetze_ohne_osm»: im 10-cm-Luftbild gesehen) in ort/umgebung.json übernehmen,
ohne umgebung.py ganz neu zu rechnen. umgebung.py übernimmt dieselbe Liste bei jedem Lauf. Aufruf: cd pipeline && python3 spielplatz_ergaenzen.py"""
import os, json, math
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
G = json.load(open(os.path.join(ROOT, 'pipeline', 'umgebung_geprueft.json'))).get('spielplaetze_ohne_osm', [])
p = os.path.join(ROOT, 'ort', 'umgebung.json'); U = json.load(open(p))
S = [s for s in U['spielplaetze'] if not str(s.get('id', '')).startswith('ohne_osm_')]
for sp in G: S.append({'q': 'luftbild10', 'id': 'ohne_osm_' + str(len(S)), 'name': sp['name'], 'x': sp['x'], 'z': sp['z'], 'geraete': [[t, x, z, round(math.radians(w), 3), 0] for t, x, z, w in sp['geraete']], 'geraete_q': 'luftbild10'})
U['spielplaetze'] = S; json.dump(U, open(p, 'w'), ensure_ascii=False, separators=(',', ':'))
print('Spielplätze', len(S), '(davon ohne OSM', len(G), ')')
