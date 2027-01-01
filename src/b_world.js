/* ============================================================ Luftbilder: grob fuers Land, fein fuer Kanton Luzern und die Orte */
/* Luftbilder sind schon belichtete Fotos: im Sonnenlicht sonst zu hell (weisse Flaechen brennen aus) */
const PHOTO = new THREE.Color(.74, .74, .74);
const IMGS = []; let nightMats = [], imgLoading = 0, camX = 0, camZ = 0;
function addImg(x0, z0, x1, z1, url, maxL, pr, amp) { const im = { x0, z0, x1, z1, url, maxL, pr, amp, state: 'none', tex: null, mat: null, el: null, roofMat: null, t: 0 }; IMGS.push(im); return im; }
function imgReady(im, el, P) { im.el = P ? P.mini : el; if (im.pr <= 2) { const c = document.createElement('canvas'); c.width = c.height = im.pr ? 1024 : 2048; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(P ? P.px : el, 0, 0, c.width, c.height); im.px = g.getImageData(0, 0, c.width, c.height).data; im.pw = c.width; } if (P && P.px) P.px.close(); im.tex = P ? bmTexture(P.tex) : imgTexture(el); im.mat = withDetail(new THREE.MeshLambertMaterial({ map: im.tex, color: PHOTO }), (im.x1 - im.x0) / 2.5, (im.z1 - im.z0) / 2.5, im.amp); if (im.hoch) im.mat.userData.sU.oHoch.value = 1 / (im.z1 - im.z0); if (im.schatten) schattenAn(im); if (im.ovl || im.hoch) ovlUpd(); im.state = 'ready'; if (im.pr === 4 && typeof b3Dirty === 'function') b3Dirty(im); if (im.roofMat) { im.roofMat.map = im.tex; im.roofMat.color.copy(PHOTO); im.roofMat.needsUpdate = true; } dirtyRect(im.x0, im.z0, im.x1, im.z1, im.maxL); }
// Bytes eines Bilds als Textur, Zeile 0 = Süden (wie die Bodenbilder)
function datTex(el, w, h, mip) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(el, 0, 0, w, h);
  const p = g.getImageData(0, 0, w, h).data, a = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) a.set(p.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4);
  const t = new THREE.DataTexture(a, w, h); t.magFilter = THREE.LinearFilter; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = mip; t.needsUpdate = true; return t; }
// Schattenmaske eines Fokus- oder Gemeindebilds (pipeline/schatten.py): Handy 1024 px, sonst wie geliefert (Fokusbild 2048, Gemeindekachel 1024), Rot Zone, Grün/Blau Versatz;
// dazu die Karte je 6,6-m-Feld (64 × 128, Aufhellung und Helligkeit). Erst beide zusammen
function schattenAn(im) { if (im.sTex || im.sLaden) return; im.sLaden = true;
  Promise.all([loadImage(im.schatten.url), loadImage(im.schatten.karte)]).then(([el, ek]) => { const S = Math.min(coarse ? 1024 : 2048, el.width);
    im.kTex = datTex(ek, ek.width, ek.height, false); im.sTex = datTex(el, S, S, true); ovlUpd(); }).catch(() => {}).then(() => { im.sLaden = false; }); }
// Überlagerung: je 800-m-Kachel (Stufe 4, nicht Fokus) die zwei der Kamera nächsten geladenen Fokusbilder, die sie schneiden. Nach jedem Laden und Freigeben neu,
// damit kein Material auf eine freigegebene Textur zeigt. Schattenmaske erst, wenn sie geladen ist.
function ovlUpd() { const O = IMGS.filter(o => o.ovl && o.state === 'ready' && o.tex), d = o => Math.hypot(clamp(camX, o.x0, o.x1) - camX, clamp(camZ, o.z0, o.z1) - camZ) - (o.ovlM < .15 ? 100 : 0);
  for (const im of IMGS) { if (!im.hoch || !im.mat) continue; const U = im.mat.userData.sU, L = O.filter(o => o.x0 < im.x1 && o.x1 > im.x0 && o.z0 < im.z1 && o.z1 > im.z0).sort((a, b) => d(a) - d(b)).slice(0, 2);
    if (L.length === 2 && L[1].ovlM < L[0].ovlM) L.reverse();     // Platz 1 zuerst, Platz 0 darüber: das schärfere Bild gewinnt, wo beide liegen
    for (const k of [0, 1]) { const o = L[k]; if (!o) { U['fRect' + k].value.set(0, 0, 0, 0); U['fTex' + k].value = U['sTex' + k].value = U['kTex' + k].value = SCH_LEER; continue; }
      U['fTex' + k].value = o.tex; U['fRect' + k].value.set(o.x0, o.z0, 1 / (o.x1 - o.x0), 1 / (o.z1 - o.z0)); U['sTex' + k].value = o.sTex || SCH_LEER; U['kTex' + k].value = o.kTex || SCH_LEER;
      const p = L[1 - k], gl = (u, v) => Math.abs(u - v) < .5, nb = p && o.ovlM >= .15 && p.ovlM >= .15 && gl(o.x1 - o.x0, p.x1 - p.x0);   // zwei Gemeindekacheln (20 cm, kein Fokusbild) gleicher Grösse: dort harte Kante, sonst 15 m Übergang
      U['fFe' + k].value.set(nb && gl(o.x0, p.x1) && gl(o.z0, p.z0) ? .001 : 15, nb && gl(o.x1, p.x0) && gl(o.z0, p.z0) ? .001 : 15, nb && gl(o.z0, p.z1) && gl(o.x0, p.x0) ? .001 : 15, nb && gl(o.z1, p.z0) && gl(o.x0, p.x0) ? .001 : 15); } } }
/* Besonders scharfe 800-m-Kacheln (pr 4): nur rund um die Kamera geladen, weiter weg wieder freigegeben */
const HI_IN = coarse ? 380 : 900, HI_OUT = coarse ? 650 : 1400, HI_MAX = coarse ? 4 : 9;     // Handy: kleinerer Kreis, damit der Grafikspeicher reicht; höchstens HI_MAX Bilder zugleich (die nächsten)
const _hi = [];
function updHi() { _hi.length = 0; for (const im of IMGS) if (im.pr === 4) _hi.push([Math.hypot(clamp(camX, im.x0, im.x1) - camX, clamp(camZ, im.z0, im.z1) - camZ), im]); _hi.sort((a, b) => a[0] - b[0]);
  for (let r = 0; r < _hi.length; r++) { const [d, im] = _hi[r];
    if (im.state === 'none') { if (d < HI_IN && r < HI_MAX) im.state = 'want'; } else if (im.state === 'want') { if (d > HI_IN + 300 || r >= HI_MAX) im.state = 'none'; }
    else if (im.state === 'ready' && (d > HI_OUT || r >= HI_MAX + 2)) { im.state = 'none'; im.tex.dispose(); im.mat.dispose(); if (im.matT) { im.matT.dispose(); im.matT = null; } freeImg(im); im.tex = im.mat = null; if (im.ovl) { if (im.sTex) { im.sTex.dispose(); im.kTex.dispose(); } ovlUpd(); } if (im.roofMat) { im.roofMat.map = null; im.roofMat.needsUpdate = true; } if (typeof b3Dirty === 'function') b3Dirty(im); dirtyRect(im.x0, im.z0, im.x1, im.z1, 0); } } }
// Landschaft 1,56 m (fein): nur die nächsten Kacheln (Desktop 4, Handy 2) innerhalb 4 km kommen in Frage. Sonst wollen die Geländestücke
// bis weit hinaus feine Kacheln, die Grenze in evictImages wirft sie wieder hinaus, und sie werden immer wieder neu geladen.
const FEIN_N = coarse ? 2 : 4, _feinNah = new Set(), _feinD = [];
function updFein() { _feinNah.clear(); _feinD.length = 0; for (const im of IMGS) if (im.fein) { const d = Math.hypot(clamp(camX, im.x0, im.x1) - camX, clamp(camZ, im.z0, im.z1) - camZ); if (d < 4000) _feinD.push([d, im]); }
  _feinD.sort((a, b) => a[0] - b[0]); for (let k = 0; k < Math.min(FEIN_N, _feinD.length); k++) _feinNah.add(_feinD[k][1]); }
/* Luftbilder im Hintergrund vorbereiten (createImageBitmap): Dekodieren, Verkleinern und Spiegeln laufen nicht im Hauptthread, sonst ruckelt es,
   wenn unterwegs ein neues 4096-px-Bild fertig wird. Textur: gespiegelt, höchstens MAXTEX; Minikarte und Farbauszug: kleine Fassungen. */
let BM = null;
const bmTest = (async () => { try { const c = document.createElement('canvas'); c.width = 1; c.height = 2; const g = c.getContext('2d'); g.fillStyle = '#f00'; g.fillRect(0, 0, 1, 1); g.fillStyle = '#00f'; g.fillRect(0, 1, 1, 1);
  const b = await createImageBitmap(c, { imageOrientation: 'flipY', resizeWidth: 2, resizeHeight: 4, resizeQuality: 'medium' }); const d = document.createElement('canvas'); d.width = 2; d.height = 4; const h = d.getContext('2d', { willReadFrequently: true }); h.drawImage(b, 0, 0); const q = h.getImageData(0, 0, 1, 1).data;
  BM = b.width === 2 && b.height === 4 && q[2] > 200 && q[0] < 60; b.close(); } catch (e) { BM = false; } })();   // Spiegeln und Verkleinern müssen wirklich wirken (ältere Browser ignorieren die Optionen)
function bmTexture(b) { const t = new THREE.Texture(b); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; t.onUpdate = () => { b.close(); t.onUpdate = null; }; return t; }   // nach dem Hochladen freigeben
async function loadPrep(im) { await bmTest; if (!BM) return null;
  const r = await fetch(im.url, { mode: 'cors', credentials: 'omit' }); if (!r.ok) throw new Error('Bild fehlt: ' + im.url); const blob = await r.blob();
  let [tex, mini, px] = await Promise.all([createImageBitmap(blob, { imageOrientation: 'flipY' }), createImageBitmap(blob, { resizeQuality: 'medium', resizeWidth: 1024 }),   // drei Fassungen parallel; Minikarte: Höhe nach Seitenverhältnis
    im.pr <= 2 ? createImageBitmap(blob, { resizeQuality: 'medium', resizeWidth: im.pr ? 1024 : 2048, resizeHeight: im.pr ? 1024 : 2048 }) : null]);
  const W = tex.width, Hh = tex.height, big = Math.max(W, Hh);
  if (big > MAXTEX) { const k = MAXTEX / big; tex.close(); tex = await createImageBitmap(blob, { imageOrientation: 'flipY', resizeQuality: 'high', resizeWidth: Math.round(W * k), resizeHeight: Math.round(Hh * k) }); }   // Handy: grösser als die Grafik erlaubt
  return { tex, mini, px }; }
function freeImg(im) { if (im.el && im.el.close) im.el.close(); im.el = null; }
function pumpImages() {
  updHi(); updFein();
  if (imgLoading >= 2) return; let best = null, bd = 1e18;
  for (const im of IMGS) if (im.state === 'want') { const d = Math.hypot(clamp(camX, im.x0, im.x1) - camX, clamp(camZ, im.z0, im.z1) - camZ) - im.pr * 500; if (d < bd) { bd = d; best = im; } }
  if (!best) return; best.state = 'loading'; imgLoading++;
  const im = best; loadPrep(im).catch(() => null).then(P => P || loadImage(im.url).then(el => [el])).then(P => { imgLoading--; if (Array.isArray(P)) imgReady(im, P[0]); else imgReady(im, null, P); evictImages(); }, () => { imgLoading--; im.state = 'failed'; });
}
function evictImages() { for (const [pr, fe] of [[3, 0], [2, 1], [2, 0], [1, 0]]) { const lim = fe ? FEIN_N : pr === 3 ? (coarse ? 2 : 5) : pr === 2 ? (coarse ? 2 : 4) : (coarse ? 1 : 3), list = IMGS.filter(im => im.pr === pr && !!im.fein === !!fe && im.state === 'ready'); if (list.length <= lim) continue;   // Landschaft 1,56 m (fein): eigene Grenze
    list.sort((a, b) => Math.hypot(clamp(camX, a.x0, a.x1) - camX, clamp(camZ, a.z0, a.z1) - camZ) - Math.hypot(clamp(camX, b.x0, b.x1) - camX, clamp(camZ, b.z0, b.z1) - camZ));
    for (const im of list.slice(lim)) { if (Math.hypot(clamp(camX, im.x0, im.x1) - camX, clamp(camZ, im.z0, im.z1) - camZ) < 600) continue; im.state = 'none'; im.tex.dispose(); im.mat.dispose(); if (im.matT) { im.matT.dispose(); im.matT = null; } freeImg(im); im.tex = im.mat = im.px = null; if (im.roofMat) { im.roofMat.map = null; im.roofMat.needsUpdate = true; } dirtyRect(im.x0, im.z0, im.x1, im.z1, im.maxL); } } }
function pickImg(x0, z0, x1, z1, L) { let best = null, ready = null; for (const im of IMGS) { if (im.maxL < L || im.x0 > x0 || im.z0 > z0 || im.x1 < x1 || im.z1 < z1 || im.state === 'failed' || (im.pr === 4 && im.state !== 'ready') || (im.fein && !_feinNah.has(im))) continue; const fein = (a, b) => a.pr > b.pr || (a.pr === b.pr && a.x1 - a.x0 < b.x1 - b.x0);   // gleiche Stufe: das feinere (kleinere) Bild gewinnt (Fokusgebiete)
    if (!best || fein(im, best)) best = im; if (im.state === 'ready' && (!ready || fein(im, ready))) ready = im; }
  if (best && best.state === 'none') best.state = 'want'; return ready; }
function imgAt(x, z) { let r = null; for (const im of IMGS) if (im.state === 'ready' && im.x0 <= x && im.x1 >= x && im.z0 <= z && im.z1 >= z && (!r || im.pr > r.pr || (im.pr === r.pr && im.x1 - im.x0 < r.x1 - r.x0))) r = im; return r; }
function patchAt(x0, z0, x1, z1) { for (const im of IMGS) if (im.pr === 3 && im.x0 <= x0 && im.z0 <= z0 && im.x1 >= x1 && im.z1 >= z1) return im; return null; }
function roofMatOf(im) { if (!im.roofMat) { im.roofMat = dachZiegel(new THREE.MeshLambertMaterial({ map: im.tex, color: PHOTO, side: THREE.DoubleSide })); dachSonne(im); } return im.roofMat; }
// Dachflächen nah und fern. Farbe: vorwiegend die gemessene Dachfarbe des Hauses (vColor, ein Wert je Haus), dazu die weichen Unterschiede aus dem Luftbild; dessen verschmierte Einzelheiten und
// eingebrannte Schatten bleiben nur schwach. Darauf die Deckung im Massstab (dachDeck in dach.js, vColor.a: Art). Flachdächer behalten das Luftbild (Aufbauten, Begrünung), nah über 2,5 m gemittelt.
function dachZiegel(mat) { const U = mat.userData.sonne = { dsS: { value: new THREE.Vector3(0, 1, 0) }, dsA: { value: new THREE.Vector3() } }; mat.vertexColors = true; mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
  sh.vertexShader = 'attribute vec2 dq; varying vec2 dQ; varying vec3 zW; varying vec3 zN; varying vec3 dL;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nzW = (modelMatrix * vec4(transformed, 1.0)).xyz; zN = normalize(mat3(modelMatrix) * objectNormal); dL = transformed; dQ = dq / ' + DQ_S + '.0;');
  sh.fragmentShader = 'varying vec2 dQ; varying vec3 zW; varying vec3 zN; varying vec3 dL; uniform vec3 dsS, dsA; vec3 dkN = vec3(0.0); float glD = 0.0;\n' + DACH_GLSL + `
  vec3 dachOhneSonne(vec3 p, vec3 n) { if (dsA.x <= 0.0) return p;   // Beleuchtung der Aufnahme herausrechnen (ort/dachsonne.json): geteilt durch E(n), mal E einer ebenen Fläche
    vec3 f = min((dsA + dsS.y) / (dsA * .5 * (1.0 + n.y) + max(dot(n, dsS), 0.0)), vec3(3.2)), c = p * f; float h0 = dot(p, vec3(.3, .6, .1)), h1 = dot(c, vec3(.3, .6, .1)), hg = max(h0, .3); return h1 > hg ? c * ((hg + (h1 - hg) * .25) / h1) : c; }   // schon helle Stellen auf Schattenseiten (Bild am First leicht verschoben) nicht weiter aufhellen
  ` + sh.fragmentShader.replace('#include <color_fragment>', '').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + mat3(viewMatrix) * dkN * faceDirection);').replace('#include <map_fragment>', `#include <map_fragment>
  { vec3 n = normalize(zN); if (n.y < 0.0) n = -n; float ny = n.y, ent = length(vViewPosition), nah = 1.0 - smoothstep(30.0, 120.0, ent), art = floor(vColor.a * 255.0 / 40.0 + .1); vec3 hc = vColor.rgb; const vec3 LU = vec3(.3, .6, .1);
    #ifdef USE_MAP
    diffuseColor.rgb = dachOhneSonne(diffuseColor.rgb, n);
    float px = max(1e-4, length(vec2(dFdx(dL.x), dFdy(dL.x)))) / max(length(vec2(dFdx(vMapUv.x), dFdy(vMapUv.x))) * float(textureSize(map, 0).x), 1e-6);   // Bildpunkt des Luftbilds in Metern
    if (ny < .985) { vec3 gl = dachOhneSonne(textureLod(map, vMapUv, clamp(log2(2.6 / px), 0.0, 8.0)).rgb * diffuse, n); float lp = max(dot(diffuseColor.rgb, LU), 1e-3), lg = max(dot(gl, LU), 1e-3), lh = max(dot(hc, LU), 1e-3), fern = max(smoothstep(150.0, 900.0, ent), .7 * (1.0 - smoothstep(.10, .17, px)));   // 10-cm-Bilder der Fokusorte sind scharf: dort mehr Bild
      vec3 cw = gl / lg, chH = hc / lh; cw.g = min(cw.g, max(cw.r, chH.g)); if (cw.r > cw.g) cw.b = min(cw.b, max(cw.g - .35 * (cw.r - cw.g), .3)); else cw.g = max(cw.g, .5 * (cw.r + cw.b)); cw /= max(dot(cw, LU), 1e-3);   // Farbton über rund 3 m gemittelt, ohne Lila und ohne Grün der Gärten; Schatten (bläulich) zählen wenig
      vec3 ch = mix(chH, cw, .75 * smoothstep(.22, .6, lg / lh) * (1.0 - .7 * smoothstep(.0, .25, cw.b - cw.r))); float L = lh * pow(clamp(lg / lh, .35, 2.4), .38) * pow(clamp(lp / lg, .5, 1.7), mix(.22, .8, fern));
      diffuseColor.rgb = mix(ch * L, diffuseColor.rgb, .06 + .44 * fern); }
    else if (ent < 500.0) { float fl = 1.0 - smoothstep(120.0, 500.0, ent); vec3 gl = textureLod(map, vMapUv, clamp(log2(2.5 / px), 0.0, 6.0)).rgb * diffuse; float l0 = max(dot(diffuseColor.rgb, LU), 1e-3), l1 = max(dot(gl, LU), 1e-3), lh = max(dot(hc, LU), 1e-3), sch = 1.0 - smoothstep(.25, .7, l1 / lh);   // sch: eingebrannter Schatten, dort Farbton des Hauses
      vec3 ch = gl / l1; ch.g = max(ch.g, .5 * (ch.r + ch.b) - .01); ch = mix(ch, hc / lh, .35 + .55 * sch); diffuseColor.rgb = mix(diffuseColor.rgb, ch * lh * pow(clamp(l1 / lh, .2, 3.0), .55) * mix(1.0, clamp(l0 / l1, .7, 1.4), .5), .9 * fl); }   // Flachdach: Flecken des unscharfen Luftbilds über 2,5 m gemittelt, Helligkeit zum Mittel des Hauses gezogen
    #else
    diffuseColor.rgb = hc;
    #endif
    if (art > 5.5) { vec2 g; diffuseColor.rgb *= dachDeck(dQ, art, g); glD = 1.0; if (ny > .97) { vec3 Px = dFdx(zW), Py = dFdy(zW); vec2 qa = dFdx(dQ), qb = dFdy(dQ); float de = qa.x * qb.y - qa.y * qb.x; if (abs(de) > 1e-9) { vec3 T = normalize((Px * qb.y - Py * qa.y) / de);   // flach modelliertes Treibhaus: Schiffe von 3,2 m mit je zwei Glasflächen (Venlo-Bauart, genähert)
        float s = fract(dQ.x / 3.2), w = length(vec2(dFdx(dQ.x), dFdy(dQ.x))), k = 1.0 - smoothstep(.5, 1.6, w); dkN = T * (s < .5 ? -.40 : .40) * k; diffuseColor.rgb *= 1.0 + k * (.5 * (1.0 - smoothstep(.02, .05, abs(s - .5))) - .45 * (1.0 - smoothstep(.015, .045, min(s, 1.0 - s)))); } } }
    else if (ny >= .985) { if (nah > 0.0) diffuseColor.rgb = dachBelag(diffuseColor.rgb, dL.xz, .5 * nah); }   // Flachdach: feine Körnung über dem unscharfen Luftbild
    else if (ny > .2 && ent < 420.0) { vec2 g; diffuseColor.rgb *= dachDeck(dQ, art, g) * mix(1.0, dachAlt(dQ, art), 1.0 - smoothstep(200.0, 420.0, ent));
      vec2 hd = normalize(n.xz + 1e-5); dkN = -g.x * vec3(-hd.y, 0.0, hd.x) - g.y * vec3(-hd.x * ny, sqrt(max(1.0 - ny * ny, 0.0)), -hd.y * ny); dkN *= .55; }
    if (ny > .2 && dot(n, cameraPosition - zW) < 0.0) { diffuseColor.rgb = art > 5.5 ? diffuseColor.rgb * vec3(3.2, 2.5, 5.0) : dachUnten(n, dL, nah); dkN = vec3(0.0); glD = 0.0; } }`); glasHimmel(sh, 'glD'); };
  mat.customProgramCacheKey = () => 'dachZiegel7'; return mat; }

/* ============================================================ Gelaende als Viererbaum: 25 m nah, bis 6.4 km in der Ferne */
const TS = [800, 3200, 12800, 51200, 204800], TN = 32, SPLIT = [0, coarse ? .5 : .8, .75, .6, 1.25], SKIRT = [10, 45, 160, 500, 1200];
const tnodes = new Map(); let tFrame = 0, tBudget = 0;
const waterTime = { value: 0 };
/* Spiegelung von Ufer, Hügeln und Bergen im See (genähert): Tabelle ab Kamera, 64 Richtungen × 32 Abstandsstufen (4 m bis 20 km, logarithmisch).
   Je Richtung und Startpunkt P im Abstand d0: steilster Winkel (tan), unter dem das Gelände hinter P über den Wasserspiegel ragt (Erdkrümmung mit Refraktion k = 0,13),
   Abstand dieses Punkts von P, Wasserspiegel (erstes Wasser in dieser Richtung); in einer zweiten Tabelle die Farbe des sichtbaren Hangs aus dem feinsten geladenen Luftbild
   (Wald dunkel, Wiesen hell, Fels grau) und seine Beleuchtung (Lambert mit 35 % Himmelslicht, bezogen auf ebenes Land), je gemittelt über bis zu fünf Punkte der oberen (Zeilen 0 bis 31)
   und der unteren Hälfte (32 bis 63): so färbt ein einzelner Felsschatten am Grat nicht das ganze Spiegelbild. Land trägt 6 m Bewuchs und Häuser (genähert).
   Neu nach 40 m Weg oder 10 s, höchstens alle 0,4 s. Der Shader spiegelt dort, wo der Spiegelstrahl unter diesem Winkel bleibt, Gelände statt Himmel;
   Licht aus Sonnenfarbe und Horizontfarbe (Anteile genähert, so hell wie das Land daneben), Dunst wie der Nebel der Szene. */
const SPG = { NA: 64, ND: 32, x: 1e9, y: 1e9, z: 1e9, t: -1e9, cam: { value: new THREE.Vector3(0, -1e5, 0) }, land: { value: new THREE.Color() }, lc: new THREE.Color().setRGB(.2, .25, .12) };
SPG.data = new Uint16Array(SPG.NA * SPG.ND * 4); SPG.tex = new THREE.DataTexture(SPG.data, SPG.NA, SPG.ND, THREE.RGBAFormat, THREE.HalfFloatType);
SPG.tex.magFilter = SPG.tex.minFilter = THREE.LinearFilter; SPG.tex.wrapS = THREE.RepeatWrapping; SPG.u = { value: SPG.tex };
SPG.cd = new Uint8Array(SPG.NA * SPG.ND * 8); SPG.ct = new THREE.DataTexture(SPG.cd, SPG.NA, SPG.ND * 2); SPG.ct.magFilter = SPG.ct.minFilter = THREE.LinearFilter; SPG.ct.wrapS = THREE.RepeatWrapping; SPG.cu = { value: SPG.ct };
function spFarbe(L, x, z, o) {     // Luftbildfarbe (sRGB-Bytes, 3 × 3 Bildpunkte gemittelt) aus dem ersten Bild der Liste, das (x, z) enthält; sonst Wiesengrün (genähert)
  for (const im of L) { if (x < im.x0 || x >= im.x1 || z < im.z0 || z >= im.z1) continue; const pw = im.pw, u = clamp((x - im.x0) / (im.x1 - im.x0) * pw | 0, 1, pw - 2), v = clamp((z - im.z0) / (im.z1 - im.z0) * pw | 0, 1, pw - 2); let r = 0, g = 0, b = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = ((v + j) * pw + u + i) * 4; r += im.px[q]; g += im.px[q + 1]; b += im.px[q + 2]; } SPG.mc[o] = r / 9; SPG.mc[o + 1] = g / 9; SPG.mc[o + 2] = b / 9; return; }
  SPG.mc[o] = 95; SPG.mc[o + 1] = 115; SPG.mc[o + 2] = 75; }
SPG.D = []; for (let d = 4; d < 25000; d *= 1.04) SPG.D.push(d); SPG.Hr = new Float32Array(SPG.D.length); SPG.mc = new Float32Array(SPG.D.length * 4 + 4); SPG.md = new Uint8Array(SPG.D.length); SPG.vi = new Uint16Array(SPG.D.length); SPG.vq = new Float32Array(SPG.D.length);
/* Wasserfarbe aus dem Luftbild: jeder See und Fluss in der Farbe, die das Luftbild dort zeigt (Sempachersee grün, Thunersee blau, Brienzersee türkis, Zürichsee
   fast schwarz), statt einem Türkis für alle. Karte 128 × 128 Felder zu 64 m (8,2 km) um die Kamera: je Feld bis 9 Punkte auf dem Wasser, Farbe des feinsten
   geladenen Luftbilds dort (Median je Kanal, gegen Boote und Glanzstellen), über Wasserfelder 3 × 3 geglättet. Landfelder am Ufer erhalten die Farbe der
   Wasser-Nachbarn, alle übrigen und alles ausserhalb der Karte das Mittel der Wasserfelder. Neu nach 512 m Weg, wenn ein Luftbild oder eine Region fertig wird,
   sonst alle 15 s. Der Shader nimmt die Farbe wie das Gelände das Luftbild (× PHOTO): senkrecht von oben sehen See und Luftbild gleich aus. */
const SEEF = { N: 128, Z: 64, x0: -1e9, z0: -1e9, t: -1e9, nb: -1, px: new Uint8Array(128 * 128 * 4), c: new Float32Array(128 * 128 * 3), d: new Float32Array(128 * 128 * 3), w: new Uint8Array(128 * 128), w2: new Uint8Array(128 * 128) };
SEEF.tex = new THREE.DataTexture(SEEF.px, 128, 128); SEEF.tex.magFilter = SEEF.tex.minFilter = THREE.LinearFilter; SEEF.tex.needsUpdate = true;
SEEF.u = { value: SEEF.tex }; SEEF.rect = { value: new THREE.Vector3(-1e9, -1e9, 1 / 8192) }; SEEF.mit = { value: new THREE.Vector3(28 / 255, 76 / 255, 87 / 255) };
function seeFarbUpd(px, pz, now) {
  const N = SEEF.N, Z = SEEF.Z, S = N * Z, cx = Math.round(px / 256) * 256 - S / 2, cz = Math.round(pz / 256) * 256 - S / 2;
  let nb = 0; for (const im of IMGS) if (im.px && im.state === 'ready') nb++; for (const R of regions.values()) if (R.wm) nb += 1000;
  if (!(Math.abs(cx - SEEF.x0) >= 512 || Math.abs(cz - SEEF.z0) >= 512 || nb !== SEEF.nb || now - SEEF.t > 15)) return;
  SEEF.x0 = cx; SEEF.z0 = cz; SEEF.nb = nb; SEEF.t = now;
  const IL = IMGS.filter(im => im.px && im.state === 'ready').sort((a, b) => b.pr - a.pr || (a.x1 - a.x0) - (b.x1 - b.x0)), C = SEEF.c, D = SEEF.d, W = SEEF.w, W2 = SEEF.w2, Q = [[], [], []], med = A => { A.sort((a, b) => a - b); const m = A.length >> 1; return A.length & 1 ? A[m] : (A[m - 1] + A[m]) / 2; };
  for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) { Q[0].length = Q[1].length = Q[2].length = 0;
    for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) { const x = cx + (k + (a + .5) / 3) * Z, z = cz + (j + (b + .5) / 3) * Z; if (waterLevel(x, z) < -1e8) continue;
      for (const im of IL) { if (x < im.x0 || x >= im.x1 || z < im.z0 || z >= im.z1) continue; const pw = im.pw, q = (((z - im.z0) / (im.z1 - im.z0) * pw | 0) * pw + ((x - im.x0) / (im.x1 - im.x0) * pw | 0)) * 4; for (let c = 0; c < 3; c++) Q[c].push(im.px[q + c]); break; } }
    const i = j * N + k; W[i] = Q[0].length ? 1 : 0; if (W[i]) for (let c = 0; c < 3; c++) C[i * 3 + c] = med(Q[c]); }
  let sr = 0, sg = 0, sb = 0, sn = 0;
  for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) { const i = j * N + k; W2[i] = W[i]; if (!W[i]) continue; let r = 0, g = 0, b = 0, n = 0;   // 3 × 3 glätten, nur über Wasser
    for (let v = Math.max(0, j - 1); v <= Math.min(N - 1, j + 1); v++) for (let u = Math.max(0, k - 1); u <= Math.min(N - 1, k + 1); u++) { const e = v * N + u; if (!W[e]) continue; r += C[e * 3]; g += C[e * 3 + 1]; b += C[e * 3 + 2]; n++; }
    D[i * 3] = r / n; D[i * 3 + 1] = g / n; D[i * 3 + 2] = b / n; sr += D[i * 3]; sg += D[i * 3 + 1]; sb += D[i * 3 + 2]; sn++; }
  if (sn) SEEF.mit.value.set(sr / sn / 255, sg / sn / 255, sb / sn / 255);
  for (let pass = 0; pass < 2; pass++) { for (let i = 0; i < N * N; i++) W[i] = W2[i];   // Ufer: zwei Ringe Landfelder mit der Farbe der Wasser-Nachbarn
    for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) { const i = j * N + k; if (W[i]) continue; let r = 0, g = 0, b = 0, n = 0;
      for (let v = Math.max(0, j - 1); v <= Math.min(N - 1, j + 1); v++) for (let u = Math.max(0, k - 1); u <= Math.min(N - 1, k + 1); u++) { const e = v * N + u; if (!W[e]) continue; r += D[e * 3]; g += D[e * 3 + 1]; b += D[e * 3 + 2]; n++; }
      if (n) { D[i * 3] = r / n; D[i * 3 + 1] = g / n; D[i * 3 + 2] = b / n; W2[i] = 1; } } }
  const M = SEEF.mit.value, P = SEEF.px; for (let i = 0; i < N * N; i++) { const o = i * 4; if (W2[i]) { P[o] = D[i * 3]; P[o + 1] = D[i * 3 + 1]; P[o + 2] = D[i * 3 + 2]; } else { P[o] = M.x * 255; P[o + 1] = M.y * 255; P[o + 2] = M.z * 255; } P[o + 3] = 255; }
  SEEF.tex.needsUpdate = true; SEEF.rect.value.set(cx, cz, 1 / S); }
function spiegelUpd(x, y, z, now) {
  SPG.land.value.copy(skyU.sunCol.value).multiplyScalar(.5).add(SPG.lc.copy(skyU.hor.value).multiplyScalar(.35));
  if ((Math.hypot(x - SPG.x, z - SPG.z) < 40 && Math.abs(y - SPG.y) < 8 && now - SPG.t < 10) || now - SPG.t < .4) return;
  SPG.x = x; SPG.y = y; SPG.z = z; SPG.t = now; SPG.cam.value.set(x, y, z);
  const NA = SPG.NA, ND = SPG.ND, D = SPG.D, Hr = SPG.Hr, nD = D.length, hf = THREE.DataUtils.toHalfFloat, w0 = wasserSicht(x, z), yd = w0 > -1e8 ? w0 : H(x, z), sd = skyU.sunDir.value, l0 = .35 + .65 * Math.max(sd.y, .05), IL = IMGS.filter(im => im.px && im.state === 'ready').sort((a, b) => b.pr - a.pr || (a.x1 - a.x0) - (b.x1 - b.x0));
  for (let a = 0; a < NA; a++) { const an = ((a + .5) / NA - .5) * TAU, cx = Math.cos(an), cz = Math.sin(an); let yw = -1e9;
    for (let i = 0; i < nD; i++) { const px = x + cx * D[i], pz = z + cz * D[i]; Hr[i] = H(px, pz); if (yw < -1e8 && waterLevel(px, pz) > -1e8) yw = wasserSicht(px, pz); }
    if (yw < -1e8) yw = yd;
    for (let i = 0; i < nD; i++) { const r = Hr[i] - yw; Hr[i] = r > .5 ? r + 6 * Math.min(1, (r - .5) / 2) : r; }
    SPG.md.fill(0); const V = SPG.vi, Vq = SPG.vq, F = i => { if (SPG.md[i]) return; SPG.md[i] = 1; const qx = x + cx * D[i], qz = z + cz * D[i], e = Math.max(10, D[i] * .01), nx = (H(qx - e, qz) - H(qx + e, qz)) / (2 * e), nz = (H(qx, qz - e) - H(qx, qz + e)) / (2 * e), nl = Math.hypot(nx, 1, nz);
      SPG.mc[i * 4 + 3] = (.35 + .65 * Math.max(0, (nx * sd.x + sd.y + nz * sd.z) / nl)) / l0; spFarbe(IL, qx, qz, i * 4); };
    const mittel = (a0, a1, o) => { let r = 0, g = 0, b = 0, l = 0; const n = Math.min(5, a1 - a0); for (let q = 0; q < n; q++) { const i = V[a0 + ((q + .5) * (a1 - a0) / n | 0)]; F(i); r += SPG.mc[i * 4]; g += SPG.mc[i * 4 + 1]; b += SPG.mc[i * 4 + 2]; l += SPG.mc[i * 4 + 3]; }
      SPG.cd[o] = r / n; SPG.cd[o + 1] = g / n; SPG.cd[o + 2] = b / n; SPG.cd[o + 3] = clamp(l / n, .1, 2) * 127; };
    for (let k = 0, i0 = 0; k < ND; k++) { const d0 = 4 * Math.pow(5000, k / (ND - 1)); let g = -1, gs = 25000, nV = 0; while (i0 < nD && D[i0] <= d0) i0++;
      for (let i = i0; i < nD; i++) { const s = D[i] - d0, q = (Hr[i] - s * s * 6.83e-8) / (s + 10); if (q > g) { g = q; gs = s; if (q > 0) { V[nV] = i; Vq[nV++] = q; } } }          // sichtbare Punkte des Hangs: jeder überragt alle näheren
      const o = (k * NA + a) * 4, u = o + NA * ND * 4; if (nV) { let m = 0; while (m < nV - 1 && Vq[m] < g * .5) m++; mittel(m, nV, o); if (m) mittel(0, m, u); else for (let q = 0; q < 4; q++) SPG.cd[u + q] = SPG.cd[o + q]; }
      else for (const q of [o, u]) { SPG.cd[q] = 95; SPG.cd[q + 1] = 115; SPG.cd[q + 2] = 75; SPG.cd[q + 3] = 127; }
      SPG.data[o] = hf(g); SPG.data[o + 1] = hf(gs / 1000); SPG.data[o + 2] = hf(yw - y); SPG.data[o + 3] = hf(1); } }
  SPG.tex.needsUpdate = SPG.ct.needsUpdate = true; }
/* Kräuselung des Wassers bei leichtem Wind (genähert): Rot und Grün Steigung nach Osten und Süden, Summe von 72 Wellen mit 4 bis 46 Wellen je Kachel, Richtung um den Wind gestreut (±45°),
   Steigung je Welle fast unabhängig von ihrer Länge (kurze Wellen sind flacher, aber steiler gestaffelt). Nahtlos, weil jede Welle ganzzahlig oft in die Kachel passt; in der Ferne mittelt die
   Mip-Stufe die Neigung weg, dafür wird das Spiegelbild unschärfer. Der Shader legt sie in zwei Grössen übereinander (8 m und 2,5 m je Kachel: Wellen von 2 m bis 5 cm). */
let _wellenTex = null;
function wellenTex() { if (_wellenTex) return _wellenTex; const N = coarse ? 256 : 512, r = rng32(7331), T = new Float32Array(N).map((_, i) => Math.cos(i / N * TAU)), X = new Float32Array(N * N), Y = new Float32Array(N * N);
  for (let w = 0; w < 72; w++) { const k = 4 * Math.pow(11.5, (w + r()) / 72), g = (r() + r() + r() - 1.5) * 1.05 + .65 + (w % 9 ? 0 : Math.PI), kx = Math.round(k * Math.cos(g)), ky = Math.round(k * Math.sin(g)), l = Math.hypot(kx, ky); if (l < 3) continue; const a = Math.pow(l, -.25), ax = kx / l * a, ay = ky / l * a, ph = r() * N | 0;
    for (let y = 0, i = 0; y < N; y++) { let p = ky * y + ph; for (let x = 0; x < N; x++, i++, p += kx) { const c = T[((p % N) + N) % N]; X[i] += ax * c; Y[i] += ay * c; } } }
  let q = 0; for (let i = 0; i < N * N; i++) q += X[i] * X[i] + Y[i] * Y[i]; q = 127.5 / (4 * Math.sqrt(q / N / N)); const D = new Uint8Array(N * N * 4), c = v => clamp(v * q + 127.5, 0, 255); for (let i = 0; i < N * N; i++) { D[i * 4] = c(X[i]); D[i * 4 + 1] = c(Y[i]); D[i * 4 + 2] = 128; D[i * 4 + 3] = 255; }   // 1 Einheit = 4 mal die mittlere Steigung
  const t = _wellenTex = new THREE.DataTexture(D, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = coarse ? 2 : 8; t.needsUpdate = true; return t; }
function lakeMaterial() {
  const mat = new THREE.MeshPhongMaterial({
    color: 0x1c4c57, specular: 0xd8e4e4, shininess: 120, transparent: true, opacity: 0.93
  });
  mat.onBeforeCompile = shader => {
    shader.uniforms.rippleTime = waterTime; shader.uniforms.krTex = { value: wellenTex() }; shader.uniforms.skyRefl = { value: skyU.hor.value }; shader.uniforms.skyTop = { value: skyU.top.value };
    shader.uniforms.spTex = SPG.u; shader.uniforms.spCol = SPG.cu; shader.uniforms.spCam = SPG.cam; shader.uniforms.spLand = SPG.land; shader.uniforms.wfTex = SEEF.u; shader.uniforms.wfRect = SEEF.rect; shader.uniforms.wfMit = SEEF.mit;
    shader.vertexShader = 'varying vec3 waterW; varying vec2 waterL;\n' + shader.vertexShader.replace(
      '#include <project_vertex>', '#include <project_vertex>\nwaterW = (modelMatrix * vec4(transformed, 1.0)).xyz; waterL = transformed.xz;'   // waterL: Lage in der Region, genau genug für Wellen von 5 cm
    );
    shader.fragmentShader = `uniform sampler2D krTex; varying vec2 waterL; uniform float rippleTime; uniform vec3 skyRefl, skyTop, spCam, spLand, wfRect, wfMit; uniform sampler2D spTex, spCol, wfTex; varying vec3 waterW;
float spH(vec2 q) { vec3 p3 = fract(vec3(q.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float spN(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(spH(i), spH(i + vec2(1, 0)), f.x), mix(spH(i + vec2(0, 1)), spH(i + 1.), f.x), f.y); }
// Wellenzug k: Steigung, ausgeblendet, sobald ein Bildpunkt mehr als rund ein Viertel der Wellenlänge deckt (sonst Streifen und Flimmern)
#define SPW(k, a, ph) ((k) * (a) * cos(dot(p, k) + (ph)) * (1.0 - smoothstep(.5, 1.5, fw * length(k))))
` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      // Farbe des Wasserkörpers aus dem Luftbild (SEEF), wie das Gelände × PHOTO; ausserhalb der Karte das Mittel ihrer Wasserfelder
      { vec2 wu = (waterW.xz - wfRect.xy) * wfRect.z; float we = smoothstep(0.0, .06, min(min(wu.x, wu.y), min(1.0 - wu.x, 1.0 - wu.y)));
        vec3 wc = mix(wfMit, texture2D(wfTex, clamp(wu, 0.0, 1.0)).rgb, we); diffuseColor.rgb = mix(wc / 12.92, pow((wc + .055) / 1.055, vec3(2.4)), step(.04045, wc)) * ${PHOTO.r.toFixed(3)}; }`).replace(
      '#include <opaque_fragment>', `// Spiegelung des Himmels: flach betrachtet hell wie der Horizont, steil von oben dunkel und durchsichtig
      float fres = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 5.0);
      vec3 refl = mix(skyTop, skyRefl, .5 + .5 * fres);
      // Ufer und Berge: Spiegelstrahl ab diesem Punkt gegen die Horizonttabelle ab Kamera
      vec3 sV = normalize(waterW - cameraPosition), sR = reflect(sV, normalize(vec3(wN.x * .5, wN.y, wN.z * .5)));   // halbe Neigung: Spiegelbild nur leicht zerrissen
      float tr = max(sR.y, 0.0) / max(length(sR.xz), 1e-3), dP = length(waterW.xz - spCam.xz);
      vec2 su = vec2(atan(sR.z, sR.x) / 6.2831853 + .5, (log(max(dP, 4.0) / 4.0) / log(5000.0) * 31.0 + .5) / 32.0);
      vec4 sp = texture2D(spTex, su);
      float sD = max(sp.g * 1000.0, 30.0), th = sp.r + clamp((sp.b + spCam.y - waterW.y) / sD, -.2, .2);
      float mk = smoothstep(-spBl, spBl, th - tr) * step(-1e4, spCam.y);
      vec4 sc = mix(texture2D(spCol, vec2(su.x, su.y * .5 + .5)), texture2D(spCol, vec2(su.x, su.y * .5)), smoothstep(.2, .8, tr / max(th, 1e-3)));   // unten Ufer, oben Grat
      float hz = 1.0 - exp(-(sD + dP) * ${(FOGD * DUNST[1]).toFixed(8)});
      refl = mix(refl, mix(pow(sc.rgb, vec3(2.2)) * (sc.a * 2.0) * spLand, skyRefl, hz), mk);
      outgoingLight = mix(outgoingLight, refl * .72, clamp(.08 + .72 * fres, 0.0, .85));
      diffuseColor.a = mix(diffuseColor.a, 1.0, fres);
      #include <opaque_fragment>`).replace(
      '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      float t = rippleTime;
      // sechs unregelmaessig gerichtete Wellenzuege; Windboeen: grossflaechig ruhigere und staerker gekraeuselte Stellen, die langsam ziehen
      vec2 p = waterW.xz; float fw = max(length(fwidth(p)), 1e-3), gust = .45 + .8 * spN(p * .007 + vec2(t * .013, t * .007));
      vec2 slope = SPW(vec2(.42,.21), 1., t * 1.4) + SPW(vec2(.16,-.34), 1., -t * 1.1) + SPW(vec2(-.71,.53), .55, t * 1.9 + sin(p.y * .05))
                 + SPW(vec2(1.13,.87), .3, -t * 2.3 + sin(p.x * .07)) + SPW(vec2(2.3,-1.4), .16, t * 3.1 + sin(p.y * .11)) + SPW(vec2(-1.9,-2.9), .12, -t * 3.6 + sin(p.x * .13));
      // lange Wellen schwach, darüber die Kräuselung in zwei Grössen, die mit dem Wind zieht; ruhigere Flecken von einigen Metern
      float fleck = .55 + .75 * spN(p * .11 + vec2(-t * .05, t * .03)); vec2 kr = (texture2D(krTex, waterL / 8.0 + fract(vec2(t * .021, t * .016))).rg - .5) * .30;
      if (fw < .12) kr += (texture2D(krTex, vec2(waterL.y, -waterL.x) / 2.5 + fract(vec2(-t * .05, t * .037))).gr * vec2(-1.0, 1.0) + vec2(.5, -.5)) * .22 * (1.0 - smoothstep(.03, .12, fw));
      vec2 nei = slope * .055 * gust + kr * gust * fleck; vec3 wN = normalize(vec3(nei.x, 1.0, nei.y));
      normal = normalize(mat3(viewMatrix) * wN);
      // nicht mehr aufgeloeste Wellen verwischen das Spiegelbild (unscharf, in Boeen staerker)
      float spBl = .015 + gust * (.022 * smoothstep(.02, .5, fw) + .022 * smoothstep(.3, 4.0, fw));`
    );
  };
  return mat;
}
const natWaterMat = lakeMaterial();
const tIndex = (() => { const V = TN + 1, idx = []; for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) { const a = j * V + i, b = a + 1, c = a + V, d = c + 1; idx.push(a, c, b, b, c, d); }
  const S0 = V * V, ring = []; for (let i = 0; i < V; i++) ring.push(i); for (let j = 1; j < V; j++) ring.push(j * V + TN); for (let i = TN - 1; i >= 0; i--) ring.push(TN * V + i); for (let j = TN - 1; j >= 1; j--) ring.push(j * V);
  for (let k = 0; k < ring.length; k++) { const a = ring[k], b = ring[(k + 1) % ring.length], c = S0 + k, d = S0 + (k + 1) % ring.length; idx.push(a, b, c, b, d, c); }
  return { idx: new Uint16Array(idx), ring }; })();
function tnode(l, i, j) { const k = l + ':' + i + ':' + j; let n = tnodes.get(k); if (!n) tnodes.set(k, n = { l, i, j, k, mesh: null, dirty: false, seen: 0, show: false }); return n; }
function dirtyRect(x0, z0, x1, z1, maxL) { for (const n of tnodes.values()) { if (n.l > maxL || !n.mesh) continue; const S = TS[n.l]; if (n.i * S < x1 && (n.i + 1) * S > x0 && n.j * S < z1 && (n.j + 1) * S > z0) n.dirty = true; } }
function freeNode(n) { if (!n.mesh) return; (n.l ? bgScene : scene).remove(n.mesh); n.mesh.geometry.dispose(); if (n.water) { n.water.geometry.dispose(); } for (const t of n.trees || []) t.dispose(); n.mesh = n.water = n.trees = null; }
function buildNode(n) {
  freeNode(n); n.dirty = false;
  const S = TS[n.l], c = S / TN, st = c / LATT, x0 = n.i * S, z0 = n.j * S, li = x0 / LATT, lj = z0 / LATT, M = TN + 3, V = TN + 1, hh = new Float32Array(M * M);
  for (let b = 0; b < M; b++) for (let a = 0; a < M; a++) hh[b * M + a] = hv(li + (a - 1) * st, lj + (b - 1) * st);
  const im = pickImg(x0, z0, x0 + S, z0 + S, n.l) || IMGS[0], iw = im.x1 - im.x0, ih = im.z1 - im.z0, ring = tIndex.ring, nv = V * V + ring.length;
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) { const k = j * V + i, o = (j + 1) * M + i + 1, h = hh[o]; pos[k * 3] = i * c; pos[k * 3 + 1] = h; pos[k * 3 + 2] = j * c;
    let nx = (hh[o - 1] - hh[o + 1]) / (2 * c), nz = (hh[o - M] - hh[o + M]) / (2 * c); const l = Math.hypot(nx, 1, nz); nor[k * 3] = nx / l; nor[k * 3 + 1] = 1 / l; nor[k * 3 + 2] = nz / l;
    uv[k * 2] = (x0 + i * c - im.x0) / iw; uv[k * 2 + 1] = 1 - (z0 + j * c - im.z0) / ih; }
  for (let q = 0; q < ring.length; q++) { const s = ring[q], k = V * V + q; pos[k * 3] = pos[s * 3]; pos[k * 3 + 1] = pos[s * 3 + 1] - SKIRT[n.l]; pos[k * 3 + 2] = pos[s * 3 + 2]; nor[k * 3] = nor[s * 3]; nor[k * 3 + 1] = nor[s * 3 + 1]; nor[k * 3 + 2] = nor[s * 3 + 2]; uv[k * 2] = uv[s * 2]; uv[k * 2 + 1] = uv[s * 2 + 1]; }
  const fein = n.l === 0 && feinN ? feinKachel(x0, z0, S, { nah: n.nah = Math.hypot(clamp(camX, x0, x0 + S) - camX, clamp(camZ, z0, z0 + S) - camZ) < 170, pos, nor, uv, u0: im.x0, v0: im.z0, iw, ih, V, c }) : null;   // feine Felder an Tunnelportalen (src/portale.js)
  n.fein = !!fein; const g = fein || geo({ position: pos, normal: nor, uv }); if (!fein) g.setIndex(new THREE.BufferAttribute(n.l ? tIndex.idx : tIndex.idx.slice(), 1));   // Ebene 0: eigene Reihenfolge der Dreiecke (trpBoden in src/treppen.js)
  const m = new THREE.Mesh(g, im.mat); m.position.set(x0, 0, z0); m.receiveShadow = n.l === 0; m.matrixAutoUpdate = false; m.updateMatrix(); n.mesh = m; n.img = im; (n.l ? bgScene : scene).add(m);
  // Seen ausserhalb der Detailgebiete (dort kommt das Wasser aus den Kartendaten)
  const wp = [];
  for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) { const xa = x0 + i * c, za = z0 + j * c; if (n.l === 0 && regAt(xa + c / 2, za + c / 2)) continue; let lv = -1e9, any = false; for (let q = 0; q < 4; q++) { const x = xa + (q & 1) * c, z = za + (q >> 1) * c, sd = natSD(x, z); if (sd < c * .7) any = true; if (sd < 0) lv = Math.max(lv, natH(x, z)); }
    if (!any || lv < -1e8) continue; const y = lv + .06, X = i * c, Z = j * c; wp.push(X, y, Z, X, y, Z + c, X + c, y, Z, X + c, y, Z, X, y, Z + c, X + c, y, Z + c); }
  // Waelder ausserhalb der Detailgebiete: dort, wo das Luftbild dunkelgruen ist
  if (n.l === 0 && im.px && !regAt(x0 + S / 2, z0 + S / 2)) { const r = rng32(n.i * 7349 + n.j * 9151 | 0), fa = [], fb = [], pw = im.pw; for (let k = 0; k < (coarse ? 60 : 150); k++) { const x = r() * S, z = r() * S, pi = (clamp((z0 + z - im.z0) / ih * pw | 0, 0, pw - 1) * pw + clamp((x0 + x - im.x0) / iw * pw | 0, 0, pw - 1)) * 4, R = im.px[pi], Gc = im.px[pi + 1], B = im.px[pi + 2]; if (!(Gc > R * 1.03 && Gc > B * 1.12 && R + Gc + B < 230)) continue; const gx = x0 + x, gz = z0 + z; if (natSD(gx, gz) < 30 || nearRoad(gx, gz, 7, 9, false)) continue; const y = H(gx, gz), s = .9 + r() * .9; (y > 1100 || r() < .5 ? fa : fb).push(TM(x, y - .3, z, s, s * (.9 + r() * .4), s, 0, r() * TAU, 0)); }
    n.trees = []; for (const [gm, list] of [[zFirGeo, fa], [zLeafGeo, fb]]) { if (!list.length) continue; const t = new THREE.InstancedMesh(gm, treeMat, list.length); list.forEach((mm, q) => { t.setMatrixAt(q, mm); t.setColorAt(q, (gm === zFirGeo ? firTint : treeTint)[q & 3]); }); t.castShadow = true; t.frustumCulled = false; m.add(t); n.trees.push(bnExtra(t, gm === zFirGeo)); } }
  if (wp.length) { const wg = geo({ position: wp }), nn = new Float32Array(wp.length); for (let q = 1; q < nn.length; q += 3) nn[q] = 1; wg.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); n.water = new THREE.Mesh(wg, natWaterMat); m.add(n.water); }
}
function tVisit(l, i, j) {
  const n = tnode(l, i, j), S = TS[l]; n.seen = tFrame;
  const d = Math.hypot(clamp(camX, i * S, i * S + S) - camX, clamp(camZ, j * S, j * S + S) - camZ);
  if (l > 0 && d < S * SPLIT[l]) { let ok = true; const cs = []; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) cs.push(tnode(l - 1, i * 4 + a, j * 4 + b));
    for (const ch of cs) { if (!ch.mesh || ch.dirty) { if (tBudget > 0) { buildNode(ch); tBudget--; } else if (!ch.mesh) ok = false; } }
    if (ok) { n.show = false; for (const ch of cs) tVisit(l - 1, ch.i, ch.j); return; } for (const ch of cs) { ch.seen = tFrame; ch.show = false; } }
  if (n.fein && l === 0 && (n.nah ? d > 230 : d < 150)) n.dirty = true;   // feine Felder: nah genau, fern mit 5-m-Blöcken
  if (!n.mesh || (n.dirty && tBudget > 0)) { buildNode(n); tBudget--; } n.show = true;
}
function updTerrain(force) {
  tFrame++; tBudget = force ? 400 : 5;
  for (let i = -1; i <= 0; i++) for (let j = -1; j <= 0; j++) tVisit(4, i, j);
  for (const n of tnodes.values()) { if (n.mesh) n.mesh.visible = n.show && n.seen === tFrame; if (n.seen !== tFrame) n.show = false; if (tFrame - n.seen > 400) { freeNode(n); tnodes.delete(n.k); } else if (n.seen !== tFrame && n.l === 0 && tFrame - n.seen > 60) freeNode(n); }
}

/* ============================================================ Wolken und Ortsschilder in der Ferne */
/* Haufenwolken (genähert): je Wolke 16 bis 30 weiche, zur Kamera gedrehte Bauschen über einer flachen Unterseite (Basis 2400 bis 3300 m ü. M.), gewölbt bis 35 bis 60 %
   der Breite (700 bis 1600 m). Licht: Unterseite grau (Himmelslicht), Kuppe und Sonnenseite hell nach Sonnenrichtung und -farbe; nachts dunkel, in der Ferne im Dunst
   (Horizontfarbe). Sie ziehen wie bisher mit 9 m/s nach Osten und wiederholen sich in 60 km um die Kamera. Gezeichnet von oben nach unten (vom Boden aus liegen die
   unteren Bauschen näher). 30 Wolken, ein Zeichenaufruf */
const clouds = [];
function buildClouds() {
  const r = rng32(5), P = [];
  for (let w = 0; w < 30; w++) { const cx = (r() - .5) * 60000, cz = (r() - .5) * 60000, base = 2400 + r() * 900, W = 700 + r() * 900, D = W * (.6 + r() * .3), Hc = W * (.35 + r() * .25), n = 16 + Math.round(W / 1600 * 14);
    for (let i = 0; i < n; i++) { const a = r() * TAU, q = Math.sqrt(r()), px = Math.cos(a) * q * W / 2, pz = Math.sin(a) * q * D / 2, f = (1 - q * q) * (.45 + .55 * r()), y = base + Hc * (.12 + .88 * f) * (i < 4 ? .25 : 1);
      const s = (.26 + .2 * r()) * W * (.7 + .3 * (1 - q)), dx = px, dy = y - (base + Hc * .3), dz = pz, l = Math.hypot(dx, dy, dz) || 1;
      P.push([cx + px, y, cz + pz, s, dx / l, dy / l, dz / l, clamp((y - base) / Hc, 0, 1)]); } }
  P.sort((p, q) => q[1] - p[1]);                                                                                   // oben zuerst
  const n = P.length, g = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1); g.index = pl.index; g.setAttribute('position', pl.attributes.position); g.setAttribute('uv', pl.attributes.uv);
  const iP = new Float32Array(n * 3), iS = new Float32Array(n), iD = new Float32Array(n * 3), iH = new Float32Array(n);
  P.forEach((p, i) => { iP.set(p.slice(0, 3), i * 3); iS[i] = p[3]; iD.set(p.slice(4, 7), i * 3); iH[i] = p[7]; });
  g.setAttribute('iP', new THREE.InstancedBufferAttribute(iP, 3)); g.setAttribute('iS', new THREE.InstancedBufferAttribute(iS, 1)); g.setAttribute('iD', new THREE.InstancedBufferAttribute(iD, 3)); g.setAttribute('iH', new THREE.InstancedBufferAttribute(iH, 1)); g.instanceCount = n;
  const tex = canvasTex(128, 128, (c, w, h) => { const rr = rng32(77); for (let k = 0; k < 14; k++) { const x = 64 + (rr() - .5) * 56, y = 64 + (rr() - .5) * 44, rad = 18 + rr() * 22, gr = c.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(.6, 'rgba(255,255,255,.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); } });
  const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: tex }, wind: { value: 0 }, sunDir: skyU.sunDir, sunCol: skyU.sunCol, hor: skyU.hor }, transparent: true, depthWrite: false, fog: false,
    vertexShader: `attribute vec3 iP, iD; attribute float iS, iH; uniform float wind; varying vec2 vUv; varying float vH, vDist; varying vec3 vD;
      void main() { vec3 p = iP; p.x += wind; vec2 d = mod(p.xz - cameraPosition.xz + 30000.0, 60000.0) - 30000.0; vec4 mv = viewMatrix * vec4(cameraPosition.x + d.x, p.y, cameraPosition.z + d.y, 1.0);
        mv.xy += position.xy * iS; vUv = uv; vH = iH; vD = iD; vDist = length(d); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 sunDir, sunCol, hor; varying vec2 vUv; varying float vH, vDist; varying vec3 vD;
      void main() { vec4 t = texture2D(map, vUv); if (t.a < .02) discard; float day = clamp(dot(hor, vec3(.2126, .7152, .0722)) / .62, .06, 1.0), sl = max(dot(normalize(vD), normalize(sunDir)), 0.0);
        vec3 col = vec3(.58, .62, .70) * mix(.72, 1.0, vH) * day * .9 + sunCol * (.18 + .62 * sl) * mix(.55, 1.0, vH);
        col = mix(col, hor, smoothstep(9000.0, 30000.0, vDist) * .75); gl_FragColor = vec4(col, t.a * .95);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = -5; bgScene.add(m); clouds.mesh = m; clouds.mat = mat;
}
function updClouds(dt) { if (clouds.mat) clouds.mat.uniforms.wind.value = (clouds.mat.uniforms.wind.value + dt * 9) % 60000; }
const labels = []; let labelT = 0;
// Ortsnamen: Häuser, Bäume und Hügel davor verdecken sie (sonst schweben ferne Orte auf Strassenhöhe vor den Fassaden)
function buildLabels() { for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: true, depthWrite: false, transparent: true, fog: false })); s.visible = false; s.renderOrder = 50; scene.add(s); labels.push(s); } }
function labelTex(p) { if (!p.tex) { p.tex = canvasTex(320, 80, g => { g.font = '600 44px Arial, sans-serif'; const w = Math.min(300, g.measureText(p.name).width + 36), x = (320 - w) / 2; g.fillStyle = '#f3f6f4'; g.strokeStyle = '#111'; g.lineWidth = 5; g.beginPath(); g.roundRect(x, 8, w, 62, 9); g.fill(); g.stroke(); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.name, 160, 41, 280); }); } return p.tex; }
function updLabels(px, pz, now) {
  if (now - labelT > .5) { labelT = now; const near = PLACES.map(p => [Math.hypot(p.x - px, p.z - pz), p]).filter(a => a[0] < 9000 && a[0] > a[1].r * .7).sort((a, b) => a[0] - b[0]).slice(0, labels.length);
    labels.forEach((s, i) => { const a = near[i]; s.visible = !!a; if (a) { const p = a[1]; if (s.material.map !== labelTex(p)) { s.material.map = p.tex; s.material.needsUpdate = true; } s.position.set(p.x, H(p.x, p.z) + 60 + a[0] * .03, p.z); } }); }
  for (const s of labels) if (s.visible) { const d = camera.position.distanceTo(s.position), k = clamp(d * .03, 6, 260); s.scale.set(k * 4, k, 1); }
}

/* ============================================================ Orte */
let PLACES = [], PLACE = {};
function initPlaces(list, ob) { PLACES = list.map(p => Object.assign(p, { found: false, hx: p.hub[0], hz: p.hub[1], ha: p.hub[2], ax: p.hub[3], az: p.hub[4], aa: p.hub[5] })); PLACE = {}; for (const p of PLACES) { PLACE[p.id] = p; const o = ob && ob[p.id]; addImg(p.img[0], p.img[1], p.img[2], p.img[3], DATA + (o && o.datei ? o.datei : 'z/' + p.id + '.jpg'), 0, 3, .22); } }   // ob: ort/ortsbilder.json (Orthofoto 2048 px), sonst das alte Ortsbild
function placeAt(x, z) { let best = null, bd = 1e9; for (const p of PLACES) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r && d / p.r < bd) { bd = d / p.r; best = p; } } return best; }
function nearestPlace(x, z, big) { let best = null, bd = 1e18; for (const p of PLACES) { if (big && p.kind === 'village') continue; const d = Math.hypot(x - p.x, z - p.z); if (d < bd) { bd = d; best = p; } } return best; }
