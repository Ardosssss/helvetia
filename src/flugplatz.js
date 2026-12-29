/* ============================================================ Flugplätze: Pisten, Rollwege, Haltelinien, Windsäcke, Befeuerung, abgestellte Flugzeuge
   Daten aus OpenStreetMap (flugplatz/index.json und je Flugplatz eine Datei, erzeugt von pipeline/flugplaetze.py, ODbL). Der Belag liegt als Streifen auf dem Gelände und wird in Feldern von
   400 m nahe der Figur gebaut. Markierungen der Hartbelagpisten nach ICAO Annex 14 im Shader gerechnet (Schwellenstreifen nach Breite, Nummer, Mittellinie 30/20 m, Zielpunkt, Aufsetzzone,
   Randlinien, Pfeile vor versetzten Schwellen), dazu Gummiabrieb in der Aufsetzzone, Betonplattenfugen bzw. Asphaltbahnen. Graspisten: weisse Randmarken. Rollwege mit gelber Mittellinie,
   an Haltepunkten zwei ausgezogene und zwei gestrichelte Linien (ILS: Leiter). Befeuerung bei Dunkelheit auf Hartbelagpisten ab 1000 m: Randfeuer weiss, Schwelle grün, Ende rot, ab 2400 m
   Anflugfeuer und PAPI, Rollwege blau bzw. auf grossen Plätzen grüne Mittelfeuer. Standplätze in Zürich, Genf und Basel zu gut der Hälfte besetzt (fester Zufall nach Ort, nicht nach Flugplan).
   Farben, Abrieb, Abstände der Feuer und Belegung genähert. */
const FP = { idx: null, laden: false, D: new Map(), Z: new Map(), C: new Map(), S: new Map(), T: 0, nT: 0, licht: null, sack: null, flz: null, NR: new Map() };
const FP_F = 400, FP_SICHT = coarse ? 900 : 1700, FP_GELB = [.82, .50, 0], FP_WEISS = [.9, .9, .88], FP_NRMAX = 32;
const fpNr = canvasTex(coarse ? 512 : 1024, coarse ? 512 : 1024, () => {});             // Nummernbild 8 x 4 Felder; je Pistennummer ein Feld (10 m breit, 24 m lang), gefüllt sobald ein Flugplatz geladen ist
fpNr.colorSpace = THREE.NoColorSpace; fpNr.anisotropy = coarse ? 4 : 16;
function fpNummer(n) { if (!n) return -1; if (FP.NR.has(n)) return FP.NR.get(n); const i = FP.NR.size; if (i >= FP_NRMAX) return -1; FP.NR.set(n, i);
  const c = fpNr.image, g = c.getContext('2d'), w = c.width / 8, h = c.height / 4, x = (i % 8) * w, y = (i >> 3) * h, z = n.replace(/\D/g, '').padStart(2, '0'), b = n.replace(/\d/g, '');
  const txt = (s, ym, hm) => { g.save(); g.translate(x + w / 2, y + h * (1 - (ym + hm / 2) / 24)); g.font = '900 100px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const m = g.measureText(s), hh = 72; g.scale(w * (s.length > 1 ? .78 : .34) / m.width, h * hm / 24 / hh); g.fillStyle = '#fff'; g.fillText(s, 0, 4); g.restore(); };
  if (b) { txt(b, 1, 9); txt(z, 13.5, 9.5); } else txt(z, 1, 9.5); fpNr.needsUpdate = true; return i; }
/* Belag und Markierung: fpA = (Abstand vom Pistenanfang, quer, Länge, Breite) in m, Länge 0 = Rollweg; fpB = (Versatz a, Versatz e, Nummernfelder a + 64 e, Belag) */
const fpBelagMat = new THREE.MeshLambertMaterial({ map: zNoise, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
fpBelagMat.onBeforeCompile = sh => { sh.uniforms.fpNr = { value: fpNr };
  sh.vertexShader = 'attribute vec4 fpA;\nattribute vec4 fpB;\nvarying vec4 vA;\nvarying vec4 vB;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = fpA; vB = fpB;');
  sh.fragmentShader = `varying vec4 vA;\nvarying vec4 vB;\nuniform sampler2D fpNr;
  float fpK(float x, float a, float b) { float f = max(fwidth(x), .004); return clamp((min(x + .5 * f, b) - max(x - .5 * f, a)) / f, 0., 1.); }                                // Anteil des Bildpunkts zwischen a und b
  float fpP(float x, float p, float an) { float f = max(fwidth(x) / p, .0005), u = fract(x / p); return mix(clamp(u / f + .5, 0., 1.) * clamp((an - u) / f + .5, 0., 1.) + clamp((u - 1.) / f + .5, 0., 1.), an, smoothstep(.35, 1., f)); }   // Streifen: Anteil an der Periode p
  float fpEnde(float s, float q, float L, float W, float nr) { float a = abs(q), m = 0.; if (s < 0. || s > min(L * .5, 930.)) return 0.;                                            // Marken eines Pistenendes, s ab der Schwelle
    float n = W >= 58. ? 8. : W >= 44. ? 6. : W >= 29. ? 4. : W >= 22. ? 3. : 2.; m = max(m, fpK(s, 6., 36.) * fpK(a, 1.8, 1.8 + n * 3.6 - 1.8) * fpP(a - 1.8, 3.6, .5));
    if (nr >= 0.) { vec2 u = vec2(q / 10. + .5, (s - 47.) / 24.); if (u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1.) { vec2 c = vec2(mod(nr, 8.), floor(nr / 8.)); m = max(m, texture2D(fpNr, vec2((c.x + u.x) / 8., 1. - (c.y + 1. - u.y) / 4.)).r); } }
    float zl = L >= 2400. ? 400. : L >= 1200. ? 300. : L >= 800. ? 250. : 150., gr = W >= 44. ? 1. : 0., i0 = W >= 44. ? 9. : W >= 29. ? 5. : 3.;
    if (L > 700.) m = max(m, fpK(s, zl, zl + (L >= 1200. ? 50. : 32.)) * fpK(a, i0, i0 + (gr > .5 ? 8. : W >= 29. ? 5. : 3.)));                                             // Zielpunkt
    if (L >= 1500. && W >= 29.) { float b = L >= 2400. ? max(max(fpK(s, 150., 172.5) * 3., fpK(s, 300., 322.5) * 2.), max(fpK(s, 600., 622.5) * 2., max(fpK(s, 750., 772.5), fpK(s, 900., 922.5)))) : max(fpK(s, 150., 172.5) * 2., fpK(s, 450., 472.5));
      float r = 0.; for (int k = 0; k < 3; k++) if (b > float(k) + .01) r = max(r, fpK(a, i0 + float(k) * 3.3, i0 + float(k) * 3.3 + 1.8) * min(1., b - float(k))); m = max(m, r); }   // Aufsetzzone
    return m; }
  float fpGummi(float s, float q) { return smoothstep(90., 260., s) * (1. - smoothstep(520., 1000., s)) * (exp(-pow((abs(q) - 4.2) / 2.6, 2.)) * .8 + exp(-pow(q / 9., 2.)) * .35); }
` + sh.fragmentShader.replace('#include <map_fragment>', `{
    float n1 = texture2D(map, vMapUv).r, n2 = ${coarse ? '.78' : 'texture2D(map, vMapUv * .083 + .37).r'}, n3 = texture2D(map, vMapUv * .011).r, s = vA.x, q = vA.y, L = vA.z, W = vA.w, weiss = 0.;
    float beton = step(1.5, vB.w), nah = ${coarse ? 'step(fwidth(s), 4.)' : '1.'}; vec3 b = mix(vec3(.105, .107, .11), vec3(.30, .295, .28), beton); b *= .78 + .3 * n1 + .5 * (n2 - .78) + .45 * (n3 - .78);
    if (L > 0.) { float fu = beton > .5 ? max(fpP(s + .03, 7.5, .008), fpP(q + .03, 7.5, .008)) : fpP(q + 2.52, 5., .012) * .5; b *= 1. - .35 * fu;
      float sa = s - vB.x, se = L - vB.y - s, Ln = L - vB.x - vB.y, na = mod(vB.z, 64.) - 1., ne = floor(vB.z / 64.) - 1., mb = W >= 44. ? .45 : W >= 29. ? .25 : .16;
      if (nah > .5) weiss = sa < se ? fpEnde(sa, q, Ln, W, na) : fpEnde(se, -q, Ln, W, ne);
      if (sa > 82. && se > 82.) weiss = max(weiss, fpK(q, -mb, mb) * fpP(sa - 82., 50., .6));
      if (sa > -.9 && se > -.9 && W >= 22.) weiss = max(weiss, fpK(abs(q), W * .5 - (W >= 44. ? 1.5 : .8), W * .5 - (W >= 44. ? .6 : .35)));
      float vs = sa < 0. ? -sa : se < 0. ? -se : -1.; if (vs > 0.) { float p = mod(vs, 50.); weiss = max(weiss, max(fpK(vs, .2, 2.) * step(abs(q), W * .5 - .6), max(fpK(q, -.45, .45) * fpK(p, 14., 38.), fpK(abs(q) - (p - 8.) * .28, -.9, 0.) * fpK(p, 8., 18.)))); }   // versetzte Schwelle: Querbalken und Pfeile
      float g = fpGummi(min(sa, se), q) * step(1000., Ln) * (.55 + .5 * ${coarse ? 'n1' : 'texture2D(map, vec2(q * .21, s * .0021)).r'}); b *= 1. - .55 * g; weiss *= 1. - .5 * g; }
    weiss *= .82 + .2 * n1 - .22 * step(n2, .64); diffuseColor.rgb = mix(b, vec3(.72, .72, .69), clamp(weiss, 0., 1.));
    diffuseColor.a = clamp((W * .5 - abs(q)) / .5 + (n1 - .78) * 1.2, 0., 1.); }`); };
/* Linien (gelb bzw. weiss): uv.x = Abstand quer zur Mitte der Linie in m, uv.y = halbe Breite; aus der Ferne blasser statt flimmernd */
const fpLinieMat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -10 });
fpLinieMat.onBeforeCompile = sh => { sh.vertexShader = 'varying vec2 vQ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = uv;');
  sh.fragmentShader = 'varying vec2 vQ;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'float fq = max(fwidth(vQ.x), .004); diffuseColor.a = clamp((min(vQ.x + .5 * fq, vQ.y) - max(vQ.x - .5 * fq, -vQ.y)) / fq, 0., 1.);'); };
const FP_LV = `attribute vec3 fa; attribute vec3 fb; attribute vec3 fd; varying vec3 vC; uniform float an; uniform float px;
  void main() { vec4 w = modelMatrix * vec4(position, 1.), m = viewMatrix * w; float d = length(m.xyz); vec2 z = cameraPosition.xz - w.xz; vC = (dot(z, fd.xy) >= 0. ? fa : fb) * an * min(2.4, 900. / (d + 250.) + .5); gl_Position = projectionMatrix * m; gl_PointSize = px * clamp(900. / (d + 40.), 3.4, 15.) * fd.z; }`;
const FP_LF = 'varying vec3 vC; void main() { float r = length(gl_PointCoord - .5) * 2.; float k = exp(-r * r * 5.) * .8 + (1. - smoothstep(.18, .42, r)); gl_FragColor = vec4(vC * k, 1.); }';

function fpLaden() { FP.laden = true; (typeof fetch === 'function' ? fetch('flugplatz/index.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => { FP.idx = d || []; }); }
function fpSeg(ax, az, bx, bz, hw) { const m = hw + 2; for (let i = Math.floor((Math.min(ax, bx) - m) / 100); i <= Math.floor((Math.max(ax, bx) + m) / 100); i++) for (let k = Math.floor((Math.min(az, bz) - m) / 100); k <= Math.floor((Math.max(az, bz) + m) / 100); k++) { const s = i + ',' + k; let L = FP.S.get(s); if (!L) FP.S.set(s, L = []); L.push([ax, az, bx, bz, hw]); } }
function fpBelag(x, z) { if (!FP.S.size) return false; const L = FP.S.get(Math.floor(x / 100) + ',' + Math.floor(z / 100)); if (!L) return false;               // liegt hier Hartbelag? (kein Gras, src/wiese.js)
  for (const [ax, az, bx, bz, hw] of L) { if (hw === undefined) { if (rebDrin(ax, x, z)) return true; continue; } const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < hw + .3) return true; } return false; }
function fpDaten(e, d) { const [nr, cx, cz] = e, W = (a, i) => [cx + a[i] / 10, cz + a[i + 1] / 10], F = { e, r: [], t: [], h: [], p: [], w: d.w.map(a => W(a, 0)), icao: e[4] };
  const inZ = (x, z, art, o) => { const k = Math.floor(x / FP_F) + ',' + Math.floor(z / FP_F); let c = FP.Z.get(k); if (!c) FP.Z.set(k, c = []); c.push([art, o]); };
  for (const r of d.r) { const [b, w, na, ne, xa, xe] = r, A = W(r, 6), E = W(r, 8), L = Math.hypot(E[0] - A[0], E[1] - A[1]), u = [(E[0] - A[0]) / L, (E[1] - A[1]) / L], R = { b, w: w / 10, na, ne, xa: xa / 10, xe: xe / 10, A, E, L, u, nr: 0 }; F.r.push(R);
    if (b !== 3) { R.nr = fpNummer(na) + 1 + 64 * (fpNummer(ne) + 1); fpSeg(A[0], A[1], E[0], E[1], R.w / 2); }
    const st = b === 3 ? 60 : 12, n = Math.max(1, Math.round(L / st)); for (let i = 0; i < n; i++) { const s0 = L * i / n, s1 = L * (i + 1) / n, m = (s0 + s1) / 2; inZ(A[0] + u[0] * m, A[1] + u[1] * m, b === 3 ? 'gras' : 'piste', { R, s0, s1, erst: i === 0, letzt: i === n - 1 }); } }
  for (const t of d.t) { const w = t[0] / 10, P = []; for (let i = 2; i < t.length; i += 2) { const p = W(t, i), v = P[P.length - 1]; if (!v || Math.hypot(p[0] - v[0], p[1] - v[1]) > .4) P.push(p); } if (P.length < 2) continue;
    const Q = []; for (let i = 0; i < P.length; i++) { const v = P[Math.max(0, i - 1)], n = P[Math.min(P.length - 1, i + 1)]; let tx = n[0] - v[0], tz = n[1] - v[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; Q.push([P[i][0], P[i][1], tx, tz]); }
    F.t.push({ w, b: t[1], P }); if (t[1] !== 3) for (let i = 0; i + 1 < Q.length; i++) { const a = Q[i], b = Q[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 12)); if (w) fpSeg(a[0], a[1], b[0], b[1], w / 2);
      for (let k = 0; k < n; k++) { const f = k / n, g = (k + 1) / n, mix = q => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q, a[3] + (b[3] - a[3]) * q], p = mix(f), q = mix(g); inZ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 'roll', { w, b: t[1], p, q }); } } }
  for (const a of d.v || []) { const R = new Float64Array(a.length); let xa = 1e9, xb = -1e9, za = 1e9, zb = -1e9; for (let i = 0; i < a.length; i += 2) { R[i] = cx + a[i] / 10; R[i + 1] = cz + a[i + 1] / 10; xa = Math.min(xa, R[i]); xb = Math.max(xb, R[i]); za = Math.min(za, R[i + 1]); zb = Math.max(zb, R[i + 1]); }   // Vorfeld: kein Gras
    for (let i = Math.floor(xa / 100); i <= Math.floor(xb / 100); i++) for (let k = Math.floor(za / 100); k <= Math.floor(zb / 100); k++) { const q = i + ',' + k; let L = FP.S.get(q); if (!L) FP.S.set(q, L = []); L.push([R]); } }
  for (const q of d.s || []) { const A = W(q, 2), E = W(q, 4), l = Math.hypot(E[0] - A[0], E[1] - A[1]), u = [(E[0] - A[0]) / l, (E[1] - A[1]) / l]; fpSeg(A[0], A[1], E[0], E[1], q[0] / 20); inZ((A[0] + E[0]) / 2, (A[1] + E[1]) / 2, 'stopp', { w: q[0] / 10, b: q[1], p: A, u, l }); }
  for (const h of d.h) { const p = W(h, 1); inZ(p[0], p[1], 'halt', { art: h[0], p, a: h[3] / 1000, w: h[4] / 10, s: h[5] }); }
  for (const s of d.p) { const p = W(s, 0); F.p.push([p[0], p[1], s[2] / 1000]); }
  F.licht = fpFeuer(F); return F; }
/* Feuer: [x, z, Farbe zur Vorderseite, Farbe zur Rückseite, Richtung x, z (0,0 = rundum), Grösse, Höhe] */
function fpFeuer(F) { const L = [], w = [1, .93, .78], gr = [.1, 1, .35], ro = [1, .1, .05], bl = [.12, .3, 1], nix = [0, 0, 0], add = (x, z, a, b, dx, dz, g, h) => L.push([x, z, a, b, dx, dz, g, h || .3]); let gross = 0;
  for (const r of F.r) { if (r.b === 3 || r.L < 1000) continue; gross = Math.max(gross, r.L); const [ux, uz] = r.u, nx = -uz, nz = ux, hw = r.w / 2 + 1.5, at = (s, q) => [r.A[0] + ux * s + nx * q, r.A[1] + uz * s + nz * q];
    const n = Math.round(r.L / 60); for (let i = 0; i <= n; i++) for (const q of [-hw, hw]) { const p = at(r.L * i / n, q); add(p[0], p[1], w, w, 0, 0, 1); }
    for (const [s, d] of [[r.xa, -1], [r.L - r.xe, 1]]) for (let q = -r.w / 2; q <= r.w / 2 + .1; q += r.w >= 44 ? 3 : 4) { const p = at(s, q); add(p[0], p[1], gr, ro, ux * d, uz * d, 1.05); }        // Schwelle: grün von aussen, rot von der Piste
    if (r.L >= 2400) { if (!coarse) for (let s = 15; s < r.L; s += 30) { const p = at(s, .6); add(p[0], p[1], w, w, 0, 0, .7); }
      for (const [s, d] of [[r.xa, -1], [r.L - r.xe, 1]]) { for (let k = 1; k <= 24; k++) for (const q of k === 10 ? [-12, -9, -6, -3, 0, 3, 6, 9, 12] : [-1, 1]) { const p = at(s + d * k * 30, q); add(p[0], p[1], w, nix, ux * d, uz * d, 1.2, .8); }   // Anflugfeuer 720 m mit Querbalken
        for (let k = 0; k < 4; k++) { const p = at(s - d * 320, (d < 0 ? -1 : 1) * (r.w / 2 + 15 + k * 9)); add(p[0], p[1], k < 2 ? ro : w, nix, ux * d, uz * d, 1.5, .6); } } } }                                  // PAPI, vom Boden aus gesehen auf dem Gleitweg
  if (!gross) return null;
  for (const t of F.t) { if (t.b === 3) continue; let rest = 0; for (let i = 0; i + 1 < t.P.length; i++) { const [ax, az] = t.P[i], [bx, bz] = t.P[i + 1], l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, st = gross >= 2400 ? 30 : 50; let s = rest;
      for (; s < l; s += st) { const x = ax + ux * s, z = az + uz * s; if (gross >= 2400) add(x, z, gr, gr, 0, 0, .7, .1); else if (t.w) for (const q of [-t.w / 2 - 1, t.w / 2 + 1]) if (!fpAuf(F, x - uz * q, z + ux * q)) add(x - uz * q, z + ux * q, bl, bl, 0, 0, .8); } rest = s - l; } }
  return L; }
function fpAuf(F, x, z) { for (const r of F.r) { const s = (x - r.A[0]) * r.u[0] + (z - r.A[1]) * r.u[1], q = Math.abs((z - r.A[1]) * r.u[0] - (x - r.A[0]) * r.u[1]); if (s > -2 && s < r.L + 2 && q < r.w / 2 + 1) return true; } return false; }
function fpZelle(c, L) { const S = { P: [], U: [], A: [], B: [], I: [], J: [] }, Q = { P: [], U: [], C: [], I: [] }, X = c.x0, Z = c.z0;
  const quer = (x, z, nx, nz, w, sp, s, l, b, vb) => { const i0 = S.P.length / 3; for (let k = 0; k <= sp; k++) { const q = (k / sp - .5) * w, px = x + nx * q, pz = z + nz * q; S.P.push(px - X, H(px, pz) + .05, pz - Z); S.U.push((px - X) / 8, (pz - Z) / 8); S.A.push(s, q, l, w); S.B.push(vb[0], vb[1], vb[2], b); } return i0; };
  const netz = (a, b, sp, J = S.I) => { for (let k = 0; k < sp; k++) J.push(a + k, a + k + 1, b + k, a + k + 1, b + k + 1, b + k); };
  const linie = (ax, az, bx, bz, hw, col, na, nb) => { const m = hw + .35, l = Math.hypot(bx - ax, bz - az) || 1, n0 = na || [-(bz - az) / l, (bx - ax) / l], n1 = nb || n0, i = Q.P.length / 3;
    for (const [x, z, n] of [[ax, az, n0], [bx, bz, n1]]) for (const s of [-m, m]) { const px = x + n[0] * s, pz = z + n[1] * s; Q.P.push(px - X, H(px, pz) + .07, pz - Z); Q.U.push(s, hw); Q.C.push(...col); } Q.I.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); };
  for (const [art, o] of L) {
    if (art === 'piste') { const R = o.R, [ux, uz] = R.u, sp = Math.max(2, Math.ceil(R.w / 12)), v = [R.xa, R.xe, R.nr], f = s => quer(R.A[0] + ux * s, R.A[1] + uz * s, -uz, ux, R.w, sp, s, R.L, R.b, v); netz(f(o.s0), f(o.s1), sp, S.J); }                    // Pisten zuletzt: ihre Marken liegen über dem Rollwegbelag
    else if (art === 'stopp') { const { w, b, p, u, l } = o, st = Math.max(1, Math.round(l / 12)), sp = Math.max(2, Math.ceil(w / 12)), n = [-u[1], u[0]], f = k => quer(p[0] + u[0] * l * k / st, p[1] + u[1] * l * k / st, n[0], n[1], w, sp, 0, 0, b, [0, 0, 0]); let v = f(0); for (let k = 1; k <= st; k++) { const g = f(k); netz(v, g, sp); v = g; }
      const h = w / 2 - 2; for (let s = 6; s + 4 < l; s += 30) for (const g of [-1, 1]) linie(p[0] + u[0] * s, p[1] + u[1] * s, p[0] + u[0] * Math.min(l - 1, s + h) + n[0] * g * Math.min(h, l - 1 - s), p[1] + u[1] * Math.min(l - 1, s + h) + n[1] * g * Math.min(h, l - 1 - s), .45, FP_GELB); }   // gelbe Winkel, Spitze zur Piste
    else if (art === 'roll') { const { p, q, w, b } = o, n = a => { const l = Math.hypot(a[2], a[3]) || 1; return [-a[3] / l, a[2] / l]; }, na = n(p), nb = n(q); if (w) { const sp = w > 16 ? 3 : 2; netz(quer(p[0], p[1], na[0], na[1], w, sp, 0, 0, b, [0, 0, 0]), quer(q[0], q[1], nb[0], nb[1], w, sp, 0, 0, b, [0, 0, 0]), sp); }
      linie(p[0], p[1], q[0], q[1], .13, FP_GELB, na, nb); }
    else if (art === 'gras') { const R = o.R, [ux, uz] = R.u, g = (s, q, l) => linie(R.A[0] + ux * s - uz * q, R.A[1] + uz * s + ux * q, R.A[0] + ux * (s + l) - uz * q, R.A[1] + uz * (s + l) + ux * q, .5, FP_WEISS), h = R.w / 2;   // Randmarken 3 x 1 m, an den Ecken Winkel
      for (const q of [-h, h]) g(o.s0, q, 3); if (o.letzt) for (const q of [-h, h]) g(R.L - 3, q, 3); if (o.erst || o.letzt) for (const s of [o.erst ? .5 : -1, o.letzt ? R.L - .5 : -1]) if (s >= 0) for (const q of [-h, h - 3]) { const x = R.A[0] + ux * s, z = R.A[1] + uz * s; linie(x - uz * q, z + ux * q, x - uz * (q + 3), z + ux * (q + 3), .5, FP_WEISS); } }
    else if (art === 'halt') { const ux = Math.cos(o.a), uz = Math.sin(o.a), nx = -uz, nz = ux, h = o.w / 2, qu = (s, q0, q1) => linie(o.p[0] + ux * s + nx * q0, o.p[1] + uz * s + nz * q0, o.p[0] + ux * s + nx * q1, o.p[1] + uz * s + nz * q1, .15, FP_GELB);
      if (o.art === 1) { qu(-.9, -h, h); qu(-.3, -h, h); for (const s of [.3, .9]) for (let q = -h; q < h - .3; q += 1.8) qu(s, q, Math.min(h, q + .9)); }                                      // zwei Linien, dann zwei gestrichelte auf der Pistenseite
      else { qu(-.6, -h, h); qu(.6, -h, h); for (let q = -h + .75; q < h; q += 3) linie(o.p[0] - ux * .6 + nx * q, o.p[1] - uz * .6 + nz * q, o.p[0] + ux * .6 + nx * q, o.p[1] + uz * .6 + nz * q, .15, FP_GELB); } } }
  S.I.push(...S.J); c.ms = []; const mesh = (D, mat, extra, ro) => { if (!D.I.length) return; const g = new THREE.BufferGeometry(), n = D.P.length / 3, N = new Float32Array(n * 3); for (let i = 1; i < n * 3; i += 3) N[i] = 1; g.setAttribute('position', new THREE.Float32BufferAttribute(D.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(D.U, 2)); for (const [k, a, s] of extra) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(D.I); const m = new THREE.Mesh(g, mat); m.position.set(X, 0, Z); m.renderOrder = ro; m.receiveShadow = true; scene.add(m); c.ms.push(m); };
  mesh(S, fpBelagMat, [['fpA', S.A, 4], ['fpB', S.B, 4]], -3); mesh(Q, fpLinieMat, [['color', Q.C, 3]], -2); }
function fpFrei(c) { for (const m of c.ms || []) { scene.remove(m); m.geometry.dispose(); } FP.C.delete(c.k); }
function fpLichter(px, pz) { let F = null, best = 1e9; for (const f of FP.D.values()) if (f && f.licht) { const d = Math.hypot(f.e[1] - px, f.e[2] - pz) - f.e[3]; if (d < best) { best = d; F = f; } } if (best > (coarse ? 2500 : 6000)) F = null;
  if (FP.licht && FP.licht.F === F) return; if (FP.licht) { scene.remove(FP.licht.m); FP.licht.m.geometry.dispose(); FP.licht = null; } if (!F) return;
  const n = F.licht.length, P = new Float32Array(n * 3), A = new Float32Array(n * 3), B = new Float32Array(n * 3), D = new Float32Array(n * 3), [, cx, cz] = F.e;
  F.licht.forEach((l, i) => { P.set([l[0] - cx, H(l[0], l[1]) + l[7], l[1] - cz], i * 3); A.set(l[2], i * 3); B.set(l[3], i * 3); D.set([l[4], l[5], l[6]], i * 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('fa', new THREE.BufferAttribute(A, 3)); g.setAttribute('fb', new THREE.BufferAttribute(B, 3)); g.setAttribute('fd', new THREE.BufferAttribute(D, 3));
  if (!FP.lmat) FP.lmat = new THREE.ShaderMaterial({ vertexShader: FP_LV, fragmentShader: FP_LF, uniforms: { an: { value: 0 }, px: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const m = new THREE.Points(g, FP.lmat); m.position.set(cx, 0, cz); m.renderOrder = 3; scene.add(m); FP.licht = { F, m, t: 0 }; }
function fpSack(px, pz) { const L = []; for (const f of FP.D.values()) if (f) for (const w of f.w) if (Math.hypot(w[0] - px, w[1] - pz) < 900) L.push(w); if (!FP.sack) { if (!L.length) return;                    // Windsack 3,6 m, fünf Bänder orange und weiss, Mast 6 m
    const g = new THREE.CylinderGeometry(.24, .45, 3.6, 10, 5, true).toNonIndexed().rotateZ(-Math.PI / 2).translate(1.9, 0, 0), p = g.attributes.position.array, C = new Float32Array(p.length); for (let i = 0; i < p.length; i += 9) { const m = (p[i] + p[i + 3] + p[i + 6]) / 3, o = Math.floor((m - .1) / .72) % 2 === 0; for (let k = 0; k < 3; k++) C.set(o ? [.9, .2, .03] : [.92, .92, .9], i + k * 3); }
    for (let i = 0; i < p.length; i += 3) p[i + 1] -= .035 * p[i] * p[i]; g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); const mk = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, 16); m.frustumCulled = false; m.castShadow = !coarse; scene.add(m); return m; };
    FP.sack = { s: mk(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), m: mk(new THREE.CylinderGeometry(.05, .08, 6, 8).translate(0, 3, 0), new THREE.MeshLambertMaterial({ color: '#e8e8e4' })) }; }
  const w = bootWind(), n = Math.min(16, L.length); for (let i = 0; i < n; i++) { const y = H(L[i][0], L[i][1]), a = w + .12 * Math.sin(FP.T * .9 + L[i][0]); FP.sack.s.setMatrixAt(i, TM(L[i][0], y + 5.8, L[i][1], 1, 1, 1, 0, a - Math.PI / 2, 0)); FP.sack.m.setMatrixAt(i, TM(L[i][0], y, L[i][1])); }
  for (const m of [FP.sack.s, FP.sack.m]) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; } }
function fpFlugzeuge(px, pz) { if (!KUH.Flug) return; let F = null; for (const f of FP.D.values()) if (f && f.p.length && Math.hypot(f.e[1] - px, f.e[2] - pz) < f.e[3] + 1500) F = f; if (FP.flz && FP.flz.F === F) return; if (FP.flz) { for (const m of FP.flz.ms) { scene.remove(m); m.dispose(); } FP.flz = null; } if (!F) return;
  const L = []; for (const [x, z, a] of F.p) { const h = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1; if (h > .56) continue; const cx = x - Math.cos(a) * 13.5, cz = z - Math.sin(a) * 13.5;                          // Bugrad am Haltepunkt des Standplatzes
    if (L.some(b => Math.hypot(b.x - cx, b.z - cz) < 39)) continue; L.push({ x: cx, z: cz, f: (h * 9973 | 0) % 5, m: TM(cx, H(cx, cz) + FG_HUB, cz, 1, 1, 1, 0, Math.PI / 2 - a, 0) }); }
  FP.flz = { F, L, ms: [], x: 1e9, z: 1e9 }; for (let f = 0; f < 5; f++) { const m = new THREE.InstancedMesh(fgGeo(f, true), FG_MAT, Math.max(1, L.filter(b => b.f === f).length)); m.count = 0; m.castShadow = !coarse; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); FP.flz.ms.push(m); } }
function fpFlugzeugeNah(px, pz) { const Z = FP.flz; if (!Z || Math.hypot(Z.x - px, Z.z - pz) < 60) return; Z.x = px; Z.z = pz; const n = [0, 0, 0, 0, 0];                                             // nur die nahen zeichnen
  for (const [d, b] of Z.L.map(b => [Math.hypot(b.x - px, b.z - pz), b]).filter(q => q[0] < (coarse ? 900 : 2600)).sort((p, q) => p[0] - q[0]).slice(0, coarse ? 20 : 80)) Z.ms[b.f].setMatrixAt(n[b.f]++, b.m);
  Z.ms.forEach((m, f) => { m.count = n[f]; m.visible = n[f] > 0; m.instanceMatrix.needsUpdate = true; }); }
function updFlugplatz(dt, px, pz) { if (!started) return; if (!FP.laden) fpLaden(); if (!FP.idx) return; FP.T += dt;
  if (FP.licht) { const n = 1 - sstep(.1, .45, fgTag().day); FP.lmat.uniforms.an.value = n; FP.lmat.uniforms.px.value = renderer.getPixelRatio() * innerHeight / 700; FP.licht.m.visible = n > .02; }
  if (FP.T < FP.nT) return; FP.nT = FP.T + .5;
  for (const e of FP.idx) { const d = Math.hypot(e[1] - px, e[2] - pz) - e[3]; if (d < 7000 && !FP.D.has(e[0])) { FP.D.set(e[0], null); fetch('flugplatz/' + e[0] + '.json').then(r => r.ok ? r.json() : null).catch(() => null).then(j => { if (j) FP.D.set(e[0], fpDaten(e, j)); }); } }
  if (!FP.D.size) return; for (const c of [...FP.C.values()]) if (Math.hypot(c.x0 + FP_F / 2 - px, c.z0 + FP_F / 2 - pz) > FP_SICHT + 500) fpFrei(c);
  let neu = 0; const a = Math.floor((px - FP_SICHT) / FP_F), b = Math.floor((px + FP_SICHT) / FP_F), c0 = Math.floor((pz - FP_SICHT) / FP_F), c1 = Math.floor((pz + FP_SICHT) / FP_F), W = [];
  for (let i = a; i <= b; i++) for (let k = c0; k <= c1; k++) { const s = i + ',' + k; if (!FP.C.has(s) && FP.Z.has(s)) W.push([Math.hypot((i + .5) * FP_F - px, (k + .5) * FP_F - pz), i, k, s]); }
  W.sort((p, q) => p[0] - q[0]); for (const [d, i, k, s] of W) { if (d > FP_SICHT + 200 || neu >= 2) break; const x0 = i * FP_F, z0 = k * FP_F; let ok = true;
    for (const [x, z] of [[x0, z0], [x0 + FP_F, z0], [x0, z0 + FP_F], [x0 + FP_F, z0 + FP_F]]) { const R = regions.get(RK(Math.floor(x / REG), Math.floor(z / REG))); if (!R || R.state !== 'ready') ok = false; } if (!ok) continue;
    const c = { k: s, x0, z0 }; FP.C.set(s, c); fpZelle(c, FP.Z.get(s)); neu++; }
  fpLichter(px, pz); fpSack(px, pz); fpFlugzeuge(px, pz); fpFlugzeugeNah(px, pz); }
