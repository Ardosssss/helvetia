/* ============================================================ Bahngleise (bahn/{ix}_{iz}.json, erzeugt von pipeline/bahn.py aus OpenStreetMap, ODbL)
   Jedes Gleis einzeln: Schotterbett mit Schwellen, zwei Schienen (Kopf blank, Flanken rostbraun), bei Zahnradbahnen die Zahnstange, bei Fahrleitung
   Masten mit Ausleger, Fahrdraht und Tragseil. Auf den Bahnsteigen Stationsschilder mit dem Namen der nächsten Station und die weisse Sicherheitslinie an den Kanten zum Gleis. Strassenbahnen und Bahnübergänge bündig in der Fahrbahn, ohne Schotter. Tunnel fehlen in den Daten.
   Höhe: Gelände des Spiels (25-m-Raster, wie die Strassen); Brücken gerade zwischen ihren Enden, mit Pfeilern (Stein- und Bogenbrücken mit Rundbögen). Masse genähert (Normalspur: Schwelle 2,6 m, Mastabstand 55 m).
   Gebaut je 200-m-Feld, sobald die Figur näher als BAHN_SICHT ist. Keine Kollision: Schienen sind niedrig, Masten dünn. */
const BAHN_SICHT = coarse ? 260 : 420, BAHN_F = 200;
const BAHN = { R: new Map(), S: new Set(), Z: new Map(), F: new Map(), B: new Map(), ZB: new Map(), ZS: new Map(), G: new Map(), EN: new Map() };   // EN: Endpunkt -> [Gleis, Ende, …]   // G: 40-m-Raster -> Gleisstücke (Gleisbett begehbar)   // ZS: Feld -> Signale und Prellböcke   // B: 40-m-Raster -> Bahnsteige (Bodenhöhe), ZB: Feld -> Bahnsteige   // R: geladene Regionen, S: bekannte Gleise, Z: Feld -> [Gleis, Abschnitt], F: gebaute Felder
const bahnTex = canvasTex(64, 64, (g, w, h) => {                       // Schotter (Körnung) mit einer Betonschwelle je Bildhöhe (0,6 m); Schwelle über 76 % der Breite
  const r = mulberry(7); g.fillStyle = '#7d766c'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { const v = 85 + r() * 70 | 0; g.fillStyle = `rgb(${v + 6},${v},${v - 8})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
  const s0 = w * .12, s1 = w * .88; g.fillStyle = '#9b978f'; g.fillRect(s0, h * .3, s1 - s0, h * .4); g.fillStyle = '#86827a'; g.fillRect(s0, h * .62, s1 - s0, h * .08);
  for (let i = 0; i < 120; i++) { const v = 130 + r() * 40 | 0; g.fillStyle = `rgb(${v},${v - 2},${v - 6})`; g.fillRect(s0 + r() * (s1 - s0), h * .3 + r() * h * .4, 1, 1); } }, true);
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const bahnSchotterMat = new THREE.MeshLambertMaterial({ map: bahnTex, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
// Gleisbett aus der Nähe (Shader statt der 64er-Kachel): gebrochener Schotter Stein für Stein mit eigener Neigung und Farbe, Betonschwellen mit Schienenbefestigung, Rostbraun an den Schienen.
// uv.x trägt die Spurweite mit (10 · Spur in cm + 2 + Lage 0–1 quer), uv.y zählt Schwellen (0,6 m). Ab rund 3 cm je Bildpunkt (Handy 1,4 cm) Mittelwerte. Farben und Formen genähert.
bahnSchotterMat.onBeforeCompile = sh => {
  sh.vertexShader = 'varying vec2 vGw, vGu;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n  vGw = position.xz + vec2(0.0, position.y); vGu = uv;');
  sh.fragmentShader = `varying vec2 vGw, vGu; float glH(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec4 glStein(vec2 p) { vec2 i = floor(p), f = fract(p), r1 = vec2(0.0), z = vec2(0.0); float d1 = 9.0, d2 = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), o = vec2(glH(i + g), glH(i + g + 57.3)), r = g + o - f; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; r1 = r; z = i + g; } else if (d < d2) d2 = d; }
      return vec4(-r1 * .7 + (vec2(glH(z + 11.7), glH(z + 23.1)) - .5) * 1.5, glH(z + 31.9), sqrt(d2) - sqrt(d1)); }\n` +
  sh.fragmentShader.replace('#include <map_fragment>', `
    vec2 glN = vec2(0.0); { float sp = floor(vGu.x / 10.0) * .01, u = vGu.x - floor(vGu.x / 10.0) * 10.0 - 2.0, Ls = sp + 1.1, a = (u - .5) * Ls / .76, px = max(length(dFdx(vGw)), length(dFdy(vGw))) * .7, fern = smoothstep(${coarse ? '.005, .014' : '.010, .034'}, px), g2 = sp * .5 + .035, ds = abs(abs(a) - g2);
      vec4 st = vec4(0.0, 0.0, .5, .3); if (fern < 1.0) st = glStein(vGw / .046);
      vec3 c = mix(vec3(.125, .120, .110), vec3(.31, .30, .28), mix(st.z * st.z, .33, fern)) * mix((.22 + .86 * smoothstep(.02, .34, st.w)) * (1.0 + .42 * dot(st.xy, vec2(.55, .45))), .74, fern); glN = st.xy * 1.25 * (1.0 - fern); c *= 1.0 + .7 * (glH(floor(vGw / .05)) - .5) * fern * (1.0 - smoothstep(.016, .05, px));                                    // weiter weg nur noch Korn
      float rost = exp(-ds * ds * 16.0) * .7 + .10; c *= mix(vec3(1.0), vec3(.80, .60, .46), rost);
      if (u > .07 && u < .93) { float al = abs(fract(vGu.y) - .5) * .6, d = max(al - .13, abs(a) - Ls * .5), s = clamp(-(d + (st.z - .35) * .05 * (1.0 - fern)) / max(px, .004) + .5, 0.0, 1.0), fl = glH(floor(vGw / .013)), sch = glH(vec2(floor(vGu.y), sp * 7.0));      // Schwelle, einzelne Steine liegen auf dem Rand
        vec3 b = vec3(.335, .32, .295) * (.82 + .26 * sch) * mix(.93 + .14 * fl, 1.0, smoothstep(.004, .012, px)) * (1.0 - .35 * smoothstep(-.035, .0, d)); b *= mix(vec3(1.0), vec3(.72, .52, .39), exp(-ds * ds * 30.0) * .8);
        float bf = step(.05, ds) * step(ds, .15) * step(al, .075); b = mix(b, vec3(.085, .066, .052) * (.7 + .9 * step(length(vec2(ds - .10, al)), .022)), bf * (1.0 - .5 * fern));                                                   // Klemmen mit Schraube
        c = mix(c, b, s); glN *= 1.0 - s; }
      c = mix(c, vec3(.085, .055, .038), smoothstep(.085, .065, ds) * step(.07, u) * step(u, .93));                                                                                   // Schienenfuss
      diffuseColor.rgb = c; }`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n    normal = normalize(normal + (viewMatrix * vec4(glN.x, 0.0, glN.y, 0.0)).xyz);'); };
bahnSchotterMat.customProgramCacheKey = () => 'gleisbett1';
const bahnStahlMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
// Schienenkopf (#b8bbbd) blank gefahren: spiegelt den Himmel, vor allem flach gesehen
bahnStahlMat.onBeforeCompile = sh => { const k = new THREE.Color('#b8bbbd'); sh.uniforms.glTop = skyU.top; sh.uniforms.glHor = skyU.hor;
  sh.fragmentShader = 'uniform vec3 glTop, glHor;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
    if (distance(vColor, vec3(${k.r.toFixed(5)}, ${k.g.toFixed(5)}, ${k.b.toFixed(5)})) < .002) { vec3 vd = normalize(vViewPosition), rf = reflect(-vd, normal); float ry = dot(rf, viewMatrix[1].xyz), fr = pow(1.0 - abs(dot(normal, vd)), 4.0); outgoingLight = mix(outgoingLight * .42, mix(glHor, glTop, clamp(ry * 1.4, 0.0, 1.0)) * .9, .22 + .6 * fr); }
    #include <opaque_fragment>`); };
bahnStahlMat.customProgramCacheKey = () => 'gleisstahl1';
// Schienen und Platten in der Fahrbahn: gleiches Material, Tiefe so gerechnet, als lägen sie 7 cm höher. Der Belag folgt dem Gelände nur auf einige cm genau, sonst verschwänden sie stellenweise darunter
const bahnRilleMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
bahnRilleMat.onBeforeCompile = sh => { bahnStahlMat.onBeforeCompile(sh); sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    { float l = length(mvPosition.xyz), st = abs(dot(mvPosition.xyz / l, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)), v = min(.07 / max(st, .05), l * .4); vec4 q = projectionMatrix * vec4(mvPosition.xyz * (1.0 - v / l), 1.0); gl_Position.z = q.z / q.w * gl_Position.w; }`); };
bahnRilleMat.customProgramCacheKey = () => 'gleisrille1';
const bahnSteigMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12 });   // Bahnsteigwände, Kanten und Linien: vor dem Belag (zRoadMat 0)
const bahnDrahtMat = new THREE.LineBasicMaterial({ color: 0x3a3c3e });
const BAHN_FK = (cx, cz) => cx + ',' + cz;
// Vorlagen für Signale und Prellböcke (Vorderseite +z, zum Zug), erst beim ersten Gebrauch gebaut; Formen und Farben genähert (Lichtsignale, oberes Licht grün)
const bahnSigMat = new THREE.MeshLambertMaterial({ vertexColors: true });
let _bahnSigV = null;
function bahnSigV() { if (_bahnSigV) return _bahnSigV; const V = {}, B = (w, h, d, x, y, z, c) => [new THREE.BoxGeometry(w, h, d), c, TM(x, y, z)], L = (x, y, c) => [new THREE.CylinderGeometry(.09, .09, .04, 10), c, TM(x, y, .08, 1, 1, 1, Math.PI / 2, 0, 0)];
  const mk = (k, parts) => { const g = merge(parts); V[k] = [g.attributes.position.array, g.attributes.normal.array, g.attributes.color.array]; };
  const grau = '#7d8287', schwarz = '#1d1f21', aus = '#3a3a3a';
  mk('haupt', [B(.16, 4.8, .16, 0, 2.4, -.1, grau), B(.7, 1.45, .1, 0, 4.45, 0, schwarz), L(0, 4.95, '#3ce070'), L(0, 4.6, aus), L(0, 4.25, aus), L(0, 3.9, aus), B(.9, .05, .5, 0, 3.6, -.1, grau)]);   // Hauptsignal mit Bühne
  mk('vor', [B(.14, 3.4, .14, 0, 1.7, -.1, grau), B(.7, .7, .1, 0, 3.15, 0, schwarz), L(-.17, 3.3, '#3ce070'), L(.17, 3.0, aus), B(.6, .1, .03, 0, 2.6, .06, '#f2f2ee')]);   // Vorsignal
  mk('zwerg', [B(.45, .65, .3, 0, .33, 0, schwarz), L(-.12, .52, '#e8e8e4'), L(.12, .52, '#e8e8e4'), L(0, .3, aus)]);   // Zwergsignal
  const sb = []; for (let k = 0; k < 6; k++) sb.push(B(.4, .32, .14, -1 + k * .4, .8, 0, k % 2 ? '#f4f4f2' : '#c4232b'));
  mk('prellbock', [B(.18, 1.0, .18, -.75, .5, -.4, '#4a4d50'), B(.18, 1.0, .18, .75, .5, -.4, '#4a4d50'), B(.12, .12, 1.2, -.75, .3, -.9, '#4a4d50'), B(.12, .12, 1.2, .75, .3, -.9, '#4a4d50'), ...sb]);   // Prellbock: Stahlrahmen, rot-weisser Balken
  for (const k of ['haupt', 'vor', 'zwerg', 'prellbock']) if (MOEB_V['bahn_' + k]) V[k] = MOEB_V['bahn_' + k];   // aus Blender (moebel.js, moebBlender), sonst die Kisten oben
  return _bahnSigV = V; }
function bahnRegion(ix, iz, d) { BAHN.R.set(ix + '_' + iz, true); if (!d) return; gleisRund(d);
  const x0 = ix * REG, z0 = iz * REG, neu = new Set();
  for (let bi = 0; bi < (d.b || []).length; bi++) { const e = d.b[bi], n = (e.length - 1) / 2; if (n < 3) continue;   // Bahnsteige: Umriss, Höhe über Schienenoberkante, Stationsname (bn)
    const sig = 'b' + n + ',' + Math.round(x0 * 10 + e[1]) + ',' + Math.round(z0 * 10 + e[2]); if (BAHN.S.has(sig)) continue; BAHN.S.add(sig);
    const R = new Float64Array(n * 2); let xa = 1e9, za = 1e9, xb = -1e9, zb = -1e9, mx = 0, mz = 0;
    for (let i = 0; i < n; i++) { const x = x0 + e[1 + i * 2] / 10, z = z0 + e[2 + i * 2] / 10; R[i * 2] = x; R[i * 2 + 1] = z; xa = Math.min(xa, x); xb = Math.max(xb, x); za = Math.min(za, z); zb = Math.max(zb, z); mx += x / n; mz += z / n; }
    const p = { h: e[0] / 100, R, n, xa, za, xb, zb, top: undefined, name: (d.bn || [])[bi] || '' };
    for (let gx = Math.floor(xa / 40); gx <= Math.floor(xb / 40); gx++) for (let gz = Math.floor(za / 40); gz <= Math.floor(zb / 40); gz++) { const k = GK(gx, gz); let a = BAHN.B.get(k); if (!a) BAHN.B.set(k, a = []); a.push(p); }
    const k = BAHN_FK(Math.floor(mx / BAHN_F), Math.floor(mz / BAHN_F)); let a = BAHN.ZB.get(k); if (!a) BAHN.ZB.set(k, a = []); a.push(p); neu.add(k); }
  for (const e of d.s || []) { const x = x0 + e[1] / 10, z = z0 + e[2] / 10, sig = 's' + Math.round(x * 10) + ',' + Math.round(z * 10); if (BAHN.S.has(sig)) continue; BAHN.S.add(sig);   // Signale und Prellböcke
    const k = BAHN_FK(Math.floor(x / BAHN_F), Math.floor(z / BAHN_F)); let a = BAHN.ZS.get(k); if (!a) BAHN.ZS.set(k, a = []); a.push([e[0], x, z, e[3] / 1000, e[4]]); neu.add(k); }
  for (const e of d.g || []) { const n = (e.length - 2) / 2; if (n < 2) continue;
    const sig = e[0] + ',' + (e.n0 || n) + ',' + Math.round(x0 * 10 + e[2]) + ',' + Math.round(z0 * 10 + e[3]) + ',' + Math.round(x0 * 10 + e[e.length - 2]) + ',' + Math.round(z0 * 10 + e[e.length - 1]);
    if (BAHN.S.has(sig)) continue; BAHN.S.add(sig);                    // Gleise über eine Regionsgrenze stehen in beiden Dateien
    const P = new Float64Array(n * 2), cum = new Float64Array(n); for (let i = 0; i < n; i++) { P[i * 2] = x0 + e[2 + i * 2] / 10; P[i * 2 + 1] = z0 + e[3 + i * 2] / 10; if (i) cum[i] = cum[i - 1] + Math.hypot(P[i * 2] - P[i * 2 - 2], P[i * 2 + 1] - P[i * 2 - 1]); }
    const w = { fl: e[0], spur: e[1] / 1000, P, cum, n }; for (const q of [0, 1]) { const k = bahnEK(w, q); let a = BAHN.EN.get(k); if (!a) BAHN.EN.set(k, a = []); a.push(w, q); } zugGleis(w);                 // auch ins Knotenverzeichnis der fahrenden Züge (zuege.js)
    for (let i = 0; i < n - 1; i++) { const k = BAHN_FK(Math.floor((P[i * 2] + P[i * 2 + 2]) / 2 / BAHN_F), Math.floor((P[i * 2 + 1] + P[i * 2 + 3]) / 2 / BAHN_F)); let a = BAHN.Z.get(k); if (!a) BAHN.Z.set(k, a = []); a.push(w, i); neu.add(k);
      if (!(e[0] & 4)) for (let gx = Math.floor((Math.min(P[i * 2], P[i * 2 + 2]) - 2.6) / 40); gx <= Math.floor((Math.max(P[i * 2], P[i * 2 + 2]) + 2.6) / 40); gx++) for (let gz = Math.floor((Math.min(P[i * 2 + 1], P[i * 2 + 3]) - 2.6) / 40); gz <= Math.floor((Math.max(P[i * 2 + 1], P[i * 2 + 3]) + 2.6) / 40); gz++) { const gk = GK(gx, gz); let l = BAHN.G.get(gk); if (!l) BAHN.G.set(gk, l = []); l.push(w, i); } } }
  for (const k of neu) { const c = BAHN.F.get(k); if (c) bahnFrei(c); } ZUG.ver++; }  // schon gebaute Felder mit neuen Gleisen neu bauen; Gleisenden der Züge neu prüfen
// Bahnübergang: Das Gleis sinkt auf 22 m davor sanft um 23 cm auf die Höhe der Fahrbahn (statt am Strassenrand abzufallen). w.sk: Absenkung alle 3 m, neu, sobald eine Region bereit ist oder Gleise dazukommen (_bahnV)
const bahnEK = (w, e) => { const j = e ? w.n * 2 - 2 : 0; return Math.round(w.P[j] * 10) + ',' + Math.round(w.P[j + 1] * 10); };
function bahnFahrbahn(w, s) { const c = w.cum, P = w.P; let a = 0, b = w.n - 2; while (a < b) { const m = (a + b + 1) >> 1; if (c[m] <= s) a = m; else b = m - 1; } const l = c[a + 1] - c[a] || 1, u = clamp((s - c[a]) / l, 0, 1), dx = P[a * 2 + 2] - P[a * 2], dz = P[a * 2 + 3] - P[a * 2 + 1]; return bahnBuendig(w, P[a * 2] + dx * u, P[a * 2 + 1] + dz * u, dx / l, dz / l); }
// Abstand vom Ende e des Gleises w zum nächsten Übergang auf den anschliessenden Gleisen (bis rest Meter)
function bahnUebAb(w, e, rest, tief) { let b = 99; const A = BAHN.EN.get(bahnEK(w, e)); if (!A || rest <= 0) return b; for (let q = 0; q < A.length; q += 2) { const v = A[q], f = A[q + 1]; if (v === w || v.fl & 5) continue; const L = v.cum[v.n - 1]; let da = false; for (let s = 0; s <= Math.min(L, rest); s += 3) if (bahnFahrbahn(v, f ? L - s : s)) { b = Math.min(b, s); da = true; break; } if (!da && L < rest && tief < 5) b = Math.min(b, L + bahnUebAb(v, f ? 0 : 1, rest - L, tief + 1)); } return b; }
function bahnSenke(w, s) { if (w.fl & 5) return 0; if (w.skV !== _bahnV) { w.skV = _bahnV; const L = w.cum[w.n - 1], m = Math.max(1, Math.ceil(L / 3)), A = new Float32Array(m + 1).fill(99); for (let k = 0; k <= m; k++) if (bahnFahrbahn(w, L * k / m)) A[k] = 0; for (const e of [0, 1]) { const k = e ? m : 0; if (A[k]) A[k] = bahnUebAb(w, e, 25, 0); } const da = A.some(a => a < 25);
    if (!da) w.sk = null; else { const d = L / m; for (let k = 1; k <= m; k++) A[k] = Math.min(A[k], A[k - 1] + d); for (let k = m - 1; k >= 0; k--) A[k] = Math.min(A[k], A[k + 1] + d); for (let k = 0; k <= m; k++) A[k] = -.23 * (1 - sstep(3, 25, A[k])); w.sk = A; } }
  if (!w.sk) return 0; const m = w.sk.length - 1, f = clamp(s / (w.cum[w.n - 1] || 1), 0, 1) * m, k = Math.min(m - 1, f | 0); return w.sk[k] + (w.sk[k + 1] - w.sk[k]) * (f - k); }
function bahnY(w, s, x, z) { const pt = feinN ? bahnPortale(w) : null; if (pt && pt[0] && pt[1] && w.cum[w.n - 1] < 30) return pt[0].y + (pt[1].y - pt[0].y) * s / (w.cum[w.n - 1] || 1);   // kurzes Stück zwischen Portal und Brücke
  if (!(w.fl & 1)) return (pt && (pt[0] || pt[1]) ? strH(x, z) : H(x, z)) + bahnSenke(w, s);         // Brücke: gerade zwischen den Geländehöhen ihrer Enden; Gleis am Tunnelportal: Fahrbahn statt Berg (src/portale.js)
  if (w.ya === undefined || w.yv !== feinN || w.yz !== _bahnV) { const q = BR.K.get(bahnEK(w, 0) + '|' + bahnEK(w, 1)), fr = e => { const A = BAHN.EN.get(bahnEK(w, e)) || []; for (let i = 0; i < A.length; i += 2) if (A[i] !== w && !(A[i].fl & 1)) return true; return !(q && q.length > 1); }, my = q && q.length > 1 ? q : null; w.hb = my ? my[3] : 0;   // Brücke: gemessene Höhe (src/bruecke.js); am freien Ende das Gelände der Strecke davor
    w.yv = feinN; w.yz = _bahnV; const u = e => -.23 * (1 - sstep(3, 25, bahnUebAb(w, e, 25, 0))); w.ya = pt && pt[0] ? pt[0].y : fr(0) ? H(w.P[0], w.P[1]) + u(0) : my[1]; w.yb = pt && pt[1] ? pt[1].y : fr(1) ? H(w.P[w.n * 2 - 2], w.P[w.n * 2 - 1]) + u(1) : my[2]; }
  const v = clamp(s / (w.cum[w.n - 1] || 1), 0, 1); return w.ya + (w.yb - w.ya) * v + (w.hb ? w.hb * 4 * v * (1 - v) : 0); }
function bahnBuendig(w, x, z, tx, tz) { if (w.fl & 4) return !(w.fl & 1) || brOben(x, z) !== null; if (w.fl & 1) return false;   // Strassenbahn immer, sonst nur auf der Fahrbahn (Bahnübergang)
  const r = nearRoad(x, z, 9, 9, true); if (!r) return false; const ne = tx !== undefined && Math.abs(r.tx * tx + r.tz * tz) > .85; if (r.d > r.rd.w / 2 + (tx !== undefined && !ne && r.rd.cls >= 1 && r.rd.cls <= 4 && wiDichte(x, z) > 60 ? 2 : .7)) return false; return !(ne && (r.rd.cls >= 6 || r.d > r.rd.w / 2 + .2)); }   // quer im Ort: samt Trottoir; ein Gleis neben einem Weg oder einer Strasse behält sein Schotterbett
function bahnStrasseY(x, z, w) { if (w && w.fl & 1) { const y = brOben(x, z); if (y !== null) return y + .03; } const h = H(x, z); return Math.max(ground(x, z, h + .4) - .088, h + .19); }   // über dem Fahrbahnband (Gelände + 0,13–0,17 m), unter den Markierungen (+0,22 m)
function bahnMastOrt(x, z, nx, nz, off) {                                // Mast neben dem Gleis, auf der Seite mit Platz: nicht auf einem Nachbargleis und nicht in einer Strasse (höchstens 10 m weiter); [x, z, Abstand, Seite]
  for (let k = 0; k <= 20; k++) for (const sg of [1, -1]) { const o = off + k * .5, mx = x + nx * o * sg, mz = z + nz * o * sg; if (bahnBesetzt(mx, mz, 1.9)) continue; const r = nearRoad(mx, mz, 9, 8, true); if (!r || r.d > r.rd.w / 2 + .4) return [mx, mz, o, sg]; }
  return null; }
function bahnMastBr(x, z, nx, nz, hw) {                                   // auf der Bahnbrücke: aussen am Rand des Überbaus, nicht zwischen den Gleisen (Konsole, wie üblich)
  for (let k = 0; k <= 20; k++) for (const sg of [1, -1]) { const o = hw + .14 + k * .5; if (!bahnBesetzt(x + nx * o * sg, z + nz * o * sg, hw + .05)) return [x + nx * o * sg, z + nz * o * sg, o, sg]; }
  return null; }
function bahnBesetzt(x, z, d) { const L = BAHN.G.get(GK(Math.floor(x / 40), Math.floor(z / 40))); if (L) for (let q = 0; q < L.length; q += 2) { const P = L[q].P, i = L[q + 1], x1 = P[i * 2], z1 = P[i * 2 + 1], dx = P[i * 2 + 2] - x1, dz = P[i * 2 + 3] - z1, t = clamp(((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(x - x1 - dx * t, z - z1 - dz * t) < d) return true; } return false; }
function bahnTop(p) { if (p.top !== undefined) return p.top;            // Bahnsteig waagrecht: Median des Geländes längs des Umrisses + Schienenoberkante (0,42 m) + Bahnsteighöhe
  const Y = []; for (let i = 0; i < p.n; i++) { const ax = p.R[i * 2], az = p.R[i * 2 + 1], bx = p.R[(i + 1) % p.n * 2], bz = p.R[(i + 1) % p.n * 2 + 1], m = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 10)); for (let k = 0; k < m; k++) Y.push(H(ax + (bx - ax) * k / m, az + (bz - az) * k / m)); }
  Y.sort((a, b) => a - b); return p.top = Y[Y.length >> 1] + .42 + p.h; }
// Tramhaltestelle: Liegt am Steig nur ein Tramgleis, ist es eine Haltekante in der Strasse, 25 cm über der Fahrbahn und mit deren Gefälle (Masse genähert), ohne Sicherheitslinie und Bahnhofschild
function bahnTram(p) { if (p.tram !== undefined) return p.tram; let t = 0, b = 0;
  for (let i = 0; i < p.n; i++) { const ax = p.R[i * 2], az = p.R[i * 2 + 1], bx = p.R[(i + 1) % p.n * 2], bz = p.R[(i + 1) % p.n * 2 + 1], m = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 6));
    for (let k = 0; k < m; k++) { const x = ax + (bx - ax) * (k + .5) / m, z = az + (bz - az) * (k + .5) / m, cx = Math.floor(x / BAHN_F), cz = Math.floor(z / BAHN_F); let d0 = 6, fl = -1;
      for (let a = cx - 1; a <= cx + 1; a++) for (let c = cz - 1; c <= cz + 1; c++) { const L = BAHN.Z.get(BAHN_FK(a, c)) || []; for (let q = 0; q < L.length; q += 2) { const P = L[q].P, j = L[q + 1], x1 = P[j * 2], z1 = P[j * 2 + 1], dx = P[j * 2 + 2] - x1, dz = P[j * 2 + 3] - z1, u = clamp(((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = Math.hypot(x - x1 - dx * u, z - z1 - dz * u); if (d < d0) { d0 = d; fl = L[q].fl; } } }
      if (fl >= 0) fl & 4 ? t++ : b++; } }
  return p.tram = t > b; }
const bahnTopBei = (p, x, z) => bahnTram(p) ? H(x, z) + .42 : bahnTop(p);
function bahnInnen(p, x, z) { let c = false; for (let i = 0, j = p.n - 1; i < p.n; j = i++) { const xi = p.R[i * 2], zi = p.R[i * 2 + 1], xj = p.R[j * 2], zj = p.R[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; }
function bahnBoden(x, z, y) { const a = BAHN.B.get(GK(Math.floor(x / 40), Math.floor(z / 40))); if (!a) return -1e9; let g = -1e9;   // für ground(): auf dem Bahnsteig stehen
  for (const p of a) { if (x < p.xa || x > p.xb || z < p.za || z > p.zb || !bahnInnen(p, x, z)) continue; const t = bahnTopBei(p, x, z); if (y >= t - 2.6 && t - .1 > g) g = t - .1; }
  return g; }
// Auf dem Gleisbett stehen statt darin zu versinken: Krone 0,25 m über dem Gelände, Böschung 0,9 m breit. Auch auf Bahnbrücken. An Bahnübergängen gilt die Fahrbahn.
function bahnBett(x, z, y) { const L = BAHN.G.get(GK(Math.floor(x / 40), Math.floor(z / 40))); let g = -1e9; if (!L) return g;
  for (let q = 0; q < L.length; q += 2) { const w = L[q], i = L[q + 1], P = w.P, ax = P[i * 2], az = P[i * 2 + 1], dx = P[i * 2 + 2] - ax, dz = P[i * 2 + 3] - az, l2 = dx * dx + dz * dz || 1, u = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), d = Math.hypot(x - ax - dx * u, z - az - dz * u), hw = (w.spur + 1.1) / 1.52; if (d > hw + .8) continue;
    const t = bahnY(w, w.cum[i] + u * Math.sqrt(l2), x, z) + (d <= hw ? .25 : .25 - (d - hw) * .555); if (t - .1 <= g || y < t - 2.6) continue; if (bahnBuendig(w, x, z)) continue; g = t - .1; }
  return g; }
bodenHook = (x, z, y) => Math.max(bahnBoden(x, z, y), bahnBett(x, z, y));
const sgn = (a, b, c) => (b.y - a.y) * (c.x - a.x) - (b.x - a.x) * (c.y - a.y) > 0;                                                 // Dreieck (x, z) von oben gesehen richtig herum?
function bahnZelle(c) { const SP = [], SU = [], TP = [], TC = [], D = [], ms = [], ox = c.x0, oz = c.z0, FP = { P: [], N: [], C: [] }, BP = [], BC = [], BO = [];   // FP: Fahrleitungsmasten aus Blender; BP/BC: Bahnsteigwände und -kanten, BO: Bahnsteigbelag
  const tri = (A, B, C, col) => { TP.push(A[0] - ox, A[1], A[2] - oz, B[0] - ox, B[1], B[2] - oz, C[0] - ox, C[1], C[2] - oz); for (let k = 0; k < 3; k++) TC.push(col.r, col.g, col.b); };
  const quad = (A, B, C, D4, col) => { tri(A, B, C, col); tri(A, C, D4, col); };
  const RP = [], RC = [], rquad = (A, B, C, D4, col) => { for (const p of [A, B, C, A, C, D4]) { RP.push(p[0] - ox, p[1], p[2] - oz); RC.push(col.r, col.g, col.b); } };   // Rillenschienen und Platten in der Fahrbahn (bahnRilleMat)
  const squad = (A, B, C, D4, ua, ub, va, vb) => { for (const [p, u, v] of [[A, ua, va], [B, ub, va], [C, ub, vb], [A, ua, va], [C, ub, vb], [D4, ua, vb]]) { SP.push(p[0] - ox, p[1], p[2] - oz); SU.push(u, v); } };
  const KOPF = new THREE.Color('#b8bbbd'), FLANKE = new THREE.Color('#6a4b3b'), MAST = new THREE.Color('#8e9296'), STEIN = new THREE.Color('#b5a78e'), RILLE = new THREE.Color('#141517'), LIPPE = new THREE.Color('#77797b'), FUGE = new THREE.Color('#1f2022'), PLATTE = new THREE.Color('#4b4b49');
  if (c.sig && c.sig.length) { const V = bahnSigV(), SI = [];                                                                                // Signale neben dem Gleis, zum Zug gedreht; Prellbock am Gleisende
    for (const [typ, x, z, h, sd] of c.sig) { const dx = Math.cos(h), dz = Math.sin(h), a = Math.atan2(-dx, -dz);
      if (typ === 5) { const px = x - dx * .8, pz = z - dz * .8; SI.push(['prellbock', px, H(px, pz) + .25, pz, a]); continue; }
      const o = typ === 3 ? 1.6 : 2.4, px = x - dz * o * sd, pz = z + dx * o * sd; SI.push([typ === 1 ? 'haupt' : typ === 2 ? 'vor' : 'zwerg', px, H(px, pz), pz, a]); }
    let n = 0; for (const it of SI) n += V[it[0]][0].length; const Pp = new Float32Array(n), Nn = new Float32Array(n), Cc = new Float32Array(n); let o = 0;
    for (const [k, x, y, z, a] of SI) { const [vp, vn, vc] = V[k], cs = Math.cos(a), sn = Math.sin(a), X = x - ox, Z = z - oz;
      for (let i = 0; i < vp.length; i += 3, o += 3) { const px = vp[i], pz = vp[i + 2], nx = vn[i], nz = vn[i + 2]; Pp[o] = X + px * cs + pz * sn; Pp[o + 1] = y + vp[i + 1]; Pp[o + 2] = Z - px * sn + pz * cs;
        Nn[o] = nx * cs + nz * sn; Nn[o + 1] = vn[i + 1]; Nn[o + 2] = -nx * sn + nz * cs; Cc[o] = vc[i]; Cc[o + 1] = vc[i + 1]; Cc[o + 2] = vc[i + 2]; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Pp, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.BufferAttribute(Cc, 3));
    const m = new THREE.Mesh(g, bahnSigMat); m.position.set(ox, 0, oz); m.castShadow = !coarse; m.receiveShadow = true; ms.push(m); }
  const L = c.segs; for (let q = 0; q < L.length; q += 2) { const w = L[q], i = L[q + 1], P = w.P;
    const ax = P[i * 2], az = P[i * 2 + 1], bx = P[i * 2 + 2], bz = P[i * 2 + 3], len = Math.hypot(bx - ax, bz - az); if (len < .05) continue;
    const tx = (bx - ax) / len, tz = (bz - az) / len, nx = -tz, nz = tx, g2 = w.spur / 2 + .035, Ls = w.spur + 1.1, Wt = Ls / .76, np = Math.max(1, Math.ceil(len / 3));
    for (let k = 0; k < np; k++) { const s0 = w.cum[i] + len * k / np, s1 = w.cum[i] + len * (k + 1) / np, x0 = ax + tx * len * k / np, z0 = az + tz * len * k / np, x1 = ax + tx * len * (k + 1) / np, z1 = az + tz * len * (k + 1) / np;
      const xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, flush = bahnBuendig(w, xm, zm, tx, tz);
      let y0, y1, top;
      if (flush) { y0 = bahnStrasseY(x0, z0, w); y1 = bahnStrasseY(x1, z1, w); top = 0; }   // Rillenschiene bündig in der Fahrbahn
      else { y0 = bahnY(w, s0, x0, z0); y1 = bahnY(w, s1, x1, z1); top = .27;
        const bF = w.fl & 1 ? .55 : .9, P0 = (o, h) => [x0 + nx * o, y0 + h, z0 + nz * o], P1 = (o, h) => [x1 + nx * o, y1 + h, z1 + nz * o], v0 = s0 / .6, v1 = s1 / .6, us = Math.round(w.spur * 100) * 10 + 2;
        squad(P0(-Wt / 2, .25), P0(Wt / 2, .25), P1(Wt / 2, .25), P1(-Wt / 2, .25), us, us + 1, v0, v1);                                    // Schotterkrone mit Schwellen
        squad(P0(-Wt / 2 - bF, -.25), P0(-Wt / 2, .25), P1(-Wt / 2, .25), P1(-Wt / 2 - bF, -.25), us, us + .06, v0, v1);                      // Böschungen bis unter das Gelände
        squad(P0(Wt / 2, .25), P0(Wt / 2 + bF, -.25), P1(Wt / 2 + bF, -.25), P1(Wt / 2, .25), us + .94, us + 1, v0, v1);
      }                                                                  // Tragwerk der Brücken: src/bruecke.js (brBahn)
      const P0 = (o, h) => [x0 + nx * o, y0 + h, z0 + nz * o], P1 = (o, h) => [x1 + nx * o, y1 + h, z1 + nz * o], rh = flush ? .004 : .15;
      const schienen = w.fl & 32 && !flush ? [-g2, g2, 0] : [-g2, g2];
      for (const o of schienen) { const a = o - .035, b = o + .035;                                                                 // Schiene: Kopf und beide Flanken
        if (!flush) quad(P0(a, top + rh), P0(b, top + rh), P1(b, top + rh), P1(a, top + rh), KOPF);
        if (!flush) { quad(P0(a, top), P0(a, top + rh), P1(a, top + rh), P1(a, top), FLANKE); quad(P0(b, top + rh), P0(b, top), P1(b, top), P1(b, top + rh), FLANKE); } }
      if (flush) for (const o of [-g2, g2]) { const si = o < 0 ? 1 : -1, y = top + rh, Q = (a, b, c) => rquad(P0(o + si * a, y), P0(o + si * b, y), P1(o + si * b, y), P1(o + si * a, y), c);      // Rillenschiene: Fahrkopf, Rille und Lippe zur Gleismitte, beidseitig vergossene Fuge
        Q(-.03, .03, KOPF); Q(.03, .068, RILLE); if (!coarse) { Q(.068, .086, LIPPE); Q(-.055, -.03, FUGE); Q(.086, .11, FUGE); } }
      if (flush && !(w.fl & 4)) { const l = (s1 - s0), m = Math.max(1, Math.round(l / .9)), y = top - .004; for (let q = 0; q < m; q++) for (const [a, b] of [[-g2 - .62, -g2 - .06], [-g2 + .12, -.012], [.012, g2 - .12], [g2 + .06, g2 + .62]]) { const u0 = (q + .012) / m, u1 = (q + .988) / m, V = (o, u) => [x0 + (x1 - x0) * u + nx * o, y0 + (y1 - y0) * u + y, z0 + (z1 - z0) * u + nz * o], t = .85 + .3 * h2(Math.round((s0 + l * q / m) * 7), Math.round(a * 40) + 50); rquad(V(a, u0), V(b, u0), V(b, u1), V(a, u1), { r: PLATTE.r * t, g: PLATTE.g * t, b: PLATTE.b * t }); } }   // Bahnübergang: Gummi- oder Betonplatten zwischen und neben den Schienen (genähert)
      if (w.fl & 2) { const hd = (w.fl & 4 ? 5.8 : 5.5) + top + rh; D.push(x0 - ox, y0 + hd, z0 - oz, x1 - ox, y1 + hd, z1 - oz);       // Fahrdraht über der Gleismitte
        if (!(w.fl & 4)) D.push(x0 + nx * .0 - ox, y0 + hd + 1.2, z0 - oz, x1 - ox, y1 + hd + 1.2, z1 - oz); } }                   // Tragseil (genähert parallel)
    if (w.fl & 2) { const ab = w.fl & 4 ? 40 : 55, off = w.fl & 4 ? Ls / 2 + 2.6 : Ls / 2 + 1.7;                                       // Masten in festem Abstand ab Gleisanfang
      for (let s = Math.ceil(w.cum[i] / ab) * ab; s < w.cum[i] + len; s += ab) { const t = (s - w.cum[i]) / len, gx = ax + (bx - ax) * t, gz = az + (bz - az) * t, aufB = w.fl & 4 && w.fl & 1 && bahnBuendig(w, gx, gz), frei = !aufB && w.fl & 1, mo = aufB ? brMast(gx, gz, nx, nz) : frei ? bahnMastBr(gx, gz, nx, nz, w.spur > 1.2 ? 2.35 : 2.05) : bahnMastOrt(gx, gz, nx, nz, off); if (!mo) continue;   // Tram auf einer Strassenbrücke: Mast am Rand der Brücke
        const [mx, mz, mo2, sg] = mo, qx = nx * sg, qz = nz * sg, flushG = bahnBuendig(w, gx, gz), yg = flushG ? bahnStrasseY(gx, gz, w) : bahnY(w, s, gx, gz) + .27;
        const yb = aufB ? yg - .1 : frei ? yg - 1.3 : H(mx, mz) - .1, yt = yg + (w.fl & 4 ? 6.0 : 7.0);
        const m0 = [mx - tx * .11 - nx * .11, 0, mz - tz * .11 - nz * .11], e = (p, dx, dz, y) => [p[0] + dx, y, p[2] + dz];
        const A = e(m0, 0, 0, yb), B = e(m0, tx * .22, tz * .22, yb), C = e(m0, tx * .22 + nx * .22, tz * .22 + nz * .22, yb), D4 = e(m0, nx * .22, nz * .22, yb), up = p => [p[0], yt, p[2]];
        const ya = yt - .9, cx0 = mx - qx * mo2, cz0 = mz - qz * mo2, FM = MOEB_V.bahn_fl_mast, FA = MOEB_V.bahn_fl_ausleger;                // Ausleger bis über die Gleismitte
        if (FM && FA) { bahnVorlage(FP, FM, mx - ox, yb, mz - oz, -qx, -qz, yt - yb, 1); bahnVorlage(FP, FA, mx - ox, ya, mz - oz, -qx, -qz, 1, mo2); continue; }   // aus Blender: Mast auf die Höhe, Ausleger auf die Länge gestreckt
        quad(A, B, up(B), up(A), MAST); quad(B, C, up(C), up(B), MAST); quad(C, D4, up(D4), up(C), MAST); quad(D4, A, up(A), up(D4), MAST);   // Mast (Vierkant, verzinkt)
        quad([mx, ya, mz], [cx0, ya, cz0], [cx0, ya - .08, cz0], [mx, ya - .08, mz], MAST); quad([mx, ya + .5, mz], [cx0, ya - .05, cz0], [cx0, ya - .12, cz0], [mx, ya + .43, mz], MAST); } } }
  const BETON = new THREE.Color('#7b7a77'), WAND = new THREE.Color('#8f8c85'), KANTE = new THREE.Color('#cfccc3'), GRANIT = new THREE.Color('#a9a8a3');   // Belag asphaltgrau (genähert), Randsteine hell
  const TP0 = TP.length;
  for (const p of c.bst || []) { const tram = bahnTram(p), t = tram ? 0 : bahnTop(p), T = (x, z) => tram ? H(x, z) + .42 : t, V = []; let fl = 0; for (let i = 0; i < p.n; i++) { V.push(new THREE.Vector2(p.R[i * 2], p.R[i * 2 + 1])); const j = (i + 1) % p.n; fl += p.R[i * 2] * p.R[j * 2 + 1] - p.R[j * 2] * p.R[i * 2 + 1]; }
    const sg = fl > 0 ? 1 : -1;                                                                                   // Umlaufsinn: Innenseite links bzw. rechts der Kante   // Bahnsteig: Platte, Seitenwände bis unter das Gelände, helle Kante
    for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(V, [])) { const S = [sgn(V[a], V[b], V[d]) ? [V[a], V[b], V[d]] : [V[a], V[d], V[b]]]; while (S.length) { const q = S.pop(); if (tram) { const l = [0, 1, 2].map(i => q[i].distanceTo(q[(i + 1) % 3])), i = l.indexOf(Math.max(...l)); if (l[i] > 6) { const m = q[i].clone().add(q[(i + 1) % 3]).multiplyScalar(.5); S.push([q[i], m, q[(i + 2) % 3]], [m, q[(i + 1) % 3], q[(i + 2) % 3]]); continue; } }   // Haltekante: dem Gefälle der Strasse nach
        for (const v of q) BO.push(v.x - ox, T(v.x, v.y), v.y - oz); } }
    for (let i = 0; i < p.n; i++) { const ax = p.R[i * 2], az = p.R[i * 2 + 1], bx = p.R[(i + 1) % p.n * 2], bz = p.R[(i + 1) % p.n * 2 + 1], L = Math.hypot(bx - ax, bz - az), pn = feinN && (ptNahe(ax, az).length || ptNahe(bx, bz).length || ptNahe((ax + bx) / 2, (az + bz) / 2).length), m = Math.max(1, Math.ceil(L / (pn ? 1.2 : 5))), fuss = (x, z) => pn && ptVorOeffnung(x, z) ? T(x, z) - 1.1 : Math.min(T(x, z), H(x, z)) - .25;   // über der Öffnung einer Unterführung nur ein Randbalken
      const gl = !tram && L > 3 && bahnGleisNah((ax + bx) / 2 + (bz - az) / L * sg * 1.8, (az + bz) / 2 - (bx - ax) / L * sg * 1.8, 1.5);   // Kante zum Gleis: weisse Sicherheitslinie 0,9 m innerhalb
      for (let k = 0; k < m; k++) { const x0 = ax + (bx - ax) * k / m, z0 = az + (bz - az) * k / m, x1 = ax + (bx - ax) * (k + 1) / m, z1 = az + (bz - az) * (k + 1) / m;
        const t0 = T(x0, z0), t1 = T(x1, z1); quad([x0, t0, z0], [x1, t1, z1], [x1, fuss(x1, z1), z1], [x0, fuss(x0, z0), z0], WAND);
        const ix = -(bz - az) / L * sg * .3, iz = (bx - ax) / L * sg * .3; quad([x0, t0 + .006, z0], [x1, t1 + .006, z1], [x1 + ix, t1 + .006, z1 + iz], [x0 + ix, t0 + .006, z0 + iz], tram ? GRANIT : KANTE);   // helle Randsteine, 0,3 m
        if (gl) { const f0 = 2.83, f1 = 3.17; quad([x0 + ix * f0, t + .007, z0 + iz * f0], [x1 + ix * f0, t + .007, z1 + iz * f0], [x1 + ix * f1, t + .007, z1 + iz * f1], [x0 + ix * f1, t + .007, z0 + iz * f1], BAHN_SICHER); } } } }
  if (TP.length > TP0) { for (let i = TP0; i < TP.length; i++) { BP.push(TP[i]); BC.push(TC[i]); } TP.length = TC.length = TP0; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(BP, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(BC, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, bahnSteigMat); m.position.set(ox, 0, oz); m.receiveShadow = true; ms.push(m); }                       // Bahnsteige werfen keinen Schatten: sonst Streifen auf der eigenen Fläche
  if (BO.length) { const n = BO.length / 3, N = new Float32Array(n * 3), C = new Float32Array(n * 3), U = new Float32Array(n * 2); for (let i = 0; i < n; i++) { N[i * 3 + 1] = 1; C[i * 3] = BETON.r * 1.45; C[i * 3 + 1] = BETON.g * 1.45; C[i * 3 + 2] = BETON.b * 1.45; }   // Belag wie die Trottoirs (src/asphalt.js), Bild im Mittel 0,58
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(BO, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    const m = new THREE.Mesh(g, zRoadMat[0]); m.position.set(ox, 0, oz); m.receiveShadow = true; ms.push(m); }
  bahnStationsschilder(c, ms, quad);
  if (SP.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(SU, 2)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, bahnSchotterMat); m.position.set(ox, 0, oz); m.receiveShadow = true; ms.push(m); }
  if (TP.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(TP, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(TC, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, bahnStahlMat); m.position.set(ox, 0, oz); m.castShadow = true; m.receiveShadow = true; ms.push(m); }
  if (RP.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(RP, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(RC, 3)); const N = new Float32Array(RP.length); for (let q = 1; q < N.length; q += 3) N[q] = 1; g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    const m = new THREE.Mesh(g, bahnRilleMat); m.position.set(ox, 0, oz); m.receiveShadow = true; ms.push(m); }
  if (FP.P.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(FP.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(FP.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(FP.C, 3));
    const m = new THREE.Mesh(g, bahnSigMat); m.position.set(ox, 0, oz); m.castShadow = !coarse; m.receiveShadow = true; ms.push(m); }
  if (D.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(D, 3)); const m = new THREE.LineSegments(g, bahnDrahtMat); m.position.set(ox, 0, oz); m.frustumCulled = false; ms.push(m); }
  for (const m of ms) scene.add(m); c.ms = ms; }
// Vorlage [P, N, C] einsetzen: Ursprung (x, y, z), lokale z-Achse waagrecht nach (wx, wz), y um sy und z um sz gestreckt (Normalen entsprechend)
function bahnVorlage(F, V, x, y, z, wx, wz, sy, sz) { const [vp, vn, vc] = V, ux = wz, uz = -wx;   // lokale x-Achse so, dass das System rechtshändig bleibt
  for (let i = 0; i < vp.length; i += 3) { const px = vp[i], py = vp[i + 1], pz = vp[i + 2] * sz; F.P.push(x + px * ux + pz * wx, y + py * sy, z + px * uz + pz * wz);
    const nx = vn[i], ny = vn[i + 1] / sy, nz = vn[i + 2] / sz, l = Math.hypot(nx, ny, nz) || 1; F.N.push((nx * ux + nz * wx) / l, ny / l, (nx * uz + nz * wz) / l); F.C.push(vc[i], vc[i + 1], vc[i + 2]); } }
// Gleis näher als r an (x, z)? (Gleisachsen der Bahn-Felder ringsum)
const BAHN_SICHER = new THREE.Color('#f2f2ee');
function bahnGleisNah(x, z, r) { const cx = Math.floor(x / BAHN_F), cz = Math.floor(z / BAHN_F);
  for (let a = cx - 1; a <= cx + 1; a++) for (let b = cz - 1; b <= cz + 1; b++) { const L = BAHN.Z.get(BAHN_FK(a, b)); if (!L) continue;
    for (let q = 0; q < L.length; q += 2) { const P = L[q].P, i = L[q + 1], x1 = P[i * 2], z1 = P[i * 2 + 1], dx = P[i * 2 + 2] - x1, dz = P[i * 2 + 3] - z1, l2 = dx * dx + dz * dz || 1, t = clamp(((x - x1) * dx + (z - z1) * dz) / l2, 0, 1);
      if (Math.hypot(x - x1 - dx * t, z - z1 - dz * t) < r) return true; } }
  return false; }
// Stationsschilder: auf Bahnsteigen mit Stationsnamen (nächste railway=station/halt bis 500 m) längs der Bahnsteigachse, alle rund 60 m (unter 40 m eines in der Mitte),
// beidseitig: weisse Schrift auf dunkelblauer Tafel (0,5 m hoch, Mitte 2,7 m über dem Bahnsteig) auf zwei grauen Pfosten. Farben, Masse und Schrift genähert. Höchstens 24 je Feld
const BAHN_PFOSTEN = new THREE.Color('#8e9398');
let _bahnSM = null;
function bahnStationsschilder(c, ms, quad) { const SS = [];
  for (const p of c.bst || []) { if (!p.name || SS.length >= 24 || bahnTram(p)) continue; const t = bahnTop(p); let mx = 0, mz = 0, sxx = 0, szz = 0, sxz = 0;
    for (let i = 0; i < p.n; i++) { mx += p.R[i * 2] / p.n; mz += p.R[i * 2 + 1] / p.n; }
    for (let i = 0; i < p.n; i++) { const dx = p.R[i * 2] - mx, dz = p.R[i * 2 + 1] - mz; sxx += dx * dx; szz += dz * dz; sxz += dx * dz; }
    const ang = .5 * Math.atan2(2 * sxz, sxx - szz), ax = Math.cos(ang), az = Math.sin(ang); let s0 = 1e9, s1 = -1e9, q0 = 1e9, q1 = -1e9;   // Längsachse aus der Hauptrichtung der Eckpunkte
    for (let i = 0; i < p.n; i++) { const dx = p.R[i * 2] - mx, dz = p.R[i * 2 + 1] - mz, sv = dx * ax + dz * az, qv = -dx * az + dz * ax; s0 = Math.min(s0, sv); s1 = Math.max(s1, sv); q0 = Math.min(q0, qv); q1 = Math.max(q1, qv); }
    const L = s1 - s0; if (L < 15 || q1 - q0 < 2) continue; const cq = (q0 + q1) / 2, n = L < 40 ? 1 : Math.floor((L - 24) / 60) + 1;
    for (let k = 0; k < n && SS.length < 24; k++) { const sv = n === 1 ? (s0 + s1) / 2 : s0 + 12 + (L - 24) * k / (n - 1); SS.push({ x: mx + ax * sv - az * cq, y: t, z: mz + az * sv + ax * cq, ax, az, n: p.name }); } }
  if (!SS.length) return; const g = _bahnSM || (_bahnSM = document.createElement('canvas').getContext('2d')), F = 'Arial, Helvetica, sans-serif', RW = 512, RH = 64, PV = RH / .5;
  for (const e of SS) { g.font = `bold 40px ${F}`; e.tm = g.measureText(e.n).width / 40 * .28; e.W = Math.max(1.2, Math.min(4.5, e.tm + .5)); }
  const N = SS.length, tex = canvasTex(RW, RH * N, (cx) => { cx.textAlign = 'center'; cx.textBaseline = 'middle';
    SS.forEach((e, i) => { const y0 = RH * i, k = RW / e.W; cx.fillStyle = '#f2f2ee'; cx.fillRect(0, y0, RW, RH); cx.fillStyle = '#1f2f6b'; cx.fillRect(.025 * k, y0 + .025 * PV, RW - .05 * k, RH - .05 * PV);
      const sx = k / PV * Math.min(1, (e.W - .3) / e.tm); cx.fillStyle = '#ffffff'; cx.save(); cx.translate(RW / 2, y0 + RH / 2 + 2); cx.scale(sx, 1); cx.font = `bold ${Math.round(.28 * PV)}px ${F}`; cx.fillText(e.n, 0, 0); cx.restore(); }); });
  const P = [], UV = [], NO = [];
  SS.forEach((e, i) => { const v0 = 1 - (i + 1) / N + .5 / (RH * N), v1 = 1 - i / N - .5 / (RH * N), w = e.W / 2, ym = e.y + 2.7, nx = -e.az, nz = e.ax;
    for (const sg of [1, -1]) { const ox = nx * sg * .03, oz = nz * sg * .03, q = (sv, yy) => [e.x + ox + e.ax * sv * sg - c.x0, yy, e.z + oz + e.az * sv * sg - c.z0];   // Rückseite gespiegelt angelegt
      const V = [q(-w, ym - .25), q(w, ym - .25), q(w, ym + .25), q(-w, ym + .25)], T = [[0, v0], [1, v0], [1, v1], [0, v1]];
      for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...V[k]); UV.push(...T[k]); NO.push(nx * sg, 0, nz * sg); } }
    for (const sv of [-(w - .25), w - .25]) { const px = e.x + e.ax * sv, pz = e.z + e.az * sv, h = .04, y1 = ym + .25;   // Pfosten 8 × 8 cm
      const C4 = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([a, b]) => [px + e.ax * a - e.az * b, pz + e.az * a + e.ax * b]);
      for (let j = 0; j < 4; j++) { const [a, b] = [C4[j], C4[(j + 1) % 4]]; quad([a[0], e.y, a[1]], [b[0], e.y, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], BAHN_PFOSTEN); } } });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(NO, 3));
  const mat = new THREE.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: nightMats.length ? nightMats[0].emissiveIntensity : 0 }), m = new THREE.Mesh(geo, mat);   // nachts beleuchtet (genähert)
  nightMats.push(mat); m.position.set(c.x0, 0, c.z0); m.castShadow = !coarse; m.userData.frei = () => { const i = nightMats.indexOf(mat); if (i >= 0) nightMats.splice(i, 1); tex.dispose(); mat.dispose(); }; ms.push(m); }
function bahnFrei(c) { if (c.ms) for (const m of c.ms) { scene.remove(m); m.geometry.dispose(); if (m.userData.frei) m.userData.frei(); } c.ms = null; BAHN.F.delete(c.k); }
let _bahnT = 0, _bahnV = 0, _bahnVk = '';
function updBahn(px, pz) { const now = performance.now(); if (now - _bahnT < 400) return; _bahnT = now; { let k = ZUG.ver + ''; for (const [q, R] of regions) if (R.state === 'ready') k += ',' + q; if (k !== _bahnVk) { _bahnVk = k; _bahnV++; } }
  const ix = Math.floor(px / REG), iz = Math.floor(pz / REG);
  for (let a = ix - 1; a <= ix + 1; a++) for (let b = iz - 1; b <= iz + 1; b++) { const k = a + '_' + b; if (BAHN.R.has(k)) continue;
    const dx = Math.max(a * REG - px, 0, px - (a + 1) * REG), dz = Math.max(b * REG - pz, 0, pz - (b + 1) * REG); if (Math.hypot(dx, dz) > BAHN_SICHT + 300) continue;
    const R = regions.get(RK(a, b)); if (!R || R.state !== 'ready') continue;
    BAHN.R.set(k, 'laden'); (typeof fetch === 'function' ? fetch('bahn/' + k + '.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => bahnRegion(a, b, d)); }
  for (const c of [...BAHN.F.values()]) if (Math.hypot(c.x - px, c.z - pz) > BAHN_SICHT + 180) bahnFrei(c);
  let neu = 0; const c0 = Math.floor((px - BAHN_SICHT) / BAHN_F), c1 = Math.floor((px + BAHN_SICHT) / BAHN_F), d0 = Math.floor((pz - BAHN_SICHT) / BAHN_F), d1 = Math.floor((pz + BAHN_SICHT) / BAHN_F);
  for (let cx = c0; cx <= c1 && neu < 2; cx++) for (let cz = d0; cz <= d1 && neu < 2; cz++) { const k = BAHN_FK(cx, cz), segs = BAHN.Z.get(k) || [], bst = BAHN.ZB.get(k) || [], sig = BAHN.ZS.get(k) || []; if ((!segs.length && !bst.length && !sig.length) || BAHN.F.has(k)) continue;
    const x = (cx + .5) * BAHN_F, z = (cz + .5) * BAHN_F; if (Math.hypot(x - px, z - pz) > BAHN_SICHT) continue;
    const R = regions.get(RK(Math.floor(x / REG), Math.floor(z / REG))); if (!R || R.state !== 'ready') continue;
    const c = { k, x, z, x0: cx * BAHN_F, z0: cz * BAHN_F, segs, bst, sig, ms: null }; BAHN.F.set(k, c); bahnZelle(c); neu++; } }
