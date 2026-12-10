#!/usr/bin/env python3
"""Lage der Solarmodule aus dem 10-cm-Luftbild der Fokusflächen (lagekorrigiert), für Häuser mit Anlage im BFE-Register.

Ablauf je Haus mit Modulfeldern (Feld 16 in ort/beromuenster.json, aus Leistung und Ausrichtung genähert):
  1. Dachflächen aus swissBUILDINGS3D (Dreiecke gleicher Ebene, mindestens 6 m², nicht steiler als ~63°).
  2. Jede Dachfläche wird auf einem 20-cm-Raster abgetastet. Das Luftbild ist nicht senkrecht aufgenommen: Ein Dachpunkt liegt im Bild
     um k · Höhe über Boden versetzt; k je 140-m-Feld aus kamine_lidar.py (data/beromuenster/lidar/protokoll.json).
  3. Modulpixel: dunkel (Mittel < 95) und bläulich bis neutral. Zusammenhängende Flecken ab 3 m², zu mindestens 60 % gefüllt,
     im Mittel bläulich (Blau minus Rot >= 5) und nicht schwarz (Mittel >= 40); dunkle Eternit- und Schattendächer fallen so heraus.
  4. Übernommen nur, wenn die gefundene Fläche zum Register passt (0,4- bis 2,2-mal die aus der Leistung genäherte Fläche).
  Das Rechteck folgt den Achsen der Dachfläche (längs der Traufe, quer dazu).

  cd pipeline && python3 kamine_lidar.py && python3 solar_luftbild.py && python3 beromuenster.py --offline
  python3 solar_luftbild.py --gemeinde     dazu die übrigen Häuser: SWISSIMAGE 10 cm, Bildversatz aus kamine_lidar.py --nur-gemeinde
Ausgabe: data/beromuenster/solar_luftbild.json  {EGID: [[[x, y, z] × 4 Ecken], ...]} in Spielkoordinaten, y auf der Dachfläche
"""
import os, sys, json, math
import numpy as np
from PIL import Image
from scipy import ndimage
from shapely.geometry import Polygon
from shapely.ops import unary_union
from shapely import contains_xy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kamine_lidar import lese_b3z, ROOT, CACHE
Image.MAX_IMAGE_PIXELS = None

def flaechen(V, T):
    gr = []
    for t in T:
        A, B, C = V[t[0]], V[t[1]], V[t[2]]; n = np.cross(B - A, C - A); l = np.linalg.norm(n)
        if l < 1e-6: continue
        n = n / l
        if n[1] < 0: n = -n
        if n[1] < .45: continue
        g = next((g for g in gr if float(np.dot(g[0][3], n)) > .996 and abs(float(np.dot(g[0][3], A - g[0][0]))) < .3), None)
        if g is None: gr.append([(A, B, C, n)])
        else: g.append((A, B, C, n))
    out = []
    for tris in gr:
        n = np.mean([q[3] for q in tris], 0); n /= np.linalg.norm(n); P = unary_union([Polygon([(q[i][0], q[i][2]) for i in range(3)]).buffer(.01) for q in tris]).buffer(0)
        if P.area < 6: continue
        if P.geom_type != 'Polygon': P = max(P.geoms, key=lambda q: q.area)
        out.append(dict(n=n, P=P, p0=tris[0][0], flach=n[1] > .97))
    return out

def felder_haus(V, T, k, g0, A, fo, sx, sz, abb=None):
    Hh, W, _ = A.shape; felder = []
    for f in flaechen(V, T):
        n = f['n']
        if f['flach']: d = np.array([0., 1.]); e = np.array([1., 0.])
        else: d = np.array([n[0], n[2]]) / math.hypot(n[0], n[2]); e = np.array([-d[1], d[0]])
        Q = Polygon([(float(np.dot((a, b), e)), float(np.dot((a, b), d))) for a, b in f['P'].exterior.coords]).buffer(-.15)
        if Q.is_empty: continue
        u0, v0, u1, v1 = Q.bounds; us = np.arange(u0, u1, .2); vs = np.arange(v0, v1, .2)
        if not len(us) or not len(vs): continue
        UU, VV = np.meshgrid(us, vs); inn = contains_xy(Q, UU, VV)
        X = UU * e[0] + VV * d[0]; Z = UU * e[1] + VV * d[1]; Y = f['p0'][1] - (n[0] * (X - f['p0'][0]) + n[2] * (Z - f['p0'][2])) / n[1]
        if abb: c, r = abb(X, Y - g0, Z)
        else: c = ((X + k['kx'] * (Y - g0) - fo['x0']) * sx).astype(int); r = ((Z + k['kz'] * (Y - g0) - fo['z0']) * sz).astype(int)
        ok = inn & (c >= 0) & (c < W) & (r >= 0) & (r < Hh); pix = np.zeros(UU.shape + (3,), np.uint8); pix[ok] = A[r[ok], c[ok]]
        R, G, B = (pix[..., i].astype(float) for i in range(3)); L = (R + G + B) / 3
        m = (L < 95) & (B >= R - 4) & (B >= G - 10) & ok
        m = ndimage.binary_closing(ndimage.binary_opening(m, iterations=1), iterations=2) & ok
        lab, nl = ndimage.label(m)
        for j in range(1, nl + 1):
            s = lab == j; a = s.sum() * .04
            if a < 3: continue
            jj, ii = np.where(s); fu0, fu1 = us[ii.min()], us[ii.max()] + .2; fv0, fv1 = vs[jj.min()], vs[jj.max()] + .2
            if s.sum() * .04 / ((fu1 - fu0) * (fv1 - fv0)) < .6: continue
            pp = pix[s].astype(float)
            if (pp[:, 2] - pp[:, 0]).mean() < 5 or pp.mean() < 40: continue
            ecken = []
            for uu, vv in ((fu0, fv1), (fu1, fv1), (fu1, fv0), (fu0, fv0)):
                xx = uu * e[0] + vv * d[0]; zz = uu * e[1] + vv * d[1]; yy = f['p0'][1] - (n[0] * (xx - f['p0'][0]) + n[2] * (zz - f['p0'][2])) / n[1]
                ecken.append([round(float(xx), 2), round(float(yy), 2), round(float(zz), 2)])
            felder.append(dict(ecken=ecken, flaeche=a, flach=bool(f['flach'])))
    return felder

try: SOLL = json.load(open(os.path.join(CACHE, 'solar_soll.json')))                    # Fläche aus der Leistung (beromuenster.py)
except Exception: SOLL = {}
def soll(h): return SOLL.get(str(h[3])) or sum(flaeche_alt(q) for q in h[16])
def flaeche_alt(q):
    P = np.array(q, float).reshape(4, 3) / 10; return float(np.linalg.norm(np.cross(P[1] - P[0], P[3] - P[0])))

def gemeinde(H, FO, erg):
    """Häuser ausserhalb der Fokusflächen: SWISSIMAGE 10 cm (COG-Ausschnitt), Bildversatz aus dem Kaminlauf (gemeinde.json, Zelle 140 m oder Median im Umkreis von 600 m)"""
    from kamine_lidar import bild_lv, lv, verlaesslich
    st = json.load(open(os.path.join(CACHE, 'gemeinde.json'))); gute = {}
    for k_, v in st.items():
        n_ = v.get('neigung') if verlaesslich(v.get('neigung')) else v.get('ersatz')
        if n_: gute[tuple(map(int, k_.split('_')))] = n_
    reg = {}; n_h = n_ok = 0
    for key, L in H['haeuser'].items():
        ix, iz = map(int, key.split('_'))
        for h in L:
            x = ix * 8000 + h[1] / 10; z = iz * 8000 + h[2] / 10
            if not (len(h) > 16 and h[16]) or any(f['x0'] + 5 < x < f['x1'] - 5 and f['z0'] + 5 < z < f['z1'] - 5 for f in FO): continue
            cx, cz = int(x // 140), int(z // 140); k = gute.get((cx, cz))
            if not k:
                nb = [n_ for (a, b), n_ in gute.items() if math.hypot(a - cx, b - cz) * 140 <= 600]
                if not nb: continue
                k = dict(kx=float(np.median([n_['kx'] for n_ in nb])), kz=float(np.median([n_['kz'] for n_ in nb])))
            if key not in reg: reg[key] = lese_b3z(ix, iz)
            if h[0] not in reg[key]: continue
            V, T = reg[key][h[0]]; n_h += 1; g0 = V[:, 1].min(); hmax = V[:, 1].max() - g0
            Es, Ns = lv(V[:, 0], V[:, 2]); E0 = Es.min() - 3 - abs(k['kx']) * hmax; E1 = Es.max() + 3 + abs(k['kx']) * hmax; N0 = Ns.min() - 3 - abs(k['kz']) * hmax; N1 = Ns.max() + 3 + abs(k['kz']) * hmax
            try: A = bild_lv(E0, N0, E1, N1)
            except Exception as e: print('  Haus', h[3], e); continue
            def abb(X, hh, Z, k=k, E0=E0, N1=N1):
                E, N = lv(X, Z); return ((np.asarray(E) + k['kx'] * hh - E0) / .1).astype(int), ((N1 - (np.asarray(N) - k['kz'] * hh)) / .1).astype(int)
            fe = felder_haus(V, T, k, g0, A, None, 0, 0, abb)
            soll_ = soll(h); ist = sum(f['flaeche'] for f in fe)
            if fe and soll_ > 0 and .4 <= ist / soll_ <= 2.2: erg[str(h[3])] = [dict(ecken=f['ecken'], flach=f['flach']) for f in fe]; n_ok += 1
            if n_h % 50 == 0: print('  Gemeinde', n_h, 'Häuser,', n_ok, 'gemessen', flush=True)
    print('Gemeinde ausserhalb der Fokusflächen', dict(haeuser_mit_anlage=n_h, lage_gemessen=n_ok), flush=True)

if __name__ == '__main__':
    H = json.load(open(os.path.join(ROOT, 'ort', 'beromuenster.json'))); prot = json.load(open(os.path.join(CACHE, 'protokoll.json')))
    FO = [b for b in json.load(open(os.path.join(ROOT, 'ort', 'fokus.json')))['bilder'] if b.get('name') in prot]
    erg = {}; bil = {}
    for fo in FO:
        name = fo['name']; K = prot[name]['neigung']; A = np.asarray(Image.open(os.path.join(ROOT, 'z', f'f_{name}.jpg')).convert('RGB'))
        sx = A.shape[1] / (fo['x1'] - fo['x0']); sz = A.shape[0] / (fo['z1'] - fo['z0']); w = (fo['x1'] - fo['x0']) / 3; reg = {}; n_h = n_ok = 0
        for key, L in H['haeuser'].items():
            ix, iz = map(int, key.split('_'))
            for h in L:
                x = ix * 8000 + h[1] / 10; z = iz * 8000 + h[2] / 10
                if not (fo['x0'] + 5 < x < fo['x1'] - 5 and fo['z0'] + 5 < z < fo['z1'] - 5) or not (len(h) > 16 and h[16]): continue
                if key not in reg: reg[key] = lese_b3z(ix, iz)
                if h[0] not in reg[key]: continue
                k = K.get(f'{min(2, max(0, int((x - fo["x0"]) // w)))}_{min(2, max(0, int((z - fo["z0"]) // w)))}')
                if not k: continue
                V, T = reg[key][h[0]]; n_h += 1
                fe = felder_haus(V, T, k, V[:, 1].min(), A, fo, sx, sz)
                soll_ = soll(h); ist = sum(f['flaeche'] for f in fe)
                if fe and soll_ > 0 and .4 <= ist / soll_ <= 2.2: erg[str(h[3])] = [dict(ecken=f['ecken'], flach=f['flach']) for f in fe]; n_ok += 1
        bil[name] = dict(haeuser_mit_anlage=n_h, lage_gemessen=n_ok); print(name, bil[name], flush=True)
    if '--gemeinde' in sys.argv: gemeinde(H, FO, erg)
    json.dump(erg, open(os.path.join(ROOT, 'data', 'beromuenster', 'solar_luftbild.json'), 'w'))
    print('Häuser mit gemessener Modullage', len(erg), 'Felder', sum(len(v) for v in erg.values()))
