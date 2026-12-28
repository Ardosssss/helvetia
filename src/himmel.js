/* ============================================================ Sternenhimmel und Mond
   Sterne: die 2072 Sterne bis zur Helligkeit 5,2 aus dem HYG-Katalog v4.1 (sterne/sterne.json, pipeline/sterne.py; CC BY-SA 4.0), Farbe nach dem Farbindex B−V.
   Stellung nach Ort der Figur (geografische Breite und Länge) und Sternzeit für das heutige Datum (Uhr des Geräts) zur Spieluhrzeit (MEZ, Sommerzeit April bis Oktober),
   also so, wie der Himmel heute über der Schweiz zu dieser Stunde steht. Sichtbar in der Dämmerung und nachts, unter dem Horizont ausgeblendet, nahe am Horizont schwächer;
   Berge und Wolken verdecken sie. Planeten Merkur, Venus, Mars, Jupiter und Saturn nach den Bahnelementen von P. Schlyter (geprüft an 7 Oppositionen und Konjunktionen, unter 1°). Mond: Lage und Phase nach einer vereinfachten Bahnrechnung (Elemente nach P. Schlyter, ohne Störungen; Fehler bis etwa 1°),
   2,5-mal so gross wie die wahren 0,52° (sonst nur wenige Bildpunkte), mit schwachem Hof, die beleuchtete Seite zur Sonne gedreht; am Tag blass. Die Sonne des Spiels folgt dem Lauf eines Sommertags (1. Juli, sonnenStand in src/a_core.js), passend zu den sommerlichen Luftbildern; nachts kommt das Licht vom Mond (Richtung, Phase, Höhe; src/e_game.js updEnv). */
const HM = { S: null, laden: false, P: null, mond: null, nT: 0, phase: -1, mondDir: null, mondK: 0 };                       // mondDir/mondK: Richtung und beleuchteter Anteil für das Nachtlicht (src/e_game.js updEnv)
const HM_R = 400000, _hmV = new THREE.Vector3(), _hmW = new THREE.Vector3(), _hmM = new THREE.Matrix4();
function hmLaden() { HM.laden = true; (typeof fetch === 'function' ? fetch('sterne/sterne.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => { HM.S = d && d.s ? d.s : []; if (HM.S.length) hmBauen(); }); }
function hmFarbe(ci) { const t = clamp((ci + .3) / 2.0, 0, 1); return [lerp(.75, 1, t * 1.6 > 1 ? 1 : t * 1.6), lerp(.85, .78, t), lerp(1, .55, t)]; }      // blauweiss (B−V −0,3) bis orange (B−V 1,7), genähert
function hmBauen() { const stufen = [[-2, 1.5, 4.2], [1.5, 3.5, 2.6], [3.5, 9, 1.7]]; HM.P = stufen.map(([a, b, gr]) => { const L = HM.S.filter(s => s[2] / 100 >= a && s[2] / 100 < b), n = L.length;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), basis = new Float32Array(n * 3), mag = new Float32Array(n);
    L.forEach((s, i) => { const ra = s[0] / 1e4 * 15 * Math.PI / 180, de = s[1] / 1e3 * Math.PI / 180, cd = Math.cos(de); pos[i * 3] = cd * Math.cos(ra); pos[i * 3 + 1] = cd * Math.sin(ra); pos[i * 3 + 2] = Math.sin(de);   // äquatorial, Einheitsvektor
      const h = clamp(Math.pow(2.512, (a + (b - a) * .3) - s[2] / 100), .25, 1.6), [r, g, bl] = hmFarbe(s[3] / 100); basis[i * 3] = r * h; basis[i * 3 + 1] = g * h; basis[i * 3 + 2] = bl * h; mag[i] = s[2] / 100; });   // Helligkeit innerhalb der Stufe
    col.set(basis); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ size: gr, sizeAttenuation: false, map: SCH_SCHEIN[0].map, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = 1; bgScene.add(m); return { m, g, basis, mag, eq: pos.slice() }; });
  const tex = canvasTex(128, 128, () => {}), gr = HM_R * .95 * Math.tan(.26 * Math.PI / 180) * 2 * 2.5;                                                        // Mond 2,5-mal so gross wie die wahren 0,52°, sonst nur wenige Bildpunkte
  HM.mond = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false })); HM.mond.scale.setScalar(gr); HM.mond.renderOrder = 2; bgScene.add(HM.mond); HM.mondTex = tex;
  HM.hof = new THREE.Sprite(new THREE.SpriteMaterial({ map: SCH_SCHEIN[0].map, color: 0xc8d0dc, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); HM.hof.scale.setScalar(gr * 5); HM.hof.renderOrder = 1; bgScene.add(HM.hof); }   // Hof um den Mond
// Julianisches Datum für heute (Gerätedatum) zur Spieluhrzeit in Schweizer Ortszeit
function hmJD() { const D = new Date(), y = D.getFullYear(), mo = D.getMonth() + 1, d = D.getDate(), so = mo >= 4 && mo <= 10 ? 2 : 1, ut = state.time - so;
  const a = Math.floor((14 - mo) / 12), yy = y + 4800 - a, mm = mo + 12 * a - 3; return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045 - .5 + ut / 24; }
const hmRad = g => g * Math.PI / 180, hmNorm = g => ((g % 360) + 360) % 360;
// Richtung in der Welt (Osten +x, Norden −z, oben +y) für Rektaszension/Deklination (Grad) bei Sternzeit lst (Grad) und Breite phi (Grad)
function hmRichtung(ra, de, lst, phi, out) { const H = hmRad(lst - ra), d = hmRad(de), p = hmRad(phi), alt = Math.asin(Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(H));
  const az = Math.atan2(-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(p) - Math.cos(d) * Math.cos(H) * Math.sin(p)); return out.set(Math.cos(alt) * Math.sin(az), Math.sin(alt), -Math.cos(alt) * Math.cos(az)); }
function hmMond(jd) { const d = jd - 2451543.5, N = hmRad(125.1228 - .0529538083 * d), i = hmRad(5.1454), w = hmRad(318.0634 + .1643573223 * d), e = .0549, M = hmRad(hmNorm(115.3654 + 13.0649929509 * d));
  let E = M + e * Math.sin(M) * (1 + e * Math.cos(M)); for (let k = 0; k < 3; k++) E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const xv = Math.cos(E) - e, yv = Math.sqrt(1 - e * e) * Math.sin(E), v = Math.atan2(yv, xv), xh = Math.cos(N) * Math.cos(v + w) - Math.sin(N) * Math.sin(v + w) * Math.cos(i), yh = Math.sin(N) * Math.cos(v + w) + Math.cos(N) * Math.sin(v + w) * Math.cos(i), zh = Math.sin(v + w) * Math.sin(i);
  const lon = Math.atan2(yh, xh), lat = Math.atan2(zh, Math.hypot(xh, yh)), ws = hmRad(282.9404 + 4.70935e-5 * d), Ms = hmRad(hmNorm(356.047 + .9856002585 * d)), es = .016709;   // Mond und Sonne in ekliptikaler Länge/Breite
  const Es = Ms + es * Math.sin(Ms) * (1 + es * Math.cos(Ms)), ls = Math.atan2(Math.sqrt(1 - es * es) * Math.sin(Es), Math.cos(Es) - es) + ws, ecl = hmRad(23.4393 - 3.563e-7 * d);
  const aeq = (lo, la) => { const xe = Math.cos(la) * Math.cos(lo), ye = Math.cos(la) * Math.sin(lo) * Math.cos(ecl) - Math.sin(la) * Math.sin(ecl), ze = Math.cos(la) * Math.sin(lo) * Math.sin(ecl) + Math.sin(la) * Math.cos(ecl); return [hmNorm(Math.atan2(ye, xe) * 180 / Math.PI), Math.atan2(ze, Math.hypot(xe, ye)) * 180 / Math.PI]; };
  const el = Math.acos(clamp(Math.cos(lat) * Math.cos(lon - ls), -1, 1)); return { mond: aeq(lon, lat), sonne: aeq(ls, 0), k: (1 - Math.cos(el)) / 2, zu: hmNorm((lon - ls) * 180 / Math.PI) < 180 }; }   // k: beleuchteter Anteil, zu: zunehmend
// Planeten: Bahnelemente nach P. Schlyter (geprüft an 7 Oppositionen und Konjunktionen 2022–2027, Abweichung unter 1°); [Name, Farbe, Grösse in Bildpunkten], Elemente je [Wert, je Tag]: N, i, w, a, e, M
const HM_PL = [['merkur', '#d9cfc0', 3, [[48.3313, 3.24587e-5], [7.0047, 5e-8], [29.1241, 1.01444e-5], [.387098, 0], [.205635, 5.59e-10], [168.6562, 4.0923344368]]],
  ['venus', '#fff6e0', 7, [[76.6799, 2.4659e-5], [3.3946, 2.75e-8], [54.891, 1.38374e-5], [.72333, 0], [.006773, -1.302e-9], [48.0052, 1.6021302244]]],
  ['mars', '#ffb08a', 4, [[49.5574, 2.11081e-5], [1.8497, -1.78e-8], [286.5016, 2.92961e-5], [1.523688, 0], [.093405, 2.516e-9], [18.6021, .5240207766]]],
  ['jupiter', '#fff0d8', 6, [[100.4542, 2.76854e-5], [1.303, -1.557e-7], [273.8777, 1.64505e-5], [5.20256, 0], [.048498, 4.469e-9], [19.895, .0830853001]]],
  ['saturn', '#f4e2b0', 4.5, [[113.6634, 2.3898e-5], [2.4886, -1.081e-7], [339.3939, 2.97661e-5], [9.55475, 0], [.055546, -9.499e-9], [316.967, .0334442282]]]];
function hmPlanet(el, d) { const [Nk, ik, wk, a, ek, Mk] = el.map(([v, k]) => v + k * d), Nn = hmRad(Nk), i = hmRad(ik), w = hmRad(wk), e = ek, M = hmRad(hmNorm(Mk));
  let E = M + e * Math.sin(M) * (1 + e * Math.cos(M)); for (let k = 0; k < 5; k++) E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const xv = a * (Math.cos(E) - e), yv = a * Math.sqrt(1 - e * e) * Math.sin(E), v = Math.atan2(yv, xv), r = Math.hypot(xv, yv);
  const ws = hmRad(282.9404 + 4.70935e-5 * d), es = .016709, Ms = hmRad(hmNorm(356.047 + .9856002585 * d)), Es = Ms + es * Math.sin(Ms) * (1 + es * Math.cos(Ms)), xs = Math.cos(Es) - es, ys = Math.sqrt(1 - es * es) * Math.sin(Es), ls = Math.atan2(ys, xs) + ws, rs = Math.hypot(xs, ys);
  const xg = r * (Math.cos(Nn) * Math.cos(v + w) - Math.sin(Nn) * Math.sin(v + w) * Math.cos(i)) + rs * Math.cos(ls), yg = r * (Math.sin(Nn) * Math.cos(v + w) + Math.cos(Nn) * Math.sin(v + w) * Math.cos(i)) + rs * Math.sin(ls), zg = r * Math.sin(v + w) * Math.sin(i);   // geozentrisch, ekliptikal
  const ecl = hmRad(23.4393 - 3.563e-7 * d), xe = xg, ye = yg * Math.cos(ecl) - zg * Math.sin(ecl), ze = yg * Math.sin(ecl) + zg * Math.cos(ecl); return [hmNorm(Math.atan2(ye, xe) * 180 / Math.PI), Math.atan2(ze, Math.hypot(xe, ye)) * 180 / Math.PI]; }
function hmPlanetenBauen() { HM.PL = HM_PL.map(([n, f, gr]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(3), 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ size: gr, sizeAttenuation: false, map: SCH_SCHEIN[0].map, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    m.frustumCulled = false; m.renderOrder = 1; bgScene.add(m); return { m, g, c: new THREE.Color(f), rd: null }; }); }
function hmMondBild(k) { const c = HM.mondTex.image, g = c.getContext('2d'), r = 60; g.clearRect(0, 0, 128, 128); g.save(); g.translate(64, 64);
  g.fillStyle = '#e9e6dc'; g.beginPath(); g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); const x = r * (1 - 2 * k); g.ellipse(0, 0, Math.abs(x), r, 0, Math.PI / 2, -Math.PI / 2, x > 0); g.fill();   // beleuchteter Teil rechts (zur Sonne), Terminator als Ellipse
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(150,150,145,.35)'; for (const [px, py, pr] of [[-18, -14, 12], [10, -22, 9], [16, 10, 14], [-8, 18, 10], [-28, 6, 7]]) { g.beginPath(); g.arc(px, py, pr, 0, TAU); g.fill(); }   // Maria, genähert
  g.restore(); HM.mondTex.needsUpdate = true; }
function updHimmel(px, pz) { if (!started) return; if (!HM.laden) hmLaden(); if (!HM.P) return; const cam = camera.position;
  const el = sonnenStand(state.time, _sonneV), nacht = 1 - sstep(-.25, .05, el);                                                                        // Sterne ab der Dämmerung
  const jd = hmJD(), lon = LON_C + px / KXM, phi = LAT_C - pz / KZM, lst = hmNorm(280.46061837 + 360.98564736629 * (jd - 2451545) + lon);                        // Sternzeit (Grad)
  hmRichtung(0, 0, lst, phi, _hmV); const X = _hmV.clone(); hmRichtung(90, 0, lst, phi, _hmV); const Y = _hmV.clone(); hmRichtung(0, 90, lst, phi, _hmV); const Z = _hmV.clone();   // äquatoriale Achsen in der Welt
  _hmM.set(X.x * HM_R, Y.x * HM_R, Z.x * HM_R, cam.x, X.y * HM_R, Y.y * HM_R, Z.y * HM_R, cam.y, X.z * HM_R, Y.z * HM_R, Z.z * HM_R, cam.z, 0, 0, 0, 1);
  HM.nT -= 1; const farben = HM.nT <= 0; if (farben) HM.nT = 20;
  // Grenzgrösse unter der Lichtglocke (GLOCKE in c_zone.js, genähert): dunkel 6 (Katalog bis 5,2: alle), Dorf rund 5, Luzern rund 4,3, Zürich rund 3,8; schwächere Sterne blenden über 1 Grössenklasse aus
  const lim = 6 - 2.8 * (GLOCKE.m || 0);
  for (const o of HM.P) { o.m.matrix.copy(_hmM); o.m.matrixWorldNeedsUpdate = true; o.m.visible = nacht > .01; o.m.material.opacity = nacht;
    if (farben && o.m.visible) { const c = o.g.attributes.color.array, q = o.eq; for (let i = 0; i < c.length; i += 3) { const up = X.y * q[i] + Y.y * q[i + 1] + Z.y * q[i + 2], f = sstep(-.01, .18, up) * (.35 + .65 * sstep(0, .5, up));   // Höhe über dem Horizont
        const fg = f * sstep(lim + .5, lim - .5, o.mag[i / 3]); c[i] = o.basis[i] * fg; c[i + 1] = o.basis[i + 1] * fg; c[i + 2] = o.basis[i + 2] * fg; } o.g.attributes.color.needsUpdate = true; } }
  if (!HM.PL) hmPlanetenBauen(); if (farben || !HM.PL[0].rd) HM.PL.forEach((o, k) => { o.rd = hmPlanet(HM_PL[k][3], jd - 2451543.5); });                           // Planeten: Lage alle 20 Bilder neu
  HM.PL.forEach(o => { hmRichtung(o.rd[0], o.rd[1], lst, phi, _hmW); const f = sstep(-.01, .12, _hmW.y) * nacht, p = o.g.attributes.position.array, c = o.g.attributes.color.array;
    p[0] = cam.x + _hmW.x * HM_R * .97; p[1] = cam.y + _hmW.y * HM_R * .97; p[2] = cam.z + _hmW.z * HM_R * .97; c[0] = o.c.r * f; c[1] = o.c.g * f; c[2] = o.c.b * f; o.g.attributes.position.needsUpdate = o.g.attributes.color.needsUpdate = true; o.m.visible = f > .01; });
  const M = hmMond(jd); hmRichtung(M.mond[0], M.mond[1], lst, phi, _hmV); const up = _hmV.y; (HM.mondDir || (HM.mondDir = new THREE.Vector3())).copy(_hmV); HM.mondK = M.k; HM.mond.position.copy(cam).addScaledVector(_hmV, HM_R * .95); HM.mond.visible = up > -.02;
  HM.mond.material.opacity = clamp(.35 + .65 * nacht, 0, 1) * sstep(-.02, .06, up); if (Math.abs(M.k - HM.phase) > .01) { HM.phase = M.k; hmMondBild(M.k); }
  HM.hof.position.copy(HM.mond.position); HM.hof.visible = HM.mond.visible; HM.hof.material.opacity = .22 * nacht * M.k * sstep(-.02, .06, up);   // Hof nur nachts, nach Phase
  hmRichtung(M.sonne[0], M.sonne[1], lst, phi, _hmW); _hmW.sub(_hmV.clone().multiplyScalar(_hmW.dot(_hmV))); const cu = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), cr = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  HM.mond.material.rotation = Math.atan2(_hmW.dot(cu), _hmW.dot(cr)); }                                                                                             // beleuchtete Seite zur Sonne
