"""Wasservögel für Helvetia: Höckerschwan und Stockente schwimmend -> ../../modelle/wasservoegel.glb (eigene Arbeit, per Skript in Blender gebaut).

Weiche Körper aus Röhren und Ellipsoiden (bau.py, Voxel-Remesh), Ursprung an der Wasserfläche (y = 0), der Körper liegt etwas im Wasser.
  Höckerschwan: langer Körper mit leicht angehobenen Flügeln, S-förmiger Hals, Kopf mit orangem Schnabel und schwarzem Höcker.
  Stockente: rundlicher Körper mit angehobenem Schwanz, kurzer Hals, runder Kopf, flacher Schnabel. Ein Netz für Erpel und Weibchen, gefärbt im Spiel.
Bereiche je Fläche (Bits wie bei mensch.py), das Spiel (src/voegel.js) färbt sie:
  Schwan: 0 Gefieder, 1 Schnabel, 2 Höcker und Gesicht, 3 Augen.
  Ente: 0 Körper, 1 Brust, 2 Rücken, 3 Kopf, 4 Halsring, 5 Schnabel, 6 Schwanz, 7 Augen.
Netze: schwan, ente (fein) und schwan_grob, ente_grob (Handy). Masse wie die bisherigen Vögel in src/voegel.js.
Aufruf: python3 wasservoegel.py (Python mit dem Modul bpy) oder blender -b -P wasservoegel.py
"""
import bpy, bmesh, math, os, sys
from mathutils import Vector, kdtree

HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
from bau import Bau, remesh, rahmen, lokal_zu_welt, welt_zu_lokal, bereiche_setzen, statisch_exportieren   # gemeinsame Bauwerkzeuge (bau.py)

ZIEL = os.path.join(HIER, '..', '..', 'modelle', 'wasservoegel.glb')
KOERPER, HALS, KOPFT = range(3)


def schwan():
    K = Bau(); fr = rahmen((0, .86, .37), (0, -.12, .99))
    K.roehre([(0, .06, -.52, .08, .07), (0, .1, -.42, .2, .14), (0, .1, -.15, .24, .17), (0, .1, .15, .22, .16), (0, .12, .36, .14, .13)], KOERPER, n=26)   # Körper entlang z
    for s in (-1, 1): K.ellipsoid((.1 * s, .2, -.1), (.13, .07, .3), KOERPER, n=16)                                                             # leicht angehobene Flügel
    K.roehre([(0, .18, .3, .07, .08), (0, .42, .39, .05, .055), (0, .62, .34, .045, .045), (0, .8, .33, .04, .04), (0, .88, .36, .038, .038)], HALS, n=14)   # S-förmiger Hals
    K.tf = lambda q: lokal_zu_welt(q, fr)
    K.roehre([(0, 0, -.02, .042, .045), (0, .0, .05, .045, .045), (0, -.01, .1, .03, .03), (0, -.02, .17, .022, .02), (0, -.025, .22, .015, .012)], KOPFT, n=14, quer=(1, 0, 0))   # Kopf und Schnabel
    K.ellipsoid((0, .015, .1), (.018, .022, .02), KOPFT, n=10)                                                                                    # Höcker
    K.tf = None
    def bereich(teil, p):
        if teil != KOPFT: return 0
        a, b, c = welt_zu_lokal(p, fr)
        if c > .08 and b > .0 and c < .125: return 2
        if c > .095: return 1
        return 2 if c > .07 and abs(a) < .03 else 0
    return K, fr, bereich, ((.034, .008, .045), (.007, .007, .007)), 3


def ente():
    K = Bau(); fr = rahmen((0, .31, .2), (0, -.08, 1))
    K.roehre([(0, .07, -.29, .03, .03), (0, .05, -.22, .09, .07), (0, .04, -.08, .13, .1), (0, .04, .08, .125, .1), (0, .07, .18, .08, .08)], KOERPER, n=22)   # Körper, Schwanz angehoben
    K.roehre([(0, .1, .16, .045, .05), (0, .2, .19, .038, .04), (0, .28, .2, .036, .036)], HALS, n=12)                                                  # Hals
    K.tf = lambda q: lokal_zu_welt(q, fr)
    K.ellipsoid((0, .01, .03), (.042, .045, .055), KOPFT, n=14)                                                                                    # runder Kopf
    K.roehre([(0, -.005, .07, .022, .012), (0, -.01, .1, .022, .009), (0, -.012, .13, .019, .006)], KOPFT, n=10, quer=(1, 0, 0))                     # flacher Schnabel
    K.tf = None
    def bereich(teil, p):
        x, y, z = p
        if teil == KOPFT: return 5 if welt_zu_lokal(p, fr)[2] > .075 else 3
        if teil == HALS: return 4 if .17 < y < .2 else 3 if y > .2 else 1
        if z < -.2: return 6
        if y > .1 and z < .1: return 2
        if z > .08 and y < .12: return 1
        return 0
    return K, fr, bereich, ((.034, .015, .04), (.007, .007, .007)), 7


def vogel(name, bau, ziel):
    K, fr, bereich, auge, AUGE = bau(); baum = kdtree.KDTree(len(K.punkte))
    for i, p in enumerate(K.punkte): baum.insert(p, i)
    baum.balance()
    marke = lambda p: bereich(K.marken[baum.find(p)[1]], p)
    roh = K.objekt(name + '_roh'); me = remesh(roh, ziel, marke, .5); bpy.data.objects.remove(roh)
    bm = bmesh.new(); bm.from_mesh(me); zus = {}
    for s in (-1, 1):
        T = Bau(); T.tf = lambda q: lokal_zu_welt(q, fr); (ax, ay, az), r = auge; T.ellipsoid((ax * s, ay, az), r, AUGE, n=8)
        m2 = bpy.data.meshes.new('t'); T.bm.to_mesh(m2); T.bm.free(); n0 = len(bm.faces); bm.from_mesh(m2); bpy.data.meshes.remove(m2); bm.faces.ensure_lookup_table()
        for f in bm.faces[n0:]: zus[f.index] = AUGE
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    bereiche_setzen(me, marke, zus)
    return len(me.polygons)


bpy.ops.wm.read_factory_settings(use_empty=True)
zahl = {}
for name, bau, ziel in (('schwan', schwan, 800), ('schwan_grob', schwan, 380), ('ente', ente, 520), ('ente_grob', ente, 260)): zahl[name] = vogel(name, bau, ziel)
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
statisch_exportieren(ZIEL, zahl)
print('Dreiecke:', zahl, '| Datei', os.path.getsize(ZIEL), 'Bytes')
