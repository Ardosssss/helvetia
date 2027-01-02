#!/usr/bin/env python3
"""Putzfarben gewöhnlicher Häuser je Kanton und Ort aus den gemessenen Wandfarben einzelner Gebäude (Fotos, Quellen je Eintrag in stil/).

Jeder Eintrag in stil/kantone/*.json und stil/orte/*.json mit verputzter Fassade hat eine Wandfarbe aus seinem Foto. Die Listen "wand" der Kantone und Orte sind dagegen von Hand geschätzt,
haben nur 4 bis 9 Farben und sind meist zu cremefarben. Hier werden die Messungen zu höchstens 10 Gruppen zusammengefasst (k-Mittel) und als Liste "putz" neben "wand" geschrieben, so gefüllt,
dass die Häufigkeit im Spiel stimmt: src/stil.js wählt den Platz s^1,5 · n, vordere Plätze kommen also öfter vor.
  Kanton: eigene Messungen und das Landesmittel (Gewicht 40); Tessin: statt des Landesmittels die geschätzte Liste.
  Ort bzw. Region (Kreis): ab 8 Messungen, dazu die geschätzte Liste (Gewicht 12). Jede Messung zählt nur im kleinsten Kreis, in dem sie liegt (so wählt auch das Spiel).
  Kreise unter 300 m (einzelne Siedlungen mit bekannter Farbe) behalten ihre Liste.
Grenze: gemessen sind vor allem ältere und geschützte Häuser; für Neubauten ist die Verteilung eine Näherung.
Aufruf: python3 putzfarben.py   schreibt stil/ und die Listen "putz" in media/stil.json (stil.py übernimmt sie beim nächsten vollen Lauf)."""
import collections, glob, json, os
import numpy as np
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); W = os.path.join(R, 'stil'); PUTZ = {'putz', 'putz_glatt', 'gruenderzeit', 'altstadt', 'altstadt_laeden', 'modern'}; PLATZ = 16
rgb = lambda h: [int(h.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4)]
wx = lambda lon: (lon - 8.225) * 76300; wz = lambda lat: -(lat - 46.81) * 111200
farben = lambda p: [c if isinstance(c, str) else c['farbe'] for c in p.get('wand') or []]
platz = lambda n: [((i + 1) / n) ** (2 / 3) - (i / n) ** (2 / 3) for i in range(n)]       # Häufigkeit je Platz im Spiel
def gruppen(X, g, k=10, seed=7):
    X = np.array(X, float); g = np.array(g, float); r = np.random.default_rng(seed); C = X[r.choice(len(X), min(k, len(X)), replace=False, p=g / g.sum())].copy()
    for _ in range(40):
        a = ((X[:, None] - C[None]) ** 2).sum(2).argmin(1)
        for j in range(len(C)):
            m = a == j
            if m.any(): C[j] = np.average(X[m], axis=0, weights=g[m])
    G = [(C[j], g[a == j].sum()) for j in range(len(C)) if (a == j).any()]; return [q for q in G if q[1] >= 1.8] or G       # ein einzelnes auffälliges Haus gibt keine Ortsfarbe
def liste(G, n=PLATZ):
    s = sum(w for _, w in G); rest = [w / s for _, w in G]; L = []
    for p in platz(n):                                                  # jeden Platz der Gruppe mit dem grössten Rückstand geben
        j = int(np.argmax(rest)); rest[j] -= p; L.append('#%02x%02x%02x' % tuple(int(round(v)) for v in G[j][0]))
    return L
def setze(txt, a, e, L):                                                # Liste "putz" im Objekt txt[a:e] setzen (nach "wand"), übriger Text bleibt Zeichen für Zeichen
    k = txt.find('"putz": [', a, e)
    if k >= 0: z = txt.index(']', k) + 1; return txt[:k] + '"putz": ' + json.dumps(L) + txt[z:]
    k = txt.index('"wand"', a, e); z = txt.index(']', k) + 1; return txt[:z] + ', "putz": ' + json.dumps(L) + txt[z:]
def objekte(txt, name):                                                 # Anfang und Ende der Objekte unter dem Schlüssel name (Objekt oder Liste von Objekten)
    i = txt.find('"%s"' % name)
    if i < 0: return []
    i = txt.index(':', i) + 1; D = json.JSONDecoder(); O = []
    while txt[i] in ' \n\t[,': i += 1
    while txt[i] == '{':
        _, e = D.raw_decode(txt, i); O.append((i, e)); i = e
        while txt[i] in ' \n\t,': i += 1
        if name == 'profil': break
    return O
if __name__ == '__main__':
    F = {f: json.load(open(f)) for f in sorted(glob.glob(W + '/kantone/*.json') + glob.glob(W + '/orte/*.json'))}; M = []; B = []; neu = {}
    for f, d in F.items():
        kt = (d.get('kanton') or '').upper(); eig = '/kantone/' in f.replace('\\', '/')
        for w in d.get('wahrzeichen', []):
            if w.get('wand') and w.get('fassade') in PUTZ: M.append((kt, wx(w['lon']), wz(w['lat']), rgb(w['wand'])))
        for i, b in enumerate(d.get('bereiche') or []):
            if b.get('mitte') and b.get('radius'): B.append(dict(f=f, i=i, kt=kt, eig=eig, x=wx(b['mitte'][1]), z=wz(b['mitte'][0]), r=b['radius'], b=b, m=[]))
    B.sort(key=lambda b: b['r']); K = collections.defaultdict(list)
    for kt, x, z, c in M:
        K[kt].append(c); t = next((b for b in B if (b['x'] - x) ** 2 + (b['z'] - z) ** 2 < b['r'] ** 2 and (not b['eig'] or b['kt'] == kt)), None)
        if t: t['m'].append(c)
    alle = [c for *_, c in M]; print(len(M), 'Messungen'); stil = json.load(open(R + '/media/stil.json')); ids = {(b['quelle'], b.get('id'), b['r']): b for b in stil['bereiche']}; nb = nm = 0
    for f, d in F.items():
        txt = alt = open(f).read(); kt = (d.get('kanton') or '').upper()
        for b in sorted((b for b in B if b['f'] == f), key=lambda b: -b['i']):       # von hinten nach vorn, damit die Stellen gültig bleiben
            A = farben(b['b'])
            if len(b['m']) < 8 or b['r'] < 300 or not A: continue
            p = platz(len(A)); L = liste(gruppen(b['m'] + [rgb(c) for c in A], [1] * len(b['m']) + [12 * q for q in p])); txt = setze(txt, *objekte(txt, 'bereiche')[b['i']], L)
            ids[(os.path.relpath(f, R), b['b'].get('id'), round(float(b['r']), 1))]['putz'] = L; nb += 1; nm += len(b['m'])
        if '/kantone/' in f.replace('\\', '/') and farben(d.get('profil') or {}):
            A = farben(d['profil']); n = len(K[kt]); X, g = ([rgb(c) for c in A], [40 * q for q in platz(len(A))]) if kt == 'TI' else (alle, [40 / len(alle)] * len(alle))
            L = liste(gruppen(K[kt] + X, [1] * n + list(g))); txt = setze(txt, *objekte(txt, 'profil')[0], L); stil['kantone'][kt]['putz'] = L; print(kt, n, L[:5])
        if txt != alt:
            v = json.loads(txt)                                         # Gegenprobe: ausser "putz" darf sich nichts ändern
            for o in [v.get('profil') or {}] + (v.get('bereiche') or []): o.pop('putz', None)
            w = json.loads(alt)
            for o in [w.get('profil') or {}] + (w.get('bereiche') or []): o.pop('putz', None)
            assert v == w, f; open(f, 'w').write(txt)
    json.dump(stil, open(R + '/media/stil.json', 'w'), ensure_ascii=False, separators=(',', ':')); print(nb, 'Orte und Regionen mit', nm, 'Messungen')
