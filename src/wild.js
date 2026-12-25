/* ============================================================ Wildtiere (genähert, nicht nach Daten)
   Rehe: in der Morgen- und Abenddämmerung (5.30–9.30 und 16.30–21.30 Uhr) 1 bis 3 Tiere auf Wiesen am Waldrand unter 1700 m: Luftbild grün wie bei den Kühen,
   und in einer von acht Richtungen liegt bis 45 m Wald (sehr dunkles Grün). Ausserhalb der Orte und mindestens 15 m von Strassen. Sommerfell rotbraun mit weissem Spiegel.
   Gämsen: Gruppen von 3 bis 8 Tieren zwischen 1500 und 2800 m an steilen Hängen (etwa 25 bis 55 Grad) auf Alpweide oder Fels, abseits der Wege.
   Steinböcke: Gruppen von 2 bis 6 Tieren zwischen 1900 und 3100 m im Fels und auf steinigen Rasen (graues bis graugrünes Luftbild); Böcke mit langen, gebogenen Hörnern.
   Die Tiere äsen (Kopf unten) oder stehen und sichern. Kommt die Figur zu nahe (Reh 70 m, Gämse 90 m, Steinbock 35 m), fliehen sie von ihr weg (Rehe mit einem Schreckruf,
   Klang: src/klang.js klVoegel, WD.ruf) und verschwinden nach einigen Sekunden; die Stelle bleibt dann leer.
   Höchstens 2 Gruppen je Art (Handy und Sparbetrieb 1), 60 bis 320 m von der Figur, nicht vor den Augen auftauchend. 6 Draw-Calls (je Art und Haltung ein InstancedMesh).
   Modelle aus Blender (modelle/wild.glb, siehe wdModell). */
const WD = { G: [], t: 0, nT: 0, M: null, ruf: [], leer: [] }, WD_N = 24, WD_ARTEN = ['reh', 'gams', 'stein'];
/* Wildtiere aus Blender (modelle/wild.glb, pipeline/blender/wild.py, eigene Arbeit): weiche Körper mit Artmerkmalen (Reh mit Spiegel, Gämse mit Aalstrich, Gesichtsstreifen
   und Krucken, Steinbock mit hellem Bauch, Bart und gebogenen Hörnern), sichernd und äsend. Farben wie bisher (genähert). Fehlt die Datei, bleiben die Tiere aus Quadern. */
const WILD_FARBE = {   // Fell, Unterbein, Kopf, Äser, Horn, Spiegel, Aalstrich, Bauch, Gesichtsstreifen, Augen, Schalen, Bart
  reh: ['#9b5a2e', '#7a4a2a', '#9b5a2e', '#2a201a', '#8a7a62', '#f0ece2', '#9b5a2e', '#b07a50', '#9b5a2e', '#141210', '#2a201a', '#9b5a2e'],
  gams: ['#8a6a4a', '#3a2a1e', '#e8e0d0', '#1e1814', '#1e1814', '#8a6a4a', '#1e1814', '#8a6a4a', '#1e1814', '#141210', '#1e1814', '#8a6a4a'],
  stein: ['#7b6f60', '#4a4036', '#6f6456', '#3a332c', '#8a7a62', '#7b6f60', '#7b6f60', '#a09482', '#6f6456', '#141210', '#2a241e', '#3a332c'] };
function wdModell(art, aes) { const WB = tierGeo(KUH.W, art + '_' + (aes ? 'aest' : 'steht'), WILD_FARBE[art]); if (WB) return WB; const K = zugBauer(), B = (x0, x1, y0, y1, z0, z1, c) => K.kiste(x0, x1, y0, y1, z0, z1, c), S = (a, b, r, c) => K.stab(a, b, r, c);
  const F = { reh: ['#9b5a2e', '#7a4a2a', '#9b5a2e', '#2a201a'], gams: ['#8a6a4a', '#3a2a1e', '#e8e0d0', '#1e1814'], stein: ['#7b6f60', '#4a4036', '#6f6456', '#3a332c'] }[art], [FELL, BEIN, KOPF, D] = F;
  const g = art === 'stein' ? 1.12 : 1, h = art === 'reh' ? .45 : art === 'gams' ? .5 : .55;                                                            // Widerristhöhe Reh 0,75 m, Gämse 0,82 m, Steinbock 0,93 m
  const rh = art === 'reh' ? .3 : art === 'gams' ? .32 : .34 * g; B(-.16 * g, .16 * g, h, h + rh, -.45 * g, .4 * g, FELL);                                 // Rumpf
  if (art === 'reh') B(-.12, .12, h + .04, h + .27, -.47, -.44, '#f0ece2');                                                                               // weisser Spiegel
  if (art === 'gams') B(-.04, .04, h + rh, h + rh + .02, -.45, .4, D);                                                                                         // dunkler Aalstrich
  if (art === 'stein') B(-.13 * g, .13 * g, h - .01, h + .1, -.35, .3, '#a09482');                                                                         // heller Bauch
  for (const sx of [-.09 * g, .09 * g]) for (const z of [-.36 * g, .32 * g]) S([sx, 0, z], [sx, h + .05, z], .028 * g, BEIN);                              // Beine
  const hals0 = [0, h + rh - .08, .34 * g], kopf = aes ? [0, .2, .62 * g] : [0, h + rh + .16, .52 * g];                                                     // Hals nach oben oder zum Boden
  S(hals0, kopf, .07 * g, FELL); const [kx, ky, kz] = kopf, kl = .22 * g;
  B(kx - .065 * g, kx + .065 * g, ky - .06, ky + .08, kz - .02, kz + kl, KOPF); B(kx - .045, kx + .045, ky - .06, ky + .02, kz + kl, kz + kl + .05, D);      // Kopf, Äser
  if (art === 'gams') for (const s of [-1, 1]) B(s * .045, s * .067, ky - .05, ky + .07, kz + .02, kz + kl, D);                                          // schwarze Gesichtsstreifen
  for (const s of [-1, 1]) B(s * .05, s * .12, ky + .06, ky + .14, kz + .01, kz + .05, art === 'gams' ? KOPF : FELL);                                       // Lauscher
  if (art === 'gams') for (const s of [-1, 1]) { S([s * .03, ky + .07, kz + .06], [s * .035, ky + .19, kz + .07], .012, D); S([s * .035, ky + .19, kz + .07], [s * .035, ky + .18, kz + .02], .012, D); }   // kurze Krucken
  if (art === 'stein') { B(-.025, .025, ky - .14, ky - .05, kz + .12, kz + .17, D);                                                                       // Bart
    for (const s of [-1, 1]) { let p = [s * .035, ky + .07, kz + .06]; for (let i = 1; i <= 6; i++) { const w = i / 6 * 2.4, q = [s * (.035 + i * .012), ky + .07 + Math.sin(w) * .32, kz + .06 - (1 - Math.cos(w)) * .26]; S(p, q, .026 - i * .002, '#8a7a62'); p = q; } } }   // Hörner nach hinten gebogen
  return K.geo(); }
function wdInit() { WD.M = []; for (const a of WD_ARTEN) for (const g of [0, 1]) { const m = new THREE.InstancedMesh(wdModell(a, g), ZUG_MAT, WD_N); m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = !coarse; scene.add(m); WD.M.push(m); } }
function wdNeig(x, z) { return Math.hypot(H(x + 3, z) - H(x - 3, z), H(x, z + 3) - H(x, z - 3)) / 6; }
function wdWald(x, z) { const f = wiFarbe(x, z); if (!f) return false; const L = (f[0] + f[1] + f[2]) / 3; return L < 48 && f[1] >= f[0] * .95 && f[1] >= f[2]; }   // sehr dunkles Grün
function wdOrt(art, x, z) { if (waterLevel(x, z) > -1e8) return false; const f = wiFarbe(x, z); if (!f) return false; const R = f[0], G = f[1], Bc = f[2], L = (R + G + Bc) / 3, y = H(x, z), s = wdNeig(x, z);
  const nr = nearRoad(x, z, 9, 22); if (nr && nr.d < nr.rd.w / 2 + (art === 'reh' ? 15 : 20)) return false;
  if (art === 'reh') { if (y > 1700 || s > .6 || !(G >= R * .98 && G >= Bc * 1.06 && L > 52 && L < 200) || wiDichte(x, z) > 15) return false; if (PLACES.some(p => Math.hypot(x - p.x, z - p.z) < p.r + 120)) return false; }
  else if (art === 'gams') { if (y < 1500 || y > 2800 || s < .45 || s > 1.5 || L < 50 || L > 210 || !(G >= R * .9)) return false; }                   // Alpweide oder Fels, kein Schnee
  else { if (y < 1900 || y > 3100 || s < .3 || s > 1.6 || L < 60 || L > 210 || Math.max(R, G, Bc) - Math.min(R, G, Bc) > 40) return false; }              // grau bis graugrün: Fels, steiniger Rasen
  return !collide(x, z, .6, y + .8); }
function wdNeu(art, px, pz) {
  for (let v = 0; v < 12; v++) { const w = Math.random() * TAU, d = 60 + Math.random() * 260, x = px + Math.sin(w) * d, z = pz + Math.cos(w) * d;
    if (WD.G.some(g => Math.hypot(g.x - x, g.z - z) < 150) || WD.leer.some(l => Math.hypot(l[0] - x, l[1] - z) < 200) || !wdOrt(art, x, z)) continue;
    if (art === 'reh') { let wald = false; for (let k = 0; k < 8 && !wald; k++) for (const r of [25, 45]) if (wdWald(x + Math.sin(k * TAU / 8) * r, z + Math.cos(k * TAU / 8) * r)) { wald = true; break; } if (!wald) continue; }
    if (d < 250) { ZUG_W.kg.center.set(x, H(x, z) + 1, z); ZUG_W.kg.radius = 25; const im = ZUG_W.fr.intersectsSphere(ZUG_W.kg); ZUG_W.kg.radius = 1.2; if (im) continue; }   // nicht vor den Augen auftauchen
    const soll = art === 'reh' ? 1 + Math.random() * 3 | 0 : art === 'gams' ? 3 + Math.random() * 6 | 0 : 2 + Math.random() * 5 | 0, T = [];
    for (let k = 0; k < soll * 4 && T.length < soll; k++) { const r = Math.sqrt(Math.random()) * (art === 'reh' ? 12 : 22), a = Math.random() * TAU, tx = x + Math.sin(a) * r, tz = z + Math.cos(a) * r;
      if (!wdOrt(art, tx, tz) || T.some(t => Math.hypot(t.x - tx, t.z - tz) < 1.6)) continue; T.push({ x: tx, z: tz, y: H(tx, tz), a: Math.random() * TAU, aes: Math.random() < .6, t: Math.random() * 12, s: .9 + Math.random() * .2, p: 0, nY: 0 }); }
    if (T.length) { WD.G.push({ art, x, z, T, flucht: 0, fx: 0, fz: 0 }); return true; } }
  return false; }
const _wdM = new THREE.Matrix4(), _wdQ = new THREE.Quaternion(), _wdE = new THREE.Euler(0, 0, 0, 'YXZ'), _wdP = new THREE.Vector3(), _wdS = new THREE.Vector3();
function updWild(dt, px, pz) { if (!started) return; if (!WD.M) wdInit(); WD.t += dt; const t = state.time, daemmer = (t >= 5.5 && t <= 9.5) || (t >= 16.5 && t <= 21.5), tag = t >= 6.5 && t <= 20;
  if (WD.t > WD.nT) { WD.nT = WD.t + 3; const max = SPAR || coarse ? 1 : 2, yp = H(px, pz);
    for (const art of WD_ARTEN) { if (WD.G.filter(g => g.art === art).length >= max) continue; if (art === 'reh' ? !daemmer || yp > 1900 : !tag || yp < (art === 'gams' ? 1100 : 1500)) continue; wdNeu(art, px, pz); }
    WD.leer = WD.leer.filter(l => WD.t < l[2]); }
  WD.G = WD.G.filter(g => { const d = Math.hypot(g.x - px, g.z - pz); if (d > 420 || (g.art === 'reh' && !daemmer && !g.flucht) || (g.flucht && g.flucht > 7)) { if (g.flucht) WD.leer.push([g.x, g.z, WD.t + 240]); return false; } return true; });
  const n = WD.M.map(() => 0);
  for (const g of WD.G) { const ai = WD_ARTEN.indexOf(g.art), nah = g.art === 'reh' ? 70 : g.art === 'gams' ? 90 : 35;
    if (!g.flucht) { for (const b of g.T) if (Math.hypot(b.x - px, b.z - pz) < nah) { g.flucht = .001; const dx = g.x - px, dz = g.z - pz, l = Math.hypot(dx, dz) || 1; g.fx = dx / l; g.fz = dz / l; if (g.art === 'reh' && WD.ruf.length < 8) WD.ruf.push([b.x, b.z]); break; } }
    else g.flucht += dt;
    for (const b of g.T) {
      if (g.flucht) { const v = g.art === 'reh' ? 9 : g.art === 'gams' ? 6.5 : 3, za = Math.atan2(g.fx, g.fz) + (b.s - 1) * 2; b.a += clamp(angDiff(b.a, za), -4 * dt, 4 * dt); b.aes = false;   // Flucht von der Figur weg
        b.x += Math.sin(b.a) * v * dt; b.z += Math.cos(b.a) * v * dt; b.nY = 0; }
      else { b.t -= dt; if (b.t <= 0) { b.t = 4 + Math.random() * 14; b.aes = Math.random() < .6; b.a += (Math.random() - .5) * 1.6; }
        if (b.aes && Math.sin(WD.t * .4 + b.s * 30) > .75) { b.x += Math.sin(b.a) * .1 * dt; b.z += Math.cos(b.a) * .1 * dt; } }                                    // äsend ein paar Schritte weiter
      b.nY -= dt; if (b.nY <= 0) { b.nY = g.flucht ? .1 : .5; b.y = H(b.x, b.z); b.p = clamp(Math.atan2(H(b.x - Math.sin(b.a) * .5, b.z - Math.cos(b.a) * .5) - H(b.x + Math.sin(b.a) * .5, b.z + Math.cos(b.a) * .5), 1), -.3, .3); }   // am Hang nur wenig geneigt
      const mi = ai * 2 + (b.aes ? 1 : 0), m = WD.M[mi]; if (n[mi] >= WD_N) continue; const hop = g.flucht && g.art !== 'stein' ? Math.abs(Math.sin(WD.t * 9 + b.s * 20)) * .35 : 0;   // Fluchtsprünge
      _wdE.set(b.p, b.a, 0); _wdQ.setFromEuler(_wdE); _wdP.set(b.x, b.y + hop, b.z); _wdS.setScalar(b.s); _wdM.compose(_wdP, _wdQ, _wdS); m.setMatrixAt(n[mi]++, _wdM); } }
  WD.M.forEach((m, i) => { m.count = n[i]; m.visible = n[i] > 0; m.instanceMatrix.needsUpdate = true; }); }
