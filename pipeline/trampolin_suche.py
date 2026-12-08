"""Trampoline im Luftbild SWISSIMAGE 10 cm (© swisstopo, offene Daten) suchen: Kandidaten für die Sichtprüfung.
Kreissuche auf 0,2 m: innen dunkle Matte (Radius 1,0-2,4 m), am Rand heller oder blauer/türkiser Rahmen, aussen kein grosser Schatten; nicht auf Häusern.
Ausgabe je Kachel: Kandidaten mit Lage (Spielkoordinaten), Radius, Wert und Polsterfarbe -> data/beromuenster/tramp10/{e}-{n}.json und ein Kontaktbogen.
Die Sichtprüfung trägt die bestätigten Nummern in pipeline/umgebung_geprueft.json («trampoline») ein; umgebung.py übernimmt nur diese."""
import numpy as np, math
from scipy import ndimage

def suche(a, PX, haus=None, min_rund=13, min_innen=.7, min_gruen=0.0):
    """a: RGB, PX: Pixel je Meter. Saatpunkte = Maxima der Abstandstransformation der dunklen Fläche. Je Saatpunkt 16 Strahlen: wo endet die dunkle Fläche?
    Eine Matte ist rund: in mindestens min_rund von 16 Richtungen endet sie beim gleichen Radius (± 0,3 m, 1,0-2,5 m); innen (bis 0,85 R) ist sie in jedem Achtel dunkel.
    Schatten und Gehölz enden ungleichmässig. Ergebnis: Liste (zeile, spalte, radius_m, rundheit, polsterfarbe oder '')."""
    a = a.astype(np.int16); r, g, b = a[..., 0], a[..., 1], a[..., 2]; br = (r + g + b) / 3; mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b)
    gruen = (g > r + 6) & (g >= b - 4)
    dunkel = ndimage.median_filter((br < 78) & ((g - r) <= 9) & ((b - r) >= -5) & ((mx - mn) < 32), size=3)   # Matte: schwarz bis blaugrau; grünliche Schatten auf Rasen und braune Flächen fallen weg
    bunt = ((mx - mn) > 35) & (b >= g - 10) & (b > r + 20)
    dt = ndimage.distance_transform_edt(ndimage.binary_opening(dunkel, iterations=1)) / PX
    mxf = ndimage.maximum_filter(dt, size=int(1.6 * PX) | 1)
    saat = np.argwhere((dt == mxf) & (dt >= .8) & (dt <= 2.6))
    if haus is not None: saat = saat[~haus[saat[:, 0], saat[:, 1]]]
    st = np.arange(.3, 3.5, .1); ang = np.arange(16) * math.pi / 8
    RY = np.round(np.outer(np.sin(ang), st) * PX).astype(int); RX = np.round(np.outer(np.cos(ang), st) * PX).astype(int)   # 16 x Schritte
    k = int(3.6 * PX); yy, xx = np.mgrid[-k:k + 1, -k:k + 1]; D = np.hypot(yy, xx) / PX; S = ((np.arctan2(yy, xx) + math.pi) / (2 * math.pi) * 8).astype(int) % 8
    H, W = dunkel.shape; out = []
    for i, j in saat:
        if i < k or j < k or i >= H - k or j >= W - k: continue
        dd = dunkel[i + RY, j + RX]                                               # 16 x Schritte, True = dunkel
        hell2 = ~dd[:, :-1] & ~dd[:, 1:]                                          # zwei helle Schritte nacheinander = Rand
        rk = np.where(hell2.any(1), st[np.argmax(hell2, 1)], 9.0)
        best = (0, 0)
        for Rb in np.arange(1.0, 2.55, .1):
            n = int((np.abs(rk - Rb) <= .3).sum())
            if n > best[0]: best = (n, round(float(Rb), 1))
        n, R = best
        if n < min_rund: continue
        inn = min(dunkel[i + yy[(D >= .15) & (D < R * .85) & (S == q)], j + xx[(D >= .15) & (D < R * .85) & (S == q)]].mean() for q in range(8))
        if inn < min_innen: continue
        gu = gruen[i + yy[(D >= R + .8) & (D < R + 3)], j + xx[(D >= R + .8) & (D < R + 3)]].mean()      # Umfeld: Rasen oder Garten
        if gu < min_gruen: continue
        if any(math.hypot(i - q[0], j - q[1]) < 2.2 * PX for q in out): continue
        ring = (D > R) & (D < R + .45); ii, jj = (yy + i)[ring], (xx + j)[ring]; bl = bunt[ii, jj]
        pol = '#%02x%02x%02x' % tuple(int(v) for v in np.median(a[ii[bl], jj[bl]], 0)) if bl.mean() > .12 else ''
        out.append((int(i), int(j), R, n, pol, round(float(gu), 2)))
    return out
