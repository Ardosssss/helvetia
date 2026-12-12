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
DOM = 'https://data.geo.admin.ch/api/stac/v0.9/collections/ch.swisstopo.swisssurface3d-raster/items'
_copc = {}; _dom = {}
MESS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ortsbilder_messung'); os.makedirs(MESS, exist_ok=True)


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


def dom_url(e, n):
    """neuestes swissSURFACE3D-Raster-Item (Oberflächenmodell 0,5 m, COG) der km-Kachel"""
    if (e, n) not in _dom:
        import requests
        lo, la = T4.transform(e * 1000 + 500, n * 1000 + 500); best = None
        try: r = requests.get(DOM, params={'bbox': f'{lo},{la},{lo},{la}', 'limit': 50}, timeout=60).json()
        except Exception: r = {}
        for it in r.get('features', []):
            if not it['id'].endswith(f'_{e}-{n}'): continue
            for a in it['assets'].values():
                if a['href'].endswith('_0.5_2056_5728.tif') and (best is None or it['id'] > best[0]): best = (it['id'], a['href'])
        _dom[(e, n)] = best[1] if best else None
    return _dom[(e, n)]


def vegetation_dom(fo, n, g, Hb):
    """Ersatz, wo swissSURFACE3D noch nicht als COPC vorliegt: Oberflächenmodell (swissSURFACE3D Raster, 1 m gemittelt)
    minus Geländemodell (swissALTI3D) = Höhe über Boden; Gebäude (Spieldächer, 2 m Rand) ausgenommen. Was übrig bleibt und
    über 3 m hoch ist, sind fast nur Bäume und Wald; es steht im Luftbild um k·h versetzt wie die Kronen."""
    import rasterio
    from rasterio.windows import from_bounds
    from rasterio.enums import Resampling
    from scipy import ndimage
    x0, z0, x1, z1 = fo['x0'], fo['z0'], fo['x1'], fo['z1']
    Es, Ns = lv(np.array([x0, x1, x0, x1]), np.array([z0, z0, z1, z1])); E0, E1, N0, N1 = np.floor(Es.min()) - 5, np.ceil(Es.max()) + 5, np.floor(Ns.min()) - 5, np.ceil(Ns.max()) + 5
    nx, ny = int(E1 - E0), int(N1 - N0); S = np.full((ny, nx), np.nan, np.float32); T = np.full((ny, nx), np.nan, np.float32); ok = False
    for e in range(int(E0 // 1000), int((E1 - 1e-6) // 1000) + 1):
        for nn in range(int(N0 // 1000), int((N1 - 1e-6) // 1000) + 1):
            a0, b0, a1, b1 = max(E0, e * 1000), max(N0, nn * 1000), min(E1, e * 1000 + 1000), min(N1, nn * 1000 + 1000)
            c0, r0, w_, h_ = int(a0 - E0), int(N1 - b1), int(a1 - a0), int(b1 - b0)
            if w_ < 1 or h_ < 1: continue
            for u, A, rs in ((dom_url(e, nn), S, Resampling.average), (O.alti_url(e, nn), T, Resampling.bilinear)):
                if not u: continue
                try:
                    with rasterio.open('/vsicurl/' + u) as ds:
                        d = ds.read(1, window=from_bounds(a0, b0, a1, b1, ds.transform), out_shape=(h_, w_), resampling=rs, boundless=True, fill_value=np.nan).astype(np.float32)
                except Exception: continue
                d[d < -1000] = np.nan; A[r0:r0 + h_, c0:c0 + w_] = d; ok = ok or A is S
    if not ok or np.isnan(T).all(): return None
    for A in (S, T):
        m = np.isnan(A)
        if m.all(): return None
        if m.any(): A[...] = A[tuple(ndimage.distance_transform_edt(m, return_distances=False, return_indices=True))]
    ndom = S - T; del S, T
    t = (np.arange(n) + .5) * g; gx, gz = np.meshgrid(x0 + t, z0 + t)                    # Spielraster (Zeilen nach Süden)
    E, N = lv(gx.ravel(), gz.ravel()); del gx, gz
    HV = ndimage.map_coordinates(ndom, [N1 - np.asarray(N) - .5, np.asarray(E) - E0 - .5], order=1, mode='nearest').reshape(n, n).astype(np.float32); del E, N, ndom
    W = Hb.shape[0]; geb = cv2.resize((Hb > 0).astype(np.uint8), (n, n), interpolation=cv2.INTER_NEAREST) > 0
    geb = ndimage.binary_dilation(geb, iterations=max(1, int(round(2.0 / g))))
    return np.where(geb | (HV < 1.0), -1, HV).astype(np.float32)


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


def kronen(fo, W, px, Hb):
    """Kronenhöhe je Bildpixel und Quelle: Punktwolke (COPC, neuestes Jahr), sonst Oberflächenmodell minus Gelände"""
    g = 1.0; n = int(round((fo['x1'] - fo['x0']) / g))
    HV = vegetation_raster(fo, n, g); q = 'copc'
    if HV is None: HV = vegetation_dom(fo, n, g, Hb); q = 'dom'
    if HV is None: return None, None
    HVk, mv = O.kronen_raster(HV, g)
    yy = ((np.arange(W) + .5) * px / g).astype(int).clip(0, n - 1)
    Mi = cv2.GaussianBlur(cv2.resize(mv.astype(np.float32), (W, W), interpolation=cv2.INTER_LINEAR), (0, 0), 1.0) > .5
    return np.where(Mi, HVk[yy][:, yy], 0).astype(np.float32), q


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


DOP_BW = 'https://owsproxy.lgl-bw.de/owsproxy/ows/WMS_LGL-BW_ATKIS_DOP_20_C'
def dop_bw(x0, z0, x1, z1, W):
    """Digitale Orthophotos 20 cm Baden-Württemberg (LGL, offene Daten, Datenlizenz Deutschland – Namensnennung 2.0, dl-de/by-2-0),
    grenzscharf an der Landesgrenze. WMS 1.1.1 in EPSG:4326: das Spielraster ist in Länge/Breite linear, Zeilen nach Süden wie im Bild.
    In Kacheln bis 2400 px (grössere Anfragen liefert der Dienst leer), in 0,5 m geholt und auf W×W verkleinert. RGBA, Alpha 0 ausserhalb BW.
    Zwischenspeicher data/dop_bw/."""
    lon0, lon1 = 8.225 + x0 / 76300, 8.225 + x1 / 76300; latN, latS = 46.81 - z0 / 111200, 46.81 - z1 / 111200
    if lon1 < 7.5 or lon0 > 10.5 or latN < 47.5 or latS > 49.8: return None                 # nicht in Baden-Württemberg
    import requests, io
    ca = os.path.join(ROOT, 'data', 'dop_bw', f'{x0}_{z0}_{x1}_{z1}_{W}.png'); os.makedirs(os.path.dirname(ca), exist_ok=True)
    if os.path.exists(ca): return np.asarray(Image.open(ca).convert('RGBA'))
    n = max(1, int(np.ceil(2 * W / 2400))); k = int(np.ceil(2 * W / n)); A = np.zeros((n * k, n * k, 4), np.uint8)
    for i in range(n):
        for j in range(n):
            bb = f'{lon0 + (lon1 - lon0) * i / n:.8f},{latN - (latN - latS) * (j + 1) / n:.8f},{lon0 + (lon1 - lon0) * (i + 1) / n:.8f},{latN - (latN - latS) * j / n:.8f}'
            r = requests.get(DOP_BW, params=dict(SERVICE='WMS', VERSION='1.1.1', REQUEST='GetMap', LAYERS='IMAGES_DOP_20_RGB', STYLES='', SRS='EPSG:4326', BBOX=bb, WIDTH=k, HEIGHT=k, FORMAT='image/png', TRANSPARENT='TRUE'), timeout=300)
            r.raise_for_status(); A[j * k:(j + 1) * k, i * k:(i + 1) * k] = np.asarray(Image.open(io.BytesIO(r.content)).convert('RGBA'))
    D = np.asarray(Image.fromarray(A).resize((W, W), Image.LANCZOS)); Image.fromarray(D).save(ca); return D


def angleichen(Q, Z, m):
    """Farben von Q an Z angleichen (je Kanal Quantile 1..99 % auf der gemeinsamen Fläche m, stückweise linear)"""
    if m.sum() < 5000: return Q
    out = np.empty_like(Q, dtype=np.float32); p = np.linspace(1, 99, 50)
    for c in range(3):
        qa = np.percentile(Q[..., c][m], p); qz = np.percentile(Z[..., c][m], p); qa = np.maximum.accumulate(qa + np.arange(50) * 1e-3)
        out[..., c] = np.interp(Q[..., c].astype(np.float32), qa, qz)
    return out.clip(0, 255)


def luecken(Out, I, i, fo=None):
    """Ausserhalb der SWISSIMAGE-Abdeckung (Ausland an der Grenze) bleibt das Bild schwarz. Dort zuerst die Orthophotos des Nachbarlands
    (Baden-Württemberg: DOP20 des LGL, Farben auf der Überlappung an SWISSIMAGE angeglichen), sonst das bisherige Ortsbild; weicher Übergang."""
    m = (I.max(2) < 8).astype(np.uint8)
    if not m.any(): return Out
    W = Out.shape[0]; F = np.zeros((W, W, 3), np.float32); hat = np.zeros((W, W), bool)
    D = dop_bw(fo['x0'], fo['z0'], fo['x1'], fo['z1'], W) if fo else None
    if D is not None:
        da = D[..., 3] > 200; ov = da & (m == 0) & (cv2.erode(da.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0)   # gemeinsame Fläche, Rand weg
        F[da] = angleichen(D[..., :3].astype(np.float32), Out.astype(np.float32), ov)[da]; hat |= da
    alt = os.path.join(ROOT, 'z', i + '.jpg')
    if (~hat & (m > 0)).any() and os.path.exists(alt):
        A = cv2.GaussianBlur(np.asarray(Image.open(alt).convert('RGB').resize((W, W), Image.LANCZOS)), (0, 0), 2.5).astype(np.float32)   # dort grob aufgelöst: Blockkanten glätten
        F[~hat] = A[~hat]; hat[:] = True
    if not hat.any(): return Out
    w = cv2.GaussianBlur(cv2.dilate(m, np.ones((3, 3), np.uint8), iterations=3).astype(np.float32), (0, 0), 2.0)[..., None]
    return (Out * (1 - w) + F * w).clip(0, 255).astype(np.uint8)


def feld_k(L, H, px, n):
    """Bildversatz je 300-m-Feld, gemessen im Ortsbild selbst (Kanten von Dächern und Baumkronen gegen das Luftbild).
    SWISSIMAGE ist ein Mosaik aus Ost-West-Flugstreifen: quer zum Streifen (Nord-Süd) springt der Versatz von Streifen zu
    Streifen (Sägezahn, in Emmen von −0,12 bis +0,15), längs des Streifens bleibt er fast gleich. Geprüft an 12 Orten
    (jedes sichere Feld weggelassen und vorhergesagt, 168 Felder): sichere Felder derselben Zeile bis 3 Felder weit treffen
    im Median auf 0,027 (90 %: 0,05), ein Versatz für den ganzen Ort nur auf 0,06 (90 %: 0,16), keine Korrektur 0,07 (0,19);
    Nachbarn quer zur Zeile (3×3) 0,065. Mittelsichere Messungen (z ≥ 2,5) weichen von der Zeilenvorhersage im Median 0,04 ab.
    Reihenfolge je Feld: sicher (Ausreisser gegen die Zeile verworfen) – sichere Felder der Zeile – mittelsicher – mittelsichere
    Felder der Zeile – 0 (lieber unkorrigiert als in die falsche Richtung).
    Gemessen wird nur an den Dachkanten (H = Spieldächer): mit Baumkronen rasten 16 von 168 sicheren Feldern bei −0,30 bis −0,34
    ein (Schattenkanten der Bäume, Orte AL, AR, TH), mit Dächern allein 1 von 106 über 0,2. Werte über 0,22 gelten als unplausibel
    (gemessene Spanne in Emmen, Bern, Luzern, Zürich: −0,14 bis +0,19). Angewendet wird der Versatz auf Dächer und Bäume."""
    K = O.schaetze_k(L, H, px, ZELLE); k = {}; quelle = dict(sicher=0, zeile=0, mittel=0, zeile_mittel=0, null=0, ausreisser=0)
    KM = .22
    def plausibel(v): return abs(v['kx']) <= KM and abs(v['kz']) <= KM
    def mittel(v): return v and v['kanten'] >= 1000 and v['z'] >= 2.5 and plausibel(v)
    def ij(key): return tuple(map(int, key.split('_')))
    S = {ij(key): np.array([v['kx'], v['kz']]) for key, v in K.items() if O.verlaesslich_k(v) and plausibel(v)}
    for c in list(S):                                                                    # Ausreisser: weicht um mehr als 0,1 von übereinstimmenden Nachbarn der Zeile ab
        nb = np.array([w for (a, b), w in S.items() if b == c[1] and a != c[0] and abs(a - c[0]) <= 3])
        if len(nb) >= 2 and (nb.max(0) - nb.min(0)).max() <= .06 and np.abs(S[c] - np.median(nb, 0)).max() > .1: S.pop(c); quelle['ausreisser'] += 1
    M = {ij(key): np.array([v['kx'], v['kz']]) for key, v in K.items() if ij(key) not in S and mittel(v)}
    def zeile(D, i, j):
        nb = [(abs(a - i), w) for (a, b), w in D.items() if b == j and a != i and abs(a - i) <= 3]
        if not nb: return None
        w = np.array([1.0 / d for d, _ in nb]); return (w[:, None] * np.array([v for _, v in nb])).sum(0) / w.sum()
    for i in range(n):
        for j in range(n):
            if (i, j) in S: v, q = S[(i, j)], 'sicher'
            elif (v := zeile(S, i, j)) is not None: q = 'zeile'
            elif (i, j) in M: v, q = M[(i, j)], 'mittel'
            elif (v := zeile(M, i, j)) is not None: q = 'zeile_mittel'
            else: v, q = np.zeros(2), 'null'
            k[f'{i}_{j}'] = [round(float(v[0]), 3), round(float(v[1]), 3)]; quelle[q] += 1
    return k, quelle, K


def ort(p, alt=None):
    """Ortsbild als Orthofoto; der Bildversatz wird je 300-m-Feld im Bild selbst gemessen (feld_k). alt wird nicht mehr gebraucht."""
    t = time.time(); x0, z0, x1, z1 = p['img']; fo = dict(name=p['id'], x0=x0, z0=z0, x1=x1, z1=z1); W = breite(p); px = (x1 - x0) / W
    I, leer = luftbild(x0, z0, x1, z1, W)
    Hb = O.hoehe_gemeinde(fo, W, px, baeume=False)
    Hv, qv = kronen(fo, W, px, Hb)
    Hi = Hb if Hv is None else np.where(Hb > 0, Hb, Hv).astype(np.float32)
    n = int(round((x1 - x0) / ZELLE))
    k, qk, K = feld_k(cv2.cvtColor(I, cv2.COLOR_RGB2GRAY).astype(np.float32), Hb, px, n)
    json.dump(K, open(os.path.join(MESS, p['id'] + '.json'), 'w'))                         # Messung je Feld (kx, kz, z, kanten) zur Nachprüfung
    ng = dict(zelle=ZELLE, k=k)
    Out, st = O.rechne(I, Hi, ng, px)
    Out = luecken(Out, I, p['id'], fo)
    aus = f"z/{p['id']}_o.jpg"; Image.fromarray(Out).save(os.path.join(ROOT, aus), quality=85, optimize=True)
    ka = np.array(list(k.values()))
    st.update(felder=n * n, **{'felder_' + q: c for q, c in qk.items()},
              k_median=[round(float(np.median(ka[:, 0])), 3), round(float(np.median(ka[:, 1])), 3)], kz_spanne=round(float(ka[:, 1].max() - ka[:, 1].min()), 3), leer=round(float(leer), 4), s=int(time.time() - t))
    return p['id'], dict(datei=aus, px=W, k=ng, kfeld=1, baeume=qv, quelle='SWISSIMAGE 10 cm (neuestes Jahr, © swisstopo), Orthofoto (pipeline/ortsbilder.py)', stat=st)


def main():
    arg = sys.argv[1:]; pz = 3; neu = '--neu' in arg                                       # --neu: alle Orte mit Bildversatz neu rechnen (gemessenen Versatz übernehmen)
    if neu: arg.remove('--neu')
    if '--prozesse' in arg: i = arg.index('--prozesse'); pz = int(arg[i + 1]); del arg[i:i + 2]
    P = json.load(open(os.path.join(ROOT, 'w', 'places.json'))); P = [p for p in P if not arg or p['id'] in arg]
    D = json.load(open(OJ)) if os.path.exists(OJ) else {}
    todo = [p for p in P if arg or p['id'] not in D or D[p['id']]['px'] != breite(p)]   # neu oder in zu kleiner Breite gerechnet
    if neu: todo = [p for p in P if not D.get(p['id'], {}).get('kfeld')]                 # noch ohne Versatz je Feld gerechnet
    print('Orte', len(todo), flush=True)
    from concurrent.futures import ProcessPoolExecutor, as_completed
    import multiprocessing as mp
    with ProcessPoolExecutor(pz, mp_context=mp.get_context('spawn'), max_tasks_per_child=1) as ex:
        fs = {ex.submit(ort, p): p['id'] for p in todo}
        for f in as_completed(fs):
            try: i, e = f.result()
            except Exception as err: print(fs[f], 'Fehler', err, flush=True); continue
            D[i] = e; json.dump(dict(sorted(D.items())), open(OJ, 'w'), ensure_ascii=False, indent=1); print(i, e['stat'], flush=True)


if __name__ == '__main__':
    main()
