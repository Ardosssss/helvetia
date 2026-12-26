/* ============================================================ Fahrende Seilbahnen
   Gondeln, Sessel und die zwei Kabinen der Pendelbahnen fahren auf den Seilen der Seilbahnen aus OpenStreetMap (src/leitung.js, leitung/*.json, gleiche Aufhängepunkte und gleicher Durchhang).
   Umlaufbahnen im Kreis: auf dem einen Seil von der ersten zur letzten Station, auf dem anderen zurück. Abstand der Fahrzeuge aus OSM (Förderleistung und Plätze,
   pipeline/leitungen.py), sonst genähert (Gondeln 45 m, Sessel 14 m); Grösse nach Platzzahl wie bisher. Tempo genähert: Gondelbahn 6 m/s, Sesselbahn ab 4 Plätzen 5 m/s (kuppelbar),
   sonst 2,3 m/s; Pendelbahn 8 m/s mit Anfahren und Bremsen und 60 s Halt in den Stationen, die zweite Kabine immer gegenüber.
   Betrieb 8.30 bis 17 Uhr, sonst stehen die Fahrzeuge still. Bis 1600 m von der Figur (Handy 900 m), höchstens 600 Fahrzeuge (Handy 250). 3 Draw-Calls. */
const SB = { M: null, n: 0, t: 0, nT: 0, L: [] }, SB_MAX = coarse ? 250 : 600, SB_FARBEN = ['#c8372d', '#e8e6e0', '#2f6fa8'].map(c => new THREE.Color(c)), SB_GRAU = new THREE.Color('#ffffff');
function sbBlender() {                                    // Gondel, Sessel und Pendelbahnkabine aus Blender (modelle/seilbahn.glb, pipeline/blender/seilbahn.py): Wand, Glas, Dach, Metall, Sitz
  const M = KUH.Seil; if (!M || !(M.gondel || M.gondel_grob)) return null; const F = ['#ffffff', '#2b3842', '#c9cbcc', '#6f777d', '#3b4248'], G = ['gondel', 'sessel', 'kabine'].map(n => tierGeo(M, n, F)); return G.every(Boolean) ? G : null; }
function sbModelle() { const B0 = sbBlender(); if (B0) return B0; const G = zugBauer(), S = zugBauer(), K = zugBauer(), W = '#ffffff', GL = '#2b3842', DA = '#c9cbcc', LI = '#6f777d', SI = '#3b4248';
  G.stab([0, 0, 0], [0, -1.95, 0], .04, LI); G.kiste(-.95, .95, -4.05, -3.1, -.95, .95, W); G.kiste(-.95, .95, -3.1, -2.2, -.95, .95, GL); G.kiste(-.97, .97, -2.2, -1.95, -.97, .97, DA);   // Gondel 1,9 × 2,1 × 1,9 m, 3 m unter dem Seil
  S.stab([0, 0, 0], [0, -2.35, 0], .035, LI); S.kiste(-.5, .5, -2.45, -2.35, -.3, .3, LI); S.kiste(-.5, .5, -2.35, -1.75, -.36, -.26, SI); S.kiste(-.5, .5, -1.85, -1.81, .28, .32, LI);   // Sessel: Sitz 1 m breit, Lehne, Bügel
  K.stab([0, 0, 0], [0, -2.3, 0], .08, LI); K.kiste(-1.6, 1.6, -5.9, -4.6, -2.75, 2.75, W); K.kiste(-1.6, 1.6, -4.6, -2.8, -2.75, 2.75, GL); K.kiste(-1.62, 1.62, -2.8, -2.5, -2.77, 2.77, DA);   // Pendelbahnkabine 3,2 × 3,4 × 5,5 m
  return [G.geo(), S.geo(), K.geo()]; }
function sbInit() { const [gG, gS, gK] = sbModelle(); SB.M = [gG, gS, gK].map(g => { const m = new THREE.InstancedMesh(g, ZUG_MAT, SB_MAX); m.count = 0; m.frustumCulled = false; m.setColorAt(0, SB_GRAU); scene.add(m); return m; }); }
// Seilweg einer Bahn: Punkte beider Seile mit Durchhang wie in src/leitung.js; Umlauf: Seil 0 hin, Seil 1 zurück
function sbBahn(L) { if (L._sb !== undefined) return L._sb; const P = L.P, ende = (i) => { const R = regions.get(RK(Math.floor(P[i * 2] / REG), Math.floor(P[i * 2 + 1] / REG))); return R && R.state === 'ready'; };
  if (!ende(0) || !ende(L.n - 1)) return null; const T = [[], []];
  for (let i = 0; i < L.n - 1; i++) { const A = leitPunkte(L, i), B = leitPunkte(L, i + 1); if (A.length < 2 || B.length < 2) return L._sb = false;
    const sp = Math.hypot(P[i * 2 + 2] - P[i * 2], P[i * 2 + 3] - P[i * 2 + 1]), sag = L.art === 32 ? Math.min(60, sp * .05) : Math.min(8, sp * .015), m = Math.max(2, Math.min(24, Math.ceil(sp / 20)));
    for (const k of [0, 1]) for (let j = i ? 1 : 0; j <= m; j++) { const u = j / m; T[k].push([A[k][0] + (B[k][0] - A[k][0]) * u, A[k][1] + (B[k][1] - A[k][1]) * u - 4 * sag * u * (1 - u), A[k][2] + (B[k][2] - A[k][2]) * u]); } }
  const weg = Q => { const c = [0]; for (let i = 1; i < Q.length; i++) c.push(c[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1], Q[i][2] - Q[i - 1][2])); return c; };
  const U = T[0].concat(T[1].slice().reverse()), pl = L.kv, art = L.art, gr = art === 32 ? (pl ? [clamp(2.4 + pl * .012, 2.6, 4.2), 3.2, clamp(2 + pl * .06, 3, 11)] : [3.2, 3.4, 5.5]) : art === 4 ? (pl ? [clamp(1.1 + pl * .12, 1.4, 3.2), clamp(1.8 + pl * .03, 1.9, 2.5), clamp(1 + pl * .11, 1.3, 3.4)] : [1.9, 2.1, 1.9]) : [pl ? pl * .55 + .3 : 1.9, .5, .7];
  const sk = art === 32 ? [gr[0] / 3.2, gr[1] / 3.4, gr[2] / 5.5] : art === 4 ? [gr[0] / 1.9, gr[1] / 2.1, gr[2] / 1.9] : [gr[0], 1, 1];                                    // Masse wie bisher (nach Plätzen)
  return L._sb = { T, cT: T.map(weg), U, cU: weg(U), ab: art === 32 ? 0 : L.ba > 0 ? L.ba : art === 4 ? 45 : 14, v: art === 4 ? 6 : art === 8 ? (pl >= 4 ? 5 : 2.3) : 8, sk, typ: art === 4 ? 0 : art === 8 ? 1 : 2,
    farbe: art === 8 ? SB_GRAU : SB_FARBEN[Math.floor(h2(Math.round(P[0]), Math.round(P[1])) * 3)], ph: h2(Math.round(P[2] || 0), Math.round(P[3] || 0)) * 1000 }; }
function sbOrt(Q, c, s, out) { let lo = 0, hi = c.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (c[m] <= s) lo = m; else hi = m - 1; }
  const a = Q[lo], b = Q[lo + 1], t = clamp((s - c[lo]) / ((c[lo + 1] - c[lo]) || 1), 0, 1); out[0] = a[0] + (b[0] - a[0]) * t; out[1] = a[1] + (b[1] - a[1]) * t; out[2] = a[2] + (b[2] - a[2]) * t; out[3] = Math.atan2(b[0] - a[0], b[2] - a[2]); return out; }
const _sbM = new THREE.Matrix4(), _sbQ = new THREE.Quaternion(), _sbP = new THREE.Vector3(), _sbS = new THREE.Vector3(), _sbY = new THREE.Vector3(0, 1, 0), _sbO = [0, 0, 0, 0];
function updSeilfahrt(dt, px, pz) { if (!started) return; if (!SB.M) sbInit(); const sicht = coarse ? 900 : 1600, t = state.time, lauf = t >= 8.5 && t <= 17; if (lauf) SB.t += dt;
  SB.nT -= dt; if (SB.nT <= 0) { SB.nT = 1; const L = new Set(); for (let cx = Math.floor((px - sicht) / LEIT_F); cx <= Math.floor((px + sicht) / LEIT_F); cx++) for (let cz = Math.floor((pz - sicht) / LEIT_F); cz <= Math.floor((pz + sicht) / LEIT_F); cz++) {
      const a = LEIT.Z.get(LEIT_FK(cx, cz)); if (a) for (let q = 0; q < a.length; q += 3) { const o = a[q]; if (a[q + 2] === 's' && (o.art === 4 || o.art === 8 || o.art === 32)) L.add(o); } }
    SB.L = [...L]; }                                                                                                                                                  // Bahnen in der Nähe (jede Sekunde)
  const n = [0, 0, 0], cam = camera.position;
  for (const L of SB.L) { const B = sbBahn(L); if (!B) continue; const m = SB.M[B.typ];
    const zeige = (Q, c, s) => { if (n[B.typ] >= SB_MAX) return; sbOrt(Q, c, s, _sbO); if (Math.abs(_sbO[0] - cam.x) > sicht || Math.abs(_sbO[2] - cam.z) > sicht) return;
      _sbQ.setFromAxisAngle(_sbY, _sbO[3]); _sbP.set(_sbO[0], _sbO[1], _sbO[2]); _sbS.set(B.sk[0], B.sk[1], B.sk[2]); _sbM.compose(_sbP, _sbQ, _sbS); m.setMatrixAt(n[B.typ], _sbM); m.setColorAt(n[B.typ]++, B.farbe); };
    if (B.typ === 2) { const Lw = B.cT[0][B.cT[0].length - 1], fahr = Lw / B.v + 8, zyk = 2 * (fahr + 60), p = (SB.t + B.ph) % zyk, f = p < fahr ? sstep(0, 1, p / fahr) : p < fahr + 60 ? 1 : p < 2 * fahr + 60 ? 1 - sstep(0, 1, (p - fahr - 60) / fahr) : 0;   // Pendelbahn: hin, Halt, zurück, Halt
      zeige(B.T[0], B.cT[0], f * Lw); const L1 = B.cT[1][B.cT[1].length - 1]; zeige(B.T[1], B.cT[1], (1 - f) * L1); continue; }
    const Lu = B.cU[B.cU.length - 1], N = Math.max(1, Math.floor(Lu / B.ab)), ab = Lu / N, s0 = ((SB.t + B.ph) * B.v) % ab;                                         // Umlauf: gleichmässig verteilt
    for (let j = 0; j < N; j++) zeige(B.U, B.cU, (s0 + j * ab) % Lu); }
  SB.n = n[0] + n[1] + n[2]; SB.M.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }); }
