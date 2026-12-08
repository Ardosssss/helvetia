"""Bestätigte Trampoline übernehmen.
Eingabe: pipeline/trampoline_sichtung.json  {"e-n": [Nummern auf dem Kontaktbogen data/beromuenster/tramp10/e-n.jpg, die von Auge als Trampolin bestätigt sind]}
         data/beromuenster/tramp10/e-n.json (Kandidaten aus trampolin_kacheln.py)
Ausgabe: pipeline/trampoline_geprueft.json (bestätigte Trampoline [x, z, Radius, Polsterfarbe]; umgebung.py nimmt sie beim nächsten Lauf)
         und ort/umgebung.json, Feld «trampoline»: bisherige automatische Funde, soweit nicht doppelt, plus die bestätigten.
Aufruf: cd pipeline && python3 trampolin_uebernehmen.py"""
import os, json, math
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); P = os.path.dirname(os.path.abspath(__file__))
SICHT = json.load(open(os.path.join(P, 'trampoline_sichtung.json'))); TV = []
for kachel, nummern in SICHT.items():
    if kachel.startswith('_'): continue
    K = json.load(open(os.path.join(ROOT, 'data', 'beromuenster', 'tramp10', kachel + '.json')))['kandidaten']
    for q in nummern:
        i, dx, dz = (q[0], q[1], q[2]) if isinstance(q, list) else (q, 0, 0)       # [Nummer, dx, dz]: Trampolin neben der Ausschnittmitte, Versatz von Auge geschätzt
        x, z, R, rund, pol, gu = K[i][:6]; TV.append([round(x + dx, 2), round(z + dz, 2), R if not (dx or dz) else 1.6, pol if not (dx or dz) else '', kachel, i])
json.dump({'quelle': 'SWISSIMAGE 10 cm (2024, © swisstopo): Kandidaten aus trampolin_kacheln.py, jeder einzeln von Auge am Ausschnitt bestätigt (Dez. 2026). [x, z, Radius m, Polsterfarbe (leer = grauer Rahmen, genähert), Kachel, Nummer]',
           'trampoline': TV}, open(os.path.join(P, 'trampoline_geprueft.json'), 'w'), ensure_ascii=False, indent=0)
U = json.load(open(os.path.join(ROOT, 'ort', 'umgebung.json'))); alt = U.get('trampoline', [])
neu = [t for t in alt if all(math.hypot(t[0] - v[0], t[1] - v[1]) > 3 for v in TV)] + [v[:4] for v in TV]
U['trampoline'] = neu
json.dump(U, open(os.path.join(ROOT, 'ort', 'umgebung.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print('bestätigt', len(TV), '| bisher', len(alt), '| jetzt', len(neu))
