"""Menschenfigur für Helvetia: durchgehender Körper mit Skelett -> ../../modelle/mensch.glb und mensch_grob.glb (eigene Arbeit, per Skript in Blender gebaut).

Ablauf (alles in Blender, ohne Oberfläche):
  1. Körperteile als anatomisch geformte Röhren (Rumpf, Arme, Beine, Hals, Füsse) und Ellipsoide (Kopf, Kiefer, Nase, Ohren, Haare) übereinander.
  2. Voxel-Remesh verschmilzt alles zu einer geschlossenen Haut, Glätten, Reduzieren auf die Zieldreiecke (fein, grob, fern).
  3. Augen (Weiss und Iris), Brauen und Lippen als kleine Teile dazu.
  4. Skelett mit den Gelenken der Spielfigur (src/d_ent.js animHuman): hips, armL/R, foreL/R, legL/R, shinL/R. Gebaut und gebunden mit 12° abgespreizten Armen;
     das Spiel (src/mensch.js) rechnet diese Abspreizung beim Binden heraus, die Ruhelage ohne Drehung hat hängende Arme.
     Gewichte automatisch (Blender «Bone Heat»), danach geschärft, damit Schulter und Hüfte bei grossen Winkeln nicht einfallen.
  5. Bereich je Fläche als Eckfarbe (4 Bits: R, G, B je 0/1, Alpha 0 für Bit 3): 0 Haut, 1 Haare, 2 Oberteil, 3 Ärmel (Unterarm), 4 Hose, 5 Schuhe, 6 Iris, 7 Kragen, 8 Augenweiss, 9 Lippen.
     Welches Körperteil (Rumpf mit Kopf, Arme, Beine) eine Fläche ist, sagt der nächste Punkt der Bauteile; die Grenze im Teil legt eine Regel an der Fläche selbst fest
     (Taille, Ellbogen, Handgelenk, Schuhrand, Kragen, Haaransatz über der Schädelform). Das Spiel färbt die Bereiche je Figur (st.skin, st.hair, st.top, st.sleeve, st.bottom, st.shoes, st.collar).
  6. Export glb: mensch.glb mit den Netzen mensch_kurz und mensch_lang (lange Haare), mensch_grob.glb mit denselben in grob (_grob) und fern (_fern, ohne Gesichtsteile);
     mit Skin, ohne Animationen (das Spiel bewegt die Gelenke selbst).

Masse in Metern, Spielachsen: y oben, +z vorn, +x links der Figur. Blender: (x, -z, y).
Aufruf: python3 mensch.py  (Python mit dem Modul bpy, z. B. pip install bpy) oder blender -b -P mensch.py
"""
import bpy, bmesh, math, os
from mathutils import Vector, kdtree
from mathutils.bvhtree import BVHTree

HIER = os.path.dirname(os.path.abspath(__file__))
ZIEL = os.path.join(HIER, '..', '..', 'modelle', 'mensch.glb')
FEIN, GROB, FERN = 3600, 1500, 600                        # Zieldreiecke des Körpers (nah, mittel, fern)
HAUT, HAARE, OBEN, AERMEL, HOSE, SCHUHE, AUGEN, KRAGEN, WEISS, LIPPEN = range(10)   # Bereiche (Bits in R, G, B; Bit 3 als Alpha 0)
RUMPF, ARM_L, ARM_R, BEIN_L, BEIN_R = range(5)                                   # Körperteile (Rumpf mit Hals und Kopf)
SCHAEDEL, LANGHAAR = ((0, 1.738, .006), (.079, .108, .097)), ((0, 1.63, -.058), (.082, .135, .05))
SCHULTER, OBERARM, UNTERARM = (.20, 1.465, 0), .30, .26                  # Schultergelenk, Längen bis Ellbogen und Handgelenk
A_WINKEL = .21                                                           # Arme beim Bauen und Binden 12° abgespreizt (A-Haltung), damit sie nicht mit dem Rumpf verschmelzen


def rho(p, e):
    (cx, cy, cz), (rx, ry, rz) = e; return math.sqrt(((p[0] - cx) / rx) ** 2 + ((p[1] - cy) / ry) ** 2 + ((p[2] - cz) / rz) ** 2)


def bereich(teil, p, lang):
    """Bereich einer Ecke aus Körperteil und eigener Lage: so verlaufen Taille, Ellbogen, Handgelenk, Kragen und Haaransatz glatt."""
    x, y, z = p
    if teil in (ARM_L, ARM_R):
        ry = a_haltung(p, 1 if teil == ARM_L else -1, -1)[1]
        return OBEN if ry > SCHULTER[1] - OBERARM else AERMEL if ry > SCHULTER[1] - OBERARM - UNTERARM else HAUT
    if teil in (BEIN_L, BEIN_R): return SCHUHE if y < .088 else HOSE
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


def B(x, y, z): return Vector((x, -z, y))                  # Spiel -> Blender
def S(v): return (v.x, v.z, -v.y)                          # Blender -> Spiel


def glatt(ks, n):
    """Catmull-Rom durch die Stützwerte ks (Listen gleicher Länge), n Schritte je Abschnitt."""
    out = []
    for i in range(len(ks) - 1):
        a, b, c, d = ks[max(0, i - 1)], ks[i], ks[i + 1], ks[min(len(ks) - 1, i + 2)]
        for s in range(n):
            t = s / n
            out.append([.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in range(len(b))])
    out.append(list(ks[-1]))
    return out


class Bau:
    def __init__(self):
        self.bm = bmesh.new(); self.punkte = []; self.marken = []; self.tf = None

    def _ring(self, c, t, ra, rb, n, quer):
        t = t.normalized(); s = quer - t * quer.dot(t)
        if s.length < 1e-6: s = Vector((0, 0, 1)) - t * t.z
        s.normalize(); u = t.cross(s)
        return [c + s * (ra * math.cos(2 * math.pi * k / n)) + u * (rb * math.sin(2 * math.pi * k / n)) for k in range(n)]

    def roehre(self, ks, marke, n=28, schritte=5, quer=(1, 0, 0), kappe=(1, 1)):
        """ks: Stützwerte (x, y, z, ra, rb) in Spielachsen; ra quer (Richtung quer), rb senkrecht dazu. marke: Bereich oder Funktion(Spielpunkt) -> Bereich."""
        P = glatt(ks, schritte); q = Vector(quer); C = [Vector(p[:3]) for p in P]; ringe = []
        for i, p in enumerate(P):
            t = C[min(i + 1, len(C) - 1)] - C[max(i - 1, 0)]
            ringe.append(self._ring(C[i], t, p[3], p[4], n, q))
        for ende, sg in ((0, -1), (len(P) - 1, 1)):        # runde Enden
            if not kappe[0 if ende == 0 else 1]: continue
            t = (C[min(ende + 1, len(C) - 1)] - C[max(ende - 1, 0)]).normalized() * sg; r = min(P[ende][3], P[ende][4]); zus = []
            for k in range(1, 5):
                f = math.cos(k / 5 * math.pi / 2); h = math.sin(k / 5 * math.pi / 2) * r * .85
                zus.append(self._ring(C[ende] + t * h, t * sg, P[ende][3] * f, P[ende][4] * f, n, q))
            spitze = C[ende] + t * r * .85
            if ende == 0: ringe = zus[::-1] + ringe; kopf = spitze
            else: ringe = ringe + zus; fuss = spitze
        if self.tf:
            ringe = [[self.tf(p) for p in r] for r in ringe]
            if kappe[0]: kopf = self.tf(kopf)
            if kappe[1]: fuss = self.tf(fuss)
        self._netz(ringe, kopf if kappe[0] else None, fuss if kappe[1] else None, marke)

    def _netz(self, ringe, a, b, marke):
        bm = self.bm; V = [[bm.verts.new(B(*p)) for p in r] for r in ringe]; n = len(ringe[0])
        for i in range(len(V) - 1):
            for k in range(n): bm.faces.new((V[i][k], V[i][(k + 1) % n], V[i + 1][(k + 1) % n], V[i + 1][k]))
        if a is not None:
            va = bm.verts.new(B(*a)); [bm.faces.new((V[0][(k + 1) % n], V[0][k], va)) for k in range(n)]
        if b is not None:
            vb = bm.verts.new(B(*b)); [bm.faces.new((V[-1][k], V[-1][(k + 1) % n], vb)) for k in range(n)]
        for r in ringe:
            for p in r: self._merk(p, marke)

    def ellipsoid(self, c, r, marke, n=32):
        bm2 = bmesh.new(); bmesh.ops.create_uvsphere(bm2, u_segments=n, v_segments=n // 2, radius=1)
        for v in bm2.verts:
            p = Vector((c[0] + v.co.x * r[0], c[1] + v.co.y * r[1], c[2] + v.co.z * r[2])); v.co = B(*p); self._merk(p, marke)
        me = bpy.data.meshes.new('tmp'); bm2.to_mesh(me); bm2.free(); self.bm.from_mesh(me); bpy.data.meshes.remove(me)

    def _merk(self, p, marke):
        p = Vector(p); self.punkte.append(p); self.marken.append(marke(p) if callable(marke) else marke)

    def objekt(self, name):
        me = bpy.data.meshes.new(name); self.bm.to_mesh(me); self.bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o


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


def remesh(o, ziel, marke):
    """Voxel-Remesh und Glätten, dann Reduzieren auf ziel Dreiecke. Ecken an Bereichsgrenzen (marke(Spielpunkt) -> Bereich) bleiben fein, damit Kragen, Gürtellinie und Ärmel glatt verlaufen."""
    o.modifiers.new('rm', 'REMESH').mode = 'VOXEL'; o.modifiers['rm'].voxel_size = .0055; o.modifiers['rm'].adaptivity = 0
    sm = o.modifiers.new('gl', 'LAPLACIANSMOOTH'); sm.iterations = 6; sm.lambda_factor = .6; sm.use_volume_preserve = True
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear()
    lab = [marke(Vector(S(v.co))) for v in me.vertices]; nb = [[] for _ in me.vertices]
    for e in me.edges: a, b = e.vertices; nb[a].append(b); nb[b].append(a)
    grenze = {i for i in range(len(lab)) if any(lab[j] != lab[i] for j in nb[i])}
    t = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(t); vg = t.vertex_groups.new(name='grenze'); vg.add(list(grenze), 0.85, 'REPLACE')
    n = sum(len(p.vertices) - 2 for p in me.polygons)
    dz = t.modifiers.new('dz', 'DECIMATE'); dz.ratio = ziel / n; dz.use_collapse_triangulate = True; dz.vertex_group = 'grenze'; dz.invert_vertex_group = True; dz.vertex_group_factor = 1
    dg = bpy.context.evaluated_depsgraph_get(); out = bpy.data.meshes.new_from_object(t.evaluated_get(dg)); bpy.data.objects.remove(t); bpy.data.meshes.remove(me); return out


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
    for v in me.vertices:                                   # schärfen (w^3), Augen/Brauen und Kopf fest an der Hüfte
        ws = [(g.group, g.weight) for g in v.groups if g.weight > 0]
        if not ws: o.vertex_groups['hips'].add([v.index], 1.0, 'REPLACE'); continue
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
print('Dreiecke:', zahl, '| Dateien', os.path.getsize(ZIEL), 'und', os.path.getsize(ZIEL.replace('.glb', '_grob.glb')), 'Bytes')
