"""Fahrzeuge für Helvetia: Limousine, SUV, Sportwagen, Lieferwagen, Bus, Lastwagen und Traktor -> ../../modelle/auto.glb (eigene Arbeit, per Skript in Blender gebaut, Formen genähert, keine bestimmte Marke).

Die Karosserie ist ein Loft aus Querschnitten entlang der Wagenlänge, ohne Voxel-Remesh, damit Flächen und Kanten sauber bleiben:
  Unterbau mit gerundeten Kanten und Ecken, Schulterlinie, eingezogenes Fensterband (Tumblehome), Windschutz- und Heckscheibe, Dach.
  Räder als Reifen (Ring) mit Felge, Aussenspiegel. Masse wie die bisherigen Autos in src/d_ent.js (vehGeo), damit Lampen, Schatten und Räder passen.
Bereiche je Fläche (Bits wie bei mensch.py), das Spiel färbt sie: 0 Lack, 1 Glas, 2 dunkle Teile (Grill, Schweller, Stossfänger unten, Radkästen, B-Säule),
  3 Reifen, 4 Felge, 5 Scheinwerfer, 6 Rücklicht, 7 Kennzeichen, 8 Zierstreifen bzw. Band am Bus (Lack, wenn das Auto keinen hat).
Dazu Lieferwagen (van), Bus (bus: 9 Sockel, 10 Dach), Lastwagen (truck: 10 Kofferaufbau weiss, 8 Zierstreifen) und Traktor (tractor), die beiden letzten aus mehreren Lofts. Netze: sedan, suv, sport, van, bus, truck, tractor in auto.glb (Desktop) und dieselben mit _grob in auto_grob.glb (Handy, weniger Querschnitte und Radsegmente).
Aufruf: python3 auto.py (Python mit dem Modul bpy) oder blender -b -P auto.py
"""
import bpy, bmesh, math, os, sys
from mathutils import Vector

HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
from bau import B, Bau, statisch_exportieren                                                     # gemeinsame Bauwerkzeuge (bau.py)

ZIEL = os.path.join(HIER, '..', '..', 'modelle', 'auto.glb')
LACK, GLAS, DUNKEL, REIFEN, FELGE, LICHTV, LICHTH, SCHILD, STREIFEN, SOCKEL, DACH = range(11)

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
                  yr=[(-2.27, .52), (-2.18, .8), (-1.6, .85), (-.88, 1.21), (.12, 1.21), (.92, .8), (1.8, .68), (2.22, .56), (2.3, .44)]),
    'van': dict(z=(-2.65, 2.66), yb=.42, w=1.0, tg=.97, rad=(.38, .28, .9, 1.75, -1.85), lv=.98, lh=1.05, bs=None, sp=1.3, streifen=False, glas_ab=.5,   # Lieferwagen: Fenster nur in der Kabine
                yg=[(-2.65, 1.45), (1.5, 1.45), (2.2, 1.35), (2.66, 1.1)], yr=[(-2.65, 2.3), (-2.6, 2.35), (1.35, 2.35), (1.6, 1.47), (2.2, 1.36), (2.66, 1.1)]),
    'bus': dict(z=(-5.5, 5.5), yb=.45, w=1.25, tg=.985, rad=(.5, .34, 1.1, 3.7, -3.4), lv=.95, lh=1.0, bs=None, sp=5.15, streifen=False, bus=True,   # Postauto und Stadtbus
                yg=[(-5.5, 1.9), (5.2, 1.82), (5.42, 1.0), (5.5, .9)], yr=[(-5.5, 3.0), (-5.4, 3.12), (5.3, 3.12), (5.5, 3.0)])}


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
    seite = [(w, yb + (yg - yb) * f) for f in (.387, .489, .606, .803)] if A.get('bus') else [(w + .005, (yb + yg) / 2)]   # Bus: Punkte an Sockelkante und Band
    rechts = [(0, yb), (w * .55, yb - .005), (w - .07, yb + .005), (w, yb + .08)] + seite + [(w, yg - .07), (w - .035, yg - .01), (wg + .04, yg + .01),
              (wg + (wg * .02), yg + .25 * (yrr - yg)), (wg - .02, yg + .7 * (yrr - yg)), (wg - .07, yrr - .02), (wg * .55, yrr), (0, yrr + .005)]
    return rechts


def ring(A, z):
    R = querschnitt(A, z); L = [(-x, y) for (x, y) in reversed(R[1:-1])]
    return [(x, y, z) for (x, y) in R + L]


def karosserie(A, stationen):
    bm = bmesh.new(); z0, z1 = A['z']
    if A.get('bus'): Z = [z0 + (z1 - z0) * i / (stationen - 1) for i in range(stationen)]                                                # Bus gleichmässig (Fenstersäulen)
    else: Z = [z0 + (z1 - z0) * (.5 - .5 * math.cos(math.pi * i / (stationen - 1))) for i in range(stationen)]                          # dichter an den Enden
    pr = [ring(A, z) for z in Z]
    def kappe(R, dz):                                                                                                                     # Stirnfläche aus schrumpfenden Ringen statt eines Fächers
        cx = sum(p[0] for p in R) / len(R); cy = sum(p[1] for p in R) / len(R); return [[(cx + (x - cx) * f, cy + (y - cy) * f, z + dz * (1 - f)) for (x, y, z) in R] for f in A.get('kappen', (.86, .72, .58, .44, .3, .16))]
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
    if A.get('bus'): return bereich_bus(A, p)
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
        if A.get('glas_ab') is not None and z < A['glas_ab']: return LACK                                                              # Kastenaufbau ohne Fenster
        if A['bs'] is not None and abs(z - A['bs']) < .05 and ax > .3: return DUNKEL                                                     # B-Säule
        return GLAS
    if streifen and ax < .23 and y > yg - .02: return STREIFEN                                                                           # Streifen über Haube und Heck
    return LACK


def bereich_bus(A, p):
    """Postauto/Stadtbus: Fensterband mit Säulen, Doppeltüren rechts, Zielanzeige, Band, Sockel, weisses Dach"""
    x, y, z = p; z0, z1 = A['z']; yg, yr, w = tab(A['yg'], z), tab(A['yr'], z), breite(A, z); ax = abs(x); r, _, rx, zf, zh = A['rad']
    if y < A['yb'] + .12: return DUNKEL
    for zr in (zf, zh):
        if ax > w - .15 and math.hypot(z - zr, y - r) < r + .1: return DUNKEL
    if z > z1 - .12:                                                                                                                      # Front
        if y > yr - .3: return DUNKEL                                                                                                     # Zielanzeige
        if abs(y - A['lv']) < .06 and .55 < ax < w - .08: return LICHTV
        if ax < .3 and abs(y - (A['yb'] + .25)) < .07: return SCHILD
        if y > yg + .03: return GLAS
        return SOCKEL if y < 1.0 else LACK
    if z < z0 + .12:                                                                                                                      # Heck (Motorraum, ohne Scheibe)
        if abs(y - A['lh']) < .07 and ax > .7: return LICHTH
        if ax < .3 and abs(y - (A['yb'] + .3)) < .07: return SCHILD
        return SOCKEL if y < 1.0 else LACK
    if y > yr - .045: return DACH
    if x > 0 and (3.9 < z < 4.9 or -.55 < z < .55) and y > A['yb'] + .15: return GLAS                                                     # Doppeltüren rechts
    if yg + .03 < y < yr - .2: return LACK if (z + 5.5) % 1.45 < .12 else GLAS                                                            # Fensterband mit Säulen
    if 1.12 < y < 1.28: return STREIFEN                                                                                                   # Band
    return SOCKEL if y < 1.0 else LACK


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


def rad_frei(bm, r, wbr, x, zr, seg, sx):
    """Rad mit Reifen und Felge an beliebiger Stelle (Lastwagen, Traktor)."""
    return rad(bm, {'rad': (r, wbr, abs(x), zr, zr)}, sx, zr, seg, None)


def mehrteilig(name, teile, raeder, seg):
    """teile: (A, Querschnitte, Bereichsfunktion(A, Spielpunkt)); raeder: (r, Breite, x, z). Gibt die Zahl der Flächen zurück."""
    bm = bmesh.new(); marken = {}; flach = set()
    for A, st, fn in teile:
        b2 = karosserie(A, st); m2 = bpy.data.meshes.new('t'); b2.to_mesh(m2); b2.free(); n0 = len(bm.faces); bm.from_mesh(m2); bpy.data.meshes.remove(m2)
        bm.faces.ensure_lookup_table()
        for f in bm.faces[n0:]:
            c = f.calc_center_median(); marken[f] = fn(A, (c.x, c.z, -c.y))
            if A.get('flach'): flach.add(f)                                                                                         # kantige Teile flach schattiert
    for (r, wbr, x, zr) in raeder:
        for sx in (-1, 1):
            for f, m in rad_frei(bm, r, wbr, x, zr, seg, sx): marken[f] = m
    bm.faces.index_update(); idx = {f.index: m for f, m in marken.items()}; fl = {f.index for f in flach}
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = idx.get(p.index) != FELGE and p.index not in fl
    ca = me.color_attributes.new('bereich', 'FLOAT_COLOR', 'CORNER')
    for p in me.polygons:
        m = idx.get(p.index, LACK); col = (m & 1, (m >> 1) & 1, (m >> 2) & 1, 0.0 if m & 8 else 1.0)
        for li in p.loop_indices: ca.data[li].color = col
    me.color_attributes.active_color = ca
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    return len(me.polygons)


def lastwagen(name, st, seg):
    """Lastwagen: Frontlenker-Kabine in Wagenfarbe, weisser Kofferaufbau mit Zierstreifen, dunkles Fahrgestell, drei Achsen (Masse wie vehGeo 'truck')."""
    kab = dict(z=(2.8, 4.92), yb=.52, w=1.225, tg=.97, yg=[(2.8, 1.92), (4.92, 1.92)], yr=[(2.8, 2.98), (4.8, 2.98), (4.92, 2.9)])
    kof = dict(flach=True, kappen=(.6, .25), z=(-4.4, 2.72), yb=1.1, w=1.25, tg=.995, yg=[(-4.4, 3.8), (2.72, 3.8)], yr=[(-4.4, 3.8), (2.72, 3.8)])
    fg = dict(kappen=(.75, .45, .2), z=(-4.6, 4.7), yb=.53, w=1.0, tg=.99, yg=[(-4.6, 1.03), (4.7, 1.03)], yr=[(-4.6, 1.03), (4.7, 1.03)])
    def b_kab(A, p):
        x, y, z = p; ax = abs(x)
        if y < .9: return DUNKEL                                                                                                          # Stossfänger
        if z > 4.82:
            if abs(y - .95) < .07 and ax > .75: return LICHTV
            if 1.92 < y < 2.8 and ax < 1.1: return GLAS                                                                                   # Frontscheibe
        if ax > 1.15 and 1.95 < y < 2.65 and 3.3 < z < 4.5: return GLAS                                                                   # Seitenfenster
        return LACK
    def b_kof(A, p):
        x, y, z = p
        return STREIFEN if y < 1.22 else DACH
    def b_fg(A, p):
        x, y, z = p; ax = abs(x)
        if z < -4.5 and abs(y - .72) < .09 and ax > .45: return LICHTH
        if z < -4.5 and ax < .26 and abs(y - .88) < .06: return SCHILD
        return DUNKEL
    return mehrteilig(name, [(kab, st, b_kab), (kof, st, b_kof), (fg, max(4, st // 3), b_fg)], [(.52, .34, 1.08, 3.55), (.52, .34, 1.08, -2.6), (.52, .34, 1.08, -3.85)], seg)


def traktor(name, st, seg):
    """Traktor: Motorhaube in Wagenfarbe, rundum verglaste Kabine mit Dach, Auspuff, kleine Vorder- und grosse Hinterräder (Masse wie vehGeo 'tractor')."""
    haube = dict(kappen=(.8, .55, .3), z=(-.4, 1.92), yb=.85, w=.5, tg=.9, yg=[(-.4, 1.55), (1.7, 1.55), (1.92, 1.35)], yr=[(-.4, 1.55), (1.92, 1.35)])
    kab = dict(kappen=(.6, .25), z=(-1.45, -.05), yb=.75, w=.67, tg=.94, yg=[(-1.45, 1.3), (-.05, 1.3)], yr=[(-1.45, 2.52), (-.05, 2.52)])
    dach = dict(kappen=(.5,), z=(-1.4, .0), yb=2.5, w=.62, tg=.97, yg=[(-1.4, 2.6), (.0, 2.6)], yr=[(-1.4, 2.6), (.0, 2.6)])
    rohr = dict(kappen=(.5,), z=(1.25, 1.37), yb=1.5, w=.06, tg=.9, yg=[(1.25, 2.55), (1.37, 2.55)], yr=[(1.25, 2.55), (1.37, 2.55)])
    def b_haube(A, p):
        x, y, z = p; ax = abs(x)
        if z > 1.85 and abs(y - 1.2) < .08 and ax > .15: return LICHTV
        if z > 1.85 and ax < .3 and y < 1.45: return DUNKEL                                                                               # Kühlergrill
        return DUNKEL if y < .95 else LACK
    def b_kab(A, p):
        x, y, z = p
        if y > 1.38 and y < 2.45: return GLAS
        return LACK
    return mehrteilig(name, [(haube, st, b_haube), (kab, st, b_kab), (dach, max(4, st // 3), lambda A, p: LACK), (rohr, 4, lambda A, p: DUNKEL)],
                      [(.48, .3, .72, 1.35), (.85, .45, .85, -.75)], seg)


bpy.ops.wm.read_factory_settings(use_empty=True)
zahl = {}
for art in ART:
    fein, grob = (90, 46) if ART[art].get('bus') else (34, 20)
    zahl[art] = auto(art, art, fein, 14); zahl[art + '_grob'] = auto(art + '_grob', art, grob, 9)
zahl['truck'] = lastwagen('truck', 16, 12); zahl['truck_grob'] = lastwagen('truck_grob', 8, 8)
zahl['tractor'] = traktor('tractor', 12, 14); zahl['tractor_grob'] = traktor('tractor_grob', 6, 9)
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
statisch_exportieren(ZIEL, [n for n in zahl if not n.endswith('_grob')]); statisch_exportieren(ZIEL.replace('.glb', '_grob.glb'), [n for n in zahl if n.endswith('_grob')])   # Desktop und Handy getrennt
print('Dreiecke:', zahl, '| Dateien', os.path.getsize(ZIEL), 'und', os.path.getsize(ZIEL.replace('.glb', '_grob.glb')), 'Bytes')
