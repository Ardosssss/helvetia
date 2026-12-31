"""Brücken von Feld- und Waldwegen (highway=track) aus OpenStreetMap (ODbL). Im Strassennetz des Spiels fehlen diese Wege, das Luftbild zeigt sie; über Autobahnen, Bahnen und Bächen fehlte die Brücke.
Aufruf: INDEX=<Regionenindex> PBF=<Auszug> python3 bruecken_feld.py -> ../data/bruecken/feld.json: [ix, iz, Breite dm, Kennzahl, x0, z0, x1, z1, ... (dm ab Region)]. Danach FELD=1 bruecken_hoehen.py messen und bruecken.py"""
import collections, json, math, os
import osmium
from geo import wx, wz, REG
from bruecken import ART, MAT, BEL, PBF, HIER
def zahl(t):
    try: return float(t.replace(',', '.').split()[0])
    except (ValueError, IndexError): return 0
if __name__ == '__main__':
    R = {tuple(q[:2]) for q in json.load(open(os.environ['INDEX']))['regions']}; L = []; Z = collections.Counter()
    for o in osmium.FileProcessor(PBF).with_locations().with_filter(osmium.filter.KeyFilter('highway')):
        t = o.tags
        if not o.is_way() or t.get('highway') != 'track' or t.get('bridge', 'no') == 'no': continue
        P = [(wx(n.lon), wz(n.lat)) for n in o.nodes if n.location.valid()]; l = sum(math.dist(a, b) for a, b in zip(P, P[1:])); Z['Wege'] += 1
        if len(P) < 2 or l < 4: Z['zu kurz'] += 1; continue
        x, z = P[len(P) // 2] if len(P) > 2 else ((P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2); k = (math.floor(x / REG), math.floor(z / REG))
        if k not in R: Z['ausserhalb'] += 1; continue
        br, b, w = t.get('bridge'), BEL.get(t.get('surface', '').split(';')[0], 0), zahl(t.get('width', '')); a = ART.get(t.get('bridge:structure', ''), 0); m = MAT.get(t.get('bridge:material') or t.get('material') or '', 0)
        if br == 'covered' or t.get('covered') == 'yes' and br == 'yes' and b == 1: a = 6
        h = {'no': 1, 'yes': 2, 'both': 2, 'left': 3, 'right': 4}.get(t.get('handrail', ''), 0)
        q = [round(v * 10) - k[i] * REG * 10 for p in P for i, v in enumerate(p)]
        L.append([*k, round(10 * min(6, max(2.4, w or 3.4))), a + 10 * m + 100 * b + 10000 * h + 400000 + (1000000 if w else 0), *q]); Z['gedeckt' if a == 6 else 'offen'] += 1; Z['Belag bekannt'] += b > 0; Z['über 15 m'] += l > 15
    json.dump(L, open(HIER + '/../data/bruecken/feld.json', 'w'), separators=(',', ':')); print(len(L), dict(Z))
