"""Kursschiff, Autofähre, Segel- und Motorboote für die Schweizer Seen -> ../../modelle/schiff.glb (Desktop) und schiff_grob.glb (Handy).
Eigene Arbeit, per Skript in Blender gebaut, Formen genähert, kein bestimmtes Schiff.

Masse wie schModell in src/schiffe.js (Kursschiff 48 × 9 m, Fähre 50 × 13 m, Rumpf 1,6 m unter Wasser), damit Lichter, Kielwasser und Anlegestellen passen.
Rumpf als Loft aus Querschnitten: gerundeter Boden, senkrechte Bordwand, Bug mit nach vorn geneigtem Steven, Heck leicht eingezogen.
  Kursschiff: dunkler Rumpf mit roter Linie, weisses Schanzkleid, Hauptdeck und Oberdeck mit Fensterbändern und gerundeter Front, Sonnendeck mit Geländer,
  Steuerhaus mit Frontscheiben, Kamin mit dunklem Kopf, Mast, Flaggenstock (das Tuch zeichnet das Spiel).
  Fähre: an beiden Enden gleich (Doppelender), Wagendeck mit Seitenwänden und Rampen, Aufbau auf einer Seite mit Fensterband, Brücke oben.
Je Art zwei Netze: '<art>' (mit Bereichen) und '<art>_glas' (Scheiben vor den Fensterbändern), dazu '<art>_grob' und '<art>_glas_grob'.
Bereiche je Fläche (Bits wie bei mensch.py): 0 Rumpf, 1 weiss, 2 rote Linie, 3 Fensterband, 4 Deck, 5 Frontscheibe, 6 Kamin, 7 Kaminkopf, 8 Mast, 9 frei, 10 weisse Fahrspuren, 11 Geländer.
Boote: Segelboot (Rumpf mit Kiel und Ruder, Kajüte, Mast mit Stagen, im Hafen mit Baum und Persenning) mit gewölbtem Grosssegel samt Baum und Fock als eigene Netze,
  Motorboot mit Zierstreifen, Cockpit, Steuerstand, Windschutzscheibe und Aussenbordmotor. Eigene Bereiche (siehe unten bei den Booten).
Aufruf: python3 schiff.py (Python mit dem Modul bpy) oder blender -b -P schiff.py
"""
import bpy, bmesh, math, os, sys

HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
from bau import B, Netz, statisch_exportieren                                                    # gemeinsame Bauwerkzeuge (bau.py)

ZIEL = os.path.join(HIER, '..', '..', 'modelle', 'schiff.glb')
RUMPF, WEISS, LINIE, BAND, DECK, SCHEIBE, KAMIN, KAMINKOPF, MAST, ROT, FAHNE, GELAENDER = range(12)


def rumpf(N, L, W, oben, zb, fein, doppel=False):
    """Rumpf von Heck (-L/2) bis Bug: Querschnitt mit Boden 1,6 m unter Wasser; Bug ab zb verjüngt, Steven nach vorn geneigt. doppel: beide Enden als Bug (Fähre)."""
    h, kd = W / 2, 1.6
    def schnitt(hw, k):                                                                          # halber Querschnitt (x, y) von Kiel bis Oberkante
        return [(0, -k), (hw * .6, -k), (hw * .9, -k * .6), (hw, -k * .15), (hw, .78), (hw, .92), (hw, oben), (0, oben)]
    nb = 10 if fein else 5; S = []
    def bug(e):                                                                                  # Stationen im Bug: (z, Breitenfaktor, Kieltiefe, Anteil s); Fähre mit stumpfen Enden ohne Stevenneigung
        zs = L / 2
        if doppel: return [(e * (zb + (zs - zb) * (i / nb)), .6 + .4 * math.sqrt(max(0, 1 - (i / nb) ** 2.4)), kd * (1 - .6 * (i / nb) ** 2), 0) for i in range(1, nb + 1)]
        return [(e * (zb + (zs - zb) * (i / nb)), math.sqrt(max(0, 1 - (i / nb) ** 2.4)), kd * (1 - .7 * (i / nb) ** 2), i / nb) for i in range(1, nb + 1)]
    if doppel: S += [(z, f, k, s) for z, f, k, s in reversed(bug(-1))]
    else: S += [(-L / 2 + d, 1 - .1 * ((3 - d) / 3) ** 2, kd * (.65 + .35 * d / 3), 0) for d in (0, 1, 2, 3)]   # Heck leicht eingezogen, Kiel steigt an
    S += [(-zb if doppel else -L / 2 + 6, 1, kd, 0), (0, 1, kd, 0), (zb, 1, kd, 0)]
    S += bug(1)
    R = []
    for z, f, k, s in S:
        e = 1 if z > 0 else -1; ring = []
        for x, y in schnitt(max(h * f, .06), k):
            zz = z + e * s ** 3 * 1.2 * (y + kd) / (oben + kd) if s else z                      # Steven: oben weiter vorn
            ring.append((x, y, zz))
        H = ring + [(-x, y, z_) for x, y, z_ in reversed(ring[1:-1])]
        R.append([N.bm.verts.new(B(*p)) for p in H])
    n = len(R[0])
    for i in range(len(R) - 1):
        for j in range(n):
            vs = (R[i][j], R[i][(j + 1) % n], R[i + 1][(j + 1) % n], R[i + 1][j]); c = sum((v.co for v in vs), B(0, 0, 0)) / 4; y = c.z
            m = DECK if y > oben - .01 else WEISS if y > .92 else LINIE if y > .78 else RUMPF
            N._f(vs, m, flach=y > oben - .01 or abs(y - .85) < .08)
    N._f(R[0][::-1], WEISS if not doppel else RUMPF, True); N._f(R[-1], RUMPF, True)


def aufbau(N, G, x0, x1, y0, y1, z0, z1, band, rund_vorn=0.0, rund_hinten=0.0, dach=WEISS, fein=True, scheiben=True):
    """Deckhaus als Quader mit im Grundriss gerundeten Enden, Fensterband (ya, yb) an den Seiten, Scheiben im Glasnetz."""
    ya, yb = band; xm, hw = (x0 + x1) / 2, (x1 - x0) / 2
    nr = 4 if fein else 2
    def kontur(z, f):                                                                            # Querschnitt (x, y) im Umlauf, Breite f * hw
        P = [(xm - hw * f, y) for y in (y0, ya, yb, y1)] + [(xm + hw * f, y) for y in (y1, yb, ya, y0)]
        return P
    Z = []                                                                                       # Querschnitte (z, Breitenfaktor), Enden als Viertelellipse
    if rund_hinten: Z += [(z0 + rund_hinten * (1 - math.sin(i / nr * math.pi / 2)), .45 + .55 * math.cos(i / nr * math.pi / 2)) for i in range(nr, -1, -1)]
    else: Z.append((z0, 1))
    if rund_vorn: Z += [(z1 - rund_vorn * (1 - math.sin(i / nr * math.pi / 2)), .45 + .55 * math.cos(i / nr * math.pi / 2)) for i in range(nr + 1)]
    else: Z.append((z1, 1))
    R = [[N.bm.verts.new(B(x, y, z)) for x, y in kontur(z, f)] for z, f in Z]; n = len(R[0])
    for i in range(len(R) - 1):
        for j in range(n):
            vs = (R[i][j], R[i][(j + 1) % n], R[i + 1][(j + 1) % n], R[i + 1][j]); c = sum((v.co for v in vs), B(0, 0, 0)) / 4; y = c.z
            m = dach if y > y1 - .01 else BAND if ya < y < yb else WEISS
            N._f(vs, m, True)
    N._f(R[0][::-1], WEISS, True); N._f(R[-1], WEISS, True)
    if scheiben:                                                                                 # Scheiben an beiden Seiten zwischen den geraden Enden
        za = z0 + rund_hinten + .4 if rund_hinten else z0 + .5; ze = z1 - rund_vorn - .4 if rund_vorn else z1 - .5
        for s, x in ((-1, x0 - .02), (1, x1 + .02)):
            z = za
            while z + 1.2 < ze:
                V = [G.bm.verts.new(B(x, y, zz)) for y, zz in ((ya + .1, z), (yb - .1, z), (yb - .1, z + 1.2), (ya + .1, z + 1.2))]
                G._f(V if s > 0 else V[::-1], 0, True); z += 1.6


def gelaender(N, x0, x1, z0, z1, y, fein):
    """Geländer: Pfosten und Handlauf um ein Rechteck (Sonnendeck)."""
    if not fein: return
    for (xa, za), (xb, zb_) in (((x0, z0), (x0, z1)), ((x1, z0), (x1, z1)), ((x0, z0), (x1, z0))):
        N.rohr([(xa, y + 1.0, za, .03), (xb, y + 1.0, zb_, .03)], GELAENDER, n=4)
        N.rohr([(xa, y + .5, za, .015), (xb, y + .5, zb_, .015)], GELAENDER, n=3)
        l = math.hypot(xb - xa, zb_ - za); k = max(1, int(l / 1.5))
        for i in range(k + 1):
            t = i / k; N.kiste((xa + (xb - xa) * t, y + .5, za + (zb_ - za) * t), (.02, .5, .02), GELAENDER)


def flaggenstock(N, x, y, z, h, neigung):
    """Flaggenstock, nach hinten geneigt, mit Knauf. Das Tuch zeichnet das Spiel (src/schiffe.js: Landesflagge, weht nach dem scheinbaren Wind)."""
    N.rohr([(x, y, z, .035), (x, y + h, z - neigung, .022)], MAST, n=6)
    N.kiste((x, y + h + .03, z - neigung), (.045, .045, .045), MAST)


def kursschiff(name, fein):
    L, W = 48, 9; h = W / 2; zb = L / 2 - 9; N, G = Netz(), Netz()
    rumpf(N, L, W, 1.9, zb, fein)
    aufbau(N, G, -h + .6, h - .6, 1.9, 4.4, -L / 2 + 3, zb - 2, (2.6, 3.8), rund_vorn=2.2, rund_hinten=1.2, dach=DECK, fein=fein)   # Hauptdeck
    aufbau(N, G, -h + 1.2, h - 1.2, 4.4, 6.6, -L / 2 + 8, zb - 8, (5.0, 6.0), rund_vorn=1.8, rund_hinten=1.0, dach=DECK, fein=fein)  # Oberdeck
    aufbau(N, G, -2.2, 2.2, 6.6, 8.4, zb - 12, zb - 8, (7.3, 8.1), rund_vorn=.8, fein=fein, scheiben=False)                          # Steuerhaus
    N.kiste((0, 7.7, zb - 7.98), (1.9, .38, .03), SCHEIBE)                                                                             # Frontscheiben
    for s in (-1, 1): N.kiste((s * 2.21, 7.7, zb - 10), (.02, .36, 1.4), SCHEIBE)                                                      # Seitenfenster Steuerhaus
    gelaender(N, -h + .7, h - .7, -L / 2 + 3.1, -L / 2 + 7.8, 4.4, fein)                                                               # Sonnendeck hinten
    gelaender(N, -h + 1.3, h - 1.3, -L / 2 + 8.1, zb - 8.2, 6.6, fein)                                                                 # Oberdeck
    n = 14 if fein else 8
    N.rohr([(0, 6.6, -3.1, .85, .5), (0, 9.6, -3.2, .8, .48)], KAMIN, n=n, quer=(1, 0, 0), zu=(False, False))                         # Kamin, oval
    N.rohr([(0, 9.6, -3.2, .8, .48), (0, 10.5, -3.25, .78, .47)], KAMINKOPF, n=n, quer=(1, 0, 0), zu=(False, True))
    N.rohr([(0, 8.4, zb - 12.93, .07), (0, 12.1, zb - 12.93, .05)], MAST, n=6)                                                        # Mast
    N.rohr([(-.9, 11.2, zb - 12.93, .03), (.9, 11.2, zb - 12.93, .03)], MAST, n=4)                                                    # Rah
    flaggenstock(N, 0, 1.85, -L / 2 + .55, 2.6, .35)                                                                                    # am Heck
    bmesh.ops.recalc_face_normals(N.bm, faces=list(N.bm.faces))
    return N.objekt(name), G.objekt(name.replace('_grob', '') + '_glas' + ('_grob' if name.endswith('_grob') else ''))


def faehre(name, fein):
    L, W = 50, 13; h = W / 2; zb = L / 2 - 6; N, G = Netz(), Netz()
    rumpf(N, L, W, 1.0, zb, fein, doppel=True)
    for s in (-1, 1): N.kiste((s * (h - .2), 1.8, 0), (.2, .8, zb), WEISS)                                                             # Seitenwände des Wagendecks
    for e in (-1, 1): N.kiste((0, 1.08, e * (L / 2 - .2)), (h - 1.6, .06, 1.6), DECK)                                                  # Rampen
    for x in (-2.2, 0, 2.2): N.kiste((x, 1.005, 0), (.06, .005, zb - 1), FAHNE)                                                       # Fahrspuren
    aufbau(N, G, h - 3.2, h - .4, 2.6, 7.2, -8, 8, (5.6, 6.6), rund_vorn=1.0, rund_hinten=1.0, dach=DECK, fein=fein)                 # Aufbau seitlich
    aufbau(N, G, h - 3.0, h - .6, 7.2, 8.8, -3, 3, (7.8, 8.6), rund_vorn=.6, rund_hinten=.6, fein=fein, scheiben=False)              # Brücke
    for e in (-1, 1): N.kiste((h - 1.8, 8.2, e * 3.01), (1.0, .32, .02), SCHEIBE)
    flaggenstock(N, h - 1.8, 8.75, -2.6, 2.4, .3)                                                                                       # hinten auf der Brücke
    gelaender(N, h - 3.1, h - .5, -7.8, 7.8, 7.2, fein)
    N.rohr([(h - 1.8, 8.8, 0, .07), (h - 1.8, 12.5, 0, .05)], MAST, n=6)
    N.rohr([(h - 2.6, 7.2, -5.5, .35), (h - 2.6, 9.4, -5.5, .32)], KAMIN, n=10 if fein else 6)                                         # Abgasrohr
    N.rohr([(h - 2.6, 9.4, -5.5, .32), (h - 2.6, 9.8, -5.5, .31)], KAMINKOPF, n=10 if fein else 6)
    bmesh.ops.recalc_face_normals(N.bm, faces=list(N.bm.faces))
    return N.objekt(name), G.objekt(name.replace('_grob', '') + '_glas' + ('_grob' if name.endswith('_grob') else ''))


# Boote (Masse wie bootModell in src/schiffe.js): Segelboot 8,5 × 2,7 m, Motorboot 6,5 × 2,4 m. Eigene Bereiche: 0 Rumpf (Farbe je Boot), 1 Deck, 2 Kajüte, 3 Fenster, 4 Mast und Baum,
# 5 Segel, 6 Persenning, 7 Zierstreifen, 8 Windschutzscheibe, 9 Sitzbank, 10 Aussenbordmotor
B_RUMPF, B_DECK, B_KAJ, B_FEN, B_MAST, B_SEGEL, B_PERS, B_STREIF, B_SCHEIBE, B_SITZ, B_MOTOR = range(11)


def bootsrumpf(N, L, W, zb, tief, fein, spiegel=.55):
    """Bootsrumpf: Loft mit ausgestellten Seiten, Deckssprung (vorn höher), spitzem Bug mit geneigtem Steven und Spiegelheck."""
    h = W / 2; nb = 8 if fein else 4
    def schnitt(f, k, d):                                                                        # halber Querschnitt: Kiel, Kimm, Bordwand ausgestellt bis Deck d
        return [(0, -k), (h * f * .45, -k * .9), (h * f * .85, 0), (h * f, d), (0, d)]
    S = [(-L / 2, spiegel, tief * .6, .7, 0), (-L / 2 + .8, .85, tief * .8, .7, 0), (0, 1, tief, .72, 0), (zb, 1, tief, .75, 0)]
    S += [(zb + (L / 2 - zb) * (i / nb), math.sqrt(max(0, 1 - (i / nb) ** 2.2)), tief * (1 - .75 * (i / nb)), .75 + .1 * (i / nb), i / nb) for i in range(1, nb + 1)]
    R = []
    for z, f, k, d, sb in S:
        ring = [(x, y, z + (sb ** 2 * .3 * (y + k) / (d + k) if sb else 0)) for x, y in schnitt(max(f, .03), k, d)]
        H = ring + [(-x, y, zz) for x, y, zz in reversed(ring[1:-1])]
        R.append([N.bm.verts.new(B(*q)) for q in H])
    n = len(R[0])
    for i in range(len(R) - 1):
        for j in range(n):
            vs = (R[i][j], R[i][(j + 1) % n], R[i + 1][(j + 1) % n], R[i + 1][j]); c = sum((v.co for v in vs), B(0, 0, 0)) / 4
            N._f(vs, B_DECK if c.z > .68 and abs(c.x) < h * .97 else B_RUMPF, flach=c.z > .68)
    N._f(R[0][::-1], B_RUMPF, True); N._f(R[-1], B_RUMPF, True)


def segelflaeche(N, punkte, wolb, nu, nv, m):
    """Gewölbtes Segel als Dreiecksnetz: punkte = (Hals, Kopf, Schothorn), wolb = Wölbung (m) quer zur Segelebene in x."""
    A, K, S_ = punkte
    V = []
    for i in range(nv + 1):                                                                      # Reihen von unten (Unterliek) nach oben (Kopf)
        v = i / nv; vorn = [A[j] + (K[j] - A[j]) * v for j in range(3)]; hinten = [S_[j] + (K[j] - S_[j]) * v for j in range(3)]
        reihe = []
        for j in range(nu + 1):
            u = j / nu; q = [vorn[t] + (hinten[t] - vorn[t]) * u for t in range(3)]; q[0] += wolb * math.sin(math.pi * u) * (1 - v * .85)
            reihe.append(N.bm.verts.new(B(*q)))
        V.append(reihe)
    for i in range(nv):
        for j in range(nu): N._f((V[i][j], V[i][j + 1], V[i + 1][j + 1], V[i + 1][j]), m)


def segelboot(name, fein, hafen=False):
    L, W = 8.5, 2.7; zb = L / 2 - 2.6; N = Netz(); h = W / 2
    bootsrumpf(N, L, W, zb, .5, fein, spiegel=.6)
    N.kiste((0, -.95, .2), (.05, .5, .55), B_RUMPF); N.kiste((0, -.55, -L / 2 + .5), (.03, .35, .2), B_RUMPF)   # Kiel und Ruder
    N.kiste((0, .97, .1), (.85, .26, 1.3), B_KAJ)                                                # Kajüte
    for s in (-1, 1): N.kiste((s * .855, 1.02, .1), (.01, .07, .9), B_FEN)                       # Kajütfenster
    N.rohr([(0, .75, 1.0, .07), (0, 11.6, 1.0, .05)], B_MAST, n=6 if fein else 4)                 # Mast
    N.rohr([(0, 11.0, 1.0, .015), (0, .78, L / 2 - .05, .012)], B_MAST, n=3)                      # Vorstag
    for s in (-1, 1): N.rohr([(0, 11.0, 1.0, .012), (s * (h - .05), .78, 1.0, .012)], B_MAST, n=3)   # Wanten
    if fein:
        for s in (-1, 1): N.rohr([(s * (h - .08), 1.25, -L / 2 + .4, .015), (s * (h - .08), 1.25, zb, .015)], B_MAST, n=3)   # Reling
    if hafen:
        N.rohr([(0, 1.45, 1.0, .06), (0, 1.45, -2.7, .06)], B_MAST, n=6)                          # Baum
        N.rohr([(0, 1.52, .95, .18, .2), (0, 1.5, -1.0, .2, .2), (0, 1.48, -2.7, .12, .14)], B_PERS, n=8 if fein else 5, quer=(1, 0, 0))   # Persenning
    bmesh.ops.recalc_face_normals(N.bm, faces=list(N.bm.faces))
    return N.objekt(name)


def segel(fein, sfx):
    """Grosssegel mit Baum (Ursprung am Mast) und Fock (Ursprung am Vorstag-Fuss), gewölbt; im Spiel drehbar."""
    nu, nv = (6, 8) if fein else (3, 4)
    G = Netz(); G.rohr([(0, 1.45, 0, .06), (0, 1.45, -3.7, .05)], B_MAST, n=6 if fein else 4)
    segelflaeche(G, ((0, 1.55, -.05), (0, 11.3, -.05), (0, 1.55, -3.6)), .28, nu, nv, B_SEGEL)
    F = Netz(); segelflaeche(F, ((0, .9, 0), (0, 9.6, -2.95), (0, .9, -2.7)), .22, nu, nv, B_SEGEL)
    return {'grosssegel' + sfx: G.objekt('grosssegel' + sfx), 'fock' + sfx: F.objekt('fock' + sfx)}


def motorboot(name, fein):
    L, W = 6.5, 2.4; zb = L / 2 - 2; N = Netz(); h = W / 2
    bootsrumpf(N, L, W, zb, .4, fein, spiegel=.75)
    N.kiste((0, .52, -L / 2 + 2.2), (h + .015, .06, 2.0), B_STREIF)                               # Zierstreifen
    N.kiste((0, .7, -L / 2 + 1.6), (h - .12, .06, 1.3), B_SITZ)                                  # Cockpitboden
    N.kiste((0, .86, -L / 2 + 1.1), (.7, .14, .5), B_SITZ)                                        # Sitzbank
    N.kiste((0, .97, zb - 2.3), (.35, .19, .3), B_KAJ)                                            # Steuerstand
    for d in (0, -.012):                                                                         # Windschutzscheibe, beidseitig (zwei Flächen knapp hintereinander)
        V = [N.bm.verts.new(B(x, y, z + d)) for x, y, z in ((-.9, .78, zb - 1.6), (.9, .78, zb - 1.6), (.8, 1.3, zb - 2.0), (-.8, 1.3, zb - 2.0))]
        N._f(V if d == 0 else V[::-1], B_SCHEIBE, True)
    N.kiste((0, .45, -L / 2 - .2), (.2, .6, .18), B_MOTOR); N.kiste((0, 1.0, -L / 2 - .15), (.24, .18, .3), B_MOTOR)   # Aussenbordmotor
    bmesh.ops.recalc_face_normals(N.bm, faces=list(N.bm.faces))
    return N.objekt(name)


bpy.ops.wm.read_factory_settings(use_empty=True)
zahl = {}
for art, fn in (('motor', kursschiff), ('faehre', faehre)):
    for fein, sfx in ((True, ''), (False, '_grob')):
        zahl[art + sfx], zahl[art + '_glas' + sfx] = fn(art + sfx, fein)
for fein, sfx in ((True, ''), (False, '_grob')):
    zahl['segelboot' + sfx] = segelboot('segelboot' + sfx, fein); zahl['segelboot_hafen' + sfx] = segelboot('segelboot_hafen' + sfx, fein, hafen=True)
    zahl.update(segel(fein, sfx)); zahl['motorboot' + sfx] = motorboot('motorboot' + sfx, fein)
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
statisch_exportieren(ZIEL, [n for n in zahl if '_grob' not in n]); statisch_exportieren(ZIEL.replace('.glb', '_grob.glb'), [n for n in zahl if '_grob' in n])   # Desktop und Handy getrennt
print('Dreiecke:', zahl, '| Dateien', os.path.getsize(ZIEL), 'und', os.path.getsize(ZIEL.replace('.glb', '_grob.glb')), 'Bytes')
