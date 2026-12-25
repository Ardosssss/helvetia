"""Kuh für Helvetia: weicher Körper in zwei Haltungen (stehend, grasend) -> ../../modelle/kuh.glb (eigene Arbeit, per Skript in Blender gebaut).

Ablauf wie bei der Menschenfigur (bau.py): Körperteile als Röhren und Ellipsoide, Voxel-Remesh zu einer geschlossenen Haut, Glätten, Reduzieren.
  Rumpf mit Hüft- und Sitzbeinhöckern, Widerrist und Wamme, vier Beine mit Knie, Sprunggelenk und Klauen, Euter mit Zitzen, Schwanz mit Quaste,
  Hals, Kopf mit Ohren und kurzen Hörnern. Augen, Riemen und Glocke als eigene kleine Teile.
  Kopf und Hals je Haltung in einem eigenen Kopfrahmen (Genick, Blickrichtung): stehend leicht gesenkt, grasend mit dem Maul am Boden.
Bereiche je Fläche (Eckfarbe, 4 Bits wie bei mensch.py), das Spiel (src/kuehe.js) färbt sie je Rasse:
  0 Fell, 1 Bauch, 2 Unterbein, 3 Kopf, 4 Maul, 5 Klauen, 6 Hörner, 7 Euter, 8 Augen, 9 Glocke, 10 Riemen, 11 Schwanzquaste,
  12 Fleck im Fell, 13 Blesse am Kopf (bei Holstein weiss, sonst wie Fell bzw. Kopf).
Netze: kuh_steht, kuh_grast (fein, Desktop) und kuh_steht_grob, kuh_grast_grob (Handy). Ohne Skelett (die Kühe werden als InstancedMesh gezeichnet).
Masse wie die bisherige Kuh in src/kuehe.js: Rumpf bis 1,35 m hoch, Kopf vorn (+z). Spielachsen: y oben, +z vorn, +x links.
Aufruf: python3 kuh.py (Python mit dem Modul bpy) oder blender -b -P kuh.py
"""
import bpy, bmesh, math, os, sys
from mathutils import Vector, kdtree

HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
from bau import B, S, Bau, remesh                                        # gemeinsame Bauwerkzeuge (bau.py)

ZIEL = os.path.join(HIER, '..', '..', 'modelle', 'kuh.glb')
FEIN, GROB = 1500, 650                                                   # Zieldreiecke des Körpers
FELL, BAUCH, BEIN, KOPF, MAUL, KLAUE, HORN, EUTER, AUGE, GLOCKE, RIEMEN, QUASTE, FLECK, BLESSE = range(14)
KOERPER, BEINE, HALS, KOPFT, HOERNER, SCHWANZ = range(6)                 # Körperteile
HALTUNG = {                                                              # Genick, Blickrichtung (zum Maul), Halsachse
    'steht': ((0, 1.36, 1.0), (0, -.45, .9), [(0, 1.06, .52, .13, .19), (0, 1.17, .74, .125, .18), (0, 1.28, .92, .11, .15)]),
    'grast': ((0, .62, 1.17), (0, -1, .2), [(0, 1.08, .52, .13, .19), (0, .95, .8, .125, .17), (0, .73, 1.08, .11, .14)])}


def rahmen(haltung):
    P, F, _ = HALTUNG[haltung]; P = Vector(P); F = Vector(F).normalized(); X = Vector((1, 0, 0)); U = F.cross(X).normalized()
    if U.y < 0: U = -U
    return P, X, U, F


def lokal_zu_welt(q, fr):
    P, X, U, F = fr; return P + X * q[0] + U * q[1] + F * q[2]


def welt_zu_lokal(p, fr):
    P, X, U, F = fr; d = Vector(p) - P; return (d.dot(X), d.dot(U), d.dot(F))


def fleck(p):
    x, y, z = p; n = math.sin(8.3 * x + 1.1) + .8 * math.sin(6.1 * y + 2.3) + math.sin(7.7 * z + .4) + .7 * math.sin(5.0 * (x + z) + 1.9) + .6 * math.sin(9.0 * (y - z) + .3)
    return n > .9


def bereich(teil, p, fr):
    x, y, z = p
    if teil == BEINE: return KLAUE if y < .075 else BEIN if y < .45 else (FLECK if fleck(p) else FELL)
    if teil == HOERNER: return HORN
    if teil == SCHWANZ: return QUASTE if y < .66 else FELL
    if teil == KOPFT:
        a, b, c = welt_zu_lokal(p, fr)
        if c > .45: return MAUL
        return BLESSE if abs(a) < .045 and .04 < c < .34 and b > -.02 else KOPF
    if teil == HALS: return FELL
    if y < .72 and abs(z + .42) < .24 and abs(x) < .17: return EUTER
    if y < .86: return BAUCH
    return FLECK if fleck(p) else FELL


def koerper(haltung):
    K = Bau(); fr = rahmen(haltung)
    K.roehre([(0, 1.10, -.90, .14, .18), (0, 1.07, -.78, .25, .27), (0, 1.04, -.55, .29, .31), (0, 1.01, -.2, .32, .33), (0, 1.02, .15, .31, .32),
              (0, 1.05, .45, .27, .30), (0, 1.08, .66, .19, .25)], KOERPER, n=36)                                                       # Rumpf (Röhre entlang z)
    for s in (-1, 1):
        K.ellipsoid((.22 * s, 1.27, -.62), (.07, .07, .09), KOERPER, n=16)                                                                # Hüfthöcker
        K.ellipsoid((.10 * s, 1.19, -.9), (.05, .05, .05), KOERPER, n=12)                                                                 # Sitzbeinhöcker
        x = .17 * s
        K.roehre([(x, 1.0, .5, .1, .13), (x, .82, .52, .085, .11), (x, .62, .54, .065, .08), (x, .47, .54, .05, .058), (x, .38, .54, .04, .045), (x, .2, .54, .036, .04),
                  (x, .12, .545, .042, .046), (x, .07, .55, .05, .055), (x, .035, .56, .055, .065)], BEINE, n=20)                         # Vorderbein
        x = .18 * s
        K.roehre([(x, 1.05, -.55, .11, .16), (x, .85, -.6, .095, .14), (x, .68, -.66, .07, .09), (x, .52, -.70, .05, .06), (x, .40, -.66, .04, .045), (x, .22, -.62, .036, .04),
                  (x, .12, -.61, .042, .046), (x, .07, -.60, .05, .055), (x, .035, -.595, .055, .065)], BEINE, n=20)                       # Hinterbein mit Sprunggelenk
        for z in (-.36, -.49): K.roehre([(.05 * s, .62, z, .016, .016), (.05 * s, .55, z, .013, .013)], KOERPER, n=10)                     # Zitzen
    K.ellipsoid((0, 1.29, .42), (.12, .1, .22), KOERPER, n=20)                                                                            # Widerrist
    K.ellipsoid((0, .9, .66), (.07, .17, .1), KOERPER, n=16)                                                                              # Wamme
    K.ellipsoid((0, .67, -.42), (.14, .1, .17), KOERPER, n=20)                                                                            # Euter
    K.roehre([(0, 1.25, -.88, .03, .03), (0, 1.0, -.95, .022, .022), (0, .7, -.97, .02, .02)], SCHWANZ, n=10)                              # Schwanz
    K.ellipsoid((0, .58, -.97), (.04, .1, .04), SCHWANZ, n=12)                                                                            # Quaste
    hals = HALTUNG[haltung][2]; P = fr[0]
    K.roehre(hals + [(P.x, P.y - .02, P.z, .1, .13)], HALS, n=24)                                                                         # Hals bis zum Genick
    K.tf = lambda q: lokal_zu_welt(q, fr)                                                                                                 # Kopf im Kopfrahmen (seitlich, oben, vorn)
    K.roehre([(0, 0, -.02, .10, .11), (0, -.02, .10, .115, .125), (0, -.03, .25, .10, .11), (0, -.04, .40, .085, .09), (0, -.05, .50, .09, .08), (0, -.05, .56, .085, .07)], KOPFT, n=24, quer=fr[1])
    for s in (-1, 1):
        K.ellipsoid((.15 * s, .0, .06), (.085, .03, .05), KOPFT, n=14)                                                                    # Ohren
        K.roehre([(.07 * s, .06, .02, .017, .017), (.11 * s, .1, .015, .014, .014), (.14 * s, .13, .0, .01, .01)], HOERNER, n=10)          # kurze Hörner
    K.tf = None
    return K, fr


def zubehoer(me, fr, haltung):
    """Augen, Riemen und Glocke als eigene Teile (nicht verschmolzen, scharfe Farbgrenzen)."""
    bm = bmesh.new(); bm.from_mesh(me); teile = {}
    def dazu(T, marke):
        m2 = bpy.data.meshes.new('t'); T.bm.to_mesh(m2); T.bm.free(); n0 = len(bm.faces); bm.from_mesh(m2); bpy.data.meshes.remove(m2); bm.faces.ensure_lookup_table()
        for f in bm.faces[n0:]: teile[f.index] = marke
    for s in (-1, 1):
        T = Bau(); T.tf = lambda q: lokal_zu_welt(q, fr); T.ellipsoid((.104 * s, -.005, .13), (.016, .018, .02), AUGE, n=8); dazu(T, AUGE)
    hals = HALTUNG[haltung][2]; a, b = Vector(hals[1][:3]), Vector(hals[2][:3]); c = a + (b - a) * .35; t = (b - a).normalized()
    X = Vector((1, 0, 0)); U = t.cross(X).normalized(); r1, r2 = .14, .195                                                                # Riemen um den Hals
    ring = [(c.x + X.x * r1 * math.cos(w) + U.x * r2 * math.sin(w), c.y + X.y * r1 * math.cos(w) + U.y * r2 * math.sin(w), c.z + X.z * r1 * math.cos(w) + U.z * r2 * math.sin(w), .02, .012)
            for w in [2 * math.pi * k / 16 for k in range(17)]]
    T = Bau(); T.roehre(ring, RIEMEN, n=4, schritte=1, quer=tuple(t), kappe=(0, 0)); dazu(T, RIEMEN)
    unten = c - U * r2 if (c - U * r2).y < (c + U * r2).y else c + U * r2                                                                 # tiefster Punkt des Riemens
    T = Bau(); T.roehre([(unten.x, unten.y + .005, unten.z, .03, .03), (unten.x, unten.y - .05, unten.z, .045, .045), (unten.x, unten.y - .12, unten.z, .065, .06)], GLOCKE, n=10, schritte=2); dazu(T, GLOCKE)
    bm.to_mesh(me); bm.free(); return teile


def kuh(name, haltung, ziel):
    K, fr = koerper(haltung); baum = kdtree.KDTree(len(K.punkte))
    for i, p in enumerate(K.punkte): baum.insert(p, i)
    baum.balance()
    marke = lambda p: bereich(K.marken[baum.find(p)[1]], p, fr)
    roh = K.objekt(name + '_roh'); me = remesh(roh, ziel, marke, .5); bpy.data.objects.remove(roh)
    zus = zubehoer(me, fr, haltung)
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    ca = me.color_attributes.new('bereich', 'FLOAT_COLOR', 'CORNER')
    for p in me.polygons:
        if p.index in zus: m = zus[p.index]
        else: c = sum((me.vertices[i].co for i in p.vertices), Vector()) / len(p.vertices); m = marke(Vector(S(c)))
        col = (m & 1, (m >> 1) & 1, (m >> 2) & 1, 0.0 if m & 8 else 1.0)
        for li in p.loop_indices: ca.data[li].color = col
    me.color_attributes.active_color = ca
    return o, len(me.polygons)


bpy.ops.wm.read_factory_settings(use_empty=True)
zahl = {}
for name, haltung, ziel in (('kuh_steht', 'steht', FEIN), ('kuh_grast', 'grast', FEIN), ('kuh_steht_grob', 'steht', GROB), ('kuh_grast_grob', 'grast', GROB)):
    o, n = kuh(name, haltung, ziel); zahl[name] = n
mz = lokal_zu_welt((0, -.05, .56), rahmen('grast')); print('Maul grasend bei', tuple(round(v, 3) for v in mz))
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
bpy.ops.object.select_all(action='DESELECT')
for n in zahl: bpy.data.objects[n].select_set(True)
bpy.ops.export_scene.gltf(filepath=ZIEL, export_format='GLB', use_selection=True, export_yup=True, export_apply=False, export_skins=False, export_animations=False, export_normals=True,
                          export_tangents=False, export_materials='NONE', export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True)
print('Dreiecke:', zahl, '| Datei', os.path.getsize(ZIEL), 'Bytes')
