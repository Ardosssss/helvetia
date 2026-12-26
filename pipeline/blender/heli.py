"""Helikopter für Helvetia (Rettungs- und Rundflüge, Garage) -> ../../modelle/heli.glb (Desktop) und heli_grob.glb (Handy).
Eigene Arbeit, per Skript in Blender gebaut, Formen genähert, kein bestimmtes Muster.

Masse wie bisher in src/d_ent.js (vehGeo 'heli', rotorGeo): Rumpf um y 1,8 m, Nase bei z +2,3 m, Heckausleger bis z -5,4 m, Hauptrotor 3,25 m über Boden, Radius 5,2 m.
Rumpf als Röhre mit elliptischen Querschnitten (Kabine, Übergang, schlanker Heckausleger), Kanzel und Seitenfenster als Bereich, Triebwerksverkleidung oben, Rotormast,
Kufen mit Querrohren, Seitenleitwerk, Höhenleitwerk, Heckrotor, weisser Zierstreifen.
Netze: 'heli' (Rumpf) und 'heli_rotor' (Hauptrotor mit vier Blättern, Mitte im Ursprung, dreht im Spiel), dazu dieselben mit _grob.
Bereiche je Fläche (Bits wie bei mensch.py): 0 Lack, 1 Glas, 2 dunkle Teile, 3 weiss, 4 Metall (Kufen), 5 Rotorblätter.
Aufruf: python3 heli.py (Python mit dem Modul bpy) oder blender -b -P heli.py
"""
import bpy, bmesh, math, os, sys

HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
from bau import B, Netz, statisch_exportieren                                                    # gemeinsame Bauwerkzeuge (bau.py)

ZIEL = os.path.join(HIER, '..', '..', 'modelle', 'heli.glb')
LACK, GLAS, DUNKEL, WEISS, METALL, ROTOR = range(6)


def rumpf_bereich(p):
    """Kanzel vorn oben, Seitenfenster, weisser Streifen, sonst Lack."""
    x, y, z = p
    if z > .55 and y > 1.62 - (z - .55) * .25: return GLAS                                       # Kanzel
    if -.7 < z < .5 and 1.85 < y < 2.45 and abs(x) > .5: return GLAS                             # Seitenfenster
    if -2.0 < z < 1.6 and 1.38 < y < 1.5: return WEISS                                           # Zierstreifen
    if z < -1.6 and abs(y - 2.12) < .05 and abs(x) > .1: return WEISS
    return LACK


def heli(name, fein):
    N = Netz(); n = 18 if fein else 10
    N.rohr([(0, 1.5, 2.32, .1, .12), (0, 1.58, 2.15, .45, .45), (0, 1.7, 1.75, .72, .75), (0, 1.82, 1.1, .84, .9), (0, 1.86, .3, .86, .94), (0, 1.88, -.5, .82, .9),
            (0, 1.98, -1.25, .55, .62), (0, 2.08, -1.9, .28, .32), (0, 2.12, -3.0, .2, .22), (0, 2.15, -4.6, .15, .17), (0, 2.17, -5.45, .11, .13)],
           rumpf_bereich, n=n, quer=(1, 0, 0))
    N.kugel((0, 2.82, -.35), (.46, .3, 1.15), LACK, n=n)                                         # Triebwerksverkleidung
    N.kugel((0, 2.98, -.95), (.18, .14, .25), DUNKEL, n=8)                                       # Abgas
    N.rohr([(0, 3.0, .2, .09), (0, 3.22, .2, .09)], DUNKEL, n=8)                                 # Rotormast
    for s in (-1, 1):                                                                            # Kufen mit Querrohren
        N.rohr([(s * 1.0, .07, -1.15, .045), (s * 1.0, .06, 1.35, .045), (s * 1.0, .16, 1.72, .045), (s * 1.0, .32, 1.86, .04)], METALL, n=6)
        for z in (-.55, 1.0): N.rohr([(s * 1.0, .07, z, .04), (s * .9, .55, z, .04), (s * .55, 1.12, z, .04)], METALL, n=6)
    N.rohr([(0, 2.25, -5.25, .04, .42), (0, 2.75, -5.45, .04, .32), (0, 3.15, -5.62, .04, .2)], LACK, n=6, quer=(1, 0, 0))   # Seitenleitwerk
    N.kiste((0, 2.18, -4.55), (.78, .035, .2), LACK)                                             # Höhenleitwerk
    for s in (-1, 1): N.kiste((s * .8, 2.28, -4.55), (.02, .16, .2), WEISS)                      # Endscheiben
    N.scheibe((-.12, 2.6, -5.45), .07, .08, DUNKEL, 8)                                           # Heckrotornabe
    N.kiste((-.17, 2.6, -5.45), (.012, .55, .06), ROTOR); N.kiste((-.17, 2.6, -5.45), (.012, .06, .55), ROTOR)   # Heckrotor (zwei Blätter, steht)
    bmesh.ops.recalc_face_normals(N.bm, faces=list(N.bm.faces))
    return N.objekt(name)


def rotor(name, fein):
    """Hauptrotor: vier Blätter (Länge 5,2 m, Tiefe 0,3 m, 3 cm dick, leicht hängend und verwunden) als flache Quader, Nabe."""
    N = Netz(); N.rohr([(0, -.08, 0, .3), (0, .1, 0, .26)], DUNKEL, n=10 if fein else 6)
    k = 6 if fein else 3
    for b in range(4):
        a = b * math.pi / 2; ca, sa = math.cos(a), math.sin(a); R = []
        for i in range(k + 1):
            r = .3 + (5.2 - .3) * i / k; y = -.12 * (r / 5.2) ** 2; t = .06 * (1 - r / 5.2)        # Durchhang, Verwindung
            ring = []
            for c, d in ((-.15, .015), (.15, .015), (.15, -.015), (-.15, -.015)):                   # Querschnitt im Umlauf: vorn oben, hinten oben, hinten unten, vorn unten
                ring.append(N.bm.verts.new(B(r * ca - c * sa, y + d + c * t * 2, r * sa + c * ca)))
            R.append(ring)
        for i in range(k):
            for j in range(4): N._f((R[i][j], R[i][(j + 1) % 4], R[i + 1][(j + 1) % 4], R[i + 1][j]), ROTOR, True)
        N._f(R[-1], ROTOR, True)
    bmesh.ops.recalc_face_normals(N.bm, faces=list(N.bm.faces))
    return N.objekt(name)


bpy.ops.wm.read_factory_settings(use_empty=True)
zahl = {}
for fein, sfx in ((True, ''), (False, '_grob')):
    zahl['heli' + sfx] = heli('heli' + sfx, fein); zahl['heli_rotor' + sfx] = rotor('heli_rotor' + sfx, fein)
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
statisch_exportieren(ZIEL, [n for n in zahl if not n.endswith('_grob')]); statisch_exportieren(ZIEL.replace('.glb', '_grob.glb'), [n for n in zahl if n.endswith('_grob')])   # Desktop und Handy getrennt
print('Dreiecke:', zahl, '| Dateien', os.path.getsize(ZIEL), 'und', os.path.getsize(ZIEL.replace('.glb', '_grob.glb')), 'Bytes')
