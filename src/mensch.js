/* ============================================================ Menschenfigur aus Blender (modelle/mensch.glb und mensch_grob.glb, gebaut mit pipeline/blender/mensch.py; eigene Arbeit)
   Ein durchgehender, weich verformter Körper mit Skelett statt neun Einzelteilen. Die Gelenke heissen wie bisher (hips, armL/R, foreL/R, legL/R, shinL/R; Ruhelage ohne Drehung mit hängenden Armen),
   also bewegt animHuman sie unverändert. Schultern schmaler und Arme länger als bei der alten Figur (wirklichkeitsnäher). Bewegungen: Gehen, Rennen, Sitzen, Klettern, Schwimmen, Schlagen. Ein Zeichenaufruf je Figur statt neun.
   Der Kopf hat Nase, Ohren, Augenhöhlen, Lippen und Haaransatz (Form in pipeline/blender/kopf.py), die Hände haben Finger. Je Ecke ist die Umgebungsverdeckung eingerechnet (Achseln, Schritt, unter dem Kinn).
   Hosenbeine und lange Ärmel liegen nicht an, sondern fallen als Stoff (menschStoff), auf dem Desktop mit Falten an Knie, Ellbogen, Knöchel und Bund (genähert, im Shader).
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
function menschStoff(V, hose, lang) {
  const key = (hose ? 'h' : '') + (lang ? 'a' : ''); if (!key) return V.pos; V.stoff = V.stoff || {}; if (V.stoff[key]) return V.stoff[key];
  const a = V.pos.array.slice(), N = V.nor.array, m = V.nor.normalized ? 127 : 1, K = [[.90, 0], [.78, .004], [.66, .007], [.50, .011], [.38, .008], [.28, .013], [.18, .021], [.088, .024]];
  for (let i = 0; i < V.reg.length; i++) { const g = V.reg[i], x = a[i * 3], y = a[i * 3 + 1], z = a[i * 3 + 2], s = x < 0 ? -1 : 1;
    if (hose && (g === 11 || g === 4) && y < .9) { let k = 0; while (k < K.length - 2 && y < K[k + 1][0]) k++; const f = Math.min(1, (K[k][0] - y) / (K[k][0] - K[k + 1][0])), d = K[k][1] + (K[k + 1][1] - K[k][1]) * f, dx = x - .095 * s, dz = z + .002, r = Math.hypot(dx, dz) || 1;
      a[i * 3] += dx / r * d; a[i * 3 + 2] += dz / r * d; if (y < .092) a[i * 3 + 1] -= .036; }                         // Saum bis auf den Schuh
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
  float w = .28 + bein * (.9 * mfG(p.y - .50, .07) + 1.0 * mfG(p.y - .12, .08) + .7 * mfG(p.y - .84, .06)) + arm * (.9 * mfG(p.y - 1.17, .06) + .6 * mfG(p.y - .95, .05) + .6 * mfG(p.y - 1.40, .05)) + (1.0 - bein) * (1.0 - arm) * .6 * mfG(p.y - 1.05, .06);
  vec3 q = vec3(p.x * 9.0 + s * 3.0, p.y * 26.0 + (p.x * s) * 22.0 * (1.0 - bein) + p.z * 14.0, p.z * 9.0); float n = mfR(q + 1.6 * mfR(q * .45 + 7.0)), m = mfR(q * vec3(1.9, 2.1, 1.9) + 31.0);
  return w * (.0042 * (1.0 - abs(2.0 * n - 1.0)) + .0014 * m); }`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (vStoff > .5) { float fw = length(fwidth(vRuhe)) * 26.0, aus = 1.0 - smoothstep(.35, 1.1, fw);
  if (aus > 0.0) { float h = falten(vRuhe) * aus; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
    vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); normal = normalize(abs(det) * normal - g); diffuseColor.rgb *= .90 + 24.0 * h; } }`);
}; MENSCH.mat.customProgramCacheKey = () => 'mensch-stoff1'; }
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
function menschBauen(st) {                              // Figur mit Skelett, oder null, wenn das Modell fehlt
  const art = 'mensch_' + (st.long ? 'lang' : 'kurz'), S = MENSCH.V ? [art, art + '_grob', art + '_fern'].map(n => MENSCH.V[n]).filter(Boolean) : []; if (!S.length || !MENSCH.K) return null;
  const lip = new THREE.Color(st.skin).lerp(_col.set(0x9c4a48), .4).getHex(), F = [st.skin, st.hair, st.top, st.sleeve || st.top, st.bottom, st.shoes, 0x2b211b, st.collar || st.top, 0xe9e5dc, lip, st.oberarm !== undefined ? st.oberarm : st.top, st.beine !== undefined ? st.beine : st.bottom].map(c => { _col.set(c); return [_col.r, _col.g, _col.b]; });
  if (st.skin === st.hair && st.skin === st.top) for (const i of [6, 8, 9]) F[i] = F[0];                                             // Statuen: Augen und Lippen aus demselben Stein
  const hose = st.beine === undefined, lang = st.oberarm === undefined && (st.sleeve === undefined || st.sleeve !== st.skin), sohle = st.shoes === st.skin ? F[0] : F[6], tuch = [0, 0, 1, lang ? 1 : 0, 1, 0, 0, 0, 0, 0, st.oberarm === undefined ? 1 : 0, hose ? 1 : 0];
  const G = S.map(V => { const n = V.reg.length, geo = new THREE.BufferGeometry(), col = new Float32Array(n * 3), stoff = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const g = V.reg[i], f = g === 6 && V.pos.array[i * 3 + 1] < .1 ? sohle : F[g], h = .35 + .65 * V.frei[i]; col[i * 3] = f[0] * h; col[i * 3 + 1] = f[1] * h; col[i * 3 + 2] = f[2] * h; stoff[i] = tuch[g]; }
    if (!coarse) geo.setAttribute('aStoff', new THREE.BufferAttribute(stoff, 1));
    geo.setAttribute('position', menschStoff(V, hose, lang)); geo.setAttribute('normal', V.nor); geo.setAttribute('skinIndex', V.si); geo.setAttribute('skinWeight', V.sw); geo.setIndex(V.idx);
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
