/* ============================================================ Kühe auf den Weiden (genähert, nicht nach Daten)
   Herden von 3 bis 9 Kühen (über 1200 m bis 14: Alpweiden) dort, wo das Luftbild Wiese zeigt (wie src/wiese.js: grün, nicht Wald, nicht Acker), ausserhalb der Orte,
   abseits von Strassen, Gebäuden, Bäumen und Wasser, nicht steiler als etwa 30 Grad, unter 2300 m. Rassen nach Landesteil genähert: im Westen mehr Fleckvieh
   (rotbraun mit weissem Kopf und weissen Beinen), sonst mehr Braunvieh (graubraun), dazu Holstein (schwarz mit weissem Bauch und weissen Beinen).
   Die Kühe grasen (Kopf unten), stehen oder gehen langsam ein paar Meter; jede trägt eine Glocke. Die Glocken (src/klang.js klHerden) folgen den sichtbaren Herden.
   Darstellung: je Fell und Haltung ein InstancedMesh (6 Draw-Calls für alle Kühe, 4 für alle Schafe). Keine Kollision mit der Figur.
   Kühe und Schafe kommen aus Blender (modelle/kuh.glb und schaf.glb, siehe khBlender und khSchaf). */
const KH = { H: [], t: 0, nT: 0, M: null }, KH_MAX = coarse ? 3 : 6, KH_R = coarse ? 300 : 450, KH_KMAX = coarse ? 36 : 80, KH_SMAX = coarse ? 40 : 100, KH_FELL = ['braun', 'fleck', 'holstein', 'schaf', 'schafbraun'];
/* Schafe (gleiche Logik): Herden von 8 bis 24 Tieren, bis 2700 m und bis etwa 40 Grad steil; über 1800 m 60 % der Herden, ab 1200 m 25 %, darunter 8 %. Weisses Alpenschaf (75 %) und
   schwarzbraunes Bergschaf (25 %), genähert; kleinere, hellere Glocken. */
/* Schafe aus Blender (modelle/schaf.glb, pipeline/blender/schaf.py, eigene Arbeit): Vlies aus verschmolzenen Wollbuckeln, dünne Beine, Kopf mit hängenden Ohren, Riemen und Glocke,
   stehend und grasend. Weisses Alpenschaf und schwarzbraunes Bergschaf (Farben wie bisher, genähert). Fehlt die Datei, bleiben die Schafe aus Quadern. */
const SCHAF_FARBE = {   // Wolle, Kopf, Unterbein, Klauen, Maul, Augen, Glocke, Riemen
  schaf: ['#e7e2d6', '#ddd6c8', '#cfc8ba', '#2a2420', '#3a302a', '#141210', '#b8902e', '#3a2a1e'],
  schafbraun: ['#4b3b30', '#2f241e', '#2a201b', '#1e1814', '#1e1814', '#0f0d0b', '#b8902e', '#3a2a1e'] };
function khSchaf(fell, gras) { const SB = tierGeo(KUH.S, 'schaf_' + (gras ? 'grast' : 'steht'), SCHAF_FARBE[fell]); if (SB) return SB; const K = zugBauer(), B = (x0, x1, y0, y1, z0, z1, c) => K.kiste(x0, x1, y0, y1, z0, z1, c), weiss = fell === 'schaf', WOLLE = weiss ? '#e7e2d6' : '#4b3b30', KOPF = weiss ? '#ddd6c8' : '#2f241e', BEIN = weiss ? '#cfc8ba' : '#2a201b';
  B(-.21, .21, .38, .82, -.5, .45, WOLLE); B(-.17, .17, .8, .88, -.42, .38, WOLLE); for (const sx of [-.12, .12]) for (const z of [-.38, .33]) { B(sx - .04, sx + .04, .02, .42, z - .04, z + .04, BEIN); B(sx - .045, sx + .045, 0, .04, z - .045, z + .045, '#2a2420'); }   // Wollkörper, Beine
  B(-.05, .05, .55, .72, -.56, -.5, WOLLE);                                                                                                               // Schwanz
  if (!gras) { B(-.1, .1, .62, .86, .42, .72, KOPF); B(-.07, .07, .62, .72, .72, .8, '#2a2420'); for (const q of [-1, 1]) B(q * .1, q * .2, .78, .82, .5, .58, KOPF); B(-.04, .04, .5, .6, .4, .48, '#b8902e'); }   // Kopf, Maul, Ohren, Glocke
  else { B(-.1, .1, .05, .32, .48, .72, KOPF); B(-.07, .07, .01, .08, .5, .7, '#2a2420'); for (const q of [-1, 1]) B(q * .1, q * .2, .26, .3, .52, .6, KOPF); B(-.04, .04, .3, .4, .44, .52, '#b8902e'); }
  return K.geo(); }
/* Kühe aus Blender (modelle/kuh.glb, pipeline/blender/kuh.py, eigene Arbeit): weicher Körper mit Hüfthöckern, Euter, Wamme, Klauen, Hörnern, Riemen und Glocke,
   stehend und grasend; Bereiche je Ecke, hier nach Rasse gefärbt (Holstein mit Flecken und Blesse). Handy: grobe Stufe. Fehlt die Datei, bleiben die Kühe aus Quadern. */
const KUH = { V: null, S: null, W: null, H: null, F: null, M: null, A: null, Z: null, Zug: null, Schiff: null, Heli: null, Flug: null, Seil: null, Moeb: null }, KUH_FARBE = {   // Fell, Bauch, Unterbein, Kopf, Maul, Klauen, Hörner, Euter, Augen, Glocke, Riemen, Quaste, Fleck, Blesse
  braun: ['#77675a', '#7d6e61', '#77675a', '#6a5b50', '#3b302b', '#2a2420', '#e6dcc2', '#d8a59c', '#141210', '#b8902e', '#3a2a1e', '#3f352e', '#77675a', '#6a5b50'],
  fleck: ['#9a5833', '#f0ebe2', '#f0ebe2', '#f0ebe2', '#d8a59c', '#2a2420', '#e6dcc2', '#d8a59c', '#141210', '#b8902e', '#3a2a1e', '#f0ebe2', '#9a5833', '#f0ebe2'],
  holstein: ['#1f1f1f', '#f2f2ee', '#f2f2ee', '#1f1f1f', '#3b302b', '#2a2420', '#e6dcc2', '#d8a59c', '#141210', '#b8902e', '#3a2a1e', '#f2f2ee', '#f2f2ee', '#f2f2ee'] };
async function tierLaden(datei) {                       // statische Netze mit Bereichen aus einer glb-Datei, oder null
  try { const r = await fetch(datei + '?v=' + MODELL_V); if (!r.ok) return null; const { js, acc } = glbLesen(await r.arrayBuffer()), V = {};
    for (const nd of js.nodes) { if (nd.mesh === undefined) continue; const pr = js.meshes[nd.mesh].primitives[0], A = pr.attributes, ix = acc(pr.indices).a;
      V[nd.name] = { pos: new THREE.BufferAttribute(acc(A.POSITION).a, 3), nor: glbAttr(acc(A.NORMAL), 3), idx: new THREE.BufferAttribute(ix instanceof Uint8Array ? Uint16Array.from(ix) : ix, 1), reg: glbBereich(acc(A.COLOR_0)) }; }
    return Object.keys(V).length ? V : null;
  } catch (e) { console.warn('Tiermodell (' + datei + ') nicht geladen:', e.message); return null; }
}
async function kuhLaden() { KUH.V = await tierLaden('modelle/kuh.glb'); KUH.S = await tierLaden('modelle/schaf.glb'); KUH.W = await tierLaden('modelle/wild.glb'); KUH.H = await tierLaden('modelle/hund.glb'); KUH.F = await tierLaden('modelle/wasservoegel.glb'); KUH.M = await tierLaden('modelle/murmeltier.glb'); KUH.A = await tierLaden(coarse ? 'modelle/auto_grob.glb' : 'modelle/auto.glb'); KUH.Z = await tierLaden(coarse ? 'modelle/zweirad_grob.glb' : 'modelle/zweirad.glb'); KUH.Zug = await tierLaden(coarse ? 'modelle/zug_grob.glb' : 'modelle/zug.glb'); KUH.Schiff = await tierLaden(coarse ? 'modelle/schiff_grob.glb' : 'modelle/schiff.glb'); KUH.Heli = await tierLaden(coarse ? 'modelle/heli_grob.glb' : 'modelle/heli.glb'); KUH.Flug = await tierLaden(coarse ? 'modelle/flugzeug_grob.glb' : 'modelle/flugzeug.glb'); KUH.Seil = await tierLaden(coarse ? 'modelle/seilbahn_grob.glb' : 'modelle/seilbahn.glb'); KUH.Moeb = await tierLaden('modelle/moebel.glb'); moebBlender(); KUH.Grab = await tierLaden('modelle/grab.glb'); fzgBlender(); }   // Kühe, Schafe, Wildtiere (src/wild.js), Hunde (src/d_ent.js), Schwäne und Enten (src/voegel.js), Murmeltiere, Autos, Zweiräder und Helikopter (src/d_ent.js), Züge (src/zuege.js), Schiffe (src/schiffe.js), Flugzeuge (src/flugzeuge.js), Seilbahnen (src/seilfahrt.js), Strassenmöbel (src/moebel.js), Gräber (src/freizeit.js)
function tierGeo(V0, art, F) { const V = V0 && ((coarse && V0[art + '_grob']) || V0[art] || V0[art + '_grob']); if (!V || !F) return null;   // Geometrie mit Farben je Bereich
  const C = F.map(c => { _col.set(c); return [_col.r, _col.g, _col.b]; }), col = new Float32Array(V.reg.length * 3); for (let i = 0; i < V.reg.length; i++) col.set(C[V.reg[i]] || C[0], i * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', V.pos); g.setAttribute('normal', V.nor); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(V.idx); return g; }
function khBlender(fell, gras) { return tierGeo(KUH.V, 'kuh_' + (gras ? 'grast' : 'steht'), KUH_FARBE[fell]); }
function khModell(fell, gras) { if (fell.startsWith('schaf')) return khSchaf(fell, gras); const KB = khBlender(fell, gras); if (KB) return KB; const K = zugBauer(), B = (x0, x1, y0, y1, z0, z1, c) => K.kiste(x0, x1, y0, y1, z0, z1, c);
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
function khInit() { KH.M = []; for (const f of KH_FELL) for (const g of [0, 1]) { const m = new THREE.InstancedMesh(khModell(f, g), ZUG_MAT, f.startsWith('schaf') ? KH_SMAX : KH_KMAX); m.count = 0; m.frustumCulled = false; m.castShadow = !coarse; m.receiveShadow = true; scene.add(m); KH.M.push(m); } }
function khWeide(x, z, schaf) { if (aufAcker(x, z)) return false; const f = wiFarbe(x, z); if (!f) return false; const R = f[0], G = f[1], Bc = f[2], L = (R + G + Bc) / 3;                       // Wiese im Luftbild
  if (!(G >= R * .98 && G >= Bc * 1.06 && L > 52 && L < 200)) return false; if (waterLevel(x, z) > -1e8 || wiDichte(x, z) > 25) return false;
  if (PLACES.some(p => Math.hypot(x - p.x, z - p.z) < p.r + 60)) return false; const nr = nearRoad(x, z, 9, 14); if (nr && nr.d < nr.rd.w / 2 + 7) return false;
  const y = H(x, z); if (y > (schaf ? 2700 : 2300) || Math.hypot(H(x + 3, z) - H(x - 3, z), H(x, z + 3) - H(x, z - 3)) / 6 > (schaf ? .85 : .58)) return false; return !collide(x, z, schaf ? .8 : 1.4, y + 1); }
function khNeu(px, pz) {
  for (let v = 0; v < 10; v++) { const w = Math.random() * TAU, d = 90 + Math.random() * (KH_R * .9 - 90), x = px + Math.sin(w) * d, z = pz + Math.cos(w) * d;
    if (KH.H.some(h => Math.hypot(h.x - x, h.z - z) < 220)) continue; const hh = H(x, z), zahl = a => KH.H.filter(h => h.art === a).reduce((s, h) => s + h.K.length, 0);
    let schaf = Math.random() < (hh > 1800 ? .6 : hh > 1200 ? .25 : .08); if (schaf && zahl('schaf') > KH_SMAX - 25) schaf = false; if (!schaf && zahl('kuh') > KH_KMAX - 14) { if (zahl('schaf') > KH_SMAX - 25) return false; schaf = true; }
    if (!khWeide(x, z, schaf)) continue; let n = 0; for (let k = 0; k < 8; k++) if (khWeide(x + Math.sin(k * TAU / 8) * 25, z + Math.cos(k * TAU / 8) * 25, schaf)) n++; if (n < 6) continue;
    if (d < 250) { ZUG_W.kg.center.set(x, H(x, z) + 1, z); ZUG_W.kg.radius = 30; const im = ZUG_W.fr.intersectsSphere(ZUG_W.kg); ZUG_W.kg.radius = 1.2; if (im) continue; }   // nicht vor den Augen auftauchen
    const alp = hh > 1200, soll = schaf ? 8 + Math.random() * 17 | 0 : alp ? 6 + Math.random() * 9 | 0 : 3 + Math.random() * 7 | 0, rw = x < -40000 ? .5 : .15, K = [], ab = schaf ? 1.5 : 2.6;
    for (let k = 0; k < soll * 3 && K.length < soll; k++) { const r = Math.sqrt(Math.random()) * 26, a = Math.random() * TAU, cx = x + Math.sin(a) * r, cz = z + Math.cos(a) * r;
      if (!khWeide(cx, cz, schaf) || K.some(c => Math.hypot(c.x - cx, c.z - cz) < ab)) continue; const q = Math.random();
      K.push({ x: cx, z: cz, y: H(cx, cz), a: Math.random() * TAU, za: 0, fell: schaf ? (q < .75 ? 3 : 4) : q < rw ? 1 : q < rw + .2 ? 2 : 0, gras: Math.random() < .6, zust: 'gras', t: Math.random() * 20, tx: cx, tz: cz, p: 0, s: .94 + Math.random() * .12, nY: 0 }); }
    if (K.length < (schaf ? 6 : 3)) continue; KH.H.push({ x, z, K, art: schaf ? 'schaf' : 'kuh' }); return true; }
  return false; }
const _khM = new THREE.Matrix4(), _khQ = new THREE.Quaternion(), _khE = new THREE.Euler(0, 0, 0, 'YXZ'), _khP = new THREE.Vector3(), _khS = new THREE.Vector3();
function updKuehe(dt, px, pz) { if (!started) return; if (!KH.M) khInit(); KH.t += dt;
  if (KH.t > KH.nT) { KH.nT = KH.t + 2.5; if (KH.H.length < (SPAR ? Math.ceil(KH_MAX / 2) : KH_MAX)) khNeu(px, pz); }
  KH.H = KH.H.filter(h => Math.hypot(h.x - px, h.z - pz) < KH_R + 150);
  const n = KH.M.map(() => 0);
  for (const h of KH.H) { let sx = 0, sz = 0;
    for (const c of h.K) { c.t -= dt;
      if (c.t <= 0) { const q = Math.random();                                                                                                       // neuer Zustand: grasen, stehen oder ein Stück gehen
        if (q < .55) { c.zust = 'gras'; c.gras = true; c.t = 10 + Math.random() * 30; }
        else if (q < .85) { c.zust = 'steh'; c.gras = false; c.t = 5 + Math.random() * 15; }
        else { const r = Math.sqrt(Math.random()) * 24, a = Math.random() * TAU, tx = h.x + Math.sin(a) * r, tz = h.z + Math.cos(a) * r;
          if (khWeide(tx, tz, h.art === 'schaf')) { c.zust = 'geh'; c.gras = false; c.tx = tx; c.tz = tz; c.t = 25; } else { c.zust = 'steh'; c.t = 4; } } }
      if (c.zust === 'geh') { const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz); c.za = Math.atan2(dx, dz);
        if (d < .5) { c.zust = 'gras'; c.gras = true; c.t = 10 + Math.random() * 25; } else if (Math.abs(angDiff(c.a, c.za)) < .5) { const v = h.art === 'schaf' ? .8 : .6; c.x += dx / d * v * dt; c.z += dz / d * v * dt; } }
      else if (c.zust === 'gras' && Math.sin(KH.t * .3 + c.s * 40) > .7) { c.x += Math.sin(c.a) * .06 * dt; c.z += Math.cos(c.a) * .06 * dt; }          // grasend ein paar Schritte weiter
      if (c.zust === 'geh') c.a += clamp(angDiff(c.a, c.za), -.6 * dt, .6 * dt);
      c.nY -= dt; if (c.nY <= 0) { c.nY = .4; c.y = H(c.x, c.z); c.p = Math.atan2(H(c.x - Math.sin(c.a) * .8, c.z - Math.cos(c.a) * .8) - H(c.x + Math.sin(c.a) * .8, c.z + Math.cos(c.a) * .8), 1.6); }   // am Hang geneigt
      const mi = c.fell * 2 + (c.gras ? 1 : 0), m = KH.M[mi]; if (n[mi] >= (c.fell >= 3 ? KH_SMAX : KH_KMAX)) continue;
      _khE.set(c.p, c.a, 0); _khQ.setFromEuler(_khE); _khP.set(c.x, c.y, c.z); _khS.setScalar(c.s); _khM.compose(_khP, _khQ, _khS); m.setMatrixAt(n[mi]++, _khM); sx += c.x; sz += c.z; }
    h.mx = sx / h.K.length; h.mz = sz / h.K.length; }
  KH.M.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; }); }
/* ============================================================ Murmeltiere (genähert, nicht nach Daten)
   Zwischen 1700 und 2700 m auf Alpweiden (Luftbild grün bis graugrün, nicht zu steil, abseits von Wegen): Gruppen von 2 bis 5 Tieren um einen Bau, 40 bis 220 m von der Figur.
   Sie sitzen aufrecht (Wache) oder fressen auf allen vieren. Kommt die Figur näher als 35 m, pfeift eines (Klang: src/klang.js klVoegel, MT.pfiff) und alle verschwinden für 25 bis 60 s im Bau.
   Höchstens 3 Gruppen (Handy 2); 2 Draw-Calls. */
const MT = { G: [], t: 0, nT: 0, M: null, pfiff: [] }, MT_MAX = coarse ? 2 : 3, MT_N = 20;
function mtModell(sitz) { const MB = tierGeo(KUH.M, sitz ? 'mt_sitz' : 'mt_lauf', ['#8a6a48', '#b39a78', '#4a3a2c', '#141210', '#4a3a2c']); if (MB) return MB;   // aus Blender (modelle/murmeltier.glb): Fell, Bauch, Schnauze, Augen, Schwanzspitze und Pfoten
  const K = zugBauer(), B = (x0, x1, y0, y1, z0, z1, c) => K.kiste(x0, x1, y0, y1, z0, z1, c), F = '#8a6a48', HELL = '#b39a78', D = '#4a3a2c';
  if (sitz) { B(-.11, .11, 0, .4, -.1, .1, F); B(-.08, .08, .08, .34, .09, .12, HELL); B(-.07, .07, .4, .52, -.05, .1, F); B(-.04, .04, .42, .48, .1, .14, D); B(-.03, .03, 0, .05, -.2, -.08, D); }   // aufrecht: Körper, Bauch, Kopf, Nase, Schwanz
  else { B(-.11, .11, 0, .2, -.24, .2, F); B(-.07, .07, .04, .16, .18, .32, F); B(-.04, .04, .06, .11, .32, .35, D); B(-.03, .03, .05, .1, -.4, -.24, D); }                // auf allen vieren
  return K.geo(); }
function mtWeide(x, z) { if (waterLevel(x, z) > -1e8) return false; const f = wiFarbe(x, z); if (!f) return false; const R = f[0], G = f[1], Bc = f[2], L = (R + G + Bc) / 3; if (!(G >= R * .94 && G >= Bc * 1.02 && L > 50 && L < 210)) return false;
  const y = H(x, z); if (y < 1700 || y > 2700 || Math.hypot(H(x + 3, z) - H(x - 3, z), H(x, z + 3) - H(x, z - 3)) / 6 > .9) return false; const nr = nearRoad(x, z, 9, 12); return !(nr && nr.d < nr.rd.w / 2 + 8) && !collide(x, z, .5, y + .5); }
function mtNeu(px, pz) {
  for (let v = 0; v < 10; v++) { const w = Math.random() * TAU, d = 40 + Math.random() * 180, x = px + Math.sin(w) * d, z = pz + Math.cos(w) * d;
    if (MT.G.some(g => Math.hypot(g.x - x, g.z - z) < 120) || !mtWeide(x, z)) continue; const n = 2 + Math.random() * 4 | 0, T = [];
    for (let k = 0; k < n * 3 && T.length < n; k++) { const tx = x + (Math.random() - .5) * 14, tz = z + (Math.random() - .5) * 14; if (mtWeide(tx, tz)) T.push({ x: tx, z: tz, y: H(tx, tz), a: Math.random() * TAU, sitz: Math.random() < .4, t: Math.random() * 10 }); }
    if (T.length >= 2) { MT.G.push({ x, z, T, weg: 0 }); return true; } }
  return false; }
const _mtM = new THREE.Matrix4(), _mtQ = new THREE.Quaternion(), _mtP = new THREE.Vector3(), _mtS = new THREE.Vector3(1, 1, 1), _mtY = new THREE.Vector3(0, 1, 0);
function updMurmeltiere(dt, px, pz) { if (!started) return; if (!MT.M) { MT.M = [0, 1].map(s => { const m = new THREE.InstancedMesh(mtModell(s), ZUG_MAT, MT_N); m.count = 0; m.frustumCulled = false; scene.add(m); return m; }); }
  MT.t += dt; const tag = state.time >= 7 && state.time <= 19.5; if (MT.t > MT.nT) { MT.nT = MT.t + 4; if (tag && MT.G.length < (SPAR ? 1 : MT_MAX) && H(px, pz) > 1500) mtNeu(px, pz); }
  MT.G = MT.G.filter(g => Math.hypot(g.x - px, g.z - pz) < 320); const n = [0, 0];
  for (const g of MT.G) { const d = Math.hypot(g.x - px, g.z - pz);
    if (g.weg > 0) { g.weg -= dt; continue; } if (d < 35 || !tag) { g.weg = 25 + Math.random() * 35; if (tag && MT.pfiff.length < 8) MT.pfiff.push([g.x, g.z]); continue; }                // zu nahe: pfeifen und in den Bau
    for (const b of g.T) { b.t -= dt; if (b.t <= 0) { b.t = 5 + Math.random() * 15; b.sitz = Math.random() < .45; b.a += (Math.random() - .5) * 2; }
      const s = b.sitz ? 1 : 0; if (n[s] >= MT_N) continue; _mtQ.setFromAxisAngle(_mtY, b.a); _mtP.set(b.x, b.y, b.z); _mtM.compose(_mtP, _mtQ, _mtS); MT.M[s].setMatrixAt(n[s]++, _mtM); } }
  MT.M.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; }); }
