#!/usr/bin/env python3
"""Ortsbilder (z/l_<ort>.jpg, je Ort ein Luftbild für Gelände und Dächer) neu aus SWISSIMAGE, als Orthofoto.

Bisher: 1600 px aus dem Kartendienst (WMTS, pipeline/nat.py), 1 bis 3 m je Bildpunkt, Dächer und Fassaden um den
Bildversatz neben den Häusern. Neu:
  1. SWISSIMAGE 10 cm (© swisstopo, offene Daten), neuestes Jahr je km-Kachel, als COG-Ausschnitt in der halben
     Zielauflösung gelesen und auf das Spielraster umgerechnet: 2048 px je Ort (2,4 km: 1,2 m, 1,6 km: 0,8 m je Bildpunkt).
  2. Bildversatz k: in den 6 dichtesten 300-m-Feldern in voller Auflösung (20 cm) aus dem Kantenvergleich der Spieldächer
     (r/*.b3z) mit dem Bild gemessen (orthofoto.schaetze_k). Ein Versatz für den ganzen Ort, nur wenn mindestens 3 sichere
     Felder übereinstimmen (Streuung je Achse höchstens 0,07); sonst 0 (Bild dort fast senkrecht oder Messung unsicher).
  3. Dächer (Spieldächer über swissALTI3D) und Baumkronen von 8 bis 500 m² (swissSURFACE3D, COPC 1 m, neuestes Jahr)
     an die wahre Lage, verdeckter Boden gespiegelt, wie bei den Gemeindekacheln (orthofoto.rechne).
Ausgabe: z/l_<ort>_o.jpg und ort/ortsbilder.json ({ort: {datei, px, k, quelle}}). Das Spiel nimmt das neue Bild,
wenn der Ort in ort/ortsbilder.json steht; das alte Bild bleibt im Datenspeicher (ältere Spielstände).

  cd pipeline && python3 ortsbilder.py [ort ...]          ohne Namen: alle Orte; --prozesse N (Standard 3)
"""
import os, sys, json, time
import numpy as np, cv2
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import orthofoto as O
from kamine_lidar import bild_url, lv, T4
ROOT = O.ROOT; Image.MAX_IMAGE_PIXELS = None
N_PX, N_MAX, ZELLE = 2048, 4096, 300.0   # mindestens 2048 px und mindestens 1 m je Bildpunkt (wie die alten Ortsbilder), höchstens 4096 (Desktop-Grenze im Spiel)


def breite(p):
    return min(N_MAX, max(N_PX, int(round(p['img'][2] - p['img'][0]))))
OJ = os.path.join(ROOT, 'ort', 'ortsbilder.json')
SURF = 'https://data.geo.admin.ch/api/stac/v0.9/collections/ch.swisstopo.swisssurface3d/items'
_copc = {}


def copc_url(e, n):
    """neuestes swissSURFACE3D-Item (COPC) der km-Kachel"""
    if (e, n) not in _copc:
        import requests
        lo, la = T4.transform(e * 1000 + 500, n * 1000 + 500); best = None
        try: r = requests.get(SURF, params={'bbox': f'{lo},{la},{lo},{la}', 'limit': 50}, timeout=60).json()
        except Exception: r = {}
        for it in r.get('features', []):
            if not it['id'].endswith(f'_{e}-{n}'): continue
            for a in it['assets'].values():
                if a['href'].endswith('.copc.laz') and (best is None or it['id'] > best[0]): best = (it['id'], a['href'])
        _copc[(e, n)] = best[1] if best else None
    return _copc[(e, n)]


def vegetation_raster(fo, n, g, res=1.0):
    """Vegetationshöhe über Boden auf dem Spielraster (n×n, Zelle g), kachelweise aus swissSURFACE3D gelesen:
    je Zelle tiefster Bodenpunkt (Klasse 2) und höchster Vegetationspunkt (Klasse 3); die Punkte liegen nie alle zugleich im Speicher"""
    import laspy
    x0, z0, x1, z1 = fo['x0'], fo['z0'], fo['x1'], fo['z1']
    Es, Ns = lv(np.array([x0, x1, x0, x1]), np.array([z0, z0, z1, z1])); E0, E1, N0, N1 = Es.min() - 5, Es.max() + 5, Ns.min() - 5, Ns.max() + 5
    T = np.full((n, n), np.inf, np.float32); V = np.full((n, n), -np.inf, np.float32); ok = False
    for e in range(int(E0 // 1000), int((E1 - 1e-6) // 1000) + 1):
        for nn in range(int(N0 // 1000), int((N1 - 1e-6) // 1000) + 1):
            u = copc_url(e, nn)
            if not u: continue
            try:
                with laspy.CopcReader.open(u) as rd:
                    p = rd.query(laspy.copc.Bounds(mins=np.array([max(E0, e * 1000), max(N0, nn * 1000)]), maxs=np.array([min(E1, e * 1000 + 1000), min(N1, nn * 1000 + 1000)])), resolution=res)
            except Exception: continue
            c = np.array(p.classification); m = (c == 2) | (c == 3)
            if not m.any(): continue
            gx, gz = O.game(np.array(p.x)[m], np.array(p.y)[m]); z = np.array(p.z)[m].astype(np.float32); c = c[m]; del p
            ix = ((gx - x0) / g).astype(int); iz = ((gz - z0) / g).astype(int); w = (ix >= 0) & (ix < n) & (iz >= 0) & (iz < n)
            b = w & (c == 2); np.minimum.at(T, (iz[b], ix[b]), z[b]); v = w & (c == 3); np.maximum.at(V, (iz[v], ix[v]), z[v]); ok = True
    if not ok: return None
    fehl = ~np.isfinite(T)
    if fehl.all(): return None
    from scipy import ndimage
    T = T[tuple(ndimage.distance_transform_edt(fehl, return_distances=False, return_indices=True))]; T = ndimage.uniform_filter(T, 3)
    return np.where(np.isfinite(V), V - T, -1).astype(np.float32)


def luftbild(x0, z0, x1, z1, W):
    """SWISSIMAGE auf das Spielraster (Zeilen nach Süden), aus COG-Ausschnitten in halber Zielauflösung"""
    import rasterio
    from rasterio.windows import from_bounds
    px = (x1 - x0) / W; r = max(.1, px / 2); g = 33
    gx, gz = np.meshgrid(np.linspace(x0 + px / 2, x1 - px / 2, g), np.linspace(z0 + px / 2, z1 - px / 2, g)); E, N = lv(gx, gz); E = np.asarray(E); N = np.asarray(N)
    E0, E1, N0, N1 = E.min() - 20, E.max() + 20, N.min() - 20, N.max() + 20
    nx, ny = int(np.ceil((E1 - E0) / r)), int(np.ceil((N1 - N0) / r)); A = np.zeros((ny, nx, 3), np.uint8)
    for e in range(int(E0 // 1000), int(E1 // 1000) + 1):
        for n in range(int(N0 // 1000), int(N1 // 1000) + 1):
            u = bild_url(e, n)
            if not u: continue
            a0, b0, a1, b1 = max(E0, e * 1000), max(N0, n * 1000), min(E1, e * 1000 + 1000), min(N1, n * 1000 + 1000)
            c0, r0 = int(round((a0 - E0) / r)), int(round((N1 - b1) / r)); w_, h_ = int(round((a1 - a0) / r)), int(round((b1 - b0) / r))
            if w_ < 1 or h_ < 1: continue
            with rasterio.open('/vsicurl/' + u) as ds:
                d = ds.read(indexes=[1, 2, 3], window=from_bounds(a0, b0, a1, b1, ds.transform), out_shape=(3, h_, w_), boundless=True, fill_value=0)
            d = np.transpose(d, (1, 2, 0))[:ny - r0, :nx - c0]; A[r0:r0 + d.shape[0], c0:c0 + d.shape[1]] = d
    mc = O.fein((E - E0) / r - .5, W).astype(np.float32); mr = O.fein((N1 - N) / r - .5, W).astype(np.float32)
    A = cv2.GaussianBlur(A, (0, 0), .6)                                                     # Vorfilter gegen Treppen beim Verkleinern
    return cv2.remap(A, mc, mr, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE), (A.sum(2) == 0).mean()


def kronen(fo, W, px):
    g = 1.0; n = int(round((fo['x1'] - fo['x0']) / g))
    HV = vegetation_raster(fo, n, g)
    if HV is None: return None
    HVk, mv = O.kronen_raster(HV, g)
    yy = ((np.arange(W) + .5) * px / g).astype(int).clip(0, n - 1)
    Mi = cv2.GaussianBlur(cv2.resize(mv.astype(np.float32), (W, W), interpolation=cv2.INTER_LINEAR), (0, 0), 1.0) > .5
    return np.where(Mi, HVk[yy][:, yy], 0).astype(np.float32)


def messen(fo, Hb, px, nfeld=6, g=.2):
    """Bildversatz in den dichtesten 300-m-Feldern in voller Auflösung messen (bei 1 m je Bildpunkt ist der Versatz
    von 1 bis 3 m zu wenig Bildpunkte): je Feld SWISSIMAGE in 20 cm und die Spieldächer, Kantenvergleich wie in den Gemeindekacheln."""
    n = int(round((fo['x1'] - fo['x0']) / ZELLE)); W = Hb.shape[0]; e = np.clip(cv2.Laplacian(Hb, cv2.CV_32F), -5, 5) != 0; F = []
    for i in range(n):
        for j in range(n):
            sl = (slice(int(j * ZELLE / px), int((j + 1) * ZELLE / px)), slice(int(i * ZELLE / px), int((i + 1) * ZELLE / px))); F.append((int(e[sl].sum()), i, j))
    K = {}
    for cnt, i, j in sorted(F, reverse=True)[:nfeld]:
        if cnt < 200: break
        c = dict(name=fo['name'], x0=fo['x0'] + i * ZELLE, z0=fo['z0'] + j * ZELLE); c['x1'] = c['x0'] + ZELLE; c['z1'] = c['z0'] + ZELLE; Wc = int(round(ZELLE / g))
        try:
            Ic, _ = luftbild(c['x0'], c['z0'], c['x1'], c['z1'], Wc); Hc = O.hoehe_gemeinde(c, Wc, g, baeume=False)
            v = O.schaetze_k(cv2.cvtColor(Ic, cv2.COLOR_RGB2GRAY).astype(np.float32), Hc, g, ZELLE).get('0_0')
        except Exception: v = None
        if v: K[f'{i}_{j}'] = v
    return K


def luecken(Out, I, i):
    """Ausserhalb der SWISSIMAGE-Abdeckung (Ausland an der Grenze) bleibt das Bild schwarz: dort das bisherige Ortsbild einsetzen, weicher Übergang."""
    m = (I.max(2) < 8).astype(np.uint8)
    alt = os.path.join(ROOT, 'z', i + '.jpg')
    if not m.any() or not os.path.exists(alt): return Out
    W = Out.shape[0]; A = cv2.GaussianBlur(np.asarray(Image.open(alt).convert('RGB').resize((W, W), Image.LANCZOS)), (0, 0), 2.5)   # dort grob aufgelöst: Blockkanten glätten
    w = cv2.GaussianBlur(cv2.dilate(m, np.ones((3, 3), np.uint8), iterations=3).astype(np.float32), (0, 0), 2.0)[..., None]
    return (Out * (1 - w) + A * w).clip(0, 255).astype(np.uint8)


def ort(p, alt=None):
    """alt: bestehender Eintrag in ortsbilder.json – dann wird der gemessene Versatz übernommen und nur das Bild neu gerechnet."""
    t = time.time(); x0, z0, x1, z1 = p['img']; fo = dict(name=p['id'], x0=x0, z0=z0, x1=x1, z1=z1); W = breite(p); px = (x1 - x0) / W
    I, leer = luftbild(x0, z0, x1, z1, W)
    Hb = O.hoehe_gemeinde(fo, W, px, baeume=False)
    if alt:
        a = alt['stat']; mx, mz = a['k']; einig = a['einig']; gut = [None] * a['felder_sicher']; K = [None] * a['felder']
    else:
        K = messen(fo, Hb, px) if Hb.any() else {}
        gut = [v for v in K.values() if O.verlaesslich_k(v)]; mx = mz = 0.0; einig = False
    if not alt and len(gut) >= 3:                                                                        # nur übereinstimmende Messungen: ein Versatz für den ganzen Ort
        ax, az = np.array([v['kx'] for v in gut]), np.array([v['kz'] for v in gut]); mx, mz = float(np.median(ax)), float(np.median(az))
        einig = np.median(np.abs(ax - mx)) <= .07 and np.median(np.abs(az - mz)) <= .07
        if not einig: mx = mz = 0.0
    n = int(round((x1 - x0) / ZELLE)); k = {f'{i}_{j}': [round(mx, 3), round(mz, 3)] for i in range(n) for j in range(n)}
    ng = dict(zelle=ZELLE, k=k)
    Hv = kronen(fo, W, px)
    Hi = Hb if Hv is None else np.where(Hb > 0, Hb, Hv).astype(np.float32)
    Out, st = O.rechne(I, Hi, ng, px)
    Out = luecken(Out, I, p['id'])
    aus = f"z/{p['id']}_o.jpg"; Image.fromarray(Out).save(os.path.join(ROOT, aus), quality=85, optimize=True)
    st.update(felder_sicher=len(gut), felder=len(K), einig=bool(einig), k=[round(mx, 3), round(mz, 3)], leer=round(float(leer), 4), s=int(time.time() - t))
    return p['id'], dict(datei=aus, px=W, k=ng, wald=1, quelle='SWISSIMAGE 10 cm (neuestes Jahr, © swisstopo), Orthofoto (pipeline/ortsbilder.py)', stat=st)


def main():
    arg = sys.argv[1:]; pz = 3; neu = '--neu' in arg                                       # --neu: alle Orte mit Bildversatz neu rechnen (gemessenen Versatz übernehmen)
    if neu: arg.remove('--neu')
    if '--prozesse' in arg: i = arg.index('--prozesse'); pz = int(arg[i + 1]); del arg[i:i + 2]
    P = json.load(open(os.path.join(ROOT, 'w', 'places.json'))); P = [p for p in P if not arg or p['id'] in arg]
    D = json.load(open(OJ)) if os.path.exists(OJ) else {}
    todo = [p for p in P if arg or p['id'] not in D or D[p['id']]['px'] != breite(p)]   # neu oder in zu kleiner Breite gerechnet
    if neu: todo = [p for p in P if p['id'] in D and D[p['id']]['stat']['k'] != [0.0, 0.0] and D[p['id']].get('wald') != 1]
    print('Orte', len(todo), flush=True)
    from concurrent.futures import ProcessPoolExecutor, as_completed
    import multiprocessing as mp
    with ProcessPoolExecutor(pz, mp_context=mp.get_context('spawn'), max_tasks_per_child=1) as ex:
        fs = {ex.submit(ort, p, None if arg else D.get(p['id'])): p['id'] for p in todo}
        for f in as_completed(fs):
            try: i, e = f.result()
            except Exception as err: print(fs[f], 'Fehler', err, flush=True); continue
            D[i] = e; json.dump(dict(sorted(D.items())), open(OJ, 'w'), ensure_ascii=False, indent=1); print(i, e['stat'], flush=True)


if __name__ == '__main__':
    main()
