/* ============================================================ Beromünster LU: Fassaden aus Daten (ort/beromuenster.json, pipeline/beromuenster.py)
   Je Gebäude der Gemeinde: Geschosse, Bauzeit und Nutzung (GWR), Schutzstatus (Bauinventar LU), Türen an den GWR-Eingängen, Farben aus Fotos (stil/orte).
   Die Wand ist schlicht verputzt bzw. aus Holz; Fenster, Läden, Türen, Schaufenster, Tore und Sockel sind eigene Flächen aus einem Atlas mit 16 Bauteilen.
   Form und Dach bleiben aus swissBUILDINGS3D. Fehlt die Datei, bleibt alles wie bisher. Herkunft je Merkmal: ort/QUELLEN.md */
let ORT = null, ORT_FERTIG = typeof fetch !== 'function';   // ORT_FERTIG: Datei geladen oder sicher nicht vorhanden
const ortBereit = (typeof fetch === 'function' ? fetch('ort/beromuenster.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => {
  ORT = d && d.v === 1 ? d : null; ORT_FERTIG = true;
  if (!ORT) { if (typeof regions !== 'undefined') for (const R of regions.values()) if (R.b3) for (const C of R.b3.ch) if (C.ms && !C.seg) C.lod = 0; return null; } ORT.idx = new Map(); ORT.typname = {}; for (const [k, v] of Object.entries(ORT.typen)) ORT.typname[v[0]] = k;
  for (const [rk, list] of Object.entries(ORT.haeuser)) { const m = new Map(); for (const h of list) { h.wm = new Map(h[13].map(w => [w[0], w])); m.set(h[0], h); } ORT.idx.set(rk, m); }
  if (typeof regions !== 'undefined') for (const R of regions.values()) if (R.b3) { const mit = ORT.idx.has(R.ix + '_' + R.iz); for (const C of R.b3.ch) if (C.ms && (mit || !C.seg)) C.lod = 0; }   // schon gebaute Kacheln neu bauen (auch ohne Kollision gebaute)
  return ORT; });
// Plan zu einem Gebäude: gleicher Offset in der Regionsdatei und gleiche Lage wie beim Import
function ortHaus(R, p0, U) { const m = ORT.idx.get(R.ix + '_' + R.iz), h = m && m.get(p0); if (!h) return null;
  return U[p0 + 6] + U[p0 + 7] * 65536 - 100000 === h[1] && U[p0 + 8] + U[p0 + 9] * 65536 - 100000 === h[2] ? h : null; }   // Plan nur, wenn das Gebäude in den Regionsdaten noch dasselbe ist
// ---------- Atlas: 8 x 2 Bauteile zu 256 px, darunter dieselben mit leuchtenden Scheiben (Nacht). Alpha 255 = nimmt die Farbe der Fläche an (Läden, Türblatt, Tor, Ladenschild)
const ORT_TEIL = {   // [Zelle, Breite m, Höhe m]
  alt_l: [0, 2.0, 1.62], alt: [1, 1.25, 1.75], zw_l: [2, 2.3, 1.55], zw: [3, 1.32, 1.55], nach: [4, 1.52, 1.68], neu: [5, 1.72, 1.62], gross: [6, 2.22, 1.85], stall: [7, .78, .78],
  tuer_alt: [8, 1.35, 2.55], tuer_neu: [9, 1.3, 2.3], laden: [10, 2.1, 2.25], tor: [11, 3.0, 3.0], garage: [12, 2.6, 2.3], tuer_laden: [13, 1.3, 2.45], keller: [14, .8, .45], giebel: [15, .9, 1.05] };
let _ortMat = null; const _ortWand = [null, null];
function ortAtlas() { if (_ortMat) return _ortMat;
  const Z = 256, mk = () => { const c = document.createElement('canvas'); c.width = Z * 8; c.height = Z * 4; return c; }, cv = mk(), cm = mk(), ce = mk(), cgl = mk(), g = cv.getContext('2d'), m = cm.getContext('2d'), e = ce.getContext('2d'), gl = cgl.getContext('2d');
  e.fillStyle = '#000'; e.fillRect(0, 0, ce.width, ce.height); gl.fillStyle = '#000'; gl.fillRect(0, 0, cgl.width, cgl.height); ORT.uv = {};
  for (const [k, [i, W, Hh]] of Object.entries(ORT_TEIL)) { const s = 240 / Math.max(W, Hh), cx = (i % 8) * Z + (Z - W * s) / 2, cy = Math.floor(i / 8) * Z + (Z - Hh * s) / 2;
    ORT.uv[k] = [cx / cv.width, 1 - (cy + Hh * s) / cv.height, (cx + W * s) / cv.width, 1 - cy / cv.height];
    const X = u => cx + u * s, Y = y => cy + (Hh - y) * s;
    const R = (u0, y0, u1, y1, c, tint) => { g.fillStyle = c; g.fillRect(X(u0), Y(y1), (u1 - u0) * s, (y1 - y0) * s); m.fillStyle = tint ? '#fff' : '#000'; m.fillRect(X(u0), Y(y1), (u1 - u0) * s, (y1 - y0) * s); };
    const L = (u0, y0, u1, y1, w, c) => { g.strokeStyle = c; g.lineWidth = Math.max(1, w * s); g.beginPath(); g.moveTo(X(u0), Y(y0)); g.lineTo(X(u1), Y(y1)); g.stroke(); };
    const glas = (u0, y0, u1, y1, rahmen, fw, sc, sr, lit) => { R(u0, y0, u1, y1, rahmen); const a = u0 + fw, b = u1 - fw, c0 = y0 + fw, c1 = y1 - fw; R(a, c0, b, c1, '#2b353c');
      gl.fillStyle = '#fff'; gl.fillRect(X(a), Y(c1), (b - a) * s, (c1 - c0) * s); gl.fillRect(X(a), Y(c1) + Z * 2, (b - a) * s, (c1 - c0) * s);   // Glasmaske (oben und unten im Atlas)
      const gr = g.createLinearGradient(X(a), Y(c1), X(b), Y(c0)); gr.addColorStop(0, 'rgba(190,214,232,.55)'); gr.addColorStop(.5, 'rgba(190,214,232,.08)'); gr.addColorStop(1, 'rgba(255,255,255,.12)'); g.fillStyle = gr; g.fillRect(X(a), Y(c1), (b - a) * s, (c1 - c0) * s);
      for (let q = 1; q < sc; q++) L(a + (b - a) * q / sc, c0, a + (b - a) * q / sc, c1, q * 2 === sc ? fw * .9 : .025, rahmen); for (let q = 1; q < sr; q++) L(a, c0 + (c1 - c0) * q / sr, b, c0 + (c1 - c0) * q / sr, .025, rahmen);
      if (lit) { e.fillStyle = lit; e.fillRect(X(a), Y(c1) + Z * 2, (b - a) * s, (c1 - c0) * s); } };
    const laden = (u0, y0, u1, y1) => { R(u0, y0, u1, y1, '#e6e6e6', true); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.5; g.strokeRect(X(u0) + 1, Y(y1) + 1, (u1 - u0) * s - 2, (y1 - y0) * s - 2);
      for (let y = y0 + .07; y < y1 - .05; y += .055) L(u0 + .05, y, u1 - .05, y, .014, 'rgba(60,60,60,.45)'); L(u0 + .03, (y0 + y1) / 2, u1 - .03, (y0 + y1) / 2, .03, 'rgba(0,0,0,.3)'); };
    const bank = (u0, u1, y, c) => R(u0, y - .07, u1, y, c || '#b9b6b0');
    if (k === 'alt_l' || k === 'zw_l') { const wb = k === 'alt_l' ? .95 : 1.1, wh = k === 'alt_l' ? 1.45 : 1.4, sb = (W - wb) / 2 - .02, y0 = .1; laden(0, y0, sb, y0 + wh); laden(W - sb, y0, W, y0 + wh); glas(sb + .02, y0, W - sb - .02, y0 + wh, '#f2f0ea', .06, 4, 3, '#ffd9a0'); bank(sb - .02, W - sb + .02, y0); }
    else if (k === 'alt' || k === 'zw') { const fr = .13; R(0, .1, W, Hh, '#c9c5bc'); glas(fr, .1 + fr * .6, W - fr, Hh - fr, '#f2f0ea', .06, 4, 3, '#ffd9a0'); bank(0, W, .1); }
    else if (k === 'nach') { R(0, .1, W, Hh, '#d6d3cc'); glas(.06, .12, W - .06, Hh - .26, '#eeeeea', .055, 2, 1, '#ffe2b8'); R(.06, Hh - .26, W - .06, Hh - .05, '#9a9a96'); R(.1, Hh - .7, W - .1, Hh - .3, '#bdbab4'); for (let y = Hh - .7; y < Hh - .3; y += .05) L(.1, y, W - .1, y, .01, 'rgba(0,0,0,.25)'); bank(0, W, .12, '#8f8f8c'); }
    else if (k === 'neu') { glas(.06, .12, W - .06, Hh - .2, '#4a4f53', .06, 2, 1, '#ffe2b8'); R(.06, Hh - .2, W - .06, Hh - .04, '#55595c'); bank(0, W, .12, '#7d7f80'); }
    else if (k === 'gross') { glas(.05, .1, W - .05, Hh - .05, '#5a5f63', .06, 3, 1, '#fff0d0'); bank(0, W, .1, '#8a8c8d'); }
    else if (k === 'stall') { R(0, 0, W, Hh, '#6e5238'); glas(.08, .08, W - .08, Hh - .08, '#8a6a48', .05, 2, 2, null); }
    else if (k === 'tuer_alt') { R(0, 0, W, Hh, '#b9b4aa'); R(.15, 0, W - .15, 2.15, '#e6e6e6', true); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; for (const [y0, y1] of [[.15, 1.0], [1.15, 2.0]]) for (const [a, b] of [[.25, W / 2 - .06], [W / 2 + .06, W - .25]]) g.strokeRect(X(a), Y(y1), (b - a) * s, (y1 - y0) * s);
      L(W / 2, 0, W / 2, 2.15, .02, 'rgba(0,0,0,.4)'); R(.15, 2.15, W - .15, 2.2, '#9c9890'); glas(.15, 2.2, W - .15, Hh - .12, '#ece9e2', .04, 3, 1, '#ffd49a'); }
    else if (k === 'tuer_neu') { R(0, 0, W, Hh, '#8d9092'); glas(.08, 0, W * .66, Hh - .08, '#5c6164', .05, 1, 1, '#ffe7c0'); R(W * .66, 0, W - .08, Hh - .08, '#e6e6e6', true); R(W * .66 + .05, 1.0, W * .66 + .08, 1.25, '#3a3a3a'); }
    else if (k === 'laden' || k === 'tuer_laden') { R(0, 0, W, Hh, '#6a6e72'); glas(.07, k === 'laden' ? .45 : 0, W - .07, Hh - .3, '#5d6266', .05, k === 'laden' ? 2 : 1, 1, '#ffe6b5'); R(.05, Hh - .28, W - .05, Hh - .04, '#e6e6e6', true);
      if (k === 'laden') { const a = .12, b = W - .12, c0 = .5, c1 = Hh - .35;                   // helles Ladeninneres hinter der Scheibe: Licht, Regale, Waren
        g.fillStyle = 'rgba(236,230,214,.62)'; g.fillRect(X(a), Y(c1), (b - a) * s, (c1 - c0) * s);
        for (let q = 0; q < 3; q++) { const y = c0 + .18 + q * .44; g.fillStyle = 'rgba(110,100,86,.7)'; g.fillRect(X(a + .04), Y(y), (b - a - .08) * s, 2);
          for (let w2 = 0; w2 < 7; w2++) { g.globalAlpha = .6; g.fillStyle = ['#b8503c', '#3f6f9e', '#d9a326', '#5c8a4a', '#8a5a8c', '#c9c2b0', '#e07a3c'][(w2 + q * 3) % 7]; g.fillRect(X(a + .08 + w2 * (b - a - .16) / 7), Y(y + .17), (b - a - .16) / 7 * s * .72, .15 * s); } g.globalAlpha = 1; }
        const gr = g.createLinearGradient(X(a), Y(c1), X(b), Y(c0)); gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(.45, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,.18)'); g.fillStyle = gr; g.fillRect(X(a), Y(c1), (b - a) * s, (c1 - c0) * s); }
      else { g.fillStyle = 'rgba(255,240,210,.18)'; } }
    else if (k === 'tor') { R(0, 0, W, Hh, '#e6e6e6', true); for (let u = .14; u < W; u += .14) L(u, 0, u, Hh, .012, 'rgba(0,0,0,.3)'); L(W / 2, 0, W / 2, Hh, .03, 'rgba(0,0,0,.45)'); L(0, Hh - .05, W, Hh - .05, .08, 'rgba(0,0,0,.35)'); for (const sg of [0, 1]) L(.2 + sg * W / 2, .3, W / 2 - .2 + sg * W / 2, Hh - .4, .05, 'rgba(0,0,0,.22)'); }
    else if (k === 'garage') { R(0, 0, W, Hh, '#9a9c9c'); R(.1, 0, W - .1, Hh - .1, '#e6e6e6', true); for (let y = .45; y < Hh - .1; y += .45) L(.1, y, W - .1, y, .02, 'rgba(0,0,0,.3)'); }
    else if (k === 'keller') { R(0, 0, W, Hh, '#9e9a92'); glas(.06, .06, W - .06, Hh - .06, '#7b7b78', .03, 2, 1, null); }
    else if (k === 'giebel') { glas(.12, .1, W - .12, Hh - .05, '#f2f0ea', .05, 2, 2, '#ffd9a0'); bank(.08, W - .08, .1); } }
  // Maske in den Alphakanal: gezeichnet und eingefärbt 255, gezeichnet fest 128, leer 0 (alphaTest)
  const im = g.getImageData(0, 0, cv.width, Z * 2), mm = m.getImageData(0, 0, cv.width, Z * 2).data, D = im.data; for (let p = 0; p < D.length; p += 4) if (D[p + 3]) D[p + 3] = mm[p] > 127 ? 255 : 128; g.putImageData(im, 0, 0);
  g.putImageData(im, 0, Z * 2);                                                                     // untere Hälfte: gleiche Bauteile, Leuchtbild nur dort
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.premultiplyAlpha = false; const em = new THREE.CanvasTexture(ce); em.colorSpace = THREE.SRGBColorSpace;
  _ortMat = stilMaterial(map, em); _ortMat.alphaTest = .02; ortGlas(_ortMat, new THREE.CanvasTexture(cgl)); return _ortMat; }
// Scheiben spiegeln den Himmel (Farben des aktuellen Himmels): flach betrachtet stark, frontal schwach (Fresnel); unter dem Horizont die Gegenseite, dunkel
function ortGlas(m, mask) { const vor = m.onBeforeCompile;
  m.onBeforeCompile = sh => { vor(sh); sh.fragmentShader = sh.fragmentShader.replace('diffuseColor.a = opacity;', 'diffuseColor.a = sampledDiffuseColor.a < .25 ? 0.0 : opacity;');   // leere Stellen des Bilds weglassen (alphaTest), sonst schwarze Balken über und unter den Läden
    sh.uniforms.glMask = { value: mask }; sh.uniforms.glTop = skyU.top; sh.uniforms.glHor = skyU.hor;
    sh.fragmentShader = 'uniform sampler2D glMask; uniform vec3 glTop, glHor;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `#ifdef USE_MAP
    { float gm = texture2D(glMask, vMapUv).r; if (gm > .01) { vec3 vd = normalize(vViewPosition), rf = reflect(-vd, normal); float up = dot(rf, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
      vec3 refl = up > 0.0 ? mix(glHor, glTop, clamp(up * 1.6, 0.0, 1.0)) : glHor * .32; float fr = .07 + .78 * pow(1.0 - clamp(dot(normal, vd), 0.0, 1.0), 4.0);
      outgoingLight = mix(outgoingLight, refl * .85, gm * fr); } }
    #endif
    #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'stilmask-glas2'; }
// schlichte Wand: Verputz (0) oder Holzschalung (1), Farbe aus den Ecken
function ortWandMat(holz) { const i = holz ? 1 : 0; if (_ortWand[i]) return _ortWand[i];
  const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f0eee8'; g.fillRect(0, 0, w, h); const im = g.getImageData(0, 0, w, h), D = im.data; for (let p = 0, j = 0; p < D.length; p += 4, j++) { const n = (h2(j % w + 3, (j / w | 0) + 77) - .5) * 14 + (h2((j % w >> 4) + 9, (j / w | 0) >> 4) - .5) * 6; D[p] += n; D[p + 1] += n; D[p + 2] += n; } g.putImageData(im, 0, 0);
    if (holz) for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(60,40,20,.35)'; g.fillRect(x, 0, 2, h); g.fillStyle = `rgba(${h2(x, 3) < .5 ? '0,0,0' : '255,240,220'},${(h2(x, 5) * .08).toFixed(3)})`; g.fillRect(x + 2, 0, 14, h); } }, true);
  const mat = new THREE.MeshLambertMaterial({ map: t, vertexColors: true }); mat.onBeforeCompile = sh => putzAlt(sh, '1.0', false, holz ? .6 : 1); mat.customProgramCacheKey = () => 'ortwand1' + i; _ortWand[i] = mat; return mat; }
const _oc = new THREE.Color();
function ortRGB(hx, sd) { _oc.set(hx); return [Math.min(255, _oc.r * sd * 255) | 0, Math.min(255, _oc.g * sd * 255) | 0, Math.min(255, _oc.b * sd * 255) | 0]; }
// Wand w eines geplanten Hauses h: schlichte Wand nach o (pos, nor, uv, col, idx), Bauteile nach t (Atlas). base = Erdgeschossboden (m ü. M.)
// w = [Kante, Rolle (1 Brandmauer, 4 Laden, 8 Eingang, 16 Stufenwand ohne Sockel), Achsen (Anzahl oder Lagen in m), Rand, Geschosse, Geschosshöhe, Türen]
function ortWand(h, w, o, t, ax, az, qx, qz, ya, yb, bot, base, col, seed) {
  if (!ORT.uv) ortAtlas(); const len = Math.hypot(qx - ax, qz - az); if (len < .05) return; const ux = (qx - ax) / len, uz = (qz - az) / len, flip = !!(w && w[1] & 2), sg = flip ? -1 : 1, nx = -uz * sg, nz = ux * sg, n1 = nx * 127 | 0, n3 = nz * 127 | 0;
  const P = (s, d) => [ax + ux * s + nx * d, az + uz * s + nz * d];
  const quad = (O, A, B, C, D, uvs, c) => { const kk = O.pos.length / 3; O.pos.push(...A, ...B, ...C, ...D); for (let i = 0; i < 4; i++) { O.nor.push(n1, 0, n3); O.col.push(c[0], c[1], c[2]); } O.uv.push(...uvs); if (flip) O.idx.push(kk, kk + 2, kk + 1, kk, kk + 3, kk + 2); else O.idx.push(kk, kk + 1, kk + 2, kk, kk + 2, kk + 3); };
  quad(o, [ax, bot, az], [qx, bot, qz], [qx, yb, qz], [ax, ya, az], [0, bot / 3, len / 3, bot / 3, len / 3, yb / 3, 0, ya / 3], col.w);
  if (col.ao && col.bod && !(w && w[1] & 17) && len > .5) { const O = col.ao, k = O.pos.length / 3, d = .85, [x0, z0] = P(0, 0), [x1, z1] = P(len, 0), [x2, z2] = P(len, d), [x3, z3] = P(0, d), y0 = col.bod(x0, z0), y1 = col.bod(x1, z1), y2 = col.bod(x2, z2), y3 = col.bod(x3, z3);   // Wandfuss: Umgebungsverdeckung auf dem Boden
    O.pos.push(x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3); O.uv.push(0, 0, 0, 1, 1, 1, 1, 0); for (let i = 0; i < 4; i++) O.nor.push(0, 127, 0); O.idx.push(k, k + 2, k + 1, k, k + 3, k + 2); }
  if (!w || w[1] & 1 || w.length < 3) return;                                                       // Brandmauer oder ohne Plan: keine Öffnungen
  const typ = ORT.typname[h[4]], T = ORT.typen[typ], brust = T[4], nU = w[4], fh = w[5], nA = w[2], rand = w[3], tueren = w[6] || [], scheune = typ === 'scheune';
  // Sockel (bzw. farbiges Erdgeschoss aus Fotos) als Streifen knapp vor der Wand
  const sockelH = col.gf ? Math.min(fh, 4) - .05 : h[8];
  if (sockelH > .05 && !(w[1] & 16)) { const [x0, z0] = P(0, .012), [x1, z1] = P(len, .012), y1 = Math.min(base + sockelH, Math.min(ya, yb) - .1); if (y1 > bot) quad(o, [x0, bot, z0], [x1, bot, z1], [x1, y1, z1], [x0, y1, z0], [0, bot / 3, len / 3, bot / 3, len / 3, y1 / 3, 0, y1 / 3], col.gf || col.s); }
  const teil = (name, s, y0, d, c, lit) => { const [, W, Hh] = ORT_TEIL[name], uv = ORT.uv[name], v0 = lit ? uv[1] - .5 : uv[1], v1 = lit ? uv[3] - .5 : uv[3], [x0, z0] = P(s - W / 2, d), [x1, z1] = P(s + W / 2, d), y = base + y0;
    quad(t, [x0, y, z0], [x1, y, z1], [x1, y + Hh, z1], [x0, y + Hh, z0], [uv[0], v0, uv[2], v0, uv[2], v1, uv[0], v1], c); };
  const axes = Array.isArray(nA) ? nA : []; if (typeof nA === 'number' && nA > 0) { const span = len - 2 * rand; for (let i = 0; i < nA; i++) axes.push(nA === 1 ? len / 2 : rand + span * i / (nA - 1)); }   // Achsen: Anzahl (gleichmässig) oder Lagen auf diesem Stück einer Wandflucht
  const name = scheune ? 'stall' : typ === 'alt' ? (h[5] ? 'alt_l' : 'alt') : typ === 'zwischen' ? (h[5] ? 'zw_l' : 'zw') : typ === 'nachkrieg' ? 'nach' : typ === 'neu' ? 'neu' : 'gross', TW_ = ORT_TEIL[name][1], TH_ = ORT_TEIL[name][2];
  const frei = (s, b) => tueren.every(u => Math.abs(u - s) > b), oben = Math.min(ya, yb), offen = Array.isArray(nA) ? rand : 0, lo = offen & 1 ? -9 : .08, hi = offen & 2 ? -9 : .08;   // Stück einer Wandflucht: Rand = offene Enden (1 Anfang, 2 Ende)
  for (let r = 0; r < nU; r++) { const y0 = scheune ? 1.6 : r * fh + brust - .1; if (base + y0 + TH_ > oben - .25) break;
    for (let i = 0; i < axes.length; i++) { const s = axes[i]; if (s - TW_ / 2 < lo || s + TW_ / 2 > len - hi) continue; const lit = h2(seed + i * 7, r * 13) < .22;
      if (r === 0 && w[1] & 4 && (tueren.length ? tueren.some(u => Math.abs(u - s) < 4.6) : Math.abs(s - len / 2) < 3.4)) { if (frei(s, 1.75) && s - 1.05 > .08 && s + 1.05 < len - .08) teil('laden', s, 0, .03, col.l, lit); continue; }   // Laden im Erdgeschoss: nur die Achsen beim Eingang
      if (r === 0 && !frei(s, TW_ / 2 + .75)) continue;                                                 // Platz für die Tür
      teil(name, s, y0, .03, col.sh, lit); } }
  // Dachgeschoss: GWR zählt mehr Geschosse, als unter der Traufe Platz haben -> Fenster im Giebelfeld, wo die Wand hoch genug ist (Lage genähert: gleiche Achsen)
  const nD = !scheune && !(w[1] & 16) && h[12] & 4 && h[7] > nU && Math.abs(ya - yb) > 1 ? Math.min(2, h[7] - nU) : 0, gn = typ === 'alt' || typ === 'zwischen' ? 'giebel' : name, [, GW, GH] = ORT_TEIL[gn], oben_s = s => ya + (yb - ya) * s / len;
  for (let r = nU; r < nU + nD; r++) { const y0 = r * fh + brust - .1;
    for (let i = 0; i < axes.length; i++) { const s = axes[i]; if (s - GW / 2 < lo || s + GW / 2 > len - hi || base + y0 + GH + .35 > Math.min(oben_s(s - GW / 2), oben_s(s + GW / 2))) continue;
      teil(gn, s, y0, .03, col.sh, h2(seed + i * 7, r * 13) < .22); } }
  if (w[1] & 32 && nU >= 2 && col.k) ortBalkone(col.k, typ, len, P, base, fh, nU, oben, nx, nz, ux, uz, seed, col.gel ? col.gel(...P(len / 2, 1)) : -1e9);   // Balkone (genähert), Platte mindestens 2 m über dem Gelände vor der Wand
  // Schriftzug nach Foto (h[14]): mittig an der Eingangswand über dem Erdgeschoss
  if (h[14] && w[1] & 8 && col.os && !col.sd) { col.sd = true; const [txt, farbe, font] = h[14], Hs = .5, Ws = Math.min(len * .8, txt.length * Hs * (font === 'serif' ? .62 : .5)), key = JSON.stringify(h[14]); let O = col.os.get(key); if (!O) col.os.set(key, O = { pos: [], nor: [], uv: [], col: [], idx: [] });
    const [x0, z0] = P(len / 2 - Ws / 2, .04), [x1, z1] = P(len / 2 + Ws / 2, .04), y0 = base + Math.min(fh, 4) - .02; quad(O, [x0, y0, z0], [x1, y0, z1], [x1, y0 + Hs, z1], [x0, y0 + Hs, z0], [0, 0, 1, 0, 1, 1, 0, 1], [255, 255, 255]); }
  for (const u of tueren) { const tn = scheune ? 'tor' : typ === 'garage' ? 'garage' : w[1] & 4 ? 'tuer_laden' : typ === 'alt' || typ === 'zwischen' ? 'tuer_alt' : 'tuer_neu', [, W] = ORT_TEIL[tn]; if (u - W / 2 < 0 || u + W / 2 > len) continue; teil(tn, u, 0, .035, scheune ? col.w : col.t, false); }
}
// Quader längs der Wand: s längs, d nach aussen (Mitte), y unten; w längs, hh hoch, t tief. Flächen nach aussen gewunden, Farben als Vertexfarben (zPropMat)
function ortKiste(O, P, s, d, y, w, hh, t, nx, nz, ux, uz, c) { const pts = [], C = Array.isArray(c) ? c : ortRGB(c, 1);
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [x, z] = P(s + a * w / 2, d + b * t / 2); pts.push([x, z]); }
  const q = (A, B, Cc, D, n) => { const k = O.pos.length / 3, e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [Cc[0] - A[0], Cc[1] - A[1], Cc[2] - A[2]], cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    O.pos.push(...A, ...B, ...Cc, ...D); for (let i = 0; i < 4; i++) { O.nor.push(n[0] * 127 | 0, n[1] * 127 | 0, n[2] * 127 | 0); O.col.push(C[0], C[1], C[2]); }
    if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] >= 0) O.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); else O.idx.push(k, k + 2, k + 1, k, k + 3, k + 2); };
  const V = (i, top) => [pts[i][0], top ? y + hh : y, pts[i][1]];
  q(V(0, 0), V(1, 0), V(1, 1), V(0, 1), [-nx, 0, -nz]); q(V(3, 0), V(2, 0), V(2, 1), V(3, 1), [nx, 0, nz]); q(V(1, 0), V(2, 0), V(2, 1), V(1, 1), [ux, 0, uz]); q(V(0, 0), V(3, 0), V(3, 1), V(0, 1), [-ux, 0, -uz]);
  q(V(0, 1), V(1, 1), V(2, 1), V(3, 1), [0, 1, 0]); q(V(0, 0), V(1, 0), V(2, 0), V(3, 0), [0, -1, 0]); }
// Balkone an einer Wand, je Obergeschoss einer: Platte, Geländer nach Bauzeit (Holz, Brüstung, Glas), dazu meist Tisch, Stühle, Pflanzen, manchmal ein Sonnenschirm.
// Keine Daten über Balkone vorhanden: Lage, Grösse und Möblierung sind genähert (pipeline/beromuenster.py wählt Wohnhäuser und die Wand zur Sonne).
function ortBalkone(O, typ, len, P, base, fh, nU, oben, nx, nz, ux, uz, seed, gel) {
  const neu = typ === 'neu' || typ === 'gross', W = neu ? Math.min(len - 1.2, 8) : Math.max(2.8, Math.min(5.5, len * .5)), D = neu ? 1.8 : 1.45, s0 = len / 2 + (neu ? 0 : (h2(seed, 5) - .5) * Math.max(0, len - W - 1.2));
  const K = (s, d, y, w, hh, t, c) => ortKiste(O, P, s, d, y, w, hh, t, nx, nz, ux, uz, c);
  for (let r = 1; r < nU; r++) { const yf = base + r * fh; if (yf + 2.2 > oben) break; if (yf - .16 < gel + 2) continue; const rnd = q => h2(seed + r * 17, q);   // am Hang: Platte zu tief über dem Gelände vor der Wand -> kein Balkon
    K(s0, D / 2, yf - .16, W, .16, D, '#bdbab2');                                                            // Platte
    if (neu) { K(s0, D - .03, yf, W, 1.0, .03, '#a9c3c8'); K(s0 - W / 2 + .02, D / 2, yf, .03, 1.0, D, '#a9c3c8'); K(s0 + W / 2 - .02, D / 2, yf, .03, 1.0, D, '#a9c3c8'); K(s0, D - .03, yf + 1.0, W, .04, .06, '#7d8285'); }
    else if (typ === 'nachkrieg') { const pc = ['#c9c3b5', '#b8b2a2', '#8f9a9c'][seed % 3]; K(s0, D - .05, yf, W, .95, .1, pc); K(s0 - W / 2 + .05, D / 2, yf, .1, .95, D, pc); K(s0 + W / 2 - .05, D / 2, yf, .1, .95, D, pc); }
    else { const hz = '#7a5638'; K(s0, D - .04, yf + .95, W, .06, .08, hz); K(s0, D - .04, yf + .08, W, .06, .08, hz); for (let u = -W / 2 + .1; u <= W / 2 - .1; u += .17) K(s0 + u, D - .04, yf + .08, .07, .9, .04, hz);
      for (const e of [-1, 1]) { K(s0 + e * (W / 2 - .04), D / 2, yf + .95, .08, .06, D, hz); for (let v = .15; v < D - .1; v += .17) K(s0 + e * (W / 2 - .04), v, yf + .08, .04, .9, .07, hz); } }
    if (rnd(1) < .78) { const tc = ['#e8e6e0', '#6b4d34', '#3b3f42'][(rnd(2) * 3) | 0], sc = ['#f2f2ee', '#3b3f42', '#7d5a3c', '#2f6f5a'][(rnd(3) * 4) | 0], st = s0 + (rnd(4) - .5) * (W - 1.6);
      K(st, D * .5, yf + .7, .75, .04, .75, tc); K(st, D * .5, yf, .06, .7, .06, '#4a4d50');                                                     // Tisch
      for (const e of [-1, 1]) { K(st + e * .62, D * .5, yf + .42, .42, .05, .42, sc); K(st + e * .82, D * .5, yf + .42, .05, .45, .42, sc); for (const f of [-1, 1]) K(st + e * .62 + f * .18, D * .5, yf, .04, .42, .04, sc); } }   // zwei Stühle
    const np = (rnd(5) * 3) | 0;
    for (let k = 0; k < np; k++) { const sp = s0 + (k % 2 ? 1 : -1) * (W / 2 - .35) * (k < 2 ? 1 : .55), dp = D - .32; K(sp, dp, yf, .34, .32, .34, '#b5653d'); K(sp, dp, yf + .32, .42, .38 + rnd(6 + k) * .3, .42, ['#4f7a3a', '#5e8a3e', '#456b35'][k % 3]); }   // Pflanzen in Töpfen
    if (rnd(9) < .22) { const sp = s0 + (rnd(10) - .5) * (W - 2); K(sp, D * .55, yf, .04, 2.0, .04, '#d9d6cf'); K(sp, D * .55, yf + 1.95, 1.7, .05, Math.min(1.7, D * 1.1), ['#c8372d', '#e6dcc5', '#2f6f5a'][seed % 3]); } } }
// Dachuntersicht und Stirnbrett an geneigten Dächern: Untersicht 14 cm unter der Dachfläche (sichtbar, wo das Dach über die Wand ragt), an freien Dachrändern
// (Traufe, Ortgang) ein Brett bis 6 cm unter die Untersicht. Farben genähert: Holz bei Alt- und Bauernhäusern, hell verputzt bzw. gestrichen bei Neubauten.
function ortDachrand(O, h, U, t0, nT) { const typ = ORT.typname[h[4]], holz = typ === 'alt' || typ === 'zwischen' || typ === 'scheune', ust = typ === 'unterstand', D = ust ? .25 : .14, kn = new Map(), key = (a, b) => a < b ? a * 65536 + b : b * 65536 + a;
  const cu = ortRGB(ust ? '#a9a8a3' : holz ? '#7b5c3e' : typ === 'nachkrieg' ? '#cfc9bd' : '#dedbd4', 1), cs = ortRGB(ust ? '#9c9b96' : holz ? '#5c4431' : typ === 'nachkrieg' ? '#8d8678' : '#6a6c6d', 1);   // Unterstand: Betonplatte 25 cm (genähert)
  for (let i = 0; i < nT; i++) for (let e = 0; e < 3; e++) { const k = key(U[t0 + i * 3 + e], U[t0 + i * 3 + (e + 1) % 3]); kn.set(k, (kn.get(k) || 0) + 1); }
  const tri = (A, B, C, n, c) => { const k = O.pos.length / 3; O.pos.push(...A, ...B, ...C); for (let i = 0; i < 3; i++) { O.nor.push(n[0] * 127 | 0, n[1] * 127 | 0, n[2] * 127 | 0); O.col.push(c[0], c[1], c[2]); } O.idx.push(k, k + 1, k + 2); };
  for (let i = 0; i < nT; i++) { const a = U[t0 + i * 3]; let b = U[t0 + i * 3 + 1], c = U[t0 + i * 3 + 2];
    let ux = B3X[b] - B3X[a], uy = B3Y[b] - B3Y[a], uz = B3Z[b] - B3Z[a], vx = B3X[c] - B3X[a], vy = B3Y[c] - B3Y[a], vz = B3Z[c] - B3Z[a], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-5) continue; nx /= l; ny /= l; nz /= l;
    if (ny < 0) { const t = b; b = c; c = t; nx = -nx; ny = -ny; nz = -nz; } if (ny < .2 || (ny >= .97 && !ust)) continue;
    const P = q => [B3X[q], B3Y[q] - D, B3Z[q]]; tri(P(a), P(c), P(b), [-nx, -ny, -nz], cu);              // Untersicht (nach unten gewunden)
    for (const [p, q, r] of [[a, b, c], [b, c, a], [c, a, b]]) { if (kn.get(key(p, q)) !== 1) continue;   // freier Dachrand: Brett, nach aussen gewunden
      const ex = B3X[q] - B3X[p], ez = B3Z[q] - B3Z[p], el = Math.hypot(ex, ez); if (el < .05) continue; let ox = -ez / el, oz = ex / el; if ((B3X[r] - B3X[p]) * ox + (B3Z[r] - B3Z[p]) * oz > 0) { ox = -ox; oz = -oz; }
      const e = .02, A = [B3X[p] + ox * e, B3Y[p] + .02, B3Z[p] + oz * e], B = [B3X[q] + ox * e, B3Y[q] + .02, B3Z[q] + oz * e], Cq = [B[0], B3Y[q] - D - .06, B[2]], Dp = [A[0], B3Y[p] - D - .06, A[2]], n = [ox, 0, oz];   // 2 cm vor der Dachkante (nie in der Wandebene)
      const cr = (B[1] - A[1]) * (Cq[2] - A[2]) - (B[2] - A[2]) * (Cq[1] - A[1]), cz = (B[0] - A[0]) * (Cq[1] - A[1]) - (B[1] - A[1]) * (Cq[0] - A[0]);
      if (cr * ox + cz * oz >= 0) { tri(A, B, Cq, n, cs); tri(A, Cq, Dp, n, cs); } else { tri(A, Cq, B, n, cs); tri(A, Dp, Cq, n, cs); } } } }
// Solarmodule nach BFE-Register: Felder als Vierecke knapp über der Dachfläche (Ecken oben links, oben rechts, unten rechts, unten links; dm ab dem Hausursprung).
// Lage und Form genähert (Fläche aus der Leistung, Dachfläche nach gemeldeter Ausrichtung), Module 1,04 x 1,72 m hochkant, dunkel mit hellem Rahmen.
let _ortSol = null;
function ortSolarMat() { if (_ortSol) return _ortSol;
  const t = canvasTex(128, 212, (g, w, h) => { g.fillStyle = '#c9ccd0'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b2230'; g.fillRect(3, 3, w - 6, h - 6);
    g.strokeStyle = 'rgba(150,165,190,.35)'; g.lineWidth = 1; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(3 + (w - 6) * i / 6, 3); g.lineTo(3 + (w - 6) * i / 6, h - 3); g.stroke(); } for (let j = 1; j < 10; j++) { g.beginPath(); g.moveTo(3, 3 + (h - 6) * j / 10); g.lineTo(w - 3, 3 + (h - 6) * j / 10); g.stroke(); } }, true);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; _ortSol = new THREE.MeshPhongMaterial({ map: t, side: THREE.DoubleSide, shininess: 70, specular: 0x445566 }); return _ortSol; }
function ortSolar(O, felder, bx, by, bz) {
  for (const q of felder) { const P = [0, 1, 2, 3].map(i => [bx + q[i * 3] / 10, by + q[i * 3 + 1] / 10, bz + q[i * 3 + 2] / 10]), w = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]), hh = Math.hypot(P[0][0] - P[3][0], P[0][1] - P[3][1], P[0][2] - P[3][2]);
    const ux = P[1][0] - P[0][0], uy = P[1][1] - P[0][1], uz = P[1][2] - P[0][2], vx = P[3][0] - P[0][0], vy = P[3][1] - P[0][1], vz = P[3][2] - P[0][2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const k = O.pos.length / 3, mu = Math.max(1, Math.round(w / 1.04)), mv = Math.max(1, Math.round(hh / 1.72)); for (const p of P) O.pos.push(...p); for (let i = 0; i < 4; i++) O.nor.push(nx / l * 127 | 0, ny / l * 127 | 0, nz / l * 127 | 0);
    O.uv.push(0, mv, mu, mv, mu, 0, 0, 0); O.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); } }
// Haustechnik nach GWR (Lage und Form genähert): Kamine (gemauert bzw. Edelstahlrohr), Aussengerät der Luft-Wärmepumpe, Sonnenkollektoren
function ortBox(O, cx, y0, cz, w, hh, d, a, c) { const C = Array.isArray(c) ? c : ortRGB(c, 1), ca = Math.cos(a), sa = Math.sin(a), P = (u, v, y) => [cx + u * ca + v * sa, y, cz - u * sa + v * ca];
  const q = (A, B, Cc, D, n) => { const k = O.pos.length / 3, e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [Cc[0] - A[0], Cc[1] - A[1], Cc[2] - A[2]], cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    O.pos.push(...A, ...B, ...Cc, ...D); for (let i = 0; i < 4; i++) { O.nor.push(n[0] * 127 | 0, n[1] * 127 | 0, n[2] * 127 | 0); O.col.push(C[0], C[1], C[2]); }
    if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] >= 0) O.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); else O.idx.push(k, k + 2, k + 1, k, k + 3, k + 2); };
  const u = w / 2, v = d / 2, y1 = y0 + hh, nu = [ca, 0, -sa], nv = [sa, 0, ca];
  q(P(-u, v, y0), P(u, v, y0), P(u, v, y1), P(-u, v, y1), nv); q(P(u, -v, y0), P(-u, -v, y0), P(-u, -v, y1), P(u, -v, y1), [-nv[0], 0, -nv[2]]);
  q(P(u, v, y0), P(u, -v, y0), P(u, -v, y1), P(u, v, y1), nu); q(P(-u, -v, y0), P(-u, v, y0), P(-u, v, y1), P(-u, -v, y1), [-nu[0], 0, -nu[2]]);
  q(P(-u, -v, y1), P(-u, v, y1), P(u, v, y1), P(u, -v, y1), [0, 1, 0]); }
function ortTechnik(O, OS, L, bx, by, bz, boden) {
  for (const t of L) { if (t[0] === 1) { const x = bx + t[1] / 10, z = bz + t[3] / 10, y0 = by + t[2] / 10, y1 = by + t[4] / 10, w = t[5] / 100; ortBox(O, x, y0, z, w, y1 - y0, w, 0, '#bdb6ab'); ortBox(O, x, y1, z, w + .12, .07, w + .12, 0, '#5d5853'); }   // gemauerter Kamin mit Abdeckplatte
    else if (t[0] === 2) { const x = bx + t[1] / 10, z = bz + t[3] / 10, y0 = by + t[2] / 10, y1 = by + t[4] / 10; ortBox(O, x, y0, z, .2, y1 - y0, .2, .785, '#c4c8cc'); ortBox(O, x, y1, z, .3, .05, .3, .785, '#9da2a6'); }   // Edelstahlrohr
    else if (t[0] === 3) { const x = bx + t[1] / 10, z = bz + t[2] / 10, a = t[3] * Math.PI / 180, y = boden(x, z); ortBox(O, x, y, z, 1.05, .1, .5, a, '#8f9193'); ortBox(O, x, y + .1, z, 1.0, .82, .4, a, '#e2e3e1');   // Sockel, Gehäuse
      ortBox(O, x + Math.sin(a) * .205 - Math.cos(a) * .12, y + .2, z + Math.cos(a) * .205 + Math.sin(a) * .12, .58, .58, .02, a, '#33373a'); }   // Lüftergitter
    else if (t[0] === 4) ortSolar(OS, [t.slice(1)], bx, by, bz); } }
// Umgebungsverdeckung am Wandfuss: dunkler Streifen 85 cm breit, nach aussen weich auslaufend (Material für alle Kacheln gemeinsam)
const ortAOMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
  map: canvasTex(64, 8, (g, w, h) => { const r = g.createLinearGradient(0, 0, w, 0); r.addColorStop(0, 'rgba(0,0,0,.42)'); r.addColorStop(.35, 'rgba(0,0,0,.2)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }) });
// Schriftzug als eigene Leinwand (wenige Häuser): Buchstaben mit leichtem Schatten, Rest durchsichtig
const _ortSchild = new Map();
function ortSchildMat(key) { let m = _ortSchild.get(key); if (m) return m; const [txt, farbe, font] = JSON.parse(key), c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d');
  g.font = `${font === 'serif-italic' ? 'italic 600' : '600'} 96px ${font.startsWith('serif') ? "Georgia,'Times New Roman',serif" : 'Arial,sans-serif'}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(txt).width, k = Math.min(1, 1000 / w);
  g.setTransform(k, 0, 0, 1, 512 * (1 - k), 0); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillText(txt, 514, 68); g.fillStyle = farbe; g.fillText(txt, 512, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; m = new THREE.MeshLambertMaterial({ map: t, alphaTest: .35 }); _ortSchild.set(key, m); return m; }
