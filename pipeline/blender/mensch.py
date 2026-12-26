"""Menschenfigur für Helvetia: durchgehender Körper mit Skelett -> ../../modelle/mensch.glb und mensch_grob.glb (eigene Arbeit, per Skript in Blender gebaut).

Ablauf (alles in Blender, ohne Oberfläche):
  1. Körperteile als anatomisch geformte Röhren (Rumpf, Arme, Beine, Hals, Füsse) und Ellipsoide (Kopf, Kiefer, Nase, Ohren, Haare) übereinander.
  2. Voxel-Remesh verschmilzt alles zu einer geschlossenen Haut, Glätten, Reduzieren auf die Zieldreiecke (fein, grob, fern).
  3. Augen (Weiss und Iris), Brauen und Lippen als kleine Teile dazu.
  4. Skelett mit den Gelenken der Spielfigur (src/d_ent.js animHuman): hips, armL/R, foreL/R, legL/R, shinL/R. Gebaut und gebunden mit 12° abgespreizten Armen;
     das Spiel (src/mensch.js) rechnet diese Abspreizung beim Binden heraus, die Ruhelage ohne Drehung hat hängende Arme.
     Gewichte automatisch (Blender «Bone Heat»), danach geschärft, damit Schulter und Hüfte bei grossen Winkeln nicht einfallen.
  5. Bereich je Fläche als Eckfarbe (4 Bits: R, G, B je 0/1, Alpha 0 für Bit 3): 0 Haut, 1 Haare, 2 Oberteil, 3 Ärmel (Unterarm), 4 Hose, 5 Schuhe, 6 Iris, 7 Kragen, 8 Augenweiss, 9 Lippen,
     10 Oberarm, 11 Beine ab Mitte Oberschenkel (eigene Bereiche, damit z. B. Badekleidung Arme und Beine frei lässt).
     Welches Körperteil (Rumpf mit Kopf, Arme, Beine) eine Fläche ist, sagt der nächste Punkt der Bauteile; die Grenze im Teil legt eine Regel an der Fläche selbst fest
     (Taille, Ellbogen, Handgelenk, Schuhrand, Kragen, Haaransatz über der Schädelform). Das Spiel färbt die Bereiche je Figur (st.skin, st.hair, st.top, st.sleeve, st.bottom, st.shoes, st.collar).
  6. Export glb: mensch.glb mit den Netzen mensch_kurz und mensch_lang (lange Haare), mensch_grob.glb mit denselben in grob (_grob) und fern (_fern, ohne Gesichtsteile);
     mit Skin, ohne Animationen (das Spiel bewegt die Gelenke selbst).

Masse in Metern, Spielachsen: y oben, +z vorn, +x links der Figur. Blender: (x, -z, y).
Aufruf: python3 mensch.py  (Python mit dem Modul bpy, z. B. pip install bpy) oder blender -b -P mensch.py
"""
import bpy, bmesh, math, os, sys
from mathutils import Vector, kdtree
from mathutils.bvhtree import BVHTree

HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
from bau import B, S, Bau, rho, remesh                                 # gemeinsame Bauwerkzeuge (bau.py)
from glb_klein import verkleinern
ZIEL = os.path.join(HIER, '..', '..', 'modelle', 'mensch.glb')
FEIN, GROB, FERN = 3600, 1500, 600                        # Zieldreiecke des Körpers (nah, mittel, fern)
HAUT, HAARE, OBEN, AERMEL, HOSE, SCHUHE, AUGEN, KRAGEN, WEISS, LIPPEN, OARM, BEINE = range(12)   # Bereiche (Bits in R, G, B; Bit 3 als Alpha 0)
RUMPF, ARM_L, ARM_R, BEIN_L, BEIN_R = range(5)                                   # Körperteile (Rumpf mit Hals und Kopf)
SCHAEDEL, LANGHAAR = ((0, 1.738, .006), (.079, .108, .097)), ((0, 1.63, -.058), (.082, .135, .05))
SCHULTER, OBERARM, UNTERARM = (.20, 1.465, 0), .30, .26                  # Schultergelenk, Längen bis Ellbogen und Handgelenk
A_WINKEL = .21                                                           # Arme beim Bauen und Binden 12° abgespreizt (A-Haltung), damit sie nicht mit dem Rumpf verschmelzen


def bereich(teil, p, lang):
    """Bereich einer Ecke aus Körperteil und eigener Lage: so verlaufen Taille, Ellbogen, Handgelenk, Kragen und Haaransatz glatt."""
    x, y, z = p
    if teil in (ARM_L, ARM_R):
        ry = a_haltung(p, 1 if teil == ARM_L else -1, -1)[1]
        return OARM if ry > SCHULTER[1] - OBERARM else AERMEL if ry > SCHULTER[1] - OBERARM - UNTERARM else HAUT
    if teil in (BEIN_L, BEIN_R): return SCHUHE if y < .088 else BEINE if y < .76 else HOSE
    if y > 1.555:
        if lang and rho(p, LANGHAAR) < 1.04 and rho(p, SCHAEDEL) > .99: return HAARE
        ohr = abs(x) > .066 and abs(y - 1.735) < .036 and abs(z + .004) < .026; gesicht = z > 0 and y < 1.795
        return HAARE if y > 1.68 and not ohr and not gesicht and rho(p, SCHAEDEL) > 1.025 else HAUT
    if lang and y > 1.48 and rho(p, LANGHAAR) < 1.04: return HAARE
    if y > 1.50 and math.hypot(x, z + .004) < .078: return KRAGEN
    return OBEN if y > 1.0 else HOSE


def a_haltung(p, s, richtung=1):
    """Punkt eines Arms (gebaut hängend) um das Schultergelenk nach aussen drehen (richtung -1: zurück); s = +1 links, -1 rechts."""
    dx, dy = p[0] - SCHULTER[0] * s, p[1] - SCHULTER[1]; w = A_WINKEL * s * richtung; c, si = math.cos(w), math.sin(w)
    return Vector((SCHULTER[0] * s + dx * c - dy * si, SCHULTER[1] + dx * si + dy * c, p[2]))


def koerper(lang):
    """Teile als Röhren (x, y, z, ra, rb) und Ellipsoide; gemerkt wird je Punkt das Körperteil."""
    K = Bau()
    K.roehre([(0, .80, -.005, .13, .10), (0, .87, -.012, .168, .118), (0, .95, -.01, .168, .115), (0, 1.03, 0, .150, .102), (0, 1.12, .004, .150, .108),
              (0, 1.22, .008, .152, .116), (0, 1.32, .006, .156, .122), (0, 1.40, .0, .168, .112), (0, 1.46, -.005, .172, .095), (0, 1.50, -.008, .145, .08), (0, 1.535, -.008, .075, .062)],
             RUMPF, n=36)                                                                                                                                                         # Rumpf, unter der Achsel schmal
    for s, arm_, bein in ((1, ARM_L, BEIN_L), (-1, ARM_R, BEIN_R)):
        x = SCHULTER[0] * s; K.tf = lambda p, s=s: a_haltung(p, s)                                                                                                             # Arme in A-Haltung gebaut
        K.roehre([(x * .95, 1.442, 0, .049, .053), (x, 1.425, 0, .055, .059), (x, 1.38, 0, .051, .055), (x, 1.27, .0, .046, .049), (x, 1.175, .002, .041, .043)], arm_, n=24, kappe=(1, 0))  # Oberarm mit Schulter
        K.roehre([(x, 1.18, .002, .041, .043), (x, 1.11, .004, .044, .045), (x, 1.03, .006, .036, .037), (x, .95, .006, .029, .028), (x, .91, .006, .025, .023)], arm_, n=22)         # Unterarm
        K.roehre([(x, .91, .006, .019, .028), (x, .87, .008, .018, .039), (x, .82, .010, .016, .045), (x, .77, .012, .013, .038), (x, .735, .012, .009, .023)], arm_, n=20)              # Hand (Handfläche zum Körper)
        K.roehre([(x * .985, .885, .034, .011, .011), (x * .985, .855, .046, .010, .010), (x * .985, .83, .05, .008, .008)], arm_, n=12)                                            # Daumen
        K.tf = None; lx = .095 * s
        K.roehre([(lx * .9, .90, -.005, .085, .092), (lx, .82, .0, .080, .086), (lx, .70, .004, .068, .073), (lx, .57, .006, .055, .060), (lx, .49, .008, .050, .055),
                  (lx, .41, -.004, .054, .062), (lx, .31, -.006, .047, .052), (lx, .20, -.002, .036, .040), (lx, .10, .0, .030, .033)], bein, n=26, kappe=(0, 1))                     # Bein mit Knie und Wade
        K.roehre([(lx, .045, -.07, .040, .036), (lx, .048, -.02, .046, .045), (lx, .042, .05, .049, .040), (lx, .032, .12, .046, .030), (lx, .026, .165, .034, .020)], bein, n=24)    # Schuh
        K.roehre([(lx, .02, -.075, .042, .02), (lx, .016, .05, .05, .018), (lx, .016, .17, .036, .015)], bein, n=20)                                                                 # Sohle
        K.ellipsoid((.082 * s, 1.735, -.004), (.012, .03, .02), RUMPF, n=16)                                                                                                      # Ohren
    K.roehre([(0, 1.50, -.004, .058, .06), (0, 1.56, .0, .056, .058), (0, 1.62, .004, .056, .058), (0, 1.67, .01, .052, .052)], RUMPF, n=26)                                       # Hals
    K.ellipsoid(*SCHAEDEL, RUMPF)                                                                                                                                                 # Schädel
    K.ellipsoid((0, 1.672, .028), (.058, .052, .068), RUMPF, n=24)                                                                                                                # Kiefer und Kinn
    K.ellipsoid((0, 1.725, .098), (.012, .024, .016), RUMPF, n=16)                                                                                                                # Nase
    K.ellipsoid((0, 1.768, -.016), (.086, .102, .1), RUMPF)                                                                                                                       # Haare (Kappe über dem Schädel)
    if lang: K.ellipsoid(*LANGHAAR, RUMPF)                                                                                                                                       # lange Haare am Rücken
    return K


def gesicht(me):
    """Augen (Weiss und Iris), Brauen und Lippen auf die Gesichtsfläche setzen (Strahl von vorn)."""
    bvh = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons]); bm = bmesh.new(); bm.from_mesh(me); teile = []
    for s in (-1, 1):
        for (x, y, r, marke, platt) in ((.031 * s, 1.744, (.0118, .0072, .0045), WEISS, .0025), (.031 * s, 1.744, (.0058, .0058, .0025), AUGEN, .0037),
                                        (.034 * s, 1.772, (.017, .0038, .006), HAARE, .002)) + (((0, 1.687, (.021, .0045, .006), LIPPEN, .002),) if s > 0 else ()):
            hit = bvh.ray_cast(B(x, y, .3), Vector((0, 1, 0)))
            if hit[0] is None: continue
            c = S(hit[0]); c = (c[0], c[1], c[2] - r[2] + platt)
            bm2 = bmesh.new(); bmesh.ops.create_uvsphere(bm2, u_segments=10, v_segments=6, radius=1)
            for v in bm2.verts: v.co = B(c[0] + v.co.x * r[0], c[1] + v.co.y * r[1], c[2] + v.co.z * r[2])
            m2 = bpy.data.meshes.new('t'); bm2.to_mesh(m2); bm2.free(); n0 = len(bm.faces); bm.from_mesh(m2); bpy.data.meshes.remove(m2); bm.faces.ensure_lookup_table()
            teile += [(f.index, marke) for f in bm.faces[n0:]]
    bm.to_mesh(me); bm.free(); return dict(teile)


def skelett():
    a = bpy.data.armatures.new('Skelett'); o = bpy.data.objects.new('Skelett', a); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT')
    def kn(name, k, f, el=None):
        b = a.edit_bones.new(name); b.head = B(*k); b.tail = B(*f); b.roll = 0
        if el: b.parent = a.edit_bones[el]
    kn('hips', (0, .93, 0), (0, 1.2, 0))
    for s, n in ((1, 'L'), (-1, 'R')):
        sx, sy, sz = SCHULTER[0] * s, SCHULTER[1], SCHULTER[2]; el = a_haltung((sx, sy - OBERARM, sz), s); hg = a_haltung((sx, sy - OBERARM - UNTERARM, sz), s)
        kn('arm' + n, (sx, sy, sz), tuple(el), 'hips'); kn('fore' + n, tuple(el), tuple(hg), 'arm' + n)
        kn('leg' + n, (.095 * s, .93, 0), (.095 * s, .48, 0), 'hips'); kn('shin' + n, (.095 * s, .48, 0), (.095 * s, .07, 0), 'leg' + n)
    bpy.ops.object.mode_set(mode='OBJECT'); return o


def figur(name, lang, ziel, arm):
    K = koerper(lang); baum = kdtree.KDTree(len(K.punkte))
    for i, p in enumerate(K.punkte): baum.insert(p, i)
    baum.balance()
    marke = lambda p: bereich(K.marken[baum.find(p)[1]], p, lang)
    roh = K.objekt(name + '_roh'); me = remesh(roh, ziel, marke); bpy.data.objects.remove(roh)
    zusatz = gesicht(me) if ziel > FERN else {}                                         # Gesichtsteile nicht in der fernen Stufe
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    # Gewichte: automatisch (Bone Heat)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    gr = {g.index: g.name for g in o.vertex_groups}
    for v in me.vertices:                                   # schärfen (w^3); Kopf, Hals und lange Haare fest an der Hüfte (Bone Heat gab ihnen Anteile der Arme, so verzog sich der Kopf bei gehobenen Armen)
        ws = [(g.group, g.weight) for g in v.groups if g.weight > 0]; x, y, _ = S(v.co)
        if not ws or y > 1.53 or (y > 1.49 and abs(x) < .09):
            for g in o.vertex_groups: g.remove([v.index])
            o.vertex_groups['hips'].add([v.index], 1.0, 'REPLACE'); continue
        q = [(gi, w ** 3) for gi, w in ws]; s = sum(w for _, w in q)
        for gi, w in q: o.vertex_groups[gr[gi]].add([v.index], w / s, 'REPLACE')
    for p in me.polygons:
        if p.index in zusatz:
            for vi in p.vertices:
                for g in o.vertex_groups: g.remove([vi])
                o.vertex_groups['hips'].add([vi], 1.0, 'REPLACE')
    # Bereiche je Fläche
    ca = me.color_attributes.new('bereich', 'FLOAT_COLOR', 'CORNER')
    for p in me.polygons:
        if p.index in zusatz: m = zusatz[p.index]
        else: c = sum((me.vertices[i].co for i in p.vertices), Vector()) / len(p.vertices); m = marke(Vector(S(c)))
        col = (m & 1, (m >> 1) & 1, (m >> 2) & 1, 0.0 if m & 8 else 1.0)
        for li in p.loop_indices: ca.data[li].color = col
    me.color_attributes.active_color = ca
    return o, len(me.polygons)


bpy.ops.wm.read_factory_settings(use_empty=True)
arm = skelett(); zahl = {}
for name, lang, ziel in (('mensch_kurz', False, FEIN), ('mensch_lang', True, FEIN), ('mensch_kurz_grob', False, GROB), ('mensch_lang_grob', True, GROB),
                        ('mensch_kurz_fern', False, FERN), ('mensch_lang_fern', True, FERN)):
    o, n = figur(name, lang, ziel, arm); zahl[name] = n
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
for datei, teil in ((ZIEL, lambda n: not n.endswith(('_grob', '_fern'))), (ZIEL.replace('.glb', '_grob.glb'), lambda n: n.endswith(('_grob', '_fern')))):   # fein und grob/fern getrennt
    bpy.ops.object.select_all(action='DESELECT'); arm.select_set(True)
    for n in zahl:
        if teil(n): bpy.data.objects[n].select_set(True)
    bpy.ops.export_scene.gltf(filepath=datei, export_format='GLB', use_selection=True, export_yup=True, export_apply=False, export_skins=True, export_animations=False, export_normals=True,
                              export_tangents=False, export_materials='NONE', export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True)
    verkleinern(datei)                                                                          # Farben und Normalen als Bytes (glb_klein.py)
print('Dreiecke:', zahl, '| Dateien', os.path.getsize(ZIEL), 'und', os.path.getsize(ZIEL.replace('.glb', '_grob.glb')), 'Bytes')
