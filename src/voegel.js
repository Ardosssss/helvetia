/* ============================================================ Vögel in der Luft (genähert, nicht nach Daten)
   Tagsüber (6 bis 21 Uhr) in der Nähe der Figur: Krähenschwärme (6 bis 14 Tiere) über offenem Land, über 1700 m Alpendohlen (6 bis 20), Möwenschwärme (5 bis 12) über Seen und Flüssen, einzelne Rotmilane,
   die 50 bis 150 m über Feldern kreisen. Schwärme fliegen locker um einen wandernden Mittelpunkt 15 bis 60 m über Grund; die Flügel schlagen (zwei Stellungen),
   Möwen und Milane gleiten oft. Höchstens 4 Gruppen (Handy 2) bis 450 m. Je Art und Flügelstellung ein InstancedMesh (6 Draw-Calls). */
const VG = { G: [], t: 0, nT: 0, M: null }, VG_MAX = coarse ? 2 : 4, VG_R = coarse ? 300 : 450, VG_N = 48;
const VG_ART = { kraehe: { L: .46, S: .95, k: '#1b1c1f', b: '#1b1c1f', sp: '#141517', v: 10, schlag: 5.5, gleit: .15 }, moewe: { L: .42, S: 1.15, k: '#f2f2ee', b: '#a9b0b6', sp: '#1b1c1f', v: 8, schlag: 3.2, gleit: .55 },
  milan: { L: .62, S: 1.6, k: '#9a4b2a', b: '#3a2a22', sp: '#221a16', v: 9, schlag: 2.2, gleit: .85 }, dohle: { L: .38, S: .8, k: '#141517', b: '#1b1c1f', sp: '#101113', v: 11, schlag: 4.5, gleit: .5 } };
function vgModell(art, oben) { const A = VG_ART[art], K = zugBauer(), h = A.S / 2, y = oben ? A.S * .22 : -A.S * .04, sp = art === 'milan';                     // Flügel oben (Schlag) oder flach (Gleiten)
  K.kiste(-.05, .05, -.05, .05, -A.L / 2, A.L / 2, A.k); K.kiste(-.035, .035, -.03, .04, A.L / 2, A.L / 2 + .07, art === 'moewe' ? '#f2f2ee' : A.k); if (art === 'dohle') K.kiste(-.015, .015, -.01, .02, A.L / 2 + .07, A.L / 2 + .12, '#e8c21c');   // Alpendohle: gelber Schnabel           // Rumpf, Kopf
  for (const s of [-1, 1]) { K.quad([s * .04, 0, .09], [s * h * .7, y * .7, .05], [s * h * .7, y * .7, -.11], [s * .04, 0, -.12], A.b, [0, -9, 0]); K.quad([s * h * .7, y * .7, .05], [s * h, y, .02], [s * h * 1.02, y, -.1], [s * h * .7, y * .7, -.11], A.sp, [0, -9, 0]); }   // Flügel, Spitzen
  K.quad([-.08, 0, -A.L / 2], [.08, 0, -A.L / 2], [sp ? .12 : .06, 0, -A.L / 2 - (sp ? .26 : .14)], [sp ? -.12 : -.06, 0, -A.L / 2 - (sp ? .26 : .14)], A.b, [0, -9, 0]);   // Schwanz (Milan: gegabelt, breit)
  return K.geo(); }
function vgInit() { VG.M = {}; for (const a of Object.keys(VG_ART)) VG.M[a] = [0, 1].map(o => { const m = new THREE.InstancedMesh(vgModell(a, o), BOOT_SEGEL, VG_N); m.count = 0; m.frustumCulled = false; scene.add(m); return m; }); }
function vgNeu(px, pz) {
  for (let v = 0; v < 8; v++) { const w = Math.random() * TAU, d = 120 + Math.random() * (VG_R * .85 - 120), x = px + Math.sin(w) * d, z = pz + Math.cos(w) * d;
    if (VG.G.some(g => Math.hypot(g.x - x, g.z - z) < 150)) continue; let wasser = 0; for (let k = 0; k < 6; k++) if (waterLevel(x + Math.sin(k) * 60, z + Math.cos(k) * 60) > -1e8) wasser++;
    const ort = PLACES.some(p => Math.hypot(x - p.x, z - p.z) < p.r), alt = H(x, z); if (alt > 2600) continue;
    const art = wasser >= 2 ? 'moewe' : alt > 1700 ? 'dohle' : !ort && alt < 1500 && Math.random() < .3 ? 'milan' : !ort || Math.random() < .3 ? 'kraehe' : null; if (!art) continue;   // über 1700 m Alpendohlen statt Krähen
    const n = art === 'milan' ? 1 : art === 'moewe' ? 5 + Math.random() * 8 | 0 : art === 'dohle' ? 6 + Math.random() * 15 | 0 : 6 + Math.random() * 9 | 0, B = [];
    for (let k = 0; k < n; k++) B.push({ ox: (Math.random() - .5) * 18, oy: (Math.random() - .5) * 6, oz: (Math.random() - .5) * 18, ph: Math.random() * TAU, gl: 0, x, y: 0, z, a: 0 });
    VG.G.push({ art, x, z, a: Math.random() * TAU, za: 0, hg: art === 'milan' ? 50 + Math.random() * 100 : 15 + Math.random() * 45, r: 40 + Math.random() * 40, w: 0, B, nW: 0 }); return true; }
  return false; }
const _vgM = new THREE.Matrix4(), _vgQ = new THREE.Quaternion(), _vgE = new THREE.Euler(0, 0, 0, 'YXZ'), _vgP = new THREE.Vector3(), _vgS = new THREE.Vector3(1, 1, 1);
function updVoegel(dt, px, pz) { if (!started) return; if (!VG.M) vgInit(); VG.t += dt; const tag = state.time >= 6 && state.time <= 21;
  if (VG.t > VG.nT) { VG.nT = VG.t + 3; if (tag && VG.G.length < (SPAR ? Math.ceil(VG_MAX / 2) : VG_MAX)) vgNeu(px, pz); }
  VG.G = VG.G.filter(g => Math.hypot(g.x - px, g.z - pz) < VG_R + 250 && (tag || Math.hypot(g.x - px, g.z - pz) > 200));
  const n = {}; for (const a in VG.M) n[a] = [0, 0];
  for (const g of VG.G) { const A = VG_ART[g.art];
    if (g.art === 'milan') { g.w += A.v / g.r * dt; g.x += .5 * dt; }                                                                                     // Milan: kreisen, langsam driften
    else { g.nW -= dt; if (g.nW <= 0) { g.nW = 4 + Math.random() * 6; g.za = g.a + (Math.random() - .5) * 2.2; if (Math.hypot(g.x - px, g.z - pz) > VG_R * .8) g.za = Math.atan2(px - g.x, pz - g.z) + (Math.random() - .5); }   // Schwarm: neue Richtung, nicht zu weit weg
      g.a += clamp(angDiff(g.a, g.za), -.5 * dt, .5 * dt); g.x += Math.sin(g.a) * A.v * dt; g.z += Math.cos(g.a) * A.v * dt; }
    const gx = g.art === 'milan' ? g.x + Math.sin(g.w) * g.r : g.x, gz = g.art === 'milan' ? g.z + Math.cos(g.w) * g.r : g.z, gy = Math.max(H(gx, gz), waterLevel(gx, gz)) + g.hg, ga = g.art === 'milan' ? g.w + Math.PI / 2 : g.a;
    for (const b of g.B) { b.ph += dt * A.schlag; if (Math.random() < dt * .3) b.gl = Math.random() < A.gleit ? 1.5 + Math.random() * 3 : 0; b.gl = Math.max(0, b.gl - dt);
      const tx = gx + b.ox + Math.sin(VG.t * .5 + b.ph) * 2, ty = gy + b.oy + Math.sin(VG.t * .7 + b.ph * 1.3), tz = gz + b.oz + Math.cos(VG.t * .4 + b.ph) * 2;   // locker um den Mittelpunkt
      const dx = tx - b.x, dz = tz - b.z; if (Math.hypot(dx, dz) > 60) { b.x = tx; b.z = tz; } b.x += dx * Math.min(1, dt * 1.5); b.y = ty; b.z += dz * Math.min(1, dt * 1.5);
      b.a += angDiff(b.a, ga) * Math.min(1, dt * 2);
      const oben = b.gl <= 0 && Math.sin(b.ph * TAU / 2) > 0 ? 1 : 0, m = VG.M[g.art][oben], k = n[g.art][oben]; if (k >= VG_N) continue;
      _vgE.set(0, b.a, g.art === 'milan' ? -.35 : 0); _vgQ.setFromEuler(_vgE); _vgP.set(b.x, b.y, b.z); _vgM.compose(_vgP, _vgQ, _vgS); m.setMatrixAt(k, _vgM); n[g.art][oben]++; } }
  for (const a in VG.M) VG.M[a].forEach((m, o) => { m.count = n[a][o]; m.instanceMatrix.needsUpdate = true; }); }
/* ============================================================ Schwäne und Enten auf dem Wasser in Ufernähe (genähert, nicht nach Daten)
   Gruppen von 2 bis 5 Höckerschwänen oder 4 bis 10 Stockenten (Erpel mit grünem Kopf, Weibchen braun) 6 bis 30 m vom Ufer, 40 bis 260 m von der Figur, von 6 bis 21 Uhr;
   sie schwimmen langsam um ihren Platz und wenden vor dem Ufer. Höchstens 4 Gruppen (Handy 2); 3 Draw-Calls. Modelle aus Blender (wvModell), sonst aus Quadern. */
const WV = { G: [], t: 0, nT: 0, M: null }, WV_MAX = coarse ? 2 : 4, WV_N = 40;
const WV_FARBE = {   // aus Blender (modelle/wasservoegel.glb, pipeline/blender/wasservoegel.py): Schwan Gefieder, Schnabel, Höcker, Augen, Ente Körper, Brust, Rücken, Kopf, Halsring, Schnabel, Schwanz, Augen
  schwan: ['#f4f3ee', '#e07a22', '#1b1b1b', '#141210'], erpel: ['#8d8a84', '#6b4a36', '#5b4636', '#1f5a35', '#f2f2ee', '#d9a521', '#1b1b1b', '#141210'],
  ente: ['#7a5b3c', '#82633f', '#6a4b30', '#6e5136', '#6e5136', '#b8762a', '#7a5b3c', '#141210'] };
function wvModell(art) { const VB = tierGeo(KUH.F, art === 'schwan' ? 'schwan' : 'ente', WV_FARBE[art]); if (VB) return VB; const K = zugBauer(), B = (x0, x1, y0, y1, z0, z1, c) => K.kiste(x0, x1, y0, y1, z0, z1, c);
  if (art === 'schwan') { const W = '#f4f3ee'; B(-.24, .24, -.08, .3, -.5, .4, W); B(-.18, .18, .28, .42, -.42, .1, W); B(-.05, .05, .3, .85, .32, .42, W); B(-.05, .05, .8, .9, .3, .5, W);   // Körper, Flügel, Hals, Kopf
    B(-.03, .03, .8, .86, .5, .62, '#e07a22'); B(-.035, .035, .84, .9, .48, .52, '#1b1b1b'); }                                                            // Schnabel, Höcker
  else { const erpel = art === 'erpel', R = erpel ? '#8d8a84' : '#7a5b3c', KO = erpel ? '#1f5a35' : '#6e5136'; B(-.13, .13, -.05, .15, -.26, .2, R); B(-.1, .1, .12, .2, -.24, -.04, erpel ? '#5b4636' : R);   // Körper, Rücken
    B(-.05, .05, .14, .3, .14, .24, KO); if (erpel) B(-.052, .052, .14, .17, .14, .24, '#f2f2ee'); B(-.06, .06, .26, .36, .16, .28, KO); B(-.025, .025, .27, .31, .28, .35, '#d9a521'); B(-.06, .06, .02, .1, -.3, -.24, erpel ? '#1b1b1b' : R); }   // Hals, Halsring, Kopf, Schnabel, Schwanz
  return K.geo(); }
function wvInit() { WV.M = {}; for (const a of ['schwan', 'erpel', 'ente']) { const m = new THREE.InstancedMesh(wvModell(a), ZUG_MAT, WV_N); m.count = 0; m.frustumCulled = false; scene.add(m); WV.M[a] = m; } }
const wvLand = (x, z, r) => { for (let k = 0; k < 8; k++) if (waterLevel(x + Math.sin(k * TAU / 8) * r, z + Math.cos(k * TAU / 8) * r) < -1e8) return true; return false; };
function wvNeu(px, pz) {
  for (let v = 0; v < 12; v++) { const w = Math.random() * TAU, d = 40 + Math.random() * 220, x = px + Math.sin(w) * d, z = pz + Math.cos(w) * d;
    if (waterLevel(x, z) < -1e8 || wvLand(x, z, 6) || !wvLand(x, z, 30) || WV.G.some(g => Math.hypot(g.x - x, g.z - z) < 80)) continue;                    // im Wasser, 6 bis 30 m vom Ufer
    const schwan = Math.random() < .4, n = schwan ? 2 + Math.random() * 4 | 0 : 4 + Math.random() * 7 | 0, T = [];
    for (let k = 0; k < n; k++) { const tx = x + (Math.random() - .5) * 10, tz = z + (Math.random() - .5) * 10; if (waterLevel(tx, tz) < -1e8) continue; T.push({ art: schwan ? 'schwan' : Math.random() < .5 ? 'erpel' : 'ente', x: tx, z: tz, a: Math.random() * TAU, za: 0, v: 0, nW: Math.random() * 5, y: schWasserY(tx, tz), nY: 0, ph: Math.random() * 6 }); }
    if (T.length) { WV.G.push({ x, z, T }); return true; } }
  return false; }
const _wvM = new THREE.Matrix4(), _wvQ = new THREE.Quaternion(), _wvE = new THREE.Euler(0, 0, 0, 'YXZ'), _wvP = new THREE.Vector3(), _wvS = new THREE.Vector3(1, 1, 1);
function updWasservoegel(dt, px, pz) { if (!started) return; if (!WV.M) wvInit(); WV.t += dt; const tag = state.time >= 6 && state.time <= 21;
  if (WV.t > WV.nT) { WV.nT = WV.t + 3; if (tag && WV.G.length < (SPAR ? 1 : WV_MAX)) wvNeu(px, pz); }
  WV.G = WV.G.filter(g => Math.hypot(g.x - px, g.z - pz) < 400 && (tag || Math.hypot(g.x - px, g.z - pz) > 150));
  const n = { schwan: 0, erpel: 0, ente: 0 };
  for (const g of WV.G) for (const b of g.T) { b.nW -= dt; b.ph += dt;
    if (b.nW <= 0) { b.nW = 4 + Math.random() * 8; b.za = Math.hypot(b.x - g.x, b.z - g.z) > 22 ? Math.atan2(g.x - b.x, g.z - b.z) : b.a + (Math.random() - .5) * 2.5; b.v = Math.random() < .3 ? 0 : (b.art === 'schwan' ? .45 : .35) * (.6 + Math.random() * .6); }   // langsam um den Platz
    const fx = Math.sin(b.a), fz = Math.cos(b.a); if (b.v > 0 && waterLevel(b.x + fx * 3, b.z + fz * 3) < -1e8) { b.za = b.a + Math.PI * (.6 + Math.random() * .4); b.v *= .5; }   // vor dem Ufer wenden
    b.a += clamp(angDiff(b.a, b.za), -.6 * dt, .6 * dt); b.x += fx * b.v * dt; b.z += fz * b.v * dt; b.nY -= dt; if (b.nY <= 0) { b.nY = .7; const y = schWasserY(b.x, b.z); if (y > -1e8) b.y = y; }
    const m = WV.M[b.art]; if (n[b.art] >= WV_N) continue; _wvE.set(Math.sin(b.ph * 1.3) * .03, b.a, Math.sin(b.ph) * .03); _wvQ.setFromEuler(_wvE); _wvP.set(b.x, b.y + Math.sin(b.ph * 1.7) * .02, b.z);
    _wvM.compose(_wvP, _wvQ, _wvS); m.setMatrixAt(n[b.art]++, _wvM); }
  for (const a in WV.M) { WV.M[a].count = n[a]; WV.M[a].instanceMatrix.needsUpdate = true; } }
