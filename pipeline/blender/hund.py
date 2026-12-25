"""Hund für Helvetia (Begleithund an der Leine, mittelgross, genähert) -> ../../modelle/hund.glb (eigene Arbeit, per Skript in Blender gebaut).

Weicher Körper aus Röhren und Ellipsoiden (bau.py, Voxel-Remesh): Brustkorb, schlanke Taille, vier Beine mit Pfoten, Rute, Hals, Kopf mit Stop und Fang,
Schlappohren. Nase, Augen und Halsband als eigene kleine Teile. Masse wie der bisherige Hund in src/d_ent.js (Schulterhöhe etwa 0,45 m, Kopf vorn +z).
Bereiche je Fläche (Bits wie bei mensch.py), das Spiel färbt sie je Fell: 0 Fell, 1 Abzeichen (Fang, Ohren), 2 Nase, 3 Augen, 4 Halsband.
Netze: hund (fein), hund_grob (Handy).
Aufruf: python3 hund.py (Python mit dem Modul bpy) oder blender -b -P hund.py
"""
import bpy, bmesh, math, os, sys
from mathutils import Vector, kdtree

HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
from bau import Bau, remesh, rahmen, lokal_zu_welt, welt_zu_lokal, bereiche_setzen, statisch_exportieren   # gemeinsame Bauwerkzeuge (bau.py)

ZIEL = os.path.join(HIER, '..', '..', 'modelle', 'hund.glb')
FEIN, GROB = 900, 420
FELL, ABZ, NASE, AUGE, HALSBAND = range(5)
KOERPER, KOPFT, OHREN = range(3)
FR = rahmen((0, .5, .26), (0, -.15, .99))                                 # Kopfrahmen: Genick, Blick leicht nach unten


def bereich(teil, p):
    if teil == OHREN: return ABZ
    if teil == KOPFT: return ABZ if welt_zu_lokal(p, FR)[2] > .1 else FELL
    return FELL


def koerper():
    K = Bau()
    K.roehre([(0, .36, -.3, .06, .07), (0, .36, -.22, .095, .1), (0, .35, -.05, .085, .085), (0, .37, .1, .1, .11), (0, .38, .22, .085, .1)], KOERPER, n=24)   # Rumpf entlang z
    for s in (-1, 1):
        for z, hinten in ((.17, False), (-.22, True)):
            x = .055 * s; k = -.03 if hinten else 0
            K.roehre([(x, .36, z, .04, .055), (x, .22, z + k, .025, .03), (x, .12, z, .018, .02), (x, .03, z + .005, .02, .022), (x, .012, z + .02, .022, .03)], KOERPER, n=12)   # Bein mit Pfote
    K.roehre([(0, .4, -.3, .022, .022), (0, .43, -.38, .018, .018), (0, .42, -.45, .012, .012)], KOERPER, n=10)                    # Rute
    K.roehre([(0, .38, .16, .055, .065), (0, .45, .22, .05, .06), (0, .49, .26, .045, .05)], KOERPER, n=14)                         # Hals
    K.tf = lambda q: lokal_zu_welt(q, FR)
    K.roehre([(0, .01, -.02, .055, .058), (0, .0, .05, .06, .06), (0, -.025, .1, .035, .038), (0, -.03, .16, .028, .03), (0, -.03, .19, .024, .024)], KOPFT, n=16, quer=(1, 0, 0))   # Schädel, Stop, Fang
    for s in (-1, 1): K.ellipsoid((.055 * s, -.02, .03), (.012, .045, .03), OHREN, n=10)                                             # Schlappohren
    K.tf = None
    return K


def kleinteile(me):
    bm = bmesh.new(); bm.from_mesh(me); teile = {}
    def dazu(T, marke):
        m2 = bpy.data.meshes.new('t'); T.bm.to_mesh(m2); T.bm.free(); n0 = len(bm.faces); bm.from_mesh(m2); bpy.data.meshes.remove(m2); bm.faces.ensure_lookup_table()
        for f in bm.faces[n0:]: teile[f.index] = marke
    T = Bau(); T.tf = lambda q: lokal_zu_welt(q, FR); T.ellipsoid((0, -.02, .2), (.016, .013, .012), NASE, n=8); dazu(T, NASE)
    for s in (-1, 1): T = Bau(); T.tf = lambda q: lokal_zu_welt(q, FR); T.ellipsoid((.03 * s, .015, .065), (.008, .008, .007), AUGE, n=8); dazu(T, AUGE)
    a, b = Vector((0, .4, .17)), Vector((0, .45, .22)); c = a.lerp(b, .5); t = (b - a).normalized(); X = Vector((1, 0, 0)); U = t.cross(X).normalized()
    ring = [tuple(c + X * (.058 * math.cos(w)) + U * (.066 * math.sin(w))) + (.012, .006) for w in [2 * math.pi * k / 14 for k in range(15)]]
    T = Bau(); T.roehre(ring, HALSBAND, n=4, schritte=1, quer=tuple(t), kappe=(0, 0)); dazu(T, HALSBAND)
    bm.to_mesh(me); bm.free(); return teile


def hund(name, ziel):
    K = koerper(); baum = kdtree.KDTree(len(K.punkte))
    for i, p in enumerate(K.punkte): baum.insert(p, i)
    baum.balance()
    marke = lambda p: bereich(K.marken[baum.find(p)[1]], p)
    roh = K.objekt(name + '_roh'); me = remesh(roh, ziel, marke, .5); bpy.data.objects.remove(roh)
    zus = kleinteile(me)
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    bereiche_setzen(me, marke, zus)
    return len(me.polygons)


bpy.ops.wm.read_factory_settings(use_empty=True)
zahl = {n: hund(n, z) for n, z in (('hund', FEIN), ('hund_grob', GROB))}
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
statisch_exportieren(ZIEL, zahl)
print('Dreiecke:', zahl, '| Datei', os.path.getsize(ZIEL), 'Bytes')
