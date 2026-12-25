/* ============================================================ Schwimmer in grossen Becken (genähert, nicht nach Daten)
   In Schwimmbecken ab 250 m² (src/freizeit.js, OSM leisure=swimming_pool; so gross sind meist öffentliche Bäder) schwimmen von 9 bis 19 Uhr Menschen,
   etwa einer je 35 m² (fester Zufall je Becken 40 bis 100 %), höchstens 12 je Becken und 24 insgesamt (Handy 10, Sparbetrieb 8), nur bis 120 m von der Figur.
   In rechteckigen Becken (Fläche über 85 % des umschliessenden Rechtecks) schwimmen sie in Bahnen von 2,5 m hin und her (0,8 bis 1,3 m/s) und wenden 1 m vor dem Rand,
   sonst ziehen sie langsam kreuz und quer. Sichtbar sind Kopf, Schultern und Arme an der Wasseroberfläche, im Wechsel der Kraularme (2 Haltungen). */
const SW = { P: [], t: 0, nT: 0, M: null, B: new Map() }, SW_N = 24;
function swModell(arm) { const SB = swBlender(arm); if (SB) return SB; const K = zugBauer(), HAUT = '#e0b090';
  K.kiste(-.2, .2, -.08, .07, -.35, .05, HAUT); K.kiste(-.1, .1, -.02, .15, .08, .3, HAUT); K.kiste(-.105, .105, .12, .19, .07, .31, '#3a2a1e');                 // Schultern und Rücken, Kopf, Haar oder dunkle Badekappe
  const s = arm ? 1 : -1; K.kiste(s * .2 - .05, s * .2 + .05, -.04, .04, .05, .7, HAUT); K.kiste(-s * .2 - .05, -s * .2 + .05, -.12, -.02, -.75, -.3, HAUT);   // ein Arm vorn gestreckt, einer hinten unter Wasser
  return K.geo(); }
function swBlender(arm) {                              // Schwimmer aus der Blender-Figur (src/mensch.js): kraulend, waagrecht knapp unter der Wasserfläche, ein Arm vorn gestreckt, einer zieht unter Wasser
  return menschStatisch({ skin: 0xe0b090, hair: 0x3a2a1e, top: 0xe0b090, sleeve: 0xe0b090, oberarm: 0xe0b090, bottom: 0x1f2f5a, beine: 0xe0b090, shoes: 0xe0b090, collar: 0xe0b090 }, P => {
    const V = arm ? P.armR : P.armL, Z = arm ? P.armL : P.armR; P.hips.rotation.x = Math.PI / 2 - .12; V.rotation.x = -2.9; Z.rotation.x = -.45; P.legL.rotation.x = -.12; P.legR.rotation.x = .12;   // fast waagrecht (Beine etwas tiefer), Gesicht im Wasser
    P.g.updateMatrixWorld(true); const a = P.armL.getWorldPosition(new THREE.Vector3()), b = P.armR.getWorldPosition(new THREE.Vector3());
    return new THREE.Matrix4().makeTranslation(-(a.x + b.x) / 2, -(a.y + b.y) / 2 - .11, -(a.z + b.z) / 2 + .05); }, '_grob'); }   // Rücken gerade an der Wasserfläche
function swInit() { SW.M = [0, 1].map(a => { const m = new THREE.InstancedMesh(swModell(a), ZUG_MAT, SW_N); m.count = 0; m.frustumCulled = false; scene.add(m); return m; }); }
function swInnen(R, x, z) { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [xi, zi] = R[i], [xj, zj] = R[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; }
// Lage eines Beckens: Mitte, Längsachse, Länge, Breite und ob es rechteckig ist (aus der längsten Kante)
function swForm(b) { if (b.form) return b.form; const R = b.R; let best = 0, ux = 1, uz = 0;
  for (let i = 0; i < R.length; i++) { const [ax, az] = R[i], [bx, bz] = R[(i + 1) % R.length], l = Math.hypot(bx - ax, bz - az); if (l > best) { best = l; ux = (bx - ax) / l; uz = (bz - az) / l; } }
  let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const [x, z] of R) { const a = x * ux + z * uz, c = -x * uz + z * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, c); b1 = Math.max(b1, c); }
  const L = a1 - a0, W = b1 - b0, am = (a0 + a1) / 2, bm = (b0 + b1) / 2; return b.form = { ux, uz, L, W, cx: am * ux - bm * uz, cz: am * uz + bm * ux, recht: b.ar > .85 * L * W }; }
const _swM = new THREE.Matrix4(), _swQ = new THREE.Quaternion(), _swP = new THREE.Vector3(), _swS = new THREE.Vector3(1, 1, 1), _swY = new THREE.Vector3(0, 1, 0);
function updSchwimmer(dt, px, pz) { if (!started) return; if (!SW.M) swInit(); SW.t += dt; const tag = state.time >= 9 && state.time <= 19, max = SPAR ? 8 : coarse ? 10 : SW_N;
  if (SW.t > SW.nT) { SW.nT = SW.t + 1.5; const B = [];                                                                                                                // Becken in der Nähe, Schwimmer verteilen
    if (tag) for (const L of FZ.BK.values()) for (const b of L) { const f = swForm(b), d = Math.hypot(f.cx - px, f.cz - pz); if (d < 120) B.push([d, b]); } B.sort((a, b) => a[0] - b[0]);
    const soll = new Map(); let n = 0; for (const [, b] of B) { const f = b.form, k = Math.min(12, Math.round(b.ar / 35 * (.4 + .6 * h2(Math.round(f.cx), Math.round(f.cz))))); const m = Math.min(k, max - n); if (m > 0) { soll.set(b, m); n += m; } }
    SW.P = SW.P.filter(s => (soll.get(s.b) || 0) > 0); for (const [b, m] of soll) { const da = SW.P.filter(s => s.b === b); da.slice(m).forEach(s => s.weg = true); SW.P = SW.P.filter(s => !s.weg);
      const f = b.form, bahnen = Math.max(1, Math.floor(f.W / 2.5));
      for (let i = da.length; i < m; i++) { const r = Math.random, bahn = (SW.P.filter(s => s.b === b).length) % bahnen;
        const s = { b, bahn, a: r() * (f.L - 2) - (f.L / 2 - 1), q: f.recht ? (bahn + .5) * f.W / bahnen - f.W / 2 : (r() - .5) * f.W * .7, dir: r() < .5 ? 1 : -1, v: .8 + r() * .5, ph: r() * 6, w: r() * TAU };
        if (!f.recht) { s.v = .3 + r() * .2; } SW.P.push(s); } } }
  const n = [0, 0];
  for (const s of SW.P) { const b = s.b, f = b.form; let x, z, a;
    if (f.recht) { s.a += s.dir * s.v * dt; const lim = f.L / 2 - 1; if (s.a > lim) { s.a = lim; s.dir = -1; } else if (s.a < -lim) { s.a = -lim; s.dir = 1; }                    // Bahn hin und her
      x = f.cx + f.ux * s.a - f.uz * s.q; z = f.cz + f.uz * s.a + f.ux * s.q; a = Math.atan2(f.ux * s.dir, f.uz * s.dir); }
    else { s.w += (Math.random() - .5) * dt * .8; const nx = f.cx + f.ux * s.a - f.uz * s.q + Math.sin(s.w) * s.v * dt, nz = f.cz + f.uz * s.a + f.ux * s.q + Math.cos(s.w) * s.v * dt;   // kreuz und quer
      if (swInnen(b.R, nx + Math.sin(s.w) * 1.2, nz + Math.cos(s.w) * 1.2)) { const dx = nx - f.cx, dz = nz - f.cz; s.a = dx * f.ux + dz * f.uz; s.q = -dx * f.uz + dz * f.ux; } else s.w += Math.PI * .6;
      x = f.cx + f.ux * s.a - f.uz * s.q; z = f.cz + f.uz * s.a + f.ux * s.q; a = s.w; }
    s.ph += dt * (f.recht ? 1.6 : .8); const pose = Math.floor(s.ph) % 2, m = SW.M[pose]; if (n[pose] >= SW_N) continue;
    _swQ.setFromAxisAngle(_swY, a); _swP.set(x, b.y + Math.sin(s.ph * 3) * .02, z); _swM.compose(_swP, _swQ, _swS); m.setMatrixAt(n[pose]++, _swM); }
  SW.M.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; }); }
