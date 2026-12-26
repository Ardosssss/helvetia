"""Murmeltier für Helvetia: aufrecht (Männchen machend) und auf allen vieren -> ../../modelle/murmeltier.glb (eigene Arbeit, per Skript in Blender gebaut).

Weicher, birnenförmiger Körper aus Röhren und Ellipsoiden (bau.py, Voxel-Remesh): heller Bauch, runder Kopf mit kleinen Ohren und dunkler Schnauze,
kurze Vorderpfoten, kurzer buschiger Schwanz mit dunkler Spitze. Augen als eigene kleine Teile. Masse wie das bisherige Murmeltier in src/kuehe.js.
Bereiche je Fläche (Bits wie bei mensch.py), das Spiel färbt sie: 0 Fell, 1 Bauch, 2 Schnauze, 3 Augen, 4 Schwanzspitze und Pfoten.
Netze: mt_sitz, mt_lauf (fein) und mt_sitz_grob, mt_lauf_grob (Handy).
Aufruf: python3 murmeltier.py (Python mit dem Modul bpy) oder blender -b -P murmeltier.py
"""
import bpy, bmesh, os, sys
from mathutils import kdtree

HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
from bau import Bau, remesh, rahmen, lokal_zu_welt, welt_zu_lokal, bereiche_setzen, statisch_exportieren   # gemeinsame Bauwerkzeuge (bau.py)

ZIEL = os.path.join(HIER, '..', '..', 'modelle', 'murmeltier.glb')
KOERPER, KOPFT, DUNKEL = range(3)


def murmeltier(sitz):
    K = Bau()
    if sitz:                                                                                                                  # aufrecht: Körper senkrecht, Kopf oben, Blick nach vorn
        fr = rahmen((0, .44, .01), (0, -.1, 1))
        K.roehre([(0, .02, -.02, .09, .08), (0, .1, -.01, .12, .11), (0, .22, .0, .11, .1), (0, .33, .01, .085, .08), (0, .4, .01, .06, .06)], KOERPER, n=20)
        for s in (-1, 1): K.roehre([(.05 * s, .3, .07, .02, .02), (.045 * s, .24, .1, .016, .016), (.04 * s, .21, .1, .014, .014)], DUNKEL, n=8)   # Vorderpfoten vor der Brust
        K.roehre([(0, .04, -.1, .03, .03), (0, .03, -.17, .028, .028), (0, .025, -.22, .022, .022)], DUNKEL, n=8)                                  # Schwanz am Boden
        bauch = lambda p: p[2] > .04 and .06 < p[1] < .36
    else:                                                                                                                     # auf allen vieren: Körper waagrecht
        fr = rahmen((0, .17, .2), (0, -.2, .98))
        K.roehre([(0, .1, -.24, .07, .06), (0, .11, -.14, .11, .09), (0, .11, .0, .11, .095), (0, .12, .14, .09, .085), (0, .14, .2, .06, .06)], KOERPER, n=20)
        for s in (-1, 1):
            for z in (.12, -.14): K.roehre([(.07 * s, .08, z, .025, .025), (.07 * s, .02, z + .01, .02, .02)], DUNKEL, n=8)                      # kurze Beine
        K.roehre([(0, .12, -.28, .028, .028), (0, .1, -.34, .026, .026), (0, .09, -.4, .02, .02)], DUNKEL, n=8)                                    # Schwanz
        bauch = lambda p: p[1] < .06 and abs(p[0]) < .07
    K.tf = lambda q: lokal_zu_welt(q, fr)
    K.ellipsoid((0, .01, .04), (.06, .055, .065), KOPFT, n=14)                                                                                     # Kopf
    K.ellipsoid((0, -.008, .095), (.032, .028, .03), KOPFT, n=10)                                                                                  # Schnauze
    for s in (-1, 1): K.ellipsoid((.045 * s, .05, .02), (.016, .014, .01), KOPFT, n=8)                                                            # kleine Ohren
    K.tf = None
    def bereich(teil, p):
        if teil == DUNKEL: return 4 if (p[1] < .06 or not sitz) and abs(p[0]) < .03 and p[2] < -.15 else 4 if p[1] < .03 or (sitz and p[1] < .32 and p[2] > .05) else 0
        if teil == KOPFT: return 2 if welt_zu_lokal(p, fr)[2] > .09 else 0
        return 1 if bauch(p) else 0
    return K, fr, bereich


def bauen(name, sitz, ziel):
    K, fr, bereich = murmeltier(sitz); baum = kdtree.KDTree(len(K.punkte))
    for i, p in enumerate(K.punkte): baum.insert(p, i)
    baum.balance()
    marke = lambda p: bereich(K.marken[baum.find(p)[1]], p)
    roh = K.objekt(name + '_roh'); me = remesh(roh, ziel, marke, .5); bpy.data.objects.remove(roh)
    bm = bmesh.new(); bm.from_mesh(me); zus = {}
    for s in (-1, 1):
        T = Bau(); T.tf = lambda q: lokal_zu_welt(q, fr); T.ellipsoid((.033 * s, .022, .085), (.008, .008, .007), 3, n=8)
        m2 = bpy.data.meshes.new('t'); T.bm.to_mesh(m2); T.bm.free(); n0 = len(bm.faces); bm.from_mesh(m2); bpy.data.meshes.remove(m2); bm.faces.ensure_lookup_table()
        for f in bm.faces[n0:]: zus[f.index] = 3
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    bereiche_setzen(me, marke, zus)
    return len(me.polygons)


bpy.ops.wm.read_factory_settings(use_empty=True)
zahl = {n: bauen(n, s, z) for n, s, z in (('mt_sitz', True, 500), ('mt_lauf', False, 500), ('mt_sitz_grob', True, 240), ('mt_lauf_grob', False, 240))}
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
statisch_exportieren(ZIEL, zahl)
print('Dreiecke:', zahl, '| Datei', os.path.getsize(ZIEL), 'Bytes')
