/* ============================================================ Helikopterflüge (genähert, nicht nach Daten)
   Landeplätze aus OpenStreetMap (helikopter/plaetze.json, pipeline/helipads.py: aeroway=helipad/heliport; Spitäler gesondert erkannt).
   Liegt ein Landeplatz bis 6 km von der Figur, kommt tagsüber und nachts im Abstand von 3 bis 8 Minuten (Echtzeit) ein Helikopter von einem Platz 8 bis 25 km entfernt
   (bei einem Spital bevorzugt von einem anderen Spital oder Heliport): senkrechtes Abheben auf 40 m, Steigflug auf 250 m über Grund, Reiseflug mit 55 m/s geradeaus
   (über Hindernisse mindestens 150 m über dem Gelände), Abbremsen ab 1,5 km, Landung (auf dem Dach, wenn der Platz über einem Gebäude liegt), 60 bis 120 s am Boden mit laufendem Rotor, dann Abflug in eine neue Richtung.
   Modell des Spielhelikopters (src/d_ent.js) in Rot mit weissem Streifen (genähert, keine Beschriftung), Rotor dreht; Positionslichter und Blitzlicht wie bei den Flugzeugen.
   Klang: Rotorschlag bis 3 km (src/klang.js). Höchstens ein Helikopter zugleich. */
const HK = { P: null, laden: false, H: null, nT: 60, t: 0 };
function hkLaden() { HK.laden = true; (typeof fetch === 'function' ? fetch('helikopter/plaetze.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => { HK.P = d && d.p ? d.p.map(([x, z, art]) => ({ x: x / 10, z: z / 10, art })) : []; }); }
function hkBoden(x, z) { const R = regions.get(RK(Math.floor(x / REG), Math.floor(z / REG))); return R && R.state === 'ready' ? H(x, z) : null; }
function hkLandeY(x, z) { const g = hkBoden(x, z); if (g === null) return null; const d = typeof dachHoeheAt === 'function' ? dachHoeheAt(x, z) : -Infinity; return d > g ? d : g; }   // Landeplatz auf dem Dach (Spitäler)
function hkNeu(px, pz) { const nah = HK.P.filter(p => Math.hypot(p.x - px, p.z - pz) < 6000); if (!nah.length) return; const ziel = nah[Math.random() * nah.length | 0];
  const L = HK.P.filter(p => { const d = Math.hypot(p.x - ziel.x, p.z - ziel.z); return d > 8000 && d < 25000; }); if (!L.length) return;
  const B = ziel.art === 1 ? L.filter(p => p.art !== 3) : L, start = (B.length ? B : L)[Math.random() * (B.length ? B : L).length | 0], gy = hkBoden(start.x, start.z), a = Math.atan2(ziel.x - start.x, ziel.z - start.z);
  if (!HK.M) { HK.M = new THREE.Group(); HK.M.add(new THREE.Mesh(vehGeo('heli', 0xc8202a), vehMat)); HK.rotor = new THREE.Mesh(rotorGeoAkt(), vehMat); HK.rotor.position.set(0, 3.25, .2); HK.M.add(HK.rotor);
    HK.blitz = []; for (const [f, x, y, z] of [[0, 1.1, 1.6, .6], [1, -1.1, 1.6, .6], [2, 0, 2.6, -5.2], [0, 0, .6, .4]]) { const sp = new THREE.Sprite(SCH_SCHEIN[f]); sp.position.set(x, y, z); sp.scale.setScalar(.012); HK.M.add(sp); if (f === 2 || y < 1) HK.blitz.push(sp); }   // Positionslichter, Blitz am Heck, rotes Drehlicht unten
    scene.add(HK.M); }
  const yz = hkBoden(ziel.x, ziel.z); HK.H = { x: start.x, z: start.z, y: (gy !== null ? gy : yz !== null ? yz : 500) + 250, a, v: 55, ziel, phase: 'flug', warte: 0, ab: false }; HK.M.visible = true; }   // Start schon in der Luft (weit weg)
function updHelikopter(dt, px, pz) { if (!started) return; if (!HK.laden) hkLaden(); if (!HK.P) return; HK.t += dt;
  if (!HK.H) { HK.nT -= dt; if (HK.nT <= 0) { HK.nT = 180 + Math.random() * 300; hkNeu(px, pz); } return; }
  const h = HK.H, g = hkBoden(h.x, h.z), boden = g !== null ? g : h.y - 250;
  if (h.phase === 'flug') { const zx = h.ziel.x - h.x, zz = h.ziel.z - h.z, d = Math.hypot(zx, zz); if (!h.ab) h.a += clamp(angDiff(h.a, Math.atan2(zx, zz)), -.3 * dt, .3 * dt);
    if (!h.ab && d < 1500) h.v = Math.max(8, 55 * d / 1500); if (!h.ab && d < 30) { h.phase = 'landen'; h.v = 0; }
    const vor = hkBoden(h.x + Math.sin(h.a) * 400, h.z + Math.cos(h.a) * 400), lz = !h.ab && d < 1500 ? hkLandeY(h.ziel.x, h.ziel.z) : null, soll = Math.max(boden, vor !== null ? vor : boden, lz !== null ? lz : -Infinity) + (h.ab || d > 1500 ? 250 : Math.max(40, 250 * d / 1500));   // über dem Gelände voraus
    h.y += clamp(soll - h.y, -6 * dt, 8 * dt); h.x += Math.sin(h.a) * h.v * dt; h.z += Math.cos(h.a) * h.v * dt;
    if (h.ab) { h.v = Math.min(55, h.v + 3 * dt); if (Math.hypot(h.x - px, h.z - pz) > 15000) { HK.H = null; HK.M.visible = false; return; } } }                           // nach dem Abflug weit weg: fertig
  else if (h.phase === 'landen') { const zg = hkLandeY(h.ziel.x, h.ziel.z); h.x += (h.ziel.x - h.x) * Math.min(1, dt); h.z += (h.ziel.z - h.z) * Math.min(1, dt); const yb = (zg !== null ? zg : boden) + .1;
    h.y = Math.max(yb, h.y - 3 * dt); if (h.y <= yb + .01) { h.phase = 'boden'; h.warte = 60 + Math.random() * 60; } }
  else if (h.phase === 'boden') { h.warte -= dt; if (h.warte <= 0) { h.phase = 'steigen'; h.sy = h.y; h.a += (Math.random() - .5) * 2.5; } }
  else if (h.phase === 'steigen') { h.y += 4 * dt; if (h.y > h.sy + 40) { h.phase = 'flug'; h.ab = true; h.v = 15; } }
  const neig = h.phase === 'flug' ? clamp(h.v / 55, 0, 1) * .12 : 0; HK.M.position.set(h.x, h.y, h.z); HK.M.rotation.set(neig, h.a, 0, 'YXZ'); HK.rotor.rotation.y += (h.phase === 'boden' ? 18 : 26) * dt; const ph = HK.t % 1.2; HK.blitz.forEach((sp, i) => sp.visible = i ? ph > .5 && ph < .62 : ph < .08); }   // Blitz und Drehlicht   // Nase leicht nach unten im Reiseflug
