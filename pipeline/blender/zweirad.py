"""Zweiräder für Helvetia: Velo und Motorrad, dazu zwei Helme -> ../../modelle/zweirad.glb (Desktop) und zweirad_grob.glb (Handy). Eigene Arbeit, per Skript in Blender gebaut, Formen genähert, keine bestimmte Marke.

Masse wie die bisherigen Zweiräder in src/d_ent.js (vehGeo 'velo', 'moto'): Radstand, Raddurchmesser, Lenkerhöhe.
Der Fahrer kommt im Spiel aus der Menschenfigur (src/mensch.js). src/d_ent.js setzt ihn auf Sattel, Pedale bzw. Fussrasten und Griffe; die Punkte stehen unten (SITZ).
Netze: velo, moto, helm_velo, helm_moto und dieselben mit _grob. zweirad.glb (Desktop) enthält beide Stufen, die grobe gilt ab 30 m. zweirad_grob.glb (Handy) enthält nur die grobe.
Velo: Trekkingvelo mit Diamantrahmen, Schutzblechen, Gepäckträger, Lampen; Kurbel in fester Stellung (rechtes Pedal vorn unten).
Motorrad: Naked Bike mit rundem Scheinwerfer, Tank, Sitzbank, Heck mit Rücklicht und Kennzeichen, Motor mit Kühlrippen, Auspuff rechts.
Helme ohne Lage (Mitte = Schädelmitte der Figur), das Spiel dreht und verschiebt sie auf den Kopf: Velohelm als Schale über dem Kopf, Motorradhelm als Integralhelm mit Visier.
Bereiche je Fläche (Bits wie bei mensch.py), das Spiel färbt sie: 0 Lack, 1 Reifen, 2 Metall (Felgen, Speichen, Lenker, Gepäckträger, Auspuff), 3 dunkle Teile (Sattel, Griffe, Kette, Pedale, Motor, Rahmen des Motorrads),
  4 Scheinwerfer, 5 Rücklicht, 6 Kennzeichen, 7 Schutzbleche, 8 Visier.
Aufruf: python3 zweirad.py (Python mit dem Modul bpy) oder blender -b -P zweirad.py
"""
import bpy, bmesh, math, os, sys
from mathutils import Vector

HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
from bau import B, Netz, statisch_exportieren                                                    # gemeinsame Bauwerkzeuge (bau.py)

ZIEL = os.path.join(HIER, '..', '..', 'modelle', 'zweirad.glb')
LACK, REIFEN, METALL, DUNKEL, LICHTV, LICHTH, SCHILD, SCHUTZ, VISIER = range(9)
SITZ = {                                                                                         # Sattel (y oben, z Mitte), Pedale bzw. Fussrasten (x, y, z), Griffe (x, y, z), Vorneigung des Rumpfs (rad)
    'velo': dict(sattel=(.94, -.26), fuss=((.15, .41, -.18), (-.15, .17, .06)), griff=(.27, 1.0, .25), neigung=.4),
    'moto': dict(sattel=(.83, -.25), fuss=((.17, .39, -.14), (-.17, .39, -.14)), griff=(.31, 1.06, .355), neigung=.3),
}


def zwischen(a, b, t): return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def velo(name, fein):
    """Trekkingvelo, 28 Zoll: Räder bei z .55 und -.5 wie bisher."""
    N = Netz(); ng, nk, nr = (32, 6, 8) if fein else (20, 5, 5)
    VR, HR, TL = (0, .35, .55), (0, .35, -.5), (0, .29, -.06)                                    # Vorderachse, Hinterachse, Tretlager
    for c in (VR, HR):
        N.reif(c, .333, .019, .02, REIFEN, ng, nk)                                               # Reifen
        N.reif(c, .305, .011, .011, METALL, ng, 4)                                               # Felge
        N.scheibe(c, .022, .09, METALL, 8)                                                       # Nabe
        if fein:
            for k in range(16):                                                                  # Speichen, abwechselnd von beiden Nabenflanschen
                a = 2 * math.pi * k / 16; s = 1 if k % 2 else -1
                N.rohr([(c[0] + s * .03, c[1] + .022 * math.sin(a), c[2] + .022 * math.cos(a), .0035), (c[0], c[1] + .3 * math.sin(a + .25 * s), c[2] + .3 * math.cos(a + .25 * s), .0035)], METALL, n=3, zu=(False, False))
    rk = lambda a, l: (0, a[1] + l * .951, a[2] - l * .309)                                     # Steuerachse 72°
    SU, SO = rk(VR, .40), rk(VR, .56)                                                            # Steuerrohr unten, oben
    SK = (0, TL[1] + .55 * .956, TL[2] - .55 * .292)                                             # Sattelrohr 73°
    r = .018 if fein else .022
    N.rohr([zwischen(SU, SO, .15) + (r,), zwischen(SK, TL, .1) + (r,)], LACK, n=nr)             # Oberrohr
    N.rohr([zwischen(SU, SO, .2) + (r * 1.2,), TL + (r * 1.2,)], LACK, n=nr)                    # Unterrohr
    N.rohr([TL + (r,), SK + (r,)], LACK, n=nr)                                                   # Sattelrohr
    N.rohr([SU + (r * 1.3,), SO + (r * 1.3,)], LACK, n=nr)                                       # Steuerrohr
    for s in (-1, 1):
        N.rohr([(s * .025, TL[1], TL[2], .011), (s * .065, HR[1], HR[2], .009)], LACK, n=6)      # Kettenstreben
        N.rohr([(s * .02, SK[1] - .02, SK[2] - .01, .009), (s * .065, HR[1] + .01, HR[2] + .005, .008)], LACK, n=6)   # Sattelstreben
        N.rohr([(s * .048, SU[1] - .01, SU[2] + .005, .013), (s * .05, .55, .505, .011), (s * .05, VR[1], VR[2], .009)], LACK, n=6)   # Gabel
    N.kiste((0, SU[1] - .005, SU[2]), (.06, .015, .025), LACK)                                   # Gabelkrone
    SA = (0, .925, -.252)                                                                        # Sattelklemme
    N.rohr([zwischen(SK, TL, -.02) + (.013,), SA + (.013,)], METALL, n=6)                        # Sattelstütze
    N.rohr([(0, .925, -.39, .07, .03), (0, .935, -.36, .085, .035), (0, .94, -.29, .07, .03), (0, .935, -.2, .035, .025), (0, .93, -.13, .022, .02)], DUNKEL, n=10 if fein else 6)   # Sattel
    VS = (0, .955, .37)                                                                          # Vorbau vorn
    N.rohr([SO + (.014,), (0, .945, .35, .014), VS + (.014,)], METALL, n=6)                      # Gabelschaft und Vorbau
    gx, gy, gz = SITZ['velo']['griff']
    for s in (-1, 1):                                                                            # Lenker nach hinten geschwungen, Griffe
        N.rohr([(0, VS[1], VS[2], .011), (s * .12, VS[1], VS[2] + .01, .011), (s * .21, gy - .015, .35, .011), (s * .25, gy - .005, .30, .011)], METALL, n=6, zu=(False, False))
        N.rohr([(s * .245, gy - .005, .305, .017), (s * .29, gy + .002, .225, .017)], DUNKEL, n=8)
    for s, (px, py, pz) in zip((1, -1), SITZ['velo']['fuss']):                                    # Kurbeln und Pedale (links hinten oben, rechts vorn unten)
        N.rohr([(s * .07, TL[1], TL[2], .012), (s * .13, py, pz, .01)], METALL, n=6)
        N.kiste((px, py - .01, pz), (.045, .01, .03), DUNKEL)
    N.scheibe((-.06, TL[1], TL[2]), .1, .006, METALL, 24 if fein else 12)                         # Kettenblatt rechts
    N.scheibe((-.065, HR[1], HR[2]), .04, .01, METALL, 12 if fein else 8)                         # Ritzel
    N.rohr([(-.062, TL[1] + .1, TL[2], .005), (-.062, HR[1] + .04, HR[2], .005)], DUNKEL, n=4)  # Kette oben
    N.rohr([(-.062, TL[1] - .1, TL[2], .005), (-.062, HR[1] - .04, HR[2], .005)], DUNKEL, n=4)  # Kette unten
    N.scheibe((0, TL[1], TL[2]), .03, .08, DUNKEL, 8)                                            # Tretlager
    N.reif(VR, .372, .006, .026, SCHUTZ, ng // 2, 6, -.2, math.radians(200))                     # Schutzbleche
    N.reif(HR, .372, .006, .028, SCHUTZ, ng // 2, 6, math.radians(25), math.radians(200))
    for s in (-1, 1):                                                                            # Gepäckträger
        N.rohr([(s * .07, .79, -.27, .006), (s * .07, .8, -.78, .006)], METALL, n=4)
        N.rohr([(s * .07, .8, -.76, .006), (s * .068, HR[1] + .02, HR[2] - .01, .006)], METALL, n=4)
        N.rohr([(s * .07, .79, -.29, .005), (s * .04, SK[1] - .04, SK[2] - .03, .005)], METALL, n=4)
    for z in (-.4, -.55, -.7): N.rohr([(-.07, .795, z, .005), (.07, .795, z, .005)], METALL, n=4)
    N.kugel((0, .79, -.8), (.04, .022, .015), LICHTH, n=8)                                       # Rücklicht am Gepäckträger
    N.kugel((0, SU[1] + .02, SU[2] + .055), (.03, .028, .03), lambda p: LICHTV if p[2] > SU[2] + .07 else DUNKEL, n=8)   # Scheinwerfer an der Gabelkrone
    return N.objekt(name)


def moto(name, fein):
    """Naked Bike: Räder bei z .72 und -.68 wie bisher, Radius .31."""
    N = Netz(); ng, nk = (32, 8) if fein else (18, 5)
    VR, HR = (0, .31, .72), (0, .31, -.68)
    N.reif(VR, .255, .055, .06, REIFEN, ng, nk); N.reif(HR, .25, .06, .08, REIFEN, ng, nk)        # Reifen
    for c, br in ((VR, .05), (HR, .07)):
        N.reif(c, .198, .012, br, METALL, ng, 4)                                                  # Felgen
        N.scheibe(c, .045, .15, DUNKEL, 10)                                                       # Nabe
        for k in range(5):                                                                        # Gussspeichen
            a = 2 * math.pi * k / 5 + .3
            N.rohr([(0, c[1] + .04 * math.sin(a), c[2] + .04 * math.cos(a), .012, .007), (0, c[1] + .19 * math.sin(a + .15), c[2] + .19 * math.cos(a + .15), .009, .006)], METALL, n=4, quer=(1, 0, 0))
    for s in (-1, 1): N.scheibe((s * .07, VR[1], VR[2]), .15, .006, METALL, 20 if fein else 10)    # Bremsscheiben vorn
    N.scheibe((-.07, HR[1], HR[2]), .11, .006, METALL, 16 if fein else 8)
    g = lambda l: (VR[1] + l * .906, VR[2] - l * .423)                                            # Gabel 25° nach hinten geneigt
    for s in (-1, 1):
        N.rohr([(s * .085, VR[1], VR[2] + .01, .032), (s * .085, *g(.33), .032)], DUNKEL, n=8)    # Gleitrohre
        N.rohr([(s * .085, *g(.33), .024), (s * .085, *g(.72), .024)], METALL, n=8)               # Standrohre
    for l in (.5, .66): N.kiste((0, *g(l)), (.11, .018, .04), DUNKEL)                             # Gabelbrücken
    N.reif(VR, .325, .008, .06, LACK, ng // 3, 6, math.radians(20), math.radians(140))            # Kotflügel vorn
    N.kugel((0, .93, .51), (.092, .092, .075), lambda p: LICHTV if p[2] > .55 else DUNKEL, n=14 if fein else 10)   # Scheinwerfer
    gx, gy, gz = SITZ['moto']['griff']
    for s in (-1, 1):                                                                             # Lenker, Griffe, Spiegel
        N.rohr([(0, gy - .02, .425, .011), (s * .2, gy - .01, .395, .011), (s * .27, gy, .37, .011)], METALL, n=6, zu=(False, True))
        N.rohr([(s * .265, gy, gz + .012, .018), (s * .37, gy + .005, gz - .02, .018)], DUNKEL, n=8)
        N.rohr([(s * .22, gy - .005, .39, .006), (s * .27, 1.22, .37, .006)], DUNKEL, n=4)
        N.kugel((s * .285, 1.245, .37), (.06, .038, .014), DUNKEL, n=8)
    N.rohr([(0, .90, .40, .09, .07), (0, .94, .3, .155, .115), (0, .93, .14, .165, .12), (0, .89, -.0, .14, .09), (0, .855, -.07, .08, .045)], LACK, n=14 if fein else 8)   # Tank
    N.rohr([(0, .80, -.04, .11, .04), (0, .815, -.18, .15, .05), (0, .82, -.36, .14, .05), (0, .84, -.52, .09, .04)], DUNKEL, n=12 if fein else 8)   # Sitzbank
    N.rohr([(0, .77, -.40, .13, .06), (0, .83, -.62, .1, .06), (0, .90, -.82, .065, .045), (0, .93, -.9, .045, .035)], LACK, n=12 if fein else 8)   # Heck
    N.kugel((0, .93, -.925), (.055, .025, .018), LICHTH, n=8)                                     # Rücklicht
    N.rohr([(0, .85, -.82, .012), (0, .66, -.86, .012)], DUNKEL, n=4)                             # Kennzeichenhalter
    N.kiste((0, .6, -.875), (.085, .065, .006), SCHILD)                                           # Kennzeichen (hinten, weiss)
    N.kiste((0, .43, .03), (.13, .12, .17), DUNKEL)                                               # Motor: Kurbelgehäuse
    N.kiste((0, .63, .13), (.11, .09, .1), DUNKEL)                                                # Zylinder
    for y in (.57, .61, .65, .69): N.kiste((0, y, .13), (.125, .006, .115), METALL)               # Kühlrippen
    N.scheibe((.135, .42, .02), .07, .02, METALL, 12 if fein else 8)                              # Kupplungsdeckel links
    for s in (-1, 1):                                                                             # Rahmen, Schwinge, Federbeine, Fussrasten
        N.rohr([(0, .90, .38, .025), (s * .1, .8, .05, .025), (s * .11, .5, -.17, .025)], DUNKEL, n=6)
        N.rohr([(s * .11, .45, -.18, .025, .02), (s * .1, HR[1], HR[2], .02, .016)], DUNKEL, n=6)
        N.rohr([(s * .1, .39, -.5, .022), (s * .1, .79, -.35, .022)], METALL, n=6)
        N.rohr([(s * .11, .39, -.14, .012), (s * .21, .39, -.14, .012)], DUNKEL, n=6)
    N.rohr([(0, .86, .38, .022), (0, .32, .28, .022), (0, .22, .03, .022), (0, .3, -.18, .022)], DUNKEL, n=6)   # Unterzug
    N.rohr([(-.05, .62, .24, .022), (-.08, .36, .26, .022), (-.12, .2, .02, .024), (-.16, .27, -.3, .026)], METALL, n=8, zu=(True, False))   # Krümmer rechts
    N.rohr([(-.165, .3, -.32, .045), (-.17, .36, -.5, .055), (-.17, .41, -.74, .05)], METALL, n=10 if fein else 6)   # Schalldämpfer
    return N.objekt(name)


def helme(sfx, fein):
    """Velohelm: Schale über dem Kopf mit Lüftungsschlitzen; Motorradhelm: Integralhelm mit Visier. Mitte = Schädelmitte der Figur."""
    n = 20 if fein else 12; z = {}
    H = Netz(); H.kugel((0, .03, -.024), (.115, .118, .143), lambda p: DUNKEL if abs(p[0]) < .012 and p[1] > .1 else LACK, n=n, boden=lambda q: -.01 + .32 * q)   # Rand vorn über der Stirn, hinten tiefer
    z['helm_velo' + sfx] = H.objekt('helm_velo' + sfx)
    H = Netz(); H.kugel((0, -.005, .006), (.13, .148, .142), lambda p: VISIER if p[2] > .07 and -.03 < p[1] < .055 and abs(p[0]) < .095 else LACK, n=n + 4); z['helm_moto' + sfx] = H.objekt('helm_moto' + sfx)
    return z


bpy.ops.wm.read_factory_settings(use_empty=True)
zahl = {'velo': velo('velo', True), 'moto': moto('moto', True), 'velo_grob': velo('velo_grob', False), 'moto_grob': moto('moto_grob', False)}
zahl.update(helme('', True)); zahl.update(helme('_grob', False))
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
statisch_exportieren(ZIEL, list(zahl)); statisch_exportieren(ZIEL.replace('.glb', '_grob.glb'), [n for n in zahl if n.endswith('_grob')])   # Desktop mit beiden Stufen (die grobe ab 30 m), Handy nur grob
print('Dreiecke:', zahl, '| Dateien', os.path.getsize(ZIEL), 'und', os.path.getsize(ZIEL.replace('.glb', '_grob.glb')), 'Bytes')
