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
