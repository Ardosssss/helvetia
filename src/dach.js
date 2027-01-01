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
  /* Deckung geneigter Dächer im Massstab. q: Lage auf der Dachfläche in Metern (x längs der Traufe, y dem Gefälle nach aufwärts), t: 0 Falzziegel 22 × 34 cm, 1 Biberschwanz 18 × 15,5 cm mit rundem Ende,
     2 Schiefer oder Faserzement 30 × 20 cm, 3 Blech mit Stehfalz alle 53 cm, 4 Steinplatten. g: Steigung der Oberfläche längs q (für das Licht). Mittel der Helligkeit rund 1; jede Stufe verschwindet, bevor sie flimmert. */
  float dkA(float b, float fw) { return 1.0 - smoothstep(.28, .62, fw / b); }
  float dkL(float d, float b, float fw) { return (1.0 - smoothstep(b - .5 * fw, b + .5 * fw + 1e-4, d)); }   // Linie der Breite b, d: Abstand vom Rand
  vec3 dachDeck(vec2 q, float t, out vec2 g) { vec2 f2 = vec2(length(vec2(dFdx(q.x), dFdy(q.x))), length(vec2(dFdx(q.y), dFdy(q.y)))) + 1e-4; float fw = max(f2.x, f2.y); g = vec2(0.0); float k = 0.0, w = 0.0; vec2 id = vec2(0.0);
    if (t > 2.5 && t < 3.5) { float c = q.x / .53, u = fract(c) * .53, a = dkA(.06, f2.x), a2 = dkA(.35, f2.x); id = vec2(floor(c), floor((q.y + 4.0 * dfH(vec2(floor(c), 3.0))) / 5.2)); w = .10 * (dfH(id) - .5) * a2;
      float s = u < .265 ? u : u - .53; g.x = -sign(s) * 1.1 * (1.0 - smoothstep(.008, .022, abs(s))) * a; k = -.16 * dkL(abs(s - .012), .010, f2.x) * a + .0064 * a; float qn = fract((q.y + 4.0 * dfH(vec2(floor(c), 3.0))) / 5.2) * 5.2; k -= .18 * dkL(qn, .012, f2.y) * dkA(.06, f2.y);
      g.x += .05 * sin(u * 11.86) * a2 * (dfH(id + 9.0) - .3); return vec3(1.0 + k + w); }
    if (t > 5.5) { float c = q.x / 1.02, u = fract(c) * 1.02, v = fract(q.y / 1.9) * 1.9, a = dkA(.18, f2.x), a2 = dkA(.24, f2.y), a3 = dkA(1.4, f2.x); id = vec2(floor(c), floor(q.y / 1.9)); float s = max(dkL(abs(u - .03), .03, f2.x) * a, .8 * dkL(abs(v - .03), .025, f2.y) * a2);   // Treibhaus: Scheiben 1 × 1,9 m zwischen hellen Sprossen
      return mix(vec3(1.0) * (1.0 + .22 * (dfH(id) - .5) * a3 + .10 * (1.0 - a)), vec3(2.0, 1.78, 1.84), s); }
    if (t > 4.5) { float c = q.x / .36, u = fract(c) * .36, a = dkA(.12, f2.x); id = vec2(floor(c), 7.0); k = -.38 * dkL(u, .022, f2.x) * a + .025 * a; w = .16 * (dfH(id) - .5) * dkA(.36, f2.x); g.x = -.9 * dkL(abs(u - .035), .012, f2.x) * a; return vec3(1.0 + k + w); }   // First- und Gratziegel, 36 cm lang
    vec2 z = t < .5 ? vec2(.22, .34) : t < 1.5 ? vec2(.18, .155) : t < 2.5 ? vec2(.30, .20) : vec2(.52, .30); float a = dkA(z.x, f2.x) * dkA(z.y, f2.y), av = dkA(z.y, f2.y);
    if (av <= 0.0) return vec3(1.0);
    float yy = q.y; if (t > 3.5) yy += .035 * (dfN(q / vec2(.21, .5)) - .5);
    float r = yy / z.y, ro = floor(r), v = r - ro, c = q.x / z.x + .5 * mod(ro, 2.0), i = floor(c), u = c - i;
    if (t > .5 && t < 1.5) { float m = 2.0 * u - 1.0, ed = .55 * m * m; if (v < ed) { v += 1.0; ro -= 1.0; c = q.x / z.x + .5 * mod(ro, 2.0); i = floor(c); u = c - i; w = -.0; k -= .30 * (1.0 - smoothstep(.0, .55, ed - v + 1.0)) * a; }   // zwischen den runden Enden: Ziegel der Reihe darunter
      else g.y += 1.3 * (1.0 - smoothstep(.0, .13, v - ed)) * a; id = vec2(i, ro); float mm = abs(2.0 * u - 1.0); k -= .22 * dkL((1.0 - mm) * .5 * z.x, .005, f2.x) * a; k -= .16 * smoothstep(.55, 1.0, v) * step(v, 1.0) * av; k += .075 * a + .036 * (av - a); w = .20 * (dfH(id) - .5) * a; }
    else if (t < .5) { id = vec2(i, ro); g.x = (.42 * sin(12.566 * u) + .5 * (1.0 - smoothstep(.03, .14, u))) * a * smoothstep(.02, .10, v); g.y = 1.5 * (1.0 - smoothstep(.03, .10, v)) * av; k = -.42 * smoothstep(.86, .97, v) * av - .16 * dkL(u * z.x, .008, f2.x) * a; k += .045 * av + .006 * a; w = .13 * (dfH(id) - .5) * a; }
    else if (t < 2.5) { id = vec2(i, ro); g.y = .7 * (1.0 - smoothstep(.02, .08, v)) * av; k = -.26 * dkL((1.0 - v) * z.y, .012, f2.y) * av - .26 * dkL(u * z.x, .005, f2.x) * a; k += .016 * av + .004 * a; w = .11 * (dfH(id) - .5) * a; }
    else { c = q.x / z.x + 9.0 * dfH(vec2(ro, 5.0)); i = floor(c); u = c - i; float b0 = .5 * (dfH(vec2(i, ro)) - .5), b1 = 1.0 + .5 * (dfH(vec2(i + 1.0, ro)) - .5); if (u < b0) { i -= 1.0; b1 = b0; b0 = -1.0 + .5 * (dfH(vec2(i, ro)) - .5); } else if (u > b1) { i += 1.0; b0 = b1; b1 = 2.0 + .5 * (dfH(vec2(i + 1.0, ro)) - .5); }
      id = vec2(i, ro); g.y = 1.6 * (1.0 - smoothstep(.02, .13, v)) * av; g += .22 * (vec2(dfH(id + 3.0), dfH(id + 8.0)) - .5) * a; k = -.50 * smoothstep(.84, .96, v) * av - .42 * dkL(min(u - b0, b1 - u) * z.x, .010, f2.x) * a; k += .055 * av + .016 * a; w = .34 * (dfH(id) - .5) * a; }
    float hh = dfH(id + 41.0) - .5; return (1.0 + k) * (1.0 + w) * (vec3(1.0) + (t < 1.5 ? vec3(.10, -.01, -.09) : t > 3.5 ? vec3(.07, .0, -.06) : vec3(.02, .0, -.02)) * hh * a); }
  // Alterung: Flecken und Läufer dem Gefälle nach, Mittel 1
  float dachAlt(vec2 q, float t) { float fw = max(fwidth(q.x), fwidth(q.y)) + 1e-4, a = 1.0 - smoothstep(.4, 1.2, fw / .5), b = 1.0 - smoothstep(.4, 1.2, fw / 2.2); if (b <= 0.0) return 1.0;
    return 1.0 + (.19 * (dfN(q / vec2(1.9, 3.4)) - .5) * b + (a > 0.0 ? .15 * (dfN(q / vec2(.28, 2.3) + 17.0) - .5) * a : 0.0)) * (t > 2.5 && t < 3.5 ? .45 : 1.0); }
`;
/* Deckung je Haus: nach der gemessenen Dachfarbe q (0–1, sonst null), Haustyp, Kanton und Höhe. Belegt ist nur die Farbe, die Zuordnung zur Deckung ist genähert:
   Altstadthäuser → Biberschwanz, rötlich → Ziegel, grünlich → Kupferblech, grau → Faserzement oder Schiefer, Betonziegel, Blech; in den Bergen des Wallis, im Tessin und im Engadin Steinplatten. */
function dachTyp(q, ty, x, z, y, r) { const m = q ? (q[0] + q[1] + q[2]) / 3 + 1e-3 : 0, s = q ? (q[0] - q[2]) / m : ty === 3 ? 0 : .3, gr = q ? (q[1] - Math.max(q[0], q[2])) / m : 0, k = kantonAt(x, z);
  if (gr > .05) return 3; if (ty === 4 && m < .55 && !(k === 'VS' || k === 'GR') || ty === 4 && s > .05) return 1; if (s > .13) return ty === 3 && s < .25 ? 3 : ty === 4 ? 1 : r < .4 ? 1 : 0; if (ty === 3) return 3;
  if (k === 'VS' && y > 900 || k === 'TI' && y > 260 || k === 'GR' && y > 1100 && x > 100000) { if (r < .62) return 4; return r < .85 ? 3 : 2; }
  if (s > .05) return r < .35 ? 1 : r < .8 ? 0 : 2;
  return m < .36 ? (r < .5 ? 2 : r < .85 ? 0 : 3) : r < .6 ? 2 : r < .8 ? 0 : 3; }
/* First- und Gratziegel über der Kante A–B zweier geneigter Dachflächen (nur nahe Häuser am Desktop): 26 cm breit, 7 cm hoch. V1, V2: dritte Ecke der beiden Dreiecke, n1, n2: ihre Normalen. Masse genähert. */
function dachFirst(o, uv, col, X, Y, Z, a, b, v1, n1, v2, n2) { const ax = X[a], ay = Y[a], az = Z[a], bx = X[b], by = Y[b], bz = Z[b]; let dx = bx - ax, dy = by - ay, dz = bz - az; const l = Math.hypot(dx, dy, dz); if (l < .6) return; dx /= l; dy /= l; dz /= l;
  if ((X[v2] - ax) * n1[0] + (Y[v2] - ay) * n1[1] + (Z[v2] - az) * n1[2] > -.02) return;   // Kehle oder ebener Anschluss
  let ux = n1[0] + n2[0], uy = n1[1] + n2[1], uz = n1[2] + n2[2]; const ul = Math.hypot(ux, uy, uz); ux /= ul; uy /= ul; uz /= ul;
  for (const [v, n] of [[v1, n1], [v2, n2]]) { let sx = n[1] * dz - n[2] * dy, sy = n[2] * dx - n[0] * dz, sz = n[0] * dy - n[1] * dx; if ((X[v] - ax) * sx + (Y[v] - ay) * sy + (Z[v] - az) * sz < 0) { sx = -sx; sy = -sy; sz = -sz; }
    const t = .07, w = .13, h = .015, P = [ax + ux * t, ay + uy * t, az + uz * t, bx + ux * t, by + uy * t, bz + uz * t, bx + sx * w + n[0] * h, by + sy * w + n[1] * h, bz + sz * w + n[2] * h, ax + sx * w + n[0] * h, ay + sy * w + n[1] * h, az + sz * w + n[2] * h],
      N = [ux * 127 | 0, uy * 127 | 0, uz * 127 | 0], M = [(sx * .75 + n[0] * .66) * 127 | 0, (sy * .75 + n[1] * .66) * 127 | 0, (sz * .75 + n[2] * .66) * 127 | 0]; if (M[1] < 0) M[1] = 0;
    const vor = (dy * sz - dz * sy) * n[0] + (dz * sx - dx * sz) * n[1] + (dx * sy - dy * sx) * n[2] > 0;   // Umlaufsinn nach aussen
    for (const i of vor ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { o.pos.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); o.nor.push(...(i < 2 ? N : M)); o.col.push(col[0], col[1], col[2], 200); o.dq.push(i === 1 || i === 2 ? dq16(l) : 0, i < 2 ? 7 : 0); if (uv) { const e = i === 1 || i === 2; uv(o, e ? bx : ax, e ? by : ay, e ? bz : az); } } } }
/* Dachrand geneigter Dächer über der Wand von A nach B: waagrecht (Traufe) eine Dachrinne aus Blech, 13 cm breit; schräg (Ortgang) ein 14 cm hohes Randbrett oder -blech. Aussen liegt links von A→B. Masse genähert. */
function dachTraufe(o, ax, az, ya, qx, qz, yb, rinne, brett) { let dx = qx - ax, dz = qz - az; const l = Math.hypot(dx, dz); if (l < .5) return; dx /= l; dz /= l; const ox = -dz, oz = dx, tr = Math.abs(yb - ya) < .07 * l, c = tr ? rinne : brett;
  const Q = (s0, h0, s1, h1, nx, ny, k) => { const p = [ax + ox * s0, ya + h0, az + oz * s0, qx + ox * s0, yb + h0, qz + oz * s0, qx + ox * s1, yb + h1, qz + oz * s1, ax + ox * s1, ya + h1, az + oz * s1]; for (const i of [0, 1, 2, 0, 2, 3]) { o.pos.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); o.nor.push(ox * nx * 127 | 0, ny * 127 | 0, oz * nx * 127 | 0); o.col.push(c[0] * k | 0, c[1] * k | 0, c[2] * k | 0); } };
  if (tr) { Q(0, -.15, .09, -.13, .88, -.46, .8); Q(.09, -.13, .135, -.035, .95, -.3, 1); Q(.135, -.035, .12, -.03, .6, .8, 1.25); Q(.12, -.03, 0, -.07, .3, .8, .3); }
  else { Q(.05, -.12, .05, .035, 1, 0, 1); Q(.05, .035, -.10, .035, .3, .92, 1.1); Q(0, -.12, .05, -.12, .88, -.46, .6); } }
const RINNE = ['#7d8285', '#8f9496', '#6a4b39', '#5c4334', '#9a9d9e'].map(C3).map(q => q.map(v => v * 255 | 0));
// Lage der drei Ecken auf der Dachfläche (Schritte von 2 cm): längs der Traufe und dem Gefälle nach; e: [Traufrichtung x, z, Sinus der Neigung], o: Bezugspunkt des Hauses
const DQ_S = 50, dq16 = v => Math.max(-32767, Math.min(32767, Math.round(v * DQ_S)));
function dachQ(dq, e, ox, oy, oz, x, y, z) { if (e[2] < .05) dq.push(dq16(x - ox), dq16(z - oz)); else dq.push(dq16((x - ox) * e[0] + (z - oz) * e[1]), dq16((y - oy) / e[2])); }
function dachE(nx, nz) { const h = Math.hypot(nx, nz); return h < .05 ? [1, 0, 0] : [-nz / h, nx / h, h]; }

function dachFlach(mat) { mat.onBeforeCompile = sh => {
  sh.vertexShader = 'varying vec3 dL; varying float dN;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ndL = transformed; dN = normalize(objectNormal).y;');   // Lage in der Region: genau genug für 5-cm-Körner
  sh.fragmentShader = 'varying vec3 dL; varying float dN;\n' + DACH_GLSL + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif (dN > .965) diffuseColor.rgb = dachBelag(diffuseColor.rgb, dL.xz, 1.0);\nif (abs(dN) > .5 && dot((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, vViewPosition) < 0.0) diffuseColor.rgb = dachUnten(vec3(0.0, 1.0, 0.0), dL, 1.0 - smoothstep(20.0, 60.0, length(vViewPosition)));'); };
  mat.customProgramCacheKey = () => 'dachFlach3'; return mat; }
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
function dachFarbe(bc) { const a = (bc >> 8 & 15) / 15, b = (bc >> 4 & 15) / 15, c = (bc & 15) / 15, m = (a + b + c) / 3, k = (.5 - .3 * clamp((m - .3) / .35, 0, 1)) / 15, f = v => { const d = v - m; return m + Math.sign(d) * Math.max(0, Math.abs(d) - k); }; _dfb[0] = f(a); _dfb[1] = f(b); _dfb[2] = f(c); if (_dfb[0] > _dfb[1]) _dfb[2] = Math.min(_dfb[2], _dfb[1] - .3 * (_dfb[0] - _dfb[1])); else _dfb[1] = Math.max(_dfb[1], (_dfb[0] + _dfb[2]) / 2 - .004); return _dfb; }   // Lila gibt es auf Dächern nicht (Himmelslicht der Aufnahme): bei Rottönen weniger Blau, sonst mehr Grün
// Fast weisse Messwerte: in den Bergen (über 1400 m) lag bei der Aufnahme meist Schnee, dort Betongrau; tiefer hell gedämpft (heller Kies, Folie), sonst brennt das Dach zur weissen Fläche aus
function dachMess(bc, y) { const q = dachFarbe(bc), m = (q[0] + q[1] + q[2]) / 3; if (m > .78) { const k = (y > 1400 && m > .84 ? .50 : .78 + (m - .78) * .2) / m; q[0] *= k; q[1] *= k; q[2] *= k; } return q; }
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
