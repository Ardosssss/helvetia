/* ============================================================ Verkehrsflugzeuge
   Reiseflug: bis 5 Flugzeuge (Handy 3, Sparbetrieb 2) kreuzen in 9 bis 12 km Höhe geradeaus über die Gegend (225–255 m/s), bis 45 km von der Figur.
   Ihre Kondensstreifen werden mit dem Alter breiter, treiben mit dem Höhenwind und verblassen; wie lange sie stehen und woher der Wind weht, wechselt mit jedem Spieltag
   (genähert: 6 s bis 4 min, Westwind ±40°, 15–45 m/s).
   An- und Abflüge Zürich (LSZH) und Genf (LSGG), wenn die Figur bis 45 km entfernt ist: Pisten aus OpenStreetMap (flugzeuge/pisten.json, pipeline/pisten.py).
   Betrieb vereinfacht nach den veröffentlichten Regeln: Zürich 7–21 Uhr Landungen auf 14, Starts auf 28 und 16; 21–23.30 Uhr Landungen auf 28, Starts auf 32;
   6–7 Uhr Landungen auf 34, Starts auf 32; 23.30–6 Uhr Nachtflugsperre. Genf 6–24 Uhr Landungen und Starts auf 22, an jedem vierten Spieltag (Bise) auf 04.
   Anflug geradeaus auf dem 3°-Gleitpfad ab 20 km, Aufsetzen 350 m hinter der Schwelle, Ausrollen; Start mit Anrollen, Abheben bei 82 m/s, Steigflug 8°, ab 6 km eine leichte Kurve.
   Je Flughafen alle 80 bis 140 s eine Landung und dazwischen ein Start, in Echtzeit (nicht Spielzeit), damit die Abstände wie in Wirklichkeit bleiben.
   Flugzeug genähert (Rumpf, Flügel mit Winglets, Leitwerk, zwei Triebwerke, Fahrwerk; 38 m lang), weiss mit grauem Bauch und wechselnder Leitwerksfarbe, ohne Beschriftung.
   Positionslichter (rot links, grün rechts), Blitzlichter, Drehlicht, Landescheinwerfer im Anflug und beim Start; bis 12 km in der Nahszene, weiter weg im Hintergrund. */
const FG = { L: [], t: 0, daten: null, laden: false, tag: -1, prev: 0, feucht: 90, wx: 25, wz: 0, nT: 0, P: new Map(), spur: null, lichter: null };
const FG_TAN3 = Math.tan(3 * Math.PI / 180), FG_HUB = 3.3, FG_FARBEN = [[.93, .94, .95], [.78, .1, .1], [.1, .18, .42], [.25, .55, .8], [.93, .94, .95]];
const _fgV = new THREE.Vector3(), FG_MAT = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), FG_GEO = new Map();
function fgBlender(f, rad) {                              // Verkehrsflugzeug aus Blender (modelle/flugzeug.glb, pipeline/blender/flugzeug.py): Rumpf, Bauch, dunkel, Triebwerk, Leitwerk in der Farbe der Gesellschaft, Flügel
  const M = KUH.Flug, n = rad ? 'flugzeug_rad' : 'flugzeug'; if (!M || !(M[n] || M[n + '_grob'])) return null; const c = a => new THREE.Color(a[0], a[1], a[2]).getHex();
  return tierGeo(M, n, [c([.93, .94, .95]), c([.66, .68, .7]), c([.16, .17, .18]), c([.8, .81, .83]), c(FG_FARBEN[f]), c([.86, .87, .89])]); }
function fgGeo(f, rad) { const k = f + '_' + rad; if (FG_GEO.has(k)) return FG_GEO.get(k);
  const BG = fgBlender(f, rad); if (BG) { BG.computeBoundingSphere(); FG_GEO.set(k, BG); return BG; }
  const P = [], C = [], N = [], W = [.93, .94, .95], B = [.66, .68, .7], D = [.16, .17, .18], E = [.8, .81, .83], L = FG_FARBEN[f];
  const tri = (a, b, c, col) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
    for (const p of [a, b, c]) { P.push(p[0], p[1], p[2]); N.push(nx / l, ny / l, nz / l); C.push(col[0], col[1], col[2]); } };
  const hexa = (V, col) => { for (const q of [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]]) { tri(V[q[0]], V[q[1]], V[q[2]], col); tri(V[q[0]], V[q[2]], V[q[3]], col); } };
  const zyl = (r0, r1, z0, z1, x, y, col, bauch) => { const g = new THREE.CylinderGeometry(r1, r0, z1 - z0, 10, 1).toNonIndexed(); g.rotateX(Math.PI / 2); g.translate(x, y, (z0 + z1) / 2);
    const p = g.attributes.position.array, n = g.attributes.normal.array; for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); const c = bauch && p[i + 1] < y - .75 ? B : col; C.push(c[0], c[1], c[2]); } g.dispose(); };
  const flaeche = (xr, xt, yr, yt, zr, cr, zt, ct, d, col) => { for (const s of [1, -1]) { const a = d / 2, b = d * .2;   // Flügel, Höhenleitwerk: Wurzel bei x = xr, Spitze bei xt (beidseitig)
    hexa([[xr * s, yr - a, zr], [xr * s, yr - a, zr - cr], [xt * s, yt - b, zt - ct], [xt * s, yt - b, zt], [xr * s, yr + a, zr], [xr * s, yr + a, zr - cr], [xt * s, yt + b, zt - ct], [xt * s, yt + b, zt]], col); } };
  zyl(1.98, 1.98, -12, 14, 0, 0, W, true); zyl(1.98, 1.6, 14, 16, 0, 0, W, true); zyl(1.6, .55, 16, 18.4, 0, -.15, W, true); zyl(.55, .06, 18.4, 18.9, 0, -.25, W);   // Rumpf mit Bug
  zyl(1.98, 1.4, -15.5, -12, 0, .25, W, true); zyl(1.4, .4, -18.8, -15.5, 0, .8, W);                                                                                   // Heck
  hexa([[-.95, .7, 16.1], [.95, .7, 16.1], [.8, 1.2, 15.4], [-.8, 1.2, 15.4], [-.85, .78, 16.25], [.85, .78, 16.25], [.7, 1.28, 15.5], [-.7, 1.28, 15.5]], D);             // Cockpitfenster
  flaeche(1.9, 17.9, -1.1, -.3, 5.2, 6.6, -2.26, 1.5, .45, W);                                                                                                        // Flügel, 25° gepfeilt
  for (const s of [1, -1]) hexa([[17.9 * s, -.3, -2.3], [17.9 * s, -.3, -3.7], [18.1 * s, 1.9, -3.9], [18.1 * s, 1.9, -3.3], [17.75 * s, -.3, -2.3], [17.75 * s, -.3, -3.7], [17.95 * s, 1.9, -3.9], [17.95 * s, 1.9, -3.3]], L);   // Winglets
  flaeche(1, 6.2, .9, 1.3, -13.6, 3.8, -16.6, 1.4, .25, W);                                                                                                          // Höhenleitwerk
  hexa([[-.18, 1.8, -12.4], [-.18, 1.8, -18.2], [-.08, 7.6, -18.66], [-.08, 7.6, -16.46], [.18, 1.8, -12.4], [.18, 1.8, -18.2], [.08, 7.6, -18.66], [.08, 7.6, -16.46]], L);   // Seitenleitwerk
  for (const s of [1, -1]) { zyl(.95, .9, 1.5, 5.6, 5.7 * s, -2.05, E); zyl(.85, .85, 5.6, 5.66, 5.7 * s, -2.05, D);                                                   // Triebwerk mit Einlauf
    hexa([[5.6 * s, -1.3, 2.4], [5.8 * s, -1.3, 2.4], [5.8 * s, -1.3, 5.2], [5.6 * s, -1.3, 5.2], [5.6 * s, -1.05, 1.6], [5.8 * s, -1.05, 1.6], [5.8 * s, -1.05, 4.4], [5.6 * s, -1.05, 4.4]], E); }   // Pylon
  if (rad) { const box = (x0, x1, y0, y1, z0, z1) => hexa([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], D);
    box(-.1, .1, -3.0, -1.7, 13.4, 13.6); box(-.3, .3, -3.3, -2.8, 13.2, 13.8);                                                                                          // Bugfahrwerk
    for (const s of [1, -1]) { box(3.7 * s - .12, 3.7 * s + .12, -3.0, -1.4, -.4, -.2); box(3.7 * s - .45, 3.7 * s + .45, -3.3, -2.7, -.9, .3); } }                       // Hauptfahrwerk
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.computeBoundingSphere(); FG_GEO.set(k, g); return g; }
function fgLaden() { FG.laden = true; (typeof fetch === 'function' ? fetch('flugzeuge/pisten.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => { FG.daten = d && d.f ? d.f : []; }); }
function fgBetrieb(icao, t) {
  if (icao === 'LSZH') { if (t >= 7 && t < 21) return { an: ['14'], ab: ['28', '16'] }; if (t >= 21 && t < 23.5) return { an: ['28'], ab: ['32'] }; if (t >= 6 && t < 7) return { an: ['34'], ab: ['32'] }; return null; }
  if (icao === 'LSGG') { if (t < 6) return null; const r = FG.tag % 4 === 3 ? '04' : '22'; return { an: [r], ab: [r] }; }
  return null; }
function fgNeu(art, x, y, z, a, v) { const r = Math.random(), f = r < .35 ? 0 : r < .55 ? 1 : r < .72 ? 2 : r < .86 ? 3 : 4, m = new THREE.Mesh(fgGeo(f, art !== 0), FG_MAT);
  m.rotation.order = 'YXZ'; m.frustumCulled = false; bgScene.add(m); const p = { art, x, y, z, a, v, vy: 0, nick: 0, roll: 0, m, f, rad: art !== 0, nah: false, spur: art === 0 ? [] : null, sT: 0, ph: Math.random() * 10 }; FG.L.push(p); return p; }
function fgWeg(p) { p.m.parent && p.m.parent.remove(p.m); FG.L.splice(FG.L.indexOf(p), 1); }
function fgReise(px, pz, mitte) { const r = Math.random, a0 = r() * TAU, R0 = mitte ? Math.sqrt(r()) * 38000 : 42000, sx = px + Math.sin(a0) * R0, sz = pz + Math.cos(a0) * R0;
  const tx = px + (r() - .5) * 40000, tz = pz + (r() - .5) * 40000, a = mitte ? r() * TAU : Math.atan2(tx - sx, tz - sz), p = fgNeu(0, sx, 9000 + r() * 3000, sz, a, 225 + r() * 30);
  if (mitte) for (let k = Math.floor(FG.feucht / 1.5); k >= 1; k--) { const age = k * 1.5; p.spur.push({ x: sx - Math.sin(a) * p.v * age, y: p.y, z: sz - Math.cos(a) * p.v * age, t: FG.t - age }); }   // Streifen schon vorhanden
  return p; }
function fgBoden(x, z, ele) { const R = regions.get(RK(Math.floor(x / REG), Math.floor(z / REG))); return R && R.state === 'ready' ? H(x, z) : ele; }
function fgPlatz(F, px, pz) { let S = FG.P.get(F.icao); const d = Math.hypot(F.x - px, F.z - pz);
  if (d > 55000) { if (S) { for (const p of [...FG.L]) if (p.platz === S) fgWeg(p); FG.P.delete(F.icao); } return; }
  if (d > 45000) return; if (!S) { S = { F, ele: F.ele || 430, nAn: FG.t + 2, nAb: FG.t + 30 + Math.random() * 40, erst: true }; FG.P.set(F.icao, S); }
  const B = fgBetrieb(F.icao, state.time), nP = FG.L.filter(p => p.platz === S).length; if (!B || nP >= (SPAR ? 3 : 6)) return;
  const ende = n => F.pisten.find(e => e.n === n);
  if (FG.t >= S.nAn) { S.nAn = FG.t + 80 + Math.random() * 60; const e = ende(B.an[Math.random() * B.an.length | 0]);
    if (e) { const s = S.erst ? -4000 - Math.random() * 14000 : -20000, p = fgNeu(1, e.x + e.ux * s, S.ele + (350 - s) * FG_TAN3, e.z + e.uz * s, Math.atan2(e.ux, e.uz), 76); p.platz = S; p.e = e; p.s = s; } S.erst = false; }
  if (FG.t >= S.nAb) { S.nAb = FG.t + 80 + Math.random() * 60; const e = ende(B.ab[Math.random() * B.ab.length | 0]);
    if (e) { const p = fgNeu(2, e.x + e.ux * 40, fgBoden(e.x + e.ux * 40, e.z + e.uz * 40, S.ele) + FG_HUB, e.z + e.uz * 40, Math.atan2(e.ux, e.uz), 3); p.platz = S; p.e = e; p.s = 40; p.kurve = (Math.random() - .5) * 1.1; p.a0 = p.a; } } }
function fgFlug(p, dt) {
  if (p.art === 0) { p.x += Math.sin(p.a) * p.v * dt; p.z += Math.cos(p.a) * p.v * dt; p.sT -= dt; if (p.sT <= 0) { p.sT = 1.5; p.spur.push({ x: p.x, y: p.y, z: p.z, t: FG.t }); }
    while (p.spur.length && FG.t - p.spur[0].t > FG.feucht) p.spur.shift(); return true; }
  const e = p.e, S = p.platz;
  if (p.art === 1) { if (p.s < 350) { p.v = Math.max(70, p.v - .12 * dt); p.s += p.v * dt; p.y = Math.max(fgBoden(e.x + e.ux * 350, e.z + e.uz * 350, S.ele) + FG_HUB + (350 - p.s) * FG_TAN3, fgBoden(p.x, p.z, S.ele) + FG_HUB); p.nick = .07; }   // Gleitpfad 3° zum Aufsetzpunkt, Nase leicht hoch
    else { p.v -= 2.3 * dt; p.s += Math.max(p.v, 0) * dt; p.y = fgBoden(p.x, p.z, S.ele) + FG_HUB; p.nick = Math.max(0, p.nick - .05 * dt); if (p.v < 14 || p.s > e.L - 150) return false; }   // Ausrollen, dann Rollweg
    p.x = e.x + e.ux * p.s; p.z = e.z + e.uz * p.s; return true; }
  if (p.v < 82 && p.y - fgBoden(p.x, p.z, S.ele) < FG_HUB + .5) { p.v += 2.2 * dt; p.s += p.v * dt; p.x = e.x + e.ux * p.s; p.z = e.z + e.uz * p.s; p.y = fgBoden(p.x, p.z, S.ele) + FG_HUB; return true; }   // Startlauf
  p.v = Math.min(135, p.v + 1.1 * dt); const ziel = Math.atan(.14), g = Math.min(ziel, (p.gam || 0) + .035 * dt); p.gam = g; p.vy = p.v * Math.tan(g); p.nick = g + .07;   // Steigflug 8°
  if (p.rad && p.y - S.ele > 120) { p.rad = false; p.m.geometry = fgGeo(p.f, false); }                                                                              // Fahrwerk eingefahren
  const weg = Math.hypot(p.x - e.x, p.z - e.z); if (weg > 6000) { const soll = p.a0 + p.kurve, da = clamp(angDiff(p.a, soll), -.026 * dt, .026 * dt); p.a += da; p.roll = clamp(p.roll + (da / dt * 9 - p.roll) * Math.min(1, dt), -.4, .4); }
  p.x += Math.sin(p.a) * p.v * dt; p.z += Math.cos(p.a) * p.v * dt; p.y += p.vy * dt; return weg < 28000 && p.y - S.ele < 4500; }
function fgTag() { const el = Math.sin((state.time - 6) / 12 * Math.PI); return { day: sstep(-.1, .28, el), dusk: (1 - sstep(.05, .55, Math.abs(el))) * sstep(-.3, -.05, el) }; }
function updFlugzeuge(dt, px, pz) { if (!started) return; FG.t += dt; if (!FG.laden) fgLaden();
  if (FG.tag < 0 || state.time < FG.prev - 12) { FG.tag++; const r = Math.random(); FG.feucht = r < .2 ? 6 : r < .5 ? 30 : r < .8 ? 90 : 240; const wa = -Math.PI / 2 + (Math.random() - .5) * 1.4, wv = 15 + Math.random() * 30; FG.wx = -Math.sin(wa) * wv; FG.wz = -Math.cos(wa) * wv; }   // Wind aus Westen: weht nach +x
  FG.prev = state.time; const cam = camera.position;
  if (FG.t >= FG.nT) { FG.nT = FG.t + 2; const soll = SPAR ? 2 : coarse ? 3 : 5;
    for (const p of [...FG.L]) if (p.art === 0 && Math.hypot(p.x - px, p.z - pz) > 48000) fgWeg(p);
    const erst = !FG.L.some(p => p.art === 0);
    let n = FG.L.filter(p => p.art === 0).length; while (n < soll) { fgReise(px, pz, erst); n++; if (!erst) break; }
    if (FG.daten) for (const F of FG.daten) fgPlatz(F, px, pz); }
  for (const p of [...FG.L]) { if (!fgFlug(p, dt)) { fgWeg(p); continue; }
    const nah = Math.hypot(p.x - cam.x, p.y - cam.y, p.z - cam.z) < 12000; if (nah !== p.nah || !p.m.parent) { (nah ? scene : bgScene).add(p.m); p.nah = nah; }
    p.m.position.set(p.x, p.y, p.z); p.m.rotation.set(-p.nick, p.a, p.roll); }
  fgSpuren(cam); fgLichter(); }
// Kondensstreifen: ein Band je Flugzeug, zur Kamera gedreht, mit dem Alter breiter und blasser, vom Wind versetzt
function fgSpuren(cam) { if (!FG.spur) { const MX = 1400, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MX * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(MX * 8), 4).setUsage(THREE.DynamicDrawUsage)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(MX * 6), 1).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 2; bgScene.add(m); FG.spur = { m, g, MX }; }
  const { g, MX } = FG.spur, pos = g.attributes.position.array, col = g.attributes.color.array, idx = g.index.array, T = fgTag(), hell = .15 + .85 * Math.max(T.day, T.dusk);
  const cr = 1, cg = 1 - .28 * T.dusk, cb = 1 - .45 * T.dusk; let v = 0, ni = 0;
  for (const p of FG.L) { if (p.art !== 0 || p.spur.length < 1) continue; const Q = p.spur.concat([{ x: p.x, y: p.y, z: p.z, t: FG.t }]), v0 = v;
    for (let i = 0; i < Q.length && v < MX - 1; i++) { const q = Q[i], age = FG.t - q.t, x = q.x + FG.wx * age, y = q.y, z = q.z + FG.wz * age, j = Math.min(i + 1, Q.length - 1), k = Math.max(i - 1, 0);
      let tx = Q[j].x - Q[k].x, ty = 0, tz = Q[j].z - Q[k].z; const vx = x - cam.x, vy = y - cam.y, vz = z - cam.z; let sx = ty * vz - tz * vy, sy = tz * vx - tx * vz, sz = tx * vy - ty * vx; const sl = Math.hypot(sx, sy, sz) || 1, w = (14 + age * 1.2) / 2;
      sx *= w / sl; sy *= w / sl; sz *= w / sl; pos.set([x + sx, y + sy, z + sz, x - sx, y - sy, z - sz], v * 6);
      const al = sstep(0, 1.2, age) * Math.pow(Math.max(0, 1 - age / FG.feucht), 1.5) * .8 * hell; col.set([cr, cg, cb, al, cr, cg, cb, al], v * 8);
      if (v > v0) { const a = (v - 1) * 2, b = v * 2; idx.set([a, a + 1, b, a + 1, b + 1, b], ni); ni += 6; } v++; } }
  g.setDrawRange(0, ni); g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.index.needsUpdate = true; }
// Lichter aller Flugzeuge als Punkte fester Bildgrösse: je Grösse eine Punktwolke in der Nahszene und eine im Hintergrund
function fgLichter() { if (!FG.lichter) { const mk = (sz, sc) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(400 * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(400 * 3), 3).setUsage(THREE.DynamicDrawUsage));
      const m = new THREE.Points(g, new THREE.PointsMaterial({ size: sz, sizeAttenuation: false, map: SCH_SCHEIN[0].map, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.frustumCulled = false; m.renderOrder = 3; sc.add(m); return { m, g, n: 0 }; };
    FG.lichter = { kn: mk(7, scene), kf: mk(7, bgScene), gn: mk(18, scene), gf: mk(18, bgScene) }; }
  const Li = FG.lichter, T = fgTag(), nacht = 1 - T.day * .95, v = _fgV; for (const k in Li) Li[k].n = 0;
  const put = (o, p, lx, ly, lz, r, g, b) => { if (o.n >= 400) return; v.set(lx, ly, lz).applyEuler(p.m.rotation).add(p.m.position); o.g.attributes.position.array.set([v.x, v.y, v.z], o.n * 3); o.g.attributes.color.array.set([r, g, b], o.n * 3); o.n++; };
  for (const p of FG.L) { const k = p.nah ? Li.kn : Li.kf, gr = p.nah ? Li.gn : Li.gf, ph = (FG.t + p.ph) % 1, blitz = ph < .05 || (ph > .12 && ph < .17) ? 1 : 0, dreh = (FG.t * 1.1 + p.ph) % 1 < .12 ? 1 : 0;
    put(k, p, 18.05, -.2, -3.2, nacht, .05 * nacht, .03 * nacht); put(k, p, -18.05, -.2, -3.2, .05 * nacht, nacht, .1 * nacht);                                   // links rot, rechts grün
    const bl = p.nah ? 1 : .3 + .7 * nacht; if (blitz) { put(k, p, 18.05, -.2, -3.5, bl, bl, bl); put(k, p, -18.05, -.2, -3.5, bl, bl, bl); put(k, p, 0, .9, -18.9, bl, bl, bl); }   // Blitzlichter, weit weg am Tag schwach
    if (dreh) { put(k, p, 0, 2.05, -2, bl, .12 * bl, .06 * bl); put(k, p, 0, -2.05, 2, bl, .12 * bl, .06 * bl); }                                                                              // Drehlicht oben und unten
    if (p.art !== 0 && p.y - p.platz.ele < 3000) { const s = .55 + .45 * nacht; put(gr, p, 3, -1.15, 4.95, s, s * .97, s * .9); put(gr, p, -3, -1.15, 4.95, s, s * .97, s * .9); } }   // Landescheinwerfer an der Flügelvorderkante
  for (const k in Li) { const o = Li[k]; o.g.setDrawRange(0, o.n); o.g.attributes.position.needsUpdate = o.g.attributes.color.needsUpdate = true; } }
