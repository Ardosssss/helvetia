"""Kleinbauten ohne Eintrag in swissBUILDINGS3D (Gartenhäuser, Schöpfe, Carports, Anbauten, Pergolen) aus der Punktwolke -> ort/kleinbauten.json

Nur in den fünf Fokusflächen (Punktwolke swissSURFACE3D 2026 im Cache data/beromuenster/lidar/<fokus>.npz, 10-cm-Luftbilder z/f_*.jpg).
  1. Gebäudepunkte (Klasse 6) mehr als 1 m von jedem Spielgebäude (Dachdreiecke der Regionsdateien r/*.b3z) und nicht auf einer Mauer
     (ort/mauern.json), gerastert auf 25 cm, zu Flecken verbunden.
  2. Regel, vor der Prüfung festgelegt (Lernstichprobe 48, Prüfstichprobe 40: 33 klar Kleinbauten = 82 %, siehe ort/QUELLEN.md):
     Fläche >= 6 m², Breite >= 2 m, Füllgrad >= 0,6, Höhe über Boden 1,8 bis 4,5 m, Dach eben oder zweiseitig eben (RMS <= 0,16 m),
     Vegetationspunkte <= 5 %, grün im Bild <= 30 %.
  3. Form: kleinstes umschliessendes Rechteck. Dach: Ebene (flach/Pultdach) oder Satteldach mit First in der Längsachse, Höhen gemessen.
     Dachfarbe: Median des Luftbilds am um den Bildversatz verschobenen Ort (ort/neigung.json). Offen/geschlossen ist nicht messbar:
     näher als 2 m an einem Haus gilt als offen (Dach auf Pfosten), sonst geschlossen (genähert). Wandfarbe genähert.
  4. Nicht auf der Spielfahrbahn (strassen/dorf.json).
Aufruf: python3 kleinbauten.py
"""
import os, sys, json, math
import numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..'); sys.path.insert(0, HERE)
from kamine_lidar import game, lese_b3z
OUT = os.path.join(ROOT, 'ort', 'kleinbauten.json')

def ebene(P):
    A = np.c_[P[:, 0], P[:, 1], np.ones(len(P))]; co, *_ = np.linalg.lstsq(A, P[:, 2], rcond=None); r = P[:, 2] - A @ co; return float(np.sqrt((r ** 2).mean())), co

def regel(o): return o['A'] >= 6 and o['breite'] >= 2.0 and o['fuell'] >= .6 and 1.8 <= o['hoch'] <= 4.5 and o['rms2'] <= .16 and o['veg'] <= .05 and o['gruen'] <= .3

def main():
    from scipy import ndimage
    from scipy.spatial import cKDTree
    from shapely.geometry import MultiPoint, Polygon
    from shapely.ops import unary_union
    from mauern import fahrbahn
    FO = [b for b in json.load(open(os.path.join(ROOT, 'ort', 'fokus.json')))['bilder'] if b.get('art') != 'gemeinde']
    NG = json.load(open(os.path.join(ROOT, 'ort', 'neigung.json')))['bilder']
    M = json.load(open(os.path.join(ROOT, 'ort', 'mauern.json'))); MU = unary_union([Polygon([v[:2] for v in p['ring']]) for p in M['polys']]).buffer(1)
    RD = fahrbahn(); out = []; n_kand = n_regel = n_strasse = 0
    for fo in FO:
        name = fo['name']; d = np.load(os.path.join(ROOT, 'data', 'beromuenster', 'lidar', name + '.npz')); E, N, z, c = d['E'], d['N'], d['z'].astype(float), d['c']
        gx, gz = game(E, N); g = .25; x0, z0 = fo['x0'], fo['z0']; nx = int((fo['x1'] - x0) / g); nz = int((fo['z1'] - z0) / g)
        im = Image.new('1', (nx, nz), 0); dr = ImageDraw.Draw(im)
        for ix in range(int(x0 // 8000), int(fo['x1'] // 8000) + 1):
            for iz in range(int(z0 // 8000), int(fo['z1'] // 8000) + 1):
                try: B = lese_b3z(ix, iz)
                except Exception: continue
                for V, T in B.values():
                    if V[:, 0].max() < x0 or V[:, 0].min() > fo['x1'] or V[:, 2].max() < z0 or V[:, 2].min() > fo['z1']: continue
                    for t in T: dr.polygon([((V[k, 0] - x0) / g, (V[k, 2] - z0) / g) for k in t], fill=1)
        Bm0 = np.array(im, bool); Bm = ndimage.binary_dilation(Bm0, iterations=4); Dist = ndimage.distance_transform_edt(~Bm0) * g   # Abstand zum nächsten Spielgebäude
        ix = np.clip(((gx - x0) / g).astype(int), 0, nx - 1); iz = np.clip(((gz - z0) / g).astype(int), 0, nz - 1)
        s6 = c == 6; G = np.zeros((nz, nx), bool); G[iz[s6], ix[s6]] = True; G &= ~Bm; G = ndimage.binary_closing(G, iterations=2) & ~Bm
        tg = cKDTree(np.c_[gx[c == 2], gz[c == 2]]); zg = z[c == 2]
        A_img = np.asarray(Image.open(os.path.join(ROOT, fo['datei'])).convert('RGB')).astype(float); sI = A_img.shape[1] / (fo['x1'] - x0); ng = NG.get(name)
        lab, n = ndimage.label(G); L = lab[iz, ix]
        for i, sl in enumerate(ndimage.find_objects(lab), 1):
            m = lab[sl] == i; A = m.sum() * g * g
            if A < 4: continue
            yy, xx = np.nonzero(m); Q = np.c_[xx + sl[1].start, yy + sl[0].start] * g + [x0, z0] + g / 2; hull = MultiPoint(Q).convex_hull
            if hull.intersection(MU).area > .3 * A: continue
            sel = L == i; P6 = np.c_[gx[sel & s6], gz[sel & s6], z[sel & s6]]
            if len(P6) < 10: continue
            n_kand += 1
            j = tg.query_ball_point([float(Q[:, 0].mean()), float(Q[:, 1].mean())], 12); g0 = float(np.median(zg[j])) if j else float(P6[:, 2].min()) - 3
            hoch = float(np.percentile(P6[:, 2], 90) - g0); r1, co = ebene(P6)
            mrr = hull.minimum_rotated_rectangle; e = np.array(mrr.exterior.coords)[:4]; l01 = np.hypot(*(e[1] - e[0])); l12 = np.hypot(*(e[2] - e[1]))
            ax = (e[1] - e[0]) / l01 if l01 >= l12 else (e[2] - e[1]) / l12; qx = np.array([-ax[1], ax[0]])
            t = (P6[:, :2] - P6[:, :2].mean(0)) @ qx; r2 = 1e9
            if (t < 0).sum() > 5 and (t >= 0).sum() > 5: r2 = float(np.sqrt((ebene(P6[t < 0])[0] ** 2 * (t < 0).sum() + ebene(P6[t >= 0])[0] ** 2 * (t >= 0).sum()) / len(t)))
            veg = float((sel & (c == 3) & (z > g0 + 1)).sum() / max(1, sel.sum()))
            kx = kz = 0
            if ng:
                a_ = min(2, max(0, int((Q[:, 0].mean() - x0) // ng['zelle']))); b_ = min(2, max(0, int((Q[:, 1].mean() - z0) // ng['zelle']))); kx, kz = ng['k'].get(f'{a_}_{b_}', [0, 0])
            px = np.clip(((Q[:, 0] + kx * hoch - x0) * sI).astype(int), 0, A_img.shape[1] - 1); pz = np.clip(((Q[:, 1] + kz * hoch - z0) * sI).astype(int), 0, A_img.shape[0] - 1); C = A_img[pz, px]
            gruen = float(((C[:, 1] > C[:, 0] + 8) & (C[:, 1] > C[:, 2] + 8)).mean())
            o = dict(A=A, breite=min(l01, l12), fuell=A / max(mrr.area, .1), hoch=hoch, rms2=min(r1, r2), veg=veg, gruen=gruen)
            if not regel(o): continue
            n_regel += 1
            if mrr.intersection(RD).area > .05 * mrr.area: n_strasse += 1; continue
            # Dach: Ebene oder Satteldach (First in der Längsachse)
            sattel = r1 > .06 and r2 < .7 * r1
            hk = []
            for cx_, cz_ in e:
                if sattel: hk.append(None)
                else: hk.append(float(np.clip(co[0] * cx_ + co[1] * cz_ + co[2], P6[:, 2].min(), P6[:, 2].max()) - g0))
            ent = {}
            if sattel:
                tt = np.abs(t); first = float(np.percentile(P6[tt < .4, 2], 80) - g0) if (tt < .4).sum() >= 3 else hoch; b2 = min(l01, l12) / 2
                traufe = float(np.percentile(P6[tt > b2 - .6, 2], 20) - g0) if (tt > b2 - .6).sum() >= 3 else first - .6
                ent = dict(dach='sattel', first=round(first, 2), traufe=round(min(traufe, first - .15), 2))
            else:
                flach = abs(co[0]) < .04 and abs(co[1]) < .04
                ent = dict(dach='flach' if flach else 'pult', h=[round(min(max(h, 1.6), 4.8), 2) for h in hk])
            dist = float(Dist[yy + sl[0].start, xx + sl[1].start].min()); ent['offen'] = dist < 2.0                     # am Haus: Vordach, Terrassendach, Carport (genähert)
            out.append(dict(fokus=name, ecken=[[round(float(a), 2), round(float(b), 2)] for a, b in e], achse=[round(float(ax[0]), 3), round(float(ax[1]), 3)],
                            farbe='#%02x%02x%02x' % tuple(int(v) for v in np.median(C, 0)), flaeche=round(A, 1), **ent))
        print(name, 'Kleinbauten', sum(1 for q in out if q['fokus'] == name), flush=True)
    json.dump(dict(v=1, gemeinde='Beromünster (BFS 1081), fünf Fokusflächen',
                   quelle='Lage, Form, Dachform und Höhe: swissSURFACE3D 2026 (© swisstopo, OGD), Gebäudepunkte ohne Gebäude in swissBUILDINGS3D. '
                          'Dachfarbe: SWISSIMAGE 10 cm (© swisstopo, OGD), lagekorrigiert. Offen (näher als 2 m an einem Haus: Dach auf Pfosten) oder geschlossen genähert, Wandfarbe genähert (pipeline/kleinbauten.py)',
                   felder='bauten[] = {ecken [[x, z] x 4], achse Längsrichtung, dach flach|pult (h: Höhe über Boden je Ecke) | sattel (first, traufe), farbe Dach, offen}',
                   bauten=out), open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('Kandidaten', n_kand, '| Regel erfüllt', n_regel, '| auf Spielfahrbahn weggelassen', n_strasse, '| ort/kleinbauten.json:', len(out))

if __name__ == '__main__': main()
