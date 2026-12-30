"""Kreisel, durch deren Mitte ein Gleis führt (Liste KR_GLEIS in src/kreisel.js): dort baut das Spiel keinen Hügel.
Aufruf: INDEX=<Regionenindex> python3 kreisel.py   Ausgabe: Schlüssel im 20-m-Raster, durch Leerzeichen getrennt.
Quellen: Strassen der Regionsdateien und bahn/*.json (beide OpenStreetMap, ODbL). Die Erkennung entspricht kreiselFinden in src/kreisel.js."""
import collections, json, math, os, sys
import numpy as np
import portale as P
HIER = os.path.dirname(os.path.abspath(__file__))
laenge = lambda q: float(np.hypot(*np.diff(q, axis=0).T).sum())
def kreisel(ix, iz):
    S = P.netz(ix, iz)[0]; st = collections.defaultdict(list); weg = set(); aus = []
    ring = lambda s: s[1] & 2 and not s[1] & 1 and s[0] <= 5
    for k, s in enumerate(S):
        if ring(s): st[tuple(np.round(s[4][0], 1))].append(k)
    for k, s in enumerate(S):
        if k in weg or not ring(s): continue
        pf = [k]; zu = False; L = laenge(s[4])
        while L < 260 and len(pf) < 14:
            q = S[pf[-1]][4]; k0 = tuple(np.round(q[-1], 1))
            if k0 == tuple(np.round(s[4][0], 1)): zu = True; break
            N = [n for n in st.get(k0, []) if n not in pf]
            if not N: break
            d = q[-1] - q[-2]; a = math.atan2(d[1], d[0]); w = lambda n: (math.atan2(*(S[n][4][1] - S[n][4][0])[::-1]) - a + math.pi) % (2 * math.pi) - math.pi
            n = min(N, key=w); pf.append(n); L += laenge(S[n][4])                              # z zeigt nach Süden: links = kleinster Winkel
        if not zu: continue
        q = np.concatenate([S[n][4][:-1] for n in pf]); c = q.mean(0); r = np.hypot(*(q - c).T); F = .5 * np.sum(q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1])
        if 4 * math.pi * abs(F) / L ** 2 > .8 and L > 16: weg.update(pf); aus.append((float(c[0]), float(c[1]), float(r.mean() - np.mean([S[n][3] for n in pf]) / 2)))
    return aus
def gleis(k, G, ix, iz):
    x, z, ri = k
    for g in G:
        p = g[-1] if isinstance(g[-1], list) else g[2:]; Q = [(p[i] / 10 + ix * 8000, p[i + 1] / 10 + iz * 8000) for i in range(0, len(p) - 1, 2)]
        for (a, b), (c, d) in zip(Q, Q[1:]):
            dx, dz = c - a, d - b; t = max(0, min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz or 1)))
            if math.hypot(a + dx * t - x, b + dz * t - z) < ri: return True
    return False
if __name__ == '__main__':
    zahl = 0; aus = set()
    for e in json.load(open(os.environ['INDEX']))['regions']:
        ix, iz = e[:2]; f = f'{HIER}/../bahn/{ix}_{iz}.json'; G = json.load(open(f)).get('g', []) if os.path.exists(f) else []
        for k in kreisel(ix, iz):
            zahl += 1
            if gleis(k, G, ix, iz): aus.add(f'{round(k[0] / 20)},{round(k[1] / 20)}')
    print(zahl, 'Kreisel,', len(aus), 'mit Gleis', file=sys.stderr); print(' '.join(sorted(aus)))
