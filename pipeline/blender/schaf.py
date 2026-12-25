"""Schaf für Helvetia: wolliger Körper in zwei Haltungen (stehend, grasend) -> ../../modelle/schaf.glb (eigene Arbeit, per Skript in Blender gebaut).

Ablauf wie bei Kuh und Menschenfigur (bau.py): Die Wolle besteht aus einem Grundkörper und 40 Wollbuckeln, die das Voxel-Remesh zu einem buschigen Vlies verschmilzt.
  Dünne Beine mit Klauen, kurzer Wollschwanz, wolliger Hals, Kopf mit hängenden Ohren und dunklerem Maul im Kopfrahmen (wie bei der Kuh). Augen, Riemen und Glocke als eigene kleine Teile.
Bereiche je Fläche (Eckfarbe, Bits wie bei mensch.py), das Spiel (src/kuehe.js) färbt sie je Rasse (weisses Alpenschaf, schwarzbraunes Bergschaf):
  0 Wolle, 1 Kopf, 2 Unterbein, 3 Klauen, 4 Maul, 5 Augen, 6 Glocke, 7 Riemen.
Netze: schaf_steht, schaf_grast (fein, Desktop) und schaf_steht_grob, schaf_grast_grob (Handy). Masse wie das bisherige Schaf (Rücken etwa 0,88 m).
Aufruf: python3 schaf.py (Python mit dem Modul bpy) oder blender -b -P schaf.py
"""
import bpy, math, os, sys
from mathutils import Vector, kdtree

HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
from bau import Bau, remesh, rahmen, lokal_zu_welt, welt_zu_lokal, tier_zubehoer, bereiche_setzen, statisch_exportieren   # gemeinsame Bauwerkzeuge (bau.py)

ZIEL = os.path.join(HIER, '..', '..', 'modelle', 'schaf.glb')
FEIN, GROB = 1100, 500                                                   # Zieldreiecke des Körpers
WOLLE, KOPF, BEIN, KLAUE, MAUL, AUGE, GLOCKE, RIEMEN = range(8)
KOERPER, BEINE, HALS, KOPFT = range(4)
HALTUNG = {                                                              # Genick, Blickrichtung (zum Maul), Halsachse
    'steht': ((0, .84, .5), (0, -.35, .94), [(0, .66, .3, .1, .12), (0, .74, .4, .095, .115), (0, .82, .48, .08, .095)]),
    'grast': ((0, .34, .6), (0, -1, .25), [(0, .66, .3, .1, .12), (0, .55, .45, .095, .11), (0, .4, .57, .08, .09)])}


def bereich(teil, p, fr):
    x, y, z = p
    if teil == BEINE: return KLAUE if y < .045 else BEIN if y < .40 else WOLLE
    if teil == KOPFT: return MAUL if welt_zu_lokal(p, fr)[2] > .19 else KOPF
    return WOLLE


def koerper(haltung):
    K = Bau(); P, F, hals = HALTUNG[haltung]; fr = rahmen(P, F)
    K.ellipsoid((0, .62, -.03), (.2, .2, .46), KOERPER, n=24)                                                                             # Grundkörper
    for i in range(40):                                                                                                                   # Wollbuckel auf der Oberfläche (fester Zufall)
        u = (math.sin(i * 12.9898) * 43758.5453) % 1; v = (math.sin(i * 78.233) * 12345.678) % 1
        w = 2 * math.pi * u; h = .15 + .85 * v; r = .085 + .03 * ((i * 7) % 5) / 4
        cx, cy, cz = .19 * math.cos(w) * math.sqrt(1 - (h * 2 - 1) ** 2 * .3), .62 + .19 * math.sin(w), -.48 + .9 * h
        if cy < .45: cy = .45 + (.45 - cy) * .3                                                                                           # Bauch flacher
        K.ellipsoid((cx, cy, cz), (r, r * .9, r), KOERPER, n=12)
    K.ellipsoid((0, .68, -.52), (.05, .08, .05), KOERPER, n=10)                                                                           # Wollschwanz
    for s in (-1, 1):
        for z in (.32, -.36):
            x = .11 * s; K.roehre([(x, .5, z, .05, .055), (x, .4, z, .03, .033), (x, .22, z, .024, .026), (x, .08, z, .022, .024), (x, .035, z + .005, .03, .036)], BEINE, n=14)
    K.roehre(hals + [(P[0], P[1] - .01, P[2], .07, .085)], HALS, n=18)                                                                     # wolliger Hals
    K.tf = lambda q: lokal_zu_welt(q, fr)
    K.roehre([(0, 0, -.02, .07, .075), (0, -.01, .06, .075, .08), (0, -.02, .15, .06, .065), (0, -.03, .22, .045, .05), (0, -.03, .26, .04, .04)], KOPFT, n=18, quer=(1, 0, 0))
    for s in (-1, 1): K.ellipsoid((.09 * s, -.01, .05), (.06, .018, .03), KOPFT, n=12)                                                     # hängende Ohren
    K.tf = None
    return K, fr, hals


def schaf(name, haltung, ziel):
    K, fr, hals = koerper(haltung); baum = kdtree.KDTree(len(K.punkte))
    for i, p in enumerate(K.punkte): baum.insert(p, i)
    baum.balance()
    marke = lambda p: bereich(K.marken[baum.find(p)[1]], p, fr)
    roh = K.objekt(name + '_roh'); me = remesh(roh, ziel, marke, .5); bpy.data.objects.remove(roh)
    zus = tier_zubehoer(me, fr, (hals[1][:3], hals[2][:3]), ((.068, .0, .09), (.011, .012, .013)), (.1, .12), .035, (AUGE, RIEMEN, GLOCKE))
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    bereiche_setzen(me, marke, zus)
    return len(me.polygons)


bpy.ops.wm.read_factory_settings(use_empty=True)
zahl = {}
for name, haltung, ziel in (('schaf_steht', 'steht', FEIN), ('schaf_grast', 'grast', FEIN), ('schaf_steht_grob', 'steht', GROB), ('schaf_grast_grob', 'grast', GROB)):
    zahl[name] = schaf(name, haltung, ziel)
print('Maul grasend bei', tuple(round(v, 3) for v in lokal_zu_welt((0, -.03, .26), rahmen(*HALTUNG['grast'][:2]))))
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
statisch_exportieren(ZIEL, zahl)
print('Dreiecke:', zahl, '| Datei', os.path.getsize(ZIEL), 'Bytes')
