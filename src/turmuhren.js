/* ============================================================ Turmuhren an Kirchtürmen
   Für jede Kirche bis 450 m von der Figur (Kirchenpunkte aus o/, OpenStreetMap) wird der Turm im Gebäudemodell (swissBUILDINGS3D) gesucht:
   der höchste Punkt der Bauten bis 30 m um den Kirchenpunkt, mindestens 18 m über Boden. Von dort zeigt die oberste Dachfläche in 16 Richtungen, wo der Turmschaft endet:
   ein senkrechter Sprung nach unten (über 1,2 m auf 12 cm), frühestens 1,5 m von der Spitze (Laterne und Kreuz zählen nicht; ein steiler Helm ist kein Sprung).
   Ergibt das einen annähernd quadratischen Schaft von 3 bis 16 m Seitenlänge und mindestens 12 m Höhe, bekommt jede seiner vier Seiten, die frei über dem Kirchendach liegt,
   ein Zifferblatt knapp unter der Traufe des Turmhelms, auf der Turmwand, die ein waagrechter Strahl im Gebäudemodell trifft. Durchmesser 42 % der Turmbreite (1,2 bis 3,2 m).
   Zifferblatt schwarz mit goldenen Zeigern und Strichen oder weiss mit römischen Ziffern und schwarzen Zeigern (nach Kirche fest gewählt; genähert, nicht nach Fotos).
   Die Zeiger zeigen die Spielzeit. 3 Draw-Calls (zwei Zifferblattarten, Zeiger). */
const TU = { L: [], t: 0, M: null, n: 0 };
const TU_SICHT = 450, TU_MAX = 48;
function tuBlatt(art) { return canvasTex(256, 256, (g) => { const c = 128; g.clearRect(0, 0, 256, 256);
  g.fillStyle = art ? '#f4f1e8' : '#16181a'; g.beginPath(); g.arc(c, c, 126, 0, TAU); g.fill(); g.strokeStyle = art ? '#1a1a1a' : '#c9a646'; g.lineWidth = 6; g.beginPath(); g.arc(c, c, 120, 0, TAU); g.stroke();
  g.fillStyle = art ? '#1a1a1a' : '#c9a646';
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, gross = i % 5 === 0, r0 = gross ? (art ? 112 : 92) : 108, r1 = 116; if (!gross && art) continue; g.save(); g.translate(c, c); g.rotate(a); g.fillRect(gross ? -4 : -1.2, -r1, gross ? 8 : 2.4, r1 - r0); g.restore(); }   // Striche
  if (art) { g.font = 'bold 26px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((z, i) => { const a = i / 12 * TAU; g.save(); g.translate(c + Math.sin(a) * 88, c - Math.cos(a) * 88); g.rotate(a); g.fillText(z, 0, 0); g.restore(); }); } }); }   // römische Ziffern (Uhren schreiben IIII)
function tuInit() { const kreis = new THREE.CircleGeometry(.5, 40), zg = new THREE.BoxGeometry(1, 1, .03); zg.translate(0, .5, 0);
  TU.M = { blatt: [0, 1].map(art => { const m = new THREE.InstancedMesh(kreis, new THREE.MeshLambertMaterial({ map: tuBlatt(art), alphaTest: .5 }), TU_MAX); m.count = 0; m.frustumCulled = false; scene.add(m); return m; }),
    zeiger: (() => { const m = new THREE.InstancedMesh(zg, new THREE.MeshLambertMaterial({ color: 0xffffff }), TU_MAX * 2); m.count = 0; m.frustumCulled = false; m.setColorAt(0, new THREE.Color()); scene.add(m); return m; })() }; }
// Abstand von (cx, cz) in Richtung (dx, dz) bis zur nächsten Grundrisskante der Bauten (Aussenwand), bis maxd, sonst null
function tuFuss(R, cx, cz, dx, dz, maxd) { const U = R.b3.U; let best = null;
  objUm(R, cx - R.x0, cz - R.z0, maxd, p => { const K = objKanten(R, p), bx = R.x0 + (U[p + 6] + U[p + 7] * 65536 - 100000) / 10, bz = R.z0 + (U[p + 8] + U[p + 9] * 65536 - 100000) / 10;
    for (let i = 0; i < K.length; i += 4) { const ax = bx + K[i] / 10, az = bz + K[i + 1] / 10, ex = bx + K[i + 2] / 10 - ax, ez = bz + K[i + 3] / 10 - az, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue;
      const t = ((ax - cx) * ez - (az - cz) * ex) / den, s = ((ax - cx) * dz - (az - cz) * dx) / den; if (t > 0 && t < maxd && s >= 0 && s <= 1 && (best === null || t < best)) best = t; } });
  return best; }
// Turm einer Kirche suchen; Ergebnis { x, z, y, D, F: [[nx, nz, abstand]], art } oder false
function tuTurm(R, k) { if (!R.b3 || !R.b3.ix || !R.b3.ix.fertig) return null; const U = R.b3.U; let T = null;
  objUm(R, k.x - R.x0, k.z - R.z0, 30, p => { const nV = U[p + 2], bx = (U[p + 6] + U[p + 7] * 65536 - 100000) / 10, bz = (U[p + 8] + U[p + 9] * 65536 - 100000) / 10, by = U[p + 10] / 10, v0 = p + 12, sh = objVersatz(R, p);
    for (let i = 0; i < nV; i++) { const q = v0 + i * 3, x = R.x0 + bx + U[q] / 10, z = R.z0 + bz + U[q + 2] / 10, y = by + U[q + 1] / 10 + sh; if (Math.hypot(x - k.x, z - k.z) > 32) continue; if (!T || y > T.y) T = { x, z, y }; } });
  if (!T || T.y - H(T.x, T.z) < 18) { k.warum = 'niedrig ' + (T ? Math.round(T.y - H(T.x, T.z)) : '-'); return false; }
  const E = [], S = [];
  for (let r = 0; r < 16; r++) { const a = r / 16 * TAU, sx = Math.sin(a), sz = Math.cos(a); let alt = dachHoeheAt(T.x + sx * .3, T.z + sz * .3), e = null, s = null, fm = 0;
    for (let d = .6; d <= 14; d += .4) { const h = dachHoeheAt(T.x + sx * d, T.z + sz * d); if (h < alt - 2.5) { let lo = d - .4, hi = d; for (let i = 0; i < 5; i++) { const m = (lo + hi) / 2; if (dachHoeheAt(T.x + sx * m, T.z + sz * m) < alt - 2.5) hi = m; else lo = m; }   // Kante genau suchen
      const oben = dachHoeheAt(T.x + sx * (hi - .1), T.z + sz * (hi - .1)), fall = oben - dachHoeheAt(T.x + sx * (hi + .02), T.z + sz * (hi + .02));
      if (hi >= 1.5 && fall > 1.2 && fm < 4 && fall > fm) { e = hi; s = oben; fm = fall; if (fall >= 4) break; } }   // senkrechter Sprung (nicht nur steiler Helm): der erste über 4 m ist der Turmschaft (Stufen im Helm sind kleiner), sonst der grösste; Laterne und Kreuz (unter 1,5 m) übergehen
      alt = h; }
    E.push(e); S.push(s); }
  let best = -1, bw = 1e9; for (let r = 0; r < 8; r++) if (E[r] !== null && E[r + 8] !== null && E[r] + E[r + 8] < bw) { bw = E[r] + E[r + 8]; best = r; }
  if (best < 0) { k.warum = 'keine Kanten ' + E.map(e => e === null ? '-' : e.toFixed(1)).join(' '); return false; } const q = (best + 4) % 16, w1 = bw; if (E[q] === null || E[(q + 8) % 16] === null) { k.warum = 'Kante quer fehlt'; return false; } const w2 = E[q] + E[(q + 8) % 16];
  if (w1 < 3 || w2 < 3 || w1 > 16 || w2 > 16 || Math.max(w1, w2) / Math.min(w1, w2) > 1.6) { k.warum = 'Form ' + w1.toFixed(1) + ' x ' + w2.toFixed(1); return false; }
  const a1 = best / 16 * TAU, a2 = q / 16 * TAU, u1 = [Math.sin(a1), Math.cos(a1)], u2 = [Math.sin(a2), Math.cos(a2)], o1 = (E[best] - E[best + 8]) / 2, o2 = (E[q] - E[(q + 8) % 16]) / 2;
  const cx = T.x + u1[0] * o1 + u2[0] * o2, cz = T.z + u1[1] * o1 + u2[1] * o2, Hs = Math.min(...[best, best + 8, q, (q + 8) % 16].map(i => S[i])), g = H(cx, cz);
  if (Hs - g < 12) { k.warum = 'Schaft ' + Math.round(Hs - g); return false; } const D = clamp(Math.min(w1, w2) * .42, 1.2, 3.2), y = Hs - D / 2 - .8, F = [];
  for (const [u, w] of [[u1, w1], [[-u1[0], -u1[1]], w1], [u2, w2], [[-u2[0], -u2[1]], w2]]) { const f = tuFuss(R, cx, cz, u[0], u[1], w / 2 + 3), ab = (f !== null && f > w / 2 - .6 && f < w / 2 + .2 ? f : w / 2) + .06;   // auf der Grundrisskante (Dachvorsprung), sonst an der Traufe
    const fx = cx + u[0] * (ab + 1.5), fz = cz + u[1] * (ab + 1.5); if (dachHoeheAt(fx, fz) < y - D / 2) F.push([u[0], u[1], ab]); }                            // Seite frei über dem Kirchendach
  if (!F.length) k.warum = 'alle Seiten verdeckt'; return F.length ? { x: cx, z: cz, y, D, F, art: h2(Math.round(cx), Math.round(cz)) < .4 ? 1 : 0 } : false; }   // k.warum: Grund ohne Uhr (für Prüfungen)
const _tuM = new THREE.Matrix4(), _tuQ = new THREE.Quaternion(), _tuP = new THREE.Vector3(), _tuS = new THREE.Vector3(), _tuE = new THREE.Euler(0, 0, 0, 'YXZ'), _tuC = [new THREE.Color('#c9a646'), new THREE.Color('#141414')];
function updTurmuhren(px, pz) { if (!started) return; if (!TU.M) tuInit(); const now = performance.now(); if (now - TU.t < 250) return; TU.t = now; let neu = 0; TU.L.length = 0;
  for (const R of regions.values()) { if (R.state !== 'ready' || !R.objK || px < R.x0 - TU_SICHT || px > R.x0 + REG + TU_SICHT || pz < R.z0 - TU_SICHT || pz > R.z0 + REG + TU_SICHT) continue;
    for (const k of R.objK) { if (Math.abs(k.x - px) > TU_SICHT || Math.abs(k.z - pz) > TU_SICHT || Math.hypot(k.x - px, k.z - pz) > TU_SICHT) continue;
      if (k.uhr === undefined || k.uhr === null) { if (neu >= 1) continue; k.uhr = tuTurm(R, k); neu++; } if (k.uhr) TU.L.push(k.uhr); } }      // höchstens ein neuer Turm je Durchgang
  const n = [0, 0]; let nz = 0, ix = 0; const t = state.time, mi = (t * 60) % 60, st = t % 12, Z = TU.M.zeiger;
  for (const u of TU.L) for (const [fx, fz, ab] of u.F) { const B = TU.M.blatt[u.art]; if (n[u.art] >= TU_MAX || nz >= TU_MAX * 2 - 1) break; const a = Math.atan2(fx, fz), x = u.x + fx * ab, z = u.z + fz * ab;
    _tuQ.setFromAxisAngle(_tuP.set(0, 1, 0), a); _tuS.setScalar(u.D); _tuM.compose(_tuP.set(x, u.y, z), _tuQ, _tuS); B.setMatrixAt(n[u.art]++, _tuM);
    for (const [w, l, wink, o] of [[.07, .3, st / 12, .03], [.045, .45, mi / 60, .05]]) { _tuE.set(0, a, -wink * TAU); _tuQ.setFromEuler(_tuE); _tuS.set(w * u.D, l * u.D, 1); _tuM.compose(_tuP.set(x + fx * o, u.y, z + fz * o), _tuQ, _tuS);   // Stunden- und Minutenzeiger
      Z.setMatrixAt(nz, _tuM); Z.setColorAt(nz++, _tuC[u.art]); } ix++; }
  TU.n = ix; for (const m of TU.M.blatt) m.instanceMatrix.needsUpdate = true; TU.M.blatt.forEach((m, i) => { m.count = n[i]; }); Z.count = nz; Z.instanceMatrix.needsUpdate = true; if (Z.instanceColor) Z.instanceColor.needsUpdate = true; }
