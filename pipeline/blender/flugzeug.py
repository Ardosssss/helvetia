"""Verkehrsflugzeug für Helvetia (Reiseflug, An- und Abflüge Zürich und Genf) -> ../../modelle/flugzeug.glb (Desktop) und flugzeug_grob.glb (Handy).
Eigene Arbeit, per Skript in Blender gebaut, Formen genähert (Kurz- und Mittelstreckenflugzeug mit zwei Triebwerken), kein bestimmtes Muster, keine Bemalung einer Gesellschaft.

Masse wie fgGeo in src/flugzeuge.js: Rumpf 37,7 m lang, Durchmesser 3,96 m, Spannweite 36 m, Triebwerke bei x ±5,7 m unter den Flügeln, Fahrwerk an denselben Stellen.
Rumpf als Röhre mit runden Querschnitten: stumpfe Nase mit Cockpitfenstern, gerader Mittelteil mit Fensterreihe, nach oben gezogener Heckkonus; Bauch grau.
Flügel mit Profildicke, 25° Pfeilung und V-Stellung, Winglets; Höhenleitwerk; Seitenleitwerk; Triebwerksgondeln mit dunklem Einlauf und Pylonen; Fahrwerk nur im Netz '_rad'.
Netze: 'flugzeug' (Fahrwerk eingefahren) und 'flugzeug_rad' (ausgefahren), dazu dieselben mit _grob.
Bereiche je Fläche (Bits wie bei mensch.py), das Spiel färbt sie: 0 Rumpf weiss, 1 Bauch grau, 2 dunkel (Fenster, Einlauf, Räder), 3 Triebwerk, 4 Leitwerk und Winglets in der Farbe der Gesellschaft, 5 Flügel.
Aufruf: python3 flugzeug.py (Python mit dem Modul bpy) oder blender -b -P flugzeug.py
"""
import bpy, bmesh, math, os, sys

HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
from bau import B, Netz, statisch_exportieren                                                    # gemeinsame Bauwerkzeuge (bau.py)

ZIEL = os.path.join(HIER, '..', '..', 'modelle', 'flugzeug.glb')
WEISS, BAUCH, DUNKEL, TRIEB, LIVERY, FLUEGEL = range(6)


def rumpf_bereich(p):
    x, y, z = p
    if 15.2 < z < 16.5 and y > .45 and abs(x) < 1.35: return DUNKEL                             # Cockpitfenster
    if -11.5 < z < 13.5 and .35 < y < .62 and abs(x) > 1.7: return DUNKEL                        # Fensterreihe
    return BAUCH if y < -.8 else WEISS


def flaeche(N, wurzel, spitze, dicke, m, n_profil=4):
    """Tragfläche als Loft zwischen Wurzel und Spitze: (x, y, z_vorne, Tiefe); Profil mit runder Nase, dünner Hinterkante; beidseitig."""
    for s in (-1, 1):
        R = []
        for (x, y, zv, t), d in ((wurzel, dicke), (spitze, dicke * .45)):
            ring = []
            for i in range(n_profil + 1):                                                        # Oberseite von vorn nach hinten
                u = i / n_profil; ring.append((s * x, y + d * .5 * math.sin(math.pi * min(1, u * 1.3)) * (1 - u * .6), zv - t * u))
            for i in range(n_profil - 1, 0, -1):                                                 # Unterseite zurück
                u = i / n_profil; ring.append((s * x, y - d * .25 * math.sin(math.pi * min(1, u * 1.3)) * (1 - u * .6), zv - t * u))
            R.append([N.bm.verts.new(B(*q)) for q in ring])
        k = len(R[0])
        for j in range(k): N._f((R[0][j], R[0][(j + 1) % k], R[1][(j + 1) % k], R[1][j]), m)
        N._f(R[0], m, True); N._f(R[1][::-1], m, True)


def flugzeug(name, fein, rad):
    N = Netz(); n = 20 if fein else 10
    N.rohr([(0, -.35, 18.9, .08), (0, -.28, 18.6, .45), (0, -.18, 17.9, .95), (0, -.06, 16.9, 1.45), (0, 0, 15.6, 1.85), (0, 0, 14.0, 1.98), (0, 0, -11.5, 1.98),
            (0, .15, -13.5, 1.75), (0, .45, -15.5, 1.3), (0, .8, -17.4, .75), (0, 1.05, -18.8, .3)], rumpf_bereich, n=n, quer=(1, 0, 0))
    flaeche(N, (1.8, -1.15, 5.4, 6.8), (17.9, -.3, -2.2, 1.5), .55, FLUEGEL, 5 if fein else 3)   # Flügel, 25° gepfeilt, V-Stellung
    for s in (-1, 1):                                                                            # Winglets
        N.rohr([(s * 17.95, -.3, -2.6, .06, .55), (s * 18.05, 1.9, -3.5, .04, .25)], LIVERY, n=4, quer=(0, 0, 1))
    flaeche(N, (.9, .95, -13.4, 3.8), (6.2, 1.35, -16.6, 1.4), .3, WEISS, 3)                     # Höhenleitwerk
    R = []                                                                                       # Seitenleitwerk (Profil senkrecht)
    for (y, zv, t, d) in ((1.6, -12.2, 6.2, .5), (7.6, -16.4, 2.3, .22)):
        R.append([N.bm.verts.new(B(*q)) for q in ((0, y, zv), (d / 2, y, zv - t * .3), (d * .15, y, zv - t), (-d * .15, y, zv - t), (-d / 2, y, zv - t * .3))])
    for j in range(5): N._f((R[0][j], R[0][(j + 1) % 5], R[1][(j + 1) % 5], R[1][j]), LIVERY)
    N._f(R[1][::-1], LIVERY, True)
    for s in (-1, 1):                                                                            # Triebwerke mit Einlauf und Pylon
        x = s * 5.7
        N.rohr([(x, -2.05, 5.75, .92), (x, -2.05, 5.2, .98), (x, -2.05, 3.0, .95), (x, -2.08, 1.6, .7), (x, -2.1, 1.2, .5)], TRIEB, n=n, quer=(1, 0, 0), zu=(True, False))
        N.rohr([(x, -2.05, 5.76, .86), (x, -2.05, 5.7, .86)], DUNKEL, n=n, quer=(1, 0, 0), zu=(False, True))   # Einlauf
        N.kiste((x, -1.25, 3.6), (.1, .3, 1.5), TRIEB)
    if rad:
        def bein(x, z, h, r_rad, paar):
            N.rohr([(x, -1.6, z, .1), (x, -1.6 - h, z, .1)], TRIEB, n=6)
            for dx in ((-.28, .28) if paar else (0,)):
                N.scheibe((x + dx, -1.6 - h, z), r_rad, .26, DUNKEL, 12 if fein else 8)
        bein(0, 13.5, 1.35, .35, True)                                                           # Bugfahrwerk
        for s in (-1, 1): bein(s * 3.7, -.3, 1.4, .55, True)                                     # Hauptfahrwerk
    bmesh.ops.recalc_face_normals(N.bm, faces=list(N.bm.faces))
    return N.objekt(name)


bpy.ops.wm.read_factory_settings(use_empty=True)
zahl = {}
for fein, sfx in ((True, ''), (False, '_grob')):
    zahl['flugzeug' + sfx] = flugzeug('flugzeug' + sfx, fein, False); zahl['flugzeug_rad' + sfx] = flugzeug('flugzeug_rad' + sfx, fein, True)
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
statisch_exportieren(ZIEL, [n for n in zahl if not n.endswith('_grob')]); statisch_exportieren(ZIEL.replace('.glb', '_grob.glb'), [n for n in zahl if n.endswith('_grob')])   # Desktop und Handy getrennt
print('Dreiecke:', zahl, '| Dateien', os.path.getsize(ZIEL), 'und', os.path.getsize(ZIEL.replace('.glb', '_grob.glb')), 'Bytes')
