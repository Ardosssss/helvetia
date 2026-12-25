/* ============================================================ Menschen auf Sitzbänken (genähert, nicht nach Daten)
   Tagsüber (8 bis 20 Uhr) sitzen auf rund einem Drittel der Bänke bis 70 m von der Figur (fester Zufall je Bank) eine oder zwei Personen, höchstens 10 (Handy 5).
   Bänke aus der Strassenmöblierung (src/moebel.js, BANK). Sitzhaltung: Oberschenkel waagrecht, Unterschenkel senkrecht, Hände im Schoss; dazu ein leichtes Atmen. */
const SITZ = { P: [], t: 0, nT: 0 }, SITZ_N = coarse ? 5 : 10;
function sitzInit() { const skins = [0xf0c8a8, 0xe6b594, 0xc98f6a, 0x9a6a48, 0x6e4a32], hairs = [0x2a1d14, 0x14110f, 0x6b4a2a, 0xb8925a, 0x8d8d8d, 0xd9d4c7], tops = [0x2f5d8a, 0x8a2f2f, 0x2f6a4a, 0xd9d4c7, 0x33363b, 0xc98a2b, 0x6a4a8a, 0x8d6e63], bots = [0x23262b, 0x3b4a66, 0x5a5348, 0x6b6f76], r = rng32(77);
  for (let i = 0; i < SITZ_N; i++) { const P = makeHuman({ skin: skins[r() * 5 | 0], hair: hairs[r() * 6 | 0], top: tops[r() * 8 | 0], bottom: bots[r() * 4 | 0], shoes: r() < .5 ? 0x1a1a1a : 0xe8e8e4, long: r() < .45 });
    P.g.scale.setScalar(.92 + r() * .14); P.hips.position.y = .53; for (const n of ['L', 'R']) { P['leg' + n].rotation.x = -Math.PI / 2; P['shin' + n].rotation.x = Math.PI / 2; P['arm' + n].rotation.x = -.35; P['fore' + n].rotation.x = -.9; }   // sitzen
    P.armL.rotation.z = -.12; P.armR.rotation.z = .12; P.sh.visible = false; P.g.visible = false; scene.add(P.g); SITZ.P.push({ P, bank: null, ph: r() * 6 }); } }
const sitzHash = b => { const h = Math.sin(b.x * 12.9898 + b.z * 78.233) * 43758.5453; return h - Math.floor(h); };
function updSitzende(dt, px, pz) { if (!started) return; if (!SITZ.P.length) sitzInit(); SITZ.t += dt; const tag = state.time >= 8 && state.time <= 20;
  for (const s of SITZ.P) if (s.bank) { s.ph += dt; s.P.hips.position.y = .53 + Math.sin(s.ph * 1.6) * .004; }                                         // atmen
  if (SITZ.t < SITZ.nT) return; SITZ.nT = SITZ.t + 1;
  const frei = new Set(); for (const s of SITZ.P) if (s.bank && (!tag || Math.hypot(s.bank.x - px, s.bank.z - pz) > 90 || ![...BANK.values()].some(L => L.includes(s.bank)))) { s.bank = null; s.P.g.visible = false; }
  if (!tag) return; const besetzt = new Set(SITZ.P.filter(s => s.bank).map(s => s.bank.k));
  const B = []; for (const L of BANK.values()) for (const b of L) { const d = Math.hypot(b.x - px, b.z - pz); if (d < 70 && sitzHash(b) < .34) B.push([d, b]); } B.sort((a, b) => a[0] - b[0]);
  for (const [, b] of B) { const h = sitzHash(b), zwei = h < .09; for (const seite of zwei ? [-1, 1] : [h * 30 % 2 < 1 ? -1 : 1]) { const k = b.x + ',' + b.z + ',' + seite; if (besetzt.has(k)) continue;
      const s = SITZ.P.find(q => !q.bank); if (!s) return; const ox = Math.cos(b.a) * .42 * seite, oz = -Math.sin(b.a) * .42 * seite;                       // Platz links oder rechts auf der Bank
      s.bank = { x: b.x, z: b.z, k }; besetzt.add(k); s.P.g.position.set(b.x + ox - Math.sin(b.a) * .02, b.y, b.z + oz - Math.cos(b.a) * .02); s.P.g.rotation.set(0, b.a, 0); s.P.g.visible = true; } } }
/* ============================================================ Kinder auf Spielplätzen (genähert, nicht nach Daten)
   Von 9 bis 19 Uhr spielen bei den Spielgeräten der Strassenmöblierung (src/moebel.js, SPIEL) bis 60 m von der Figur 1 bis 3 Kinder je Spielplatz (fester Zufall), höchstens 8 (Handy 4):
   Sie gehen um die Geräte, bleiben stehen oder sitzen im Sandkasten. Kleine Figuren (0,5- bis 0,65-fach), Kleidung bunt. */
const KIND = { P: [], t: 0, nT: 0 }, KIND_N = coarse ? 4 : 8;
function kindInit() { const skins = [0xf0c8a8, 0xe6b594, 0xc98f6a, 0x9a6a48, 0x6e4a32], tops = [0xd7262b, 0xf4c400, 0x1f7ac2, 0x2d8a4e, 0xe0602a, 0x8e2fa0, 0xf2f2ee], bots = [0x23262b, 0x3b4a66, 0x1f7ac2, 0xd36a8a], r = rng32(99);
  for (let i = 0; i < KIND_N; i++) { const P = makeHuman({ skin: skins[r() * 5 | 0], hair: r() < .5 ? 0x6b4a2a : 0xb8925a, top: tops[r() * 7 | 0], bottom: bots[r() * 4 | 0], shoes: tops[r() * 7 | 0], long: r() < .5 });
    P.g.scale.setScalar(.5 + r() * .15); P.g.visible = false; scene.add(P.g); KIND.P.push({ P, platz: null, x: 0, z: 0, a: 0, tx: 0, tz: 0, t: 0, sitz: false, ph: r() * 6 }); } }
function kindSitzen(P, an) { P.hips.position.y = an ? .25 : .93; for (const n of ['L', 'R']) { P['leg' + n].rotation.x = an ? -Math.PI / 2 : 0; P['shin' + n].rotation.x = an ? .15 : 0; } }   // im Sand sitzen: Beine nach vorn
function updKinder(dt, px, pz) { if (!started) return; if (!KIND.P.length) kindInit(); KIND.t += dt; const tag = state.time >= 9 && state.time <= 19;
  for (const k of KIND.P) { if (!k.platz) continue; k.t -= dt;
    if (k.t <= 0) { const q = Math.random(), g = k.platz.G[Math.random() * k.platz.G.length | 0]; k.sitz = false; kindSitzen(k.P, false);
      if (q < .6) { k.tx = g.x + (Math.random() - .5) * 5; k.tz = g.z + (Math.random() - .5) * 5; k.t = 4 + Math.random() * 6; } else if (g.n === 'sandkasten' && q < .85) { k.x = k.tx = g.x + (Math.random() - .5); k.z = k.tz = g.z + (Math.random() - .5); k.sitz = true; kindSitzen(k.P, true); k.t = 10 + Math.random() * 15; } else { k.tx = k.x; k.tz = k.z; k.t = 2 + Math.random() * 4; } }
    const dx = k.tx - k.x, dz = k.tz - k.z, d = Math.hypot(dx, dz), v = d > .2 && !k.sitz ? 1.1 : 0; if (v) { k.x += dx / d * v * dt; k.z += dz / d * v * dt; k.a += angDiff(k.a, Math.atan2(dx, dz)) * Math.min(1, dt * 6); }
    k.ph += dt * (v ? 9 : 2); animHuman(k.P, k.ph, v ? 1 : 0, false, false); if (k.sitz) kindSitzen(k.P, true); k.P.g.position.set(k.x, H(k.x, k.z), k.z); k.P.g.rotation.y = k.a; }
  if (KIND.t < KIND.nT) return; KIND.nT = KIND.t + 1.5;
  for (const k of KIND.P) if (k.platz && (!tag || Math.hypot(k.platz.x - px, k.platz.z - pz) > 80)) { k.platz = null; k.P.g.visible = false; kindSitzen(k.P, false); }
  if (!tag) return; const G = []; for (const L of SPIEL.values()) for (const g of L) if (Math.hypot(g.x - px, g.z - pz) < 60) G.push(g);
  const plaetze = []; for (const g of G) { let p = plaetze.find(q => Math.hypot(q.x - g.x, q.z - g.z) < 18); if (!p) plaetze.push(p = { x: g.x, z: g.z, G: [] }); p.G.push(g); }   // Geräte zu Spielplätzen gruppieren
  for (const p of plaetze) { const soll = 1 + (sitzHash(p) * 3 | 0), da = KIND.P.filter(k => k.platz && Math.hypot(k.platz.x - p.x, k.platz.z - p.z) < 18).length;
    for (let i = da; i < soll; i++) { const k = KIND.P.find(q => !q.platz); if (!k) return; const g = p.G[i % p.G.length]; k.platz = p; k.x = k.tx = g.x + (Math.random() - .5) * 4; k.z = k.tz = g.z + (Math.random() - .5) * 4; k.t = 0; k.P.g.visible = true; } } }
/* ============================================================ Wartende an Bushaltestellen (genähert, nicht nach Daten)
   Von 6 bis 22 Uhr stehen an den Haltestellen bis 80 m von der Figur 1 bis 3 Personen beim Schild (fester Zufall), höchstens 8 (Handy 4). Hält ein Bus (src/d_ent.js, t.halt),
   gehen sie zu ihm und steigen ein; danach bleibt die Haltestelle 1 bis 3 Minuten leer. */
const BW = { P: [], t: 0, nT: 0, leer: new Map() }, BW_N = coarse ? 4 : 8;
function bwInit() { const skins = [0xf0c8a8, 0xe6b594, 0xc98f6a, 0x9a6a48, 0x6e4a32], tops = [0x2f5d8a, 0x8a2f2f, 0x2f6a4a, 0xd9d4c7, 0x33363b, 0xc98a2b, 0x6a4a8a, 0x8d6e63], bots = [0x23262b, 0x3b4a66, 0x5a5348, 0x6b6f76], r = rng32(55);
  for (let i = 0; i < BW_N; i++) { const P = makeHuman({ skin: skins[r() * 5 | 0], hair: [0x2a1d14, 0x6b4a2a, 0xb8925a, 0x8d8d8d][r() * 4 | 0], top: tops[r() * 8 | 0], bottom: bots[r() * 4 | 0], shoes: 0x1a1a1a, long: r() < .45 });
    P.g.scale.setScalar(.92 + r() * .14); P.g.visible = false; scene.add(P.g); BW.P.push({ P, h: null, x: 0, z: 0, a: 0, ziel: null, ph: r() * 6 }); } }
function updBuswartende(dt, px, pz) { if (!started) return; if (!BW.P.length) bwInit(); BW.t += dt; const tag = state.time >= 6 && state.time <= 22;
  for (const w of BW.P) { if (!w.h) continue;
    if (!w.ziel) { const bus = traffic.find(t => t.live && t.kind === 'bus' && t.halt === w.h && t.wait > 0); if (bus) w.ziel = bus; }                        // Bus hält: einsteigen
    if (w.ziel) { const b = w.ziel, dx = b.x - w.x, dz = b.z - w.z, d = Math.hypot(dx, dz); if (!b.live || d > 25) { w.ziel = null; }
      else if (d < 1.4) { w.P.g.visible = false; BW.leer.set(w.h, BW.t + 60 + Math.random() * 120); w.h = null; w.ziel = null; continue; }
      else { w.x += dx / d * 1.3 * dt; w.z += dz / d * 1.3 * dt; w.a = Math.atan2(dx, dz); w.ph += dt * 6; animHuman(w.P, w.ph, 1, false, false); } }
    else { w.ph += dt; animHuman(w.P, 0, 0, false, false); }
    w.P.g.position.set(w.x, ground(w.x, w.z, w.h ? w.h.y + 1 : 1e4), w.z); w.P.g.rotation.y = w.a; }
  if (BW.t < BW.nT) return; BW.nT = BW.t + 1.5;
  for (const w of BW.P) if (w.h && (!tag || Math.hypot(w.h.x - px, w.h.z - pz) > 100) && !w.ziel) { w.h = null; w.P.g.visible = false; }
  if (!tag) return; const H0 = []; for (const L of BUS_HALT.values()) for (const h of L) if (h.x !== undefined && Math.hypot(h.x - px, h.z - pz) < 80 && !(BW.leer.get(h) > BW.t)) H0.push([Math.hypot(h.x - px, h.z - pz), h]);
  H0.sort((a, b) => a[0] - b[0]);
  for (const [, h] of H0) { const soll = 1 + (sitzHash(h) * 3 | 0), da = BW.P.filter(w => w.h === h).length;
    for (let i = da; i < soll; i++) { const w = BW.P.find(q => !q.h); if (!w) return; roadPos(h.rd, h.s, _ep); const nx = -_ep.tz * h.dir, nz = _ep.tx * h.dir;   // neben dem Schild, zur Strasse gewandt
      w.h = h; w.ziel = null; w.x = h.x + _ep.tx * (i - 1) * .9 + nx * .3; w.z = h.z + _ep.tz * (i - 1) * .9 + nz * .3; w.a = Math.atan2(-nx, -nz) + (Math.random() - .5) * .8; w.P.g.visible = true; } } }
