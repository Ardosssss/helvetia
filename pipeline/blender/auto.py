"""Autos für Helvetia: Limousine, SUV und Sportwagen -> ../../modelle/auto.glb (eigene Arbeit, per Skript in Blender gebaut, Formen genähert, keine bestimmte Marke).

Die Karosserie ist ein Loft aus Querschnitten entlang der Wagenlänge, ohne Voxel-Remesh, damit Flächen und Kanten sauber bleiben:
  Unterbau mit gerundeten Kanten und Ecken, Schulterlinie, eingezogenes Fensterband (Tumblehome), Windschutz- und Heckscheibe, Dach.
  Räder als Reifen (Ring) mit Felge, Aussenspiegel. Masse wie die bisherigen Autos in src/d_ent.js (vehGeo), damit Lampen, Schatten und Räder passen.
Bereiche je Fläche (Bits wie bei mensch.py), das Spiel färbt sie: 0 Lack, 1 Glas, 2 dunkle Teile (Grill, Schweller, Stossfänger unten, Radkästen, B-Säule),
  3 Reifen, 4 Felge, 5 Scheinwerfer, 6 Rücklicht, 7 Kennzeichen, 8 Zierstreifen (Lack, wenn das Auto keinen hat).
Netze: sedan, suv, sport in auto.glb (Desktop) und sedan_grob, suv_grob, sport_grob in auto_grob.glb (Handy, weniger Querschnitte und Radsegmente).
Aufruf: python3 auto.py (Python mit dem Modul bpy) oder blender -b -P auto.py
"""
import bpy, bmesh, math, os, sys
from mathutils import Vector

HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
from bau import B, Bau, statisch_exportieren                                                     # gemeinsame Bauwerkzeuge (bau.py)

ZIEL = os.path.join(HIER, '..', '..', 'modelle', 'auto.glb')
LACK, GLAS, DUNKEL, REIFEN, FELGE, LICHTV, LICHTH, SCHILD, STREIFEN = range(9)

# je Art: Länge (z von, bis), Bodenhöhe, Tabellen über z für Schulter/Haube (yg), Dach (yr), halbe Breite (w), Fensterband-Breite (Anteil), Räder, Lampen, B-Säule
ART = {
    'sedan': dict(z=(-2.27, 2.26), yb=.34, w=.9, tg=.86, rad=(.34, .26, .86, 1.42, -1.42), lv=.72, lh=.78, bs=-.18, sp=.95, streifen=True,
                  yg=[(-2.27, .62), (-2.2, .86), (-1.9, .95), (-1.45, .97), (1.15, .93), (1.9, .86), (2.2, .78), (2.26, .58)],
                  yr=[(-2.27, .62), (-2.2, .86), (-1.9, .95), (-1.45, .97), (-.8, 1.4), (.42, 1.4), (1.12, .93), (1.9, .86), (2.2, .78), (2.26, .58)]),
    'suv': dict(z=(-2.37, 2.36), yb=.48, w=.96, tg=.9, rad=(.43, .3, .9, 1.5, -1.5), lv=.98, lh=1.02, bs=-.5, sp=1.1, streifen=True,
                yg=[(-2.37, .8), (-2.33, 1.12), (-2.15, 1.2), (1.3, 1.2), (2.0, 1.12), (2.3, 1.02), (2.36, .78)],
                yr=[(-2.37, .8), (-2.33, 1.12), (-2.15, 1.25), (-2.06, 1.72), (.66, 1.72), (1.27, 1.2), (2.0, 1.12), (2.3, 1.02), (2.36, .78)]),
    'sport': dict(z=(-2.27, 2.3), yb=.28, w=.95, tg=.84, rad=(.33, .3, .88, 1.4, -1.38), lv=.54, lh=.66, bs=None, sp=.75, streifen=True,
                  yg=[(-2.27, .52), (-2.18, .8), (-1.6, .85), (.95, .8), (1.8, .68), (2.22, .56), (2.3, .44)],
                  yr=[(-2.27, .52), (-2.18, .8), (-1.6, .85), (-.88, 1.21), (.12, 1.21), (.92, .8), (1.8, .68), (2.22, .56), (2.3, .44)])}


def tab(T, z):
    if z <= T[0][0]: return T[0][1]
    for (z0, a), (z1, b) in zip(T, T[1:]):
        if z <= z1: t = (z - z0) / (z1 - z0); return a + (b - a) * t
    return T[-1][1]


def breite(A, z):
    """halbe Breite des Unterbaus mit gerundeten Ecken in der Draufsicht"""
    z0, z1 = A['z']; d = min(z - z0, z1 - z); r = .32
    return A['w'] * (1 - .18 * (1 - min(1, d / r)) ** 2)


def querschnitt(A, z):
    yb, yg, yr, w = A['yb'], tab(A['yg'], z), tab(A['yr'], z), breite(A, z); wg = w * A['tg']; dach = yr - yg > .08
    yrr = yr if dach else yg + .015
    rechts = [(0, yb), (w * .55, yb - .005), (w - .07, yb + .005), (w, yb + .08), (w + .005, (yb + yg) / 2), (w, yg - .07), (w - .035, yg - .01), (wg + .04, yg + .01),
              (wg + (wg * .02), yg + .25 * (yrr - yg)), (wg - .02, yg + .7 * (yrr - yg)), (wg - .07, yrr - .02), (wg * .55, yrr), (0, yrr + .005)]
    return rechts


def ring(A, z):
    R = querschnitt(A, z); L = [(-x, y) for (x, y) in reversed(R[1:-1])]
    return [(x, y, z) for (x, y) in R + L]


def karosserie(A, stationen):
    bm = bmesh.new(); z0, z1 = A['z']; Z = [z0 + (z1 - z0) * (.5 - .5 * math.cos(math.pi * i / (stationen - 1))) for i in range(stationen)]   # dichter an den Enden
    pr = [ring(A, z) for z in Z]
    def kappe(R, dz):                                                                                                                     # Stirnfläche aus schrumpfenden Ringen statt eines Fächers
        cx = sum(p[0] for p in R) / len(R); cy = sum(p[1] for p in R) / len(R); return [[(cx + (x - cx) * f, cy + (y - cy) * f, z + dz * (1 - f)) for (x, y, z) in R] for f in (.8, .55, .3)]
    pr = kappe(pr[0], -.03)[::-1] + pr + kappe(pr[-1], .03)
    ringe = [[bm.verts.new(B(*p)) for p in R] for R in pr]; n = len(ringe[0])
    for i in range(len(ringe) - 1):
        for k in range(n): bm.faces.new((ringe[i][k], ringe[i][(k + 1) % n], ringe[i + 1][(k + 1) % n], ringe[i + 1][k]))
    for rr, rueck in ((ringe[0], True), (ringe[-1], False)):                                                                              # Enden schliessen
        c = sum((v.co for v in rr), Vector()) / n; vc = bm.verts.new(c)
        for k in range(n): bm.faces.new((rr[(k + 1) % n], rr[k], vc) if rueck else (rr[k], rr[(k + 1) % n], vc))
    return bm


def bereich_karosserie(A, p, streifen):
    x, y, z = p; z0, z1 = A['z']; yg, yr, w = tab(A['yg'], z), tab(A['yr'], z), breite(A, z); ax = abs(x)
    if y < A['yb'] + .09: return DUNKEL                                                                                                 # Schweller, Stossfänger unten
    r, _, rx, zf, zh = A['rad']
    for zr in (zf, zh):
        if ax > w - .12 and math.hypot(z - zr, y - r) < r + .08: return DUNKEL                                                           # Radkasten
    if z > z1 - .1:
        if abs(y - A['lv']) < .045 and .5 < ax < w - .07: return LICHTV                                                              # zwei Scheinwerfer
        if ax < .26 and abs(y - (A['yb'] + .16)) < .06: return SCHILD
        if ax < .38 and A['yb'] + .09 < y < A['lv'] + .02: return DUNKEL                                                                 # Kühlergrill
    if z < z0 + .1:
        if abs(y - A['lh']) < .06 and ax > .38: return LICHTH
        if ax < .26 and abs(y - (A['yb'] + .2)) < .06: return SCHILD
    if yr - yg > .08 and y > yg + .035:
        if y > yr - .045: return STREIFEN if streifen and ax < .23 else LACK                                                            # Dach
        if A['bs'] is not None and abs(z - A['bs']) < .05 and ax > .3: return DUNKEL                                                     # B-Säule
        return GLAS
    if streifen and ax < .23 and y > yg - .02: return STREIFEN                                                                           # Streifen über Haube und Heck
    return LACK


def rad(bm, A, sx, zr, seg, marken):
    r, wbr, rx, _, _ = A['rad']; x = sx * rx; t = r * .32; rm = r - t / 2; teile = []
    ringe = []
    for i in range(seg):
        a = 2 * math.pi * i / seg; cy, cz = r + rm * math.cos(a), zr + rm * math.sin(a); rr = []
        for k in range(6):
            b = 2 * math.pi * k / 6; dx = math.cos(b) * wbr / 2; dr = math.sin(b) * t / 2 * 1.05
            rr.append(bm.verts.new(B(x + dx, cy + dr * math.cos(a), cz + dr * math.sin(a))))
        ringe.append(rr)
    for i in range(seg):
        for k in range(6):
            f = bm.faces.new((ringe[i][k], ringe[(i + 1) % seg][k], ringe[(i + 1) % seg][(k + 1) % 6], ringe[i][(k + 1) % 6])); teile.append((f, REIFEN))
    xo = x + sx * (wbr / 2 - .02); c = bm.verts.new(B(xo + sx * .01, r, zr)); rv = [bm.verts.new(B(xo, r + (r - t) * math.cos(2 * math.pi * i / seg), zr + (r - t) * math.sin(2 * math.pi * i / seg))) for i in range(seg)]
    for i in range(seg):
        f = bm.faces.new((rv[i], rv[(i + 1) % seg], c) if sx > 0 else (rv[(i + 1) % seg], rv[i], c)); teile.append((f, FELGE))                  # Felge nach aussen
    return teile


def auto(name, art, stationen, seg):
    A = ART[art]; bm = karosserie(A, stationen); nk = len(bm.faces); teile = []
    for sx in (-1, 1):
        for zr in A['rad'][3:]: teile += rad(bm, A, sx, zr, seg, None)
    for sx in (-1, 1):                                                                                                                    # Aussenspiegel an der Fensterbasis vorn
        zsp = A['sp']; ysp = tab(A['yg'], zsp) + .08; xsp = sx * (breite(A, zsp) + .06)
        T = Bau(); T.ellipsoid((xsp, ysp, zsp), (.07, .055, .1), LACK, n=8); m2 = bpy.data.meshes.new('t'); T.bm.to_mesh(m2); T.bm.free(); n0 = len(bm.faces); bm.from_mesh(m2); bpy.data.meshes.remove(m2)
        bm.faces.ensure_lookup_table(); teile += [(f, LACK) for f in bm.faces[n0:]]
    bm.faces.index_update(); bm.faces.ensure_lookup_table(); marken = {f.index: m for f, m in teile}                                  # Nummern der neuen Flächen gültig machen
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = marken.get(p.index) != FELGE                                                              # weich ausser den Felgenscheiben
    ca = me.color_attributes.new('bereich', 'FLOAT_COLOR', 'CORNER')
    for p in me.polygons:
        if p.index in marken: m = marken[p.index]
        else: c = sum((me.vertices[i].co for i in p.vertices), Vector()) / len(p.vertices); m = bereich_karosserie(A, (c.x, c.z, -c.y), A['streifen'])
        col = (m & 1, (m >> 1) & 1, (m >> 2) & 1, 0.0 if m & 8 else 1.0)
        for li in p.loop_indices: ca.data[li].color = col
    me.color_attributes.active_color = ca
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    return len(me.polygons)


bpy.ops.wm.read_factory_settings(use_empty=True)
zahl = {}
for art in ART:
    zahl[art] = auto(art, art, 34, 14); zahl[art + '_grob'] = auto(art + '_grob', art, 20, 9)
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
statisch_exportieren(ZIEL, [n for n in zahl if not n.endswith('_grob')]); statisch_exportieren(ZIEL.replace('.glb', '_grob.glb'), [n for n in zahl if n.endswith('_grob')])   # Desktop und Handy getrennt
print('Dreiecke:', zahl, '| Dateien', os.path.getsize(ZIEL), 'und', os.path.getsize(ZIEL.replace('.glb', '_grob.glb')), 'Bytes')
