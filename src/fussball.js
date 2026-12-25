/* ============================================================ Fussball auf den Sportplätzen (genähert, nicht nach Daten)
   Auf dem nächsten Fussballplatz bis 150 m von der Figur (Handy 100 m; OSM leisure=pitch, sport=soccer oder multi, src/freizeit.js) spielen von 10 bis 12 und von 14 bis 21 Uhr
   zwei Mannschaften: auf grossen Plätzen (ab 85 m) 12 Spieler (Handy 8), auf mittleren (ab 45 m) 8 (Handy 6), sonst 6 (Handy 4); Leibchen rot mit weisser Hose bzw. blau mit schwarzer.
   Der Nächste jeder Mannschaft läuft zum Ball, die übrigen halten ihre Plätze zwischen Ball und eigenem Tor; am Ball wird zum Mitspieler gepasst oder aufs gegnerische Tor
   geschossen. Der Ball rollt mit Reibung, prallt nicht ab und kommt nach einem Tor oder im Aus in die Mitte bzw. an die Linie zurück. Gelaufen wird mit der Laufbewegung der Figuren.
   Nur ein Spiel zugleich; ohne Kollision mit der Figur. */
const FB = { S: null, t: 0, nT: 0, P: [], ball: null, pool: null, klang: [] };                        // klang: Ballkontakte [x, z, Schuss] für src/klang.js
function fbFigur(top, hose) { const P = makeHuman({ skin: [0xf0c8a8, 0xe6b594, 0xc98f6a, 0x9a6a48, 0x6e4a32][Math.random() * 5 | 0], hair: [0x2a1d14, 0x14110f, 0x6b4a2a, 0xb8925a][Math.random() * 4 | 0], top, bottom: hose, shoes: 0x141414, long: false });
  P.g.scale.setScalar(.92 + Math.random() * .12); scene.add(P.g); return P; }
function fbEnde() { if (!FB.S) return; for (const s of FB.P) s.P.g.visible = false; FB.P = []; if (FB.ball) FB.ball.visible = false; FB.S = null; }
// Platzkoordinaten: u längs (−L/2..L/2, Tor der Mannschaft 0 bei −L/2), v quer
function fbWelt(e, u, v) { const ux = Math.cos(e.a), uz = Math.sin(e.a); return [e.x + ux * u - uz * v, e.z + uz * u + ux * v]; }
function fbStart(e) { const gross = e.L >= 85, mittel = e.L >= 45, n = gross ? (coarse ? 8 : 12) : mittel ? (coarse ? 6 : 8) : (coarse ? 4 : 6);
  if (!FB.pool) FB.pool = Array.from({ length: coarse ? 8 : 12 }, (_, i) => { const P = i % 2 ? fbFigur(0x1f4fa8, 0x141414) : fbFigur(0xc8202a, 0xf2f2ee); P.g.visible = false; return P; });   // Mannschaften rot/weiss und blau/schwarz
  FB.S = { e, tore: [0, 0] }; FB.P = [];
  for (let i = 0; i < n; i++) { const team = i % 2, k = i >> 1, reihe = n / 2, tw = gross && k === 0;                                                         // je Mannschaft: auf grossen Plätzen ein Torhüter
    const hu = tw ? -e.L / 2 + 3 : -e.L / 2 + e.L * (.18 + .55 * ((k + .5) / reihe)), hv = tw ? 0 : (((k * 37) % 7) / 6 - .5) * e.W * .7;                    // Grundposition auf der eigenen Hälfte
    const P = FB.pool[i]; P.g.visible = true; const s = { P, team, tw, hu: team ? -hu : hu, hv, u: team ? -hu : hu, v: hv, ph: Math.random() * 6, a: 0, sp: 0 };
    FB.P.push(s); }
  if (!FB.ball) { FB.ball = new THREE.Mesh(new THREE.SphereGeometry(.11, 10, 8), new THREE.MeshLambertMaterial({ color: 0xf4f4f0 })); FB.ball.castShadow = true; scene.add(FB.ball); }
  FB.ball.visible = true; FB.S.b = { u: 0, v: 0, vu: 0, vv: 0 }; }
function updFussball(dt, px, pz) { if (!started) return; FB.t += dt; const t = state.time, spielzeit = (t >= 10 && t <= 12) || (t >= 14 && t <= 21);
  if (FB.t > FB.nT) { FB.nT = FB.t + 2; const rad = coarse ? 100 : 150;
    if (FB.S && (!spielzeit || Math.hypot(FB.S.e.x - px, FB.S.e.z - pz) > rad + 60)) fbEnde();
    if (!FB.S && spielzeit && !SPAR) { let best = null, bd = rad;
      for (let cx = Math.floor((px - rad) / FZ_F); cx <= Math.floor((px + rad) / FZ_F); cx++) for (let cz = Math.floor((pz - rad) / FZ_F); cz <= Math.floor((pz + rad) / FZ_F); cz++)
        for (const e of FZ.Z.get(FZ_FK(cx, cz)) || []) if ((e.s === 1 || e.s === 7) && e.L >= 25 && e.W >= 15) { const d = Math.hypot(e.x - px, e.z - pz); if (d < bd) { bd = d; best = e; } }
      if (best) fbStart(best); } }
  const S = FB.S; if (!S) return; const e = S.e, b = S.b, L2 = e.L / 2, W2 = e.W / 2;
  b.u += b.vu * dt; b.v += b.vv * dt; const f = Math.exp(-.9 * dt); b.vu *= f; b.vv *= f;                                                                     // Ball rollt
  if (Math.abs(b.u) > L2) { if (Math.abs(b.v) < 3.2) S.tore[b.u > 0 ? 0 : 1]++; b.u = 0; b.v = 0; b.vu = b.vv = 0; }                                       // Tor oder Toraus: zurück zur Mitte
  if (Math.abs(b.v) > W2) { b.v = Math.sign(b.v) * (W2 - .5); b.vu *= .3; b.vv = -b.vv * .2; }                                                              // Seitenaus: an die Linie
  for (const team of [0, 1]) { let n = null, nd = 1e9; for (const s of FB.P) if (s.team === team && !s.tw) { const d = Math.hypot(s.u - b.u, s.v - b.v); if (d < nd) { nd = d; n = s; } } if (n) n.jagt = true;
    for (const s of FB.P) if (s.team === team && s !== n) s.jagt = false; }
  for (const s of FB.P) { const vor = s.team ? -1 : 1; let tu, tv;
    if (s.tw) { tu = s.hu; tv = clamp(b.v * .5, -3, 3); if (Math.hypot(s.u - b.u, s.v - b.v) < 6) { tu = b.u; tv = b.v; } }                                  // Torhüter bleibt vor dem Tor
    else if (s.jagt) { tu = b.u - vor * .6; tv = b.v; }
    else { tu = clamp(s.hu + b.u * .45, -L2 + 2, L2 - 2); tv = clamp(s.hv + b.v * .3, -W2 + 1, W2 - 1); }                                                     // Platz halten, mit dem Ball verschoben
    const du = tu - s.u, dv = tv - s.v, d = Math.hypot(du, dv), soll = d > .3 ? Math.min(s.jagt ? 6 : 4.5, d * 1.5) : 0; s.sp += (soll - s.sp) * Math.min(1, dt * 3);
    if (d > .05) { s.u += du / d * s.sp * dt; s.v += dv / d * s.sp * dt; const ca = Math.cos(e.a), sa = Math.sin(e.a); s.a = Math.atan2(du * ca - dv * sa, du * sa + dv * ca); }   // Blickrichtung in der Welt
    if (Math.hypot(s.u - b.u, s.v - b.v) < .7 && Math.hypot(b.vu, b.vv) < 4) {                                                                             // am Ball: Pass oder Schuss
      const mit = FB.P.filter(q => q.team === s.team && q !== s && !q.tw && (q.u - s.u) * vor > 2), schuss = (L2 - b.u * vor) < e.L * .3 || !mit.length || Math.random() < .2;
      const zu = schuss ? vor * L2 : mit[Math.random() * mit.length | 0].u, zv = schuss ? (Math.random() - .5) * 5 : mit[Math.random() * mit.length | 0].v, l = Math.hypot(zu - b.u, zv - b.v) || 1, v = schuss ? 14 + Math.random() * 6 : 6 + l * .35;
      b.vu = (zu - b.u) / l * v; b.vv = (zv - b.v) / l * v; const [kx, kz] = fbWelt(e, b.u, b.v); if (FB.klang.length < 16) FB.klang.push([kx, kz, schuss ? 1 : 0]); }
    s.ph += dt * (2 + s.sp * 1.6); animHuman(s.P, s.ph, clamp(s.sp / 3, 0, 1), s.sp > 2.5, false);
    const [x, z] = fbWelt(e, s.u, s.v); s.P.g.position.set(x, H(x, z), z); s.P.g.rotation.set(0, s.a, 0); }
  const [bx, bz] = fbWelt(e, b.u, b.v); FB.ball.position.set(bx, H(bx, bz) + .11, bz); }
