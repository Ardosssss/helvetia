"""Seilbahnfahrzeuge für Helvetia: Gondel, Sessel und Pendelbahnkabine -> ../../modelle/seilbahn.glb (Desktop) und seilbahn_grob.glb (Handy).
Eigene Arbeit, per Skript in Blender gebaut, Formen genähert, keine bestimmte Bauart.

Masse wie sbModelle in src/seilfahrt.js (Ursprung an der Seilklemme, y nach oben): Gondel 1,9 × 2,1 × 1,9 m, Unterkante 4,05 m unter dem Seil;
Sessel 1 m breit, Sitz 2,4 m unter dem Seil; Pendelbahnkabine 3,2 × 3,4 × 5,5 m, Unterkante 5,9 m unter dem Seil.
Gondel und Kabine: im Grundriss gerundete Ecken, unten Wand, rundum Fensterband, Dach gerundet, Gehänge mit Klemme bzw. Laufwerk. Sessel: Sitz, Lehne, Seitenteile, Bügel mit Fussraste.
Bereiche je Fläche (Bits wie bei mensch.py): 0 Wand weiss, 1 Glas, 2 Dach, 3 Gehänge und Metall, 4 Sitz und Polster.
Aufruf: python3 seilbahn.py (Python mit dem Modul bpy) oder blender -b -P seilbahn.py
"""
import bpy, bmesh, math, os, sys

HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
from bau import B, Netz, statisch_exportieren                                                    # gemeinsame Bauwerkzeuge (bau.py)

ZIEL = os.path.join(HIER, '..', '..', 'modelle', 'seilbahn.glb')
WAND, GLAS, DACH, METALL, SITZ = range(5)


def kasten_rund(N, hx, hz, y0, y1, yg0, yg1, r, fein, dach=.2):
    """Kabinenkörper: Grundriss Rechteck mit Eckradius r, Ringe in der Höhe (Wand, Fensterband yg0-yg1, Wand, gewölbtes Dach)."""
    ne = 4 if fein else 2
    def umriss(s, rr):                                                                           # Grundriss-Umlauf mit Eckradius rr, um s verkleinert
        P = []
        for cx, cz, a0 in ((hx - rr, hz - rr, 0), (-(hx - rr), hz - rr, math.pi / 2), (-(hx - rr), -(hz - rr), math.pi), (hx - rr, -(hz - rr), 1.5 * math.pi)):
            for i in range(ne + 1):
                a = a0 + math.pi / 2 * i / ne; P.append(((cx + rr * math.cos(a)) * s, (cz + rr * math.sin(a)) * s))
        return P
    hoehen = [(y0, .96), (y0 + .06, 1), (yg0, 1), (yg1, 1), (y1, 1), (y1 + dach * .6, .92), (y1 + dach, .7)]
    R = [[N.bm.verts.new(B(x, y, z)) for x, z in umriss(s, r)] for y, s in hoehen]; n = len(R[0])
    for i in range(len(R) - 1):
        y = (hoehen[i][0] + hoehen[i + 1][0]) / 2
        m = GLAS if yg0 < y < yg1 else DACH if y > y1 else WAND
        for j in range(n): N._f((R[i][j], R[i][(j + 1) % n], R[i + 1][(j + 1) % n], R[i + 1][j]), m, flach=False)
    N._f(R[0][::-1], WAND, True); N._f(R[-1], DACH, True)


def gondel(name, fein):
    N = Netz()
    kasten_rund(N, .95, .95, -4.05, -2.15, -3.1, -2.2, .28, fein, dach=.2)
    N.rohr([(0, 0, 0, .05), (0, -1.0, 0, .05), (.35, -1.6, 0, .045), (.35, -1.95, 0, .045)], METALL, n=6)   # Gehänge
    N.kiste((0, .05, 0), (.12, .12, .35), METALL)                                                # Klemme
    N.kiste((.35, -1.95, 0), (.5, .04, .1), METALL)                                              # Dachträger
    for s in (-1, 1): N.kiste((0, -3.6, s * .955), (.6, .4, .01), GLAS)                          # Türfenster
    bmesh.ops.recalc_face_normals(N.bm, faces=list(N.bm.faces))
    return N.objekt(name)


def sessel(name, fein):
    N = Netz()
    N.rohr([(0, 0, 0, .04), (0, -1.6, 0, .04), (0, -2.0, -.3, .035)], METALL, n=6)                 # Gehänge
    N.kiste((0, .05, 0), (.1, .1, .3), METALL)
    N.rohr([(-.55, -2.05, -.32, .03), (.55, -2.05, -.32, .03)], METALL, n=5)                       # Querrohr
    for s in (-1, 1): N.rohr([(s * .55, -2.05, -.32, .03), (s * .55, -2.42, -.3, .03), (s * .55, -2.44, .3, .03)], METALL, n=5)   # Seitenteile
    N.kiste((0, -2.42, 0), (.52, .05, .3), SITZ)                                                 # Sitz
    N.kiste((0, -2.08, -.31), (.52, .3, .04), SITZ)                                              # Lehne
    N.rohr([(-.5, -1.82, -.25, .02), (-.5, -1.82, .32, .02), (.5, -1.82, .32, .02), (.5, -1.82, -.25, .02)], METALL, n=4)   # Bügel
    N.rohr([(0, -1.82, .32, .02), (0, -2.75, .42, .02), (0, -2.8, .55, .02)], METALL, n=4); N.kiste((0, -2.8, .55), (.45, .02, .08), METALL)   # Fussraste
    bmesh.ops.recalc_face_normals(N.bm, faces=list(N.bm.faces))
    return N.objekt(name)


def kabine(name, fein):
    N = Netz()
    kasten_rund(N, 1.6, 2.75, -5.9, -2.6, -4.6, -2.8, .45, fein, dach=.25)
    N.kiste((0, -2.25, 0), (.55, .12, 2.1), METALL)                                              # Dachträger
    for s in (-1, 1): N.rohr([(0, -2.2, s * 1.7, .08), (0, -.4, s * .6, .08)], METALL, n=6)       # Gehänge, zwei Arme
    N.kiste((0, -.3, 0), (.25, .3, 1.2), METALL)                                                 # Laufwerk
    for s in (-1, 1): N.scheibe((0, 0, s * .8), .25, .06, METALL, 10 if fein else 6)              # Rollen
    N.kiste((0, -6.0, 0), (1.2, .1, 2.2), METALL)                                                # Boden
    bmesh.ops.recalc_face_normals(N.bm, faces=list(N.bm.faces))
    return N.objekt(name)


bpy.ops.wm.read_factory_settings(use_empty=True)
zahl = {}
for fein, sfx in ((True, ''), (False, '_grob')):
    zahl['gondel' + sfx] = gondel('gondel' + sfx, fein); zahl['sessel' + sfx] = sessel('sessel' + sfx, fein); zahl['kabine' + sfx] = kabine('kabine' + sfx, fein)
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
statisch_exportieren(ZIEL, [n for n in zahl if not n.endswith('_grob')]); statisch_exportieren(ZIEL.replace('.glb', '_grob.glb'), [n for n in zahl if n.endswith('_grob')])   # Desktop und Handy getrennt
print('Dreiecke:', zahl, '| Dateien', os.path.getsize(ZIEL), 'und', os.path.getsize(ZIEL.replace('.glb', '_grob.glb')), 'Bytes')
