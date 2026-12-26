"""Züge für Helvetia: Regionalzug (Steuer- und Mittelwagen), Doppelstockzug, Schmalspurzug, Lok, Tram und Güterwagen -> ../../modelle/zug.glb (Desktop) und zug_grob.glb (Handy).
Eigene Arbeit, per Skript in Blender gebaut, Formen genähert, keine bestimmte Bauart.

Masse wie ZUG_O in src/zuege.js (Länge, Breite, Boden, Dachansatz, Fensterbänder, Türen, Drehgestelle, Führerstand), damit Lampen, Kollision und Bahnsteige passen.
Kasten als Loft aus Querschnitten entlang der Wagenlänge: gerundete Unterkante, senkrechte Seitenwand, Dach mit enger Rundung an der Traufe und flacher Mitte.
Führerstand: Stirn nach hinten geneigt (unten senkrecht, dann Frontscheibe, dann Dach), im Grundriss leicht verjüngt; Schürze und Kupplung.
Drehgestelle mit Rahmen, Rädern und Achslagern; Unterflurkästen; Faltenbalg an den Wagenenden ohne Führerstand; Einholm-Stromabnehmer mit Isolatoren; Puffer an der Lok.
Je Typ zwei Netze: '<typ>' (Kasten mit Bereichen) und '<typ>_glas' (Scheiben vor dem Fensterband und in den Türen, bei der Lok Lüftergitter), dazu '<typ>_grob' und '<typ>_glas_grob'.
Bereiche je Fläche (Bits wie bei mensch.py), das Spiel färbt sie je Typ: 0 Kasten, 1 Stirn, 2 Fensterband, 3 Türen, 4 Dach, 5 Unterbau, 6 Drehgestell, 7 Frontscheibe, 8 Faltenbalg, 9 Sockel, 10 Metall (Räder, Stromabnehmer).
Güterwagen (contA, contB, kessel, schiebe): Containertragwagen mit zwei bzw. drei Containern (Sicken, Eckpfosten, Türverschlüsse), Kesselwagen mit gewölbten Böden, Dom, Laufsteg und Leitern,
  Schiebewandwagen mit Wandstössen und Laufschienen, alle mit Untergestell, Drehgestellen und Puffern. Eigene Bereiche: 0-3 je Art, 4 Dach, 5 Unterbau, 6 Drehgestell, 8 Puffer, 10 Metall.
Aufruf: python3 zug.py (Python mit dem Modul bpy) oder blender -b -P zug.py
"""
import bpy, bmesh, math, os, sys

HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
from bau import B, Netz, statisch_exportieren                                                    # gemeinsame Bauwerkzeuge (bau.py)

ZIEL = os.path.join(HIER, '..', '..', 'modelle', 'zug.glb')
KASTEN, STIRN, BAND, TUER, DACH, UNTER, DREH, SCHEIBE, BALG, SOCKEL, METALL = range(11)
REGIO = dict(W=2.9, L=25, b=8.6, y0=1, y1=3.55, dh=.45, baender=[(1.9, 2.8)], tb=1.3, yW=1.95, yS=3.15)
DOSTO = dict(W=2.8, L=26.8, b=9.6, y0=1.1, y1=4.2, dh=.42, baender=[(1.05, 1.85), (2.7, 3.6)], tb=1.3, tief=.5, yW=2.25, yS=3.5)
SCHMAL = dict(W=2.65, L=18, b=6.2, y0=.95, y1=3.2, dh=.38, baender=[(1.75, 2.6)], tb=1.2, yW=1.8, yS=2.85, spur=1.0)
TRAM = dict(W=2.4, y0=.32, y1=3.2, dh=.26, baender=[(.98, 2.5)], tb=1.3, yW=1.0, yS=2.6, fd=5.78, sockel=.92, spur=1.0)
TYP = {
    'regioK': dict(REGIO, tueren=[-7, 5.2], kab=[1]), 'regioM': dict(REGIO, tueren=[-7, 7], pant=[-3]),
    'dostoK': dict(DOSTO, tueren=[-11.2, 8.6], kab=[1]), 'dostoM': dict(DOSTO, tueren=[-11.2, 11.2], pant=[0]),
    'schmalK': dict(SCHMAL, tueren=[-5.8, 3.6], kab=[1]), 'schmalM': dict(SCHMAL, tueren=[-6, 6], pant=[-2.5]),
    'lok': dict(W=2.95, L=18.6, b=5.7, y0=1.15, y1=3.75, dh=.32, kab=[-1, 1], pant=[-4.2, 4.2], ohne_balg=True, yW=2.2, yS=3.25, baender=[(2.4, 3.3)], tueren=[], tb=1.3),
    'tramK': dict(TRAM, L=9.6, b=3.0, tueren=[-2.6], kab=[1]), 'tramM': dict(TRAM, L=7.6, b=2.3, tueren=[0], pant=[0]),
}


def halbprofil(T, fein):
    """Halber Querschnitt (x, y) von unten Mitte bis Dachmitte, mit Punkten an allen Bereichsgrenzen der Seitenwand."""
    h, y0, y1, dh = T['W'] / 2, T['y0'], T['y1'], T['dh']; r = .09
    P = [(0, y0), (h - r, y0), (h - r * (1 - math.cos(math.pi / 4)), y0 + r * (1 - math.sin(math.pi / 4))), (h, y0 + r)]   # Unterkante gerundet
    ys = {y1 - .02}
    for ya, yb in T['baender']: ys |= {ya, yb}
    if T['tueren']: ys |= {T['baender'][0][1] + .2, y0 + .06}                                    # Türoberkante, Türunterkante
    if T.get('kab'): ys |= {T['yW'] + .1, T['yS'] - .05, T['yW']}                                # Seitenfenster Führerstand, Stirn
    if T.get('sockel'): ys.add(T['sockel'])
    P += [(h, y) for y in sorted(ys) if y0 + r + .02 < y < y1]
    P.append((h, y1))
    m = 7 if fein else 4
    for k in range(1, m + 1):                                                                    # Dach als Superellipse: enge Rundung an der Traufe, flache Mitte
        a = math.pi / 2 * k / m; c, s = math.cos(a), math.sin(a)
        P.append((h * c ** (2 / 3.2) if k < m else 0, y1 + dh * s ** (2 / 3.2)))
    return P


def kasten(N, T, fein, z0, z1, ybot=None, nur_unten=None):
    """Loft des Wagenkastens von z0 bis z1, Führerstände an den Enden nach T['kab']. Rückgabe: Liste der Querschnitte (z)."""
    L, h, y0, y1, dh, kab = T['L'], T['W'] / 2, T['y0'], T['y1'], T['dh'], T.get('kab', [])
    HP = halbprofil(T, fein); ytop = y1 + dh; zN = L / 2 - 2.1; yW, yS = T.get('yW', 0), T.get('yS', 0); yT = y1 + dh * .75
    if ybot is not None:                                                                         # tiefer Boden (Doppelstock): einfacher Querschnitt von ybot bis zum Kastenboden
        HP = [(0, ybot), (h - .09, ybot), (h - .026, ybot + .026), (h, ybot + .09), (h, nur_unten), (0, nur_unten)]
    Z = {z0, z1}
    zA = -L / 2 + 2.1 if -1 in kab else -L / 2; zB = zN if 1 in kab else L / 2
    if ybot is None:
        Z |= {zA + .5, zB - .5}
        for t in T['tueren']: Z |= {t - T['tb'] / 2, t + T['tb'] / 2}
        for e in kab:
            Z |= {e * (zN - 1.1), e * (zN - .2), e * zN}
            Z |= {e * (L / 2 - d) for d in ((1.6, 1.25, .9, .6, .35, .15, 0) if fein else (1.6, .9, .15, 0))}
    Z = sorted(z for z in Z if z0 - 1e-6 <= z <= z1 + 1e-6)

    def ring(z):
        e = 1 if z > 0 else -1; zz = abs(z); nase = ybot is None and e in kab and zz > zN + 1e-6
        if nase:                                                                                 # Stirn: oberer Teil des Querschnitts zusammengedrückt, Grundriss verjüngt
            t = (zz - zN) / (L / 2 - zN); tab = [(zN, ytop), (L / 2 - 1.6, yT), (L / 2 - .9, yS), (L / 2 - .15, yW + .08), (L / 2, yW)]   # Frontscheibe stark geneigt
            for (za, ya), (zb, yb) in zip(tab, tab[1:]):
                if za <= zz <= zb + 1e-9: ymax = ya + (yb - ya) * (zz - za) / (zb - za); break
            f = 1 - .085 * t ** 1.5; q = (ymax - yW) / (ytop - yW)
            H = [(x * f * (1 - .2 * t * t * (abs(x) / h) ** 3), y if y <= yW else yW + (y - yW) * q) for x, y in HP]   # Seiten zur Spitze hin eingezogen: Stirn im Grundriss gerundet
        else: H = HP
        R = H + [(-x, y) for x, y in reversed(H[1:-1])]                                          # ganzer Querschnitt, im Kreis
        return [N.bm.verts.new(B(x, y, z)) for x, y in R]

    Rg = [ring(z) for z in Z]; n = len(Rg[0]); ws = []
    for i in range(len(Rg) - 1):
        for j in range(n):
            vs = (Rg[i][j], Rg[i][(j + 1) % n], Rg[i + 1][(j + 1) % n], Rg[i + 1][j]); ws.append(vs)
    for vs in ws:
        c = sum((v.co for v in vs), B(0, 0, 0)) / 4; x, y, z = c.x, c.z, -c.y
        nase = (1 if z > 0 else -1) in kab and abs(z) > zN
        N._f(vs, bereich(T, x, y, z, ybot is not None), flach=not (y > y1 + .01 and not nase))   # Dach glatt, sonst kantig
    for ring_, z in ((Rg[0], Z[0]), (Rg[-1], Z[-1])):                                             # Stirnflächen (Kabine) bzw. Wagenenden
        e = 1 if z > 0 else -1
        N._f(ring_ if e < 0 else ring_[::-1], STIRN if (e in kab and ybot is None and abs(abs(z) - L / 2) < 1e-6) else KASTEN, True)
    return Z


def bereich(T, x, y, z, unten):
    """Bereich einer Kastenfläche aus ihrer Mitte (Spielachsen, Wagenmitte im Ursprung)."""
    L, h, y0, y1, kab = T['L'], T['W'] / 2, T['y0'], T['y1'], T.get('kab', []); zN = L / 2 - 2.1; e = 1 if z > 0 else -1; zz = abs(z); seite = abs(x) > h - .06
    if unten: return UNTER if y < T['tief'] + .03 else KASTEN
    if y < y0 + .03 and not seite: return UNTER
    if e in kab and zz > zN + 1e-6:                                                              # Stirn mit Frontscheibe
        if L / 2 - .92 < zz < L / 2 - .15 and y > T['yW'] + .09 and abs(x) < h * .84: return SCHEIBE
        return STIRN
    if y > y1 + .01: return DACH
    if T.get('sockel') and y < T['sockel'] and seite: return SOCKEL
    if seite:
        if e in kab and zN - 1.1 < zz < zN - .2 and T['yW'] + .1 < y < T['yS'] - .05: return SCHEIBE   # Seitenfenster Führerstand
        yt = T['baender'][0][1] + .2 if T['baender'] else y1 - .5
        for t in T['tueren']:
            if abs(z - t) < T['tb'] / 2 and y0 + .06 < y < yt: return TUER
        zA = -L / 2 + 2.1 if -1 in kab else -L / 2; zB = zN if 1 in kab else L / 2
        for ya, yb in T['baender']:
            if ya < y < yb and zA + .5 < z < zB - .5: return BAND
    return KASTEN


def drehgestell(N, T, c, fein):
    """Drehgestell bei z = c: Seitenrahmen, Querträger, vier Räder, Achslager."""
    sp = T.get('spur', 1.435) / 2 + .04; r = .46 if sp > .6 else (.38 if T['y0'] > .5 else .3); a = 1.25 if r > .4 else (1.0 if r > .35 else .9); seg = 16 if fein else 8
    for s in (-1, 1):
        N.kiste((s * (sp + .2), r + .05, c), (.07, .2, a + .35), DREH)                           # Seitenrahmen
        for az in (-1, 1):
            N.scheibe((s * sp, r, c + az * a), r, .13, METALL, seg)                              # Rad
            N.kiste((s * (sp + .2), r, c + az * a), (.1, .1, .13), DREH)                         # Achslager
    N.kiste((0, r + .1, c), (sp + .2, .08, .22), DREH)                                           # Querträger


def stromabnehmer(N, T, zp, fein):
    """Einholm-Stromabnehmer bis zum Fahrdraht (5,45 m über Schienenoberkante, Tram 5,78 m) mit Grundrahmen und Isolatoren."""
    yt = T['y1'] + T['dh']; fd = T.get('fd', 5.45); n = 6 if fein else 4
    for sx in (-1, 1):
        for sz in (-1, 1): N.rohr([(sx * .45, yt - .02, zp + sz * .45, .055), (sx * .45, yt + .25, zp + sz * .45, .055)], BALG, n=n)   # Isolatoren
    yb = yt + .25; N.kiste((0, yb + .04, zp), (.55, .04, .5), METALL)                            # Grundrahmen
    knie = (0, yb + .4 * (fd - yb), zp - .95); kopf = (0, fd - .05, zp + .2)
    N.rohr([(0, yb + .08, zp + .45, .045), knie + (.04,)], METALL, n=n)                         # Unterarm
    N.rohr([knie + (.035,), kopf + (.03,)], METALL, n=n)                                         # Oberarm
    N.rohr([(0, yb + .1, zp + .3, .02), (0, yb + .5, zp - .7, .02)], METALL, n=4)                # Lenkerstange
    for dz in (-.12, .12):                                                                       # Schleifleisten mit Hörnern
        N.rohr([(-1.0, fd - .18, zp + .2 + dz, .02), (-.8, fd, zp + .2 + dz, .025), (.8, fd, zp + .2 + dz, .025), (1.0, fd - .18, zp + .2 + dz, .02)], METALL, n=4)


def wagen(name, T, fein, sfx):
    L, h, y0, y1, kab = T['L'], T['W'] / 2, T['y0'], T['y1'], T.get('kab', [])
    N = Netz(); kasten(N, T, fein, -L / 2, L / 2)
    if T.get('tief'): kasten(N, T, fein, -T['b'] + 2.2, T['b'] - 2.2, ybot=T['tief'], nur_unten=y0 + .02)   # tiefer Boden zwischen den Drehgestellen
    for s in (-1, 1): drehgestell(N, T, s * T['b'], fein)
    if y0 > .7 and not T.get('tief'):                                                            # Unterflurkästen
        for z0, z1 in ((-T['b'] + 1.9, -2.0), (-1.4, 1.4), (2.0, T['b'] - 1.9)) if L > 20 else ((-T['b'] + 1.8, T['b'] - 1.8),):
            if z1 - z0 > .5: N.kiste((0, (y0 + .55) / 2, (z0 + z1) / 2), (h - .35, (y0 - .55) / 2, (z1 - z0) / 2), UNTER)
    for e in (-1, 1):
        if e in kab:                                                                             # Schürze und Kupplung
            yu = min(y0, .85); N.kiste((0, (yu + .3) / 2, e * (L / 2 - .35)), (h - .5, (yu - .3) / 2, .2), UNTER)   # Schürze
            N.kiste((0, max(.5, y0 - .25), e * (L / 2 + .12)), (.15, .12, .14), BALG)
            if T.get('ohne_balg'):                                                               # Puffer (Lok)
                for sx in (-1, 1):
                    N.rohr([(sx * .88, 1.05, e * (L / 2 - .05), .11), (sx * .88, 1.05, e * (L / 2 + .3), .11)], BALG, n=10 if fein else 6, quer=(1, 0, 0))
                    N.rohr([(sx * .88, 1.05, e * (L / 2 + .3), .2), (sx * .88, 1.05, e * (L / 2 + .36), .2)], METALL, n=12 if fein else 6, quer=(1, 0, 0))
        elif not T.get('ohne_balg'):                                                             # Faltenbalg mit Falten
            N.kiste((0, (y0 + y1) / 2 - .05, e * (L / 2 + .14)), (.72, (y1 - y0) / 2 - .2, .14), BALG)
            if fein:
                for d in (.05, .14, .23): N.kiste((0, (y0 + y1) / 2 - .05, e * (L / 2 + d)), (.75, (y1 - y0) / 2 - .18, .018), BALG)
    for zp in T.get('pant', []):
        stromabnehmer(N, T, zp, fein)
        if T['L'] > 15: N.kiste((0, y1 + T['dh'] + .12, zp + 2.0 if zp < 2 else zp - 2.0), (.6, .14, .9), METALL)   # Dachgerät
    bmesh.ops.recalc_face_normals(N.bm, faces=list(N.bm.faces))
    zahl = N.objekt(name)
    G = Netz()                                                                                   # Scheiben bzw. Lüftergitter vor dem Fensterband und in den Türen
    zN = L / 2 - 2.1; zA = -L / 2 + 2.1 if -1 in kab else -L / 2; zB = zN if 1 in kab else L / 2
    in_tuer = lambda z: any(abs(z - t) < T['tb'] / 2 + .25 for t in T['tueren'])
    def scheibe(x, ya, yb, za, zb, s):
        V = [G.bm.verts.new(B(x, y, z)) for y, z in ((ya, za), (yb, za), (yb, zb), (ya, zb))]
        G._f(V if s > 0 else V[::-1], 0, True)
    for ya, yb in T['baender']:
        for s in (-1, 1):
            z = zA + 1.3
            while z < zB - 1.1:
                if not (in_tuer(z) or in_tuer(z + 1.3)): scheibe(s * (h + .022), ya + .09, yb - .09, z, z + 1.3, s)
                z += 1.62
    yt = T['baender'][0][1] + .2 if T['baender'] else y1 - .5
    for t in T['tueren']:
        for s in (-1, 1):
            for z0 in (t - T['tb'] / 2 + .1, t + .05): scheibe(s * (h + .03), yt - 1.0, yt - .12, z0, z0 + T['tb'] / 2 - .15, s)
    zg = G.objekt(name.replace(sfx, '') + '_glas' + sfx if sfx else name + '_glas')                    # Name wie im Spiel erwartet: regioK_glas, regioK_glas_grob
    return zahl, zg


GUETER = {'contA': 19.7, 'contB': 19.7, 'kessel': 16.2, 'schiebe': 23}                          # Längen wie zugGueterwagen in src/zuege.js
# Bereiche der Güterwagen (eigene Farbtabelle je Art im Spiel): 0-3 je Art (Rahmen bzw. Kasten, Behälter), 4 Dach, 5 Unterbau, 6 Drehgestell, 8 Puffer, 10 Metall
G0, G1, G2, G3 = range(4)


def puffer(N, L, fein):
    """Puffer und Pufferbohle an beiden Enden."""
    for e in (-1, 1):
        N.kiste((0, 1.05, e * (L / 2 - .08)), (1.35, .18, .08), UNTER)
        for sx in (-1, 1):
            N.rohr([(sx * .88, 1.05, e * (L / 2 - .02), .1), (sx * .88, 1.05, e * (L / 2 + .3), .1)], BALG, n=8 if fein else 5, quer=(1, 0, 0))
            N.rohr([(sx * .88, 1.05, e * (L / 2 + .3), .19), (sx * .88, 1.05, e * (L / 2 + .36), .19)], METALL, n=10 if fein else 6, quer=(1, 0, 0))


def container(N, z0, z1, m, fein):
    """Container mit Sicken an den Seiten, Eckpfosten und Türverschlüssen an einer Stirn."""
    zc, hz = (z0 + z1) / 2, (z1 - z0) / 2
    N.kiste((0, 2.565, zc), (1.22, 1.295, hz), m)
    sp = .45 if fein else 1.1
    z = z0 + .25
    while z < z1 - .2:
        for s in (-1, 1): N.kiste((s * 1.232, 2.565, z), (.012, 1.2, .055), m)                  # Sicken
        z += sp
    for sx in (-1, 1):
        for sz in (-1, 1): N.kiste((sx * 1.2, 2.565, zc + sz * (hz - .05)), (.05, 1.3, .06), m)   # Eckpfosten
    for x in (-.6, -.25, .25, .6): N.rohr([(x, 1.35, z1 + .015, .015), (x, 3.78, z1 + .015, .015)], METALL, n=4)   # Türverschlüsse


def gueterwagen(name, art, fein):
    L = GUETER[art]; b = L * .36; N = Netz(); T = dict(spur=1.435, y0=1.0)
    for s in (-1, 1): drehgestell(N, T, s * b, fein)
    puffer(N, L, fein)
    if art in ('contA', 'contB'):
        N.kiste((0, 1.1, 0), (1.4, .15, L / 2), G0); N.kiste((0, .79, 0), (1.15, .16, L / 2 - 2.4), G0)   # Untergestell mit Mittellangträger
        for z in range(-8, 9, 2): N.kiste((0, .86, z), (1.3, .08, .06), G0)                      # Querträger
        if art == 'contA': container(N, -9.4, 2.79, G1, fein); container(N, 3.05, 9.11, G2, fein)
        else: container(N, -9.4, -3.34, G1, fein); container(N, -3.08, 2.98, G2, fein); container(N, 3.24, 9.3, G3, fein)
    elif art == 'kessel':
        N.kiste((0, 1.1, 0), (1.4, .15, L / 2), G0); N.kiste((0, .8, 0), (1.1, .15, L / 2 - 2.4), G0)
        n = 24 if fein else 12
        N.rohr([(0, 2.72, -6.3, 1.4), (0, 2.72, 6.3, 1.4)], G1, n=n, zu=(False, False))          # Kessel
        for e in (-1, 1): N.kugel((0, 2.72, e * 6.3), (1.4, 1.4, .5), G1, n=n)                    # gewölbte Böden
        N.rohr([(0, 3.95, 0, .42), (0, 4.32, 0, .42)], G2, n=12 if fein else 8)                   # Dom
        N.kiste((0, 4.14, 0), (.35, .02, 6.2), G3)                                                # Laufsteg
        for z in (-4.5, 0, 4.5):
            N.kiste((0, 1.55, z), (1.2, .3, .25), G0)                                             # Sättel
        for s in (-1, 1):
            for dz in (-.25, .25): N.rohr([(s * 1.45, 1.3, dz, .018), (s * 1.0, 3.9, dz, .018)], METALL, n=4)   # Leiter
    else:                                                                                        # Schiebewandwagen
        TS = dict(W=2.84, L=L - .7, y0=1.25, y1=3.76, dh=.26, baender=[], tueren=[], tb=1.0)
        kasten(N, TS, fein, -(L - .7) / 2, (L - .7) / 2)
        N.kiste((0, 1.1, 0), (1.42, .15, L / 2), UNTER); N.kiste((0, .8, 0), (1.1, .15, L / 2 - 2.6), UNTER)
        for z in [-L / 2 + .5 + k * (L - 1) / 8 for k in range(9)]:
            for s in (-1, 1): N.kiste((s * 1.432, 2.62, z), (.012, 1.36, .07), BAND)               # Wandstösse der Schiebewände
        for s in (-1, 1):
            for y in (1.32, 3.9): N.kiste((s * 1.44, y, 0), (.02, .04, L / 2 - .4), BAND)          # Laufschienen unten und oben
    bmesh.ops.recalc_face_normals(N.bm, faces=list(N.bm.faces))
    return N.objekt(name)


bpy.ops.wm.read_factory_settings(use_empty=True)
zahl = {}
for typ, T in TYP.items():
    for fein, sfx in ((True, ''), (False, '_grob')):
        zahl[typ + sfx], zahl[typ + '_glas' + sfx] = wagen(typ + sfx, T, fein, sfx)
for art in GUETER:
    for fein, sfx in ((True, ''), (False, '_grob')): zahl[art + sfx] = gueterwagen(art + sfx, art, fein)
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
statisch_exportieren(ZIEL, [n for n in zahl if '_grob' not in n]); statisch_exportieren(ZIEL.replace('.glb', '_grob.glb'), [n for n in zahl if '_grob' in n])   # Desktop und Handy getrennt
print('Dreiecke:', zahl, '| Dateien', os.path.getsize(ZIEL), 'und', os.path.getsize(ZIEL.replace('.glb', '_grob.glb')), 'Bytes')
