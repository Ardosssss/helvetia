"""Kleinbauten ohne Eintrag in swissBUILDINGS3D (Gartenhäuser, Schöpfe, Carports, Anbauten, Vordächer) aus der Punktwolke -> ort/kleinbauten.json

Fokusflächen: Punktwolke swissSURFACE3D 2026 aus dem Cache data/beromuenster/lidar/<fokus>.npz, 10-cm-Luftbilder z/f_*.jpg, Bildversatz ort/neigung.json.
Übrige Gemeinde (--gemeinde): Zellen von 140 m wie im Kaminlauf, Punktwolke als COPC-Bereichsabfrage, SWISSIMAGE 10 cm als COG-Ausschnitt,
Bildversatz aus data/beromuenster/lidar/gemeinde.json. Zwischenstand je Zelle: data/beromuenster/lidar/klein_gemeinde.json (fortsetzbar).
  1. Gebäudepunkte (Klasse 6) mehr als 1 m von jedem Spielgebäude (Dachdreiecke der Regionsdateien r/*.b3z) und nicht auf einer Mauer
     (ort/mauern.json), gerastert auf 25 cm, zu Flecken verbunden.
  2. Regel, vor der Prüfung festgelegt (Fokusflächen: Lernstichprobe 48, Prüfstichprobe 40 mit 33 klar Kleinbauten = 82 %; Gemeinde: eigene
     Prüfstichprobe, siehe ort/QUELLEN.md): Fläche >= 6 m², Breite >= 2 m, Füllgrad >= 0,6, Höhe über Boden 1,8 bis 4,5 m, Dach eben oder
     zweiseitig eben (RMS <= 0,16 m), Vegetationspunkte <= 5 %, grün im Bild <= 30 %.
  3. Form: kleinstes umschliessendes Rechteck. Dach: Ebene (flach/Pultdach) oder Satteldach mit First in der Längsachse, Höhen gemessen.
     Dachfarbe: Median des Luftbilds am um den Bildversatz verschobenen Ort. Offen/geschlossen ist nicht messbar: näher als 2 m an einem
     Haus gilt als offen (Dach auf Pfosten), sonst geschlossen (genähert). Wandfarbe genähert.
  4. Nicht auf der Spielfahrbahn (strassen/dorf.json).
Aufruf: python3 kleinbauten.py [--gemeinde]   (ohne Schalter: Fokusflächen und, falls GEMEINDE_OK, die gespeicherten Gemeindefunde)
"""
import os, sys, json, math
import numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..'); sys.path.insert(0, HERE)
from kamine_lidar import game, lese_b3z, lv, punkte_lv, bild_lv, verlaesslich
os.environ.setdefault('CURL_CA_BUNDLE', '/root/.ccr/ca-bundle.crt')
OUT = os.path.join(ROOT, 'ort', 'kleinbauten.json'); GEM = os.path.join(ROOT, 'data', 'beromuenster', 'lidar', 'klein_gemeinde.json')
GEMEINDE_OK = True                                       # Prüfstichprobe übrige Gemeinde bestanden: freistehend 28 von 30 (ort/QUELLEN.md)
G = .25

def ebene(P):
    A = np.c_[P[:, 0], P[:, 1], np.ones(len(P))]; co, *_ = np.linalg.lstsq(A, P[:, 2], rcond=None); r = P[:, 2] - A @ co; return float(np.sqrt((r ** 2).mean())), co

def regel(o): return o['A'] >= 6 and o['breite'] >= 2.0 and o['fuell'] >= .6 and 1.8 <= o['hoch'] <= 4.5 and o['rms2'] <= .16 and o['veg'] <= .05 and o['gruen'] <= .3

_reg = {}
def dachmaske(x0, z0, x1, z1):
    """Spielgebäude (Dachdreiecke) im Fenster, gerastert auf 25 cm"""
    nx, nz = int((x1 - x0) / G), int((z1 - z0) / G); im = Image.new('1', (nx, nz), 0); dr = ImageDraw.Draw(im)
    for ix in range(int(x0 // 8000), int(x1 // 8000) + 1):
        for iz in range(int(z0 // 8000), int(z1 // 8000) + 1):
            if (ix, iz) not in _reg:
                try: _reg[(ix, iz)] = list(lese_b3z(ix, iz).values())
                except Exception: _reg[(ix, iz)] = []
            for V, T in _reg[(ix, iz)]:
                if V[:, 0].max() < x0 or V[:, 0].min() > x1 or V[:, 2].max() < z0 or V[:, 2].min() > z1: continue
                for t in T: dr.polygon([((V[k, 0] - x0) / G, (V[k, 2] - z0) / G) for k in t], fill=1)
    return np.array(im, bool)

def flecken(gx, gz, z, c, x0, z0, x1, z1, MU, farben, kern=None):
    """Flecken aus Gebäudepunkten ohne Spielgebäude -> Liste mit Merkmalen und Geometrie (vor der Regel)"""
    from scipy import ndimage
    from scipy.spatial import cKDTree
    from shapely.geometry import MultiPoint
    nx, nz = int((x1 - x0) / G), int((z1 - z0) / G)
    Bm0 = dachmaske(x0, z0, x1, z1); Bm = ndimage.binary_dilation(Bm0, iterations=4); Dist = ndimage.distance_transform_edt(~Bm0) * G
    ix = np.clip(((gx - x0) / G).astype(int), 0, nx - 1); iz = np.clip(((gz - z0) / G).astype(int), 0, nz - 1)
    s6 = c == 6; Gm = np.zeros((nz, nx), bool); Gm[iz[s6], ix[s6]] = True; Gm &= ~Bm; Gm = ndimage.binary_closing(Gm, iterations=2) & ~Bm
    if (c == 2).sum() < 10: return []
    tg = cKDTree(np.c_[gx[c == 2], gz[c == 2]]); zg = z[c == 2]
    lab, n = ndimage.label(Gm); L = lab[iz, ix]; out = []
    for i, sl in enumerate(ndimage.find_objects(lab), 1):
        m = lab[sl] == i; A = m.sum() * G * G
        if A < 4: continue
        yy, xx = np.nonzero(m); Q = np.c_[xx + sl[1].start, yy + sl[0].start] * G + [x0, z0] + G / 2; mx, mz = float(Q[:, 0].mean()), float(Q[:, 1].mean())
        if kern and not (kern[0] <= mx < kern[2] and kern[1] <= mz < kern[3]): continue
        hull = MultiPoint(Q).convex_hull
        if MU is not None and hull.intersection(MU).area > .3 * A: continue
        sel = L == i; P6 = np.c_[gx[sel & s6], gz[sel & s6], z[sel & s6]]
        if len(P6) < 10: continue
        j = tg.query_ball_point([mx, mz], 12); g0 = float(np.median(zg[j])) if j else float(P6[:, 2].min()) - 3
        hoch = float(np.percentile(P6[:, 2], 90) - g0); r1, co = ebene(P6)
        mrr = hull.minimum_rotated_rectangle
        if mrr.geom_type != 'Polygon': continue
        e = np.array(mrr.exterior.coords)[:4]; l01 = np.hypot(*(e[1] - e[0])); l12 = np.hypot(*(e[2] - e[1]))
        ax = (e[1] - e[0]) / l01 if l01 >= l12 else (e[2] - e[1]) / l12; qx = np.array([-ax[1], ax[0]])
        t = (P6[:, :2] - P6[:, :2].mean(0)) @ qx; r2 = 1e9
        if (t < 0).sum() > 5 and (t >= 0).sum() > 5: r2 = float(np.sqrt((ebene(P6[t < 0])[0] ** 2 * (t < 0).sum() + ebene(P6[t >= 0])[0] ** 2 * (t >= 0).sum()) / len(t)))
        veg = float((sel & (c == 3) & (z > g0 + 1)).sum() / max(1, sel.sum()))
        C = farben(Q, hoch)
        if C is None or not len(C): continue
        gruen = float(((C[:, 1] > C[:, 0] + 8) & (C[:, 1] > C[:, 2] + 8)).mean())
        o = dict(A=A, breite=min(l01, l12), fuell=A / max(mrr.area, .1), hoch=hoch, rms2=min(r1, r2), veg=veg, gruen=gruen)
        sattel = r1 > .06 and r2 < .7 * r1; ent = {}
        if sattel:
            tt = np.abs(t); first = float(np.percentile(P6[tt < .4, 2], 80) - g0) if (tt < .4).sum() >= 3 else hoch; b2 = min(l01, l12) / 2
            traufe = float(np.percentile(P6[tt > b2 - .6, 2], 20) - g0) if (tt > b2 - .6).sum() >= 3 else first - .6
            ent = dict(dach='sattel', first=round(first, 2), traufe=round(min(traufe, first - .15), 2))
        else:
            hk = [float(np.clip(co[0] * a + co[1] * b + co[2], P6[:, 2].min(), P6[:, 2].max()) - g0) for a, b in e]
            ent = dict(dach='flach' if abs(co[0]) < .04 and abs(co[1]) < .04 else 'pult', h=[round(min(max(h, 1.6), 4.8), 2) for h in hk])
        ent['offen'] = bool(float(Dist[yy + sl[0].start, xx + sl[1].start].min()) < 2.0)                  # am Haus: Vordach, Terrassendach, Carport (genähert)
        out.append(dict(merkmale={k: round(float(v), 3) for k, v in o.items()}, regel=bool(regel(o)), ecken=[[round(float(a), 2), round(float(b), 2)] for a, b in e],
                        achse=[round(float(ax[0]), 3), round(float(ax[1]), 3)], farbe='#%02x%02x%02x' % tuple(int(v) for v in np.median(C, 0)), flaeche=round(A, 1),
                        pts=Q.round(2)[::3].tolist(), **ent))
    return out

def mauerflaeche():
    from shapely.geometry import Polygon
    from shapely.ops import unary_union
    M = json.load(open(os.path.join(ROOT, 'ort', 'mauern.json'))); return unary_union([Polygon([v[:2] for v in p['ring']]) for p in M['polys']]).buffer(1)

def fokus(MU):
    FO = [b for b in json.load(open(os.path.join(ROOT, 'ort', 'fokus.json')))['bilder'] if b.get('art') != 'gemeinde']
    NG = json.load(open(os.path.join(ROOT, 'ort', 'neigung.json')))['bilder']; out = []
    for fo in FO:
        name = fo['name']; d = np.load(os.path.join(ROOT, 'data', 'beromuenster', 'lidar', name + '.npz')); gx, gz = game(d['E'], d['N'])
        A_img = np.asarray(Image.open(os.path.join(ROOT, fo.get('datei_roh', fo['datei']))).convert('RGB')).astype(float); sI = A_img.shape[1] / (fo['x1'] - fo['x0']); ng = NG.get(name)
        def farben(Q, h):
            kx = kz = 0
            if ng:
                a_ = min(2, max(0, int((Q[:, 0].mean() - fo['x0']) // ng['zelle']))); b_ = min(2, max(0, int((Q[:, 1].mean() - fo['z0']) // ng['zelle']))); kx, kz = ng['k'].get(f'{a_}_{b_}', [0, 0])
            px = np.clip(((Q[:, 0] + kx * h - fo['x0']) * sI).astype(int), 0, A_img.shape[1] - 1); pz = np.clip(((Q[:, 1] + kz * h - fo['z0']) * sI).astype(int), 0, A_img.shape[0] - 1); return A_img[pz, px]
        F = flecken(gx, gz, d['z'].astype(float), d['c'], fo['x0'], fo['z0'], fo['x1'], fo['z1'], MU, farben)
        for f in F: f['fokus'] = name
        out += F; print(name, 'Flecken', len(F), 'Regel', sum(f['regel'] for f in F), flush=True)
    return out

def gemeinde_zelle(args):
    zk, k, MUw = args
    from shapely import wkb
    MU = wkb.loads(MUw) if MUw else None
    cx, cz = map(int, zk.split('_')); x0, z0 = cx * 140 - 15, cz * 140 - 15; x1, z1 = x0 + 170, z0 + 170
    Es, Ns = lv(np.array([x0, x1, x0, x1]), np.array([z0, z0, z1, z1])); E0, E1, N0, N1 = float(Es.min()) - 1, float(Es.max()) + 1, float(Ns.min()) - 1, float(Ns.max()) + 1
    P = punkte_lv(E0, N0, E1, N1)
    if P is None: return zk, []
    E, N, zz, cl = P; gx, gz = game(E, N); A = None
    def farben(Q, h):
        nonlocal A
        if A is None: A = bild_lv(E0, N0, E1, N1).astype(float)
        Ee, Nn = lv(Q[:, 0], Q[:, 1]); Ec = np.asarray(Ee) + k['kx'] * h; Nc = np.asarray(Nn) - k['kz'] * h
        col = np.clip(((Ec - E0) / .1).astype(int), 0, A.shape[1] - 1); row = np.clip(((N1 - Nc) / .1).astype(int), 0, A.shape[0] - 1); return A[row, col]
    F = flecken(gx, gz, zz.astype(float), cl, x0, z0, x1, z1, MU, farben, kern=(cx * 140, cz * 140, cx * 140 + 140, cz * 140 + 140))
    for f in F: f['zelle'] = zk; f['versatz'] = [k['kx'], k['kz']]
    return zk, F

def gemeinde(MU):
    from concurrent.futures import ProcessPoolExecutor
    st = json.load(open(os.path.join(ROOT, 'data', 'beromuenster', 'lidar', 'gemeinde.json'))); fertig = json.load(open(GEM)) if os.path.exists(GEM) else {}
    jobs = []
    for zk, v in st.items():
        if zk in fertig: continue
        k = v.get('neigung') if verlaesslich(v.get('neigung')) else v.get('ersatz')
        if not k: continue
        jobs.append((zk, k, MU.wkb if MU is not None else None))
    print('Gemeinde: Zellen', len(st), 'fertig', len(fertig), 'offen', len(jobs), flush=True)
    with ProcessPoolExecutor(4) as ex:
        for n, (zk, F) in enumerate(ex.map(gemeinde_zelle, jobs), 1):
            fertig[zk] = F
            if n % 10 == 0 or n == len(jobs):
                json.dump(fertig, open(GEM + '.tmp', 'w')); os.replace(GEM + '.tmp', GEM)
                print('  ', n, '/', len(jobs), 'Flecken bisher', sum(len(v) for v in fertig.values()), 'Regel', sum(f['regel'] for v in fertig.values() for f in v), flush=True)
    return fertig

def grundrisse(F):
    """Weitere Spielgebäude aus den Grundrissen der Regionsdateien (r/<ix>_<iz>.json, Feld bld; extrudiert im Spiel)"""
    from shapely.geometry import Polygon
    from shapely.strtree import STRtree
    P = []
    for ix, iz in {(int(e[0] // 8000), int(e[1] // 8000)) for f in F for e in f['ecken'][:1]}:
        fn = os.path.join(ROOT, 'r', f'{ix}_{iz}.json')
        if not os.path.exists(fn): continue
        for b in json.load(open(fn)).get('bld', []):
            n = (len(b) - 5) // 2
            if n < 3: continue
            q = Polygon([(b[5 + 2 * i] / 10 + ix * 8000, b[6 + 2 * i] / 10 + iz * 8000) for i in range(n)])
            P.append(q if q.is_valid else q.buffer(0))
    return P, STRtree(P)

def schreiben(F):
    from mauern import fahrbahn
    from shapely.geometry import Polygon
    RD = fahrbahn(); out = []; n_regel = n_strasse = n_haus = n_silo = n_doppelt = n_ersetzt = 0
    FO = [b for b in json.load(open(os.path.join(ROOT, 'ort', 'fokus.json')))['bilder'] if b.get('art') != 'gemeinde']
    GP, GT = grundrisse([f for f in F if f['regel']])
    for f in F:
        if not f['regel']: continue
        mx, mz = float(np.mean([e[0] for e in f['ecken']])), float(np.mean([e[1] for e in f['ecken']]))
        if 'zelle' in f and any(fo['x0'] < mx < fo['x1'] and fo['z0'] < mz < fo['z1'] for fo in FO): continue
        Q = Polygon(f['ecken']); nah = [GP[i] for i in GT.query(Q.buffer(2.0))]
        ueber = [g for g in nah if Q.intersects(g.buffer(1.0))]; ersetzt = None
        if ueber:                                                                           # schon als Spielgebäude (Grundriss) vorhanden
            e_ = np.array(f['ecken']); a2 = np.hypot(*(e_[1] - e_[0])); b2 = np.hypot(*(e_[2] - e_[1])); m_ = f['merkmale']; g = ueber[0]
            rund = len(ueber) == 1 and 4 * math.pi * g.area / g.length ** 2 >= .9 and Q.centroid.distance(g.centroid) < 2.5
            if rund and m_['A'] >= 45 and min(a2, b2) / max(a2, b2) >= .85 and .72 <= m_['fuell'] <= .86:   # runder Tank, im Spiel als Haus mit Fenstern: durch das Silo ersetzen
                ersetzt = [round(g.centroid.x, 2), round(g.centroid.y, 2)]
            else: n_doppelt += 1; continue
        andere = [g for g in nah if not (ersetzt and g is ueber[0])]                             # das ersetzte Grundriss-Haus zählt nicht als Nachbar
        if andere and min(Q.distance(g) for g in andere) < 2.0: f = dict(f, offen=True)
        if 'zelle' in f and f['offen'] and not ersetzt: n_haus += 1; continue               # übrige Gemeinde: nur freistehend (runde Tanks mit rundem Grundriss ausgenommen)
        n_regel += 1
        if Polygon(f['ecken']).intersection(RD).area > .05 * Polygon(f['ecken']).area: n_strasse += 1; continue
        g = {k: v for k, v in f.items() if k not in ('merkmale', 'regel', 'pts', 'versatz')}
        e = np.array(f['ecken']); a_ = np.hypot(*(e[1] - e[0])); b_ = np.hypot(*(e[2] - e[1])); m = f['merkmale']
        if m['A'] >= 45 and min(a_, b_) / max(a_, b_) >= .85 and .72 <= m['fuell'] <= .86:              # rund: Silo (Gülle- oder Wassertank); alle 6 im Bild geprüft
            for k in ('h', 'first', 'traufe', 'achse', 'offen'): g.pop(k, None)
            g.update(dach='silo', mitte=[round(mx, 2), round(mz, 2)], r=round(math.sqrt(m['A'] / math.pi), 2), hoehe=round(m['hoch'], 2)); n_silo += 1
            if ersetzt: g['ersetzt'] = ersetzt; n_ersetzt += 1
        out.append(g)
    json.dump(dict(v=1, gemeinde='Beromünster (BFS 1081)' + (', Fokusflächen und freistehende Kleinbauten der übrigen Gemeinde' if GEMEINDE_OK else ', fünf Fokusflächen'),
                   quelle='Lage, Form, Dachform und Höhe: swissSURFACE3D 2026 (© swisstopo, OGD), Gebäudepunkte ohne Gebäude in swissBUILDINGS3D. '
                          'Dachfarbe: SWISSIMAGE 10 cm (© swisstopo, OGD), lagekorrigiert. Offen (näher als 2 m an einem Haus: Dach auf Pfosten) oder geschlossen genähert, '
                          'Wandfarbe genähert (pipeline/kleinbauten.py)',
                   felder='bauten[] = {ecken [[x, z] x 4], achse Längsrichtung, dach flach|pult (h: Höhe über Boden je Ecke) | sattel (first, traufe) | silo (mitte, r, hoehe; ersetzt = Mitte des runden Grundriss-Hauses, das das Spiel dafür weglässt), farbe Dach, offen, fokus oder zelle}',
                   bauten=out), open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('Regel erfüllt', n_regel, '| doppelt mit Grundriss-Gebäude', n_doppelt, '| Gemeinde am Haus weggelassen', n_haus, '| auf Spielfahrbahn weggelassen', n_strasse, '| Silos', n_silo, '(davon ersetzen Grundriss-Haus', n_ersetzt, ')', '| ort/kleinbauten.json:', len(out))

def main():
    MU = mauerflaeche()
    if '--gemeinde' in sys.argv: gemeinde(MU); return
    F = fokus(MU)
    if GEMEINDE_OK and os.path.exists(GEM): F += [f for v in json.load(open(GEM)).values() for f in v]
    schreiben(F)

if __name__ == '__main__': main()
