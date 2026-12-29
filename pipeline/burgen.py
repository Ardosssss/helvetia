"""Fassadenart "burg" (Bruchstein mit Scharten, ohne Laeden) fuer Burgen, Wehrtuerme, Stadtmauern und Steinkirchen setzen.
Grundlage ist nur, was in stil/*.json schon steht: "fassade": "stein", keine Laeden angegeben, und Name oder Notiz nennt eine Burg, einen Turm, eine Befestigung oder eine Kirche.
Aendert stil/kantone, stil/orte und stil/objekte und dieselben Eintraege (gleicher Name, gleiche Farbe) in media/stil.json. Mehrfach ausfuehrbar.
  python3 burgen.py [--probe]"""
import glob, json, os, re, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); probe = '--probe' in sys.argv
BURG = re.compile(r'\b(burg\w*|\w*burg über|\w*ruine|stammburg|höhenburg|wasserburg|schloss|schlössli|château|castel\w*|kastell|\w*turm|\w*türme|torre|torturm|tour|bergfried|\w*befestigung|stadtmauer|munot|bollwerk|porte|\w+tor|befestigt\w*|kirche|\w+kirche|chiesa|collegiata|basilique|kloster)\b', re.I)
NICHT = re.compile(r'villa|gasthof|restaurant|bank|kraftwerk|bahnhof|scheune|schulhaus|gymnasium|historistisch|schulstrasse|schloss berg am irchel|ehemalige gewerbe|zeughaus|haus aus|westtrakt|rathaus|pfarrhaus|colombier|schloss beringen', re.I)
namen = {}
for f in sorted(glob.glob(os.path.join(ROOT, 'stil', '*', '*.json'))):
    t = open(f, encoding='utf-8').read(); n = 0
    def neu(m):
        global n
        s = m.group(0)
        try: o = json.loads(s)
        except ValueError: return s
        if o.get('fassade') not in ('stein', 'burg') or not o.get('name') or o.get('laeden'): return s
        text = o['name'] + ' ' + (o.get('notiz') or '')
        if o['fassade'] == 'stein' and (not BURG.search(text) or NICHT.search(text)): return s
        namen[(o['name'], o.get('wand'))] = f; n += 1; return re.sub(r'("fassade"\s*:\s*)"stein"', r'\1"burg"', s)
    u = re.sub(r'\{[^{}]*\}', neu, t)
    if u != t and not probe: open(f, 'w', encoding='utf-8').write(u)
z = os.path.join(ROOT, 'media', 'stil.json'); d = json.load(open(z, encoding='utf-8')); g = []
for w in d['wahrzeichen']:
    if w.get('fassade') in ('stein', 'burg') and not w.get('laeden') and (w.get('name'), w.get('wand')) in namen: w['fassade'] = 'burg'; g.append(w['name'])
if not probe: json.dump(d, open(z, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(namen), 'Eintraege in stil/,', len(g), 'Wahrzeichen im Spiel'); print('\n'.join(sorted(str(k[0]) for k in namen)))
