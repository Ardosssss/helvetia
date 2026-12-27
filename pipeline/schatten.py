#!/usr/bin/env python3
"""Schlagschatten im Luftbild aufhellen: Maske und Aufhellung je Fokusbild.

SWISSIMAGE ist ein Foto mit Sonne: Gebäude und Bäume werfen darin Schatten auf den Boden. Das Spiel zeichnet
eigene Schatten nach der Spielzeit; die eingebrannten liegen zusätzlich als dunkle Flecken auf dem Boden
(z. B. der fast schwarze Parkstreifen westlich vom Hotel Hirschen, Morgensonne der Befliegung).

Verfahren je Fokusbild (Orthofoto z/f_<name>_o.jpg, 420 m):
  1. Höhe über Boden je Rasterzelle (2048 je Bildseite, 0,21 m) aus swissSURFACE3D 2026: höchster Punkt der
     Klassen Gebäude (6) und Vegetation (3 bis 5) über dem Boden aus Klasse 2 (orthofoto.gelaende).
  2. Sonnenstand der Befliegung: Suche über Azimut und Höhenwinkel. Bodenzellen, die das Höhenmodell
     beschattet, sollen im Bild dunkel sein (grösste Korrelation zwischen Schatten und Dunkelheit), erst grob
     (0,8 m, 10° und 5°), dann fein (0,4 m, 2° und 1°).
  3. Maske: Bodenzellen im Schatten des Höhenmodells (Empfängerhöhe nur aus Gebäuden, Vegetation wirft Schatten). Kronen und
     Hecken (Vegetation über 1 m, mit 1 m Rand) zählen nicht als Boden, wo das Bild grün ist oder die Vegetation dicht steht (Wald):
     sie sind im Bild selbst dunkel und wurden sonst als graue Flecken neben den 3D-Bäumen mit aufgehellt. Bäume der jüngeren
     Punktwolke über grauem Boden im Bild (damals fehlend oder kleiner) zählen weiter als Boden.
     Gewicht je Pixel nach Dunkelheit: im Kern (0,6 m innerhalb der Kante) voll unter der Schwelle zwischen Schatten-
     und Lichthelligkeit, auslaufend bis zur Lichthelligkeit; im Saum (0,6 m beidseits der Kante, die Kante im Bild ist
     schärfer und liegt etwas anders) nur, wo das Bild tatsächlich dunkel ist. Flecken unter 1 m² fallen weg.
     Gemeindekacheln (20 cm, Kante unschärfer): Saum 1,2 m, Schwellen eine Stufe heller (sonst bleibt ein dunkler Umriss).
  4. Aufhellung je Farbkanal (linear): Verhältnis hell zu dunkel beidseits der Schattenkante, Median über
     8-m-Felder (Bänder 0,2 bis 0,8 m von der Kante, Gemeindekacheln 0,6 bis 2 m, sonst misst das Paar den Halbschatten).
     Schatten sind nur vom Himmel beleuchtet und darum bläulich; Blau wird weniger angehoben. Höchstens 8: darüber werden alle drei
     Kanäle im gleichen Verhältnis gekürzt (je Kanal gekappt blieb der aufgehellte Schatten bläulich); der Messwert steht unter «gemessen».
     Zusätzlich je Feld von 6,6 m (karte()): Aufhellung je Kanal und Helligkeit von Licht und Schatten aus den Kantenpaaren dort, leere Felder
     aus den Nachbarn. Das Spiel nimmt Schwellen, Aufhellung und Obergrenze aus dieser Karte: Wiese, Asphalt und Kies im selben Bild werden je
     bis zum Licht daneben angehoben (mit einer Zahl je Bild blieb das Innere grösser Schatten zu dunkel und der Halbschatten als dunkle Linie).
     Das Gewicht wird so begrenzt, dass nichts heller wird als das Licht daneben (Feld).
  5. Traufe: Pixel, die in der Punktwolke Gebäude sind, aber ausserhalb der Spielwände (gemessene Grundrisse) liegen, holen ihre Farbe vom
     über die Dachkante gespiegelten Boden (versatz()).
Ausgabe: ort/schatten/<name>.webp (verlustfrei, 2048 px, Gemeindekacheln 1024 px; Rot: Zone, Kern 255, Saum 128; Grün/Blau: Versatz in Pixeln + 128),
ort/schatten/<name>_k.webp (Karte 64 × 128: oben Aufhellung log/log 32 je Kanal, unten Licht- und Schattenhelligkeit log, 0,001 bis 1),
ort/schatten.json {bilder: {name: {gain, schwellen, karte, az, h, ...}}} (gain und schwellen: Werte des ganzen Bilds, zur Übersicht).
Das Spiel (withDetail in src/a_core.js) legt das Fokusbild über die 800-m-Bodenkachel, rechnet das Gewicht je Pixel (gewicht() hier)
und multipliziert mit mix(1, Aufhellung der Karte, Gewicht); die Farbe im Schatten kommt aus einer 8-fach geglätteten Bildstufe (das Farbrauschen
der JPEG-Kompression würde sonst mit aufgehellt), die Helligkeit aus dem Bild selbst.

  cd pipeline && python3 schatten.py [name ...]        ohne Namen: alle Fokusbilder (nicht die Gemeindekacheln); --gemeinde: alle Gemeindekacheln mit Orthofoto
  SCHATTEN_JSON=<datei>: Ergebnisse dorthin statt nach ort/schatten.json (für mehrere Läufe nebeneinander, danach zusammenführen)
"""
import os, sys, json, math, time
import numpy as np, cv2, requests
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kamine_lidar import game, punkte, CACHE
from orthofoto import gelaende
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
BILD = os.path.join(ROOT, 'data', 'beromuenster', 'z'); os.makedirs(BILD, exist_ok=True)
AUS = os.path.join(ROOT, 'ort', 'schatten'); os.makedirs(AUS, exist_ok=True)
KR = float(os.environ.get('KRONENRAND', 1.0))   # Rand um Vegetation über 1 m, der nicht als Boden zählt (m)
DATA_URL = 'https://pub-fb46c74520864c0ab68934bf502da03f.r2.dev/'
UA = {'User-Agent': 'helvetia-geodaten/1.0 (Spielprojekt; Fassadenfarben)'}
Image.MAX_IMAGE_PIXELS = None
N = 2048


def bild(fo):
    f = os.path.join(BILD, os.path.basename(fo['datei']))
    if not os.path.exists(f):
        r = requests.get(DATA_URL + fo['datei'], headers=UA, timeout=120); r.raise_for_status(); open(f, 'wb').write(r.content)
    return np.asarray(Image.open(f).convert('RGB').resize((N, N), Image.BOX)).astype(np.float32)


def hoehe(fo):
    """Höhe über Boden je Zelle: alle Objekte (Gebäude und Vegetation, werfen Schatten) und nur Gebäude (kein Boden im Luftbild).
    Vegetation zählt nicht als Nicht-Boden: Die Punktwolke ist von 2026, das Luftbild von 2024 (vor dem Hotel Hirschen z. B. Kronen
    in der Punktwolke, die im Bild Boden sind); Kronen im Bild sind hell und werden über die Dunkelheit kaum angehoben."""
    E, Nn, z, c = punkte(fo['name'], fo); gx, gz = game(E, Nn); z = z.astype(np.float32); g = (fo['x1'] - fo['x0']) / N
    T, ix, iz = gelaende(gx, gz, z, c, fo, N, g)
    def raster(s):
        H = np.zeros((N, N), np.float32); np.maximum.at(H, (iz[s], ix[s]), np.maximum(z[s] - T[iz[s], ix[s]], 0))
        H[H < .8] = 0                                                                # Bodennahes (Gras, Randsteine) wirft keinen Schatten
        return ndimage.median_filter(ndimage.grey_closing(H, size=3), 3)            # Lücken zwischen den Punkten (rund 0,8 Punkte je Zelle)
    return raster((c == 6) | ((c >= 3) & (c <= 5))), raster(c == 6), g


def schatten(H, g, az, el, lmax=45., H0=None):
    """Zellen, deren Strahl zur Sonne (Azimut az, Höhe el; Bogenmass) ein höheres Objekt trifft; H0: Höhe der Empfänger (sonst H)"""
    n = H.shape[0]; sx, sz = math.sin(az), -math.cos(az); t = math.tan(el)        # Spiel: x nach Osten, z nach Süden (Zeile)
    L = min(lmax, float(H.max()) / t); P = int(math.ceil(L / g)) + 2; Hp = np.pad(H, P); S = np.zeros(H.shape, bool); H0 = H if H0 is None else H0
    for k in range(1, int(L / g) + 1):
        d = k * g; dx = int(round(d * sx / g)); dz = int(round(d * sz / g))
        S |= Hp[P + dz:P + dz + n, P + dx:P + dx + n] - H0 > d * t
    return S


def korrelation(S, Ld, boden):
    s = S[boden].astype(np.float32); l = Ld[boden]
    if s.mean() < .002: return -1
    return float(np.corrcoef(s, -l)[0, 1])


def sonne(H, Lum, g):
    def stufe(f, azs, els):
        Hs = H.reshape(N // f, f, N // f, f).max((1, 3)); Ls = Lum.reshape(N // f, f, N // f, f).mean((1, 3)); bo = Hs < .5
        R = [(korrelation(schatten(Hs, g * f, math.radians(a), math.radians(e)), Ls, bo), a, e) for a in azs for e in els]
        return max(R)
    r, a, e = stufe(4, range(0, 360, 10), range(15, 76, 5))
    r, a, e = stufe(2, range(a - 10, a + 11, 2), range(max(10, e - 5), min(80, e + 5) + 1))
    return a, e, r


def lin(v): v = v / 255.; return np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)


def maske(H, Hg, I, g, az, el, fein=True):
    Lum = I @ np.array([.3, .59, .11], np.float32)
    # Kronen und Hecken sind kein Boden: im Bild selbst dunkel, würden sonst mit aufgehellt. Einzelne Bäume nur, wo das Bild grün ist (Punktwolke
    # jünger als das Bild: Bäume, die damals fehlten oder kleiner waren, liegen über Boden, z. B. über dem Parkstreifen vor dem Hotel Hirschen),
    # dichte Vegetation (Wald, über 70 % in 6 m) immer (die Lücken zwischen den Kronen sind dunkle Krone, kein Boden)
    veg = (H >= 1.0) & (Hg < .5); Ib = cv2.blur(I, (3, 3)); gr = (2 * Ib[..., 1] - Ib[..., 0] - Ib[..., 2]) / np.maximum(Ib.sum(2), 1)
    dicht = ndimage.uniform_filter(veg.astype(np.float32), size=int(round(6 / g))) > .7
    boden = (Hg < .5) & ~ndimage.binary_dilation(veg & ((gr > .12) | dicht), iterations=max(1, int(round(KR / g))))
    J = lin(I); Y = J @ np.array([.2126, .7152, .0722], np.float32)
    S = schatten(H, g, math.radians(az), math.radians(el), H0=Hg) & boden
    it = max(1, int(round(.6 / g))); its = it if fein else 2 * it          # Saum: 20-cm-Bild 1,2 m beidseits (Kante im Bild weicher und weiter weg)
    kern = ndimage.binary_erosion(S, iterations=it)
    if kern.sum() < 100: return np.zeros(S.shape, np.float32), np.ones(3), [0, 0, 0, 0], dict(anteil=0)
    saum = ndimage.binary_dilation(S, iterations=its) & ~kern & boden
    nah = ndimage.binary_dilation(S, iterations=it * 4) & ~ndimage.binary_dilation(S, iterations=its) & boden
    l_s, l_h = float(np.median(Lum[kern])), float(np.median(Lum[nah])); thr = math.sqrt(max(l_s, 1) * l_h)
    # Gewicht je Pixel nach Dunkelheit: im Kern voll unter der Schwelle, auslaufend bis zur Helligkeit des Lichts daneben
    # (helles Material im Schatten oder falsch vorhergesagter Schatten); im Saum strenger (voll unter 1,2 · Schattenhelligkeit)
    sm = lambda a, b, v: np.clip((b - v) / (b - a), 0, 1)
    w = np.where(kern, sm(thr, l_h, Lum), np.where(saum, sm(min(l_s * 1.2, thr - 1), thr, Lum), 0)).astype(np.float32)
    Mb = w > .5; Mb = ndimage.binary_opening(Mb, iterations=1); lab, nl = ndimage.label(Mb)
    if nl: gr = ndimage.sum(Mb, lab, range(1, nl + 1)); Mb &= np.r_[False, gr * g * g >= 1.0][lab]
    w *= ndimage.binary_dilation(Mb, iterations=2)                                   # Flecken unter 1 m² weg
    # Aufhellung: Paare hell/dunkel beidseits der Kante, je 8-m-Feld
    # (20-cm-Bild: Kante unschärfer, Bänder weiter weg von der Kante, sonst misst das Paar den Halbschatten)
    i0, i1 = (1, 4) if fein else (3, 10)
    aus = ndimage.binary_dilation(Mb, iterations=i1) & ~ndimage.binary_dilation(Mb, iterations=i0) & boden
    ein = ndimage.binary_erosion(Mb, iterations=i0) & ~ndimage.binary_erosion(Mb, iterations=i1)
    B = int(round(8 / g)); Q = []
    for y in range(0, N, B):
        for x in range(0, N, B):
            a, e = aus[y:y + B, x:x + B], ein[y:y + B, x:x + B]
            if a.sum() < 30 or e.sum() < 30: continue
            Q.append(J[y:y + B, x:x + B][a].mean(0) / np.maximum(J[y:y + B, x:x + B][e].mean(0), 1e-4))
    q = np.median(np.array(Q), 0) if Q else np.ones(3)                               # über 8 alle Kanäle gleich kürzen: der Farbton bleibt
    gain = np.clip(q * min(1.0, 8.0 / max(float(q.max()), 1e-3)), 1.0, 8.0)         # (je Kanal gekappt wurde der aufgehellte Schatten bläulich)
    # Ausgabe: nur die Zone (Kern 1, Saum 0,5) und die Schwellen als lineare Leuchtdichte. Das Gewicht nach Dunkelheit rechnet das Spiel
    # je Pixel aus dem Bild selbst (wie oben, dazu: nicht heller als 95 % des Lichts daneben); so bleibt die Maske glatt und klein.
    Yk, Yn = Y[kern], Y[nah]; y_s, y_h = float(np.median(Yk)), float(np.median(Yn)); y_thr = math.sqrt(max(y_s, 1e-4) * y_h)
    Z = np.where(kern, 1., np.where(saum, .5, 0.)).astype(np.float32) * ndimage.binary_dilation(Mb, iterations=its + 2)   # ohne bestätigten Schatten keine Zone
    sY = [round(min(y_s * 1.2, y_thr * .95), 5), round(y_thr, 5), round(y_h, 5), round(float(np.percentile(Yn, 95)), 5)]
    if not fein: sY[:2] = [round(y_thr, 5), round(math.sqrt(y_thr * y_h), 5)]   # 20-cm-Bild: breiter Halbschatten, Schwellen eine Stufe heller (sonst bleibt ein dunkler Umriss)
    K = karte(J, Y, aus, ein, q, y_s, y_h)
    return Z, gain, sY, K, dict(l_schatten=round(l_s, 1), l_hell=round(l_h, 1), schwelle=round(thr, 1), felder=len(Q), gemessen=[round(float(v), 2) for v in q], anteil=round(float(Mb.mean()), 4))


KF = 64                                                                             # Karte: 64 × 64 Felder je Bild (6,6 m)
KG, KY = math.log(32), math.log(1000)                                               # Aufhellung log bis 32, Leuchtdichte log 0,001 bis 1


def karte(J, Y, aus, ein, q, y_s, y_h):
    """Aufhellung und Helligkeit je Feld statt einer Zahl je Bild: Wiese, Asphalt und Kies liegen im selben Bild verschieden hell, und der Schatten
    braucht je nach Ort eine andere Anhebung bis zum Licht daneben. Je Feld mit Kantenpaaren: Licht (Band aussen) durch Schatten (Band innen) je
    Farbkanal, mittlere Leuchtdichte beider Bänder, je nur die hellere Hälfte der Lichtseite und die dunklere der Schattenseite (am Rand liegt bei
    20 cm noch Halbschatten: Licht sonst z. B. 0,16 statt 0,30, das Innere blieb zu dunkel). Eine Trennung nach Belag (warm: Wiese, Erde; neutral:
    Asphalt, Beton) machte Asphalt neben Wiese neutral, färbte aber Höfe und Gärten im tiefen Schatten lila (dort ist Wiese fast so blau wie
    Asphalt); darum nicht übernommen. Leere Felder aus den Nachbarn (Gauss 1,5 Felder, gewichtet nach Pixelzahl), weit weg von
    jeder Messung die Werte des ganzen Bilds. Ausgabe 64 × 128 (oben Aufhellung, unten Licht- und Schattenhelligkeit) als Bytes."""
    B = N // KF; lg = np.zeros((KF, KF, 3), np.float32); lh = np.zeros((KF, KF), np.float32); ls = lh.copy(); W = lh.copy()
    for fy in range(KF):
        for fx in range(KF):
            sl = np.s_[fy * B:(fy + 1) * B, fx * B:(fx + 1) * B]; a, e = aus[sl], ein[sl]
            if a.sum() < 20 or e.sum() < 20: continue
            Yf = Y[sl]; a = a & (Yf >= np.median(Yf[a])); e = e & (Yf <= np.median(Yf[e]))   # hellere Hälfte Licht, dunklere Schatten (Halbschatten am Rand)
            ja, je = J[sl][a].mean(0), J[sl][e].mean(0); lg[fy, fx] = np.log(np.clip(ja / np.maximum(je, 1e-4), 1, 32))
            lh[fy, fx] = math.log(max(float(Y[sl][a].mean()), 1e-3)); ls[fy, fx] = math.log(max(float(Y[sl][e].mean()), 1e-3)); W[fy, fx] = math.sqrt(min(a.sum(), e.sum()))
    den = ndimage.gaussian_filter(W, 1.5); f = lambda v: ndimage.gaussian_filter(v * W, 1.5) / np.maximum(den, 1e-6)
    a = np.clip(den / .05, 0, 1); G0 = np.log(np.clip(q, 1, 32))
    lg = np.stack([f(lg[..., c]) * a + G0[c] * (1 - a) for c in range(3)], 2)
    lh = f(lh) * a + math.log(max(y_h, 1e-3)) * (1 - a); ls = f(ls) * a + math.log(max(y_s, 1e-3)) * (1 - a)
    lg = np.maximum(lg - np.maximum(lg.max(2, keepdims=True) - math.log(20), 0), 0)   # höchstens 20, alle Kanäle gleich gekürzt
    oben = lg / KG; unten = np.stack([(lh + KY) / KY, (ls + KY) / KY, np.zeros_like(lh)], 2)
    return (np.concatenate([oben, unten], 0).clip(0, 1) * 255 + .5).astype(np.uint8)


def gewicht(Z, I, K):
    """wie im Spiel (src/a_core.js, withDetail): Gewicht der Aufhellung je Pixel aus Zone, Karte und Bildhelligkeit (für die Vorschau)"""
    up = lambda v: cv2.resize(v.astype(np.float32), Z.shape[::-1], interpolation=cv2.INTER_LINEAR); k = K.astype(np.float32) / 255
    G = np.exp(np.stack([up(k[:KF, :, c]) for c in range(3)], 2) * KG); yh = np.exp((up(k[KF:, :, 0]) - 1) * KY); ys = np.exp((up(k[KF:, :, 1]) - 1) * KY)
    lum = np.array([.2126, .7152, .0722], np.float32); Y = lin(I) @ lum; t = np.clip(Z * 2 - 1, 0, 1); yt = np.sqrt(ys * yh)
    lo = yt + (np.sqrt(yt * yh) - yt) * t; hi = yh * (.9 + .1 * t)
    w = np.clip((hi - Y) / np.maximum(hi - lo, 1e-4), 0, 1) * np.clip(Z * 2, 0, 1)
    return np.minimum(w, np.clip((yh / np.maximum(Y, 1e-4) - 1) / np.maximum(G @ lum - 1, 1e-3), 0, 1))   # nicht heller als das Licht daneben


def weich(M):
    """Zonenrand der gespeicherten Maske weich (Gauss 1 Pixel, danach in Stufen zu 64): Die Zone endet sonst in Treppen zu 2 Pixeln (Gemeindekachel
    0,4 m), die neben Kronen und Hauskanten sichtbar werden, seit dort nicht mehr alles dunkel bleibt. Die Stufen halten die Datei klein (mit
    allen 256 Werten viermal so gross)"""
    M = M.copy(); M[..., 0] = (np.round(ndimage.gaussian_filter(M[..., 0].astype(np.float32), 1.0) / 64) * 64).clip(0, 255).astype(np.uint8); return M


def grundrisse(fo):
    """Wände der Spielhäuser (gemessene Grundrisse aus ort/beromuenster.json) als Raster wie das Bild"""
    d = json.load(open(os.path.join(ROOT, 'ort', 'beromuenster.json'))); g = (fo['x1'] - fo['x0']) / N; M = np.zeros((N, N), np.uint8)
    for k, L in d['haeuser'].items():
        ix, iz = map(int, k.split('_'))
        for h in L:
            if len(h) < 16 or not h[15]: continue
            for ring in h[15]:
                P = np.array(ring, float).reshape(-1, 3); x = (h[1] + P[:, 0]) / 10 + ix * 8000; z = (h[2] + P[:, 2]) / 10 + iz * 8000
                if x.max() < fo['x0'] or x.min() > fo['x1'] or z.max() < fo['z0'] or z.min() > fo['z1']: continue
                cv2.fillPoly(M, [np.stack([(x - fo['x0']) / g, (z - fo['z0']) / g], 1).round().astype(np.int32)], 1)
    return M.astype(bool)


def versatz(Hg, Z, g, fo, breit=3.0):
    """Traufe: Im Orthofoto liegt das Dach samt Vorsprung an der wahren Stelle, der Boden darunter ist nicht zu sehen. Im Spiel steht die
    Wand auf dem gemessenen Grundriss, davor lag ein Streifen Dach auf dem Boden. Pixel, die in der Punktwolke Gebäude sind, aber ausserhalb
    der Spielwände liegen (höchstens breit m davor), holen ihre Farbe vom über die Dachkante gespiegelten Boden (wie orthofoto.py für
    verdeckten Boden). Versatz in Bildpixeln (Spalte, Zeile), Zone vom Quellpixel."""
    geb = ndimage.binary_opening(Hg >= .5, iterations=1); W = grundrisse(fo)
    dw = ndimage.distance_transform_edt(~W) * g; r = geb & ~W & (dw <= breit)
    d, (iy, ix) = ndimage.distance_transform_edt(geb, return_indices=True); r &= d * g <= breit
    yy, xx = np.mgrid[:N, :N]; sy = np.clip(2 * iy - yy + np.sign(iy - yy), 0, N - 1); sx = np.clip(2 * ix - xx + np.sign(ix - xx), 0, N - 1)
    dx = np.where(r, sx - xx, 0).clip(-120, 120); dz = np.where(r, sy - yy, 0).clip(-120, 120)
    return dx, dz, np.where(r, Z[sy, sx], Z), float(r.mean())


def main():
    L = json.load(open(os.path.join(ROOT, 'ort', 'fokus.json'))); namen = [a for a in sys.argv[1:] if a != '--gemeinde']
    if '--gemeinde' in sys.argv: namen += [b['name'] for b in L['bilder'] if b.get('art') == 'gemeinde' and b.get('ortho')]
    namen = namen or [b['name'] for b in L['bilder'] if b.get('art') != 'gemeinde']
    jf = os.environ.get('SCHATTEN_JSON') or os.path.join(ROOT, 'ort', 'schatten.json'); J = json.load(open(jf)) if os.path.exists(jf) else {'v': 1, 'bilder': {}}
    J['quelle'] = ('Schattenmaske je Fokusbild (pipeline/schatten.py): Schatten des Höhenmodells aus swissSURFACE3D 2026 © swisstopo, '
                   'Sonnenstand der Befliegung aus dem Luftbild SWISSIMAGE © swisstopo geschätzt; Aufhellung je Farbkanal an den Schattenkanten gemessen')
    for fo in L['bilder']:
        if fo['name'] not in namen: continue
        t0 = time.time(); I = bild(fo); H, Hg, g = hoehe(fo); Lum = I @ np.array([.3, .59, .11], np.float32)
        az, el, r = sonne(H, Lum, g)
        Z, gain, sY, K, info = maske(H, Hg, I, g, az, el, fein=fo.get('art') != 'gemeinde')
        dx, dz, Z, info['traufe'] = versatz(Hg, Z, g, fo)
        M = np.stack([(Z * 255 + .5).astype(np.uint8), (128 + dx).astype(np.uint8), (128 + dz).astype(np.uint8)], 2)
        if fo.get('art') == 'gemeinde':                                                 # Gemeindekacheln (20 cm): Maske 1024 px, Zone als Maximum je 2 × 2, Versatz vom Punkt
            M = np.concatenate([M[..., :1].reshape(N // 2, 2, N // 2, 2).max((1, 3))[..., None], M[::2, ::2, 1:]], 2)
        M = weich(M)
        Image.fromarray(M).save(os.path.join(AUS, fo['name'] + '.webp'), lossless=True, method=6)   # Zone in drei Stufen (weich durch den Texturfilter), Versatz in Pixeln zu 2048
        if os.path.exists(os.path.join(AUS, fo['name'] + '.png')): os.remove(os.path.join(AUS, fo['name'] + '.png'))
        Image.fromarray(K).save(os.path.join(AUS, fo['name'] + '_k.webp'), lossless=True, method=6)   # Karte je Feld (karte())
        J['bilder'][fo['name']] = dict(gain=[round(float(v), 3) for v in gain], schwellen=sY, karte=1, az=az, h=el, korrelation=round(r, 3), **info)
        print(fo['name'], J['bilder'][fo['name']], f'{time.time() - t0:.0f} s', flush=True)
        json.dump(J, open(jf, 'w'), ensure_ascii=False, indent=1)
        if fo.get('art') == 'gemeinde' and not os.environ.get('BEHALTEN') and os.path.exists(os.path.join(CACHE, fo['name'] + '.npz')): os.remove(os.path.join(CACHE, fo['name'] + '.npz'))   # Punktwolke der Gemeindekachel nicht aufbewahren (je rund 25 MB)


if __name__ == '__main__':
    main()
