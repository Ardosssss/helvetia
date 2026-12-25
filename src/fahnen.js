/* ============================================================ Fahnenmasten (fahnen/fahnen.json, erzeugt von pipeline/fahnen.py aus OSM man_made=flagpole, ODbL)
   Masten bis 350 m (Handy 220 m, höchstens 120 bzw. 50): weisser Mast (Höhe aus OSM, sonst 7 m) mit goldener Kugel. Schweizer Fahne (rot, weisses Kreuz; Arme ein Sechstel länger
   als breit) bei national, Schweiz oder ohne Angabe; weisse Werbefahne mit blauem Band bei advertising/commercial/organisation; bei regionalen, kommunalen und übrigen Fahnen
   nur der Mast. Die Fahne zeigt mit dem Wind der Segelboote (bootWind) und weht (Welle im Vertex-Shader). Auf Gebäuden steht der Mast auf dem Dach. Genähert. */
const FA = { daten: null, laden: false, t: 0, nT: 0, M: null, L: [], u: { value: 0 } }, FA_R = coarse ? 220 : 350, FA_N = coarse ? 50 : 120;
function faTextur(art) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  if (art === 1) { g.fillStyle = '#da291c'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#ffffff'; g.fillRect(12, 26, 40, 12); g.fillRect(26, 12, 12, 40); }   // 32er-Raster: Arme 6 breit, 7 lang
  else { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#1f4e8c'; g.fillRect(0, 0, 20, 64); g.fillStyle = '#d0d4d8'; g.fillRect(28, 26, 28, 12); }   // Werbefahne (genähert)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function faMat(art) { const m = new THREE.MeshLambertMaterial({ map: faTextur(art), side: THREE.DoubleSide });
  m.onBeforeCompile = sh => { sh.uniforms.uT = FA.u; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    float ph = instanceMatrix[3][0] * .37 + instanceMatrix[3][2] * .23; float fw = uv.x;
    transformed.z += (sin(uT * 5.0 - fw * 6.0 + ph) * .12 + sin(uT * 8.3 - fw * 11.0 + ph) * .04) * fw; transformed.y -= .06 * fw * fw;`); };   // Welle wächst zum freien Ende
  return m; }
function faInit() { const mast = new THREE.CylinderGeometry(.045, .06, 1, 8).translate(0, .5, 0), F = new THREE.PlaneGeometry(1, 1).translate(.5, -.5, 0);
  FA.M = { mast: new THREE.InstancedMesh(mast, new THREE.MeshLambertMaterial({ color: '#eeeeea' }), FA_N), kugel: new THREE.InstancedMesh(new THREE.SphereGeometry(.09, 10, 8), new THREE.MeshLambertMaterial({ color: '#c9a227' }), FA_N),
    1: new THREE.InstancedMesh(F, faMat(1), FA_N), 2: new THREE.InstancedMesh(F, faMat(2), FA_N) };
  for (const m of Object.values(FA.M)) { m.count = 0; m.frustumCulled = false; m.castShadow = !coarse; scene.add(m); } }
function faLaden() { if (FA.laden) return; FA.laden = true;
  (typeof fetch === 'function' ? fetch('fahnen/fahnen.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => { FA.daten = d ? d.f.map(e => ({ x: e[0] / 10, z: e[1] / 10, art: e[2], h: e[3] / 10 })) : []; }); }
const _faM = new THREE.Matrix4(), _faQ = new THREE.Quaternion(), _faP = new THREE.Vector3(), _faS = new THREE.Vector3(), _faY = new THREE.Vector3(0, 1, 0);
function updFahnen(dt, px, pz) { if (!started) return; faLaden(); if (!FA.daten) return; if (!FA.M) faInit(); FA.t += dt; FA.u.value = FA.t;
  if (FA.t < FA.nT) return; FA.nT = FA.t + 1.5;
  const L = FA.daten.filter(f => Math.abs(f.x - px) < FA_R && Math.abs(f.z - pz) < FA_R).map(f => [Math.hypot(f.x - px, f.z - pz), f]).filter(q => q[0] < FA_R).sort((a, b) => a[0] - b[0]).slice(0, SPAR ? FA_N / 2 : FA_N);
  const n = { mast: 0, kugel: 0, 1: 0, 2: 0 }, w = bootWind();                                                                                      // Fahne zeigt mit dem Wind
  for (const [, f] of L) { const R = regions.get(RK(Math.floor(f.x / REG), Math.floor(f.z / REG))); if (!R || R.state !== 'ready') continue;
    if (f.y === undefined) { const g = H(f.x, f.z), d = dachHoeheAt(f.x, f.z); f.y = d > g + 2 ? d : g; f.hh = f.h > 2 ? f.h : d > g + 2 ? 4 : 7; }                // auf dem Dach: kürzerer Mast
    _faQ.identity(); _faP.set(f.x, f.y, f.z); _faS.set(1, f.hh, 1); _faM.compose(_faP, _faQ, _faS); FA.M.mast.setMatrixAt(n.mast++, _faM);
    _faP.set(f.x, f.y + f.hh + .05, f.z); _faS.set(1, 1, 1); _faM.compose(_faP, _faQ, _faS); FA.M.kugel.setMatrixAt(n.kugel++, _faM);
    if (f.art === 3) continue; const s = Math.max(1, Math.min(2.4, f.hh * .2)); _faQ.setFromAxisAngle(_faY, w - Math.PI / 2); _faP.set(f.x, f.y + f.hh - .08, f.z); _faS.set(s, s, s); _faM.compose(_faP, _faQ, _faS);
    FA.M[f.art].setMatrixAt(n[f.art]++, _faM); }
  for (const k in FA.M) { FA.M[k].count = n[k]; FA.M[k].instanceMatrix.needsUpdate = true; } }
