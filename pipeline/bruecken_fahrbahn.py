"""Fahrbahn jeder Brücke aus den Messpunkten (../data/bruecken/mess.npz von bruecken_hoehen.py): Höhe an beiden Enden und Wölbung in der Mitte.
Je Stück eine Linie mit Wölbung durch das Oberflächenmodell; Punkte darüber (Bäume, Autos, Dächer) zählen nicht, Punkte darunter sprechen gegen die Linie (die Fahrbahn ist im Modell geschlossen).
An mindestens einem freien Ende muss die Linie zum Gelände der Strasse davor passen (swissALTI3D, bis 9 m), am andern darf auch die Fahrbahn im Oberflächenmodell weiterlaufen (Bauwerk länger als in OSM)
oder ein gemessenes Nachbarstück anschliessen. Gedeckte Brücken, zugewachsene Stege und Unterführungen: gerade zwischen den Geländehöhen der Enden.
Stücke derselben Brücke teilen sich die Höhe am gemeinsamen Knoten."""
import collections, json, math, os
import numpy as np
HIER = os.path.dirname(os.path.abspath(__file__)); D = HIER + '/../data/bruecken/'
def passung(s, v, L, aussen, steil):
    """beste Linie mit Wölbung: (Anteil passender Punkte, Koeffizienten a + b s + c s², Punkte darunter)"""
    n = len(s); best = None; mi = max(2., L / 3)
    paare = [(i, j) for i in range(n) for j in range(i + 1, n) if s[j] - s[i] >= mi]
    if len(paare) > 60: paare = [paare[k] for k in np.linspace(0, len(paare) - 1, 60).astype(int)]
    for i, j in paare:
        b = (v[j] - v[i]) / (s[j] - s[i])
        if abs(b) > steil: continue
        r = v - (v[i] + b * (s - s[i])); p = np.sum(np.abs(r) < .35) - 2 * np.sum(r < -.6) + .5 * sum(abs(w - (v[i] + b * (q - s[i]))) < .4 for q, w in aussen)
        if best is None or p > best[0]: best = (p, (v[i] - b * s[i], b, 0.))
    if best is None: return None
    k = best[1]
    for tol in (.6, .4, .3):
        r = v - (k[0] + k[1] * s + k[2] * s * s); m = np.abs(r) < tol
        if m.sum() < 2: break
        if m.sum() >= 5 and L > 14 and s[m].max() - s[m].min() > .6 * L:
            A = np.stack([np.ones(m.sum()), s[m], s[m] ** 2], 1); q = np.linalg.lstsq(A, v[m], rcond=None)[0]
            if abs(q[2]) * L * L / 4 < min(.08 * L, 4): k = tuple(q); continue
        A = np.stack([np.ones(m.sum()), s[m]], 1); q = np.linalg.lstsq(A, v[m], rcond=None)[0]; k = (q[0], q[1], 0.)
    r = v - (k[0] + k[1] * s + k[2] * s * s); return float(np.mean(np.abs(r) < .35)), k, float(np.mean(r < -.6))
def fahrbahnen(gedeckt, bahn=False, merk=None, datei=None):
    """gedeckt: Menge der Schlüssel (ix, iz, x0, z0, x1, z1). Ergebnis: {Schlüssel: (y0, y1, Wölbung in m)}, Statistik.
    bahn: Bahnbrücken (mess_bahn.npz). Je Stelle der tiefste der drei Werte quer (Fahrdraht und Züge liegen darüber); Ergebnis 25 cm tiefer: Bezug des Spiels ist das Gelände unter dem Schotterbett.
    Steigung höchstens 7,5 % (Strassenbahn 12 %, Zahnrad- und Standseilbahn frei): Am Tunnelportal liegt im Modell die Felskante über dem Gleis"""
    d = np.load(D + (datei or ('mess_bahn.npz' if bahn else 'mess.npz'))); K, S, T = d['K'], (np.min if bahn else np.median)(d['dsm'], 1), np.median(d['dtm'], 1); Z = collections.Counter(); ST = []; kn = collections.defaultdict(list)
    FL = {}
    if bahn:
        for ix, iz in {(int(q[0]), int(q[1])) for q in K}:
            for e in json.load(open(f'{HIER}/../bahn/{ix}_{iz}.json')).get('g') or []: FL[ix, iz, e[2], e[3], e[-2], e[-1]] = 1. if e[0] & 48 else .12 if e[0] & 4 else .075
    for q in K:
        ix, iz, x0, z0, x1, z1, cls = map(int, q[:7]); key = (ix, iz, x0, z0, x1, z1); a, b = (ix * 80000 + x0, iz * 80000 + z0), (ix * 80000 + x1, iz * 80000 + z1); i = len(ST); ST.append(dict(key=key, a=a, b=b, cls=cls, L=q[8], o=int(q[9]), m=int(q[10]))); kn[a].append(i); kn[b].append(i)
    for e in ST:
        L = e['L']; o, m = e['o'], e['m']; s = np.linspace(0, L, m - 6); v = S[o + 3:o + m - 3]; g = T[o:o + m]; frei = [len({ST[j]['key'] for j in kn[p]}) < 2 for p in (e['a'], e['b'])]
        # Strasse vor den Enden: Gelände am Ende, bei steilem Anstieg (Ende schon über der Böschung) weiter aussen bis 9 m
        G = []
        for w in ((g[3], g[2], g[1], g[0]), (g[m - 4], g[m - 3], g[m - 2], g[m - 1])):
            w = [float(x) for x in w if np.isfinite(x)]; q = 0
            while q + 1 < len(w) and w[q + 1] > w[q] + .8: q += 1
            G.append(w[q] if w else None)
        e['G'] = [G[k] if frei[k] else None for k in (0, 1)]; e['frei'] = frei; e['ok'] = False; ok = np.isfinite(v)
        if e['key'] in gedeckt or ok.sum() < 3: Z['gedeckt oder ohne Daten'] += 1; continue
        aussen = [(q, w) for q, w in ((-3, g[2]), (-6, g[1])) if frei[0] and np.isfinite(w)] + [(L + q, w) for q, w in ((3, g[m - 3]), (6, g[m - 2])) if frei[1] and np.isfinite(w)]
        f = passung(s[ok], v[ok], L, aussen, FL.get(e['key'], .075) if bahn else .16 if e['cls'] < 6 else .35)
        if f is None: Z['keine Linie'] += 1; continue
        an, k, un = f; li = lambda q: k[0] + k[1] * q + k[2] * q * q
        if an < .45 or un > .2: Z['Linie verworfen'] += 1; continue
        e['y'] = (li(0), li(L)); e['mi'] = li(L / 2); u = S[o:o + m]; gel = []; weiter = []
        for q in (0, 1):
            if not frei[q]: continue
            P = [(-3 * z if q == 0 else L + 3 * z, g[3 - z] if q == 0 else g[m - 4 + z], u[3 - z] if q == 0 else u[m - 4 + z]) for z in range(4)]
            gel.append(any(abs(li(x if abs(k[2]) < 1e-9 else max(0, min(L, x))) - y) < .9 for x, y, _ in P)); weiter.append(gel[-1] or all(abs(li(x) - y) < .5 for x, _, y in P[1:3]))
        e['ok'] = (all(weiter) or bahn and an > .6 and L > 20) and (any(gel) or not gel) or bahn and an > .8 and L > 40; e['rest'] = not e['ok']; Z['gemessen' if e['ok'] else 'Enden passen nicht'] += 1
    neu = True
    while neu:                                                                                    # Linie passt, nur die Enden nicht: gilt, wenn ein gemessenes Nachbarstück am gemeinsamen Knoten gleich hoch liegt
        neu = False
        for i, e in enumerate(ST):
            if not e.get('rest'): continue
            for p, y in ((e['a'], e['y'][0]), (e['b'], e['y'][1])):
                if any(j != i and ST[j]['ok'] and abs((ST[j]['y'][0] if ST[j]['a'] == p else ST[j]['y'][1]) - y) < .6 for j in kn[p]): e['ok'] = neu = True; e['rest'] = False; Z['über Nachbarstück'] += 1; break
    # Knoten: Mittel der gemessenen Stücke, sonst Gelände am freien Ende, sonst nach Weglänge zwischen bekannten Knoten
    H = {}
    for p, I in kn.items():
        w = [(ST[i]['y'][0] if ST[i]['a'] == p else ST[i]['y'][1], ST[i]['L']) for i in I if ST[i]['ok']]
        if w and max(x[0] for x in w) - min(x[0] for x in w) > 1.5: w = [max(w, key=lambda x: x[1])]; Z['Knoten widersprüchlich'] += 1
        if w: H[p] = sum(x * min(l, 30) for x, l in w) / sum(min(l, 30) for x, l in w)
    for p, I in kn.items():
        if p in H: continue
        g = [ST[i]['G'][0 if ST[i]['a'] == p else 1] for i in I]; g = [x for x in g if x is not None]
        if g: H[p] = max(g); Z['Ende aus Gelände'] += 1
    if bahn:                                                                                      # Ende an der Felskante über dem Portal: vom tieferen Ende aus höchstens mit der zulässigen Steigung
        for _ in range(3):
            for e in ST:
                a, b, m = e['a'], e['b'], FL.get(e['key'], .075) * e['L'] + .5
                if a in H and b in H and abs(H[a] - H[b]) > m: H[a], H[b] = min(H[a], H[b] + m), min(H[b], H[a] + m); Z['Ende zu hoch'] += 1
    fest = dict(H)
    for p in kn:
        if p in H: continue
        dist = {p: 0.}; off = [p]; tr = []
        while off:
            u = min(off, key=dist.get); off.remove(u)
            if u in fest and u != p: tr.append((dist[u], fest[u])); continue
            if dist[u] > 3000: continue
            for i in kn[u]:
                w = ST[i]['b'] if ST[i]['a'] == u else ST[i]['a']; q = dist[u] + ST[i]['L']
                if q < dist.get(w, 1e9): dist[w] = q; w in off or off.append(w)
        if tr: H[p] = sum(h / max(l, .1) for l, h in tr) / sum(1 / max(l, .1) for l, h in tr); Z['Knoten dazwischen'] += 1
        else: Z['Knoten offen'] += 1
    if merk is not None:                                                                          # gemessene Brückenenden für ../data/bruecken/enden.json: Höhe und Gefälle in die Brücke hinein (portale.py)
        for e in ST:
            if not e['ok'] or e['L'] < 5: continue
            y0, y1 = e['y']; ym = e['mi']; b = min(1., 15 / e['L']); f = lambda u: y0 + (y1 - y0) * u + (ym - (y0 + y1) / 2) * 4 * u * (1 - u)
            for p, g in ((e['a'], (f(b) - y0) / (b * e['L'])), (e['b'], (f(1 - b) - y1) / (b * e['L']))): merk[('g' if bahn else '') + f'{p[0]},{p[1]}'] = [round(float(H[p]) - (.25 if bahn else 0), 2), round(float(g), 4)]
    R = {}
    for e in ST:
        if e['a'] not in H or e['b'] not in H: continue
        y0, y1 = H[e['a']], H[e['b']]; w = 0.
        if e['ok']: w = e['mi'] - (y0 + y1) / 2; w = 0. if abs(w) < .1 or e['L'] < 8 else max(-.06 * e['L'], min(.06 * e['L'], w))
        R[e['key']] = (y0 - .25, y1 - .25, w) if bahn else (y0, y1, w)
    return R, Z
if __name__ == '__main__':
    R, Z = fahrbahnen(set()); print(len(R), dict(Z)); w = np.array([r[2] for r in R.values()]); print('Wölbung > 0,3 m:', int((w > .3).sum()), '< -0,3 m:', int((w < -.3).sum()))
