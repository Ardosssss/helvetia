/* ============================================================ Badegäste an Seen und Flüssen (genähert, nicht nach Daten)
   Strände, Strandbäder und Badeflächen aus OpenStreetMap (strand/strand.json, pipeline/strand.py). Von 10 bis 19 Uhr liegen und sitzen bis 200 m von der Figur (Handy 120 m)
   auf den Flächen an Land Badegäste auf Badetüchern, etwa einer je 40 m² (fester Zufall je Fläche 40 bis 100 %), höchstens 30 je Fläche; dazu schwimmen bis 25 m vor dem Ufer
   halb so viele im Wasser (höchstens 12 je Fläche). Insgesamt höchstens 60 an Land und 24 im Wasser (Handy 24 und 10, Sparbetrieb 16 und 6).
   Nicht auf Strassen, in Häusern oder am steilen Hang. Liegende und Sitzende in Badekleidung (dunkelblau oder rot), Tücher in wechselnden Farben, Schwimmer wie in src/schwimmer.js;
   je Art ein InstancedMesh (6 Draw-Calls). */
const BD = { F: null, laden: false, Z: new Map(), t: 0, nT: 0, M: null, A: [], S: [] }, BD_FK = 400;
const BD_TUCH = ['#d23a2a', '#2a5ad2', '#f0d020', '#2aa05a', '#f08a2a', '#e8e4dc', '#c03a8a'].map(c => new THREE.Color(c));
function bdLaden() { BD.laden = true; (typeof fetch === 'function' ? fetch('strand/strand.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => {
  BD.F = d && d.f ? d.f : []; for (const e of BD.F) { const n = e[1], P = []; let cx = 0, cz = 0; for (let i = 0; i < n; i++) { const x = e[2 + i * 2] / 10, z = e[3 + i * 2] / 10; P.push([x, z]); cx += x / n; cz += z / n; }
    let ar = 0; for (let i = 0; i < n; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % n]; ar += ax * bz - bx * az; } const f = { art: e[0], P, cx, cz, ar: Math.abs(ar) / 2, G: null }, k = Math.floor(cx / BD_FK) + ',' + Math.floor(cz / BD_FK);
    let l = BD.Z.get(k); if (!l) BD.Z.set(k, l = []); l.push(f); } }); }
function bdBlender() {                                 // Badegäste aus der Blender-Figur (src/mensch.js): blau Männer mit Badehose, rot Frauen im Badeanzug mit langen Haaren
  if (!MENSCH.V) return null; const HAUT = 0xe0b090, HAAR = 0x3a2a1e, wer = (c, frau) => ({ skin: HAUT, hair: HAAR, top: frau ? c : HAUT, sleeve: HAUT, oberarm: HAUT, bottom: c, beine: HAUT, shoes: HAUT, collar: HAUT, long: frau }),
    boden = (g, dz) => { g.computeBoundingBox(); const b = g.boundingBox; g.translate(0, -b.min.y + .014, dz === undefined ? 0 : -(b.min.z + b.max.z) / 2 + dz); return g; },
    liegen = st => boden(menschStatisch(st, P => { P.armL.rotation.z = .14; P.armR.rotation.z = -.14; return new THREE.Matrix4().makeRotationY(Math.PI).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)); }), -.08),   // auf dem Rücken, Kopf vorn
    sitzen = st => boden(menschStatisch(st, P => { P.hips.position.y = .17; P.hips.rotation.x = -.3; for (const [n, s] of [['L', 1], ['R', -1]]) { P['leg' + n].rotation.x = -Math.PI / 2 + .42; P['shin' + n].rotation.x = .25;   // Beine nach vorn, leicht angewinkelt
      P['arm' + n].rotation.x = .8; P['arm' + n].rotation.z = .2 * s; } return null; }));                                                                                          // Arme nach hinten gestützt
  return [liegen(wer(0x1f2f5a)), liegen(wer(0xc23030, true)), sitzen(wer(0x1f2f5a)), sitzen(wer(0xc23030, true))]; }
function bdModelle() { const HAUT = '#e0b090', HAAR = '#3a2a1e', mk = (fn) => { const K = zugBauer(); fn((x0, x1, y0, y1, z0, z1, c) => K.kiste(x0, x1, y0, y1, z0, z1, c)); return K.geo(); };
  const liegen = c => mk(B => { B(-.18, .18, .02, .2, -.05, .55, HAUT); B(-.19, .19, .02, .21, -.26, -.05, c); B(-.16, -.02, .02, .14, -1.0, -.26, HAUT); B(.02, .16, .02, .14, -1.0, -.26, HAUT);   // Rumpf, Badehose, Beine
    B(-.27, -.19, .02, .12, 0, .5, HAUT); B(.19, .27, .02, .12, 0, .5, HAUT); B(-.1, .1, .02, .22, .58, .8, HAUT); B(-.105, .105, .02, .14, .74, .83, HAAR); });   // Arme, Kopf, Haar
  const sitzen = c => mk(B => { B(-.18, .18, .28, .78, -.12, .1, HAUT); B(-.19, .19, .12, .3, -.14, .12, c); B(-.16, -.02, .04, .16, .1, .72, HAUT); B(.02, .16, .04, .16, .1, .72, HAUT);   // Rumpf, Badehose, Beine nach vorn
    B(-.27, -.2, .05, .6, -.3, -.2, HAUT); B(.2, .27, .05, .6, -.3, -.2, HAUT); B(-.1, .1, .8, 1.02, -.08, .12, HAUT); B(-.105, .105, .94, 1.05, -.1, .1, HAAR); });   // Arme nach hinten gestützt, Kopf
  const tuch = mk(B => B(-.42, .42, 0, .012, -1.05, .95, '#ffffff'));
  const BB = bdBlender(); return BB ? [...BB, tuch, swModell(0)] : [liegen('#1f2f5a'), liegen('#c23030'), sitzen('#1f2f5a'), sitzen('#c23030'), tuch, swModell(0)]; }
function bdInit() { BD.M = bdModelle().map((g, i) => { const m = new THREE.InstancedMesh(g, ZUG_MAT, i === 5 ? 24 : i === 4 ? 60 : 40); m.count = 0; m.visible = false; m.frustumCulled = false; if (i === 4) m.setColorAt(0, new THREE.Color()); scene.add(m); return m; }); }
function bdRandAb(P, x, z) { let d = 1e9; for (let i = 0; i < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return d; }
// Plätze einer Fläche: an Land (Tücher) und im Wasser (Schwimmer), fest je Fläche; null, solange die Region fehlt
function bdPlaetze(f) { const R = regions.get(RK(Math.floor(f.cx / REG), Math.floor(f.cz / REG))); if (!R || R.state !== 'ready') return null;
  const r = rng32(Math.round(f.cx * 7 + f.cz * 13)), q = .4 + .6 * r(), nl = Math.min(30, Math.round(f.ar / 40 * q)), nw = Math.min(12, Math.round(nl / 2) + (f.art === 3 ? 3 : 0)), L = [], W = [];
  let xa = 1e9, xb = -1e9, za = 1e9, zb = -1e9; for (const [x, z] of f.P) { xa = Math.min(xa, x); xb = Math.max(xb, x); za = Math.min(za, z); zb = Math.max(zb, z); }
  for (let k = 0; k < nl * 8 && L.length < nl; k++) { const x = xa + r() * (xb - xa), z = za + r() * (zb - za); if (!swInnen(f.P, x, z) || waterLevel(x, z) > -1e8) continue;
    const nr = nearRoad(x, z, 7, 6, true); if (nr && nr.d < nr.rd.w / 2 + 1) continue; if (objImHaus(R, x, z, .8) || L.some(p => Math.hypot(p.x - x, p.z - z) < 2.2)) continue;
    if (Math.abs(H(x + 1, z) - H(x - 1, z)) > .5 || Math.abs(H(x, z + 1) - H(x, z - 1)) > .5) continue;
    L.push({ x, z, y: H(x, z) + .01, a: r() * TAU, pose: r() < .65 ? 0 : 1, farbe: r() < .5 ? 0 : 1, tuch: BD_TUCH[r() * BD_TUCH.length | 0] }); }
  for (let k = 0; k < nw * 10 && W.length < nw; k++) { const x = xa - 25 + r() * (xb - xa + 50), z = za - 25 + r() * (zb - za + 50); if (waterLevel(x, z) <= -1e8) continue;
    if (!swInnen(f.P, x, z) && bdRandAb(f.P, x, z) > 25) continue; W.push({ x, z, x0: x, z0: z, a: r() * TAU, ph: r() * 6, v: .25 + r() * .25 }); }
  return { L, W }; }
const _bdM = new THREE.Matrix4(), _bdQ = new THREE.Quaternion(), _bdP = new THREE.Vector3(), _bdS = new THREE.Vector3(1, 1, 1), _bdY = new THREE.Vector3(0, 1, 0);
function updStrand(dt, px, pz) { if (!started) return; if (!BD.laden) bdLaden(); if (!BD.F) return; if (!BD.M) bdInit(); BD.t += dt; const t = state.time, tag = t >= 10 && t <= 19;
  if (BD.t > BD.nT) { BD.nT = BD.t + 2; const rad = coarse ? 120 : 200, F = []; let neu = 0;
    if (tag) for (let cx = Math.floor((px - rad) / BD_FK); cx <= Math.floor((px + rad) / BD_FK); cx++) for (let cz = Math.floor((pz - rad) / BD_FK); cz <= Math.floor((pz + rad) / BD_FK); cz++)
      for (const f of BD.Z.get(cx + ',' + cz) || []) { const d = Math.min(Math.hypot(f.cx - px, f.cz - pz), bdRandAb(f.P, px, pz)); if (d > rad) continue; if (!f.G) { if (neu >= 1) continue; f.G = bdPlaetze(f); neu++; } if (f.G) F.push([d, f]); }
    F.sort((a, b) => a[0] - b[0]); const maxL = SPAR ? 16 : coarse ? 24 : 60, maxW = SPAR ? 6 : coarse ? 10 : 24; BD.A = []; BD.S = [];
    for (const [, f] of F) { for (const p of f.G.L) if (BD.A.length < maxL) BD.A.push(p); for (const s of f.G.W) if (BD.S.length < maxW) BD.S.push(s); }
    const n = [0, 0, 0, 0, 0]; for (const p of BD.A) { const mi = p.pose * 2 + p.farbe, m = BD.M[mi]; _bdQ.setFromAxisAngle(_bdY, p.a); _bdP.set(p.x, p.y, p.z); _bdM.compose(_bdP, _bdQ, _bdS);
      m.setMatrixAt(n[mi]++, _bdM); const T = BD.M[4]; if (n[4] < 60) { _bdP.y += .005; _bdM.compose(_bdP, _bdQ, _bdS); T.setMatrixAt(n[4], _bdM); T.setColorAt(n[4]++, p.tuch); } }   // Person auf ihrem Tuch
    for (let i = 0; i < 5; i++) { const m = BD.M[i]; m.count = n[i]; m.visible = n[i] > 0; m.instanceMatrix.needsUpdate = true; } if (BD.M[4].instanceColor) BD.M[4].instanceColor.needsUpdate = true; }
  const W = BD.M[5]; let nw = 0;
  for (const s of BD.S) { s.a += (Math.random() - .5) * dt * .6; const nx = s.x + Math.sin(s.a) * s.v * dt, nz = s.z + Math.cos(s.a) * s.v * dt;                       // langsam kreuz und quer, im Wasser und nahe der Stelle
    if (waterLevel(nx, nz) > -1e8 && Math.hypot(nx - s.x0, nz - s.z0) < 18) { s.x = nx; s.z = nz; } else s.a += Math.PI * .7;
    s.ph += dt; _bdQ.setFromAxisAngle(_bdY, s.a); _bdP.set(s.x, wasserSicht(s.x, s.z) + Math.sin(s.ph * 2.5) * .02, s.z); _bdM.compose(_bdP, _bdQ, _bdS); W.setMatrixAt(nw++, _bdM); }
  W.count = nw; W.visible = nw > 0; W.instanceMatrix.needsUpdate = true; }
