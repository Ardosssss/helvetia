/* ============================================================ Sportplätze und Schwimmbecken der ganzen Schweiz (freizeit/{ix}_{iz}.json, erzeugt von pipeline/freizeit.py aus OpenStreetMap, ODbL)
   Sportplätze (leisure=pitch) als Rechteck mit Längsachse: Fussballtore an den Stirnseiten (Grösse nach Platzlänge), Tennisnetze (je Platz von etwa 18 × 36 m eines),
   Basketballkörbe, Volleyballnetze, Tischtennistische, kleine Tore auf Allwetterplätzen. Schwimmbecken (leisure=swimming_pool) mit dem Umriss aus OSM:
   Wasserspiegel knapp über dem Gelände, Plattenrand (wie src/umgebung.js umgPool). Masse und Farben genähert. Nur nahe der Figur, keine Kollision.
   Im Umgebungsfeld Beromünster gelten für Becken weiter ort/umgebung.json. */
const FZ_SICHT = coarse ? 90 : 170, FZ_F = 200;
const FZ = { R: new Map(), Z: new Map(), F: new Map() };
const fzWasserMat = new THREE.MeshPhongMaterial({ color: 0x67bcd4, shininess: 90, specular: 0x7a8a90, side: THREE.DoubleSide });
const FZ_V = (() => { const V = {}, mk = (k, parts) => { const g = merge(parts); V[k] = [g.attributes.position.array, g.attributes.normal.array, g.attributes.color.array]; };   // Vorlagen, Vorderseite +z (zum Platz)
  const weiss = '#f2f2ee', netz = '#3a3d40';
  const tor = (b, h) => [MB(.12, h, .12, -b / 2, h / 2, 0, weiss), MB(.12, h, .12, b / 2, h / 2, 0, weiss), MB(b + .12, .12, .12, 0, h, 0, weiss),
    MB(.05, .05, 1.4, -b / 2, .03, -.7, weiss), MB(.05, .05, 1.4, b / 2, .03, -.7, weiss), MB(b, h, .02, 0, h / 2, -1.2, '#d8dad8', -.4)];          // Pfosten, Latte, Bodenrahmen, Netz hinten (hell, genähert)
  mk('tor7', tor(7.32, 2.44)); mk('tor5', tor(5, 2)); mk('tor3', tor(3, 2));
  mk('tennisnetz', [MB(.08, 1.07, .08, -6.4, .535, 0, '#2f3336'), MB(.08, 1.07, .08, 6.4, .535, 0, '#2f3336'), MB(12.8, .85, .02, 0, .5, 0, netz), MB(12.8, .06, .03, 0, .93, 0, weiss)]);
  mk('korb', [MC(.08, 3.3, 0, 1.65, -1.2, '#4a4d50'), MB(.08, .08, 1.2, 0, 3.25, -.6, '#4a4d50'), MB(1.8, 1.05, .05, 0, 3.4, 0, weiss), MB(.6, .45, .06, 0, 3.25, .01, '#c4232b'),
    [new THREE.TorusGeometry(.23, .02, 4, 12), '#e0602a', TM(0, 3.05, .27, 1, 1, 1, Math.PI / 2, 0, 0)]]);
  mk('volleynetz', [MC(.05, 2.6, -4.75, 1.3, 0, '#8e9398'), MC(.05, 2.6, 4.75, 1.3, 0, '#8e9398'), MB(9.5, .9, .02, 0, 1.98, 0, netz), MB(9.5, .06, .03, 0, 2.43, 0, weiss)]);
  mk('pingpong', [MB(2.74, .06, 1.525, 0, .76, 0, '#2f5d48'), MB(.3, .73, 1.2, -.9, .365, 0, '#8e9398'), MB(.3, .73, 1.2, .9, .365, 0, '#8e9398'), MB(.03, .15, 1.6, 0, .86, 0, '#5c6064')]);
  return V; })();
const FZ_FK = (cx, cz) => cx + ',' + cz;
function fzRegion(ix, iz, d) { FZ.R.set(ix + '_' + iz, true); if (!d) return;
  const x0 = ix * REG, z0 = iz * REG, neu = new Set(), add = (x, z, e) => { const k = FZ_FK(Math.floor(x / FZ_F), Math.floor(z / FZ_F)); let a = FZ.Z.get(k); if (!a) FZ.Z.set(k, a = []); a.push(e); neu.add(k); };
  for (const p of d.p || []) { const x = x0 + p[1] / 10, z = z0 + p[2] / 10; add(x, z, { s: p[0], x, z, a: p[3] / 1000, L: p[4] / 10, W: p[5] / 10 }); }
  for (const b of d.b || []) { const R = []; let sx = 0, sz = 0; for (let i = 0; i < b.length; i += 2) { const x = x0 + b[i] / 10, z = z0 + b[i + 1] / 10; R.push([x, z]); sx += x; sz += z; } add(sx / R.length, sz / R.length, { R }); }
  for (const k of neu) { const c = FZ.F.get(k); if (c) fzFrei(c); } }
function fzZelle(c) { const I = [], W = [], RP = [], RN = [];                                // I: Vorlagen [Name, x, y, z, Winkel]; W: Wasserdreiecke; RP/RN: Beckenrand
  for (const e of c.e) {
    if (e.R) { const R = e.R, n = R.length; let y = 0, ymin = 1e9; for (const [x, z] of R) { const h = H(x, z); y += h; ymin = Math.min(ymin, h); } y = y / n + .1;   // Becken: Wasser knapp über dem mittleren Randpunkt (am Hang wie auf einer Terrasse), Plattenrand 0,3 m
      let ar = 0; for (let i = 0; i < n; i++) { const [ax, az] = R[i], [bx, bz] = R[(i + 1) % n]; ar += ax * bz - bx * az; } const sg = ar > 0 ? 1 : -1;   // Umlaufsinn: Rand nach aussen
      const tri = THREE.ShapeUtils.triangulateShape(R.map(([x, z]) => new THREE.Vector2(x, z)), []);
      for (const t of tri) for (const i of t) W.push(R[i][0] - c.x0, y, R[i][1] - c.z0);
      for (let i = 0; i < n; i++) { const [ax, az] = R[i], [bx, bz] = R[(i + 1) % n], l = Math.hypot(bx - ax, bz - az) || 1, ox = (bz - az) / l * .3 * sg, oz = -(bx - ax) / l * .3 * sg, yt = y + .04, yb = Math.min(y - .25, ymin - .1);
        const q = (A, B, C, D, nx, ny, nz) => { for (const p of [A, B, C, A, C, D]) { RP.push(p[0] - c.x0, p[1], p[2] - c.z0); RN.push(nx, ny, nz); } };
        q([ax, yt, az], [bx, yt, bz], [bx + ox, yt, bz + oz], [ax + ox, yt, az + oz], 0, 1, 0);                                                  // Platten oben
        q([ax + ox, yb, az + oz], [bx + ox, yb, bz + oz], [bx + ox, yt, bz + oz], [ax + ox, yt, az + oz], ox / .3, 0, oz / .3); }                 // Aussenkante
      continue; }
    const ux = Math.cos(e.a), uz = Math.sin(e.a), vx = -uz, vz = ux, along = Math.atan2(ux, uz), y = H(e.x, e.z);                                // Längsachse u, Querachse v; Vorderseite +z entlang u: Winkel atan2(ux, uz)
    const enden = (k, ein) => { for (const sg of [1, -1]) { const px = e.x + ux * sg * (e.L / 2 - ein), pz = e.z + uz * sg * (e.L / 2 - ein); I.push([k, px, H(px, pz), pz, Math.atan2(-ux * sg, -uz * sg)]); } };   // zur Platzmitte
    if (e.s === 1) enden(e.L >= 85 ? 'tor7' : e.L >= 45 ? 'tor5' : 'tor3', .1);
    else if (e.s === 7) enden('tor3', .3);
    else if (e.s === 3) enden('korb', 1.2);
    else if (e.s === 2) { const nq = Math.max(1, Math.round(e.W / 18)), nl = Math.max(1, Math.round(e.L / 36));                                // mehrere Plätze in einer Fläche: Netze im Raster
      for (let i = 0; i < nq; i++) for (let j = 0; j < nl; j++) { const o = (i - (nq - 1) / 2) * e.W / nq, l = (j - (nl - 1) / 2) * e.L / nl, px = e.x + vx * o + ux * l, pz = e.z + vz * o + uz * l; I.push(['tennisnetz', px, H(px, pz), pz, along]); } }
    else if (e.s === 4 || e.s === 5) I.push(['volleynetz', e.x, y, e.z, along]);
    else if (e.s === 6) I.push(['pingpong', e.x, y, e.z, along + Math.PI / 2]); }
  const ms = [];
  if (I.length) { let n = 0; for (const it of I) n += FZ_V[it[0]][0].length; const P = new Float32Array(n), N = new Float32Array(n), C = new Float32Array(n); let o = 0;
    for (const [k, x, y, z, a] of I) { const [vp, vn, vc] = FZ_V[k], cs = Math.cos(a), sn = Math.sin(a), X = x - c.x0, Z = z - c.z0;
      for (let i = 0; i < vp.length; i += 3, o += 3) { const px = vp[i], pz = vp[i + 2], nx = vn[i], nz = vn[i + 2];
        P[o] = X + px * cs + pz * sn; P[o + 1] = y + vp[i + 1]; P[o + 2] = Z - px * sn + pz * cs; N[o] = nx * cs + nz * sn; N[o + 1] = vn[i + 1]; N[o + 2] = -nx * sn + nz * cs; C[o] = vc[i]; C[o + 1] = vc[i + 1]; C[o + 2] = vc[i + 2]; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    const m = new THREE.Mesh(g, moebMat); m.position.set(c.x0, 0, c.z0); m.castShadow = !coarse; m.receiveShadow = true; ms.push(m); }
  if (W.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(W, 3)); const nn = new Float32Array(W.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
    const m = new THREE.Mesh(g, fzWasserMat); m.position.set(c.x0, 0, c.z0); m.receiveShadow = true; ms.push(m); }
  if (RP.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(RP, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(RN, 3));
    const m = new THREE.Mesh(g, fzRandMat); m.position.set(c.x0, 0, c.z0); m.receiveShadow = true; ms.push(m); }
  for (const m of ms) scene.add(m); c.ms = ms; }
const fzRandMat = new THREE.MeshLambertMaterial({ color: 0xd9d5cc, side: THREE.DoubleSide });                                                  // Beckenrand aus hellen Platten (wie umgPool)
function fzFrei(c) { if (c.ms) for (const m of c.ms) { scene.remove(m); m.geometry.dispose(); } c.ms = null; FZ.F.delete(c.k); }
let _fzT = 0;
function updFreizeit(px, pz) { const now = performance.now(); if (now - _fzT < 380) return; _fzT = now;
  const ix = Math.floor(px / REG), iz = Math.floor(pz / REG);
  for (let a = ix - 1; a <= ix + 1; a++) for (let b = iz - 1; b <= iz + 1; b++) { const k = a + '_' + b; if (FZ.R.has(k)) continue;
    const dx = Math.max(a * REG - px, 0, px - (a + 1) * REG), dz = Math.max(b * REG - pz, 0, pz - (b + 1) * REG); if (Math.hypot(dx, dz) > FZ_SICHT + 300) continue;
    const R = regions.get(RK(a, b)); if (!R || R.state !== 'ready') continue;
    FZ.R.set(k, 'laden'); (typeof fetch === 'function' ? fetch('freizeit/' + k + '.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => fzRegion(a, b, d)); }
  const abst = (cx, cz) => Math.hypot(Math.max(cx * FZ_F - px, 0, px - (cx + 1) * FZ_F), Math.max(cz * FZ_F - pz, 0, pz - (cz + 1) * FZ_F));
  for (const c of [...FZ.F.values()]) if (abst(c.cx, c.cz) > FZ_SICHT + 60) fzFrei(c);
  const L = [], c0 = Math.floor((px - FZ_SICHT) / FZ_F), c1 = Math.floor((px + FZ_SICHT) / FZ_F), d0 = Math.floor((pz - FZ_SICHT) / FZ_F), d1 = Math.floor((pz + FZ_SICHT) / FZ_F);
  for (let cx = c0; cx <= c1; cx++) for (let cz = d0; cz <= d1; cz++) { const k = FZ_FK(cx, cz); if (FZ.F.has(k) || !FZ.Z.has(k)) continue; const d = abst(cx, cz); if (d <= FZ_SICHT) L.push([d, cx, cz, k]); }
  L.sort((p, q) => p[0] - q[0]); const t0 = performance.now(); let neu = 0;
  for (const [, cx, cz, k] of L) { if (neu >= 2 || neu && performance.now() - t0 > 20) break;
    const x = (cx + .5) * FZ_F, z = (cz + .5) * FZ_F, R = regions.get(RK(Math.floor(x / REG), Math.floor(z / REG))); if (!R || R.state !== 'ready') continue;
    const c = { k, cx, cz, x0: cx * FZ_F, z0: cz * FZ_F, e: FZ.Z.get(k), ms: null }; FZ.F.set(k, c); fzZelle(c); neu++; } }
