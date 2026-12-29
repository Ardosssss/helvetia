/* ============================================================ Sportplätze und Schwimmbecken der ganzen Schweiz (freizeit/{ix}_{iz}.json, erzeugt von pipeline/freizeit.py aus OpenStreetMap, ODbL)
   Sportplätze (leisure=pitch) als Rechteck mit Längsachse: Fussballtore an den Stirnseiten (Grösse nach Platzlänge), Tennisnetze (je Platz von etwa 18 × 36 m eines),
   Basketballkörbe, Volleyballnetze, Tischtennistische, kleine Tore auf Allwetterplätzen. Schwimmbecken (leisure=swimming_pool) mit dem Umriss aus OSM:
   Wasserspiegel knapp über dem Gelände, Plattenrand (wie src/umgebung.js umgPool). Stege (man_made=pier): Holzdeck 0,7 m über dem Wasserspiegel (schwimmende 0,3 m)
   mit Pfählen, begehbar (bodenHook). Friedhöfe (landuse=cemetery, amenity=grave_yard): Grabreihen, genähert. Parkfelder (amenity=parking_space): Umrandung. Masse und Farben genähert. Nur nahe der Figur; keine Kollision.
   Im Umgebungsfeld Beromünster gelten für Becken weiter ort/umgebung.json. */
const FZ_SICHT = coarse ? 90 : 170, FZ_F = 200;
const FZ = { R: new Map(), Z: new Map(), F: new Map(), SG: new Map(), BK: new Map() };          // SG: Stege je 40-m-Raster (begehbar); BK: grosse Becken je Feld (src/schwimmer.js)
const fzWasserMat = new THREE.MeshPhongMaterial({ color: 0x67bcd4, shininess: 90, specular: 0x7a8a90, side: THREE.DoubleSide });
const FZ_V = (() => { const V = {}, mk = (k, parts) => { const g = merge(parts); V[k] = [g.attributes.position.array, g.attributes.normal.array, g.attributes.color.array]; };   // Vorlagen, Vorderseite +z (zum Platz)
  const weiss = '#f2f2ee', netz = '#3a3d40';
  const tor = (b, h) => [MB(.12, h, .12, -b / 2, h / 2, 0, weiss), MB(.12, h, .12, b / 2, h / 2, 0, weiss), MB(b + .12, .12, .12, 0, h, 0, weiss),
    MB(.05, .05, 1.4, -b / 2, .03, -.7, weiss), MB(.05, .05, 1.4, b / 2, .03, -.7, weiss), MB(b, h, .02, 0, h / 2, -1.2, '#d8dad8', -.4)];          // Pfosten, Latte, Bodenrahmen, Netz hinten (hell, genähert)
  mk('tor7', tor(7.32, 2.44)); mk('tor5', tor(5, 2)); mk('tor3', tor(3, 2));
  mk('tennisnetz', [MB(.08, 1.07, .08, -6.4, .535, 0, '#2f3336'), MB(.08, 1.07, .08, 6.4, .535, 0, '#2f3336'), MB(12.8, .85, .02, 0, .5, 0, netz), MB(12.8, .06, .03, 0, .93, 0, weiss)]);
  mk('korb', [MC(.08, 3.3, 0, 1.65, -1.2, '#4a4d50'), MB(.08, .08, 1.2, 0, 3.25, -.6, '#4a4d50'), MB(1.8, 1.05, .05, 0, 3.4, 0, weiss), MB(.6, .45, .06, 0, 3.25, .01, '#c4232b'),
    [new THREE.TorusGeometry(.23, .02, 4, 12), '#e0602a', TM(0, 3.05, .27, 1, 1, 1, Math.PI / 2, 0, 0)]]);
  mk('volleynetz', [MC(.05, 2.6, -4.75, 1.3, 0, '#8e9398'), MC(.05, 2.6, 4.75, 1.3, 0, '#8e9398'), MB(9.5, .9, .02, 0, 1.98, 0, netz), MB(9.5, .06, .03, 0, 2.43, 0, weiss)]);
  mk('pingpong', [MB(2.74, .06, 1.525, 0, .76, 0, '#2f5d48'), MB(.3, .73, 1.2, -.9, .365, 0, '#8e9398'), MB(.3, .73, 1.2, .9, .365, 0, '#8e9398'), MB(.03, .15, 1.6, 0, .86, 0, '#5c6064')]);
  return V; })();
const FZ_FK = (cx, cz) => cx + ',' + cz;
function fzRegion(ix, iz, d) { FZ.R.set(ix + '_' + iz, true); if (!d) return;
  const x0 = ix * REG, z0 = iz * REG, neu = new Set(), add = (x, z, e) => { const k = FZ_FK(Math.floor(x / FZ_F), Math.floor(z / FZ_F)); let a = FZ.Z.get(k); if (!a) FZ.Z.set(k, a = []); a.push(e); neu.add(k); };
  for (const p of d.p || []) { const x = x0 + p[1] / 10, z = z0 + p[2] / 10; add(x, z, { s: p[0], x, z, a: p[3] / 1000, L: p[4] / 10, W: p[5] / 10 }); }
  for (const p of d.pp || []) { const x = x0 + p[1] / 10, z = z0 + p[2] / 10; add(x, z, { pp: p[0], x, z, a: p[3] / 1000, L: p[4] / 10, W: p[5] / 10 }); }   // Parkfelder
  for (const e of d.s || []) { const P = []; let xa = 1e9, za = 1e9, xb = -1e9, zb = -1e9;                                                   // Stege: Linie oder Fläche, Deck über dem Wasserspiegel
    for (let i = 2; i < e.length; i += 2) { const x = x0 + e[i] / 10, z = z0 + e[i + 1] / 10; P.push([x, z]); xa = Math.min(xa, x); xb = Math.max(xb, x); za = Math.min(za, z); zb = Math.max(zb, z); }
    const st = { steg: true, zu: (e[0] & 3) === 2, fl: !!(e[0] & 4), w: e[1] / 10, P, xa, xb, za, zb, y: null };
    add((xa + xb) / 2, (za + zb) / 2, st);
    for (let gx = Math.floor((xa - 4) / 40); gx <= Math.floor((xb + 4) / 40); gx++) for (let gz = Math.floor((za - 4) / 40); gz <= Math.floor((zb + 4) / 40); gz++) { const k = GK(gx, gz); let a = FZ.SG.get(k); if (!a) FZ.SG.set(k, a = []); a.push(st); } }
  for (const f of d.f || []) { const A = new Float64Array(f.length); let xa = 1e9, za = 1e9, xb = -1e9, zb = -1e9;                          // Friedhöfe: Umriss für die Grabreihen
    for (let i = 0; i < f.length; i += 2) { A[i] = x0 + f[i] / 10; A[i + 1] = z0 + f[i + 1] / 10; xa = Math.min(xa, A[i]); xb = Math.max(xb, A[i]); za = Math.min(za, A[i + 1]); zb = Math.max(zb, A[i + 1]); }
    let best = 0, d0 = [1, 0]; for (let i = 0; i < A.length; i += 2) { const j = (i + 2) % A.length, dx = A[j] - A[i], dz = A[j + 1] - A[i + 1], l = Math.hypot(dx, dz); if (l > best) { best = l; d0 = [dx / l, dz / l]; } }
    const p = { A, xa, za, xb, zb, dir: d0 };
    for (let cx = Math.floor(xa / FZG_F); cx <= Math.floor(xb / FZG_F); cx++) for (let cz = Math.floor(za / FZG_F); cz <= Math.floor(zb / FZG_F); cz++) { const k = FZ_FK(cx, cz); let a = FZG.Z.get(k); if (!a) FZG.Z.set(k, a = []); a.push(p); const c = FZG.F.get(k); if (c) fzgFrei(c); } }
  if (d.f && d.f.length) wiesenNeu();                                                                                                      // Rasen auf Friedhöfen neu säen (kurz)
  for (const b of d.b || []) { const R = []; let sx = 0, sz = 0; for (let i = 0; i < b.length; i += 2) { const x = x0 + b[i] / 10, z = z0 + b[i + 1] / 10; R.push([x, z]); sx += x; sz += z; } add(sx / R.length, sz / R.length, { R }); }
  for (const k of neu) { const c = FZ.F.get(k); if (c) fzFrei(c); } }
// Deckhöhe eines Stegs: höchster Wasserspiegel an Punkten und Segmentmitten (echter und gezeichneter) plus 0,7 m, schwimmend 0,3 m; ohne Wasser über dem tiefsten Gelände
function fzStegY(st) { if (st.y !== null) return st.y; let wl = -1e9, hmin = 1e9; const P = st.P, n = P.length;
  const probe = (x, z) => { const w = waterLevel(x, z); if (w > wl) wl = w; const R = regions.get(RK(Math.floor(x / REG), Math.floor(z / REG))), wy = R ? objWasserY(R, x, z) : null; if (wy !== null && wy > wl) wl = wy; hmin = Math.min(hmin, H(x, z)); };   // auch die gezeichnete Wasserfläche (src/objekte.js), die am Ufer höher liegen kann
  for (let i = 0; i < n; i++) { const [x, z] = P[i]; probe(x, z); const j = st.zu ? (i + 1) % n : i + 1; if (j < n) probe((x + P[j][0]) / 2, (z + P[j][1]) / 2); }
  return st.y = (wl > -1e8 ? wl : hmin) + (st.fl ? .3 : .7); }
function fzImSteg(st, x, z) { if (x < st.xa - st.w || x > st.xb + st.w || z < st.za - st.w || z > st.zb + st.w) return false; const P = st.P;
  if (st.zu) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; }
  for (let i = 0; i + 1 < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1); if (Math.hypot(x - ax - dx * t, z - az - dz * t) <= st.w / 2) return true; }
  return false; }
function fzBoden(x, z, y) { const a = FZ.SG.get(GK(Math.floor(x / 40), Math.floor(z / 40))); if (!a) return -1e9; let g = -1e9;           // für ground(): auf dem Steg stehen
  for (const st of a) { if (!fzImSteg(st, x, z)) continue; const R = regions.get(RK(Math.floor(st.P[0][0] / REG), Math.floor(st.P[0][1] / REG))); if (!R || R.state !== 'ready') continue;
    const t = fzStegY(st); if (y >= t - 2.6 && t - .1 > g) g = t - .1; }
  return g; }
{ const alt = bodenHook; bodenHook = (x, z, y) => { const a = alt ? alt(x, z, y) : -1e9, b = fzBoden(x, z, y); return b > a ? b : a; }; }
function fzZelle(c) { const I = [], W = [], RP = [], RN = [], BK = [];                                // I: Vorlagen [Name, x, y, z, Winkel]; W: Wasserdreiecke; RP/RN: Beckenrand
  const SP = [], SN = [], SC = [], HOLZ = new THREE.Color('#8a6f4e'), PFAHL = new THREE.Color('#5a4632'), tmp = new THREE.Color();
  const dreh = (A, B, C, n) => { const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2]; return (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0; };   // Wicklung passend zur Normale (sonst dreht das beidseitige Material die Beleuchtung um)
  const sq = (A, B, C, D, n, col) => { for (const p of dreh(A, B, C, n) ? [A, C, B, A, D, C] : [A, B, C, A, C, D]) { SP.push(p[0] - c.x0, p[1], p[2] - c.z0); SN.push(n[0], n[1], n[2]); SC.push(col.r, col.g, col.b); } };
  const pfahl = (x, z, y0, y1) => { const r = .1; sq([x - r, y0, z + r], [x + r, y0, z + r], [x + r, y1, z + r], [x - r, y1, z + r], [0, 0, 1], PFAHL); sq([x + r, y0, z - r], [x - r, y0, z - r], [x - r, y1, z - r], [x + r, y1, z - r], [0, 0, -1], PFAHL);
    sq([x + r, y0, z + r], [x + r, y0, z - r], [x + r, y1, z - r], [x + r, y1, z + r], [1, 0, 0], PFAHL); sq([x - r, y0, z - r], [x - r, y0, z + r], [x - r, y1, z + r], [x - r, y1, z - r], [-1, 0, 0], PFAHL); };
  const BB = { P: [], N: [], C: [], n: 0 };                                                                                                       // Boote an den Stegen
  const PL = [], PC = [], WEISS = new THREE.Color('#eceae4'), GELB = new THREE.Color('#e8c21c');                                                   // Parkfeld-Seitenlinien, 12 cm (genähert)
  const linY = (x, z) => { const h = H(x, z), r = nearRoad(x, z, 9, 12, true); return r && r.d < r.rd.w / 2 + .3 ? h + .21 : h + .05; };   // auf dem Fahrbahnband bzw. dem Gelände
  for (const e of c.e) {
    if (e.pp) { const RR = regions.get(RK(Math.floor(e.x / REG), Math.floor(e.z / REG))), hs = RR && objHaus(RR, e.x, e.z, 0); if (hs && hs.dach) continue;   // nicht unter Dächern
      const ux = Math.cos(e.a), uz = Math.sin(e.a), vx = -uz, vz = ux, col = e.pp === 2 ? GELB : WEISS, hl = e.L / 2, hw = e.W / 2;   // ganze Umrandung, Linie mittig auf dem Feldrand
      const E = [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]].map(([l, w]) => [e.x + ux * l + vx * w, e.z + uz * l + vz * w]);
      for (let k = 0; k < 4; k++) { const [ax, az] = E[k], [bx, bz] = E[(k + 1) % 4], dl = Math.hypot(bx - ax, bz - az) || 1, wx = -(bz - az) / dl * .06, wz = (bx - ax) / dl * .06;
        const ya = linY(ax, az), yb = linY(bx, bz), Q = [[ax - wx, ya, az - wz], [bx - wx, yb, bz - wz], [bx + wx, yb, bz + wz], [ax + wx, ya, az + wz]];
        const up = ((Q[1][0] - Q[0][0]) * (Q[2][2] - Q[0][2]) - (Q[1][2] - Q[0][2]) * (Q[2][0] - Q[0][0])) < 0;   // Wicklung nach oben
        for (const i of up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { PL.push(Q[i][0] - c.x0, Q[i][1], Q[i][2] - c.z0); PC.push(col.r, col.g, col.b); } }
      continue; }
    if (e.steg) { const y = fzStegY(e), yu = y - .25, col = tmp.copy(HOLZ).multiplyScalar(.9 + (e.xa * 7 + e.za * 3 & 15) / 75), P = e.P;   // Deck, Kanten, Pfähle (genähert: Holz)
      const fuss = (x, z) => { const w = waterLevel(x, z); return (w > -1e8 ? w : H(x, z)) - 1.2; };
      if (e.zu) { const tri = THREE.ShapeUtils.triangulateShape(P.map(([x, z]) => new THREE.Vector2(x, z)), []);
        for (const t of tri) { const [a, b, d] = t.map(i => [P[i][0], y, P[i][1]]); sq(a, b, d, d, [0, 1, 0], col); }
        for (let i = 0; i < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], l = Math.hypot(bx - ax, bz - az) || 1;
          sq([ax, yu, az], [bx, yu, bz], [bx, y, bz], [ax, y, az], [(bz - az) / l, 0, -(bx - ax) / l], col);
          if (!e.fl) for (let t = 0; t < l; t += 4) { const px = ax + (bx - ax) * t / l, pz = az + (bz - az) * t / l; pfahl(px, pz, fuss(px, pz), yu); } } }
      else { const hw = e.w / 2;
        for (let i = 0; i + 1 < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l * hw, nz = (bx - ax) / l * hw, ex = i + 2 < P.length ? (bx - ax) / l * hw : 0, ez = i + 2 < P.length ? (bz - az) / l * hw : 0;
          const A = [ax - nx, y, az - nz], B = [bx - nx + ex, y, bz - nz + ez], C = [bx + nx + ex, y, bz + nz + ez], D = [ax + nx, y, az + nz];
          sq(A, B, C, D, [0, 1, 0], col); sq([A[0], yu, A[2]], [B[0], yu, B[2]], B, A, [-nx / hw, 0, -nz / hw], col); sq([C[0], yu, C[2]], [D[0], yu, D[2]], D, C, [nx / hw, 0, nz / hw], col);
          if (i === 0) sq([D[0], yu, D[2]], [A[0], yu, A[2]], A, D, [-(bx - ax) / l, 0, -(bz - az) / l], col);
          if (i + 2 === P.length) sq([B[0], yu, B[2]], [C[0], yu, C[2]], C, B, [(bx - ax) / l, 0, (bz - az) / l], col);
          if (!e.fl) for (let t = 0; t < l; t += 3) for (const sg of [-1, 1]) { const px = ax + (bx - ax) * t / l + nx * sg * .85, pz = az + (bz - az) * t / l + nz * sg * .85; pfahl(px, pz, fuss(px, pz), yu); } } }
      fzBoote(e, c, BB);
      continue; }
    if (e.R) { const R = e.R, n = R.length; let y = 0, ymin = 1e9; for (const [x, z] of R) { const h = H(x, z); y += h; ymin = Math.min(ymin, h); } y = y / n + .1;   // Becken: Wasser knapp über dem mittleren Randpunkt (am Hang wie auf einer Terrasse), Plattenrand 0,3 m
      let ar = 0; for (let i = 0; i < n; i++) { const [ax, az] = R[i], [bx, bz] = R[(i + 1) % n]; ar += ax * bz - bx * az; } const sg = ar > 0 ? 1 : -1;   // Umlaufsinn: Rand nach aussen
      if (Math.abs(ar) / 2 >= 250) BK.push({ R, y, ar: Math.abs(ar) / 2 });                                                                 // grosses Becken (ab 250 m², meist öffentlich): Schwimmer
      const tri = THREE.ShapeUtils.triangulateShape(R.map(([x, z]) => new THREE.Vector2(x, z)), []);
      for (const t of tri) for (const i of t) W.push(R[i][0] - c.x0, y, R[i][1] - c.z0);
      for (let i = 0; i < n; i++) { const [ax, az] = R[i], [bx, bz] = R[(i + 1) % n], l = Math.hypot(bx - ax, bz - az) || 1, ox = (bz - az) / l * .3 * sg, oz = -(bx - ax) / l * .3 * sg, yt = y + .04, yb = Math.min(y - .25, ymin - .1);
        const q = (A, B, C, D, nx, ny, nz) => { for (const p of dreh(A, B, C, [nx, ny, nz]) ? [A, C, B, A, D, C] : [A, B, C, A, C, D]) { RP.push(p[0] - c.x0, p[1], p[2] - c.z0); RN.push(nx, ny, nz); } };
        q([ax, yt, az], [bx, yt, bz], [bx + ox, yt, bz + oz], [ax + ox, yt, az + oz], 0, 1, 0);                                                  // Platten oben
        q([ax + ox, yb, az + oz], [bx + ox, yb, bz + oz], [bx + ox, yt, bz + oz], [ax + ox, yt, az + oz], ox / .3, 0, oz / .3); }                 // Aussenkante
      continue; }
    const ux = Math.cos(e.a), uz = Math.sin(e.a), vx = -uz, vz = ux, along = Math.atan2(ux, uz), y = H(e.x, e.z);                                // Längsachse u, Querachse v; Vorderseite +z entlang u: Winkel atan2(ux, uz)
    const enden = (k, ein) => { for (const sg of [1, -1]) { const px = e.x + ux * sg * (e.L / 2 - ein), pz = e.z + uz * sg * (e.L / 2 - ein); I.push([k, px, H(px, pz), pz, Math.atan2(-ux * sg, -uz * sg)]); } };   // zur Platzmitte
    if (e.s === 1) enden(e.L >= 85 ? 'tor7' : e.L >= 45 ? 'tor5' : 'tor3', .1);
    else if (e.s === 7) enden('tor3', .3);
    else if (e.s === 3) enden('korb', 1.2);
    else if (e.s === 2) { const nq = Math.max(1, Math.round(e.W / 18)), nl = Math.max(1, Math.round(e.L / 36));                                // mehrere Plätze in einer Fläche: Netze im Raster
      for (let i = 0; i < nq; i++) for (let j = 0; j < nl; j++) { const o = (i - (nq - 1) / 2) * e.W / nq, l = (j - (nl - 1) / 2) * e.L / nl, px = e.x + vx * o + ux * l, pz = e.z + vz * o + uz * l; I.push(['tennisnetz', px, H(px, pz), pz, along]); } }
    else if (e.s === 4 || e.s === 5) I.push(['volleynetz', e.x, y, e.z, along]);
    else if (e.s === 6) I.push(['pingpong', e.x, y, e.z, along + Math.PI / 2]); }
  const ms = [];
  if (I.length) { let n = 0; for (const it of I) n += FZ_V[it[0]][0].length; const P = new Float32Array(n), N = new Float32Array(n), C = new Float32Array(n); let o = 0;
    for (const [k, x, y, z, a] of I) { const [vp, vn, vc] = FZ_V[k], cs = Math.cos(a), sn = Math.sin(a), X = x - c.x0, Z = z - c.z0;
      for (let i = 0; i < vp.length; i += 3, o += 3) { const px = vp[i], pz = vp[i + 2], nx = vn[i], nz = vn[i + 2];
        P[o] = X + px * cs + pz * sn; P[o + 1] = y + vp[i + 1]; P[o + 2] = Z - px * sn + pz * cs; N[o] = nx * cs + nz * sn; N[o + 1] = vn[i + 1]; N[o + 2] = -nx * sn + nz * cs; C[o] = vc[i]; C[o + 1] = vc[i + 1]; C[o + 2] = vc[i + 2]; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    const m = new THREE.Mesh(g, moebMat); m.position.set(c.x0, 0, c.z0); m.castShadow = !coarse; m.receiveShadow = true; ms.push(m); }
  if (PL.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(PL, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(PC, 3)); const nn = new Float32Array(PL.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
    const m = new THREE.Mesh(g, fzLinieMat); m.position.set(c.x0, 0, c.z0); m.receiveShadow = true; ms.push(m); }
  if (SP.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(SN, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(SC, 3));
    const m = new THREE.Mesh(g, fzStegMat); m.position.set(c.x0, 0, c.z0); m.castShadow = !coarse; m.receiveShadow = true; ms.push(m); }
  if (W.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(W, 3)); const nn = new Float32Array(W.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
    const m = new THREE.Mesh(g, fzWasserMat); m.position.set(c.x0, 0, c.z0); m.receiveShadow = true; ms.push(m); }
  if (RP.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(RP, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(RN, 3));
    const m = new THREE.Mesh(g, fzRandMat); m.position.set(c.x0, 0, c.z0); m.receiveShadow = true; ms.push(m); }
  if (BB.P.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(BB.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(BB.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(BB.C, 3));
    const m = new THREE.Mesh(g, ZUG_MAT); m.position.set(c.x0, 0, c.z0); m.castShadow = !coarse; m.receiveShadow = true; ms.push(m); }
  for (const m of ms) scene.add(m); c.ms = ms; if (BK.length) FZ.BK.set(c.k, BK); }
const fzRandMat = new THREE.MeshLambertMaterial({ color: 0xd9d5cc, side: THREE.DoubleSide });
const fzLinieMat = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });   // Parkfeldlinien
const fzStegMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });                                                 // Stege: Holz, beidseitig (Unterseite vom Wasser aus sichtbar)                                                  // Beckenrand aus hellen Platten (wie umgPool)
/* Boote an Stegen (genähert, nicht nach Daten): an Linienstegen je 3,4 m ein Platz quer zum Steg auf beiden Seiten, Bug zum Steg; 60 % besetzt (fester Zufall nach Ort),
   halb Segelboote (Segel unter der Persenning), halb Motorboote (src/schiffe.js bootModell). Nur wo der ganze Platz im Wasser liegt; nicht an Schiffsstationen (Ende einer Schiffslinie bis 80 m). */
const BOOT_HAFEN_MAX = coarse ? 90 : 260;
function fzBoote(e, c, BB) { const P = e.P, hw = e.w / 2;
  if (SCH.daten && SCH.daten.some(r => [[r.P[0], r.P[1]], [r.P[r.n * 2 - 2], r.P[r.n * 2 - 1]]].some(([qx, qz]) => P.some(([x, z]) => Math.hypot(x - qx, z - qz) < 80)))) return;   // Schiffsstation
  for (let i = 0; i + 1 < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], l = Math.hypot(bx - ax, bz - az); if (l < 4) continue; const ux = (bx - ax) / l, uz = (bz - az) / l;
    for (let t = 2; t < l - 1; t += 3.4) for (const sg of [-1, 1]) { if (BB.n >= (SPAR ? BOOT_HAFEN_MAX / 2 : BOOT_HAFEN_MAX)) return; const px = ax + ux * t, pz = az + uz * t;
      const h = Math.abs(Math.sin(px * 12.9898 + pz * 78.233 + sg * 3.7) * 43758.5453) % 1; if (h > .6) continue;                                  // fester Zufall nach Ort
      const art = h < .3 ? 'segel' : 'motor', T = bootTyp(art, (h * 997 | 0) % BOOT_RUMPF.length, true), nx = -uz * sg, nz = ux * sg, m = hw + .5 + T.L / 2 + .3, cx = px + nx * m, cz = pz + nz * m;
      let ok = true; for (const f of [-T.L / 2 - .3, 0, T.L / 2 + .5]) for (const q of [-T.W / 2, T.W / 2]) if (waterLevel(cx + nx * f + ux * q, cz + nz * f + uz * q) < -1e8) ok = false;
      if (!ok) continue; const y = schWasserY(cx, cz); if (y < -1e8) continue;
      const a = Math.atan2(-nx, -nz), cs = Math.cos(a), sn = Math.sin(a), X = cx - c.x0, Z = cz - c.z0, gp = T.k.attributes.position.array, gn = T.k.attributes.normal.array, gc = T.k.attributes.color.array;   // Bug zum Steg
      for (let k = 0; k < gp.length; k += 3) { const lx = gp[k], lz = gp[k + 2], qx = gn[k], qz = gn[k + 2];
        BB.P.push(X + lx * cs + lz * sn, y + gp[k + 1], Z - lx * sn + lz * cs); BB.N.push(qx * cs + qz * sn, gn[k + 1], -qx * sn + qz * cs); BB.C.push(gc[k], gc[k + 1], gc[k + 2]); }
      BB.n++; BOOT.nh = (BOOT.nh || 0) + 1; } } }
function fzFrei(c) { if (c.ms) for (const m of c.ms) { scene.remove(m); m.geometry.dispose(); } c.ms = null; FZ.F.delete(c.k); FZ.BK.delete(c.k); }
// Grabreihen in Friedhöfen (genähert): Reihen 2,4 m, Gräber 1,1 m entlang der längsten Kante der Fläche, dazwischen Kieswege; sieben Formen aus Blender (modelle/grab.glb, pipeline/blender/grab.py)
// mit Farbe von Stein und Blüten je Grab. Etwa ein Sechstel der Plätze und jeder zwölfte (Querweg) leer, 1 m Rand frei, nicht auf Wegen und Strassen, nicht unter Dächern und nicht näher als 1,2 m an Hauswänden.
// Eigene 25-m-Felder, deren Rand höchstens FZG_SICHT entfernt ist; bis FZG_NAH feine Modelle (Handy mittlere), dahinter grobe.
const FZG_SICHT = coarse ? 35 : 90, FZG_NAH = coarse ? 3 : 16, FZG_F = 25, FZG = { Z: new Map(), F: new Map(), G: new Map() };
const FZG_ART = [['rund', .30], ['schraeg', .50], ['fels', .64], ['stele', .76], ['kreuz', .85], ['platte', .93], ['holz', 1]], FZG_STEIN = ['#8f8d89', '#a7a29a', '#8b8f92', '#5c5d5f', '#3d3e40', '#97796b', '#b9a98c', '#d3d0c9', '#6f7668'].map(c => new THREE.Color(c));
const fzgMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
fzgMat.onBeforeCompile = sh => {                                                                                                          // gst: 1 Stein (Farbe je Grab), 2 Blüten (zwei Farben je Grab), 3 Kies, 4 Erde
  sh.vertexShader = `attribute float gst; varying vec3 vGp; varying float vGs; float fzH(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec3 fzB(float h) { return h < .30 ? vec3(.62, .03, .06) : h < .50 ? vec3(.74, .20, .33) : h < .68 ? vec3(.80, .77, .70) : h < .84 ? vec3(.80, .52, .05) : vec3(.33, .12, .47); }\n` +
  sh.vertexShader.replace('#include <color_vertex>', `vColor = color; vGp = position; vGs = gst;
    #ifdef USE_INSTANCING_COLOR
      if (gst > .5 && gst < 1.5) vColor *= instanceColor;
    #endif
    #ifdef USE_INSTANCING
      if (gst > 1.5 && gst < 2.5) { vec2 o = floor(instanceMatrix[3].xz * 7.0); vColor = fzB(fzH(o + (fzH(floor(position.xz * 5.0) + o) < .6 ? 0.0 : 41.0))); }
    #endif`);
  sh.fragmentShader = `varying vec3 vGp; varying float vGs; float fzH(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\n` +
  sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { vec2 g = vGs > 2.5 ? vGp.xz : vGp.xy + vGp.zz * vec2(.71, .37); float px = max(length(dFdx(g)), length(dFdy(g))), z = vGs > 2.5 ? .012 : .0045, k = fzH(floor(g / z) + 300.0), st = vGs > .5 && vGs < 1.5 ? .34 : vGs > 3.5 ? .7 : vGs > 2.5 ? .55 : 0.0;
      diffuseColor.rgb *= 1.0 + st * (k - .5) * (1.0 - smoothstep(z * .6, z * 2.2, px)); }                                                  // Korn von Granit, Kies und Erde aus der Nähe`); };
fzgMat.customProgramCacheKey = () => 'grab1';
function fzgGeo(art, nah) { const k = art + (nah ? '' : '_g'); if (FZG.G.has(k)) return FZG.G.get(k); const M = KUH.Grab; if (!M) return null; const n = art + (nah ? coarse ? '_mittel' : '' : '_grob'), V = M[n] || M[art]; if (!V) return null;
  const g = tierGeo({ [art]: V }, art, ['#ffffff', '#3b352b', '#a7a49c', '#46362a', '#4f7a35', '#c03048', '#7a5a3c', '#6b5330', '#b01818', '#2f5228', '#a9a08e']), S = new Float32Array(V.reg.length); for (let i = 0; i < S.length; i++) S[i] = [1, 0, 0, 4, 0, 2, 0, 0, 0, 0, 3][V.reg[i]] || 0;
  g.setAttribute('gst', new THREE.BufferAttribute(S, 1)); FZG.G.set(k, g); return g; }
function fzgIn(x, z) { const L = FZG.Z.get(FZ_FK(Math.floor(x / FZG_F), Math.floor(z / FZG_F))); if (!L) return false;                         // auf einem Friedhof? (kein hohes Gras, src/wiese.js)
  for (const { A } of L) { let c = false; for (let i = 0, j = A.length - 2; i < A.length; j = i, i += 2) if ((A[i + 1] > z) !== (A[j + 1] > z) && x < (A[j] - A[i]) * (z - A[i + 1]) / (A[j + 1] - A[i + 1]) + A[i]) c = !c; if (c) return true; } return false; }
function fzgBlender() { for (const c of [...FZG.F.values()]) fzgFrei(c); }                                                                     // Modelle sind da: Felder neu bauen
function fzgZelle(c) { const M = [], x0 = c.x0, z0 = c.z0, x1 = x0 + FZG_F, z1 = z0 + FZG_F, RR = regions.get(RK(Math.floor(c.x / REG), Math.floor(c.z / REG)));
  for (const p of c.polys) { const [dx, dz] = p.dir, ux = -dz, uz = dx, cs = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], A = p.A;
    let s0 = Infinity, s1 = -Infinity; for (const [x, z] of cs) { const s = x * ux + z * uz; s0 = Math.min(s0, s); s1 = Math.max(s1, s); }
    for (let k = Math.ceil(s0 / 2.4); k * 2.4 <= s1; k++) { const sv = k * 2.4, ox = ux * sv, oz = uz * sv, T = [];
      for (let i = 0; i < A.length; i += 2) { const j = (i + 2) % A.length, sa = A[i] * ux + A[i + 1] * uz - sv, sb = A[j] * ux + A[j + 1] * uz - sv; if ((sa > 0) === (sb > 0)) continue; const f = sa / (sa - sb), px = A[i] + (A[j] - A[i]) * f, pz = A[i + 1] + (A[j + 1] - A[i + 1]) * f; T.push(px * dx + pz * dz); }
      if (T.length < 2) continue; T.sort((a, b) => a - b);
      let ta = -Infinity, tb = Infinity; for (const [lo, hi, o, dd] of [[x0, x1, ox, dx], [z0, z1, oz, dz]]) { if (Math.abs(dd) < 1e-9) { if (o < lo || o > hi) { ta = 1; tb = 0; } continue; } let q0 = (lo - o) / dd, q1 = (hi - o) / dd; if (q0 > q1) [q0, q1] = [q1, q0]; ta = Math.max(ta, q0); tb = Math.min(tb, q1); }
      for (let q = 0; q + 1 < T.length; q += 2) { const a = Math.max(T[q] + 1, ta), b = Math.min(T[q + 1] - 1, tb); if (b - a < 1) continue;
        for (let t = Math.ceil(a / 1.1) * 1.1; t <= b; t += 1.1) { const x = ox + dx * t, z = oz + dz * t, hsh = h2(Math.round(x * 3), Math.round(z * 3)), leer = hsh < .17 || ((Math.round(t / 1.1) % 12) + 12) % 12 === 0;   // leere Plätze und Querwege: nur Kies
          const r = nearRoad(x, z, 9, 4, true); if (r && r.d < r.rd.w / 2 + .6) continue; const hs = RR && objHaus(RR, x, z, 1.2); if (hs && (hs.dach || hs.d < 1.2)) continue;   // nicht in und an Häusern (src/objekte.js)
          M.push(x, z, leer ? -1 : h2(Math.round(x * 5) + 7, Math.round(z * 5)), Math.atan2(ux, uz)); if (M.length > 16000) break; } } } }   // Grab quer zur Reihe, Stein hinten
  c.ms = []; if (!M.length || !KUH.Grab) return; const T = new Map();
  for (let i = 0; i < M.length; i += 4) { const h = M[i + 2], a = h < 0 ? 'leer' : FZG_ART.find(q => h <= q[1])[0]; let l = T.get(a); if (!l) T.set(a, l = []); l.push(i); }
  const mm = new THREE.Matrix4(), col = new THREE.Color();
  for (const [art, L] of T) { const g = fzgGeo(art, c.nah); if (!g) continue; const im = new THREE.InstancedMesh(g, fzgMat, L.length);
    L.forEach((i, n) => { const x = M[i], z = M[i + 1], h1 = h2(Math.round(x * 11), Math.round(z * 11)), h3 = h2(Math.round(x * 13) + 3, Math.round(z * 13)), w = M[i + 3] + (art === 'leer' ? 0 : (h1 - .5) * .05), s = Math.sin(w), co = Math.cos(w), hq = (d, e) => H(x + co * d + s * e, z - s * d + co * e);
      mm.set(co, 0, s, x - x0, hq(.5, 0) - hq(-.5, 0), .9 + h3 * .22, (hq(0, .9) - hq(0, -.9)) / 1.8, H(x, z), -s, 0, co, z - z0, 0, 0, 0, 1); im.setMatrixAt(n, mm);                 // dem Hang nach geschert, der Stein bleibt senkrecht
      im.setColorAt(n, col.copy(FZG_STEIN[h1 * FZG_STEIN.length | 0]).multiplyScalar(.9 + h3 * .2)); });
    im.position.set(x0, 0, z0); im.receiveShadow = true; im.castShadow = !coarse && c.nah && art !== 'leer'; scene.add(im); c.ms.push(im); } }
function fzgFrei(c) { if (c.ms) for (const m of c.ms) { scene.remove(m); m.dispose(); } c.ms = null; FZG.F.delete(c.k); }
function fzgUpd(px, pz) { const abst = (cx, cz) => Math.hypot(Math.max(cx * FZG_F - px, 0, px - (cx + 1) * FZG_F), Math.max(cz * FZG_F - pz, 0, pz - (cz + 1) * FZG_F));   // Abstand zum Feldrand
  let um = 0; for (const c of [...FZG.F.values()]) { const d = abst(Math.floor(c.x / FZG_F), Math.floor(c.z / FZG_F)); if (d > FZG_SICHT + 30) fzgFrei(c); else if (um < 2 && (c.nah ? d > FZG_NAH + 6 : d < FZG_NAH)) { fzgFrei(c); um++; } }   // Stufe wechseln: Feld neu bauen
  let neu = 0; const c0 = Math.floor((px - FZG_SICHT) / FZG_F), c1 = Math.floor((px + FZG_SICHT) / FZG_F), d0 = Math.floor((pz - FZG_SICHT) / FZG_F), d1 = Math.floor((pz + FZG_SICHT) / FZG_F);
  for (let cx = c0; cx <= c1 && neu < 4; cx++) for (let cz = d0; cz <= d1 && neu < 4; cz++) { const k = FZ_FK(cx, cz), polys = FZG.Z.get(k); if (!polys || FZG.F.has(k)) continue;
    const x = (cx + .5) * FZG_F, z = (cz + .5) * FZG_F; if (abst(cx, cz) > FZG_SICHT) continue;
    const R = regions.get(RK(Math.floor(x / REG), Math.floor(z / REG))); if (!R || R.state !== 'ready') continue;
    const c = { k, x, z, x0: cx * FZG_F, z0: cz * FZG_F, polys, nah: abst(cx, cz) < FZG_NAH + 3, ms: null }; FZG.F.set(k, c); fzgZelle(c); neu++; } }
let _fzT = 0;
function updFreizeit(px, pz) { const now = performance.now(); if (now - _fzT < 380) return; _fzT = now; fzgUpd(px, pz);
  const ix = Math.floor(px / REG), iz = Math.floor(pz / REG);
  for (let a = ix - 1; a <= ix + 1; a++) for (let b = iz - 1; b <= iz + 1; b++) { const k = a + '_' + b; if (FZ.R.has(k)) continue;
    const dx = Math.max(a * REG - px, 0, px - (a + 1) * REG), dz = Math.max(b * REG - pz, 0, pz - (b + 1) * REG); if (Math.hypot(dx, dz) > FZ_SICHT + 300) continue;
    const R = regions.get(RK(a, b)); if (!R || R.state !== 'ready') continue;
    FZ.R.set(k, 'laden'); (typeof fetch === 'function' ? fetch('freizeit/' + k + '.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => fzRegion(a, b, d)); }
  const abst = (cx, cz) => Math.hypot(Math.max(cx * FZ_F - px, 0, px - (cx + 1) * FZ_F), Math.max(cz * FZ_F - pz, 0, pz - (cz + 1) * FZ_F));
  for (const c of [...FZ.F.values()]) if (abst(c.cx, c.cz) > FZ_SICHT + 60) fzFrei(c);
  const L = [], c0 = Math.floor((px - FZ_SICHT) / FZ_F), c1 = Math.floor((px + FZ_SICHT) / FZ_F), d0 = Math.floor((pz - FZ_SICHT) / FZ_F), d1 = Math.floor((pz + FZ_SICHT) / FZ_F);
  for (let cx = c0; cx <= c1; cx++) for (let cz = d0; cz <= d1; cz++) { const k = FZ_FK(cx, cz); if (FZ.F.has(k) || !FZ.Z.has(k)) continue; const d = abst(cx, cz); if (d <= FZ_SICHT) L.push([d, cx, cz, k]); }
  L.sort((p, q) => p[0] - q[0]); const t0 = performance.now(); let neu = 0;
  for (const [, cx, cz, k] of L) { if (neu >= 2 || neu && performance.now() - t0 > 20) break;
    const x = (cx + .5) * FZ_F, z = (cz + .5) * FZ_F, R = regions.get(RK(Math.floor(x / REG), Math.floor(z / REG))); if (!R || R.state !== 'ready') continue;
    const c = { k, cx, cz, x0: cx * FZ_F, z0: cz * FZ_F, e: FZ.Z.get(k), ms: null }; FZ.F.set(k, c); fzZelle(c); neu++; } }
