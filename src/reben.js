/* ============================================================ Rebberge (reben/{ix}_{iz}.json, erzeugt von pipeline/reben.py aus OpenStreetMap, ODbL)
   Rebzeilen in den Rebflächen: Abstand 1,9 m, Richtung hangabwärts (im flachen Gelände entlang der längsten Kante), in Stücken bis 4 m, die dem Gelände folgen (geschert, darum ohne
   Treppen) und genau am Rand der Fläche bzw. der Strasse enden. Drahtrahmen wie üblich: Stamm frei bis 0,65 m, Laubwand bis rund 1,95 m mit einzelnen Trieben darüber (Blattbild mit
   Kontur, rebTex), Stock alle 1 m, Pfahl alle 4 m, am Zeilenende ein schräger Endpfahl. Stämme, Pfähle und Schatten nur nahe der Figur. Masse genähert. Nur nahe der Figur, weiter weg
   zeigt das Luftbild die Reben. Keine Kollision: zwischen den Zeilen kann man gehen. */
const REB_SICHT = coarse ? 140 : 220, REB_NAH = coarse ? 20 : 70, REB_F = coarse ? 50 : 100, REB_NEU = coarse ? 8 : 3, REB_ZEILE = 1.9, REB_STUECK = 4;
const REB = { R: new Map(), S: new Set(), Z: new Map(), F: new Map() };
const REB_U = .5, REB_O = 2.15;                              // Blattbild von 0,5 bis 2,15 m über Boden
const rebTex = canvasTex(coarse ? 256 : 512, coarse ? 128 : 256, (g, w, h) => {   // Laubwand: 4 m breit, kachelbar; dunkler Grund (deckend 0,75 bis 1,8 m), darauf fünflappige Blätter, oben Triebe, unten ausgefranst
  const px = w / REB_STUECK, py = h / (REB_O - REB_U), Y = m => h - (m - REB_U) * py, rnd = (() => { let a = 7; return () => (a = a * 16807 % 2147483647) / 2147483647; })();
  g.clearRect(0, 0, w, h); g.fillStyle = '#1f2f14'; g.fillRect(0, Y(1.8), w, Y(.75) - Y(1.8));
  const blatt = (x, y, r, f) => { for (const o of [-w, 0, w]) { if (x + o < -r * 2 || x + o > w + r * 2) continue; g.save(); g.translate(x + o, y); g.scale(1, py / px); g.rotate((rnd2 - .5) * 2.4); g.fillStyle = f; g.beginPath();
    for (let k = 0; k <= 30; k++) { const a = k / 30 * Math.PI * 2, q = r * (.88 + .13 * Math.cos(a * 5) + .035 * Math.cos(a * 15)) * (Math.abs(a - Math.PI) < .3 ? .5 : 1); g.lineTo(Math.sin(a) * q, -Math.cos(a) * q); } g.fill(); g.restore(); } };
  let rnd2 = 0; const n = 1500;
  for (let i = 0; i < n; i++) { const t = i / n, x = rnd() * w, m = .66 + 1.28 * Math.pow(rnd(), .9) + (rnd() - .5) * .1, hell = 13 + 13 * t + 6 * rnd() + (m - 1.3) * 4; rnd2 = rnd();
    blatt(x, Y(m), px * (.062 + .03 * rnd()), `hsl(${80 + rnd() * 20},${30 + rnd() * 14}%,${hell}%)`); }
  for (let i = 0; i < 26; i++) { const x = rnd() * w, m = 1.9 + rnd() * .2, nx = x + (rnd() - .5) * px * .16; g.strokeStyle = '#5d6f36'; g.lineWidth = Math.max(1, px * .012); g.beginPath(); g.moveTo(x, Y(1.8)); g.lineTo(nx, Y(m)); g.stroke();   // Triebe über dem Draht
    for (let k = 0; k < 4; k++) { rnd2 = rnd(); blatt(x + (nx - x) * k / 3, Y(1.85 + (m - 1.85) * k / 3), px * (.05 - .008 * k), `hsl(${76 + rnd() * 12},38%,${27 + rnd() * 7}%)`); } } });
rebTex.wrapS = THREE.RepeatWrapping; rebTex.wrapT = THREE.ClampToEdgeWrapping; rebTex.anisotropy = coarse ? 2 : 8;
/* Einheitsstück: x quer (m), y Höhe über Boden (m), z längs von 0 bis 1 (die Instanz schert z ins Gelände). Laub: deckender Kern und drei Ebenen mit Blattkontur, Normalen nach oben geneigt */
const rebBau = (quads) => { const g = new THREE.BufferGeometry(), P = [], N = [], U = [], C = []; for (const [pts, n, uv, c] of quads) for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...pts[k]); N.push(...(n.length === 3 ? n : n[k])); U.push(...(uv ? uv[k] : [0, 0])); C.push(...(c || [1, 1, 1])); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; };
const rebLaub = (() => { const Q = [], v = m => (m - REB_U) / (REB_O - REB_U), dunkel = [.62, .62, .62], b = .17, ku = .78, ko = 1.76;
  const wand = (xu, xo, u, o, n, c, du) => Q.push([[[xu, u, 0], [xu, u, 1], [xo, o, 1], [xo, o, 0]], n, [[du, v(u)], [du + 1, v(u)], [du + 1, v(o)], [du, v(o)]], c]);
  wand(b, b * .8, ku, ko - .1, [.85, .5, 0], dunkel, .3); wand(-b, -b * .8, ku, ko - .1, [-.85, .5, 0], dunkel, .6);
for (const x of [1, -1]) Q.push([[[x * b * .8, ko - .1, 0], [x * b * .8, ko - .1, 1], [0, 1.93, 1], [0, 1.93, 0]], [x * .5, .86, 0], [[x * .2, v(1.45)], [x * .2 + 1, v(1.45)], [x * .2 + 1, v(1.76)], [x * .2, v(1.76)]], [.9, .9, .9]]);   // First
  wand(.27, .23, REB_U, REB_O - .02, [.8, .6, 0], null, 0); wand(-.27, -.23, REB_U, REB_O - .02, [-.8, .6, 0], null, .45); if (!coarse) wand(.02, -.02, REB_U, REB_O, [0, 1, 0], null, .75); return rebBau(Q); })();
const rebFern = (() => { const Q = [], v = m => (m - REB_U) / (REB_O - REB_U), c = [.86, .86, .86];                                                        // ab REB_NAH: geschlossene Laubwand ohne Blattkontur (sonst flimmert sie)
  for (const [x, o, d] of [[.24, .2, 0], [-.24, -.2, .45]]) Q.push([[[x, .64, 0], [x, .64, 1], [o, 1.74, 1], [o, 1.74, 0]], [Math.sign(x) * .8, .6, 0], [[d, v(.8)], [d + 1, v(.8)], [d + 1, v(1.76)], [d, v(1.76)]], c]);
  for (const x of [1, -1]) Q.push([[[x * .2, 1.74, 0], [x * .2, 1.74, 1], [0, 1.98, 1], [0, 1.98, 0]], [x * .5, .86, 0], [[x * .2, v(1.4)], [x * .2 + 1, v(1.4)], [x * .2 + 1, v(1.76)], [x * .2, v(1.76)]], [1, 1, 1]]); return rebBau(Q); })();
const rebStock = (() => { const Q = [], saeule = (x, z0, z1, h0, h1, r, rz, c, kx) => { for (const [ax, az, bx, bz, n] of [[-1, -1, -1, 1, [-1, 0, 0]], [-1, 1, 1, 1, [0, 0, 1]], [1, 1, 1, -1, [1, 0, 0]], [1, -1, -1, -1, [0, 0, -1]]])   // Stämme leicht krumm (kx), Pfahl gerade
    Q.push([[[x + ax * r, h0, z0 + az * rz], [x + bx * r, h0, z0 + bz * rz], [x + kx + bx * r, h1, z1 + bz * rz], [x + kx + ax * r, h1, z1 + az * rz]], n, null, c]); };
  for (let k = 0; k < 4; k++) saeule((k % 2 ? .02 : -.02), .1 + k * .25, .1 + k * .25 + (k % 3 - 1) * .008, -.1, .82, .028, .007, [.30, .23, .17], (k % 2 ? -.03 : .04));
  saeule(0, .975, .975, -.1, 2.0, .026, .0065, [.58, .56, .53], 0); return rebBau(Q); })();
const rebEndGeo = new THREE.BoxGeometry(.08, 2.3, .08).translate(0, 1.0, 0);
const rebMat = new THREE.MeshLambertMaterial({ map: rebTex, vertexColors: true, alphaTest: .5, side: THREE.DoubleSide }), rebStockMat = new THREE.MeshLambertMaterial({ vertexColors: true }), rebEndMat = new THREE.MeshLambertMaterial({ color: '#8d8478' });
rebMat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); };   // Blätter von beiden Seiten gleich beleuchtet
const REB_FK = (cx, cz) => cx + ',' + cz;
function rebRegion(ix, iz, d) { REB.R.set(ix + '_' + iz, true); if (!d || !d.r) return;
  const x0 = ix * REG, z0 = iz * REG, neu = new Set();
  for (const e of d.r) { const o = e[0]; if (o.length < 6) continue;
    const sig = o.length + ',' + Math.round(x0 * 10 + o[0]) + ',' + Math.round(z0 * 10 + o[1]); if (REB.S.has(sig)) continue; REB.S.add(sig);   // Flächen über eine Regionsgrenze stehen in beiden Dateien
    const rings = e.map(R => { const A = new Float64Array(R.length); for (let i = 0; i < R.length; i += 2) { A[i] = x0 + R[i] / 10; A[i + 1] = z0 + R[i + 1] / 10; } return A; });
    let xa = 1e9, za = 1e9, xb = -1e9, zb = -1e9; const A = rings[0]; for (let i = 0; i < A.length; i += 2) { xa = Math.min(xa, A[i]); xb = Math.max(xb, A[i]); za = Math.min(za, A[i + 1]); zb = Math.max(zb, A[i + 1]); }
    const p = { rings, xa, za, xb, zb, dir: null };
    for (let cx = Math.floor(xa / REB_F); cx <= Math.floor(xb / REB_F); cx++) for (let cz = Math.floor(za / REB_F); cz <= Math.floor(zb / REB_F); cz++) { const k = REB_FK(cx, cz); let a = REB.Z.get(k); if (!a) REB.Z.set(k, a = []); a.push(p); neu.add(k); } }
  for (const k of neu) { const c = REB.F.get(k); if (c) rebFrei(c); } }
function rebDrin(R, x, z) { let d = false; for (let i = 0, j = R.length - 2; i < R.length; j = i, i += 2) if ((R[i + 1] > z) !== (R[j + 1] > z) && x < (R[j] - R[i]) * (z - R[i + 1]) / (R[j + 1] - R[i + 1]) + R[i]) d = !d; return d; }
function rebRichtung(p) { if (p.dir) return p.dir;                     // hangabwärts aus dem Spielgelände, gemittelt über die Fläche; flach: längste Kante des Umrisses
  let gx = 0, gz = 0, n = 0; for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) { const x = p.xa + (p.xb - p.xa) * (i + .5) / 6, z = p.za + (p.zb - p.za) * (k + .5) / 6; if (!rebDrin(p.rings[0], x, z)) continue;
    gx += (H(x + 8, z) - H(x - 8, z)) / 16; gz += (H(x, z + 8) - H(x, z - 8)) / 16; n++; }
  if (!n) { const x = (p.xa + p.xb) / 2, z = (p.za + p.zb) / 2; gx = (H(x + 8, z) - H(x - 8, z)) / 16; gz = (H(x, z + 8) - H(x, z - 8)) / 16; n = 1; }
  gx /= n; gz /= n; const s = Math.hypot(gx, gz); if (s > .06) return p.dir = [gx / s, gz / s];
  const A = p.rings[0]; let best = 0, d = [1, 0];
  for (let i = 0; i < A.length; i += 2) { const j = (i + 2) % A.length, dx = A[j] - A[i], dz = A[j + 1] - A[i + 1], l = Math.hypot(dx, dz); if (l > best) { best = l; d = [dx / l, dz / l]; } }
  return p.dir = d; }
function rebFreieStuecke(ox, oz, dx, dz, a, b) {             // Teile von [a, b], die nicht auf Strassen und Wegen liegen: [von, bis, Wegrand am Anfang?, Wegrand am Ende?]
  const L = []; let von = a, rand = false; const zu = (bis, r) => { if (bis - von > 1.2) L.push([von, bis, rand, r]); };
  for (let t = a; t < b; t += REB_STUECK) { const te = Math.min(b, t + REB_STUECK), tm = (t + te) / 2, r = nearRoad(ox + dx * tm, oz + dz * tm, 9, 6, true); if (!r || r.d > r.rd.w / 2 + .6 + (te - t) / 2) continue;
    for (let q = t; q < te; q += .4) { const x = ox + dx * q, z = oz + dz * q, w = nearRoad(x, z, 9, 6, true), auf = w && w.d < w.rd.w / 2 + .6; if (auf) { if (von !== null) { zu(q, true); von = null; } } else if (von === null) { von = q; rand = true; } } }
  if (von !== null) zu(b, false); return L; }
function rebZelle(c) { const M = [], E = [], x0 = c.x0, z0 = c.z0, x1 = x0 + REB_F, z1 = z0 + REB_F;
  for (const p of c.polys) { const [dx, dz] = rebRichtung(p), ux = -dz, uz = dx, cs = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    let s0 = Infinity, s1 = -Infinity; for (const [x, z] of cs) { const s = x * ux + z * uz; s0 = Math.min(s0, s); s1 = Math.max(s1, s); }
    for (let k = Math.ceil(s0 / REB_ZEILE); k * REB_ZEILE <= s1; k++) { const s = k * REB_ZEILE, ox = ux * s, oz = uz * s;   // Zeile: Punkte ox + dx*t, oz + dz*t
      const T = []; for (const R of p.rings) for (let i = 0; i < R.length; i += 2) { const j = (i + 2) % R.length, ax = R[i], az = R[i + 1], bx = R[j], bz = R[j + 1];
        const sa = ax * ux + az * uz - s, sb = bx * ux + bz * uz - s; if ((sa > 0) === (sb > 0)) continue; const f = sa / (sa - sb), px = ax + (bx - ax) * f, pz = az + (bz - az) * f; T.push(px * dx + pz * dz); }
      if (T.length < 2) continue; T.sort((a, b) => a - b);
      let ta = -Infinity, tb = Infinity; for (const [lo, hi, o, dd] of [[x0, x1, ox, dx], [z0, z1, oz, dz]]) { if (Math.abs(dd) < 1e-9) { if (o < lo || o > hi) { ta = 1; tb = 0; } continue; } let q0 = (lo - o) / dd, q1 = (hi - o) / dd; if (q0 > q1) [q0, q1] = [q1, q0]; ta = Math.max(ta, q0); tb = Math.min(tb, q1); }   // Zeile auf das Feld beschneiden
      for (let q = 0; q + 1 < T.length; q += 2) { const a = Math.max(T[q], ta), b = Math.min(T[q + 1], tb); if (b - a < .3) continue;
        for (const [fa, fb, ra, rb] of rebFreieStuecke(ox, oz, dx, dz, a, b)) { const n = Math.max(1, Math.round((fb - fa) / REB_STUECK)), l = (fb - fa) / n; let hp = H(ox + dx * fa, oz + dz * fa);
          if (ra || fa === T[q]) E.push(ox + dx * fa, hp, oz + dz * fa, -1, dx, dz);                                                  // Endpfähle nur an echten Zeilenenden, nicht am Feldrand
          for (let i = 0; i < n; i++) { const t = fa + i * l, x = ox + dx * t, z = oz + dz * t, hq = H(x + dx * l, z + dz * l), xm = x + dx * l / 2, zm = z + dz * l / 2;
            M.push(x, hp, z, dx * l, hq - hp, dz * l, -ux, -uz, .93 + .09 * Math.sin(xm * .051 + 1.7 * Math.sin(zm * .037)) + .03 * Math.sin(k * 2.4)); hp = hq; }
          if (rb || fb === T[q + 1]) E.push(ox + dx * fb, hp, oz + dz * fb, 1, dx, dz); } } } }
  if (!M.length) { c.ms = []; return; }
  const n = M.length / 9, im = new THREE.InstancedMesh(rebFern, rebMat, n), st = new THREE.InstancedMesh(rebStock, rebStockMat, n), en = new THREE.InstancedMesh(rebEndGeo, rebEndMat, Math.max(1, E.length / 6)), m = new THREE.Matrix4(), f = new THREE.Color();
  for (let i = 0; i < n; i++) { const o = i * 9, h = .96 + .08 * ((i * 7919) % 97) / 97; m.set(M[o + 6], 0, M[o + 3], M[o] - x0, 0, h, M[o + 4], M[o + 1], M[o + 7], 0, M[o + 5], M[o + 2] - z0, 0, 0, 0, 1); im.setMatrixAt(i, m); st.setMatrixAt(i, m); const w = M[o + 8]; im.setColorAt(i, f.setRGB(w * 1.02, w, w * .94)); }
  en.count = E.length / 6;
  for (let i = 0; i < E.length; i += 6) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(.3 * E[i + 3], Math.atan2(E[i + 4], E[i + 5]), 0, 'YXZ')); m.compose(new THREE.Vector3(E[i] - x0, E[i + 1], E[i + 2] - z0), q, new THREE.Vector3(1, 1, 1)); en.setMatrixAt(i / 6, m); }   // oben nach aussen geneigt
  for (const q of [im, st, en]) { q.position.set(x0, 0, z0); q.receiveShadow = true; scene.add(q); } st.visible = en.visible = false; c.ms = [im, st, en]; }
function rebNah(c, px, pz) { if (!c.ms || !c.ms.length) return; const nah = Math.hypot(Math.max(c.x0 - px, 0, px - c.x0 - REB_F), Math.max(c.z0 - pz, 0, pz - c.z0 - REB_F)) < REB_NAH; c.ms[0].geometry = nah ? rebLaub : rebFern; c.ms[1].visible = c.ms[2].visible = nah; c.ms[0].castShadow = nah && !coarse; }
function rebFrei(c) { if (c.ms) for (const m of c.ms) { scene.remove(m); m.dispose(); } c.ms = null; REB.F.delete(c.k); }
let _rebT = 0;
function updReben(px, pz) { const now = performance.now(); if (now - _rebT < 400) return; _rebT = now;
  const ix = Math.floor(px / REG), iz = Math.floor(pz / REG);
  for (let a = ix - 1; a <= ix + 1; a++) for (let b = iz - 1; b <= iz + 1; b++) { const k = a + '_' + b; if (REB.R.has(k)) continue;
    const dx = Math.max(a * REG - px, 0, px - (a + 1) * REG), dz = Math.max(b * REG - pz, 0, pz - (b + 1) * REG); if (Math.hypot(dx, dz) > REB_SICHT + 300) continue;
    const R = regions.get(RK(a, b)); if (!R || R.state !== 'ready') continue;
    REB.R.set(k, 'laden'); (typeof fetch === 'function' ? fetch('reben/' + k + '.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => rebRegion(a, b, d)); }
  for (const c of [...REB.F.values()]) if (Math.hypot(c.x - px, c.z - pz) > REB_SICHT + 120) rebFrei(c); else rebNah(c, px, pz);
  let neu = 0; const c0 = Math.floor((px - REB_SICHT) / REB_F), c1 = Math.floor((px + REB_SICHT) / REB_F), d0 = Math.floor((pz - REB_SICHT) / REB_F), d1 = Math.floor((pz + REB_SICHT) / REB_F);
  for (let cx = c0; cx <= c1 && neu < REB_NEU; cx++) for (let cz = d0; cz <= d1 && neu < REB_NEU; cz++) { const k = REB_FK(cx, cz), polys = REB.Z.get(k); if (!polys || REB.F.has(k)) continue;
    const x = (cx + .5) * REB_F, z = (cz + .5) * REB_F; if (Math.hypot(x - px, z - pz) > REB_SICHT) continue;
    const R = regions.get(RK(Math.floor(x / REG), Math.floor(z / REG))); if (!R || R.state !== 'ready') continue;
    const c = { k, x, z, x0: cx * REB_F, z0: cz * REB_F, polys, ms: null }; REB.F.set(k, c); rebZelle(c); neu++; } }
