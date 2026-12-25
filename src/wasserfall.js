/* ============================================================ Wasserfälle (wasserfall/faelle.json, erzeugt von pipeline/wasserfaelle.py aus OSM waterway/natural=waterfall, ODbL)
   In der Nähe der Figur (bis 1,4 km, Handy 0,9 km; höchstens 14 bzw. 6) liegt auf dem Gelände ein fliessendes Wasserband: vom OSM-Punkt 3 m bachaufwärts in Fliessrichtung
   (vom Gewässer, sonst steilster Abstieg) bergab, bis die OSM-Höhe erreicht ist oder das Gelände flach wird (höchstens 150 m). Breite nach OSM; Linien (z. B. Rheinfall)
   so breit wie die Linie; ohne Breitenangabe 2,5 bis 8 m nach Höhe, hohe Fälle (über 30 m) nach unten bis 1,8-fach breiter. Weiss-bläuliche Streifen ziehen bergab; unten Gischt. Das Höhenmodell hat ein 25-m-Gitter, darum liegt ein senkrechter Fall als steiles Band am Hang (genähert).
   Klang: Rauschen des nächsten Falls bis 400 m (src/klang.js klFall). */
const WF = { daten: null, laden: false, A: new Map(), t: 0 }, WF_R = coarse ? 900 : 1400, WF_MAX = coarse ? 6 : 14;
const WF_TEX = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'), im = g.createImageData(64, 256), r = rng32(4242), sp = [];
  for (let i = 0; i < 64; i++) sp.push(.55 + r() * .45);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 64; x++) { const k = (y * 64 + x) * 4, rand = Math.min(1, Math.abs(x - 31.5) / 31.5), s = sp[x] * (.75 + .25 * Math.sin(y / 256 * TAU * 3 + x * 1.7)) * (1 - Math.pow(rand, 6));   // Längsstreifen, Ränder weich
    im.data[k] = 235; im.data[k + 1] = 244; im.data[k + 2] = 248; im.data[k + 3] = Math.min(255, s * 235); }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
const WF_MAT = new THREE.MeshLambertMaterial({ color: '#f2f8fa', map: WF_TEX, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const WF_GISCHT = new THREE.SpriteMaterial({ map: SCH_SCHEIN[2].map, color: '#ffffff', transparent: true, opacity: .45, depthWrite: false });
function wfLaden() { if (WF.laden) return; WF.laden = true;
  (typeof fetch === 'function' ? fetch('wasserfall/faelle.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => { WF.daten = []; if (!d) return;
    for (const p of d.p) WF.daten.push({ x: p[0] / 10, z: p[1] / 10, h: p[2] / 10, w: p[3] / 10, rx: p[4] / 1000, rz: p[5] / 1000, name: p[6] });
    for (const l of d.l) { const x0 = l[0] / 10, z0 = l[1] / 10, x1 = l[2] / 10, z1 = l[3] / 10, L = Math.hypot(x1 - x0, z1 - z0) || 1; WF.daten.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, h: l[4] / 10, w: L, rx: -(z1 - z0) / L, rz: (x1 - x0) / L, linie: true, name: l[7] }); } }); }
const wfBoden = (x, z) => Math.max(H(x, z), waterLevel(x, z));
function wfBau(f) { let rx = f.rx, rz = f.rz;
  if (f.linie || (!rx && !rz)) { let best = 1e9, bx = 0, bz = 1; for (let k = 0; k < 16; k++) { const a = k * TAU / 16, ax = Math.sin(a), az = Math.cos(a); if (f.linie && Math.abs(ax * f.rx + az * f.rz) < .7) continue;   // Linie: quer dazu
      const y = wfBoden(f.x + ax * 10, f.z + az * 10); if (y < best) { best = y; bx = ax; bz = az; } } rx = bx; rz = bz; }                                                        // sonst steilster Abstieg
  const top = wfBoden(f.x - rx * 3, f.z - rz * 3), P = []; let s = -3, flach = 0;
  for (; s <= 150; s += 2) { const x = f.x + rx * s, z = f.z + rz * s, y = wfBoden(x, z); P.push([x, Math.min(y, P.length ? P[P.length - 1][1] : y), z]); const drop = top - y;   // nie bergauf
    if (s > 4 && f.h > 0 && drop >= f.h) break; if (s > 8) { const sl = (wfBoden(x - rx * 2, z - rz * 2) - y) / 2; flach = sl < .18 ? flach + 1 : 0; if (flach >= 2) break; } }                                                                  // Ende, wo das Gelände flach wird (das 25-m-Gitter erreicht hohe Fälle oft nicht)
  const fall0 = top - P[P.length - 1][1], w = f.w > 0 ? f.w : clamp(2 + fall0 / 40, 2.5, 8), pos = [], uv = [], idx = []; let v = 0;                     // ohne OSM-Breite: hohe Fälle breiter
  for (let i = 0; i < P.length; i++) { const [x, y, z] = P[i], ww = w * (fall0 > 30 ? 1 + .8 * i / Math.max(1, P.length - 1) : 1), qx = -rz * ww / 2, qz = rx * ww / 2;   // hoher Fall: Schleier wird nach unten breiter
    if (i) v += Math.hypot(x - P[i - 1][0], y - P[i - 1][1], z - P[i - 1][2]) / 6; pos.push(x - qx, y + .3, z - qz, x + qx, y + .3, z + qz); uv.push(0, v, w > 8 ? w / 4 : 1, v);
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, WF_MAT); m.renderOrder = 3; scene.add(m); const u = P[P.length - 1], sp = new THREE.Sprite(WF_GISCHT), gs = Math.max(4, Math.min(60, w * 1.3)); sp.position.set(u[0], u[1] + gs * .3, u[2]); sp.scale.set(gs, gs * .7, 1); scene.add(sp);
  return { m, sp, fall: Math.max(2, top - u[1]), w, ux: u[0], uz: u[2] }; }
function updWasserfall(dt, px, pz) { if (!started) return; wfLaden(); if (!WF.daten) return; WF.t += dt; WF_TEX.offset.y -= dt * .35;          // Streifen ziehen bergab
  const dunkel = nightMats.length ? nightMats[0].emissiveIntensity / .95 : 0; WF_GISCHT.opacity = .45 * (1 - .75 * Math.min(1, dunkel));
  if (WF.t > (WF.nT || 0)) { WF.nT = WF.t + 2;
    for (const [f, o] of WF.A) if (Math.hypot(f.x - px, f.z - pz) > WF_R + 300) { scene.remove(o.m); scene.remove(o.sp); o.m.geometry.dispose(); WF.A.delete(f); }
    const nah = WF.daten.filter(f => Math.abs(f.x - px) < WF_R && Math.abs(f.z - pz) < WF_R && !WF.A.has(f)).map(f => [Math.hypot(f.x - px, f.z - pz), f]).filter(q => q[0] < WF_R).sort((a, b) => a[0] - b[0]);
    for (const [, f] of nah) { if (WF.A.size >= (SPAR ? WF_MAX / 2 : WF_MAX)) break; const R = regions.get(RK(Math.floor(f.x / REG), Math.floor(f.z / REG))); if (!R || R.state !== 'ready') continue; WF.A.set(f, wfBau(f)); } } }
