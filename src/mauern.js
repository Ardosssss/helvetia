/* ============================================================ Mauern, Zäune, Hecken und Leitplanken (mauern/{ix}_{iz}.json, erzeugt von pipeline/mauern_ch.py aus OpenStreetMap, ODbL)
   Linien aus barrier = wall, retaining_wall, city_wall, fence, hedge, guard_rail, jersey_barrier; Lücken an Toren und wo ein Weg die Linie kreuzt.
   Höhe aus OSM, sonst Median der OSM-Angaben je Art (genähert). Stärke, Farbe und Zaunbild genähert. Nur nahe der Figur.
   Kollision wie bei Hauswänden (niedrige lassen sich überklettern). Nicht auf der Spielfahrbahn und nicht im Umgebungsfeld Beromünster
   (dort gelten ort/mauern.json und ort/umgebung.json, src/umgebung.js). */
const MZ_SICHT = coarse ? 160 : 260, MZ_F = 200, MZ_STUECK = 4;
const MZ = { R: new Map(), Z: new Map(), F: new Map() };
// je Art: [Gruppe, Stärke m, Farbe bzw. Zaunbild]; Gruppe 0 Beton/Putz, 1 Stein, 2 Zaun (Zeile im Zaunbild), 3 Hecke
const MZ_ART = [null, [0, .3, '#c4c0b7'], [1, .5, '#e2dccf'], [1, .3, '#b06a52'], [0, .4, '#b9b5ac'], [1, 1.2, '#d6cfbf'], [0, .25, '#958f82'],
  [2, 0, 0], [2, 0, 0], [2, 0, 1], [2, 0, 2], [2, 0, 3], [2, 0, 4], [3, 0, 0], [2, 0, 5], [0, .6, '#cfcdc7'], [2, 0, 6]]
  .map(a => a && [a[0], a[1], typeof a[2] === 'string' ? new THREE.Color(a[2]) : a[2]]);
const MZ_ZAUN_L = [2.5, 2, 3, 2, 2.5, 4, 3];                          // Länge eines Bildfelds je Zaunbild (Pfostenabstand), genähert
const MZ_ZR = 8, MZ_ZH = 128;                                          // Zaunbild: 8 Zeilen à 128 px; Zeile r liegt bei v = 1 - (r+1)/8 .. 1 - r/8
const mzZaunTex = canvasTex(256, MZ_ZR * MZ_ZH, (g, w, h) => { g.clearRect(0, 0, w, h);
  const zeile = (r, f) => { g.save(); g.translate(0, r * MZ_ZH + 4); f(MZ_ZH - 8); g.restore(); }, R = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(x, y, a, b); };
  zeile(0, H0 => { g.strokeStyle = 'rgba(128,138,128,1)'; g.lineWidth = 2.2;            // Maschendraht: Rauten (dicht genug, dass das Gitter auch weiter weg als Schleier sichtbar bleibt), Spanndraht oben, Rohrpfosten
    for (let x = -H0; x < w + H0; x += 9) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + H0, H0); g.stroke(); g.beginPath(); g.moveTo(x + H0, 0); g.lineTo(x, H0); g.stroke(); }
    R('#6f776f', 0, 0, w, 3); R('#5f665f', 0, 0, 7, H0); R('#7a827a', 2, 0, 2, H0); });
  zeile(1, H0 => { for (let x = 4; x < w; x += 22) { const v = 120 + (x * 37 % 30); R(`rgb(${v},${v * .78 | 0},${v * .55 | 0})`, x, 2, 15, H0 - 2); R('rgba(60,40,20,.25)', x + 12, 2, 3, H0 - 2); }   // Holzlattenzaun
    R('#6e5236', 0, H0 * .18, w, 7); R('#6e5236', 0, H0 * .72, w, 7); });
  zeile(2, H0 => { R('#6f5a40', 0, 0, 9, H0); R('#8a7354', 2, 0, 3, H0);               // Weidezaun: Holzpfahl, drei Drähte
    for (const f of [.2, .45, .7]) R('rgba(150,150,145,.95)', 0, H0 * f, w, 2); });
  zeile(3, H0 => { R('#4c5054', 0, 0, w, 7); R('#4c5054', 0, H0 * .86, w, 5);          // Geländer: Handlauf, Fussleiste, Stäbe
    for (let x = 0; x < w; x += 16) R('#555a5e', x, 0, 3, H0); R('#3f4346', 0, 0, 8, H0); });
  zeile(4, H0 => { R('#6a533a', 0, 0, 11, H0); R('#7d6446', 0, H0 * .22, w, 11); R('#7d6446', 0, H0 * .62, w, 11); R('rgba(40,28,16,.3)', 0, H0 * .22 + 8, w, 3); R('rgba(40,28,16,.3)', 0, H0 * .62 + 8, w, 3); });   // Lattenzaun quer
  zeile(5, H0 => { for (const x of [0, w / 2]) { R('#5d6266', x + 2, H0 * .3, 9, H0 * .7); }   // Leitplanke: Pfosten alle 2 m, verzinktes Profil oben
    R('#b4b8bb', 0, H0 * .04, w, H0 * .42); R('#8e9296', 0, H0 * .16, w, 4); R('#8e9296', 0, H0 * .32, w, 4); R('#cfd2d4', 0, H0 * .06, w, 3); });
  zeile(6, H0 => { for (const f of [0, .25, .5, .75]) R('#5b5751', 0, H0 * f, w, 7);    // Lawinenverbau: Stahlträger und Stützen
    for (const x of [0, w / 3, 2 * w / 3]) R('#4d4a45', x, 0, 9, H0); }); }, true);
const mzZaunMat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: mzZaunTex, alphaTest: .45, side: THREE.DoubleSide });
const mzBetonTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, w, h);                 // Beton/Putz: feine Körnung, Schalungsfugen
  for (let i = 0; i < 1400; i++) { const v = 200 + h2(i, 11) * 45 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(h2(i, 12) * w, h2(i, 13) * h, 1 + h2(i, 14) * 2, 1 + h2(i, 15) * 2); }
  g.fillStyle = 'rgba(120,120,120,.25)'; g.fillRect(0, h / 2, w, 1); g.fillRect(0, 0, w, 1); }, true);
const mzSteinTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8f8a80'; g.fillRect(0, 0, w, h);                  // Bruchstein: unregelmässige Steine in Lagen
  let y = 0, i = 0; while (y < h) { const lh = 18 + h2(i, 21) * 16 | 0; let x = -h2(i, 22) * 40;
    while (x < w) { const sw = 26 + h2(i, 23) * 44, v = 175 + h2(i, 24) * 60 | 0, t = h2(i, 25) * 14 - 7 | 0; g.fillStyle = `rgb(${v + t},${v},${v - t - 6})`;
      g.beginPath(); g.ellipse(x + sw / 2, y + lh / 2, sw / 2 - 1.5, lh / 2 - 1.5, 0, 0, TAU); g.fill(); g.fillRect(x + 4, y + 3, sw - 8, lh - 6); x += sw; i++; }
    y += lh; } }, true);
const mzBetonMat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, map: mzBetonTex });
const mzSteinMat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, map: mzSteinTex });
const mzHeckeMat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, map: umgBlattTex });
const MZ_HGRUEN = ['#698a4c', '#728f4f', '#5f7f49', '#587945', '#7b9856'].map(c => new THREE.Color(c));
const MZ_FK = (cx, cz) => cx + ',' + cz;
const MZ_HPROFIL = [[-1, 0, -1, 0], [-1.05, .5, -.98, .2], [-.92, .86, -.75, .66], [-.5, .99, -.25, .97], [0, 1.01, 0, 1], [.5, .99, .25, .97], [.92, .86, .75, .66], [1.05, .5, .98, .2], [1, 0, 1, 0]];   // Querschnitt der Hecke: [quer, Höhe, Normale quer, Normale oben], Mitte (Index 4) für die Stirnseiten
const MZ_HBOGEN = (w, h) => { let s = 0; return MZ_HPROFIL.map((q, i) => i ? s += Math.hypot((q[0] - MZ_HPROFIL[i - 1][0]) * w / 2, (q[1] - MZ_HPROFIL[i - 1][1]) * h) : 0); };   // Weg um den Querschnitt: Bildlage ohne Streifen auf der Krone
function mzRegion(ix, iz, d) { MZ.R.set(ix + '_' + iz, true); if (!d || !d.m) return;
  const x0 = ix * REG, z0 = iz * REG, neu = new Set();
  for (const e of d.m) { const a = e[0], h = e[1] / 10; if (!MZ_ART[a] || e.length < 6) continue; const n = (e.length - 2) / 2, v = (e[2] * 7 + e[3] * 13 & 1023) / 1023;
    for (let i = 0; i + 1 < n; i++) { const ax = x0 + e[2 + i * 2] / 10, az = z0 + e[3 + i * 2] / 10, bx = x0 + e[4 + i * 2] / 10, bz = z0 + e[5 + i * 2] / 10;
      const k = MZ_FK(Math.floor((ax + bx) / 2 / MZ_F), Math.floor((az + bz) / 2 / MZ_F)); let L = MZ.Z.get(k); if (!L) MZ.Z.set(k, L = []);
      L.push([a, h, ax, az, bx, bz, i === 0, i + 2 === n, v]); neu.add(k); } }
  for (const k of neu) { const c = MZ.F.get(k); if (c) mzFrei(c); } }
function mzAufStrasse(x, z) { const r = nearRoad(x, z, 9, 14, true); return r && r.d < r.rd.w / 2 + .3 || feinN && ptVorOeffnung(x, z) || dgAchse(x, z); }
function mzZelle(c) { const G = [0, 1, 2, 3].map(() => ({ P: [], N: [], U: [], C: [] })), K = [];
  const quad = (g, a, b, cc, d, n, ua, ub, uc, ud, col) => { for (const [p, u] of [[a, ua], [b, ub], [cc, uc], [a, ua], [cc, uc], [d, ud]]) { g.P.push(p[0] - c.x0, p[1], p[2] - c.z0); g.N.push(n[0], n[1], n[2]); g.U.push(u[0], u[1]); g.C.push(col.r, col.g, col.b); } };
  const weiss = new THREE.Color(1, 1, 1), tmp = new THREE.Color();
  const heckeStueck = (px, pz, qx, qz, hp, hq, base, top, w, nx, nz, s0, s1, v, col, kA, kB) => {    // Hecke: gerundeter Querschnitt, Krone und Breite leicht wellig (fest nach Lage), weiche Normalen
    const g = G[3], S = 1.5, m = 2, Q = MZ_HPROFIL, bog = MZ_HBOGEN(w, top - base),
      welle = (x, z) => 1 + .03 * Math.sin(x * 1.3 + z * 1.1) + .022 * Math.sin(x * 3.1 - z * 2.7), breit = (x, z) => 1 + .05 * Math.sin(x * 1.9 - z * 1.3);   // nach Lage in der Landschaft: an Stössen ohne Sprung
    const pt = (f, k) => { const s = s0 + (s1 - s0) * f, x = px + (qx - px) * f, z = pz + (qz - pz) * f, y0 = hp + (hq - hp) * f, hw = w / 2 * breit(x, z), ht = (top - base) * welle(x, z), [a, b, na, nb] = Q[k];
      return [[x + nx * a * hw, y0 + base + b * ht, z + nz * a * hw], [nx * na, nb, nz * na], [s / S, bog[k] / S], [(a * hw + 1) / S, b * ht / S]]; };   // zuletzt: Bildlage auf der Stirnseite
    const tri = (A, B, C) => { for (const [P, N, U] of [A, B, C]) { g.P.push(P[0] - c.x0, P[1], P[2] - c.z0); g.N.push(N[0], N[1], N[2]); g.U.push(U[0], U[1]); g.C.push(col.r, col.g, col.b); } };
    for (let j = 0; j < m; j++) for (let k = 0; k + 1 < Q.length; k++) { const A = pt(j / m, k), B = pt((j + 1) / m, k), C = pt((j + 1) / m, k + 1), D = pt(j / m, k + 1); tri(A, C, B); tri(A, D, C); }
    for (const [f, an, sg] of [[0, kA, -1], [1, kB, 1]]) { if (!an) continue; const M = pt(f, 4), dn = [(qx - px) * sg, 0, (qz - pz) * sg], l = Math.hypot(dn[0], dn[2]) || 1, N = [dn[0] / l, 0, dn[2] / l];   // Stirnseite als Fächer
      const mid = [[M[0][0], (pt(f, 0)[0][1] + M[0][1]) / 2, M[0][2]], N, [M[3][0], M[3][1] / 2]];
      for (let k = 0; k + 1 < Q.length; k++) { const A = pt(f, k), B = pt(f, k + 1); if (sg > 0) tri(mid, [A[0], N, A[3]], [B[0], N, B[3]]); else tri(mid, [B[0], N, B[3]], [A[0], N, A[3]]); }
      const A = pt(f, Q.length - 1), B = pt(f, 0); if (sg > 0) tri(mid, [A[0], N, A[3]], [B[0], N, B[3]]); else tri(mid, [B[0], N, B[3]], [A[0], N, A[3]]); } };   // auch unten geschlossen
  for (const [a, h, ax, az, bx, bz, ca, cb, v, lauf = 0] of c.segs) { const [gr, st, fz] = MZ_ART[a], L = Math.hypot(bx - ax, bz - az); if (L < .05) continue;
    const dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz, nz = dx;
    const hecke = gr === 3, w = hecke ? clamp(h * .45, .6, 1.2) : st, stuetz = a === 4;
    const top = stuetz ? Math.max(.5, h / 2) : h, base = stuetz ? -Math.max(.3, h / 2) : hecke ? -.1 : gr === 2 ? -.05 : -.3;
    const t0 = gr !== 2 && !ca ? -w / 2 : 0, t1 = gr !== 2 && !cb ? L + w / 2 : L, n = Math.max(1, Math.ceil((t1 - t0) / MZ_STUECK)), dt = (t1 - t0) / n;
    const col = gr === 2 ? weiss : hecke ? tmp.copy(MZ_HGRUEN[(v * 97 | 0) % MZ_HGRUEN.length]) : tmp.copy(fz).multiplyScalar(.92 + v * .14);
    for (let i = 0; i < n; i++) { const s0 = t0 + i * dt, s1 = s0 + dt, px = ax + dx * s0, pz = az + dz * s0, qx = ax + dx * s1, qz = az + dz * s1, mx = (px + qx) / 2, mz = (pz + qz) / 2;
      if (mzAufStrasse(mx, mz) || mzAufStrasse(px, pz) || mzAufStrasse(qx, qz)) continue;                                 // nicht auf der Spielfahrbahn
      const hp = H(px, pz), hq = H(qx, qz);
      if (gr === 2) { const zl = MZ_ZAUN_L[fz], r = fz, v0 = 1 - (r + 1) / MZ_ZR + 4 / (MZ_ZR * MZ_ZH), v1 = 1 - r / MZ_ZR - 4 / (MZ_ZR * MZ_ZH), u0 = (lauf + s0) / zl, u1 = (lauf + s1) / zl;
        quad(G[2], [px, hp + base, pz], [qx, hq + base, qz], [qx, hq + top, qz], [px, hp + top, pz], [nx, 0, nz], [u0, v0], [u1, v0], [u1, v1], [u0, v1], col);
        K.push(px, pz, qx, qz, Math.max(hp, hq) + top, 0); continue; }
      if (hecke) { heckeStueck(px, pz, qx, qz, hp, hq, base, top, w, nx, nz, lauf + s0, lauf + s1, v, col, i === 0 && ca, i === n - 1 && cb); K.push(px, pz, qx, qz, Math.max(hp, hq) + top, w >= .5 ? w : 0); continue; }
      const g = G[hecke ? 3 : gr], ox = nx * w / 2, oz = nz * w / 2, S = hecke ? 1.5 : 2, ya = hp + base, yb = hq + base, ta = hp + top, tb = hq + top, u0 = s0 / S, u1 = s1 / S, vh = (top - base) / S;
      quad(g, [px - ox, ya, pz - oz], [qx - ox, yb, qz - oz], [qx - ox, tb, qz - oz], [px - ox, ta, pz - oz], [-nx, 0, -nz], [u0, 0], [u1, 0], [u1, vh], [u0, vh], col);   // linke Seite
      quad(g, [qx + ox, yb, qz + oz], [px + ox, ya, pz + oz], [px + ox, ta, pz + oz], [qx + ox, tb, qz + oz], [nx, 0, nz], [u1, 0], [u0, 0], [u0, vh], [u1, vh], col);     // rechte Seite
      quad(g, [px - ox, ta, pz - oz], [qx - ox, tb, qz - oz], [qx + ox, tb, qz + oz], [px + ox, ta, pz + oz], [0, 1, 0], [u0, 0], [u1, 0], [u1, w / S], [u0, w / S], col); // Krone
      if (i === 0 && ca) quad(g, [px + ox, ya, pz + oz], [px - ox, ya, pz - oz], [px - ox, ta, pz - oz], [px + ox, ta, pz + oz], [-dx, 0, -dz], [0, 0], [w / S, 0], [w / S, vh], [0, vh], col);
      if (i === n - 1 && cb) quad(g, [qx - ox, yb, qz - oz], [qx + ox, yb, qz + oz], [qx + ox, tb, qz + oz], [qx - ox, tb, qz - oz], [dx, 0, dz], [0, 0], [w / S, 0], [w / S, vh], [0, vh], col);
      K.push(px, pz, qx, qz, Math.max(ta, tb), w >= .5 ? w : 0); } }
  const ms = [];
  [mzBetonMat, mzSteinMat, mzZaunMat, mzHeckeMat].forEach((mat, i) => { const g = G[i]; if (!g.P.length) return;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(g.P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.N, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.U, 2)); if (i !== 2) geo.setAttribute('color', new THREE.Float32BufferAttribute(g.C, 3));
    const m = new THREE.Mesh(geo, mat); m.position.set(c.x0, 0, c.z0); m.receiveShadow = true; m.castShadow = !coarse && i !== 2; scene.add(m); ms.push(m); });
  c.ms = ms; c.kol = K; mzKante(c); }
// Kollision: je Stück eine Kante bis zur Oberkante; dicke Mauern und Hecken (ab 0,5 m) mit beiden Seitenflächen. Je Region einmal je Feld.
function mzKante(c) { const R = regions.get(RK(Math.floor(c.x / REG), Math.floor(c.z / REG))); if (!R || !R.segs || !c.kol) return; if (c.garten) { if (c.ks && c.ks[0] === R.segArr) return; } const a0 = R.segArr.length, S = c.garten ? new Set() : R.mzK || (R.mzK = new Set()); if (S.has(c.k)) return; S.add(c.k);
  const K = c.kol; for (let i = 0; i < K.length; i += 6) { const ax = K[i], az = K[i + 1], bx = K[i + 2], bz = K[i + 3], top = K[i + 4], w = K[i + 5];
    if (!w) { regSeg(R, ax, az, bx, bz, top); continue; } const l = Math.hypot(bx - ax, bz - az) || 1, ox = -(bz - az) / l * w / 2, oz = (bx - ax) / l * w / 2;
    regSeg(R, ax + ox, az + oz, bx + ox, bz + oz, top); regSeg(R, ax - ox, az - oz, bx - ox, bz - oz, top); }
  if (c.garten) c.ks = [R.segArr, a0, R.segArr.length]; }
// Kanten eines Gartenfeldes wieder ausschalten (Oberkante weit unten): sonst verstellt die alte Hecke der neuen den Platz
function mzKanteWeg(c) { const k = c.ks; if (k) for (let i = k[1] + 4; i < k[2]; i += 5) k[0][i] = -1e9; c.ks = null; }
function mzFrei(c) { if (c.ms) for (const m of c.ms) { scene.remove(m); m.geometry.dispose(); } c.ms = null; MZ.F.delete(c.k); }
let _mzT = 0;
function updMauern(px, pz) { const now = performance.now(); if (now - _mzT < 350) return; _mzT = now;
  const ix = Math.floor(px / REG), iz = Math.floor(pz / REG);
  for (let a = ix - 1; a <= ix + 1; a++) for (let b = iz - 1; b <= iz + 1; b++) { const k = a + '_' + b; if (MZ.R.has(k)) continue;
    const dx = Math.max(a * REG - px, 0, px - (a + 1) * REG), dz = Math.max(b * REG - pz, 0, pz - (b + 1) * REG); if (Math.hypot(dx, dz) > MZ_SICHT + 300) continue;
    const R = regions.get(RK(a, b)); if (!R || R.state !== 'ready') continue;
    MZ.R.set(k, 'laden'); (typeof fetch === 'function' ? fetch('mauern/' + k + '.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => mzRegion(a, b, d)); }
  const abst = (cx, cz) => Math.hypot(Math.max(cx * MZ_F - px, 0, px - (cx + 1) * MZ_F), Math.max(cz * MZ_F - pz, 0, pz - (cz + 1) * MZ_F));
  for (const c of [...MZ.F.values()]) { if (abst(c.cx, c.cz) > MZ_SICHT + 100) mzFrei(c); else mzKante(c); }
  let neu = 0; const c0 = Math.floor((px - MZ_SICHT) / MZ_F), c1 = Math.floor((px + MZ_SICHT) / MZ_F), d0 = Math.floor((pz - MZ_SICHT) / MZ_F), d1 = Math.floor((pz + MZ_SICHT) / MZ_F), W = [];
  for (let cx = c0; cx <= c1; cx++) for (let cz = d0; cz <= d1; cz++) { const k = MZ_FK(cx, cz); if (MZ.F.has(k) || !MZ.Z.has(k)) continue; const d = abst(cx, cz); if (d <= MZ_SICHT) W.push([d, cx, cz, k]); }
  W.sort((p, q) => p[0] - q[0]);
  const t0 = performance.now();
  for (const [, cx, cz, k] of W) { if (neu >= 2 || neu && performance.now() - t0 > 25) break;   // höchstens zwei Felder, nach 25 ms keines mehr
    const x = (cx + .5) * MZ_F, z = (cz + .5) * MZ_F;
    const R = regions.get(RK(Math.floor(x / REG), Math.floor(z / REG))); if (!R || R.state !== 'ready') continue;
    const c = { k, cx, cz, x, z, x0: cx * MZ_F, z0: cz * MZ_F, segs: MZ.Z.get(k), ms: null, kol: null }; MZ.F.set(k, c); mzZelle(c); neu++; } }
