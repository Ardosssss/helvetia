"""Gegenstände im Fokusgebiet aus dem Luftbild SWISSIMAGE 10 cm (© swisstopo, offene Daten): geparkte Autos und Trampoline.
Lage, Richtung und Art kommen aus pipeline/fokus_geprueft.json (von Auge im 10-cm-Bild erfasst und je Objekt am Ausschnitt kontrolliert).
Hier gemessen: Autofarbe (Median der Dachfläche des Autos), Trampolin genau eingepasst (dunkle runde Matte: Mitte und Radius) und Farbe des Randpolsters.
Ergebnis: Feld «objekte» je Fokusbild in ort/fokus.json. Das Spiel (src/umgebung.js) zeigt die Autos als stehende Autos mit Kollision
und lässt im Fokusgebiet keine zufällig verteilten Parkautos mehr entstehen.
Aufruf (nach fokus.py): cd pipeline && python3 fokus_objekte.py chappelhof"""
import os, sys, json, math
import numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); name = sys.argv[1]
FP = os.path.join(ROOT, 'ort', 'fokus.json'); L = json.load(open(FP)); B = next(b for b in L['bilder'] if b['name'] == name)
G = json.load(open(os.path.join(ROOT, 'pipeline', 'fokus_geprueft.json')))[name]
Image.MAX_IMAGE_PIXELS = None
a = np.asarray(Image.open(os.path.join(ROOT, B.get('datei_roh', B['datei']))).convert('RGB')).astype(np.int16); N = a.shape[0]; PX = N / (B['x1'] - B['x0'])
def pix(x, z): return (x - B['x0']) * PX, (z - B['z0']) * PX                       # Bildpixel (Spalte, Zeile); oben = Norden = kleineres z
def hexf(c): return '#%02x%02x%02x' % tuple(int(v) for v in np.clip(c, 0, 255))
# Autos: Farbe = Median im inneren Teil (Dach, Motorhaube), Front/Heck zufällig aber fest
autos = []
for x, z, th, art in G['autos']:
    L_, W_ = (5.6, 2.1) if art == 'van' else (4.5, 1.85); c, s = math.cos(math.radians(th)), math.sin(math.radians(th)); px, py = pix(x, z); P = []
    for u in np.linspace(-L_ * .28, L_ * .28, 9):
        for v in np.linspace(-W_ * .25, W_ * .25, 5):
            i, j = int(py + (u * s + v * c) * PX), int(px + (u * c - v * s) * PX)
            if 0 <= i < N and 0 <= j < N: P.append(a[i, j])
    col = np.median(np.array(P), 0) if P else np.array([128, 128, 128])
    h = (int(abs(x) * 10) * 73 + int(abs(z) * 10) * 37) % 2
    a_ = math.pi / 2 - math.radians(th) + (math.pi if h else 0)                     # Spielrichtung: vorwärts = (sin a, cos a); Bild: Längsachse (cos th, sin th)
    autos.append([round(x, 2), round(z, 2), round(math.atan2(math.sin(a_), math.cos(a_)), 3), hexf(col), 'van' if art == 'van' else 'auto'])
# Trampoline: dunkle Matte in der Nähe der erfassten Mitte suchen (Abstandstransformation), Randpolster daneben messen
r_, g_, b_ = a[..., 0], a[..., 1], a[..., 2]; br = (r_ + g_ + b_) / 3; mx = np.maximum(np.maximum(r_, g_), b_); mn = np.minimum(np.minimum(r_, g_), b_)
dunkel = ((br < 95) & ((mx - mn) < 45)).astype(np.float32); tramp = []
bunt = ((mx - mn) > 35) & (b_ >= g_ - 10) & (b_ > r_ + 20)                       # blaues oder türkises Randpolster
rahmen_ganz = (bunt | ((br > 85) & ~((g_ > r_ + 6) & (g_ >= b_)))).astype(np.float32)   # Rahmen: blau/türkis oder hell und nicht grün
def scheibe(r0, r1):                                                            # Ringfilter (normiert) zwischen r0 und r1 Metern
    k = int(r1 * PX) + 1; yy, xx = np.mgrid[-k:k + 1, -k:k + 1]; d = np.hypot(yy, xx) / PX; m = ((d >= r0) & (d < r1)).astype(np.float32); return m / m.sum()
for t in G['trampoline']:
    x, z = t[:2]; px, py = pix(x, z); w = int(6.5 * PX); i0, j0 = max(0, int(py) - w), max(0, int(px) - w); sub = dunkel[i0:int(py) + w, j0:int(px) + w]
    yy, xx = np.mgrid[:sub.shape[0], :sub.shape[1]]; nah = np.hypot(yy + i0 - py, xx + j0 - px) < 1.5 * PX    # Mitte höchstens 1,5 m von der erfassten Stelle
    rahmen = rahmen_ganz[i0:int(py) + w, j0:int(px) + w]; best = (-9, 0, 0, 1.6)
    for R in np.arange(1.0, 2.45, .1):                                          # Kreissuche: innen dunkle Matte, am Rand heller oder blauer Rahmen, aussen kein Schatten
        s = ndimage.convolve(sub, scheibe(0, R * .85), mode='constant') + ndimage.convolve(rahmen, scheibe(R * .97, R * 1.12 + .12), mode='constant') \
            - .5 * ndimage.convolve(sub, scheibe(R * 1.3, R * 1.3 + .45), mode='constant')
        s[~nah] = -9; i, j = np.unravel_index(np.argmax(s), s.shape)
        if s[i, j] > best[0]: best = (s[i, j], i + i0, j + j0, R)
    sc, cy, cx, R = best
    if sc < .9: cy, cx, R = py, px, 1.6                                         # nicht sicher eingepasst: erfasste Mitte, mittlere Grösse
    if len(t) > 2: sc, cy, cx, R = 1.0, py, px, t[2]                            # Mitte und Radius von Auge (Einpassung zog zum Schatten)
    yy, xx = np.mgrid[-int(3 * PX):int(3 * PX) + 1, -int(3 * PX):int(3 * PX) + 1]; d = np.hypot(yy, xx) / PX
    ring = (d > R) & (d < R + .45); ii, jj = (yy + int(cy))[ring], (xx + int(cx))[ring]; ok = (ii >= 0) & (ii < N) & (jj >= 0) & (jj < N); ii, jj = ii[ok], jj[ok]
    bl = bunt[ii, jj]; pol = hexf(np.median(a[ii[bl], jj[bl]], 0)) if bl.mean() > .12 else ''   # Polsterfarbe gemessen; sonst grauer Rahmen (Spiel: genähert)
    tramp.append([round(B['x0'] + (cx + .5) / PX, 2), round(B['z0'] + (cy + .5) / PX, 2), round(R, 2), pol, round(float(sc), 2)])
spiel = [{'name': sp['name'], 'x': sp['geraete'][0][1], 'z': sp['geraete'][0][2], 'geraete': [[t, x, z, round(math.radians(w), 3)] for t, x, z, w in sp['geraete']]} for sp in G.get('spielplaetze', [])]   # von Auge gesehene Plätze ohne OSM-Eintrag
PO = G.get('pools', {}); pools_neu = []
for x, z, d in PO.get('neu', []):                                               # übersehene Pools: Farbe = Median im inneren Kreis
    px, py = pix(x, z); r = d / 2 * .6 * PX; yy, xx = np.mgrid[-int(r):int(r) + 1, -int(r):int(r) + 1]; m = np.hypot(yy, xx) <= r
    pools_neu.append({'q': 'luftbild10', 'x': x, 'z': z, 'l': d, 'b': d, 'a': 0, 'rund': True, 'p': None, 'f': hexf(np.median(a[(yy + int(py))[m], (xx + int(px))[m]], 0))})
B['objekte'] = {'autos': autos, 'trampoline': tramp, 'spielplaetze': spiel, 'pools': pools_neu, 'pools_rund': PO.get('rund', []), **({'bereich': G['bereich']} if 'bereich' in G else {}), 'quelle': 'Von Auge im Luftbild SWISSIMAGE 10 cm (2024, © swisstopo) erfasst und geprüft (pipeline/fokus_geprueft.json); Farben, Trampolin-Mitte und -Radius gemessen (pipeline/fokus_objekte.py). Automodell genähert.'}
json.dump(L, open(FP, 'w'), ensure_ascii=False, indent=1)
print(name, 'Autos', len(autos), '| Trampoline', len(tramp), '| Spielplätze', len(spiel), 'mit', sum(len(q['geraete']) for q in spiel), 'Geräten')
