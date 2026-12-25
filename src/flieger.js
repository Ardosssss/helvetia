/* ============================================================ Gleitschirmflieger über den Bergen (genähert, nicht nach Daten)
   Tagsüber (10 bis 17 Uhr) kreisen bis zu 4 Gleitschirme (Handy 2) in der Nähe der Figur über bergigem Gelände (Boden über 900 m und mindestens 25 % Gefälle in der Umgebung):
   Kreise mit 35 bis 70 m Radius in der Thermik, dabei langsam steigend oder sinkend zwischen 150 und 700 m über Grund, Mittelpunkt driftet mit dem Wind.
   Schirm 10 m breit, gewölbt, zweifarbig in kräftigen Farben; Leinen zum Piloten im Gurtzeug 7 m darunter; Schräglage in der Kurve. Keine Kollision. */
const GS_MAT = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), GS = { L: [], t: 0, nT: 0, G: [] }, GS_MAX = coarse ? 2 : 4, GS_R = coarse ? 1500 : 2200;
const GS_FARBEN = [['#d7262b', '#f2f2ee'], ['#f4c400', '#1f4e8c'], ['#1f7ac2', '#f2f2ee'], ['#2d8a4e', '#f4c400'], ['#e0602a', '#2a2d33'], ['#8e2fa0', '#f2f2ee']];
function gsModell(f) { const K = zugBauer(), [A, B] = GS_FARBEN[f], n = 10, span = 10.4, R = 6.2, ch = 2.6;                                                // Kappe als Bogen aus Zellen
  for (let i = 0; i < n; i++) { const a0 = (i / n - .5) * span / R, a1 = ((i + 1) / n - .5) * span / R, p = (a, z, d) => [Math.sin(a) * (R - d), Math.cos(a) * (R - d) - R + 7.2, z], c = i % 2 ? A : B, t0 = .32, t1 = .1;
    K.quad(p(a0, ch / 2, 0), p(a1, ch / 2, 0), p(a1, -ch / 2, 0), p(a0, -ch / 2, 0), c, [0, -9, 0]); K.quad(p(a0, ch / 2, t0), p(a1, ch / 2, t0), p(a1, -ch / 2, t1), p(a0, -ch / 2, t1), c, [0, 99, 0]);   // Ober- und Untersegel
    if (i === 0 || i === n - 1) { const a = i === 0 ? a0 : a1; K.quad(p(a, ch / 2, 0), p(a, -ch / 2, 0), p(a, -ch / 2, t1), p(a, ch / 2, t0), c, [i === 0 ? 99 : -99, 0, 0]); } }   // Flügelenden
  for (const s of [-1, 1]) for (const k of [.15, .45, .8]) K.stab([s * .25, 1.1, 0], [s * Math.sin(k * span / R / 2) * R, Math.cos(k * span / R / 2) * R - R + 7.1, .2], .012, '#d9d9d4');   // Leinen
  K.kiste(-.22, .22, .3, 1.15, -.35, .3, '#2a2d33'); K.kiste(-.16, .16, 1.1, 1.75, -.1, .22, A); K.kiste(-.12, .12, 1.75, 2.0, -.05, .2, '#e8e8e2');        // Gurtzeug, Pilot, Helm
  return K.geo(); }
function gsOrt(px, pz) {                                                                                                                                      // bergiges Gelände suchen
  for (let v = 0; v < 8; v++) { const w = Math.random() * TAU, d = 400 + Math.random() * (GS_R * .85 - 400), x = px + Math.sin(w) * d, z = pz + Math.cos(w) * d, h = H(x, z); if (h < 900) continue;
    let st = 0; for (let k = 0; k < 6; k++) { const a = k * TAU / 6; st = Math.max(st, Math.abs(H(x + Math.sin(a) * 300, z + Math.cos(a) * 300) - h) / 300); } if (st < .25) continue;
    if (GS.L.some(g => Math.hypot(g.cx - x, g.cz - z) < 250)) continue; return [x, z]; }
  return null; }
function updFlieger(dt, px, pz) { if (!started) return; GS.t += dt; const tag = state.time >= 10 && state.time <= 17;
  if (GS.t > GS.nT) { GS.nT = GS.t + 4; if (tag && GS.L.length < (SPAR ? 1 : GS_MAX)) { const o = gsOrt(px, pz); if (o) { const f = Math.random() * GS_FARBEN.length | 0; if (!GS.G[f]) GS.G[f] = gsModell(f);
      const m = new THREE.Mesh(GS.G[f], GS_MAT); scene.add(m);
      const hg = 150 + Math.random() * 450; GS.L.push({ m, cx: o[0], cz: o[1], r: 35 + Math.random() * 35, w: Math.random() * TAU, dw: Math.random() < .5 ? 1 : -1, hg, vy: (Math.random() - .3) * 1.2, ph: Math.random() * 6 }); } } }
  GS.L = GS.L.filter(g => { if (Math.hypot(g.cx - px, g.cz - pz) > GS_R + 500 || (!tag && Math.hypot(g.cx - px, g.cz - pz) > 900)) { scene.remove(g.m); return false; }
    g.ph += dt; g.w += g.dw * 9 / g.r * dt; g.cx += .6 * dt; g.cz += .25 * dt;                                                                              // kreisen mit rund 9 m/s, Mittelpunkt driftet
    g.hg = clamp(g.hg + g.vy * dt, 150, 700); if (g.hg >= 700 || g.hg <= 150 || Math.random() < dt / 40) g.vy = (Math.random() - (g.hg > 500 ? .7 : .3)) * 1.2;   // Thermik: steigen, dann wieder sinken
    const x = g.cx + Math.sin(g.w) * g.r, z = g.cz + Math.cos(g.w) * g.r, y = H(x, z) * .3 + H(g.cx, g.cz) * .7 + g.hg, a = g.w + Math.sign(g.dw) * Math.PI / 2;
    g.m.position.set(x, y, z); g.m.rotation.set(Math.sin(g.ph * .7) * .03, a, -Math.sign(g.dw) * .32, 'YXZ'); return true; }); }                          // Schräglage nach innen
