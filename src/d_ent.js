/* ============================================================ Fahrzeuge */
const VT = {
  sedan:   { name: 'Limousine',    max: 46, acc: 13, brake: 30, turn: 2.4, grip: 7, off: .55, L: 4.5, rad: 1.5, camD: 9.5, camH: 2.6, reach: 4.2 },
  kompakt: { name: 'Kompaktwagen', max: 45, acc: 13, brake: 30, turn: 2.5, grip: 7, off: .55, L: 4.26, rad: 1.45, camD: 9.3, camH: 2.6, reach: 4.1 },
  kombi:   { name: 'Kombi',        max: 46, acc: 13, brake: 30, turn: 2.35, grip: 7, off: .6, L: 4.7, rad: 1.5, camD: 9.7, camH: 2.6, reach: 4.3 },
  klein:   { name: 'Kleinwagen',   max: 40, acc: 11, brake: 28, turn: 2.7, grip: 7, off: .5,  L: 3.6, rad: 1.3, camD: 8.8, camH: 2.6, reach: 3.9 },
  cross:   { name: 'Crossover',    max: 43, acc: 12, brake: 29, turn: 2.3, grip: 7, off: .75, L: 4.5, rad: 1.5, camD: 9.9, camH: 2.8, reach: 4.2 },
  sport:   { name: 'Sportwagen',   max: 68, acc: 22, brake: 38, turn: 2.6, grip: 8, off: .4,  L: 4.5, rad: 1.5, camD: 9.5, camH: 2.3, reach: 4.2 },
  suv:     { name: 'Geländewagen', max: 40, acc: 12, brake: 28, turn: 2.2, grip: 7, off: .9,  L: 4.7, rad: 1.6, camD: 10.5, camH: 3.0, reach: 4.4 },
  bus:     { name: 'Alpenbus',     max: 28, acc: 6,  brake: 20, turn: 1.5, grip: 8, off: .5,  L: 11,  rad: 2.5, camD: 19, camH: 5.2, reach: 7.5 },
  van:     { name: 'Lieferwagen',  max: 38, acc: 10, brake: 26, turn: 2.2, grip: 7, off: .6,  L: 5.4, rad: 1.6, camD: 10.5, camH: 3.0, reach: 4.4 },
  truck:   { name: 'Lastwagen',    max: 25, acc: 5,  brake: 18, turn: 1.4, grip: 8, off: .4,  L: 10,  rad: 2.4, camD: 17, camH: 5.0, reach: 7.0 },
  velo:    { name: 'Velo',         max: 12, acc: 3,  brake: 8,  turn: 2.6, grip: 9, off: .4,  L: 1.8, rad: .5,  camD: 6,  camH: 2.2, reach: 2.5 },
  moto:    { name: 'Motorrad',     max: 50, acc: 16, brake: 30, turn: 2.8, grip: 8, off: .4,  L: 2.2, rad: .6,  camD: 6.5, camH: 2.2, reach: 2.6 },
  tractor: { name: 'Traktor',      max: 12, acc: 6,  brake: 20, turn: 2.0, grip: 9, off: 1,   L: 3.6, rad: 1.5, camD: 9.5, camH: 3.2, reach: 4.2 },
  heli:    { name: 'Helikopter',   max: 62, acc: 0,  brake: 0,  turn: 1.7, grip: 0, off: 1,   L: 9,   rad: 2.2, camD: 17, camH: 3.5, reach: 5.5, heli: true }
};
const PAINT = [0xc0c5c9, 0x1d1f22, 0xf2f2f0, 0x9b1c1c, 0x1f4e8c, 0x2d6a4f, 0x8e9aa3, 0xd9a400];
// Spezialfahrzeuge je Charakter (Platzhalter, bis die echten Modelle feststehen)
const SPECIAL = [
  [{ id: 's1a', name: 'Spezial 1 · Sport', base: 'sport', paint: 0x15171a, stripe: 0xda291c, boost: 1.18 }, { id: 's1b', name: 'Spezial 1 · Gelände', base: 'suv', paint: 0x1f4e8c, stripe: 0xf2f2f0, boost: 1.15 }],
  [{ id: 's2a', name: 'Spezial 2 · Sport', base: 'sport', paint: 0xb3261e, stripe: 0xf2f2f0, boost: 1.18 }, { id: 's2b', name: 'Spezial 2 · Limousine', base: 'sedan', paint: 0xf2f2f0, stripe: 0x15171a, boost: 1.2 }]
];
const geoCache = new Map();
const VL_NEU = { kompakt: ['sedan', 1, 1.04, .94, .71, 2.16, .62, 2.14], kombi: ['sedan', 1.01, 1.04, 1.03, .72, 2.37, .64, 2.36], klein: ['sedan', .91, 1.06, .79, .73, 1.82, .55, 1.8], cross: ['suv', .96, .96, .955, .87, 2.28, .64, 2.24] };   // [Grundform, Streckung x, y, z, Lampen wie VL]
const VL = {};                                                                // Lage der Lampen je Fahrzeugart [Höhe, halbe Länge, seitlich] (aus vehGeo)
function vehGeo(kind, paint, stripe, fern) {             // fern: Velo und Motorrad ab 30 m in der groben Stufe
  const key = kind + paint + (stripe || '') + (fern ? '|f' : ''); if (geoCache.has(key)) return geoCache.get(key);
  const P = [], gl = 0x1a2733, dk = 0x1c1e21, B = (...a) => P.push(box(...a));
  const wheels = (r, w, x, zf, zr, rr = r) => { for (const sx of [-1, 1]) { P.push([new THREE.CylinderGeometry(r, r, w, 12), 0x121315, TM(sx * x, r, zf, 1, 1, 1, 0, 0, Math.PI / 2)], [new THREE.CylinderGeometry(rr, rr, w * (rr > r ? 1.5 : 1), 12), 0x121315, TM(sx * x, rr, zr, 1, 1, 1, 0, 0, Math.PI / 2)], [new THREE.CylinderGeometry(r * .55, r * .55, w + .02, 8), 0x9aa0a6, TM(sx * x, r, zf, 1, 1, 1, 0, 0, Math.PI / 2)], [new THREE.CylinderGeometry(rr * .55, rr * .55, w * (rr > r ? 1.5 : 1) + .02, 8), 0x9aa0a6, TM(sx * x, rr, zr, 1, 1, 1, 0, 0, Math.PI / 2)]); } };
  let LP = null; const lights = (y, z, x = .62) => { LP = [y, z, x]; };                     // Lampen erst nach der Karosserie setzen (an deren gemessene Vorder- und Hinterkante)
  // Karosserie aus der Seitenansicht (Profil z, y über die Breite extrudiert, Kanten gerundet): Unterbau in Wagenfarbe, Fensterband, Dach, B-Säule
  const K = (pts, w, col, bev = .06) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))), { depth: Math.max(.02, w - 2 * bev), bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 3 }); g.translate(0, 0, -(w - 2 * bev) / 2); g.rotateY(-Math.PI / 2); g.computeVertexNormals(); P.push([g, col]); };
  if (kind === 'sedan') { K([[-2.2, .34], [2.18, .34], [2.26, .55], [2.18, .8], [1.15, .93], [-1.45, .97], [-2.18, .91], [-2.27, .6]], 1.8, paint); K([[1.12, .93], [.42, 1.36], [-.8, 1.36], [-1.43, .97]], 1.6, gl, .04); K([[.45, 1.34], [.38, 1.42], [-.78, 1.42], [-.84, 1.34]], 1.64, paint, .03);
    B(1.64, .4, .09, 0, 1.16, -.18, paint); B(1.86, .2, .14, 0, .44, 2.22, dk); B(1.86, .2, .14, 0, .44, -2.22, dk); B(1.88, .1, 4.3, 0, .38, 0, dk); lights(.72, 2.2); wheels(.34, .26, .86, 1.42, -1.42); if (stripe) { B(.46, .02, 1.32, 0, .945, 1.5, stripe); B(.46, .02, .9, 0, .945, -1.75, stripe); B(.46, .02, 1.8, 0, 1.54, -.25, stripe); } }
  else if (kind === 'sport') { K([[-2.18, .28], [2.22, .28], [2.3, .44], [2.2, .63], [.95, .8], [-1.6, .85], [-2.18, .8], [-2.27, .5]], 1.9, paint); K([[.92, .8], [.12, 1.18], [-.88, 1.18], [-1.58, .85]], 1.62, gl, .04); K([[.14, 1.16], [.07, 1.23], [-.84, 1.23], [-.92, 1.16]], 1.66, paint, .03);
    B(1.96, .16, .14, 0, .36, 2.2, dk); B(1.96, .16, .14, 0, .36, -2.2, dk); B(1.7, .06, .36, 0, .98, -2.05, paint); B(.08, .22, .2, -.7, .86, -2.05, dk); B(.08, .22, .2, .7, .86, -2.05, dk); lights(.54, 2.2, .66); wheels(.33, .3, .88, 1.4, -1.38); if (stripe) { B(.5, .02, 1.5, 0, .752, 1.38, stripe); B(.5, .02, .8, 0, .752, -1.7, stripe); B(.5, .02, 1.05, 0, 1.2, -.35, stripe); } }
  else if (kind === 'suv') { K([[-2.3, .48], [2.28, .48], [2.36, .72], [2.3, 1.06], [1.3, 1.2], [-2.15, 1.22], [-2.33, 1.15], [-2.37, .72]], 1.92, paint); K([[1.26, 1.2], [.66, 1.66], [-2.04, 1.66], [-2.14, 1.22]], 1.74, gl, .04); K([[.69, 1.64], [.63, 1.74], [-2.04, 1.74], [-2.1, 1.64]], 1.78, paint, .03);
    B(1.78, .44, .09, 0, 1.44, -.5, paint); B(.06, .05, 2.5, -.72, 1.79, -.7, dk); B(.06, .05, 2.5, .72, 1.79, -.7, dk); B(2.0, .26, .16, 0, .6, 2.32, dk); B(2.0, .26, .16, 0, .6, -2.32, dk); B(1.98, .14, 4.5, 0, .5, 0, dk); lights(.98, 2.3, .68); wheels(.43, .3, .9, 1.5, -1.5); if (stripe) { B(.5, .02, 1.1, 0, 1.325, 1.7, stripe); B(1.98, .1, 4.72, 0, 1.0, 0, stripe); } }
  else if (kind === 'van') { B(2.0, 1.85, 4.2, 0, 1.43, -.55, paint); B(1.98, .95, 1.15, 0, .98, 2.08, paint); B(1.86, .8, .08, 0, 1.92, 1.56, gl); B(2.02, .55, .9, 0, 1.95, 1.0, gl); B(2.04, .24, 5.34, 0, .46, -.05, dk); lights(.98, 2.66, .74); wheels(.38, .28, .9, 1.75, -1.85); }   // Lieferwagen, Wohnmobil (nur stehend im Fokusgebiet)
  else if (kind === 'bus') { const post = !(paint > 0) || paint === 0xf4c400, kb = post ? 0xf4c400 : 0xf2f2f0;   // Postauto gelb mit rotem Band, Stadtbus weiss mit Sockel und Band in der Stadtfarbe (genähert)
    if (!post) B(2.53, .62, 11.03, 0, .95, 0, paint); B(2.5, 2.5, 11, 0, 1.85, 0, kb); B(2.54, .95, 10.2, 0, 2.3, -.1, gl); B(2.3, .9, .1, 0, 2.3, 5.5, gl); B(2.52, .12, 11.02, 0, 3.1, 0, 0xf6f6f2); B(2.54, .16, 11.02, 0, 1.2, 0, post ? 0xc62828 : paint); B(2.52, .3, 11.04, 0, .62, 0, dk); lights(.95, 5.5, .9); wheels(.5, .34, 1.1, 3.7, -3.4); }
  else if (kind === 'velo') { const R = 0x18191b, haut = 0xe6b594; for (const z of [.55, -.5]) P.push([new THREE.TorusGeometry(.33, .025, 6, 20), R, TM(0, .35, z, 1, 1, 1, 0, Math.PI / 2, 0)]);   // Velo mit Fahrer (genähert): Räder,
    B(.04, .04, 1.0, 0, .62, 0, paint); B(.04, .5, .04, 0, .58, -.28, paint); B(.04, .05, .5, 0, .86, .22, paint); B(.5, .04, .04, 0, 1.05, .5, R); B(.12, .05, .22, 0, .92, -.3, R);   // Rahmen, Lenker, Sattel
    B(.3, .55, .2, 0, 1.3, -.12, paint); B(.12, .12, .3, 0, 1.52, .08, haut); B(.2, .22, .22, 0, 1.72, -.05, haut); B(.22, .1, .26, 0, 1.84, -.05, 0x2a2d33);   // Oberkörper (vorgeneigt), Arme, Kopf, Helm
    for (const s of [-1, 1]) { B(.11, .42, .12, s * .1, .82, -.12, 0x23262b); B(.1, .4, .1, s * .1, .5, .05, 0x23262b); } }                                        // Beine
  else if (kind === 'moto') { const R = 0x18191b, J = 0x22252a, HO = 0x1f2126;                                                                                   // Motorrad mit Fahrer (genähert): Räder, Motor, Tank, Sitz, Verkleidung
    for (const z of [.72, -.68]) P.push([new THREE.CylinderGeometry(.31, .31, .14, 14), 0x121315, TM(0, .31, z, 1, 1, 1, 0, 0, Math.PI / 2)]);
    B(.36, .34, .55, 0, .48, 0, 0x2b2e33); B(.06, .6, .06, 0, .64, .7, 0x9aa0a6); B(.34, .22, .5, 0, .86, .22, paint); B(.3, .1, .6, 0, .82, -.28, 0x141414); B(.22, .1, .45, 0, .8, -.72, paint);
    B(.3, .3, .2, 0, 1.0, .82, paint); B(.7, .04, .04, 0, 1.08, .62, R); B(.08, .08, .7, .2, .38, -.35, 0x8d9296); B(.16, .12, .05, 0, 1.0, .93, 0xfff3c4); B(.14, .08, .04, 0, .86, -.95, 0xc81e1e);   // Lenker, Auspuff, Lampen
    B(.38, .55, .26, 0, 1.28, -.05, J); for (const sx of [-.2, .2]) { B(.1, .1, .45, sx, 1.2, .3, J); B(.13, .13, .45, sx * .85, .9, -.05, HO); B(.12, .42, .12, sx, .6, .12, HO); }   // Fahrer: Oberkörper, Arme, Beine
    B(.26, .28, .3, 0, 1.68, .08, paint); B(.22, .1, .02, 0, 1.68, .24, 0x111418); VL.moto = [1.0, .97, 0, .97]; }                                                // Helm mit Visier; Nachtlicht vorn und hinten in der Mitte
  else if (kind === 'truck') { B(2.45, 2.45, 2.1, 0, 1.75, 3.85, paint); B(2.3, .95, .08, 0, 2.35, 4.91, gl); B(2.47, .7, 1.2, 0, 2.3, 3.9, gl); B(2.5, .34, 2.14, 0, .62, 3.85, dk);   // Lastwagen: Kabine mit Scheiben,
    B(2.5, 2.8, 7.1, 0, 2.5, -.85, 0xe9e9e5); B(2.52, .12, 7.12, 0, 1.15, -.85, paint); B(2.0, .5, 9.6, 0, .78, -.2, dk); B(2.3, .18, .1, 0, .7, -4.45, 0xc81e1e);   // Kofferaufbau weiss mit Zierstreifen, Fahrgestell
    lights(.95, 4.9, .95); wheels(.52, .34, 1.08, 3.55, -2.6); wheels(.52, .34, 1.08, -3.85, -3.85); }                                                     // (Masse genähert)
  else if (kind === 'tractor') { B(1.0, .8, 2.3, 0, 1.25, .75, paint); B(1.3, .5, 1.5, 0, 1.0, -.7, paint); P.push([taperBox(1.34, 1.25, 1.4, .88, .85), gl, TM(0, 1.9, -.75)]); B(1.2, .07, 1.25, 0, 2.55, -.75, paint); B(.12, 1.0, .12, .38, 2.1, 1.3, dk); B(.9, .3, .1, 0, 1.2, 1.92, 0xfff3c4); wheels(.48, .3, .72, 1.35, -.75, .85); }
  else if (kind === 'heli') { P.push([new THREE.SphereGeometry(1, 14, 10), paint, TM(0, 1.75, .4, 1.15, 1.15, 2.1)], [new THREE.SphereGeometry(1, 12, 8), gl, TM(0, 1.9, 1.35, 1.0, .92, 1.25)]); B(.34, .34, 4.4, 0, 2.05, -3.4, paint); B(.1, 1.3, .7, 0, 2.6, -5.4, 0xf2f2f0); B(1.5, .08, .5, 0, 2.2, -5.2, 0xf2f2f0); B(.5, .5, .5, 0, 2.95, .2, dk); B(.1, .1, 3.4, -1.0, .06, .4, dk); B(.1, .1, 3.4, 1.0, .06, .4, dk); for (const sx of [-1, 1]) for (const z of [-.5, 1.3]) B(.07, .9, .07, sx * .95, .5, z, dk); B(2.34, .22, .5, 0, 1.75, .3, 0xf2f2f0); }
  if (LP) { const [y, z, x] = LP, g0 = merge(P); g0.computeBoundingBox(); const zf = Math.max(z, g0.boundingBox.max.z - .02), zr = Math.max(z, -g0.boundingBox.min.z - .02); g0.dispose();   // sonst stecken sie in der Kantenrundung
    VL[kind] = [y, zf + .04, x, zr + .04]; for (const sx of [-x, x]) { B(.42, .15, .08, sx, y, zf, 0xfff3c4); B(.42, .13, .08, sx, y + .03, -zr, 0xc81e1e); } }
  if (VL_NEU[kind]) { const AB = autoBlender(kind, paint, stripe, fern), [b, x, y, z, ...L] = VL_NEU[kind], g = AB || vehGeo(b, paint).clone().scale(x, y, z); VL[kind] = L; if (AB) geoCache.set(key, g); return g; }   // Bauarten nur aus Blender; bis das Modell da ist, die gestreckte Grundform
  const AB = autoBlender(kind, paint, stripe, fern); if (AB) { geoCache.set(key, AB); return AB; }   // Karosserie aus Blender (Lampenlagen VL wie oben aus den alten Massen)
  const g = merge(P); geoCache.set(key, g); return g;
}
function autoBlender(kind, paint, stripe, fern) {             // Limousine, SUV, Sportwagen, Lieferwagen, Bus, Lastwagen, Traktor aus Blender (modelle/auto.glb, pipeline/blender/auto.py): Lack, Glas, dunkle Teile, Reifen, Felge, Scheinwerfer, Rücklicht, Kennzeichen, Streifen
  if (kind === 'velo' || kind === 'moto') return zweiradBlender(kind, paint, fern);
  if (kind === 'heli') return KUH.Heli ? tierGeo(KUH.Heli, 'heli', [paint, 0x1a2733, 0x1c1e21, 0xf2f2f0, 0x9aa0a6, 0x202225]) : null;   // Helikopter aus Blender (modelle/heli.glb, pipeline/blender/heli.py): Lack, Glas, dunkel, weiss, Kufen, Rotor
  if (!KUH.A || !(KUH.A[kind] || KUH.A[kind + '_grob'])) return null;
  if (kind === 'bus') { const post = !(paint > 0) || paint === 0xf4c400, kb = post ? 0xf4c400 : 0xf2f2f0;                     // Postauto gelb mit rotem Band, Stadtbus weiss mit Sockel und Band in der Stadtfarbe
    return tierGeo(KUH.A, 'bus', [kb, 0x1a2733, 0x1c1e21, 0x121315, 0x9aa0a6, 0xfff3c4, 0xc81e1e, 0xf2f2ee, post ? 0xc62828 : paint, post ? kb : paint, 0xf6f6f2]); }
  return tierGeo(KUH.A, kind, [paint, 0x1a2733, 0x1c1e21, 0x121315, 0x9aa0a6, 0xfff3c4, 0xc81e1e, 0xf2f2ee, stripe || paint, paint, kind === 'truck' ? 0xe9e9e5 : paint]); }   // Lastwagen: Kofferaufbau weiss
const ZWEIRAD_SITZ = {                                     // wie SITZ in pipeline/blender/zweirad.py: Sattel (y oben, z Mitte), Pedale bzw. Fussrasten (x, y, z), Griffe (x, y, z), Vorneigung des Rumpfs
  velo: { sattel: [.94, -.26], fuss: [[.15, .41, -.18], [-.15, .17, .06]], griff: [.27, 1.0, .25], neigung: .4 },
  moto: { sattel: [.83, -.25], fuss: [[.17, .39, -.14], [-.17, .39, -.14]], griff: [.31, 1.06, .355], neigung: .3 } };
function zweiradHaltung(P, S) {                           // Fahrer: Hüfte auf den Sattel, Rumpf vorgeneigt, Beine und Arme als zwei Glieder zum Ziel gebeugt (Knie nach vorn, Ellbogen nach unten hinten). Gibt Lage und Neigung des Kopfs zurück
  const n = S.neigung, hy = S.sattel[0] + .1, hz = S.sattel[1] + .05; P.hips.position.set(0, hy, hz); P.hips.rotation.x = n;
  const glied = (L1, L2, ry, rz, ty, tz, knie) => { const dy = ty - ry, dz = tz - rz, D = Math.min(Math.hypot(dy, dz), (L1 + L2) * .999), aT = Math.atan2(-dz, -dy),   // Winkel 0 = hängend, positiv = nach hinten
      al = Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)), be = Math.acos(clamp((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -1, 1)), a1 = aT + (knie ? -al : al);
    return [a1, a1 + (knie ? 1 : -1) * (Math.PI - be)]; };
  for (const [fx, fy, fz] of S.fuss) { const s = fx > 0 ? 'L' : 'R'; let a1 = 0, a2 = 0;   // Fussballen auf das Pedal: der Fuss dreht mit dem Unterschenkel, darum dreimal nachgerechnet
    for (let k = 0; k < 3; k++) { const oy = -.05 * Math.cos(a2) - .08 * Math.sin(a2), oz = -.05 * Math.sin(a2) + .08 * Math.cos(a2); [a1, a2] = glied(.45, .41, hy, hz, fy - oy, fz - oz, true); }
    P['leg' + s].rotation.set(a1 - n, 0, Math.sign(fx) * Math.atan2(Math.abs(fx) - .095, .7)); P['shin' + s].rotation.x = a2 - a1; }
  const [gx, gy, gz] = S.griff, sy = hy + .535 * Math.cos(n), sz = hz + .535 * Math.sin(n);   // Schultergelenk .535 über dem Hüftgelenk
  for (const s of ['L', 'R']) { const [a1, a2] = glied(.30, .345, sy, sz, gy, gz, false); P['arm' + s].rotation.set(a1 - n, 0, (s === 'L' ? 1 : -1) * Math.atan2(gx - .2, .55)); P['fore' + s].rotation.x = a2 - a1; }
  return new THREE.Matrix4().makeTranslation(0, hy + .808 * Math.cos(n) - .006 * Math.sin(n), hz + .808 * Math.sin(n) + .006 * Math.cos(n)).multiply(new THREE.Matrix4().makeRotationX(n)); }   // Schädelmitte der Figur
function geoVereinen(T) {                                 // indizierte Geometrien (Lage, Normale, Farbe) zu einer, je Teil mit eigener Matrix
  let n = 0, ni = 0; for (const [g] of T) { n += g.attributes.position.count; ni += g.index.count; }
  const po = new Float32Array(n * 3), no = new Float32Array(n * 3), co = new Float32Array(n * 3), ix = new Uint32Array(ni), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let o = 0, oi = 0;
  for (const [g, m] of T) { const A = g.attributes, I = g.index; if (m) nm.getNormalMatrix(m); for (let i = 0; i < I.count; i++) ix[oi++] = I.getX(i) + o;
    for (let i = 0; i < A.position.count; i++, o++) { v.fromBufferAttribute(A.position, i); if (m) v.applyMatrix4(m); po[o * 3] = v.x; po[o * 3 + 1] = v.y; po[o * 3 + 2] = v.z;
      v.fromBufferAttribute(A.normal, i); if (m) v.applyMatrix3(nm).normalize(); no[o * 3] = v.x; no[o * 3 + 1] = v.y; no[o * 3 + 2] = v.z; co[o * 3] = A.color.getX(i); co[o * 3 + 1] = A.color.getY(i); co[o * 3 + 2] = A.color.getZ(i); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(po, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3)); g.setAttribute('color', new THREE.BufferAttribute(co, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); return g; }
function zweiradBlender(kind, paint, fern) {              // Velo und Motorrad aus Blender (modelle/zweirad.glb, pipeline/blender/zweirad.py) mit Fahrer aus der Menschenfigur und Helm. fern: grobe Stufe
  const Z = KUH.Z, S = ZWEIRAD_SITZ[kind]; if (!Z || !S || !(Z[kind] || Z[kind + '_grob']) || !MENSCH.V) return null; const sfx = fern && Z[kind + '_grob'] ? '_grob' : '';
  const velo = kind === 'velo', h = Math.imul(((paint || 0) >>> 0) ^ 0x5bd1e995, 0x9e3779b1) >>> 0, wahl = (L, k) => L[(h >>> (k * 4)) % L.length];   // Kleidung fest je Lackfarbe (genähert, gestreut)
  const st = velo ? { skin: wahl([0xe0b090, 0xd9a47c, 0xb07a52, 0xf0c8a8], 0), hair: wahl([0x3a2a1e, 0x6b4a2e, 0x1e1a18, 0xb89060], 2), top: wahl([0x2b4a7a, 0xb8352b, 0x3c6e47, 0xe0d8c8, 0x2a2d33, 0xd9a23a], 3),
      bottom: wahl([0x2e3a52, 0x23262b, 0x5a5048], 4), shoes: wahl([0x1e1f21, 0xe8e8e4, 0x5a3a28], 5), long: (h >>> 24) % 3 === 0 }
    : { skin: 0x222324, hair: 0x222324, top: wahl([0x1d1f22, 0x3a3f47, 0x4a3426, 0x2b3a55], 2), bottom: wahl([0x2a2e36, 0x1f2124, 0x3b3f45], 4), shoes: 0x161616 };   // Motorrad: Jacke, Hose, Handschuhe (Haut = Handschuhe, der Kopf steckt im Helm)
  const rad = tierGeo(Z, kind + sfx, velo ? [paint, 0x1b1c1e, 0xb5b9bd, 0x1f2023, 0xfff3c4, 0xc81e1e, 0xf2f2ee, 0x2b2d31] : [paint, 0x121315, 0x9aa0a6, 0x26282c, 0xfff3c4, 0xc81e1e, 0xf2f2ee, paint]);
  let kopf = null; const fahrer = menschStatisch(st, P => { kopf = zweiradHaltung(P, S); return null; }, coarse || fern ? '_fern' : '_grob');
  const helm = tierGeo(Z, 'helm_' + kind + sfx, [velo ? wahl([0xf2f2ee, 0x2a2d33, 0xc8302a, 0x2f6fb0, 0x8fc23a], 7) : paint, 0, 0, 0x2a2d33, 0, 0, 0, 0, 0x111418]);
  if (!rad || !fahrer || !helm) return null;
  if (!velo) VL.moto = [.92, .59, 0, .945];                // Nachtlichter an Scheinwerfer und Rücklicht des Modells
  return geoVereinen([[rad], [fahrer], [helm, kopf]]); }
/* Lack, Glas und Felgen spiegeln die Umgebung (genähert): oben der Himmel (skyU), am Horizont eine dunkle, zackige Zeile aus Häusern und Bäumen, unten die Strasse; flach gesehen stärker (Fresnel).
   Was Glas, Felge, Reifen oder dunkler Kunststoff ist, erkennt der Shader an der festen Farbe des Bereichs (autoBlender), alles Übrige gilt als Lack. */
const vehMat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x555555 });
vehMat.onBeforeCompile = sh => { const L = h => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(6)}, ${c.g.toFixed(6)}, ${c.b.toFixed(6)})`; }; sh.uniforms.vsTop = skyU.top; sh.uniforms.vsHor = skyU.hor;
  sh.fragmentShader = 'uniform vec3 vsTop, vsHor;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
    #define VS(c) step(distance(vColor, c), .0008)
    { float gl = VS(${L(0x1a2733)}), fe = VS(${L(0x9aa0a6)}), lv = VS(${L(0xfff3c4)}), ma = max(VS(${L(0x121315)}), VS(${L(0x1c1e21)}));   // Glas, Felge, Reifen und Kunststoff
      if (ma > .5) outgoingLight = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * 3.4 + reflectedLight.directSpecular * .35;   // Gummi und Kunststoff: dunkelgrau statt schwarz, matt
      else { vec3 vd = normalize(vViewPosition), rf = reflect(-vd, normal), rw = vec3(dot(rf, viewMatrix[0].xyz), dot(rf, viewMatrix[1].xyz), dot(rf, viewMatrix[2].xyz));
        float az = atan(rw.z, rw.x) * 3.8197186, a0 = floor(az), h0 = fract(sin(a0 * 12.9898 + 4.1) * 43758.5453), h1 = fract(sin((a0 + 1.0) * 12.9898 + 4.1) * 43758.5453), zeile = .05 + .20 * mix(h0, h1, smoothstep(.35, .65, fract(az)));
        vec3 him = mix(vsHor, vsTop, clamp(rw.y * 1.5, 0.0, 1.0)), um = mix(vsHor * vec3(.20, .215, .19), him, smoothstep(zeile - .03, zeile + .05, rw.y)); um = mix(vsHor * vec3(.27, .27, .26), um, smoothstep(-.10, .02, rw.y));
        float fr = pow(1.0 - clamp(dot(normal, vd), 0.0, 1.0), 5.0), f = mix(mix(.06 + .60 * fr, .10 + .80 * fr, max(gl, lv)), .42, fe);
        outgoingLight *= mix(vec3(1.0), vec3(.40, .43, .50), lv);                                                // ausgeschalteter Scheinwerfer: klares Glas vor silbernem Grund statt gelbem Feld
        outgoingLight = mix(outgoingLight, um * mix(vec3(1.0), vec3(.9, .93, .96), fe), f); } }
    #include <opaque_fragment>`); };
vehMat.customProgramCacheKey = () => 'fahrzeug4';
const shadowTex = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 4, 32, 32, 31); gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(.7, 'rgba(0,0,0,.34)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 });
const shadowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const rotorGeo = merge([box(10.4, .06, .4, 0, 0, 0, 0x202225), box(.4, .06, 10.4, 0, 0, 0, 0x202225)]);
let ROTOR_B = null; function rotorGeoAkt() { if (!ROTOR_B && KUH.Heli) ROTOR_B = tierGeo(KUH.Heli, 'heli_rotor', [0x202225, 0, 0x2a2d30, 0, 0, 0x202225]); return ROTOR_B || rotorGeo; }   // Hauptrotor aus Blender, sonst zwei Balken
// Weicher Schatten unter Fahrzeugen in ihrer Form (Rechteck mit weichem Rand): der dunkle Spalt unter dem Wagen, den die Sonnenschatten allein nicht zeigen. Gilt mit und ohne Sonnenschatten.
const wagenSchTex = canvasTex(64, 128, g => { const im = g.createImageData(64, 128), s = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let j = 0; j < 128; j++) for (let i = 0; i < 64; i++) { const x = Math.abs(i - 31.5) / 32, y = Math.abs(j - 63.5) / 64, k = (j * 64 + i) * 4; im.data[k + 3] = 255 * .72 * (1 - s(.62, 1, x)) * (1 - s(.8, 1, y)); } g.putImageData(im, 0, 0); });
const wagenSchMat = new THREE.MeshBasicMaterial({ map: wagenSchTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 });
const WAGEN_B = { bus: 2.5, truck: 2.5, velo: .5, moto: .6, tractor: 1.7, van: 2.0 };
function wagenSchForm(sh, kind) { sh.scale.set((WAGEN_B[kind] || 1.85) + .55, 1, VT[kind].L * 1.02 + .5); }
function wagenSchatten(kind) { const sh = new THREE.Mesh(shadowGeo, wagenSchMat); wagenSchForm(sh, kind); sh.position.y = .07; return sh; }
const vehicles = [], blobs = [];
function spawnVehicle(kind, x, z, a, paint, opt) {
  opt = opt || {}; const t = opt.t || VT[kind], g = new THREE.Group(), body = new THREE.Mesh(vehGeo(kind, paint, opt.stripe), vehMat); body.castShadow = true; g.add(body);
  let sh; if (t.heli) { sh = new THREE.Mesh(shadowGeo, shadowMat); sh.scale.set(3.2, 1, t.L * 1.25); sh.position.y = .07; blobs.push(sh); } else sh = wagenSchatten(kind); g.add(sh);
  const v = { kind, t, g, x, z, y: 0, a, vx: 0, vz: 0, vy: 0, driver: null, grounded: true, awake: true, q: new THREE.Quaternion(), rotor: null, rs: 0, sh, tilt: 0, roll: 0, keep: !!opt.keep, sid: opt.sid || null, reg: opt.reg || null };
  if (t.heli) { v.rotor = new THREE.Mesh(rotorGeoAkt(), vehMat); v.rotor.position.set(0, 3.25, .2); g.add(v.rotor); }
  v.q.setFromAxisAngle(_v.set(0, 1, 0), a); g.quaternion.copy(v.q); v.y = ground(x, z, 1e9); g.position.set(x, v.y, z); scene.add(g); vehicles.push(v); return v;
}
function removeVehicle(v) { const i = vehicles.indexOf(v); if (i >= 0) vehicles.splice(i, 1); scene.remove(v.g); if (v.eigen) v.g.children[0].geometry.dispose(); const b = blobs.indexOf(v.sh); if (b >= 0) blobs.splice(b, 1); }
const _f = new THREE.Vector3(), _l = new THREE.Vector3(), _u = new THREE.Vector3(), _bm = new THREE.Matrix4(), _tq = new THREE.Quaternion();
function updVehicle(v, dt, inp) {
  const T = v.t; if (T.heli) return updHeli(v, dt, inp);
  const st = inp ? inp.ix : 0, thr = inp && !v.kaputt ? inp.iy : 0, hb = inp ? inp.hb : true;   // Totalschaden: Motor aus
  let fx = Math.sin(v.a), fz = Math.cos(v.a), vf = v.vx * fx + v.vz * fz;
  if (v.grounded) { const sp = Math.abs(vf); v.a -= st * T.turn * Math.min(1, sp / 5) / (1 + sp / 42) * dt * (vf >= 0 ? 1 : -1); fx = Math.sin(v.a); fz = Math.cos(v.a); }
  vf = v.vx * fx + v.vz * fz; let vl = -v.vx * fz + v.vz * fx;
  const onRoad = !!nearRoad(v.x, v.z, 7, 11, false), maxS = T.max * (onRoad ? 1 : Math.max(T.off, .7)) * (1 - (v.schaden || 0) * .45);
  if (v.grounded) {
    if (thr > 0) vf += (vf < -0.5 ? T.brake : T.acc * (1 - Math.pow(clamp(vf / maxS, 0, 1), 2))) * thr * dt;
    else if (thr < 0) vf += (vf > 0.5 ? T.brake : T.acc * .6 * (1 - clamp(-vf / (maxS * .3), 0, 1))) * thr * dt;
    vf -= vf * (0.12 + (Math.abs(vf) > maxS ? 1.6 : 0)) * dt; if (!thr) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 3 * dt);
    if (hb) vf -= Math.sign(vf) * Math.min(Math.abs(vf), T.brake * .8 * dt);
    const Lh = T.L * .4, slope = (ground(v.x + fx * Lh, v.z + fz * Lh, v.y + 1) - ground(v.x - fx * Lh, v.z - fz * Lh, v.y + 1)) / (2 * Lh); vf -= 16 * clamp(slope, -.6, .6) * dt * (hb && Math.abs(vf) < 1 ? 0 : 1);
    vl *= Math.exp(-(hb && inp ? 1.5 : T.grip * (onRoad ? 1 : .7)) * dt);
  }
  v.vx = fx * vf - fz * vl; v.vz = fz * vf + fx * vl;
  const steps = clamp(Math.ceil(Math.hypot(v.vx, v.vz) * dt / .9), 1, 5), h = dt / steps; let nx = v.x, nz = v.z;
  for (let s = 0; s < steps; s++) {
    const px = nx, pz = nz; nx += v.vx * h; nz += v.vz * h;
    for (const o of [T.L * .28, -T.L * .28]) { if (collide(nx + fx * o, nz + fz * o, T.rad * .8, v.y + .5, px + fx * o, pz + fz * o)) { nx = hit.x - fx * o; nz = hit.z - fz * o; const vn = v.vx * hit.nx + v.vz * hit.nz; if (vn < 0) { v.vx -= vn * hit.nx * 1.25; v.vz -= vn * hit.nz * 1.25; v.vx *= .82; v.vz *= .82; if (vn < -6 && v.driver) bump(); if (vn < -4) beschaedige(v, (-vn - 4) / 16, hit.x - hit.nx * T.rad * .8, hit.z - hit.nz * T.rad * .8, v.driver === chars[active]); } } }
    if (ZUG.L.length) for (const o of [T.L * .28, -T.L * .28]) { if (zugKreis(nx + fx * o, nz + fz * o, T.rad * .8, v.y + .5)) { nx = hit.x - fx * o; nz = hit.z - fz * o;   // Züge: abprallen, vom fahrenden Zug weggestossen
        const vn = (v.vx - hit.tvx) * hit.nx + (v.vz - hit.tvz) * hit.nz; if (vn < 0) { v.vx -= vn * hit.nx * 1.25; v.vz -= vn * hit.nz * 1.25; if (vn < -6 && v.driver) bump(); if (vn < -4) beschaedige(v, (-vn - 4) / 16, hit.x - hit.nx * T.rad * .8, hit.z - hit.nz * T.rad * .8, v.driver === chars[active]); } } }
    const wl = waterLevel(nx, nz), dep = wl > -1e8 ? wl - ground(nx, nz, v.y + 1) : 0, out = !insideCH(nx, nz);
    if (out || dep > 1.0) { if (v.driver === chars[active]) toast(dep > 1 ? 'Zu tief für dieses Fahrzeug.' : 'Landesgrenze – hier endet die Schweiz.'); v.vx *= -.3; v.vz *= -.3; nx = px; nz = pz; break; }
  }
  for (const o of vehicles) { if (o === v) continue; const dx = nx - o.x, dz = nz - o.z, rr = T.rad + o.t.rad; if (Math.abs(dx) > rr || Math.abs(dz) > rr || Math.abs(o.y - v.y) > 3) continue; const d = Math.hypot(dx, dz); if (d < rr && d > .01) { const ux = dx / d, uz = dz / d; nx = o.x + ux * rr; nz = o.z + uz * rr; const vn = v.vx * ux + v.vz * uz; if (vn < 0) { v.vx -= vn * ux * 1.2; v.vz -= vn * uz * 1.2; if (!o.driver && !o.t.heli) { o.vx += vn * ux * .5; o.vz += vn * uz * .5; o.awake = true; } if (vn < -6 && v.driver) bump();
      if (vn < -3) { const st = (-vn - 3) / 14, mx = (nx + o.x) / 2, mz = (nz + o.z) / 2; beschaedige(v, st, mx, mz, v.driver === chars[active]); beschaedige(o, st, mx, mz, false); } } } }
  v.x = nx; v.z = nz;
  const g = ground(nx, nz, v.y + 1);
  if (v.y > g + 0.06) { v.vy -= 24 * dt; v.y += v.vy * dt; if (v.y <= g) { v.y = g; v.vy = 0; v.grounded = true; } else v.grounded = v.y - g < 0.3; }
  else { v.vy = clamp((g - v.y) / dt, -30, 30); v.y = g; v.grounded = true; }
  if (v.grounded) { const Lh = T.L * .36, Wh = .9, yy = v.y + 1, hF = ground(nx + fx * Lh, nz + fz * Lh, yy), hB = ground(nx - fx * Lh, nz - fz * Lh, yy), hL = ground(nx + fz * Wh, nz - fx * Wh, yy), hR = ground(nx - fz * Wh, nz + fx * Wh, yy);
    _f.set(fx * 2 * Lh, hF - hB, fz * 2 * Lh).normalize(); _l.set(fz * 2 * Wh, hL - hR, -fx * 2 * Wh).normalize(); _u.crossVectors(_f, _l).normalize(); _l.crossVectors(_u, _f); _bm.makeBasis(_l, _u, _f); _tq.setFromRotationMatrix(_bm); v.q.slerp(_tq, Math.min(1, dt * 12)); }
  else { _tq.setFromAxisAngle(_u.set(0, 1, 0), v.a); v.q.slerp(_tq, Math.min(1, dt * 1.5)); }
  v.g.position.set(v.x, v.y + hubGlatt(v, v.driver ? dt : 1, v.grounded), v.z); v.g.quaternion.copy(v.q);
  v.awake = !!v.driver || Math.abs(v.vx) + Math.abs(v.vz) > .05 || !v.grounded;
}
const heliGround = (x, z) => Math.max(ground(x, z, 1e9), waterLevel(x, z) + .1);
function updHeli(v, dt, inp) {
  const T = v.t, on = !!inp, ground = heliGround(v.x, v.z), air = v.y > ground + .25;
  v.rs = lerp(v.rs, on ? 1 : 0, dt * (on ? .9 : .5)); v.rotor.rotation.y += v.rs * 26 * dt;
  let lift = on ? (inp.up ? 1 : 0) - (inp.down ? 1 : 0) : (air ? -.45 : 0); if (v.rs < .75 && lift > 0) lift = 0;
  v.vy = lerp(v.vy, lift * 24, Math.min(1, dt * 2.2));
  const fx = Math.sin(v.a), fz = Math.cos(v.a); let vf = v.vx * fx + v.vz * fz;
  if (on && air) { v.a -= inp.ix * T.turn * dt; vf = lerp(vf, inp.iy * T.max * (inp.iy < 0 ? .4 : 1), Math.min(1, dt * .7)); } else vf = lerp(vf, 0, Math.min(1, dt * (air ? .6 : 5)));
  const nfx = Math.sin(v.a), nfz = Math.cos(v.a); v.vx = nfx * vf; v.vz = nfz * vf;
  let nx = v.x + v.vx * dt, nz = v.z + v.vz * dt, ny = Math.min(v.y + v.vy * dt, 5200);
  if (collide(nx, nz, 2.4, ny + .3)) { nx = hit.x; nz = hit.z; v.vx *= .3; v.vz *= .3; }
  if (!insideCH(nx, nz)) { if (on) toast('Landesgrenze – hier endet die Schweiz.'); nx = v.x; nz = v.z; v.vx = v.vz = 0; }
  const g2 = heliGround(nx, nz); if (ny <= g2) { ny = g2; if (v.vy < 0) v.vy = 0; }
  v.x = nx; v.z = nz; v.y = ny; v.grounded = ny <= g2 + .25;
  v.tilt = lerp(v.tilt, air ? vf / T.max * .3 : 0, dt * 3); v.roll = lerp(v.roll, on && air ? inp.ix * .28 : 0, dt * 3);
  v.g.position.set(nx, ny, nz); v.g.rotation.set(v.tilt, v.a, v.roll, 'YXZ'); v.sh.position.y = g2 - ny + .08; v.sh.visible = ny - g2 < 60 && !sun.castShadow;
  v.awake = on || air || v.rs > .02;
}

/* ============================================================ Menschen */
const humanMat = new THREE.MeshLambertMaterial({ vertexColors: true });
function makeHuman(st) {
  const PS = menschBauen(st); if (PS) return PS;                                     // Figur aus Blender mit Skelett (src/mensch.js), sonst Einzelteile wie bisher
  const g = new THREE.Group(), hips = new THREE.Group(); hips.position.y = .93; g.add(hips);
  const cap = (r, len) => new THREE.CapsuleGeometry(r, len, 4, 10), sph = (r, a = 10, b = 8) => new THREE.SphereGeometry(r, a, b), M = parts => { const m = new THREE.Mesh(merge(parts), humanMat); m.castShadow = true; return m; };
  const up = [[cap(.155, .30), st.top, TM(0, .33, 0, 1.2, 1, .8)], [sph(.17), st.bottom, TM(0, .04, 0, 1.12, .7, .85)], [new THREE.CylinderGeometry(.05, .06, .1, 8), st.skin, TM(0, .68, 0)], [sph(.112, 14, 10), st.skin, TM(0, .81, .005, .92, 1.14, 1)],
    [new THREE.SphereGeometry(.12, 14, 8, 0, TAU, 0, Math.PI * .56), st.hair, TM(0, .825, -.012, .95, 1.12, 1.04)], [sph(.014, 6, 4), 0x1b1b1b, TM(-.04, .825, .1)], [sph(.014, 6, 4), 0x1b1b1b, TM(.04, .825, .1)], [new THREE.BoxGeometry(.022, .04, .03), st.skin, TM(0, .795, .112)]];
  if (st.long) up.push([cap(.085, .16), st.hair, TM(0, .72, -.07, 1.25, 1, .7)]);
  if (st.collar) up.push([new THREE.CylinderGeometry(.075, .09, .06, 8), st.collar, TM(0, .64, 0)]);
  hips.add(M(up));
  const P = { g, hips };
  for (const s of [-1, 1]) { const n = s < 0 ? 'R' : 'L';
    const arm = new THREE.Group(); arm.position.set(s * .235, .55, 0); hips.add(arm); arm.add(M([[cap(.05, .2), st.top, TM(0, -.14, 0)]]));
    const fore = new THREE.Group(); fore.position.y = -.29; arm.add(fore); fore.add(M([[cap(.042, .2), st.sleeve || st.top, TM(0, -.13, 0)], [sph(.05, 8, 6), st.skin, TM(0, -.3, 0)]]));
    const leg = new THREE.Group(); leg.position.set(s * .095, 0, 0); hips.add(leg); leg.add(M([[cap(.078, .3), st.bottom, TM(0, -.22, 0)]]));
    const shin = new THREE.Group(); shin.position.y = -.45; leg.add(shin); shin.add(M([[cap(.058, .3), st.bottom, TM(0, -.2, 0)], [new THREE.BoxGeometry(.1, .08, .25), st.shoes, TM(0, -.435, .045)]]));
    P['arm' + n] = arm; P['fore' + n] = fore; P['leg' + n] = leg; P['shin' + n] = shin; }
  const sh = new THREE.Mesh(shadowGeo, shadowMat); sh.scale.set(1.1, 1, 1.1); sh.position.y = .05; g.add(sh); P.sh = sh; blobs.push(sh);
  return P;
}
function animHuman(P, ph, amt, run, air, o) {     // o (nur Spielfigur): { t, land, schwimm (0 Wassertreten .. 1 Kraulen, sonst -1), kl, klph, mant, schlag, hand }
  const H_ = P.hips; H_.rotation.set(0, 0, 0); H_.position.set(0, .93, 0);
  for (const k of ['armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR']) P[k].rotation.set(0, 0, 0);
  const t = o ? o.t : 0, mx = (a, b, k) => a + (b - a) * k;
  if (o && o.schwimm >= 0) { const k = o.schwimm, c = Math.sin(ph * 2.6);                  // Wassertreten (aufrecht, Arme rudern seitlich) bis Kraulen (waagrecht, Arme kreisen, Beine schlagen)
    H_.rotation.x = .15 + 1.22 * k;
    P.armL.rotation.x = mx(-.3, ph % TAU, k); P.armR.rotation.x = mx(-.3, (ph + Math.PI) % TAU, k); P.armL.rotation.z = mx(1.1 + Math.sin(t * 3) * .25, .05, k); P.armR.rotation.z = -mx(1.1 + Math.sin(t * 3) * .25, .05, k);
    P.foreL.rotation.x = P.foreR.rotation.x = mx(-.6, -.25, k);
    P.legL.rotation.x = mx(Math.sin(t * 2.2) * .45 - .3, c * .28, k); P.legR.rotation.x = mx(-Math.sin(t * 2.2) * .45 - .3, -c * .28, k); P.shinL.rotation.x = mx(.8, .2 + Math.max(0, c) * .3, k); P.shinR.rotation.x = mx(.8, .2 + Math.max(0, -c) * .3, k); return; }
  if (o && o.kl) { const s = Math.sin(o.klph);                                                  // Klettern: Hände greifen abwechselnd nach oben, Knie ziehen hoch
    P.armL.rotation.x = -2.75 + s * .35; P.armR.rotation.x = -2.75 - s * .35; P.foreL.rotation.x = -.3 - Math.max(0, s) * .5; P.foreR.rotation.x = -.3 - Math.max(0, -s) * .5;
    P.legL.rotation.x = -.5 - Math.max(0, s) * .55; P.legR.rotation.x = -.5 - Math.max(0, -s) * .55; P.shinL.rotation.x = .9 + Math.max(0, s) * .6; P.shinR.rotation.x = .9 + Math.max(0, -s) * .6; H_.rotation.x = .12; return; }
  if (o && o.mant !== undefined) { const k = o.mant, z = k < .55 ? k / .55 : 1, d = k < .55 ? 0 : (k - .55) / .45;   // Hochziehen: erst Arme ziehen, dann stützen und Beine nachziehen
    P.armL.rotation.x = P.armR.rotation.x = mx(-2.7, -.35, z); P.foreL.rotation.x = P.foreR.rotation.x = mx(-.4, -.1, z); P.legL.rotation.x = mx(-.9, -.1, d); P.legR.rotation.x = mx(-.4, 0, d);
    P.shinL.rotation.x = mx(1.5, .1, d); P.shinR.rotation.x = mx(.9, .05, d); H_.rotation.x = mx(.35, .05, d); H_.position.y = .93 - .25 * (1 - d); return; }
  const s = Math.sin(ph), c = Math.cos(ph), A = amt, ruhe = 1 - A;
  if (run) {                                                                                    // Laufen: weite Schritte, starke Kniebeuge beim Vorschwingen, Arme im rechten Winkel, Oberkörper vorgeneigt
    P.legL.rotation.x = -s * .85 * A; P.legR.rotation.x = s * .85 * A; P.shinL.rotation.x = (Math.max(0, c) * 1.55 + .22) * A; P.shinR.rotation.x = (Math.max(0, -c) * 1.55 + .22) * A;
    P.armL.rotation.x = s * .75 * A; P.armR.rotation.x = -s * .75 * A; P.foreL.rotation.x = P.foreR.rotation.x = -1.45 * A - .1;
    H_.rotation.x = .2 * A; H_.rotation.y = s * .09 * A; H_.position.y = .93 - .04 * A + Math.abs(c) * .07 * A; }
  else {                                                                                        // Gehen: Ferse vor, Knie im Schwung gebeugt, Becken hebt sich über dem Standbein, Arme gegengleich
    P.legL.rotation.x = -s * .44 * A; P.legR.rotation.x = s * .44 * A; P.shinL.rotation.x = (Math.max(0, c) * .78 + .05) * A; P.shinR.rotation.x = (Math.max(0, -c) * .78 + .05) * A;
    P.armL.rotation.x = s * .33 * A; P.armR.rotation.x = -s * .33 * A; P.foreL.rotation.x = -.2 * A - .1 - Math.max(0, -s) * .12 * A; P.foreR.rotation.x = -.2 * A - .1 - Math.max(0, s) * .12 * A;
    H_.rotation.y = s * .07 * A; H_.rotation.z = -s * .03 * A; H_.position.y = .93 - .012 * A + Math.abs(c) * .028 * A; H_.rotation.x = .03 * A; }
  P.armL.rotation.z = .07 + ruhe * .02; P.armR.rotation.z = -.07 - ruhe * .02;
  if (o) { H_.position.y += Math.sin(t * 1.7) * .004 * ruhe; P.armL.rotation.x += Math.sin(t * .9) * .03 * ruhe; P.armR.rotation.x += Math.sin(t * .9 + 1) * .03 * ruhe; }   // Atmen, leichtes Pendeln im Stand
  if (air) { P.legL.rotation.x = -.6; P.legR.rotation.x = -.15; P.shinL.rotation.x = 1.0; P.shinR.rotation.x = .55; P.armL.rotation.x = -.55; P.armR.rotation.x = -.35; P.armL.rotation.z = .4; P.armR.rotation.z = -.4; P.foreL.rotation.x = P.foreR.rotation.x = -.5; }
  if (o && o.land > 0) { const l = o.land; H_.position.y -= .17 * l; P.legL.rotation.x -= .5 * l; P.legR.rotation.x -= .5 * l; P.shinL.rotation.x += 1.0 * l; P.shinR.rotation.x += 1.0 * l; H_.rotation.x += .25 * l; }   // Landen: in die Knie
  if (o && o.schlag >= 0) { const T = o.schlag, ext = T < .07 ? T / .07 * .25 : T < .16 ? .25 + (T - .07) / .09 * .75 : Math.max(0, 1 - (T - .16) / .29), g = Math.max(0, Math.min(1, T / .06, (.45 - T) / .12));
    const R = !o.hand, A1 = R ? P.armR : P.armL, F1 = R ? P.foreR : P.foreL, A2 = R ? P.armL : P.armR, F2 = R ? P.foreL : P.foreR, sg = R ? 1 : -1;   // Faustschlag mit Deckung der anderen Hand
    A2.rotation.x = mx(A2.rotation.x, -.8, g); F2.rotation.x = mx(F2.rotation.x, -1.95, g); A2.rotation.z = mx(A2.rotation.z, -sg * .3, g);
    A1.rotation.x = mx(A1.rotation.x, mx(-.8, -1.55, ext), g); F1.rotation.x = mx(F1.rotation.x, mx(-1.95, -.05, ext), g); A1.rotation.z = mx(A1.rotation.z, sg * .22 * ext, g);
    H_.rotation.y += -sg * .32 * ext * g; P.legL.rotation.x -= .18 * g; P.legR.rotation.x += .12 * g; }
}
const STYLE = [{ skin: 0xe6b594, hair: 0x2a1d14, top: 0x1f4e8c, sleeve: 0x1f4e8c, bottom: 0x23262b, shoes: 0xf1f1ee, collar: 0xe9e9e4 }, { skin: 0xc98f6a, hair: 0x14110f, top: 0xb3261e, sleeve: 0xb3261e, bottom: 0x3b4a66, shoes: 0x1a1a1a, long: true }];
const HOME = ['ZH', 'GE'];
const chars = [];
function buildChars(sv) {
  ['Charakter 1', 'Charakter 2'].forEach((name, i) => {
    const P = makeHuman(STYLE[i]), s = sv && sv.chars && sv.chars[i], ok = s && isFinite(s.x) && isFinite(s.z) && insideCH(s.x, s.z), h = PLACE[HOME[i]];
    const ch = { name, P, x: ok ? s.x : h.ax, z: ok ? s.z : h.az, y: 0, a: ok ? s.a : h.aa, vy: 0, veh: null, ph: 0, amt: 0, grounded: true, swim: false };
    P.g.visible = false; scene.add(P.g); chars.push(ch);
  });
}
let active = 0;
const GEHEN = 1.9, RENNEN = 6.0, SCHWIMMEN = 1.1, KRAULEN = 1.8;      // m/s: zügiges Gehen, Laufen, Brustschwimmen/Wassertreten, Kraulen
function updChar(ch, dt, inp) {
  const now = performance.now() / 1000;
  if (!ch.figur) Object.assign(ch, { figur: true, vx: 0, vz: 0, kl: null, mantel: null, schlag: -1, hand: 0, traf: false, land: 0, lage: 0, welle: 0, stolpern: 0, wand: null, warSwim: false, klph: 0 });
  let mx = 0, mz = 0, run = false;
  if (inp) { const fx = Math.sin(camYaw), fz = Math.cos(camYaw); mx = fx * inp.iy - fz * inp.ix; mz = fz * inp.iy + fx * inp.ix; run = inp.run; }
  const mag = Math.min(1, Math.hypot(mx, mz)), boden = (x, z, y) => { let g = ground(x, z, y + 1); const pl = umgPoolAt(x, z); if (pl) g = Math.min(g, pl.f); const d = dachHoeheAt(x, z); if (d > g && y > d - .8) g = d; return g; };
  let wl = wasserSicht(ch.x, ch.z); const pool = umgPoolAt(ch.x, ch.z); if (pool && pool.w > wl) wl = pool.w;
  const g0 = boden(ch.x, ch.z, ch.y), tief = wl - g0;
  ch.swim = wl > -1e8 && tief > 1.15 && ch.y < wl + .4;
  const wat = !ch.swim && wl > -1e8 && tief > .35 && ch.y < wl - .1;                         // waten: Wasser bis über die Knie
  if (ch.swim && !ch.warSwim && !ch.mantel) { platsch(ch.vy < -4 ? .35 : .18); wellenRing(ch.x, wl, ch.z, 1.6); } ch.warSwim = ch.swim;
  if (ch.mantel) { const M = ch.mantel; M.t = Math.min(1, M.t + dt / .6); const k = M.t, e = k * k * (3 - 2 * k);      // über eine Kante hinaufziehen
    ch.x = M.x0 + (M.x1 - M.x0) * Math.max(0, (e - .45) / .55); ch.z = M.z0 + (M.z1 - M.z0) * Math.max(0, (e - .45) / .55); ch.y = k < .55 ? M.y0 + (M.top + .05 - M.y0) * (k / .55) : M.top + .05 + (M.y1 - M.top - .05) * ((k - .55) / .45);
    if (k >= 1) { ch.mantel = null; ch.vy = 0; ch.vx = ch.vz = 0; ch.grounded = M.fest; }
    animHuman(ch.P, ch.ph, 0, false, false, { t: now, mant: k }); ch.P.g.position.set(ch.x, ch.y, ch.z); ch.P.g.rotation.set(0, ch.a, 0); ch.P.sh.visible = false; return; }
  if (ch.kl) { klettern(ch, dt, inp, mx, mz, mag, run, now, boden); return; }
  if (inp && inp.schlag && ch.schlag < 0 && !ch.swim) { ch.schlag = 0; ch.hand = 1 - ch.hand; ch.traf = false; }   // Faustschlag
  if (ch.schlag >= 0) { ch.schlag += dt; if (!ch.traf && ch.schlag > .14) { ch.traf = true; schlagTreffer(ch); } if (ch.schlag > .45) ch.schlag = -1; }
  const tempo = ch.swim ? (run ? KRAULEN : SCHWIMMEN) : (run ? RENNEN : GEHEN) * (wat ? .5 : 1) * (ch.schlag >= 0 ? .25 : 1) * (ch.stolpern > 0 ? 0 : 1);
  let tx = 0, tz = 0; if (mag > .05) { const ml = Math.hypot(mx, mz) || 1; tx = mx / ml * tempo * mag; tz = mz / ml * tempo * mag; }
  const acc = ch.swim ? 2.2 : !ch.grounded ? 1.2 : tx * ch.vx + tz * ch.vz < 0 ? 12 : mag > .05 ? (run ? 4.5 : 8) : 10;   // anlaufen, abbremsen; in der Luft kaum steuerbar
  ch.vx += (tx - ch.vx) * Math.min(1, dt * acc); ch.vz += (tz - ch.vz) * Math.min(1, dt * acc);
  if (Math.hypot(ch.vx, ch.vz) > .02) { let nx = ch.x + ch.vx * dt, nz = ch.z + ch.vz * dt;
    if (collide(nx, nz, .42, ch.y + .3, ch.x, ch.z)) { const hx = hit.nx, hz = hit.nz; ch.wand = { nx: hx, nz: hz, top: hit.top, t: now }; nx = hit.x; nz = hit.z; const vn = ch.vx * hx + ch.vz * hz; if (vn < 0) { ch.vx -= vn * hx; ch.vz -= vn * hz; } }   // an der Wand entlang gleiten
    for (const v of vehicles) { if (Math.abs(v.y - ch.y) > 2.5 || (v.t.heli && !v.grounded)) continue; if (autoStoss(ch, nx, nz, v.x, v.z, v.a, v.y, v.kind, now)) { nx = _as.x; nz = _as.z; } }   // Autos als Rechteck (Länge, Breite)
    for (const t of traffic) { if (!t.live || Math.abs(t.y - ch.y) > 2.5) continue; if (autoStoss(ch, nx, nz, t.x, t.z, t.a, t.y, t.kind, now)) { nx = _as.x; nz = _as.z; } }
    if (ZUG.L.length && zugStossFigur(ch, nx, nz, now)) { nx = _as.x; nz = _as.z; }                                  // Züge (zuege.js)
    const pn = umgPoolAt(nx, nz), rand = pool && pool.rund ? !pn || !pn.rund : pn && pn.rund && !(pool && pool.rund);   // Rand eines Aufstellpools (1,15 m hoch): nur kletternd darüber
    if (rand && ch.y < (pn || pool).f + 1.15) { const P0 = pn || pool, dx = ch.x - P0.x, dz = ch.z - P0.z, d = Math.hypot(dx, dz) || 1, s0 = pn ? 1 : -1; ch.wand = { nx: dx / d * s0, nz: dz / d * s0, top: P0.f + 1.15, t: now }; ch.vx = ch.vz = 0; }
    else { const gn = boden(nx, nz, ch.y), stufe = ch.swim ? gn < wl + .7 : gn - ch.y < .55 || (!ch.grounded && gn < ch.y + .15);   // Bordstein, Stufe bis 0,55 m; aus dem Wasser an flachem Ufer
      if (!insideCH(nx, nz)) { if (inp) toast('Landesgrenze – hier endet die Schweiz.'); ch.vx = ch.vz = 0; } else if (stufe) { ch.x = nx; ch.z = nz; } else { ch.vx *= .2; ch.vz *= .2; } } }
  if (mag > .05 && ch.schlag < 0 && ch.stolpern <= 0) ch.a += angDiff(ch.a, Math.atan2(tx, tz)) * Math.min(1, dt * (run ? 7 : 10));
  const g2 = boden(ch.x, ch.z, ch.y), vorWand = ch.wand && now - ch.wand.t < .3 && (Math.sin(ch.a) * -ch.wand.nx + Math.cos(ch.a) * -ch.wand.nz) > .35;
  if (ch.swim) { ch.lage += ((Math.hypot(ch.vx, ch.vz) > .35 ? 1 : 0) - ch.lage) * Math.min(1, dt * 2.5); ch.y += (Math.max(wl - (1.42 - .47 * ch.lage), g2) - ch.y) * Math.min(1, dt * 4); ch.vy = 0; ch.grounded = false;
    if (inp && inp.jump && vorWand && ch.wand.top < wl + 1.7) mantelStart(ch, ch.wand, boden); }                 // am Becken- oder Ufermauer hinaus
  else { if (inp && inp.jump && ch.grounded && ch.stolpern <= 0) { if (vorWand) klettStart(ch, now, boden); else { ch.vy = 5.6; ch.grounded = false; } }
    if (!ch.kl && !ch.mantel) {
      if (!ch.grounded || ch.y > g2 + .25) { ch.vy -= 19 * dt; ch.y += ch.vy * dt; ch.grounded = false; if (ch.y <= g2) { if (ch.vy < -6) ch.land = Math.min(1, -ch.vy / 11); if (ch.vy < -13) ch.stolpern = .8; ch.y = g2; ch.vy = 0; ch.grounded = true; } }
      else { ch.y = g2; ch.grounded = true; }
      if (!ch.grounded && inp && inp.jump && vorWand && ch.vy < 3) klettStart(ch, now, boden); } }      // im Sprung an der Wand festhalten
  ch.land = Math.max(0, ch.land - dt * 3.2); ch.stolpern = Math.max(0, ch.stolpern - dt);
  const v = Math.hypot(ch.vx, ch.vz);
  if (ch.swim || wat) { ch.welle -= dt; if (ch.welle <= 0 && (v > .3 || ch.swim)) { ch.welle = ch.swim ? (v > .3 ? .5 : 1.2) : .45; wellenRing(ch.x, wl, ch.z, ch.swim ? 1.1 : .75); } }
  ch.amt += ((v > .12 ? Math.min(1, v / (v > 3.2 ? RENNEN * .75 : GEHEN * .8)) : 0) - ch.amt) * Math.min(1, dt * 8);
  ch.ph += dt * (ch.swim ? (v > .3 ? 3.4 + v * 1.2 : 2) : TAU * v / (v > 3.2 ? 2.8 : 1.45));                 // Schrittlänge: Gehen 1,45 m je Doppelschritt, Laufen 2,8 m
  animHuman(ch.P, ch.ph, ch.amt, v > 3.2 && !ch.swim, !ch.grounded && !ch.swim, { t: now, land: ch.land, schwimm: ch.swim ? ch.lage : -1, schlag: ch.schlag, hand: ch.hand });
  ch.P.g.position.set(ch.x, ch.y + hubGlatt(ch, dt, ch.grounded && !wat), ch.z); ch.P.g.rotation.set(0, ch.a, 0); ch.P.sh.visible = ch.grounded && !sun.castShadow && !wat;
}
function klettStart(ch, now, boden) { const W = ch.wand, hoch = W.top - ch.y; if (hoch <= .25) return;
  ch.a = Math.atan2(-W.nx, -W.nz); ch.vx = ch.vz = 0;
  if (hoch <= 1.4) { mantelStart(ch, W, boden); return; }                                      // niedrige Mauer, Zaun, Beckenrand: direkt hinauf oder hinüber
  ch.kl = { nx: W.nx, nz: W.nz, top: W.top, los: false }; ch.vy = 0; ch.grounded = false; }
function mantelStart(ch, W, boden) { let x1 = ch.x - W.nx * .95, z1 = ch.z - W.nz * .95; const ziel = boden(x1, z1, W.top + .5), fest = ziel >= W.top - .6;   // oben eine Fläche (Dach, breite Mauer): darauf stehen; sonst hinüber und hinunter
  if (!fest) { let erst = null, gefunden = false; for (const d of [.95, 1.4, 1.9, 2.4, 2.9, 3.4, 3.9]) { const x = ch.x - W.nx * d, z = ch.z - W.nz * d, y = boden(x, z, W.top); if (collide(x, z, .42, y + .3) || !autoFrei(x, z, y) || umgImBusch(x, z, y + .3)) continue;   // hinüber: erst hinter Busch, Hecke oder Auto aufkommen
      const k = kreuzungen(ch.x, ch.z, x, z, ch.y + .3); if (k >= 2 && k % 2 === 0) { x1 = x; z1 = z; erst = null; gefunden = true; break; } if (!erst) erst = [x, z]; }   // gerade Zahl Kanten gekreuzt: ausserhalb des Umrisses; sonst (offene Linie) erste freie Stelle
    if (erst) { x1 = erst[0]; z1 = erst[1]; } else if (!gefunden) return false; }   // keine freie Stelle dahinter (dichtes Gebüsch): nicht hinüber
  ch.mantel = { t: 0, x0: ch.x, z0: ch.z, y0: ch.y, x1, z1, top: W.top, y1: fest ? ziel : W.top, fest }; ch.kl = null; ch.vx = ch.vz = ch.vy = 0; ch.grounded = false; ch.a = Math.atan2(-W.nx, -W.nz); return true; }
function klettern(ch, dt, inp, mx, mz, mag, run, now, boden) { const K = ch.kl, nx = K.nx, nz = K.nz, tx = -nz, tz = nx;   // an einer Wand: hinauf/hinunter (zur Wand hin/weg), seitwärts; Leertaste lässt los
  if (!inp || !inp.jump) K.los = true;
  if (inp && inp.jump && K.los) { ch.kl = null; ch.vx = nx * 2.2; ch.vz = nz * 2.2; ch.vy = 2.5; ch.grounded = false; return; }
  const hoch = mag > .05 ? -(mx * nx + mz * nz) : 0, quer = mag > .05 ? mx * tx + mz * tz : 0, dy = hoch * (run ? 1.5 : 1.0) * dt; let ds = quer * .7 * dt;
  if (ds) { const wx = ch.x + ds * tx, wz = ch.z + ds * tz; if (collide(wx - nx * .2, wz - nz * .2, .42, ch.y + 1.0)) { ch.x = wx; ch.z = wz; } else ds = 0; }   // Seitenkante: nicht weiter
  ch.y += dy; const g = boden(ch.x, ch.z, ch.y);
  if (ch.y <= g) { ch.y = g; if (hoch < 0) { ch.kl = null; ch.grounded = true; } }                // unten angekommen
  if (collide(ch.x - nx * .2, ch.z - nz * .2, .42, ch.y + 1.0) && hit.top > K.top) K.top = hit.top;
  if (ch.kl && ch.y + 1.55 >= K.top && !mantelStart(ch, K, boden)) { ch.kl = null; ch.vx = nx * 1.5; ch.vz = nz * 1.5; ch.vy = 0; ch.grounded = false; return; }   // oben, aber kein Platz dahinter: loslassen                                  // Hände über der Kante: hinaufziehen
  ch.klph += (Math.abs(dy) + Math.abs(ds)) * 4.5; ch.a = Math.atan2(-nx, -nz);
  if (ch.kl) { animHuman(ch.P, ch.ph, 0, false, false, { t: now, kl: true, klph: ch.klph }); ch.P.g.position.set(ch.x, ch.y, ch.z); ch.P.g.rotation.set(0, ch.a, 0); ch.P.sh.visible = false; } }
const AUA = ['Aua!', 'Spinnsch?!', 'He, was söll das?', 'Hilfe!', 'Lass mi in Rueh!', 'Bisch no ganz bache?'];
function schlagTreffer(ch) { const fx = Math.sin(ch.a), fz = Math.cos(ch.a); let best = null, bd = 1.45;      // trifft den nächsten Fussgänger vor der Faust
  for (const p of peds) { if (!p.live || p.down > 0) continue; const dx = p.x - ch.x, dz = p.z - ch.z, d = Math.hypot(dx, dz); if (d > bd || Math.abs(p.y - ch.y) > 1.2 || (dx * fx + dz * fz) / (d || 1) < .5) continue; best = p; bd = d; }
  if (!best) return; const p = best; p.down = 3.8; p.fallA = Math.atan2(ch.x - p.x, ch.z - p.z); p.flieh = 8; p.fliehDir = false; thud(); toast(AUA[Math.random() * AUA.length | 0]); }
const WELLEN = [];
function wellenRing(x, y, z, r) { let w = WELLEN.find(q => q.t >= 1); if (!w) { if (WELLEN.length >= 10) return; const m = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .45, depthWrite: false })); m.rotation.x = -Math.PI / 2; scene.add(m); w = { m, t: 1, r: 1 }; WELLEN.push(w); }
  w.t = 0; w.r = r; w.m.position.set(x, y + .03, z); w.m.visible = true; }
function updWellen(dt) { for (const w of WELLEN) { if (w.t >= 1) continue; w.t = Math.min(1, w.t + dt / 1.6); const s = w.r * (.35 + w.t * 1.9); w.m.scale.set(s, s, 1); w.m.material.opacity = .42 * (1 - w.t); if (w.t >= 1) w.m.visible = false; } }
function platsch(vol) { if (!ac || !sound) return; const n = ac.sampleRate * .4 | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);   // Platschen beim Eintauchen (Rauschen, abklingend)
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); const q = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.frequency.value = 850; f.Q.value = .6; g.gain.value = vol; q.buffer = b; q.connect(f); f.connect(g); g.connect(ac.destination); q.start(); }
function nearVehicle(ch) { let best = null, bd = 1e9; for (const v of vehicles) { if (v.driver) continue; const d = Math.hypot(v.x - ch.x, v.z - ch.z); if (d < v.t.reach && Math.abs(v.y - ch.y) < 3 && d < bd) { bd = d; best = v; } } return best; }
function enterVehicle(ch, v) { ch.kl = ch.mantel = null; ch.schlag = -1; ch.veh = v; v.driver = ch; v.awake = true; v.keep = true; ch.P.g.visible = false; camYaw = v.a; lastCamInput = -9; toast(v.t.heli ? 'Helikopter: Leertaste steigt, Shift sinkt.' : v.t.name); }
function exitVehicle(ch) { const v = ch.veh; if (v.t.heli && !v.grounded) { toast('Erst landen, dann aussteigen.'); return; }
  const fx = Math.sin(v.a), fz = Math.cos(v.a), off = v.t.rad + 1.1; let ok = false;
  for (const s of [1, -1]) { const x = v.x + fz * off * s, z = v.z - fx * off * s; if (!collide(x, z, .45, v.y + .5) && insideCH(x, z)) { ch.x = x; ch.z = z; ok = true; break; } }
  if (!ok) { ch.x = v.x - fx * (v.t.L * .5 + 1.2); ch.z = v.z - fz * (v.t.L * .5 + 1.2); }
  ch.y = ground(ch.x, ch.z, v.y + 1); ch.a = v.a; ch.veh = null; v.driver = null; ch.P.g.visible = true; }
/* ---------- Autos als Rechteck für die Figur (halbe Länge, halbe Breite, Höhe; aus den Modellen in vehGeo): nicht hindurch, flache Autos (bis 1,4 m) überklettern */
const ABM = { sedan: [2.27, .92, 1.42], sport: [2.3, .97, 1.23], suv: [2.37, .99, 1.79], kompakt: [2.14, .91, 1.47], kombi: [2.35, .93, 1.49], klein: [1.8, .84, 1.52], cross: [2.26, .94, 1.68], bus: [5.52, 1.27, 3.2], tractor: [1.95, .95, 2.6], heli: [4.6, 1.2, 2.4], van: [2.75, 1.05, 2.0] }, _as = { x: 0, z: 0 };
function autoStoss(ch, nx, nz, cx, cz, a, y, kind, now) { const M = ABM[kind] || ABM.sedan, hl = M[0], hw = M[1], r = .42;
  if (isNaN(a) || ch.y > y + M[2] - .3) return false; const dx = nx - cx, dz = nz - cz; if (Math.abs(dx) > hl + r + .1 || Math.abs(dz) > hl + r + .1) return false;
  const fx = Math.sin(a), fz = Math.cos(a), u = dx * fx + dz * fz, w = dx * fz - dz * fx, cu = clamp(u, -hl, hl), cw = clamp(w, -hw, hw); let eu = u - cu, ew = w - cw, U, V; const d2 = eu * eu + ew * ew;
  if (d2 >= r * r) return false;
  if (d2 > 1e-8) { const d = Math.sqrt(d2); eu /= d; ew /= d; U = cu + eu * r; V = cw + ew * r; }
  else { const pu = (ch.x - cx) * fx + (ch.z - cz) * fz, pw = (ch.x - cx) * fz - (ch.z - cz) * fx;      // mitten im Auto: auf die Seite, von der die Figur kommt
    if (Math.abs(pu) - hl > Math.abs(pw) - hw) { eu = Math.sign(pu) || 1; ew = 0; U = eu * (hl + r); V = w; } else { eu = 0; ew = Math.sign(pw) || 1; U = u; V = ew * (hw + r); } }
  _as.x = cx + U * fx + V * fz; _as.z = cz + U * fz - V * fx; const hx = eu * fx + ew * fz, hz = eu * fz - ew * fx;
  if (ch.vx !== undefined) { ch.wand = { nx: hx, nz: hz, top: y + M[2], t: now }; const vn = ch.vx * hx + ch.vz * hz; if (vn < 0) { ch.vx -= vn * hx; ch.vz -= vn * hz; } } return true; }
function autoFrei(x, z, y) { const q = { x, z, y }; for (const v of vehicles) if (!(v.t.heli && !v.grounded) && Math.abs(v.y - y) < 2.5 && autoStoss(q, x, z, v.x, v.z, v.a, v.y, v.kind, 0)) return false;
  for (const t of traffic) if (t.live && Math.abs(t.y - y) < 2.5 && autoStoss(q, x, z, t.x, t.z, t.a, t.y, t.kind, 0)) return false; return true; }

/* ---------- Schaden bei Zusammenstössen (ab 3 m/s, rund 11 km/h, Annäherungsgeschwindigkeit): Beule am Aufprallpunkt, Lack zerkratzt (grauer),
   ab halbem Schaden Rauch aus dem Motorraum, ab 1 Totalschaden: fährt nicht mehr, Verkehrsauto bleibt als Wrack stehen. Stärke genähert: 50 km/h ≈ 0,8. */
function beschaedige(o, staerke, wx, wz, wer) {
  if (!(staerke > 0) || o.kind === 'heli') return; const now = performance.now(); if (o.stossT && now - o.stossT < 250) return; o.stossT = now;
  const mesh = o.m || (o.g && o.g.children[0]); if (!mesh || !mesh.geometry) return;
  if (!o.eigen) { mesh.geometry = mesh.geometry.clone(); o.eigen = true; }                     // eigene Geometrie (sonst teilen alle Autos gleicher Farbe die Beule)
  const M = ABM[o.kind] || ABM.sedan, a = o.a || 0, fx = Math.sin(a), fz = Math.cos(a), dx = wx - o.x, dz = wz - o.z; let lz = dx * fx + dz * fz, lx = dx * fz - dz * fx;
  const seite = Math.abs(lz) / M[0] < Math.abs(lx) / M[1]; lz = clamp(lz, -M[0], M[0]); lx = clamp(lx, -M[1], M[1]); if (seite) lx = Math.sign(lx || 1) * M[1]; else lz = Math.sign(lz || 1) * M[0];
  const P = mesh.geometry.attributes.position, C = mesh.geometry.attributes.color, tief = Math.min(.4, staerke * .5), rho = .9 + Math.min(1, staerke) * .6, yI = Math.min(.75, M[2] * .5);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), d = Math.hypot(x - lx, (y - yI) * .8, z - lz); if (d >= rho) continue; const f = (1 - d / rho) ** 2 * tief;
    if (seite) P.setX(i, x - Math.sign(lx) * f); else P.setZ(i, z - Math.sign(lz) * f); P.setY(i, y - f * .25);
    if (C) { const k = Math.min(1, .6 * f / Math.max(tief, .01)); C.setXYZ(i, C.getX(i) * (1 - k) + .42 * k, C.getY(i) * (1 - k) + .42 * k, C.getZ(i) * (1 - k) + .42 * k); } }
  P.needsUpdate = true; if (C) C.needsUpdate = true;
  o.schaden = Math.min(1, (o.schaden || 0) + staerke);
  if (o.schaden >= 1 && !o.kaputt) { o.kaputt = true; if (wer) toast('Totalschaden – dieses Auto fährt nicht mehr.'); }
  else if (wer && staerke > .12) toast(o.schaden > .5 ? 'Auto schwer beschädigt' : 'Auto beschädigt'); }
const RAUCH = [], rauchTex = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,.6)'); gr.addColorStop(.6, 'rgba(255,255,255,.2)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
let rauchT = 0;
function updRauch(dt, px, pz) { rauchT -= dt;
  if (rauchT <= 0) { rauchT = .12;
    for (const L of [vehicles, traffic]) for (const o of L) { if (!(o.schaden > .45) || o.live === false || Math.hypot(o.x - px, o.z - pz) > 160 || Math.random() > o.schaden) continue;
      let p = RAUCH.find(q => q.t >= 1); if (!p) { if (RAUCH.length >= 48) continue; p = { s: new THREE.Sprite(new THREE.SpriteMaterial({ map: rauchTex, color: 0x555555, transparent: true, depthWrite: false })), t: 1 }; scene.add(p.s); RAUCH.push(p); }
      const M = ABM[o.kind] || ABM.sedan, fx = Math.sin(o.a || 0), fz = Math.cos(o.a || 0); p.x = o.x + fx * M[0] * .7 + (Math.random() - .5) * .4; p.z = o.z + fz * M[0] * .7 + (Math.random() - .5) * .4; p.y = o.y + M[2] * .7; p.t = 0; p.hell = o.kaputt ? .22 : .5; p.s.visible = true; } }
  for (const p of RAUCH) { if (p.t >= 1) continue; p.t = Math.min(1, p.t + dt / 2.6); p.y += dt * 1.3; p.x += dt * .35; const sc = .8 + p.t * 2.6; p.s.position.set(p.x, p.y, p.z); p.s.scale.set(sc, sc, 1); p.s.material.opacity = (1 - p.t) * .75; p.s.material.color.setScalar(p.hell); if (p.t >= 1) p.s.visible = false; } }
let lastBump = 0; function bump() { const n = performance.now(); if (n - lastBump > 500) { lastBump = n; thud(); } }

/* ============================================================ Verkehr auf dem echten Strassennetz */
const traffic = [], _ep = { x: 0, z: 0, tx: 0, tz: 1 }, peds = [];
function buildTraffic() { const r = rng32(9); for (let i = 0; i < (coarse ? 16 : 32); i++) { const q = r(), kind = q < .2 ? 'kompakt' : q < .36 ? 'kombi' : q < .48 ? 'klein' : q < .7 ? 'cross' : q < .78 ? 'suv' : q < .86 ? 'sedan' : q < .9 ? 'sport' : 'bus', paint = PAINT[r() * PAINT.length | 0], m = new THREE.Mesh(vehGeo(kind, paint), vehMat); m.castShadow = true; m.add(wagenSchatten(kind)); m.rotation.order = 'YXZ'; m.visible = false; scene.add(m); traffic.push({ id: traffic.length, m, kind, paint, t: VT[kind], rd: null, s: 0, dir: 1, sp: 0, want: 18 + r() * 10, wait: 0, x: 0, z: 0, y: 0, a: 0, live: false }); } }
function resetNPC() { for (const t of traffic) { t.live = false; t.m.visible = false; } for (const p of peds) { p.live = false; p.P.g.visible = false; } }
// Busfarbe nach Ort: Stadtbusse in den grösseren Städten weiss mit Stadtfarbe, sonst Postauto (Farben genähert)
const BUS_STADT = [[24035, -63163, 7000, 0x1f5aa5], [-48450, -82290, 6000, 0x2f8a3e], [-59900, -15570, 6000, 0xc8202a], [-159000, 67800, 6000, 0xd4462c], [-121470, 32250, 5000, 0xc8202a], [6569, -26573, 4000, 0x1f5aa5]];
function busLack(x, z) { for (const [cx, cz, r, c] of BUS_STADT) if (Math.hypot(x - cx, z - cz) < r) return c; return 0; }
const ZEBRA = new Map();                                                      // Möbelfeld -> Fussgängerstreifen [{ rd, s, quer }], an den Strassenstücken als rd.zebra
function zebraNeu(k, L) { for (const z of ZEBRA.get(k) || []) { const a = z.rd.zebra, i = a ? a.indexOf(z) : -1; if (i >= 0) a.splice(i, 1); } ZEBRA.delete(k); if (!L.length) return;
  ZEBRA.set(k, L); for (const z of L) (z.rd.zebra || (z.rd.zebra = [])).push(z); }
function warteVor(t, rd, sv, want) { let dist = t.dir > 0 ? sv - t.s : t.s - sv; if (dist <= -1.5 || dist >= 70) return want;   // vor einer Haltelinie warten, hinter Wartenden in einer Kolonne (6,5 m)
  const d0 = dist; for (const u of traffic) if (u !== t && u.live && u.rd === rd && u.dir === t.dir) { const du = t.dir > 0 ? sv - u.s : u.s - sv; if (du > -1.5 && (du < d0 - .1 || (du < d0 + .1 && u.id < t.id))) dist -= u.t.L + 2; }   // Länge des Wartenden plus 2 m
  return Math.min(want, Math.max(0, (dist - .5) * .8)); }
function pedQuerEnde(p) { if (p.quer) { p.quer.z.quer = Math.max(0, p.quer.z.quer - 1); p.quer = null; } }
const VORTRITT = new Map();                                                   // Möbelfeld -> Stop und Kein Vortritt [{ rd, sv, vor, stop }], an den Strassenstücken als rd.vortritt
function vortrittNeu(k, L) { for (const e of VORTRITT.get(k) || []) { const a = e.rd.vortritt, i = a ? a.indexOf(e) : -1; if (i >= 0) a.splice(i, 1); } VORTRITT.delete(k); if (!L.length) return;
  VORTRITT.set(k, L); for (const e of L) (e.rd.vortritt || (e.rd.vortritt = [])).push(e); }
const BUS_HALT = new Map();                                                   // Möbelfeld -> Bushalte [{ rd, s, dir }], an den Strassenstücken als rd.halt
function busHaltNeu(k, L) { for (const h of BUS_HALT.get(k) || []) { const a = h.rd.halt, i = a ? a.indexOf(h) : -1; if (i >= 0) a.splice(i, 1); } BUS_HALT.delete(k); if (!L.length) return;
  BUS_HALT.set(k, L); for (const h of L) (h.rd.halt || (h.rd.halt = [])).push(h); }
// Fahrzeugart beim Einsetzen (nicht für Busse): Lieferwagen überall, Lastwagen auf Autobahn und Hauptstrassen, Traktoren auf Nebenstrassen ausserhalb der Orte (Anteile genähert)
const TRAKTOR_LACK = [0x2d6a4f, 0x9b1c1c, 0x1f4e8c, 0xd2691e];
function verkehrArt(rd, x, z) { const q = Math.random(), ort = PLACES.some(p => Math.hypot(x - p.x, z - p.z) < p.r + 150);
  const berg = H(x, z) > 900; if (rd.cls <= 4 && Math.random() < (berg ? .15 : ort ? .05 : .08)) return 'moto';   // Motorräder (genähert): in Orten 5 %, ausserhalb 8 %, über 900 m 15 %
  if (!ort && rd.cls >= 3 && q < .12) return 'tractor'; if (rd.cls >= 3 && q > .12 && q < (ort ? .22 : .17)) return 'velo'; if (rd.cls <= 2 && q > .88) return 'truck'; if (q > .76) return 'van';   // Velos auf Neben- und Quartierstrassen
  const r = Math.random(); return r < .27 ? 'kompakt' : r < .44 ? 'kombi' : r < .57 ? 'klein' : r < .79 ? 'cross' : r < .87 ? 'suv' : r < .96 ? 'sedan' : 'sport'; }   // Anteile der Bauarten genähert
function placeTraffic(t, px, pz, first) { if (t.eigen) { t.m.geometry.dispose(); t.m.geometry = vehGeo(t.kind, t.kind === 'bus' ? t.lv : t.paint); t.eigen = false; } t.schaden = 0; t.kaputt = false;   /* Wrack weg, neues Auto */ const a = Math.random() * TAU, d = (first ? 40 : 130) + Math.random() * 330, h = nearRoad(px + Math.sin(a) * d, pz + Math.cos(a) * d, 4, 60, false);
  if (h && Math.hypot(h.x - px, h.z - pz) > (first ? 25 : 100) && !traffic.some(u => u !== t && u.live && u.rd === h.rd && Math.abs(u.s - h.s) < 14)) { t.rd = h.rd; t.s = h.s; t.dir = (h.rd.fl & 2) || Math.random() < .5 ? 1 : -1; t.sp = 6; t.live = true; t.m.visible = true; t.a = NaN; t.y = 1e9; t.halt = null; t.blink = 0; t.blinkT = 0; t.planRd = null; t.plan = null;
    if (t.kind !== 'bus') { const k = verkehrArt(h.rd, h.x, h.z); if (k !== t.kind) { t.kind = k; t.t = VT[k]; t.paint = k === 'tractor' ? TRAKTOR_LACK[Math.random() * 4 | 0] : PAINT[Math.random() * PAINT.length | 0]; t.m.geometry = vehGeo(k, t.paint);   // Art wechseln (Geometrie aus dem Vorrat)
      const sh = t.m.children[0]; if (sh) wagenSchForm(sh, k); } }
    if (t.kind === 'bus') { const lv = busLack(h.x, h.z); if (t.lv !== lv) { t.lv = lv; t.m.geometry = vehGeo('bus', lv); } } return; } t.live = false; t.m.visible = false; }
const _bl1 = {}, _bl2 = {};
function updTraffic(dt, px, pz, pv) {
  for (const t of traffic) {
    if (!t.live) { if (Math.random() < .12) placeTraffic(t, px, pz, false); continue; }
    const rd = t.rd; if (!roadSets.has(rd.set)) { t.live = false; t.m.visible = false; continue; }
    if (t.kaputt) { if (Math.hypot(px - t.x, pz - t.z) > 620) placeTraffic(t, px, pz, false); continue; }   // Wrack bleibt stehen
    roadPos(rd, t.s, _ep); let want = [28, 15, 14, 12, 8][rd.cls] * (.8 + t.want / 70); if (t.kind === 'tractor') want = Math.min(want, 7); else if (t.kind === 'truck') want = Math.min(want, 22); else if (t.kind === 'velo') want = Math.min(want, 4.5 + (t.id % 5) * .4); let lane = t.kind === 'velo' ? Math.max(0, rd.w / 2 - .75) : rd.fl & 2 ? 0 : Math.min(rd.w / 4, 1.7);
    if (rd.w < 5 && !(rd.fl & 2) && t.kind !== 'velo') { let kr = false; for (const u of traffic) if (u !== t && u.live && Math.abs(u.x - t.x) < 34 && Math.abs(u.z - t.z) < 34 && Math.cos(u.a - t.a) < -.3 && Math.abs(u.y - t.y) < 4) { kr = true; break; } t.aus = clamp((t.aus || 0) + (kr ? 1.6 : -1.0) * dt, 0, 1); lane += (Math.max(1.15, rd.w / 2 - .5) - lane) * t.aus; if (kr) want = Math.min(want, 5); } else t.aus = 0;   // schmale Strasse: beim Kreuzen langsam an den Rand, halb aufs Bankett
    const dirx = _ep.tx * t.dir, dirz = _ep.tz * t.dir; t.x = _ep.x - dirz * lane; t.z = _ep.z + dirx * lane;   // Traktor 25 km/h, Lastwagen 80 km/h
    const dx = px - t.x, dz = pz - t.z, d = Math.hypot(dx, dz); if (d > 620) { placeTraffic(t, px, pz, false); continue; }
    if ((t.kind === 'velo' || t.kind === 'moto') && !t.eigen && !coarse) { const g = vehGeo(t.kind, t.paint, undefined, d > 30); if (t.m.geometry !== g) t.m.geometry = g; }   // Velo und Motorrad ab 30 m grob
    const ahead = dx * dirx + dz * dirz, side = Math.abs(-dx * dirz + dz * dirx); if (ahead > 0 && ahead < 9 + t.sp * .8 && side < 3.2) want = 0;
    if (t.wait > 0) { t.wait -= dt; want = 0; }
    if (rd.vortritt) for (const e of rd.vortritt) { if (e.vor !== t.dir || t.stopOk === e) continue; const dist = (e.sv - t.s) * t.dir; if (dist < -1 || dist > 45) continue;   // Stop: ganz anhalten, 1,5 s; Kein Vortritt: auf 3 m/s abbremsen
      if (e.stop) { if (dist < 2.2 && t.sp < .4) { t.wait = 1.5; t.stopOk = e; } else want = warteVor(t, rd, e.sv - t.dir * 1.2, want); } else { want = Math.min(want, 3 + Math.max(0, dist - 1) * .55); if (dist < .5) t.stopOk = e; } }
    if (rd.zebra) for (const z of rd.zebra) if (z.quer > 0) want = warteVor(t, rd, t.dir > 0 ? z.s - 3.5 : z.s + 3.5, want);   // Fussgänger auf dem Streifen: Vortritt
    if (t.kind === 'bus' && rd.halt) for (const h of rd.halt) { if (h.dir !== t.dir || h === t.halt) continue; const dist = t.dir > 0 ? h.s - t.s : t.s - h.s; if (dist < -1 || dist > 45) continue;   // Bus hält an der Haltestelle
      if (dist < 1.2) { t.wait = 12 + Math.random() * 10; t.halt = h; want = 0; t.sp = Math.min(t.sp, 1); } else want = Math.min(want, Math.max(.8, (dist - .3) * .7)); }
    if (rd.ampel) for (const e of rd.ampel) { if (e.vor !== t.dir) continue; const st = ampelZustand(e.z); if (st === 2) continue;   // Lichtsignal: bei Rot warten, bei Gelb nur, wenn noch genug Weg zum Anhalten
      const sv = t.dir > 0 ? e.sv - 1 : e.sv + 1, dist = t.dir > 0 ? sv - t.s : t.s - sv; if (st === 3 && dist < 12) continue; want = warteVor(t, rd, sv, want); }
    if (ZUG.L.length && want > 0 && zugImWeg(t.x, t.z, dirx, dirz, 6 + t.sp * .9)) want = 0;                          // Zug oder Tram voraus: warten
    if (rd.bue) for (const e of rd.bue) if (e.b.blink) want = warteVor(t, rd, t.dir > 0 ? e.s0 - 5.5 : e.s1 + 5.5, want);   // vor dem blinkenden Bahnübergang warten, in einer Kolonne
    if (pv && d < pv.t.rad + t.t.rad && Math.abs(pv.y - t.y) < 3) { const ux = -dx / (d || 1), uz = -dz / (d || 1), vn = pv.vx * ux + pv.vz * uz; pv.x = t.x - ux * (pv.t.rad + t.t.rad); pv.z = t.z - uz * (pv.t.rad + t.t.rad); if (vn > 0) { pv.vx -= vn * ux * 1.3; pv.vz -= vn * uz * 1.3; if (vn > 5) bump(); if (vn > 3) { const st = (vn - 3) / 14, mx = (pv.x + t.x) / 2, mz = (pv.z + t.z) / 2; beschaedige(pv, st, mx, mz, true); beschaedige(t, st, mx, mz, false); } } t.wait = 2; t.sp = 0; }
    for (const u of traffic) { if (u === t || !u.live || u.rd !== rd || u.dir !== t.dir || (u.kind === 'velo' && t.kind !== 'velo' && rd.w >= 6.5)) continue;   // breite Strasse: Autos fahren am Velo vorbei
      const gap = (u.s - t.s) * t.dir; if (gap <= 0 || gap > 12 + t.sp * 1.6) continue;   // Abstand zum Vorderwagen
      const L = (t.t.L + u.t.L) / 2 + 2.5; want = Math.min(want, gap < L ? 0 : Math.max(0, u.sp) + (gap - L) * .6); }
    t.bremst = want < t.sp - .6 || (want < .2 && t.sp < 1.5);                                                                                 // Bremslichter (updFzLicht)
    t.sp += clamp(want - t.sp, -22 * dt, 7 * dt); t.s += t.sp * t.dir * dt;
    if ((t.dir > 0 ? rd.len - t.s : t.s) < 35 && t.planRd !== rd) { t.planRd = rd; t.plan = null; const po = nodeOpts(t.dir > 0 ? rd.k1 : rd.k0).filter(o => o.rd !== rd && o.rd.cls <= 4 && (o.end === 0 || !(o.rd.fl & 2)));   // nächstes Stück 35 m vorher wählen
      if (po.length) { const o = t.plan = po[Math.random() * po.length | 0]; roadPos(rd, t.dir > 0 ? rd.len : 0, _bl1); roadPos(o.rd, o.end === 0 ? Math.min(6, o.rd.len) : Math.max(0, o.rd.len - 6), _bl2);
        const sg = o.end === 0 ? 1 : -1, cx = _bl1.tx * t.dir, cz = _bl1.tz * t.dir, nx = _bl2.tx * sg, nz = _bl2.tz * sg, w = Math.atan2(cx * nz - cz * nx, cx * nx + cz * nz);
        if (po.length >= 2 && Math.abs(w) > .35) { t.blink = w > 0 ? 1 : -1; t.blinkT = 0; } } }                                                   // an Kreuzungen beim Abbiegen blinken (+1 rechts, -1 links)
    if (t.blinkT > 0) { t.blinkT -= dt; if (t.blinkT <= 0) t.blink = 0; }
    if (t.s < 0 || t.s > rd.len) { const opts = nodeOpts(t.s < 0 ? rd.k0 : rd.k1).filter(o => o.rd !== rd && o.rd.cls <= 4 && (o.end === 0 || !(o.rd.fl & 2)));
      let frei = opts.filter(o => !traffic.some(u => u !== t && u.live && u.rd === o.rd && u.dir === (o.end === 0 ? 1 : -1) && (o.end === 0 ? u.s : o.rd.len - u.s) < (t.t.L + u.t.L) / 2 + 2));   // Anfang des nächsten Stücks frei?
      if (opts.length && !frei.length) { t.s = clamp(t.s, 0, rd.len); t.sp = 0; t.endW = (t.endW || 0) + dt;                              // sonst am Ende warten; nach 12 s ausser Sicht (über 80 m) neu einsetzen, damit sich nichts verkeilt
        if (t.endW > 12 && Math.hypot(t.x - px, t.z - pz) > 80) { t.endW = 0; t.live = false; t.m.visible = false; continue; } }
      else if (opts.length) { t.endW = 0; const o = (t.plan && frei.find(q => q.rd === t.plan.rd && q.end === t.plan.end)) || frei[Math.random() * frei.length | 0]; if (t.blink) t.blinkT = 1.5; t.rd = o.rd; t.dir = o.end === 0 ? 1 : -1; t.s = o.end === 0 ? 0 : o.rd.len; } else if (rd.fl & 2) { t.live = false; t.m.visible = false; continue; } else { t.dir = -t.dir; t.s = clamp(t.s, 0, rd.len); } }
    const y = ground(t.x, t.z, t.y + 1), y2 = ground(t.x + dirx * 3, t.z + dirz * 3, y + 1), ta = Math.atan2(dirx, dirz); t.a = isNaN(t.a) ? ta : t.a + angDiff(t.a, ta) * Math.min(1, dt * 7); t.y = y; t.m.position.set(t.x, y + fahrbahnRest(rd), t.z); t.m.rotation.set(-Math.atan2(y2 - y, 3), t.a, 0);
  }
}

/* ============================================================ Fussgaenger */
const HUND_FELL = [['#7a5230', '#4a3020'], ['#1d1d1f', '#3a3a3c'], ['#d9b27a', '#b08850'], ['#f0ece4', '#c8c0b4'], ['#8a8580', '#5a5550']], HUND_GEO = HUND_FELL.map(([F, D]) => { const K = zugBauer();   // Hunde an der Leine (genähert)
  K.kiste(-.1, .1, .25, .45, -.28, .25, F); for (const sx of [-.06, .06]) for (const z of [-.22, .18]) K.kiste(sx - .025, sx + .025, 0, .27, z - .025, z + .025, F); K.kiste(-.08, .08, .38, .55, .22, .42, F);   // Rumpf, Beine, Kopf
  K.kiste(-.04, .04, .4, .48, .42, .53, D); K.kiste(-.012, .012, .45, .48, .53, .545, '#111111'); for (const s of [-1, 1]) K.kiste(s * .05, s * .09, .5, .6, .26, .32, D); K.kiste(-.02, .02, .4, .48, -.4, -.27, F);   // Schnauze, Nase, Ohren, Schwanz
  return K.geo(); }), LEINE_GEO = new THREE.CylinderGeometry(.008, .008, 1, 4).translate(0, .5, 0), LEINE_MAT = new THREE.MeshLambertMaterial({ color: '#b3262b' });
function hundGeo(k) { const F = HUND_FELL[k]; return tierGeo(KUH.H, 'hund', [F[0], F[1], '#111111', '#141210', '#b3262b']) || HUND_GEO[k]; }   // Hund aus Blender (modelle/hund.glb, pipeline/blender/hund.py): Fell, Abzeichen, Nase, Augen, rotes Halsband
const RUCK_GEO = new THREE.BoxGeometry(.3, .42, .17), RUCK_MAT = ['#b3262b', '#2b5d8a', '#3f6b3a', '#d9822b', '#3a3d42'].map(c => new THREE.MeshLambertMaterial({ color: c }));   // Rucksäcke der Wanderer
function buildPeds() {
  const r = rng32(31); for (let i = 0; i < (coarse ? 14 : 26); i++) { const P = makeHuman(passant(r)); P.g.scale.setScalar(.92 + r() * .14); P.g.visible = false; scene.add(P.g); const ruck = new THREE.Mesh(RUCK_GEO, RUCK_MAT[i % RUCK_MAT.length]); ruck.position.set(0, .36, -.2); ruck.visible = false; ruck.castShadow = true; P.hips.add(ruck); let hund = null; if (i % 4 === 1) { const m = new THREE.Mesh(hundGeo(i % HUND_GEO.length), ZUG_MAT), l = new THREE.Mesh(LEINE_GEO, LEINE_MAT); m.castShadow = true; m.visible = l.visible = false; scene.add(m, l); hund = { m, l, s: .85 + r() * .4 }; }   // jeder vierte mit Hund
    peds.push({ hund, ruck, P, rd: null, s: 0, dir: 1, off: 0, x: 0, z: 0, y: 1e9, sp: 1.25 + r() * .5, ph: r() * 6, down: 0, live: false }); }
}
const _hdV = new THREE.Vector3(), _hdQ = new THREE.Quaternion(), _hdU = new THREE.Vector3(0, 1, 0);
function updHunde() { for (const p of peds) { const h = p.hund; if (!h) continue; const an = p.live && p.P.g.visible && p.down <= 0 && p.y < 1e8; h.m.visible = h.l.visible = an; if (!an) continue;
    const g = p.P.g, a = g.rotation.y, fx = Math.sin(a), fz = Math.cos(a), rx = -fz, rz = fx, sc = g.scale.x, hx = p.x + fx * .9 + rx * .55, hz = p.z + fz * .9 + rz * .55, geht = !p.warte;   // Hund vorn rechts
    h.m.position.set(hx, ground(hx, hz, p.y + 1) + (geht ? Math.abs(Math.sin(p.ph * 2)) * .03 : 0), hz); h.m.rotation.set(0, a, 0); h.m.scale.setScalar(h.s);
    const ax = p.x + rx * .28 * sc, ay = p.y + .88 * sc, az = p.z + rz * .28 * sc, bx = hx + fx * .3 * h.s, by = h.m.position.y + .38 * h.s, bz = hz + fz * .3 * h.s;   // Leine von der Hand zum Halsband
    _hdV.set(bx - ax, by - ay, bz - az); const L = _hdV.length(); _hdQ.setFromUnitVectors(_hdU, _hdV.normalize()); h.l.position.set(ax, ay, az); h.l.quaternion.copy(_hdQ); h.l.scale.set(1, L, 1); } }
const SAY = ['Hoi! Pass uf!', 'Gopfridstutz!', 'He, langsam!', 'Attention!', 'Hallo?! Hier ist Zone 30!'];
function updPeds(dt, px, pz, pv) {
  const dense = !!placeAt(px, pz);
  for (const p of peds) {
    if (!p.live) { const tag = state.time > 7.5 && state.time < 19.5;
      if (!dense && tag && Math.random() < .02 && peds.filter(q => q.live && q.wander).length < (coarse ? 2 : 5)) { const a = Math.random() * TAU, d = 30 + Math.random() * 150, h = nearRoad(px + Math.sin(a) * d, pz + Math.cos(a) * d, 7, 40, false, 7);   // Wanderer auf Pfaden ausserhalb der Orte
        if (h && !(h.rd.feld && peds.some(q => q.live && q.rd === h.rd)) && Math.hypot(h.x - px, h.z - pz) > 20 && !placeAt(h.x, h.z)) { p.rd = h.rd; p.s = h.s; p.dir = Math.random() < .5 ? 1 : -1; p.off = (Math.random() - .5) * h.rd.w * .4; p.live = true; p.quer = null; p.warte = null; p.down = 0; p.flieh = 0; p.fallA = undefined; p.y = 1e9; p.P.g.visible = true; p.P.g.rotation.x = 0; p.ruck.visible = true; p.wander = true; } continue; }
      if (Math.random() < (dense ? .2 : .03)) { const a = Math.random() * TAU, d = 20 + Math.random() * 130, h = nearRoad(px + Math.sin(a) * d, pz + Math.cos(a) * d, 7, 35, false, 2); if (h && !h.rd.feld && Math.hypot(h.x - px, h.z - pz) > 14 && (dense || placeAt(h.x, h.z))) { p.ruck.visible = false; p.wander = false; p.rd = h.rd; p.s = h.s; p.dir = Math.random() < .5 ? 1 : -1; p.off = h.rd.cls >= 6 ? (Math.random() - .5) * h.rd.w * .6 : (h.rd.w / 2 + 1.1) * (Math.random() < .5 ? 1 : -1); p.live = true; p.quer = null; p.warte = null; p.down = 0; p.flieh = 0; p.fallA = undefined; p.y = 1e9; p.P.g.visible = true; p.P.g.rotation.x = 0; } } continue; }
    if (p.down > 0) { p.down -= dt; p.P.g.rotation.x = lerp(p.P.g.rotation.x, p.down > .6 ? -1.45 : 0, Math.min(1, dt * (p.down > .6 ? 7 : 4))); if (p.fallA !== undefined) p.P.g.rotation.y = p.fallA;   // rückwärts hingefallen (weg vom Schläger), dann aufstehen
      animHuman(p.P, p.ph, 0, false, p.down > .6); continue; }
    const flieht = p.flieh > 0; if (flieht) { p.flieh -= dt; if (!p.fliehDir) { roadPos(p.rd, p.s, _ep); p.dir = _ep.tx * (p.x - px) + _ep.tz * (p.z - pz) >= 0 ? 1 : -1; p.fliehDir = true; } }   // nach einem Schlag: davonrennen
    const rd = p.rd; if (!roadSets.has(rd.set)) { pedQuerEnde(p); p.live = false; p.P.g.visible = false; continue; }
    if (p.quer) { const q = p.quer, step = 1.35 * dt * q.v; p.off += step; if ((q.v > 0 && p.off >= q.ziel) || (q.v < 0 && p.off <= q.ziel)) { p.off = q.ziel; pedQuerEnde(p); if (Math.random() < .5) p.dir = -p.dir; } }   // über den Streifen
    else if (p.warte) { const J = p.warte.J; if (flieht || !roadSets.has(rd.set)) p.warte = null; else if (ampelRotRest(J) > (rd.w + 2.2) / 1.35 + .5) { p.quer = { z: p.warte, ziel: -p.off, v: p.off > 0 ? -1 : 1 }; p.warte.quer++; p.warte = null; } }   // an der Fussgängerampel: bei Rot für die Autos hinüber
    else { const s0 = p.s; p.s += (flieht ? 4.3 : p.sp) * p.dir * dt;
      if (rd.fussampel && rd.cls < 6 && !flieht) for (const f of rd.fussampel) { if ((s0 - f.s) * (p.s - f.s) > 0 || Math.random() > .6) continue; p.s = f.s; p.warte = f; break; }
      if (rd.zebra && rd.cls < 6 && !flieht) for (const z of rd.zebra) { if ((s0 - z.s) * (p.s - z.s) > 0 || Math.random() > .6) continue;   // am Streifen: oft hinüber, wenn kein Auto nahe ist
        let frei = true; for (const t of traffic) if (t.live && t.rd === rd) { const d = t.dir > 0 ? z.s - t.s : t.s - z.s; if (d > -2 && d < 22 + t.sp) { frei = false; break; } }
        if (frei) { p.s = z.s; p.quer = { z, ziel: -p.off, v: p.off > 0 ? -1 : 1 }; z.quer++; break; } } }
    if (p.s < 0 || p.s > rd.len) { const opts = nodeOpts(p.s < 0 ? rd.k0 : rd.k1).filter(o => o.rd !== rd && o.rd.cls >= 2); if (opts.length) { const o = opts[Math.random() * opts.length | 0]; p.rd = o.rd; p.dir = o.end === 0 ? 1 : -1; p.s = o.end === 0 ? 0 : o.rd.len; if (o.rd.cls >= 6) p.off = clamp(p.off, -o.rd.w * .3, o.rd.w * .3); else p.off = (o.rd.w / 2 + 1.1) * Math.sign(p.off || 1); } else { p.dir = -p.dir; p.s = clamp(p.s, 0, rd.len); } }
    const pq = brLeute(p.rd, p.off); roadPos(p.rd, p.s, _ep); p.x = _ep.x - _ep.tz * pq; p.z = _ep.z + _ep.tx * pq; p.y = ground(p.x, p.z, p.y + 1);
    const dd = Math.hypot(p.x - px, p.z - pz), wl = waterLevel(p.x, p.z); if (dd > 240 || (wl > p.y + .4 && !(p.rd.fl & 1))) { pedQuerEnde(p); p.live = false; p.P.g.visible = false; continue; }
    if (pv) { const dx = p.x - pv.x, dz = p.z - pv.z, d = Math.hypot(dx, dz), sp = Math.hypot(pv.vx, pv.vz); if (d < pv.t.rad + .5 && sp > 3 && Math.abs(pv.y - p.y) < 2.5) { p.down = 3.2; toast(SAY[Math.random() * SAY.length | 0]); bump(); } }
    const steht = !!p.warte; p.ph += dt * (flieht ? TAU * 4.3 / 2.8 : steht ? 0 : 4.6 * p.sp); animHuman(p.P, p.ph, steht ? 0 : 1, flieht, false);
    p.P.g.position.set(p.x, p.y + (dd < 60 ? hubGlatt(p, dt, true) : p.hub || 0), p.z); p.P.g.rotation.set(0, p.quer ? Math.atan2(-_ep.tz * p.quer.v, _ep.tx * p.quer.v) : Math.atan2(_ep.tx * p.dir, _ep.tz * p.dir), 0);
  }
}

/* ============================================================ Fahrzeuglichter bei Nacht: Scheinwerfer, Schlusslichter und Lichtkegel auf der Fahrbahn
   für den Strassenverkehr und die Fahrzeuge bis 250 m um die Figur; sichtbar, sobald es dämmert (Helligkeit wie die übrigen Nachtlichter). Kegel 4,5 m breit, 16 m lang (genähert). */
let FZL = null; const _flM = new THREE.Matrix4(), _flT = new THREE.Matrix4(), _flK = new THREE.Matrix4().compose(new THREE.Vector3(0, 0, 0), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), new THREE.Vector3(4.5, 16, 1));
function updFzLicht(px, pz) { const n = nightMats.length ? nightMats[0].emissiveIntensity / .95 : 0, nacht = n >= .2;
  if (!FZL) { const lg = new THREE.BoxGeometry(.4, .14, .03), tex = canvasTex(32, 128, (g, w, h) => { const im = g.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 1 - y / (h - 1), u = Math.abs(x / (w - 1) - .5) * 2, br = .25 + .75 * v, e = clamp((br - u) / .25, 0, 1), a = Math.pow(1 - v, 1.4) * e * (v < .04 ? v / .04 : 1), o = (y * w + x) * 4;
        im.data[o] = 255; im.data[o + 1] = 244; im.data[o + 2] = 214; im.data[o + 3] = a * 255; } g.putImageData(im, 0, 0); });
    FZL = { w: new THREE.InstancedMesh(lg, new THREE.MeshBasicMaterial({ color: '#fff6d8' }), 240), r: new THREE.InstancedMesh(lg, new THREE.MeshBasicMaterial({ color: '#ff2414' }), 240),
      b: new THREE.InstancedMesh(new THREE.BoxGeometry(.44, .17, .03), new THREE.MeshBasicMaterial({ color: '#ff1408' }), 240),
      o: new THREE.InstancedMesh(new THREE.BoxGeometry(.2, .13, .05), new THREE.MeshBasicMaterial({ color: '#ff9a12' }), 240),
      k: new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).translate(0, -.5, 0), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 120) };
    for (const m of Object.values(FZL)) { m.frustumCulled = false; m.count = 0; scene.add(m); } }
  let nw = 0, nr = 0, nk = 0, nb = 0, no = 0; FZL.k.material.opacity = .55 * Math.min(1, n); const bt = performance.now() / 1000;
  const setze = (m, kind, bremst, blinkAn) => { const L = VL[kind]; if (!L || nk >= 120) return; const [y, z, x, zr] = L;
    if (blinkAn && no < 236) { const sx = blinkAn > 0 ? -x - .12 : x + .12; _flT.makeTranslation(sx, y, z + .02); FZL.o.setMatrixAt(no++, _flM.multiplyMatrices(m, _flT)); _flT.makeTranslation(sx, y + .03, -zr - .02); FZL.o.setMatrixAt(no++, _flM.multiplyMatrices(m, _flT)); }   // Blinker vorn und hinten (rechts = -x)
    if (bremst) for (const sx of [-x, x]) { _flT.makeTranslation(sx, y + .03, -zr - .03); FZL.b.setMatrixAt(nb++, _flM.multiplyMatrices(m, _flT)); }   // Bremslichter auch am Tag
    if (!nacht) return;
    for (const sx of [-x, x]) { _flT.makeTranslation(sx, y, z + .01); FZL.w.setMatrixAt(nw++, _flM.multiplyMatrices(m, _flT)); _flT.makeTranslation(sx, y + .03, -zr - .01); FZL.r.setMatrixAt(nr++, _flM.multiplyMatrices(m, _flT)); }
    _flT.makeTranslation(0, .07, z + .3).multiply(_flK); FZL.k.setMatrixAt(nk++, _flM.multiplyMatrices(m, _flT)); };   // Kegel liegt flach und reicht nach vorne
  for (const t of traffic) { if (!t.live || !t.m.visible || Math.abs(t.x - px) > 250 || Math.abs(t.z - pz) > 250 || (!nacht && !t.bremst && !t.blink)) continue; const an = t.blink && (bt * 1.5 + t.id * .13) % 1 < .5 ? t.blink : 0;   // Blinker 1,5-mal je Sekunde
    t.m.updateMatrix(); setze(t.m.matrix, t.kind, t.bremst, an); }
  if (nacht) for (const v of vehicles) { if (!v.driver || !v.g.visible || (v.t.heli) || Math.abs(v.x - px) > 250 || Math.abs(v.z - pz) > 250) continue; v.g.updateMatrix(); setze(v.g.matrix, v.kind, false); }
  for (const [m, c] of [[FZL.w, nw], [FZL.r, nr], [FZL.k, nk], [FZL.b, nb], [FZL.o, no]]) { m.count = c; m.visible = c > 0; m.instanceMatrix.needsUpdate = true; } }
