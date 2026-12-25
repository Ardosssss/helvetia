/* ============================================================ Kursschiffe und Fähren auf den Seen (schiffe/faehren.json, erzeugt von pipeline/faehren.py aus OSM route=ferry, ODbL)
   Schiffe fahren auf den Schiffslinien in der Nähe der Figur hin und her: vor den Enden (Landestege) langsamer, dort 40 bis 90 s Halt, dann zurück.
   Höhe: Seespiegel des Spiels; über Land (Steg, ungenaue Linie) die letzte Wasserhöhe. Kursschiff 48 m lang mit zwei Decks, Autofähre 50 m mit offenem
   Wagendeck; weiss mit dunkelblauem Rumpf, Schweizer Fahne am Heck, Fenster nachts beleuchtet, Positionslichter (rot links, grün rechts, weiss am Mast). Masse, Farben,
   Tempo (Kursschiff 24 km/h, Fähre 18 km/h) genähert. Kein Fahrplan; höchstens 3 Schiffe (Handy 2), bis 2 km sichtbar. */
const SCH = { daten: null, laden: false, L: [], G: {}, t: 0, nT: 0 };
const SCH_MAX = coarse ? 2 : 3, SCH_R = coarse ? 1300 : 2000;
function schModell(art) { const K = zugBauer(), G = zugBauer(), B = (x0, x1, y0, y1, z0, z1, c) => K.kiste(x0, x1, y0, y1, z0, z1, c);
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
  B(-.03, .03, 1.9, 4.2, -L / 2 + .5, -L / 2 + .56, '#d9d9d4'); B(-.02, .02, 3.3, 4.2, -L / 2 + .56, -L / 2 + 1.8, '#d52b1e');                     // Flaggenstock, Schweizer Fahne
  B(-.025, .025, 3.68, 3.82, -L / 2 + .9, -L / 2 + 1.46, '#ffffff'); B(-.025, .025, 3.47, 4.03, -L / 2 + 1.11, -L / 2 + 1.25, '#ffffff');
  return { k: K.geo(), g: G.geo(), L, W, mast: [0, fahre ? 12.6 : 12.1, zb - 12.93], seite: [h, 2.1, zb - 3] }; }
function schTyp(art) { let T = SCH.G[art]; if (T) return T; const V = schModell(art);
  T = SCH.G[art] = V; return T; }
function schLaden() { if (SCH.laden) return; SCH.laden = true;
  (typeof fetch === 'function' ? fetch('schiffe/faehren.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => {
    SCH.daten = []; if (!d) return;
    for (const e of d.w) { const n = (e.length - 2) / 2; if (n < 2) continue; const P = new Float64Array(n * 2), cum = new Float64Array(n);
      for (let i = 0; i < n; i++) { P[i * 2] = e[2 + i * 2] / 10; P[i * 2 + 1] = e[3 + i * 2] / 10; if (i) cum[i] = cum[i - 1] + Math.hypot(P[i * 2] - P[i * 2 - 2], P[i * 2 + 1] - P[i * 2 - 1]); }
      if (cum[n - 1] < 300) continue; let xa = 1e9, xb = -1e9, za = 1e9, zb = -1e9; for (let i = 0; i < n; i++) { xa = Math.min(xa, P[i * 2]); xb = Math.max(xb, P[i * 2]); za = Math.min(za, P[i * 2 + 1]); zb = Math.max(zb, P[i * 2 + 1]); }
      SCH.daten.push({ art: e[0] ? 'faehre' : 'kurs', name: e[1], P, cum, n, len: cum[n - 1], xa, xb, za, zb }); } }); }
function schOrt(r, s, o) { s = clamp(s, 0, r.len); let lo = 0, hi = r.n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (r.cum[m] <= s) lo = m; else hi = m; }
  const l = r.cum[hi] - r.cum[lo] || 1, f = (s - r.cum[lo]) / l, P = r.P; o.x = P[lo * 2] + (P[hi * 2] - P[lo * 2]) * f; o.z = P[lo * 2 + 1] + (P[hi * 2 + 1] - P[lo * 2 + 1]) * f;
  o.tx = (P[hi * 2] - P[lo * 2]) / l; o.tz = (P[hi * 2 + 1] - P[lo * 2 + 1]) / l; return o; }
function schNeu(px, pz) { const K = SCH.daten.filter(r => r.xa < px + SCH_R && r.xb > px - SCH_R && r.za < pz + SCH_R && r.zb > pz - SCH_R && !SCH.L.some(s => s.r === r)); if (!K.length) return false;
  for (let v = 0; v < 10; v++) { const r = K[Math.random() * K.length | 0], s = Math.random() * r.len, o = schOrt(r, s, {}), d = Math.hypot(o.x - px, o.z - pz); if (d > SCH_R * .9 || d < 250) continue;
    const wl = waterLevel(o.x, o.z); if (wl < -1e8 || SCH.L.some(q => Math.hypot(q.x - o.x, q.z - o.z) < 300)) continue;
    const T = schTyp(r.art), m = new THREE.Mesh(T.k, ZUG_MAT), g = new THREE.Mesh(T.g, ZUG_GLAS), grp = new THREE.Group(); grp.add(m, g); m.castShadow = !coarse; m.receiveShadow = true; scene.add(grp);
    const lp = new THREE.Mesh(SCH_LAMPE, SCH_LMAT[0]), ls = new THREE.Mesh(SCH_LAMPE, SCH_LMAT[1]), lw = new THREE.Mesh(SCH_LAMPE, SCH_LMAT[2]); lp.position.set(T.seite[0] + .05, T.seite[1], T.seite[2]); ls.position.set(-T.seite[0] - .05, T.seite[1], T.seite[2]);   // rot Backbord (links), grün Steuerbord lw.position.set(...T.mast); grp.add(lp, ls, lw);
    SCH.L.push({ r, s, d: Math.random() < .5 ? 1 : -1, v: r.art === 'faehre' ? 5 : 6.7, vmax: r.art === 'faehre' ? 5 : 6.7, grp, x: o.x, z: o.z, y: wl, a: Math.atan2(o.tx, o.tz), halt: 0, ph: Math.random() * 6 }); return true; }
  return false; }
const SCH_LAMPE = new THREE.BoxGeometry(.25, .25, .25), SCH_LMAT = ['#ff2010', '#20ff40', '#fffbe8'].map(c => new THREE.MeshBasicMaterial({ color: c }));
function updSchiffe(dt, px, pz) { if (!started) return; schLaden(); if (!SCH.daten) return; SCH.t += dt;
  if (SCH.t > SCH.nT) { SCH.nT = SCH.t + 3; if (SCH.L.length < SCH_MAX) schNeu(px, pz); }
  const o = {}, dunkel = (nightMats.length ? nightMats[0].emissiveIntensity / .95 : 0) > .07;
  SCH.L = SCH.L.filter(S => { if (Math.hypot(S.x - px, S.z - pz) > SCH_R + 400) { scene.remove(S.grp); return false; }
    if (S.halt > 0) { S.halt -= dt; if (S.halt <= 0) S.d = -S.d; }                                                                              // am Steg: warten, dann zurück
    else { const rest = S.d > 0 ? S.r.len - S.s : S.s, ziel = Math.min(S.vmax, Math.max(1.2, Math.sqrt(2 * .12 * Math.max(0, rest - 15)))); S.v += clamp(ziel - S.v, -.3 * dt, .25 * dt);
      S.s += S.v * S.d * dt; if (rest < 2) { S.halt = 40 + Math.random() * 50; S.v = 0; } }
    schOrt(S.r, S.s, o); const wl = waterLevel(o.x, o.z); if (wl > -1e8) S.y = wl; S.x = o.x; S.z = o.z; S.ph += dt;
    const az = Math.atan2(o.tx * S.d, o.tz * S.d); S.a += angDiff(S.a, az) * Math.min(1, dt * .6);
    S.grp.position.set(S.x, S.y + Math.sin(S.ph * .9) * .05, S.z); S.grp.rotation.set(Math.sin(S.ph * .7) * .006, S.a, Math.sin(S.ph * .53) * .01);
    for (const c of S.grp.children.slice(2)) c.visible = dunkel;                                                                                // Positionslichter in der Dämmerung und nachts
    return true; }); }
