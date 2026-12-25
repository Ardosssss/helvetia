/* ============================================================ Wegweiser (wegweiser/{ix}_{iz}.json je Region, erzeugt von pipeline/wegweiser.py aus OSM information=guidepost, ODbL)
   Bis 220 m (Handy 140 m; höchstens 60 bzw. 25): grauer Pfosten mit Richtungsschildern, gelb für Wanderwege, rot für Velorouten (beides: gelb und rot).
   Die Schilder zeigen entlang der Wege beim Pfosten (bis 10 m): endet ein Weg dort, in seine Richtung, sonst in beide; höchstens 4, mindestens 35 Grad auseinander.
   Schild mit Pfeilspitze und angedeuteter Schrift (nicht lesbar), genähert. */
const WW = { R: new Map(), L: [], t: 0, nT: 0, M: null }, WW_R = coarse ? 140 : 220, WW_N = coarse ? 25 : 60;
function wwSchild(farbe, schrift) { const K = zugBauer(), L = .6, h = .14, d = .012;
  K.kiste(.04, L, -h / 2, h / 2, -d, d, farbe); K.hexa([[L, -h / 2, -d], [L + .1, 0, -d], [L, h / 2, -d], [L + .1, 0, -d], [L, -h / 2, d], [L + .1, 0, d], [L, h / 2, d], [L + .1, 0, d]], farbe);   // Platte mit Pfeilspitze
  for (const s of [-1, 1]) for (const y of [.03, -.025]) K.kiste(.1, L - .06 - (y < 0 ? .12 : 0), y - .012, y + .012, s * (d + .001) - .001, s * (d + .001) + .001, schrift);                  // zwei Schriftzeilen je Seite
  return K.geo(); }
function wwInit() { WW.M = { mast: new THREE.InstancedMesh(new THREE.CylinderGeometry(.04, .045, 2.45, 8).translate(0, 1.225, 0), new THREE.MeshLambertMaterial({ color: '#9aa0a5' }), WW_N),
    gelb: new THREE.InstancedMesh(wwSchild('#f2c200', '#1d1d1b'), ZUG_MAT, WW_N * 4), rot: new THREE.InstancedMesh(wwSchild('#c8102e', '#f4f4f0'), ZUG_MAT, WW_N * 2) };
  for (const m of Object.values(WW.M)) { m.count = 0; m.frustumCulled = false; m.castShadow = !coarse; scene.add(m); } }
function wwRichtungen(x, z) { const D = [];                                                                                                          // Richtungen der Wege beim Pfosten
  for (const S of roadSets) { if (x < S.x0 - 12 || x > S.x1 + 12 || z < S.z0 - 12 || z > S.z1 + 12) continue;
    for (let cx = Math.floor((x - 12) / 40); cx <= Math.floor((x + 12) / 40); cx++) for (let cz = Math.floor((z - 12) / 40); cz <= Math.floor((z + 12) / 40); cz++) { const a = S.rgrid.get(GK(cx, cz)); if (!a) continue;
      for (let q = 0; q < a.length; q += 2) { const rd = S.roads[a[q]], i = a[q + 1], P = rd.pts, x1 = P[i * 2], z1 = P[i * 2 + 1], dx = P[i * 2 + 2] - x1, dz = P[i * 2 + 3] - z1, l2 = dx * dx + dz * dz || 1, l = Math.sqrt(l2);
        const t = clamp(((x - x1) * dx + (z - z1) * dz) / l2, 0, 1); if (Math.hypot(x - x1 - dx * t, z - z1 - dz * t) > 10) continue; const s = rd.cum[i] + t * l, tx = dx / l, tz = dz / l;
        if (s > 3) D.push([-tx, -tz]); if (s < rd.len - 3) D.push([tx, tz]); } } }
  const O = []; for (const [dx, dz] of D) { const a = Math.atan2(dx, dz); if (O.length < 4 && !O.some(b => Math.abs(angDiff(a, b)) < .61)) O.push(a); }
  return O.length ? O : [0]; }
function wwLaden(px, pz) { const ix = Math.floor(px / REG), iz = Math.floor(pz / REG);
  for (let a = ix - 1; a <= ix + 1; a++) for (let b = iz - 1; b <= iz + 1; b++) { const k = a + '_' + b; if (WW.R.has(k)) continue; const dx = Math.max(a * REG - px, 0, px - (a + 1) * REG), dz = Math.max(b * REG - pz, 0, pz - (b + 1) * REG); if (Math.hypot(dx, dz) > WW_R + 200) continue;
    const R = regions.get(RK(a, b)); if (!R || R.state !== 'ready') continue; WW.R.set(k, 'laden');
    (typeof fetch === 'function' ? fetch('wegweiser/' + k + '.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => { WW.R.set(k, (d || []).map(e => ({ x: a * REG + e[0] / 10, z: b * REG + e[1] / 10, art: e[2] }))); }); } }
const _wwM = new THREE.Matrix4(), _wwQ = new THREE.Quaternion(), _wwP = new THREE.Vector3(), _wwS = new THREE.Vector3(1, 1, 1), _wwY = new THREE.Vector3(0, 1, 0);
function updWegweiser(dt, px, pz) { if (!started) return; WW.t += dt; if (WW.t < WW.nT) return; WW.nT = WW.t + 1; if (!WW.M) wwInit(); wwLaden(px, pz);
  const L = []; for (const v of WW.R.values()) if (Array.isArray(v)) for (const w of v) { const d = Math.abs(w.x - px) + Math.abs(w.z - pz); if (d < WW_R * 1.42 && Math.hypot(w.x - px, w.z - pz) < WW_R) L.push([Math.hypot(w.x - px, w.z - pz), w]); }
  L.sort((a, b) => a[0] - b[0]); const n = { mast: 0, gelb: 0, rot: 0 };
  for (const [, w] of L.slice(0, SPAR ? WW_N / 2 : WW_N)) { if (w.y === undefined) { w.y = H(w.x, w.z); w.dir = wwRichtungen(w.x, w.z); }
    _wwQ.identity(); _wwP.set(w.x, w.y, w.z); _wwM.compose(_wwP, _wwQ, _wwS); WW.M.mast.setMatrixAt(n.mast++, _wwM);
    w.dir.forEach((a, i) => { const art = w.art === 2 || (w.art === 3 && i === w.dir.length - 1) ? 'rot' : 'gelb'; if (n[art] >= (art === 'gelb' ? WW_N * 4 : WW_N * 2)) return;
      _wwQ.setFromAxisAngle(_wwY, a - Math.PI / 2); _wwP.set(w.x, w.y + 2.3 - i * .19, w.z); _wwM.compose(_wwP, _wwQ, _wwS); WW.M[art].setMatrixAt(n[art]++, _wwM); }); }   // Schild zeigt in Wegrichtung
  for (const k in WW.M) { WW.M[k].count = n[k]; WW.M[k].instanceMatrix.needsUpdate = true; } }
