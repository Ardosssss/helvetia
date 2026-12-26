"""Strassenmöbel für Helvetia: Sitzbank mit und ohne Lehne, Hydrant, Abfalleimer, Briefkasten, Poller, Velobügel, Robidog -> ../../modelle/moebel.glb (Desktop und Handy).
Eigene Arbeit, per Skript in Blender gebaut, Formen genähert, keine bestimmte Bauart.

Masse und Ausrichtung wie MOEB_V in src/moebel.js (Ursprung am Boden, Vorderseite +z), damit Lage, Drehung und Anheben auf Trottoirs gleich bleiben.
Bank: Sitz aus Holzlatten, Lehne aus Latten leicht geneigt, gusseiserne Seitenteile mit Armlehnen. Hydrant: Säule mit Flansch, Kappe, zwei seitliche Abgänge, Sockel.
Abfalleimer: Pfosten mit rundem Behälter und Deckelring. Briefkasten: Pfosten mit gelbem Kasten, gewölbtem Deckel und Einwurf. Poller mit weissem Rückstrahlband.
Velobügel als gebogenes Rohr. Robidog: Pfosten, Beutelspender, Behälter.
Bereiche je Fläche (Bits wie bei mensch.py), das Spiel färbt sie je Möbel: 0 Hauptfarbe, 1 zweite Farbe, 2 dunkel, 3 hell.
Aufruf: python3 moebel.py (Python mit dem Modul bpy) oder blender -b -P moebel.py
"""
import bpy, bmesh, math, os, sys

HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
from bau import B, Netz, statisch_exportieren                                                    # gemeinsame Bauwerkzeuge (bau.py)

ZIEL = os.path.join(HIER, '..', '..', 'modelle', 'moebel.glb')
HAUPT, ZWEIT, DUNKEL, HELL = range(4)


def senkrecht(N, x, y0, y1, z, r, m, n=8, zu=(True, True)):
    N.rohr([(x, y0, z, r), (x, y1, z, r)], m, n=n, zu=zu, quer=(1, 0, 0))


def bank(name, lehne):
    N = Netz()
    for z in (-.15, -.05, .05, .15): N.kiste((0, .455, z), (.85, .022, .042), HAUPT)              # Sitzlatten
    if lehne:
        for i, y in enumerate((.6, .72, .84)):                                                    # Lehnenlatten, nach hinten geneigt
            N.kiste((0, y, -.21 - .045 * i), (.85, .045, .018), HAUPT)
    for s in (-1, 1):                                                                            # Seitenteile
        x = s * .76
        N.rohr([(x, 0, .2, .03, .025), (x, .43, .18, .03, .025)], DUNKEL, n=6, quer=(1, 0, 0))     # Vorderbein
        N.rohr([(x, 0, -.2, .03, .025), (x, .43, -.17, .03, .025)] + ([(x, .9, -.31, .025, .02)] if lehne else []), DUNKEL, n=6, quer=(1, 0, 0))   # Hinterbein mit Lehnenstütze
        N.kiste((x, .42, 0), (.03, .02, .2), DUNKEL)                                              # Sitzträger
        if lehne: N.rohr([(x, .42, .2, .022), (x, .62, .18, .022), (x, .64, -.05, .022), (x, .62, -.2, .022)], DUNKEL, n=5)   # Armlehne
    return N


def hydrant(name):
    N = Netz()
    senkrecht(N, 0, 0, .05, 0, .13, DUNKEL, 8)                                                   # Sockel
    senkrecht(N, 0, .05, .7, 0, .11, HAUPT, 8)                                                   # Säule
    senkrecht(N, 0, .7, .76, 0, .14, HAUPT, 8)                                                   # Flansch
    N.kugel((0, .76, 0), (.12, .14, .12), HELL, n=8)                                             # Kappe
    senkrecht(N, 0, .9, .95, 0, .025, HELL, 6)                                                    # Betätigung
    for s in (-1, 1):                                                                            # seitliche Abgänge mit Kupplung
        N.rohr([(s * .1, .5, 0, .045), (s * .2, .5, 0, .045)], HELL, n=6)
        N.rohr([(s * .2, .5, 0, .06), (s * .235, .5, 0, .06)], HELL, n=6)
    return N


def abfall(name):
    N = Netz()
    senkrecht(N, 0, 0, .9, 0, .035, ZWEIT, 6)                                                     # Pfosten
    N.rohr([(0, .5, .22, .19), (0, 1.03, .22, .21)], HAUPT, n=12, quer=(1, 0, 0), zu=(True, False))   # Behälter, leicht konisch
    N.rohr([(0, 1.03, .22, .215), (0, 1.07, .22, .215)], DUNKEL, n=12, quer=(1, 0, 0))            # Deckelring
    N.kiste((0, .78, .06), (.04, .05, .04), ZWEIT)                                                # Halter
    return N


def post(name):
    N = Netz()
    N.kiste((0, .48, 0), (.04, .48, .04), ZWEIT)                                                  # Pfosten
    N.kiste((0, 1.12, .05), (.21, .23, .15), HAUPT)                                               # Kasten
    N.rohr([(-.21, 1.35, .05, .15, .06), (.21, 1.35, .05, .15, .06)], HAUPT, n=10, quer=(0, 1, 0))   # gewölbter Deckel
    N.kiste((0, 1.28, .205), (.15, .015, .01), DUNKEL)                                            # Einwurf
    N.kiste((0, 1.0, .205), (.08, .05, .008), HELL)                                               # Schild Leerung
    return N


def poller(name):
    N = Netz()
    senkrecht(N, 0, 0, .74, 0, .1, HAUPT, 8, zu=(True, False))
    senkrecht(N, 0, .74, .82, 0, .102, HELL, 8, zu=(False, False))                                # Rückstrahlband
    senkrecht(N, 0, .82, .86, 0, .1, HAUPT, 8, zu=(False, False))
    N.kugel((0, .86, 0), (.1, .05, .1), HAUPT, n=8)                                              # runder Kopf
    return N


def velobuegel(name):
    N = Netz()
    r, x, y = .12, .3, .8
    P = [(-x, 0, 0, .025), (-x, y - r, 0, .025)] + [(-x + r - r * math.cos(a), y - r + r * math.sin(a), 0, .025) for a in (math.pi / 6, math.pi / 3)] + [(-x + r, y, 0, .025), (x - r, y, 0, .025)]
    P += [(x - r + r * math.cos(a), y - r + r * math.sin(a), 0, .025) for a in (math.pi / 3, math.pi / 6)] + [(x, y - r, 0, .025), (x, 0, 0, .025)]
    N.rohr(P, HAUPT, n=6, quer=(0, 0, 1))
    return N


def robidog(name):
    N = Netz()
    N.kiste((0, .62, -.05), (.035, .62, .035), HAUPT)                                             # Pfosten
    N.kiste((0, 1.12, .05), (.13, .18, .07), HAUPT); N.kiste((0, 1.2, .122), (.1, .025, .004), HELL)   # Beutelspender mit Bild
    N.rohr([(0, .4, .17, .15, .14), (0, .85, .17, .15, .14)], HAUPT, n=10, quer=(1, 0, 0))         # Behälter
    N.rohr([(0, .85, .17, .155, .145), (0, .88, .17, .155, .145)], DUNKEL, n=10, quer=(1, 0, 0))   # Deckel
    return N


bpy.ops.wm.read_factory_settings(use_empty=True)
zahl = {}
for name, fn in (('bank', lambda n: bank(n, True)), ('bank0', lambda n: bank(n, False)), ('hydrant', hydrant), ('abfall', abfall), ('post', post), ('poller', poller), ('velobuegel', velobuegel), ('robidog', robidog)):
    N = fn(name); bmesh.ops.recalc_face_normals(N.bm, faces=list(N.bm.faces)); zahl[name] = N.objekt(name)
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
statisch_exportieren(ZIEL, list(zahl))                                                           # eine Datei für Desktop und Handy (kleine Netze)
print('Dreiecke:', zahl, '| Datei', os.path.getsize(ZIEL), 'Bytes')
