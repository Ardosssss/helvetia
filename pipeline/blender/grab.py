"""Gräber für Friedhöfe -> ../../modelle/grab.glb (Desktop fein und grob, Handy mittel und grob).
Eigene Arbeit, per Skript in Blender gebaut. Formen nach dem, was auf Schweizer Friedhöfen üblich ist, genähert, keine wirklichen Gräber, keine Namen.

Ursprung am Boden in der Mitte des Beets, Grabmal hinten (z -0,75), Weg vorn (+z). Einfassung 0,72 × 1,5 m, Reihenabstand 2,4 m, Platz 1,1 m (src/freizeit.js).
rund: Stein mit gerundeter Oberkante, zwei Reihen Blumen. schraeg: Stein mit schräger Oberkante, Kiesbeet mit Buchskugeln. fels: Findling mit Bodendecker. kreuz: Steinkreuz auf Sockel.
holz: Holzkreuz mit Dächlein auf frischem Grab voller Blumen. stele: schmale hohe Stele mit Bronzekreuz. platte: liegende Platte (Urnengrab). leer: nur der Kiesweg.
Bereiche je Fläche: 0 Grabstein (Farbe je Grab), 1 Inschrift, 2 Einfassung, 3 Erde, 4 Blätter hell, 5 Blüten (Farbe je Grab), 6 Holz, 7 Bronze, 8 Grablicht rot, 9 Blätter dunkel, 10 Kies.
Aufruf: python3 grab.py (Python mit dem Modul bpy) oder blender -b -P grab.py
"""
import bpy, bmesh, math, os, random, sys
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
from bau import B, Netz, statisch_exportieren
from mathutils import Vector, noise

ZIEL = os.path.join(HIER, '..', '..', 'modelle', 'grab.glb')
STEIN, SCHRIFT, RAND, ERDE, BLATT, BLUETE, HOLZ, BRONZE, LICHT, DUNKEL, KIES = range(11)


def dazu(N, bm2, m, flach=True):
    """Teilnetz anhängen; Richtung der Flächen nach aussen."""
    bmesh.ops.recalc_face_normals(bm2, faces=bm2.faces[:]); me = bpy.data.meshes.new('t'); bm2.to_mesh(me); bm2.free(); n0 = len(N.bm.faces); N.bm.from_mesh(me); bpy.data.meshes.remove(me); N.bm.faces.ensure_lookup_table()
    for f in N.bm.faces[n0:]:
        N.marke[f] = m
        if flach: N.flach.add(f)


def prisma(N, P, z0, z1, m, fase=.012):
    """Umriss P (x, y) von z0 bis z1, Kanten gefast."""
    bm = bmesh.new(); A = [bm.verts.new(B(x, y, z0)) for x, y in P]; C = [bm.verts.new(B(x, y, z1)) for x, y in P]; n = len(P)
    bm.faces.new(A); bm.faces.new(C[::-1])
    for i in range(n): bm.faces.new((A[i], A[(i + 1) % n], C[(i + 1) % n], C[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if fase:
        ks = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > .7 and max(v.co.z for v in e.verts) > .02]; bmesh.ops.bevel(bm, geom=ks, offset=fase, segments=1, affect='EDGES')
    dazu(N, bm, m)


def quader(N, c, h, m, fase=.008): prisma(N, [(c[0] - h[0], c[1] - h[1]), (c[0] + h[0], c[1] - h[1]), (c[0] + h[0], c[1] + h[1]), (c[0] - h[0], c[1] + h[1])], c[2] - h[2], c[2] + h[2], m, fase)


def flaeche(N, P, m, oben=True):
    f = N._f([N.bm.verts.new(B(*p)) for p in P], m, True); f.normal_update()
    if (f.normal.z < 0) == oben: f.normal_flip()


def schrift(N, y, z, breite, zeilen, r):
    """Inschrift: Zeilen aus kurzen Balken (Wörter), nicht lesbar."""
    for i in range(zeilen):
        yy = y - i * .075; h = .014 if i else .02; x = -breite * (.5 - .12 * r.random()); ende = -x
        while x < ende - .03:
            w = min(ende - x, .05 + r.random() * .09); f = N._f([N.bm.verts.new(B(*p)) for p in ((x, yy - h, z), (x + w, yy - h, z), (x + w, yy + h, z), (x, yy + h, z))], SCHRIFT, True); f.normal_update()
            if f.normal.y > 0: f.normal_flip()                                                              # Spiel +z = Blender -y
            x += w + .025


def einfassung(N, h=.11, b=.05):
    for sx in (-1, 1): quader(N, (sx * (.36 - b / 2), h / 2 - .08, 0), (b / 2, h / 2 + .08, .75), RAND)
    for sz in (-1, 1): quader(N, (0, h / 2 - .08, sz * (.75 - b / 2)), (.36 - b, h / 2 + .08, b / 2), RAND, .006)


def erde(N, y=.085, m=ERDE): flaeche(N, [(-.32, y, -.71), (.32, y, -.71), (.32, y, .71), (-.32, y, .71)], m)


def pflanze(N, x, z, y, rad, hoch, r, blaetter=7, blueten=2, m=BLATT):
    a0 = r.random() * 6.28
    for i in range(blaetter):
        a = a0 + i * 6.283 / blaetter + r.uniform(-.25, .25); l = rad * r.uniform(.75, 1.15); q = rad * .34; ca, sa = math.cos(a), math.sin(a); h = hoch * r.uniform(.45, .95)
        N._f([N.bm.verts.new(B(*p)) for p in ((x - sa * q * .5, y + h * .35, z + ca * q * .5), (x + sa * q * .5, y + h * .35, z - ca * q * .5), (x + ca * l * .6 + sa * q, y + h, z + sa * l * .6 - ca * q), (x + ca * l, y + h * .55, z + sa * l), (x + ca * l * .6 - sa * q, y + h, z + sa * l * .6 + ca * q))], m if r.random() < .7 else DUNKEL, True)
    for i in range(blueten):
        a = r.random() * 6.283; d = rad * .45 * r.random(); bx, bz, by, s = x + math.cos(a) * d, z + math.sin(a) * d, y + hoch * r.uniform(1.0, 1.25), rad * r.uniform(.3, .42); w = r.random() * 6.28; kx, kz = r.uniform(-.35, .35), r.uniform(-.35, .35)
        P = [(bx + s * math.cos(w + k * 1.2566), by + s * (math.cos(w + k * 1.2566) * kx + math.sin(w + k * 1.2566) * kz), bz + s * math.sin(w + k * 1.2566)) for k in range(5)]; c = N.bm.verts.new(B(bx, by - s * .3, bz)); V = [N.bm.verts.new(B(*p)) for p in P]
        for k in range(5): N._f((V[(k + 1) % 5], V[k], c), BLUETE, True)


def beet(N, r, nx=3, nz=6, y=.085, z0=-.6, z1=.6, blueten=2, m=BLATT):
    for i in range(nz):
        for k in range(nx): pflanze(N, -.21 + .42 * k / max(1, nx - 1) + r.uniform(-.025, .025), z0 + (z1 - z0) * i / max(1, nz - 1) + r.uniform(-.03, .03), y, .115, .10 + r.random() * .04, r, 6, blueten if (i + k) % 2 == 0 else 1, m)


def busch(N, c, rad, r, m=DUNKEL, n=2):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=n, radius=1)
    for v in bm.verts:
        s = 1 + .16 * noise.noise(v.co * 2.7 + Vector((c[0] * 9, c[2] * 9, 3))); v.co = B(c[0] + v.co.x * rad * s, c[1] + v.co.z * rad * s * .92, c[2] - v.co.y * rad * s)
    dazu(N, bm, m, True)


def grablicht(N, x, z, y):
    N.rohr([(x, y, z, .034), (x, y + .12, z, .036)], LICHT, n=7); N.rohr([(x, y + .12, z, .039), (x, y + .135, z, .039), (x, y + .165, z, .014)], BRONZE, n=7)


def kiesweg(N): flaeche(N, [(-.56, .012, .80), (.56, .012, .80), (.56, .012, 1.62), (-.56, .012, 1.62)], KIES)


def sockel(N, b=.33, t=.12, h=.14, z=-.86): quader(N, (0, h / 2 - .06, z), (b, h / 2 + .06, t), STEIN)


def bogen(b, h0, h1, n=9): return [(-b, .12), (b, .12)] + [(b * math.cos(math.pi * i / n), h0 + (h1 - h0) * math.sin(math.pi * i / n)) for i in range(n + 1)]


def g_rund(N, r):
    sockel(N); prisma(N, bogen(.28, .78, .95), -.93, -.79, STEIN); schrift(N, .72, -.788, .4, 4, r); einfassung(N); erde(N); beet(N, r); grablicht(N, .22, .60, .085)


def g_schraeg(N, r):
    sockel(N, .36); prisma(N, [(-.31, .12), (.31, .12), (.31, .72), (.12, .93), (-.31, .86)], -.94, -.79, STEIN); schrift(N, .66, -.788, .42, 3, r); einfassung(N, .09); erde(N, .075, KIES)
    for x, z, s in ((-.14, -.42, .13), (.15, -.05, .10), (-.10, .36, .12)): busch(N, (x, .075 + s * .7, z), s, r)
    for x, z in ((.16, -.45), (-.16, -.02), (.14, .33), (.05, .55)): pflanze(N, x, z, .075, .12, .13, r, 7, 3)


def g_fels(N, r):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1)
    for v in bm.verts:
        p = v.co.copy(); s = 1 + .30 * noise.noise(p * 1.3 + Vector((4, 1, 7))) + .10 * noise.noise(p * 3.7); x, y, z = p.x * s, p.z * s, -p.y * s
        if z > .42: z = .42 + (z - .42) * .15                                                              # vorn gespalten für die Schrift
        v.co = B(x * .36, .42 + y * .5, -.86 + z * .19)
    me = bpy.data.meshes.new('f'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('f', me); bpy.context.collection.objects.link(o); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = .17
    e = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); bm = bmesh.new(); bm.from_mesh(e); dazu(N, bm, STEIN); schrift(N, .55, -.752, .3, 3, r); einfassung(N, .10); erde(N); beet(N, r, 3, 5, z0=-.5, blueten=1, m=DUNKEL); busch(N, (-.17, .15, -.50), .12, r)


def g_kreuz(N, r):
    sockel(N, .30, .15, .26); sockel(N, .36, .19, .10); prisma(N, [(-.075, .24), (.075, .24), (.065, .74), (.25, .74), (.25, .87), (.065, .87), (.06, 1.12), (-.06, 1.12), (-.065, .87), (-.25, .87), (-.25, .74), (-.065, .74)], -.92, -.80, STEIN, .01); schrift(N, .17, -.708, .4, 2, r)
    einfassung(N); erde(N); beet(N, r, 3, 5); grablicht(N, -.2, .6, .085)


def g_holz(N, r):
    quader(N, (0, .55, -.84), (.045, .62, .03), HOLZ, .006); quader(N, (0, .82, -.835), (.27, .045, .026), HOLZ, .006); quader(N, (0, .60, -.80), (.17, .075, .012), HOLZ, .004); schrift(N, .625, -.786, .26, 2, r)
    for s in (-1, 1): prisma(N, [(0, 1.21), (s * .20, 1.05), (s * .20, 1.03), (0, 1.185)], -.93, -.74, HOLZ, 0)
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=6, radius=1); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -.2], context='VERTS')
    for v in bm.verts: v.co = B(v.co.x * .40, max(-.04, v.co.z * .17), -v.co.y * .80)
    dazu(N, bm, ERDE)
    for i in range(30):
        a = r.random() * 6.28; d = math.sqrt(r.random()) * .88; x, z = math.cos(a) * d * .36, math.sin(a) * d * .74; pflanze(N, x, z, .16 * math.sqrt(max(0, 1 - d * d)), .11, .10, r, 5, 2)


def g_stele(N, r):
    sockel(N, .30, .14, .10); prisma(N, [(-.17, .08), (.17, .08), (.17, 1.18), (-.17, 1.27)], -.95, -.77, STEIN); schrift(N, .62, -.768, .26, 4, r); quader(N, (0, .95, -.762), (.012, .11, .01), BRONZE, 0); quader(N, (0, .985, -.762), (.06, .012, .01), BRONZE, 0)
    einfassung(N, .08, .035); erde(N, .06); beet(N, r, 3, 5, .06, m=DUNKEL); busch(N, (.17, .13, -.48), .12, r)


def g_platte(N, r):
    einfassung(N, .09); erde(N, .06); prisma(N, [(-.27, .05), (.27, .05), (.27, .15), (-.27, .15)], -.62, -.02, STEIN, .014)
    for i in range(3):
        y = .152; z = -.46 + i * .13; w = .17 - .03 * i; flaeche(N, [(-w, y, z - .018), (w, y, z - .018), (w, y, z + .018), (-w, y, z + .018)], SCHRIFT)
    beet(N, r, 3, 3, .06, z0=.14); grablicht(N, .2, -.02, .15)


def grob(N, art, r, mittel=False):
    """ferne Stufe; mittel: Handy aus der Nähe mit Inschrift und Pflanzen statt Pyramiden: gleicher Umriss, Beet als niedriger Block mit ein paar Blütenflecken"""
    if art == 'holz': quader(N, (0, .6, -.84), (.045, .62, .03), HOLZ, 0); quader(N, (0, .82, -.830), (.27, .045, .027), HOLZ, 0)
    elif art == 'kreuz': quader(N, (0, .12, -.86), (.30, .14, .15), STEIN, 0); quader(N, (0, .68, -.86), (.065, .44, .06), STEIN, 0); quader(N, (0, .805, -.86), (.25, .065, .061), STEIN, 0)
    elif art == 'platte': quader(N, (0, .09, -.32), (.27, .06, .3), STEIN, 0)
    elif art == 'stele': prisma(N, [(-.17, 0), (.17, 0), (.17, 1.18), (-.17, 1.27)], -.95, -.77, STEIN, 0)
    elif art == 'schraeg': prisma(N, [(-.31, 0), (.31, 0), (.31, .72), (.12, .93), (-.31, .86)], -.94, -.79, STEIN, 0)
    elif art == 'fels': prisma(N, [(-.34, 0), (.35, 0), (.33, .5), (.17, .86), (-.12, .9), (-.31, .6)], -.98, -.78, STEIN, 0)
    else: prisma(N, bogen(.28, .78, .95, 4), -.93, -.79, STEIN, 0)
    if art != 'holz':
        N.kiste((0, .01, 0), (.36, .09, .75), RAND)
        y = .102; flaeche(N, [(-.31, y, -.7), (.31, y, -.7), (.31, y, .7), (-.31, y, .7)], KIES if art == 'schraeg' else ERDE)
    if mittel:
        if art in ('rund', 'schraeg', 'stele'): schrift(N, .72 if art == 'rund' else .64, {'stele': -.768}.get(art, -.788), .26 if art == 'stele' else .4, 3, r)
        if art == 'fels': schrift(N, .6, -.778, .34, 3, r)
        if art == 'stele': quader(N, (0, .95, -.762), (.012, .11, .01), BRONZE, 0); quader(N, (0, .985, -.761), (.06, .012, .01), BRONZE, 0)
        for i in range(10):
            z = -.6 + (i // 2) * .3 + r.uniform(-.04, .04)
            if art == 'platte' and z < .1: continue
            pflanze(N, (-.15 if i % 2 else .15) + r.uniform(-.05, .05), z, .095, .15, .12, r, 5, 1)
        return
    for i in range(7):
        x, z, s = r.uniform(-.2, .2), -.58 + i * .19, r.uniform(.12, .17); h = .11 + .05 * r.random(); V = [N.bm.verts.new(B(x + s * math.cos(w), .09, z + s * math.sin(w))) for w in (0, 1.57, 3.14, 4.71)]; t = N.bm.verts.new(B(x, .1 + h, z))
        for k in range(4): N._f((V[(k + 1) % 4], V[k], t), BLATT if (k + i) % 2 else DUNKEL, True)
        for q in range(2): a, b, c = x + r.uniform(-.1, .1), z + r.uniform(-.08, .08), .055; flaeche(N, [(a - c, .13 + h * .7, b), (a, .12 + h * .7, b - c), (a + c, .13 + h * .7, b), (a, .14 + h * .7, b + c)], BLUETE)


bpy.ops.wm.read_factory_settings(use_empty=True)
zahl = {}
for i, (art, fn) in enumerate((('rund', g_rund), ('schraeg', g_schraeg), ('fels', g_fels), ('kreuz', g_kreuz), ('holz', g_holz), ('stele', g_stele), ('platte', g_platte))):
    for stufe in ('', '_mittel', '_grob'):
        N = Netz(); r = random.Random(40 + i)
        if stufe: grob(N, art, r, stufe == '_mittel')
        else: fn(N, r)
        kiesweg(N); zahl[art + stufe] = N.objekt(art + stufe)
N = Netz(); kiesweg(N); zahl['leer'] = N.objekt('leer')
statisch_exportieren(ZIEL, list(zahl)); print('Dreiecke:', zahl, '| Datei', os.path.getsize(ZIEL), 'Bytes')
