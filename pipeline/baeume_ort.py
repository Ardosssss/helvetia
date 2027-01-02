#!/usr/bin/env python3
"""Gemessene Bäume in Siedlungen und an Strassen für die Regionen, deren Baumdateien (r/*.trz) Lücken haben: baumort/<ix>_<iz>.bin

baeume_luecken.py misst die fehlenden Bäume vollständig (data/baum/r_neu/*.trz, 103 MB, für den Datenspeicher). Hier kommt daraus nur, was man aus der Nähe sieht, klein genug fürs Repository:
ausserhalb der Waldflächen (OSM landuse=forest, natural=wood) Bäume bis 300 m um Häuser und 120 m um Strassen, im Wald bis 60 m um Häuser und 45 m um Strassen. Nur Felder von 400 m, die in r/*.trz leer sind.
Im übrigen Wald bleiben die Ersatzbäume der Region.

Datei (deflate): 'TRO1', u16 Zahl der Felder, je Feld u8 Spalte, u8 Zeile, u16 Zahl der Bäume; danach für alle Bäume (je Feld sortiert nach q = Zeile zu 8 m · 800 + x) drei Spalten:
  Abstand von q zum vorigen Baum (7 Bit je Byte, Bit 7 = es folgt mehr), Lage quer z & 15 | Kronenradius in halben Metern << 4, Höhe in halben Metern | Nadelbaum << 7. Lagen auf 0,5 m.
Aufruf: PBF=<Auszug> python3 baeume_ort.py"""
import collections, json, math, os, struct, sys, urllib.request, zlib
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt as abstand
import nutzung as N
W = os.path.join(N.ROOT, 'data', 'baum'); ZIEL = os.path.join(N.ROOT, 'baumort'); REG = 8000; M = 10; G = REG // M
def les(p):
    raw = zlib.decompress(open(p, 'rb').read()); nC = struct.unpack('<I', raw[4:8])[0]; d = np.frombuffer(raw, '<u4', nC * 4, 8).reshape(nC, 4); return d, np.frombuffer(raw, '<u2', offset=8 + nC * 16).reshape(-1, 3)
def wald(pbf, regionen):
    import osmium
    B = {r: Image.new('L', (REG // 5, REG // 5)) for r in regionen}; Z = {r: ImageDraw.Draw(b) for r, b in B.items()}
    class S(osmium.SimpleHandler):
        def area(s, a):
            if a.tags.get('landuse') != 'forest' and a.tags.get('natural') != 'wood': return
            for o in a.outer_rings():
                P = [((q.lon - 8.225) * 76300, -(q.lat - 46.81) * 111200) for q in o if q.location.valid()]
                if len(P) < 4: continue
                xs = [p[0] for p in P]; zs = [p[1] for p in P]; L = [[((q.lon - 8.225) * 76300, -(q.lat - 46.81) * 111200) for q in i if q.location.valid()] for i in a.inner_rings(o)]
                for i in range(math.floor(min(xs) / REG), math.floor(max(xs) / REG) + 1):
                    for j in range(math.floor(min(zs) / REG), math.floor(max(zs) / REG) + 1):
                        if (i, j) not in Z: continue
                        um = lambda R: [((x - i * REG) / 5, (z - j * REG) / 5) for x, z in R]; z_ = Z[i, j]; z_.polygon(um(P), fill=255)
                        for l in L:
                            if len(l) > 3: z_.polygon(um(l), fill=0)
    S().apply_file(pbf, locations=True, idx='flex_mem'); return {r: np.array(b) > 0 for r, b in B.items()}
def strassen(r):
    p = os.path.join(W, 'strassen', f'{r[0]}_{r[1]}.json')
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p), exist_ok=True); q = urllib.request.Request(N.R2 + f'{r[0]}_{r[1]}.json', headers={'User-Agent': 'helvetia-geodaten/1.0 (Spielprojekt; Fassadenfarben)'})
        with urllib.request.urlopen(q, timeout=180) as f: json.dump([[x[0]] + x[6:] for x in json.load(f)['roads']], open(p, 'w'))
    return json.load(open(p))
def packen(F):
    K = b'TRO1' + struct.pack('<H', len(F)); A = bytearray(); B = []; C = []
    for (ci, cj), (x, z, h, rr, t) in F:
        x = np.minimum(799, np.round(x * 2)).astype(int); z = np.minimum(799, np.round(z * 2)).astype(int); q = (z >> 4) * 800 + x; o = np.argsort(q, kind='stable'); K += struct.pack('<BBH', ci, cj, len(o)); v = 0
        for d in np.diff(np.concatenate([[0], q[o]])):
            d = int(d)
            while d > 127: A.append(d & 127 | 128); d >>= 7
            A.append(d)
        B.append(((z & 15) | np.clip(np.round(rr * 2), 1, 15).astype(int) << 4)[o].astype(np.uint8)); C.append((np.clip(np.round(h * 2), 2, 127).astype(int) | t.astype(int) << 7)[o].astype(np.uint8))
    z = zlib.compressobj(9, zlib.DEFLATED, 15); return z.compress(K + bytes(A) + np.concatenate(B).tobytes() + np.concatenate(C).tobytes()) + z.flush()
if __name__ == '__main__':
    L = json.load(open(os.path.join(W, 'luecken.json')))['regionen']; leer = {(r[0], r[1]): {tuple(c) for c in r[2]} for r in L if os.path.exists(os.path.join(W, 'r_neu', f'{r[0]}_{r[1]}.trz'))}
    print(len(leer), 'Regionen', flush=True); WA = wald(os.environ['PBF'], leer); print('Wald gelesen', flush=True); os.makedirs(ZIEL, exist_ok=True); reg = []; n = s = alle = 0
    for r, fe in leer.items():
        H = np.ones((G, G), bool); S = H.copy()
        for ty, fl, sx, sz, A, dh, bx, bz in N.bauten(os.path.join(W, 'r'), *r): H[min(G - 1, max(0, int(sz / 20 / M))), min(G - 1, max(0, int(sx / 20 / M)))] = False
        for sx, sz, A, x, y in N.einfache(*r): H[min(G - 1, max(0, int(sz / 20 / M))), min(G - 1, max(0, int(sx / 20 / M)))] = False
        im = Image.new('L', (G, G)); dr = ImageDraw.Draw(im)
        for q in strassen(r):
            if q[0] <= 5: dr.line([(q[i] / 10 / M, q[i + 1] / 10 / M) for i in range(1, len(q) - 1, 2)], fill=255)
        S = np.array(im) == 0; dH = abstand(H) * M if not H.all() else np.full((G, G), 1e9); dS = abstand(S) * M if not S.all() else np.full((G, G), 1e9); d, U = les(os.path.join(W, 'r_neu', f'{r[0]}_{r[1]}.trz')); F = []
        for k, m, o, _ in d:
            ci, cj = int(k) & 255, int(k) >> 8
            if (ci, cj) not in fe: continue
            u = U[int(o) // 3:int(o) // 3 + int(m)].astype(int); x = u[:, 0] / 4; z = u[:, 1] / 4; v = u[:, 2]; X = np.minimum(REG - .1, ci * 400 + x); Y = np.minimum(REG - .1, cj * 400 + z); g = ((Y / M).astype(int), (X / M).astype(int)); w = WA[r][(Y / 5).astype(int), (X / 5).astype(int)]
            ok = np.where(w, (dH[g] < 60) | (dS[g] < 45), (dH[g] < 300) | (dS[g] < 120)); alle += len(ok)
            if ok.any(): F.append(((ci, cj), (x[ok], z[ok], (v[ok] & 255) / 4, (v[ok] >> 8 & 63) / 4, v[ok] >> 14 & 1))); n += int(ok.sum())
        if not F: continue
        b = packen(F); open(os.path.join(ZIEL, f'{r[0]}_{r[1]}.bin'), 'wb').write(b); s += len(b); reg.append(list(r)); print(r, sum(len(f[1][0]) for f in F), len(b) // 1000, 'kB', flush=True)
    json.dump(sorted(reg), open(os.path.join(ZIEL, 'index.json'), 'w'), separators=(',', ':')); print(len(reg), 'Regionen', n, 'von', alle, 'Bäumen', round(s / 1e6, 1), 'MB', round(s / max(n, 1), 2), 'Byte je Baum')
