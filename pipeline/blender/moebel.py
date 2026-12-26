"""Strassenmöbel für Helvetia: Sitzbank mit und ohne Lehne, Hydrant, Abfalleimer, Briefkasten, Poller, Velobügel, Robidog -> ../../modelle/moebel.glb (Desktop und Handy).
Eigene Arbeit, per Skript in Blender gebaut, Formen genähert, keine bestimmte Bauart.

Masse und Ausrichtung wie MOEB_V in src/moebel.js (Ursprung am Boden, Vorderseite +z), damit Lage, Drehung und Anheben auf Trottoirs gleich bleiben.
Bank: Sitz aus Holzlatten, Lehne aus Latten leicht geneigt, gusseiserne Seitenteile mit Armlehnen. Hydrant: Säule mit Flansch, Kappe, zwei seitliche Abgänge, Sockel.
Abfalleimer: Pfosten mit rundem Behälter und Deckelring. Briefkasten: Pfosten mit gelbem Kasten, gewölbtem Deckel und Einwurf. Poller mit weissem Rückstrahlband.
Velobügel als gebogenes Rohr. Robidog: Pfosten, Beutelspender, Behälter.
Wartehalle mit Glaswänden, Sammelcontainer, Parkuhr, Billett-, Verkaufs- und Ladeautomat, Picknicktisch, Infotafel, Hochsitz.
Strassenlampe: Mast (Höhe 1, im Spiel auf die Masthöhe gestreckt), Mastfuss, Ausleger mit Leuchtengehäuse, Leuchtfläche (leuchtet nachts); Wandleuchte mit Arm und Laterne.
Bereiche je Fläche (Bits wie bei mensch.py), das Spiel färbt sie je Möbel: 0 Hauptfarbe, 1 zweite Farbe, 2 dunkel, 3 hell, 4 Glas.
Aufruf: python3 moebel.py (Python mit dem Modul bpy) oder blender -b -P moebel.py
"""
import bpy, bmesh, math, os, sys

HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
from bau import B, Netz, statisch_exportieren
from mathutils import Vector                                                    # gemeinsame Bauwerkzeuge (bau.py)

ZIEL = os.path.join(HIER, '..', '..', 'modelle', 'moebel.glb')
HAUPT, ZWEIT, DUNKEL, HELL, GLAS = range(5)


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


def schraeg(N, c, h, m, kipp):
    """Quader um die x-Achse gekippt (wie rotation.x im Spiel): Mitte c, halbe Kantenlängen h."""
    n0 = len(N.bm.verts); N.kiste((0, 0, 0), h, m); N.bm.verts.ensure_lookup_table(); ck, sk = math.cos(kipp), math.sin(kipp)
    for v in N.bm.verts[n0:]:
        x, y, z = v.co.x, v.co.z, -v.co.y
        v.co = B(c[0] + x, c[1] + y * ck - z * sk, c[2] + y * sk + z * ck)


def unterstand(name):
    N = Netz()
    for x, z in ((-1.55, -.75), (1.55, -.75), (0, -.75), (-1.55, .72), (1.55, .72)): N.kiste((x, 1.2, z), (.035, 1.2, .035), DUNKEL)   # Stützen
    for x0, x1 in ((-1.515, -.035), (.035, 1.515)):                                              # Rückwand: zwei Glasfelder mit Rahmen
        N.kiste(((x0 + x1) / 2, 1.2, -.75), ((x1 - x0) / 2, 1.08, .006), GLAS)
    for s in (-1, 1): N.kiste((s * 1.55, 1.2, -.18), (.006, 1.08, .53), GLAS)                     # Seitenwände, vorn offen
    for y in (.1, 2.3): N.kiste((0, y, -.75), (1.55, .025, .02), DUNKEL)                          # Rahmen unten und oben
    for s in (-1, 1):
        for y in (.1, 2.3): N.kiste((s * 1.55, y, -.03), (.02, .025, .72), DUNKEL)
    N.kiste((0, 2.42, -.01), (1.65, .055, .82), HAUPT)                                            # Dach
    N.kiste((0, 2.35, .8), (1.65, .02, .015), DUNKEL)                                             # Dachkante vorn
    N.kiste((0, .46, -.55), (1.1, .025, .16), ZWEIT)                                              # Sitzbank an der Rückwand
    for x in (-.9, .9): N.kiste((x, .3, -.65), (.025, .15, .07), DUNKEL)
    N.kiste((-1.0, 1.45, -.735), (.32, .42, .012), HELL)                                          # Fahrplankasten
    return N


def container(name):
    N = Netz()
    N.kiste((0, .04, 0), (.64, .04, .69), DUNKEL)                                                 # Sockel
    N.kiste((0, .8, 0), (.7, .72, .75), HAUPT)                                                    # Behälter
    N.kiste((0, 1.56, 0), (.715, .045, .765), DUNKEL)                                             # Deckel
    for x in (-.34, .34): N.rohr([(x, 1.22, .75, .1), (x, 1.22, .765, .1)], ZWEIT, n=10, quer=(1, 0, 0), zu=(False, True))   # Einwurföffnungen
    senkrecht(N, 0, 1.6, 1.74, 0, .035, DUNKEL, 6); N.kugel((0, 1.76, 0), (.07, .035, .07), DUNKEL, n=6)   # Kranpilz
    return N


def parkuhr(name):
    N = Netz()
    senkrecht(N, 0, 0, 1.03, 0, .04, ZWEIT, 8)                                                    # Pfosten
    N.kiste((0, 1.24, 0), (.11, .22, .1), HAUPT)                                                  # Gehäuse
    N.rohr([(-.11, 1.46, 0, .1, .05), (.11, 1.46, 0, .1, .05)], HAUPT, n=8, quer=(0, 1, 0))       # gewölbte Haube
    N.kiste((0, 1.33, .101), (.075, .05, .005), DUNKEL)                                           # Anzeige
    N.kiste((0, 1.17, .101), (.06, .05, .005), HELL)                                              # Tasten und Münzeinwurf
    return N


def billett(name):
    N = Netz()
    N.kiste((0, .05, -.02), (.36, .05, .2), DUNKEL)                                               # Sockel
    N.kiste((0, .94, -.03), (.375, .84, .195), HAUPT)                                             # Gehäuse
    N.kiste((0, 1.3, .175), (.3, .28, .012), ZWEIT)                                               # Bedienfeld
    N.kiste((0, 1.42, .19), (.16, .12, .006), DUNKEL)                                             # Bildschirm
    N.kiste((.2, 1.12, .19), (.05, .07, .006), HELL)                                              # Karten und Münzen
    N.kiste((0, .74, .17), (.2, .08, .006), DUNKEL)                                               # Ausgabe
    N.kiste((0, 1.81, 0), (.4, .035, .25), HELL)                                                  # Dach
    return N


def automat(name):
    N = Netz()
    N.kiste((0, .02, 0), (.43, .02, .38), DUNKEL)                                                 # Füsse
    N.kiste((0, .945, 0), (.45, .905, .4), HAUPT)                                                 # Gehäuse
    N.kiste((-.08, 1.12, .402), (.3, .55, .004), HELL)                                            # Fenster
    for k in range(5): N.kiste((-.08, .7 + k * .21, .407), (.28, .03, .004), ZWEIT)               # Fächer mit Waren
    N.kiste((.33, 1.2, .403), (.06, .15, .005), DUNKEL)                                           # Bedienung
    N.kiste((-.08, .3, .403), (.25, .07, .005), DUNKEL)                                           # Ausgabeklappe
    return N


def lade(name):
    N = Netz()
    N.kiste((0, .04, 0), (.24, .04, .17), DUNKEL)                                                 # Sockel
    N.rohr([(0, .08, 0, .21, .14), (0, 1.33, 0, .21, .14), (0, 1.37, 0, .19, .125), (0, 1.39, 0, .15, .1)], HAUPT, n=10, quer=(1, 0, 0), zu=(False, True))   # Säule mit gerundetem Kopf
    N.rohr([(0, .95, 0, .214, .144), (0, 1.05, 0, .214, .144)], ZWEIT, n=10, quer=(1, 0, 0), zu=(False, False))   # Leuchtband
    N.kiste((0, 1.2, .135), (.08, .06, .012), HELL)                                               # Anzeige
    N.kiste((.2, .82, .06), (.035, .07, .035), DUNKEL)                                            # Steckerhalter
    N.rohr([(.2, .75, .07, .013), (.25, .55, .12, .013), (.24, .32, .14, .013), (.17, .26, .12, .013), (.12, .4, .1, .013)], DUNKEL, n=5)   # Kabel
    return N


def picknick(name):
    N = Netz()
    for z in (-.3, -.1, .1, .3): N.kiste((0, .755, z), (.9, .025, .095), HAUPT)                  # Tischlatten
    for s in (-1, 1):
        for dz in (-.075, .075): N.kiste((0, .44, s * .75 + dz), (.9, .022, .07), HAUPT)          # Sitzlatten
    for x in (-.7, .7):
        N.kiste((x, .71, 0), (.035, .02, .38), ZWEIT)                                             # Querträger unter dem Tisch
        N.kiste((x, .4, 0), (.035, .02, .85), ZWEIT)                                              # Träger der Bänke
        for s in (-1, 1): schraeg(N, (x, .37, s * .27), (.035, .39, .035), ZWEIT, -s * .45)        # schräge Beine
    return N


def infotafel(name):
    N = Netz()
    for x in (-.6, .6): N.kiste((x, 1.0, 0), (.05, 1.0, .05), HAUPT)                              # Pfosten
    N.kiste((0, 1.35, .02), (.625, .425, .03), ZWEIT)                                             # Tafel
    N.kiste((0, 1.35, .052), (.55, .35, .004), HELL)                                              # Plakat
    for s in (-1, 1): schraeg(N, (0, 2.06, s * .1), (.75, .02, .13), ZWEIT, s * .35)             # Satteldach
    return N


def hochsitz(name):
    N = Netz()
    for x in (-.6, .6):
        N.rohr([(x, 0, -.6, .07), (x, 4.62, -.6, .06)], HAUPT, n=6)                               # hintere Stämme
        N.rohr([(x, 0, 1.29, .07), (x, 3.42, .68, .06), (x, 4.62, .47, .055)], HAUPT, n=6)       # vordere Stämme, schräg
    for x in (-.36, .36): N.rohr([(x, 0, 1.08, .03), (x, 3.45, .47, .03)], HAUPT, n=5)            # Leiterholme
    for k in range(7):
        y = .45 + k * .45; N.rohr([(-.36, y, 1.0 - k * .08, .022), (.36, y, 1.0 - k * .08, .022)], HAUPT, n=5)   # Sprossen
    N.kiste((0, 3.4, -.3), (.75, .04, .75), ZWEIT)                                                # Boden der Kanzel
    for y in (3.55, 3.7, 3.85): N.kiste((0, y, -1.05), (.75, .065, .02), ZWEIT)                   # Bretterwände bis Brusthöhe
    for y in (3.55, 3.7, 3.85):
        for s in (-1, 1): N.kiste((s * .75, y, -.3), (.02, .065, .75), ZWEIT)
    for y in (3.55, 3.7): N.kiste((0, y, .45), (.75, .065, .02), ZWEIT)
    N.kiste((0, 3.95, .45), (.75, .03, .04), ZWEIT)                                               # Auflage vorn
    schraeg(N, (0, 4.68, -.3), (.9, .03, .95), DUNKEL, .12)                                       # Pultdach
    return N


def sammelcontainer(name):
    N = Netz()
    N.kiste((0, .04, 0), (.7, .04, .56), DUNKEL)                                                  # Füsse
    N.kiste((0, .68, 0), (.75, .6, .6), HAUPT)                                                    # Behälter
    N.kiste((0, 1.32, 0), (.775, .04, .625), ZWEIT)                                               # Deckel
    N.kiste((0, 1.0, .603), (.25, .15, .006), DUNKEL)                                             # Einwurfklappe
    N.kiste((0, .86, .61), (.08, .015, .012), HELL)                                               # Griff
    return N


def mast(name):
    N = Netz()
    N.rohr([(0, 0, 0, .07), (0, 1, 0, .048)], HAUPT, n=6, quer=(1, 0, 0), zu=(False, True))      # konisch, Höhe 1
    return N


def mastfuss(name):
    N = Netz()
    senkrecht(N, 0, 0, .05, 0, .12, DUNKEL, 6)                                                    # Fussplatte
    N.rohr([(0, .05, 0, .095), (0, .75, 0, .09), (0, .8, 0, .072)], HAUPT, n=6, quer=(1, 0, 0), zu=(False, False))   # verstärkter Fuss
    N.kiste((0, .42, .088), (.04, .13, .012), DUNKEL)                                             # Klappe
    return N


def arm(name):
    N = Netz()
    N.rohr([(0, -.3, 0, .045), (0, -.02, .02, .042), (0, .07, .14, .036), (0, .09, .36, .032), (0, .03, .7, .03)], HAUPT, n=6, quer=(1, 0, 0))   # gebogener Ausleger
    N.rohr([(0, -.1, .66, .05, .03), (0, -.1, .7, .125, .05), (0, -.1, 1.26, .13, .05), (0, -.1, 1.31, .08, .03)], ZWEIT, n=6, quer=(1, 0, 0))   # flaches Leuchtengehäuse
    return N


def kopf(name):
    N = Netz()
    N.kiste((0, -.152, .98), (.1, .004, .26), HELL)                                               # Leuchtfläche unter dem Gehäuse
    return N


def wandarm(name):
    N = Netz()
    N.kiste((0, 0, .012), (.06, .11, .012), HAUPT)                                                # Wandplatte
    N.rohr([(0, -.05, .02, .02), (0, .05, .2, .02), (0, .07, .45, .018), (0, .06, .62, .018)], HAUPT, n=5, quer=(1, 0, 0))   # geschwungener Arm
    N.rohr([(0, -.03, .62, .17), (0, .02, .62, .1), (0, .07, .62, .03)], HAUPT, n=6, quer=(1, 0, 0), zu=(True, True))   # Laternendach
    return N


def wandkopf(name):
    N = Netz()
    N.rohr([(0, -.18, .62, .07), (0, -.04, .62, .12)], HELL, n=6, quer=(1, 0, 0))                  # Laterne
    return N


bpy.ops.wm.read_factory_settings(use_empty=True)
zahl = {}
for name, fn in (('bank', lambda n: bank(n, True)), ('bank0', lambda n: bank(n, False)), ('hydrant', hydrant), ('abfall', abfall), ('post', post), ('poller', poller), ('velobuegel', velobuegel), ('robidog', robidog),
                 ('unterstand', unterstand), ('container', container), ('parkuhr', parkuhr), ('billett', billett), ('automat', automat), ('lade', lade),
                 ('picknick', picknick), ('infotafel', infotafel), ('hochsitz', hochsitz), ('sammelcontainer', sammelcontainer),
                 ('mast', mast), ('mastfuss', mastfuss), ('arm', arm), ('kopf', kopf), ('wandarm', wandarm), ('wandkopf', wandkopf)):
    N = fn(name); bmesh.ops.recalc_face_normals(N.bm, faces=list(N.bm.faces)); zahl[name] = N.objekt(name)
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
statisch_exportieren(ZIEL, list(zahl))                                                           # eine Datei für Desktop und Handy (kleine Netze)
print('Dreiecke:', zahl, '| Datei', os.path.getsize(ZIEL), 'Bytes')
