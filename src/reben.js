/* ============================================================ Rebberge (reben/{ix}_{iz}.json, erzeugt von pipeline/reben.py aus OpenStreetMap, ODbL)
   Rebzeilen in den Rebflächen: Abstand 1,9 m, Richtung hangabwärts (im flachen Gelände entlang der längsten Kante), Laubwand 1,25 m hoch und 0,5 m breit
   in Stücken von 4 m dem Gelände folgend; nicht auf Strassen und Wegen. Masse genähert. Nur nahe der Figur, weiter weg zeigt das Luftbild die Reben.
   Keine Kollision: zwischen den Zeilen kann man gehen. */
const REB_SICHT = coarse ? 140 : 220, REB_F = 100, REB_ZEILE = 1.9, REB_STUECK = 4;
const REB = { R: new Map(), S: new Set(), Z: new Map(), F: new Map() };
const rebGeo = (() => { const g = new THREE.BufferGeometry(), P = [], N = [], U = [];          // Laubwand ohne Boden und Stirnseiten (die Stücke liegen lückenlos aneinander): Oberseite und zwei Längsseiten
  const q = (a, b, c, d, n) => { for (const [p, uv] of [[a, [0, 0]], [b, [1, 0]], [c, [1, 1]], [a, [0, 0]], [c, [1, 1]], [d, [0, 1]]]) { P.push(...p); N.push(...n); U.push(...uv); } };
  q([-.5, .5, -.5], [-.5, .5, .5], [.5, .5, .5], [.5, .5, -.5], [0, 1, 0]); q([.5, -.5, -.5], [.5, .5, -.5], [.5, .5, .5], [.5, -.5, .5], [1, 0, 0]); q([-.5, -.5, .5], [-.5, .5, .5], [-.5, .5, -.5], [-.5, -.5, -.5], [-1, 0, 0]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g; })();
const rebMat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: umgBlattTex, side: THREE.DoubleSide });
const REB_GRUEN = ['#5b7f35', '#4f7330', '#668a3c', '#577a33'].map(c => new THREE.Color(c));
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
function rebRichtung(p) { if (p.dir) return p.dir;                     // hangabwärts aus dem Spielgelände; flach: längste Kante des Umrisses
  const cx = (p.xa + p.xb) / 2, cz = (p.za + p.zb) / 2, gx = (H(cx + 8, cz) - H(cx - 8, cz)) / 16, gz = (H(cx, cz + 8) - H(cx, cz - 8)) / 16, s = Math.hypot(gx, gz);
  if (s > .06) return p.dir = [gx / s, gz / s];
  const A = p.rings[0]; let best = 0, d = [1, 0];
  for (let i = 0; i < A.length; i += 2) { const j = (i + 2) % A.length, dx = A[j] - A[i], dz = A[j + 1] - A[i + 1], l = Math.hypot(dx, dz); if (l > best) { best = l; d = [dx / l, dz / l]; } }
  return p.dir = d; }
function rebZelle(c) { const M = [], C = [], x0 = c.x0, z0 = c.z0, x1 = x0 + REB_F, z1 = z0 + REB_F;
  for (const p of c.polys) { const [dx, dz] = rebRichtung(p), ux = -dz, uz = dx, cs = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    let s0 = Infinity, s1 = -Infinity; for (const [x, z] of cs) { const s = x * ux + z * uz; s0 = Math.min(s0, s); s1 = Math.max(s1, s); }
    for (let k = Math.ceil(s0 / REB_ZEILE); k * REB_ZEILE <= s1; k++) { const s = k * REB_ZEILE, ox = ux * s, oz = uz * s;   // Zeile: Punkte ox + dx*t, oz + dz*t
      const T = []; for (const R of p.rings) for (let i = 0; i < R.length; i += 2) { const j = (i + 2) % R.length, ax = R[i], az = R[i + 1], bx = R[j], bz = R[j + 1];
        const sa = ax * ux + az * uz - s, sb = bx * ux + bz * uz - s; if ((sa > 0) === (sb > 0)) continue; const f = sa / (sa - sb), px = ax + (bx - ax) * f, pz = az + (bz - az) * f; T.push(px * dx + pz * dz); }
      if (T.length < 2) continue; T.sort((a, b) => a - b);
      let ta = -Infinity, tb = Infinity; for (const [lo, hi, o, dd] of [[x0, x1, ox, dx], [z0, z1, oz, dz]]) { if (Math.abs(dd) < 1e-9) { if (o < lo || o > hi) { ta = 1; tb = 0; } continue; } let q0 = (lo - o) / dd, q1 = (hi - o) / dd; if (q0 > q1) [q0, q1] = [q1, q0]; ta = Math.max(ta, q0); tb = Math.min(tb, q1); }   // Zeile auf das Feld beschneiden
      for (let q = 0; q + 1 < T.length; q += 2) { const a = Math.max(T[q], ta), b = Math.min(T[q + 1], tb); if (b - a < 1) continue;
        for (let t = Math.ceil(a / REB_STUECK) * REB_STUECK; t + REB_STUECK <= b + .01; t += REB_STUECK) { const tm = t + REB_STUECK / 2, x = ox + dx * tm, z = oz + dz * tm;
          const r = nearRoad(x, z, 9, 6, true); if (r && r.d < r.rd.w / 2 + .6) continue;                                   // nicht auf Strassen und Wegen
          M.push(x, z, Math.atan2(dx, dz), H(x, z)); C.push(REB_GRUEN[(Math.round(x) * 7 + Math.round(z) * 3 & 255) % REB_GRUEN.length]); } } } }
  if (!M.length) { c.ms = []; return; }
  const n = M.length / 4, im = new THREE.InstancedMesh(rebGeo, rebMat, n);
  for (let i = 0; i < n; i++) { im.setMatrixAt(i, TM(M[i * 4] - x0, M[i * 4 + 3] + .58, M[i * 4 + 1] - z0, .5, 1.25, REB_STUECK, 0, M[i * 4 + 2], 0)); im.setColorAt(i, C[i]); }
  im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.position.set(x0, 0, z0); im.receiveShadow = true; scene.add(im); c.ms = [im]; }
function rebFrei(c) { if (c.ms) for (const m of c.ms) { scene.remove(m); m.dispose(); } c.ms = null; REB.F.delete(c.k); }
let _rebT = 0;
function updReben(px, pz) { const now = performance.now(); if (now - _rebT < 400) return; _rebT = now;
  const ix = Math.floor(px / REG), iz = Math.floor(pz / REG);
  for (let a = ix - 1; a <= ix + 1; a++) for (let b = iz - 1; b <= iz + 1; b++) { const k = a + '_' + b; if (REB.R.has(k)) continue;
    const dx = Math.max(a * REG - px, 0, px - (a + 1) * REG), dz = Math.max(b * REG - pz, 0, pz - (b + 1) * REG); if (Math.hypot(dx, dz) > REB_SICHT + 300) continue;
    const R = regions.get(RK(a, b)); if (!R || R.state !== 'ready') continue;
    REB.R.set(k, 'laden'); (typeof fetch === 'function' ? fetch('reben/' + k + '.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => rebRegion(a, b, d)); }
  for (const c of [...REB.F.values()]) if (Math.hypot(c.x - px, c.z - pz) > REB_SICHT + 120) rebFrei(c);
  let neu = 0; const c0 = Math.floor((px - REB_SICHT) / REB_F), c1 = Math.floor((px + REB_SICHT) / REB_F), d0 = Math.floor((pz - REB_SICHT) / REB_F), d1 = Math.floor((pz + REB_SICHT) / REB_F);
  for (let cx = c0; cx <= c1 && neu < 3; cx++) for (let cz = d0; cz <= d1 && neu < 3; cz++) { const k = REB_FK(cx, cz), polys = REB.Z.get(k); if (!polys || REB.F.has(k)) continue;
    const x = (cx + .5) * REB_F, z = (cz + .5) * REB_F; if (Math.hypot(x - px, z - pz) > REB_SICHT) continue;
    const R = regions.get(RK(Math.floor(x / REG), Math.floor(z / REG))); if (!R || R.state !== 'ready') continue;
    const c = { k, x, z, x0: cx * REB_F, z0: cz * REB_F, polys, ms: null }; REB.F.set(k, c); rebZelle(c); neu++; } }
