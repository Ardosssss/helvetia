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
import bpy, math, os, sys
from mathutils import Vector, kdtree

HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
from bau import Bau, remesh, rahmen as kopfrahmen, lokal_zu_welt, welt_zu_lokal, tier_zubehoer, bereiche_setzen, statisch_exportieren   # gemeinsame Bauwerkzeuge (bau.py)

ZIEL = os.path.join(HIER, '..', '..', 'modelle', 'kuh.glb')
FEIN, GROB = 1500, 650                                                   # Zieldreiecke des Körpers
FELL, BAUCH, BEIN, KOPF, MAUL, KLAUE, HORN, EUTER, AUGE, GLOCKE, RIEMEN, QUASTE, FLECK, BLESSE = range(14)
KOERPER, BEINE, HALS, KOPFT, HOERNER, SCHWANZ = range(6)                 # Körperteile
HALTUNG = {                                                              # Genick, Blickrichtung (zum Maul), Halsachse
    'steht': ((0, 1.36, 1.0), (0, -.45, .9), [(0, 1.06, .52, .13, .19), (0, 1.17, .74, .125, .18), (0, 1.28, .92, .11, .15)]),
    'grast': ((0, .62, 1.17), (0, -1, .2), [(0, 1.08, .52, .13, .19), (0, .95, .8, .125, .17), (0, .73, 1.08, .11, .14)])}


def rahmen(haltung): return kopfrahmen(*HALTUNG[haltung][:2])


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


def kuh(name, haltung, ziel):
    K, fr = koerper(haltung); baum = kdtree.KDTree(len(K.punkte))
    for i, p in enumerate(K.punkte): baum.insert(p, i)
    baum.balance()
    marke = lambda p: bereich(K.marken[baum.find(p)[1]], p, fr)
    roh = K.objekt(name + '_roh'); me = remesh(roh, ziel, marke, .5); bpy.data.objects.remove(roh)
    hals = HALTUNG[haltung][2]
    zus = tier_zubehoer(me, fr, (hals[1][:3], hals[2][:3]), ((.104, -.005, .13), (.016, .018, .02)), (.14, .195), .065, (AUGE, RIEMEN, GLOCKE))   # Augen, Riemen, Glocke
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    bereiche_setzen(me, marke, zus)
    return o, len(me.polygons)


bpy.ops.wm.read_factory_settings(use_empty=True)
zahl = {}
for name, haltung, ziel in (('kuh_steht', 'steht', FEIN), ('kuh_grast', 'grast', FEIN), ('kuh_steht_grob', 'steht', GROB), ('kuh_grast_grob', 'grast', GROB)):
    o, n = kuh(name, haltung, ziel); zahl[name] = n
mz = lokal_zu_welt((0, -.05, .56), rahmen('grast')); print('Maul grasend bei', tuple(round(v, 3) for v in mz))
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
statisch_exportieren(ZIEL, zahl)
print('Dreiecke:', zahl, '| Datei', os.path.getsize(ZIEL), 'Bytes')
