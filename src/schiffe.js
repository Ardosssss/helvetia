/* ============================================================ Kursschiffe und Fähren auf den Seen (schiffe/faehren.json, erzeugt von pipeline/faehren.py aus OSM route=ferry, ODbL)
   Schiffe fahren auf den Schiffslinien in der Nähe der Figur hin und her: vor den Enden (Landestege) langsamer, dort 40 bis 90 s Halt, dann zurück.
   Höhe: Seespiegel des Spiels; über Land (Steg, ungenaue Linie) die letzte Wasserhöhe. Kursschiff 48 m lang mit zwei Decks, Autofähre 50 m mit offenem
   Wagendeck; weiss mit dunkelblauem Rumpf, wehende Fahne nach dem Land der Linie (schFahne), Fenster nachts beleuchtet, Positionslichter (rot links, grün rechts, weiss am Mast),
   Kielwasser nach Tempo (schKielTex), Typhon beim Ablegen (S.horn, src/klang.js). Masse, Farben,
   Tempo (Kursschiff 24 km/h, Fähre 18 km/h) genähert. Kein Fahrplan; höchstens 3 Schiffe (Handy 2), bis 2 km sichtbar. */
const SCH = { daten: null, laden: false, L: [], G: {}, t: 0, nT: 0 };
const SCH_MAX = coarse ? 2 : 3, SCH_R = coarse ? 1300 : 2000;
function schBlender(art) {                                // Kursschiff und Fähre aus Blender (modelle/schiff.glb, pipeline/blender/schiff.py), Lichterlagen wie unten
  const M = KUH.Schiff, n = art === 'faehre' ? 'faehre' : 'motor'; if (!M || !(M[n] || M[n + '_grob'])) return null;
  const k = tierGeo(M, n, ['#1f2d3f', '#f1f1ec', '#b3262b', '#2d3439', '#8b9096', '#1a1f23', '#e8e8e2', '#1e2a3a', '#d9d9d4', '#d52b1e', '#ffffff', '#e4e6e6']); if (!k) return null;   // Rumpf, weiss, Linie, Fensterband, Deck, Scheibe, Kamin, Kaminkopf, Mast, frei, Fahrspuren, Geländer
  const fahre = n === 'faehre', L = fahre ? 50 : 48, W = fahre ? 13 : 9, h = W / 2, zb = L / 2 - (fahre ? 6 : 9);
  return { k, g: tierGeo(M, n + '_glas', ['#ffffff']), L, W, mast: [fahre ? h - 1.8 : 0, fahre ? 12.6 : 12.1, fahre ? 0 : zb - 12.93], seite: [h, 2.1, zb - 3], fahne: fahre ? [h - 1.8, 11.1, -2.89] : [0, 4.4, -L / 2 + .21] }; }
function schModell(art) { const B0 = schBlender(art); if (B0) return B0; const K = zugBauer(), G = zugBauer(), B = (x0, x1, y0, y1, z0, z1, c) => K.kiste(x0, x1, y0, y1, z0, z1, c);
  const fahre = art === 'faehre', L = fahre ? 50 : 48, W = fahre ? 13 : 9, h = W / 2, zb = L / 2 - (fahre ? 6 : 9), RUMPF = '#1f2d3f', WEISS = '#f1f1ec';
  K.hexa([[-h * .8, -1.6, -L / 2], [h * .8, -1.6, -L / 2], [-h, .8, -L / 2], [h, .8, -L / 2], [-h * .8, -1.6, zb], [h * .8, -1.6, zb], [-h, .8, zb], [h, .8, zb]], RUMPF);   // Rumpf bis 1,6 m unter Wasser
  K.hexa([[-h * .8, -1.6, zb], [h * .8, -1.6, zb], [-h, .8, zb], [h, .8, zb], [-.2, -1.2, L / 2], [.2, -1.2, L / 2], [-.25, .9, L / 2 + 1.2], [.25, .9, L / 2 + 1.2]], RUMPF);   // Bug
  B(-h, h, .8, 1.9, -L / 2, zb, WEISS); K.hexa([[-h, .8, zb], [h, .8, zb], [-h, 1.9, zb], [h, 1.9, zb], [-.25, .9, L / 2 + 1.2], [.25, .9, L / 2 + 1.2], [-.3, 2.0, L / 2 + 1.4], [.3, 2.0, L / 2 + 1.4]], WEISS);   // weisses Schanzkleid
  B(-h - .02, h + .02, .78, .92, -L / 2, zb, '#b3262b');                                                                                            // rote Linie (genähert)
  const pane = (x, y0, y1, z0, z1) => { for (let z = z0; z < z1 - 1; z += 1.6) G.quad([x, y0, z], [x, y1, z], [x, y1, z + 1.2], [x, y0, z + 1.2], '#ffffff', [0, (y0 + y1) / 2, z + .6]); };
  if (!fahre) { B(-h + .6, h - .6, 1.9, 4.4, -L / 2 + 3, zb - 2, WEISS); B(-h + .58, h - .58, 2.6, 3.8, -L / 2 + 3.5, zb - 2.5, '#2d3439'); pane(h - .56, 2.7, 3.7, -L / 2 + 4, zb - 3); pane(-h + .56, 2.7, 3.7, -L / 2 + 4, zb - 3);   // Hauptdeck
    B(-h + 1.2, h - 1.2, 4.4, 6.6, -L / 2 + 8, zb - 8, WEISS); B(-h + 1.18, h - 1.18, 5.0, 6.0, -L / 2 + 8.5, zb - 8.5, '#2d3439'); pane(h - 1.16, 5.1, 5.9, -L / 2 + 9, zb - 9); pane(-h + 1.16, 5.1, 5.9, -L / 2 + 9, zb - 9);   // Oberdeck
    B(-2.2, 2.2, 6.6, 8.4, zb - 12, zb - 8, WEISS); B(-2.18, 2.18, 7.4, 8.1, zb - 8.02, zb - 7.98, '#1a1f23');                                // Steuerhaus mit Frontscheibe
    B(-.8, .8, 6.6, 10.5, -4, -2.2, '#e8e8e2'); B(-.82, .82, 9.6, 10.5, -4.02, -2.18, '#1e2a3a'); }                                         // Kamin
  else { B(-h + .4, h - .4, .9, 1.0, -L / 2 + 1, zb, '#4a4d50'); B(-h, -h + .4, .9, 2.6, -L / 2, zb, WEISS); B(h - .4, h, .9, 2.6, -L / 2, zb, WEISS);   // Wagendeck mit Seitenwänden
    B(h - 3.2, h - .4, 2.6, 7.2, -8, 8, WEISS); B(h - 3.22, h - .38, 5.6, 6.6, -7.5, 7.5, '#2d3439'); pane(h - .37, 5.7, 6.5, -7, 7); pane(h - 3.23, 5.7, 6.5, -7, 7);   // Aufbau seitlich
    B(h - 3, h - .6, 7.2, 8.8, -3, 3, WEISS); B(h - 3.02, h - .58, 7.9, 8.5, 2.98, 3.02, '#1a1f23'); }
  B(-.07, .07, fahre ? 8.8 : 8.4, fahre ? 12.5 : 12, zb - 13, zb - 12.86, '#d9d9d4');                                                             // Mast
  if (fahre) B(h - 1.83, h - 1.77, 8.8, 11.1, -2.92, -2.86, '#d9d9d4'); else B(-.03, .03, 1.9, 4.45, -L / 2 + .18, -L / 2 + .24, '#d9d9d4');       // Flaggenstock
  return { k: K.geo(), g: G.geo(), L, W, mast: [0, fahre ? 12.6 : 12.1, zb - 12.93], seite: [h, 2.1, zb - 3], fahne: fahre ? [h - 1.8, 11.1, -2.89] : [0, 4.4, -L / 2 + .21] }; }
/* Fahne am Flaggenstock (Kursschiff am Heck, Fähre hinten auf der Brücke): Land der Linie (Bits 1 bis 3, pipeline/faehren.py: 0 Schweiz, 1 Deutschland, 2 Frankreich, 3 Italien, 4 Österreich),
   Tuch aus src/fahnen.js im Format 3:2. Sie zeigt mit dem scheinbaren Wind: Wind (bootWind, 3 m/s genähert) minus Fahrt des Schiffs. */
const SCH_FM = {};
function schFahne(T, land) { const art = [1, 4, 5, 6, 7][land] || 1, f = new THREE.Mesh(faTuch(), SCH_FM[art] || (SCH_FM[art] = faMat(art, true))); f.scale.set(1.35, .9, 1); f.position.set(T.fahne[0], T.fahne[1], T.fahne[2]); f.castShadow = !coarse; return f; }
function schTyp(art) { let T = SCH.G[art]; if (T) return T; const V = schModell(art);
  V.kw = schKielGeo(V.L, V.W); V.kt = schKielTex(V.L, V.W); T = SCH.G[art] = V; return T; }
/* Kielwasser je Schiffsart: Keilarme im Kelvin-Winkel (halber Öffnungswinkel 19,5°) mit Querwellen, Bugwelle entlang der Bordwand, Schraubenwasser hinter dem Heck.
   Trapez vom Bug bis SCH_KL hinter das Heck; u läuft über die volle Breite jeder Zeile, darum liegen die Keilarme in der Textur auf festen Spalten. Stärke nach Tempo (updSchiffe). */
const SCH_KL = coarse ? 90 : 150, SCH_TAN = .3536;
function schKielBreite(W, t) { return W / 2 + 2 + (SCH_TAN + .02) * t; }
function schKielGeo(L, W, KL = SCH_KL) { const LW = L + 1.2 + KL, N = 16, P = [], U = [], I = [], NO = [];
  for (let r = 0; r <= N; r++) { const t = r / N * LW, hw = schKielBreite(W, t), z = L / 2 + 1.2 - t; P.push(-hw, 0, z, hw, 0, z); U.push(0, 1 - r / N, 1, 1 - r / N); NO.push(0, 1, 0, 0, 1, 0);
    if (r) { const a = (r - 1) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NO, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; }
function schKielTex(L, W, KL = SCH_KL) { const NU = 128, NV = 512, LW = L + 1.2 + KL, c = document.createElement('canvas'); c.width = NU; c.height = NV; const cx = c.getContext('2d'), im = cx.createImageData(NU, NV), D = im.data;
  const GU = 24, GV = 110, R = Float32Array.from({ length: (GU + 1) * (GV + 1) }, Math.random), sm = f => f * f * (3 - 2 * f);
  const rn = (u, v) => { const x = u * GU, y = v * GV, i = Math.min(GU - 1, x | 0), j = Math.min(GV - 1, y | 0), fx = sm(x - i), fy = sm(y - j), k = j * (GU + 1) + i;   // glattes Rauschen (Schaumflecken um 2 m)
    return (R[k] * (1 - fx) + R[k + 1] * fx) * (1 - fy) + (R[k + GU + 1] * (1 - fx) + R[k + GU + 2] * fx) * fy; };
  for (let j = 0; j < NV; j++) { const t = j / (NV - 1) * LW, hw = schKielBreite(W, t), arm = .3 + SCH_TAN * t, sg = .9 + .015 * t, fa = Math.pow(1 - j / NV, 1.6), rumpf = Math.min(W / 2, .3 + t * W / 18);
    for (let i = 0; i < NU; i++) { const x = (i / (NU - 1) - .5) * 2 * hw, ax = Math.abs(x), n = rn(i / (NU - 1), j / (NV - 1));
      let a = .32 * Math.exp(-(((ax - arm) / sg) ** 2)) * fa * (.55 + .45 * n);                                                                     // Keilarme: nur leicht aufgehellt
      if (t < 16) a = Math.max(a, Math.exp(-(((ax - rumpf - .5) / 1.2) ** 2)) * Math.pow(1 - t / 16, .7) * (.5 + .5 * n));                      // Bugwelle an der Bordwand
      if (t > L - 2) { const tt = t - L + 2, tw = W * .28 + .09 * tt; a = Math.max(a, Math.exp(-((x / tw) ** 2)) * Math.exp(-tt / (KL * .35)) * (.4 + .6 * n) * (1 + .5 * Math.exp(-tt / 8))); }   // Schraubenwasser
      const k = (j * NU + i) * 4; D[k] = D[k + 1] = D[k + 2] = 255; D[k + 3] = Math.min(255, a * 255); } }
  cx.putImageData(im, 0, 0); const T = new THREE.CanvasTexture(c); T.anisotropy = 4; return T; }
function schLaden() { if (SCH.laden) return; SCH.laden = true;
  (typeof fetch === 'function' ? fetch('schiffe/faehren.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => {
    SCH.daten = []; if (!d) return;
    for (const e of d.w) { const n = (e.length - 2) / 2; if (n < 2) continue; const P = new Float64Array(n * 2), cum = new Float64Array(n);
      for (let i = 0; i < n; i++) { P[i * 2] = e[2 + i * 2] / 10; P[i * 2 + 1] = e[3 + i * 2] / 10; if (i) cum[i] = cum[i - 1] + Math.hypot(P[i * 2] - P[i * 2 - 2], P[i * 2 + 1] - P[i * 2 - 1]); }
      if (cum[n - 1] < 300) continue; let xa = 1e9, xb = -1e9, za = 1e9, zb = -1e9; for (let i = 0; i < n; i++) { xa = Math.min(xa, P[i * 2]); xb = Math.max(xb, P[i * 2]); za = Math.min(za, P[i * 2 + 1]); zb = Math.max(zb, P[i * 2 + 1]); }
      SCH.daten.push({ art: e[0] & 1 ? 'faehre' : 'kurs', land: e[0] >> 1, name: e[1], P, cum, n, len: cum[n - 1], xa, xb, za, zb }); } }); }
function schWasserY(x, z) { const R = regions.get(RK(Math.floor(x / REG), Math.floor(z / REG))), wy = R ? objWasserY(R, x, z) : null; return wy !== null ? wy : waterLevel(x, z); }   // gezeichnete Wasserfläche (c_zone.js: Uferpunkte auf rawH + .08, dazwischen linear), sonst Seespiegel
function schKielLage(S, T) { T = T || SCH.G[S.r.art]; const fx = Math.sin(S.a), fz = Math.cos(S.a), lx = fz, lz = -fx, KL = T.KL || SCH_KL, b = T.L / 2 + KL * .8, q = KL * .3;   // Kielwasser nach dem Gefälle der Wasserfläche neigen
  const y0 = S.y, ye = schWasserY(S.x - fx * b, S.z - fz * b), yl = schWasserY(S.x - fx * b + lx * q, S.z - fz * b + lz * q), yr = schWasserY(S.x - fx * b - lx * q, S.z - fz * b - lz * q);
  S.kx = ye > -1e8 ? Math.atan2(ye - y0, b) : 0; S.kz = yl > -1e8 && yr > -1e8 ? Math.atan2(yl - yr, 2 * q) : 0; }
function schOrt(r, s, o) { s = clamp(s, 0, r.len); let lo = 0, hi = r.n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (r.cum[m] <= s) lo = m; else hi = m; }
  const l = r.cum[hi] - r.cum[lo] || 1, f = (s - r.cum[lo]) / l, P = r.P; o.x = P[lo * 2] + (P[hi * 2] - P[lo * 2]) * f; o.z = P[lo * 2 + 1] + (P[hi * 2 + 1] - P[lo * 2 + 1]) * f;
  o.tx = (P[hi * 2] - P[lo * 2]) / l; o.tz = (P[hi * 2 + 1] - P[lo * 2 + 1]) / l; return o; }
function schNeu(px, pz) { const K = SCH.daten.filter(r => r.xa < px + SCH_R && r.xb > px - SCH_R && r.za < pz + SCH_R && r.zb > pz - SCH_R && !SCH.L.some(s => s.r === r)); if (!K.length) return false;
  for (let v = 0; v < 10; v++) { const r = K[Math.random() * K.length | 0], s = Math.random() * r.len, o = schOrt(r, s, {}), d = Math.hypot(o.x - px, o.z - pz); if (d > SCH_R * .9 || d < 250) continue;
    if (waterLevel(o.x, o.z) < -1e8 || SCH.L.some(q => Math.hypot(q.x - o.x, q.z - o.z) < 300)) continue;
    const T = schTyp(r.art), m = new THREE.Mesh(T.k, ZUG_MAT), g = new THREE.Mesh(T.g, ZUG_GLAS), grp = new THREE.Group(); grp.add(m, g); const fl = schFahne(T, r.land); grp.add(fl); m.castShadow = !coarse; m.receiveShadow = true; scene.add(grp);
    const licht = [[0, T.seite[0] + .05, T.seite[1], T.seite[2], -5, 112.5], [1, -T.seite[0] - .05, T.seite[1], T.seite[2], -112.5, 5], [2, ...T.mast, -112.5, 112.5], [2, 0, 2.2, -T.L / 2 - .05, 112.5, 247.5]].map(([f, x, y, z, b0, b1]) => {   // Seitenlichter rot Backbord (links, +x) und grün Steuerbord je 112,5°, Topplicht 225°, Hecklicht 135°
      const k = new THREE.Mesh(SCH_LAMPE, SCH_LMAT[f]), sp = new THREE.Sprite(SCH_SCHEIN[f]); k.position.set(x, y, z); sp.position.set(x, y, z); sp.scale.setScalar(.014); grp.add(k, sp); return { k, sp, b0, b1 }; });
    const kw = new THREE.Mesh(T.kw, new THREE.MeshLambertMaterial({ color: '#f2f6f6', map: T.kt, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 })); kw.renderOrder = 2; scene.add(kw);   // Kielwasser: eigenes Netz, schaukelt nicht mit
    const wl = schWasserY(o.x, o.z); SCH.L.push({ r, s, d: Math.random() < .5 ? 1 : -1, v: r.art === 'faehre' ? 5 : 6.7, vmax: r.art === 'faehre' ? 5 : 6.7, grp, kw, licht, x: o.x, z: o.z, y: wl, a: Math.atan2(o.tx, o.tz), halt: 0, ph: Math.random() * 6, horn: 0, wt: 0, kx: 0, kz: 0, fl }); return true; }
  return false; }
const SCH_LAMPE = new THREE.BoxGeometry(.3, .3, .3), SCH_LMAT = ['#ff2010', '#20ff40', '#fffbe8'].map(c => new THREE.MeshBasicMaterial({ color: c }));
const SCH_SCHEIN = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);   // Leuchtschein: feste Bildgrösse (sizeAttenuation aus), auch von weit sichtbar
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.2, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c);
  return ['#ff3020', '#30ff50', '#fff6dc'].map(f => new THREE.SpriteMaterial({ map: t, color: f, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, sizeAttenuation: false, fog: false })); })();
function updSchiffe(dt, px, pz) { if (!started) return; schLaden(); if (!SCH.daten) return; SCH.t += dt;
  if (SCH.t > SCH.nT) { SCH.nT = SCH.t + 3; if (SCH.L.length < SCH_MAX) schNeu(px, pz); }
  const o = {}, dunkel = (nightMats.length ? nightMats[0].emissiveIntensity / .95 : 0) > .07;
  SCH.L = SCH.L.filter(S => { if (Math.hypot(S.x - px, S.z - pz) > SCH_R + 400) { scene.remove(S.grp); scene.remove(S.kw); S.kw.material.dispose(); return false; }
    if (S.halt > 0) { S.halt -= dt; if (S.halt <= 0) { S.d = -S.d; S.horn++; } }                                                                              // am Steg: warten, dann zurück
    else { const rest = S.d > 0 ? S.r.len - S.s : S.s, ziel = Math.min(S.vmax, Math.max(1.2, Math.sqrt(2 * .12 * Math.max(0, rest - 15)))); S.v += clamp(ziel - S.v, -.3 * dt, .25 * dt);
      S.s += S.v * S.d * dt; if (rest < 2) { S.halt = 40 + Math.random() * 50; S.v = 0; } }
    schOrt(S.r, S.s, o); S.x = o.x; S.z = o.z; S.ph += dt; S.wt -= dt;
    if (S.wt <= 0) { S.wt = .5; const wl = schWasserY(o.x, o.z); if (wl > -1e8) S.y = wl; schKielLage(S); }                                       // Höhe der gezeichneten Wasserfläche, zweimal je Sekunde
    const az = Math.atan2(o.tx * S.d, o.tz * S.d); S.a += angDiff(S.a, az) * Math.min(1, dt * .6);
    S.grp.position.set(S.x, S.y + Math.sin(S.ph * .9) * .05, S.z); S.grp.rotation.set(Math.sin(S.ph * .7) * .006, S.a, Math.sin(S.ph * .53) * .01);
    const bw = bootWind(); S.fl.rotation.y = Math.atan2(Math.sin(bw) * 3 - Math.sin(S.a) * S.v, Math.cos(bw) * 3 - Math.cos(S.a) * S.v) - Math.PI / 2 - S.a;   // Fahne im scheinbaren Wind
    const ks = .8 * clamp(S.v / S.vmax, 0, 1); S.kw.visible = ks > .02; S.kw.material.opacity = ks; S.kw.position.set(S.x, S.y + .1, S.z); S.kw.rotation.set(S.kx, S.a, S.kz, 'YXZ');   // Kielwasser nach Tempo
    const cx = camera.position.x - S.x, cz = camera.position.z - S.z, ca = Math.cos(S.a), sa = Math.sin(S.a), pk = Math.atan2(cx * ca - cz * sa, cx * sa + cz * ca) * 180 / Math.PI;   // Peilung der Kamera vom Bug aus, + = Backbord
    for (const l of S.licht) { const b = l.b1 > 180 && pk < 0 ? pk + 360 : pk, an = dunkel && b >= l.b0 && b <= l.b1; l.k.visible = dunkel; l.sp.visible = an; }   // Lichter in der Dämmerung und nachts; Schein nur im Sichtsektor
    return true; }); }

/* ============================================================ Freizeitboote: Segelboote und kleine Motorboote auf offenem Seewasser in der Nähe der Figur
   Nicht nach Daten: Ort, Zahl und Kurs zufällig, nur tagsüber (voll von 8 bis 20 Uhr). Segelboote 8,5 m, kreuzen nach einem leicht drehenden Wind (Segel nach Lee, Krängung);
   Motorboote 6,5 m, 8 bis 10 m/s mit kleinem Kielwasser, ein Teil liegt still vor Anker. Sie weichen Ufern (freie Strecke 90 bzw. 135 m voraus), Kursschiffen und einander aus; vor Land halten sie an. Masse, Farben, Tempo genähert. */
const BOOT = { L: [], t: 0, nT: 0, G: {} }, BOOT_MAX = coarse ? 4 : 9, BOOT_R = coarse ? 700 : 1100, BOOT_SEGEL = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const BOOT_RUMPF = ['#f3f3ef', '#f3f3ef', '#1f3350', '#9e2a2b'];
function bootWasser(x, z, r) { if (waterLevel(x, z) < -1e8) return false; let n = 0; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; if (waterLevel(x + Math.sin(a) * r, z + Math.cos(a) * r) > -1e8) n++; } return n === 8; }   // offenes Wasser: Punkt und Ring im Wasser
function bootBlender(art, farbe, hafen) {                 // Segel- und Motorboote aus Blender (modelle/schiff.glb, pipeline/blender/schiff.py): Rumpf in der Bootsfarbe, Segel gewölbt und drehbar wie bisher
  const M = KUH.Schiff, n = art === 'segel' ? (hafen ? 'segelboot_hafen' : 'segelboot') : 'motorboot'; if (!M || !(M[n] || M[n + '_grob'])) return null;
  const F = [farbe, '#f4f4f0', '#e4e4de', '#2a3036', '#c9ccce', '#f2f0e8', '#24456b', '#2b5d8a', '#3a4650', '#c8c2b4', '#202326'];   // Rumpf, Deck, Kajüte, Fenster, Mast, Segel, Persenning, Streifen, Scheibe, Sitz, Motor
  const k = tierGeo(M, n, F); if (!k) return null; const segel = art === 'segel', L = segel ? 8.5 : 6.5;
  return { k, s: segel && !hafen ? tierGeo(M, 'grosssegel', F) : null, j: segel && !hafen ? tierGeo(M, 'fock', F) : null, L, W: segel ? 2.7 : 2.4, KL: 60, mast: [0, 0, 1.0], fock: [0, 0, L / 2 - .1] }; }
function bootModell(art, farbe, hafen) { const B0 = bootBlender(art, farbe, hafen); if (B0) return B0; const K = zugBauer(), S = zugBauer(), J = zugBauer(), segel = art === 'segel', L = segel ? 8.5 : 6.5, W = segel ? 2.7 : 2.4, h = W / 2, zb = L / 2 - (segel ? 2.6 : 2), WEISS = '#f4f4f0';
  K.hexa([[-h * .45, -.45, -L / 2], [h * .45, -.45, -L / 2], [-h * .9, .7, -L / 2], [h * .9, .7, -L / 2], [-h * .5, -.5, zb], [h * .5, -.5, zb], [-h, .75, zb], [h, .75, zb]], fi => fi === 3 ? WEISS : farbe);   // Rumpf, Deck oben
  K.hexa([[-h * .5, -.5, zb], [h * .5, -.5, zb], [-h, .75, zb], [h, .75, zb], [-.05, .1, L / 2], [.05, .1, L / 2], [-.08, .85, L / 2 + .3], [.08, .85, L / 2 + .3]], fi => fi === 3 ? WEISS : farbe);   // Bug
  if (segel) { K.kiste(-.85, .85, .7, 1.25, -1.2, 1.4, '#e4e4de'); K.kiste(-.86, .86, .95, 1.1, -.9, 1.1, '#2a3036'); K.stab([0, .7, 1.0], [0, 11.6, 1.0], .07, '#c9ccce');   // Kajüte mit Fenstern, Mast
    if (hafen) K.kiste(-.2, .2, 1.3, 1.68, -2.7, .95, '#24456b'); else                                                                      // im Hafen: Segel unter der Persenning auf dem Baum
    S.stab([0, 1.45, 0], [0, 1.45, -3.7], .06, '#c9ccce'); S.tri([0, 1.55, -.05], [0, 11.3, -.05], [0, 1.55, -3.6], '#f2f0e8'); J.tri([0, .9, 0], [0, 9.6, -2.95], [0, .9, -2.7], '#f2f0e8'); }   // Grossbaum, Grosssegel, Fock
  else { K.kiste(-h + .05, h - .05, .6, .78, -L / 2 + .3, zb - .2, WEISS); K.kiste(-h - .01, h + .01, .45, .58, -L / 2, zb, '#2b5d8a');                                  // Cockpit, Zierstreifen
    K.quad([-.9, .78, zb - 1.6], [.9, .78, zb - 1.6], [.8, 1.3, zb - 2.0], [-.8, 1.3, zb - 2.0], '#3a4650'); K.kiste(-.35, .35, .78, 1.15, zb - 2.6, zb - 2.0, '#e4e4de');   // Windschutzscheibe, Steuerstand
    K.kiste(-.7, .7, .78, 1.05, -L / 2 + .6, -L / 2 + 1.6, '#c8c2b4'); K.kiste(-.22, .22, -.3, 1.15, -L / 2 - .45, -L / 2 - .05, '#202326'); }                         // Sitzbank, Aussenbordmotor
  return { k: K.geo(), s: segel ? S.geo() : null, j: segel ? J.geo() : null, L, W, KL: 60, mast: [0, 0, 1.0], fock: [0, 0, L / 2 - .1] }; }
function bootTyp(art, f, hafen) { const key = art + f + (hafen ? 'h' : ''); let T = BOOT.G[key]; if (T) return T; T = BOOT.G[key] = bootModell(art, BOOT_RUMPF[f], hafen); if (hafen) return T;
  if (art === 'motor') { T.kw = schKielGeo(T.L, T.W, T.KL); T.kt = schKielTex(T.L, T.W, T.KL); } return T; }
function bootWind() { return 4.1 + .5 * Math.sin(BOOT.t / 900) + .2 * Math.sin(BOOT.t / 170); }                                                       // Windrichtung (wohin er weht), dreht langsam
function bootFrei(x, z, a, d, self) { const fx = Math.sin(a), fz = Math.cos(a); for (const q of [d * .5, d]) if (!bootWasser(x + fx * q, z + fz * q, 30)) return false;
  const mx = x + fx * d * .4, mz = z + fz * d * .4; return !SCH.L.some(S => Math.hypot(S.x - (x + fx * d * .6), S.z - (z + fz * d * .6)) < 90) && !BOOT.L.some(o => o !== self && Math.hypot(o.x - mx, o.z - mz) < 40); }   // Ufer, Kursschiffe, andere Boote
function bootTag() { const t = state.time; return t >= 8 && t <= 20 ? 1 : t > 6 && t < 8 ? (t - 6) / 2 : t > 20 && t < 21.5 ? (21.5 - t) / 1.5 : 0; }
function bootNeu(px, pz, sicht) {
  for (let v = 0; v < 12; v++) { const a = Math.random() * Math.PI * 2, d = 150 + Math.random() * (BOOT_R * .9 - 150), x = px + Math.sin(a) * d, z = pz + Math.cos(a) * d;
    if (!bootWasser(x, z, 45) || !bootWasser(x, z, 130)) continue; if (SCH.L.some(S => Math.hypot(S.x - x, S.z - z) < 160) || BOOT.L.some(B => Math.hypot(B.x - x, B.z - z) < 70)) continue;
    if (d < 450 && sicht) { ZUG_W.kg.center.set(x, 1, z); if (ZUG_W.fr.intersectsSphere(ZUG_W.kg)) continue; }                                      // nicht vor den Augen auftauchen
    const art = Math.random() < .62 ? 'segel' : 'motor', f = Math.random() * BOOT_RUMPF.length | 0, T = bootTyp(art, f), grp = new THREE.Group(), k = new THREE.Mesh(T.k, ZUG_MAT); k.castShadow = !coarse; grp.add(k);
    let sg = null, fk = null, kw = null; if (T.s) { sg = new THREE.Mesh(T.s, BOOT_SEGEL); sg.position.set(...T.mast); fk = new THREE.Mesh(T.j, BOOT_SEGEL); fk.position.set(...T.fock); sg.castShadow = fk.castShadow = !coarse; grp.add(sg, fk); }
    if (T.kw) { kw = new THREE.Mesh(T.kw, new THREE.MeshLambertMaterial({ color: '#f2f6f6', map: T.kt, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 })); kw.renderOrder = 2; scene.add(kw); }
    scene.add(grp); const anker = art === 'motor' && Math.random() < .3, B = { art, T, grp, sg, fk, kw, x, z, y: schWasserY(x, z), a: Math.random() * Math.PI * 2, za: 0, v: 0, vmax: art === 'segel' ? 2.6 : anker ? 0 : 8 + Math.random() * 2,
      anker, nW: 0, nK: 30 + Math.random() * 120, wt: 0, fest: 0, ph: Math.random() * 6, kx: 0, kz: 0, krg: 0, sw: 0 }; B.za = B.a; BOOT.L.push(B); return true; }
  return false; }
function bootWeg(B) { scene.remove(B.grp); if (B.kw) { scene.remove(B.kw); B.kw.material.dispose(); } }
function updBoote(dt, px, pz) { if (!started) return; BOOT.t += dt; const tag = bootTag(), soll = Math.round(BOOT_MAX * tag * (SPAR ? .5 : 1));
  if (BOOT.t > BOOT.nT) { BOOT.nT = BOOT.t + 2; if (BOOT.L.length < soll) bootNeu(px, pz, true); }
  const wind = bootWind(), wfx = Math.sin(wind), wfz = Math.cos(wind);
  BOOT.L = BOOT.L.filter(B => { const d = Math.hypot(B.x - px, B.z - pz); if (d > BOOT_R + 300 || (BOOT.L.length > soll && d > 300) || (B.fest > 5 && d > 250)) { bootWeg(B); return false; }   // weit weg, zu viele, festgefahren
    B.nW -= dt; B.nK -= dt; B.ph += dt;
    const cpa = a => { const vx = Math.sin(a) * Math.max(B.v, 1.5), vz = Math.cos(a) * Math.max(B.v, 1.5);                                       // kleinster Passierabstand zu den anderen Booten in den nächsten 30 s
      let m = 1e9; for (const o of BOOT.L) { if (o === B) continue; const rx = o.x - B.x, rz = o.z - B.z; if (rx * rx + rz * rz > 160000) continue; const wx = Math.sin(o.a) * o.v - vx, wz = Math.cos(o.a) * o.v - vz, w2 = wx * wx + wz * wz;
        const t = w2 > 1e-6 ? clamp(-(rx * wx + rz * wz) / w2, 0, 30) : 0; m = Math.min(m, Math.hypot(rx + wx * t, rz + wz * t)); } return m; };
    if (!B.anker && (B.nW <= 0 || (B.nW > .4 && B.v > .5 && cpa(B.a) < 25))) { B.nW = 1.5 + Math.random();                                       // Kurs prüfen: Ufer, Schiffe, Boote, beim Segeln nicht gegen den Wind
      const segelbar = a => B.art !== 'segel' || Math.cos(a - wind) > -.72, frei = a => { const fx = Math.sin(a), fz = Math.cos(a); let d = 0;   // freie Strecke voraus (Wasser mit 12 m Rand)
        for (; d < 150; d += 15) if (!bootWasser(B.x + fx * (d + 15), B.z + fz * (d + 15), 12)) break; return d; };
      const ok = a => segelbar(a) && frei(a) >= (B.art === 'segel' ? 90 : 135) && bootFrei(B.x, B.z, a, 60, B) && cpa(a) >= 25, konflikt = cpa(B.za) < 25;
      if (!ok(B.za) || B.nK <= 0) { B.nK = 60 + Math.random() * 120; B.eil = konflikt ? 8 : 0;
        const C = [25, -25, 45, -45, 70, -70, 100, -100, 135, -135, 180].map(g => B.za + g * Math.PI / 180).filter(ok);                       // nach Abweichung geordnet
        if (C.length) B.za = C[konflikt ? 0 : Math.random() * Math.min(4, C.length) | 0];
        else { let bw = -1; for (let k = 0; k < 16; k++) { const a = B.a + k * Math.PI / 8, f = frei(a) + (segelbar(a) ? 30 : 0) + Math.min(cpa(a), 60); if (f > bw) { bw = f; B.za = a; } } } } }   // nichts frei: offenste Richtung
    B.eil = Math.max(0, (B.eil || 0) - dt);
    const wr = Math.cos(B.a - wind);                                                                                                                  // 1 = Wind von hinten, -1 = von vorn
    const ziel = B.anker ? 0 : B.art === 'segel' ? B.vmax * clamp(.35 + .65 * Math.sin(Math.acos(clamp(-wr, -1, 1)) * .9), .2, 1) : B.vmax;
    B.v += clamp(ziel - B.v, -.6 * dt, .5 * dt); const dr = B.eil > 0 ? .3 : .12; B.a += clamp(angDiff(B.a, B.za), -dr * dt, dr * dt);                                       // Ausweichen: schneller drehen
    if (waterLevel(B.x + Math.sin(B.a) * 6, B.z + Math.cos(B.a) * 6) < -1e8) { B.v = Math.min(B.v, .3); B.fest += dt; B.nW = Math.min(B.nW, .2); } else B.fest = 0;   // nie aufs Land fahren
    B.x += Math.sin(B.a) * B.v * dt; B.z += Math.cos(B.a) * B.v * dt; B.wt -= dt;
    if (B.wt <= 0) { B.wt = .5; const wl = schWasserY(B.x, B.z); if (wl > -1e8) B.y = wl; if (B.kw) schKielLage(B, B.T); }
    let roll = Math.sin(B.ph * 1.1) * .02, pitch = Math.sin(B.ph * .8) * .012;
    if (B.art === 'segel') { const lee = Math.sign(wfx * Math.cos(B.a) - wfz * Math.sin(B.a)) || 1, off = Math.acos(clamp(-wr, -1, 1));                 // Lee: Seite, zu der der Wind weht (+1 = Backbord, +x)
      const baum = -clamp(off / 2, .17, 1.4) * lee; B.sw += (baum - B.sw) * Math.min(1, dt * .8); B.sg.rotation.y = B.sw; B.fk.rotation.y = B.sw * .8;  // Segel nach Lee (positive Drehung schwenkt nach Steuerbord), Winkel halb so gross wie der Kurs zum Wind
      B.krg += ((.05 + .14 * Math.sin(off) * (off < 2.4 ? 1 : .3)) * -lee - B.krg) * Math.min(1, dt * .5); roll += B.krg; }                           // Krängung nach Lee
    else if (B.v > 1) pitch -= .04 * B.v / B.vmax;                                                                                                    // Motorboot hebt den Bug
    B.grp.position.set(B.x, B.y + Math.sin(B.ph * 1.3) * .04, B.z); B.grp.rotation.set(pitch, B.a, roll, 'YXZ');
    if (B.kw) { const ks = .7 * clamp(B.v / 10, 0, 1); B.kw.visible = ks > .02; B.kw.material.opacity = ks; B.kw.position.set(B.x, B.y + .1, B.z); B.kw.rotation.set(B.kx, B.a, B.kz, 'YXZ'); }
    return true; }); }
