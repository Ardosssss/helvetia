/* ============================================================ Umgebung der Gemeinde Beromünster aus Geodaten (ort/umgebung.json, erzeugt von pipeline/umgebung.py)
   Pools (OpenStreetMap, sonst erkannt im Luftbild SWISSIMAGE, Wasserfarbe aus dem Luftbild), Sträucher und Hecken (swissSURFACE3D minus swissALTI3D, grün im Luftbild;
   Hecken auch aus OSM), Spielplätze (Lage und Fläche aus OSM, Geräte nach Grösse genähert), Bänke und Picknicktische (OSM), Obstgärten (OSM: Bäume darin als Obstbäume).
   Gebaut je 200-m-Feld, sobald die Figur näher als UMG_SICHT ist. Keine Kollision: Sträucher, Pools und Spielgeräte halten die Fahrbahn nicht auf. */
const UMG_SICHT = coarse ? 260 : 380, UMG_F = 200;                   // Handy: kürzere Sichtweite
let UMG = null;
const umgBereit = (typeof fetch === 'function' ? fetch('ort/umgebung.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => {
  if (!d) return null; const F = new Map(), zelle = (x, z) => { const k = Math.floor(x / UMG_F) + ',' + Math.floor(z / UMG_F); let c = F.get(k); if (!c) F.set(k, c = { k, x: (Math.floor(x / UMG_F) + .5) * UMG_F, z: (Math.floor(z / UMG_F) + .5) * UMG_F, pools: [], busch: [], spiel: [], bank: [], tramp: [], schirm: [], blume: [], auto: [], ms: null }); return c; };
  for (const p of d.pools || []) zelle(p.x, p.z).pools.push(p);
  for (const b of d.busch || []) zelle(b[0], b[1]).busch.push(b);
  for (const s of d.spielplaetze || []) zelle(s.x, s.z).spiel.push(s);
  for (const b of d.baenke || []) zelle(b[0], b[1]).bank.push(b);
  for (const t of d.trampoline || []) zelle(t[0], t[1]).tramp.push(t);
  for (const t of d.schirme || []) zelle(t[0], t[1]).schirm.push(t);
  for (const t of d.blumen || []) zelle(t[0], t[1]).blume.push(t);
  const obst = (d.obst || []).map(p => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { p, x0, x1, z0, z1 }; });
  UMG = { F, zelle, obst, bf64: d.baumfarbe || {}, bf: new Map(), n: { pools: (d.pools || []).length, busch: (d.busch || []).length, spiel: (d.spielplaetze || []).length, bank: (d.baenke || []).length, obst: obst.length } };
  for (const R of regions.values()) if (R.tr) for (const C of R.tr.ch) if (C.ms) C.lod = 0;          // Bäume neu bauen: Obstbäume erkennen
  return UMG; });
// Strassenmöblierung (ort/moebel.json, pipeline/strassenmoebel.py): Lage aus OpenStreetMap, Form und Farbe genähert (Schweizer Normalausführung)
const umgLampMat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, emissive: 0xffe4b8, emissiveIntensity: 0 }); nightMats.push(umgLampMat);
const umgDrahtMat = new THREE.LineBasicMaterial({ color: 0x2b2d2f });
const umgKegelMat = (() => { const t = canvasTex(128, 128, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgb(118,92,58)'); r.addColorStop(.35, 'rgb(70,53,33)'); r.addColorStop(.7, 'rgb(22,16,10)'); r.addColorStop(1, 'rgb(0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  const m = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2 }); nightMats.push(m); return m; })();   // Lichtkegel unter Strassenlampen (nur nachts)
const umgMoebel = (typeof fetch === 'function' ? fetch('ort/moebel.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => umgBereit.then(U => { if (!U || !d) return null;
  const dazu = (x, z, art, v) => { const c = U.zelle(x, z); (c.moebel || (c.moebel = [])).push([art, v]); };
  for (const v of d.lampen || []) dazu(v[0], v[1], 'lampe', v); for (const v of d.hydranten || []) dazu(v[0], v[1], 'hydrant', v); for (const v of d.abfall || []) dazu(v[0], v[1], 'abfall', v);
  for (const v of d.post || []) dazu(v[0], v[1], 'post', v); for (const v of d.halt || []) dazu(v[0], v[1], 'halt', v); for (const v of d.signale || []) dazu(v[0], v[1], 'signal', v); for (const v of d.masten || []) dazu(v[0], v[1], 'mast', v);
  for (const L of d.leitungen || []) for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 400) dazu((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 'draht', [a, b, L.length > 2 && a[2] > 20]); }
  for (const c of U.F.values()) if (c.ms && c.moebel) umgFrei(c); return d; }));
// Mauern und Zäune (ort/mauern.json, pipeline/mauern.py): Lage aus swissBUILDINGS3D «Mauer gross» (Grundriss, «gedeckt») bzw. OpenStreetMap,
// Oberkante über Boden aus swissSURFACE3D, Kronenfarbe aus dem Luftbild; Stärke der OSM-Mauern, Wandfarbe unter einer Abdeckung und Zaunform genähert.
// Kollision wie bei Hauswänden: niedrige Mauern lassen sich überklettern.
const umgMauern = (typeof fetch === 'function' ? fetch('ort/mauern.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => umgBereit.then(U => { if (!U || !d) return null;
  const mitte = P => { let x = 0, z = 0; for (const q of P) { x += q[0]; z += q[1]; } return [x / P.length, z / P.length]; };
  for (const m of d.mauern || []) { const [x, z] = mitte(m.p), c = U.zelle(x, z); (c.mauer || (c.mauer = [])).push(m); }
  for (const m of d.polys || []) { const [x, z] = mitte(m.ring), c = U.zelle(x, z); (c.mauerF || (c.mauerF = [])).push(m); }
  U.n.mauern = (d.mauern || []).length + (d.polys || []).length;
  for (const c of U.F.values()) if (c.ms && (c.mauer || c.mauerF)) umgFrei(c); return d; }));
// Kleinbauten (ort/kleinbauten.json, pipeline/kleinbauten.py): Gartenhäuser, Schöpfe, Carports und Anbauten ohne Eintrag in swissBUILDINGS3D.
// Lage, Rechteck, Dachform und Höhen aus swissSURFACE3D, Dachfarbe aus dem 10-cm-Luftbild; Wände und offen/geschlossen genähert.
const umgKleinbauten = (typeof fetch === 'function' ? fetch('ort/kleinbauten.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => umgBereit.then(U => { if (!U || !d) return null;
  for (const b of d.bauten || []) { let x = 0, z = 0; for (const [a, q] of b.ecken) { x += a / 4; z += q / 4; } b.cx = x; b.cz = z; const c = U.zelle(x, z); (c.klein || (c.klein = [])).push(b); }
  U.n.kleinbauten = (d.bauten || []).length; for (const c of U.F.values()) if (c.ms && c.klein) umgFrei(c); return d; }));
function umgKleinbau(c, out, b) {                                                     // geschlossen: Wände und Dach; offen (am Haus): Dach auf vier Pfosten, man kann darunter durch
  if (b.dach === 'silo') { const [x, z] = b.mitte, y0 = H(x, z), r = b.r, h = b.hoehe, t = umgTeile(out, x - c.x, 0, z - c.z, 0), seg = new Map();   // runder Gülle- oder Wassertank: Wand genähert, Abdeckung aus dem Luftbild
    t(new THREE.CylinderGeometry(r, r, h + .3, 28, 1, true), '#b9b6ae', 0, y0 - .3 + (h + .3) / 2, 0); t(new THREE.CircleGeometry(r - .05, 28), umgFarbe(b.farbe, '#8f8a82'), 0, y0 + h - .05, 0, -Math.PI / 2, 0, 0);
    for (let k = 0; k < 16; k++) { const a0 = k / 16 * TAU, a1 = (k + 1) / 16 * TAU; umgMauerSeg(seg, x + Math.cos(a0) * r, z + Math.sin(a0) * r, x + Math.cos(a1) * r, z + Math.sin(a1) * r, y0 + h); }
    umgMauerKante(b, seg); return; }
  const E = b.ecken, yb = H(b.cx, b.cz), P = [], D = [], seg = new Map(), X = q => q[0] - c.x, Z = q => q[1] - c.z, fuss = q => [X(q), H(q[0], q[1]) - .2, Z(q)], offen = !!b.offen, pf = [];
  const quad = (A, a, b_, cc, d) => A.push(...a, ...b_, ...cc, ...a, ...cc, ...d), unter = (q, d) => [q[0], q[1] - d, q[2]]; let top;
  if (b.dach === 'sattel') {                                                           // Satteldach: First in der Längsachse, Giebel an den Kurzseiten
    const [ax, az] = b.achse, yt = yb + b.traufe, yf = yb + b.first, lang = [], kurz = []; top = yf;
    for (let i = 0; i < 4; i++) { const p = E[i], q = E[(i + 1) % 4], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; lang.push(Math.abs(((q[0] - p[0]) * ax + (q[1] - p[1]) * az) / L) > .7); }
    for (let i = 0; i < 4; i++) { const p = E[i], q = E[(i + 1) % 4], pt = [X(p), yt, Z(p)], qt = [X(q), yt, Z(q)]; if (!offen) quad(D, fuss(p), fuss(q), qt, pt); else pf.push([p[0], p[1], yt]);
      if (!lang[i]) { const m = [(X(p) + X(q)) / 2, yf, (Z(p) + Z(q)) / 2]; if (!offen) D.push(...pt, ...qt, ...m); kurz[i] = m; } }
    for (let i = 0; i < 4; i++) if (lang[i]) { const p = E[i], q = E[(i + 1) % 4], mp = kurz[(i + 3) % 4], mq = kurz[(i + 1) % 4]; if (mp && mq) quad(P, [X(p), yt, Z(p)], [X(q), yt, Z(q)], mq, mp); }
  } else {                                                                             // Flach- oder Pultdach: Höhe je Ecke gemessen
    const T = E.map((q, i) => [X(q), yb + b.h[i], Z(q)]); top = yb + Math.max(...b.h);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; if (!offen) quad(D, fuss(E[i]), fuss(E[j]), T[j], T[i]); else { quad(P, T[i], T[j], unter(T[j], .12), unter(T[i], .12)); pf.push([E[i][0], E[i][1], T[i][1] - .12]); } }
    quad(P, T[0], T[1], T[2], T[3]); }
  if (!offen) for (let i = 0; i < 4; i++) { const p = E[i], q = E[(i + 1) % 4]; umgMauerSeg(seg, p[0], p[1], q[0], q[1], top); }
  for (const [x, z, y] of pf) { const L = Math.hypot(b.cx - x, b.cz - z) || 1, px = x + (b.cx - x) / L * .2, pz = z + (b.cz - z) / L * .2, y0 = H(px, pz) - .2;   // Pfosten 20 cm innerhalb der Ecke
    umgTeile(out, px - c.x, 0, pz - c.z, 0)(UB(.12, y - y0, .12), '#8a8580', 0, (y + y0) / 2, 0); umgMauerSeg(seg, px - .06, pz, px + .06, pz, y); }
  const mk = A => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.computeVertexNormals(); return g; };
  if (D.length) out.push([mk(D), '#c2b8a6']); if (P.length) out.push([mk(P), umgFarbe(b.farbe, '#8f8a82')]); umgMauerKante(b, seg); }
// Bäche, Flüsse und Gräben (ort/gewaesser.json, pipeline/gewaesser.py): Lage aus OpenStreetMap ohne eingedolte Abschnitte, Breite aus OSM
// oder genähert je Art, Wasserfarbe genähert. Nicht auf Fahrbahnen: dort führt das Wasser unter der Strasse durch.
const umgBachMat = new THREE.MeshPhongMaterial({ color: 0x4d6660, shininess: 70, specular: 0x5a666c, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const umgGewaesser = (typeof fetch === 'function' ? fetch('ort/gewaesser.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => umgBereit.then(U => { if (!U || !d) return null;
  for (const L of d.linien || []) for (let i = 0; i + 1 < L.p.length; i++) { const a = L.p[i], b = L.p[i + 1], c = U.zelle((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); (c.bach || (c.bach = [])).push([a[0], a[1], b[0], b[1], L.b]); }
  U.n.gewaesser = (d.linien || []).length; for (const c of U.F.values()) if (c.ms && c.bach) umgFrei(c); return d; }));
function umgBachBau(c, ms) { const P = [];                                             // Wasserband: Stücke von höchstens 2 m, quer waagrecht, 5 cm über dem Gelände
  for (const [ax, az, bx, bz, w] of c.bach) { const L = Math.hypot(bx - ax, bz - az); if (L < .05) continue; const n = Math.ceil(L / 2), ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz * w / 2, nz = ux * w / 2, e = Math.min(w / 2, .5);
    for (let k = 0; k < n; k++) { const t0 = k / n * L - e, t1 = (k + 1) / n * L + e, x0 = ax + ux * t0, z0 = az + uz * t0, x1 = ax + ux * t1, z1 = az + uz * t1, r = nearRoad((x0 + x1) / 2, (z0 + z1) / 2, 99, 15);
      if (r && r.d < r.rd.w / 2 + .5 + w / 2) continue;
      const y0 = H(x0, z0) + .05, y1 = H(x1, z1) + .05, X0 = x0 - c.x, Z0 = z0 - c.z, X1 = x1 - c.x, Z1 = z1 - c.z;
      P.push(X0 + nx, y0, Z0 + nz, X1 + nx, y1, Z1 + nz, X1 - nx, y1, Z1 - nz, X0 + nx, y0, Z0 + nz, X1 - nx, y1, Z1 - nz, X0 - nx, y0, Z0 - nz); } }
  if (!P.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, umgBachMat); m.position.set(c.x, 0, c.z); m.receiveShadow = true; ms.push(m); }
// Hausnummern (ort/hausnummern.json, pipeline/hausnummern.py): Nummer und Eingang aus dem GWR, Schild 0,95 m neben der Türmitte auf 1,9 m;
// Form und Farbe des Schilds genähert (blaues Schild, weisse Ziffern).
const UMG_NR_Z = '0123456789abcd.', umgNrMat = (() => { const t = canvasTex(512, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.font = 'bold 54px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < UMG_NR_Z.length; i++) g.fillText(UMG_NR_Z[i], (i + .5) * w / 16, h / 2 + 3); }); return new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); })();
const umgNummern = (typeof fetch === 'function' ? fetch('ort/hausnummern.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => umgBereit.then(U => { if (!U || !d) return null;
  for (const n of d.nummern || []) { const c = U.zelle(n[0], n[1]); (c.nr || (c.nr = [])).push(n); }
  U.n.nummern = (d.nummern || []).length; for (const c of U.F.values()) if (c.ms && c.nr) umgFrei(c); return d; }));
function umgNummernBau(c, out, ms) { const P = [], UV = [], cw = .045, ch = .09;
  for (const [x, z, nx, nz, s] of c.nr) { const y = H(x, z) + 1.9, rx = nz, rz = -nx, X = x - nx * .02 - c.x, Z = z - nz * .02 - c.z, fx = X + nx * .0085, fz = Z + nz * .0085;
    umgTeile(out, X, y, Z, Math.atan2(-nx, nz))(UB(s.length * cw + .07, .15, .015), '#1d4f91', 0, 0, 0);
    for (let i = 0; i < s.length; i++) { const k = UMG_NR_Z.indexOf(s[i]); if (k < 0) continue; const t = (i - (s.length - 1) / 2) * cw, u0 = k / 16, u1 = (k + 1) / 16, y0 = y - ch / 2, y1 = y + ch / 2;
      const ax = fx + rx * (t - cw / 2), az = fz + rz * (t - cw / 2), bx = fx + rx * (t + cw / 2), bz = fz + rz * (t + cw / 2);
      P.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az); UV.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1); } }
  if (!P.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  const m = new THREE.Mesh(g, umgNrMat); m.position.set(c.x, 0, c.z); ms.push(m); }
function umgMauerKante(m, seg) { const Rs = m.Rs || (m.Rs = new WeakSet()); for (const [R, a] of seg) { if (Rs.has(R)) continue; Rs.add(R); for (const s of a) regSeg(R, s[0], s[1], s[2], s[3], s[4]); } }   // je Region einmal
function umgMauerSeg(seg, ax, az, bx, bz, top) { const R = regions.get(RK(Math.floor((ax + bx) / 2 / REG), Math.floor((az + bz) / 2 / REG))); if (!R || !R.segs) return; let a = seg.get(R); if (!a) seg.set(R, a = []); a.push([ax, az, bx, bz, top]); }
function umgMauerLinie(c, out, m) {                                                    // OSM-Linie: Stücke von höchstens 2 m, Fuss im Gelände, Oberkante = Gelände + gemessene Höhe
  const P = m.p, zaun = m.art === 'zaun', d = m.d || .35, col = zaun ? '#6f6a61' : m.art === 'stuetzmauer' ? '#a9a59c' : '#c9c4b9', seg = new Map();
  for (let i = 0; i + 1 < P.length; i++) { const [ax, az, ha, sa] = P[i], [bx, bz, hb, sb] = P[i + 1], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L < .05) continue;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, h = (ha + hb) / 2, st = (sa + sb) / 2, Hm = H(mx, mz), top = Hm + h, bot = Math.min(H(ax, az), H(bx, bz)) - .3 - st / 2, t = umgTeile(out, mx - c.x, 0, mz - c.z, Math.atan2(dz, dx));
    if (zaun) { const n = Math.max(1, Math.round(L / 2.5)); for (let k = 0; k < n; k++) t(UB(.07, h + .3, .07), col, -L / 2 + k * L / n, Hm - .3 + (h + .3) / 2, 0); for (const f of [.4, .9]) t(UB(L, .05, .03), col, 0, Hm + h * f, 0); }
    else t(UB(L + d * .5, top - bot, d), col, 0, (top + bot) / 2, 0);
    umgMauerSeg(seg, ax, az, bx, bz, top); }
  umgMauerKante(m, seg); }
function umgMauerFlaeche(c, out, m) {                                                  // swissBUILDINGS3D: Grundriss (mit Löchern), Oberkante je Eckpunkt über dem Gelände
  const ringe = [m.ring, ...(m.loecher || [])].filter(r => r.length >= 3), seg = new Map(), pos = [], posT = [];
  const wand = m.gedeckt ? '#d3cec3' : '#c4bfb4', krone = m.krone || (m.gedeckt ? '#7a5a48' : '#b5b0a6');      // Wandfarbe genähert (von oben nicht sichtbar), Krone aus dem Luftbild
  const Y = ringe.map(r => r.map(([x, z, h]) => { const y = H(x, z); return [x - c.x, y, z - c.z, h, x, z]; }));
  for (const r of Y) for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], ya = a[1] + a[3], yb = b[1] + b[3], ba = a[1] - .3, bb = b[1] - .3;
    pos.push(a[0], ba, a[2], b[0], bb, b[2], b[0], yb, b[2], a[0], ba, a[2], b[0], yb, b[2], a[0], ya, a[2]); umgMauerSeg(seg, a[4], a[5], b[4], b[5], Math.max(ya, yb)); }
  const flat = Y.flat(), tri = THREE.ShapeUtils.triangulateShape(Y[0].map(v => new THREE.Vector2(v[0], v[2])), Y.slice(1).map(r => r.map(v => new THREE.Vector2(v[0], v[2]))));
  for (const f of tri) for (const i of f) { const v = flat[i]; posT.push(v[0], v[1] + v[3], v[2]); }
  const mk = A => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.computeVertexNormals(); return g; };
  out.push([mk(pos), wand]); if (posT.length) out.push([mk(posT), krone]);
  umgMauerKante(m, seg); }
function umgMoebelTeile(c, out, licht, draht, kegel = []) {
  for (const [art, v] of c.moebel || []) { const [x, z] = v, X = x - c.x, Z = z - c.z;
    if (art === 'lampe') { const y = H(x, z), h = v[3], r = nearRoad(x, z, 9, 20), a = r ? Math.atan2(r.x - x, r.z - z) : 0, t = umgTeile(out, X, y, Z, -a), tl = umgTeile(licht, X, y, Z, -a);   // Kopf zur Fahrbahn
      if (v[2]) { t(UB(.06, .06, .6), '#5c6064', 0, h, .3); tl(UB(.3, .14, .3), '#efe9dc', 0, h - .1, .62); }                                  // Wandarm (ohne Mast)
      else { t(UC(.075, h, 8), '#8e9398', 0, h / 2, 0); t(UC(.11, .5, 8), '#7d8287', 0, .25, 0); t(UB(.06, .06, .9), '#8e9398', 0, h - .05, .42); tl(UB(.26, .1, .6), '#dcdedf', 0, h - .1, 1.0); }
      const kx = x + Math.sin(a) * (v[2] ? .6 : 1.0), kz = z + Math.cos(a) * (v[2] ? .6 : 1.0), rk = Math.min(9, h * 1.25); kegel.push([kx - c.x, ground(kx, kz, H(kx, kz) + 2) + .07, kz - c.z, rk]); }   // auf der Fahrbahn, nicht darunter   // Mast 6 m, Leuchtenkopf (LED)
    else if (art === 'hydrant') { const y = H(x, z), t = umgTeile(out, X, y, Z, h2(Math.round(x * 3), Math.round(z * 3)) * TAU), f = umgFarbe(v[2], '#b5302a');
      t(UC(.11, .72, 10), f, 0, .36, 0); t(UC(.14, .06, 10), f, 0, .72, 0); t(new THREE.ConeGeometry(.12, .16, 10), '#cfd2d4', 0, .83, 0); for (const s of [-1, 1]) t(UC(.05, .14, 8), '#cfd2d4', s * .14, .5, 0, 0, 0, Math.PI / 2); t(UC(.13, .05, 10), '#7a7d80', 0, .02, 0); }
    else if (art === 'abfall') { const y = H(x, z), t = umgTeile(out, X, y, Z, 0); t(UC(.04, .9, 6), '#6e7377', 0, .45, 0); t(UC(.2, .55, 10), '#4e5a52', 0, .78, .22); }
    else if (art === 'post') { const y = H(x, z), r = nearRoad(x, z, 9, 20), a = r ? Math.atan2(r.x - x, r.z - z) : 0, t = umgTeile(out, X, y, Z, -a); t(UB(.08, .95, .08), '#6e7377', 0, .48, 0); t(UB(.42, .5, .3), '#f0c000', 0, 1.15, .05); t(UB(.3, .03, .02), '#222', 0, 1.3, .21); }
    else if (art === 'halt') { const y = H(x, z), t = umgTeile(out, X, y, Z, -v[2]); if (v[3] && c.hs && c.hs.length < 64) c.hs.push([x, y, z, v[2], v[3]]); t(UC(.04, 2.7, 8), '#8e9398', 0, 1.35, 0); t(UB(.5, .5, .03), '#f2c61c', 0, 2.4, .05); t(UB(.42, .42, .035), '#2f7a43', 0, 2.4, .05); t(UB(.5, .2, .03), '#f2f2ee', 0, 2.0, .05); }   // Haltestellentafel, Name aufs Schild (src/moebel.js moebHaltNamen)
    else if (art === 'signal') { const y = H(x, z), t = umgTeile(out, X, y, Z, -v[2]); t(UC(.03, 2.4, 6), '#8e9398', 0, 1.2, 0);
      if (v[3]) { t(new THREE.CylinderGeometry(.34, .34, .02, 8), '#f4f4f2', 0, 2.2, .04, Math.PI / 2, Math.PI / 8, 0); t(new THREE.CylinderGeometry(.31, .31, .03, 8), '#c4232b', 0, 2.2, .05, Math.PI / 2, Math.PI / 8, 0); }   // Stop
      else { t(new THREE.CylinderGeometry(.52, .52, .02, 3), '#c4232b', 0, 2.1, .04, Math.PI / 2, 0, 0); t(new THREE.CylinderGeometry(.36, .36, .03, 3), '#f4f4f2', 0, 2.12, .05, Math.PI / 2, 0, 0); } }   // Kein Vortritt: Spitze unten
    else if (art === 'mast') { const y = H(x, z), h = v[2], r = nearRoad(x, z, 9, 40), a = r ? Math.atan2(r.tx, r.tz) : 0, t = umgTeile(out, X, y, Z, -a);
      if (v[3]) { for (const [u, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) t(UB(.25, h, .25), '#8a8f92', u * 1.6, h / 2, w * 1.6, -w * .045, 0, u * .045); for (const k of [.45, .65, .85]) t(UB(.18, .18, 4.2 + k * 3), '#8a8f92', 0, h * k, 0); t(UB(.2, .2, 9), '#8a8f92', 0, h - 1, 0); }   // Stahlgittermast (vereinfacht)
      else { t(UC(.13, h, 8), '#5b4834', 0, h / 2, 0); t(UB(.12, .12, 1.6), '#5b4834', 0, h - .5, 0); for (const s of [-.6, 0, .6]) t(UC(.05, .16, 6), '#e8e6e0', 0, h - .36, s); } }   // Holzmast mit Querträger
    else if (art === 'draht') { const [a, b, hoch] = v, ya = H(a[0], a[1]) + a[2], yb = H(b[0], b[1]) + b[2], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, sag = Math.min(3, L * .018) * (hoch ? 1.6 : 1);
      for (const o of hoch ? [-4, 0, 4] : [-.6, 0, .6]) for (let k = 0; k < 10; k++) { for (const q of [k, k + 1]) { const t = q / 10; draht.push(a[0] + (b[0] - a[0]) * t + nx * o - c.x, ya + (yb - ya) * t - sag * 4 * t * (1 - t), a[1] + (b[1] - a[1]) * t + nz * o - c.z); } } } } }
let UMG_FOKUS = [];
// Fokusgebiete mit Luftbild in voller Auflösung (ort/fokus.json, pipeline/fokus.py): als scharfe Kachel (Stufe 4) vor die 0,39-m-Kacheln, für Gelände und Dächer
const umgJson = u => (typeof fetch === 'function' ? fetch(u).then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null);
// Bildversatz je Fokusfeld (ort/neigung.json, pipeline/kamine_lidar.py): Das Luftbild ist nicht senkrecht aufgenommen, Dächer liegen darin um k · Höhe versetzt
const umgFokus = Promise.all([umgJson('ort/fokus.json'), umgJson('ort/neigung.json'), umgJson('ort/schatten.json')]).then(([d, ng, sch]) => {
  const dazu = () => { if (!IMGS.length) { setTimeout(dazu, 250); return; }     // erst nach der Grundkarte: IMGS[0] dient dem Gelände als Rückfall
    for (const b of (d && d.bilder) || []) { const im = addImg(b.x0, b.z0, b.x1, b.z1, DATA + b.datei, 0, 4, .16); im.fokus = true; im.bn = b.name; im.ovl = b.art !== 'gemeinde' || !!b.ortho; im.ovlM = (b.x1 - b.x0) / (b.px || 2048); if (sch && sch.bilder && sch.bilder[b.name] && sch.bilder[b.name].karte) im.schatten = { url: 'ort/schatten/' + b.name + '.webp', karte: 'ort/schatten/' + b.name + '_k.webp' }; if (!b.ortho && ng && ng.bilder && ng.bilder[b.name]) im.neig = ng.bilder[b.name];   // Orthofoto (pipeline/orthofoto.py): Dächer schon an der wahren Stelle, kein Versatz
      for (const R of regions.values()) if (R.hi && b.x0 < R.x0 + REG && b.x1 > R.x0 && b.z0 < R.z0 + REG && b.z1 > R.z0) R.hi.unshift(im); } };
  dazu(); const B = (d && d.bilder) || [];
  // Gegenstände im Fokusgebiet (pipeline/fokus_objekte.py): geparkte Autos und Trampoline wie im 10-cm-Luftbild; dort keine zufällig verteilten Parkautos
  UMG_FOKUS = B.filter(b => b.objekte).map(b => { const r = b.objekte.bereich || [b.x0, b.z0, b.x1, b.z1]; return [r[0] - 5, r[1] - 5, r[2] + 5, r[3] + 5]; });   // bereich: nur dort erfasst (Beromünster: Kerngebiet)
  for (const v of vehicles.slice()) if (v.reg && !v.keep && !v.driver && umgImFokus(v.x, v.z)) removeVehicle(v);
  umgBereit.then(U => { if (!U) return;
    for (const b of B) { const o = b.objekte; if (!o) continue;
      for (const t of o.trampoline || []) { const c = U.zelle(t[0], t[1]); c.tramp = c.tramp.filter(q => Math.hypot(q[0] - t[0], q[1] - t[1]) > 3); c.tramp.push(t); c.busch = c.busch.filter(q => Math.hypot(q[0] - t[0], q[1] - t[1]) > t[2] + .6); }   // Netz im Höhenmodell als Strauch erkannt: weg
      for (const sp of o.spielplaetze || []) U.zelle(sp.x, sp.z).spiel.push(sp);
      for (const q of o.pools || []) U.zelle(q.x, q.z).pools.push(q);
      for (const [x, z] of o.pools_rund || []) for (const q of U.zelle(x, z).pools) if (Math.hypot(q.x - x, q.z - z) < 1.5) q.rund = true;   // im 10-cm-Bild rund (Aufstellpool)
      for (const [x, z, a, f, k] of o.autos || []) { const c = U.zelle(x, z); c.auto.push({ x, z, a, f, k, R: null }); c.busch = c.busch.filter(q => Math.hypot(q[0] - x, q[1] - z) > 2); } }
    for (const c of U.F.values()) if (c.ms && (c.auto.length || c.tramp.length || c.spiel.length || c.pools.length)) umgFrei(c); });
  return d; });
function umgImFokus(x, z) { for (const b of UMG_FOKUS) if (x > b[0] && x < b[2] && z > b[1] && z < b[3]) return true; return false; }
function umgBaumFarbe(R, idx) {         // { c: Kronenfarbe aus dem Luftbild (Faktor zur mittleren Kronenfarbe der Gemeinde), r: Kronenradius aus dem Höhenmodell } oder null
  if (!UMG) return null; const k = R.ix + '_' + R.iz; let m = UMG.bf.get(k);
  if (!m) { m = new Map(); UMG.bf.set(k, m); const b = UMG.bf64[k]; if (b) { const s = atob(b); for (let i = 0; i + 5 < s.length; i += 6) { const n = s.charCodeAt(i) | s.charCodeAt(i + 1) << 8 | s.charCodeAt(i + 2) << 16, v = s.charCodeAt(i + 3) | s.charCodeAt(i + 4) << 8;
      m.set(n, { c: new THREE.Color(.55 + (v & 31) / 31 * 1.05, .55 + (v >> 5 & 31) / 31 * 1.05, .55 + (v >> 10 & 31) / 31 * 1.05), r: s.charCodeAt(i + 5) / 4 }); } } }   // r: gemessener Kronenradius (m), 0 = unbekannt
  return m.get(idx) || null; }
function umgObst(x, z) {                // liegt (x, z) in einem Obstgarten (OSM)?
  if (!UMG) return false;
  for (const o of UMG.obst) { if (x < o.x0 || x > o.x1 || z < o.z0 || z > o.z1) continue; let ins = false; const P = o.p;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) ins = !ins;
    if (ins) return true; }
  return false; }
const umgWasserMat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x7a8a90 });
const umgBlattTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#d4d4d4'; g.fillRect(0, 0, w, h);                 // Laub: helle und dunkle Blätter, Lücken
  for (let i = 0; i < 900; i++) { const x = h2(i, 1) * w, y = h2(i, 2) * h, r = 1.5 + h2(i, 3) * 3.5, v = 125 + h2(i, 4) * 130 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(x, y, r, r * .55, h2(i, 5) * 3.14, 0, TAU); g.fill(); }
  for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(20,24,18,.32)'; g.beginPath(); g.arc(h2(i, 7) * w, h2(i, 8) * h, 1 + h2(i, 9) * 2.5, 0, TAU); g.fill(); } }, true);
umgBlattTex.repeat.set(3, 2);
const umgBuschMat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, map: umgBlattTex });
const umgBuschGeo = (() => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, nr = g.attributes.normal;   // Strauch: unregelmässige Kugel, unten abgeflacht, weich beleuchtet
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + (h2(Math.round(x * 9) + 7, Math.round(z * 9) + Math.round(y * 9) * 3) - .5) * .28;
    p.setXYZ(i, x * n, Math.max(-.35, y) * n * .5 + .5, z * n); nr.setXYZ(i, x * .8, y * .8 + .45, z * .8); }       // Normalen nach aussen und oben: Volumen statt Facetten
  const col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const y = p.getY(i), f = (.62 + y * .42) * (.88 + h2(Math.round(p.getX(i) * 20) + 5, Math.round(p.getZ(i) * 20) + Math.round(y * 20) * 41) * .24); col[i * 3] = f * .95; col[i * 3 + 1] = f; col[i * 3 + 2] = f * .9; }   // unten dunkler, oben heller; Flecken nach Lage (gleiche Ecke, gleiche Farbe)
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); nr.needsUpdate = true; return g; })();
const umgHeckeGeo = (() => {                       // geschnittene Hecke: gerundeter Querschnitt, Enden verjüngt (benachbarte Stücke gehen ineinander über), Seiten leicht uneben, Länge entlang x
  const Q = [[-.5, 0], [-.53, .5], [-.46, .86], [-.25, .99], [0, 1.01], [.25, .99], [.46, .86], [.53, .5], [.5, 0]], X = [[-.5, .8], [-.42, .95], [-.15, 1], [.15, 1], [.42, .95], [.5, .8]], P = [], U = [], I = [], nq = Q.length;
  for (const [x, f] of X) for (const [q, y] of Q) { const n = 1 + (h2(Math.round(x * 13) + 3, Math.round(q * 13) + Math.round(y * 13) * 7) - .5) * .1; P.push(x, y * (.75 + .25 * f), q * f * n); U.push(x * 2, y + Math.abs(q)); }
  for (let j = 0; j + 1 < X.length; j++) for (let k = 0; k + 1 < nq; k++) { const A = j * nq + k, B = A + nq; I.push(A, B, B + 1, A, B + 1, A + 1); }   // Umlauf wie die OSM-Hecken (mauern.js): Flächen nach aussen
  for (const [j, sg] of [[0, -1], [X.length - 1, 1]]) { const m = P.length / 3; P.push(X[j][0], .45, 0); U.push(.5, .45);   // Stirnseiten als Fächer mit eigenen Punkten (Laub flach abgebildet)
    for (let k = 0; k < nq; k++) { const o = (j * nq + k) * 3; P.push(P[o], P[o + 1], P[o + 2]); U.push(P[o + 2] + .5, P[o + 1]); }
    for (let k = 0; k + 1 < nq; k++) { const A = m + 1 + k; if (sg > 0) I.push(m, A, A + 1); else I.push(m, A + 1, A); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  g.computeVertexNormals(); const nr = g.attributes.normal, p = g.attributes.position; for (let i = 0; i < nr.count; i++) nr.setY(i, nr.getY(i) * .8 + .3);
  const col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const y = p.getY(i), f = (.6 + y * .4) * (.9 + h2(Math.round(p.getX(i) * 20) + 9, Math.round(p.getZ(i) * 20) + Math.round(y * 20) * 37) * .18); col[i * 3] = f * .95; col[i * 3 + 1] = f; col[i * 3 + 2] = f * .9; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; })();
const umgBlumeGeo = (() => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, col = new Float32Array(p.count * 3);   // Blühstaude: unten Laub, oben Blüten (Farbe je Fleck aus dem Luftbild)
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, Math.max(-.2, y) * .5 + .4); const f = Math.max(0, Math.min(1, (y + .1) / .9)); col[i * 3] = .3 + .7 * f; col[i * 3 + 1] = .5 + .5 * f; col[i * 3 + 2] = .28 + .72 * f; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g; })();
const umgBlumeMat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
const UMG_GRUEN = ['#4f6e3a', '#5a7a3f', '#46663a', '#3f5d36', '#62803f', '#557341'].map(c => new THREE.Color(c));
function umgFarbe(hex, def) { return typeof hex === 'string' && /^#[0-9a-f]{6}$/i.test(hex) ? hex : def; }
// Teile eines Geräts in lokalen Koordinaten (x quer, z längs), gedreht um a und verschoben nach (X, Y, Z) relativ zur Feldmitte
function umgTeile(out, X, Y, Z, a) { const M = TM(X, Y, Z, 1, 1, 1, 0, -a, 0);
  return (geom, col, lx, ly, lz, rx = 0, ry = 0, rz = 0) => out.push([geom, col, M.clone().multiply(TM(lx, ly, lz, 1, 1, 1, rx, ry, rz))]); }
const UB = (w, h, d) => new THREE.BoxGeometry(w, h, d), UC = (r, h, n = 10) => new THREE.CylinderGeometry(r, r, h, n);
function umgGeraet(out, name, X, Y, Z, a, seed) {
  const t = umgTeile(out, X, Y, Z, a), holz = '#8a6a48', metall = ['#3f6f9e', '#b8452e', '#2f8a4e', '#d9a326'][seed % 4], sitz = ['#c8372d', '#e0a82e', '#2a6fb0'][seed % 3];
  if (!/^(basketball|fussballtor|feuerstelle|sonnensegel|tischtennis)$/.test(name)) t(UC(1.6, .03, 16), '#b59a6a', 0, .015, 0);       // Fallschutz unter Spielgeräten: Holzschnitzel/Sand
  if (name === 'sandkasten') { for (const [x, z, w, d] of [[0, 1.3, 2.8, .12], [0, -1.3, 2.8, .12], [1.3, 0, .12, 2.5], [-1.3, 0, .12, 2.5]]) t(UB(w, .3, d), holz, x, .15, z); t(UB(2.5, .1, 2.5), '#dcc895', 0, .1, 0); }
  else if (name === 'tischtennis') { t(UB(2.74, .07, 1.525), '#3d7f58', 0, .73, 0); t(UB(2.76, .02, .03), '#f2f2ee', 0, .775, 0); t(UB(.03, .16, 1.72), '#e6e6e2', 0, .84, 0);   // Tischtennistisch aus Beton (Masse Norm, Farbe genähert)
    for (const s of [-.85, .85]) t(UB(.22, .7, 1.1), '#9c9b96', s, .35, 0); }
  else if (name === 'schaukel') { for (const s of [-1, 1]) { t(UB(.12, 2.6, .12), metall, s * 1.6, 1.25, -.55, .22, 0, 0); t(UB(.12, 2.6, .12), metall, s * 1.6, 1.25, .55, -.22, 0, 0); }
    t(UB(3.4, .12, .12), metall, 0, 2.45, 0); for (const s of [-.65, .65]) { t(UB(.02, 1.95, .02), '#555', s - .2, 1.45, 0); t(UB(.02, 1.95, .02), '#555', s + .2, 1.45, 0); t(UB(.5, .05, .2), sitz, s, .48, 0); } }
  else if (name === 'rutsche') { for (const [x, z] of [[-.55, -.55], [.55, -.55], [-.55, .55], [.55, .55]]) t(UB(.1, 2.4, .1), holz, x, 1.2, z); t(UB(1.2, .08, 1.2), holz, 0, 1.4, 0);
    t(new THREE.ConeGeometry(.95, .8, 4), sitz, 0, 2.8, 0, 0, Math.PI / 4, 0); t(UB(.55, .06, 2.9), metall, 0, .78, 1.85, .5, 0, 0); for (const s of [-.3, .3]) t(UB(.05, .25, 2.9), metall, s, .9, 1.85, .5, 0, 0);
    for (let k = 0; k < 5; k++) t(UB(.5, .04, .06), holz, 0, .25 + k * .28, -.75 - k * .06); }
  else if (name === 'klettergeruest') { const b = 1.2, h = 2.1; for (const [x, z] of [[-b, -b], [b, -b], [-b, b], [b, b]]) t(UB(.07, h, .07), metall, x, h / 2, z);
    for (const y of [.7, 1.4, h]) { t(UB(2 * b, .06, .06), metall, 0, y, -b); t(UB(2 * b, .06, .06), metall, 0, y, b); t(UB(.06, .06, 2 * b), metall, -b, y, 0); t(UB(.06, .06, 2 * b), metall, b, y, 0); }
    t(new THREE.BoxGeometry(2 * b, .04, 2 * b), '#6b4d34', 0, 1.4, 0); }
  else if (name === 'wippe') { t(UB(.3, .5, .3), holz, 0, .25, 0); t(UB(.25, .07, 3.2), sitz, 0, .55, 0, .12, 0, 0); for (const s of [-1.3, 1.3]) t(UB(.35, .35, .05), '#333', 0, .75 + s * .1, s); }
  else if (name === 'federtier') { t(UC(.06, .45, 8), '#333', 0, .22, 0); t(UB(.3, .35, .7), sitz, 0, .62, 0); t(UB(.25, .25, .2), sitz, 0, .85, .32); }
  else if (name === 'spielturm') { for (const [x, z] of [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]]) t(UB(.12, 2.9, .12), holz, x, 1.45, z); t(UB(1.3, .08, 1.3), holz, 0, 1.3, 0);   // Spielturm mit Dach, Rutsche, Leiter
    for (const s of [-1, 1]) t(UB(1.3, .5, .04), holz, 0, 1.6, s * .63); t(new THREE.ConeGeometry(1.05, .9, 4), sitz, 0, 3.3, 0, 0, Math.PI / 4, 0);
    t(UB(.55, .06, 2.6), metall, 0, .7, 1.85, .5, 0, 0); for (const s of [-.3, .3]) t(UB(.05, .25, 2.6), metall, s, .82, 1.85, .5, 0, 0); for (let k = 0; k < 4; k++) t(UB(.5, .04, .06), holz, 0, .25 + k * .3, -.8 - k * .05); }
  else if (name === 'kletterlandschaft') { for (const [x, z, h] of [[-1.8, -1, 2.2], [0, -1.2, 2.8], [1.8, -.8, 2.0], [-1.2, 1.2, 1.6], [1.4, 1.2, 2.4]]) { t(UC(.09, h, 6), holz, x, h / 2, z); }   // Holz-Kletterlandschaft: Stämme, Balken, Netze
    for (const [x0, z0, x1, z1, y] of [[-1.8, -1, 0, -1.2, 1.8], [0, -1.2, 1.8, -.8, 1.6], [-1.2, 1.2, 1.4, 1.2, 1.3], [-1.8, -1, -1.2, 1.2, 1.1], [1.8, -.8, 1.4, 1.2, 1.4]]) { const L = Math.hypot(x1 - x0, z1 - z0); t(UB(.12, .12, L), holz, (x0 + x1) / 2, y, (z0 + z1) / 2, 0, Math.atan2(x1 - x0, z1 - z0), 0); }
    t(UB(1.6, .04, 1.2), '#5b4a3a', -.6, 1.2, 0); t(UB(1.4, .04, 1), '#5b4a3a', .9, 1.5, .2); }
  else if (name === 'kletterpyramide') { t(new THREE.ConeGeometry(2.2, 3.2, 4, 1, true), '#3b3f45', 0, 1.6, 0, 0, Math.PI / 4, 0); t(UC(.06, 3.4, 6), '#8a8f94', 0, 1.7, 0); }   // Seilpyramide
  else if (name === 'basketball') { t(UC(.07, 3.05, 8), '#5a6068', 0, 1.52, 0); t(UB(.06, .06, .9), '#5a6068', 0, 3.0, .45); t(UB(1.8, 1.05, .05), '#eceae4', 0, 3.25, .9); t(new THREE.TorusGeometry(.23, .02, 4, 14), '#d2552d', 0, 3.05, 1.15, Math.PI / 2, 0, 0); }   // Basketballkorb, Brett zur Platzmitte
  else if (name === 'sonnensegel') { for (const [x, z, h] of [[-2.4, -2.4, 3.2], [2.4, -2.4, 2.6], [2.4, 2.4, 3.2], [-2.4, 2.4, 2.6]]) t(UC(.06, h, 6), '#8a8f94', x, h / 2, z); t(UB(4.8, .03, 4.8), '#ece4cc', 0, 2.9, 0, .06, 0, .06); }
  else if (name === 'fussballtor') { t(UB(.08, 1.6, .08), '#f4f4f0', -1.5, .8, 0); t(UB(.08, 1.6, .08), '#f4f4f0', 1.5, .8, 0); t(UB(3.08, .08, .08), '#f4f4f0', 0, 1.6, 0); t(UB(3, 1.5, .02), '#d9dcde', 0, .8, -.9, -.55, 0, 0); }   // Kleinfeldtor mit Netz
  else if (name === 'feuerstelle') { for (let k = 0; k < 10; k++) { const a2 = k / 10 * TAU; t(UB(.32, .25, .25), '#8d8a84', Math.cos(a2) * .75, .12, Math.sin(a2) * .75, 0, -a2, 0); } t(UC(.6, .03, 12), '#3a3532', 0, .02, 0); }   // Steinring
  else if (name === 'reck') { for (const x of [-1.4, 0, 1.4]) t(UC(.05, 1.6, 6), metall, x, .8, 0); t(UC(.025, 2.8, 6), '#c9ccce', 0, 1.3, 0, 0, 0, Math.PI / 2); t(UC(.025, 1.4, 6), '#c9ccce', -.7, 1.0, 0, 0, 0, Math.PI / 2); }   // Reckstangen
  else if (name === 'rutsche_frei') { t(UB(.55, .06, 3.2), metall, 0, .8, 0, .5, 0, 0); for (const s of [-.3, .3]) t(UB(.05, .25, 3.2), metall, s, .92, 0, .5, 0, 0); t(UB(.7, 1.5, .1), holz, 0, .75, -1.5); }   // Hangrutsche
  else if (name === 'karussell') { t(UC(1.1, .08, 18), metall, 0, .3, 0); t(UC(.06, 1, 8), '#444', 0, .8, 0); for (let k = 0; k < 4; k++) t(UB(.04, .04, 2.1), '#444', 0, 1.0, 0, 0, k * Math.PI / 4, 0); }
}
function umgBank(out, X, Y, Z, a, tisch) { const t = umgTeile(out, X, Y, Z, a), holz = '#8b6a46', fuss = '#4a4d50';
  if (tisch) { t(UB(1.8, .06, .8), holz, 0, .75, 0); for (const s of [-.75, .75]) { t(UB(1.8, .05, .3), holz, 0, .45, s); t(UB(.08, .75, .08), fuss, -.7, .37, s * .3); t(UB(.08, .75, .08), fuss, .7, .37, s * .3); } return; }
  t(UB(1.7, .05, .42), holz, 0, .45, 0); t(UB(1.7, .38, .05), holz, 0, .72, -.2, -.15, 0, 0); for (const s of [-.75, .75]) { t(UB(.06, .45, .42), fuss, s, .22, 0); t(UB(.06, .5, .05), fuss, s, .6, -.19); } }
function umgPool(out, wasser, p, cx, cz) {
  const X = p.x - cx, Z = p.z - cz, a = p.a || 0, ca = Math.cos(a), sa = Math.sin(a), L = p.l, B = p.b, f = umgFarbe(p.f, '#67bcd4');
  let y = 1e9; for (const [u, v] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5], [0, 0]]) y = Math.min(y, H(p.x + ca * u * L - sa * v * B, p.z + sa * u * L + ca * v * B));
  if (p.rund) { const r = (L + B) / 4, t = umgTeile(out, X, y, Z, 0); t(new THREE.CylinderGeometry(r, r, 1.15, 28, 1, true), '#8fa6b8', 0, .575, 0); t(new THREE.TorusGeometry(r, .05, 5, 28), '#e8eef2', 0, 1.15, 0, Math.PI / 2, 0, 0);
    const tw = umgTeile(wasser, X, y, Z, 0); tw(new THREE.CircleGeometry(r - .04, 28), f, 0, 1.0, 0, -Math.PI / 2, 0, 0); return; }
  const t = umgTeile(out, X, y, Z, a), c = .32, st = '#d9d5cc';                                             // eingelassen: Beckenrand aus Platten, Wasser knapp darunter
  t(UB(L + 2 * c, .14, c), st, 0, .07, -(B / 2 + c / 2)); t(UB(L + 2 * c, .14, c), st, 0, .07, B / 2 + c / 2); t(UB(c, .14, B), st, -(L / 2 + c / 2), .07, 0); t(UB(c, .14, B), st, L / 2 + c / 2, .07, 0);
  umgTeile(wasser, X, y, Z, a)(new THREE.PlaneGeometry(L, B), f, 0, .1, 0, -Math.PI / 2, 0, 0); }
function umgPoolAt(x, z) {            // Pool bei (x, z): { w: Wasserspiegel, f: Beckenboden } oder null. Höhen wie in umgPool gezeichnet; eingelassen 1,6 m tief, Aufstellpool 1,0 m
  if (!UMG) return null; const c = UMG.F.get(Math.floor(x / UMG_F) + ',' + Math.floor(z / UMG_F)); if (!c) return null;
  for (const p of c.pools) { const L = p.l, B = p.b, dx = x - p.x, dz = z - p.z, a = p.a || 0, ca = Math.cos(a), sa = Math.sin(a);
    if (p.rund) { const r = (L + B) / 4; if (dx * dx + dz * dz > r * r) continue; }
    else if (Math.abs(dx * ca + dz * sa) > L / 2 || Math.abs(-dx * sa + dz * ca) > B / 2) continue;
    let y = 1e9; for (const [u, v] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5], [0, 0]]) y = Math.min(y, H(p.x + ca * u * L - sa * v * B, p.z + sa * u * L + ca * v * B));
    return p.rund ? { w: y + 1.0, f: y, rund: true, x: p.x, z: p.z, r: (L + B) / 4 } : { w: y + .1, f: y - 1.5 }; }
  return null; }
function umgZelle(c) { const out = [], wasser = [], ms = [];
  for (const p of c.pools) umgPool(out, wasser, p, c.x, c.z);
  for (const s of c.spiel) {                                                                                   // Sand-/Kiesflächen aus dem Luftbild, Hüpfspiel auf dem Pausenplatz
    for (const P of s.sand || []) { if (P.length < 4) continue; let mx = 0, mz = 0; for (const [x, z] of P) { mx += x; mz += z; } mx /= P.length; mz /= P.length;
      const sh = new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x - c.x, -(z - c.z)))); out.push([new THREE.ShapeGeometry(sh), '#d6c38f', TM(0, H(mx, mz) + .04, 0, 1, 1, 1, -Math.PI / 2, 0, 0)]); }
    for (const [x, z, a, bunt] of s.markierung || []) { const t = umgTeile(out, x - c.x, H(x, z) + .015, z - c.z, a), F = bunt ? ['#d9483b', '#f0c53a', '#3f8fd0', '#5bb04f', '#e07ab0', '#f08a2e'] : ['#e8c84a', '#f2f0e6'];   // Hüpfspiel (im Luftbild gesehen)
      [[0, 0], [0, 1], [-.5, 2], [.5, 2], [0, 3], [-.5, 4], [.5, 4], [0, 5]].forEach(([u, v], k) => t(UB(.46, .02, .46), F[k % F.length], u, 0, (v - 2.5) * .5)); } }
  for (const s of c.spiel) (s.geraete || []).forEach(([name, x, z, a], k) => umgGeraet(out, name, x - c.x, H(x, z), z - c.z, a || 0, (h2(Math.round(x), Math.round(z)) * 97 | 0) + k));
  for (const [x, z, tisch] of c.bank) { const h = nearRoad(x, z, 9, 25); const a = h ? Math.atan2(h.z - z, h.x - x) - Math.PI / 2 : h2(Math.round(x * 3), Math.round(z * 3)) * TAU; umgBank(out, x - c.x, H(x, z), z - c.z, -a + Math.PI, tisch); }
  for (const [x, z, r, pf] of c.tramp) { const t = umgTeile(out, x - c.x, H(x, z), z - c.z, 0), R = Math.max(1.1, Math.min(2.3, r));   // Trampolin (im 10-cm-Luftbild erkannt)
    t(new THREE.CylinderGeometry(R, R, .05, 20), '#26282a', 0, .9, 0); t(new THREE.TorusGeometry(R + .12, .11, 5, 20), pf !== undefined ? umgFarbe(pf, '#5d6166') : ['#3f7fb5', '#4f9a52'][(x * 7 | 0) & 1 ? 0 : 1], 0, .92, 0, Math.PI / 2, 0, 0);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; t(UC(.03, .9, 5), '#55595d', Math.cos(a) * R, .45, Math.sin(a) * R); t(UC(.022, 1.8, 5), '#2c2f33', Math.cos(a) * (R + .16), 1.8, Math.sin(a) * (R + .16)); }
    t(new THREE.TorusGeometry(R + .16, .03, 4, 20), '#2c2f33', 0, 2.7, 0, Math.PI / 2, 0, 0); }
  for (const [x, z, r, f] of c.schirm) { const s = h2(Math.round(x * 5), Math.round(z * 5)), t = umgTeile(out, x - c.x, H(x, z), z - c.z, s * TAU), R = Math.max(.9, Math.min(1.8, r));   // Sonnenschirm (erkannt), darunter Tisch und Stühle (genähert)
    t(UC(.03, 2.3, 6), '#cfcac0', 0, 1.15, 0); t(new THREE.ConeGeometry(R, .42, 8), umgFarbe(f, '#e9e2d0'), 0, 2.34, 0);
    t(UC(.42, .04, 12), s < .5 ? '#e8e6e0' : '#6b4d34', 0, .72, 0); t(UC(.03, .72, 6), '#55595d', 0, .36, 0); const nS = 2 + (s * 3 | 0), sc = ['#f2f2ee', '#3b3f42', '#7d5a3c'][(s * 9 | 0) % 3];
    for (let k = 0; k < nS; k++) { const a = k / nS * TAU + .4; t(UB(.42, .05, .42), sc, Math.cos(a) * .78, .44, Math.sin(a) * .78, 0, -a, 0); t(UB(.05, .45, .42), sc, Math.cos(a) * .99, .68, Math.sin(a) * .99, 0, -a, 0); } }
  const licht = [], draht = [], kegel = []; c.hs = []; umgMoebelTeile(c, out, licht, draht, kegel); if (c.hs.length) moebHaltNamen({ x0: c.x, z0: c.z }, c.hs, ms); c.hs = null;
  if (kegel.length) { const P = [], UV = [], I = []; for (const [x, y, z, r] of kegel) { const k = P.length / 3; P.push(x - r, y, z - r, x + r, y, z - r, x + r, y, z + r, x - r, y, z + r); UV.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(k, k + 2, k + 1, k, k + 3, k + 2); }   // Lichtkegel mit UV (merge() hat keine)
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, umgKegelMat); m.position.set(c.x, 0, c.z); m.renderOrder = 2; ms.push(m); }
  if (licht.length) { const m = new THREE.Mesh(merge(licht), umgLampMat); m.position.set(c.x, 0, c.z); ms.push(m); }
  if (draht.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(draht, 3)); const m = new THREE.LineSegments(g, umgDrahtMat); m.position.set(c.x, 0, c.z); m.frustumCulled = false; ms.push(m); }
  if (c.nr) umgNummernBau(c, out, ms);
  for (const m of c.mauer || []) umgMauerLinie(c, out, m); for (const m of c.mauerF || []) umgMauerFlaeche(c, out, m); for (const b of c.klein || []) umgKleinbau(c, out, b);
  if (out.length) { const m = new THREE.Mesh(merge(out), zPropMat); m.position.set(c.x, 0, c.z); m.castShadow = m.receiveShadow = true; ms.push(m); }
  if (wasser.length) { const m = new THREE.Mesh(merge(wasser), umgWasserMat); m.position.set(c.x, 0, c.z); m.receiveShadow = true; ms.push(m); }
  const strauch = c.busch.filter(b => !b[3]), hecke = c.busch.filter(b => b[3]);
  const kante = c.kante ? null : [];                                                     // Sträucher und Hecken als Kollisionskanten, je Zelle einmal (umgBuschKante)
  if (strauch.length) { const im = new THREE.InstancedMesh(umgBuschGeo, umgBuschMat, strauch.length);
    strauch.forEach(([x, z, h], i) => { const r = Math.min(1.4, .5 + h * .28), y = H(x, z), s = h2(Math.round(x * 7), Math.round(z * 7));
      im.setMatrixAt(i, TM(x - c.x, y - .12, z - c.z, r * (.85 + s * .3), Math.max(.6, h), r * (.85 + (1 - s) * .3), 0, s * TAU, 0)); im.setColorAt(i, UMG_GRUEN[(s * 60 | 0) % UMG_GRUEN.length]);
      if (kante) kante.push([x, z, 0, r * .85, r * .85, y - .12 + Math.max(.6, h), 1]); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.position.set(c.x, 0, c.z); im.castShadow = true; im.receiveShadow = true; ms.push(im); }
  if (hecke.length) { const im = new THREE.InstancedMesh(umgHeckeGeo, umgBuschMat, hecke.length), G = new Map(), gk = (x, z) => Math.floor(x / 4) + ',' + Math.floor(z / 4);   // Hecken: geschnittene Blöcke entlang der Heckenlinie
    for (const b of hecke) { const k = gk(b[0], b[1]); let a = G.get(k); if (!a) G.set(k, a = []); a.push(b); }
    hecke.forEach(([x, z, h, art], i) => { let sxx = 0, sxz = 0, szz = 0, n = 0, sh = 0;        // Richtung: Hauptachse der Nachbarpunkte im Umkreis von 3,2 m, Höhe: Mittel der Nachbarn (keine Stufen)
      for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const q of G.get((Math.floor(x / 4) + u) + ',' + (Math.floor(z / 4) + v)) || []) { const dx = q[0] - x, dz = q[1] - z; if (dx * dx + dz * dz > 10.24) continue; sxx += dx * dx; sxz += dx * dz; szz += dz * dz; sh += q[3] === 2 ? 1.3 : q[2]; n++; }
      const s = h2(Math.round(x * 7), Math.round(z * 7)), a = n > 1 ? .5 * Math.atan2(2 * sxz, sxx - szz) : s * TAU, L = n > 1 ? 2.6 : 1.5, hh = Math.max(.6, n > 1 ? sh / n : art === 2 ? 1.3 : h);
      const sf = h2(Math.floor(x / 12) + 17, Math.floor(z / 12) + 5);                                // Farbe je Heckenstück (12-m-Feld) statt je Block
      im.setMatrixAt(i, TM(x - c.x, H(x, z) - .08, z - c.z, L, hh, art === 2 ? .85 : 1.05, 0, -a, 0)); im.setColorAt(i, UMG_GRUEN[(sf * 60 | 0) % UMG_GRUEN.length]);
      if (kante) kante.push([x, z, a, L / 2, (art === 2 ? .85 : 1.05) / 2, H(x, z) - .08 + hh, 0]); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.position.set(c.x, 0, c.z); im.castShadow = true; im.receiveShadow = true; ms.push(im); }
  if (c.blume.length) { const im = new THREE.InstancedMesh(umgBlumeGeo, umgBlumeMat, c.blume.length);
    c.blume.forEach(([x, z, r, f], i) => { const rr = Math.max(.3, Math.min(1.3, r)), s = h2(Math.round(x * 9), Math.round(z * 9)); im.setMatrixAt(i, TM(x - c.x, H(x, z) - .05, z - c.z, rr, .55 + s * .35, rr, 0, s * TAU, 0)); im.setColorAt(i, new THREE.Color(umgFarbe(f, '#c8503c'))); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.position.set(c.x, 0, c.z); im.receiveShadow = true; ms.push(im); }
  if (c.auto.length) { const P = [];                                                      // geparkte Autos (Fokusgebiet): Lage, Richtung und Farbe aus dem 10-cm-Luftbild, Modell genähert
    for (const q of c.auto) { const y = q.y = H(q.x, q.z), f = umgFarbe(q.f, '#8e9aa3'), M = TM(q.x - c.x, y, q.z - c.z, 1, 1, 1, 0, q.a, 0); umgAutoKante(q, y);
      const v = q.k === 'van', L = v ? 5.3 : 4.4, W = v ? 2 : 1.8;                          // ferne Stufe: Unterbau in Wagenfarbe, Aufbau mit Fenstern dunkel
      for (const [b, col] of [[new THREE.BoxGeometry(W, v ? 1.15 : .62, L).translate(0, v ? .9 : .65, 0), f], [new THREE.BoxGeometry(W * .9, v ? .55 : .45, L * (v ? .82 : .52)).translate(0, v ? 1.75 : 1.18, v ? -.3 : -.25), '#2a323b']]) { _col.set(col); const n = b.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([_col.r, _col.g, _col.b], i * 3); b.setAttribute('color', new THREE.BufferAttribute(a, 3)); b.applyMatrix4(M); P.push(b); } }
    const mf = new THREE.Mesh(umgVerbinde(P), vehMat); for (const g of P) g.dispose(); mf.position.set(c.x, 0, c.z); mf.receiveShadow = true; mf.userData.auto = true; mf.visible = false; c.autoLod = [null, mf]; ms.push(mf); }   // volle Stufe baut updUmgebung, sobald die Zelle nah ist
  if (c.bach) umgBachBau(c, ms);
  if (kante) c.kante = umgBuschKante(kante);
  for (const m of ms) scene.add(m); c.ms = ms; }
// Sträucher (Achteck, 85 % des gezeichneten Radius) und Hecken (Block wie gezeichnet) als Kollisionskanten bis zur gezeichneten Höhe: nicht hindurch,
// nur darüber klettern (Sprungtaste vor dem Busch, src/d_ent.js klettStart/mantelStart). Gilt auch für Autos. Je Region einmal; true, wenn alle eingetragen.
function umgBuschKante(K) { let alle = true;
  for (const [x, z, a, l, w, top, rund] of K) { const R = regions.get(RK(Math.floor(x / REG), Math.floor(z / REG))); if (!R || !R.segs) { alle = false; continue; }
    const B = R.busch || (R.busch = new Map()), e = Math.max(l, w), f = [x, z, a, l, w, top, rund];      // Form merken: Landestelle beim Überklettern nicht in einem Busch (umgImBusch)
    for (let gx = Math.floor((x - e) / 24); gx <= Math.floor((x + e) / 24); gx++) for (let gz = Math.floor((z - e) / 24); gz <= Math.floor((z + e) / 24); gz++) { const k = GK(gx, gz); let q = B.get(k); if (!q) B.set(k, q = []); q.push(f); }
    if (rund) { for (let k = 0; k < 8; k++) { const a0 = k * TAU / 8, a1 = (k + 1) * TAU / 8; regSeg(R, x + Math.sin(a0) * l, z + Math.cos(a0) * l, x + Math.sin(a1) * l, z + Math.cos(a1) * l, top); } continue; }
    const ux = Math.cos(a), uz = Math.sin(a), P = [[l, w], [l, -w], [-l, -w], [-l, w]].map(([p, q]) => [x + ux * p - uz * q, z + uz * p + ux * q]);   // Längsachse wie im Bild (Drehung −a um y)
    for (let i = 0; i < 4; i++) regSeg(R, P[i][0], P[i][1], P[(i + 1) % 4][0], P[(i + 1) % 4][1], top); }
  return alle; }
function umgImBusch(x, z, y) { const R = regions.get(RK(Math.floor(x / REG), Math.floor(z / REG))), q = R && R.busch && R.busch.get(GK(Math.floor(x / 24), Math.floor(z / 24))); if (!q) return false;
  for (const [bx, bz, a, l, w, top, rund] of q) { if (y > top) continue; const dx = x - bx, dz = z - bz; if (rund) { if (dx * dx + dz * dz < (l + .3) * (l + .3)) return true; continue; }
    const ux = Math.cos(a), uz = Math.sin(a); if (Math.abs(dx * ux + dz * uz) < l + .3 && Math.abs(-dx * uz + dz * ux) < w + .3) return true; }
  return false; }
function umgVerbinde(gs) { gs = gs.map(g => g.index ? g.toNonIndexed() : g); let n = 0; for (const g of gs) n += g.attributes.position.count; const out = new THREE.BufferGeometry();     // Geometrien mit eigenen Vertexfarben aneinanderhängen
  for (const k of ['position', 'normal', 'color']) { const a = new Float32Array(n * 3); let i = 0; for (const g of gs) { const A = g.attributes[k]; for (let j = 0; j < A.count; j++, i += 3) { a[i] = A.getX(j); a[i + 1] = A.getY(j); a[i + 2] = A.getZ(j); } } out.setAttribute(k, new THREE.BufferAttribute(a, 3)); }
  return out; }   // Blender-Modelle (Autos): mit Index und Normalen als Bytes, darum aufgelöst und über getX gelesen
// Volle Stufe der geparkten Autos einer Zelle (Blender-Modell): Grundform je Modell einmal ohne Index vorbereitet, je Auto gedreht, verschoben und
// gefärbt (Bereiche wie autoBlender). Fehlt das Modell noch, der bisherige Weg über vehGeo.
const UMG_AB = new Map();
function umgAutoBasis(kind) { if (UMG_AB.has(kind)) return UMG_AB.get(kind); const A = KUH.A, V = A && ((coarse && A[kind + '_grob']) || A[kind] || A[kind + '_grob']); if (!V) return null;
  const n = V.idx.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), G = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const v = V.idx.getX(i); P[i * 3] = V.pos.getX(v); P[i * 3 + 1] = V.pos.getY(v); P[i * 3 + 2] = V.pos.getZ(v); N[i * 3] = V.nor.getX(v); N[i * 3 + 1] = V.nor.getY(v); N[i * 3 + 2] = V.nor.getZ(v); G[i] = V.reg[v]; }
  const B = { n, P, N, G }; UMG_AB.set(kind, B); return B; }
// Höhe und Neigung parkierter Autos aus den vier Rädern: am Hang, auf der Fahrbahn und mit einem Rad auf dem Trottoir. q.y Mitte, q.na/q.nb Anstieg quer/längs. true, wenn sich etwas geändert hat.
function umgAutoHoehe(c) { let neu = false; for (const q of c.auto) { const s = Math.sin(q.a), co = Math.cos(q.a), l = q.k === 'van' ? 1.8 : 1.42;
    const E = [[-.8, -l], [.8, -l], [-.8, l], [.8, l]].map(([a, b]) => { const x = q.x + co * a + s * b, z = q.z - s * a + co * b, g = H(x, z), t = ground(x, z, g + 1) - g; if (t > .115) return g + Math.min(t, .5); const r = fahrbahnHub(x, z, g + .1); return g + (r ? .1 + r : 0); });
    const y = (E[0] + E[1] + E[2] + E[3]) / 4, na = (E[1] + E[3] - E[0] - E[2]) / 3.2, nb = (E[2] + E[3] - E[0] - E[1]) / (4 * l); if (Math.abs(y - q.y) > .03 || Math.abs(na - (q.na || 0)) > .02 || Math.abs(nb - (q.nb || 0)) > .015) neu = true; q.y = y; q.na = na; q.nb = nb; } return neu; }
function umgAutoArt(q) { if (q.k === 'van') return 'van'; const k = PK_ART[pkAuto(q.x, q.z, 0, 0).k][0]; return k === 'van' || !(KUH.A && (KUH.A[k] || KUH.A[k + '_grob'])) ? 'sedan' : k; }   // Bauart wie in der übrigen Schweiz (src/parken.js), genähert
function umgAutoNah(c) { umgAutoHoehe(c);
  const B = c.auto.map(q => umgAutoBasis(umgAutoArt(q))); let geo;
  if (B.every(Boolean)) { let n = 0; for (const b of B) n += b.n; const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
    c.auto.forEach((q, j) => { const b = B[j], s = Math.sin(q.a), co = Math.cos(q.a), X = q.x - c.x, Z = q.z - c.z;
      const F = [parseInt(umgFarbe(q.f, '#8e9aa3').slice(1), 16), 0x1a2733, 0x1c1e21, 0x121315, 0x9aa0a6, 0xfff3c4, 0xc81e1e, 0xf2f2ee].map(h => { _col.set(h); return [_col.r, _col.g, _col.b]; });
      for (let i = 0; i < b.n; i++, o += 3) { const x = b.P[i * 3], z = b.P[i * 3 + 2], ny = b.N[i * 3 + 1], nx = b.N[i * 3] - q.na * ny, nz = b.N[i * 3 + 2] - q.nb * ny, f = F[b.G[i]] || F[0];
        P[o] = X + co * x + s * z; P[o + 1] = q.y + b.P[i * 3 + 1] + q.na * x + q.nb * z; P[o + 2] = Z - s * x + co * z; N[o] = co * nx + s * nz; N[o + 1] = ny; N[o + 2] = -s * nx + co * nz; C[o] = f[0]; C[o + 1] = f[1]; C[o + 2] = f[2]; } });
    geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); }
  else { const T = c.auto.map(q => { const g = vehGeo(q.k === 'van' ? 'van' : 'sedan', parseInt(umgFarbe(q.f, '#8e9aa3').slice(1), 16)).clone(); g.applyMatrix4(TM(q.x - c.x, q.y, q.z - c.z, 1, 1, 1, 0, q.a, 0)); return g; }); geo = umgVerbinde(T); for (const g of T) g.dispose(); }
  const m = new THREE.Mesh(geo, vehMat); m.position.set(c.x, 0, c.z); m.castShadow = m.receiveShadow = true; m.userData.auto = true; scene.add(m); c.ms.push(m);
  { const n = c.auto.length, P = new Float32Array(n * 12), U = new Float32Array(n * 8), I = [];                                                   // weicher Schatten unter jedem Auto (wie wagenSchatten in src/d_ent.js), als Kind: gleiche Sichtweite wie die Autos
    c.auto.forEach((q, j) => { const v = q.k === 'van', w = (v ? 2.55 : 2.4) / 2, l = (v ? 6.0 : 5.1) / 2, s = Math.sin(q.a), co = Math.cos(q.a), X = q.x - c.x, Z = q.z - c.z;
      [[-w, -l, 0, 0], [w, -l, 1, 0], [w, l, 1, 1], [-w, l, 0, 1]].forEach(([x, z, u, t], k) => { P.set([X + co * x + s * z, q.y + .05 + q.na * x + q.nb * z, Z - s * x + co * z], (j * 4 + k) * 3); U.set([u, t], (j * 4 + k) * 2); }); const b = j * 4; I.push(b, b + 2, b + 1, b, b + 3, b + 2); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(I); m.add(new THREE.Mesh(g, wagenSchMat)); m.userData.frei = () => g.dispose(); }
  return m; }
function umgAutoKante(q, y) { const R = regions.get(RK(Math.floor(q.x / REG), Math.floor(q.z / REG))); if (!R || !R.segs || q.R === R) return; q.R = R;     // Umriss als Kollisionskante (1,5 m hoch), je Region einmal
  const L = q.k === 'van' ? 2.75 : 2.3, W = q.k === 'van' ? 1.05 : .95, fx = Math.sin(q.a), fz = Math.cos(q.a), P = [[L, W], [L, -W], [-L, -W], [-L, W]].map(([l, w]) => [q.x + fx * l + fz * w, q.z + fz * l - fx * w]);
  for (let i = 0; i < 4; i++) regSeg(R, P[i][0], P[i][1], P[(i + 1) % 4][0], P[(i + 1) % 4][1], y + 1.5); }
function umgFrei(c) { if (!c.ms) return; for (const m of c.ms) { scene.remove(m); m.geometry !== umgBuschGeo && m.geometry !== umgHeckeGeo && m.geometry !== umgBlumeGeo && m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); if (m.userData.frei) m.userData.frei(); } c.ms = c.autoLod = null; }
let _umgT = 0;
function updUmgebung(px, pz) { if (!UMG) return; const now = performance.now(); if (now - _umgT < 400) return; _umgT = now; let neu = 0;
  for (const c of UMG.F.values()) { const d = Math.hypot(c.x - px, c.z - pz);
    if (d > UMG_SICHT + 180) { if (c.ms) umgFrei(c); continue; }
    if (d < UMG_SICHT && !c.ms && neu < 3) { const R = regions.get(RK(Math.floor(c.x / REG), Math.floor(c.z / REG))); if (!R || R.state !== 'ready') continue; umgZelle(c); neu++; }
    if (c.autoLod) { const nah = Math.hypot(clamp(px, c.x - UMG_F / 2, c.x + UMG_F / 2) - px, clamp(pz, c.z - UMG_F / 2, c.z + UMG_F / 2) - pz) < 90; if (nah && !c.autoLod[0] && neu < 3) { c.autoLod[0] = umgAutoNah(c); neu++; }
      if (nah && c.autoLod[0] && neu < 3 && !(c.autoT > performance.now())) { c.autoT = performance.now() + 4000; if (umgAutoHoehe(c)) { const m = c.autoLod[0]; scene.remove(m); m.geometry.dispose(); if (m.userData.frei) m.userData.frei(); c.ms.splice(c.ms.indexOf(m), 1); c.autoLod[0] = umgAutoNah(c); neu++; } }   // Trottoirs und Strassen kommen später dazu: Höhe nachführen
      if (c.autoLod[0]) c.autoLod[0].visible = nah; c.autoLod[1].visible = !(nah && c.autoLod[0]); } } }   // geparkte Autos: Blender-Modell bis 90 m vom Zellrand, dahinter Quader
