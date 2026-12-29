"""Gemeinsame Bauwerkzeuge für die Blender-Modelle von Helvetia (pipeline/blender/mensch.py, kuh.py; eigene Arbeit).

Röhren mit glatt verlaufenden Ellipsen-Querschnitten und Ellipsoide in Spielachsen (y oben, +z vorn), Voxel-Remesh zu einer geschlossenen Haut,
Glätten und Reduzieren mit feinerem Netz an Bereichsgrenzen. Spiel (x, y, z) = Blender (x, -z, y) wie beim glTF-Export mit y oben.
Netz: kantige Teile ohne Remesh (Röhren, Ringe, Scheiben, Quader, Ellipsoide) mit Bereich je Fläche, für Fahrzeuge (zweirad.py, zug.py).
"""
import bpy, bmesh, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform
from glb_klein import verkleinern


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
            p = Vector((c[0] + v.co.x * r[0], c[1] + v.co.y * r[1], c[2] + v.co.z * r[2]))
            if self.tf: p = Vector(self.tf(p))
            v.co = B(*p); self._merk(p, marke)
        me = bpy.data.meshes.new('tmp'); bm2.to_mesh(me); bm2.free(); self.bm.from_mesh(me); bpy.data.meshes.remove(me)

    def _merk(self, p, marke):
        p = Vector(p); self.punkte.append(p); self.marken.append(marke(p) if callable(marke) else marke)

    def objekt(self, name):
        me = bpy.data.meshes.new(name); self.bm.to_mesh(me); self.bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o


class Netz:
    """bmesh mit Bereich je Fläche; alle Punkte in Spielachsen (x rechts, y oben, z vorn)."""
    def __init__(self):
        self.bm = bmesh.new(); self.marke = {}; self.flach = set()

    def _f(self, vs, m, flach=False):
        f = self.bm.faces.new(vs); self.marke[f] = m
        if flach: self.flach.add(f)
        return f

    def _ring(self, c, t, ra, rb, n, quer):
        t = t.normalized(); s = quer - t * quer.dot(t)
        if s.length < 1e-6: s = Vector((0, 1, 0)) - t * t.y
        s.normalize(); u = t.cross(s)
        return [c + s * (ra * math.cos(2 * math.pi * k / n)) + u * (rb * math.sin(2 * math.pi * k / n)) for k in range(n)]

    def rohr(self, ks, m, n=8, quer=(1, 0, 0), zu=(True, True), flach=False):
        """ks: Punkte (x, y, z, ra[, rb]); ra quer, rb senkrecht dazu. m: Bereich oder Funktion(Spielpunkt) -> Bereich."""
        C = [Vector(k[:3]) for k in ks]; q = Vector(quer); R = []
        for i, k in enumerate(ks):
            t = C[min(i + 1, len(C) - 1)] - C[max(i - 1, 0)]
            R.append([self.bm.verts.new(B(*p)) for p in self._ring(C[i], t, k[3], k[4] if len(k) > 4 else k[3], n, q)])
        mk = (lambda p: m(p)) if callable(m) else (lambda p: m)
        for i in range(len(R) - 1):
            for j in range(n):
                vs = (R[i][j], R[i][(j + 1) % n], R[i + 1][(j + 1) % n], R[i + 1][j]); c = sum((v.co for v in vs), Vector()) / 4
                self._f(vs, mk((c.x, c.z, -c.y)), flach)
        for ende, sg in ((0, 1), (len(R) - 1, -1)):
            if not zu[0 if ende == 0 else 1]: continue
            vs = R[ende] if sg < 0 else R[ende][::-1]; c = sum((v.co for v in vs), Vector()) / n
            self._f(vs, mk((c.x, c.z, -c.y)), True)

    def reif(self, c, R, rr, rx, m, ng, nk, von=0.0, bis=2 * math.pi, zu=False):
        """Ring um die x-Achse (Reifen, Felge, Schutzblech): Mitte c, Ringradius R, Querschnitt radial rr und quer rx; von/bis Winkel ab vorn (z) über oben."""
        voll = abs(bis - von - 2 * math.pi) < 1e-6; na = ng if voll else ng + 1; ringe = []
        for i in range(na):
            a = von + (bis - von) * i / ng; ca, sa = math.cos(a), math.sin(a); rr_ = []
            for k in range(nk):
                b = 2 * math.pi * k / nk; d = R + rr * math.cos(b)
                rr_.append(self.bm.verts.new(B(c[0] + rx * math.sin(b), c[1] + d * sa, c[2] + d * ca)))
            ringe.append(rr_)
        for i in range(ng if voll else ng):
            j = (i + 1) % na
            for k in range(nk): self._f((ringe[i][k], ringe[i][(k + 1) % nk], ringe[j][(k + 1) % nk], ringe[j][k]), m)

    def scheibe(self, c, R, d, m, n):
        """Scheibe um die x-Achse (Bremsscheibe, Kettenblatt, Nabe): Mitte c, Radius R, Dicke d."""
        S = [[self.bm.verts.new(B(c[0] + s * d / 2, c[1] + R * math.sin(2 * math.pi * k / n), c[2] + R * math.cos(2 * math.pi * k / n))) for k in range(n)] for s in (-1, 1)]
        for k in range(n): self._f((S[0][k], S[0][(k + 1) % n], S[1][(k + 1) % n], S[1][k]), m)
        self._f(S[0][::-1], m, True); self._f(S[1], m, True)

    def kiste(self, c, h, m, flach=True):
        """Quader: Mitte c, halbe Kantenlängen h."""
        V = [[[self.bm.verts.new(B(c[0] + sx * h[0], c[1] + sy * h[1], c[2] + sz * h[2])) for sz in (-1, 1)] for sy in (-1, 1)] for sx in (-1, 1)]
        for vs in ((V[0][0][0], V[0][0][1], V[0][1][1], V[0][1][0]), (V[1][0][0], V[1][1][0], V[1][1][1], V[1][0][1]), (V[0][0][0], V[1][0][0], V[1][0][1], V[0][0][1]),
                   (V[0][1][0], V[0][1][1], V[1][1][1], V[1][1][0]), (V[0][0][0], V[0][1][0], V[1][1][0], V[1][0][0]), (V[0][0][1], V[1][0][1], V[1][1][1], V[0][1][1])):
            self._f(vs, m, flach)

    def kugel(self, c, r, m, n=12, boden=None):
        """Ellipsoid; boden(z): Punkte darunter (Spiel-y relativ zur Mitte) auf diese Höhe gedrückt (Helmschale, vorn höher als hinten)."""
        bm2 = bmesh.new(); bmesh.ops.create_uvsphere(bm2, u_segments=n, v_segments=max(4, n // 2), radius=1); mk = (lambda p: m(p)) if callable(m) else (lambda p: m)
        for v in bm2.verts:
            x, y, z = v.co.x * r[0], v.co.z * r[1], -v.co.y * r[2]
            if boden is not None and y < boden(z): y = boden(z)
            v.co = B(c[0] + x, c[1] + y, c[2] + z)
        me = bpy.data.meshes.new('t'); bm2.to_mesh(me); bm2.free(); n0 = len(self.bm.faces); self.bm.from_mesh(me); bpy.data.meshes.remove(me); self.bm.faces.ensure_lookup_table()
        for f in self.bm.faces[n0:]: c2 = f.calc_center_median(); self.marke[f] = mk((c2.x, c2.z, -c2.y))

    def objekt(self, name):
        self.bm.faces.index_update(); idx = {f.index: m for f, m in self.marke.items()}; fl = {f.index for f in self.flach}
        me = bpy.data.meshes.new(name); self.bm.to_mesh(me); self.bm.free()
        for p in me.polygons: p.use_smooth = p.index not in fl
        ca = me.color_attributes.new('bereich', 'FLOAT_COLOR', 'CORNER')
        for p in me.polygons:
            m = idx.get(p.index, 0); col = (m & 1, (m >> 1) & 1, (m >> 2) & 1, 0.0 if m & 8 else 1.0)
            for li in p.loop_indices: ca.data[li].color = col
        me.color_attributes.active_color = ca
        o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
        return sum(len(p.vertices) - 2 for p in me.polygons)


def rho(p, e):
    (cx, cy, cz), (rx, ry, rz) = e; return math.sqrt(((p[0] - cx) / rx) ** 2 + ((p[1] - cy) / ry) ** 2 + ((p[2] - cz) / rz) ** 2)


def remesh(o, ziel, marke, schutz=.85):
    """Voxel-Remesh und Glätten, dann Reduzieren auf ziel Dreiecke. Ecken an Bereichsgrenzen (marke(Spielpunkt) -> Bereich) bleiben feiner (schutz 0 bis 1), damit Grenzen glatt verlaufen."""
    o.modifiers.new('rm', 'REMESH').mode = 'VOXEL'; o.modifiers['rm'].voxel_size = .0055; o.modifiers['rm'].adaptivity = 0
    sm = o.modifiers.new('gl', 'LAPLACIANSMOOTH'); sm.iterations = 6; sm.lambda_factor = .6; sm.use_volume_preserve = True
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear()
    lab = [marke(Vector(S(v.co))) for v in me.vertices]; nb = [[] for _ in me.vertices]
    for e in me.edges: a, b = e.vertices; nb[a].append(b); nb[b].append(a)
    grenze = {i for i in range(len(lab)) if any(lab[j] != lab[i] for j in nb[i])}
    t = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(t); vg = t.vertex_groups.new(name='grenze'); vg.add(list(grenze), schutz, 'REPLACE')
    n = sum(len(p.vertices) - 2 for p in me.polygons)
    dz = t.modifiers.new('dz', 'DECIMATE'); dz.ratio = ziel / n; dz.use_collapse_triangulate = True; dz.vertex_group = 'grenze'; dz.invert_vertex_group = True; dz.vertex_group_factor = 1
    dg = bpy.context.evaluated_depsgraph_get(); out = bpy.data.meshes.new_from_object(t.evaluated_get(dg)); bpy.data.objects.remove(t); bpy.data.meshes.remove(me); return out


def schneiden(bm, marke, soll=None, runden=6, sparen=0, merk=None, dreh=16):
    """Netz an Bereichsgrenzen schneiden: Kanten, deren Enden in verschiedenen Bereichen liegen, bekommen eine Ecke genau auf der Grenze, die Flächen werden dort geteilt (glatte Bögen statt Zacken).
    marke(Spielpunkt) -> Bereich; soll(Spielpunkt) -> gewünschte Kantenlänge (feinere Ecken vor dem Schneiden, None: nicht verfeinern); sparen: danach ebene Flächen zusammenfassen. Der Bereich steht danach je Fläche in der Ebene «reg» (Rückgabe)."""
    if soll:
        for _ in range(runden):
            ks = [e for e in bm.edges if e.calc_length() > 1.5 * soll(S((e.verts[0].co + e.verts[1].co) / 2))]
            if not ks: break
            bmesh.ops.subdivide_edges(bm, edges=ks, cuts=1); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    bei = lambda q: marke(Vector(S(q))); lab = {v: {bei(v.co)} for v in bm.verts}                                                         # Bereich je Ecke, auf einer Grenze die beiden Bereiche
    for lauf in range(4):                                                                                                              # mehrere Läufe: Kanten können über mehr als eine Grenze gehen (schmale Streifen, Dreiecksecken)
        neu = set()
        for e in list(bm.edges):
            a, b = e.verts; l = e.calc_length()
            if l < .02: continue
            T = (.03, .25, .5, .75, .97); Q = [bei(a.co.lerp(b.co, u)) for u in T]; i = next((i for i in range(4) if Q[i] != Q[i + 1]), None)
            if i is None:
                if lauf or (Q[0] in lab[a] and Q[0] in lab[b]): continue
                i = 0 if Q[0] not in lab[a] else 3; T = (0., .25, .5, .75, 1.); Q[0], Q[4] = bei(a.co), bei(b.co)
                if Q[i] == Q[i + 1]: continue
            u, w, la, lb = T[i], T[i + 1], Q[i], Q[i + 1]
            for _ in range(14):
                m = (u + w) / 2; q = bei(a.co.lerp(b.co, m))
                if q == la: u = m
                else: w, lb = m, q
            m = (u + w) / 2; nah = a if m * l < .004 else b if (1 - m) * l < .004 else None
            if nah is not None: lab[nah] |= {la, lb}; continue                                                                            # Grenze liegt praktisch auf der Ecke
            _, v = bmesh.utils.edge_split(e, a, m); lab[v] = {la, lb}; neu.add(v)
        if not neu: break
        bmesh.ops.connect_verts(bm, verts=[v for v in bm.verts if v in neu or (len(lab[v]) > 1)], check_degenerate=True)
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    reg = bm.faces.layers.int.new('reg')
    for f in bm.faces:
        g = set.intersection(*(lab[v] for v in f.verts)); f[reg] = next(iter(g)) if len(g) == 1 else bei(f.calc_center_median())
    if sparen:                                                                                                                         # fast ebene Nachbarflächen desselben Bereichs wieder zusammenfassen (sparen: Winkel in Grad)
        for f in bm.faces: f.material_index = f[reg]
        bmesh.ops.dissolve_degenerate(bm, dist=.002, edges=bm.edges[:])
        ks, vs = bm.edges, bm.verts
        if merk:                                                                                                                       # wo die glatte Normale dreht (Rundungen), Flächen behalten: sonst Flecken im Glanz
            N = {v: glatt_an(merk, v.co) for v in bm.verts}; ks = [e for e in bm.edges if N[e.verts[0]].angle(N[e.verts[1]], 0) < math.radians(dreh)]; q = set(ks); vs = [v for v in bm.verts if all(e in q for e in v.link_edges)]
        bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(sparen), use_dissolve_boundaries=False, verts=vs, edges=ks, delimit={'MATERIAL'}); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
        for f in bm.faces: f[reg] = f.material_index; f.material_index = 0
    return reg


def rahmen(P, F):
    """Kopfrahmen aus Genick P und Blickrichtung F (zum Maul): Ursprung, seitlich, oben, vorn."""
    P = Vector(P); F = Vector(F).normalized(); X = Vector((1, 0, 0)); U = F.cross(X).normalized()
    if U.y < 0: U = -U
    return P, X, U, F


def lokal_zu_welt(q, fr):
    P, X, U, F = fr; return P + X * q[0] + U * q[1] + F * q[2]


def welt_zu_lokal(p, fr):
    P, X, U, F = fr; d = Vector(p) - P; return (d.dot(X), d.dot(U), d.dot(F))


def tier_zubehoer(me, fr, hals, auge, riemen, glocke, marken):
    """Augen (auge: Lage im Kopfrahmen und Radien), Riemen um den Hals (riemen: Radien quer und hoch) und Glocke (glocke: Radius unten) als eigene Teile.
    hals: zwei Punkte der Halsachse, der Riemen sitzt dazwischen. marken: Bereiche (Auge, Riemen, Glocke). Gibt {Flächennummer: Bereich} zurück."""
    bm = bmesh.new(); bm.from_mesh(me); teile = {}; AUGE, RIEMEN, GLOCKE = marken
    def dazu(T, marke):
        m2 = bpy.data.meshes.new('t'); T.bm.to_mesh(m2); T.bm.free(); n0 = len(bm.faces); bm.from_mesh(m2); bpy.data.meshes.remove(m2); bm.faces.ensure_lookup_table()
        for f in bm.faces[n0:]: teile[f.index] = marke
    (ax, ay, az), r = auge
    for s in (-1, 1):
        T = Bau(); T.tf = lambda q: lokal_zu_welt(q, fr); T.ellipsoid((ax * s, ay, az), r, AUGE, n=8); dazu(T, AUGE)
    a, b = Vector(hals[0]), Vector(hals[1]); c = a + (b - a) * .35; t = (b - a).normalized(); X = Vector((1, 0, 0)); U = t.cross(X).normalized(); r1, r2 = riemen
    ring = [tuple(c + X * (r1 * math.cos(w)) + U * (r2 * math.sin(w))) + (r1 * .14, r1 * .085) for w in [2 * math.pi * k / 16 for k in range(17)]]
    T = Bau(); T.roehre(ring, RIEMEN, n=4, schritte=1, quer=tuple(t), kappe=(0, 0)); dazu(T, RIEMEN)
    u = c - U * r2 if (c - U * r2).y < (c + U * r2).y else c + U * r2; g = glocke
    T = Bau(); T.roehre([(u.x, u.y + .005, u.z, g * .46, g * .46), (u.x, u.y - g * .77, u.z, g * .7, g * .7), (u.x, u.y - g * 1.85, u.z, g, g * .92)], GLOCKE, n=10, schritte=2); dazu(T, GLOCKE)
    bm.to_mesh(me); bm.free(); return teile


def bereiche_setzen(me, marke, zusatz):
    """Bereich je Fläche als Eckfarbe (Bits in R, G, B, Bit 3 als Alpha 0): aus zusatz oder marke(Flächenmitte in Spielachsen)."""
    ca = me.color_attributes.new('bereich', 'FLOAT_COLOR', 'CORNER')
    for p in me.polygons:
        if p.index in zusatz: m = zusatz[p.index]
        else: c = sum((me.vertices[i].co for i in p.vertices), Vector()) / len(p.vertices); m = marke(Vector(S(c)))
        col = (m & 1, (m >> 1) & 1, (m >> 2) & 1, 0.0 if m & 8 else 1.0)
        for li in p.loop_indices: ca.data[li].color = col
    me.color_attributes.active_color = ca


def glatt_merken(bm):
    """Glatte Normalen des ungeschnittenen Netzes als Suchbaum festhalten (vor schneiden aufrufen)."""
    k = bm.copy(); bmesh.ops.triangulate(k, faces=k.faces[:]); k.normal_update(); k.verts.index_update(); k.faces.index_update()
    r = (BVHTree.FromBMesh(k), [[v.index for v in f.verts] for f in sorted(k.faces, key=lambda f: f.index)], [v.co.copy() for v in k.verts], [v.normal.copy() for v in k.verts]); k.free(); return r


def glatt_an(merk, p):
    """glatte Normale des ungeschnittenen Netzes am nächsten Punkt"""
    baum, F, V, N = merk; o, _, fi, _ = baum.find_nearest(p); a, b, c = F[fi]; return barycentric_transform(o, V[a], V[b], V[c], N[a], N[b], N[c]).normalized()


def glatt_setzen(me, merk, nur):
    """Normalen der Flächen nur[i] aus dem ungeschnittenen Netz übernehmen: schmale Dreiecke an den Schnittkanten geben sonst helle Striche."""
    q = {}; aus = [Vector(n.vector) for n in me.corner_normals]
    for p in me.polygons:
        if not nur[p.index]: continue
        for li in p.loop_indices:
            vi = me.loops[li].vertex_index
            if vi not in q: q[vi] = glatt_an(merk, me.vertices[vi].co)
            aus[li] = q[vi]
    me.normals_split_custom_set(aus)


def statisch_exportieren(ziel, namen):
    """Netze ohne Skelett als glb exportieren und verkleinern."""
    bpy.ops.object.select_all(action='DESELECT')
    for n in namen: bpy.data.objects[n].select_set(True)
    bpy.ops.export_scene.gltf(filepath=ziel, export_format='GLB', use_selection=True, export_yup=True, export_apply=False, export_skins=False, export_animations=False, export_normals=True,
                              export_tangents=False, export_materials='NONE', export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True)
    verkleinern(ziel)                                                                           # Farben und Normalen als Bytes (glb_klein.py)
