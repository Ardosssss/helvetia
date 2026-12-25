/* ============================================================ Gartenwirtschaften und Terrassen
   Gaststätten mit Plätzen im Freien aus OpenStreetMap (terrassen/terrassen.json, pipeline/terrassen.py: Restaurants, Cafés, Bars, Biergärten mit outdoor_seating=yes).
   Bis 120 m von der Figur (Handy 80 m) stehen bei den nächsten 6 Gaststätten (Handy 4, Sparbetrieb 3) Tische mit je zwei Stühlen: vom OSM-Punkt aus Richtung nächste Strasse
   bis vor die Hauswand, dann in bis zu drei Reihen parallel zur Strasse (8 Tische, Biergarten 12). Nicht auf der Fahrbahn (1 m Abstand, in Fussgängerzonen 1,2 m von der Mitte),
   nicht im Haus, im Wasser oder am steilen Hang; auf erhöhten Trottoirs auf deren Höhe. Tagsüber (9–20 Uhr) schachbrettartig über jedem zweiten Tisch ein Sonnenschirm in einer Farbe je Gaststätte.
   Zu den Öffnungszeiten (Restaurant 11.30–14 und 18–22.30 Uhr, Café 8–18.30, Bar 16–1, Biergarten 11–22) sitzen Gäste an einem Teil der Plätze (fester Zufall je Gaststätte),
   höchstens 8 (Handy 4). Lage, Masse und Farben genähert; OSM verzeichnet nur, dass es Plätze im Freien gibt. */
const TRS = { daten: null, laden: false, Z: new Map(), t: 0, nT: 0, M: null, P: [] }, TRS_F = 200, TRS_MT = 80, TRS_N = coarse ? 4 : 8;
const TRS_SCHIRM = ['#eeeae0', '#d8c9a8', '#b8322a', '#3f6b4a', '#2f4f7a', '#e0b030'].map(c => new THREE.Color(c));
function trsLaden() { TRS.laden = true; (typeof fetch === 'function' ? fetch('terrassen/terrassen.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => {
  TRS.daten = d && d.t ? d.t : []; for (const [x, z, art] of TRS.daten) { const e = { x: x / 10, z: z / 10, art, T: undefined }, k = Math.floor(e.x / TRS_F) + ',' + Math.floor(e.z / TRS_F); let l = TRS.Z.get(k); if (!l) TRS.Z.set(k, l = []); l.push(e); } }); }
function trsModelle() { const T = zugBauer(), S = zugBauer(), U = zugBauer();
  T.kiste(-.36, .36, .72, .75, -.36, .36, '#9aa0a4'); T.kiste(-.03, .03, .05, .72, -.03, .03, '#4a4f54'); T.kiste(-.25, .25, 0, .05, -.25, .25, '#4a4f54');   // Tisch: Platte, Fuss
  S.kiste(-.21, .21, .43, .47, -.21, .21, '#3a3f44'); S.kiste(-.21, .21, .47, .9, -.24, -.21, '#3a3f44'); for (const sx of [-.18, .18]) for (const z of [-.18, .18]) S.kiste(sx - .015, sx + .015, 0, .43, z - .015, z + .015, '#2e3236');   // Stuhl: Sitz, Lehne (hinten = -z), Beine
  U.kiste(-.025, .025, 0, 2.35, -.025, .025, '#ffffff'); U.hexa([[-1.3, 2.0, -1.3], [1.3, 2.0, -1.3], [-.05, 2.5, -.05], [.05, 2.5, -.05], [-1.3, 2.0, 1.3], [1.3, 2.0, 1.3], [-.05, 2.5, .05], [.05, 2.5, .05]], '#ffffff');   // Schirm: Stange, Dach
  return [T.geo(), S.geo(), U.geo()]; }
function trsInit() { const [gT, gS, gU] = trsModelle(), mk = (g, n, farbe) => { const m = new THREE.InstancedMesh(g, ZUG_MAT, n); m.count = 0; m.frustumCulled = false; m.castShadow = !coarse; if (farbe) m.setColorAt(0, new THREE.Color()); scene.add(m); return m; };
  TRS.M = { tisch: mk(gT, TRS_MT), stuhl: mk(gS, TRS_MT * 2), schirm: mk(gU, TRS_MT / 2, true) };
  const skins = [0xf0c8a8, 0xe6b594, 0xc98f6a, 0x9a6a48, 0x6e4a32], hairs = [0x2a1d14, 0x14110f, 0x6b4a2a, 0xb8925a, 0x8d8d8d, 0xd9d4c7], tops = [0x2f5d8a, 0x8a2f2f, 0x2f6a4a, 0xd9d4c7, 0x33363b, 0xc98a2b, 0x6a4a8a, 0xf2f2ee], bots = [0x23262b, 0x3b4a66, 0x5a5348, 0x6b6f76], r = rng32(4711);
  for (let i = 0; i < TRS_N; i++) { const P = makeHuman({ skin: skins[r() * 5 | 0], hair: hairs[r() * 6 | 0], top: tops[r() * 8 | 0], bottom: bots[r() * 4 | 0], shoes: r() < .5 ? 0x1a1a1a : 0xe8e8e4, long: r() < .45 });
    P.g.scale.setScalar(.92 + r() * .14); P.hips.position.y = .53; for (const n of ['L', 'R']) { P['leg' + n].rotation.x = -Math.PI / 2; P['shin' + n].rotation.x = Math.PI / 2; P['arm' + n].rotation.x = -.7; P['fore' + n].rotation.x = -.8; }   // sitzen, Unterarme auf dem Tisch
    P.sh.visible = false; P.g.visible = false; scene.add(P.g); TRS.P.push({ P, platz: null, ph: r() * 6 }); } }
// Tische einer Gaststätte: [{ x, y, z, a }] (a: Richtung quer zur Strasse), [] wenn kein Platz, null solange Region oder Häuserverzeichnis fehlen
function trsPlatz(e) { const R = regions.get(RK(Math.floor(e.x / REG), Math.floor(e.z / REG))); if (!R || R.state !== 'ready' || !R.b3 || !R.b3.ix || !R.b3.ix.fertig) return null;
  const r = nearRoad(e.x, e.z, 6, 40, true); let x = e.x, z = e.z, nx, nz; if (r) { const dx = r.x - x, dz = r.z - z, l = Math.hypot(dx, dz); if (l < .1) { nx = -r.tz; nz = r.tx; } else { nx = dx / l; nz = dz / l; } } else { const a = h2(Math.round(x), Math.round(z)) * TAU; nx = Math.sin(a); nz = Math.cos(a); }
  for (let k = 0; k < 40 && objImHaus(R, x, z, .8); k++) { x += nx * .5; z += nz * .5; } if (objImHaus(R, x, z, .8)) return [];                                // aus dem Haus Richtung Strasse
  const tx = -nz, tz = nx, T = [], n = e.art === 4 ? 12 : 8;
  for (let row = 0; row < 3 && T.length < n; row++) for (const s of [0, 1, -1, 2, -2, 3, -3]) { if (T.length >= n) break; const px = x + nx * (1.1 + row * 2.1) + tx * s * 2.3, pz = z + nz * (1.1 + row * 2.1) + tz * s * 2.3;
    const rr = nearRoad(px, pz, 6, 14, true); if (rr && rr.d < (rr.rd.cls === 6 ? 1.2 : rr.rd.w / 2 + 1)) continue;                                     // nicht auf der Fahrbahn
    if (objImHaus(R, px, pz, .9) || waterLevel(px, pz) > -1e8 || T.some(t => Math.hypot(t.x - px, t.z - pz) < 1.9)) continue;
    const h0 = H(px, pz); if (Math.abs(H(px + 1, pz) - H(px - 1, pz)) > .4 || Math.abs(H(px, pz + 1) - H(px, pz - 1)) > .4) continue;
    T.push({ x: px, y: ground(px, pz, h0 + .4), z: pz, a: Math.atan2(nx, nz), schirm: (s + row) % 2 === 0 }); }
  return T; }
function trsOffen(art, t) { return art === 1 ? (t >= 11.5 && t <= 14) || (t >= 18 && t <= 22.5) : art === 2 ? t >= 8 && t <= 18.5 : art === 3 ? t >= 16 || t <= 1 : t >= 11 && t <= 22; }
const _trsM = new THREE.Matrix4(), _trsQ = new THREE.Quaternion(), _trsP = new THREE.Vector3(), _trsS = new THREE.Vector3(1, 1, 1), _trsY = new THREE.Vector3(0, 1, 0);
function updTerrassen(dt, px, pz) { if (!started) return; if (!TRS.laden) trsLaden(); if (!TRS.daten) return; if (!TRS.M) trsInit(); TRS.t += dt;
  for (const s of TRS.P) if (s.platz) { s.ph += dt; s.P.hips.position.y = .53 + Math.sin(s.ph * 1.6) * .004; }                                                 // atmen
  if (TRS.t < TRS.nT) return; TRS.nT = TRS.t + .5; const rad = coarse ? 80 : 120, maxT = SPAR ? 3 : coarse ? 4 : 6, L = [];
  for (let cx = Math.floor((px - rad) / TRS_F); cx <= Math.floor((px + rad) / TRS_F); cx++) for (let cz = Math.floor((pz - rad) / TRS_F); cz <= Math.floor((pz + rad) / TRS_F); cz++) for (const e of TRS.Z.get(cx + ',' + cz) || []) { const d = Math.hypot(e.x - px, e.z - pz); if (d < rad) L.push([d, e]); }
  L.sort((a, b) => a[0] - b[0]); const E = []; let neu = 0;
  for (const [, e] of L) { if (E.length >= maxT) break; if (e.T === undefined || e.T === null) { if (neu >= 1) continue; e.T = trsPlatz(e); neu++; } if (e.T && e.T.length) E.push(e); }
  const n = { tisch: 0, stuhl: 0, schirm: 0 }, t = state.time, tag = t >= 9 && t <= 20, plaetze = [];
  for (const e of E) { const hs = h2(Math.round(e.x * 3), Math.round(e.z * 3)), farbe = TRS_SCHIRM[hs * TRS_SCHIRM.length | 0], offen = trsOffen(e.art, t), quote = .3 + hs * .5;
    e.T.forEach((q, i) => { if (n.tisch >= TRS_MT) return; _trsQ.setFromAxisAngle(_trsY, q.a); _trsP.set(q.x, q.y, q.z); _trsM.compose(_trsP, _trsQ, _trsS); TRS.M.tisch.setMatrixAt(n.tisch++, _trsM);
      for (const sg of [1, -1]) { const sx = q.x + Math.sin(q.a) * .62 * sg, sz = q.z + Math.cos(q.a) * .62 * sg, sa = q.a + (sg > 0 ? Math.PI : 0); _trsQ.setFromAxisAngle(_trsY, sa); _trsP.set(sx, q.y, sz); _trsM.compose(_trsP, _trsQ, _trsS); TRS.M.stuhl.setMatrixAt(n.stuhl++, _trsM);   // Stuhl zum Tisch gedreht
        if (offen && h2(i * 7 + (sg > 0 ? 1 : 2), Math.round(e.x)) < quote) plaetze.push({ x: sx, y: q.y, z: sz, a: sa, k: e.x + ',' + e.z + ',' + i + ',' + sg }); }
      if (tag && q.schirm && n.schirm < TRS_MT / 2) { _trsQ.identity(); _trsP.set(q.x, q.y, q.z); _trsM.compose(_trsP, _trsQ, _trsS); TRS.M.schirm.setMatrixAt(n.schirm, _trsM); TRS.M.schirm.setColorAt(n.schirm++, farbe); } }); }   // Sonnenschirme schachbrettartig (über jedem zweiten Tisch, Dächer überlappen nicht)
  for (const k in n) { TRS.M[k].count = n[k]; TRS.M[k].instanceMatrix.needsUpdate = true; } if (TRS.M.schirm.instanceColor) TRS.M.schirm.instanceColor.needsUpdate = true;
  const frei = new Set(plaetze.map(p => p.k)); for (const s of TRS.P) if (s.platz && !frei.has(s.platz.k)) { s.platz = null; s.P.g.visible = false; }               // Gäste gehen
  const besetzt = new Set(TRS.P.filter(s => s.platz).map(s => s.platz.k));
  for (const p of plaetze) { if (besetzt.has(p.k)) continue; const s = TRS.P.find(q => !q.platz); if (!s) break; s.platz = p; besetzt.add(p.k);
    s.P.g.position.set(p.x + Math.sin(p.a) * .04, p.y, p.z + Math.cos(p.a) * .04); s.P.g.rotation.set(0, p.a, 0); s.P.g.visible = true; } }
