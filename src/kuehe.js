/* ============================================================ Kühe auf den Weiden (genähert, nicht nach Daten)
   Herden von 3 bis 9 Kühen (über 1200 m bis 14: Alpweiden) dort, wo das Luftbild Wiese zeigt (wie src/wiese.js: grün, nicht Wald, nicht Acker), ausserhalb der Orte,
   abseits von Strassen, Gebäuden, Bäumen und Wasser, nicht steiler als etwa 30 Grad, unter 2300 m. Rassen nach Landesteil genähert: im Westen mehr Fleckvieh
   (rotbraun mit weissem Kopf und weissen Beinen), sonst mehr Braunvieh (graubraun), dazu Holstein (schwarz mit weissem Bauch und weissen Beinen).
   Die Kühe grasen (Kopf unten), stehen oder gehen langsam ein paar Meter; jede trägt eine Glocke. Die Glocken (src/klang.js klHerden) folgen den sichtbaren Herden.
   Darstellung: je Fell und Haltung ein InstancedMesh (6 Draw-Calls für alle Kühe). Keine Kollision mit der Figur. */
const KH = { H: [], t: 0, nT: 0, M: null }, KH_MAX = coarse ? 3 : 6, KH_R = coarse ? 300 : 450, KH_KMAX = coarse ? 36 : 80, KH_FELL = ['braun', 'fleck', 'holstein'];
function khModell(fell, gras) { const K = zugBauer(), B = (x0, x1, y0, y1, z0, z1, c) => K.kiste(x0, x1, y0, y1, z0, z1, c);
  const F = { braun: ['#77675a', '#77675a', '#77675a', '#6a5b50'], fleck: ['#9a5833', '#f0ebe2', '#f0ebe2', '#f0ebe2'], holstein: ['#1f1f1f', '#f2f2ee', '#f2f2ee', '#1f1f1f'] }[fell], [RUMPF, BAUCH, BEIN, KOPF] = F, KLAUE = '#2a2420';
  B(-.3, .3, .72, 1.32, -.8, .75, RUMPF); if (fell !== 'braun') B(-.305, .305, .72, .88, -.6, .55, BAUCH);                                              // Rumpf, heller Bauch
  for (const sx of [-.19, .19]) for (const z of [-.62, .55]) { B(sx - .07, sx + .07, .08, .5, z - .07, z + .07, BEIN); B(sx - .075, sx + .075, .5, .78, z - .08, z + .08, RUMPF); B(sx - .075, sx + .075, 0, .08, z - .075, z + .075, KLAUE); }   // Beine
  B(-.14, .14, .6, .74, -.55, -.25, '#d8a59c'); B(-.03, .03, .55, 1.3, -.83, -.79, RUMPF); B(-.05, .05, .42, .58, -.84, -.78, KLAUE);                      // Euter, Schwanz mit Quaste
  if (!gras) { B(-.17, .17, 1.0, 1.36, .7, 1.0, RUMPF); B(-.14, .14, 1.04, 1.42, .95, 1.42, KOPF); B(-.11, .11, 1.04, 1.18, 1.42, 1.56, '#3b302b');          // Hals, Kopf, Maul
    for (const s of [-1, 1]) { B(s * .14, s * .27, 1.32, 1.38, 1.0, 1.1, KOPF); B(s * .06, s * .12, 1.42, 1.5, 1.02, 1.08, '#e6dcc2'); }                    // Ohren, kurze Hörner
    B(-.07, .07, .86, 1.0, 1.0, 1.12, '#b8902e'); B(-.08, .08, 1.0, 1.04, .98, 1.14, '#3a2a1e'); }                                                         // Glocke am Riemen
  else { K.hexa([[-.17, 1.0, .7], [.17, 1.0, .7], [-.17, 1.32, .7], [.17, 1.32, .7], [-.15, .42, 1.12], [.15, .42, 1.12], [-.15, .74, 1.12], [.15, .74, 1.12]], RUMPF);   // Hals nach unten
    B(-.14, .14, .14, .58, 1.08, 1.38, KOPF); B(-.11, .11, .03, .15, 1.1, 1.36, '#3b302b'); for (const s of [-1, 1]) B(s * .14, s * .27, .5, .56, 1.12, 1.22, KOPF);   // Kopf am Boden
    B(-.07, .07, .4, .54, .98, 1.1, '#b8902e'); }
  return K.geo(); }
function khInit() { KH.M = []; for (const f of KH_FELL) for (const g of [0, 1]) { const m = new THREE.InstancedMesh(khModell(f, g), ZUG_MAT, KH_KMAX); m.count = 0; m.frustumCulled = false; m.castShadow = !coarse; m.receiveShadow = true; scene.add(m); KH.M.push(m); } }
function khWeide(x, z) { const f = wiFarbe(x, z); if (!f) return false; const R = f[0], G = f[1], Bc = f[2], L = (R + G + Bc) / 3;                       // Wiese im Luftbild
  if (!(G >= R * .98 && G >= Bc * 1.06 && L > 52 && L < 200)) return false; if (waterLevel(x, z) > -1e8 || wiDichte(x, z) > 25) return false;
  if (PLACES.some(p => Math.hypot(x - p.x, z - p.z) < p.r + 60)) return false; const nr = nearRoad(x, z, 9, 14); if (nr && nr.d < nr.rd.w / 2 + 7) return false;
  const y = H(x, z); if (y > 2300 || Math.hypot(H(x + 3, z) - H(x - 3, z), H(x, z + 3) - H(x, z - 3)) / 6 > .58) return false; return !collide(x, z, 1.4, y + 1); }
function khNeu(px, pz) {
  for (let v = 0; v < 10; v++) { const w = Math.random() * TAU, d = 90 + Math.random() * (KH_R * .9 - 90), x = px + Math.sin(w) * d, z = pz + Math.cos(w) * d;
    if (KH.H.some(h => Math.hypot(h.x - x, h.z - z) < 220) || !khWeide(x, z)) continue; let n = 0; for (let k = 0; k < 8; k++) if (khWeide(x + Math.sin(k * TAU / 8) * 25, z + Math.cos(k * TAU / 8) * 25)) n++; if (n < 6) continue;
    if (d < 250) { ZUG_W.kg.center.set(x, H(x, z) + 1, z); ZUG_W.kg.radius = 30; const im = ZUG_W.fr.intersectsSphere(ZUG_W.kg); ZUG_W.kg.radius = 1.2; if (im) continue; }   // nicht vor den Augen auftauchen
    const alp = H(x, z) > 1200, soll = alp ? 6 + Math.random() * 9 | 0 : 3 + Math.random() * 7 | 0, rw = x < -40000 ? .5 : .15, K = [];
    for (let k = 0; k < soll * 3 && K.length < soll; k++) { const r = Math.sqrt(Math.random()) * 26, a = Math.random() * TAU, cx = x + Math.sin(a) * r, cz = z + Math.cos(a) * r;
      if (!khWeide(cx, cz) || K.some(c => Math.hypot(c.x - cx, c.z - cz) < 2.6)) continue; const q = Math.random();
      K.push({ x: cx, z: cz, y: H(cx, cz), a: Math.random() * TAU, za: 0, fell: q < rw ? 1 : q < rw + .2 ? 2 : 0, gras: Math.random() < .6, zust: 'gras', t: Math.random() * 20, tx: cx, tz: cz, p: 0, s: .94 + Math.random() * .12, nY: 0 }); }
    if (K.length < 3) continue; KH.H.push({ x, z, K }); return true; }
  return false; }
const _khM = new THREE.Matrix4(), _khQ = new THREE.Quaternion(), _khE = new THREE.Euler(0, 0, 0, 'YXZ'), _khP = new THREE.Vector3(), _khS = new THREE.Vector3();
function updKuehe(dt, px, pz) { if (!started) return; if (!KH.M) khInit(); KH.t += dt;
  if (KH.t > KH.nT) { KH.nT = KH.t + 2.5; if (KH.H.length < KH_MAX && KH.H.reduce((s, h) => s + h.K.length, 0) < KH_KMAX - 14) khNeu(px, pz); }
  KH.H = KH.H.filter(h => Math.hypot(h.x - px, h.z - pz) < KH_R + 150);
  const n = KH.M.map(() => 0);
  for (const h of KH.H) { let sx = 0, sz = 0;
    for (const c of h.K) { c.t -= dt;
      if (c.t <= 0) { const q = Math.random();                                                                                                       // neuer Zustand: grasen, stehen oder ein Stück gehen
        if (q < .55) { c.zust = 'gras'; c.gras = true; c.t = 10 + Math.random() * 30; }
        else if (q < .85) { c.zust = 'steh'; c.gras = false; c.t = 5 + Math.random() * 15; }
        else { const r = Math.sqrt(Math.random()) * 24, a = Math.random() * TAU, tx = h.x + Math.sin(a) * r, tz = h.z + Math.cos(a) * r;
          if (khWeide(tx, tz)) { c.zust = 'geh'; c.gras = false; c.tx = tx; c.tz = tz; c.t = 25; } else { c.zust = 'steh'; c.t = 4; } } }
      if (c.zust === 'geh') { const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz); c.za = Math.atan2(dx, dz);
        if (d < .5) { c.zust = 'gras'; c.gras = true; c.t = 10 + Math.random() * 25; } else if (Math.abs(angDiff(c.a, c.za)) < .5) { c.x += dx / d * .6 * dt; c.z += dz / d * .6 * dt; } }
      else if (c.zust === 'gras' && Math.sin(KH.t * .3 + c.s * 40) > .7) { c.x += Math.sin(c.a) * .06 * dt; c.z += Math.cos(c.a) * .06 * dt; }          // grasend ein paar Schritte weiter
      if (c.zust === 'geh') c.a += clamp(angDiff(c.a, c.za), -.6 * dt, .6 * dt);
      c.nY -= dt; if (c.nY <= 0) { c.nY = .4; c.y = H(c.x, c.z); c.p = Math.atan2(H(c.x - Math.sin(c.a) * .8, c.z - Math.cos(c.a) * .8) - H(c.x + Math.sin(c.a) * .8, c.z + Math.cos(c.a) * .8), 1.6); }   // am Hang geneigt
      const mi = c.fell * 2 + (c.gras ? 1 : 0), m = KH.M[mi]; if (n[mi] >= KH_KMAX) continue;
      _khE.set(c.p, c.a, 0); _khQ.setFromEuler(_khE); _khP.set(c.x, c.y, c.z); _khS.setScalar(c.s); _khM.compose(_khP, _khQ, _khS); m.setMatrixAt(n[mi]++, _khM); sx += c.x; sz += c.z; }
    h.mx = sx / h.K.length; h.mz = sz / h.K.length; }
  KH.M.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; }); }
