#!/usr/bin/env python3
"""Prüfung aller Spielgebäude (r/*.b3z, swissBUILDINGS3D), wie sie das Spiel baut (src/c_zone.js b3Build):
  - ohne Dach (keine Dreiecke), ohne Aussenkanten (dann keine Wände), entartete Dreiecke
  - offener Umriss: Aussenkanten bilden keine geschlossenen Ringe (Lücke in der Wand)
  - Wandrichtung: die Fassade wird nur von vorne gezeichnet (Normale = linke Seite der Kante a→b); zeigt sie ins Dach hinein,
    ist die Wand von aussen unsichtbar
  - doppelte Gebäude (gleiche Lage, Höhe, Eckenzahl): flimmernde Flächen
  - Höhe: Dach über Grund, Gebäude, die das Spiel anheben muss (Traufe unter 2,1 m über dem Spielgelände)
  - Dachfarbe gemessen (bc ≥ 4096) oder Ersatzfarbe
Ausgabe: ort/test/gebaeude_pruefung.json (Zählung je Befund, Beispiele mit Lage)."""
import os, sys, json, zlib, base64, math
import numpy as np
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); REG = 8000; LATT = 25; NL = 321
def dem(ix, iz):
    d = json.load(open(os.path.join(ROOT, 'r', f'{ix}_{iz}.json'))); raw = base64.b64decode(d['dem']); out = np.zeros(NL * NL, np.float32); p = 0
    for r in range(NL):
        prev = 0
        for c in range(NL):
            u = 0; sh = 0
            while True:
                b = raw[p]; p += 1; u |= (b & 127) << sh; sh += 7
                if not b & 128: break
            prev += (u >> 1) ^ -(u & 1); out[r * NL + c] = prev / 10
    return out.reshape(NL, NL)
def H(D, lx, lz):                                                                  # wie a_core H(): Dreiecke im 25-m-Gitter
    fx, fz = lx / LATT, lz / LATT; i, j = min(NL - 2, max(0, int(math.floor(fx)))), min(NL - 2, max(0, int(math.floor(fz)))); u, v = fx - i, fz - j
    a, b, c, d = D[j, i], D[j, i + 1], D[j + 1, i], D[j + 1, i + 1]
    return a + (b - a) * u + (c - a) * v if u + v <= 1 else d + (c - d) * (1 - u) + (b - d) * (1 - v)
def im_dreieck(px, pz, X, Z, T):
    for a, b, c in T:
        ax, az, bx, bz, cx, cz = X[a], Z[a], X[b], Z[b], X[c], Z[c]; d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz)
        if abs(d) < 1e-9: continue
        l1 = ((bz - cz) * (px - cx) + (cx - bx) * (pz - cz)) / d; l2 = ((cz - az) * (px - cx) + (ax - cx) * (pz - cz)) / d
        if l1 >= -1e-6 and l2 >= -1e-6 and l1 + l2 <= 1 + 1e-6: return True
    return False
def region(ix, iz, B):
    raw = zlib.decompress(open(os.path.join(ROOT, 'r', f'{ix}_{iz}.b3z'), 'rb').read()); h = np.frombuffer(raw, '<u4', 2); nC = int(h[1])
    dr = np.frombuffer(raw, '<u4', nC * 4, 8).reshape(nC, 4); U = np.frombuffer(raw, '<u2', offset=8 + nC * 16).astype(np.int64); D = dem(ix, iz); seen = {}
    for c in dr:
        p = int(c[2])
        for _ in range(int(c[1])):
            p0 = p; ty = U[p] & 7; fl = U[p] >> 8; bc = int(U[p + 1]); nV, nT, nE, nI = (int(U[p + k]) for k in range(2, 6))
            bx = (U[p + 6] + U[p + 7] * 65536 - 100000) / 10; bz = (U[p + 8] + U[p + 9] * 65536 - 100000) / 10; by = U[p + 10] / 10; gr = U[p + 11] / 10
            v0 = p + 12; Vr = U[v0:v0 + nV * 3].reshape(-1, 3) / 10; X = bx + Vr[:, 0]; Y = by + Vr[:, 1]; Z = bz + Vr[:, 2]
            t0 = v0 + nV * 3; T = U[t0:t0 + nT * 3].reshape(-1, 3); e0 = t0 + nT * 3; E = U[e0:e0 + nE * 2].reshape(-1, 2); p = e0 + nE * 2 + nI * 2
            B['n'] += 1; lage = [round(ix * REG + bx + float(Vr[:, 0].mean()), 1), round(iz * REG + bz + float(Vr[:, 2].mean()), 1)] if nV else [ix * REG + bx, iz * REG + bz]
            def bsp(k, extra=None):
                B[k] = B.get(k, 0) + 1; L = B.setdefault('bsp_' + k, [])
                if len(L) < 12: L.append(lage + ([extra] if extra is not None else []))
            if fl & 1: B['offen'] = B.get('offen', 0) + 1
            if bc >= 4096: B['dachfarbe_gemessen'] = B.get('dachfarbe_gemessen', 0) + 1
            if nT == 0: bsp('ohne_dach'); continue
            if nE == 0 and not fl & 1: bsp('ohne_aussenkanten')
            A = 0.5 * np.abs(np.cross(np.c_[X[T[:, 1]] - X[T[:, 0]], Y[T[:, 1]] - Y[T[:, 0]], Z[T[:, 1]] - Z[T[:, 0]]], np.c_[X[T[:, 2]] - X[T[:, 0]], Y[T[:, 2]] - Y[T[:, 0]], Z[T[:, 2]] - Z[T[:, 0]]])).sum(1) if nT else np.zeros(0)
            if (A < .01).mean() > .5: bsp('entartet')
            if nE:
                # Lücke im Wandring: Kantenende, an dem (nach Lage, 15 cm) keine Wand weitergeht; Abstand zum nächsten freien Anfang
                ka = np.round(np.c_[X[E[:, 0]], Z[E[:, 0]]] / .15).astype(np.int64); kb = np.round(np.c_[X[E[:, 1]], Z[E[:, 1]]] / .15).astype(np.int64)
                sa = {tuple(k) for k in ka}; sb = {tuple(k) for k in kb}; ende = [k for k in sb if k not in sa]; anf = [k for k in sa if k not in sb]
                if ende:
                    A0 = np.array(anf, float) * .15 if anf else np.zeros((0, 2)); gap = 0.0
                    for k in ende:
                        d = np.hypot(*(A0 - np.array(k, float) * .15).T).min() if len(A0) else 99.0; gap = max(gap, d)
                    if gap > 1.0: bsp('wandluecke_1m', round(float(gap), 1))
                if not fl & 1:                                                     # Wandrichtung (nur geschlossene Bauten)
                    innen = 0; gez = 0
                    for a, b in E:
                        dx, dz = X[b] - X[a], Z[b] - Z[a]; l = math.hypot(dx, dz)
                        if l < .5: continue
                        nx, nz = -dz / l, dx / l; mx, mz = (X[a] + X[b]) / 2, (Z[a] + Z[b]) / 2; gez += 1
                        if im_dreieck(mx + nx * .2, mz + nz * .2, X, Z, T) and not im_dreieck(mx - nx * .2, mz - nz * .2, X, Z, T): innen += 1
                    if gez and innen / gez > .5: bsp('waende_nach_innen', round(innen / gez, 2))
                    elif innen: B['einzelne_wand_innen'] = B.get('einzelne_wand_innen', 0) + 1
            gmin = min(H(D, bx + Vr[e, 0], bz + Vr[e, 2]) for e in (E.ravel()[::2] if nE else range(nV)))
            sh = max(-5, min(5, gmin - gr)) if gr else 0; ymin = float(Y.min()) + sh; ymax = float(Y.max()) + sh
            if ymin < gmin + 2.1 and not fl & 1: B['angehoben'] = B.get('angehoben', 0) + 1; B.setdefault('anhebung_m', []).append(round(gmin + 2.1 - ymin, 1))
            if ymax - gmin > 120: bsp('sehr_hoch', round(ymax - gmin))
            if gr and abs(gmin - gr) > 5: bsp('gelaende_abweichung', round(gmin - gr, 1))
            k = (round(bx, 0), round(bz, 0), round(by, 0), nV, nT)
            if k in seen: bsp('doppelt')
            seen[k] = 1
def main():
    files = sorted(f[:-4] for f in os.listdir(os.path.join(ROOT, 'r')) if f.endswith('.b3z')); B = {'n': 0, 'regionen': len(files)}
    for k, f in enumerate(files):
        ix, iz = map(int, f.split('_')); region(ix, iz, B)
        if k % 20 == 0: print(k, len(files), B['n'], flush=True)
    a = B.pop('anhebung_m', []); B['anhebung'] = dict(anzahl=len(a), median=float(np.median(a)) if a else 0, ueber_1m=int(sum(1 for x in a if x > 1)), ueber_3m=int(sum(1 for x in a if x > 3)))
    json.dump(B, open(os.path.join(ROOT, 'ort', 'test', 'gebaeude_pruefung.json'), 'w'), ensure_ascii=False, indent=1)
    print(json.dumps({k: v for k, v in B.items() if not k.startswith('bsp_')}, ensure_ascii=False))
if __name__ == '__main__':
    main()
