/* ============================================================ Fahnenmasten (fahnen/fahnen.json, erzeugt von pipeline/fahnen.py aus OSM man_made=flagpole, ODbL)
   Masten bis 350 m (Handy 220 m, höchstens 120 bzw. 50): weisser Mast (Höhe aus OSM, sonst 7 m) mit goldener Kugel. Arten: 1 Schweizer Fahne (rot, weisses Kreuz; Arme ein
   Sechstel länger als breit), 2 weisse Werbefahne mit blauem Band, 3 nur Mast (regionale, kommunale und übrige Fahnen, Masten im Ausland ohne Angabe), 4 Deutschland, 5 Frankreich,
   6 Italien, 7 Österreich, 8 Europa, 9 Savoyen. Die Fahne zeigt mit dem Wind der Segelboote (bootWind) und weht: Welle im Vertex-Shader über FA_SEG Streifen, mit Normalen für Licht
   und Schatten der Falten. Auf Gebäuden steht der Mast auf dem Dach. Genähert. Die Schiffe (src/schiffe.js) brauchen dasselbe Tuch im Format 3:2. */
const FA = { daten: null, laden: false, t: 0, nT: 0, M: null, L: [], u: { value: 0 } }, FA_R = coarse ? 220 : 350, FA_N = coarse ? 50 : 120;
const FA_SEG = coarse ? 6 : 12, FA_STREIF = { 4: [0, '#101010', '#dd0000', '#ffcc00'], 5: [1, '#000091', '#ffffff', '#e1000f'], 6: [1, '#008c45', '#f4f9ff', '#cd212a'], 7: [0, '#c8102e', '#ffffff', '#c8102e'] };   // senkrecht?, Streifen vom Mast bzw. von oben
function faTextur(art, breit) { const c = document.createElement('canvas'), h = 96, w = breit || art > 3 ? 144 : 96, x = w / 2, g = c.getContext('2d'), R = (f, a, b, u, v) => { g.fillStyle = f; g.fillRect(a, b, u, v); }; c.width = w; c.height = h;
  if (art === 1) { R('#da291c', 0, 0, w, h); R('#ffffff', x - 30, 39, 60, 18); R('#ffffff', x - 9, 18, 18, 60); }                                        // 32er-Raster: Arme 6 breit, 7 lang
  else if (art === 8) { R('#003399', 0, 0, w, h); g.fillStyle = '#ffcc00'; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, sx = x + Math.sin(a) * 32, sy = 48 - Math.cos(a) * 32; g.beginPath();   // zwölf Sterne auf einem Kreis von einem Drittel der Höhe
    for (let q = 0; q < 10; q++) { const b = q * Math.PI / 5, r = q % 2 ? 2.3 : 5.8; g.lineTo(sx + Math.sin(b) * r, sy - Math.cos(b) * r); } g.fill(); } }
  else if (art === 9) { R('#c8102e', 0, 0, w, h); R('#ffffff', 0, 38, w, 20); R('#ffffff', x - 10, 0, 20, h); }                                          // Savoyen: durchgehendes Kreuz
  else if (FA_STREIF[art]) { const [senk, ...F] = FA_STREIF[art]; F.forEach((f, k) => senk ? R(f, k * w / 3, 0, w / 3 + 1, h) : R(f, 0, k * h / 3, w, h / 3 + 1)); }
  else { R('#f4f4f0', 0, 0, w, h); R('#1f4e8c', 0, 0, 30, h); R('#d0d4d8', 42, 39, 42, 18); }                                                             // Werbefahne (genähert)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function faMat(art, breit) { const m = new THREE.MeshLambertMaterial({ map: faTextur(art, breit), side: THREE.DoubleSide });
  m.onBeforeCompile = sh => { sh.uniforms.uT = FA.u; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', `
    float fph = 0.0;
    #ifdef USE_INSTANCING
      fph = instanceMatrix[3][0] * .37 + instanceMatrix[3][2] * .23;
    #endif
    float fw = uv.x, fa = uT * 5.0 - fw * 6.0 + fph + uv.y * .5, fb = uT * 8.3 - fw * 11.0 + fph - uv.y * .8, fs = sin(fa) * .12 + sin(fb) * .04;
    vec3 objectNormal = normalize(vec3(-(fs - (cos(fa) * .72 + cos(fb) * .44) * fw), 0.0, 1.0));`).replace('#include <begin_vertex>', `#include <begin_vertex>
    transformed.z += fs * fw; transformed.y -= .06 * fw * fw;`); };   // Welle wächst zum freien Ende; Normale aus ihrer Ableitung
  return m; }
function faTuch() { return FA.G || (FA.G = new THREE.PlaneGeometry(1, 1, FA_SEG, 1).translate(.5, -.5, 0)); }
function faInit() { const mast = new THREE.CylinderGeometry(.045, .06, 1, 8).translate(0, .5, 0);
  FA.M = { mast: new THREE.InstancedMesh(mast, new THREE.MeshLambertMaterial({ color: '#eeeeea' }), FA_N), kugel: new THREE.InstancedMesh(new THREE.SphereGeometry(.09, 10, 8), new THREE.MeshLambertMaterial({ color: '#c9a227' }), FA_N) };
  for (const m of Object.values(FA.M)) faNetz(m); }
function faNetz(m) { m.count = 0; m.frustumCulled = false; m.castShadow = !coarse; scene.add(m); return m; }
function faLaden() { if (FA.laden) return; FA.laden = true;
  (typeof fetch === 'function' ? fetch('fahnen/fahnen.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => { FA.daten = d ? d.f.map(e => ({ x: e[0] / 10, z: e[1] / 10, art: e[2], h: e[3] / 10 })) : []; }); }
const _faM = new THREE.Matrix4(), _faQ = new THREE.Quaternion(), _faP = new THREE.Vector3(), _faS = new THREE.Vector3(), _faY = new THREE.Vector3(0, 1, 0);
function updFahnen(dt, px, pz) { if (!started) return; FA.t += dt; FA.u.value = FA.t; faLaden(); if (!FA.daten) return; if (!FA.M) faInit();
  if (FA.t < FA.nT) return; FA.nT = FA.t + 1.5;
  const L = FA.daten.filter(f => Math.abs(f.x - px) < FA_R && Math.abs(f.z - pz) < FA_R).map(f => [Math.hypot(f.x - px, f.z - pz), f]).filter(q => q[0] < FA_R).sort((a, b) => a[0] - b[0]).slice(0, SPAR ? FA_N / 2 : FA_N);
  const n = { mast: 0, kugel: 0 }, w = bootWind();                                                                                      // Fahne zeigt mit dem Wind
  for (const [, f] of L) { const R = regions.get(RK(Math.floor(f.x / REG), Math.floor(f.z / REG))); if (!R || R.state !== 'ready') continue;
    if (f.y === undefined) { const g = H(f.x, f.z), d = dachHoeheAt(f.x, f.z); f.y = d > g + 2 ? d : g; f.hh = f.h > 2 ? f.h : d > g + 2 ? 4 : 7; }                // auf dem Dach: kürzerer Mast
    _faQ.identity(); _faP.set(f.x, f.y, f.z); _faS.set(1, f.hh, 1); _faM.compose(_faP, _faQ, _faS); FA.M.mast.setMatrixAt(n.mast++, _faM);
    _faP.set(f.x, f.y + f.hh + .05, f.z); _faS.set(1, 1, 1); _faM.compose(_faP, _faQ, _faS); FA.M.kugel.setMatrixAt(n.kugel++, _faM);
    if (f.art === 3) continue; const s = Math.max(1, Math.min(2.4, f.hh * .2)); _faQ.setFromAxisAngle(_faY, w - Math.PI / 2); _faP.set(f.x, f.y + f.hh - .08, f.z); _faS.set(f.art > 3 ? s * 1.5 : s, s, s); _faM.compose(_faP, _faQ, _faS);   // Schweizer Fahne quadratisch, die übrigen 3:2
    if (!FA.M[f.art]) FA.M[f.art] = faNetz(new THREE.InstancedMesh(faTuch(), faMat(f.art), FA_N)); FA.M[f.art].setMatrixAt(n[f.art] = (n[f.art] || 0), _faM); n[f.art]++; }
  for (const k in FA.M) { FA.M[k].count = n[k] || 0; FA.M[k].visible = FA.M[k].count > 0; FA.M[k].instanceMatrix.needsUpdate = true; } }
