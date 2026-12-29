#!/usr/bin/env python3
"""Seitlicher Versatz der Dächer im Luftbild (z/h_<i>_<j>.jpg, 800 m), gemessen an den Dachflächen.

SWISSIMAGE ist auf den Boden entzerrt, nicht auf die Dächer: Ein Dach in der Höhe h über Boden liegt im Bild um k · h daneben. Die Zeilenkamera fliegt
in Ost-West-Streifen und schaut in der Flugrichtung senkrecht nach unten. Der Versatz ist darum in Ost-West-Richtung Null (an 26 Kacheln im ganzen Land
geprüft: meist 0 ± 0,05) und wächst quer zum Streifen gleichmässig von Nord nach Süd; an der Naht zweier Streifen springt er zurück.

Verfahren:
  1. Je Haus mit mindestens zwei verschieden geneigten Dachflächen: Bildpunkte in den Flächen, um k · h verschoben. Beim richtigen k ist jede Fläche in sich
     gleich hell. Mass: Streuung innerhalb der Flächen durch Streuung im ganzen Haus (log der Helligkeit), für k von -0,325 bis 0,325 in Schritten von 0,025
     (halber Streifen von rund 450 m durch die Flughöhe von rund 1800 m; ohne Grenze gab es am Rand vereinzelt Fehltreffer um -0,45).
  2. Summe über die Häuser je Feld von 400 m (Ost-West) mal 50 m (Nord-Süd), Nachbarfelder in Flugrichtung zählen halb mit.
  3. Je 400-m-Spalte über alle Kacheln der Region der günstigste Verlauf (Viterbi): Zunahme um 0,03 je 50 m frei, Abweichung davon kostet linear, ein Sprung an
     einer Naht einen festen Betrag. Felder ohne Häuser folgen dem Verlauf.
  4. Kacheln, deren Verlauf die Summe um weniger als 0,02 je Haus verbessert, bekommen keinen Versatz.
Ausgabe: ort/dachversatz.bin, je Kachel 36 Byte: i, j (int16), 2 × 16 Werte k · 100 (int8; Spalte West zuerst, je von Nord nach Süd). Messwerte nach data/dachversatz_roh.npz.
Das Spiel (b3Gen in src/c_zone.js) verschiebt die Texturkoordinate der Dächer um k · Höhe über Boden; dachsonne.py nimmt denselben Versatz.

  cd pipeline && python3 dachversatz.py <index.json> [Zahl der Prozesse] [Region ix_iz ...]
"""
import concurrent.futures as cf, io, json, math, os, struct, sys, time, zlib
import numpy as np
from PIL import Image
from dachsonne import lade, LUT, W3
KZ = np.arange(-13, 14) * .025; NK = len(KZ); FZ = 16; FX = 2

def dachflaechen(ix, iz):
    """Dachflächen je Haus: Ecken relativ zur Region, y = Höhe über Boden"""
    b = lade(f'r/{ix}_{iz}.b3z'); O = []
    if not b: return O
    b = zlib.decompress(b); nc = struct.unpack('<I', b[4:8])[0]; d = np.frombuffer(b[8:8 + nc * 16], '<u4').reshape(nc, 4); U = np.frombuffer(b[8 + nc * 16:], '<u2')
    for c in d:
        p = int(c[2])
        for _ in range(int(c[1])):
            nV, nT, nE, nI = (int(v) for v in U[p + 2:p + 6]); bx = (int(U[p + 6]) + int(U[p + 7]) * 65536 - 100000) / 10; bz = (int(U[p + 8]) + int(U[p + 9]) * 65536 - 100000) / 10; h = (int(U[p + 10]) - int(U[p + 11])) / 10 if U[p + 11] else 3.
            v0 = p + 12; t0 = v0 + nV * 3; V = U[v0:t0].reshape(-1, 3) / 10. + (bx, min(80., max(0., h)), bz); T = U[t0:t0 + nT * 3].reshape(-1, 3); p = t0 + nT * 3 + nE * 2 + nI * 2
            a, q, r = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; n = np.cross(q - a, r - a); l = np.linalg.norm(n, axis=1); g = l > 4
            if g.sum() < 2: continue
            n = n[g] / l[g, None]; n *= np.where(n[:, 1:2] > 0, 1, -1); s = n[:, 1] > .5
            if s.sum() < 2 or n[s, 1].min() > .97: continue
            O.append((V[:, 0].min(), V[:, 0].max(), V[:, 2].min(), V[:, 2].max(), a[g][s], q[g][s], r[g][s], n[s], l[g][s] / 2))
    return O

def kosten(O, I, X0, Z0, rng):
    """(FX, FZ, NK) Summe der Streuungsverhältnisse, (FX, FZ) Zahl der Häuser"""
    Q, F, Hs, Z = [], [], [], []; k = 0
    for x0, x1, z0, z1, a, b, c, n, l in O:
        x, z = (x0 + x1) / 2 - X0, (z0 + z1) / 2 - Z0
        if not (0 <= x < 800 and 0 <= z < 800) or l.sum() < 40: continue
        G = {}; f = min(1., 300 / (l.sum() * 1.5))
        for i in range(len(l)):
            m = max(3, int(l[i] * 1.5 * f)); u = rng.random((m, 2)); u = np.where(u.sum(1, keepdims=True) > 1, 1 - u, u); Q.append(a[i] + u[:, :1] * (b[i] - a[i]) + u[:, 1:] * (c[i] - a[i]))
            F.append(np.full(m, G.setdefault(tuple(np.round(n[i] * 6).astype(int)), k + len(G)))); Hs.append(np.full(m, len(Z)))
        k += len(G); Z.append((int(x // 400), int(z // 50)))
    C = np.zeros((FX, FZ, NK)); W = np.zeros((FX, FZ))
    if not Z: return C, W
    Q, F, Hs = np.concatenate(Q), np.concatenate(F), np.concatenate(Hs); Z = np.array(Z); N = I.shape[0]; px = ((Q[:, 0] - X0) / 800 * N).astype(int).clip(0, N - 1)
    nf, nh = np.maximum(np.bincount(F), 1), np.maximum(np.bincount(Hs), 1); f2h = np.zeros(len(nf), int); f2h[F] = Hs
    for q, kz in enumerate(KZ):
        L = I[((Q[:, 2] + kz * Q[:, 1] - Z0) / 800 * N).astype(int).clip(0, N - 1), px]; s2 = np.bincount(Hs, L * L)
        r = (s2 - np.bincount(f2h, np.bincount(F, L) ** 2 / nf, len(nh))) / (s2 - np.bincount(Hs, L) ** 2 / nh + .3)
        np.add.at(C[:, :, q], (Z[:, 0], Z[:, 1]), r)
    np.add.at(W, (Z[:, 0], Z[:, 1]), 1); return C, W

def region(q):
    (ix, iz), K = q; R = {}
    try: O = dachflaechen(ix, iz)
    except Exception as e: return (ix, iz), {}, repr(e)
    if not O: return (ix, iz), {}, 'keine Häuser'
    M = np.array([((o[0] + o[1]) / 2, (o[2] + o[3]) / 2) for o in O])
    with cf.ThreadPoolExecutor(3) as T:
        for (i, j), b in zip(K, T.map(lambda k: lade(f'z/h_{k[0]}_{k[1]}.jpg'), K)):
            if not b: continue
            X0, Z0 = i * 800 - ix * 8000, j * 800 - iz * 8000; s = (M[:, 0] >= X0) & (M[:, 0] < X0 + 800) & (M[:, 1] >= Z0) & (M[:, 1] < Z0 + 800)
            R[i, j] = kosten([O[u] for u in np.flatnonzero(s)], np.log(LUT[np.asarray(Image.open(io.BytesIO(b)).convert('RGB'))] @ W3 + .01).astype(np.float32), X0, Z0, np.random.default_rng(3))
    return (ix, iz), R, ''

STEIG, LAM, SPRUNG = .03, 14., 2.2       # Zunahme je Feld, Kosten je Abweichung davon, Kosten eines Nahtsprungs
D = KZ[None, :] - KZ[:, None]; UEB = np.minimum(LAM * np.maximum(0, np.abs(D - STEIG) - .013), SPRUNG)   # von k (Zeile) nach k (Spalte)
def verlauf(C):
    """C (n, NK): günstigster Verlauf von Nord nach Süd"""
    n = len(C); E = C[0].copy(); B = np.zeros((n, NK), int)
    for i in range(1, n): S = E[:, None] + UEB; B[i] = S.argmin(0); E = S.min(0) + C[i]
    k = int(E.argmin()); P = [k]
    for i in range(n - 1, 0, -1): k = int(B[i][k]); P.append(k)
    return P[::-1]

if __name__ == '__main__':
    G = {}; nur = set(sys.argv[3:]); roh = '../data/dachversatz_roh.npz'; t = time.time(); M = {}
    if os.path.exists(roh) and not nur:
        q = np.load(roh); M = {tuple(k): (c, w) for k, c, w in zip(q['k'].tolist(), q['c'], q['w'])}
    for i, j in json.load(open(sys.argv[1]))['hi']:
        if (i, j) not in M and (not nur or f'{i // 10}_{j // 10}' in nur): G.setdefault((i // 10, j // 10), []).append((i, j))
    if G:
        with cf.ProcessPoolExecutor(int(sys.argv[2]) if len(sys.argv) > 2 else 4) as X:
            for n, (k, R, e) in enumerate(X.map(region, sorted(G.items())), 1): M.update(R); print(f'{n}/{len(G)} Region {k} Kacheln {len(R)} {e} {time.time() - t:.0f} s', flush=True)
        if not nur: k = sorted(M); np.savez_compressed(roh, k=np.array(k), c=np.array([M[q][0] for q in k], np.float32), w=np.array([M[q][1] for q in k], np.float32))
    # Spalten von 400 m: Nachbarn in Flugrichtung zählen halb mit; zusammenhängende Kacheln in Nord-Süd-Richtung in einem Zug
    S = lambda i, f, j: (M[i + (f // FX), j][0][f % FX] if (i + (f // FX), j) in M else np.zeros((FZ, NK))); A = {}; V = {}
    for i in sorted({k[0] for k in M}):
        J = sorted(k[1] for k in M if k[0] == i); Zg = []
        for j in J: (Zg[-1].append(j) if Zg and Zg[-1][-1] == j - 1 else Zg.append([j]))
        for f in range(FX):
            for zg in Zg:
                P = verlauf(np.concatenate([S(i, f, j) + .5 * (S(i, f - 1, j) + S(i, f + 1, j)) for j in zg]))
                for u, j in enumerate(zg): A.setdefault((i, j), {})[f] = P[u * FZ:(u + 1) * FZ]
    B = bytearray(); gut = 0; g0 = g1 = gn = 0
    for (i, j), v in sorted(A.items()):
        C, W = M[i, j]; h = W.sum(); a = C[:, :, NK // 2].sum(); b = sum(C[f, u, v[f][u]] for f in range(FX) for u in range(FZ)); ok = h >= 8 and a - b > .02 * h
        if not ok: continue
        gut += 1; g0 += a; g1 += b; gn += h; B += struct.pack('<hh32b', i, j, *(round(float(KZ[v[f][u]]) * 100) for f in range(FX) for u in range(FZ)))
        if nur: print(i, j, 'Häuser %d  %.3f > %.3f' % (h, a / h, b / h), [round(float(KZ[q]), 2) for q in v[0]], [round(float(KZ[q]), 2) for q in v[1]])
    print('Kacheln', len(M), 'mit Versatz', gut, 'Mass ohne %.3f mit %.3f' % (g0 / max(1, gn), g1 / max(1, gn)))
    if not nur: open('../ort/dachversatz.bin', 'wb').write(B)
