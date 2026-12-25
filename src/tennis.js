/* ============================================================ Tennis auf den Plätzen (genähert, nicht nach Daten)
   Auf den Tennisplätzen (OSM leisure=pitch, sport=tennis; Netze wie in src/freizeit.js im Raster je 18 × 36 m) bis 120 m von der Figur (Handy 80 m) spielen von 8 bis 21 Uhr
   auf bis zu 2 Plätzen (Handy 1, nicht im Sparbetrieb; fester Zufall je Platz: jeder zweite) je zwei Spieler ein Einzel. Der Ball fliegt im Bogen übers Netz (1,1 bis 1,6 s),
   der Rückspieler läuft seitlich zum Treffpunkt und schlägt mit Armschwung; nach 3 bis 12 Schlägen geht ein Ball ins Netz, dann Aufschlag von der Grundlinie.
   Kleidung weiss oder hell, Ball gelb. Ohne Kollision mit der Figur. */
const TNS = { C: [], t: 0, nT: 0, pool: null, ball: null, klang: [] };                                // klang: Schläge [x, z, Aufschlag] für src/klang.js
function tnInit() { const n = coarse ? 2 : 4, tops = [0xf2f2ee, 0xf2f2ee, 0x8fc1e3, 0xf4b6c2, 0xd9e8a4];
  TNS.pool = Array.from({ length: n }, (_, i) => { const P = makeHuman({ skin: [0xf0c8a8, 0xe6b594, 0xc98f6a, 0x9a6a48][i % 4], hair: [0x2a1d14, 0x6b4a2a, 0xb8925a, 0x14110f][(i * 3) % 4], top: tops[(i * 7) % tops.length], bottom: 0xf2f2ee, shoes: 0xf2f2ee, long: i % 3 === 2 });
    P.g.visible = false; scene.add(P.g); return P; });
  TNS.ball = Array.from({ length: coarse ? 1 : 2 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), new THREE.MeshLambertMaterial({ color: 0xd8f030, emissive: 0x303a08 })); m.visible = false; scene.add(m); return m; }); }
function tnPlaetze(px, pz, rad) { const L = [];
  for (let cx = Math.floor((px - rad) / FZ_F); cx <= Math.floor((px + rad) / FZ_F); cx++) for (let cz = Math.floor((pz - rad) / FZ_F); cz <= Math.floor((pz + rad) / FZ_F); cz++)
    for (const e of FZ.Z.get(FZ_FK(cx, cz)) || []) { if (e.s !== 2) continue; const ux = Math.cos(e.a), uz = Math.sin(e.a), vx = -uz, vz = ux, nq = Math.max(1, Math.round(e.W / 18)), nl = Math.max(1, Math.round(e.L / 36));
      for (let i = 0; i < nq; i++) for (let j = 0; j < nl; j++) { const o = (i - (nq - 1) / 2) * e.W / nq, l = (j - (nl - 1) / 2) * e.L / nl, x = e.x + vx * o + ux * l, z = e.z + vz * o + uz * l, d = Math.hypot(x - px, z - pz);   // Netz wie src/freizeit.js
        if (d < rad && h2(Math.round(x), Math.round(z)) < .5) L.push({ x, z, ux, uz, vx, vz, d, k: Math.round(x) + ',' + Math.round(z) }); } }
  return L.sort((a, b) => a.d - b.d); }
function tnPos(c, u, v) { return [c.x + c.ux * u + c.vx * v, c.z + c.uz * u + c.vz * v]; }
function tnFlug(c, von, seite) { const r = Math.random; const [hx, hz] = tnPos(c, von.u, von.v); if (TNS.klang.length < 16) TNS.klang.push([hx, hz, von.h > 2 ? 1 : 0]); c.f = { u0: von.u, v0: von.v, h0: von.h, u1: -seite * (8 + r() * 3.5), v1: (r() - .5) * 8, t: 0, d: 1.1 + r() * .5, an: -seite }; c.schlaege++; }   // Ball zum anderen Spieler
function updTennis(dt, px, pz) { if (!started) return; TNS.t += dt; const t = state.time, zeit = t >= 8 && t <= 21;
  if (TNS.t > TNS.nT) { TNS.nT = TNS.t + 2; if (!TNS.pool) tnInit(); const rad = coarse ? 80 : 120, max = SPAR || !zeit ? 0 : coarse ? 1 : 2, L = max ? tnPlaetze(px, pz, rad).slice(0, max) : [];
    const alt = new Map(TNS.C.map(c => [c.k, c])); TNS.C = L.map((q, i) => alt.get(q.k) || Object.assign(q, { S: [{ u: -12, v: 0 }, { u: 12, v: 0 }], f: null, pause: 1 + Math.random() * 2, auf: 0, schlaege: 0, ziel: 3 + Math.random() * 9 | 0, schwung: [0, 0] }));
    TNS.pool.forEach(P => P.g.visible = false); TNS.ball.forEach(m => m.visible = false); }
  TNS.C.forEach((c, ci) => { const A = TNS.pool[ci * 2], B = TNS.pool[ci * 2 + 1], ball = TNS.ball[ci]; if (!A || !B || !ball) return; const y = H(c.x, c.z) + .02;
    if (c.pause > 0) { c.pause -= dt; if (c.pause <= 0) { const s = c.auf, sp = c.S[s]; sp.u = s ? 12 : -12; c.schlaege = 0; c.ziel = 3 + Math.random() * 9 | 0; tnFlug(c, { u: sp.u, v: sp.v, h: 2.6 }, s ? 1 : -1); c.auf = 1 - c.auf; c.schwung = [s === 0 ? 1 : 0, s === 1 ? 1 : 0]; } }   // Aufschlag
    else if (c.f) { const f = c.f; f.t += dt; const k = Math.min(1, f.t / f.d), netz = c.schlaege > c.ziel && k > .5;
      if (netz) { c.f = null; c.pause = 2 + Math.random() * 1.5; ball.visible = false; }                                                                                 // ins Netz: Punkt vorbei
      else if (k >= 1) { const an = f.an > 0 ? 1 : 0; c.schwung[an] = 1; tnFlug(c, { u: f.u1, v: f.v1, h: .9 }, an ? 1 : -1); } }                                         // zurückgeschlagen
    if (c.f) { const f = c.f, k = Math.min(1, f.t / f.d), u = f.u0 + (f.u1 - f.u0) * k, v = f.v0 + (f.v1 - f.v0) * k, h = f.h0 + (.9 - f.h0) * k + 4 * 1.6 * k * (1 - k);   // Bogen übers Netz
      const [bx, bz] = tnPos(c, u, v); ball.position.set(bx, y + h, bz); ball.visible = true; const an = f.an > 0 ? 1 : 0; c.S[an].zv = f.v1; c.S[an].zu = f.u1 + (an ? .6 : -.6); c.S[1 - an].zv = 0; c.S[1 - an].zu = an ? -12 : 12; }   // der andere geht zur Mitte der Grundlinie
    [A, B].forEach((P, s) => { const sp = c.S[s], zv = sp.zv !== undefined ? sp.zv : 0, zu = sp.zu !== undefined ? sp.zu : (s ? 12 : -12), du = zu - sp.u, dv = zv - sp.v, d = Math.hypot(du, dv), v = Math.min(4, d * 2.5);
      if (d > .05) { sp.u += du / d * v * dt; sp.v += dv / d * v * dt; } sp.ph = (sp.ph || 0) + dt * (2 + v * 1.8); animHuman(P, sp.ph, clamp(v / 2.5, 0, 1), v > 2.5, false);
      c.schwung[s] = Math.max(0, (c.schwung[s] || 0) - dt * 2.5); P.armR.rotation.x = -.3 - 1.9 * Math.sin(c.schwung[s] * Math.PI); P.armR.rotation.z = -.4 * c.schwung[s];   // Schlag mit dem rechten Arm
      const [x, z] = tnPos(c, sp.u, sp.v); P.g.position.set(x, H(x, z), z); P.g.rotation.set(0, Math.atan2(c.ux * (s ? -1 : 1), c.uz * (s ? -1 : 1)), 0); P.g.visible = true; });   // zum Netz gewandt
  }); }
