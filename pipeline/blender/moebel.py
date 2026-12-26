"""Strassenmöbel für Helvetia: Sitzbank mit und ohne Lehne, Hydrant, Abfalleimer, Briefkasten, Poller, Velobügel, Robidog -> ../../modelle/moebel.glb (Desktop und Handy).
Eigene Arbeit, per Skript in Blender gebaut, Formen genähert, keine bestimmte Bauart.

Masse und Ausrichtung wie MOEB_V in src/moebel.js (Ursprung am Boden, Vorderseite +z), damit Lage, Drehung und Anheben auf Trottoirs gleich bleiben.
Bank: Sitz aus Holzlatten, Lehne aus Latten leicht geneigt, gusseiserne Seitenteile mit Armlehnen. Hydrant: Säule mit Flansch, Kappe, zwei seitliche Abgänge, Sockel.
Abfalleimer: Pfosten mit rundem Behälter und Deckelring. Briefkasten: Pfosten mit gelbem Kasten, gewölbtem Deckel und Einwurf. Poller mit weissem Rückstrahlband.
Velobügel als gebogenes Rohr. Robidog: Pfosten, Beutelspender, Behälter.
Wartehalle mit Glaswänden, Sammelcontainer, Parkuhr, Billett-, Verkaufs- und Ladeautomat, Picknicktisch, Infotafel, Hochsitz.
Strassenlampe: Mast (Höhe 1, im Spiel auf die Masthöhe gestreckt), Mastfuss, Ausleger mit Leuchtengehäuse, Leuchtfläche (leuchtet nachts); Wandleuchte mit Arm und Laterne.
Spielgeräte (Masse wie umgGeraet in src/umgebung.js): Schaukel, Hangrutsche, Sandkasten, Spielturm, Federtier, Wippe, Klettergerüst, Karussell, Kletterlandschaft.
Lichtsignal: Mast, Gehäuse mit Blende, drei dunkle Lampen mit Schuten (die leuchtende Lampe zeichnet src/ampeln.js davor, bei z 0,235).
Bahnübergang: Blinklicht mit Andreaskreuz (die blinkende Lampe zeichnet src/zuege.js bei x ±0,22, y 2,2, z 0,105), Schrankenantrieb.
Bahnsignale (Masse wie bahnSigV in src/bahn.js): Hauptsignal mit Bühne und Leiter, Vorsignal, Zwergsignal, Prellbock.
Fahrleitungsmast: H-Profil der Höhe 1 (im Spiel auf die Masthöhe gestreckt), Ausleger der Länge 1 entlang +z (im Spiel auf den Abstand bis zur Gleismitte gestreckt) mit Tragrohr, Strebe und Isolatoren.
Dorfbrunnen (objekte.js, klassische Form): Steintrog 3 × 1,3 × 0,8 m mit Sockel und Kranz (im Spiel auf Länge und Breite gestreckt), Brunnenstock aus Fuss, Schaft der Höhe 1 (auf die Stockhöhe gestreckt) und Kapitell.
Achteck- und Rundbrunnen: Trog als Drehkörper (Radius 1,7 bzw. 1,2 m, im Spiel auf den Radius gestreckt), Säule aus Fuss, Schaft der Höhe 1 und Kapitell.
Schalenbrunnen (Schale Radius 1,2 m auf Sockel) und Trinkbrunnen (Säule mit Becken), beide als Drehkörper.
Wegkreuz aus Holz (Steinsockel, Pfosten und Querbalken mit gefasten Kanten, Dächlein aus Brettern) und Bildstock (Pfeiler mit Sockel, Gesims, Nische mit Bild, Satteldach).
Steinkreuz: Sockel mit abgeschrägter Oberkante, Schaft der Höhe 1 und Balken der Länge 1 (im Spiel auf die Masse gestreckt), Kanten gefast.
Schilder (Masse wie MOEB_V): Kein Vortritt (Dreieck, Spitze unten), Stop (Achteck), Bushaltestelle mit Namensschild; Pfosten mit Kappe und Schellen, Schild mit Rand und grauer Rückseite.
Bereiche je Fläche (Bits wie bei mensch.py), das Spiel färbt sie je Möbel: 0 Hauptfarbe, 1 zweite Farbe, 2 dunkel, 3 hell, 4 Glas, 5 Holz, 6 Fallschutz, 7 Sand, 8 dunkles Holz.
Aufruf: python3 moebel.py (Python mit dem Modul bpy) oder blender -b -P moebel.py
"""
import bpy, bmesh, math, os, sys

HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
from bau import B, Netz, statisch_exportieren
from mathutils import Vector                                                    # gemeinsame Bauwerkzeuge (bau.py)

ZIEL = os.path.join(HIER, '..', '..', 'modelle', 'moebel.glb')
HAUPT, ZWEIT, DUNKEL, HELL, GLAS, HOLZ, BODEN, SAND, BRETT = range(9)
ROT, GELB, GRUEN = HOLZ, BODEN, SAND                                                             # Lampengläser des Lichtsignals (eigene Palette)
HELL2 = GLAS                                                                                     # zweite helle Fläche (Namensschild der Haltestelle)
AN, AUS, WEISS = HOLZ, BODEN, SAND                                                               # Lampen der Bahnsignale: grün an, dunkel, weiss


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


def fallschutz(N):
    N.rohr([(0, 0, 0, 1.6), (0, .03, 0, 1.6)], BODEN, n=12, quer=(1, 0, 0), zu=(False, True))    # Holzschnitzel unter dem Gerät


def rutschbahn(N, c, L, kipp):
    """Rutschbahn mit Seitenwänden, Mitte c, Länge L, um die x-Achse gekippt (vorn unten)."""
    schraeg(N, c, (.275, .03, L / 2), HAUPT, kipp)
    for s in (-1, 1): schraeg(N, (s * .3, c[1] + .1, c[2]), (.025, .13, L / 2), HAUPT, kipp)


def sp_schaukel(name):
    N = Netz(); fallschutz(N)
    for s in (-1, 1):
        for v in (-1, 1): N.rohr([(s * 1.6, 0, v * .85, .05), (s * 1.6, 2.42, v * .06, .045)], HAUPT, n=6)   # A-Gestell
    N.rohr([(-1.75, 2.45, 0, .055), (1.75, 2.45, 0, .055)], HAUPT, n=6)                           # Querbalken
    for s in (-.65, .65):
        for d in (-.2, .2): N.rohr([(s + d, 2.4, 0, .008), (s + d * .9, .5, 0, .008)], DUNKEL, n=4, zu=(False, False))   # Ketten
        N.kiste((s, .48, 0), (.24, .02, .09), ZWEIT)                                              # Sitz
    return N


def sp_rutsche_frei(name):
    N = Netz(); fallschutz(N)
    rutschbahn(N, (0, .8, 0), 3.2, .5)
    N.kiste((0, .06, 1.62), (.275, .03, .22), HAUPT)                                              # Auslauf
    N.kiste((0, .75, -1.5), (.35, .75, .05), HOLZ)                                                # Wand am Hang
    return N


def sp_sandkasten(name):
    N = Netz()
    for x, z, w, d in ((0, 1.3, 1.4, .06), (0, -1.3, 1.4, .06), (1.3, 0, .06, 1.25), (-1.3, 0, .06, 1.25)): N.kiste((x, .15, z), (w, .15, d), HOLZ)   # Holzrahmen
    for x, z, w, d in ((0, 1.3, 1.45, .14), (0, -1.3, 1.45, .14), (1.3, 0, .14, 1.16), (-1.3, 0, .14, 1.16)): N.kiste((x, .315, z), (w, .015, d), HOLZ)   # Sitzbretter
    N.kiste((0, .1, 0), (1.24, .05, 1.24), SAND)
    N.kugel((.5, .15, -.4), (.35, .08, .28), SAND, n=8)                                           # Sandhaufen
    return N


def sp_spielturm(name):
    N = Netz(); fallschutz(N)
    for x, z in ((-.6, -.6), (.6, -.6), (-.6, .6), (.6, .6)): N.kiste((x, 1.43, z), (.06, 1.43, .06), HOLZ)   # Pfosten
    N.kiste((0, 1.3, 0), (.65, .04, .65), BRETT)                                                  # Boden
    for s in (-1, 1):
        for y in (1.5, 1.78): N.kiste((0, y, s * .63), (.6, .09, .02), HOLZ)                      # Brüstung
        N.kiste((s * .63, 1.64, -.3), (.02, .23, .3), HOLZ)
    N.rohr([(0, 2.85, 0, 1.05), (0, 3.75, 0, .02)], ZWEIT, n=4, quer=(1, 0, 1), zu=(True, True))  # Pyramidendach
    rutschbahn(N, (0, .7, 1.85), 2.6, .5)
    for s in (-.25, .25): N.kiste((s, .65, -.82), (.03, .65, .03), HOLZ)                          # Leiter
    for k in range(4): N.kiste((0, .25 + k * .3, -.82), (.25, .02, .03), HOLZ)
    return N


def sp_federtier(name):
    N = Netz()
    N.kiste((0, .02, 0), (.13, .02, .13), DUNKEL)                                                 # Bodenplatte
    P = [(.07 * math.cos(k * math.pi / 3), .05 + k * .02, .07 * math.sin(k * math.pi / 3), .014) for k in range(19)]
    N.rohr(P, DUNKEL, n=4)                                                                        # Feder
    N.kiste((0, .44, 0), (.1, .02, .1), DUNKEL)
    N.kugel((0, .64, 0), (.14, .15, .34), ZWEIT, n=8)                                             # Körper
    N.rohr([(0, .7, .22, .08), (0, .86, .32, .07)], ZWEIT, n=6)                                   # Hals
    N.kugel((0, .92, .36), (.1, .11, .14), ZWEIT, n=8)                                            # Kopf
    for s in (-1, 1): N.kiste((s * .06, 1.04, .3), (.02, .04, .015), ZWEIT)                       # Ohren
    N.rohr([(-.13, .94, .28, .014), (.13, .94, .28, .014)], DUNKEL, n=4)                          # Griff
    N.rohr([(-.17, .5, .1, .014), (.17, .5, .1, .014)], DUNKEL, n=4)                              # Fussraste
    return N


def sp_wippe(name):
    N = Netz(); fallschutz(N)
    for s in (-1, 1): schraeg(N, (s * .12, .28, 0), (.03, .3, .14), HOLZ, 0)                      # Lagerbock
    N.rohr([(-.16, .55, 0, .04), (.16, .55, 0, .04)], DUNKEL, n=6)                                # Achse
    k = .12; ck, sk = math.cos(k), math.sin(k)
    welt = lambda y, z: (.55 + y * ck - z * sk, y * sk + z * ck)
    schraeg(N, (0, .55, 0), (.125, .035, 1.6), ZWEIT, k)                                          # Balken
    for zl in (-1.4, 1.4):
        y, z = welt(.06, zl); schraeg(N, (0, y, z), (.16, .025, .14), DUNKEL, k)                  # Sitzpolster
        y0, z0 = welt(.035, zl - math.copysign(.22, zl)); N.rohr([(-.12, y0, z0, .015), (-.12, y0 + .28, z0, .015), (.12, y0 + .28, z0, .015), (.12, y0, z0, .015)], DUNKEL, n=4)   # Griff
    return N


def sp_klettergeruest(name):
    N = Netz(); fallschutz(N)
    b, h = 1.2, 2.1
    for x, z in ((-b, -b), (b, -b), (-b, b), (b, b)): N.rohr([(x, 0, z, .04), (x, h, z, .04)], HAUPT, n=6)   # Pfosten
    for y in (.7, 1.4, h):
        for s in (-1, 1):
            N.rohr([(-b, y, s * b, .025), (b, y, s * b, .025)], HAUPT, n=5, zu=(False, False))
            N.rohr([(s * b, y, -b, .025), (s * b, y, b, .025)], HAUPT, n=5, zu=(False, False))
    N.kiste((0, 1.43, 0), (b, .02, b), BRETT)                                                     # Plattform
    return N


def sp_karussell(name):
    N = Netz(); fallschutz(N)
    N.rohr([(0, .26, 0, 1.1), (0, .34, 0, 1.1)], HAUPT, n=16, quer=(1, 0, 0))                     # Drehscheibe
    N.rohr([(0, .34, 0, .06), (0, 1.02, 0, .05)], DUNKEL, n=6)                                    # Mittelsäule
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4; ca, sa = math.cos(a), math.sin(a)
        N.rohr([(r * ca, y, r * sa, .02) for r, y in ((0, 1.0), (.45, .97), (.8, .82), (.95, .36))], DUNKEL, n=5)   # Haltebügel
    return N


def sp_kletterlandschaft(name):
    N = Netz(); fallschutz(N)
    S = [(-1.8, -1, 2.2), (0, -1.2, 2.8), (1.8, -.8, 2.0), (-1.2, 1.2, 1.6), (1.4, 1.2, 2.4)]
    for x, z, h in S: N.rohr([(x, 0, z, .1), (x, h, z, .08)], HOLZ, n=6)                         # Stämme
    for x0, z0, x1, z1, y in ((-1.8, -1, 0, -1.2, 1.8), (0, -1.2, 1.8, -.8, 1.6), (-1.2, 1.2, 1.4, 1.2, 1.3), (-1.8, -1, -1.2, 1.2, 1.1), (1.8, -.8, 1.4, 1.2, 1.4)):
        N.rohr([(x0, y, z0, .06), (x1, y, z1, .06)], HOLZ, n=6)                                   # Balken
    N.kiste((-.6, 1.2, 0), (.8, .02, .6), BRETT); N.kiste((.9, 1.5, .2), (.7, .02, .5), BRETT)    # Plattformen
    for k in range(4):                                                                            # Kletternetz zwischen zwei Stämmen
        t = (k + .5) / 4; x, z = -1.8 + .6 * t, -1 + 2.2 * t
        N.rohr([(x, .15, z, .012), (x, 1.05, z, .012)], DUNKEL, n=4, zu=(False, False))
    for y in (.4, .7, 1.0): N.rohr([(-1.8, y, -1, .012), (-1.2, y, 1.2, .012)], DUNKEL, n=4, zu=(False, False))
    return N


def schute(N, c, r, z0, z1, m, n=6, d=.008):
    """Halbrunde Blendschute über einer Lampe (Achse z), als geschlossene dünne Schale."""
    V = [[[N.bm.verts.new(B(c[0] + rr * math.cos(math.pi * k / n), c[1] + rr * math.sin(math.pi * k / n), z)) for z in (z0, z1)] for rr in (r, r - d)] for k in range(n + 1)]
    for k in range(n):
        a, b = V[k], V[k + 1]
        N._f((a[0][0], b[0][0], b[0][1], a[0][1]), m); N._f((a[1][1], b[1][1], b[1][0], a[1][0]), m)   # aussen, innen
        N._f((a[0][1], b[0][1], b[1][1], a[1][1]), m); N._f((a[1][0], b[1][0], b[0][0], a[0][0]), m)   # Rand vorn, hinten
    for k, sg in ((0, 1), (n, -1)):
        q = (V[k][0][0], V[k][0][1], V[k][1][1], V[k][1][0]); N._f(q if sg > 0 else q[::-1], m)       # Enden


def ampel(name):
    N = Netz()
    N.kiste((0, .02, 0), (.12, .02, .12), HAUPT)                                                  # Fussplatte
    N.rohr([(0, .04, 0, .06), (0, 3.28, 0, .055)], HAUPT, n=8, quer=(1, 0, 0), zu=(False, True))  # Mast
    for y in (2.45, 3.05): N.kiste((0, y, .02), (.05, .03, .05), HAUPT)                          # Halter
    N.kiste((0, 2.75, -.005), (.22, .54, .008), DUNKEL)                                           # Blende
    N.kiste((0, 2.75, .1), (.15, .47, .1), ZWEIT)                                                 # Gehäuse
    for y, m in ((3.05, ROT), (2.75, GELB), (2.45, GRUEN)):
        N.rohr([(0, y, .2, .1), (0, y, .216, .1)], m, n=12, quer=(1, 0, 0), zu=(False, True))     # Lampenglas, dunkel
        schute(N, (0, y), .125, .2, .34, DUNKEL)
    return N


def gedreht_z(N, c, h, m, dreh):
    """Quader um die z-Achse gedreht: Mitte c, halbe Kantenlängen h."""
    n0 = len(N.bm.verts); N.kiste((0, 0, 0), h, m); N.bm.verts.ensure_lookup_table(); cd, sd = math.cos(dreh), math.sin(dreh)
    for v in N.bm.verts[n0:]:
        x, y, z = v.co.x, v.co.z, -v.co.y
        v.co = B(c[0] + x * cd - y * sd, c[1] + x * sd + y * cd, c[2] + z)


def blinklicht(name):
    N = Netz()
    N.kiste((0, .02, 0), (.12, .02, .12), HAUPT)                                                  # Fussplatte
    N.rohr([(0, .04, 0, .06), (0, 3.0, 0, .055)], HAUPT, n=8, quer=(1, 0, 0), zu=(False, True))   # Mast
    N.kiste((0, 2.2, .045), (.4, .16, .02), DUNKEL)                                               # Blende
    for x in (-.22, .22):
        N.rohr([(x, 2.2, .065, .11), (x, 2.2, .085, .11)], ROT, n=12, quer=(1, 0, 0), zu=(False, True))   # Lampenglas, dunkel
        schute(N, (x, 2.2), .13, .065, .2, DUNKEL)
    for dreh in (.55, -.55):                                                                      # Andreaskreuz: rot gerandet, weiss
        gedreht_z(N, (0, 2.78, .035), (.58, .1, .008), ZWEIT, dreh)
        gedreht_z(N, (0, 2.78, .046), (.55, .07, .004), HELL, dreh)
    return N


def schranke(name):
    N = Netz()
    N.kiste((0, .03, 0), (.18, .03, .18), DUNKEL)                                                 # Sockel
    N.kiste((0, .58, 0), (.15, .52, .15), HAUPT)                                                  # Antriebskasten
    N.rohr([(-.15, 1.1, 0, .15, .06), (.15, 1.1, 0, .15, .06)], ZWEIT, n=8, quer=(0, 1, 0))       # gewölbter Deckel, rot
    return N


def signallampe(N, x, y, m, r=.085, z0=.05, schirm=.13):
    N.rohr([(x, y, z0, r), (x, y, z0 + .018, r)], m, n=10, quer=(1, 0, 0), zu=(False, True))
    schute(N, (x, y), r + .02, z0, z0 + schirm, DUNKEL, n=5)


def haupt(name):
    N = Netz()
    N.kiste((0, .03, -.1), (.2, .03, .2), DUNKEL)                                                 # Fundament
    N.rohr([(0, .06, -.1, .08), (0, 5.1, -.1, .07)], HAUPT, n=8, quer=(1, 0, 0), zu=(False, True))   # Mast
    N.kiste((0, 4.45, 0), (.35, .725, .05), ZWEIT)                                                # Signalschirm
    for y, m in ((4.95, AN), (4.6, AUS), (4.25, AUS), (3.9, AUS)): signallampe(N, 0, y, m)
    N.kiste((0, 3.6, -.1), (.45, .025, .25), HAUPT)                                               # Bühne
    for x in (-.43, .43):
        N.rohr([(x, 3.62, .13, .015), (x, 4.6, .13, .015), (x, 4.6, -.33, .015), (x, 3.62, -.33, .015)], HAUPT, n=4)   # Geländer
    N.rohr([(-.43, 4.6, -.33, .015), (.43, 4.6, -.33, .015)], HAUPT, n=4, zu=(False, False))
    for x in (-.18, .18): N.rohr([(x, 0, -.3, .02), (x, 3.6, -.3, .02)], HAUPT, n=4)               # Leiter
    for k in range(11): N.rohr([(-.18, .3 + k * .3, -.3, .012), (.18, .3 + k * .3, -.3, .012)], HAUPT, n=4, zu=(False, False))
    return N


def vor(name):
    N = Netz()
    N.kiste((0, .03, -.1), (.16, .03, .16), DUNKEL)
    N.rohr([(0, .06, -.1, .07), (0, 3.55, -.1, .06)], HAUPT, n=8, quer=(1, 0, 0), zu=(False, True))
    N.kiste((0, 3.15, 0), (.35, .35, .05), ZWEIT)                                                 # Schirm
    signallampe(N, -.17, 3.3, AN); signallampe(N, .17, 3.0, AUS)
    N.kiste((0, 2.6, .06), (.3, .05, .015), HELL)                                                 # weisse Tafel
    return N


def zwerg(name):
    N = Netz()
    N.kiste((0, .03, 0), (.25, .03, .17), DUNKEL)                                                 # Sockel
    N.kiste((0, .34, 0), (.22, .28, .15), ZWEIT)                                                  # Gehäuse
    N.rohr([(-.22, .62, 0, .15, .05), (.22, .62, 0, .15, .05)], ZWEIT, n=8, quer=(0, 1, 0))       # gewölbtes Dach
    for x, y, m in ((-.12, .52, WEISS), (.12, .52, WEISS), (0, .3, AUS)): signallampe(N, x, y, m, r=.06, z0=.15, schirm=.07)
    return N


def prellbock(name):
    N = Netz()
    for x in (-.75, .75):
        N.kiste((x, .55, -.4), (.09, .55, .09), DUNKEL)                                           # Stützen
        schraeg(N, (x, .5, -.95), (.06, .06, .62), DUNKEL, -.75)                                  # Streben nach hinten
        N.rohr([(x, .8, .07, .09), (x, .8, .3, .09)], DUNKEL, n=8, quer=(1, 0, 0), zu=(False, False))   # Puffer
        N.rohr([(x, .8, .3, .19), (x, .8, .34, .19)], DUNKEL, n=10, quer=(1, 0, 0))               # Pufferteller
    for k in range(6): N.kiste((-1 + k * .4, .8, 0), (.2, .16, .07), ZWEIT if k % 2 == 0 else HELL)   # rot-weisser Balken
    return N


def fl_mast(name):
    N = Netz()
    for z in (-.09, .09): N.kiste((0, .5, z), (.11, .5, .012), HAUPT)                              # Flansche des H-Profils
    N.kiste((0, .5, 0), (.008, .5, .085), HAUPT)                                                  # Steg
    return N


def isolator(N, y, z0, z1, kipp=0.0):
    for k in range(2):                                                                            # zwei Schirme aus Porzellan
        z = z0 + (z1 - z0) * (k + .5) / 2; dy = (z - z0) * math.tan(kipp)
        N.rohr([(0, y + dy, z - .008, .05), (0, y + dy, z + .008, .05)], ZWEIT, n=6, quer=(1, 0, 0), zu=(False, False))
    N.rohr([(0, y, z0, .025), (0, y + (z1 - z0) * math.tan(kipp), z1, .025)], ZWEIT, n=6, quer=(1, 0, 0), zu=(False, False))


def fl_ausleger(name):
    N = Netz()
    N.kiste((0, -.04, .02), (.06, .1, .02), DUNKEL)                                               # Halter am Mast
    N.kiste((0, .47, .02), (.06, .06, .02), DUNKEL)
    isolator(N, -.04, .04, .12)                                                                   # Isolator am Tragrohr
    N.rohr([(0, -.04, .12, .03), (0, -.04, 1.0, .03)], HAUPT, n=5, quer=(1, 0, 0), zu=(False, False))   # Tragrohr bis über die Gleismitte
    k = math.atan2(-.5, .85); isolator(N, .47, .04, .12, k)                                        # Isolator an der Strebe
    N.rohr([(0, .47 + .08 * math.tan(k), .12, .025), (0, -.06, .9, .025)], HAUPT, n=5, quer=(1, 0, 0), zu=(False, False))   # Strebe
    return N


def brunnentrog(name):
    N = Netz()
    L, W, H, d = 3.0, 1.3, .8, .17
    N.kiste((0, .05, 0), (L / 2 + .04, .05, W / 2 + .04), HAUPT)                                  # Sockel
    for z in (W / 2 - d / 2, -W / 2 + d / 2): N.kiste((0, .43, z), (L / 2, .33, d / 2), HAUPT)     # Längswände
    for x in (L / 2 - d / 2, -L / 2 + d / 2): N.kiste((x, .43, 0), (d / 2, .33, W / 2 - d), HAUPT)   # Stirnwände
    N.kiste((0, .2, 0), (L / 2 - d, .1, W / 2 - d), HAUPT)                                        # Boden
    for z in (W / 2 - d / 2 + .02, -W / 2 + d / 2 - .02): N.kiste((0, .79, z), (L / 2 + .03, .03, d / 2 + .03), HAUPT)   # Kranz, etwas vorstehend
    for x in (L / 2 - d / 2 + .02, -L / 2 + d / 2 - .02): N.kiste((x, .79, 0), (d / 2 + .03, .03, W / 2 - d + .005), HAUPT)
    return N


def brunnenfuss(name):
    N = Netz()
    N.kiste((0, .1, 0), (.23, .1, .23), HAUPT); N.kiste((0, .23, 0), (.2, .03, .2), HAUPT)
    return N


def brunnenschaft(name):
    N = Netz()
    N.rohr([(0, 0, 0, .255), (0, 1, 0, .23)], HAUPT, n=4, quer=(1, 0, 1), zu=(False, False))       # Schaft der Höhe 1, leicht verjüngt
    return N


def brunnenkapitell(name):
    N = Netz()
    N.kiste((0, .03, 0), (.2, .03, .2), HAUPT); N.kiste((0, .09, 0), (.25, .06, .25), HAUPT)
    return N



def drehen(N, profil, n, m, flach=False):
    """Drehkörper um die y-Achse aus dem geschlossenen Profil [(r, y), ...]; Punkte mit r = 0 liegen auf der Achse. Ecke k bei Winkel 2πk/n ab +z (wie THREE.CylinderGeometry).
    Jeder Profilabschnitt hat eigene Punkte (harte Kanten im Profil); die Umlaufrichtung des Profils gibt die Flächen nach aussen vor."""
    ring = lambda r, y: [N.bm.verts.new(B(0, y, 0))] if r == 0 else [N.bm.verts.new(B(r * math.sin(2 * math.pi * k / n), y, r * math.cos(2 * math.pi * k / n))) for k in range(n)]
    for i in range(len(profil)):
        p, q = profil[i], profil[(i + 1) % len(profil)]
        if p[0] == 0 and q[0] == 0: continue
        a, b = ring(*p), ring(*q)
        for k in range(n):
            if len(a) == 1: N._f((a[0], b[(k + 1) % n], b[k]), m, flach)
            elif len(b) == 1: N._f((a[k], a[(k + 1) % n], b[0]), m, flach)
            else: N._f((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]), m, flach)


def trog_profil(R0):
    return [(0, 0), (R0 + .06, 0), (R0 + .06, .08), (R0, .08), (R0, .74), (R0 + .04, .74), (R0 + .04, .82), (R0 - .16, .82), (R0 - .16, .2), (0, .2)]


def brunnen8(name):
    N = Netz(); drehen(N, trog_profil(1.7), 8, HAUPT, flach=True); return N


def brunnenrund(name):
    N = Netz(); drehen(N, trog_profil(1.2), 18, HAUPT); return N


def saeulenfuss(name):
    N = Netz(); drehen(N, [(0, 0), (.33, 0), (.33, .09), (.3, .12), (.28, .2), (0, .2)], 8, HAUPT); return N


def saeulenschaft(name):
    N = Netz(); N.rohr([(0, 0, 0, .28), (0, 1, 0, .21)], HAUPT, n=8, quer=(1, 0, 0), zu=(False, False)); return N


def saeulenkapitell(name):
    N = Netz(); drehen(N, [(0, 0), (.24, 0), (.27, .04), (.34, .1), (.36, .12), (.36, .16), (0, .16)], 8, HAUPT); return N


def schale(name):
    N = Netz(); drehen(N, [(0, .55), (.66, .55), (1.12, .85), (1.2, 1.01), (1.24, 1.01), (1.24, 1.09), (1.06, 1.09), (1.06, .85), (0, .85)], 18, HAUPT); return N


def schalensockel(name):
    N = Netz(); drehen(N, [(0, 0), (.4, 0), (.4, .06), (.33, .1), (.27, .45), (.32, .5), (.32, .56), (0, .56)], 12, HAUPT); return N


def trinkbrunnen(name):
    N = Netz(); drehen(N, [(0, 0), (.2, 0), (.2, .06), (.16, .08), (.13, .82), (.15, .84), (.24, .9), (.25, .96), (.2, .96), (.17, .92), (0, .92)], 10, HAUPT); return N


def wegkreuz(name):
    N = Netz()
    N.kiste((0, .15, 0), (.25, .15, .2), ZWEIT)                                                   # Steinsockel
    N.rohr([(0, .3, 0, .075, .065), (0, 3.02, 0, .075, .065)], HAUPT, n=8, quer=(1, 0, 0))       # Pfosten, Kanten gefast (Achteck)
    N.rohr([(-.55, 2.25, 0, .065, .065), (.55, 2.25, 0, .065, .065)], HAUPT, n=8, quer=(0, 1, 0))   # Querbalken
    for s in (-1, 1):                                                                             # Dächlein aus zwei Brettern, Firstbrett
        schraeg(N, (0, 2.95, s * .17), (.4, .015, .22), DUNKEL, s * .62)
    N.kiste((0, 3.08, 0), (.41, .02, .025), DUNKEL)
    N.kiste((0, 1.55, .075), (.11, .07, .01), HELL)                                               # Täfelchen
    return N


def bildstock(name):
    N = Netz()
    N.kiste((0, .1, 0), (.36, .1, .3), HAUPT)                                                     # Sockel
    N.kiste((0, .82, 0), (.31, .62, .26), HAUPT)                                                  # Pfeiler
    N.kiste((0, 1.47, 0), (.35, .04, .3), HAUPT)                                                  # Gesims
    N.kiste((0, 1.18, .25), (.19, .22, .02), DUNKEL)                                              # Nische
    N.kiste((0, 1.18, .268), (.1, .13, .006), ZWEIT)                                              # Bild
    for s in (-1, 1): schraeg(N, (0, 1.66, s * .16), (.42, .02, .24), HELL, s * .6)               # Satteldach
    N.kiste((0, 1.53, 0), (.3, .04, .25), HAUPT)                                                  # Giebelfuss
    return N


def steinkreuz_sockel(name):
    N = Netz()
    N.kiste((0, .2, 0), (.35, .2, .25), HAUPT)
    N.rohr([(0, .4, 0, .35 * 1.41, .25 * 1.41), (0, .5, 0, .14, .11)], HAUPT, n=4, quer=(1, 0, 1), zu=(False, True))   # abgeschrägte Oberkante
    return N


def steinkreuz_schaft(name):
    N = Netz(); N.rohr([(0, 0, 0, .1, .09), (0, 1, 0, .09, .08)], HAUPT, n=8, quer=(1, 0, 0), zu=(False, True)); return N   # Höhe 1, Kanten gefast (Achteck)


def steinkreuz_balken(name):
    N = Netz(); N.rohr([(-.5, 0, 0, .085, .085), (.5, 0, 0, .085, .085)], HAUPT, n=8, quer=(0, 1, 0)); return N   # Länge 1 entlang x


def pfosten(N, h, r=.03):
    N.rohr([(0, 0, 0, r), (0, h, 0, r)], HAUPT, n=8, quer=(1, 0, 0), zu=(False, False))
    N.kugel((0, h, 0), (r * 1.05, r * .8, r * 1.05), HAUPT, n=8)                                  # Kappe


def platte(N, ecken, y, z, d, m_vorn, m_rand=None, rand=0.0):
    """Ebene Schildplatte in x-y (Mittelpunkt y, Vorderseite bei z + d), Rückseite DUNKEL; mit Rand: innere Fläche m_vorn, Rand m_rand."""
    def prisma(E, z0, z1, mv, mh):
        V0 = [N.bm.verts.new(B(x, y + yy, z0)) for x, yy in E]; V1 = [N.bm.verts.new(B(x, y + yy, z1)) for x, yy in E]; n = len(E)
        N._f(V1, mv, True); N._f(V0[::-1], mh, True)
        for k in range(n): N._f((V0[k], V0[(k + 1) % n], V1[(k + 1) % n], V1[k]), mh, True)
    if m_rand is None: prisma(ecken, z, z + d, m_vorn, DUNKEL); return
    prisma(ecken, z, z + d, m_rand, DUNKEL)
    innen = [(x * (1 - rand), yy * (1 - rand)) for x, yy in ecken]; prisma(innen, z + d, z + d + .003, m_vorn, m_vorn)


def schelle(N, y, z=.0):
    N.rohr([(0, y - .02, 0, .036), (0, y + .02, 0, .036)], DUNKEL, n=8, quer=(1, 0, 0))
    N.kiste((0, y, -.04), (.02, .02, .012), DUNKEL)                                                # Mutter hinter dem Pfosten


def schrift(N, text, groesse, y0, z0, m, breite=None):
    """Schrift als flaches Netz in der Ebene z = z0 (Blender-Grundschrift), mittig um (0, y0); breite: auf diese Breite gestaucht."""
    cu = bpy.data.curves.new('schrift', 'FONT'); cu.body = text; cu.size = groesse; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    ob = bpy.data.objects.new('schrift', cu); bpy.context.collection.objects.link(ob)
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    xs = [v.co.x for v in me.vertices]; k = min(1.0, breite / (max(xs) - min(xs))) if breite and xs else 1.0
    V = [N.bm.verts.new(B(v.co.x * k, y0 + v.co.y, z0)) for v in me.vertices]
    for p in me.polygons: N._f([V[i] for i in p.vertices], m, True)
    bpy.data.objects.remove(ob); bpy.data.curves.remove(cu); bpy.data.meshes.remove(me)


def vortritt(name):
    N = Netz(); pfosten(N, 2.42); r = .52
    E = [(r * math.sin(a), -r * math.cos(a)) for a in (0, 2 * math.pi / 3, 4 * math.pi / 3)]     # Spitze unten
    platte(N, E, 2.1, .03, .012, HELL, ZWEIT, .3)
    for y in (1.95, 2.25): schelle(N, y)
    return N


def stop(name):
    N = Netz(); pfosten(N, 2.42); r = .34
    E = [(r * math.cos(math.pi / 8 + k * math.pi / 4), r * math.sin(math.pi / 8 + k * math.pi / 4)) for k in range(8)]
    platte(N, E, 2.2, .03, .012, ZWEIT, HELL, .09)
    schrift(N, 'STOP', .19, 2.2, .0455, HELL, breite=.44)                                          # weisse Schrift
    for y in (2.05, 2.35): schelle(N, y)
    return N


def halt(name):
    N = Netz(); pfosten(N, 2.72, .04)
    q = [(-.25, -.25), (.25, -.25), (.25, .25), (-.25, .25)]
    platte(N, q, 2.4, .035, .012, ZWEIT, HELL, .16)                                               # gelbes Schild mit grünem Feld
    platte(N, [(-.25, -.1), (.25, -.1), (.25, .1), (-.25, .1)], 2.0, .035, .03, HELL2)             # weisses Namensschild, 3 cm dick wie bisher (Name zeichnet moebel.js beidseitig davor)
    for y in (2.3, 2.5, 2.0): schelle(N, y)
    return N


bpy.ops.wm.read_factory_settings(use_empty=True)
zahl = {}
DREHKOERPER = {'stop', 'brunnen8', 'brunnenrund', 'saeulenfuss', 'saeulenkapitell', 'schale', 'schalensockel', 'trinkbrunnen'}
for name, fn in (('bank', lambda n: bank(n, True)), ('bank0', lambda n: bank(n, False)), ('hydrant', hydrant), ('abfall', abfall), ('post', post), ('poller', poller), ('velobuegel', velobuegel), ('robidog', robidog),
                 ('unterstand', unterstand), ('container', container), ('parkuhr', parkuhr), ('billett', billett), ('automat', automat), ('lade', lade),
                 ('picknick', picknick), ('infotafel', infotafel), ('hochsitz', hochsitz), ('sammelcontainer', sammelcontainer),
                 ('mast', mast), ('mastfuss', mastfuss), ('arm', arm), ('kopf', kopf), ('wandarm', wandarm), ('wandkopf', wandkopf),
                 ('sp_schaukel', sp_schaukel), ('sp_rutsche_frei', sp_rutsche_frei), ('sp_sandkasten', sp_sandkasten), ('sp_spielturm', sp_spielturm), ('sp_federtier', sp_federtier),
                 ('sp_wippe', sp_wippe), ('sp_klettergeruest', sp_klettergeruest), ('sp_karussell', sp_karussell), ('sp_kletterlandschaft', sp_kletterlandschaft),
                 ('ampel', ampel), ('blinklicht', blinklicht), ('schranke', schranke),
                 ('haupt', haupt), ('vor', vor), ('zwerg', zwerg), ('prellbock', prellbock),
                 ('fl_mast', fl_mast), ('fl_ausleger', fl_ausleger), ('brunnentrog', brunnentrog),
                 ('brunnenfuss', brunnenfuss), ('brunnenschaft', brunnenschaft), ('brunnenkapitell', brunnenkapitell),
                 ('brunnen8', brunnen8), ('brunnenrund', brunnenrund), ('saeulenfuss', saeulenfuss), ('saeulenschaft', saeulenschaft), ('saeulenkapitell', saeulenkapitell),
                 ('schale', schale), ('schalensockel', schalensockel), ('trinkbrunnen', trinkbrunnen), ('wegkreuz', wegkreuz), ('bildstock', bildstock),
                 ('steinkreuz_sockel', steinkreuz_sockel), ('steinkreuz_schaft', steinkreuz_schaft), ('steinkreuz_balken', steinkreuz_balken),
                 ('vortritt', vortritt), ('stop', stop), ('halt', halt)):
    N = fn(name)
    if name not in DREHKOERPER: bmesh.ops.recalc_face_normals(N.bm, faces=list(N.bm.faces))     # Drehkörper und Schrift: Richtung aus dem Aufbau (offene oder flache Teile)
    zahl[name] = N.objekt(name)
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
statisch_exportieren(ZIEL, list(zahl))                                                           # eine Datei für Desktop und Handy (kleine Netze)
print('Dreiecke:', zahl, '| Datei', os.path.getsize(ZIEL), 'Bytes')
