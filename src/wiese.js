/* ============================================================ Wiesen: Gras und Wiesenblumen im Nahbereich des Spielers, ganze Schweiz.
   Wo das Luftbild Wiese zeigt (grün, nicht zu dunkel = kein Wald, nicht bräunlich = kein Acker), nicht auf Strassen, an Mauern oder im Wasser,
   wachsen Grasbüschel aus drei gekreuzten Halmflächen, gefärbt nach dem Luftbild an genau dieser Stelle; Höhe wechselt fleckenweise
   (gemähte und hohe Wiesen), dazwischen Margeriten, Hahnenfuss, Klee, Salbei und in den Alpen Enzian. Alles bewegt sich leicht im Wind. */
const WI = { R: coarse ? 24 : 38, C: 8, zellen: new Map(), cx: 1e9, cz: 1e9, gras: null, blumen: null, q: [], aus: false, smp: new Map() };
function wiTextur(zeichne, w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; zeichne(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function wiInit() {
  const halme = wiTextur((g, w, h) => { const r = rng32(4711); for (let i = 0; i < 46; i++) { const x = 6 + r() * (w - 12), hh = h * (.45 + r() * .55), b = 1.6 + r() * 2.2, k = (r() - .5) * 26, l = 175 + r() * 70 | 0;
      g.fillStyle = `rgb(${l * .86 | 0},${l},${l * .72 | 0})`; g.beginPath(); g.moveTo(x - b, h); g.quadraticCurveTo(x + k * .3, h - hh * .55, x + k, h - hh); g.quadraticCurveTo(x + k * .3 + b * .4, h - hh * .55, x + b, h); g.closePath(); g.fill(); } }, 128, 128);
  const blueten = wiTextur((g, w, h) => { const r = rng32(815); for (let i = 0; i < 6; i++) { const x = 8 + r() * (w - 16), y = h * (.12 + r() * .45), s = 3 + r() * 2.5;
      g.strokeStyle = '#6f8a4e'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, h); g.lineTo(x + (r() - .5) * 6, y); g.stroke();
      g.fillStyle = '#ffffff'; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; g.beginPath(); g.arc(x + Math.cos(a) * s * .7, y + Math.sin(a) * s * .7, s * .55, 0, TAU); g.fill(); }
      g.fillStyle = '#f2e7b0'; g.beginPath(); g.arc(x, y, s * .45, 0, TAU); g.fill(); } }, 64, 64);
  const busch = (n, b, hoch) => { const P = [], U = [], N = [], I = []; for (let k = 0; k < n; k++) { const a = k / n * Math.PI, cx = Math.cos(a) * b / 2, sz = Math.sin(a) * b / 2, o = P.length / 3;
      P.push(-cx, 0, -sz, cx, 0, sz, cx, hoch, sz, -cx, hoch, -sz); U.push(0, 0, 1, 0, 1, 1, 0, 1); N.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; };
  const wind = m => { m.onBeforeCompile = sh => { sh.uniforms.wTime = waterTime; sh.vertexShader = 'uniform float wTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      vec2 wp = mod((modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xz, 1024.0);
      #else
      vec2 wp = vec2(0.0);
      #endif
      float ww = sin(wTime * 1.7 + wp.x * .31 + wp.y * .23) * .7 + sin(wTime * 3.3 + wp.x * .9 - wp.y * .4) * .3;
      transformed.x += ww * .16 * position.y; transformed.z += ww * .09 * position.y;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifndef FLAT_SHADED\nnormal = normalize( vNormal );\n#endif'); }; return m; };   // Rückseiten wie Vorderseiten beleuchten (sonst schwarze Halme)
  const mat = (map, at) => wind(new THREE.MeshLambertMaterial({ map, alphaTest: at, side: THREE.DoubleSide }));
  const mk = (geo, m, n) => { const ms = new THREE.InstancedMesh(geo, m, n); ms.instanceMatrix.setUsage(THREE.DynamicDrawUsage); ms.setColorAt(0, new THREE.Color(1, 1, 1)); ms.count = 0; ms.frustumCulled = false; ms.castShadow = false; ms.receiveShadow = true; scene.add(ms); return ms; };
  WI.gras = mk(busch(3, 1.1, 1), mat(halme, .45), coarse ? 7000 : 18000); WI.blumen = mk(busch(2, .3, 1), mat(blueten, .5), coarse ? 1200 : 3500);
}
function wiFarbe(x, z, im) {                          // Luftbildfarbe (0..255) an einer Stelle; scharfe Ortskacheln werden dafür einmal verkleinert ausgelesen
  if (!im || x < im.x0 || x > im.x1 || z < im.z0 || z > im.z1) im = imgAt(x, z); if (!im) return null; let px = im.px, pw = im.pw;
  if (!px) { let s = WI.smp.get(im); if (!s) { if (!im.el || im.state !== 'ready') return null; const c = document.createElement('canvas'), n = 512; c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true });
      try { g.drawImage(im.el, 0, 0, n, n); s = { px: g.getImageData(0, 0, n, n).data, pw: n }; } catch (e) { s = { px: null, pw: 0 }; } WI.smp.set(im, s); if (WI.smp.size > 6) WI.smp.delete(WI.smp.keys().next().value); }
    px = s.px; pw = s.pw; if (!px) return null; }
  const i = (clamp((z - im.z0) / (im.z1 - im.z0) * pw | 0, 0, pw - 1) * pw + clamp((x - im.x0) / (im.x1 - im.x0) * pw | 0, 0, pw - 1)) * 4; return [px[i], px[i + 1], px[i + 2], im.pr]; }
function wiRausch(x, z) { const f = (a, b) => h2(Math.floor(a), Math.floor(b)), xi = x - Math.floor(x), zi = z - Math.floor(z), u = xi * xi * (3 - 2 * xi), v = zi * zi * (3 - 2 * zi);
  return lerp(lerp(f(x, z), f(x + 1, z), u), lerp(f(x, z + 1), f(x + 1, z + 1), u), v); }
function wiZelle(ci, cj) {                            // Büschel und Blumen einer 8-m-Zelle, fest an die Welt gebunden (kein Flimmern beim Gehen)
  const C = WI.C, r = rng32(ci * 73856093 ^ cj * 19349663), G = [], B = [], st = coarse ? 1.05 : .75, im = imgAt(ci * C + C / 2, cj * C + C / 2),
    dichte = wiDichte(ci * C + C / 2, cj * C + C / 2), kronen = dichte > 60 ? wiKronen(ci * C, cj * C, C) : null,   // im Dorf: Baumkronen im Luftbild sind kein Rasen
    flaechen = wiFlaechen(ci * C, cj * C, C), ort = PLACES.some(p => Math.hypot(ci * C - p.x, cj * C - p.z) < p.r + 250);   // im Ort hat jede Strasse cls 1–4 ein Trottoir
  for (let a = 0; a < C; a += st) for (let b = 0; b < C; b += st) {
    const x = ci * C + a + r() * st, z = cj * C + b + r() * st, f = wiFarbe(x, z + (im && im.hoch ? bodenDz(x, z) : 0), im); if (!f) continue; const [R, Gc, Bc, pr] = f, L = (R + Gc + Bc) / 3;
    const alp = dichte < 12 && Gc < R * .98 && Gc >= R * .86 && Gc >= Bc * 1.14 && L > 60 && L < 185 && H(x, z) > 1300;   // Alpweide: trockenes, gelbbraunes Gras
    if (!alp && !(Gc >= R * (dichte > 150 ? 1.08 : .98) && Gc >= Bc * 1.06 && L > (dichte > 150 ? 74 : 52) && L < 200)) continue;   // grün und weder Wald (sehr dunkel) noch Acker/Strasse; in der Stadt nur heller Rasen (dunkles Grün = Baumkrone)
    if (kronen && kronen.some(k => (x - k[0]) ** 2 + (z - k[1]) ** 2 < k[2])) continue;       // unter einem Baum im Ort (Platz, Hof): Grün im Luftbild ist die Krone
    if (waldDichte(x, z) > .6) continue;                                                      // im dichten Wald Laubstreu (c_zone.js WALD), keine Wiese
    if (dachUnter(x, z)) continue;                                                            // unter einem Dach (c_zone.js DACHB): Belag; Grün im Luftbild ist ein begrüntes Dach
    if (waterLevel(x, z) > -1e8 || fpBelag(x, z)) continue; const nr = nearRoad(x, z, 9, 11); if (nr && nr.d < nr.rd.w / 2 + (nr.rd.dorf ? Math.max(nr.rd.sw[0], nr.rd.sw[1]) + .4 : (ort || dichte > 12) && nr.rd.cls >= 1 && nr.rd.cls <= 4 ? 1.9 : .9)) continue;   // Fahrbahn und (im Ort) Trottoir
    if (flaechen && flaechen.some(f => (x - f[0]) ** 2 + (z - f[1]) ** 2 < f[2] * f[2])) continue;           // nicht in Brunnentrögen und unter Denkmälern
    const y = H(x, z); if (collide(x, z, .35, y + .5)) continue;
    if (alp && r() > .75) continue; const hoch = wiRausch(x / 55, z / 55), alt = y, hh = (alp ? .6 : 1) * (pr >= 3 ? .14 : .2) + .5 * hoch * hoch + r() * .12, sx = 1 + r() * .5, k = .9 + r() * .25;
    const sat = c => clamp((L + (c - L) * 1.3) / 255 * k, 0, 1);                              // etwas satter als das (dunstige) Luftbild
    G.push(x, y - .02, z, r() * TAU, sx, hh, sat(R), sat(Gc), sat(Bc) * .9);
    if (hoch > .45 && r() < (alt > 1300 ? .28 : .14) * hoch) { const q = r(), c = alt > 1400 && q < .12 ? [.25, .38, .95] : q < .42 ? [1, 1, .97] : q < .74 ? [1, .86, .15] : q < .9 ? [.72, .5, .9] : [.93, .45, .62];
      B.push(x + (r() - .5) * .6, y - .02, z + (r() - .5) * .6, r() * TAU, .8 + r() * .5, hh * (.8 + r() * .5) + .08, c[0], c[1], c[2]); } }
  return { G: new Float32Array(G), B: new Float32Array(B), pr: im ? im.pr : -1, reg: wiRegion(ci * C + C / 2, cj * C + C / 2), dv: DACHB.ver || 0 }; }
function wiRegion(x, z) { const R = regions.get(RK(Math.floor(x / REG), Math.floor(z / REG))); return !R ? 'keine' : R.state; }   // 'ready' = Höhen, Strassen, Bäume geladen
function wiDichte(x, z) { for (const R of regions.values()) { if (R.state !== 'ready' || !R.b3 || x < R.x0 || x >= R.x0 + REG || z < R.z0 || z >= R.z0 + REG) continue;      // Gebäude im 400-m-Feld
    if (!R.wiB) { R.wiB = new Map(); for (const C of R.b3.ch) R.wiB.set(Math.floor((C.x - R.x0) / 400) + ',' + Math.floor((C.z - R.z0) / 400), C.n); }
    return R.wiB.get(Math.floor((x - R.x0) / 400) + ',' + Math.floor((z - R.z0) / 400)) || 0; } return 0; }
function wiFlaechen(x0, z0, C) { const out = [];          // Grundflächen der Kleinobjekte (Brunnen, Denkmäler …), die die Zelle berühren
  for (const R of regions.values()) { if (R.state !== 'ready' || !R.objF || x0 + C < R.x0 - 20 || x0 > R.x0 + REG + 20 || z0 + C < R.z0 - 20 || z0 > R.z0 + REG + 20) continue;
    for (const f of R.objF) if (f[0] > x0 - f[2] && f[0] < x0 + C + f[2] && f[1] > z0 - f[2] && f[1] < z0 + C + f[2]) out.push(f); }
  return out.length ? out : null; }
function wiKronen(x0, z0, C) { const out = [];                                       // echte Bäume mit Krone über der Zelle: [x, z, r²]
  for (const R of regions.values()) { if (R.state !== 'ready' || !R.tr || x0 + C < R.x0 - 10 || x0 > R.x0 + REG + 10 || z0 + C < R.z0 - 10 || z0 > R.z0 + REG + 10) continue; const T = R.tr.U;
    for (const Ch of R.tr.ch) { const cx = Ch.x0 + R.x0, cz = Ch.z0 + R.z0; if (x0 + C < cx - 10 || x0 > cx + 410 || z0 + C < cz - 10 || z0 > cz + 410) continue;
      for (let i = 0; i < Ch.n; i++) { const p = Ch.off + i * 3, tx = cx + T[p] / 4, tz = cz + T[p + 1] / 4, rr = (T[p + 2] >> 8 & 63) / 4 * .9;
        if (tx > x0 - rr && tx < x0 + C + rr && tz > z0 - rr && tz < z0 + C + rr) out.push([tx, tz, rr * rr]); } } }
  return out; }
const _wm = new THREE.Matrix4(), _wq = new THREE.Quaternion(), _wv = new THREE.Vector3(), _ws = new THREE.Vector3(), _wc = new THREE.Color(), _wy = new THREE.Vector3(0, 1, 0);
function wiFuellen(ms, liste, feld, ox, oz, px, pz, R) { let n = 0; const cap = ms.instanceMatrix.count;
  for (const Z of liste) { const A = Z[feld]; for (let i = 0; i < A.length && n < cap; i += 9) { const d = Math.hypot(A[i] - px, A[i + 2] - pz); if (d > R) continue; const s = 1 - sstep(R * .72, R, d);
      _wq.setFromAxisAngle(_wy, A[i + 3]); _ws.set(A[i + 4] * (.4 + .6 * s), A[i + 5] * s, A[i + 4] * (.4 + .6 * s)); _wv.set(A[i] - ox, A[i + 1], A[i + 2] - oz); _wm.compose(_wv, _wq, _ws); ms.setMatrixAt(n, _wm);
      _wc.setRGB(A[i + 6], A[i + 7], A[i + 8], THREE.SRGBColorSpace); ms.setColorAt(n, _wc); n++; } }
  ms.count = n; ms.position.set(ox, 0, oz); ms.instanceMatrix.needsUpdate = true; if (ms.instanceColor) ms.instanceColor.needsUpdate = true; }
function updWiese(px, pz, py, fz) {
  if (!WI.gras) { try { wiInit(); } catch (e) { WI.aus = true; console.warn('Wiese', e); } } if (WI.aus) return;
  const flug = py - H(px, pz) > 30 || (fz && fz.t.heli), R = fz ? Math.min(WI.R, 26) : WI.R; WI.gras.visible = WI.blumen.visible = !flug; if (flug) return;
  const C = WI.C, i0 = Math.floor((px - R) / C), i1 = Math.floor((px + R) / C), j0 = Math.floor((pz - R) / C), j1 = Math.floor((pz + R) / C), t0 = performance.now(); let neu = 0, fehlt = 0;
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i + ',' + j; if (WI.zellen.has(k)) continue; if (Math.hypot(clamp(px, i * C, i * C + C) - px, clamp(pz, j * C, j * C + C) - pz) > R) continue;
    if (busy || performance.now() - t0 > (coarse ? 3 : 5)) { fehlt++; continue; } const rz = wiRegion(i * C + C / 2, j * C + C / 2);
    if (rz !== 'ready' && rz !== 'keine') { fehlt++; continue; }                     // Region lädt noch: Höhen und Strassen fehlen, später bauen
    WI.zellen.set(k, wiZelle(i, j)); neu++; }
  const jetzt = performance.now();
  if (jetzt - (WI.pt || 0) > 1500) { WI.pt = jetzt; const bild = new Map();      // schärferes Luftbild inzwischen geladen? Dann die Zellen neu bauen (auch wenn man still steht)
    for (const [im] of WI.smp) if (im.state !== 'ready' || !im.el) WI.smp.delete(im);   // Auszüge freigegebener Luftbilder nicht festhalten
    for (const [k, Z] of WI.zellen) { const [i, j] = k.split(',').map(Number);
      if (Z.reg !== 'ready' && wiRegion(i * C + C / 2, j * C + C / 2) === 'ready') { WI.zellen.delete(k); WI.cx = 1e9; continue; }   // inzwischen ist die Region da: genauer neu bauen
      if (Z.dv !== (DACHB.ver || 0)) { WI.zellen.delete(k); WI.cx = 1e9; continue; }   // Dachkarte hat neue Dächer: kein Gras darunter
      if (Z.pr >= 4) continue; const q = Math.floor(i * C / 800) + ',' + Math.floor(j * C / 800);
      if (!bild.has(q)) bild.set(q, imgAt(i * C + C / 2, j * C + C / 2)); const b = bild.get(q); if (b && b.pr > Z.pr) { WI.zellen.delete(k); WI.cx = 1e9; } } }
  if ((neu || Math.hypot(px - WI.cx, pz - WI.cz) > (fz ? 7 : 3)) && jetzt - (WI.ft || 0) > 120) { WI.cx = px; WI.cz = pz; WI.ft = jetzt; const L = [];
    for (const [k, Z] of WI.zellen) { const [i, j] = k.split(',').map(Number); if (Math.hypot(clamp(px, i * C, i * C + C) - px, clamp(pz, j * C, j * C + C) - pz) > R + 24) { WI.zellen.delete(k); continue; }
      L.push(Z); }
    const ox = Math.round(px / 64) * 64, oz = Math.round(pz / 64) * 64; wiFuellen(WI.gras, L, 'G', ox, oz, px, pz, R); wiFuellen(WI.blumen, L, 'B', ox, oz, px, pz, R); }
  if (fehlt) WI.cx = 1e9;                              // noch nicht alle Zellen gebaut: nächstes Bild weiter
}
function wiesenNeu() { WI.zellen.clear(); WI.smp.clear(); WI.cx = 1e9; }       // nach Teleport oder neu geladenen Luftbildern
