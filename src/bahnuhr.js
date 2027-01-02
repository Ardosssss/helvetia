/* ============================================================ Bahnhofsuhren
   Die Schweizer Bahnhofsuhr (Hans Hilfiker, 1944): weisses Zifferblatt ohne Zahlen, nur kräftige schwarze Stunden- und feinere Minutenstriche,
   dicke Stunden- und Minutenzeiger, roter Sekundenzeiger mit rotem Endkreis. Standorte aus OpenStreetMap (amenity=clock, display!=digital,
   bis 80 m von einem Bahnhof/Haltepunkt: pipeline/../find_clocks2.py → media/bahnuhr.json, 310 landesweit). Mast 3,2 m hoch, immer zur Kamera
   gedreht (Ausrichtung im Original meist beidseitig an der Perronkante, hier genähert als freistehende, allseitig lesbare Uhr). Sichtweite 260 m. */
const BU = { P: null, grid: new Map(), M: null, t: 0 };
const BU_SICHT = 260, BU_MAX = 24, BU_H = 3.2, BU_R = .42;
function buBlatt() { return canvasTex(256, 256, (g) => { const c = 128; g.fillStyle = '#f5f5f2'; g.beginPath(); g.arc(c, c, 124, 0, TAU); g.fill();
  g.strokeStyle = '#1c1e20'; g.lineWidth = 5; g.beginPath(); g.arc(c, c, 120, 0, TAU); g.stroke();
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, gross = i % 5 === 0; g.save(); g.translate(c, c); g.rotate(a); g.fillStyle = '#161719'; g.fillRect(gross ? -5 : -1.6, -116, gross ? 10 : 3.2, gross ? 26 : 13); g.restore(); } }); }
function buInit() { const kreis = new THREE.CircleGeometry(BU_R, 32), ring = new THREE.TorusGeometry(BU_R, .03, 8, 32);   // schmaler Kunststoffring ums Zifferblatt, kaschiert die Kante
  const mast = new THREE.CylinderGeometry(.045, .06, BU_H, 8); mast.translate(0, BU_H / 2, 0);
  const zeiger = new THREE.BoxGeometry(1, 1, .02); zeiger.translate(0, .5, 0);
  const sek = new THREE.BoxGeometry(.016, BU_R * .95, .012); sek.translate(0, BU_R * .475, .01);
  BU.M = { blatt: new THREE.InstancedMesh(kreis, new THREE.MeshBasicMaterial({ map: buBlatt(), side: THREE.DoubleSide }), BU_MAX),
    ring: new THREE.InstancedMesh(ring, new THREE.MeshLambertMaterial({ color: 0x2b2d2f }), BU_MAX),
    mast: new THREE.InstancedMesh(mast, new THREE.MeshLambertMaterial({ color: 0x3a3d3f }), BU_MAX),
    zeiger: new THREE.InstancedMesh(zeiger, new THREE.MeshLambertMaterial({ color: 0x141414 }), BU_MAX * 2),
    sek: new THREE.InstancedMesh(sek, new THREE.MeshLambertMaterial({ color: 0xc81e1e }), BU_MAX) };
  for (const k of Object.values(BU.M)) { k.count = 0; k.frustumCulled = false; scene.add(k); }
}
async function buLaden() { try { BU.P = await getJSON('media/bahnuhr.json'); } catch (e) { BU.P = []; return; }
  for (const [x, z] of BU.P) { const k = Math.floor(x / 500) + ',' + Math.floor(z / 500); let a = BU.grid.get(k); if (!a) BU.grid.set(k, a = []); a.push([x, z]); } }
buLaden();
const _buM = new THREE.Matrix4(), _buQ = new THREE.Quaternion(), _buP = new THREE.Vector3(), _buS = new THREE.Vector3(1, 1, 1), _buE = new THREE.Euler(0, 0, 0, 'YXZ');
function updBahnuhr(px, pz) { if (!started || !BU.P) return; if (!BU.M) buInit(); const now = performance.now(); if (now - BU.t < 200) return; BU.t = now;
  const L = []; for (let i = Math.floor((px - BU_SICHT) / 500); i <= Math.floor((px + BU_SICHT) / 500); i++) for (let j = Math.floor((pz - BU_SICHT) / 500); j <= Math.floor((pz + BU_SICHT) / 500); j++) { const a = BU.grid.get(i + ',' + j); if (a) for (const [x, z] of a) { const d = Math.hypot(x - px, z - pz); if (d < BU_SICHT && L.length < BU_MAX) L.push([x, z, d]); } }
  L.sort((a, b) => a[2] - b[2]); const t = state.time, st = t % 12, mi = (t * 60) % 60, se = (t * 3600) % 60;
  for (const k of Object.keys(BU.M)) BU.M[k].count = 0; let n = 0;
  for (const [x, z] of L) { const y = H(x, z), a = Math.atan2(px - x, pz - z); _buQ.setFromAxisAngle(_buP.set(0, 1, 0), a);
    _buM.compose(_buP.set(x, y, z), _buQ, _buS); BU.M.mast.setMatrixAt(n, _buM);
    _buP.set(x, y + BU_H + BU_R, z); _buM.compose(_buP, _buQ, _buS); BU.M.blatt.setMatrixAt(n, _buM); BU.M.ring.setMatrixAt(n, _buM);
    const fx = Math.sin(a), fz = Math.cos(a), setHand = (mesh, idx, wink, w, l, o) => { _buE.set(0, a, -wink * TAU); _buQ.setFromEuler(_buE); _buM.compose(_buP.set(x + fx * o, y + BU_H + BU_R, z + fz * o), _buQ, _buS.set(w, l, 1)); mesh.setMatrixAt(idx, _buM); _buS.set(1, 1, 1); };
    setHand(BU.M.zeiger, n * 2, st / 12, .05, BU_R * .5, .012); setHand(BU.M.zeiger, n * 2 + 1, mi / 60, .035, BU_R * .85, .016);
    setHand(BU.M.sek, n, se / 60, 1, 1, .02); n++; }
  for (const k of ['mast', 'blatt', 'ring', 'sek']) { BU.M[k].count = n; BU.M[k].instanceMatrix.needsUpdate = true; } BU.M.zeiger.count = n * 2; BU.M.zeiger.instanceMatrix.needsUpdate = true; }
