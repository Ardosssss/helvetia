/* ============================================================ Freileitungen und Seilbahnen (leitung/{ix}_{iz}.json, erzeugt von pipeline/leitungen.py aus OpenStreetMap, ODbL)
   Hochspannung: Gittermasten (vier Eckstiele, Kreuzverbände) oder Vollwandmasten, Traversen nach Bauart (Tonnen-, Donau-, Einebenen-, Vierebenenmast; je Leitung
   aus OSM, sonst Tonnenmast), Leiterseile und Erdseil; kleinere Leitungen: Holz-, Beton- oder Stahlmasten (ohne Angabe Holz) mit drei Leitern.
   Unterwerke (power=substation ab 400 m²): Portalreihen, Sammelschienen und Transformatoren, genähert (OSM kennt nur die Fläche).
   Seilbahnen: Stützen mit Querjoch, zwei Seile; Gondeln, Sessel bzw. die zwei Kabinen einer Pendelbahn genähert. Stationen sind meist Gebäude in swissBUILDINGS3D.
   Masthöhe aus OSM (height), sonst übliche Werte nach Spannung bzw. Art; Durchhang genähert (Hochspannung 3 % der Spannweite). Keine Kollision.
   Gebaut je 400-m-Feld: Hochspannung und Seilbahnen bis LEIT_SICHT, kleine Leitungen nur nahe der Figur. */
const LEIT_SICHT = coarse ? 900 : 1600, LEIT_NAH = coarse ? 250 : 420, LEIT_F = 400;
const LEIT = { R: new Map(), S: new Set(), Z: new Map(), F: new Map(), ROT: new Set() };   // ROT: drehende Windradrotoren       // Z: Feld -> [Linie, Index, 's' Spannweite | 'm' Mast]
const leitStahlMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const leitSeilMat = new THREE.LineBasicMaterial({ color: 0x2e3134 });
const LEIT_FK = (cx, cz) => cx + ',' + cz;
function leitRegion(ix, iz, d) { LEIT.R.set(ix + '_' + iz, true); if (!d) return;
  const x0 = ix * REG, z0 = iz * REG, neu = new Set();
  for (const e of d.p || []) { const o = { typ: e[0], h: e[1] / 10, r: e[2] / 10, x: x0 + e[3] / 10, z: z0 + e[4] / 10 }, k = LEIT_FK(Math.floor(o.x / LEIT_F), Math.floor(o.z / LEIT_F));   // Windräder und Masten
    let a = LEIT.Z.get(k); if (!a) LEIT.Z.set(k, a = []); a.push(o, 0, 'p'); neu.add(k); }
  for (const e of d.u || []) { const o = { uw: e[0], x: x0 + e[1] / 10, z: z0 + e[2] / 10, a: e[3] / 1000, L: e[4] / 10, W: e[5] / 10 }, k = LEIT_FK(Math.floor(o.x / LEIT_F), Math.floor(o.z / LEIT_F));   // Unterwerke
    let a = LEIT.Z.get(k); if (!a) LEIT.Z.set(k, a = []); a.push(o, 0, 'u'); neu.add(k); }
  for (const e of d.l || []) { const n = (e.length - 4) / 3; if (n < 2) continue;
    const sig = e[0] + ',' + n + ',' + Math.round(x0 * 10 + e[4]) + ',' + Math.round(z0 * 10 + e[5]) + ',' + Math.round(x0 * 10 + e[e.length - 3]) + ',' + Math.round(z0 * 10 + e[e.length - 2]);
    if (LEIT.S.has(sig)) continue; LEIT.S.add(sig);
    const P = new Float64Array(n * 2), Hm = new Float32Array(n); for (let i = 0; i < n; i++) { P[i * 2] = x0 + e[4 + i * 3] / 10; P[i * 2 + 1] = z0 + e[5 + i * 3] / 10; Hm[i] = e[6 + i * 3] / 10; }
    const L = { art: e[0], kv: e[1], leiter: e[2], ba: e[3] | 0, P, Hm, n };
    const add = (x, z, i, t) => { const k = LEIT_FK(Math.floor(x / LEIT_F), Math.floor(z / LEIT_F)); let a = LEIT.Z.get(k); if (!a) LEIT.Z.set(k, a = []); a.push(L, i, t); neu.add(k); };
    for (let i = 0; i < n; i++) { add(P[i * 2], P[i * 2 + 1], i, 'm'); if (i < n - 1) add((P[i * 2] + P[i * 2 + 2]) / 2, (P[i * 2 + 1] + P[i * 2 + 3]) / 2, i, 's'); } }
  for (const k of neu) { const c = LEIT.F.get(k); if (c) leitFrei(c); } }
function leitHoehe(L, i) { const h = L.Hm[i]; if (h > 0) return h;                // Station (-1): Seil auf Stationshöhe
  if (h < 0) return L.art === 32 ? 9 : L.art === 4 ? 6 : L.art === 8 ? 5 : 3.5;
  if (L.art === 1) return L.kv >= 300 ? 56 : L.kv >= 200 ? 46 : L.kv >= 100 ? 34 : 26;
  return L.art === 2 ? 10 : L.art === 32 ? 30 : L.art === 4 ? 16 : L.art === 8 ? 11 : 7; }
function leitRichtung(L, i) { const P = L.P, a = Math.max(0, i - 1), b = Math.min(L.n - 1, i + 1), dx = P[b * 2] - P[a * 2], dz = P[b * 2 + 1] - P[a * 2 + 1], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; }
// Traversen je Bauart (bauart Bits 0-2, pipeline/leitungen.py): [Höhe, halbe Breiten der Aufhängepunkte] als Anteile der Masthöhe; genähert
function leitTraversen(L) { const d = L.ba & 7, v = L.leiter;
  if (v < 6) return d === 3 ? [[.85, [-.25, 0, .25]]] : [[.86, [-.22, .22]], [.95, [0]]];                                        // ein Strang: Einebenen- bzw. Dreieckmast
  if (d === 2) return [[.72, [-.32, -.16, .16, .32]], [.9, [-.17, .17]]];                                                          // Donaumast: unten vier, oben zwei Leiter
  if (d === 3) return [[.85, [-.36, -.24, -.12, .12, .24, .36]]];                                                                  // Einebenenmast
  if (d === 4 && v >= 8) return [[.58, [-.2, .2]], [.7, [-.26, .26]], [.82, [-.26, .26]], [.93, [-.2, .2]]];                     // Vierebenenmast
  return [[.66, [-.2, .2]], [.8, [-.25, .25]], [.92, [-.2, .2]]]; }                                                               // Tonnenmast (auch ohne Angabe)
function leitPunkte(L, i) {                                                        // Aufhängepunkte in fester Reihenfolge (gleich an jedem Mast, damit die Seile zusammenpassen)
  const x = L.P[i * 2], z = L.P[i * 2 + 1], y = H(x, z), h = leitHoehe(L, i), [tx, tz] = leitRichtung(L, i), nx = -tz, nz = tx, out = [], p = (o, hy) => out.push([x + nx * o, y + hy, z + nz * o]);
  if (L.art === 1) { for (const [f, W] of leitTraversen(L)) for (const w of W) p(w * h, f * h); p(0, h + .2); }
  else if (L.art === 2) { p(-.6, h - .25); p(0, h - .1); p(.6, h - .25); }
  else { const w = L.art === 32 ? 6 : L.art === 4 ? 5 : L.art === 8 ? 4.5 : 3; p(-w / 2, h); p(w / 2, h); }
  return out; }
function leitZelle(c, px, pz) { const TP = [], TC = [], D = [], ms = [], ox = c.x0, oz = c.z0, nah = Math.hypot(c.x - px, c.z - pz) < LEIT_NAH + LEIT_F * .7;
  const tri = (A, B, C, col) => { TP.push(A[0] - ox, A[1], A[2] - oz, B[0] - ox, B[1], B[2] - oz, C[0] - ox, C[1], C[2] - oz); for (let k = 0; k < 3; k++) TC.push(col.r, col.g, col.b); };
  const quad = (A, B, C, D4, col) => { tri(A, B, C, col); tri(A, C, D4, col); };
  const strebe = (A, B, d, col) => { const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], l = Math.hypot(dx, dy, dz) || 1;   // Stab mit quadratischem Querschnitt
    let ux = -dz, uy = 0, uz = dx, ul = Math.hypot(ux, uz); if (ul < 1e-6) { ux = 1; uz = 0; ul = 1; } ux *= d / 2 / ul; uz *= d / 2 / ul;
    const vx = (dy * uz - dz * uy) / l, vy = (dz * ux - dx * uz) / l, vz = (dx * uy - dy * ux) / l, Q = [[ux + vx, uy + vy, uz + vz], [-ux + vx, -uy + vy, -uz + vz], [-ux - vx, -uy - vy, -uz - vz], [ux - vx, uy - vy, uz - vz]];
    for (let k = 0; k < 4; k++) { const q = Q[k], r = Q[(k + 1) % 4]; quad([A[0] + q[0], A[1] + q[1], A[2] + q[2]], [A[0] + r[0], A[1] + r[1], A[2] + r[2]], [B[0] + r[0], B[1] + r[1], B[2] + r[2]], [B[0] + q[0], B[1] + q[1], B[2] + q[2]], col); } };
  const ANTENNE = new THREE.Color('#d9d9d4'), DUNKEL = new THREE.Color('#3c3f42'), STAHL = new THREE.Color('#8b9094'), HOLZ = new THREE.Color('#6d5c49'), BETON = new THREE.Color('#a9a69e'), GLAS = new THREE.Color('#2b3842'), DACH = new THREE.Color('#c9cbcc'), SITZ = new THREE.Color('#3b4248'), LIFT = new THREE.Color('#6f777d'), GONDEL = [new THREE.Color('#c8372d'), new THREE.Color('#e8e6e0'), new THREE.Color('#2f6fa8')];
  const L0 = c.e; for (let q = 0; q < L0.length; q += 3) { const L = L0[q], i = L0[q + 1], t = L0[q + 2];
    if (t === 'u') { const o = L, ux = Math.cos(o.a), uz = Math.sin(o.a), vx = -uz, vz = ux, gr = o.uw === 1, hp = gr ? 14 : 8, sp = gr ? 14 : 9, wv = Math.max(4, Math.min(o.W - 6, gr ? 24 : 12));   // Unterwerk (genähert): Portalreihen, Sammelschienen, Transformatoren
      const at = (u, v) => [o.x + ux * u + vx * v, o.z + uz * u + vz * v], n = Math.max(1, Math.floor((o.L - 12) / sp) + 1), u0 = -(n - 1) * sp / 2, TRAFO = new THREE.Color('#4d5257');
      for (let i = 0; i < n; i++) { const u = u0 + i * sp, [ax, az] = at(u, -wv / 2), [bx, bz] = at(u, wv / 2), ya = H(ax, az) - .3, yb = H(bx, bz) - .3;
        strebe([ax, ya, az], [ax, ya + hp, az], gr ? .5 : .32, STAHL); strebe([bx, yb, bz], [bx, yb + hp, bz], gr ? .5 : .32, STAHL); strebe([ax, ya + hp, az], [bx, yb + hp, bz], gr ? .4 : .26, STAHL);
        for (const f of [-.25, 0, .25]) { const [cx, cz] = at(u, f * wv); strebe([cx, ya + hp, cz], [cx, ya + hp - 1.6, cz], .12, ANTENNE); } }   // Isolatorketten
      if (n > 1) for (const f of [-.25, 0, .25]) for (const hf of [.62, 1]) { const [ax, az] = at(u0, f * wv), [bx, bz] = at(u0 + (n - 1) * sp, f * wv), ya = H(ax, az) + hp * hf - (hf === 1 ? 1.9 : .3), yb = H(bx, bz) + hp * hf - (hf === 1 ? 1.9 : .3);
        D.push(ax - ox, ya, az - oz, bx - ox, yb, bz - oz); }                                                                           // Sammelschienen und Seile
      const nt = Math.max(1, Math.min(6, Math.round(o.L * o.W / 3000))), vt = Math.min(o.W / 2 - 3, wv / 2 + 5);
      for (let i = 0; i < nt; i++) { const u = (i - (nt - 1) / 2) * 9, [cx, cz] = at(u, vt), y = H(cx, cz) - .2, hx = 2, hz = 1.6, h = gr ? 4.5 : 3.2;                 // Transformator: Kasten
        const V = (a, b, yy) => { const [px, pz] = at(u + a, vt + b); return [px, yy, pz]; };
        quad(V(-hx, -hz, y + h), V(hx, -hz, y + h), V(hx, hz, y + h), V(-hx, hz, y + h), TRAFO);
        for (const [a0, b0, a1, b1] of [[-hx, -hz, hx, -hz], [hx, -hz, hx, hz], [hx, hz, -hx, hz], [-hx, hz, -hx, -hz]]) quad(V(a0, b0, y), V(a1, b1, y), V(a1, b1, y + h), V(a0, b0, y + h), TRAFO);
        strebe(V(0, 0, y + h), V(0, 0, y + h + 2.2), .3, ANTENNE); }
      continue; }
    if (t === 'p') { const o = L, y = H(o.x, o.z) - .3;                                  // Windrad, Funk-, Licht- und andere Masten
      if (o.typ === 1) { const R = o.r / 2, hub = o.h + .3, g = new THREE.Group(), w = new THREE.Color('#e9eae6');
        g.position.set(o.x, y, o.z); g.rotation.y = -1.047;                                                               // Rotor gegen Westsüdwest (vorherrschender Wind)
        const turm = new THREE.Mesh(merge([[new THREE.CylinderGeometry(Math.max(.4, R * .045), Math.max(.7, R * .09), hub, 14), w, TM(0, hub / 2, 0)],
          [new THREE.BoxGeometry(Math.max(.8, R * .09), Math.max(.8, R * .09), Math.max(2, R * .25)), w, TM(0, hub, -R * .06)], [new THREE.SphereGeometry(Math.max(.5, R * .055), 10, 8), w, TM(0, hub, R * .07)]]), leitStahlMat);
        const bl = []; for (let k = 0; k < 3; k++) bl.push([taperBox(Math.max(.3, R * .075), R, Math.max(.12, R * .02), .3, .6), w, new THREE.Matrix4().makeRotationZ(k * TAU / 3).multiply(TM(0, R / 2, 0))]);
        const rot = new THREE.Mesh(merge(bl), leitStahlMat); rot.position.set(0, hub, R * .1); rot.userData = { w: TAU * Math.min(40, Math.max(10, 1300 / o.r)) / 60, ph: (o.x * 7 + o.z * 3) % TAU };
        g.add(turm); g.add(rot); LEIT.ROT.add(rot); ms.push(g); continue; }
      if (o.typ !== 2 && !nah) continue;                                                                                  // Licht- und andere Masten nur nahe der Figur
      if (o.typ === 2) { const b = Math.max(.6, o.h * .016), n = Math.max(2, Math.min(14, Math.round(o.h / 4))), at = (u, v, f) => [o.x + u * b, y + f * o.h, o.z + v * b];   // Gittermast mit Antennen
        for (const [u, v] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) strebe(at(u, v, 0), at(u, v, 1), .12, STAHL);
        for (let k = 0; k < n; k++) for (const [u0, v0, u1, v1] of [[1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1], [-1, 1, 1, 1]]) strebe(at(u0, v0, k / n), at(u1, v1, (k + 1) / n), .07, STAHL);
        for (let k = 0; k < 3; k++) { const a = k * TAU / 3, cx = o.x + Math.cos(a) * (b + .25), cz = o.z + Math.sin(a) * (b + .25); strebe([cx, y + o.h * .86, cz], [cx, y + o.h * .97, cz], .35, ANTENNE); } }
      else { strebe([o.x, y, o.z], [o.x, y + o.h, o.z], o.typ === 3 ? .4 : .3, STAHL);                                    // Lichtmast mit Scheinwerferrahmen
        if (o.typ === 3) { strebe([o.x - 1.3, y + o.h, o.z], [o.x + 1.3, y + o.h, o.z], .25, DUNKEL); strebe([o.x - 1.3, y + o.h + .8, o.z], [o.x + 1.3, y + o.h + .8, o.z], .25, DUNKEL); } }
      continue; }
    if (L.art === 2 && !nah) continue;                                              // kleine Leitungen nur nahe der Figur
    if (t === 'm') { if (L.Hm[i] < 0) continue; const x = L.P[i * 2], z = L.P[i * 2 + 1], y = H(x, z) - .3, h = leitHoehe(L, i) + .3, [tx, tz] = leitRichtung(L, i), nx = -tz, nz = tx;
      if (L.art === 1 && (L.ba & 8 || (L.ba >> 4) === 1)) { const col = (L.ba >> 4) === 1 ? HOLZ : (L.ba >> 4) === 2 || !(L.ba >> 4) ? BETON : STAHL, d0 = Math.max(.5, h * .028);   // Vollwandmast (Beton, Stahlrohr; Holz)
        strebe([x, y, z], [x, y + h * .5, z], d0, col); strebe([x, y + h * .5, z], [x, y + h + .3, z], d0 * .7, col);
        for (const [f, W] of leitTraversen(L)) { const w = Math.max(...W.map(Math.abs)) + .02, w0 = Math.min(...W); strebe([x + nx * (W.length === 1 ? 0 : w0 - .02) * h, y + f * h + .3, z + nz * (W.length === 1 ? 0 : w0 - .02) * h], [x + nx * w * h, y + f * h + .3, z + nz * w * h], d0 * .45, col); } }
      else if (L.art === 1) { const b = Math.max(4, .15 * h) / 2, wst = .1 * h / 2, tp = .05 * h / 2, s = Math.max(.18, h * .006), at = (u, v, f, hw) => [x + tx * u * hw + nx * v * hw, y + f * h, z + tz * u * hw + nz * v * hw];   // Gittermast
        const lv = [[0, b], [.62, wst], [1, tp]];
        for (const [u, v] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) for (let k = 0; k < 2; k++) strebe(at(u, v, lv[k][0], lv[k][1]), at(u, v, lv[k + 1][0], lv[k + 1][1]), s, STAHL);
        for (const [f0, f1] of [[0, .22], [.22, .42], [.42, .62]]) { const hw0 = b + (wst - b) * f0 / .62, hw1 = b + (wst - b) * f1 / .62;     // Kreuzverbände auf allen vier Seiten
          for (const [u0, v0, u1, v1] of [[1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1], [-1, 1, 1, 1]]) { strebe(at(u0, v0, f0, hw0), at(u1, v1, f1, hw1), s * .7, STAHL); strebe(at(u1, v1, f0, hw0), at(u0, v0, f1, hw1), s * .7, STAHL); } }
        for (const [f, W] of leitTraversen(L)) { const w = Math.max(...W.map(Math.abs)) + .02, w0 = Math.min(...W) - .02; if (W.length === 1) continue; strebe([x + nx * w0 * h, y + f * h + .3, z + nz * w0 * h], [x + nx * w * h, y + f * h + .3, z + nz * w * h], s * 1.6, STAHL); }   // Traversen
        strebe(at(0, 0, .97, 0), [x, y + h + .5, z], s, STAHL); }
      else if (L.art === 2) { const m = L.ba >> 4, col = m === 2 ? BETON : m === 3 ? STAHL : HOLZ, d0 = m === 2 ? .34 : m === 3 ? .22 : .26;   // Holz- (auch ohne Angabe), Beton- oder Stahlmast mit Querträger
        if (m === 2) { strebe([x, y, z], [x, y + h * .5, z], d0, col); strebe([x, y + h * .5, z], [x, y + h, z], d0 * .75, col); } else strebe([x, y, z], [x, y + h, z], d0, col);
        strebe([x - nx * .75, y + h - .35, z - nz * .75], [x + nx * .75, y + h - .35, z + nz * .75], .12, m === 1 || !m ? HOLZ : STAHL); }
      else { const w = (L.art === 32 ? 6 : L.art === 4 ? 5 : L.art === 8 ? 4.5 : 3) + .6, r = L.art === 32 ? .9 : L.art === 16 ? .3 : .5;     // Seilbahnstütze mit Joch
        strebe([x, y, z], [x, y + h - .3, z], r, LIFT); strebe([x - nx * w / 2, y + h - .3, z - nz * w / 2], [x + nx * w / 2, y + h - .3, z + nz * w / 2], r * .7, LIFT); }
      continue; }
    // Spannweite: Seile mit Durchhang zwischen den Aufhängepunkten
    const A = leitPunkte(L, i), B = leitPunkte(L, i + 1), sp = Math.hypot(L.P[i * 2 + 2] - L.P[i * 2], L.P[i * 2 + 3] - L.P[i * 2 + 1]);
    const sag = L.art === 1 ? Math.min(18, sp * .03) : L.art === 2 ? Math.min(1.5, sp * .02) : L.art === 32 ? Math.min(60, sp * .05) : Math.min(8, sp * .015), m = sp < 60 ? 4 : 10;
    const auf = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 4 * sag * u * (1 - u), a[2] + (b[2] - a[2]) * u];
    for (let k = 0; k < Math.min(A.length, B.length); k++) for (let j = 0; j < m; j++) { const p0 = auf(A[k], B[k], j / m), p1 = auf(A[k], B[k], (j + 1) / m); D.push(p0[0] - ox, p0[1], p0[2] - oz, p1[0] - ox, p1[1], p1[2] - oz); }
    if (L.art >= 4 && L.art !== 16 && A.length === 2) {                               // Gondeln, Sessel, Pendelbahnkabinen (genähert)
      const pl = L.kv, ab = L.art === 32 ? 0 : L.ba > 0 ? L.ba : L.art === 4 ? 45 : 14;                                          // Plätze und Abstand aus OSM (pipeline/leitungen.py), sonst genähert
      const gr = L.art === 32 ? (pl ? [clamp(2.4 + pl * .012, 2.6, 4.2), 3.2, clamp(2 + pl * .06, 3, 11)] : [3.2, 3.4, 5.5]) : L.art === 4 ? (pl ? [clamp(1.1 + pl * .12, 1.4, 3.2), clamp(1.8 + pl * .03, 1.9, 2.5), clamp(1 + pl * .11, 1.3, 3.4)] : [1.9, 2.1, 1.9]) : [pl ? pl * .55 + .3 : 1.9, .5, .7];
      const tief = L.art === 32 ? 4.2 : L.art === 4 ? 3 : 2.3;
      const posn = L.art === 32 ? (i === Math.floor((L.n - 2) / 2) ? [[0, .35], [1, .65]] : []) : []; if (L.art !== 32) for (let s = ab / 2; s < sp; s += ab) { posn.push([0, s / sp]); if (s + ab / 2 < sp) posn.push([1, (s + ab / 2) / sp]); }
      for (const [k, u] of posn) { const p = auf(A[k], B[k], u), dx = B[k][0] - A[k][0], dz = B[k][2] - A[k][2], dl = Math.hypot(dx, dz) || 1, fx = dx / dl, fz = dz / dl, gx = -fz, gz = fx, col = L.art === 8 ? LIFT : GONDEL[(i + Math.round(u * 7)) % 3];
        D.push(p[0] - ox, p[1], p[2] - oz, p[0] - ox, p[1] - tief + gr[1] / 2, p[2] - oz);                                                                       // Gehänge
        const cy = p[1] - tief, hw = gr[0] / 2, hd = gr[2] / 2, hh = gr[1] / 2, V = (a, b, cyy) => [p[0] + gx * a + fx * b, cyy, p[2] + gz * a + fz * b];
        const kiste = (y0, y1, c, oben, unten) => { if (oben) quad(V(-hw, -hd, y1), V(hw, -hd, y1), V(hw, hd, y1), V(-hw, hd, y1), oben); if (unten) quad(V(-hw, -hd, y0), V(hw, -hd, y0), V(hw, hd, y0), V(-hw, hd, y0), unten);
          for (const [a0, b0, a1, b1] of [[-hw, -hd, hw, -hd], [hw, -hd, hw, hd], [hw, hd, -hw, hd], [-hw, hd, -hw, -hd]]) quad(V(a0, b0, y0), V(a1, b1, y0), V(a1, b1, y1), V(a0, b0, y1), c); };
        if (L.art === 8) { const sy = cy - hh;                                                                                       // Sessel: Sitz, Rückenlehne, Bügel
          kiste(sy, sy + .1, LIFT, LIFT, LIFT);
          quad(V(-hw, -hd, sy + .1), V(hw, -hd, sy + .1), V(hw, -hd + .12, sy + .75), V(-hw, -hd + .12, sy + .75), SITZ); quad(V(hw, -hd, sy + .1), V(-hw, -hd, sy + .1), V(-hw, -hd + .12, sy + .75), V(hw, -hd + .12, sy + .75), SITZ);
          D.push(...V(-hw, hd, sy + .55).map((q, k) => q - (k === 0 ? ox : k === 2 ? oz : 0)), ...V(hw, hd, sy + .55).map((q, k) => q - (k === 0 ? ox : k === 2 ? oz : 0))); }
        else { const yb = cy - hh, yw = cy - hh + gr[1] * .45, yo = cy + hh * .8;                                                     // Kabine: Wagenkasten, Fensterband, Dach
          kiste(yb, yw, col, null, col); kiste(yw, yo, GLAS, null, null); kiste(yo, cy + hh, col, DACH, null); } } } }
  if (TP.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(TP, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(TC, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, leitStahlMat); m.position.set(ox, 0, oz); ms.push(m); }
  if (D.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(D, 3)); const m = new THREE.LineSegments(g, leitSeilMat); m.position.set(ox, 0, oz); m.frustumCulled = false; ms.push(m); }
  for (const m of ms) scene.add(m); c.ms = ms; c.nah = nah; }
function leitFrei(c) { if (c.ms) for (const m of c.ms) { scene.remove(m); m.traverse(o => { if (o.geometry) o.geometry.dispose(); LEIT.ROT.delete(o); }); } c.ms = null; LEIT.F.delete(c.k); }
function leitDreh() { const t = performance.now() / 1000; for (const r of LEIT.ROT) r.rotation.z = t * r.userData.w + r.userData.ph; }   // Rotoren drehen (jedes Bild)
let _leitT = 0;
function updLeitung(px, pz) { const now = performance.now(); if (now - _leitT < 500) return; _leitT = now;
  const ix = Math.floor(px / REG), iz = Math.floor(pz / REG);
  for (let a = ix - 1; a <= ix + 1; a++) for (let b = iz - 1; b <= iz + 1; b++) { const k = a + '_' + b; if (LEIT.R.has(k)) continue;
    const dx = Math.max(a * REG - px, 0, px - (a + 1) * REG), dz = Math.max(b * REG - pz, 0, pz - (b + 1) * REG); if (Math.hypot(dx, dz) > LEIT_SICHT + 400) continue;
    LEIT.R.set(k, 'laden'); (typeof fetch === 'function' ? fetch('leitung/' + k + '.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => leitRegion(a, b, d)); }
  for (const c of [...LEIT.F.values()]) { const d = Math.hypot(c.x - px, c.z - pz); if (d > LEIT_SICHT + 300 || c.nah !== (d < LEIT_NAH + LEIT_F * .7)) leitFrei(c); }   // nah/fern gewechselt: neu bauen
  let neu = 0; const r = Math.ceil(LEIT_SICHT / LEIT_F), cx0 = Math.floor(px / LEIT_F), cz0 = Math.floor(pz / LEIT_F), L = [];
  for (let cx = cx0 - r; cx <= cx0 + r; cx++) for (let cz = cz0 - r; cz <= cz0 + r; cz++) { const k = LEIT_FK(cx, cz), e = LEIT.Z.get(k); if (!e || LEIT.F.has(k)) continue;
    const x = (cx + .5) * LEIT_F, z = (cz + .5) * LEIT_F, d = Math.hypot(x - px, z - pz); if (d <= LEIT_SICHT) L.push([d, k, x, z, cx, cz, e]); }
  L.sort((a, b) => a[0] - b[0]);
  for (const [d, k, x, z, cx, cz, e] of L) { if (neu >= 2) break; const c = { k, x, z, x0: cx * LEIT_F, z0: cz * LEIT_F, e, ms: null }; LEIT.F.set(k, c); leitZelle(c, px, pz); neu++; } }
