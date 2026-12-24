"""Leere Regionsdateien fuer die Repo-Ebenen bahn/, leitung/, reben/, mauern/, moebel/, freizeit/.

Das Spiel fragt fuer jede geladene Spielregion die Datei {ix}_{iz}.json der Ebene ab. Fehlt sie (Region ohne Gleise, Leitungen, Reben
oder Mauern), meldet der Browser einen 404-Fehler in der Konsole. Dieses Skript legt fuer jede Spielregion aus w/index.json (R2) ohne
Datei eine leere an. Nach jedem Lauf von bahn.py, leitungen.py oder reben.py erneut ausfuehren (mauern_ch.py, moebel_ch.py und freizeit.py rufen es am Ende selbst auf).
Aufruf: python3 leere_regionen.py [pfad/zu/index.json]   (ohne Pfad: von R2 geladen)"""
import os, sys, json, urllib.request
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
URL = 'https://pub-fb46c74520864c0ab68934bf502da03f.r2.dev/w/index.json'
LEER = {'bahn': {'g': [], 'b': []}, 'leitung': {'l': [], 'p': []}, 'reben': {'r': []}, 'mauern': {'m': []}, 'moebel': {'m': [], 'o': [], 't': [], 'hn': [], 'v': [], 'l': [], 'tw': [], 'pf': []}, 'freizeit': {'p': [], 'b': [], 's': [], 'f': [], 'pp': []}}
if len(sys.argv) > 1: idx = json.load(open(sys.argv[1]))
else:
    req = urllib.request.Request(URL, headers={'User-Agent': 'helvetia-geodaten/1.0 (Spielprojekt; Fassadenfarben)'})
    idx = json.load(urllib.request.urlopen(req, timeout=60))
R = {f'{q[0]}_{q[1]}' for q in idx['regions']}
for ebene, inhalt in LEER.items():
    d = os.path.join(ROOT, ebene); n = 0
    for k in sorted(R):
        f = os.path.join(d, k + '.json')
        if not os.path.exists(f):
            json.dump({'quelle': 'OpenStreetMap-Mitwirkende, ODbL', **inhalt}, open(f, 'w'), separators=(',', ':')); n += 1
    print(ebene, n, 'leere Dateien neu')
