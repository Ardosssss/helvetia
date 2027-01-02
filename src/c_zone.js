/* ============================================================ Fassaden, Daecher, Materialien */
function zFacade(ty) {                                 // Kachel: 2 Fensterachsen x 2 Geschosse
  const W = 256, cm = document.createElement('canvas'), ce = document.createElement('canvas'); cm.width = cm.height = ce.width = ce.height = W; const g = cm.getContext('2d'), e = ce.getContext('2d'); e.fillStyle = '#000'; e.fillRect(0, 0, W, W);
  g.fillStyle = ['#f4f1ea', '#eeeae2', '#dfe4e8', '#e6e6e3', '#e9e3d6', '#8a6242', '#efeeea', '#a07a55'][ty]; g.fillRect(0, 0, W, W);
  const im = g.getImageData(0, 0, W, W); for (let i = 0; i < W * W; i++) { const n = (h2(i % W + ty * 31, i / W | 0) - .5) * 12; im.data[i * 4] += n; im.data[i * 4 + 1] += n; im.data[i * 4 + 2] += n; } g.putImageData(im, 0, 0);
  if (ty === 4) { g.strokeStyle = 'rgba(0,0,0,.13)'; g.lineWidth = 1; for (let y = 0; y < W; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); for (let x = (y / 16 % 2) * 16; x < W; x += 32) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 16); g.stroke(); } } }
  if (ty === 3) { g.strokeStyle = 'rgba(0,0,0,.1)'; for (let x = 0; x < W; x += 21) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, W); g.stroke(); } }
  if (ty === 5) { g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; for (let y = 0; y < W; y += 9) { g.beginPath(); g.moveTo(0, y + h2(y, 3) * 2); g.lineTo(W, y + h2(y, 4) * 2); g.stroke(); } }
  if (ty === 7) { for (let x = 0; x < W; x += 16) { g.fillStyle = 'rgba(' + (h2(x, 7) < .5 ? '0,0,0,' : '255,230,200,') + (h2(x, 3) * .12).toFixed(3) + ')'; g.fillRect(x, 0, 16, W); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, 0, 2, W); } }
  if (ty !== 7) { g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(0, 124, W, 3); g.fillRect(0, 252, W, 4); }
  let k = 0;
  for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++, k++) {
    const x0 = c * 128, y0 = r * 128; let ww, wh;
    if (ty === 0) { ww = 40; wh = 58; } else if (ty === 1) { ww = 54; wh = 66; } else if (ty === 2) { ww = 108; wh = 74; } else if (ty === 3) { ww = 70; wh = 22; } else if (ty === 4) { ww = 34; wh = 76; } else if (ty === 6) { ww = 74; wh = 84; } else if (ty === 7) { ww = 22; wh = 20; } else { ww = 36; wh = 44; }
    const wx = x0 + (128 - ww) / 2, wy = y0 + (ty === 3 ? 22 : (124 - wh) / 2 - 4);
    if (ty === 3 && r === 1 && c === 0) continue;
    if (ty === 7 && k !== 1) continue;
    g.fillStyle = ty === 2 ? '#3c5468' : '#33424d'; g.fillRect(wx, wy, ww, wh);
    if (ty === 4) { g.beginPath(); g.arc(wx + ww / 2, wy, ww / 2, Math.PI, 0); g.fill(); }
    const gr = g.createLinearGradient(wx, wy, wx + ww, wy + wh); gr.addColorStop(0, 'rgba(160,200,230,.38)'); gr.addColorStop(.6, 'rgba(160,200,230,0)'); g.fillStyle = gr; g.fillRect(wx, wy, ww, wh);
    g.strokeStyle = ty === 2 ? '#aab4bc' : ty === 6 ? '#3d4146' : ty === 7 ? '#4a3524' : '#fbfaf6'; g.lineWidth = ty === 6 ? 5 : 3; g.strokeRect(wx, wy, ww, wh); g.lineWidth = 2; g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); if (ty === 2) { g.moveTo(wx + ww * .25, wy); g.lineTo(wx + ww * .25, wy + wh); g.moveTo(wx + ww * .75, wy); g.lineTo(wx + ww * .75, wy + wh); } else if (ty < 2) { g.moveTo(wx, wy + wh * .42); g.lineTo(wx + ww, wy + wh * .42); } g.stroke();
    if (ty === 0) { g.fillStyle = '#6f7d6c'; g.fillRect(wx - 15, wy - 1, 12, wh + 2); g.fillRect(wx + ww + 3, wy - 1, 12, wh + 2); }
    if (ty === 5) { g.fillStyle = '#3f5a3a'; g.fillRect(wx - 13, wy - 1, 10, wh + 2); g.fillRect(wx + ww + 3, wy - 1, 10, wh + 2); g.fillStyle = '#b3261e'; g.fillRect(wx - 3, wy + wh + 2, ww + 6, 5); }
    if (ty < 2 || ty === 4 || ty === 6) { g.fillStyle = ty === 6 ? '#8d9196' : 'rgba(0,0,0,.2)'; g.fillRect(wx - 4, wy + wh + 2, ww + 8, ty === 6 ? 5 : 4); }
    if (ty === 1 && (k === 1 || k === 2)) { g.fillStyle = '#7b8288'; g.fillRect(wx - 12, wy + wh - 2, ww + 24, 5); g.strokeStyle = '#7b8288'; g.lineWidth = 1.5; for (let q = 0; q <= 6; q++) { g.beginPath(); g.moveTo(wx - 12 + q * (ww + 24) / 6, wy + wh - 24); g.lineTo(wx - 12 + q * (ww + 24) / 6, wy + wh); g.stroke(); } g.beginPath(); g.moveTo(wx - 12, wy + wh - 24); g.lineTo(wx + ww + 12, wy + wh - 24); g.stroke(); }
    if (ty !== 3 && ty !== 7) { e.fillStyle = ['#ffd9a0', '#ffe2b4', '#fff0d8', '#ffe9c4'][k]; e.fillRect(wx, wy, ww, wh); }   // jedes Fenster kann leuchten; welche an sind, wählt fensterMaske (Farben genähert)
  }
  const map = new THREE.CanvasTexture(cm); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.wrapS = map.wrapT = THREE.RepeatWrapping; const em = new THREE.CanvasTexture(ce); em.colorSpace = THREE.SRGBColorSpace; em.wrapS = em.wrapT = THREE.RepeatWrapping;
  const m = new THREE.MeshLambertMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true }); m.onBeforeCompile = sh => fensterMaske(sh, [2, 2]); m.customProgramCacheKey = () => 'fenster1'; nightMats.push(m); return m;
}
const zFac = { 3: zFacade(3) };   // nur noch Industrie; Wohnblock und Büro stehen in src/bloecke.js, alle übrigen Fassadenarten in src/stil.js
// Jede Fotokachel deckt zwei Fensterachsen und zwei Stockwerke ab.
function applyFacadePhoto(type, image, glas = false) {
  if (type < 3) { blkBild(type, image, !glas); return; }   // Wohnblock, Büro: Ebene im Texturstapel (src/bloecke.js)
  const material = zFac[type], photo = imgTexture(image);
  photo.wrapS = photo.wrapT = THREE.RepeatWrapping;
  material.map.dispose();
  if (material.emissiveMap) material.emissiveMap.dispose();
  material.map = photo;
  // Nur die gezeichneten Fenster passen zur ursprünglichen Leuchtmaske. Mitgelieferte Fotos (glas): Leuchtmaske aus dem Glas im Foto selbst.
  const em = glas ? fotoGlas(image) : null;
  material.emissiveMap = em;
  material.emissive.setHex(em ? 0xffffff : 0x000000);
  material.needsUpdate = true;
}
// Leuchtmaske aus einem Fassadenfoto (2 Fensterachsen × 2 Geschosse je Kachel): Glas ist bläulich (Blau ≥ Rot + 18, Blau ≥ Grün − 25), Verputz, Beton,
// Storen und weisse Brüstungen nicht. Glas zählt, wo es in mindestens zwei der vier gleichen Fensterfelder liegt (ein Fenster mit dunkler Spiegelung
// fehlt sonst). Welche Fenster nachts leuchten, wählt fensterMaske; Leuchtfarben wie bei den gezeichneten Fassaden (genähert).
function fotoGlas(image) {
  const N = 512, h = N / 2, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0, N, N);
  const P = g.getImageData(0, 0, N, N).data, Z = new Uint8Array(h * h);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4, r = P[o], gg = P[o + 1], b = P[o + 2]; if (b >= r + 18 && b >= gg - 25) Z[(y % h) * h + x % h]++; }
  const e = g.createImageData(N, N), D = e.data, F = [[255, 217, 160], [255, 226, 180], [255, 240, 216], [255, 233, 196]];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4, f = F[(y >= h ? 2 : 0) + (x >= h ? 1 : 0)], an = Z[(y % h) * h + x % h] >= 2; D[o] = an ? f[0] : 0; D[o + 1] = an ? f[1] : 0; D[o + 2] = an ? f[2] : 0; D[o + 3] = 255; }
  g.putImageData(e, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
const facadeChanges = [0, 0, 0, 0];
for (const [type, file] of [[1, 'wohnblock'], [2, 'buero'], [3, 'industrie']]) {
  loadImage('media/fassaden/' + file + '.webp').then(image => {
    if (!facadeChanges[type]) applyFacadePhoto(type, image, type !== 3);   // Industrie: Fensterbänder bleiben nachts dunkel wie bisher
  }).catch(() => {}); // Die gezeichnete Fassade bleibt bei einem Ladefehler sichtbar.
}
const zRoofMat = dachFlach(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
const zTileMat = dachZiegel(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }));   // geneigte Dächer ohne Luftbild: gemessene Farbe und Deckung
const zNoise = canvasTex(128, 128, (g, w, h) => { const im = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = 200 + (h2(i % w, (i / w | 0) + 9) * 55 | 0); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); }, true);
const zRoadMat = [-1, -2, -3].map(f => new THREE.MeshLambertMaterial({ vertexColors: true, map: zNoise, polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f * 4, emissive: 0x2e2a24, emissiveIntensity: 0 }));
nightMats.push(...zRoadMat);   // nachts warmer Schimmer der Strassenbeleuchtung
const zWaterMat = Object.assign(lakeMaterial(), { polygonOffset: true, polygonOffsetFactor: -.5, polygonOffsetUnits: -2 });
const zPropMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const treeTint = [[1, 1, 1], [.95, .92, .8], [.76, .82, .78], [1.14, 1.1, .92]].map(v => new THREE.Color(...v));   // Helligkeit und Farbton je Baum (genähert)
const obstTint = [new THREE.Color(1.12, 1.18, .95), new THREE.Color(1.05, 1.12, .9)];   // Obstbäume: helleres, gelblicheres Laub
// Nadelbäume: das Bild ist fast neutral grau (49/49/47); eingefärbt nach dem Nadelwald im Luftbild (dunkle grüne Bildpunkte: Grindelwald f_-3_3 sRGB 40/45/34,
// g_-2_-102 31/33/25: Blau deutlich unter Rot). Mit der alten Tönung (Blau/Grün 0,76) war die Krone im Spiel blaugrau (52/60/59, Blau/Grün 0,98, das Himmelslicht hebt Blau):
// Blau/Grün jetzt 0,435, Rot/Grün 0,757 (linear gerechnet auf Blau/Grün 0,76 und Rot/Grün 0,89 in sRGB wie im Luftbild); Grün und Helligkeitsstufen wie bisher
const firTint = [[.95, 1.25, .54], [.89, 1.17, .51], [.98, 1.3, .57], [.85, 1.12, .49]].map(v => new THREE.Color(...v)), _firC = new THREE.Color();
// Baumatlas, 4 Spalten × 3 Zeilen: oben zwei Zeilen Seitenbilder, links Laubbäume, rechts Nadelbäume, je zwei Formen (Spalten) in breiter (untere) und schlanker Ausführung (obere Zeile);
// ganz unten links die Laubkrone von oben, zweimal. Der Shader (BVAR) wählt je Baum Form, Ausführung und Spiegelung. Bis src/baeume.js die Bilder aus den nahen Bäumen zeichnet: einfache Umrisse
const treeAtlas = canvasTex(128, 96, g => { const zelle = (x, y, f) => { g.save(); g.translate(x, y); g.scale(.5, .5); f(); g.restore(); };
  for (const x of [0, 32]) { for (const y of [0, 32]) { zelle(x, y, () => { g.fillStyle = '#594b36'; g.fillRect(30, 23, 4, 40); g.fillStyle = '#466a43'; g.beginPath(); g.ellipse(32, 25, 27, 24, 0, 0, TAU); g.fill(); });
      zelle(64 + x, y, () => { g.fillStyle = '#594b36'; g.fillRect(30, 23, 4, 40); g.fillStyle = '#365942'; g.beginPath(); g.moveTo(32, 1); g.lineTo(55, 52); g.lineTo(9, 52); g.fill(); }); }
    g.fillStyle = '#466a43'; g.beginPath(); g.ellipse(x + 16, 80, 15, 15, 0, 0, TAU); g.fill(); } });
const BVAR = `
  #ifdef USE_INSTANCING
  { float bh = fract(dot(floor(instanceMatrix[3].xz * 4.0 + .5), vec2(.6180340, .7548777))), bs = length(instanceMatrix[1].xyz) / max(length(instanceMatrix[0].xyz), .001), bu = uv.x < .4999 ? 0.0 : .5, bx = bh < .5 ? 0.0 : .25;
    if (uv.y > .3332) vMapUv = vec2((fract(bh * 37.0) < .5 ? uv.x : 2.0 * bu + .25 - uv.x) + bx, uv.y + (bs > (bu > .1 ? 2.15 : 1.42) ? .333333 : 0.0)); else vMapUv = vec2(uv.x + bx, uv.y); }
  #endif`;
const treeMat = new THREE.MeshLambertMaterial({ map: treeAtlas, alphaTest: .35 });
// Nahe Laubbäume (Stufe 2, mit Stamm und Ästen als Körper): im Seitenbild gemalten Stamm und Äste weglassen. Braun (Rot über Grün und über 1,23 × Blau, linear)
// sind dort 14 270 Bildpunkte, fast nur in der unteren Hälfte; Laub ist grün (77 902, Grün ≥ Rot). Den Schatten wirft weiter die ganze Bildfläche
const treeMatNah = new THREE.MeshLambertMaterial({ map: treeAtlas, alphaTest: .35 });
// Laubfarbe: das Laub im Baumbild (Median sRGB 65/86/31, Sättigung 0,64) ist viel gelbgrüner als Laubwald im Luftbild (g_-2_-102: 66/79/60, Sättigung 0,24).
// Linear 57 % zur Helligkeit hin entsättigt und mal 0,90 trifft das Luftbild in allen drei Kanälen (Rot 0,85 statt 0,77, Grün 1,08 statt 1,10, Blau 0,64 der Helligkeit):
// nahe Bäume passen so zum Wald, der in der Ferne aus dem Luftbild gezeichnet wird. Das Luftbild ist aus grosser Höhe durch Dunst aufgenommen: bis 30 m nur 30 %, ab 200 m
// 40 % (früher 57 %: mit den plastischeren Baumbildern wirkte der Laubwald grau). Nur Laub (grüne Bildpunkte des Laubbaums, Kronendeckel); gemalte Stämme und Nadelbäume wie bisher
// eigener Programmschlüssel je Material: gleicher Quelltext von onBeforeCompile, sonst teilen beide ein Programm (und der nahe Baum verlöre das Weglassen des Stamms)
// Nahbereich mit Bäumen als Körper (baeume.js): x, z der Kamera, Radius; vNahK Meter innerhalb des Radius (0 bis 2: Krone erscheint, 2 bis 4: Bild verschwindet, gestreut mit bnStreu, fest je Bildpunkt)
const BNAH = { value: new THREE.Vector3(0, 0, 0) }, BNAH_V = 'uniform vec3 bnP; varying float vNahK;\n', BNAH_K = 'vNahK = 0.0;\n#ifdef USE_INSTANCING\nif (bnP.z > 0.0) vNahK = clamp(bnP.z - distance((modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xz, bnP.xy), 0.0, 9.0);\n#endif\n',
  BNAH_F = 'varying float vNahK;\nfloat bnStreu() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * .998 + .001; }\n';
const treeTiefe = coarse ? null : new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: treeAtlas, alphaTest: .35 });   // Schatten der fernen Bäume; innen wirft ihn die Krone aus baeume.js
if (treeTiefe) treeTiefe.onBeforeCompile = sh => { sh.uniforms.bnP = BNAH; sh.vertexShader = BNAH_V + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>' + BVAR).replace('#include <project_vertex>', '#include <project_vertex>\n' + BNAH_K + 'if (vNahK > 1.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);'); };
// Bäume ausserhalb von R.tr (Ersatzwald nach Luftbild in b_world.js, alte Kartendaten unten): melden, damit baeume.js auch ihnen in der Nähe eine Krone gibt
const BNAH_EX = []; function bnExtra(m, nadel) { if (treeTiefe) m.customDepthMaterial = treeTiefe; BNAH_EX.push({ m, t: nadel ? 1 : 0, r: null }); BKR.neu = true; return m; }
for (const [m, ohneStamm] of [[treeMat, false], [treeMatNah, true]]) { m.customProgramCacheKey = () => ohneStamm ? 'baumNah3' : 'baum3'; m.onBeforeCompile = sh => { sh.uniforms.bnP = BNAH; sh.vertexShader = BNAH_V + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>' + BVAR).replace('#include <project_vertex>', '#include <project_vertex>\n' + BNAH_K + 'if (vNahK > 4.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);'); sh.fragmentShader = BNAH_F + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nif (bnStreu() * 2.0 < vNahK - 2.0) discard;\n#ifdef USE_MAP\n' +
  (ohneStamm ? ' if (vMapUv.x < .5 && vMapUv.y > .3334 && sampledDiffuseColor.r > sampledDiffuseColor.g && sampledDiffuseColor.r > sampledDiffuseColor.b * 1.23) discard;\n' : '') +
  ' if (vMapUv.x < .5 && sampledDiffuseColor.g >= sampledDiffuseColor.r) diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.2126, .7152, .0722))), diffuseColor.rgb, 1.0 - mix(.26, .40, smoothstep(30.0, 200.0, length(vViewPosition)))) * .86;\n#endif'); }; }
function baumAtlas(image) { const W = image.width, Hh = image.height, D = W / 4, c = document.createElement('canvas'); c.width = W; c.height = Hh * 1.5; const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(image, 0, 0); const src = g.getImageData(0, 0, W / 2, Hh).data, out = g.createImageData(D, D), o = out.data, sw = W / 2;
  for (let j = 0; j < D; j++) for (let i = 0; i < D; i++) { const dx = (i + .5) / D * 2 - 1, dy = (j + .5) / D * 2 - 1, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    const R = .9 + .06 * Math.sin(a * 5 + 1.3) + .04 * Math.sin(a * 11 + .4); if (r > R) continue;
    const sx = clamp(Math.round(sw * (.5 + dx * .4)), 0, sw - 1), sy = clamp(Math.round(Hh * (.22 + dy * .17)), 0, Hh - 1), q = (sy * sw + sx) * 4, f = 1.08 - .38 * r * r, k = (j * D + i) * 4;
    o[k] = Math.min(255, src[q] * f); o[k + 1] = Math.min(255, src[q + 1] * f); o[k + 2] = Math.min(255, src[q + 2] * f); o[k + 3] = src[q + 3]; }
  g.putImageData(out, 0, Hh); const d = document.createElement('canvas'); d.width = W; d.height = Hh * 1.5; const e = d.getContext('2d');                       // auf die Aufteilung von treeAtlas verteilt: überall dasselbe Bild
  for (const x of [0, 1]) { for (const y of [0, 1]) for (const t of [0, 1]) e.drawImage(c, t * W / 2, 0, W / 2, Hh, t * W / 2 + x * W / 4, y * Hh / 2, W / 4, Hh / 2); e.drawImage(c, 0, Hh, D, Hh / 2, x * D, Hh, D, Hh / 2); } return d; }
loadImage('media/baeume.webp').then(image => {
  if (BKR.bild) return; treeMat.map = treeMatNah.map = imgTexture(baumAtlas(image)); if (treeTiefe) treeTiefe.map = treeMat.map;
  treeAtlas.dispose();
}).catch(() => {});

function treeCrown(pine, planes = 3, tief = 0) {   // planes: gekreuzte Flächen je Baum (nah 3, mittel/fern 2: weniger Überzeichnung im dichten Wald); tief: Anteil des Bilds unten weggelassen (ferne Bäume: Krone bis zum Boden, den dünnen Stamm sieht man dort nicht)
  const pos = [], normal = [], uv = [], idx = [], height = pine ? 9.2 : 8.2;
  const u = pine ? .5 : 0, v0 = 1 / 3, vt = v0 + tief / 3;    // Atlas: Grundzelle (Form 0, breit), die übrigen wählt BVAR; Kronen von oben darunter
  for (let i = 0; i < planes; i++) {
    const angle = i * Math.PI / planes, dx = Math.cos(angle), dz = Math.sin(angle);
    const radius = height / 2, base = pos.length / 3;
    pos.push(-radius*dx,0,-radius*dz, radius*dx,0,radius*dz,
             radius*dx,height,radius*dz, -radius*dx,height,-radius*dz);
    uv.push(u,vt, u+.25,vt, u+.25,v0*2, u,v0*2);
    // Nach oben und aussen gerichtete Normalen beleuchten die Krone als Volumen.
    normal.push(-.6*dx,.8,-.6*dz, .6*dx,.8,.6*dz, .6*dx,.8,.6*dz, -.6*dx,.8,-.6*dz);
    for (const j of [0,1,2, 0,2,3, 2,1,0, 3,2,0]) idx.push(base + j);
  }
  // Laubbaum: waagrechter Deckel auf 72 % der Höhe mit der Krone von oben (nur nach oben sichtbar): von oben sonst ein Stern aus den gekreuzten Flächen
  if (!pine) { const r = height * .4, y = height * .72, b = pos.length / 3; pos.push(-r,y,-r, r,y,-r, r,y,r, -r,y,r); uv.push(0,0, .25,0, .25,v0, 0,v0); normal.push(0,1,0, 0,1,0, 0,1,0, 0,1,0); idx.push(b, b+2, b+1, b, b+3, b+2); }
  return geo({position: pos, normal, uv}, idx);
}
const zLeafGeo = treeCrown(false), zFirGeo = treeCrown(true), zLeafGeo2 = treeCrown(false, 2, .2), zFirGeo2 = treeCrown(true, 2, .07);
// Stämme naher Bäume als Körper mit Rinde: Im Baumbild (media/baeume.webp) ist der Stamm flach gemalt, aus der Nähe ein brauner Streifen. Laubbaum: im Bild
// 0,27 m breit; ihn lässt treeMatNah weg (und das Bild aus baeume.js zeichnet genau diesen Stamm). Dicke genähert (Durchmesser am Fuss 0,46 m bei 6,9 m Kronenbreite).
// Nadelbaum: nur der unterste halbe Meter sichtbar, Zylinder bis 1,2 m. Sechsseitig (12 Dreiecke), Wald hat tausende. Masse in Baumeinheiten (Bild 8,2 bzw. 9,2 m hoch), mit der Krone skaliert.
// Fichte: Stamm bis 1,2 von 9,2 (darüber verdecken die Äste im Bild). Laubbaum: Stamm bis zur Astgabel (3,4 von 8,2, wie im Bild bei 41 %), dazu vier Äste
// (Leittrieb und drei Seitenäste, 4-kantig) bis in die Krone, Richtungen genähert; zusammen 44 Dreiecke
function treeTrunk(pine) { if (pine) { const g = new THREE.CylinderGeometry(.16, .22, 1.2, 6, 1, true); g.translate(0, .6, 0); return g; }
  const parts = [], up = new THREE.Vector3(0, 1, 0), st = new THREE.CylinderGeometry(.14, .23, 3.4, 6, 1, true); st.translate(0, 1.7, 0); parts.push(st);
  for (const [a, b, r0, r1] of [[[0, 3.1, 0], [1.6, 5.4, .3], .10, .04], [[0, 3.25, 0], [-1.3, 5.7, .9], .095, .04], [[0, 3.35, 0], [.2, 5.9, -1.6], .095, .04], [[0, 3.3, 0], [0, 6.4, .1], .125, .05]]) {
    const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length(), g = new THREE.CylinderGeometry(r1, r0, L, 4, 1, true); g.translate(0, L / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.normalize())); g.translate(A.x, A.y, A.z); parts.push(g); }
  const pos = [], nor = [], uv = [], idx = []; for (const g of parts) { const o = pos.length / 3; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); for (const i of g.index.array) idx.push(i + o); g.dispose(); }
  return geo({ position: pos, normal: nor, uv }, idx); }
function barkTex(pine) { return canvasTex(64, 256, (g, w, h) => {   // Rinde genähert: Farbe wie der gemalte Stamm im Baumbild (Laub 91/74/61, sRGB), Fichte rötlicher;
  const im = g.createImageData(w, h), D = im.data, [r0, g0, b0] = pine ? [96, 76, 63] : [98, 84, 71];   // glattes Rauschen, längs gestreckt, kachelbar; Längsrisse als dunkle Linien
  const vn = (x, y, sx, sy) => { const nx = w / sx, ny = h / sy, X = x / sx, Y = y / sy, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, q = (a, b) => h2(((a % nx) + nx) % nx + 17 * sx, ((b % ny) + ny) % ny + 31 * sy),
    a = q(i, j), b = q(i + 1, j), c = q(i, j + 1), d = q(i + 1, j + 1), U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v); return a + (b - a) * U + (c - a) * V + (a - b - c + d) * U * V; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, rip = Math.abs(vn(x + 1.5 * vn(x, y, 8, 32), y, pine ? 4 : 2, pine ? 16 : 32) * 2 - 1);
    let f = .84 + .14 * vn(x, y, 16, 64) + .14 * (vn(x, y, 2, 32) - .5) + .06 * vn(x, y, 4, 8) - (pine ? .22 : .16) * Math.max(0, 1 - rip / .2);   // Längsstreifen, feine Risse
    if (pine) f -= .12 * Math.max(0, vn(x, y, 8, 12) - .6) * 2.5;   // Schuppen
    D[i] = r0 * f; D[i + 1] = g0 * f; D[i + 2] = b0 * f; D[i + 3] = 255; }
  g.putImageData(im, 0, 0); }, true); }
const zTrunkGeo = [treeTrunk(false), treeTrunk(true)], zBarkMat = [false, true].map(p => { const t = barkTex(p); t.repeat.set(2, p ? 1 : 2); return new THREE.MeshLambertMaterial({ map: t }); });
/* Wandfarben je Fassadenart; Wohnhaeuser und Altstadt wie in Beromuenster auch weiss, lachsrosa, blassgruen */
const WALLC = [[0xf4efe4, 0xefe2c8, 0xf2d9c4, 0xe7e9e2, 0xf7f3ea, 0xe9d6b8, 0xdfd3c2, 0xf6f4ef, 0xeac3b2, 0xd8e0cc], [0xe6ddcb, 0xd9cdb8, 0xe9e4d9, 0xcfc7b8, 0xe2cdb4, 0xd4d7d6], [0xc9d2d8, 0xb9c2c9, 0xd9dcdc, 0xaab6bf, 0xe3e3df], [0xb9bbb8, 0xa9aba9, 0xc9c5ba, 0x9aa3a6], [0xd9cfb8, 0xcfc6ae, 0xe3dccb, 0xc4b89c, 0xf3f0ea, 0xe6bba9, 0xd6dfcb, 0xf0e6d2], [0xffffff, 0xe6d2bc, 0xd9c2a6, 0xf2e2cc], [0xf6f6f3, 0xeceae4, 0xe2e0da, 0xd4d6d6, 0xf3eee4, 0xbfc2c4], [0xffffff, 0xeadccb, 0xd9c6b0, 0xc9b8a4]].map(a => a.map(C3));
const ROOFC = { tile: [0x8a4a35, 0x7a3f30, 0x6b4a3f, 0x93553c, 0x5f4a44, 0x7d5a48].map(C3), flat: [0x8c8f91, 0x9a9a94, 0x7d8286, 0xa5a59c, 0x6f7a6c].map(C3), metal: [0xaab0b3, 0x9aa1a5, 0xb9b6ad].map(C3), old: [0x6b5a4f, 0x5a6f63, 0x4f5a60].map(C3) };

/* Hohe Sendetuerme (z. B. Blosenbergturm, 217 m): Stahlfachwerk mit gespreizten Beinen, oben rot-weiss gestrichen */
const latticeMat = new THREE.MeshLambertMaterial({ vertexColors: true, alphaTest: .5, side: THREE.DoubleSide, map: canvasTex(64, 64, (g, w, h) => {
  g.clearRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineCap = 'square';
  g.lineWidth = 9; g.beginPath(); g.moveTo(4, 0); g.lineTo(4, h); g.moveTo(w - 4, 0); g.lineTo(w - 4, h); g.stroke();
  g.lineWidth = 6; g.beginPath(); g.moveTo(0, 3); g.lineTo(w, 3); g.moveTo(4, 0); g.lineTo(w - 4, h); g.moveTo(w - 4, 0); g.lineTo(4, h); g.stroke(); }) });
function latticeTower(x, y, z, hh) {
  const N = 26, pos = [], uv = [], col = [], nor = [], RED = C3(0xc0392b), WH = C3(0xf1f1ee), GR = C3(0x9aa0a3);
  const hw = f => f < .7 ? .9 + 13.5 * Math.pow(1 - f / .7, 2.2) : .55;
  for (let k = 0; k < N; k++) { const f0 = k / N, f1 = (k + 1) / N, a = hw(f0), b = hw(f1), y0 = y + f0 * hh, y1 = y + f1 * hh, c = f0 < .22 ? GR : (k >> 1) % 2 ? WH : RED;
    for (let s = 0; s < 4; s++) { const ang = s * Math.PI / 2, ca = Math.cos(ang), sa = Math.sin(ang), P = (r, q, yy) => pos.push(x + ca * r - sa * q, yy, z + sa * r + ca * q);
      P(a, -a, y0); P(a, a, y0); P(b, b, y1); P(a, -a, y0); P(b, b, y1); P(b, -b, y1);
      uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); for (let q = 0; q < 6; q++) { col.push(...c); nor.push(ca, .25, sa); } } }
  const g = geo({ position: pos, normal: nor, color: col, uv }); const m = new THREE.Mesh(g, latticeMat); m.frustumCulled = false; return m;
}

/* ============================================================ Strassennetze (Region oder Landesstrassen-Zelle) */
const roadSets = new Set(), GK = (cx, cz) => (cx + 8192) * 16384 + cz + 8192;
// Asphalt neutral grau wie die Fahrbahnen im Orthofoto (Beromünster 10 cm, 1674 besonnte Punkte: sRGB 147/149/147); bisher bläulich (Blau 10 über Rot, im Spiel Blau 15 über Rot),
// Helligkeit: Im Orthofoto ist Asphalt rund doppelt so hell wie Wiese (Beromünster: linear 0,30 zu 0,15; im Spiel neben der A2 gerendert 0,40 zu 0,20), die Fahrbahn des Spiels
// war viermal dunkler als die Wiese (0,050, wie frischer schwarzer Belag). Jetzt linear 2,5-mal so hell wie bisher: auf Augenhöhe etwa so hell wie die Wiese daneben;
// rauer Asphalt wirkt unter flachem Blick dunkler als senkrecht von oben (genähert). Trottoirs im selben Verhältnis (6 % heller als Klasse 4)
const RC = [C3(0x7e7f7e), C3(0x7e7f7e), C3(0x828482), C3(0x878887), C3(0x8f908f), C3(0x9c9e9c), C3(0xb1ab9d), C3(0x8a6a48)], RC_NATUR = C3(0xb3a78e), SWC = C3(0x95938f), WHITE = C3(0xf2f2ec);
function roadPos(rd, s, out) { const c = rd.cum; let lo = 0, hi = rd.n - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (c[m] <= s) lo = m; else hi = m - 1; } const P = rd.pts, t = clamp((s - c[lo]) / ((c[lo + 1] - c[lo]) || 1), 0, 1); out.x = P[lo * 2] + (P[lo * 2 + 2] - P[lo * 2]) * t; out.z = P[lo * 2 + 1] + (P[lo * 2 + 3] - P[lo * 2 + 1]) * t; out.tx = P[lo * 2 + 2] - P[lo * 2]; out.tz = P[lo * 2 + 3] - P[lo * 2 + 1]; const l = Math.hypot(out.tx, out.tz) || 1; out.tx /= l; out.tz /= l; return out; }
/* Breite und Belag aus swissTLM3D (breite/{ix}_{iz}.json, pipeline/breiten.py): vor allem anderen in die Strassen der Region eingetragen, damit Böschung, Trottoir, Markierung und Verkehr
   dieselbe Breite verwenden. Bit 256 der Kennzeichen: Naturbelag. */
function strBreiten(d, b) { if (!b || !d || !d.roads || b.n !== d.roads.length) return; for (let i = 0; i < b.w.length; i += 2) d.roads[b.w[i]][3] = b.w[i + 1]; for (const i of b.k) d.roads[i][1] |= 256; }
// Übergang, wo dieselbe Strasse ihre Breite wechselt: das breitere Stück wird auf 14 m schmaler, vor Brücken und Tunnelportalen passt sich die Strasse in beide Richtungen an. rd.wz: Breite am Anfang und am Ende
const STR_UE = 14;
function strUebergang(S, portal) { for (const rd of S.roads) { rd.wz = null; if (rd.cls > 5 || rd.fl & 1 || rd.dorf || rd.len < 6) continue; const Z = [rd.w, rd.w];
    for (const e of [0, 1]) { const am = portal && portal(rd.pts[e ? rd.n * 2 - 2 : 0], rd.pts[e ? rd.n * 2 - 1 : 1]); if (am && am.w > 2) { Z[e] = am.w; continue; }
      const l = S.nodes.get(e ? rd.k1 : rd.k0); if (!l || l.length !== 2) continue; const o = (l[0].rd === rd ? l[1] : l[0]).rd; if (o === rd || o.cls > 5 || o.dorf) continue; if (o.w < rd.w || o.fl & 1) Z[e] = o.w; }
    if (Math.abs(Z[0] - rd.w) > .15 || Math.abs(Z[1] - rd.w) > .15) rd.wz = Z; } }
function strHalb(rd, s) { if (!rd.wz) return rd.w / 2; const T = Math.min(STR_UE, rd.len * .48), a = sstep(0, T, s), b = sstep(0, T, rd.len - s); return (rd.w + (rd.wz[0] - rd.w) * (1 - a) + (rd.wz[1] - rd.w) * (1 - b)) / 2; }
function strStellen(rd, SP) { if (!rd.wz) return SP; const T = Math.min(STR_UE, rd.len * .48), Z = []; for (const e of [0, 1]) if (Math.abs(rd.wz[e] - rd.w) > .15) for (const f of [.25, .5, .75, 1]) Z.push(e ? rd.len - T * f : T * f); return SP.filter((s, i) => i === 0 || i === SP.length - 1 || !Z.some(z => Math.abs(z - s) < .6)).concat(Z).sort((a, b) => a - b); }
// Strassennetz bauen: makeRoadSet am Stück (Landesstrassen in kleinen Zellen), makeRoadSetA in Häppchen von rund 20 ms (Regionen mit bis zu 11'000 Strassenstücken)
function makeRoadSet(...a) { const g = strassenBau(...a); let r; while (!(r = g.next()).done); return r.value; }
async function makeRoadSetA(...a) { const g = strassenBau(...a); let r; while (!(r = g.next()).done) await tick(); return r.value; }   // beim Reisen (busy, Bild ausgeblendet) längere Häppchen
// Eckdaten einer Strassenschicht kompakt: Normale und Farbe als Bytes, Angaben für src/asphalt.js als 2-mm-Schritte und Bytes (37 statt 68 Bytes je Ecke)
function strGeo(o) { const n = o.pos.length / 3, g = new THREE.BufferGeometry(), N = new Int8Array(n * 3), C = new Uint8Array(n * 3); for (let i = 0; i < n * 3; i++) { N[i] = Math.round(o.nor[i] * 127); C[i] = Math.round(clamp(o.col[i], 0, 1) * 255); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(o.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(o.uv), 2)); g.setIndex(o.idx);
  if (o.fb) { const S = new Float32Array(n), Q = new Int16Array(n * 2), E = new Uint8Array(n * 3), m = o.fb.length / 3; for (let i = 0; i < m; i++) { S[i] = o.fb[i * 3 + 1]; Q[i * 2] = Math.round(o.fb[i * 3] * 500); Q[i * 2 + 1] = Math.round(o.fb[i * 3 + 2] * 500); E[i * 3] = clamp(Math.round(o.fe[i * 3] * 20), 0, 255); E[i * 3 + 1] = o.fe[i * 3 + 1]; E[i * 3 + 2] = Math.round(o.fe[i * 3 + 2] * 255); }
    g.setAttribute('asS', new THREE.BufferAttribute(S, 1)); g.setAttribute('asQ', new THREE.BufferAttribute(Q, 2)); g.setAttribute('asE', new THREE.BufferAttribute(E, 3)); }
  return g; }
function* strassenBau(list, names, ox, oz, urbanAt, dorf, eigen) {        // eigen: Strassen einer Region – Fahrbahnpunkte ausserhalb ihres Quadrats werden nachgeführt (strassenNachfuehren)                // dorf: Merkmale der Dorfstrassen je Stück (src/strassen.js), sonst null
  const S = { roads: [], nodes: new Map(), rgrid: new Map(), bgrid: new Map(), g: new THREE.Group(), far: [], x0: 1e18, z0: 1e18, x1: -1e18, z1: -1e18 }; S.g.position.set(ox, 0, oz);
  for (let qa = 0; qa < list.length; qa++) { const a = list[qa], n = (a.length - 6) / 2; if (n < 2) continue; const pts = new Float64Array(n * 2), cum = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = pts[i * 2] = ox + a[6 + i * 2] / 10, z = pts[i * 2 + 1] = oz + a[7 + i * 2] / 10; cum[i] = i ? cum[i - 1] + Math.hypot(x - pts[i * 2 - 2], z - pts[i * 2 - 1]) : 0; if (x < S.x0) S.x0 = x; if (x > S.x1) S.x1 = x; if (z < S.z0) S.z0 = z; if (z > S.z1) S.z1 = z; }
    const rd = { ix: S.roads.length, cls: a[0], fl: a[1] & 255, nat: !!(a[1] & 256), name: names[a[2]] || '', w: a[3] / 10, y0: a[4] / 10, y1: a[5] / 10, pts, n, cum, len: cum[n - 1], k0: (ox * 10 + a[6]) + ',' + (oz * 10 + a[7]), k1: (ox * 10 + a[a.length - 2]) + ',' + (oz * 10 + a[a.length - 1]), kr: !!a.kr, set: S }; if (rd.len < .3) continue; if (dorf) dorfMerkmale(rd, dorf.get(rd.k0 + '|' + rd.k1)); S.roads.push(rd);
    for (const [k, end] of [[rd.k0, 0], [rd.k1, 1]]) { let l = S.nodes.get(k); if (!l) S.nodes.set(k, l = []); l.push({ rd, end }); }
    for (let i = 0; i < n - 1; i++) { const a0 = Math.floor(Math.min(pts[i * 2], pts[i * 2 + 2]) / 40), a1 = Math.floor(Math.max(pts[i * 2], pts[i * 2 + 2]) / 40), b0 = Math.floor(Math.min(pts[i * 2 + 1], pts[i * 2 + 3]) / 40), b1 = Math.floor(Math.max(pts[i * 2 + 1], pts[i * 2 + 3]) / 40); for (let x = a0; x <= a1; x++) for (let z = b0; z <= b1; z++) { const k = GK(x, z); let l = S.rgrid.get(k); if (!l) S.rgrid.set(k, l = []); l.push(rd.ix, i); if (rd.fl & 1) { let q = S.bgrid.get(k); if (!q) S.bgrid.set(k, q = []); q.push(rd.ix, i); } } } }
  strUebergang(S, eigen && feinN ? feinEnde : null);
  if (dorf) dorfSchnitte(S); if (eigen && eigen.gl) { S.gl = eigen.gl; S.glB = eigen.glB; }
  // Baender: dem Gelaende folgend, Bruecken als gerade Fahrbahn zwischen den Widerlagern
  const chunks = new Map(), layer = k => { let c = chunks.get(k); if (!c) chunks.set(k, c = [0, 1, 2].map(() => ({ pos: [], nor: [], col: [], uv: [], idx: [], rand: [] }))); return c; }, t = {};
  brVor(S, urbanAt, eigen); const BB = brBauer(S, ox, oz, eigen);          // Brücken: Bauart, Trottoirs, Sammelnetze (src/bruecke.js)
  yield* eckenSuchen(S);                                                   // ausgerundete Kreuzungsecken (src/ecken.js)
  let tB = performance.now(); for (const rd of S.roads) { if (performance.now() - tB > (busy || !started ? 150 : 20)) { yield; tB = performance.now(); } const br = rd.fl & 1; const Lc = layer(Math.floor(rd.pts[0] / 1000) + ',' + Math.floor(rd.pts[1] / 1000)), ns = Math.max(1, Math.ceil(rd.len / (rd.dorf ? 2.5 : rd.hb ? 4 : 8))), ext = rd.cls <= 5 && !br ? rd.w * .45 : 0, amP = eigen && feinN ? [feinEnde(rd.pts[0], rd.pts[1]), feinEnde(rd.pts[rd.n * 2 - 2], rd.pts[rd.n * 2 - 1])] : null, hS = amP && (amP[0] || amP[1]) ? strH : H, rTg = trogStrasse(rd);   // rTg: neben einer Rampenmauer (src/trog.js)
    // amP: endet an einem Tunnelportal, hS: Strassenhöhe
    const kreuz = br ? [0, 0] : [rd.k0, rd.k1].map(q => { const l = S.nodes.get(q); return !(l && l.length === 2 && l[0].rd.cls === l[1].rd.cls && l[0].rd !== l[1].rd); }), ortA = !!(rd.dorf || (urbanAt && urbanAt(rd.pts[0], rd.pts[1]))), saat = ((rd.pts[0] * 7.13 + rd.pts[1] * 3.77) % 1 + 1) % 1;   // für src/asphalt.js: Enden an Kreuzungen, im Ort, Zufallszahl je Stück
    const verdeckt = (x, z) => { if (br || rd.cls > 5) return false;                                                                    // Fahrbahnrand unter einer anderen Strasse (Kreuzung, parallele Spur): dort weder Wassersteine noch Randstein
      for (let gx = Math.floor((x - 7) / 40); gx <= Math.floor((x + 7) / 40); gx++) for (let gz = Math.floor((z - 7) / 40); gz <= Math.floor((z + 7) / 40); gz++) { const a = S.rgrid.get(GK(gx, gz)); if (!a) continue;
        for (let q = 0; q < a.length; q += 2) { const o = S.roads[a[q]]; if (o === rd || o.cls > 5 || o.fl & 1) continue; const i = a[q + 1], P = o.pts, x1 = P[i * 2], z1 = P[i * 2 + 1], dx = P[i * 2 + 2] - x1, dz = P[i * 2 + 3] - z1, t = clamp(((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz || 1), 0, 1), ex = x - x1 - dx * t, ez = z - z1 - dz * t; if (ex * ex + ez * ez < (o.w / 2 + .3) * (o.w / 2 + .3) && (t > 0 || i > 0) && (t < 1 || i < o.n - 2)) return true; } } return false; };
    // Fahrbahnstück zwischen zwei Querschnitten feiner teilen, wo das Gelände (25-m-Dreiecke) dazwischen einen Buckel oder eine Mulde hat: sonst sticht es durch den Belag. true, wenn geteilt.
    const feinM = (A, B) => (i, u, v) => { const a = A[i] + (A[i + (i > 3 ? 1 : 2)] - A[i]) * u, b = B[i] + (B[i + (i > 3 ? 1 : 2)] - B[i]) * u; return a + (b - a) * v; };
    const feiner = (A, B, w, lift) => { const D = (x, z) => { const fx = x / LATT, fz = z / LATT, i = Math.floor(fx), j = Math.floor(fz); if (feinN && feinDa(x, z)) return Math.floor(fx * 10) * 40960 + Math.floor(fz * 10) + .25; return i * 4096 + j + (fx - i + fz - j > 1 ? .5 : 0); }, d0 = D(A[0], A[1]); if (d0 === D(A[2], A[3]) && d0 === D(B[0], B[1]) && d0 === D(B[2], B[3])) return false;   // ganz in einem Dreieck: eben
      const M = feinM(A, B), U = w > 3.5 ? [0, .25, .5, .75, 1] : [0, .5, 1];
      for (const v of [0, .25, .5, .75, 1]) { for (const u of U) { const e = hS(M(0, u, v), M(1, u, v)) + lift - M(4, u, v); if (e > (coarse ? .13 : .09) || e < (coarse ? -.11 : -.06)) return true; } } return false; };   // auch in Mulden: sonst liegen Pfeile und Linien (Gelände + 0,21 m) unter dem Belag
    const feinBau = (o, A, B, w, lift, c, g0, g1, qm = 0, hq = w / 2) => { const M = feinM(A, B);                                                  // g0, g1: Nachbarstück ist grob – dort gerade Kante wie bei ihm, sonst klafft eine Ritze
      const nx = Math.max(1, Math.round(w / (coarse ? 3.6 : 2.6))), ny = Math.max(2, Math.round(Math.hypot(B[0] - A[0], B[1] - A[1]) / (coarse ? 4 : 2.7))), b0 = o.pos.length / 3;
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, x = M(0, u, v), z = M(1, u, v); if (eigen && (x < ox || x > ox + REG || z < oz || z > oz + REG)) o.rand.push(o.pos.length / 3, x, z, lift);
        o.pos.push(x - ox, (!j && g0 || j === ny && g1 ? M(4, u, v) : (rTg ? trogGleich(hS(x, z), M(4, u, v) - lift) : hS(x, z)) + lift) - M(10, u, v), z - oz); o.nor.push(0, 1, 0); o.col.push(c[0], c[1], c[2]); o.uv.push(x / 4, z / 4); o.fb.push(qm + w * (.5 - u), A[6] + (B[6] - A[6]) * v, hq); o.fe.push(M(7, u, v), A[9], saat);
        if (i && j) { const p = b0 + (j - 1) * (nx + 1) + i - 1, q = p + nx + 1; o.idx.push(p, q, p + 1, p + 1, q, q + 1); } } };
    const strip = (o, w, lift, c, ex0) => { const base = o.pos.length / 3, SP = br ? bogenStellen(rd, ns) : strStellen(rd, ekStellen(rd, bogenStellen(rd, ns))), ns_ = SP.length - 1; let k = 0; const fb = o.fb || (o.fb = []), fe = o.fe || (o.fe = []); while (fb.length < base * 3) { fb.push(0); fe.push(0); } const J = [];
      for (let q = -1; q <= ns_ + 1; q++) { const am = amP && (q === -1 ? amP[0] : q === ns_ + 1 ? amP[1] : null), ex = am ? .35 - am.s0 : ex0; if ((q === -1 || q === ns_ + 1) && !(ex > 0)) continue; let s = SP[clamp(q, 0, ns_)]; if (rd.bogig && s > .8 && s < rd.len - .8) bogenPos(rd, s, t); else roadPos(rd, clamp(s, .01, rd.len - .01), t); let x = t.x, z = t.z; if (q === -1) { x -= t.tx * ex; z -= t.tz * ex; } if (q === ns_ + 1) { x += t.tx * ex; z += t.tz * ex; }
        const hw = strHalb(rd, clamp(s, 0, rd.len)), mT = rTg ? hS(x, z) : 0, fl = rTg ? hw * trogWeit(x, z, x - t.tz * hw, z + t.tx * hw, mT) : hw, fr = rTg ? hw * trogWeit(x, z, x + t.tz * hw, z - t.tx * hw, mT) : hw; let jetzt; const lx = x - t.tz * fl, lz = z + t.tx * fl, rx = x + t.tz * fr, rz = z - t.tx * fr; let yl, yr; if (br) yl = yr = brLin(rd, s) + lift + .05; else { yl = hS(lx, lz) + lift; yr = hS(rx, rz) + lift; if (rTg) { const m = hS(x, z) + lift; yl = trogGleich(yl, m); yr = trogGleich(yr, m); } }
        if (eigen && !br) { const vi = o.pos.length / 3; if (lx < ox || lx > ox + REG || lz < oz || lz > oz + REG) o.rand.push(vi, lx, lz, lift); if (rx < ox || rx > ox + REG || rz < oz || rz > oz + REG) o.rand.push(vi + 1, rx, rz, lift); }
        o.pos.push(lx - ox, yl, lz - oz, rx - ox, yr, rz - oz); o.nor.push(0, 1, 0, 0, 1, 0); o.col.push(c[0], c[1], c[2], c[0], c[1], c[2]); o.uv.push(lx / 4, lz / 4, rx / 4, rz / 4);
        { const sa = q === -1 ? -ex : q === ns_ + 1 ? rd.len + ex : s, code = (br ? rd.br.code : rd.nat ? 8 : rd.cls) * 2 + (ortA ? 1 : 0), aus = k => [0, 1].some(e => { const d = e ? rd.len - sa : sa, q = rd.ek && rd.ek[e][k]; return kreuz[e] && (d < 0 || d === 0 && !(q && !q.e)); }), rl = ekRest(rd, 0, sa, kreuz), rr = ekRest(rd, 1, sa, kreuz); fb.push(hw, sa, hw, -hw, sa, hw);
          const tl = aus(0) || (ortA || rl < 14) && verdeckt(x - t.tz * hw, z + t.tx * hw), tr = aus(1) || (ortA || rr < 14) && verdeckt(x + t.tz * hw, z - t.tx * hw), vl = tl || rl <= 0, vr = tr || rr <= 0, P = o.pos, n = P.length; if (tl && !br) P[n - 5] -= .05; if (tr && !br) P[n - 2] -= .05;      // unter der anderen Strasse 5 cm tiefer: am Kreuzungsrand schaut kein Stück der Seitenstrasse hervor
          fe.push(vl ? 0 : rl, code, saat, vr ? 0 : rr, code, saat); jetzt = [lx, lz, rx, rz, yl, yr, sa, vl ? 0 : rl, vr ? 0 : rr, code, tl ? .05 : 0, tr ? .05 : 0]; }
        jetzt.i = o.pos.length / 3 - 2; J.push(jetzt); k++; }
      const fj = J.map((a, i) => !br && i + 1 < J.length && feiner(a, J[i + 1], w, lift)); for (let i = 0; i + 1 < J.length; i++) { const v = J[i].i, b = J[i + 1].i; if (fj[i]) feinBau(o, J[i], J[i + 1], rd.wz ? 2 * strHalb(rd, clamp((J[i][6] + J[i + 1][6]) / 2, 0, rd.len)) : w, lift, c, i > 0 && !fj[i - 1], i + 2 < J.length && !fj[i + 1]); else o.idx.push(v, b, v + 1, v + 1, b, b + 1); } };
    // Trottoirband der Städte: je Seite ein 1,8 m breiter Streifen (30 cm unter die Fahrbahn), an ausgerundeten Ecken bis zum Bogenanfang (Bogen: src/ecken.js)
    const trottBand = (o, k) => { const sd = k ? -1 : 1, hq = rd.w / 2 + (br ? rd.bt[k] : 1.8), qi = rd.w / 2 - (br ? 0 : .3), w = hq - qi, qm = sd * (hq + qi) / 2, E = [0, 1].map(q => rd.ek && rd.ek[q][k]), a = E[0] ? E[0].s : kreuz[0] ? -rd.w * .3 : 0, b = rd.len - (E[1] ? E[1].s : kreuz[1] ? -rd.w * .3 : 0); if (b - a < .3) return;
      const fb = o.fb || (o.fb = []), fe = o.fe || (o.fe = []), J = [], SP = [a, ...strStellen(rd, bogenStellen(rd, ns)).filter(s => s > a + .3 && s < b - .3 && (!br || s > 2.1 && s < rd.len - 2.1)), b]; if (br && rd.len > 5) { SP.splice(1, 0, 2); SP.splice(-1, 0, rd.len - 2); } while (fb.length < o.pos.length) { fb.push(0); fe.push(0); }
      for (const s of SP) { if (rd.bogig && s > .8 && s < rd.len - .8) bogenPos(rd, s, t); else roadPos(rd, clamp(s, .01, rd.len - .01), t); const ue = s < 0 ? s : s > rd.len ? s - rd.len : 0, x = t.x + t.tx * ue, z = t.z + t.tz * ue, dq = rd.wz ? sd * (strHalb(rd, clamp(s, 0, rd.len)) - rd.w / 2) : 0, ql = (k ? -qi : hq) + dq, qr = (k ? -hq : qi) + dq, rm = rTg ? hS(t.x, t.z) : 0, qa = k ? qr : ql, qb = k ? ql : qr, qn = rTg ? qb + (qa - qb) * trogWeit(x - t.tz * qb, z + t.tx * qb, x - t.tz * qa, z + t.tx * qa, rm) : qa, q1 = k ? ql : qn, q2 = k ? qn : qr, lx = x - t.tz * q1, lz = z + t.tx * q1, rx = x - t.tz * q2, rz = z + t.tx * q2, yb = br ? brY(rd, s) + brTrH(rd, s) : 0, yl = br ? yb : (rTg ? trogGleich(hS(lx, lz), rm) : hS(lx, lz)) + .09, yr = br ? yb : (rTg ? trogGleich(hS(rx, rz), rm) : hS(rx, rz)) + .09, vi = o.pos.length / 3;
        const v = !br && verdeckt(x - t.tz * (sd * (hq - .9) + dq), z + t.tx * (sd * (hq - .9) + dq)), r0 = ekRest(rd, k, s, kreuz), re = v ? 0 : r0 > 0 && rd.ek && (E[0] && s <= a || E[1] && s >= b) ? 99 : r0, ab = v ? .12 : 0;                          // auf einer anderen Fahrbahn: darunter
        if (eigen && !br) { if (lx < ox || lx > ox + REG || lz < oz || lz > oz + REG) o.rand.push(vi, lx, lz, .09); if (rx < ox || rx > ox + REG || rz < oz || rz > oz + REG) o.rand.push(vi + 1, rx, rz, .09); }
        o.pos.push(lx - ox, yl - ab, lz - oz, rx - ox, yr - ab, rz - oz); o.nor.push(0, 1, 0, 0, 1, 0); o.col.push(...SWC, ...SWC); o.uv.push(lx / 4, lz / 4, rx / 4, rz / 4); fb.push(ql, s, rd.w / 2 + 1.8 + sd * dq, qr, s, rd.w / 2 + 1.8 + sd * dq);   // Randstein im Shader: 1,8 m innerhalb
        fe.push(re, 100, saat, re, 100, saat);
        const q = [lx, lz, rx, rz, yl, yr, s, re, re, 100, ab, ab]; q.i = vi; J.push(q); }
      const fj = J.map((q, i) => !br && i + 1 < J.length && feiner(q, J[i + 1], w, .09)); for (let i = 0; i + 1 < J.length; i++) { const v = J[i].i, q = J[i + 1].i; if (fj[i]) feinBau(o, J[i], J[i + 1], w, .09, SWC, i > 0 && !fj[i - 1], i + 2 < J.length && !fj[i + 1], qm, hq); else o.idx.push(v, q, v + 1, v + 1, q, q + 1); } };
    if (!rd.dorf && urbanAt && rd.cls >= 1 && rd.cls <= 4 && !br && urbanAt(rd.pts[0], rd.pts[1])) for (const k of [0, 1]) trottBand(Lc[0], k);
    if (br && rd.bt) for (const k of [0, 1]) if (rd.bt[k]) trottBand(Lc[0], k);
    if (!br || !rd.br.deck) strip(Lc[1], rd.w, .17 - rd.cls * .004, br && rd.br.farbe || (rd.nat ? RC_NATUR : RC[rd.cls]), ext);
    if (rd.dorf) dorfZeichnen(rd, Lc, ox, oz);                        // Dorfstrassen: belegte Trottoirs und Markierungen statt der allgemeinen
    else if (rd.cls >= 1 && rd.cls <= 3 && !(rd.fl & 2) && rd.len > 24 && rd.w >= 5.7 && !rd.nat) { const o = Lc[2]; for (let s = 6; s < rd.len - 6; s += 10) { roadPos(rd, s, t); const k = o.pos.length / 3, hx = t.tx * 1.6, hz = t.tz * 1.6, nx = -t.tz * .09, nz = t.tx * .09, yb = brLin(rd, s) + .05, y = (br ? yb : hS(t.x - hx, t.z - hz)) + .22, y2 = (br ? yb : hS(t.x + hx, t.z + hz)) + .22; o.pos.push(t.x - hx + nx - ox, y, t.z - hz + nz - oz, t.x - hx - nx - ox, y, t.z - hz - nz - oz, t.x + hx + nx - ox, y2, t.z + hz + nz - oz, t.x + hx - nx - ox, y2, t.z + hz - nz - oz);   // beide Enden dem Gelände nach
      for (let q = 0; q < 4; q++) { o.nor.push(0, 1, 0); o.col.push(WHITE[0], WHITE[1], WHITE[2]); o.uv.push(0, 0); } o.idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); if (eigen && !br && (t.x < ox || t.x > ox + REG || t.z < oz || t.z > oz + REG)) for (let q = 0; q < 4; q++) o.rand.push(k + q, t.x, t.z, .22); } }
    if (!rd.dorf && rd.fl & 2 && rd.cls <= 2 && rd.len > 12 && !(rd.kr && rd.w < 9)) { const o = Lc[2], hw = rd.w / 2, nL = Math.max(1, Math.round((rd.w - .8) / 3.2)), ab = rd.cls === 0;   // Einbahn-Fahrbahnen: Spurtrennlinien, Autobahn/Autostrasse auch Randlinien (genähert)
      const dash = (s, q, h, b) => { roadPos(rd, s, t); const k = o.pos.length / 3, hx = t.tx * h, hz = t.tz * h, px = t.x - t.tz * q, pz = t.z + t.tx * q, nx = -t.tz * b, nz = t.tx * b, yb = brLin(rd, s) + .05, y = (br ? yb : hS(px - hx, pz - hz)) + .22, y2 = (br ? yb : hS(px + hx, pz + hz)) + .22;
        o.pos.push(px - hx + nx - ox, y, pz - hz + nz - oz, px - hx - nx - ox, y, pz - hz - nz - oz, px + hx + nx - ox, y2, pz + hz + nz - oz, px + hx - nx - ox, y2, pz + hz - nz - oz); for (let q2 = 0; q2 < 4; q2++) { o.nor.push(0, 1, 0); o.col.push(WHITE[0], WHITE[1], WHITE[2]); o.uv.push(0, 0); }
        o.idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); if (eigen && !br && (px < ox || px > ox + REG || pz < oz || pz > oz + REG)) for (let q2 = 0; q2 < 4; q2++) o.rand.push(k + q2, px, pz, .22); };
      const st = ab ? 18 : 9, dh = ab ? 3 : 1.5; for (let i = 1; i < nL; i++) { const q = -hw + .4 + i * (rd.w - .8) / nL; for (let s = 4 + dh; s < rd.len - 4 - dh; s += st) dash(s, q, dh, .075); }   // Spurtrennlinien 6/12 m bzw. 3/6 m
      if (ab) for (const q of [-(hw - .3), hw - .3]) for (let s = 2; s < rd.len - 2; s += 4) dash(Math.min(s + 2, rd.len - .01) - 0, q, Math.min(2, (rd.len - s) / 2), .1); }   // Randlinien durchgezogen (4-m-Stücke)
    if (br) brueckeBau(S, rd, BB, eigen);                                    // Tragwerk, Geländer, Pfeiler (src/bruecke.js)
  }
  yield* eckenBau(S, layer, ox, oz, eigen, urbanAt);                       // Belag und Trottoir in den Kreuzungsecken
  for (const [key, Ls] of chunks) { if (performance.now() - tB > (busy || !started ? 150 : 20)) { yield; tB = performance.now(); } const [cx, cz] = key.split(',').map(Number); Ls.forEach((o, i) => { if (!o.idx.length) return; const m = new THREE.Mesh(strGeo(o), zRoadMat[i]); m.receiveShadow = true; m.frustumCulled = false; m.userData.c = { x: cx * 1000 + 500, z: cz * 1000 + 500 }; S.g.add(m); S.far.push(m); if (o.rand && o.rand.length) m.userData.rand = o.rand; }); }
  BB.fertig();
  scene.add(S.g); roadSets.add(S); return S;
}
function freeRoadSet(S) { roadSets.delete(S); scene.remove(S.g); S.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
// naechster Punkt auf einer Strasse; liefert {rd, s, x, z, tx, tz, d}
function nearRoad(x, z, maxCls, maxD, noBridge, minCls) { let best = null, bd = maxD; const c0 = Math.floor((x - maxD) / 40), c1 = Math.floor((x + maxD) / 40), d0 = Math.floor((z - maxD) / 40), d1 = Math.floor((z + maxD) / 40), brute = (c1 - c0) * (d1 - d0) > 500; minCls = minCls || 0;
  const test = (rd, i) => { const P = rd.pts, x1 = P[i * 2], z1 = P[i * 2 + 1], dx = P[i * 2 + 2] - x1, dz = P[i * 2 + 3] - z1, l2 = dx * dx + dz * dz || 1, t = clamp(((x - x1) * dx + (z - z1) * dz) / l2, 0, 1), px = x1 + dx * t, pz = z1 + dz * t, d = Math.hypot(x - px, z - pz); if (d < bd) { bd = d; const l = Math.sqrt(l2); best = { rd, s: rd.cum[i] + t * l, x: px, z: pz, tx: dx / l, tz: dz / l, d }; } };
  for (const S of roadSets) { if (x < S.x0 - maxD || x > S.x1 + maxD || z < S.z0 - maxD || z > S.z1 + maxD) continue;
    if (brute) { for (const rd of S.roads) { if (rd.cls > maxCls || rd.cls < minCls || (noBridge && rd.fl & 1)) continue; for (let i = 0; i < rd.n - 1; i++) test(rd, i); } continue; }
    for (let cx = c0; cx <= c1; cx++) for (let cz = d0; cz <= d1; cz++) { const a = S.rgrid.get(GK(cx, cz)); if (!a) continue; for (let q = 0; q < a.length; q += 2) { const rd = S.roads[a[q]]; if (rd.cls > maxCls || rd.cls < minCls || (noBridge && rd.fl & 1)) continue; test(rd, a[q + 1]); } } }
  return best; }
function nodeOpts(key) { let out = null; for (const S of roadSets) { const l = S.nodes.get(key); if (l) out = out ? out.concat(l) : l; } return out || []; }
// Bodenhoehe inkl. Bruecken (y = aktuelle Hoehe des Objekts, damit man auch unter einer Bruecke durchkommt)
let bodenHook = null;                                                  // weitere begehbare Flächen (src/bahn.js: Bahnsteige)
function ground(x, z, y) { let g = H(x, z); const k = GK(Math.floor(x / 40), Math.floor(z / 40));
  for (const S of roadSets) { const tr = S.tgrid && S.tgrid.get(k); if (tr) { const tg = dorfTrottoir(S, tr, x, z) - .1; if (tg > g) g = tg; }   // erhöhtes Dorftrottoir (src/strassen.js)
    const a = S.bgrid.get(k); if (!a) continue; for (let q = 0; q < a.length; q += 2) { const rd = S.roads[a[q]], i = a[q + 1], P = rd.pts, x1 = P[i * 2], z1 = P[i * 2 + 1], dx = P[i * 2 + 2] - x1, dz = P[i * 2 + 3] - z1, l2 = dx * dx + dz * dz || 1, t = clamp(((x - x1) * dx + (z - z1) * dz) / l2, 0, 1), dq = Math.hypot(x - x1 - dx * t, z - z1 - dz * t), tw = rd.bt && dq > rd.w / 2 ? rd.bt[(z - z1) * dx - (x - x1) * dz > 0 ? 0 : 1] : 0; if (dq > rd.w / 2 + .35 + tw) continue; const s = rd.cum[i] + t * Math.sqrt(l2), yd = brLin(rd, s) + .12 + (tw ? brTrH(rd, s) : 0); if (y >= yd - 2.6 && yd > g) g = yd; } }
  if (bodenHook) { const b = bodenHook(x, z, y); if (b > g) g = b; }
  { const t = trpBei(x, z, false); if (t !== null && y > t - 1.4 && y < t + 1.6) return t; }        // auf einer Treppe (src/treppen.js), auch wenn das Gelände daneben höher liegt
  if (feinN) { const t = tunnelBoden(x, z, y); if (t > -1e8) return t; }                         // im Tunnel (src/portale.js)
  return g + .1; }
// Die gezeichnete Fahrbahn liegt rund 17 cm über dem Gelände, ground() nur 10 cm: Räder und Schuhe auf der Strasse steckten 7 cm im Belag, der weiche Schatten lag darunter.
// Diesen Rest hebt nur die Darstellung an. Brücken, Trottoirs und Bahnsteige haben in ground() schon ihre volle Höhe.
const fahrbahnRest = rd => rd.fl & 1 ? 0 : .07 - rd.cls * .004;
function fahrbahnHub(x, z, y) { const g = H(x, z); if (y > g + .115 || y < g) return 0; const k = GK(Math.floor(x / 40), Math.floor(z / 40)); let h = 0;
  for (const S of roadSets) { const a = S.rgrid.get(k); if (!a) continue; for (let q = 0; q < a.length; q += 2) { const rd = S.roads[a[q]], r = fahrbahnRest(rd); if (r <= h) continue; const i = a[q + 1], P = rd.pts, x1 = P[i * 2], z1 = P[i * 2 + 1], dx = P[i * 2 + 2] - x1, dz = P[i * 2 + 3] - z1, t = clamp(((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(x - x1 - dx * t, z - z1 - dz * t) < rd.w / 2) h = r; } }
  return h; }
const hubGlatt = (o, dt, an) => o.hub = lerp(o.hub || 0, an ? fahrbahnHub(o.x, o.z, o.y) : 0, Math.min(1, dt * 9));

// Strassen ragen über die Regionsgrenze: beim Bau fehlt dort oft noch die Nachbarregion (H = grobes Landesmodell), die Fahrbahn schwebt oder versinkt.
// Ist die Nachbarregion bereit, bekommen diese Punkte ihre richtige Höhe (gespeichert je Netz: Punkt, x, z, Anhebung).
function strassenNachfuehren(R) { const x0 = R.x0 - .01, z0 = R.z0 - .01, x1 = R.x0 + REG + .01, z1 = R.z0 + REG + .01;
  for (const Q of regions.values()) { if (!Q.g || Math.abs(Q.ix - R.ix) > 1 || Math.abs(Q.iz - R.iz) > 1) continue; const alle = Q === R;   // eigene Randpunkte ganz: der Nachbar kann fertig geworden sein, während R noch baute
    for (const G of [Q.g, Q.set && Q.set.g]) if (G) G.traverse(m => { const L = m.userData && m.userData.rand; if (!L) return; const P = m.geometry.attributes.position; let n = 0;
      for (let k = 0; k < L.length; k += 4) { const x = L[k + 1], z = L[k + 2]; if (!alle && (x < x0 || x > x1 || z < z0 || z > z1)) continue; P.setY(L[k], H(x, z) + L[k + 3]); n++; }
      if (n) { P.needsUpdate = true; m.geometry.computeBoundingSphere(); } }); } }
/* ============================================================ Regionen: Gebaeude, Wasser, Baeume auf echtem Gelaende */
function decodeDem(b64) { const raw = atob(b64), out = new Float32Array(NL * NL); let p = 0; for (let r = 0; r < NL; r++) { let prev = 0; for (let c = 0; c < NL; c++) { let u = 0, sh = 0, b; do { b = raw.charCodeAt(p++); u |= (b & 127) << sh; sh += 7; } while (b & 128); prev += (u >>> 1) ^ -(u & 1); out[r * NL + c] = prev / 10; } } return out; }
// Runde Tanks, die als Grundriss-Haus mit Fenstern gebaut würden: ersetzt durch das gemessene Silo (ort/kleinbauten.json, Feld ersetzt; pipeline/kleinbauten.py)
const kbErsetzt = (typeof fetch === 'function' ? fetch('ort/kleinbauten.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => ((d && d.bauten) || []).filter(b => b.ersetzt).map(b => b.ersetzt));
function regSeg(R, ax, az, bx, bz, h) { const S = R.segArr, id = S.length / 5; S.push(ax, az, bx, bz, h); const x0 = Math.floor(Math.min(ax, bx) / 24), x1 = Math.floor(Math.max(ax, bx) / 24), z0 = Math.floor(Math.min(az, bz) / 24), z1 = Math.floor(Math.max(az, bz) / 24); for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = GK(x, z); let a = R.segs.get(k); if (!a) R.segs.set(k, a = []); a.push(id); } }
// (fx, fz): Lage vor dem Schritt. Dann schiebt eine Wand auf die Seite zurück, von der man kommt (Schritte sind kürzer als r: Figur 0,3 m bei r 0,42 m,
// Fahrzeug höchstens 0,9 m bei r ab 1,2 m). Ohne vorige Lage auf die linke Seite (+o), wie bisher. Einzelne Wandstücke laufen verkehrt herum (gemessene
// Grundrisse, Fläcke 28 von 817): dort schob die alte Regel die Figur ins Haus (Prüfung 11.12.2026: 13 von 28 Fläcke, 7 von 7 Gunzwil).
function collide(x, z, r, y, fx, fz) { hit.on = false; hit.top = -1e9; const cx = Math.floor(x / 24), cz = Math.floor(z / 24), vor = fx !== undefined;
  for (let pass = 0; pass < 3; pass++) { let rueck = false;       // bis dreimal: in spitzen Ecken schiebt eine Wand über die andere (Fläcke, Prüfung 11.12.2026)
  for (const R of regions.values()) { if (!R.segs || x < R.x0 - 60 || x > R.x0 + REG + 60 || z < R.z0 - 60 || z > R.z0 + REG + 60) continue; const S = R.segArr;
    for (let ax = cx - 1; ax <= cx + 1; ax++) for (let az = cz - 1; az <= cz + 1; az++) { const a = R.segs.get(GK(ax, az)); if (!a) continue;
      for (let q = 0; q < a.length; q++) { const o = a[q] * 5; if (y > S[o + 4]) continue; const x1 = S[o], z1 = S[o + 1], dx = S[o + 2] - x1, dz = S[o + 3] - z1, l2 = dx * dx + dz * dz; const t = l2 > 0 ? clamp(((x - x1) * dx + (z - z1) * dz) / l2, 0, 1) : 0, px = x1 + dx * t, pz = z1 + dz * t; let ex = x - px, ez = z - pz; const d2 = ex * ex + ez * ez; if (d2 >= r * r * .9999) continue;
        if (l2 > 0) { const l = Math.sqrt(l2); let ox = -dz / l, oz = dx / l; if (vor && (fx - x1) * ox + (fz - z1) * oz < 0) { ox = -ox; oz = -oz; }
          if (ex * ox + ez * oz < 0 && t > 0 && t < 1) { ex = ox; ez = oz; } else if (d2 > 1e-8) { const d = Math.sqrt(d2); ex /= d; ez /= d; } else { ex = ox; ez = oz; } }
        else if (d2 > 1e-8) { const d = Math.sqrt(d2); ex /= d; ez /= d; } else { ex = 1; ez = 0; }
        x = px + ex * r; z = pz + ez * r; hit.on = true; rueck = true; hit.nx = ex; hit.nz = ez; if (S[o + 4] > hit.top) hit.top = S[o + 4]; } } }
  if (!rueck) break; }
  if (brKoll(x, z, r, y, fx, fz)) { x = BR.x; z = BR.z; }                   // Brückengeländer (src/bruecke.js)
  hit.x = x; hit.z = z; return hit.on; }
// Anzahl der Kollisionskanten (Oberkante über y) zwischen zwei Punkten: gerade = ausserhalb geschlossener Umrisse (Busch, Hecke, Mauer), ungerade = darin
function kreuzungen(x0, z0, x1, z1, y) { let n = 0; const ga = Math.floor(Math.min(x0, x1) / 24), gb = Math.floor(Math.max(x0, x1) / 24), ha = Math.floor(Math.min(z0, z1) / 24), hb = Math.floor(Math.max(z0, z1) / 24), dx = x1 - x0, dz = z1 - z0, seen = new Set();
  for (const R of regions.values()) { if (!R.segs || x0 < R.x0 - 60 || x0 > R.x0 + REG + 60 || z0 < R.z0 - 60 || z0 > R.z0 + REG + 60) continue; const S = R.segArr;
    for (let gx = ga; gx <= gb; gx++) for (let gz = ha; gz <= hb; gz++) { const a = R.segs.get(GK(gx, gz)); if (!a) continue;
      for (const id of a) { if (seen.has(id)) continue; seen.add(id); const o = id * 5; if (S[o + 4] < y) continue; const ex = S[o + 2] - S[o], ez = S[o + 3] - S[o + 1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue;
        const t = ((S[o] - x0) * ez - (S[o + 1] - z0) * ex) / den, u = ((S[o] - x0) * dz - (S[o + 1] - z0) * dx) / den; if (t > 0 && t <= 1 && u >= 0 && u < 1) n++; } } }
  return n; }
function obb(xs, zs, n) { let best = null; for (let i = 0; i < n; i++) { const j = (i + 1) % n; let dx = xs[j] - xs[i], dz = zs[j] - zs[i]; const l = Math.hypot(dx, dz); if (l < .5) continue; dx /= l; dz /= l; let u0 = 1e18, u1 = -1e18, v0 = 1e18, v1 = -1e18; for (let k = 0; k < n; k++) { const u = xs[k] * dx + zs[k] * dz, v = -xs[k] * dz + zs[k] * dx; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; } const A = (u1 - u0) * (v1 - v0); if (!best || A < best.A) best = { A, dx, dz, u0, u1, v0, v1 }; }
  if (!best) return null; let { dx, dz, u0, u1, v0, v1 } = best, a = (u1 - u0) / 2, b = (v1 - v0) / 2; const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2, cx = uc * dx - vc * dz, cz = uc * dz + vc * dx; if (b > a) { const t = a; a = b; b = t; const ndx = -dz, ndz = dx; dx = ndx; dz = ndz; } return { A: best.A, ux: dx, uz: dz, cx, cz, a, b }; }
const tick = () => new Promise(r => setTimeout(r, 0));
const obucket = (M, k) => { let o = M.get(k); if (!o) M.set(k, o = { pos: [], nor: [], uv: [], col: [], idx: [] }); return o; };
/* Höhe einer Wasserfläche. rawH an den Umrisspunkten mischt im 25-m-Gitter Ufer und See und liegt darum bis über 1 m zu hoch.
   See: Die Gitterpunkte in der Wassermaske nahe dem Umriss liegen innerhalb von 0,6 m (10. bis 90. Perzentil); dann gilt ihr Median für die ganze Fläche (flacher Seespiegel).
   Sonst (Fluss mit Gefälle, See und Fluss in einer Fläche, zu wenige Punkte) null: dann je Ecke wasserEcke. */
function wasserSpiegel(R, con, x0, z0) { const Hs = [], seen = new Set(), step = Math.max(1, Math.floor(con.length / 400));
  for (let n = 0; n < con.length; n += step) { const i0 = Math.floor(con[n].x / LATT), j0 = Math.floor(con[n].y / LATT);
    for (let j = j0 - 1; j <= j0 + 2; j++) for (let i = i0 - 1; i <= i0 + 2; i++) { if (i < 0 || j < 0 || i >= NL || j >= NL) continue; const k = j * NL + i; if (seen.has(k)) continue; seen.add(k);
      if (regWater(R, x0 + i * LATT, z0 + j * LATT)) Hs.push(R.dem[k]); } }
  if (Hs.length < 6) return null; Hs.sort((a, b) => a - b); const p = q => Hs[Math.min(Hs.length - 1, Math.floor(q * Hs.length))];
  return p(.9) - p(.1) < .6 ? p(.5) : null; }
function wasserEcke(R, lx, lz, x0, z0) {   // Fluss oder See mit Fluss in einer Fläche: 30-%-Wert der Gitterpunkte in der Maske um die Ecke (rund 40 m), nie höher als rawH an der Ecke
  const i0 = Math.floor(lx / LATT), j0 = Math.floor(lz / LATT), Hs = [], h = rawH(R, lx + x0, lz + z0);
  for (let j = j0 - 1; j <= j0 + 2; j++) for (let i = i0 - 1; i <= i0 + 2; i++) if (i >= 0 && j >= 0 && i < NL && j < NL && regWater(R, x0 + i * LATT, z0 + j * LATT)) Hs.push(R.dem[j * NL + i]);
  if (!Hs.length) return h; Hs.sort((a, b) => a - b); return Math.min(h, Hs[Math.floor(Hs.length * .3)]); }
async function buildRegion(R, d, b3, tr, ob, bo, wz, gb, gs, bg) {
  if (gs && gs.roads && gs.roads.length) { const o = (d.names || []).length; d.names = (d.names || []).concat(gs.names || []); d.roads = (d.roads || []).concat(gs.roads.map(r => { r[2] += o; return r; })); }   // Strassen jenseits der Grenze (grenzstrassen/, pipeline/grenzstrassen.py)
  if (d.roads) { bogenStrassen(d.roads); R.kr = kreiselFinden(d.roads, R.x0, R.z0); }   // Kurven rund (src/bogen.js), Kreisel (src/kreisel.js)
  if (wz && wz.water && wz.water.length) d.water = (d.water || []).concat(wz.water);
  if (gb && gb.bld && gb.bld.length) d.bld = (d.bld || []).concat(gb.bld);   // Gebäude jenseits der Grenze (grenzbauten/, pipeline/grenzbauten.py): der Schweizer OSM-Auszug endet an der Grenze   // Grenzseen und Wasser im Grenzgebiet (wasser/, pipeline/grenzseen.py): im Schweizer OSM-Auszug ohne Fläche
  if (R.nzb) d.bld = (d.bld || []).concat(R.nzb);   // fehlende Trafostationen (nutzung/, pipeline/nutzung.py)
  const x0 = R.x0, z0 = R.z0, r = rng32(R.ix * 7919 + R.iz * 104729 | 0); R.g.position.set(x0, 0, z0); R.far = []; R.segs = new Map(); R.segArr = []; R.parked = [];
  R.dem = decodeDem(d.dem); await dorfBereit; R.dorfGel = dorfGelaende(R); if (tr || bo) trInit(R, tr, bo);      // Dorfstrassen: Gelände an den Strassen (src/strassen.js)
  /* Wasser: Maske fuer Schwimmen/Sperren, Gelaende darunter absenken */
  const M = coarse ? 1024 : 2048, sc = M / REG, mc = document.createElement('canvas'); mc.width = mc.height = M; const mg = mc.getContext('2d', { willReadFrequently: true }); mg.fillStyle = '#f00'; const wpolys = [];
  for (const w of d.water) { const mk = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push(new THREE.Vector2(a[i] / 10, a[i + 1] / 10)); return o; }, con = mk(w.o), holes = (w.h || []).map(mk).filter(h => h.length > 2); if (con.length < 3) continue; wpolys.push([con, holes]);
    mg.beginPath(); for (const ring of [con, ...holes]) { ring.forEach((q, i) => { i ? mg.lineTo(q.x * sc, q.y * sc) : mg.moveTo(q.x * sc, q.y * sc); }); mg.closePath(); } mg.fill('evenodd'); }
  const hc = new Float32Array(R.dem);
  if (wpolys.length) { const id = mg.getImageData(0, 0, M, M).data, wm = new Uint8Array(M * M); for (let i = 0; i < M * M; i++) wm[i] = id[i * 4 + 3] > 127 ? 1 : 0; R.wm = wm; R.wmN = M; R.wsc = sc; R.wpolys = wpolys;     /* genaue Umrisse: Kleinobjekte am Ufer (src/objekte.js) */
    for (let j = 0; j < NL; j++) for (let i = 0; i < NL; i++) { const u = Math.min(M - 1, i * LATT * sc | 0), v = Math.min(M - 1, j * LATT * sc | 0); if (wm[v * M + u]) hc[j * NL + i] -= 2.4; } }
  if (R.prt) feinLaden(R, hc);                                             // feines Gelände und Tunnel (src/portale.js)
  trogPlan(R, d.roads || []); hangStrassen(R, hc, (d.roads || []).concat(hangGleise(bg))); trogKnoten(R);             // Strassen und Gleise eben im Hang (src/hang.js)
  R.hc = hc; _lr = null; await tick();
  /* Strassen */
  const towns = PLACES.filter(p => p.kind !== 'village' && p.x > x0 - 2500 && p.x < x0 + REG + 2500 && p.z > z0 - 2500 && p.z < z0 + REG + 2500);
  R.set = await makeRoadSetA(d.roads, d.names, x0, z0, towns.length ? (x, z) => towns.some(p => Math.hypot(x - p.x, z - p.z) < p.r + 250) : null, dorfStrassen(R), { gl: brGleisNetz(R, bg), glB: brGleisNetz(R, bg, 1) }); R.far.push(...R.set.far); dorfZusaetze(R); await tick(); brBahn(R, bg); await tick();
  /* Gebaeude */
  const CH = 400, chunks = new Map(), patches = IMGS.filter(im => im.pr === 3 && im.x0 < x0 + REG && im.x1 > x0 && im.z0 < z0 + REG && im.z1 > z0); R.patches = patches; R.hi = IMGS.filter(im => im.pr === 4 && im.x0 < x0 + REG && im.x1 > x0 && im.z0 < z0 + REG && im.z1 > z0).sort((a, b) => (a.x1 - a.x0) - (b.x1 - b.x0)); if (b3) b3Init(R, b3); if (R.tr) trArt(R);
  const chunk = (x, z) => { const k = Math.floor(x / CH) + ',' + Math.floor(z / CH); let c = chunks.get(k); if (!c) chunks.set(k, c = { w: new Map(), gf: new Map(), r: { pos: [], nor: [], col: [] }, dg: { pos: [], nor: [], col: [], zahl: true }, rt: { pos: [], nor: [], col: [], dq: [] }, rp: new Map(), x: (Math.floor(x / CH) + .5) * CH + x0, z: (Math.floor(z / CH) + .5) * CH + z0 }); return c; };
  let Rf, Rt, Rp, Pim, rc, rty = 0, qo = [0, 0, 0], tux = 1, tuz = 0;
  const dachPush = (o, nx, ny, nz, ax, ay, az, bx, by, bz, cx, cy, cz, q) => { const um = ny < 0; if (um) { nx = -nx; ny = -ny; nz = -nz; let t = bx; bx = cx; cx = t; t = by; by = cy; cy = t; t = bz; bz = cz; cz = t; } const e = dachE(nx, nz), a = rty * 40 / 255; o.pos.push(ax, ay, az, bx, by, bz, cx, cy, cz); o.nor.push(nx, ny, nz, nx, ny, nz, nx, ny, nz); o.col.push(q[0], q[1], q[2], a, q[0], q[1], q[2], a, q[0], q[1], q[2], a); dachQ(o.dq, e, ...qo, ax, ay, az); dachQ(o.dq, e, ...qo, bx, by, bz); dachQ(o.dq, e, ...qo, cx, cy, cz); };
  const tri = (ax, ay, az, bx, by, bz, cx, cy, cz, c, tile) => { const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-6) return; nx /= l; ny /= l; nz /= l;
    if (tile) { const q = c || rc; dachPush(Rt, nx, ny, nz, ax, ay, az, bx, by, bz, cx, cy, cz, q); return; }
    if (Pim && !c) { const U = x => (x + x0 - Pim.x0) / (Pim.x1 - Pim.x0), V = z => 1 - (z + z0 - Pim.z0) / (Pim.z1 - Pim.z0); if (ny < 0) Rp.uv.push(U(ax), V(az), U(cx), V(cz), U(bx), V(bz)); else Rp.uv.push(U(ax), V(az), U(bx), V(bz), U(cx), V(cz)); dachPush(Rp, nx, ny, nz, ax, ay, az, bx, by, bz, cx, cy, cz, rc); return; }
    const o = Rf;
    if (ny < 0) { o.pos.push(ax, ay, az, cx, cy, cz, bx, by, bz); nx = -nx; ny = -ny; nz = -nz; } else o.pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    o.nor.push(nx, ny, nz, nx, ny, nz, nx, ny, nz); const q = c || rc; o.col.push(q[0], q[1], q[2], q[0], q[1], q[2], q[0], q[1], q[2]); };
  const B = d.bld, ERS = await kbErsetzt, OB_ = []; let last = performance.now();
  for (let bi = 0; bi < B.length; bi++) {
    if ((bi & 255) === 0 && performance.now() - last > 14) { await tick(); last = performance.now(); if (R.dead) return; }
    const b = B[bi], church = b[1] & 8, rf = b[2] / 10, base = b[3] / 10, bc = b[4], n = (b.length - 5) / 2; if (n < 3 || b[0] <= b[3]) continue;
    const xs = new Array(n), zs = new Array(n); let S = 0, cx = 0, cz = 0, gmin = 1e9, x0b = 1e9, x1b = -1e9, z0b = 1e9, z1b = -1e9;
    for (let i = 0; i < n; i++) { const x = xs[i] = b[5 + i * 2] / 10, z = zs[i] = b[6 + i * 2] / 10; cx += x; cz += z; if (x < x0b) x0b = x; if (x > x1b) x1b = x; if (z < z0b) z0b = z; if (z > z1b) z1b = z; }
    if (brUeberdacht(R, (x0b + x1b) / 2 + x0, (z0b + z1b) / 2 + z0, Math.hypot(x1b - x0b, z1b - z0b))) continue;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; S += xs[i] * zs[j] - xs[j] * zs[i]; }
    if (S > 0) { xs.reverse(); zs.reverse(); }
    const area = Math.abs(S) / 2; cx /= n; cz /= n; if (coarse && area < 22) continue;
    if (ERS.length && ERS.some(([ex, ez]) => Math.abs(cx + x0 - ex) < 2.5 && Math.abs(cz + z0 - ez) < 2.5)) continue;   // runder Tank: das gemessene Silo (ort/kleinbauten.json) steht an seiner Stelle
    OB_.push(x0b, x1b, z0b, z1b); R.osmB = OB_; const [h, ty, TRF, KL] = nutzKlein(R, b, area, n, x0b, x1b, z0b, z1b);   // geschätzte Höhen kleiner Nebenbauten, Trafostationen (src/nutzung.js)
    for (let i = 0; i < n; i += n > 8 ? 2 : 1) { const g = H(xs[i] + x0, zs[i] + z0); if (g < gmin) gmin = g; }
    const gav = Math.max(gmin, H(cx + x0, cz + z0)), bot = gmin - .5 + base, top = gav + h, c = chunk(cx, cz), hs = h2(b[5], b[6]), st = nutzStil(houseStyle(church ? 4 : ty, (x0b + x1b) / 2 + x0, (z0b + z1b) / 2 + z0, hs, h2(b[6] + 3, b[5]), WALLC[ty][hs * WALLC[ty].length | 0], x1b - x0b, z1b - z0b), church || base > 1.5 ? 0 : ty, KL && area < 21 ? Math.min(area, 13.9) : area, area / Math.max(1, laengste(xs, zs)), laengste(xs, zs), h, cx + x0, cz + z0, hs, h2(b[6] + 3, b[5])),
      kl_ = KL && st.nb && !st.nb.holz && !st.nb.blech && (st.up = st.gf = 'putz_glatt'),   // kein Fachwerk am Gartenhaus
      Wl = obucket(c.w, st.up), G = obucket(c.gf, st.gf), wc = st.cu, sh = .9 + h2(b[6], b[5]) * .16, cr = wc[0] * sh, cg = wc[1] * sh, cb = wc[2] * sh, gcr = st.cg[0] * sh, gcg = st.cg[1] * sh, gcb = st.cg[2] * sh, sroof = st.roof;
    if (ty === 3 && !church && !TRF && !KL && n > 7 && base < .5) { const E = xs.map((x, i) => [x, zs[i], xs[(i + 1) % n], zs[(i + 1) % n]]), S = siloForm(E); if (S && h > Math.max(3.8, S[2] * 2.3)) { siloBau(k => obucket(c.w, k), 1, 1, S[0], S[1], S[2], bot, gmin, gmin + h, null, !coarse, S[0] + x0, S[1] + z0); for (const e of E) regSeg(R, e[0] + x0, e[1] + z0, e[2] + x0, e[3] + z0, gmin + h); continue; } }   // rundes Silo (src/silo.js)
    const KIR = kirArt(st.up) || church && !domArt(st.up) && !palArt(st.up), KT = KIR ? obucket(c.w, 'kirche.teile') : null, kg = KIR ? kirAblage(KT, [cr, cg, cb]) : null, kh = KIR ? h2(Math.round((cx + x0) / 80), Math.round((cz + z0) / 80)) : 0;
    let nbo = null; const gfTop = base > 0 || coarse && top - gav >= 4.3 ? bot : top - gav < 4.3 ? top : gav + 3.1, nf = Math.max(1, Math.round((top - gfTop) / 3.1)), v0 = .01, v1 = .99;
    const DG = R.dg && base < 2.5 && !church ? dgHaus(R, x0b, z0b, x1b, z1b, xs.map((x, i) => { const j = (i + 1) % n; return [x, zs[i], xs[j], zs[j], top]; })) : null, bog = d => d.eben && d.p.art !== 2 && d.hw < 4 && (ty === 4 || DG_ALT.has(st.gf.split('|')[0]));   // Durchgänge (src/durchgang.js)
    let FR = null; if (n > 4 && !KIR && !TRF && !st.nb) { const X1 = xs.map((x, i) => xs[(i + 1) % n]), Z1 = zs.map((z, i) => zs[(i + 1) % n]), y = new Float32Array(n); FR = wandFronten(n, xs, zs, X1, Z1, y, y, st.blk < 0 ? 2.45 : 2, DG ? i => DG.S.has(i) : null); }   // gerade Fronten (src/front.js)
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = xs[j] - xs[i], dz = zs[j] - zs[i], len = Math.hypot(dx, dz); if (len < .05) continue; const nx = -dz / len, nz = dx / len, fr = FR && FR[i], nb = fr ? fr.n : len < (st.blk < 0 ? 2.45 : 2) ? 0 : Math.max(1, Math.round(len / 3.4)), uA = fr ? fr.a : 0, u1 = fr ? fr.b - fr.a : nb ? nb / 2 : .02, ik = fr ? fr.k : i, cut = DG && DG.S.get(i);
      if (cut) { const gO = dgWand(R, { x: xs[i], z: zs[i], dx, dz, len, nx, nz, bot, gf: base === 0 ? gfTop : bot, top, blk: st.blk, C: [cr, cg, cb], CG: [gcr, gcg, gcb], s: b[5] + i, bog }, cut, Wl, G, c.r, c.dg); if (top > gO + .3) { const k = Wl.pos.length / 3, vv = nb && top - gO >= 2.4 ? Math.max(1, Math.round((top - gO) / 3.1)) / 2 : .02, uv = blkUV(st.blk, u1, vv, vv, nz); Wl.pos.push(xs[i], gO, zs[i], xs[j], gO, zs[j], xs[j], top, zs[j], xs[i], top, zs[i]); Wl.uv.push(uv[0], uv[2], uv[1], uv[2], uv[1], uv[3], uv[0], uv[4]); for (let q = 0; q < 4; q++) { Wl.nor.push(nx, 0, nz); Wl.col.push(cr, cg, cb); } Wl.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); } continue; }
      if (TRF) { if (i === 0) { let w = 0; nbo = 0; for (let q = 0; q < n; q++) { const l = Math.hypot(xs[(q + 1) % n] - xs[q], zs[(q + 1) % n] - zs[q]); if (l > w) { w = l; nbo = q; } } }   // Trafostation: Tür an der längsten Wand
        trfWand(obucket(c.w, 'trafo'), (o, ax, az, qx, qz, a0, a1, b0, b1, mx, mz, u0, u1, va, vb, vc, vd, r_, g_, b_) => { const k = o.pos.length / 3; o.pos.push(ax, a0, az, qx, a1, qz, qx, b1, qz, ax, b0, az); o.uv.push(u0, va, u1, vb, u1, vd, u0, vc); for (let q = 0; q < 4; q++) { o.nor.push(nx, 0, nz); o.col.push(r_ / 255, g_ / 255, b_ / 255); } o.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }, xs[i], zs[i], top, xs[j], zs[j], top, bot, gav, i === nbo, true, hs);
        regSeg(R, xs[i] + x0, zs[i] + z0, xs[j] + x0, zs[j] + z0, top); continue; }
      if (KIR) { const s = GLATT_U + h2(b[5] + i, b[6]), ym = Math.min(gmin + 1.1, top); for (const [ya, yb, f] of [[bot, Math.max(bot, ym), .8], [Math.max(bot, ym), top, 1]]) { if (yb - ya < .05) continue; const k = Wl.pos.length / 3; Wl.pos.push(xs[i], ya, zs[i], xs[j], ya, zs[j], xs[j], yb, zs[j], xs[i], yb, zs[i]); Wl.uv.push(s, (ya - gav) / 6.2, s + len / 6.8, (ya - gav) / 6.2, s + len / 6.8, (yb - gav) / 6.2, s, (yb - gav) / 6.2); for (let q = 0; q < 4; q++) { const g = q < 2 ? f : 1; Wl.nor.push(nx, 0, nz); Wl.col.push(cr * g, cg * g, cb * g); } Wl.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
        if (base < 2.5) regSeg(R, xs[i] + x0, zs[i] + z0, xs[j] + x0, zs[j] + z0, top); continue; }   // Dorfkirche (src/kirche.js)
      if (st.nb) { const k = Wl.pos.length / 3, s = GLATT_U + h2(b[5] + i, b[6]), e = s + len / 6.8, va = (bot - gav) / 6.2, vb = (top - gav) / 6.2; Wl.pos.push(xs[i], bot, zs[i], xs[j], bot, zs[j], xs[j], top, zs[j], xs[i], top, zs[i]); Wl.uv.push(s, va, e, va, e, vb, s, vb); for (let q = 0; q < 4; q++) { Wl.nor.push(nx, 0, nz); const f = q < 2 ? .82 : 1; Wl.col.push(cr * f, cg * f, cb * f); } Wl.idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
        if (!nbo) nbo = nutzPlan(st.nb, xs.map((x, q) => { const p = (q + 1) % n, ex = xs[p] - x, ez = zs[p] - zs[q], l = Math.hypot(ex, ez) || 1e-6; return { i: q, ax: x + x0, az: zs[q] + z0, qx: xs[p] + x0, qz: zs[p] + z0, len: l, nx: -ez / l, nz: ex / l, ya: top, yb: top }; }), cx + x0, cz + z0);
        nutzFlaechen(nbo, { i, ax: xs[i] + x0, az: zs[i] + z0, qx: xs[j] + x0, qz: zs[j] + z0, len, nx, nz }, (xa, za, xb, zb, ya, yb, u0, v0, u1, v1, f) => { const o = c.nu || (c.nu = { pos: [], nor: [], uv: [], col: [], idx: [] }), k = o.pos.length / 3; o.pos.push(xa - x0, ya, za - z0, xb - x0, ya, zb - z0, xb - x0, yb, zb - z0, xa - x0, yb, za - z0); o.uv.push(u0, v0, u1, v0, u1, v1, u0, v1); for (let q = 0; q < 4; q++) { o.nor.push(nx, 0, nz); o.col.push(f[0], f[1], f[2]); } o.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); });
        if (base < 2.5) regSeg(R, xs[i] + x0, zs[i] + z0, xs[j] + x0, zs[j] + z0, top); continue; }
      if (gfTop > bot && base === 0) { const k = G.pos.length / 3; G.pos.push(xs[i], bot, zs[i], xs[j], bot, zs[j], xs[j], gfTop, zs[j], xs[i], gfTop, zs[i]); G.nor.push(nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz); const eb = st.blk < 0 && !nb, ua = eb ? GLATT_U + h2(b[5] + i, b[6]) : blkErdU(st.blk, h2(b[5] + ik, b[6])) + uA * (st.blk < 0 ? 1 : BLK_ERD), ue = ua + (eb ? len / 6.8 : st.blk < 0 ? u1 : u1 * BLK_ERD); G.uv.push(ua, v0, ue, v0, ue, v1, ua, v1); for (let q = 0; q < 4; q++) G.col.push(gcr, gcg, gcb); G.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
      if (top > gfTop + .3) { const k = Wl.pos.length / 3, lo = base > 0 ? bot : gfTop; Wl.pos.push(xs[i], lo, zs[i], xs[j], lo, zs[j], xs[j], top, zs[j], xs[i], top, zs[i]); Wl.nor.push(nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz); const vv = nb && top - lo >= 2.4 ? nf / 2 : .02; const uv = st.blk < 0 && (!nb || top - lo < 2.4) && !(VARIANT[st.up.split('|')[0]] || {}).photo ? [GLATT_U, GLATT_U + len / 6.8, 0, (top - lo) / 6.2, (top - lo) / 6.2] : blkUV(st.blk, u1, vv, vv, nz), o = uv[0] >= 0 && uv[1] > uv[0] ? uA : 0; Wl.uv.push(uv[0] + o, uv[2], uv[1] + o, uv[2], uv[1] + o, uv[3], uv[0] + o, uv[4]); for (let q = 0; q < 4; q++) Wl.col.push(cr, cg, cb); Wl.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
      if (base < 2.5) regSeg(R, xs[i] + x0, zs[i] + z0, xs[j] + x0, zs[j] + z0, top); }
    if (DG) for (const d of DG.D) dgInnen(R, c.dg, d, [212, 201, 190], bog(d), true);
    /* Dach: echtes Luftbild auf der Dachflaeche, wo ein scharfes Bild vorliegt; sonst gemessene Dachfarbe */
    Pim = null; for (const im of patches) if (im.x0 <= x0b + x0 - 1 && im.x1 >= x1b + x0 + 1 && im.z0 <= z0b + z0 - 1 && im.z1 >= z1b + z0 + 1) { Pim = im; break; }
    if (Pim) { Rp = c.rp.get(Pim); if (!Rp) c.rp.set(Pim, Rp = { pos: [], nor: [], uv: [], col: [], dq: [] }); }
    qo = [x0b, top, z0b]; rty = dachTyp(bc >= 4096 ? dachMess(bc, gav) : null, ty, cx + x0, cz + z0, gav, h2(b[6] + 11, b[5]));
    Rf = c.r; Rt = c.rt; if (bc >= 4096) { const q = dachMess(bc, gav); _col.setRGB(Math.min(1, q[0] * 1.12 + .03), Math.min(1, q[1] * 1.12 + .03), Math.min(1, q[2] * 1.12 + .03), THREE.SRGBColorSpace); rc = [_col.r, _col.g, _col.b]; } else { const pal = ty === 3 ? ROOFC.metal : ty === 4 ? ROOFC.old : ty === 0 || ty >= 5 ? ROOFC.tile : ROOFC.flat; rc = sroof || pal[h2(b[5] + 7, b[6]) * pal.length | 0]; }
    let mode = 'flat', rise = 0, O = null;
    if (rf > 0.05) { mode = 'tent'; rise = rf; }
    else if (rf !== 0.01 && (rf < 0 || ((ty === 0 || ty === 5 || (ty === 1 && area < 430) || (ty === 4 && area < 800)) && h - base <= 15 && area > 16 && area < 1150 && base === 0) || KIR && area > 16 && area < 2500 && base === 0)) { O = obb(xs, zs, n); if (O && area / O.A > .68 && O.b > 1.2) { mode = 'gable'; rise = rf < 0 ? -rf : KIR ? Math.min(10, O.b * .85) : Math.min(6.2, O.b * (ty === 5 ? .74 : .62)); } }
    if (mode === 'flat' && (TRF && h > 5 || KL && st.nb && st.nb.holz && area > 6 && hs < .8)) { O = obb(xs, zs, n); if (O && area / O.A > .75 && O.b > .8) { mode = 'gable'; rise = O.b * (TRF ? .8 : .5); } }   // Gartenhaus aus Holz und Trafoturm: Satteldach
    if (KIR && mode === 'flat' && rf === 0 && area > 16 && area < 4000 && base === 0) { O = obb(xs, zs, n); if (O && area / O.A > .35 && O.b > 1.2) { mode = 'walm'; rise = Math.min(9, O.b * .7); } }   // Kirche mit gegliedertem Grundriss, Dachform unbekannt: Walmdach über dem ganzen Umriss (genähert)
    const wcol = TRF ? TRF_TURM[hs * TRF_TURM.length | 0] : [cr, cg, cb];
    if (mode === 'tent') { tux = 1; tuz = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(xs[i], top, zs[i], xs[j], top, zs[j], cx, top + rise, cz, null, true); } }
    else if (mode === 'walm') { tux = O.ux; tuz = O.uz; const g = Math.max(0, O.a - O.b), yr = top + rise, F = xs.map((x, i) => clamp((x - O.cx) * O.ux + (zs[i] - O.cz) * O.uz, -g, g)), R_ = i => [O.cx + O.ux * F[i], O.cz + O.uz * F[i]];      // jede Traufkante steigt zum First
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, [a, c] = R_(i), [e, f] = R_(j); tri(xs[i], top, zs[i], xs[j], top, zs[j], e, yr, f, null, true); if (Math.abs(F[i] - F[j]) > .05) tri(xs[i], top, zs[i], e, yr, f, a, yr, c, null, true); } }
    else if (mode === 'gable') { tux = O.ux; tuz = O.uz; const o = ty === 5 ? 1.0 : KL || TRF ? .28 : .55, ux = O.ux, uz = O.uz, vx = -uz, vz = ux, a = O.a + o, bb = O.b + o, ye = top - o * rise / O.b, yr = top + rise, P = (su, sv) => [O.cx + ux * a * su + vx * bb * sv, O.cz + uz * a * su + vz * bb * sv], Rg = su => [O.cx + ux * a * su, O.cz + uz * a * su];
      for (const sv of [1, -1]) { const p1 = P(-1, sv), p2 = P(1, sv), r1 = Rg(-1), r2 = Rg(1); tri(p1[0], ye, p1[1], p2[0], ye, p2[1], r2[0], yr, r2[1], null, true); tri(p1[0], ye, p1[1], r2[0], yr, r2[1], r1[0], yr, r1[1], null, true); }
      for (const su of [1, -1]) { const q1 = [O.cx + ux * O.a * su + vx * O.b, O.cz + uz * O.a * su + vz * O.b], q2 = [O.cx + ux * O.a * su - vx * O.b, O.cz + uz * O.a * su - vz * O.b], rr = [O.cx + ux * O.a * su, O.cz + uz * O.a * su]; tri(q1[0], top, q1[1], q2[0], top, q2[1], rr[0], yr, rr[1], wcol); } }
    else { const con = []; for (let i = 0; i < n; i++) con.push(new THREE.Vector2(xs[i], zs[i])); let tris; try { tris = THREE.ShapeUtils.triangulateShape(con, []); } catch (e) { tris = []; } for (const t of tris) tri(xs[t[0]], top, zs[t[0]], xs[t[1]], top, zs[t[1]], xs[t[2]], top, zs[t[2]]); }
    if (KIR && base === 0) { const Og = mode === 'gable' ? O : null, Ot = church ? O || obb(xs, zs, n) : null, E = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = xs[j] - xs[i], dz = zs[j] - zs[i], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, zu = !!(Ot && nx * Ot.ux + nz * Ot.uz < -.9), v = k => -(xs[k] - Og.cx) * Og.uz + (zs[k] - Og.cz) * Og.ux;   // zu: vor dieser Wand steht der angefügte Turm
        if (Og && Math.abs(nx * Og.ux + nz * Og.uz) > .95) { const a = v(i), e = v(j), y = q => top + rise * clamp(1 - Math.abs(q) / Og.b, 0, 1); if (a * e < 0) { const t = a / (a - e), mx = xs[i] + dx * t, mz = zs[i] + dz * t; E.push([xs[i], zs[i], y(a), mx, mz, top + rise, zu], [mx, mz, top + rise, xs[j], zs[j], y(e), zu]); } else E.push([xs[i], zs[i], y(a), xs[j], zs[j], y(e), zu]); }      // Giebelwand
        else E.push([xs[i], zs[i], top, xs[j], zs[j], top, zu]); }
      kirTeile(E, [], (x, z) => H(x + x0, z + z0), () => -1e9, top + (mode === 'gable' ? rise / 2 : mode === 'tent' ? rise / 3 : mode === 'walm' ? rise * .45 : 0), kh, kg, x0, z0); }
    if (church) { O = O || obb(xs, zs, n); if (O) { const s = clamp(O.b * 1.3, 4.5, 8.5) / 2, tx = O.cx - O.ux * (O.a - s), tz = O.cz - O.uz * (O.a - s), th = Math.max(top - gav + 9, (top - gav) * 1.9), ty0 = gmin - .5, ty1 = gav + th, W4 = obucket(c.w, facKey('kirche')), cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(q => [tx + O.ux * s * q[0] - O.uz * s * q[1], tz + O.uz * s * q[0] + O.ux * s * q[1]]);
        for (let i = 0; i < 4; i++) { const p = cs[i], q = cs[(i + 1) % 4], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz), k = W4.pos.length / 3; W4.pos.push(q[0], ty0, q[1], p[0], ty0, p[1], p[0], ty1, p[1], q[0], ty1, q[1]); const nx = dz / l, nz = -dx / l; W4.nor.push(nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz); { const u = GLATT_U + i * .3; W4.uv.push(u, 0, u + l / 6.8, 0, u + l / 6.8, th / 6.2, u, th / 6.2); } for (let w = 0; w < 4; w++) W4.col.push(cr, cg, cb); W4.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); regSeg(R, q[0] + x0, q[1] + z0, p[0] + x0, p[1] + z0, ty1); }
        if (KIR) kirTeile(cs.map((p, i) => { const q = cs[(i + 1) % 4]; return [q[0], q[1], ty1, p[0], p[1], ty1, false]; }).reverse(), [], (x, z) => H(x + x0, z + z0), () => -1e9, ty1 + 2, kh, kg, x0, z0);
        const sp = h2(b[5], b[6] + 3) < .5 ? [.2, .36, .28] : [.33, .1, .08]; tux = 1; tuz = 0; for (let i = 0; i < 4; i++) { const p = cs[i], q = cs[(i + 1) % 4]; tri(p[0], ty1, p[1], q[0], ty1, q[1], tx, ty1 + s * 3.4, tz, sp, true); } } }
  }
  await tick(); if (R.dead) return;
  for (const c of chunks.values()) {
    const add = (o, mat, uvs) => { if (!o.pos.length) return; const at = { position: o.pos, normal: o.nor }; if (o.col && !o.dq) at.color = o.col; if (uvs) at.uv = o.uv; const g = geo(at, o.idx || null); if (o.dq) { g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(o.col), 4)); g.setAttribute('dq', new THREE.BufferAttribute(new Int16Array(o.dq), 2)); } const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.userData.c = c; R.g.add(m); R.far.push(m); };
    for (const [k, o] of c.w) add(o, facMatOf(k), true); for (const [k, o] of c.gf) add(o, gfMatOf(k), true); if (c.nu) add(c.nu, nutzMat(), true); add(c.r, zRoofMat, false); add(c.dg, dgInnenMat, false); add(c.rt, zTileMat, false); for (const [im, o] of c.rp) add(o, roofMatOf(im), true);
  }
  /* Baeume, Masten */
  const ta = [], tb = [], T = d.trees, maxT = coarse ? 1500 : 6000, step = Math.max(1, Math.ceil(T.length / 3 / maxT));
  for (let i = 0; i < T.length; i += 3 * step) { const x = T[i] * 2, z = T[i + 1] * 2; if (R.wm && regWater(R, x + x0, z + z0)) continue; if (R.trCells && R.trCells.has(Math.floor(x / 400) + ',' + Math.floor(z / 400)) || R.trNah && trNahe(R, x, z)) continue; const s = .75 + r() * .7, y = H(x + x0, z + z0); (T[i + 2] ? ta : tb).push({ x, z, m: TM(x, y - .2, z, s, s * (.9 + r() * .35), s, 0, r() * TAU, 0), c: (T[i + 2] ? firTint : treeTint)[r() * 4 | 0] }); if (r() < .6) regSeg(R, x + x0, z + z0, x + x0, z + z0, y + 5); }
  const f0 = R.far.length; instChunks(zFirGeo, treeMat, ta, R.g, 400, true, R.far); instChunks(zLeafGeo, treeMat, tb, R.g, 400, true, R.far); for (const m of R.far.slice(f0)) if (m.isInstancedMesh) bnExtra(m, m.geometry === zFirGeo);
  for (const im of R.far) if (im.isInstancedMesh) { im.userData.c = { x: im.userData.c.x + x0, z: im.userData.c.z + z0 }; }
  if (d.tw && d.tw.length) { const parts = []; for (const t of d.tw) { const x = t[0] / 10, z = t[1] / 10, hh = t[2] / 10, y = H(x + x0, z + z0), w = clamp(hh / 26, 1.2, 9); if (!t[3] && hh >= 120) { R.g.add(latticeTower(x, y, z, hh)); regSeg(R, x + x0 - 4, z + z0, x + x0 + 4, z + z0, y + hh); regSeg(R, x + x0, z + z0 - 4, x + x0, z + z0 + 4, y + hh); continue; } if (t[3]) parts.push([new THREE.CylinderGeometry(w * .35, w * .5, hh, 10), 0x9a9c9a, TM(x, y + hh / 2, z)]); else for (let k = 0; k < 7; k++) { const f0 = k / 7, f1 = (k + 1) / 7, wa = lerp(w, .5, f0), wb = lerp(w, .5, f1), g = new THREE.CylinderGeometry(wb * .7, wa * .7, hh / 7, 4, 1, true); parts.push([g, k % 2 ? 0xf2f2f0 : 0xc62828, TM(x, y + hh * (f0 + f1) / 2, z, 1, 1, 1, 0, Math.PI / 4, 0)]); } regSeg(R, x + x0 - w / 2, z + z0, x + x0 + w / 2, z + z0, y + hh); regSeg(R, x + x0, z + z0 - w / 2, x + x0, z + z0 + w / 2, y + hh); }
    const m = new THREE.Mesh(merge(parts), zPropMat); m.castShadow = true; m.frustumCulled = false; R.g.add(m); }
  /* Wasserflaechen auf Hoehe des echten Wasserspiegels */
  if (wpolys.length) { const wpos = [], widx = [], wk = []; for (const [con, holes] of wpolys) { const t0 = widx.length; let tris; try { tris = THREE.ShapeUtils.triangulateShape(con, holes); } catch (e) { wk.push(t0, t0); continue; } const all = con.concat(...holes), bs = wpos.length / 3; const lv = wasserSpiegel(R, con, x0, z0); for (const q of all) wpos.push(q.x, (lv !== null ? lv : wasserEcke(R, q.x, q.y, x0, z0)) + .08, q.y); for (const t of tris) { const a = all[t[0]], b = all[t[1]], c = all[t[2]]; if ((b.y - a.y) * (c.x - a.x) - (b.x - a.x) * (c.y - a.y) >= 0) widx.push(bs + t[0], bs + t[1], bs + t[2]); else widx.push(bs + t[0], bs + t[2], bs + t[1]); } wk.push(t0, widx.length); }
    const g = geo({ position: wpos }, widx), nn = new Float32Array(wpos.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); const m = new THREE.Mesh(g, zWaterMat); m.frustumCulled = false; m.receiveShadow = true; R.g.add(m);
    R.wtri = { p: g.attributes.position.array, i: g.index.array, k: wk }; }    /* gezeichnete Wasserfläche (Dreiecke je Umriss k: i[k*2]..i[k*2+1]): Kleinobjekte am Ufer stehen auf ihr (src/objekte.js) */
  /* Der Jet d'eau kommt aus den Kleinobjekten (o/, OSM-Punkt im See, src/objekte.js): der frühere Kegel hier stand an der Haltestelle «Petit Train Jet d'Eau», 226 m daneben an Land */
  /* parkierte Fahrzeuge */
  const cand = R.set.roads.filter(rd => rd.cls === 4 && !(rd.fl & 1) && rd.len > 34 && rd.w >= (rd.dorf ? 5 : 4.6)), want = clamp(cand.length / 28 | 0, 4, coarse ? 30 : 70), t = {};      // schmale Dorfstrassen (unter 5 m): niemand parkiert darauf
  for (let k = 0; k < want * 4 && R.parked.length < want && cand.length; k++) { const rd = cand[r() * cand.length | 0], s = 8 + r() * (rd.len - 16); roadPos(rd, s, t); const side = r() < .5 ? 1 : -1, off = Math.max(rd.w / 2 - 1.15, (rd.fl & 2 ? 0 : Math.min(rd.w / 4, 1.7)) + 2.05), x = t.x - t.tz * off * side, z = t.z + t.tx * off * side;
    if (R.parked.some(q => Math.hypot(q.x - x, q.z - z) < 7) || collide(x, z, 1.4, H(x, z) + 1)) continue; const q = r(); R.parked.push({ x, z, a: Math.atan2(t.tx * side, t.tz * side), kind: q < .24 ? 'kompakt' : q < .42 ? 'kombi' : q < .54 ? 'klein' : q < .74 ? 'cross' : q < .8 ? 'suv' : q < .87 ? 'sedan' : q < .9 ? 'sport' : q < .97 ? 'bus' : 'tractor', paint: r() * 8 | 0 }); }
  /* Kleinobjekte: Brunnen, Skulpturen, Kreuze, Steine ... (src/objekte.js) */
  if (ob && ob.o && ob.o.length) { await pilotBereit; pilotObjekte(ob.o); try { await buildObjekte(R, ob.o); } catch (e) { console.warn('Objekte', e); } if (R.dead) return; }
  scene.add(R.g); R.state = 'ready'; dirtyRect(x0 - 30, z0 - 30, x0 + REG + 30, z0 + REG + 30, 1);
}
/* ---------- echte Dachformen (swisstopo swissBUILDINGS3D): Dach aus Messdaten, Waende von den Dachkanten bis zum Boden.
   Je Region eine Binaerdatei; die 400-m-Chunks werden erst in der Naehe des Spielers gebaut und danach wieder freigegeben. */
const regB3 = new Set(), B3X = new Float32Array(65536), B3Y = new Float32Array(65536), B3Z = new Float32Array(65536);
async function inflate(buf) { return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(); }
function b3Init(R, buf) { const h = new Uint32Array(buf, 0, 2); if (h[0] !== 0x31443342) return; const nC = h[1], dir = new Uint32Array(buf, 8, nC * 4), U = new Uint16Array(buf, 8 + nC * 16), ch = [];
  for (let i = 0; i < nC; i++) ch.push({ x: ((dir[i * 4] & 255) + .5) * 400 + R.x0, z: ((dir[i * 4] >> 8) + .5) * 400 + R.z0, n: dir[i * 4 + 1], off: dir[i * 4 + 2], ms: null, lod: 0, seg: false }); R.b3 = { U, ch }; }
function b3Free(R, C) { if (!C.ms || C._g) return; for (const m of C.ms) { R.g.remove(m); m.geometry.dispose(); } const dead = new Set(C.ms); R.far = R.far.filter(m => !dead.has(m)); C.ms = null; C.lod = 0; }
// steht ein anderer, grösserer Bau desselben Feldes bis 1 m neben diesem Rechteck?
function b3Anbau(U, C, p0, xa, xb, za, zb) { let p = C.off; for (let i = 0; i < C.n; i++) { const q = p, nV = U[p + 2], v0 = p + 12, bx = (U[p + 6] + U[p + 7] * 65536 - 100000) / 10, bz = (U[p + 8] + U[p + 9] * 65536 - 100000) / 10; p = v0 + nV * 3 + U[p + 3] * 3 + (U[p + 4] + U[p + 5]) * 2; if (q === p0 || (U[q] >> 8) & 1) continue;
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let k = 0; k < nV; k++) { const x = bx + U[v0 + k * 3] / 10, z = bz + U[v0 + k * 3 + 2] / 10; if (x < a) a = x; if (x > b) b = x; if (z < c) c = z; if (z > d) d = z; } if ((b - a) * (d - c) > (xb - xa) * (zb - za) && a < xb + 1 && b > xa - 1 && c < zb + 1 && d > za - 1) return true; } return false; }
function* b3Gen(R, C, lod) {   // Aufbau eines Gebäude-Chunks in Schritten (ein Haus je Schritt), damit kein einzelnes Bild lange hängt; die alten Meshes bleiben bis zum Schluss sichtbar
  const U = R.b3.U, x0 = R.x0, z0 = R.z0, full = lod === 2, FERTIG0 = ORT_FERTIG, SEG0 = !C.seg && FERTIG0;   // Kollision für den ganzen Chunk einheitlich (Zustand beim Start)
  const mk = (uv, col, idx) => ({ pos: [], nor: [], uv: uv ? [] : null, col: col ? [] : null, idx: idx ? [] : null });
  const WM = new Map(), GM = new Map(), PM = new Map(), OW = [mk(1, 1, 1), mk(1, 1, 1)], OT = mk(1, 1, 1), OK = mk(0, 1, 1), DGI = mk(0, 1, 0), OSo = mk(1, 0, 1), OAO = mk(1, 0, 1), NU = mk(1, 1, 1), OS = new Map(), Rf = mk(0, 1, 0), RN = mk(0, 1, 0), Rt = { pos: [], nor: [], col: [], dq: [] }, RP = new Map(), bucket = (M, k) => { let o = M.get(k); if (!o) M.set(k, o = mk(1, 1, 1)); return o; };
  const quad = (o, ax, az, bx, bz, a0, b0, a1, b1, nx, nz, u0, u1, va0, vb0, va1, vb1, r, g, b, dk = 1) => { const k = o.pos.length / 3, r0 = r * dk | 0, g0 = g * dk | 0, b0_ = b * dk | 0; o.pos.push(ax, a0, az, bx, b0, bz, bx, b1, bz, ax, a1, az); o.nor.push(nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz); o.uv.push(u0, va0, u1, vb0, u1, vb1, u0, va1); o.col.push(r0, g0, b0_, r0, g0, b0_, r, g, b, r, g, b); o.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const flatq = (ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, nx, nz, r, g, b) => { Rf.pos.push(ax, ay, az, bx, by, bz, cx, cy, cz, ax, ay, az, cx, cy, cz, dx, dy, dz); for (let i = 0; i < 6; i++) { Rf.nor.push(nx, 0, nz); Rf.col.push(r, g, b); } };
  let p = C.off;
  for (let bi = 0; bi < C.n; bi++) { if (bi) yield;
    const p0 = p; let ty = U[p] & 7, fl = U[p] >> 8; const nfl = U[p] >> 3 & 31, bc = U[p + 1], nV = U[p + 2], nT = U[p + 3], nE = U[p + 4], nI = U[p + 5], bx = (U[p + 6] + U[p + 7] * 65536 - 100000) / 10, bz = (U[p + 8] + U[p + 9] * 65536 - 100000) / 10, by = U[p + 10] / 10, gr = U[p + 11] / 10;
    const v0 = p + 12, t0 = v0 + nV * 3, e0 = t0 + nT * 3, i0 = e0 + nE * 2; p = i0 + nI * 2; if (!C.kr) { const f = yield* b3Richten(U, p0); if (f) (C.luecken || (C.luecken = new Map())).set(p0, f); } const LK = C.luecken && C.luecken.get(p0);       // verkehrt laufende Wandkanten (src/richten.js)
    let ymin = 1e9, xa = 1e9, xb = -1e9, za = 1e9, zb = -1e9;
    for (let i = 0; i < nV; i++) { const x = B3X[i] = bx + U[v0 + i * 3] / 10, y = B3Y[i] = by + U[v0 + i * 3 + 1] / 10, z = B3Z[i] = bz + U[v0 + i * 3 + 2] / 10; if (y < ymin) ymin = y; if (x < xa) xa = x; if (x > xb) xb = x; if (z < za) za = z; if (z > zb) zb = z; }
    const nz = nutzZahl(R, xa, xb, za, zb), GLH = nz === 1, TRF = nz > 5; if (nz === 2) fl |= 1; else if (nz) { fl &= ~1; ty = NZ_TYP[nz]; }   // Nutzung aus OpenStreetMap (src/nutzung.js)
    if (coarse && (xb - xa) * (zb - za) < 22) continue; if (brUeberdacht(R, (xa + xb) / 2 + x0, (za + zb) / 2 + z0, Math.hypot(xb - xa, zb - za))) continue;   // gedeckte Holzbrücke: aus src/bruecke.js
    const PH = PILOT ? pilotHaus(xa + x0, xb + x0, za + z0, zb + z0, U, e0, nE, x0, z0) : null;   // Pilot Fläcke (src/pilot.js): eigene Strassenfassade
    const OHa = ORT ? ortHaus(R, p0, U) : null, OH = full ? OHa : null, UST = !!OHa && ORT.typname[OHa[4]] === 'unterstand';   // Beromünster (src/ort.js): Fassadenplan aus Daten; Unterstand (GWR): offen auf Stützen
    /* Boden im Spiel: das Gebaeude wird so gesetzt, dass es gleich hoch ueber dem Gelaende steht wie in echt */
    const cx = (xa + xb) / 2, cz = (za + zb) / 2, gc = H(cx + x0, cz + z0); let gmin = 1e9, gmG = 1e9;                                  // gmG: ohne den Einschnitt einer Strasse daneben (src/hang.js), sonst sänke das ganze Haus
    for (let i = 0; i < nE; i += nE > 10 ? 2 : 1) { const a = U[e0 + i * 2], g = H(B3X[a] + x0, B3Z[a] + z0), gg = feinN ? hangOhne(B3X[a] + x0, B3Z[a] + z0) : g; if (g < gmin) gmin = g; if (gg < gmG) gmG = gg; }
    if (gmin > 1e8) gmin = gmG = gc; const gav = Math.max(gmin, gc);
    let sh = gr ? clamp(gmG - gr, -5, 5) : 0;
    if (PH) { const h = PH.h; sh = clamp(H(h.mx - h.uz * .8, h.mz + h.ux * .8) - h.strasse, -5, 5); }   // Pilot: Höhe an der Strassenfassade (Trottoir swissALTI3D), nicht am tiefsten Punkt hinten
    if (ymin + sh < gmG + 2.1) sh = gmG + 2.1 - ymin;
    if (sh) { for (let i = 0; i < nV; i++) B3Y[i] += sh; ymin += sh; }
    let hs = h2(U[p0 + 6], U[p0 + 8]), st = houseStyle(ty, cx + x0, cz + z0, hs, h2(U[p0 + 8] + 3, U[p0 + 6]), WALLC[ty][hs * WALLC[ty].length | 0], xb - xa, zb - za); st.nb = null; if (ty === 3 && !OHa && !PH && nE > 2) { let F = 0, yw = 0, wl = 0, wx = 1, wz = 0; for (let i = 0; i < nE; i++) { const a = U[e0 + i * 2], b = U[e0 + i * 2 + 1], dx = B3X[b] - B3X[a], dz = B3Z[b] - B3Z[a], l = Math.hypot(dx, dz); F += B3X[a] * B3Z[b] - B3X[b] * B3Z[a]; yw += (B3Y[a] + B3Y[b]) / 2 / nE; if (l > wl) { wl = l; wx = dx / l; wz = dz / l; } } F = Math.abs(F) / 2;   // Nutzbau (src/nutzbau.js): Fläche, Seiten und Wandhöhe
      nutzStil(st, ty, F, F / Math.max(wl, 1), wl, yw - gmin, cx + x0, cz + z0, hs, h2(U[p0 + 8] + 3, U[p0 + 6])); }
    const NBU = st.nb; let NBO = null; if (NBU && full) { const W = []; for (let i = 0; i < nE; i++) { const a = U[e0 + i * 2], b = U[e0 + i * 2 + 1], dx = B3X[b] - B3X[a], dz = B3Z[b] - B3Z[a], len = Math.hypot(dx, dz); if (len > .05) W.push({ i, ax: B3X[a] + x0, az: B3Z[a] + z0, qx: B3X[b] + x0, qz: B3Z[b] + z0, len, nx: -dz / len, nz: dx / len, ya: B3Y[a], yb: B3Y[b] }); } NBO = [nutzPlan(NBU, W, cx + x0, cz + z0), W]; }
    let wc = st.cu, sd = (.9 + h2(U[p0 + 8], U[p0 + 6]) * .16) * 255, cr = Math.min(255, wc[0] * sd) | 0, cg = Math.min(255, wc[1] * sd) | 0, cb = Math.min(255, wc[2] * sd) | 0,
      gr_ = Math.min(255, st.cg[0] * sd) | 0, gg_ = Math.min(255, st.cg[1] * sd) | 0, gb_ = Math.min(255, st.cg[2] * sd) | 0, G = bucket(GM, st.gf), Wl = bucket(WM, st.up), blk = st.blk, GLW = blk < 0 && !(VARIANT[st.up.split('|')[0]] || {}).photo, DOM = domArt(st.up), PAL = palArt(st.up), KIR = kirArt(st.up), BGK = st.up.startsWith('burg_');   // GLW: gezeichnete Fassade, fensterlose Wände im Massstab (glattFeld in stil.js)
    if (OH && OH[9]) { const c = C3(OH[9]); cr = Math.min(255, c[0] * sd) | 0; cg = Math.min(255, c[1] * sd) | 0; cb = Math.min(255, c[2] * sd) | 0; }
    const OC = OH ? { w: [cr, cg, cb], s: OH[11] ? ortRGB(OH[11], sd / 255) : [gr_, gg_, gb_], gf: OH[11] && OH[12] & 512 ? ortRGB(OH[11], sd / 255) : null, sh: ortRGB(OH[10] || SHUT[(hs * 977 | 0) % 9], 1), t: ortRGB(OH[4] <= 1 ? '#6f4a2c' : '#d8d8d4', 1), l: ortRGB(OH[10] || '#34424c', 1), os: OS, k: OK, gel: (x, z) => H(x + x0, z + z0), ao: OAO, bod: (x, z) => ground(x + x0, z + z0, H(x + x0, z + z0) + 1.5) - .06 } : null, OB = OH ? (gr ? gr + sh : gmin) : 0, OHZ = OH && (OH[4] === 5 || ty === 5) ? 1 : 0;
    let rr, rg, rb; if (bc >= 4096) { /* gemessene Dachfarbe: etwas kraeftiger und dunkler, weil die Sonne im Spiel die Dachflaeche zusaetzlich aufhellt */ const [q0, q1, q2] = dachMess(bc, gmin), qm = (q0 + q1 + q2) / 3; _col.setRGB(clamp((qm + (q0 - qm) * 1.05 + (q0 - q1) * .12) * .9, 0, 1), clamp((qm + (q1 - qm) * .8) * .9, 0, 1), clamp((qm + (q2 - qm) * 1.05) * .9, 0, 1), THREE.SRGBColorSpace); rr = _col.r * 255 | 0; rg = _col.g * 255 | 0; rb = _col.b * 255 | 0; } else { const pal = ty === 3 ? ROOFC.metal : ty === 4 ? ROOFC.old : ty === 0 || ty >= 5 ? ROOFC.tile : ROOFC.flat, q = st.roof || pal[h2(U[p0 + 6] + 7, U[p0 + 8]) * pal.length | 0]; rr = q[0] * 255 | 0; rg = q[1] * 255 | 0; rb = q[2] * 255 | 0; }
    if (ty !== 4 && !st.lm && !OHa && !PH && !GLH && !TRF && nE > 7) { const E = Array.from({ length: nE }, (_, i) => { const a = U[e0 + i * 2], b = U[e0 + i * 2 + 1]; return [B3X[a], B3Z[a], B3X[b], B3Z[b]]; }), S = siloForm(E); let yo = -1e9; if (S) for (let i = 0; i < nV; i++) if (B3Y[i] > yo) yo = B3Y[i];   // rundes Silo (src/silo.js)
      if (S && yo - gmG > Math.max(fl & 1 ? 6 : 3.8, S[2] * (ty === 3 ? 2.3 : 2.7))) { siloBau(k => bucket(WM, k), 127, 255, S[0], S[1], S[2], gmin - .6, gmG, yo, bc >= 4096 ? [rr / 255, rg / 255, rb / 255] : null, full, S[0] + x0, S[1] + z0); if (SEG0) for (const e of E) regSeg(R, e[0] + x0, e[1] + z0, e[2] + x0, e[3] + z0, yo); continue; } }
    let Pim = null, Rp = null; if (GLH) { rr = GLH_DACH[0] * 255 | 0; rg = GLH_DACH[1] * 255 | 0; rb = GLH_DACH[2] * 255 | 0; } if (full && !GLH) for (const im of R.hi) if (im.state === 'ready' && im.x0 <= xa + x0 && im.x1 >= xb + x0 && im.z0 <= za + z0 && im.z1 >= zb + z0) { Pim = im; break; }
    if (!Pim && !GLH) for (const im of R.patches) if (im.x0 <= xa + x0 - 1 && im.x1 >= xb + x0 + 1 && im.z0 <= za + z0 - 1 && im.z1 >= zb + z0 + 1) { Pim = im; break; }
    if (Pim) { Rp = RP.get(Pim); if (!Rp) RP.set(Pim, Rp = { pos: [], nor: [], uv: [], col: [], dq: [] }); }
    const rty = GLH ? 6 : dachTyp(bc >= 4096 ? dachMess(bc, gmin) : null, ty, cx + x0, cz + z0, gmin, h2(U[p0 + 8] + 11, U[p0 + 6])), EB = [];   // Deckung; EB: Dachebenen des Hauses (die Dreiecke einer Ebene teilen Traufrichtung und Neigung, sonst wären die Ziegelreihen an den Dreieckskanten versetzt)
    const LDC = (PAL || st.up.startsWith('burg')) && st.lm && st.lm.dc ? st.lm.dc : null, LDA = LDC ? dachTyp(LDC.map(v => Math.pow(v, 1 / 2.2)), ty, cx + x0, cz + z0, gmin, .5) * 40 : 0, LD3 = LDC ? LDC.map(v => v * 255 | 0) : null;   // Wahrzeichen: steile Dachflächen (über 44°: Kuppeln, Helme, Burgdächer) in der Dachfarbe des Stilverzeichnisses; das Luftbild zeigt sie nur als verschmierten hellen Streifen
    let nkx = 0, nkz = 0, nky = by; if (Pim && Pim.neig) { const N = Pim.neig, i = Math.min(2, Math.max(0, Math.floor(((xa + xb) / 2 + x0 - Pim.x0) / N.zelle))), j = Math.min(2, Math.max(0, Math.floor(((za + zb) / 2 + z0 - Pim.z0) / N.zelle))), k = N.k[i + '_' + j]; if (k) { nkx = k[0]; nkz = k[1]; } }   // Dachtextur lagekorrigiert: Bildpunkt = Lage + k · Höhe über dem Hausfuss
    else if (Pim && Pim.hoch) { nkz = dachK((xa + xb) / 2 + x0, (za + zb) / 2 + z0); if (nkz) { nky = gr ? gr + sh : gmin; let top = 0; for (let i = 0; i < nV; i++) if (B3Y[i] - nky > top) top = B3Y[i] - nky; if (za + z0 + Math.min(0, nkz * top) < Pim.z0 || zb + z0 + Math.max(0, nkz * top) > Pim.z1) nkz = 0; } }   // 800-m-Kacheln: Höhe über Boden, nur Nord-Süd (ort/dachversatz.bin); am Bildrand ohne
    // Turmhelm: oberhalb von 25 m über Boden fast nur steile Flächen (mehr als 5-mal so viel wie flache) – dort kein Luftbild, es zeigt bei so steilen
    // Helmen nur verschmierte Seitenflächen (Stiftskirche Beromünster: 3,5 m² flache Teile über 25 m neben 762 m² steilen); Hochhausdächer bleiben, da flach
    let helmY = Infinity; if (Rp) { let st = 0, fl = 0; for (let i = 0; i < nT; i++) { const a = U[t0 + i * 3], b = U[t0 + i * 3 + 1], c = U[t0 + i * 3 + 2], cy = (B3Y[a] + B3Y[b] + B3Y[c]) / 3; if (cy < gmin + 25) continue;
        const ux = B3X[b] - B3X[a], uy = B3Y[b] - B3Y[a], uz = B3Z[b] - B3Z[a], vx = B3X[c] - B3X[a], vy = B3Y[c] - B3Y[a], vz = B3Z[c] - B3Z[a], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz);
        if (l < 1e-6) continue; if (Math.abs(ny) / l < .35) st += l / 2; else fl += l / 2; }
      if (st > 5 * fl && st > 20) helmY = gmin + 25; }
    const FK = full && !OH && !GLH && ty !== 4 && ty !== 5 && ty !== 7 && !(fl & 1) && !UST ? new Set() : null;   // Kanten flacher Dachteile für den Blechrand
    const uvP = (o, x, y, z) => o.uv.push((x + nkx * (y - nky) + x0 - Pim.x0) / (Pim.x1 - Pim.x0), 1 - (z + nkz * (y - nky) + z0 - Pim.z0) / (Pim.z1 - Pim.z0));
    const PK = full && !coarse && !OH && !GLH && !UST && !(fl & 1) ? new Map() : null;   // Kanten geneigter Dachflächen: Firstziegel, Dachrinne, Ortgang (src/dach.js)
    /* Dachflaechen */
    for (let i = 0; i < nT; i++) { const a = U[t0 + i * 3]; let b = U[t0 + i * 3 + 1], c = U[t0 + i * 3 + 2];
      const ax = B3X[a], ay = B3Y[a], az = B3Z[a]; let ux = B3X[b] - ax, uy = B3Y[b] - ay, uz = B3Z[b] - az, vx = B3X[c] - ax, vy = B3Y[c] - ay, vz = B3Z[c] - az, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-5) continue; nx /= l; ny /= l; nz /= l;
      if (ny < 0) { const t = b; b = c; c = t; nx = -nx; ny = -ny; nz = -nz; }
      if (FK && ny >= .985) FK.add(a * 65536 + b).add(b * 65536 + c).add(c * 65536 + a);
      const qx = B3X[b], qy = B3Y[b], qz = B3Z[b], sx = B3X[c], sy = B3Y[c], sz = B3Z[c], stl = LDC && ny > .05 && ny < .72, o = stl || GLH && ny > .2 ? Rt : ny >= .35 && Rp && (ay + qy + sy) / 3 < helmY ? Rp : ny >= .97 || ny < .2 ? Rf : Rt, n1 = nx * 127 | 0, n2 = ny * 127 | 0, n3 = nz * 127 | 0;
      o.pos.push(ax, ay, az, qx, qy, qz, sx, sy, sz); o.nor.push(n1, n2, n3, n1, n2, n3, n1, n2, n3);
      if (o === Rt || o === Rp) { let E = null; if (GLH && ny > .97 && !EB.glh) { let w = 0, ux = 1, uz = 0; for (let i = 0; i < nE; i++) { const a = U[e0 + i * 2], b = U[e0 + i * 2 + 1], dx = B3X[b] - B3X[a], dz = B3Z[b] - B3Z[a], l = Math.hypot(dx, dz); if (l > w) { w = l; ux = dx / l; uz = dz / l; } } EB.glh = [ux, uz]; } for (const k of EB) if (k[3] * nx + k[4] * ny + k[5] * nz > .9985) { E = k; break; } if (!E) { E = dachE(nx, nz); E.push(nx, ny, nz); EB.push(E); }
        const al = stl ? LDA : (rty < 3 && ny > .966 ? 3 : rty) * 40, [dr, dg, db] = stl ? LD3 : [rr, rg, rb]; o.col.push(dr, dg, db, al, dr, dg, db, al, dr, dg, db, al); if (GLH && ny > .97) { const [ux, uz] = EB.glh; for (const [x, z] of [[ax, az], [qx, qz], [sx, sz]]) o.dq.push(dq16((x - bx) * ux + (z - bz) * uz), dq16((z - bz) * ux - (x - bx) * uz)); } else { dachQ(o.dq, E, bx, ymin, bz, ax, ay, az); dachQ(o.dq, E, bx, ymin, bz, qx, qy, qz); dachQ(o.dq, E, bx, ymin, bz, sx, sy, sz); }
        if (PK && ny < .985) for (const [e, g, v] of [[a, b, c], [b, c, a], [c, a, b]]) { const k = e < g ? e * 65536 + g : g * 65536 + e, q = PK.get(k); if (!q) { PK.set(k, [E, v, al, 1]); continue; } q[3] = 0; if (q[0] !== E && al < 120 && q[2] < 120) dachFirst(o, o === Rp ? uvP : null, [dr, dg, db], B3X, B3Y, B3Z, e, g, q[1], [q[0][3], q[0][4], q[0][5]], v, [nx, ny, nz]); } }   // unter 15° Neigung: Blech statt Ziegel
      if (o === Rp) { uvP(o, ax, ay, az); uvP(o, qx, qy, qz); uvP(o, sx, sy, sz); }
      else if (o === Rt);
      else if (ny < .2) o.col.push(cr, cg, cb, cr, cg, cb, cr, cg, cb); else o.col.push(rr, rg, rb, rr, rg, rb, rr, rg, rb); }
    if (PK) { const rinne = RINNE[hs * 367 % (rty < 2 ? 5 : 2) | 0], brett = rty < 2 ? [rr * .8, rg * .8, rb * .8] : rinne;   // Kanten mit nur einem Dreieck: Traufe (Gefälle zeigt nach aussen) oder Ortgang
      for (const [k, q] of PK) if (q[3]) { let a = Math.floor(k / 65536), b = k % 65536, v = q[1]; if (Math.min(B3Y[a], B3Y[b]) < gmin + 1.8) continue; let ox = B3Z[a] - B3Z[b], oz = B3X[b] - B3X[a]; const l = Math.hypot(ox, oz); if (l < .5) continue;
        if (ox * (B3X[a] - B3X[v]) + oz * (B3Z[a] - B3Z[v]) < 0) { const t = a; a = b; b = t; ox = -ox; oz = -oz; }
        const g = (ox * q[0][3] + oz * q[0][5]) / l; if (Math.abs(B3Y[a] - B3Y[b]) < .07 * l && g < .05) continue; dachTraufe(RN, B3X[a], B3Z[a], B3Y[a], B3X[b], B3Z[b], B3Y[b], rinne, brett); } }   // waagrechte Kante bergwärts (First eines Pultdachs, Anschluss an eine Wand): nichts
    if (OH) { ortDachrand(OK, OH, U, t0, nT); if (OH[16]) ortSolar(OSo, OH[16], bx, by + sh, bz); if (OH[17]) ortTechnik(OK, OSo, OH[17], bx, by + sh, bz, (x, z) => H(x + x0, z + z0)); }   // Beromünster: Dachuntersicht, Stirnbretter (genähert), Solarmodule (BFE-Register)
    if (fl & 1 || UST) { /* offene Bauten: Stuetzen statt Waende */
      const bot = gmin - .3, st = Math.max(1, Math.ceil(nE / 8)), w = .13;
      if ((xb - xa) * (zb - za) < 70 && ymin - gmG > 5 && b3Anbau(U, C, p0, xa, xb, za, zb)) {   // kleines Dach hoch an einem Haus (Balkon, Dachterrasse): hängt am Haus, keine Stützen bis zum Boden; Stirn 18 cm
        if (full) for (let i = 0; i < nE; i++) { const a = U[e0 + i * 2], b = U[e0 + i * 2 + 1], ax = B3X[a], az = B3Z[a], qx = B3X[b], qz = B3Z[b], l = Math.hypot(qx - ax, qz - az); if (l < .05) continue; flatq(ax, B3Y[a] - .18, az, qx, B3Y[b] - .18, qz, qx, B3Y[b], qz, ax, B3Y[a], az, -(qz - az) / l * 127 | 0, (qx - ax) / l * 127 | 0, 128, 130, 130); }
        continue; }
      for (let i = 0; i < nE; i += st) { const a = U[e0 + i * 2], x = B3X[a] + (cx - B3X[a]) * .04, z = B3Z[a] + (cz - B3Z[a]) * .04, t = B3Y[a] - .04; if (t - bot < 1) continue;
        flatq(x - w, bot, z - w, x + w, bot, z - w, x + w, t, z - w, x - w, t, z - w, 0, -127, 105, 108, 110); flatq(x + w, bot, z + w, x - w, bot, z + w, x - w, t, z + w, x + w, t, z + w, 0, 127, 105, 108, 110);
        flatq(x - w, bot, z + w, x - w, bot, z - w, x - w, t, z - w, x - w, t, z + w, -127, 0, 95, 98, 100); flatq(x + w, bot, z - w, x + w, bot, z + w, x + w, t, z + w, x + w, t, z - w, 127, 0, 95, 98, 100); }
      continue; }
    /* Aussenwaende: Erdgeschoss + Obergeschosse, oben schraeg der Dachkante folgend */
    const bot = gmin - (gmin < gmG - .05 ? 1.4 : .5), gfTop = gav + 3.1, vg0 = .01, vg1 = .99, FP = OH && OH[15], segOk = SEG0, FS = FP || (segOk && ORT ? ortHaus(R, p0, U)?.[15] : null);
    if (FS && !FP) for (const rg of FS) { const n = rg.length / 3; for (let j = 0; j < n; j++) { const a = j * 3, c = (j + 1) % n * 3; regSeg(R, bx + rg[a] / 10 + x0, bz + rg[a + 2] / 10 + z0, bx + rg[c] / 10 + x0, bz + rg[c + 2] / 10 + z0, by + sh + Math.max(rg[a + 1], rg[c + 1]) / 10); } }   // ferne Stufe: Kollision trotzdem am Grundriss
    if (FP) { let i = 0; for (const rg of FP) { const n = rg.length / 3;                          // Beromünster: Wände auf dem gemessenen Grundriss (Dach ragt um den Vorsprung darüber)
      for (let j = 0; j < n; j++, i++) { const a = j * 3, c = (j + 1) % n * 3, ax = bx + rg[a] / 10, az = bz + rg[a + 2] / 10, qx = bx + rg[c] / 10, qz = bz + rg[c + 2] / 10, ya = by + sh + rg[a + 1] / 10, yb = by + sh + rg[c + 1] / 10;
        if (Math.hypot(qx - ax, qz - az) < .05 || Math.max(ya, yb) <= bot + .2) continue;
        ortWand(OH, OH.wm.get(i), OW[OHZ], OT, ax, az, qx, qz, ya, yb, bot, OB, OC, U[p0 + 6] + i * 31); if (segOk) regSeg(R, ax + x0, az + z0, qx + x0, qz + z0, Math.max(ya, yb)); } } }
    // zwei Wahrzeichen auf einem verschmolzenen Reihenhaus (media/stil.json px/pz): Wände quer zur Linie der beiden Adresspunkte durch die Hausmitte teilen,
    // jede Hälfte in der Farbe des Eintrags, dessen Adresspunkt auf ihrer Seite liegt (die Eingänge liegen oft nah an einem Ende, darum nicht ihre Mitte);
    // ist der Anteil bekannt (ta), wird dort geteilt
    const SP = st.sp && !OH && !PH && !PAL ? st.sp : null, C1 = [cr, cg, cb, gr_, gg_, gb_], C2 = SP ? [...SP.cu, ...SP.cg].map(v => Math.min(255, v * sd) | 0) : null,
      sdx = SP ? SP.bx - SP.ax : 0, sdz = SP ? SP.bz - SP.az : 0;
    let s0 = cx * sdx + cz * sdz;   // Teilung quer zur Achse A->B: in der Hausmitte oder beim bekannten Anteil von A (ta, z. B. aus getrennten OSM-Umrissen)
    if (SP && SP.tg) s0 = (SP.tg[0] - x0) * sdx + (SP.tg[1] - z0) * sdz;   // bekannter Punkt der Grenzwand (z. B. aus GWR-Gebäudepunkten)
    else if (SP && SP.ta) { let pl = 1e9, ph = -1e9; for (let i = 0; i < nV; i++) { const q = B3X[i] * sdx + B3Z[i] * sdz; if (q < pl) pl = q; if (q > ph) ph = q; } s0 = pl + SP.ta * (ph - pl); }
    const blech = FK && FK.size ? C3(DACH_BLECH[hs * 611 % DACH_BLECH.length | 0]).map(v => v * 255 | 0) : null, rand = (a, b) => { if (blech && (FK.has(a * 65536 + b) || FK.has(b * 65536 + a) || dachKante(FK, a, b, B3X, B3Y, B3Z))) dachRand(Rf, B3X[a], B3Z[a], B3Y[a], B3X[b], B3Z[b], B3Y[b], blech); };
    const side = (x, z) => x * sdx + z * sdz - s0;
    // Durchgänge (src/durchgang.js): Öffnungen in den Aussenwänden dieses Hauses
    const DG = R.dg && !OHa && !PH && nE > 2 ? dgHaus(R, xa, za, xb, zb, Array.from({ length: nE }, (_, i) => { const a = U[e0 + i * 2], b = U[e0 + i * 2 + 1]; return [B3X[a], B3Z[a], B3X[b], B3Z[b], Math.min(B3Y[a], B3Y[b])]; })) : null, dgBogen = d => !PAL && d.eben && d.p.art !== 2 && d.hw < 4 && (ty === 4 || DG_ALT.has(st.gf.split('|')[0]));
    const DF = DOM && nE > 3 ? domFront(st.up, k => bucket(WM, k), quad, Array.from({ length: nE }, (_, i) => { const a = U[e0 + i * 2], b = U[e0 + i * 2 + 1]; return [B3X[a], B3Z[a], B3Y[a], B3X[b], B3Z[b], B3Y[b]]; }), gmG, [cr, cg, cb], (x, z) => H(x + x0, z + z0)) : null;   // Portal einer steinernen Kirche
    const PW = PAL || BGK ? [[e0, nE], [i0, nI]].map(([o, n]) => Array.from({ length: n }, (_, i) => { const a = U[o + i * 2], b = U[o + i * 2 + 1]; return [B3X[a], B3Z[a], B3Y[a], B3X[b], B3Z[b], B3Y[b]]; })) : null, PP = PW ? palPlan(PW[0], PW[1], (x, z) => H(x + x0, z + z0)) : null;   // Prunkbau (src/palast.js)
    if (PAL && full && st.lm && PAL_HALLEN.has(st.lm.name)) palHalle(PP, k => bucket(WM, k), PW[0].concat(PW[1]), (x, z, lim) => { let y = -1e9; for (let i = 0; i < nT; i++) { const a = U[t0 + i * 3], b = U[t0 + i * 3 + 1], c = U[t0 + i * 3 + 2], ux = B3X[b] - B3X[a], uz = B3Z[b] - B3Z[a], vx = B3X[c] - B3X[a], vz = B3Z[c] - B3Z[a], d = ux * vz - uz * vx; if (Math.abs(d) < 1e-4) continue;
        const px = x - B3X[a], pz = z - B3Z[a], s = (px * vz - pz * vx) / d, t = (ux * pz - uz * px) / d; if (s < 0 || t < 0 || s + t > 1) continue; const q = B3Y[a] + s * (B3Y[b] - B3Y[a]) + t * (B3Y[c] - B3Y[a]); if (q < lim && q > y) y = q; } return y; }, [cr, cg, cb], (v => v && [v[0] - x0, v[1] - z0])(PAL_HALLEN.get(st.lm.name)));   // Bogenfenster der Bahnhofshallen
    let TRT = -1; if (TRF) { let w = 0; for (let i = 0; i < nE; i++) { const a = U[e0 + i * 2], b = U[e0 + i * 2 + 1], l = Math.hypot(B3X[b] - B3X[a], B3Z[b] - B3Z[a]); if (l > w) { w = l; TRT = i; } } }   // Trafostation: Tür an der längsten Wand
    let FR = null; if (nE > 1 && !SP && !PAL && !DOM && !KIR && !TRF && !GLH && !OH && !PH && !NBU) { const A = [[], [], [], [], [], []]; for (let i = 0; i < nE; i++) { const a = U[e0 + i * 2], b = U[e0 + i * 2 + 1]; A[0].push(B3X[a]); A[1].push(B3Z[a]); A[2].push(B3X[b]); A[3].push(B3Z[b]); A[4].push(B3Y[a]); A[5].push(B3Y[b]); } FR = wandFronten(nE, ...A, blk < 0 ? 2.45 : 2, DG ? i => DG.S.has(i) : null); }   // gerade Fronten mit durchgehenden Fensterachsen (src/front.js)
    const wand = (i, ax, az, ya, qx, qz, yb, C) => { const cr = C[0], cg = C[1], cb = C[2], gr_ = C[3], gg_ = C[4], gb_ = C[5], dx = qx - ax, dz = qz - az, len = Math.hypot(dx, dz); if (len < .05) return;
      const nx = -dz / len * 127 | 0, nz = dx / len * 127 | 0, fr = FR && FR[i], nb = fr ? fr.n : len < (blk < 0 ? 2.45 : 2) ? 0 : Math.max(1, Math.round(len / 3.4)), uA = fr ? fr.a : 0, u1 = fr ? fr.b - fr.a : nb ? nb / 2 : .02, ik = fr ? fr.k : i, hi = Math.max(ya, yb), lev = fr ? fr.lev : Math.abs(ya - yb) < .25;
      if (hi <= bot + .2) return;
      if (OH && !(PH && i === PH.ei)) { ortWand(OH, OH.wm.get(i), OW[OHZ], OT, ax, az, qx, qz, ya, yb, bot, OB, OC, U[p0 + 6] + i * 31); if (segOk) regSeg(R, ax + x0, az + z0, qx + x0, qz + z0, hi); return; }
      if (GLH) { glhWand(bucket(WM, 'glashaus'), quad, ax, az, ya, qx, qz, yb, bot, gmG, h2(U[p0 + 6] + i, 9)); if (segOk) regSeg(R, ax + x0, az + z0, qx + x0, qz + z0, hi); return; }   // Treibhaus
      if (TRF) { trfWand(bucket(WM, 'trafo'), quad, ax, az, ya, qx, qz, yb, bot, gmG, i === TRT, true, hs); if (segOk) regSeg(R, ax + x0, az + z0, qx + x0, qz + z0, hi); return; }   // Trafostation
      if (PAL) { const cut = DG && DG.S.get(i); palWand(PP, k => bucket(WM, k), quad, PW[0][i], bot, [cr, cg, cb], false, full, full && cut ? cut.map(q => [q[0], q[1], q[3] + q[2].h]) : null);
        if (cut && full) for (const q of cut) if (q[2].eben && q[6]) dgRahmen(DGI, t => [ax + dx * t, az + dz * t], [-dz / len, dx / len], q, false, [cr * .72, cg * .72, cb * .72]);
        if (segOk) { let t = 0; const S = (a, b) => { if ((b - a) * len > .05) regSeg(R, ax + dx * a + x0, az + dz * a + z0, ax + dx * b + x0, az + dz * b + z0, hi); }; for (const [a, b] of cut || []) { S(t, a); t = Math.max(t, b); } S(t, 1); } return; }   // Durchgänge bleiben offen
      if (DOM) { domWand(st.up, k => bucket(WM, k), quad, ax, az, ya, qx, qz, yb, bot, nx, nz, [cr, cg, cb], h2(U[p0 + 6] + i, 5), false, DF && DF.I.has(i) ? DF.h - bot : 0); if (segOk) regSeg(R, ax + x0, az + z0, qx + x0, qz + z0, hi); return; }   // steinerne Kirche (src/dom.js)
      if (KIR && !(DG && DG.S.get(i))) { const q = h2(U[p0 + 6] + i, U[p0 + 8]), ym = Math.min(gmG + 1.1, ya, yb), v = y => (y - gfTop) / 6.2, W = (a0, b0, a1, b1, dk) => quad(Wl, ax, az, qx, qz, a0, b0, a1, b1, nx, nz, GLATT_U + q, GLATT_U + q + len / 6.8, v(a0), v(b0), v(a1), v(b1), cr, cg, cb, dk);
        if (ym > bot + .05) W(bot, bot, ym, ym, .8); W(Math.max(bot, ym), Math.max(bot, ym), ya, yb, 1); if (segOk) regSeg(R, ax + x0, az + z0, qx + x0, qz + z0, hi); return; }   // Dorfkirche: glatter Putz, Fenster und Türen danach aus kirTeile (src/kirche.js)
      if (PH && i === PH.ei) { let o = PM.get(PH.h); if (!o) PM.set(PH.h, o = mk(1, 0, 1)); pilotFassade(o, PH.h, U, t0, nT, ax, az, qx, qz, ya, yb, bot, PH.h.strasse + sh); if (segOk) regSeg(R, ax + x0, az + z0, qx + x0, qz + z0, hi); return; }
      const up = (lo, A, Bq) => { if (!nb || hi - lo < 2.4) return [.02, .02]; if (lev) { const real = nfl ? (lo > bot + 1 ? nfl - 1 : nfl) : 0, est = Math.round((hi - lo) / 3.1), f = Math.max(1, real && Math.abs(real - est) <= Math.max(1, est * .4) ? real : est) / 2; return [f, f]; } return [Math.max(0, A - lo) / 6.2, Math.max(0, Bq - lo) / 6.2]; };
      const ob = (lo, a0, b0) => { if (GLW && (!nb || hi - lo < 2.4)) { quad(Wl, ax, az, qx, qz, a0, b0, ya, yb, nx, nz, GLATT_U, GLATT_U + len / 6.8, (a0 - gfTop) / 6.2, (b0 - gfTop) / 6.2, (ya - gfTop) / 6.2, (yb - gfTop) / 6.2, cr, cg, cb); return; }
        const v = up(lo, ya, yb), uv = blkUV(blk, u1, v[0], v[1], nz / 127), o = uv[1] > uv[0] ? uA : 0; quad(Wl, ax, az, qx, qz, a0, b0, ya, yb, nx, nz, uv[0] + o, uv[1] + o, uv[2], uv[2], uv[3], uv[4], cr, cg, cb); };
      if (NBU && !(DG && DG.S.get(i))) { const s = GLATT_U + h2(U[p0 + 6] + i, U[p0 + 8]); quad(Wl, ax, az, qx, qz, bot, bot, ya, yb, nx, nz, s, s + len / 6.8, (bot - gfTop) / 6.2, (bot - gfTop) / 6.2, (ya - gfTop) / 6.2, (yb - gfTop) / 6.2, cr, cg, cb, .82);
        if (NBO) { const w = NBO[1].find(w => w.i === i); if (w) nutzFlaechen(NBO[0], w, (xa, za, xb, zb, y0, y1, u0, v0, u1, v1, f) => quad(NU, xa - x0, za - z0, xb - x0, zb - z0, y0, y0, y1, y1, nx, nz, u0, u1, v0, v0, v1, v1, f[0] * 255 | 0, f[1] * 255 | 0, f[2] * 255 | 0)); }
        if (segOk && !FS) regSeg(R, ax + x0, az + z0, qx + x0, qz + z0, hi); return; }
      const erdU = () => { const s = h2(U[p0 + 6] + ik, U[p0 + 8]); if (blk < 0 && !nb) return [GLATT_U + s, GLATT_U + s + len / 6.8]; const f = blk < 0 ? 1 : BLK_ERD, a = blkErdU(blk, s) + uA * f; return [a, a + u1 * f]; };
      const cut = DG && DG.S.get(i); if (cut) { const P = t => [ax + dx * t, az + dz * t, ya + (yb - ya) * t], rest = []; let t = 0; for (const [a, b] of cut) { if ((a - t) * len > .05) rest.push([t, a]); t = Math.max(t, b); } if ((1 - t) * len > .05) rest.push([t, 1]);
        if (full) { let gT = gfTop; for (const q of cut) gT = Math.max(gT, q[3] + q[2].h + .35); const zwei = hi - gav >= 4.3 && hi > gT + .8, gG = zwei ? gfTop : 1e9, gO = zwei ? gT : 1e9, k = (vg1 - vg0) / (zwei ? gfTop - bot : Math.max(3.3, hi - bot));   // Erdgeschoss bis gG, glatte Wand bis gO, darüber die Obergeschosse wie sonst
          const glatt = (A, B, a0, b0, a1, b1, t) => { const u0 = GLATT_U + .3 + t * len / 6.8, u1 = u0 + Math.hypot(B[0] - A[0], B[1] - A[1]) / 6.8; if (blk < 0) quad(Wl, A[0], A[1], B[0], B[1], a0, b0, a1, b1, nx, nz, u0, u1, (a0 - gfTop) / 6.2, (b0 - gfTop) / 6.2, (a1 - gfTop) / 6.2, (b1 - gfTop) / 6.2, cr, cg, cb); else flatq(A[0], a0, A[1], B[0], b0, B[1], B[0], b1, B[1], A[0], a1, A[1], nx, nz, cr * .85, cg * .85, cb * .85); };
          for (const [a, b] of rest) { const A = P(a), B = P(b), l = (b - a) * len, n = l < (blk < 0 ? 2.45 : 2) ? 0 : Math.max(1, Math.round(l / 3.4)), s = h2(U[p0 + 6] + i + (a * 97 | 0), U[p0 + 8]), ua = blk < 0 && !n ? GLATT_U + s : blkErdU(blk, s), ue = ua + (blk < 0 && !n ? l / 6.8 : (n ? n / 2 : .02) * (blk < 0 ? 1 : BLK_ERD)), ga = Math.min(A[2], gG), gb = Math.min(B[2], gG);
            quad(G, A[0], A[1], B[0], B[1], bot, bot, ga, gb, nx, nz, ua, ue, vg0, vg0, vg0 + (ga - bot) * k, vg0 + (gb - bot) * k, gr_, gg_, gb_, .68); if (zwei && gO > gG + .05) glatt(A, B, ga, gb, Math.min(A[2], gO), Math.min(B[2], gO), a); }
          for (const q of cut) { const [t0, t1, d, y, ta, tb] = q, bog = dgBogen(d), auf = (tb - ta) || 1, prof = bog ? dgProfil(d.hw, d.h, true).slice(1, -1) : [[-d.hw, d.h], [d.hw, d.h]], Z = prof.map(p => [ta + auf * (p[0] + d.hw) / (2 * d.hw), y + p[1]]); if (Z[0][0] > Z[Z.length - 1][0]) Z.reverse();   // Sturz und Bogenzwickel, auf diese Kante beschnitten
            for (let e = 0; e + 1 < Z.length; e++) { const a = Math.max(t0, Z[e][0]), b = Math.min(t1, Z[e + 1][0]); if ((b - a) * len < .01) continue; const h = t => lerp(Z[e][1], Z[e + 1][1], (t - Z[e][0]) / ((Z[e + 1][0] - Z[e][0]) || 1)), A = P(a), B = P(b); glatt(A, B, h(a), h(b), Math.min(A[2], gO), Math.min(B[2], gO), a); }
            if (d.eben && q[6]) dgRahmen(DGI, t => [ax + dx * t, az + dz * t], [-dz / len, dx / len], q, bog, bog ? [176, 168, 150] : [cr * .72, cg * .72, cb * .72]); }
          if (zwei && Math.max(ya, yb) > gO + .05) ob(gO, Math.min(ya, gO), Math.min(yb, gO)); }
        else ob(bot, bot, bot);
        if (segOk && !FS) for (const [a, b] of rest) { const A = P(a), B = P(b); regSeg(R, A[0] + x0, A[1] + z0, B[0] + x0, B[1] + z0, hi); } return; }
      /* Haus am Hang: das Erdgeschossbild behält seine Höhe und sitzt auf dem Geschoss, das an dieser Wand am Boden steht (Geschosse 3,1 m ab gav, damit die Fensterreihen ums Haus fluchten).
         Darunter glatte Sockelwand. Liegt der Boden deutlich tiefer als dieses Geschoss, zeigt es Fenster statt Türen. Vorher wurde das Bild bis zum tiefsten Punkt gestreckt: Türen und Fenster bis über 5 m hoch */
      if (full && gfTop - bot > 4.2) { const d = (fr ? H(fr.x0 + x0, fr.z0 + z0) + H(fr.x1 + x0, fr.z1 + z0) : H(ax + x0, az + z0) + H(qx + x0, qz + z0)) / 2 - gav, zwei = hi - gav >= 4.3, m = d > 0 ? (zwei ? Math.floor(d / 3.1 + .4) : 0) : Math.ceil(d / 3.1 - .35), e0 = gav + 3.1 * m, eT = e0 + 3.1, offen = e0 - gav - d > .7, eB = Math.max(bot, offen ? e0 : e0 - .4), voll = hi > eT + 1.2;
        if (Math.min(ya, yb) > (voll ? eT : eB) + .3) { if (eB > bot + .05) { const uv = GLW ? [GLATT_U, GLATT_U + len / 6.8, (bot - gfTop) / 6.2, (eB - gfTop) / 6.2] : (q => [q[0], q[1], q[2], q[3]])(blkUV(blk, .02, .02, .02, nz / 127)); quad(Wl, ax, az, qx, qz, bot, bot, eB, eB, nx, nz, uv[0], uv[1], uv[2], uv[2], uv[3], uv[3], cr, cg, cb, .8); }
          if (offen) ob(eB, eB, eB); else { const [ua, ue] = erdU(), k = (vg1 - vg0) / (voll ? eT - eB : Math.max(3.3, hi - eB)), ga = voll ? eT : ya, gb = voll ? eT : yb; quad(G, ax, az, qx, qz, eB, eB, ga, gb, nx, nz, ua, ue, vg0, vg0, vg0 + (ga - eB) * k, vg0 + (gb - eB) * k, gr_, gg_, gb_, eB > bot + .05 ? .9 : .7); if (voll) ob(eT, eT, eT); }
          if (segOk && !FS) regSeg(R, ax + x0, az + z0, qx + x0, qz + z0, hi); return; } }
      if (full && hi - gav >= 4.3) { const ga = Math.min(ya, gfTop), gb = Math.min(yb, gfTop), [ua, ue] = erdU(), k = (vg1 - vg0) / (gfTop - bot);
        quad(G, ax, az, qx, qz, bot, bot, ga, gb, nx, nz, ua, ue, vg0, vg0, vg0 + (ga - bot) * k, vg0 + (gb - bot) * k, gr_, gg_, gb_, .68);
        if (ya > gfTop + .05 || yb > gfTop + .05) ob(gfTop, ga, gb); }
      else if (full) { const [ua, ue] = erdU(), k = (vg1 - vg0) / Math.max(3.3, hi - bot); quad(G, ax, az, qx, qz, bot, bot, ya, yb, nx, nz, ua, ue, vg0, vg0, vg0 + Math.max(0, ya - bot) * k, vg0 + Math.max(0, yb - bot) * k, gr_, gg_, gb_, .7); }
      else ob(bot, bot, bot);
      if (segOk && !FS) regSeg(R, ax + x0, az + z0, qx + x0, qz + z0, hi); };
    for (let i = 0; i < (FP ? 0 : nE); i++) { const a = U[e0 + i * 2], b = U[e0 + i * 2 + 1], ax = B3X[a], az = B3Z[a], qx = B3X[b], qz = B3Z[b], ya = B3Y[a], yb = B3Y[b]; rand(a, b);
      if (BGK) burgKranz(PP, bucket(WM, 'palast.kranz'), PW[0][i], bot, C1); if (!SP) { wand(i, ax, az, ya, qx, qz, yb, C1); continue; }
      const fa = side(ax, az), fb = side(qx, qz); if (DG && DG.S.has(i)) { wand(i, ax, az, ya, qx, qz, yb, fa + fb < 0 ? C1 : C2); continue; }
      if (fa * fb < 0) { const t = fa / (fa - fb), mx = ax + (qx - ax) * t, mz = az + (qz - az) * t, my = ya + (yb - ya) * t; wand(i, ax, az, ya, mx, mz, my, fa < 0 ? C1 : C2); wand(i, mx, mz, my, qx, qz, yb, fb < 0 ? C1 : C2); }
      else wand(i, ax, az, ya, qx, qz, yb, fa + fb < 0 ? C1 : C2); }
    if (LK && !FP && !PAL && !OH && !PH) for (let q = 0; q < LK.length; q += 2) { const a = LK[q], b = LK[q + 1]; wand(-1 - q, B3X[a], B3Z[a], B3Y[a], B3X[b], B3Z[b], B3Y[b], !SP || side(B3X[a], B3Z[a]) < 0 ? C1 : C2); }   // Lücken zwischen zwei Wandstücken (src/richten.js)
    if (DG && (full || segOk)) for (const d of DG.D) dgInnen(R, full ? DGI : null, d, [212, 201, 190], dgBogen(d), segOk && !FS);
    if (KIR && nE > 2 && !FP && !OH && !PH) { const kn = (o, n, aus) => Array.from({ length: n }, (_, i) => { const a = U[o + i * 2], b = U[o + i * 2 + 1]; return [B3X[a], B3Z[a], B3Y[a], B3X[b], B3Z[b], B3Y[b], !!(aus && DG && DG.S.get(i))]; }), o = bucket(WM, 'kirche.teile'); let sa = 0, sy = 0; for (let i = 0; i < nT; i++) { const a = U[t0 + i * 3], b = U[t0 + i * 3 + 1], c = U[t0 + i * 3 + 2], f = Math.abs((B3X[b] - B3X[a]) * (B3Z[c] - B3Z[a]) - (B3Z[b] - B3Z[a]) * (B3X[c] - B3X[a])); sa += f; sy += f * (B3Y[a] + B3Y[b] + B3Y[c]) / 3; }
      kirTeile(kn(e0, nE, true), kn(i0, nI, false), (x, z) => H(x + x0, z + z0), (x, z, lim) => { let y = -1e9; for (let i = 0; i < nT; i++) { const a = U[t0 + i * 3], b = U[t0 + i * 3 + 1], c = U[t0 + i * 3 + 2], ux = B3X[b] - B3X[a], uz = B3Z[b] - B3Z[a], vx = B3X[c] - B3X[a], vz = B3Z[c] - B3Z[a], d = ux * vz - uz * vx; if (Math.abs(d) < 1e-4) continue;
          const px = x - B3X[a], pz = z - B3Z[a], s = (px * vz - pz * vx) / d, t = (ux * pz - uz * px) / d; if (s < 0 || t < 0 || s + t > 1) continue; const q = B3Y[a] + s * (B3Y[b] - B3Y[a]) + t * (B3Y[c] - B3Y[a]); if (q < lim && q > y) y = q; } return y; }, sa ? sy / sa : 0, h2(Math.round((cx + x0) / 80), Math.round((cz + z0) / 80)),
        (k, ax, az, qx, qz, a, b, nx, nz) => { const [x, y, w, h] = KIR_T[k], u = KIR_PX / KIR_W, v = KIR_PX / KIR_H; quad(o, ax, az, qx, qz, a, a, b, b, nx * 127 | 0, nz * 127 | 0, x * u, (x + w) * u, 1 - (y + h) * v, 1 - (y + h) * v, 1 - y * v, 1 - y * v, cr, cg, cb); }, x0, z0); }
    /* Waende an Dachstufen (hoeherer Gebaeudeteil ueber tieferem Dach) */
    const ib0 = Math.max(bot, ymin - .3);
    for (let i = 0; i < nI; i++) { const a = U[i0 + i * 2], b = U[i0 + i * 2 + 1], ax = B3X[a], az = B3Z[a], qx = B3X[b], qz = B3Z[b], dx = qx - ax, dz = qz - az, len = Math.hypot(dx, dz), ib = DG ? Math.max(ib0, dgQuer(DG, ax, az, qx, qz)) : ib0; if (len < .05) continue;
      if (PH) { const h = PH.h, wx = h.wand[0] - x0, wz = h.wand[1] - z0, da = (ax - wx) * -h.uz + (az - wz) * h.ux, db = (qx - wx) * -h.uz + (qz - wz) * h.ux, sa = (ax - wx) * h.ux + (az - wz) * h.uz, sb = (qx - wx) * h.ux + (qz - wz) * h.uz;
        if (Math.abs(da) < .6 && Math.abs(db) < .6 && Math.min(sa, sb) > -.3 && Math.max(sa, sb) < h.L + .3) continue; }   // Stufenwand in der Pilotfassade: dort zeichnet pilotFassade
      const ya = B3Y[a], yb = B3Y[b]; if (Math.max(ya, yb) - ib < .25) continue; rand(a, b);
      if (OH) { const top = Math.min(ya, yb) - ib, tn = ORT.typname[OH[4]], T = ORT.typen[tn], sch = tn === 'scheune', rand = tn === 'alt' ? .9 : sch ? 1.5 : 1, fh = tn === 'gross' ? 3.6 : tn === 'alt' || tn === 'nachkrieg' ? 2.75 : 2.85,
          nA = top >= 2.2 && len >= T[1] + .9 ? Math.max(1, Math.floor((len - 2 * rand) / T[3]) + 1) : 0;   // Stufenwand eines geplanten Hauses: Fenster nach Fenstertyp (Näherung), ohne Sockel und Türen
        ortWand(OH, nA ? [-1, 16, nA, rand, sch ? 1 : Math.max(1, Math.floor((top - .3) / fh)), sch ? Math.min(top, 4) : fh, []] : null, OW[OHZ], OT, ax, az, qx, qz, ya, yb, ib, ib, OC, U[p0 + 6] + 977 + i * 31); continue; }
      if (GLH) { glhWand(bucket(WM, 'glashaus'), quad, ax, az, ya, qx, qz, yb, ib, gmG, 0); continue; }
      if (TRF) { trfWand(bucket(WM, 'trafo'), quad, ax, az, ya, qx, qz, yb, ib, ib, false, false, hs); continue; }
      if (PAL) { palWand(PP, k => bucket(WM, k), quad, PW[1][i], ib, [cr, cg, cb], true, full); continue; }
      if (DOM) { domWand(st.up, k => bucket(WM, k), quad, ax, az, ya, qx, qz, yb, ib, -dz / len * 127 | 0, dx / len * 127 | 0, [cr, cg, cb], h2(i, U[p0 + 6]), true); continue; }
      const tall = !KIR && len >= 3 && Math.min(ya, yb) - ib > 6;
      if (GLW && !tall) { quad(Wl, ax, az, qx, qz, ib, ib, ya, yb, -dz / len * 127 | 0, dx / len * 127 | 0, GLATT_U, GLATT_U + len / 6.8, (ib - gfTop) / 6.2, (ib - gfTop) / 6.2, (ya - gfTop) / 6.2, (yb - gfTop) / 6.2, cr, cg, cb); continue; }
      const u1 = tall ? Math.max(1, Math.round(len / 3.4)) / 2 : .02, uv = blkUV(blk, u1, tall ? (ya - ib) / 6.2 : .02, tall ? (yb - ib) / 6.2 : .02, dx / len); quad(Wl, ax, az, qx, qz, ib, ib, ya, yb, -dz / len * 127 | 0, dx / len * 127 | 0, uv[0], uv[1], uv[2], uv[2], uv[3], uv[4], cr, cg, cb); }
  }
  C.kr = true; yield; const NEW = [];   // Meshes zuerst bauen (in Schritten), dann auf einmal tauschen
  const add = (o, mat) => { if (!o.pos.length) return; const g = new THREE.BufferGeometry(), drop = function () { this.array = null; };
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(o.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(o.nor), 3, true)); if (o.col) g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(o.col), o.dq ? 4 : 3, true)); if (o.dq) g.setAttribute('dq', new THREE.BufferAttribute(new Int16Array(o.dq), 2)); if (o.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(o.uv), 2)); if (o.idx) g.setIndex(o.idx);
    g.computeBoundingSphere(); for (const k in g.attributes) g.attributes[k].onUpload(drop); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.userData.c = C; NEW.push(m); return m; };
  for (const [k, o] of WM) { add(o, facMatOf(k)); yield; } for (const [k, o] of GM) { add(o, gfMatOf(k)); yield; } for (const [h, o] of PM) add(o, h._mat); if (NU.pos.length) add(NU, nutzMat()); add(OW[0], ortWandMat(0)); add(OW[1], ortWandMat(1)); yield; if (OT.pos.length) add(OT, ortAtlas()); if (OK.pos.length) add(OK, zPropMat); if (OSo.pos.length) add(OSo, ortSolarMat()); if (OAO.pos.length) { const m = add(OAO, ortAOMat); m.castShadow = m.receiveShadow = false; m.renderOrder = 1; } for (const [k, o] of OS) add(o, ortSchildMat(k)); yield; add(Rf, zRoofMat); add(DGI, dgInnenMat); if (RN.pos.length) { const m = add(RN, zRoofMat); m.castShadow = false; m.userData.nah = 440; } yield; add(Rt, zTileMat); yield; for (const [im, o] of RP) { add(o, roofMatOf(im)); yield; }
  const old = C.ms; if (FERTIG0) C.seg = true; C.ms = NEW; C.lod = lod; for (const m of NEW) { R.g.add(m); R.far.push(m); }   // Kollision erst, wenn feststeht, ob ein gemessener Grundriss gilt (src/ort.js)
  if (old) { for (const m of old) { R.g.remove(m); m.geometry.dispose(); } const dead = new Set(old); R.far = R.far.filter(m => !dead.has(m)); }
}
function b3Dirty(im) { for (const R of regions.values()) if (R.b3 && R.state === 'ready') for (const C of R.b3.ch) if ((C.lod === 2 || C._g) && C.x > im.x0 - 250 && C.x < im.x1 + 250 && C.z > im.z0 - 250 && C.z < im.z1 + 250) { if (C._g) C._redo = true; else C.lod = 1; } }
const _b3q = [];
const _b3run = new Set();   // Chunks mit laufendem Aufbau
function b3Drive(C, t0, budget) { for (;;) { if (C._g.next().done) { C._g = null; _b3run.delete(C); if (C._redo) { C._redo = false; C.lod = 1; } return true; } if (budget && performance.now() - t0 > budget) return false; } }
function updB3(px, pz, lim, sync) { const rb = sync ? sync : lim + 520, t0 = performance.now(), bud = sync ? 0 : 7; _b3q.length = 0;
  for (const C of _b3run) { if (C._R.dead || C._R.state !== 'ready') { C._g = null; _b3run.delete(C); continue; } if (!b3Drive(C, t0, bud)) return _b3run.size; }
  for (const R of regions.values()) { if (R.state !== 'ready' || !R.b3) continue; if (Math.hypot(clamp(px, R.x0, R.x0 + REG) - px, clamp(pz, R.z0, R.z0 + REG) - pz) > rb + 900) { if (!sync) for (const C of R.b3.ch) if (C.ms) b3Free(R, C); continue; }
    for (const C of R.b3.ch) { if (C._g) continue; const d = Math.hypot(C.x - px, C.z - pz), want = d < rb ? (d < 760 ? 2 : 1) : 0;
      if (!want) { if (C.ms && !sync && d > rb + 320) b3Free(R, C); continue; }
      if (C.lod === want || (C.lod === 2 && d < 930)) continue; _b3q.push([d - (C.lod ? 0 : 600), R, C, want]); } }
  if (!_b3q.length) return 0; _b3q.sort((a, b) => a[0] - b[0]); let n = 0;
  for (const q of _b3q) { const C = q[2]; C._g = b3Gen(q[1], C, q[3]); C._R = q[1]; _b3run.add(C); n++; if (!b3Drive(C, t0, bud) || (bud && performance.now() - t0 > bud)) break; }
  return _b3q.length - n; }
/* ---------- echte Baeume (swisstopo swissSURFACE3D): Standort, Hoehe und Krone jedes Baums; Chunks wie bei den Gebaeuden erst in der Naehe */
const regTR = new Set(), regBO = new Set(), regWZ = new Set(), regGB = new Set(), regGS = new Set();   // regGS: Regionen mit Strassen jenseits der Grenze (grenzstrassen/index.json)   // regGB: Regionen mit Gebäuden jenseits der Grenze (grenzbauten/index.json)   // regWZ: Regionen mit zusätzlichem Wasser (wasser/index.json)   // regBO: Regionen mit Bäumen aus OSM (baeume/index.json)
// Bäume aus OSM (baeume/{ix}_{iz}.json, pipeline/baeume_osm.py, ODbL): wo swissSURFACE3D keinen Baum erkannt hat (Alleen, Stadtbäume); je 400-m-Teil hinter die
// gemessenen Bäume gelegt, Bit 15 markiert sie (keine Kronenfarbe aus dem Luftbild). Höhe aus OSM oder genähert, Krone aus diameter_crown, sonst 30 % der Höhe
// (Nadelbaum 20 %, genähert). R.tr.I: ursprüngliche Nummer der gemessenen Bäume für umgBaumFarbe.
function trInit(R, buf, bo) { let nC = 0, dir = null, U0 = null;
  if (buf) { const h = new Uint32Array(buf, 0, 2); if (h[0] === 0x31455254) { nC = h[1]; dir = new Uint32Array(buf, 8, nC * 4); U0 = new Uint16Array(buf, 8 + nC * 16); } }
  const t = bo && bo.t && bo.t.length ? bo.t : null; if (!dir && !t) return; const ch = []; R.trCells = new Set();
  const mk = (k, n, off) => { const ci = k & 255, cj = k >> 8; return { x0: ci * 400, z0: cj * 400, x: (ci + .5) * 400 + R.x0, z: (cj + .5) * 400 + R.z0, n, off, ms: null, lod: 0, seg: false }; };
  for (let i = 0; i < nC; i++) R.trCells.add((dir[i * 4] & 255) + ',' + (dir[i * 4] >> 8));   // nur gemessene Teile ersetzen die allgemeinen Bäume
  if (!t) { for (let i = 0; i < nC; i++) ch.push(mk(dir[i * 4] & 65535, dir[i * 4 + 1], dir[i * 4 + 2])); R.tr = { U: U0, ch }; return; }
  const add = new Map(); let nO = 0;
  for (let i = 0; i < t.length; i += 4) { const x = t[i] / 10, z = t[i + 1] / 10; if (!(x >= 0 && z >= 0 && x < REG && z < REG)) continue; const k = Math.min(19, x / 400 | 0) | Math.min(19, z / 400 | 0) << 8; let a = add.get(k); if (!a) add.set(k, a = []); a.push(i); nO++; }
  const nG = U0 ? U0.length / 3 : 0, U = new Uint16Array((nG + nO) * 3), I = new Uint32Array(nG + nO), keys = []; let o = 0;
  for (let i = 0; i < nC; i++) keys.push([dir[i * 4] & 65535, dir[i * 4 + 1], dir[i * 4 + 2]]); const alt = new Set(keys.map(q => q[0])); for (const k of add.keys()) if (!alt.has(k)) keys.push([k, 0, 0]);
  for (const [k, n, off] of keys) { const o0 = o; U.set(U0 ? U0.subarray(off, off + n * 3) : [], o * 3); for (let j = 0; j < n; j++) I[o + j] = off / 3 + j; o += n;
    for (const i of add.get(k) || []) { const x = t[i] / 10 - (k & 255) * 400, z = t[i + 1] / 10 - (k >> 8) * 400, h = t[i + 2] / 10, nd = t[i + 3] & 1, r = (t[i + 3] >> 1 & 255) / 10 || h * (nd ? .2 : .3);
      U[o * 3] = Math.round(x * 4); U[o * 3 + 1] = Math.round(z * 4); U[o * 3 + 2] = Math.min(255, Math.round(h * 4)) | Math.min(63, Math.round(r * 4)) << 8 | nd << 14 | (t[i + 3] & 512 ? 0 : 32768); I[o++] = 4294967295; }
    ch.push(mk(k, o - o0, o0 * 3)); }
  R.trNah = new Set(); for (let i = 0; i < t.length; i += 4) R.trNah.add(Math.round(t[i] / 90) * 1024 + Math.round(t[i + 1] / 90));   // Felder von 9 m mit einem ergänzten Baum: dort kein Ersatzbaum
  R.tr = { U, ch, I }; }
function trNahe(R, x, z) { const a = Math.round(x / 9), b = Math.round(z / 9); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (R.trNah.has((a + i) * 1024 + b + j)) return true; return false; }
/* Nadel- oder Laubbaum ausserhalb des Waldes: Die Form der Krone im Höhenmodell sagt darüber nichts (geprüft an 26 868 Bäumen mit bekannter Art in OpenStreetMap), im Flachland
   standen so 34 % Fichten in Gärten und auf Höfen statt rund 10 %, im Jura über 1200 m zu wenige (69 statt 99 %). Für frei stehende Bäume (unter 5 auf 30 × 30 m) gilt darum der Anteil
   nach Meereshöhe; im Bestand bleibt der Waldmischungsgrad (BAFU) aus der Datei. Welcher Baum es ist: fester Zufall, genähert. Krone nach derselben Formel wie pipeline/baeume_ch.py. */
function trArt(R) { const U = R.tr.U, D = R.dem, G = new Uint16Array(42 * 42), kr = (h, t) => t ? clamp(.7 + .13 * h, 1.2, 4) : clamp(.9 + .22 * h, 1.6, 7.5);
  const B = new Map(); if (R.b3) for (const C of R.b3.ch) B.set(Math.floor((C.x - R.x0) / 400) + ',' + Math.floor((C.z - R.z0) / 400), C.n);   // Häuser im 400-m-Feld: in der Stadt (ab 60) noch 5 % Nadelbäume
  for (const C of R.tr.ch) { G.fill(0); const e = C.off + C.n * 3, zelle = p => (Math.min(39, U[p + 1] / 40 | 0) + 1) * 42 + Math.min(39, U[p] / 40 | 0) + 1; for (let p = C.off; p < e; p += 3) G[zelle(p)]++;
    const nB = B.get(C.x0 / 400 + ',' + C.z0 / 400) || 0, lo = .14 - .09 * sstep(20, 60, nB), dicht = nB > 60 ? 99 : nB > 25 ? 8 : 4;   // in der Stadt gilt das auch für Alleen und Parks
    for (let p = C.off; p < e; p += 3) { const v = U[p + 2]; if (v >> 15) continue; const q = zelle(p); if (G[q] + G[q - 1] + G[q + 1] + G[q - 42] + G[q - 43] + G[q - 41] + G[q + 42] + G[q + 41] + G[q + 43] > dicht) continue;
      const y = D[Math.round((C.z0 + U[p + 1] / 4) / LATT) * NL + Math.round((C.x0 + U[p] / 4) / LATT)], t = h2(U[p] + C.x0 * 4, U[p + 1] + C.z0 * 4) < lo + (.98 - lo) * sstep(700, 1250, y) ? 1 : 0, t0 = v >> 14 & 1; if (t === t0) continue;
      const h = (v & 255) / 4, r = kr(h, t) * clamp((v >> 8 & 63) / 4 / kr(h, t0), 1, 1.6); U[p + 2] = v & 255 | Math.min(63, Math.round(r * 4)) << 8 | t << 14; } } }
function trFree(R, C) { if (!C.ms) return; if (C.lod === 2) { WALD.dirty = true; BKR.neu = true; } for (const m of C.ms) { R.g.remove(m); m.dispose(); } const dead = new Set(C.ms); R.far = R.far.filter(m => !dead.has(m)); C.ms = null; C.lod = 0; }
// Lage, Grösse und Farbe eines Baums (p: Stelle in R.tr.U), gemeinsam für den fernen Baum (trBuild) und den nahen (baeume.js)
function trLage(R, C, p, wide) { const U = R.tr.U, v = U[p + 2], t = v >> 14 & 1, x = C.x0 + U[p] / 4, z = C.z0 + U[p + 1] / 4, h = (v & 255) / 4, r = (v >> 8 & 63) / 4, X = x + R.x0, Z = z + R.z0, y = H(X, Z);
  const bf = v >> 15 ? null : umgBaumFarbe(R, R.tr.I ? R.tr.I[p / 3] : p / 3), rk = bf && bf.r ? bf.r : r, ob = !t && umgObst(X, Z), sy = h / (t ? 9.2 : 8.2), sx = 2 * rk / (t ? 6.6 : 6.9) * wide * (ob && !(bf && bf.r) ? 1.2 : 1);   // Kronenbreite gemessen (Höhenmodell), sonst aus der Höhe; Obstgarten (OSM): runde, hellere Krone
  return { t, h, X, Z, y, tm: TM(x, y - .15, z, sx, sy, sx, 0, h2(U[p], U[p + 1]) * TAU, 0), c: ob ? obstTint[(U[p] + U[p + 1]) & 1] : t ? (bf ? _firC.copy(firTint[(U[p] + U[p + 1]) & 3]).multiply(bf.c) : firTint[(U[p] + U[p + 1]) & 3]) : bf ? bf.c : treeTint[(U[p] + U[p + 1]) & 3] }; }   // Kronenfarbe aus dem Luftbild, wo vorhanden
function trBuild(R, C, lod) { const U = R.tr.U, step = lod === 2 ? 1 : lod === 1 ? 2 : 5, wide = lod === 2 ? 1 : lod === 1 ? 1.15 : 1.55, old = C.ms, cnt = [0, 0], k = [0, 0];   // lod 2 nah: jeder Baum; 1 mittel: jeder zweite; 3 fern: jeder fünfte, Kronen breiter (Waldfläche zeigt das Luftbild)
  for (let i = 0; i < C.n; i += step) cnt[U[C.off + i * 3 + 2] >> 14 & 1]++;
  const ms = (lod === 2 ? [zLeafGeo, zFirGeo] : [zLeafGeo2, zFirGeo2]).map((g, t) => cnt[t] ? new THREE.InstancedMesh(g, lod === 2 && !t ? treeMatNah : treeMat, cnt[t]) : null);   // nah: Laubbaum ohne gemalten Stamm
  const st = lod === 2 ? [0, 1].map(t => cnt[t] ? new THREE.InstancedMesh(zTrunkGeo[t], zBarkMat[t], cnt[t]) : null) : [null, null];   // nah: Stämme mit Rinde
  for (let i = 0; i < C.n; i += step) { const p = C.off + i * 3, { t, h, X, Z, y, tm, c } = trLage(R, C, p, wide);
    ms[t].setMatrixAt(k[t], tm); if (st[t]) { st[t].setMatrixAt(k[t], tm); st[t].setColorAt(k[t], treeTint[(U[p] * 3 + U[p + 1]) & 3]); } ms[t].setColorAt(k[t]++, c);
    if (!C.seg && lod === 2 && h > 5) regSeg(R, X, Z, X, Z, y + 5); }
  if (lod === 2) C.seg = true; if (lod === 2 || C.lod === 2) { WALD.dirty = true; BKR.neu = true; } C.ms = []; C.lod = lod;
  for (const m of [...ms, ...st]) if (m) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.castShadow = lod === 2 && !st.includes(m); if (treeTiefe && m.castShadow) m.customDepthMaterial = treeTiefe;   // Stammschatten wirft schon die Bildfläche (gemalter Stamm); eigener Schatten kostete im Dorf 7 % Bildrate
    m.userData.c = C; R.g.add(m); R.far.push(m); C.ms.push(m); }
  if (old) { for (const m of old) { R.g.remove(m); m.dispose(); } const dead = new Set(old); R.far = R.far.filter(m => !dead.has(m)); } }
const _trq = [];
function updTrees(px, pz, lim, sync) { const rn = coarse ? 220 : 350, rm = coarse ? 450 : 700, rb = sync ? sync : Math.min(lim + 300, coarse ? 900 : 1600); _trq.length = 0;   // dichter Wald (Bäume ganze Schweiz): voll nur bis rn, bis rm jeder zweite
  for (const R of regions.values()) { if (R.state !== 'ready' || !R.tr) continue; if (Math.hypot(clamp(px, R.x0, R.x0 + REG) - px, clamp(pz, R.z0, R.z0 + REG) - pz) > rb + 900) { if (!sync) for (const C of R.tr.ch) if (C.ms) trFree(R, C); continue; }
    for (const C of R.tr.ch) { const d = Math.hypot(C.x - px, C.z - pz), want = d < rb ? (d < rn ? 2 : d < rm ? 1 : 3) : 0;
      if (!want) { if (C.ms && !sync && d > rb + 320) trFree(R, C); continue; }
      if (C.lod === want || (C.lod === 2 && d < rn + 170)) continue; _trq.push([d - (C.lod ? 0 : 600), R, C, want]); } }
  if (_trq.length) { _trq.sort((a, b) => a[0] - b[0]); const t0 = performance.now();
  for (const q of _trq) { trBuild(q[1], q[2], q[3]); if (!sync && performance.now() - t0 > 4) break; } } waldUpd(px, pz); siedlUpd(px, pz); dachbodenUpd(px, pz); wegUpd(); updTreppen(px, pz); }
/* Waldboden: Unter dichtem Wald zeigt das Luftbild das Kronendach, auf Augenhöhe ein fast schwarzer Boden. Karte der Kronendeckung aus den echten Bäumen
   der nahen Kacheln (Stufe 2, jeder Baum): 2-m-Raster, 512 m um die Kamera, zweimal 5 × 5 geglättet (10 m), Gewicht ab 60 % Deckung voll ab 90 %. Der Boden
   (withDetail) nimmt dort in der Nähe Laubstreu und Moos statt des Luftbilds; in der Ferne bleibt das Kronendach (Wald von weitem grün). Wiesenbüschel nicht im Wald.
   Zweiter Kanal (G) Baumnähe: Krone (90 % des Radius + 1 m) und ihr Schlagschatten im Luftbild nach Norden (Länge 0,7 × Höhe, Sonne rund 55° hoch, genähert,
   höchstens 20 m) jedes nahen Baums ab 2 m, einmal 5 × 5 geglättet, nur ausserhalb dichten Walds (Gegenstück zum Waldboden: Deckung unter 60 % voll, ab 90 % nichts). Dort hebt withDetail dunkle
   Kronen und Schatten im Bild auch ausserhalb der Siedlungen an (den Schatten wirft der 3D-Baum selbst): Waldränder, Baumgruppen auf Weiden, Böschungen. */
const WALD = { N: 256, Z: 2, x0: -1e9, z0: -1e9, a: new Float32Array(256 * 256), b: new Float32Array(256 * 256), d: new Float32Array(256 * 256), px: new Uint8Array(256 * 256 * 2), n: new Float32Array(256 * 256), dirty: true, t: 0 };
WALD.tex = new THREE.DataTexture(WALD.px, 256, 256, THREE.RGFormat); WALD.tex.magFilter = WALD.tex.minFilter = THREE.LinearFilter; WALD.tex.needsUpdate = true;
WALD.uTex = { value: WALD.tex }; WALD.uRect = { value: new THREE.Vector3(-1e9, -1e9, 1 / 512) };
function waldDichte(x, z) { const k = Math.floor((x - WALD.x0) / WALD.Z), j = Math.floor((z - WALD.z0) / WALD.Z); return k < 0 || j < 0 || k >= WALD.N || j >= WALD.N ? 0 : WALD.d[j * WALD.N + k]; }
function waldUpd(px, pz) { const N = WALD.N, Z = WALD.Z, S = N * Z, now = performance.now(), cx = Math.round(px / 64) * 64 - S / 2, cz = Math.round(pz / 64) * 64 - S / 2;
  if (!(Math.abs(cx - WALD.x0) > 96 || Math.abs(cz - WALD.z0) > 96 || (WALD.dirty && now - WALD.t > 2000))) return; WALD.dirty = false; WALD.t = now; WALD.x0 = cx; WALD.z0 = cz;
  const A = WALD.a, B = WALD.b, Bn = WALD.n; A.fill(0); Bn.fill(0);
  for (const R of regions.values()) { if (R.state !== 'ready' || !R.tr || R.x0 > cx + S || R.x0 + REG < cx || R.z0 > cz + S || R.z0 + REG < cz) continue; const U = R.tr.U;
    for (const C of R.tr.ch) { if (C.lod !== 2) continue;
      for (let i = 0; i < C.n; i++) { const p = C.off + i * 3, v = U[p + 2]; if ((v & 255) < 8) continue;
        const gx = (R.x0 + C.x0 + U[p] / 4 - cx) / Z, gz = (R.z0 + C.z0 + U[p + 1] / 4 - cz) / Z, gr = Math.max(1.5, (v >> 8 & 63) / 4) / Z; if (gx < -gr - 10 || gz < -gr - 10 || gx > N + gr || gz > N + gr + 10) continue;
        const nr = (Math.max(1.5, (v >> 8 & 63) / 4) * .9 + 1) / Z, nl = Math.min(20, (v & 255) / 4 * .7) / Z;   // Baumnähe: Krone und Schatten nach Norden (-z)
        for (let j = Math.max(0, Math.floor(gz - nl - nr)), j1 = Math.min(N - 1, Math.ceil(gz + nr)); j <= j1; j++) { const qz = clamp(j + .5, gz - nl, gz); for (let k = Math.max(0, Math.floor(gx - nr)), k1 = Math.min(N - 1, Math.ceil(gx + nr)); k <= k1; k++) if ((k + .5 - gx) ** 2 + (j + .5 - qz) ** 2 < nr * nr) Bn[j * N + k] = 1; }
        if ((v & 255) < 16 || gx < -gr || gz < -gr || gx > N + gr || gz > N + gr) continue;   // unter 4 m: Busch, kein Wald
        for (let j = Math.max(0, Math.floor(gz - gr)), j1 = Math.min(N - 1, Math.ceil(gz + gr)); j <= j1; j++) for (let k = Math.max(0, Math.floor(gx - gr)), k1 = Math.min(N - 1, Math.ceil(gx + gr)); k <= k1; k++) if ((k + .5 - gx) ** 2 + (j + .5 - gz) ** 2 < gr * gr) A[j * N + k] = 1; } } }
  const box = (I, O) => { for (let j = 0; j < N; j++) { let s = 0; for (let k = -2; k < N + 2; k++) { if (k + 2 < N) s += I[j * N + k + 2]; if (k - 3 >= 0) s -= I[j * N + k - 3]; if (k >= 0 && k < N) O[j * N + k] = s / 5; } }
    for (let k = 0; k < N; k++) { let s = 0; for (let j = -2; j < N + 2; j++) { if (j + 2 < N) s += O[(j + 2) * N + k]; if (j - 3 >= 0) s -= O[(j - 3) * N + k]; if (j >= 0 && j < N) I[j * N + k] = s / 5; } } };   // waagrecht nach O, senkrecht zurück nach I
  box(A, B); box(A, B); box(Bn, B); const D = WALD.d, P = WALD.px, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  for (let i = 0; i < N * N; i++) { D[i] = A[i]; P[i * 2] = sst(.6, .9, A[i]) * 255; P[i * 2 + 1] = sst(.2, .6, Bn[i]) * (1 - sst(.6, .9, A[i])) * 255; }
  WALD.tex.needsUpdate = true; WALD.uRect.value.set(cx, cz, 1 / S); }
/* Siedlungskarte für die Aufhellung eingebrannter Schatten in Bodenbildern ohne Maske (withDetail in a_core.js): Anteil Gebäudefläche (umschliessende Rechtecke
   der Gebäude aus den Regionsdaten) im 4-m-Raster, 1024 m um die Kamera, zweimal 7 × 7 geglättet (rund ± 24 m). Ab 12 % Anteil beginnt, ab 35 % gilt die Aufhellung voll:
   Altstadt und Strassenzüge ja, Wald, Wiesen und Bergflanken (oft ebenso dunkel und farblos wie Schatten) nein. Neu nach 96 m Weg oder alle 5 s */
const SIEDL = { N: 256, Z: 4, x0: -1e9, z0: -1e9, t: 0, a: new Float32Array(256 * 256), b: new Float32Array(256 * 256), px: new Uint8Array(256 * 256 * 2) };   // Rot: Siedlung, Grün: dazu Plätze und Höfe, die auf allen vier Seiten Häuser haben
SIEDL.tex = new THREE.DataTexture(SIEDL.px, 256, 256, THREE.RGFormat); SIEDL.tex.magFilter = SIEDL.tex.minFilter = THREE.LinearFilter; SIEDL.tex.needsUpdate = true;
SIEDL.uTex = { value: SIEDL.tex }; SIEDL.uRect = { value: new THREE.Vector3(-1e9, -1e9, 1 / 1024) };
function siedlUpd(px, pz) { const N = SIEDL.N, Z = SIEDL.Z, S = N * Z, now = performance.now(), cx = Math.round(px / 64) * 64 - S / 2, cz = Math.round(pz / 64) * 64 - S / 2;
  if (!(Math.abs(cx - SIEDL.x0) > 96 || Math.abs(cz - SIEDL.z0) > 96 || now - SIEDL.t > 5000)) return; SIEDL.t = now; SIEDL.x0 = cx; SIEDL.z0 = cz;
  const A = SIEDL.a, B = SIEDL.b; A.fill(0);
  for (const R of regions.values()) { if (R.x0 > cx + S || R.x0 + REG < cx || R.z0 > cz + S || R.z0 + REG < cz) continue;
    if (R.osmB) for (let i = 0, L = R.osmB, dx = R.x0 - cx, dz = R.z0 - cz; i < L.length; i += 4) { const xa = L[i] + dx, xb = L[i + 1] + dx, za = L[i + 2] + dz, zb = L[i + 3] + dz; if (xb < 0 || zb < 0 || xa > S || za > S) continue; for (let j = Math.max(0, Math.floor(za / Z)), j1 = Math.min(N - 1, Math.floor(zb / Z)); j <= j1; j++) for (let k = Math.max(0, Math.floor(xa / Z)), k1 = Math.min(N - 1, Math.floor(xb / Z)); k <= k1; k++) A[j * N + k] = 1; }   // Bauten nur aus OSM: Gartenhäuser, Nebenbauten, Orte jenseits der Grenze
    if (!R.b3) continue; const U = R.b3.U;
    for (const C of R.b3.ch) { let p = C.off;
      for (let bi = 0; bi < C.n; bi++) { const nV = U[p + 2], v0 = p + 12, bx = (U[p + 6] + U[p + 7] * 65536 - 100000) / 10 + R.x0 - cx, bz = (U[p + 8] + U[p + 9] * 65536 - 100000) / 10 + R.z0 - cz; p = v0 + nV * 3 + U[p + 3] * 3 + U[p + 4] * 2 + U[p + 5] * 2;
        if (bx < -80 || bz < -80 || bx > S + 80 || bz > S + 80) continue; let xa = 1e9, xb = -1e9, za = 1e9, zb = -1e9;
        for (let i = 0; i < nV; i++) { const x = bx + U[v0 + i * 3] / 10, z = bz + U[v0 + i * 3 + 2] / 10; if (x < xa) xa = x; if (x > xb) xb = x; if (z < za) za = z; if (z > zb) zb = z; }
        for (let j = Math.max(0, Math.floor(za / Z)), j1 = Math.min(N - 1, Math.floor(zb / Z)); j <= j1; j++) for (let k = Math.max(0, Math.floor(xa / Z)), k1 = Math.min(N - 1, Math.floor(xb / Z)); k <= k1; k++) A[j * N + k] = 1; } } }
  const box = (I, O) => { for (let j = 0; j < N; j++) { let s = 0; for (let k = -3; k < N + 3; k++) { if (k + 3 < N) s += I[j * N + k + 3]; if (k - 4 >= 0) s -= I[j * N + k - 4]; if (k >= 0 && k < N) O[j * N + k] = s / 7; } }
    for (let k = 0; k < N; k++) { let s = 0; for (let j = -3; j < N + 3; j++) { if (j + 3 < N) s += O[(j + 3) * N + k]; if (j - 4 >= 0) s -= O[(j - 4) * N + k]; if (j >= 0 && j < N) I[j * N + k] = s / 7; } } };
  box(A, B); box(A, B); const P = SIEDL.px; for (let i = 0; i < N * N; i++) { const t = clamp((A[i] - .12) / .23, 0, 1); A[i] = t * t * (3 - 2 * t); P[i * 2] = A[i] * 255; }
  { const d = Z / 110; for (let j = 0; j < N; j++) { let l = 0, q = j * N; for (let i = 0; i < N; i++) B[q + i] = l = Math.max(A[q + i], l - d); l = 0; for (let i = N - 1; i >= 0; i--) { l = Math.max(A[q + i], l - d); if (l < B[q + i]) B[q + i] = l; } }   // je Richtung nimmt der Wert mit dem Abstand zur Siedlung ab, der kleinste zählt
    for (let i = 0; i < N; i++) { let l = 0; for (let j = 0, q = i; j < N; j++, q += N) { l = Math.max(A[q], l - d); P[q * 2 + 1] = Math.min(l, B[q]) * 255; } l = 0; for (let j = N - 1, q = i + (N - 1) * N; j >= 0; j--, q -= N) { l = Math.max(A[q], l - d); if (l * 255 < P[q * 2 + 1]) P[q * 2 + 1] = l * 255; } } }
  SIEDL.tex.needsUpdate = true; SIEDL.uRect.value.set(cx, cz, 1 / S); }
/* Lichtglocke bei Nacht: Licht der Siedlungen streut im Dunst über ihnen (Gesetz von Walker: Himmelshelligkeit ~ Lichtmenge × Abstand^-2,5). Lichtmenge genähert
   aus der Zahl der Gebäude je 400-m-Feld der geladenen Regionen (bis 8 km), Gewicht (1 km / Abstand)^2,5, im ersten Kilometer 1 (sonst bestimmt das
   eigene Quartier alles). Je 45°-Richtung aufsummiert, Stärke 1 − exp(−Summe / 6000). Neu nach 200 m Weg oder 3 s. Farbe und Stärke genähert. */
const GLOCKE = { x: 1e9, z: 1e9, t: -1e9, b: new Float32Array(8) };
function lichtglockeUpd(px, pz, now) {
  if (Math.hypot(px - GLOCKE.x, pz - GLOCKE.z) < 200 && now - GLOCKE.t < 3) return; GLOCKE.x = px; GLOCKE.z = pz; GLOCKE.t = now; const B = GLOCKE.b; B.fill(0);
  for (const R of regions.values()) { if (!R.b3 || R.x0 > px + 8000 || R.x0 + REG < px - 8000 || R.z0 > pz + 8000 || R.z0 + REG < pz - 8000) continue;
    for (const C of R.b3.ch) { const dx = C.x - px, dz = C.z - pz, d = Math.hypot(dx, dz); if (d > 8000 || !C.n) continue; const w = C.n * Math.pow(1000 / Math.max(d, 1000), 2.5);
      if (d < 400) { for (let k = 0; k < 8; k++) B[k] += w; continue; }   // eigenes Feld: rundum
      const f = (Math.atan2(dz, dx) / TAU + .5) * 8, k0 = Math.floor(f), t = f - k0; B[(k0 + 8) % 8] += w * 8 * (1 - t); B[(k0 + 9) % 8] += w * 8 * t; } }
  let m = 0, S = 0; const G = skyU.glow.value; for (let k = 0; k < 8; k++) { G[k] = 1 - Math.exp(-B[k] / 6000); m += G[k] / 8; S += B[k] / 8; } GLOCKE.m = m; GLOCKE.S = S; }
/* Boden unter Dächern: Das Luftbild zeigt unter jedem Dach die Dachoberseite. Unter geschlossenen Bauten ist das unsichtbar, unter offenen Bauten (Baldachin am
   Bahnhofplatz Bern: dunkelblaues Glasdach mit Streben am Boden, Perron- und Flugdächer, Markthallen; viele davon sind in den Gebäudedaten nicht als offen markiert)
   und unter Dachvorsprüngen aber nicht. Karte 512 × 512 Felder zu 1 m um die Kamera: alle Dachdreiecke der Gebäude im Grundriss. Dort zeigt der Boden einen neutralen
   Belag (Farbe der Fahrbahn im 10-cm-Orthofoto Beromünster, sRGB 147 / 149 / 147; welcher Belag dort liegt, ist nicht belegt). Neu nach 64 m Weg oder wenn eine Region
   dazukommt oder wegfällt.
   Neben den Häusern zeigt eine 800-m-Kachel das gekippte Haus: Wand und Dach liegen im Bild um k · Höhe nach Norden oder Süden auf dem Boden (k aus ort/dachversatz.bin).
   Grün: Abstand (0,1 m, 40 = 0) nach innen zur äusseren Kante dieser Zone, Blau: Anteil des freien Bodens dahinter, Alpha: Richtung (255 Süden). Der Bodenshader
   (withDetail) holt die Farbe dort gespiegelt vom freien Boden hinter der Kante; wo keiner ist (enge Gassen), gilt der neutrale Belag. */
const DACHB = { N: 512, x0: -1e9, z0: -1e9, t: 0, nb: '-', px: new Uint8Array(512 * 512 * 4), h: new Float32Array(512 * 512), d: new Uint8Array(512 * 512).fill(255) };   // d: Abstand zum nächsten Dach in Viertelmetern (hausNah)
DACHB.tex = new THREE.DataTexture(DACHB.px, 512, 512, THREE.RGBAFormat); DACHB.tex.magFilter = DACHB.tex.minFilter = THREE.LinearFilter; DACHB.tex.needsUpdate = true;
DACHB.uTex = { value: DACHB.tex }; DACHB.uRect = { value: new THREE.Vector3(-1e9, -1e9, 1 / 512) };
function dachbodenUpd(px, pz) { const N = DACHB.N, S = N, now = performance.now(), cx = Math.round(px / 32) * 32 - S / 2, cz = Math.round(pz / 32) * 32 - S / 2;
  let nb = ''; for (const R of regions.values()) if (R.b3) nb += R.ix + '_' + R.iz + ';';   // welche Regionen, nicht bloss wie viele: nach einer Reise sind es oft gleich viele andere
  if (!(Math.abs(cx - DACHB.x0) > 64 || Math.abs(cz - DACHB.z0) > 64 || nb !== DACHB.nb)) return; if (nb !== DACHB.nb) DACHB.ver = (DACHB.ver || 0) + 1; DACHB.t = now; DACHB.x0 = cx; DACHB.z0 = cz; DACHB.nb = nb;   // ver: neue Dächer (Region dazu oder weg), nicht bloss verschobene Karte
  const P = DACHB.px, HH = DACHB.h; P.fill(0); HH.fill(-1);
  for (const R of regions.values()) { if (!R.b3 || R.x0 > cx + S || R.x0 + REG < cx || R.z0 > cz + S || R.z0 + REG < cz) continue; const U = R.b3.U;
    for (const C of R.b3.ch) { if (Math.abs(C.x - cx - S / 2) > S / 2 + 400 || Math.abs(C.z - cz - S / 2) > S / 2 + 400) continue; let p = C.off;
      for (let bi = 0; bi < C.n; bi++) { const p0 = p, nV = U[p + 2], nT = U[p + 3], v0 = p + 12, t0 = v0 + nV * 3, bx = (U[p + 6] + U[p + 7] * 65536 - 100000) / 10 + R.x0 - cx, bz = (U[p + 8] + U[p + 9] * 65536 - 100000) / 10 + R.z0 - cz, hu = U[p + 11] ? clamp((U[p + 10] - U[p + 11]) / 10, 0, 80) : 3;
        p = v0 + nV * 3 + U[p0 + 3] * 3 + U[p0 + 4] * 2 + U[p0 + 5] * 2;
        if (bx < -200 || bz < -200 || bx > S + 200 || bz > S + 200) continue;
        for (let i = 0; i < nT; i++) { const a = v0 + U[t0 + i * 3] * 3, b = v0 + U[t0 + i * 3 + 1] * 3, c = v0 + U[t0 + i * 3 + 2] * 3,
            ax = bx + U[a] / 10, az = bz + U[a + 2] / 10, qx = bx + U[b] / 10 - ax, qz = bz + U[b + 2] / 10 - az, rx = bx + U[c] / 10 - ax, rz = bz + U[c + 2] / 10 - az, det = qx * rz - rx * qz, ya = hu + U[a + 1] / 10, yq = hu + U[b + 1] / 10 - ya, yr = hu + U[c + 1] / 10 - ya;
          if (Math.abs(det) < .05) continue;   // Wanddreiecke (im Grundriss ohne Fläche)
          const k0 = Math.max(0, Math.floor(Math.min(ax, ax + qx, ax + rx))), k1 = Math.min(N - 1, Math.ceil(Math.max(ax, ax + qx, ax + rx))), j0 = Math.max(0, Math.floor(Math.min(az, az + qz, az + rz))), j1 = Math.min(N - 1, Math.ceil(Math.max(az, az + qz, az + rz)));
          for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) { const ex = k + .5 - ax, ez = j + .5 - az, l1 = (ex * rz - rx * ez) / det, l2 = (qx * ez - ex * qz) / det; if (l1 >= 0 && l2 >= 0 && l1 + l2 <= 1) { const y = ya + l1 * yq + l2 * yr, q = j * N + k; if (y > HH[q]) HH[q] = y; } } } } } }
  { const d = DACHB.d; for (let q = 0; q < N * N; q++) d[q] = HH[q] >= 0 ? 0 : 255;                    // Abstandskarte: einmal vorwärts, einmal rückwärts
    for (let j = 1; j < N - 1; j++) for (let q = j * N + 1, e = q + N - 2; q < e; q++) { const v = Math.min(d[q - 1] + 4, d[q - N] + 4, d[q - N - 1] + 6, d[q - N + 1] + 6); if (v < d[q]) d[q] = v; }
    for (let j = N - 2; j > 0; j--) for (let q = j * N + N - 2, e = q - N + 2; q > e; q--) { const v = Math.min(d[q + 1] + 4, d[q + N] + 4, d[q + N + 1] + 6, d[q + N - 1] + 6); if (v < d[q]) d[q] = v; } }
  dachKipp(P, HH, N, cx, cz);
  DACHB.tex.needsUpdate = true; DACHB.uRect.value.set(cx, cz, 1 / S); }
// je 1-m-Spalte von Nord nach Süd (k > 0) und zurück (k < 0): wie weit reicht das gekippte Bild der Häuser über ihre Wand hinaus?
function dachKipp(P, HH, N, cx, cz) { const K = new Float32Array(N), hat = DVERS.size > 0;
  for (let i = 0; i < N; i++) { let da = false;
    if (hat) for (let j = 0; j < N;) { const z = cz + j, n = Math.min(N - j, 50 - ((z % 50) + 50) % 50), k = dachK(cx + i + .5, z + .5); for (let e = j + n; j < e; j++) K[j] = k; if (k) da = true; }
    for (let j = 0; j < N; j++) { const q = (j * N + i) * 4; if (HH[j * N + i] >= 0) P[q] = 255; P[q + 1] = 0; }
    if (da) for (const r of [1, -1]) { let reich = -1e9; const at = j => r > 0 ? j : N - 1 - j;                                              // j läuft in Kipprichtung
      for (let j = 0; j < N; j++) { const jj = at(j), h = HH[jj * N + i], k = K[jj] * r; if (h >= 0) { if (k > 0) reich = Math.max(reich, j + 1 + k * h); continue; }
        if (reich <= j + .3) continue;
        let e = j; while (e < N && e < reich && HH[at(e) * N + i] < 0) e++;                                                                 // Bodenfelder j … e−1 in der Zone
        const ende = Math.min(reich, e), s = ende - j; let f = 0; while (f < s + 1 && e + f < N && HH[at(e + f) * N + i] < 0) f++; f += e - ende;   // freier Boden hinter der Kante
        const frei = f >= 1.2, b = frei ? Math.min(1, f / s) * 255 | 0 : 0;
        for (let m = Math.max(0, j - 2); m < Math.min(N, e + 3); m++) { const q = (at(m) * N + i) * 4; if (m >= j && m < e && !frei) P[q] = 255; if (!frei) continue; P[q + 1] = clamp((ende - m - .5) * 10 + 40, 0, 255) | 0; P[q + 2] = b; P[q + 3] = r > 0 ? 255 : 0; }
        reich = -1e9; j = e - 1; } } } }
function bodenDz(x, z) { const D = DACHB, k = Math.floor(x - D.x0), j = Math.floor(z - D.z0); if (k < 0 || j < 0 || k >= D.N || j >= D.N) return 0; const q = (j * D.N + k) * 4, s = (D.px[q + 1] - 40) / 10; return s > 0 ? (D.px[q + 3] > 127 ? 1 : -1) * s * (1 + D.px[q + 2] / 255) : 0; }   // wo (x, z) in der gekippten Zone liegt: Abstand zur gespiegelten Stelle
function hausNah(x, z) { const D = DACHB, k = Math.floor(x - D.x0), j = Math.floor(z - D.z0); return k >= 0 && j >= 0 && k < D.N && j < D.N ? D.d[j * D.N + k] / 4 : 64; }   // Meter bis zum nächsten Dach (höchstens 64)
function dachUnter(x, z) { const D = DACHB, k = Math.floor(x - D.x0), j = Math.floor(z - D.z0); return k >= 0 && j >= 0 && k < D.N && j < D.N && D.px[(j * D.N + k) * 4] > 0; }   // liegt (x, z) unter einem Dach (Karte oben)?
function freeRegion(R) { R.dead = true; if (R.brB) BR.bahn.delete(R.brB); if (R.dg) dgWeg(R); regions.delete(RK(R.ix, R.iz)); _lr = null; if (R.fi) feinWeg(R); scene.remove(R.g); R.g.traverse(o => { if (o.geometry && o.geometry !== zFirGeo && o.geometry !== zLeafGeo && o.geometry !== zFirGeo2 && o.geometry !== zLeafGeo2 && !zTrunkGeo.includes(o.geometry)) o.geometry.dispose(); }); if (R.set) freeRoadSet(R.set); dirtyRect(R.x0 - 30, R.z0 - 30, R.x0 + REG + 30, R.z0 + REG + 30, 1); if (typeof onRegionGone === 'function') onRegionGone(R); }
let regIndex = new Set(), regBusy = 0;
function loadRegion(ix, iz) { const k = RK(ix, iz); if (regions.has(k) || !regIndex.has(k)) return regions.get(k) || null;
  const R = { ix, iz, x0: ix * REG, z0: iz * REG, state: 'loading', g: new THREE.Group(), hc: null, dem: null, wm: null, set: null, far: [], parked: [], spawned: false }; regions.set(k, R); regBusy++;
  const bin = (set, ext) => set.has(k) && typeof DecompressionStream === 'function' ? fetch(DATA + 'r/' + ix + '_' + iz + ext).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && inflate(b)).catch(e => { console.error(e); return null; }) : null;
  R.promise = Promise.all([getJSON(DATA + 'r/' + ix + '_' + iz + '.json'), bin(regB3, '.b3z'), bin(regTR, '.trz'), getJSON(DATA + 'o/' + ix + '_' + iz + '.json').catch(() => null), regBO.has(k) ? getJSON('baeume/' + ix + '_' + iz + '.json').catch(() => null) : null, regWZ.has(k) ? getJSON('wasser/' + ix + '_' + iz + '.json').catch(() => null) : null, regGB.has(k) ? getJSON('grenzbauten/' + ix + '_' + iz + '.json').catch(() => null) : null, regGS.has(k) ? getJSON('grenzstrassen/' + ix + '_' + iz + '.json').catch(() => null) : null, portalDatei(ix, iz), getJSON('bahn/' + ix + '_' + iz + '.json').catch(() => null), dgDatei(ix, iz), brDatei(ix, iz), getJSON('breite/' + ix + '_' + iz + '.json').catch(() => null), nutzDatei(ix, iz), boDatei(ix, iz)]).then(q => { q[4] = boMisch(q[4], q[14]); strBreiten(q[0], q[12]); nutzLaden(R, q[13]); R.prt = q[8]; dgLaden(R, q[10]); brLaden(ix, iz, q[11]); brFeld(q[0], q[11]); return buildRegion(R, q[0], q[1], q[2], q[3], q[4], q[5], q[6], q[7], q[9]); }).catch(e => { console.error(e); R.state = 'failed'; }).finally(() => { regBusy--; if (R.state === 'ready') strassenNachfuehren(R); if (R.state === 'ready' && typeof onRegionReady === 'function') onRegionReady(R); });
  return R; }
function updRegions(px, pz) { const near = 3200, far = 6500;
  for (let ix = Math.floor((px - near) / REG); ix <= Math.floor((px + near) / REG); ix++) for (let iz = Math.floor((pz - near) / REG); iz <= Math.floor((pz + near) / REG); iz++) if (regBusy < 2) loadRegion(ix, iz);
  for (const R of regions.values()) { if (R.state === 'loading') continue; const d = Math.hypot(clamp(px, R.x0, R.x0 + REG) - px, clamp(pz, R.z0, R.z0 + REG) - pz); if (d > far && !chars.some(c => Math.hypot(clamp(c.x, R.x0, R.x0 + REG) - c.x, clamp(c.z, R.z0, R.z0 + REG) - c.z) < 1500)) freeRegion(R); } }
async function ensureRegions(x, z) { const ps = []; for (let ix = Math.floor((x - 900) / REG); ix <= Math.floor((x + 900) / REG); ix++) for (let iz = Math.floor((z - 900) / REG); iz <= Math.floor((z + 900) / REG); iz++) { const R = loadRegion(ix, iz); if (R && R.promise) ps.push(R.promise); } await Promise.all(ps); updB3(x, z, 0, 620); updTrees(x, z, 0, 700); }

/* ============================================================ Landesstrassen ausserhalb der Detailgebiete, Tunnelportale */
const natTiles = new Map(), NT = 51200, NC = 3200; let natIndex = new Set();
function updNatRoads(px, pz) {
  for (let i = Math.floor((px - 4500) / NT); i <= Math.floor((px + 4500) / NT); i++) for (let j = Math.floor((pz - 4500) / NT); j <= Math.floor((pz + 4500) / NT); j++) { const k = i + '_' + j; if (!natIndex.has(k) || natTiles.has(k)) continue; const T = { i, j, cells: null, sets: new Map() }; natTiles.set(k, T); getJSON(DATA + 'n/' + k + '.json').then(d => { T.data = d; T.cells = d.cells; }).catch(() => {}); }
  for (const T of natTiles.values()) { if (!T.cells) continue;
    for (let cx = Math.floor((px - 3600) / NC); cx <= Math.floor((px + 3600) / NC); cx++) for (let cz = Math.floor((pz - 3600) / NC); cz <= Math.floor((pz + 3600) / NC); cz++) { const k = cx + ',' + cz; if (T.sets.has(k) || !T.cells[k]) continue; T.sets.set(k, makeRoadSet(T.cells[k], T.data.names, T.i * NT, T.j * NT, null)); return; }
    for (const [k, S] of T.sets) { const [cx, cz] = k.split(',').map(Number); if (Math.hypot((cx + .5) * NC - px, (cz + .5) * NC - pz) > 8000) { freeRoadSet(S); T.sets.delete(k); } } }
}
const portalGrid = new Map(); let PORTALS = [];
function initPortals(list) { PORTALS = []; for (const t of list) { const a = { x: t[0], z: t[1], out: t[2], len: t[6], name: t[7] }, b = { x: t[3], z: t[4], out: t[5], len: t[6], name: t[7] }; a.other = b; b.other = a; for (const p of [a, b]) { PORTALS.push(p); const k = GK(Math.floor(p.x / 500), Math.floor(p.z / 500)); let l = portalGrid.get(k); if (!l) portalGrid.set(k, l = []); l.push(p); } }
 }
function portalsNear(x, z, r) { const out = []; for (let cx = Math.floor((x - r) / 500); cx <= Math.floor((x + r) / 500); cx++) for (let cz = Math.floor((z - r) / 500); cz <= Math.floor((z + r) / 500); cz++) { const l = portalGrid.get(GK(cx, cz)); if (l) for (const p of l) if (Math.hypot(p.x - x, p.z - z) < r) out.push(p); } return out; }
