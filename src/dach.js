/* ============================================================ Flachdächer: Kies, Bitumen oder extensive Begrünung nach der gemessenen Dachfarbe, Blechrand an den Kanten
   Die Farbe kommt wie bisher aus dem Luftbild (ein Wert je Haus); Körnung und Flecken schwanken darum herum, ihr Mittel ist 1. Grünliche Dächer bekommen Sedumflecken.
   Der Blechrand (Attika) liegt auf den Aussenkanten flacher Dachteile naher Häuser: 26 cm breit, 10 cm hoch, leicht nach innen geneigt. Körnung, Flecken, Masse und Farbton des Blechs sind genähert. */
const DACH_GLSL = `
  // Untersicht: Von unten sieht man nicht das Luftbild, sondern flache Decken (Perrondach, Vordach) mit hellen Platten von 1,2 m und schräge Dachvorsprünge mit Holzschalung längs zum Gefälle (Farben genähert). bo: Das Licht vom Boden (hemi in a_core.js) ist grün wie Wiese und schwach; im Ort kommt es von besonntem Belag, darum ausgeglichen. Richtung der Bretter auf 11° gerundet (sonst Wirbel auf gewölbten Dächern)
  vec3 dachUnten(vec3 n, vec3 p, float nah) { const vec3 bo = vec3(1.75, 1.42, 2.9); if (n.y > .90) { vec2 q = abs(fract(p.xz / vec2(1.2, 3.6)) - .5); return vec3(.40, .40, .39) * bo * (1.0 - .28 * nah * step(.488, max(q.x, q.y + .008))); }
    float w = floor(atan(n.z, n.x) * 5.0929582 + .5) / 5.0929582; vec2 e = vec2(-sin(w), cos(w)); float b = dot(p.xz, e) / .16; return vec3(.27, .19, .125) * bo * (.9 + .2 * fract(sin(floor(b) * 12.9) * 43758.5)) * (1.0 - .45 * nah * step(.90, fract(b))); }
  float dfH(vec2 p) { p = mod(p, 251.0); return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float dfN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dfH(i), dfH(i + vec2(1.0, 0.0)), f.x), mix(dfH(i + vec2(0.0, 1.0)), dfH(i + vec2(1.0, 1.0)), f.x), f.y); }
  // Kieselsteine: nächster von vier versetzten Punkten; Helligkeit je Stein, dunkler zum Rand hin (Mittel 0)
  float dfK(vec2 p) { vec2 i = floor(p - .5), f = p - i; float d = 9.0, h = 0.0; for (int a = 0; a < 2; a++) for (int b = 0; b < 2; b++) { vec2 o = vec2(float(a), float(b)), c = i + o; vec2 r = o + .5 + .7 * (vec2(dfH(c), dfH(c + 57.0)) - .5) - f; float e = dot(r, r); if (e < d) { d = e; h = dfH(c + 113.0); } }
    return .55 * (h - .5) + .25 - 1.1 * d; }
  // c: Dachfarbe (linear), q: Lage in Metern, stark: 1 einfarbiges Dach, kleiner auf Luftbildern
  vec3 dachBelag(vec3 c, vec2 q, float stark) { float fw = max(fwidth(q.x) + fwidth(q.y), 1e-4) * .7, k = 0.0;
    float g1 = 1.0 - smoothstep(.35, 1.1, fw / .036), g2 = 1.0 - smoothstep(.4, 1.3, fw / .17), g3 = 1.0 - smoothstep(.5, 1.6, fw / .8);
    if (g1 > 0.0) k += .8 * dfK(q / .032) * g1; if (g2 > 0.0) k += .22 * (dfN(q / .17) - .5) * g2;
    float f1 = dfN(q / 3.1 + 7.0) - .5, f2 = g3 > 0.0 ? (dfN(q / .8 + 31.0) - .5) * g3 : 0.0, gr = smoothstep(.12, .35, (c.g - max(c.r, c.b)) / max(c.g, .001)) * stark, hell = smoothstep(.02, .12, dot(c, vec3(.3, .6, .1)));
    c *= 1.0 + stark * (k * mix(.55, 1.0, hell) + .20 * f1 + .16 * f2);
    return mix(c, c * mix(vec3(1.0), vec3(1.22, .95, .86), clamp(f1 + f2 * 1.6 + .12, 0.0, 1.0) * 1.2), gr); }
`;
function dachFlach(mat) { mat.onBeforeCompile = sh => {
  sh.vertexShader = 'varying vec3 dL; varying float dN;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ndL = transformed; dN = normalize(objectNormal).y;');   // Lage in der Region: genau genug für 5-cm-Körner
  sh.fragmentShader = 'varying vec3 dL; varying float dN;\n' + DACH_GLSL + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif (dN > .985) diffuseColor.rgb = dachBelag(diffuseColor.rgb, dL.xz, 1.0);\nif (abs(dN) > .5 && dot((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, vViewPosition) < 0.0) diffuseColor.rgb = dachUnten(vec3(0.0, 1.0, 0.0), dL, 1.0 - smoothstep(20.0, 60.0, length(vViewPosition)));'); };
  mat.customProgramCacheKey = () => 'dachFlach2'; return mat; }
// Blechrand über der Wand von A nach B (Oberkanten ya und yb) in die Dachgeometrie o
function dachRand(o, ax, az, ya, qx, qz, yb, col) { let dx = qx - ax, dz = qz - az; const l = Math.hypot(dx, dz); if (l < .4) return; dx /= l; dz /= l;
  const ox = -dz, oz = dx, e = .03, w = -.26, t = .1, u = -.16, A = [ax - dx * e, az - dz * e], B = [qx + dx * e, qz + dz * e], P = (q, s) => [q[0] + ox * s, q[1] + oz * s], a = P(A, e), b = P(B, e), a1 = P(A, w), b1 = P(B, w);
  const f = (p, py, q, qy, r, ry, s, sy, nx, ny, nz) => { o.pos.push(p[0], py, p[1], q[0], qy, q[1], r[0], ry, r[1], p[0], py, p[1], r[0], ry, r[1], s[0], sy, s[1]); for (let i = 0; i < 6; i++) { o.nor.push(nx, ny, nz); o.col.push(col[0], col[1], col[2]); } };
  f(a, ya + u, b, yb + u, b, yb + t, a, ya + t, ox * 127 | 0, 0, oz * 127 | 0); f(a, ya + t, b, yb + t, b1, yb + t - .03, a1, ya + t - .03, -ox * 26 | 0, 124, -oz * 26 | 0); f(b1, yb, a1, ya, a1, ya + t - .03, b1, yb + t - .03, -ox * 127 | 0, 0, -oz * 127 | 0); }
// Liegt die Mitte der Wandkante a–b auf einer flachen Dachkante? Rund 15 % der Wände haben andere Zwischenpunkte als das Dach darüber.
function dachKante(FK, a, b, X, Y, Z) { const mx = (X[a] + X[b]) / 2, my = (Y[a] + Y[b]) / 2, mz = (Z[a] + Z[b]) / 2;
  for (const k of FK) { const p = Math.floor(k / 65536), q = k % 65536, dx = X[q] - X[p], dz = Z[q] - Z[p], l2 = dx * dx + dz * dz; if (l2 < .04) continue; const t = ((mx - X[p]) * dx + (mz - Z[p]) * dz) / l2; if (t < 0 || t > 1) continue;
    if (Math.abs(Y[p] + (Y[q] - Y[p]) * t - my) < .12 && Math.hypot(X[p] + dx * t - mx, Z[p] + dz * t - mz) < .1 && Math.abs(dx * (Z[b] - Z[a]) - dz * (X[b] - X[a])) < .06 * Math.sqrt(l2) * Math.hypot(X[b] - X[a], Z[b] - Z[a])) return true; }
  return false; }
const DACH_BLECH = ['#9ba0a3', '#83888b', '#5f6468', '#b3b6b6', '#6f7376'];
/* Gemessene Dachfarbe aus den Regionsdaten (4 Bit je Kanal): Farbabweichungen bis zu einer halben Stufe sind Rundungsfehler und machten dunkle, graue Dächer violett oder oliv.
   Sie werden abgezogen (dunkel eine halbe, hell ein Fünftel Stufe), die Helligkeit bleibt. In fünf Städten (Zürich, Bern, Basel, Luzern, Lausanne) ist das Mittel der Flachdächer fast neutral. */
const _dfb = [0, 0, 0];
function dachFarbe(bc) { const a = (bc >> 8 & 15) / 15, b = (bc >> 4 & 15) / 15, c = (bc & 15) / 15, m = (a + b + c) / 3, k = (.5 - .3 * clamp((m - .3) / .35, 0, 1)) / 15, f = v => { const d = v - m; return m + Math.sign(d) * Math.max(0, Math.abs(d) - k); }; _dfb[0] = f(a); _dfb[1] = f(b); _dfb[2] = f(c); return _dfb; }
/* Sonnenstand der Befliegung je Luftbild (ort/dachsonne.json, pipeline/dachsonne.py): Azimut, Höhe, Himmelslicht je Farbkanal. Ohne Eintrag bleibt das Dach wie im Bild. */
let DSONNE = null;
function dachSonne(im) { const U = im.roofMat && im.roofMat.userData.sonne, d = DSONNE && DSONNE[im.bn || Math.round(im.x0 / 800) + '_' + Math.round(im.z0 / 800)]; if (!U || !d || !im.bn && !im.hoch) return;
  const a = d[0] * Math.PI / 180, h = d[1] * Math.PI / 180; U.dsS.value.set(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)); U.dsA.value.set(d[2] / 100, d[3] / 100, d[4] / 100); }
if (typeof fetch === 'function') fetch('ort/dachsonne.json').then(r => r.ok ? r.json() : null).then(d => { DSONNE = d; for (const im of IMGS) dachSonne(im); }).catch(() => {});
/* Seitlicher Versatz der Dächer in den 800-m-Kacheln (ort/dachversatz.bin, pipeline/dachversatz.py): Das Luftbild ist auf den Boden entzerrt, ein Dach in der Höhe h liegt darin
   um k · h nach Süden verschoben. k je Feld von 400 × 50 m; der Flugstreifen läuft ost-westlich, in dieser Richtung gibt es keinen Versatz. */
const DVERS = new Map();
function dachK(x, z) { const i = Math.floor(x / 800), j = Math.floor(z / 800), K = DVERS.get(i + '_' + j); return K ? K[(x - i * 800 >= 400 ? 16 : 0) + clamp((z - j * 800) / 50 | 0, 0, 15)] / 100 : 0; }
if (typeof fetch === 'function') fetch('ort/dachversatz.bin').then(r => r.ok ? r.arrayBuffer() : null).then(b => { if (!b) return; const V = new DataView(b); for (let o = 0; o + 36 <= b.byteLength; o += 36) DVERS.set(V.getInt16(o, true) + '_' + V.getInt16(o + 2, true), new Int8Array(b, o + 4, 32));
  DACHB.nb = '-'; if (typeof b3Dirty === 'function') for (const im of IMGS) if (im.hoch && im.state === 'ready') b3Dirty(im); }).catch(() => {});
