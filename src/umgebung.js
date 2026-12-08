/* ============================================================ Umgebung der Gemeinde Beromünster aus Geodaten (ort/umgebung.json, erzeugt von pipeline/umgebung.py)
   Pools (OpenStreetMap, sonst erkannt im Luftbild SWISSIMAGE, Wasserfarbe aus dem Luftbild), Sträucher und Hecken (swissSURFACE3D minus swissALTI3D, grün im Luftbild;
   Hecken auch aus OSM), Spielplätze (Lage und Fläche aus OSM, Geräte nach Grösse genähert), Bänke und Picknicktische (OSM), Obstgärten (OSM: Bäume darin als Obstbäume).
   Gebaut je 200-m-Feld, sobald die Figur näher als UMG_SICHT ist. Keine Kollision: Sträucher, Pools und Spielgeräte halten die Fahrbahn nicht auf. */
const UMG_SICHT = coarse ? 260 : 380, UMG_F = 200;                   // Handy: kürzere Sichtweite
let UMG = null;
const umgBereit = (typeof fetch === 'function' ? fetch('ort/umgebung.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => {
  if (!d) return null; const F = new Map(), zelle = (x, z) => { const k = Math.floor(x / UMG_F) + ',' + Math.floor(z / UMG_F); let c = F.get(k); if (!c) F.set(k, c = { k, x: (Math.floor(x / UMG_F) + .5) * UMG_F, z: (Math.floor(z / UMG_F) + .5) * UMG_F, pools: [], busch: [], spiel: [], bank: [], ms: null }); return c; };
  for (const p of d.pools || []) zelle(p.x, p.z).pools.push(p);
  for (const b of d.busch || []) zelle(b[0], b[1]).busch.push(b);
  for (const s of d.spielplaetze || []) zelle(s.x, s.z).spiel.push(s);
  for (const b of d.baenke || []) zelle(b[0], b[1]).bank.push(b);
  const obst = (d.obst || []).map(p => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { p, x0, x1, z0, z1 }; });
  UMG = { F, obst, bf64: d.baumfarbe || {}, bf: new Map(), n: { pools: (d.pools || []).length, busch: (d.busch || []).length, spiel: (d.spielplaetze || []).length, bank: (d.baenke || []).length, obst: obst.length } };
  for (const R of regions.values()) if (R.tr) for (const C of R.tr.ch) if (C.ms) C.lod = 0;          // Bäume neu bauen: Obstbäume erkennen
  return UMG; });
function umgBaumFarbe(R, idx) {         // { c: Kronenfarbe aus dem Luftbild (Faktor zur mittleren Kronenfarbe der Gemeinde), r: Kronenradius aus dem Höhenmodell } oder null
  if (!UMG) return null; const k = R.ix + '_' + R.iz; let m = UMG.bf.get(k);
  if (!m) { m = new Map(); UMG.bf.set(k, m); const b = UMG.bf64[k]; if (b) { const s = atob(b); for (let i = 0; i + 5 < s.length; i += 6) { const n = s.charCodeAt(i) | s.charCodeAt(i + 1) << 8 | s.charCodeAt(i + 2) << 16, v = s.charCodeAt(i + 3) | s.charCodeAt(i + 4) << 8;
      m.set(n, { c: new THREE.Color(.55 + (v & 31) / 31 * 1.05, .55 + (v >> 5 & 31) / 31 * 1.05, .55 + (v >> 10 & 31) / 31 * 1.05), r: s.charCodeAt(i + 5) / 4 }); } } }   // r: gemessener Kronenradius (m), 0 = unbekannt
  return m.get(idx) || null; }
function umgObst(x, z) {                // liegt (x, z) in einem Obstgarten (OSM)?
  if (!UMG) return false;
  for (const o of UMG.obst) { if (x < o.x0 || x > o.x1 || z < o.z0 || z > o.z1) continue; let ins = false; const P = o.p;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) ins = !ins;
    if (ins) return true; }
  return false; }
const umgWasserMat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x7a8a90 });
const umgBlattTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#d4d4d4'; g.fillRect(0, 0, w, h);                 // Laub: helle und dunkle Blätter, Lücken
  for (let i = 0; i < 900; i++) { const x = h2(i, 1) * w, y = h2(i, 2) * h, r = 1.5 + h2(i, 3) * 3.5, v = 125 + h2(i, 4) * 130 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(x, y, r, r * .55, h2(i, 5) * 3.14, 0, TAU); g.fill(); }
  for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(20,24,18,.32)'; g.beginPath(); g.arc(h2(i, 7) * w, h2(i, 8) * h, 1 + h2(i, 9) * 2.5, 0, TAU); g.fill(); } }, true);
umgBlattTex.repeat.set(3, 2);
const umgBuschMat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, map: umgBlattTex });
const umgBuschGeo = (() => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, nr = g.attributes.normal;   // Strauch: unregelmässige Kugel, unten abgeflacht, weich beleuchtet
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + (h2(Math.round(x * 9) + 7, Math.round(z * 9) + Math.round(y * 9) * 3) - .5) * .28;
    p.setXYZ(i, x * n, Math.max(-.35, y) * n * .5 + .5, z * n); nr.setXYZ(i, x * .8, y * .8 + .45, z * .8); }       // Normalen nach aussen und oben: Volumen statt Facetten
  const col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const y = p.getY(i), f = (.62 + y * .42) * (.88 + h2(Math.round(p.getX(i) * 20) + 5, Math.round(p.getZ(i) * 20) + Math.round(y * 20) * 41) * .24); col[i * 3] = f * .95; col[i * 3 + 1] = f; col[i * 3 + 2] = f * .9; }   // unten dunkler, oben heller; Flecken nach Lage (gleiche Ecke, gleiche Farbe)
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); nr.needsUpdate = true; return g; })();
const UMG_GRUEN = ['#4f6e3a', '#5a7a3f', '#46663a', '#3f5d36', '#62803f', '#557341'].map(c => new THREE.Color(c));
function umgFarbe(hex, def) { return typeof hex === 'string' && /^#[0-9a-f]{6}$/i.test(hex) ? hex : def; }
// Teile eines Geräts in lokalen Koordinaten (x quer, z längs), gedreht um a und verschoben nach (X, Y, Z) relativ zur Feldmitte
function umgTeile(out, X, Y, Z, a) { const M = TM(X, Y, Z, 1, 1, 1, 0, -a, 0);
  return (geom, col, lx, ly, lz, rx = 0, ry = 0, rz = 0) => out.push([geom, col, M.clone().multiply(TM(lx, ly, lz, 1, 1, 1, rx, ry, rz))]); }
const UB = (w, h, d) => new THREE.BoxGeometry(w, h, d), UC = (r, h, n = 10) => new THREE.CylinderGeometry(r, r, h, n);
function umgGeraet(out, name, X, Y, Z, a, seed) {
  const t = umgTeile(out, X, Y, Z, a), holz = '#8a6a48', metall = ['#3f6f9e', '#b8452e', '#2f8a4e', '#d9a326'][seed % 4], sitz = ['#c8372d', '#e0a82e', '#2a6fb0'][seed % 3];
  t(UC(1.6, .03, 16), '#b59a6a', 0, .015, 0);                                                  // Fallschutz: Holzschnitzel/Sand
  if (name === 'sandkasten') { for (const [x, z, w, d] of [[0, 1.3, 2.8, .12], [0, -1.3, 2.8, .12], [1.3, 0, .12, 2.5], [-1.3, 0, .12, 2.5]]) t(UB(w, .3, d), holz, x, .15, z); t(UB(2.5, .1, 2.5), '#dcc895', 0, .1, 0); }
  else if (name === 'schaukel') { for (const s of [-1, 1]) { t(UB(.12, 2.6, .12), metall, s * 1.6, 1.25, -.55, .22, 0, 0); t(UB(.12, 2.6, .12), metall, s * 1.6, 1.25, .55, -.22, 0, 0); }
    t(UB(3.4, .12, .12), metall, 0, 2.45, 0); for (const s of [-.65, .65]) { t(UB(.02, 1.95, .02), '#555', s - .2, 1.45, 0); t(UB(.02, 1.95, .02), '#555', s + .2, 1.45, 0); t(UB(.5, .05, .2), sitz, s, .48, 0); } }
  else if (name === 'rutsche') { for (const [x, z] of [[-.55, -.55], [.55, -.55], [-.55, .55], [.55, .55]]) t(UB(.1, 2.4, .1), holz, x, 1.2, z); t(UB(1.2, .08, 1.2), holz, 0, 1.4, 0);
    t(new THREE.ConeGeometry(.95, .8, 4), sitz, 0, 2.8, 0, 0, Math.PI / 4, 0); t(UB(.55, .06, 2.9), metall, 0, .78, 1.85, .5, 0, 0); for (const s of [-.3, .3]) t(UB(.05, .25, 2.9), metall, s, .9, 1.85, .5, 0, 0);
    for (let k = 0; k < 5; k++) t(UB(.5, .04, .06), holz, 0, .25 + k * .28, -.75 - k * .06); }
  else if (name === 'klettergeruest') { const b = 1.2, h = 2.1; for (const [x, z] of [[-b, -b], [b, -b], [-b, b], [b, b]]) t(UB(.07, h, .07), metall, x, h / 2, z);
    for (const y of [.7, 1.4, h]) { t(UB(2 * b, .06, .06), metall, 0, y, -b); t(UB(2 * b, .06, .06), metall, 0, y, b); t(UB(.06, .06, 2 * b), metall, -b, y, 0); t(UB(.06, .06, 2 * b), metall, b, y, 0); }
    t(new THREE.BoxGeometry(2 * b, .04, 2 * b), '#6b4d34', 0, 1.4, 0); }
  else if (name === 'wippe') { t(UB(.3, .5, .3), holz, 0, .25, 0); t(UB(.25, .07, 3.2), sitz, 0, .55, 0, .12, 0, 0); for (const s of [-1.3, 1.3]) t(UB(.35, .35, .05), '#333', 0, .75 + s * .1, s); }
  else if (name === 'federtier') { t(UC(.06, .45, 8), '#333', 0, .22, 0); t(UB(.3, .35, .7), sitz, 0, .62, 0); t(UB(.25, .25, .2), sitz, 0, .85, .32); }
  else if (name === 'karussell') { t(UC(1.1, .08, 18), metall, 0, .3, 0); t(UC(.06, 1, 8), '#444', 0, .8, 0); for (let k = 0; k < 4; k++) t(UB(.04, .04, 2.1), '#444', 0, 1.0, 0, 0, k * Math.PI / 4, 0); }
}
function umgBank(out, X, Y, Z, a, tisch) { const t = umgTeile(out, X, Y, Z, a), holz = '#8b6a46', fuss = '#4a4d50';
  if (tisch) { t(UB(1.8, .06, .8), holz, 0, .75, 0); for (const s of [-.75, .75]) { t(UB(1.8, .05, .3), holz, 0, .45, s); t(UB(.08, .75, .08), fuss, -.7, .37, s * .3); t(UB(.08, .75, .08), fuss, .7, .37, s * .3); } return; }
  t(UB(1.7, .05, .42), holz, 0, .45, 0); t(UB(1.7, .38, .05), holz, 0, .72, -.2, -.15, 0, 0); for (const s of [-.75, .75]) { t(UB(.06, .45, .42), fuss, s, .22, 0); t(UB(.06, .5, .05), fuss, s, .6, -.19); } }
function umgPool(out, wasser, p, cx, cz) {
  const X = p.x - cx, Z = p.z - cz, a = p.a || 0, ca = Math.cos(a), sa = Math.sin(a), L = p.l, B = p.b, f = umgFarbe(p.f, '#67bcd4');
  let y = 1e9; for (const [u, v] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5], [0, 0]]) y = Math.min(y, H(p.x + ca * u * L - sa * v * B, p.z + sa * u * L + ca * v * B));
  if (p.rund) { const r = (L + B) / 4, t = umgTeile(out, X, y, Z, 0); t(new THREE.CylinderGeometry(r, r, 1.15, 28, 1, true), '#8fa6b8', 0, .575, 0); t(new THREE.TorusGeometry(r, .05, 5, 28), '#e8eef2', 0, 1.15, 0, Math.PI / 2, 0, 0);
    const tw = umgTeile(wasser, X, y, Z, 0); tw(new THREE.CircleGeometry(r - .04, 28), f, 0, 1.0, 0, -Math.PI / 2, 0, 0); return; }
  const t = umgTeile(out, X, y, Z, a), c = .32, st = '#d9d5cc';                                             // eingelassen: Beckenrand aus Platten, Wasser knapp darunter
  t(UB(L + 2 * c, .14, c), st, 0, .07, -(B / 2 + c / 2)); t(UB(L + 2 * c, .14, c), st, 0, .07, B / 2 + c / 2); t(UB(c, .14, B), st, -(L / 2 + c / 2), .07, 0); t(UB(c, .14, B), st, L / 2 + c / 2, .07, 0);
  umgTeile(wasser, X, y, Z, a)(new THREE.PlaneGeometry(L, B), f, 0, .1, 0, -Math.PI / 2, 0, 0); }
function umgZelle(c) { const out = [], wasser = [], ms = [];
  for (const p of c.pools) umgPool(out, wasser, p, c.x, c.z);
  for (const s of c.spiel) {                                                                                   // Sand-/Kiesflächen aus dem Luftbild, Hüpfspiel auf dem Pausenplatz
    for (const P of s.sand || []) { if (P.length < 4) continue; let mx = 0, mz = 0; for (const [x, z] of P) { mx += x; mz += z; } mx /= P.length; mz /= P.length;
      const sh = new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x - c.x, -(z - c.z)))); out.push([new THREE.ShapeGeometry(sh), '#d6c38f', TM(0, H(mx, mz) + .04, 0, 1, 1, 1, -Math.PI / 2, 0, 0)]); }
    for (const [x, z, a] of s.markierung || []) { const t = umgTeile(out, x - c.x, H(x, z) + .015, z - c.z, a);
      [[0, 0], [0, 1], [-.5, 2], [.5, 2], [0, 3], [-.5, 4], [.5, 4], [0, 5]].forEach(([u, v], k) => t(UB(.46, .02, .46), k % 2 ? '#f2f0e6' : '#e8c84a', u, 0, (v - 2.5) * .5)); } }
  for (const s of c.spiel) (s.geraete || []).forEach(([name, x, z, a], k) => umgGeraet(out, name, x - c.x, H(x, z), z - c.z, a || 0, (h2(Math.round(x), Math.round(z)) * 97 | 0) + k));
  for (const [x, z, tisch] of c.bank) { const h = nearRoad(x, z, 9, 25); const a = h ? Math.atan2(h.z - z, h.x - x) - Math.PI / 2 : h2(Math.round(x * 3), Math.round(z * 3)) * TAU; umgBank(out, x - c.x, H(x, z), z - c.z, -a + Math.PI, tisch); }
  if (out.length) { const m = new THREE.Mesh(merge(out), zPropMat); m.position.set(c.x, 0, c.z); m.castShadow = m.receiveShadow = true; ms.push(m); }
  if (wasser.length) { const m = new THREE.Mesh(merge(wasser), umgWasserMat); m.position.set(c.x, 0, c.z); m.receiveShadow = true; ms.push(m); }
  if (c.busch.length) { const im = new THREE.InstancedMesh(umgBuschGeo, umgBuschMat, c.busch.length);
    c.busch.forEach(([x, z, h, art], i) => { const r = art ? .95 : Math.min(1.4, .5 + h * .28), y = H(x, z), s = h2(Math.round(x * 7), Math.round(z * 7));
      im.setMatrixAt(i, TM(x - c.x, y - .12, z - c.z, r * (.85 + s * .3), Math.max(.6, art === 2 ? 1.3 : h), r * (.85 + (1 - s) * .3), 0, s * TAU, 0)); im.setColorAt(i, UMG_GRUEN[(s * 60 | 0) % UMG_GRUEN.length]); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.position.set(c.x, 0, c.z); im.castShadow = true; im.receiveShadow = true; ms.push(im); }
  for (const m of ms) scene.add(m); c.ms = ms; }
function umgFrei(c) { if (!c.ms) return; for (const m of c.ms) { scene.remove(m); m.geometry !== umgBuschGeo && m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); } c.ms = null; }
let _umgT = 0;
function updUmgebung(px, pz) { if (!UMG) return; const now = performance.now(); if (now - _umgT < 400) return; _umgT = now; let neu = 0;
  for (const c of UMG.F.values()) { const d = Math.hypot(c.x - px, c.z - pz);
    if (d > UMG_SICHT + 180) { if (c.ms) umgFrei(c); continue; }
    if (d < UMG_SICHT && !c.ms && neu < 3) { const R = regions.get(RK(Math.floor(c.x / REG), Math.floor(c.z / REG))); if (!R || R.state !== 'ready') continue; umgZelle(c); neu++; } } }
