"""Steinerne Kirchen: Fassadenart «dom» (spitzbogig) oder «dom_rund» (rundbogig) statt Wohnhausfassade oder verputzter Kirche (src/dom.js).

Trägt die Art in stil/kantone/*.json, stil/orte/*.json und in media/stil.json ein. Zuordnung nach dem Baustil der Kirche (gotisch und neugotisch: dom; romanisch, barock, neuromanisch: dom_rund).
Die Farbe des Steins bleibt, wie sie im Stilverzeichnis steht.   Aufruf: python3 steinkirchen.py [Ziel für media/stil.json, sonst im Projekt]"""
import json, os, glob, re, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
# Name im Stilverzeichnis -> Kantone, in denen er gemeint ist (gleiche Namen gibt es mehrfach)
SPITZ = {'Basler Münster': 'bs', 'Elisabethenkirche': 'bs', 'Matthäuskirche': 'bs', 'Kathedrale St. Nikolaus': 'fr', 'Augustinerkirche St. Moritz': 'fr', 'Kollegiatskirche St. Laurentius (Estavayer)': 'fr', 'Kollegiatskirche Romont': 'fr',
         'Pfarrkirche Châtel-St-Denis': 'fr', 'Église St-Pierre Porrentruy': 'ju', 'Cathédrale Notre-Dame': 'vd', 'Église Saint-François': 'vd', 'Christ Church (Église anglaise)': 'vd', 'Temple Saint-Vincent': 'vd', 'Matthäuskirche (reformiert)': 'lu',
         'Berner Münster': 'be', 'Nydeggkirche': 'be', "Église Notre-Dame de l'Assomption (Église rouge)": 'ne', 'Collégiale de Neuchâtel': 'ne', 'Cathédrale Saint-Pierre': 'ge', 'Église Saint-Germain': 'ge', 'Temple de la Madeleine': 'ge',
         'Temple de Saint-Gervais': 'ge', 'Basilique Notre-Dame': 'ge', 'Holy Trinity Church (Église anglicane)': 'ge', 'Kirche St. Oswald': 'zg', 'Cathédrale Notre-Dame du Glarier': 'vs', 'Pfarrkirche Herz Jesu, Lungern': 'ow', 'Reformierte Kirche Zug': 'zg'}
RUND = {'Pauluskirche': 'bs', 'Collégiale de Saint-Ursanne': 'ju', 'Kathedrale St. Gallen, Nordturm': 'sg', 'Kathedrale St. Gallen, Südturm': 'sg', 'Église Saint-Laurent': 'vd', 'Chiesa di Santa Maria degli Angioli': 'ti', 'Chiesa di San Francesco (Locarno)': 'ti',
        'Collegiata dei SS. Pietro e Stefano': 'ti', 'Grossmünster': 'zh', 'Heiliggeistkirche': 'be', 'Dreifaltigkeitskirche': 'be', 'Kirche St. Peter und Paul': 'be', 'Hofkirche St. Leodegar': 'lu', 'Temple de la Fusterie': 'ge', 'Église Saint-Joseph (Eaux-Vives)': 'ge',
        'Abbaye de Saint-Maurice': 'vs', 'Église de Saint-Pierre-de-Clages': 'vs', 'Kirche St. Michael': 'zg', 'Pfarrkirche St. Jakob und Theresia, Emmetten': 'nw'}
ART = {n: ('dom', k) for n, k in SPITZ.items()} | {n: ('dom_rund', k) for n, k in RUND.items()}
def liste(o):
    if isinstance(o, dict):
        if 'name' in o and 'fassade' in o: yield o
        for v in o.values(): yield from liste(v)
    elif isinstance(o, list):
        for v in o: yield from liste(v)
if __name__ == '__main__':
    ziel = sys.argv[1] if len(sys.argv) > 1 else None; WAND = {}; offen = set(ART)
    for f in sorted(glob.glob(os.path.join(ROOT, 'stil', 'kantone', '*.json')) + glob.glob(os.path.join(ROOT, 'stil', 'orte', '*.json'))):
        roh = open(f, encoding='utf-8').read(); d = json.loads(roh); n = 0; kt = (d.get('kanton') or os.path.basename(f)[:-5]).lower()
        for e in liste(d):
            a = ART.get(e['name'])
            if a and a[1] == kt: WAND[(e['name'], e.get('wand'))] = a[0]; offen.discard(e['name']); n += e['fassade'] != a[0]; e['fassade'] = a[0]
        if n and not ziel:                                                                          # nur den Wert hinter dem Namen ändern, die Schreibweise der Datei bleibt
            for name, (art, k) in ART.items():
                if k == kt: roh = re.sub(r'("name":\s*' + re.escape(json.dumps(name, ensure_ascii=False)) + r'[^{}]*?"fassade":\s*")[a-z_]+(")', lambda m: m[1] + art + m[2], roh)
            assert json.loads(roh) == d, f; open(f, 'w', encoding='utf-8').write(roh)
    q = os.path.join(ROOT, 'media', 'stil.json'); roh = open(q, encoding='utf-8').read(); S = json.loads(roh); n = 0
    for e in S['wahrzeichen']:
        a = WAND.get((e.get('name'), e.get('wand')))
        if a: e['fassade'] = a; n += 1
    open(ziel or q, 'w', encoding='utf-8').write(json.dumps(S, ensure_ascii=False, separators=(',', ':')))
    print(n, 'Kirchen umgestellt; nicht gefunden:', sorted(offen))
