"""Menschenfigur für Helvetia: durchgehender Körper mit Skelett -> ../../modelle/mensch.glb und mensch_grob.glb (eigene Arbeit, per Skript in Blender gebaut).

Ablauf (alles in Blender, ohne Oberfläche):
  1. Körperteile als anatomisch geformte Röhren (Rumpf mit Nackenmuskel, Arme, Hände mit Fingern, Beine, Füsse), der Kopf mit Hals und Haar als eigene Form (kopf.py).
  2. Voxel-Remesh verschmilzt alles zu einer geschlossenen Haut, Glätten (Schultern stark, Hände und Kopf nicht), Reduzieren auf die Zieldreiecke (fein, grob, fern).
     Danach liegen die Ecken des Kopfs wieder genau auf der Form, und an Augen, Brauen, Mund und Nasenlöchern ist das Netz feiner (fein und grob).
  3. Das Netz wird entlang der Bereichsgrenzen geschnitten (grenzen_schneiden): Kragen, Saum, Haaransatz, Lidspalt und Lippen haben glatte Ränder. In der feinen Stufe liegen Oberteil und Kragen
     mit einer kleinen Stoffkante auf (stoffkante).
  4. Skelett mit den Gelenken der Spielfigur (src/d_ent.js animHuman): hips, armL/R, foreL/R, legL/R, shinL/R. Gebaut und gebunden mit 12° abgespreizten Armen;
     das Spiel (src/mensch.js) rechnet diese Abspreizung beim Binden heraus, die Ruhelage ohne Drehung hat hängende Arme.
     Gewichte automatisch (Blender «Bone Heat») auf dem ungeschnittenen Netz, dann übertragen und geschärft, damit Schulter und Hüfte bei grossen Winkeln nicht einfallen.
  5. Bereich je Fläche als Eckfarbe (4 Bits: R, G, B je 0/1, Alpha 0 für Bit 3): 0 Haut, 1 Haare, 2 Oberteil, 3 Ärmel (Unterarm), 4 Hose, 5 Schuhe, 6 Iris, 7 Kragen, 8 Augenweiss, 9 Lippen,
     10 Oberarm, 11 Beine ab Mitte Oberschenkel (eigene Bereiche, damit z. B. Badekleidung Arme und Beine frei lässt).
     Welches Körperteil (Rumpf mit Kopf, Arme, Beine) eine Fläche ist, sagt der nächste Punkt der Bauteile; die Grenze im Teil legt eine Regel an der Fläche selbst fest
     (Taille, Ellbogen, Handgelenk, Schuhrand, Kragen, Haaransatz über der Schädelform). Das Spiel färbt die Bereiche je Figur (st.skin, st.hair, st.top, st.sleeve, st.bottom, st.shoes, st.collar).
     Alpha trägt daneben die Umgebungsverdeckung (verdeckung): 128 bis 255 ohne Bit 3, 0 bis 125 mit Bit 3, je 0 bis 1.
  6. Export glb: mensch.glb mit den Netzen mensch_kurz und mensch_lang (lange Haare), mensch_grob.glb mit denselben in grob (_grob) und fern (_fern, ohne Gesichtsteile);
     mit Skin, ohne Animationen (das Spiel bewegt die Gelenke selbst).

Masse in Metern, Spielachsen: y oben, +z vorn, +x links der Figur. Blender: (x, -z, y).
Aufruf: python3 mensch.py  (Python mit dem Modul bpy, z. B. pip install bpy) oder blender -b -P mensch.py
"""
import bpy, bmesh, math, os, sys
from mathutils import Vector, kdtree
from mathutils.bvhtree import BVHTree

HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
from bau import B, S, Bau                                              # gemeinsame Bauwerkzeuge (bau.py)
import kopf, numpy as np                                                # Kopfform (kopf.py)
from glb_klein import verkleinern
ZIEL = os.path.join(HIER, '..', '..', 'modelle', 'mensch.glb')
FEIN, GROB, FERN = 8000, 1900, 600                        # Zieldreiecke des Körpers (nah, mittel, fern)
HAUT, HAARE, OBEN, AERMEL, HOSE, SCHUHE, AUGEN, KRAGEN, WEISS, LIPPEN, OARM, BEINE = range(12)   # Bereiche (Bits in R, G, B; Bit 3 als Alpha 0)
RUMPF, ARM_L, ARM_R, BEIN_L, BEIN_R = range(5)                                   # Körperteile (Rumpf mit Hals und Kopf)
NR = {'HAUT': HAUT, 'HAARE': HAARE, 'AUGEN': AUGEN, 'WEISS': WEISS, 'LIPPEN': LIPPEN}
SCHULTER, OBERARM, UNTERARM = (.20, 1.465, 0), .30, .26                  # Schultergelenk, Längen bis Ellbogen und Handgelenk
A_WINKEL = .21                                                           # Arme beim Bauen und Binden 12° abgespreizt (A-Haltung), damit sie nicht mit dem Rumpf verschmelzen


def bereich(teil, p, lang):
    """Bereich einer Ecke aus Körperteil und eigener Lage: so verlaufen Taille, Ellbogen, Handgelenk, Kragen und Haaransatz glatt."""
    x, y, z = p
    if teil in (ARM_L, ARM_R):
        ry = a_haltung(p, 1 if teil == ARM_L else -1, -1)[1]
        return OARM if ry > SCHULTER[1] - OBERARM else AERMEL if ry > SCHULTER[1] - OBERARM - UNTERARM else HAUT
    if teil in (BEIN_L, BEIN_R): return AUGEN if y < .013 else SCHUHE if y < .088 else BEINE if y < .76 else HOSE
    if y > 1.555 or (lang and y > 1.49 and z < .0125 and (x / .086) ** 2 + ((y - 1.668) / .15) ** 2 + ((z + .05) / .056) ** 2 < 1.1): return kopf.bereich_kopf(p, lang, NR)
    if y > 1.503 + 1.5 * (math.hypot(x, z + .010) - .06): return KRAGEN                # Kegel um den Hals: schneidet die Schulterfläche quer, darum ein sauberer Rand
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
        K.roehre([(x, .915, .006, .020, .027), (x, .885, .006, .0165, .032), (x, .85, .006, .0155, .0405), (x - .001 * s, .815, .004, .0135, .0415)], arm_, n=24)                          # Handteller, Fläche zum Körper
        for z0, z1, lang_, dick in ((.0325, .0400, .072, .0086), (.0118, .0140, .081, .0089), (-.0092, -.0120, .075, .0085), (-.0290, -.0365, .058, .0075)):                                # vier Finger, leicht gekrümmt
            K.roehre([(x - .001 * s, .835, z0 * .95, dick, dick * 1.05), (x - .001 * s, .812, z0, dick, dick), (x - .007 * s, .812 - lang_ * .55, (z0 + z1) / 2, dick * .93, dick * .93), (x - .019 * s, .812 - lang_, z1, dick * .75, dick * .75)], arm_, n=12)
        K.roehre([(x - .002 * s, .885, .020, .014, .014), (x - .007 * s, .858, .042, .0125, .0125), (x - .012 * s, .828, .059, .0105, .0105), (x - .016 * s, .800, .067, .0085, .0085)], arm_, n=14)   # Daumen
        K.tf = None; lx = .095 * s
        K.roehre([(.045 * s, 1.512, -.012, .034, .034), (.10 * s, 1.488, -.010, .040, .046), (.150 * s, 1.464, -.006, .044, .054), (.195 * s, 1.440, -.002, .046, .054)], RUMPF, n=20)          # Nackenmuskel bis zur Schulter
        K.roehre([(lx * .9, .90, -.005, .085, .092), (lx, .82, .0, .080, .086), (lx, .70, .004, .068, .073), (lx, .57, .006, .055, .060), (lx, .49, .008, .050, .055),
                  (lx, .41, -.004, .054, .062), (lx, .31, -.006, .047, .052), (lx, .20, -.002, .036, .040), (lx, .10, .0, .030, .033)], bein, n=26, kappe=(0, 1))                     # Bein mit Knie und Wade
        K.roehre([(lx, .045, -.07, .040, .036), (lx, .048, -.02, .046, .045), (lx, .042, .05, .049, .040), (lx, .032, .12, .046, .030), (lx, .026, .165, .034, .020)], bein, n=24)    # Schuh
        K.roehre([(lx, .02, -.075, .042, .02), (lx, .016, .05, .05, .018), (lx, .016, .17, .036, .015)], bein, n=20)                                                                 # Sohle
    P = kopf.kugel(lang)                                                                                                                                                         # Kopf mit Hals und Haar (kopf.py)
    K._netz([[Vector(p) for p in r] for r in P[1:-1]], Vector(P[0].mean(0)), Vector(P[-1].mean(0)), RUMPF)
    return K


def grenzen_schneiden(me, marke):
    """Netz entlang der Bereichsgrenzen schneiden: Jede Kante, deren Enden in verschiedenen Bereichen liegen, bekommt eine Ecke genau auf der Grenze (Halbierungssuche), die Flächen werden dort geteilt.
    So verlaufen Kragen, Saum, Hosenbund und Schuhrand glatt statt im Zickzack der Dreiecke. Der Bereich steht danach je Fläche in der Ebene «reg»."""
    bm = bmesh.new(); bm.from_mesh(me); lab = {v: marke(Vector(S(v.co))) for v in bm.verts}; rand = set()
    def punkt(a, b, la):
        u, w = 0.0, 1.0
        for _ in range(14):
            m = (u + w) / 2
            if marke(Vector(S(a.lerp(b, m)))) == la: u = m
            else: w = m
        return (u + w) / 2
    for e in [e for e in bm.edges if lab[e.verts[0]] != lab[e.verts[1]]]:                  # Ecken dicht an der Grenze auf die Grenze schieben (sonst schmale Splitter)
        a, b = e.verts
        if a in rand or b in rand: continue
        t = punkt(a.co, b.co, lab[a])
        if t < .2: a.co = a.co.lerp(b.co, t); rand.add(a)
        elif t > .8: b.co = a.co.lerp(b.co, t); rand.add(b)
    for e in [e for e in bm.edges if e.verts[0] not in rand and e.verts[1] not in rand and lab[e.verts[0]] != lab[e.verts[1]]]:
        a, b = e.verts; _, v = bmesh.utils.edge_split(e, a, punkt(a.co, b.co, lab[a])); rand.add(v)
    bmesh.ops.connect_verts(bm, verts=[v for v in bm.verts if v in rand], check_degenerate=False)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3]); reg = bm.faces.layers.int.new('reg')
    for f in bm.faces:
        q = [lab[v] for v in f.verts if v not in rand]; f[reg] = max(q, key=q.count) if q else marke(Vector(S(f.calc_center_median())))
    bm.normal_update(); return bm, reg


def stoffkante(bm, reg, oben, unten, dick, auslauf):
    """Stoff liegt auf: Der Bereich oben steht an der Grenze zum Bereich unten um dick Meter vor (auslaufend über auslauf Meter), mit einer schmalen Kante dazwischen."""
    ks = [e for e in bm.edges if {f[reg] for f in e.link_faces} == {oben, unten}]
    if not ks: return
    bm.normal_update(); vs = {v for e in ks for v in e.verts}; dop = {v: bm.verts.new(v.co + v.normal * dick) for v in vs}; dop_v = set(dop.values()); baum = kdtree.KDTree(len(vs))
    for i, v in enumerate(vs): baum.insert(v.co, i)
    baum.balance()
    for v in {v for f in bm.faces if f[reg] == oben for v in f.verts} - vs:
        h = 1 - baum.find(v.co)[2] / auslauf
        if h > 0: v.co += v.normal * dick * h
    neu = [([dop[a], dop[b], b], [dop[a], b, a]) for e in ks for f in e.link_faces if f[reg] == oben for a, b in [next((l.vert, l.link_loop_next.vert) for l in f.loops if l.edge == e)][:1]]
    alt = [f for f in bm.faces if f[reg] == oben and any(v in dop for v in f.verts)]
    for f in alt: bm.faces.new([dop.get(v, v) for v in f.verts])[reg] = oben
    bmesh.ops.delete(bm, geom=alt, context='FACES_ONLY')
    for zwei in neu:
        for q in zwei: bm.faces.new(q[::-1])[reg] = oben
    for a in vs:                                                                       # Kanten hart, sonst zieht der dunkle Rand als Zacken in die Fläche
        for e in list(a.link_edges) + list(dop[a].link_edges):
            if all(v in vs for v in e.verts) or all(v in dop_v for v in e.verts): e.smooth = False
    bm.normal_update()


def haut_bauen(o, ziel, marke, lang):
    """Voxel-Remesh, Körper glätten (Kopf nicht), auf ziel Dreiecke reduzieren (Bereichsgrenzen und Kopf feiner), Kopf auf die genaue Form ziehen und an Augen, Brauen und Mund verfeinern."""
    o.modifiers.new('rm', 'REMESH').mode = 'VOXEL'; o.modifiers['rm'].voxel_size = .004; o.modifiers['rm'].adaptivity = 0
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear()
    t = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(t); P = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3); Y = P[:, 2]
    def gruppe(name, w):
        g = t.vertex_groups.new(name=name); q = np.round(w * 20).astype(int)
        for k in range(1, 21):
            i = np.nonzero(q == k)[0]
            if len(i): g.add(i.tolist(), k / 20, 'REPLACE')
        return name
    kf = kopf.stufe(1.565, 1.60, Y)
    sm = t.modifiers.new('gl', 'LAPLACIANSMOOTH'); sm.iterations = 14; sm.lambda_factor = 7.0; sm.use_volume_preserve = True
    hy = np.array([a_haltung(S(v.co), 1 if v.co.x > 0 else -1, -1)[1] if abs(v.co.x) > .2 else 9 for v in me.vertices]); hand = 1 - kopf.stufe(.895, .925, hy)   # Hände: Höhe im hängenden Arm
    schulter = kopf.stufe(.07, .11, np.abs(P[:, 0])) * kopf.stufe(1.28, 1.36, Y); sm.vertex_group = gruppe('koerper', (.25 + .75 * schulter) * (1 - kf) * (1 - hand))   # Schulter stark, Hände und Kopf nicht glätten
    dg = bpy.context.evaluated_depsgraph_get(); me2 = bpy.data.meshes.new_from_object(t.evaluated_get(dg)); t.modifiers.clear(); t.data = me2
    lab = [marke(Vector(S(v.co))) for v in me2.vertices]; grenze = np.zeros(len(lab), bool)
    for e in me2.edges:
        a, b = e.vertices
        if lab[a] != lab[b]: grenze[a] = grenze[b] = True
    x, z = np.abs(P[:, 0]), -P[:, 1]; vorn = kf * kopf.stufe(.0, .05, z) * kopf.stufe(1.60, 1.63, Y) * (1 - kopf.stufe(1.77, 1.80, Y)); ohr = kf * (np.abs(Y - 1.737) < .035) * (x > .066) * (np.abs(z + .008) < .024)
    w = np.maximum(np.maximum(.35 * kf, hand * .55), np.maximum(vorn * .62, ohr * .62)) if ziel == FEIN else kf * .25 + vorn * .2 + hand * .2 if ziel == GROB else kf * 0; w = np.maximum(w, grenze * (.8 if ziel == FEIN else .6))
    n = sum(len(p.vertices) - 2 for p in me2.polygons); dz = t.modifiers.new('dz', 'DECIMATE'); dz.ratio = ziel / n; dz.use_collapse_triangulate = True; dz.vertex_group = gruppe('fein', w); dz.invert_vertex_group = True; dz.vertex_group_factor = 1
    dg = bpy.context.evaluated_depsgraph_get(); out = bpy.data.meshes.new_from_object(t.evaluated_get(dg)); bpy.data.objects.remove(t)
    grund = out.copy(); bm = bmesh.new(); bm.from_mesh(out)                                    # grund: sauberes Netz für die Gewichte
    def auf(vs):
        vs = [v for v in vs if v.co.z > 1.575]
        if not vs: return
        A = np.array([S(v.co) for v in vs]); Q, _ = kopf.aufziehen(A, lang); g = kopf.stufe(1.575, 1.605, A[:, 1])[:, None]
        for v, q in zip(vs, A + (Q - A) * g): v.co = B(*q)
    auf(bm.verts)
    if ziel > FERN:
        f = 1 if ziel == FEIN else 2.2
        def soll(p):                                                                        # gewünschte Kantenlänge an Augen, Brauen, Mund, Nasenlöchern
            x, y, z = abs(p[0]), p[1], p[2]
            if z < .045: return 1
            if abs(x - .0315) < .0165 and abs(y - 1.7418) < .0078: return .0026 * f
            if .010 < x < .053 and abs(y - 1.763) < .0085: return .0042 * f
            if x < .027 and abs(y - 1.679) < .0095: return .0034 * f
            if f == 1 and z > .085 and x < .013 and abs(y - 1.705) < .005: return .0026
            return 1
        for _ in range(5):
            ks = [e for e in bm.edges if e.calc_length() > 1.45 * soll(S((e.verts[0].co + e.verts[1].co) / 2))]
            if not ks: break
            neu = [g for g in bmesh.ops.subdivide_edges(bm, edges=ks, cuts=1)['geom_inner'] if isinstance(g, bmesh.types.BMVert)]
            bmesh.ops.triangulate(bm, faces=[f_ for f_ in bm.faces if len(f_.verts) > 3]); auf(neu)
        fl = [f_ for f_ in bm.faces if soll(S(f_.calc_center_median())) < 1]; bmesh.ops.beautify_fill(bm, faces=fl, edges=[e for e in bm.edges if all(l in fl for l in e.link_faces)] if len(fl) < 4000 else [])
    bmesh.ops.dissolve_degenerate(bm, dist=2e-5, edges=bm.edges); bmesh.ops.triangulate(bm, faces=[f_ for f_ in bm.faces if len(f_.verts) > 3]); bm.to_mesh(out); bm.free(); return out, grund


def verdeckung(me, strahlen=64, weit=.28):
    """Umgebungsverdeckung je Ecke (0 bis 1): Anteil des Himmels, den der eigene Körper offen lässt (Achseln, Schritt, unter dem Kinn, Augenhöhlen)."""
    bvh = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons]); R = []
    for i in range(strahlen):                                                               # gleichmässig nach Cosinus verteilt
        u = (i + .5) / strahlen; w = i * 2.39996; r = math.sqrt(u); R.append(Vector((r * math.cos(w), r * math.sin(w), math.sqrt(1 - u))))
    out = []
    for v in me.vertices:
        q = Vector((0, 0, 1)).rotation_difference(v.normal); o = v.co + v.normal * .0015; s = 0
        for r in R:
            h = bvh.ray_cast(o, q @ r, weit)
            if h[0] is not None: s += 1 - (h[3] / weit) ** 2
        out.append(1 - s / strahlen)
    for _ in range(3):                                                                      # über die Nachbarn mitteln: einzelne Ecken in Falten bleiben sonst als dunkle Punkte stehen
        S_, n = list(out), [1] * len(out)
        for e in me.edges: a, b = e.vertices; S_[a] += out[b]; S_[b] += out[a]; n[a] += 1; n[b] += 1
        out = [max(.12, s / k) for s, k in zip(S_, n)]
    return out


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
    roh = K.objekt(name + '_roh'); me, grund = haut_bauen(roh, ziel, marke, lang); bpy.data.objects.remove(roh)
    bm, reg = grenzen_schneiden(me, marke)
    if ziel == FEIN: stoffkante(bm, reg, OBEN, HOSE, .006, .05); stoffkante(bm, reg, KRAGEN, HAUT, .005, .03)
    bmesh.ops.dissolve_degenerate(bm, dist=2e-5, edges=bm.edges); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3]); bm.to_mesh(me); bm.free()
    if me.validate(): print('  Netz bereinigt:', name)
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    # Gewichte: automatisch (Bone Heat) auf dem sauberen Grundnetz, dann auf die geschnittene Haut übertragen
    g = bpy.data.objects.new(name + '_grund', grund); bpy.context.collection.objects.link(g)
    bpy.ops.object.select_all(action='DESELECT'); g.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type='ARMATURE_AUTO'); gr = {q.index: q.name for q in g.vertex_groups}
    gw = [{gr[q.group]: q.weight for q in v.groups if q.weight > 0} for v in grund.vertices]; bvh = BVHTree.FromPolygons([v.co.copy() for v in grund.vertices], [tuple(p.vertices) for p in grund.polygons])
    if sum(not w for w in gw) > len(gw) * .02: raise SystemExit('Gewichte fehlen: ' + name)
    for n in gr.values(): o.vertex_groups.new(name=n)
    o.parent = arm; o.modifiers.new('Skelett', 'ARMATURE').object = arm
    for v in me.vertices:                                   # schärfen (w^3); Kopf, Hals und lange Haare fest an der Hüfte (Bone Heat gab ihnen Anteile der Arme, so verzog sich der Kopf bei gehobenen Armen)
        x, y, _ = S(v.co); ws = {}
        if not (y > 1.53 or (y > 1.49 and abs(x) < .09)):
            ort, _, fi, _ = bvh.find_nearest(v.co); vi = list(grund.polygons[fi].vertices); ab = [1 / (1e-6 + (grund.vertices[i].co - ort).length) for i in vi]
            for i, a in zip(vi, ab):
                for n, w in gw[i].items(): ws[n] = ws.get(n, 0) + a * w / sum(ab)
        if y > .925:                                        # Oberteil und Bund folgen nur der Hüfte: Anteile der Beine liessen den Saum beim Gehen und Sitzen ausfransen
            f = 1 - float(kopf.stufe(.925, .995, np.float64(y))); ws = {n: w * (f if n.startswith(('leg', 'shin')) else 1) for n, w in ws.items()}; ws = {n: w for n, w in ws.items() if w > 1e-5}
        if not ws: ws = {'hips': 1.0}
        q = {n: w ** 3 for n, w in sorted(ws.items(), key=lambda e: -e[1])[:4]}; s = sum(q.values())
        for n, w in q.items(): o.vertex_groups[n].add([v.index], w / s, 'REPLACE')
    bpy.data.objects.remove(g)
    # Bereiche je Fläche
    ca = me.color_attributes.new('bereich', 'FLOAT_COLOR', 'CORNER'); frei = verdeckung(me)
    for p in me.polygons:
        m = me.attributes['reg'].data[p.index].value
        for li, vi in zip(p.loop_indices, p.vertices): h = frei[vi]; ca.data[li].color = (m & 1, (m >> 1) & 1, (m >> 2) & 1, .49 * h if m & 8 else .502 + .498 * h)
    me.color_attributes.active_color = ca; me.attributes.remove(me.attributes['reg'])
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
