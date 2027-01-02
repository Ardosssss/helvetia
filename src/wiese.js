/* ============================================================ Wiesen: Gras und Wiesenblumen im Nahbereich des Spielers, ganze Schweiz.
   Wo das Luftbild Wiese zeigt (grün, nicht zu dunkel = kein Wald, nicht bräunlich = kein Acker), nicht auf Strassen, an Mauern oder im Wasser,
   wachsen Grasbüschel aus drei gekreuzten Halmflächen, gefärbt nach dem Luftbild an genau dieser Stelle; Höhe wechselt fleckenweise
   (gemähte und hohe Wiesen); am Hang folgt der Fuss der Büschel dem Boden, an Felswänden wächst nichts. Dazwischen Margeriten, Hahnenfuss, Klee, Salbei und in den Alpen Enzian. Alles bewegt sich leicht im Wind. */
const WI = { R: coarse ? 24 : 38, C: 8, zellen: new Map(), cx: 1e9, cz: 1e9, gras: null, blumen: null, q: [], aus: false, smp: new Map(), hell: [1.8, 1.38, 2.1] };
function wiTextur(zeichne, w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); zeichne(g, w, h);
  const P = g.getImageData(0, 0, w, h).data, D = new Uint8Array(w * h * 4), m = [0, 0, 0]; let s = 0; for (let i = 0; i < P.length; i += 4) { const a = P[i + 3]; s += a; m[0] += P[i] * a; m[1] += P[i + 1] * a; m[2] += P[i + 2] * a; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, o = ((h - 1 - y) * w + x) * 4, voll = P[i + 3] > 40; for (let k = 0; k < 3; k++) D[o + k] = voll ? P[i + k] : m[k] / s; D[o + 3] = P[i + 3]; }   // durchsichtige Punkte in der mittleren Farbe statt Schwarz (sonst wird das Gras in der Ferne dunkel)
  const t = new THREE.DataTexture(D, w, h); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }
function wiInit() {
  const halme = wiTextur((g, w, h) => { const r = rng32(4711), halm = (x, hh, b, k, l, gelb) => {      // Halm: unten breiter und dunkler (Schatten im Büschel), oben spitz; 512 Pixel auf 1,1 m, ein Halm ist 4 bis 7 mm breit
      const c = f => `rgb(${l * (gelb ? 1.02 : .84) * f | 0},${l * f | 0},${l * (gelb ? .66 : .70) * f | 0})`, gr = g.createLinearGradient(0, h, 0, h - hh); gr.addColorStop(0, c(.74)); gr.addColorStop(.4, c(.92)); gr.addColorStop(1, c(1.06)); g.fillStyle = gr;
      g.beginPath(); g.moveTo(x - b, h); g.quadraticCurveTo(x + k * .25 - b * .7, h - hh * .55, x + k, h - hh); g.quadraticCurveTo(x + k * .25 + b * .7, h - hh * .55, x + b, h); g.closePath(); g.fill(); };
    for (let i = 0; i < 150; i++) halm(6 + r() * (w - 12), h * (.2 + r() * .36), 1.2 + r() * .9, (r() - .5) * 34, 150 + r() * 60, r() < .12);          // dichter Unterwuchs
    for (let i = 0; i < 90; i++) halm(8 + r() * (w - 16), h * (.45 + r() * .5), 1.2 + r() * .9, (r() - .5) * 60, 185 + r() * 65, r() < .15);            // lange Halme
    for (let i = 0; i < 9; i++) { const x = 20 + r() * (w - 40), y = h * (.03 + r() * .16), k = (r() - .5) * 20; g.strokeStyle = 'rgb(196,186,128)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x, h * .5, x + k, y + 8); g.stroke();
      g.fillStyle = 'rgb(206,192,138)'; g.beginPath(); g.ellipse(x + k, y + 12, 2.6, 13, k * .012, 0, TAU); g.fill(); } }, 512, 256);                                           // Rispen
  const kurz = wiTextur((g, w, h) => { const r = rng32(5150); g.lineCap = 'round'; for (let i = 0; i < 520; i++) { const x = 4 + r() * (w - 8), hh = h * (i < 300 ? .3 + r() * .35 : .5 + r() * .48), k = (r() - .5) * 12, l = 160 + r() * 80, gelb = r() < .07;      // gemähter Rasen: kurze dichte Halme, 512 Pixel auf 1,1 m, 128 Pixel auf 6 bis 9 cm
      const gr = g.createLinearGradient(0, h, 0, h - hh), c = f => `rgb(${l * (gelb ? 1.02 : .84) * f | 0},${l * f | 0},${l * (gelb ? .68 : .68) * f | 0})`; gr.addColorStop(0, c(.66)); gr.addColorStop(.6, c(.95)); gr.addColorStop(1, c(1.08)); g.strokeStyle = gr; g.lineWidth = 1.5 + r() * .9; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + k * .2, h - hh * .6, x + k, h - hh); g.stroke(); } }, 512, 128);
  const blueten = wiTextur((g, w, h) => { const r = rng32(815); for (let i = 0; i < 6; i++) { const x = 14 + r() * (w - 28), y = h * (.12 + r() * .45), s = 3.8 + r() * 3;
      g.strokeStyle = '#6f8a4e'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, h); g.lineTo(x + (r() - .5) * 6, y); g.stroke();
      g.fillStyle = '#ffffff'; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; g.beginPath(); g.arc(x + Math.cos(a) * s * .7, y + Math.sin(a) * s * .7, s * .42, 0, TAU); g.fill(); }
      g.fillStyle = '#f2e7b0'; g.beginPath(); g.arc(x, y, s * .45, 0, TAU); g.fill(); } }, 128, 128);
  const busch = (n, b, hoch) => { const P = [], U = [], N = [], I = []; for (let k = 0; k < n; k++) { const a = k / n * Math.PI, cx = Math.cos(a) * b / 2, sz = Math.sin(a) * b / 2, o = P.length / 3;
      P.push(-cx, 0, -sz, cx, 0, sz, cx, hoch, sz, -cx, hoch, -sz); U.push(0, 0, 1, 0, 1, 1, 0, 1); N.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; };
  const horst = (n, b, neig = 1) => { const P = [], U = [], N = [], I = [], r = rng32(909); for (let k = 0; k < n; k++) {      // Büschel: kleine Halmflächen, über rund 1 m gestreut, jede anders gedreht und leicht nach aussen geneigt, jede mit einem anderen Ausschnitt der Textur
      const a = k * 2.4 + r() * .8, d = Math.sqrt((k + .3) / n) * (coarse ? .66 : .54), x = Math.cos(a) * d, z = Math.sin(a) * d, w = r() * Math.PI, cx = Math.cos(w) * b / 2, cz = Math.sin(w) * b / 2, nx = (x * .35 + (r() - .5) * .16) * neig, nz = (z * .35 + (r() - .5) * .16) * neig, u = r() * (1 - b / 1.1), v = u + b / 1.1, h = .78 + r() * .3, o = P.length / 3;
      P.push(x - cx, 0, z - cz, x + cx, 0, z + cz, x + cx + nx, h, z + cz + nz, x - cx + nx, h, z - cz + nz); U.push(u, 0, v, 0, v, 1, u, 1); N.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; };
  const wind = m => { m.onBeforeCompile = sh => { sh.uniforms.wTime = waterTime; sh.vertexShader = 'uniform float wTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      vec2 wp = mod((modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xz, 1024.0);
      #else
      vec2 wp = vec2(0.0);
      #endif
      float ww = sin(wTime * 1.7 + wp.x * .31 + wp.y * .23) * .7 + sin(wTime * 3.3 + wp.x * .9 - wp.y * .4) * .3;
      transformed.x += ww * .16 * position.y; transformed.z += ww * .09 * position.y;`)
      .replace('#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>
      #ifdef USE_INSTANCING
      { vec3 q0 = instanceMatrix[0].xyz, q2 = instanceMatrix[2].xyz; float s2 = dot(q0.xz, q0.xz);       // Neigung des Bodens steckt in der Scherung der Matrix: beleuchtet wie der Boden darunter
        transformedNormal = normalMatrix * normalize(vec3(-(q0.y * q0.x + q2.y * q2.x) / s2, 1.0, -(q0.y * q0.z + q2.y * q2.z) / s2)); }
      #endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', `
#ifdef USE_MAP
      { vec2 dx = dFdx(vMapUv) * vec2(textureSize(map, 0)), dy = dFdy(vMapUv) * vec2(textureSize(map, 0)); diffuseColor.a *= 1.0 + .22 * max(0.0, .5 * log2(max(dot(dx, dx), dot(dy, dy)))); }   // feine Halme bleiben in der Ferne erhalten (Deckung je Verkleinerungsstufe angehoben)
#endif
#include <alphatest_fragment>`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifndef FLAT_SHADED\nnormal = normalize( vNormal );\n#endif'); }; return m; };   // Rückseiten wie Vorderseiten beleuchten (sonst schwarze Halme)
  WI.wind = wind; const mat = (map, at) => wind(new THREE.MeshLambertMaterial({ map, alphaTest: at, side: THREE.DoubleSide }));
  const mk = (geo, m, n) => { const ms = new THREE.InstancedMesh(geo, m, n); ms.instanceMatrix.setUsage(THREE.DynamicDrawUsage); ms.setColorAt(0, new THREE.Color(1, 1, 1)); ms.count = 0; ms.frustumCulled = false; ms.castShadow = false; ms.receiveShadow = true; scene.add(ms); return ms; };
  WI.gras = mk(horst(12, coarse ? .36 : .34), mat(halme, .4), coarse ? 7000 : 18000); WI.blumen = mk(busch(2, .3, 1), mat(blueten, .5), coarse ? 1200 : 3500); WI.rasen = mk(horst(coarse ? 40 : 72, coarse ? .12 : .085, .16), mat(kurz, .4), coarse ? 900 : 2600);
}
function wiFarbe(x, z, im) {                          // Luftbildfarbe (0..255) an einer Stelle; scharfe Ortskacheln werden dafür einmal verkleinert ausgelesen
  if (!im || x < im.x0 || x > im.x1 || z < im.z0 || z > im.z1) im = imgAt(x, z); if (!im) return null; let px = im.px, pw = im.pw;
  if (!px) { let s = WI.smp.get(im); if (!s) { if (!im.el || im.state !== 'ready') return null; const c = document.createElement('canvas'), n = 512; c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true });
      try { g.drawImage(im.el, 0, 0, n, n); s = { px: g.getImageData(0, 0, n, n).data, pw: n }; } catch (e) { s = { px: null, pw: 0 }; } WI.smp.set(im, s); if (WI.smp.size > 6) WI.smp.delete(WI.smp.keys().next().value); }
    px = s.px; pw = s.pw; if (!px) return null; }
  const i = (clamp((z - im.z0) / (im.z1 - im.z0) * pw | 0, 0, pw - 1) * pw + clamp((x - im.x0) / (im.x1 - im.x0) * pw | 0, 0, pw - 1)) * 4; return [px[i], px[i + 1], px[i + 2], im.pr, im.fokus && im.ovl]; }
/* Im Ort ohne scharfes Luftbild ordnet der Bodenshader (withDetail in a_core.js) jede Stelle klar Rasen oder Belag zu und färbt Rasen im Sommerton. Dieselbe Zuordnung hier, damit Halme, Sträucher und Hecken dort wachsen
   und dieselbe Farbe haben. Ergebnis: Farbe 0..255 wie wiFarbe; ausserhalb der Orte und auf scharfen Bildern unverändert. */
function wiOrt(f, x, z, im) { if (!f || f[3] > 2 || !im || (im.x1 - im.x0) / 8192 < .7) return f; const N = SIEDL.N, i = (x - SIEDL.x0) / SIEDL.Z | 0, j = (z - SIEDL.z0) / SIEDL.Z | 0; if (i < 0 || j < 0 || i >= N || j >= N) return f; const ow = sstep(.02, .42, SIEDL.px[(j * N + i) * 2] / 255) * .82; if (ow < .2) return f;
  const c = [wiLin(f[0] / 255), wiLin(f[1] / 255), wiLin(f[2] / 255)], m = Math.max(c[0], c[1], c[2], 1e-3), g = (c[1] - Math.max(c[0], c[2])) / m, e = (m - c[2]) / m, l = .2126 * c[0] + .7152 * c[1] + .0722 * c[2], ra = sstep(-.006, .016, g), er = (1 - ra) * sstep(.20, .28, e) * (1 - sstep(.20, .32, l)); if (ra + er < .5) return f;
  const k = clamp(l, .05, .17), q = [.84, 1.14, .44].map((w, n) => Math.round(255 * Math.pow(c[n] + (k * w - c[n]) * ow, 1 / 2.2))); return [q[0], q[1], q[2], f[3], f[4], true]; }
const wiLin = c => c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
/* Farbe des Bodens an einer Stelle, wie sie der Bodenshader zeichnet (withDetail in a_core.js, Kurve für offenes Gelände; im Ort dunkles Grün auf rund 0,10): Luftbild 0..255 -> linear. Sonst stand dunkles Gras auf hellem Boden.
   WI.hell gleicht die mittlere Helligkeit und zur Hälfte den Farbton der gezeichneten Halme aus. */
function wiBoden(R, G, B, dichte, scharf) { let c = [wiLin(R / 255), wiLin(G / 255), wiLin(B / 255)]; const L = .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; 
  const ort = v => { const z = .05 * (1 - sstep(0, .15, L)) * clamp((dichte - 20) / 80, 0, 1), k = Math.min(1.2 * z / (L + z), .8); return z > .001 ? v.map(q => { const b = q * (L + z) / Math.max(L, 1e-3); return b + (L + z - b) * k; }) : v; };      // im Ort Halbschatten angehoben, wie im Bodenshader
  if (L >= .16 || scharf) return ort(c);                 // scharf: Fokus- und Gemeindebilder zeichnet der Shader ohne diese Kurve
  if (dichte > 60) { const h = 1 - sstep(.035, .06, L), f = clamp(.10 / Math.max(L, 1e-3), 1, 4); return c.map(v => v * (1 + (f - 1) * h * .8)); }
  const t = sstep(.02, .14, L), n = L + .062 * (1 - sstep(0, .16, L)); return [.92, 1.06, .66].map((w, i) => (w + (c[i] / Math.max(L, 1e-3) - w) * t) * n); }
function wiRausch(x, z) { const f = (a, b) => h2(Math.floor(a), Math.floor(b)), xi = x - Math.floor(x), zi = z - Math.floor(z), u = xi * xi * (3 - 2 * xi), v = zi * zi * (3 - 2 * zi);
  return lerp(lerp(f(x, z), f(x + 1, z), u), lerp(f(x, z + 1), f(x + 1, z + 1), u), v); }
function wiZelle(ci, cj) {                            // Büschel und Blumen einer 8-m-Zelle, fest an die Welt gebunden (kein Flimmern beim Gehen)
  const C = WI.C, r = rng32(ci * 73856093 ^ cj * 19349663), G = [], B = [], K = [], st = coarse ? 1.05 : .75, im = imgAt(ci * C + C / 2, cj * C + C / 2),
    dichte = wiDichte(ci * C + C / 2, cj * C + C / 2), acker = akFelder(ci * C, cj * C, ci * C + C, cj * C + C) || [], kronen = dichte > 60 ? wiKronen(ci * C, cj * C, C) : null,   // im Dorf: Baumkronen im Luftbild sind kein Rasen
    flaechen = wiFlaechen(ci * C, cj * C, C), ort = PLACES.some(p => Math.hypot(ci * C - p.x, cj * C - p.z) < p.r + 250);   // im Ort hat jede Strasse cls 1–4 ein Trottoir
  for (let a = 0; a < C; a += st) for (let b = 0; b < C; b += st) {
    const x = ci * C + a + r() * st, z = cj * C + b + r() * st; let f = null; const nr = nearRoad(x, z, 9, 11), rq = nr && nr.rd.cls <= 5 ? nr.d - nr.rd.w / 2 : 9; if (rq < 0) continue;
    if (rq < STR_RAND && nr.d > .1) { const ux = (x - nr.x) / nr.d, uz = (z - nr.z) / nr.d, gg = f => f && !f[4] ? 1 - Math.max(f[0], f[2]) / f[1] : -1, k = 1 - rq / STR_RAND, a = wiFarbe(x + ux * 3 * k, z + uz * 3 * k, im), b = wiFarbe(x + ux * 5.3 * k, z + uz * 5.3 * k, im); f = gg(b) > gg(a) + .03 ? b : a; if (gg(f) < .02) f = null; }   // verwaschener Strassenrand im Luftbild: Farbe vom Gras dahinter (strRand in src/wege.js)
    f = f || wiFarbe(x, z + (im && im.hoch ? bodenDz(x, z) : 0), im); if (!f) continue; f = wiOrt(f, x, z, im); const [R, Gc, Bc, pr] = f, L = (R + Gc + Bc) / 3;
    const alp = dichte < 12 && Gc < R * .98 && Gc >= R * .86 && Gc >= Bc * 1.14 && L > 60 && L < 185 && H(x, z) > 1300;   // Alpweide: trockenes, gelbbraunes Gras
    if (!alp && !f[5] && !(Gc >= R * (dichte > 150 ? 1.08 : .98) && Gc >= Bc * 1.06 && L > (dichte > 150 ? 74 : 52) && L < 200)) continue;   // grün und weder Wald (sehr dunkel) noch Acker/Strasse; in der Stadt nur heller Rasen (dunkles Grün = Baumkrone)
    const feld = acker.length ? acker.find(q => akIn(q, x, z)) : null; if (feld && feld.k !== 4 && feld.k < 10 && !(feld.k === 8 && r() < .5)) continue;   // Acker: dort wächst die Kultur (src/acker.js)
    if (kronen && kronen.some(k => (x - k[0]) ** 2 + (z - k[1]) ** 2 < k[2])) continue;       // unter einem Baum im Ort (Platz, Hof): Grün im Luftbild ist die Krone
    if (waldDichte(x, z) > .6) continue;                                                      // im dichten Wald Laubstreu (c_zone.js WALD), keine Wiese
    if (dachUnter(x, z) || fzgIn(x, z)) continue;                                                            // unter einem Dach (c_zone.js DACHB): Belag; Grün im Luftbild ist ein begrüntes Dach
    if (waterLevel(x, z) > -1e8 || fpBelag(x, z) || wegKahl(x, z) || pkKahl(x, z) || trpBei(x, z, true)) continue; if (nr && nr.d < nr.rd.w / 2 + (nr.rd.dorf ? Math.max(nr.rd.sw[0], nr.rd.sw[1]) + .4 : (ort || dichte > 12) && nr.rd.cls >= 1 && nr.rd.cls <= 4 ? 1.9 : .9)) continue;   // Fahrbahn und (im Ort) Trottoir
    if (nr && eckeBei(x, z, (ort || dichte > 12) && nr.rd.cls <= 4 ? 2 : .4)) continue;                       // ausgerundete Kreuzungsecke (src/ecken.js)
    if (flaechen && flaechen.some(f => (x - f[0]) ** 2 + (z - f[1]) ** 2 < f[2] * f[2])) continue;           // nicht in Brunnentrögen und unter Denkmälern
    const y = H(x, z); if (collide(x, z, .35, y + .5)) continue; const gx = (H(x + .6, z) - y) / .6, gz = (H(x, z + .6) - y) / .6, steil = Math.hypot(gx, gz);
    if (steil > 1.1 && r() < (steil - 1.1) / .6) continue;                                      // ab 48° immer spärlicher, ab 60° Fels
    if (alp && r() > .75) continue; const hoch = wiRausch(x / 55, z / 55), alt = y, rasen = !feld && !alp && dichte > 3 && (dichte > 150 || hausNah(x, z) < (dichte > 60 ? 26 : dichte > 12 ? 18 : 9) + (wiRausch(x / 7 + 40, z / 7) - .5) * 5), rand = !rasen && nr && nr.rd.cls <= 4 && nr.d < nr.rd.w / 2 + 1.9,   // gemäht: Rasen um die Häuser und in der Stadt, Streifen entlang der Strassen
      hh = rasen ? .055 + .03 * wiRausch(x / 4, z / 4 + 9) + r() * .02 : ((alp ? .6 : 1) * (pr >= 3 ? .14 : .2) + .5 * hoch * hoch + r() * .12) * (rand ? .45 : 1), sx = (1 + r() * .5) * (steil > .7 ? .75 : 1), k = .9 + r() * .25;
    const F = wiBoden(R, Gc, Bc, dichte, f[4]); F[2] = Math.min(F[2], F[1] * .72); if (!alp) F[0] = Math.min(F[0], F[1] * .95); const lu = .2126 * F[0] + .7152 * F[1] + .0722 * F[2], ton = rasen ? .84 : 1, sat = (c, h) => Math.max(0, lu + (c - lu) * 1.12) * k * h * ton;   // Halme sind nie bläulich (im Schatten aufgenommener Rasen); etwas satter als das (dunstige) Luftbild
    (rasen ? K : G).push(x, y - (rasen ? .008 : .02), z, r() * TAU, sx, hh, sat(F[0], WI.hell[0]), sat(F[1], WI.hell[1]), sat(F[2], WI.hell[2]), gx, gz);
    if (rasen) { if (hoch > .3 && r() < .10) B.push(x, y - .01, z, r() * TAU, .7 + r() * .5, hh + .035, .9, .9, .85, gx, gz); continue; }   // Gänseblümchen
    if (!feld && !rand && hoch > .45 && r() < (alt > 1300 ? .28 : .14) * hoch) { const q = r(), c = alt > 1400 && q < .12 ? [.25, .38, .95] : q < .42 ? [1, 1, .97] : q < .74 ? [1, .86, .15] : q < .9 ? [.72, .5, .9] : [.93, .45, .62];
      B.push(x + (r() - .5) * .6, y - .02, z + (r() - .5) * .6, r() * TAU, .8 + r() * .5, hh * (.8 + r() * .5) + .08, wiLin(c[0]), wiLin(c[1]), wiLin(c[2]), gx, gz); } }
  return { K: new Float32Array(K), G: new Float32Array(G), B: new Float32Array(B), pr: im ? im.pr : -1, reg: wiRegion(ci * C + C / 2, cj * C + C / 2), dv: DACHB.ver || 0 }; }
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
  for (const Z of liste) { const A = Z[feld]; for (let i = 0; i < A.length && n < cap; i += 11) { const d = Math.hypot(A[i] - px, A[i + 2] - pz); if (d > R) continue; const s = 1 - sstep(R * .72, R, d);
      _wq.setFromAxisAngle(_wy, A[i + 3]); _ws.set(A[i + 4] * (.4 + .6 * s), A[i + 5] * s, A[i + 4] * (.4 + .6 * s)); _wv.set(A[i] - ox, A[i + 1], A[i + 2] - oz); _wm.compose(_wv, _wq, _ws); const e = _wm.elements, gx = A[i + 9], gz = A[i + 10]; e[1] = e[0] * gx + e[2] * gz; e[9] = e[8] * gx + e[10] * gz; ms.setMatrixAt(n, _wm);   // Fuss folgt der Hangneigung
      _wc.setRGB(A[i + 6], A[i + 7], A[i + 8]); ms.setColorAt(n, _wc); n++; } }
  ms.count = n; ms.position.set(ox, 0, oz); ms.instanceMatrix.needsUpdate = true; if (ms.instanceColor) ms.instanceColor.needsUpdate = true; }
function updWiese(px, pz, py, fz) {
  if (!WI.gras) { try { wiInit(); } catch (e) { WI.aus = true; console.warn('Wiese', e); } } if (WI.aus) return;
  const flug = py - H(px, pz) > 30 || (fz && fz.t.heli), R = fz ? Math.min(WI.R, 26) : WI.R; WI.gras.visible = WI.blumen.visible = WI.rasen.visible = !flug; if (flug) return;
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
    const ox = Math.round(px / 64) * 64, oz = Math.round(pz / 64) * 64; wiFuellen(WI.gras, L, 'G', ox, oz, px, pz, R); wiFuellen(WI.rasen, L, 'K', ox, oz, px, pz, coarse ? 11 : 17); /* kurze Büschel sieht man nur aus der Nähe; weiter weg zeichnet der Boden den Rasen */ wiFuellen(WI.blumen, L, 'B', ox, oz, px, pz, R); }
  if (fehlt) WI.cx = 1e9;                              // noch nicht alle Zellen gebaut: nächstes Bild weiter
}
function wiesenNeu() { ackerNeu(); gartenNeu(); WI.zellen.clear(); WI.smp.clear(); WI.cx = 1e9; }       // nach Teleport oder neu geladenen Luftbildern
