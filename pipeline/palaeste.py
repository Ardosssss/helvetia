"""Prunkbauten, Burgen und Klosterkirchen: richtige Fassadenart statt Wohnhausfassade (src/palast.js, src/dom.js, «burg» in src/stil.js).

1. «palast»: Bauten der Neurenaissance, des Klassizismus, des Barocks und des Neubarocks aus Haustein (Parlament, Hochschulen, Museen, Theater, Gerichte, Hauptposten, Bahnhöfe), nach Baustil zugeordnet.
2. «burg»: mittelalterliche Burgen und Wehrtürme, die bisher Wohnhausfenster mit Läden trugen; Vufflens aus Backstein («burg_ziegel»), Chillon mit Gusserkerkranz («burg_kranz»).
3. «dom_rund»: Klosterkirchen von Einsiedeln, Payerne, Romainmôtier und romanische Kirchen im Tessin.
4. Schlösser aus mehreren Gebäudeteilen: Jeder Teil, dessen Mitte im Schlossumriss aus OpenStreetMap liegt, bekommt dieselbe Fassade (neue Einträge in media/stil.json, Feld «teil»).
   Prunkbauten und steinerne Kirchen ebenso über den OSM-Gebäudeumriss.
Farben bleiben, wie sie im Stilverzeichnis stehen.   Aufruf: python3 palaeste.py [Ordner mit Gebäudedateien r/*.b3z]   (Umrisse: PBF=<Auszug>, Zwischenspeicher pipeline/umrisse.json)"""
import glob, json, math, os, re, sys, zlib
import numpy as np
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PALAST = {'be': ['Bundeshaus', 'Stadttheater Bern', 'Bundeshaus West', 'Bundeshaus Ost', 'Universität Bern, Hauptgebäude', 'Casino Bern', 'Kunstmuseum Bern', 'Bankgebäude (UBS) am Zentralplatz', 'Hauptbahnhof', 'Amthaus (Regionalgericht)'],
          'bl': ['Kulturhaus Palazzo (ehemalige Post)'], 'bs': ['Bahnhof Basel SBB'], 'fr': ['Alter Bahnhof (Ancienne Gare)', 'Château de la Poya', 'Ehemalige Hauptpost (Square des Places)'],
          'ge': ["Musée d'art et d'histoire", 'Grand Théâtre de Genève', 'Victoria Hall', 'Poste du Mont-Blanc', 'Palais Eynard', 'Musée Rath', 'Conservatoire de musique', 'Palais des Nations', 'Musée Ariana', 'Université de Genève (Uni Bastions)'],
          'sg': ['Hauptbahnhof St. Gallen', 'Hauptpost', 'Textilmuseum St. Gallen'], 'sh': ['Bahnhof Schaffhausen'], 'tg': ['Hauptpost Frauenfeld', 'Regierungsgebäude'], 'ti': ['Palazzo Civico Bellinzona'], 'gl': ['Rathaus Glarus'],
          'vd': ['Palais de Rumine', 'Gare de Lausanne', 'Palais de Montbenon', 'Tribunal fédéral', "Hôtel de Ville d'Yverdon"], 'zg': ['Regierungsgebäude', 'Altes Postgebäude'],
          'zh': ['Rathaus Zürich', 'Zunfthaus zur Meisen', 'Schweizerische Nationalbank', 'Hauptbahnhof Zürich', 'Rathaus Winterthur', 'Stadthaus Winterthur', 'Kunstmuseum Winterthur', 'Museum Oskar Reinhart am Stadtgarten', 'ETH Hauptgebäude', 'Opernhaus', 'Crédit Suisse, Hauptsitz', 'Bahnhof Stadelhofen'],
          'lu': ["Ritter'scher Palast (Regierungsgebäude)", 'Hauptpost', 'Gotthardgebäude', 'Ehemaliges Nationalbankgebäude (Sammlung Rosengart)'],
          'ne': ['Hôtel de Ville de Neuchâtel', 'Collège Latin', 'Hôtel des Postes', "Musée d'art et d'histoire", 'Hôtel DuPeyrou', 'Université de Neuchâtel']}
KRANZ = {'vd': ['Château de Chillon']}                                                           # mit Gusserkerkranz unter dem Dach
BURG = {'vd': ['Château de Grandson', "Château d'Yverdon", 'Château de Morges'], 'fr': ['Schloss Romont', 'Schloss Rue'], 'nw': ['Schnitzturm, Stansstad'], 'sz': ['Archivturm (Schatzturm), Schwyz'],
        'ne': ['Tour des Prisons', 'Tour de Diesse'], 'so': ['Baseltor', 'Riedholzturm']}
ZIEGEL = {'vd': ['Château de Vufflens']}
RUND = {'sz': ['Kloster Einsiedeln'], 'vd': ['Abbatiale de Payerne', 'Abbatiale de Romainmôtier'], 'ti': ['Chiesa di San Biagio (Ravecchia)', 'Collegiata di San Vittore (Muralto)', 'Chiesa di San Nicolao (Giornico)']}
KREIS = {'Château de Chillon': (46.4141, 6.9278, 52)}                                                 # Umriss im Auszug unvollständig: alle Bauten auf der Felsinsel (Mitte, Radius in m)
ALLEIN = {'Kloster Einsiedeln'}                                                                 # die Konventflügel sind hell verputzt
ZUSATZ = {'ETH Hauptgebäude': [(24542.3, -62962.2)]}                                             # Westflügel: im Gebäudemodell mit der Polyterrasse zu einem Körper verschmolzen (Mitte des Körpers)
ART = {(k, n): a for a, L in (('palast', PALAST), ('burg', BURG), ('burg_kranz', KRANZ), ('burg_ziegel', ZIEGEL), ('dom_rund', RUND)) for k, N in L.items() for n in N}
def liste(o):
    if isinstance(o, dict):
        if 'name' in o and 'fassade' in o: yield o
        for v in o.values(): yield from liste(v)
    elif isinstance(o, list):
        for v in o: yield from liste(v)
def umrisse(W):                                                                                    # OSM-Auszug (ODbL): «burg» Umrisse historic=castle, fort; «bau» Gebäudeumrisse, in denen ein Prunkbau oder eine steinerne Kirche liegt
    f = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'umrisse.json')
    if os.path.exists(f): return json.load(open(f, encoding='utf-8'))
    import osmium
    N = {}
    for w in W:
        if w.get('fassade') in ('palast', 'dom', 'dom_rund'): N.setdefault((math.floor((w['x0'] + w['x1']) / 400), math.floor((w['z0'] + w['z1']) / 400)), []).append(w)
    class S(osmium.SimpleHandler):
        def __init__(s): super().__init__(); s.o = {'burg': [], 'bau': []}
        def area(s, a):
            burg = a.tags.get('historic') in ('castle', 'fort', 'fortress', 'citywalls') or 'castle_type' in a.tags; bau = 'building' in a.tags
            if not burg and not bau: return
            for r in a.outer_rings():
                P = [(round((n.lon - 8.225) * 76300, 1), round(-(n.lat - 46.81) * 111200, 1)) for n in r if n.location.valid()]
                if len(P) < 4: continue
                if burg: s.o['burg'].append([a.tags.get('name') or '', '', [v for p in P for v in p]])
                if bau:
                    i, j = math.floor(P[0][0] / 200), math.floor(P[0][1] / 200); x0, x1 = min(p[0] for p in P), max(p[0] for p in P); z0, z1 = min(p[1] for p in P), max(p[1] for p in P)
                    if any(w['x0'] < x1 and w['x1'] > x0 and w['z0'] < z1 and w['z1'] > z0 for p in (-1, 0, 1) for q in (-1, 0, 1) for w in N.get((i + p, j + q), [])): s.o['bau'].append([a.tags.get('name') or '', a.tags['building'], [v for p in P for v in p]])
    h = S(); h.apply_file(os.environ['PBF'], locations=True, idx='flex_mem'); json.dump(h.o, open(f, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); return h.o
def drin(P, x, z):
    n = len(P) // 2; j = n - 1; k = False
    for i in range(n):
        xi, zi, xj, zj = P[2 * i], P[2 * i + 1], P[2 * j], P[2 * j + 1]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi) + xi: k = not k
        j = i
    return k
def bauten(ordner, ix, iz, _c={}):
    if (ix, iz) in _c: return _c[ix, iz]
    p = os.path.join(ordner, f'{ix}_{iz}.b3z'); out = _c[ix, iz] = []
    if not os.path.exists(p): print('fehlt:', p); return out
    raw = zlib.decompress(open(p, 'rb').read()); nC = int(np.frombuffer(raw, '<u4', 2)[1]); dr = np.frombuffer(raw, '<u4', nC * 4, 8).reshape(nC, 4); U = np.frombuffer(raw, '<u2', offset=8 + nC * 16).astype(np.int64)
    for c in dr:
        p = int(c[2])
        for _ in range(int(c[1])):
            nV, nT, nE, nI = (int(U[p + k]) for k in range(2, 6)); bx = (U[p + 6] + U[p + 7] * 65536 - 100000) / 10; bz = (U[p + 8] + U[p + 9] * 65536 - 100000) / 10; V = U[p + 12:p + 12 + nV * 3].reshape(-1, 3) / 10
            nE0 = p + 12 + nV * 3 + nT * 3; E = U[nE0:nE0 + nE * 2].reshape(-1, 2); w = [((V[a][0] + V[b][0]) / 2 + bx + ix * 8000 - .6 * (V[a][2] - V[b][2]) / L, (V[a][2] + V[b][2]) / 2 + bz + iz * 8000 - .6 * (V[b][0] - V[a][0]) / L, L) for a, b in E for L in [math.hypot(V[b][0] - V[a][0], V[b][2] - V[a][2])] if L > .3]   # Wandmitten, 0,6 m nach innen
            out.append((float(V[:, 0].min() + bx + ix * 8000), float(V[:, 2].min() + bz + iz * 8000), float(V[:, 0].max() + bx + ix * 8000), float(V[:, 2].max() + bz + iz * 8000), float(np.ptp(V[:, 1])), int(U[p] & 7), w, float(U[p + 10] / 10 + V[:, 1].min() - U[p + 11] / 10) if U[p + 11] else 99.0)); p += 12 + nV * 3 + nT * 3 + nE * 2 + nI * 2
    return out
if __name__ == '__main__':
    ordner = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'data', 'baum', 'r'); WAND = {}; offen = set(ART)
    for f in sorted(glob.glob(os.path.join(ROOT, 'stil', 'kantone', '*.json')) + glob.glob(os.path.join(ROOT, 'stil', 'orte', '*.json'))):
        roh = open(f, encoding='utf-8').read(); d = json.loads(roh); kt = (d.get('kanton') or os.path.basename(f)[:-5]).lower(); n = 0
        for e in liste(d):
            a = ART.get((kt, e['name']))
            if a: WAND[(e['name'], e.get('wand'))] = (a, e.get('dach')); offen.discard((kt, e['name'])); n += e['fassade'] != a; e['fassade'] = a
        if n:                                                                                       # nur den Wert hinter dem Namen ändern, die Schreibweise der Datei bleibt
            for (k, name), art in ART.items():
                if k == kt: roh = re.sub(r'("name":\s*' + re.escape(json.dumps(name, ensure_ascii=False)) + r'[^{}]*?"fassade":\s*")[a-z_]+(")', lambda m: m[1] + art + m[2], roh)
            assert json.loads(roh) == d, f; open(f, 'w', encoding='utf-8').write(roh)
    q = os.path.join(ROOT, 'media', 'stil.json'); S = json.load(open(q, encoding='utf-8')); S['wahrzeichen'] = [w for w in S['wahrzeichen'] if not w.get('teil')]; n = 0; W = S['wahrzeichen']
    for e in W:
        a = WAND.get((e.get('name'), e.get('wand')))
        if a: e['fassade'] = a[0]; n += 1
    print(n, 'Wahrzeichen umgestellt; nicht gefunden:', sorted(offen))
    UM = umrisse(W); U = UM['burg']; G = {}
    for e in W: G.setdefault((math.floor((e['x0'] + e['x1']) / 200), math.floor((e['z0'] + e['z1']) / 200)), []).append(e)
    def frei(b):                                                                                    # Teil hat noch kein Wahrzeichen (Toleranz wie landmarkAt in src/stil.js)
        x, z = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2; i, j = math.floor(x / 100), math.floor(z / 100)
        return not any(abs((e['x0'] + e['x1']) / 2 - x) < 1.5 and abs((e['z0'] + e['z1']) / 2 - z) < 1.5 for p in (-1, 0, 1) for r in (-1, 0, 1) for e in G.get((i + p, j + r), []))
    neu = []; je = {}
    for e in [e for e in W if e.get('fassade') in ('burg', 'burg_ziegel', 'burg_kranz') and e.get('name')]:
        x, z = (e['x0'] + e['x1']) / 2, (e['z0'] + e['z1']) / 2
        K = KREIS.get(e['name']); kx, kz = ((K[1] - 8.225) * 76300, -(K[0] - 46.81) * 111200) if K else (0, 0)
        for name, bau, P in U + ([['', '', [round(v, 1) for k in range(24) for v in (kx + K[2] * math.cos(k * math.pi / 12), kz + K[2] * math.sin(k * math.pi / 12))]]] if K else []):
            xs, zs = P[::2], P[1::2]
            if not (min(xs) - 2 <= x <= max(xs) + 2 and min(zs) - 2 <= z <= max(zs) + 2) or not drin(P, x, z): continue
            if max(xs) - min(xs) > 260 or max(zs) - min(zs) > 260: continue                       # Stadtbefestigung, ganze Parkanlage
            for ix in range(math.floor(min(xs) / 8000), math.floor(max(xs) / 8000) + 1):
                for iz in range(math.floor(min(zs) / 8000), math.floor(max(zs) / 8000) + 1):
                    for b in bauten(ordner, ix, iz):
                        bx, bz = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2
                        if b[5] == 7 or not drin(P, bx, bz) or not frei(b): continue
                        t = {'name': e['name'], 'x0': round(b[0], 1), 'z0': round(b[1], 1), 'x1': round(b[2], 1), 'z1': round(b[3], 1), 'fassade': e['fassade'], 'wand': e.get('wand'), 'teil': 1}
                        if e.get('dach'): t['dach'] = e['dach']
                        neu.append(t); G.setdefault((math.floor(bx / 100), math.floor(bz / 100)), []).append(t); je[e['name']] = je.get(e['name'], 0) + 1
    # Prunkbauten und Kirchen: Teile, die im selben OSM-Gebäudeumriss liegen wie das Wahrzeichen (je mindestens 70 % der Wände), z. B. der Mittelbau der ETH
    def teil_in(P, b): s = sum(w[2] for w in b[6]); return s > 0 and sum(w[2] for w in b[6] if drin(P, w[0], w[1])) / s > .7
    jb = {}
    for e in [e for e in W if e.get('fassade') in ('palast', 'dom', 'dom_rund') and e.get('name')]:
        x, z = (e['x0'] + e['x1']) / 2, (e['z0'] + e['z1']) / 2; R = [(ix, iz) for ix in {math.floor(e['x0'] / 8000), math.floor(e['x1'] / 8000)} for iz in {math.floor(e['z0'] / 8000), math.floor(e['z1'] / 8000)}]
        B = [b for r in R for b in bauten(ordner, *r)]; H = [b for b in B if abs((b[0] + b[2]) / 2 - x) < 1.5 and abs((b[1] + b[3]) / 2 - z) < 1.5 and abs(b[2] - b[0] - e['x1'] + e['x0']) < 2.5]
        def dazu(b):
            t = {'name': e['name'], 'x0': round(b[0], 1), 'z0': round(b[1], 1), 'x1': round(b[2], 1), 'z1': round(b[3], 1), 'fassade': e['fassade'], 'wand': e.get('wand'), 'teil': 1}
            if e.get('dach'): t['dach'] = e['dach']
            neu.append(t); G.setdefault((math.floor((b[0] + b[2]) / 200), math.floor((b[1] + b[3]) / 200)), []).append(t); jb[e['name']] = jb.get(e['name'], 0) + 1
        for zx, zz in ZUSATZ.get(e['name'], []):
            for b in B:
                if abs((b[0] + b[2]) / 2 - zx) < 1 and abs((b[1] + b[3]) / 2 - zz) < 1 and frei(b): dazu(b)
        if e['name'] in ALLEIN: continue
        for name, bau, P in UM['bau']:
            xs, zs = P[::2], P[1::2]; u0, u1, v0, v1 = min(xs), max(xs), min(zs), max(zs)
            if not H or e['x0'] > u1 or e['x1'] < u0 or e['z0'] > v1 or e['z1'] < v0 or not teil_in(P, H[0]): continue
            for b in B:
                if b is H[0] or b[5] != H[0][5] or min(b[2] - b[0], b[3] - b[1]) < 6 or b[7] < 3 or b[0] > u1 or b[2] < u0 or b[1] > v1 or b[3] < v0 or b[5] == 7 or not frei(b) or not teil_in(P, b): continue
                dazu(b)
    W += neu; print(len(neu), 'weitere Gebäudeteile; Burgen:', je, '; Prunkbauten und Kirchen:', jb)
    open(q, 'w', encoding='utf-8').write(json.dumps(S, ensure_ascii=False, separators=(',', ':')))
