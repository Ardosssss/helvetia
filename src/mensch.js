/* ============================================================ Menschenfigur aus Blender (modelle/mensch.glb und mensch_grob.glb, gebaut mit pipeline/blender/mensch.py; eigene Arbeit)
   Ein durchgehender, weich verformter Körper mit Skelett statt neun Einzelteilen. Die Gelenke heissen wie bisher (hips, armL/R, foreL/R, legL/R, shinL/R; Ruhelage ohne Drehung mit hängenden Armen),
   also bewegt animHuman sie unverändert. Schultern schmaler und Arme länger als bei der alten Figur (wirklichkeitsnäher). Bewegungen: Gehen, Rennen, Sitzen, Klettern, Schwimmen, Schlagen. Ein Zeichenaufruf je Figur statt neun.
   Der Kopf hat Nase, Ohren, Augenhöhlen, Lippen und Haaransatz (Form in pipeline/blender/kopf.py), die Hände haben Finger. Je Ecke ist die Umgebungsverdeckung eingerechnet (Achseln, Schritt, unter dem Kinn).
   Hosenbeine und lange Ärmel liegen nicht an, sondern fallen als Stoff (menschStoff), auf dem Desktop mit Falten an Knie, Ellbogen, Knöchel und Bund, Rippbund, Nähten und Taschen;
   Haare haben Strähnen und ein Glanzband, die Haut rötere Wangen, Nase und Ohren und bei kurzen Haaren einen Bartschatten (genähert, im Shader).
   Bereiche je Ecke (Haut, Haare und Brauen, Oberteil, Ärmel, Hose, Schuhe, Iris, Kragen, Augenweiss, Lippen, Oberarm wie Oberteil oder st.oberarm,
   Beine wie Hose oder st.beine) werden je Figur gefärbt. Lage, Normalen, Gewichte und Dreiecke teilen alle Figuren.
   Detailstufen nach Abstand: fein (rund 11 000 Dreiecke) bis 15 m, grob (2400) bis 45 m, fern (800, ohne Gesichtsteile) dahinter; das Handy lädt nur grob und fern.
   Schatten werfen nur Figuren bis 40 m. Eigenes Material und eigenes Schattenmaterial, damit der Renderer nicht bei jedem Wechsel zwischen verformten
   und starren Körpern das Shaderprogramm neu wählt. Fehlt die Datei oder ist sie unlesbar, baut makeHuman die alte Figur aus Einzelteilen. */
const MODELL_V = '@@MODELLE@@';                         // Inhalts-Hash der Modelle (build.sh), an die Adressen gehängt, damit nach einem Livegang keine alten Dateien aus dem Zwischenspeicher kommen
const MENSCH_STUFEN = [15, 45];
const MENSCH = { V: null, K: null, alle: [], mat: new THREE.MeshLambertMaterial({ vertexColors: true }), tiefe: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), kugel: new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.4) };   // Kugel für die Sichtprüfung: deckt jede Haltung (auch liegend und mit erhobenen Armen)
function glbLesen(buf) {                                // glb (glTF 2.0, binär): JSON- und BIN-Block, Zugriff auf eng gepackte Accessoren
  const dv = new DataView(buf); if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('kein glb'); let o = 12, js = null, bin = null;
  while (o + 8 <= dv.byteLength) { const n = dv.getUint32(o, true), t = dv.getUint32(o + 4, true); if (t === 0x4E4F534A) js = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, o + 8, n))); else if (t === 0x004E4942) bin = buf.slice(o + 8, o + 8 + n); o += 8 + n; }
  const T = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, NM = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };
  const acc = i => { const a = js.accessors[i], v = js.bufferViews[a.bufferView], C = T[a.componentType], k = N[a.type], o = (v.byteOffset || 0) + (a.byteOffset || 0), s = v.byteStride, e = k * (C ? C.BYTES_PER_ELEMENT : 1);
    if (!C || (s && s % C.BYTES_PER_ELEMENT)) throw new Error('Accessor nicht unterstützt'); let arr;
    if (s && s !== e) { const q = s / C.BYTES_PER_ELEMENT, roh = new C(bin, o, (a.count - 1) * q + k); arr = new C(a.count * k); for (let n = 0; n < a.count; n++) for (let j = 0; j < k; j++) arr[n * k + j] = roh[n * q + j]; }   // Ecken mit Abstand (z. B. Normalen als Bytes, 4 Bytes je Ecke) eng packen
    else arr = new C(bin, o, a.count * k);
    return { a: arr, k, norm: a.normalized ? NM[a.componentType] || 1 : 0 }; };
  return { js, acc };
}
function glbAttr(f, k) { return new THREE.BufferAttribute(f.a, k, !!f.norm); }   // Attribut, bei Bytes normiert (Normalen aus pipeline/blender/glb_klein.py)
function glbBereich(f) {                              // Bereich je Ecke aus COLOR_0: Bits in R, G, B (je 0/1), Bit 3 als Alpha 0 (pipeline/blender/bau.py)
  const n = f.a.length / f.k, reg = new Uint8Array(n), h = (f.norm || 1) / 2;
  for (let i = 0; i < n; i++) reg[i] = (f.a[i * f.k] > h) + 2 * (f.a[i * f.k + 1] > h) + 4 * (f.a[i * f.k + 2] > h) + (f.k > 3 && f.a[i * f.k + 3] < h ? 8 : 0);
  return reg; }
function menschFrei(f, reg) {                         // Umgebungsverdeckung je Ecke: Alpha 128 bis 255 (Bit 3 nicht gesetzt) oder 0 bis 125 (gesetzt), beide 0 bis 1
  const n = reg.length, a = new Float32Array(n), m = f.norm || 1; for (let i = 0; i < n; i++) { const w = f.k > 3 ? f.a[i * f.k + 3] / m : 1; a[i] = Math.max(0, Math.min(1, reg[i] & 8 ? w / .49 : (w - .502) / .498)); } return a; }
/* Stoff statt enger Haut: Hosenbeine (ausser bei blossen Beinen) und lange Ärmel stehen vom Körper ab und fallen gerade bis auf den Schuh bzw. ans Handgelenk. Einmal je Netz und Kleidung gerechnet, alle Figuren teilen das Ergebnis. */
function menschStoff(V, hose, lang, shorts, tshirt) {
  const key = (hose ? 'h' : '') + (lang ? 'a' : '') + (shorts ? 's' : '') + (tshirt ? 't' : ''); if (!key) return V.pos; V.stoff = V.stoff || {}; if (V.stoff[key]) return V.stoff[key];
  const a = V.pos.array.slice(), N = V.nor.array, m = V.nor.normalized ? 127 : 1, K = [[.90, 0], [.78, .004], [.66, .007], [.50, .011], [.38, .008], [.28, .013], [.18, .021], [.088, .024]];
  for (let i = 0; i < V.reg.length; i++) { const g = V.reg[i], x = a[i * 3], y = a[i * 3 + 1], z = a[i * 3 + 2], s = x < 0 ? -1 : 1;
    if (hose && (g === 11 || g === 4) && y < .9) { let k = 0; while (k < K.length - 2 && y < K[k + 1][0]) k++; const f = Math.min(1, (K[k][0] - y) / (K[k][0] - K[k + 1][0])), d = K[k][1] + (K[k + 1][1] - K[k][1]) * f, dx = x - .095 * s, dz = z + .002, r = Math.hypot(dx, dz) || 1;
      a[i * 3] += dx / r * d; a[i * 3 + 2] += dz / r * d; if (y < .092) a[i * 3 + 1] -= .036; }                         // Saum bis auf den Schuh
    else if (shorts && g === 4 && y < .92) { const f = Math.min(1, (.92 - y) / .16), dx = x - .095 * s, dz = z + .002, r = Math.hypot(dx, dz) || 1; a[i * 3] += dx / r * .017 * f; a[i * 3 + 2] += dz / r * .017 * f; }      // kurze Hose steht am Oberschenkel ab
    else if (tshirt && g === 10) { const h = 1.465 + (x * s - .2) * -Math.sin(.21) + (y - 1.465) * Math.cos(.21), d = .012 * Math.max(0, Math.min(1, (1.36 - h) / .19)); for (let k = 0; k < 3; k++) a[i * 3 + k] += N[i * V.nor.itemSize + k] / m * d; }   // weiter kurzer Ärmel
    else if (lang && (g === 3 || g === 10)) { const h = 1.465 + (x * s - .2) * -Math.sin(.21) * 1 + (y - 1.465) * Math.cos(.21), d = h > 1.35 ? 0 : h > 1.15 ? .005 * (1.35 - h) / .2 : .005 + .005 * Math.min(1, (1.15 - h) / .24), l = h < .912 ? .014 : 0;   // h: Höhe am hängenden Arm
      a[i * 3] += N[i * V.nor.itemSize] / m * d + s * Math.sin(.21) * l; a[i * 3 + 1] += N[i * V.nor.itemSize + 1] / m * d - Math.cos(.21) * l; a[i * 3 + 2] += N[i * V.nor.itemSize + 2] / m * d; } }
  return V.stoff[key] = new THREE.BufferAttribute(a, 3);
}
if (!coarse) { MENSCH.mat.onBeforeCompile = s => {      // Falten im Stoff: Höhe aus verzerrtem Rauschen in der Ruhelage, an Gelenken und Säumen stärker, mit dem Abstand ausgeblendet
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aStoff; varying float vStoff; varying vec3 vRuhe;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvStoff = aStoff; vRuhe = position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vStoff; varying vec3 vRuhe;
float mfH(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float mfR(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(mfH(i), mfH(i + vec3(1, 0, 0)), f.x), mix(mfH(i + vec3(0, 1, 0)), mfH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(mfH(i + vec3(0, 0, 1)), mfH(i + vec3(1, 0, 1)), f.x), mix(mfH(i + vec3(0, 1, 1)), mfH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float mfG(float a, float b) { a /= b; return exp(-a * a); }
float falten(vec3 p) { float s = p.x < 0.0 ? -1.0 : 1.0, bein = 1.0 - smoothstep(.86, .96, p.y), arm = (1.0 - bein) * smoothstep(.185, .215, abs(p.x) + (1.4 - p.y) * .02);
  float w = .16 + .12 * bein + bein * (.9 * mfG(p.y - .50, .07) + 1.0 * mfG(p.y - .12, .08) + .7 * mfG(p.y - .84, .06)) + arm * (.9 * mfG(p.y - 1.17, .06) + .6 * mfG(p.y - .95, .05) + .25 * mfG(p.y - 1.40, .05)) + (1.0 - bein) * (1.0 - arm) * .6 * mfG(p.y - 1.05, .06);
  vec3 q = vec3(p.x * 9.0 + s * 3.0, p.y * 26.0 + (p.x * s) * 22.0 * (1.0 - bein) + p.z * 14.0, p.z * 9.0); float n = mfR(q + 1.6 * mfR(q * .45 + 7.0)), m = mfR(q * vec3(1.9, 2.1, 1.9) + 31.0);
  return w * (.0042 * (1.0 - abs(2.0 * n - 1.0)) + .0014 * m); }`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
float mGl = 0.0; vec3 mT = vec3(0.0); { vec3 p = vRuhe, sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1), px = length(fwidth(vRuhe)), h = 0.0;
  if (vStoff > .5 && vStoff < 1.5 || vStoff > 4.5) { float fw = px * 26.0, aus = 1.0 - smoothstep(.35, 1.1, fw), hf = 0.0;                                      // Stoff: Falten, Bündchen, Nähte
    if (aus > 0.0) { hf = falten(p); h = hf * aus; } float s = p.x < 0.0 ? -1.0 : 1.0, nah = 1.0 - smoothstep(.0012, .0035, px), arm = 1.465 - (p.x * s - .2) * .2085 + (p.y - 1.465) * .978, ax = abs(p.x) - (.2 + (1.465 - p.y) * .2131), d = 1.0;
    if (vStoff < 1.5 && nah > 0.0) { bool am = p.y < 1.36 && ax > -.062; float rip = am ? smoothstep(.985, .975, arm) : smoothstep(1.058, 1.050, p.y), w = am ? atan(p.z, ax) * 17.0 : atan(p.x, p.z) * 62.0;   // Rippbund am Saum und an den Ärmeln, darüber feines Gestrick
      float q = .5 + .5 * cos(w); h += rip * nah * .0011 * q; d *= mix(1.0, .74 + .30 * q, rip * nah) * (1.0 - .22 * nah * (am ? mfG(arm - .981, .0022) : mfG(p.y - 1.054, .0022)));
      float m = 1.0 - smoothstep(.0005, .0014, px), a2 = am ? atan(p.z, ax) * .045 : atan(p.x, p.z) * .15; vec2 k = vec2(a2 / .0052, p.y / .0044); k.y += abs(fract(k.x) - .5) * 1.1; d *= 1.0 + m * (1.0 - rip) * .16 * (smoothstep(.05, .45, abs(fract(k.y) - .5)) * smoothstep(.02, .2, abs(fract(k.x) - .5)) - .55); }
    if (vStoff > 9.5) { bool am = p.y < 1.40 && ax > -.062; float u = am ? atan(p.z, ax) * .045 : atan(p.x, p.z) * .150, v = am ? arm : p.y;                                                  // T-Shirt, Hemd: Saumnähte, Streifen, Karo, Knopfleiste
      if (nah > 0.0) d *= 1.0 - nah * .24 * (am ? mfG(arm - 1.182, .0018) : mfG(p.y - 1.020, .0018)) - nah * .16 * (am ? 0.0 : mfG(length(vec2(p.x, p.z + .01)) - .083, .0022) * step(1.44, p.y));
      if (vStoff > 10.5 && vStoff < 11.5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.74, .73, .70), smoothstep(-.12, .12, (abs(fract(v / .046) - .5) - .25) * 4.0) * (1.0 - smoothstep(.006, .02, px)) * .92 + .46 * smoothstep(.006, .02, px));
      if (vStoff > 11.5 && vStoff < 12.5) { vec2 k = abs(fract(vec2(u / .058, v / .058)) - .5), b = smoothstep(.22, .28, k), l = smoothstep(.030, .012, abs(k - .11)); float f = 1.0 - smoothstep(.006, .02, px); d *= mix(.72, .46 + .27 * (b.x + b.y), f); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.70, .68, .62), .55 * max(l.x, l.y) * f); }
      if (vStoff > 11.5 && nah > 0.0 && !am && p.z > 0.0 && p.y < 1.50) { float kn = mfG(length(vec2(p.x, (fract(p.y / .086) - .5) * .086)), .0045); d *= 1.0 - nah * .50 * (mfG(p.x - .017, .0019) + mfG(p.x + .017, .0014) * .7); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.66, .64, .58), kn * nah);
        vec2 ta = abs(vec2(p.x - .080, p.y - 1.340)) - vec2(.040, .046); float t = max(ta.x, ta.y); d *= 1.0 - nah * .40 * mfG(t, .0018); } }
    if (vStoff > 4.5 && vStoff < 5.5 && nah > 0.0) { float lx = p.x - .095 * s, a = atan(lx * s, p.z), n = mfR(p * vec3(420.0, 260.0, 420.0)) - .5; d *= 1.0 + .14 * n * (1.0 - smoothstep(.0006, .002, px));             // Hose: Köper, Seitennaht, Taschen, Schlitz, Saumnaht
      float na = p.y < .92 ? mfG(abs(a) - 1.45, .035) : mfG(abs(atan(p.x, p.z)) - 1.5, .02), tz = p.z > 0.0 ? mfG(p.y - (.965 - 1.5 * max(0.0, abs(p.x) - .085)), .0022) * step(.085, abs(p.x)) : mfG(p.y - .955, .0022) * step(.035, abs(p.x)) * step(abs(p.x), .125), sl = p.z > 0.0 ? mfG(p.x - .006, .0016) * step(.87, p.y) : mfG(p.x, .0018) * step(.84, p.y), su = mfG(p.y - .108, .0018);
      float z = max(max(na, tz), max(sl, su)) * nah; d *= 1.0 - .42 * z; h -= .0009 * z; h += .0004 * nah * mfG(p.y - .116, .004); }
    diffuseColor.rgb *= d * (.90 + 24.0 * hf * aus); }
  else if (vStoff > 1.5 && vStoff < 2.5 && p.y > 1.45) { vec2 c = vec2(p.x, p.z + .032); float w = atan(c.x, c.y), g = length(vec3(c, (1.858 - p.y) * 1.1)), nah = 1.0 - smoothstep(.0016, .0050, px);        // Haar: Strähnen vom Wirbel aus, Grund dunkel, Spitzen heller
    float a = mfR(vec3(w * 16.0 + 2.2 * sin(g * 26.0 + w * 3.0), g * 11.0, 3.0)), b = mfR(vec3(w * 58.0 + 3.0 * a, g * 24.0, 9.0)), e = mfR(vec3(w * 150.0 + 4.0 * b, g * 40.0, 17.0)), k = a * .42 + b * .36 + e * .22 * nah;
    diffuseColor.rgb = diffuseColor.rgb * (.42 + 1.25 * k) + vec3(.012, .009, .006) * k * nah; h = (.0052 * a + .0026 * b + .0012 * e * nah) * (1.0 - smoothstep(.006, .016, px)); mGl = .5 + .9 * k; mT = (dFdx(g) * r1 + dFdy(g) * r2) * sign(det); }
  else if (vStoff > 2.5 && vStoff < 4.5) { float s = abs(p.x), nah = 1.0 - smoothstep(.0008, .0030, px);                                                                // Haut: Wangen, Nase, Ohren und Knöchel röter, Augenhöhlen kühler, Bartschatten, Poren
    if (p.y > 1.60) { float rot = .85 * mfG(length(vec3(s - .046, p.y - 1.706, (p.z - .066) * .6)), .021) + .9 * mfG(length(vec3(s, p.y - 1.711, p.z - .104)), .013) + .7 * smoothstep(.071, .080, s), auge = mfG(length(vec2(s - .031, (p.y - 1.738) * 1.5)), .016) * step(.05, p.z);
      diffuseColor.rgb *= mix(vec3(1.0), vec3(1.07, .86, .82), min(rot, 1.0) * .62) * mix(vec3(1.0), vec3(.90, .86, .90), auge * .55);
      if (vStoff > 3.5) { float bart = smoothstep(.000, .035, p.z + .012) * (1.0 - smoothstep(1.684, 1.702, p.y - .35 * max(0.0, s - .03))) * smoothstep(1.618, 1.640, p.y + .3 * max(0.0, p.z - .03)); bart = max(bart, mfG(p.y - 1.694, .006) * step(s, .026) * step(.07, p.z)); diffuseColor.rgb *= mix(vec3(1.0), vec3(.70, .72, .76), bart * (.50 + .30 * nah * (mfR(p * 900.0) - .5))); } }
    else { float ha = smoothstep(.93, .90, 1.465 - (s - .2) * .2085 + (p.y - 1.465) * .978) * step(.15, s); diffuseColor.rgb *= mix(vec3(1.0), vec3(1.04, .90, .87), ha * .45); }
    float po = mfR(p * 520.0) - .5, gr = mfR(p * 46.0) - .5; diffuseColor.rgb *= 1.0 + .07 * gr + .06 * po * nah; h = .00022 * po * nah; }
  if (h != 0.0) { vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); normal = normalize(abs(det) * normal - g); } }`)
    .replace('#include <opaque_fragment>', `#if NUM_DIR_LIGHTS > 0
if (mGl > 0.0 && dot(mT, mT) > 0.0) { vec3 T = normalize(mT), Hh = normalize(directionalLights[0].direction + normalize(vViewPosition)); float th = dot(T, Hh), s = sqrt(max(0.0, 1.0 - th * th)), li = clamp(dot(reflectedLight.directDiffuse, vec3(.33)) / max(dot(diffuseColor.rgb, vec3(.33)), 1e-3) * 1.6, 0.0, 1.0);   // Glanzband quer zu den Strähnen
  outgoingLight += directionalLights[0].color * (.030 * pow(s, 28.0) + (diffuseColor.rgb * .22 + .010) * pow(s, 9.0)) * mGl * li; }
#endif
#include <opaque_fragment>`);
}; MENSCH.mat.customProgramCacheKey = () => 'mensch-stoff2'; }
async function menschLaden() {                         // Desktop: fein (nah) aus mensch.glb, grob und fern aus mensch_grob.glb, Handy nur mensch_grob.glb
  for (const datei of coarse ? ['modelle/mensch_grob.glb'] : ['modelle/mensch.glb', 'modelle/mensch_grob.glb'])
    try { const r = await fetch(datei + '?v=' + MODELL_V); if (!r.ok) continue; const { js, acc } = glbLesen(await r.arrayBuffer()), sk = js.skins[0], m = new THREE.Matrix4(), welt = {}, eltern = {};
      const ibm = acc(sk.inverseBindMatrices).a, namen = sk.joints.map(i => js.nodes[i].name);
      sk.joints.forEach((ni, k) => { m.fromArray(ibm, k * 16).invert(); welt[namen[k]] = new THREE.Vector3().setFromMatrixPosition(m); });    // Gelenklage im Ruhezustand
      js.nodes.forEach(nd => (nd.children || []).forEach(c => { eltern[js.nodes[c].name] = nd.name; }));
      const K = namen.map(n => { const e = welt[eltern[n]] ? eltern[n] : null; return { n, e, d: welt[n].clone().sub(e ? welt[e] : new THREE.Vector3()), q: null }; });
      for (const k of K) { const ek = k.e && K.find(q => q.n === k.e);                  // Unterarm und Unterschenkel hängen in der Ruhelage senkrecht unter dem Elternglied;
        if (ek && ek.e) { ek.q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), k.d.clone().normalize()); k.p = new THREE.Vector3(0, -k.d.length(), 0); } else k.p = k.d; }   // die Abspreizung beim Binden (A-Haltung) merkt sich das Elternglied als Drehung
      if (!K.some(k => k.n === 'hips')) continue; const V = MENSCH.V || {};
      for (const nd of js.nodes) { if (nd.mesh === undefined) continue; const pr = js.meshes[nd.mesh].primitives[0], A = pr.attributes, j = acc(A.JOINTS_0), w = acc(A.WEIGHTS_0), fa = acc(A.COLOR_0), reg = glbBereich(fa);
        const sw = w.norm ? Float32Array.from(w.a, x => x / w.norm) : w.a, ix = acc(pr.indices).a;
        V[nd.name] = { pos: new THREE.BufferAttribute(acc(A.POSITION).a, 3), nor: glbAttr(acc(A.NORMAL), 3), si: new THREE.Uint16BufferAttribute(Uint16Array.from(j.a), 4),
          sw: new THREE.BufferAttribute(sw, 4), idx: new THREE.BufferAttribute(ix instanceof Uint8Array ? Uint16Array.from(ix) : ix, 1), reg, frei: menschFrei(fa, reg), dr: ix.length / 3 }; }
      MENSCH.K = MENSCH.K || K; MENSCH.V = V;
    } catch (e) { console.warn('Menschenfigur (' + datei + ') nicht geladen:', e.message); }
}
/* Kleidung der Passanten an einem Sommertag (gestreut, genähert): gut die Hälfte T-Shirts, dazu Hemden, ärmellose Oberteile und einige Pullover; ein Drittel kurze Hosen. r: Zufallsgenerator */
function passant(r, kind) {
  const w = a => a[r() * a.length | 0], skin = w([0xe2b595, 0xdcab88, 0xd8a582, 0xc48d69, 0x946547, 0x6a4830]), long = r() < .48, st = { skin, long, hair: w(kind ? [0x3a281a, 0x6b4a2a, 0x9a7444, 0xb8925a, 0x1c1613] : [0x2a1d14, 0x14110f, 0x4a3220, 0x6b4a2a, 0x8a6238, 0xb8925a, 0x8d8b88, 0xb9b5ae]) };
  const o = r(), uni = [0xe9e7e1, 0xe9e7e1, 0x23324a, 0x2a2b2e, 0x6d7276, 0x5b6b4a, 0x9c2f2a, 0x8fb0cc, 0xc9b590, 0xc8922f, 0xb9747c, 0x2f6b6b, 0x3f6aa3];
  if (o < .54 || (kind && o < .8)) Object.assign(st, { tshirt: true, stoff: r() < .22 ? 11 : 10, sleeve: skin, collar: skin, top: w(uni) });
  else if (o < .66 && long) Object.assign(st, { stoff: 10, oberarm: skin, sleeve: skin, collar: skin, top: w(uni) });
  else if (o < .86) Object.assign(st, r() < .4 ? { stoff: 12, top: w([0x3b5f94, 0x9a3a34, 0x4b6b52, 0x5f6670]) } : { stoff: 13, top: w([0xe9e7e1, 0x9dbbd6, 0xdedbd2, 0x33445f, 0xb8a98a]) });
  else Object.assign(st, { stoff: 1, top: w([0x24324a, 0x7a2f35, 0x5c6a5a, 0x8a8478, 0xb98a3c]), collar: r() < .4 ? 0xe4e2da : undefined });
  if (st.collar === undefined) delete st.collar;
  st.bottom = w([0x35496b, 0x3f5679, 0x2a3850, 0x24262a, 0x24262a, 0xa8987a, 0x6f6a5e, 0x595e64, 0x4d5641]); if (r() < (kind ? .6 : .34)) { st.shorts = true; st.beine = skin; }
  st.shoes = w([0xe6e4de, 0xe6e4de, 0x1c1c1d, 0x5a3f2a, 0x77797a, 0x2f3b52]); return st; }
function menschBauen(st) {                              // Figur mit Skelett, oder null, wenn das Modell fehlt
  const art = 'mensch_' + (st.long ? 'lang' : 'kurz'), S = MENSCH.V ? [art, art + '_grob', art + '_fern'].map(n => MENSCH.V[n]).filter(Boolean) : []; if (!S.length || !MENSCH.K) return null;
  const lip = new THREE.Color(st.skin).lerp(_col.set(0x9c4a48), .4).getHex(), F = [st.skin, st.hair, st.top, st.sleeve || st.top, st.bottom, st.shoes, 0x2b211b, st.collar || st.top, 0xe9e5dc, lip, st.oberarm !== undefined ? st.oberarm : st.top, st.beine !== undefined ? st.beine : st.bottom].map(c => { _col.set(c); return [_col.r, _col.g, _col.b]; });
  if (st.skin === st.hair && st.skin === st.top) for (const i of [6, 8, 9]) F[i] = F[0];                                             // Statuen: Augen und Lippen aus demselben Stein
  const hose = st.beine === undefined, lang = st.oberarm === undefined && (st.sleeve === undefined || st.sleeve !== st.skin), sohle = st.shoes === st.skin ? F[0] : F[6], stein = st.skin === st.hair && st.skin === st.top, haut = stein ? 0 : st.long ? 3 : 4,
    tuch = [haut, stein ? 0 : 2, st.top === st.skin ? haut : st.stoff || 1, lang ? st.stoff || 1 : haut, 5, 0, 0, st.collar === st.skin ? haut : 0, 0, 0, st.oberarm === undefined ? st.stoff || 1 : haut, hose ? 5 : haut];   // je Ecke: 0 glatt, 1 Oberteil, 2 Haar, 3 Haut, 4 Haut mit Bartschatten, 5 Hose, 10 T-Shirt, 11 gestreift, 12 kariertes Hemd, 13 Hemd
  const G = S.map(V => { const n = V.reg.length, geo = new THREE.BufferGeometry(), col = new Float32Array(n * 3), stoff = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const g = V.reg[i], f = g === 6 && V.pos.array[i * 3 + 1] < .1 ? sohle : F[g], h = .35 + .65 * V.frei[i]; col[i * 3] = f[0] * h; col[i * 3 + 1] = f[1] * h; col[i * 3 + 2] = f[2] * h; stoff[i] = tuch[g]; }
    if (!coarse) geo.setAttribute('aStoff', new THREE.BufferAttribute(stoff, 1));
    geo.setAttribute('position', menschStoff(V, hose, lang, !!st.shorts, !!st.tshirt)); geo.setAttribute('normal', V.nor); geo.setAttribute('skinIndex', V.si); geo.setAttribute('skinWeight', V.sw); geo.setIndex(V.idx);
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.boundingSphere = MENSCH.kugel; return geo; });
  const P = {}, kn = MENSCH.K.map(k => { const b = new THREE.Bone(); b.name = k.n; b.position.copy(k.p); P[k.n] = b; return b; }), mesh = new THREE.SkinnedMesh(G[0], MENSCH.mat);
  MENSCH.K.forEach((k, i) => { if (k.e) P[k.e].add(kn[i]); else mesh.add(kn[i]); });
  for (const k of MENSCH.K) if (k.q) P[k.n].quaternion.copy(k.q);                    // in der Haltung des Modells binden, dann zurück in die Ruhelage (hängende Arme)
  mesh.castShadow = true; mesh.customDepthMaterial = MENSCH.tiefe; mesh.boundingSphere = MENSCH.kugel; mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(kn)); for (const b of kn) b.quaternion.identity();
  const g = new THREE.Group(); g.add(mesh); P.g = g; P.koerper = mesh; P.stufen = G; MENSCH.alle.push(P);
  const sh = new THREE.Mesh(shadowGeo, shadowMat); sh.scale.set(1.1, 1, 1.1); sh.position.y = .05; g.add(sh); P.sh = sh; blobs.push(sh);
  return P;
}
function updMenschStufen() {                            // Detailstufe nach Abstand zur Kamera: fein bis 15 m, grob bis 45 m, dann fern (Handy: grob bis 25 m), Schatten bis 40 m
  const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
  for (const P of MENSCH.alle) { const g = P.g; if (!g.visible || !g.parent) continue; const G = P.stufen, T = G.length > 2 ? MENSCH_STUFEN : [25], d = Math.hypot(g.position.x - cx, g.position.y - cy, g.position.z - cz);
    let k = 0; while (k < T.length && k < G.length - 1 && d > T[k]) k++; if (P.koerper.geometry !== G[k]) P.koerper.geometry = G[k]; P.koerper.castShadow = d < 40; }
}
function menschStatisch(st, pose, stufe) {              // feste Haltung als gewöhnliche Geometrie für InstancedMesh (Badegäste, Schwimmer): Haut einmal auf der CPU nach dem Skelett verformt
  const P = menschBauen(st); if (!P) return null; MENSCH.alle.pop(); blobs.pop();                 // nicht als bewegte Figur führen
  const art = 'mensch_' + (st.long ? 'lang' : 'kurz'), namen = [art, art + '_grob', art + '_fern'].filter(n => MENSCH.V[n]), k = namen.indexOf(art + (stufe || '_fern')), m = P.koerper;
  m.geometry = P.stufen[k >= 0 ? k : P.stufen.length - 1]; P.g.updateMatrixWorld(true); const lage = pose(P); P.g.updateMatrixWorld(true); m.skeleton.update();
  const G = m.geometry, pos = G.attributes.position, nor = G.attributes.normal, n = pos.count, po = new Float32Array(n * 3), no = new Float32Array(n * 3), v = new THREE.Vector3(), q = new THREE.Vector3(), nm = lage ? new THREE.Matrix3().getNormalMatrix(lage) : null;
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i); q.fromBufferAttribute(nor, i).multiplyScalar(.01).add(v); m.applyBoneTransform(i, v); m.applyBoneTransform(i, q); q.sub(v).normalize();   // Normale als kurzer Pfeil mitverformt
    if (lage) { v.applyMatrix4(lage); q.applyMatrix3(nm).normalize(); } po[i * 3] = v.x; po[i * 3 + 1] = v.y; po[i * 3 + 2] = v.z; no[i * 3] = q.x; no[i * 3 + 1] = q.y; no[i * 3 + 2] = q.z; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(po, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3)); g.setAttribute('color', G.attributes.color); g.setIndex(G.index);
  return g;
}
