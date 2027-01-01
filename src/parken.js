/* ============================================================ Parkierte Autos der ganzen Schweiz (parken/{ix}_{iz}.json, erzeugt von pipeline/parken.py aus OpenStreetMap, ODbL)
   Parkplätze, Parkfelder am Strassenrand, einzeln erfasste Felder und Hauszufahrten als Reihen von Plätzen; dazu Autos vor Garagentoren (src/nutzbau.js).
   Lage und Zahl der Plätze aus OSM bzw. in die erfassten Flächen gelegt (genähert). Ob ein Platz besetzt ist, Bauart und Farbe: fester Zufall nach Lage und Tageszeit (genähert).
   Gezeichnet als Instanzen je Bauart in drei Stufen (Blender-Modell fein und grob, weit weg ein einfacher Körper), dazu der weiche Schatten darunter und die Feldlinien.
   Die Autos sind feste Hindernisse und lassen sich wie die übrigen nehmen (PK.nimm). Im Umgebungsfeld Beromünster gelten die Autos aus dem Luftbild (src/umgebung.js). */
const PK_SICHT = coarse ? 130 : 270, PK_F = 60, PK_FEIN = coarse ? -1 : 20, PK_GROB = coarse ? 13 : 62, PK_MAX = coarse ? 260 : 1100;
const PK = { R: new Map(), Z: new Map(), F: new Map(), V: new Map(), K: new Map(), M: null, n: 0, tor: new Set() };   // R: Regionen, Z: Plätze je Feld, F: aktive Felder, V: verlassene Felder (Autos und Hindernisse bleiben erhalten)
const PK_LACK = [[0xf2f2f0, .19], [0xc0c5c9, .13], [0x8e9aa3, .12], [0x55595e, .14], [0x1d1f22, .21], [0x1f3d66, .08], [0x9b1c1c, .055], [0x3f6fa8, .025], [0x2d4a3c, .02], [0x6b5a48, .02], [0xd9d2c0, .01]].map(([c, p]) => [new THREE.Color(c), p, c]);   // Lackfarben nach Häufigkeit (genähert)
const pkH = (x, z, k) => { const s = Math.sin(Math.round(x * 5) * 12.9898 + Math.round(z * 5) * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
const pkMat = vehMat.clone(); pkMat.onBeforeCompile = sh => { vehMat.onBeforeCompile(sh);
  sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', `vColor = color;
    #ifdef USE_INSTANCING_COLOR
      if (min(color.r, min(color.g, color.b)) > .999) vColor = instanceColor;   // reines Weiss im Modell = Lack
    #endif`); };
pkMat.customProgramCacheKey = () => 'parkiert1';
const PK_WIN = [Math.PI / 2, 0, Math.PI / 3, Math.PI * 2 / 3];
function pkBelegt(zut, x, z, p) {                                    // Anteil besetzter Plätze nach Zutritt und Stunde (genähert), je Umgebung ±20 %
  const h = state.time, tag = h > 7.5 && h < 18.5, abend = h >= 18.5 && h < 23, b = zut === 0 ? (tag ? .62 : abend ? .5 : .3) : zut === 1 ? (tag ? .52 : .5) : zut === 2 ? (h > 8 && h < 20 ? .58 : .06) : zut === 3 ? (tag ? .66 : .78) : tag ? .55 : .9;
  return p < clamp(b + (pkH(Math.floor(x / 90), Math.floor(z / 90), 3) - .5) * .4, .03, .96); }
function pkAuto(x, z, a, art) { const h = pkH(x, z, 1), q = pkH(x, z, 2), W = [pkH(x, z, 4) - .5, pkH(x, z, 5) - .5, pkH(x, z, 6) - .5], s = Math.sin(a), c = Math.cos(a);   // Bauart, Lack, kleine Abweichung von der Feldmitte
  const k = PK_ANTEIL.findIndex(v => h < v); let f = 0, p = q; while (f < PK_LACK.length - 1 && p > PK_LACK[f][1]) p -= PK_LACK[f++][1];
  return { x: x + c * W[0] * .22 + s * W[1] * .4, z: z - s * W[0] * .22 + c * W[1] * .4, a: a + W[2] * .05, k, f, y: null, na: 0, nb: 0, t: 0, art, weg: false }; }
const PK_ART = [                                                      // Bauart: [Modell, Streckung x, y, z, halbe Länge, halbe Breite, einfacher Körper, dessen Streckung x, y, z]
  ['kompakt', 1, 1, 1, 2.14, .92, 'heck2', 1, 1, 1], ['kombi', 1, 1, 1, 2.35, .94, 'heck2', 1.02, 1.01, 1.1], ['klein', 1, 1, 1, 1.8, .85, 'heck2', .92, 1.03, .84], ['cross', 1, 1, 1, 2.26, .95, 'heck2', 1.03, 1.13, 1.05],
  ['suv', .98, .97, .98, 2.32, 1.0, 'heck2', 1.06, 1.16, 1.09], ['sedan', 1, 1, 1, 2.3, .95, 'auto2', 1, 1, 1], ['van', .95, .92, .98, 2.65, 1.05, 'van2', .95, .92, .98], ['sport', 1, 1, 1, 2.3, 1.0, 'auto2', 1.05, .87, 1]], PK_ANTEIL = [.26, .44, .57, .78, .85, .93, .98, 1];   // Anteile (genähert)
function pkRegion(ix, iz, d) { PK.R.set(ix + '_' + iz, true); if (!d || !d.r) return; const r = d.r, x0 = ix * REG, z0 = iz * REG;
  for (let i = 0; i < r.length; i += 7) { const x = x0 + r[i] / 10, z = z0 + r[i + 1] / 10, w = r[i + 2] / 1000, n = r[i + 3], s = r[i + 4] / 100, ux = Math.cos(w), uz = Math.sin(w), L = r[i + 5] / 10, art = r[i + 6], v = w + PK_WIN[art & 3], sg = art & 4 ? 1 : -1, a = Math.atan2(Math.cos(v) * sg, Math.sin(v) * sg);
    let zelle = null, k0 = null; for (let j = 0; j < n; j++) { const px = x + ux * s * j, pz = z + uz * s * j, k = GK(Math.floor(px / PK_F), Math.floor(pz / PK_F)); if (k !== k0) { k0 = k; zelle = PK.Z.get(k); if (!zelle) PK.Z.set(k, zelle = []); }
      zelle.push(px, pz, a, w, s, L, art, j === n - 1 ? 1 : 0); } }
  if (r.length) { PK.K.clear(); wiesenNeu(); } }
function pkTor(x, z, a) { const k = GK(Math.floor(x / PK_F), Math.floor(z / PK_F)), q = Math.round(x * 2) + ',' + Math.round(z * 2); if (PK.tor.has(q) || pkH(x, z, 9) > .6) return; PK.tor.add(q); let Z = PK.Z.get(k); if (!Z) PK.Z.set(k, Z = []);   // Platz vor einem Garagentor (src/nutzbau.js)
  for (let i = 0; i < Z.length; i += 8) if (Math.hypot(Z[i] - x, Z[i + 1] - z) < 3.2) return; Z.push(x, z, a, 0, 5, 5, 1 + 4 + 32 + 1024, 1); PK.K.delete(k); }
/* Belag auf den Plätzen und davor (halbe Fahrgasse): hier wächst kein Gras (src/wiese.js). Je Feld eine Karte mit 2 m Raster, erst bei der ersten Frage gerechnet. */
const PK_KN = PK_F / 2;
function pkKahl(x, z) { const cx = Math.floor(x / PK_F), cz = Math.floor(z / PK_F), k = GK(cx, cz); let K = PK.K.get(k); if (K === undefined) { K = null; if (PK.K.size > 600) PK.K.clear();
    for (let gx = cx - 1; gx <= cx + 1; gx++) for (let gz = cz - 1; gz <= cz + 1; gz++) { const Z = PK.Z.get(GK(gx, gz)); if (!Z) continue; const x0 = cx * PK_F, z0 = cz * PK_F;
      for (let i = 0; i < Z.length; i += 8) { const X = Z[i] - x0, Y = Z[i + 1] - z0; if (X < -8 || Y < -8 || X > PK_F + 8 || Y > PK_F + 8) continue; const a = Z[i + 2], L = Z[i + 5] / 2, st = Z[i + 6] & 3, zut = Z[i + 6] >> 3 & 7, s = Math.sin(a), c = Math.cos(a), b = st === 1 ? 1.2 : 1.5, v = zut === 4 ? 1.5 : .3, h = st === 1 ? v : 3.2;
        for (let l = -L - h; l <= L + v; l += 1.4) for (let q = -b; q <= b + .1; q += b) { const u = Math.floor((X + s * l + c * q) / 2), w = Math.floor((Y + c * l - s * q) / 2); if (u >= 0 && w >= 0 && u < PK_KN && w < PK_KN) (K || (K = new Uint8Array(PK_KN * PK_KN)))[w * PK_KN + u] = 1; } } }
    PK.K.set(k, K); }
  return !!K && K[Math.floor((z - cz * PK_F) / 2) * PK_KN + Math.floor((x - cx * PK_F) / 2)] > 0; }
function pkFrei(c) { for (const q of c.A) for (const [S, o] of q.seg || []) S[o + 4] = -1e9; if (c.m) for (const m of c.m) scene.remove(m); PK.F.delete(c.k); PK.neu = true;   // Feld verlassen: Hindernisse aus, Autos bleiben für die Rückkehr gemerkt
  if (PK.V.size > 400) { const [k, v] = PK.V.entries().next().value; pkWeg(v); PK.V.delete(k); } PK.V.set(c.k, c); }
function pkWeg(c) { if (c.m) for (const m of c.m) m.geometry.dispose(); }
function pkZurueck(c) { for (const q of c.A) for (const [S, o, h] of q.seg || []) S[o + 4] = h; if (c.m) for (const m of c.m) scene.add(m); PK.V.delete(c.k); PK.F.set(c.k, c); PK.neu = true; }
function pkBaeume(c) { const T = [], R = c.R; if (R.tr) for (const C of R.tr.ch) { if (Math.abs(C.x - c.x) > 235 || Math.abs(C.z - c.z) > 235) continue; const U = R.tr.U, xa = c.x0 - 3 - C.x0 - R.x0, za = c.z0 - 3 - C.z0 - R.z0; for (let i = 0, p = C.off; i < C.n; i++, p += 3) { const x = U[p] / 4 - xa, z = U[p + 1] / 4 - za; if (x > 0 && z > 0 && x < PK_F + 6 && z < PK_F + 6 && (U[p + 2] & 255) > 9) T.push(x + c.x0 - 3, z + c.z0 - 3); } } return T; }   // Bäume im Feld (ab 2,5 m Höhe)
/* Passt der Platz im Spiel? Nicht auf der Fahrbahn (ausser am Strassenrand), nicht in Häusern, Mauern und Bäumen, nicht im Wasser, nicht zu steil. Am Strassenrand: Auto an den Rand geschoben und in Fahrtrichtung gedreht. */
function pkRasen(q) { const im = imgAt(q.x, q.z); let n = 0; if (im) for (const o of [-.5, 1.5, 3.5]) { const f = wiFarbe(q.x - Math.sin(q.a) * o, q.z - Math.cos(q.a) * o, im); if (f && f[1] > f[0] * 1.03 && f[1] > f[2] * 1.1 && f[0] + f[1] + f[2] > 120) n++; } return n > 1; }   // Rasen im Luftbild: dort ist keine Garageneinfahrt
function pkPasst(q, B) { if (q.art & 1024 && pkRasen(q)) return false; const zut = q.art >> 3 & 7, st = q.art & 3, r = nearRoad(q.x, q.z, 5, 14, true), hl = PK_ART[q.k][4], hb = PK_ART[q.k][5];
  if (r) { const dx = q.x - r.x, dz = q.z - r.z, d = Math.hypot(dx, dz) || 1e-6, fx = Math.sin(q.a), fz = Math.cos(q.a), laengs = Math.abs(fx * r.tx + fz * r.tz), quer = laengs * hb + Math.sqrt(Math.max(0, 1 - laengs * laengs)) * hl, w = r.rd.w / 2;   // quer: Ausdehnung quer zur Strasse
    if (zut === 3) { const soll = Math.max(d, Math.min(w, st === 1 ? 4.6 : 3.4) + quer - (st === 1 ? Math.min(1.9, w - 1.2) : .3)); q.x = r.x + dx / d * soll; q.z = r.z + dz / d * soll;
      if (st === 1) { const rechts = (dx * -r.tz + dz * r.tx) > 0, vor = r.rd.fl & 2 || rechts ? 1 : -1; if (fx * r.tx * vor + fz * r.tz * vor < 0) q.a += Math.PI; }   // längs: in Fahrtrichtung
      else if ((fx * dx + fz * dz < 0) !== (pkH(q.x, q.z, 8) < .15)) q.a += Math.PI; }                                                                             // quer: meist vorwärts hinein
    else if (d < w + quer - .1) { if (r.rd.cls < 5 || d < quer * .6 || zut === 4) return false; } }
  const y = H(q.x, q.z); if (waterLevel(q.x, q.z) > y - .3) return false; const fx = Math.sin(q.a), fz = Math.cos(q.a);
  if (Math.abs(H(q.x + fx * 2, q.z + fz * 2) - H(q.x - fx * 2, q.z - fz * 2)) > .9 || Math.abs(H(q.x + fz, q.z - fx) - H(q.x - fz, q.z + fx)) > .4) return false;
  for (let i = 0; i < B.length; i += 2) { const dx = B[i] - q.x, dz = B[i + 1] - q.z; if (Math.abs(dx * fx + dz * fz) < hl + .3 && Math.abs(dx * fz - dz * fx) < hb + .3) return false; }
  for (const o of [-hl + .7, 0, hl - .7]) if (collide(q.x + fx * o, q.z + fz * o, .82, y + .6)) return false;
  const R = regions.get(RK(Math.floor(q.x / REG), Math.floor(q.z / REG))); if (R && objHaus(R, q.x, q.z, .2)) return false; return true; }
function pkHoehe(q) { const s = Math.sin(q.a), co = Math.cos(q.a), l = PK_ART[q.k][4] * .62;                   // Höhe und Neigung aus den vier Rädern (wie umgAutoHoehe in src/umgebung.js)
  const E = [[-.8, -l], [.8, -l], [-.8, l], [.8, l]].map(([a, b]) => { const x = q.x + co * a + s * b, z = q.z - s * a + co * b, g = H(x, z), t = ground(x, z, g + 1) - g; if (t > .115) return g + Math.min(t, .5); const r = fahrbahnHub(x, z, g + .1); return g + (r ? .1 + r : 0); });
  const y = (E[0] + E[1] + E[2] + E[3]) / 4, na = (E[1] + E[3] - E[0] - E[2]) / 3.2, nb = (E[2] + E[3] - E[0] - E[1]) / (4 * l), neu = q.y === null || Math.abs(y - q.y) > .02 || Math.abs(na - q.na) > .015 || Math.abs(nb - q.nb) > .01; q.y = y; q.na = na; q.nb = nb; return neu; }
function pkKante(q) { const R = regions.get(RK(Math.floor(q.x / REG), Math.floor(q.z / REG))); if (!R || !R.segs) return; const [, , , , L, W] = PK_ART[q.k], fx = Math.sin(q.a), fz = Math.cos(q.a), P = [[L, W], [L, -W], [-L, -W], [-L, W]].map(([l, w]) => [q.x + fx * l + fz * w, q.z + fz * l - fx * w]); q.seg = [];   // Umriss als Hindernis; beim Abräumen auf -1e9 gelegt
  for (let i = 0; i < 4; i++) { q.seg.push([R.segArr, R.segArr.length, q.y + 1.4]); regSeg(R, P[i][0], P[i][1], P[(i + 1) % 4][0], P[(i + 1) % 4][1], q.y + 1.4); } }
const PK_WEG = new Set();                                            // weggefahrene Autos bleiben weg
function pkZelle(c) { const Z = c.Z, A = c.A, B = c.B || (c.B = pkBaeume(c)), i0 = c.i; c.i = Z.length; const PL = [], PC = [], WEISS = [.83, .82, .78], BLAU = [.10, .28, .62];
  const lin = (ax, az, bx, bz, col) => { const l = Math.hypot(bx - ax, bz - az) || 1, wx = -(bz - az) / l * .05, wz = (bx - ax) / l * .05, n = Math.max(1, Math.round(l / 2.5)); for (let k = 0; k < n; k++) { const f = k / n, g = (k + 1) / n, x0 = ax + (bx - ax) * f, z0 = az + (bz - az) * f, x1 = ax + (bx - ax) * g, z1 = az + (bz - az) * g, y0 = pkLinY(x0, z0), y1 = pkLinY(x1, z1);
      const Q = [[x0 - wx, y0, z0 - wz], [x1 - wx, y1, z1 - wz], [x1 + wx, y1, z1 + wz], [x0 + wx, y0, z0 + wz]], up = (Q[1][0] - Q[0][0]) * (Q[2][2] - Q[0][2]) - (Q[1][2] - Q[0][2]) * (Q[2][0] - Q[0][0]) < 0; for (const i of up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { PL.push(Q[i][0] - c.x0, Q[i][1], Q[i][2] - c.z0); PC.push(...col); } } };
  for (let i = i0; i < Z.length; i += 8) { const x = Z[i], z = Z[i + 1], a = Z[i + 2], w = Z[i + 3], s = Z[i + 4], L = Z[i + 5], art = Z[i + 6], zut = art >> 3 & 7; if (umgImFokus(x, z)) continue;
    if (art & 64) { const R = regions.get(RK(Math.floor(x / REG), Math.floor(z / REG))), h = R && objHaus(R, x, z, 0), rr = zut === 3 ? null : nearRoad(x, z, 4, 9, true); if (!(h && !h.dach) && !(rr && rr.d < rr.rd.w / 2 + 1)) { const v = w + PK_WIN[art & 3], ux = Math.cos(w), uz = Math.sin(w), vx = Math.cos(v) * L / 2, vz = Math.sin(v) * L / 2, col = art & 128 ? BLAU : WEISS;   // Trennlinien zwischen den Feldern
        const quer = (o) => (art & 3) === 1 ? lin(x + ux * o + uz * 1.0, z + uz * o - ux * 1.0, x + ux * o - uz * 1.0, z + uz * o + ux * 1.0, col) : lin(x + ux * o - vx, z + uz * o - vz, x + ux * o + vx, z + uz * o + vz, col); quer(-s / 2); if (Z[i + 7]) quer(s / 2); } }
    if (PK_WEG.has(Math.round(x * 5) + ',' + Math.round(z * 5)) || !pkBelegt(zut, x, z, pkH(x, z, 0)) || art & 512 && pkH(x, z, 7) > .25) continue;
    const q = pkAuto(x, z, a, art); q.w0 = Math.round(x * 5) + ',' + Math.round(z * 5); if (!pkPasst(q, B) || vehicles.some(v => Math.abs(v.x - q.x) < 6 && Math.hypot(v.x - q.x, v.z - q.z) < 4.2) || A.some(p => Math.hypot(p.x - q.x, p.z - q.z) < 2.0)) continue;
    pkHoehe(q); pkKante(q); A.push(q); }
  if (PL.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(PL, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(PC, 3)); const nn = new Float32Array(PL.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
    const m = new THREE.Mesh(g, fzLinieMat); m.position.set(c.x0, 0, c.z0); m.receiveShadow = true; scene.add(m); (c.m || (c.m = [])).push(m); }
  PK.neu = true; }
function pkLinY(x, z) { const h = H(x, z), r = nearRoad(x, z, 9, 12, true); return r && r.d < r.rd.w / 2 + .3 ? h + .21 : h + .05; }
function pkFern(typ) { const van = typ === 'van', heck = typ === 'heck', P = [], N = [], C = [], L = van ? 2.66 : heck ? 2.13 : 2.28, W = van ? .98 : .88, W2 = van ? .88 : .70, LK = [1, 1, 1], GL = new THREE.Color(0x1a2733).toArray(), DU = new THREE.Color(0x1c1e21).toArray(), RD = new THREE.Color(0x121315).toArray(), g = van ? 1.15 : .88, d = van ? 2.28 : heck ? 1.45 : 1.40;   // einfacher Körper für weit weg: Wanne, Fensterband, Dach, Räder
  const vq = (a, b, c, e, col) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = e[0] - a[0], vy = e[1] - a[1], vz = e[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; for (const p of [a, b, c, a, c, e]) { P.push(...p); N.push(nx / l, ny / l, nz / l); C.push(...col); } };
  const ring = (y0, w0, z0, z1, y1, w1, z2, z3, col, front = col) => { const A = [[-w0, y0, z0], [w0, y0, z0], [w0, y0, z1], [-w0, y0, z1]], B = [[-w1, y1, z2], [w1, y1, z2], [w1, y1, z3], [-w1, y1, z3]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; vq(A[j], A[i], B[i], B[j], i & 1 ? col : front); } return B; };
  ring(.24, W * .96, -L * .97, L * .97, .36, W, -L, L, DU); ring(.36, W, -L, L, g * .82, W, -L, L, LK); const S = ring(g * .82, W, -L, L, g, W * .96, -L * .98, van ? L * .78 : L * .52, LK);   // Schulter: vorn die Haube schräg
  vq(S[3], S[2], S[1], S[0], LK); const T = ring(g, W * .95, van ? -L * .97 : heck ? -L * .93 : -L * .86, van ? L * .74 : L * .46, d, W2, van ? -L * .95 : heck ? -L * .72 : -L * .48, van ? L * .50 : L * .06, van ? LK : GL, GL); vq(T[3], T[2], T[1], T[0], LK);
  for (const z of [-L * .62, L * .64]) for (const s of [-1, 1]) { const x = s * (W + .012), E = [[x, 0, z - .2], [x, .2, z - .32], [x, .44, z - .3], [x, .62, z], [x, .44, z + .3], [x, .2, z + .32], [x, 0, z + .2]]; for (let i = 1; i + 1 < E.length; i++) { const t = s > 0 ? [E[0], E[i + 1], E[i]] : [E[0], E[i], E[i + 1]]; for (const p of t) { P.push(...p); N.push(s, 0, 0); C.push(...RD); } } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return G; }
function pkNetze() { if (PK.M) return PK.M; const A = KUH.A; if (!A) return null; const F = [0xffffff, 0x1a2733, 0x1c1e21, 0x121315, 0x9aa0a6, 0xfff3c4, 0xc81e1e, 0xf2f2ee, 0xffffff, 0xffffff, 0xffffff], M = {}, mk = (k, g, n, schatten) => { const m = new THREE.InstancedMesh(g, pkMat, n); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = schatten; m.receiveShadow = true; scene.add(m); M[k] = m; };
  for (const k of PK_ART.map(a => a[0])) { const V = A[k], G = A[k + '_grob'] || V; if (!V && !G) return null; if (PK_FEIN > 0 && V) mk(k + '0', tierGeo({ [k]: V }, k, F), 40, true); mk(k + '1', tierGeo({ [k]: G }, k, F), coarse ? 24 : 260, true); }
  mk('auto2', pkFern('stufe'), 300, !coarse); mk('heck2', pkFern('heck'), PK_MAX, !coarse); mk('van2', pkFern('van'), 160, !coarse);
  const s = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), wagenSchMat, PK_MAX); s.count = 0; s.visible = false; s.frustumCulled = false; scene.add(s); M.schatten = s; return PK.M = M; }
const _pkM = new THREE.Matrix4();
function pkMatrix(q, sx, sy, sz, hub) { const s = Math.sin(q.a), c = Math.cos(q.a), e = _pkM.elements; e[0] = c * sx; e[1] = q.na * sx; e[2] = -s * sx; e[3] = 0; e[4] = -(c * q.na + s * q.nb) * sy; e[5] = sy; e[6] = -(-s * q.na + c * q.nb) * sy; e[7] = 0; e[8] = s * sz; e[9] = q.nb * sz; e[10] = c * sz; e[11] = 0; e[12] = q.x; e[13] = q.y + hub; e[14] = q.z; e[15] = 1; return _pkM; }   // gedreht, dem Hang angepasst (kleine Winkel)
function pkZeichnen(px, pz) { const M = pkNetze(); if (!M) return; const L = []; for (const k in M) M[k].count = 0;
  for (const c of PK.F.values()) for (const q of c.A) { const d = Math.hypot(q.x - px, q.z - pz); if (d < PK_SICHT + 20) L.push([d, q]); } if (L.length > PK_MAX) L.sort((a, b) => a[0] - b[0]);
  const setz = (m, q, sx, sy, sz, hub, f) => { if (m.count >= m.instanceMatrix.count) return false; m.setMatrixAt(m.count, pkMatrix(q, sx, sy, sz, hub)); if (f) m.instanceColor.setXYZ(m.count, f.r, f.g, f.b); m.count++; return true; };
  for (let i = 0; i < L.length && i < PK_MAX; i++) { const [d, q] = L[i], [k, sx, sy, sz] = PK_ART[q.k], f = PK_LACK[q.f][0];
    if (!(d < PK_FEIN && M[k + '0'] && setz(M[k + '0'], q, sx, sy, sz, 0, f)) && !(d < PK_GROB && setz(M[k + '1'], q, sx, sy, sz, 0, f))) { const a = PK_ART[q.k]; setz(M[a[6]], q, a[7], a[8], a[9], 0, f); }
    if (d < 130) setz(M.schatten, q, PK_ART[q.k][5] * 2 + .55, 1, PK_ART[q.k][4] * 2.04 + .5, .05); }
  PK.n = Math.min(L.length, PK_MAX); for (const k in M) { const m = M[k]; m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } } }
let _pkT = 0, _pkX = 1e9, _pkZ = 1e9, _pkH = 0;
function updParken(px, pz) { const now = performance.now(); if (now - _pkT < 250) return; _pkT = now;
  const ix = Math.floor(px / REG), iz = Math.floor(pz / REG);
  for (let a = ix - 1; a <= ix + 1; a++) for (let b = iz - 1; b <= iz + 1; b++) { const k = a + '_' + b; if (PK.R.has(k)) continue; const dx = Math.max(a * REG - px, 0, px - (a + 1) * REG), dz = Math.max(b * REG - pz, 0, pz - (b + 1) * REG); if (Math.hypot(dx, dz) > PK_SICHT + 300) continue;
    const R = regions.get(RK(a, b)); if (!R || R.state !== 'ready') continue; PK.R.set(k, 'laden'); (typeof fetch === 'function' ? fetch('parken/' + k + '.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => pkRegion(a, b, d)); }
  const abst = (cx, cz) => Math.hypot(Math.max(cx * PK_F - px, 0, px - (cx + 1) * PK_F), Math.max(cz * PK_F - pz, 0, pz - (cz + 1) * PK_F));
  for (const c of [...PK.F.values()]) { const R = regions.get(RK(Math.floor(c.x / REG), Math.floor(c.z / REG))); if (R !== c.R) { pkFrei(c); PK.V.delete(c.k); pkWeg(c); } else if (abst(c.cx, c.cz) > PK_SICHT + 50) pkFrei(c); }
  const L = [], c0 = Math.floor((px - PK_SICHT) / PK_F), c1 = Math.floor((px + PK_SICHT) / PK_F), d0 = Math.floor((pz - PK_SICHT) / PK_F), d1 = Math.floor((pz + PK_SICHT) / PK_F);
  for (let cx = c0; cx <= c1; cx++) for (let cz = d0; cz <= d1; cz++) { const k = GK(cx, cz); const Z = PK.Z.get(k), a = PK.F.get(k); if (!Z || a && a.i >= Z.length) continue; const d = abst(cx, cz); if (d <= PK_SICHT) L.push([d, cx, cz, k]); }
  L.sort((p, q) => p[0] - q[0]); let neu = 0; const t0 = performance.now();
  for (const [, cx, cz, k] of L) { if (neu && performance.now() - t0 > (coarse ? 5 : 9)) break; const x = (cx + .5) * PK_F, z = (cz + .5) * PK_F, R = regions.get(RK(Math.floor(x / REG), Math.floor(z / REG))); if (!R || R.state !== 'ready') continue;
    if (R.b3 && !R.b3.ch.every(C => Math.abs(C.x - x) > 230 || Math.abs(C.z - z) > 230 || C.seg)) continue;                                           // erst wenn die Hauswände als Hindernisse da sind
    const da = PK.F.get(k), v = PK.V.get(k); if (da) { pkZelle(da); neu++; continue; } if (v) { if (v.R === R && Math.abs(state.time - v.h) < 4) { pkZurueck(v); if (v.i < v.Z.length) pkZelle(v); neu++; continue; } PK.V.delete(k); pkWeg(v); }
    const c = { k, cx, cz, x, z, x0: cx * PK_F, z0: cz * PK_F, R, Z: PK.Z.get(k), A: [], i: 0, m: null, t: now, h: state.time }; PK.F.set(k, c); pkZelle(c); neu++; }
  if (now - _pkH > 1500) { _pkH = now; let n = 0; for (const c of PK.F.values()) { if (now - c.t < 3500 || abst(c.cx, c.cz) > 90 || n > 2) continue; c.t = now + 4000; n++; for (const q of c.A) if (pkHoehe(q)) PK.neu = true; } }   // Trottoirs und Strassen kommen später dazu: Höhe nachführen
  if (PK.neu || Math.hypot(px - _pkX, pz - _pkZ) > (coarse ? 2.5 : 4)) { if (!pkNetze()) return; PK.neu = false; _pkX = px; _pkZ = pz; pkZeichnen(px, pz); } }
// Parkiertes Auto nehmen: aus der Instanz wird ein gewöhnliches Fahrzeug
function pkNah(ch) { let b = null, bd = 3.4; for (let gx = Math.floor((ch.x - 4) / PK_F); gx <= Math.floor((ch.x + 4) / PK_F); gx++) for (let gz = Math.floor((ch.z - 4) / PK_F); gz <= Math.floor((ch.z + 4) / PK_F); gz++) { const c = PK.F.get(GK(gx, gz)); if (c) for (const q of c.A) { const d = Math.hypot(q.x - ch.x, q.z - ch.z); if (d < bd && Math.abs(q.y - ch.y) < 3) { bd = d; b = [c, q]; } } } return b; }
function pkNimm(e) { const [c, q] = e, kind = PK_ART[q.k][0]; for (const [S, o] of q.seg || []) S[o + 4] = -1e9; q.seg = null; c.A.splice(c.A.indexOf(q), 1); PK_WEG.add(q.w0); PK.neu = true; return spawnVehicle(kind, q.x, q.z, q.a, PK_LACK[q.f][2], { reg: c.R }); }
function pkAngebot(ch) { const e = pkNah(ch); return e ? { t: VT[PK_ART[e[1].k][0]] } : null; }
