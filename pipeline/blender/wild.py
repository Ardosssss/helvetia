"""Wildtiere für Helvetia: Reh, Gämse und Steinbock in zwei Haltungen (sichernd, äsend) -> ../../modelle/wild.glb (eigene Arbeit, per Skript in Blender gebaut).

Ein gemeinsamer Huftierkörper (bau.py: Röhren, Ellipsoide, Voxel-Remesh) mit Massen und Merkmalen je Art (genähert):
  Reh: schlank, Widerrist 0,75 m, grosse Lauscher, weisser Spiegel am Hinterteil, kurzer Wedel.
  Gämse: Widerrist 0,82 m, dunkler Aalstrich, helles Gesicht mit dunklen Streifen, kurze schwarze Krucken (hakenförmig).
  Steinbock: kräftig, Widerrist 0,93 m, heller Bauch, Kinnbart, grosse nach hinten gebogene Hörner mit Wülsten.
  Sichernd mit erhobenem Kopf, äsend mit dem Äser am Boden (Kopfrahmen wie bei Kuh und Schaf). Augen als eigene kleine Teile.
Bereiche je Fläche (Bits wie bei mensch.py), das Spiel (src/wild.js) färbt sie je Art:
  0 Fell, 1 Unterbein, 2 Kopf, 3 Äser, 4 Horn, 5 Spiegel, 6 Aalstrich, 7 Bauch, 8 Gesichtsstreifen, 9 Augen, 10 Schalen, 11 Bart.
Netze: reh_steht, reh_aest, gams_steht, gams_aest, stein_steht, stein_aest (Handy: dieselben mit _grob).
Aufruf: python3 wild.py (Python mit dem Modul bpy) oder blender -b -P wild.py
"""
import bpy, math, os, sys
from mathutils import Vector, kdtree

HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
from bau import Bau, remesh, rahmen, lokal_zu_welt, welt_zu_lokal, bereiche_setzen, statisch_exportieren   # gemeinsame Bauwerkzeuge (bau.py)
import bmesh

ZIEL = os.path.join(HIER, '..', '..', 'modelle', 'wild.glb')
FEIN, GROB = 1100, 500
FELL, UBEIN, KOPF, AESER, HORN, SPIEGEL, AAL, BAUCH, STREIF, AUGE, SCHALE, BART = range(12)
RUMPF, BEINE, HALS, KOPFT, HOERNER, WEDEL = range(6)
ART = {   # Massstab, Bodenfreiheit (Bauch), Rumpfhöhe, Rumpfbreite halb, Halslänge, Kopflänge, Lauscher
    'reh': dict(g=1.0, h=.45, rh=.30, b=.15, kl=.22, ohr=(.075, .02, .045)),
    'gams': dict(g=1.0, h=.50, rh=.32, b=.16, kl=.22, ohr=(.055, .016, .03)),
    'stein': dict(g=1.12, h=.55, rh=.38, b=.19, kl=.24, ohr=(.05, .016, .03))}


def haltung(art, h):
    A = ART[art]; g = A['g']; top = A['h'] + A['rh']
    if h == 'steht': P, F = (0, top + .24 * g, .5 * g), (0, -.35, .94)                                                                 # sichernd: Kopf hoch
    else: P, F = (0, .3 * g, .66 * g), (0, -1, .22)                                                                                    # äsend: Äser am Boden
    a = Vector((0, top - .06, .3 * g)); b = Vector(P); m = a.lerp(b, .5) + Vector((0, .04 if h == 'steht' else -.02, .03))
    return P, F, [(a.x, a.y, a.z, .07 * g, .1 * g), (m.x, m.y, m.z, .062 * g, .085 * g), (b.x, b.y - .01, b.z - .02, .055 * g, .07 * g)]


def bereich(art, teil, p, fr):
    A = ART[art]; g = A['g']; x, y, z = p; top = A['h'] + A['rh']
    if teil == BEINE: return SCHALE if y < .035 else UBEIN if y < A['h'] * .8 else FELL
    if teil == HOERNER: return HORN
    if teil == WEDEL: return SPIEGEL if art == 'reh' else FELL
    if teil == KOPFT:
        a, b, c = welt_zu_lokal(p, fr)
        if art == 'stein' and b < -.06 and c > A['kl'] * .55: return BART
        if c > A['kl'] * .82: return AESER
        if art == 'gams' and .035 < abs(a) < .06 and .03 < c < A['kl'] * .8: return STREIF
        return KOPF
    if teil == HALS: return FELL
    if art == 'reh' and z < -.45 * g and y > A['h'] + A['rh'] * .3 and abs(x) < .1: return SPIEGEL                                          # Spiegel nur am hinteren Ende
    if art == 'gams' and y > top - .035 and abs(x) < .035: return AAL
    if art == 'stein' and y < A['h'] + .1: return BAUCH
    return FELL


def koerper(art, h):
    A = ART[art]; g = A['g']; K = Bau(); P, F, hals = haltung(art, h); fr = rahmen(P, F); y0, rh, b = A['h'], A['rh'], A['b'] * g; ym = y0 + rh / 2
    K.roehre([(0, ym + .02, -.5 * g, b * .55, rh * .42), (0, ym + .01, -.4 * g, b * .92, rh * .5), (0, ym, -.15 * g, b, rh * .52), (0, ym, .12 * g, b * .97, rh * .5),
              (0, ym + .02, .32 * g, b * .85, rh * .5), (0, ym + .04, .44 * g, b * .55, rh * .4)], RUMPF, n=28)                            # Rumpf entlang z
    K.ellipsoid((0, y0 + rh * .88, .3 * g), (b * .6, rh * .25, .15 * g), RUMPF, n=14)                                                     # Widerrist
    for s in (-1, 1):
        for z, hinten in ((.32 * g, False), (-.36 * g, True)):
            x = .085 * s * g; k = -.04 * g if hinten else 0                                                                               # Sprunggelenk hinten zurück
            K.roehre([(x, y0 + rh * .4, z, .055 * g, .07 * g), (x, y0, z + k * .3, .04 * g, .05 * g), (x, y0 * .55, z + k, .022 * g, .026 * g), (x, y0 * .25, z, .018 * g, .02 * g),
                      (x, .03, z + .01, .022 * g, .028 * g)], BEINE, n=12)                                                               # Bein mit Schale
    K.roehre([(0, ym + rh * .3, -.5 * g, .025, .03), (0, ym + rh * .15, -.55 * g, .02, .025)], WEDEL, n=10)                                 # Wedel
    K.roehre(hals, HALS, n=16)
    K.tf = lambda q: lokal_zu_welt(q, fr); kl = A['kl'] * g
    K.roehre([(0, 0, -.02, .06 * g, .065 * g), (0, -.01, kl * .3, .065 * g, .07 * g), (0, -.025, kl * .65, .045 * g, .05 * g), (0, -.035, kl * .95, .032 * g, .035 * g), (0, -.035, kl * 1.05, .028 * g, .028 * g)],
             KOPFT, n=16, quer=(1, 0, 0))
    o = A['ohr']
    for s in (-1, 1): K.ellipsoid((.07 * s * g, .06 * g, .03 * g), (o[0] * g, o[2] * g, o[1] * g), KOPFT, n=10)                             # Lauscher (aufgestellt)
    if art == 'stein': K.roehre([(0, -.07, kl * .7, .02, .02), (0, -.13, kl * .78, .014, .014)], KOPFT, n=8)                                # Kinnbart
    if art == 'gams':
        for s in (-1, 1): K.roehre([(.025 * s, .05, .05, .011, .011), (.028 * s, .16, .055, .01, .01), (.028 * s, .19, .02, .008, .008), (.028 * s, .17, -.01, .006, .006)], HOERNER, n=8)   # Krucken
    if art == 'stein':
        for s in (-1, 1):                                                                                                                 # Hörner mit Wülsten, nach hinten gebogen
            ks = []
            for i in range(9):
                w = i / 8 * 2.3; ks.append((s * (.03 + i * .011), .05 + math.sin(w) * .3, .05 - (1 - math.cos(w)) * .25, (.03 - i * .0025) * (1.12 if i % 2 else 1), (.024 - i * .002)))
            K.roehre(ks, HOERNER, n=10, schritte=3)
    K.tf = None
    return K, fr


def augen(me, fr, art):
    A = ART[art]; g = A['g']; bm = bmesh.new(); bm.from_mesh(me); teile = {}
    for s in (-1, 1):
        T = Bau(); T.tf = lambda q: lokal_zu_welt(q, fr); T.ellipsoid((.056 * s * g, .012, A['kl'] * g * .32), (.012 * g, .013 * g, .014 * g), AUGE, n=8)
        m2 = bpy.data.meshes.new('t'); T.bm.to_mesh(m2); T.bm.free(); n0 = len(bm.faces); bm.from_mesh(m2); bpy.data.meshes.remove(m2); bm.faces.ensure_lookup_table()
        for f in bm.faces[n0:]: teile[f.index] = AUGE
    bm.to_mesh(me); bm.free(); return teile


def tier(name, art, h, ziel):
    K, fr = koerper(art, h); baum = kdtree.KDTree(len(K.punkte))
    for i, p in enumerate(K.punkte): baum.insert(p, i)
    baum.balance()
    marke = lambda p: bereich(art, K.marken[baum.find(p)[1]], p, fr)
    roh = K.objekt(name + '_roh'); me = remesh(roh, ziel, marke, .5); bpy.data.objects.remove(roh)
    zus = augen(me, fr, art)
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    bereiche_setzen(me, marke, zus)
    return len(me.polygons)


bpy.ops.wm.read_factory_settings(use_empty=True)
zahl = {}
for art in ART:
    for h in ('steht', 'aest'):
        for stufe, ziel in (('', FEIN), ('_grob', GROB)): zahl[art + '_' + h + stufe] = tier(art + '_' + h + stufe, art, h, ziel)
for art in ART:
    P, F, _ = haltung(art, 'aest'); A = ART[art]; print(art, 'Äser äsend bei', tuple(round(v, 3) for v in lokal_zu_welt((0, -.035, A['kl'] * A['g'] * 1.05), rahmen(P, F))))
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
statisch_exportieren(ZIEL, zahl)
print('Dreiecke:', zahl, '| Datei', os.path.getsize(ZIEL), 'Bytes')
