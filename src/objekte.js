/* ============================================================ Kleinobjekte im Ortsbild: Brunnen, Skulpturen, Statuen, Denkmäler, Gedenksteine, Findlinge,
   Wegkreuze, Bildstöcke, Grenz- und Meilensteine, Fahnenmasten, Uhren, Obelisken, Säulen, Stelen, Wasserräder.
   Daten: o/{ix}_{iz}.json, erzeugt von pipeline/objekte.py aus OpenStreetMap und ergänzt durch stil/objekte/*.json (Form, Masse, Farben, Namen).
   Jedes Objekt wird aus wenigen Grundkörpern mit Vertexfarben gebaut und je 400-m-Feld zu einem Mesh zusammengefasst (Sichtweite OBJ_SICHT).
   Namen erscheinen in der Ortsanzeige, Brunnen plätschern (Geräusche in e_game.js). */
const OBJ_SICHT = 650;
const OBJ_FARBE = { stein: '#a7a398', stone: '#a7a398', granite: '#9b9993', granit: '#9b9993', sandstone: '#b9a47e', sandstein: '#b9a47e', limestone: '#d3ccb9', kalkstein: '#d3ccb9',
  concrete: '#b3b1ab', beton: '#b3b1ab', wood: '#6f5238', holz: '#6f5238', metal: '#55595d', metall: '#55595d', steel: '#8e959b', stahl: '#8e959b', iron: '#3c3e40', eisen: '#3c3e40',
  bronze: '#5e5136', marble: '#e7e4dd', marmor: '#e7e4dd', brick: '#9a5a44', backstein: '#9a5a44', plastic: '#d9d6cf', glass: '#a9c4cc', copper: '#5f8a76', kupfer: '#5f8a76' };
const OBJ_WASSER = '#56717c', OBJ_STRAHL = '#a9c2cb';
const OBJ_STEIN = /^(stone|stein|granite|granit|sandstone|sandstein|limestone|kalkstein|marble|marmor|concrete|beton)$/, OBJ_METALL = /^(metal|metall|iron|eisen|steel|stahl|bronze|copper|kupfer)$/;
const objHex = s => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s) ? s : null;
function objFarbe(o, def) { const c = objHex(o.c); if (c) return c; const m = String(o.material || '').toLowerCase().split(/[;,]/)[0].trim(); return OBJ_FARBE[m] || def; }
function objMaterial(o) { return String(o.material || '').toLowerCase().split(/[;,]/)[0].trim(); }
// Brunnenform: gepflegte Angabe (form) oder OSM-Merkmal fountain=*
function brunnenForm(o) {
  if (o.form) return o.form;
  const f = String(o.fountain || '').toLowerCase();
  if (f === 'stone_block') return 'stein_block';
  if (f === 'bubbler' || f === 'drinking') return 'trinkbrunnen';
  if (f === 'decorative' || f === 'nozzle' || f === 'splash_pad' || f === 'water_feature') return 'trog_rund';
  return 'trog_rechteck';
}
// Teile eines Objekts in seinem eigenen Koordinatensystem (Ursprung am Boden in der Mitte, +x = Längsachse, +z = Vorderseite)
function objTeile(o, rnd) {
  const T = [], M = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => TM(x, y, z, sx, sy, sz, rx, ry, rz);
  const B = (w, h, d, x, y, z, c, ry = 0, rx = 0, rz = 0) => T.push([new THREE.BoxGeometry(w, h, d), c, M(x, y, z, rx, ry, rz)]);
  const Cy = (rt, rb, h, seg, x, y, z, c, rx = 0, rz = 0, offen = false) => T.push([new THREE.CylinderGeometry(rt, rb, h, seg, 1, offen), c, M(x, y, z, rx, 0, rz)]);
  const Sp = (r, x, y, z, c) => T.push([new THREE.SphereGeometry(r, 8, 6), c, M(x, y, z)]);
  const Ic = (r, x, y, z, c, sx, sy, sz, ry) => T.push([new THREE.IcosahedronGeometry(r, 0), c, M(x, y, z, 0, ry, 0, sx, sy, sz)]);
  const stein = objFarbe(o, '#a7a398'), t = o.t, h = +o.h || 0;
  let hoehe = 1, fuss = 0, box = null, kreis = 0;  // Höhe (für Kollision); Grundfläche: fuss = halbe Seite eines Quadrats, box = [u0, u1, v0, v1], kreis = Radius (Achteck); 0 = keine Kollision
  if (t === 'brunnen') {
    const form = brunnenForm(o), c2 = objHex(o.c2), holz = objMaterial(o) === 'wood' || objMaterial(o) === 'holz';
    if (form === 'trinkbrunnen') { Cy(.13, .16, .95, 8, 0, .475, 0, stein); Cy(.24, .14, .12, 8, 0, .9, 0, stein); Cy(.02, .02, .18, 6, .12, .82, 0, '#5b5f63', 0, Math.PI / 2); hoehe = 1; fuss = .2; }
    else if (form === 'stein_block') { const L = +o.l || 1.1, W = +o.b || .8; B(L, .7, W, 0, .35, 0, stein); B(.3, 1.25, .3, -L / 2 + .15, .62, 0, stein); B(L - .3, .03, W - .2, .12, .66, 0, OBJ_WASSER); Cy(.025, .025, .3, 6, -L / 2 + .42, .95, 0, '#5b5f63', 0, Math.PI / 2); hoehe = 1.25; fuss = Math.max(L, W) / 2; }
    else if (form === 'trog_achteck' || form === 'trog_rund' || form === 'schale') {
      const rund = form !== 'trog_achteck', seg = rund ? 18 : 8, R = (+o.b || (rund ? 2.4 : 3.4)) / 2, hb = form === 'schale' ? .5 : .78, y0 = form === 'schale' ? .55 : 0,
        c3 = objHex(o.c3), c4 = objHex(o.c4);                                  // c3: farbig gefasste Säule, c4: Kapitell/Vergoldung
      if (form === 'schale') Cy(.25, .35, .55, 10, 0, .275, 0, stein);
      if (+o.stufe > 0) Cy(R + .7, R + .75, +o.stufe, seg, 0, +o.stufe / 2 - .02, 0, objHex(o.c5) || stein);     // flache Plattform (Stufe) unter dem Trog
      Cy(R, R * (form === 'schale' ? .55 : 1), hb, seg, 0, y0 + hb / 2, 0, stein, 0, 0, true); Cy(R - .12, R - .12, .04, seg, 0, y0 + hb - .14, 0, OBJ_WASSER);
      Cy(R + .04, R + .04, .08, seg, 0, y0 + hb, 0, stein, 0, 0, true);
      if (form !== 'schale') { const hs = h || (rund ? 1.4 : 3.2); Cy(.2, .27, hs, 8, 0, hs / 2, 0, c3 || (c2 && form === 'trog_achteck' && !o.fig ? c2 : stein)); Cy(.34, .26, .16, 8, 0, hs + .08, 0, c4 || stein);
        if (c4) for (const f of [.3, .55, .8]) Cy(.23, .23, .07, 8, 0, hs * f, 0, c4);                      // goldene Ringe an der Säule
        for (const s of [1, -1]) { Cy(.02, .02, .4, 6, s * .38, Math.min(hs, 1.1), 0, '#5b5f63', 0, Math.PI / 2); Cy(.015, .015, Math.min(hs, 1.1) - (hb - .14), 5, s * .6, (Math.min(hs, 1.1) + hb - .14) / 2, 0, OBJ_STRAHL); }
        if (o.fig || form === 'trog_achteck') { const fc = c2 || '#b8a27c', y = hs + .16, k = o.fig ? clamp(hs / 2.6, 1, 1.7) : 1;      // Figur auf dem Stock, bei hohen Säulen lebensgross
          Cy(.13 * k, .19 * k, .75 * k, 8, 0, y + .375 * k, 0, fc); B(.42 * k, .1 * k, .16 * k, 0, y + .7 * k, 0, fc); Sp(.11 * k, 0, y + .86 * k, 0, objHex(o.c6) || fc); hoehe = y + k; } else hoehe = hs + .2; }
      else hoehe = y0 + hb;
      kreis = R + (+o.stufe > 0 ? .7 : 0);
    } else if (form === 'modern') { const L = +o.l || 2.6, W = +o.b || 2.6; B(L, .35, W, 0, .175, 0, stein); B(L - .3, .03, W - .3, 0, .34, 0, OBJ_WASSER); hoehe = .4; fuss = Math.max(L, W) / 2; }
    else {                                              // klassischer Schweizer Dorfbrunnen: rechteckiger Trog, Brunnenstock mit Röhre an der Schmalseite
      const L = +o.l || 3.0, W = +o.b || 1.3, Ht = .8, d = holz ? .12 : .17, tc = holz ? objFarbe(o, '#6f5238') : stein, sc = c2 || (holz ? '#6f5238' : stein), hs = h || 1.75;
      B(L, Ht, d, 0, Ht / 2, W / 2 - d / 2, tc); B(L, Ht, d, 0, Ht / 2, -W / 2 + d / 2, tc); B(d, Ht, W - 2 * d, L / 2 - d / 2, Ht / 2, 0, tc); B(d, Ht, W - 2 * d, -L / 2 + d / 2, Ht / 2, 0, tc);
      B(L - 2 * d, .2, W - 2 * d, 0, .1, 0, tc); B(L - 2 * d, .03, W - 2 * d, 0, Ht - .13, 0, OBJ_WASSER);
      const sx = -L / 2 - .19; B(.36, hs, .36, sx, hs / 2, 0, sc); B(.48, .12, .48, sx, hs + .06, 0, sc);
      if (o.fig) { const fc = c2 || '#c9a35a'; Cy(.11, .15, .55, 8, sx, hs + .4, 0, fc); Sp(.09, sx, hs + .75, 0, fc); hoehe = hs + .85; } else { Sp(.12, sx, hs + .2, 0, sc); hoehe = hs + .3; }
      const ry = Math.min(hs - .35, 1.25); Cy(.025, .025, .5, 6, sx + .38, ry, 0, '#5b5f63', 0, Math.PI / 2); Cy(.016, .016, ry - (Ht - .13), 5, sx + .62, (ry + Ht - .13) / 2, 0, OBJ_STRAHL);
      box = [sx - .2, L / 2, -W / 2, W / 2];
    }
  } else if (t === 'trinkbrunnen') { Cy(.12, .15, .95, 8, 0, .475, 0, stein); Cy(.23, .14, .12, 8, 0, .9, 0, stein); Cy(.02, .02, .16, 6, .1, .84, 0, '#5b5f63', 0, Math.PI / 2); hoehe = 1; fuss = .2; }
  else if (t === 'skulptur') { const hh = h || 2.2, c = objFarbe(o, '#7c7064'); B(.9, .45, .9, 0, .225, 0, '#9c9890'); B(.5, hh * .45, .34, 0, .45 + hh * .225, 0, c, .35); B(.42, hh * .35, .3, .1, .45 + hh * .62, 0, c, 1.1, 0, .18); Ic(.28, 0, .45 + hh * .9, 0, c, 1, 1.2, 1, rnd() * 3); hoehe = .45 + hh; fuss = .45; }
  else if (t === 'statue') { const tot = h || 2.7, ph = Math.min(1.25, tot * .42), fh = tot - ph, c = objFarbe(o, '#5e5136'), so = objHex(o.c2) || '#a7a398', y0 = ph + .06,
      buste = o.fig === 'buste' || /bust/i.test(String(o.artwork_type || '') + String(o.memorial || ''));
    B(.95, ph, .95, 0, ph / 2, 0, so); B(1.1, .12, 1.1, 0, ph - .06, 0, so); B(.8, .06, .8, 0, ph + .03, 0, so);            // Sockel mit Gesims und Plinthe
    if (buste) { const s = Math.min(1.2, fh / 1.0); Cy(.2 * s, .27 * s, .45 * s, 10, 0, y0 + .22 * s, 0, c); B(.56 * s, .2 * s, .3 * s, 0, y0 + .52 * s, 0, c); Cy(.05 * s, .06 * s, .12 * s, 6, 0, y0 + .66 * s, 0, c); Sp(.15 * s, 0, y0 + .82 * s, 0, c); }
    else { const s = fh / 1.75;                    // stehende Figur: Beine, Mantel, Schultern, ein hängender und ein angewinkelter Arm, Kopf
      Cy(.075 * s, .085 * s, .8 * s, 7, -.1 * s, y0 + .4 * s, 0, c); Cy(.075 * s, .085 * s, .8 * s, 7, .1 * s, y0 + .4 * s, .03 * s, c);
      Cy(.17 * s, .26 * s, .66 * s, 10, 0, y0 + 1.03 * s, 0, c); B(.46 * s, .12 * s, .22 * s, 0, y0 + 1.36 * s, 0, c);
      Cy(.05 * s, .055 * s, .62 * s, 6, -.26 * s, y0 + 1.07 * s, 0, c, 0, .12); Cy(.05 * s, .055 * s, .55 * s, 6, .25 * s, y0 + 1.2 * s, .12 * s, c, -.9, -.1);
      Cy(.045 * s, .05 * s, .1 * s, 6, 0, y0 + 1.46 * s, 0, c); Sp(.12 * s, 0, y0 + 1.6 * s, 0, c); }
    hoehe = tot; fuss = .5; }
  else if (t === 'denkmal') { const hh = h || 2.2; B(1.7, .3, 1.7, 0, .15, 0, stein); B(1.1, hh - .45, .6, 0, .3 + (hh - .45) / 2, 0, stein); B(1.22, .15, .72, 0, hh - .075, 0, stein); B(.6, .4, .02, 0, 1.1, .31, '#5e5136'); hoehe = hh; fuss = .85; }
  else if (t === 'gedenkstein' || t === 'findling') { const s = (h || (t === 'findling' ? 1.4 : 1.1)) / 1.4; Ic(s, 0, s * .55, 0, objFarbe(o, '#9a968c'), 1.25, .9, 1, rnd() * 6);
    if (t === 'gedenkstein') B(.5 * s, .34 * s, .03, 0, s * .6, s * .88, '#5e5136'); hoehe = s * 1.3; fuss = s; }
  else if (t === 'gedenktafel') return null;                   // hängt an einer Wand: kein eigener Körper (Name in der Ortsanzeige)
  else if (t === 'wegkreuz') { const m = objMaterial(o), w = objFarbe(o, OBJ_STEIN.test(m) ? '#a7a398' : '#5f4430');
    if (OBJ_STEIN.test(m)) { const hh = h || 2.4, sh = hh - .5; B(.7, .5, .5, 0, .25, 0, w); B(.18, sh, .16, 0, .5 + sh / 2, 0, w); B(Math.min(1.1, .34 * hh), .16, .16, 0, .5 + sh * .78, 0, w); hoehe = hh; }
    else if (OBJ_METALL.test(m)) { B(.6, .5, .5, 0, .25, 0, '#9c9890'); B(.06, 2.0, .06, 0, 1.5, 0, w === '#5f4430' ? '#3c3e40' : w); B(.7, .06, .06, 0, 2.1, 0, w === '#5f4430' ? '#3c3e40' : w); hoehe = 2.5; }
    else { B(.5, .3, .4, 0, .15, 0, '#9c9890'); B(.15, 2.9, .13, 0, 1.45, 0, w); B(1.1, .13, .13, 0, 2.25, 0, w);
      for (const s of [1, -1]) B(.78, .03, .44, 0, 3.0 - .06, s * .18, '#4e3526', 0, s * .62);          // Dächlein
      Cy(.055, .045, .55, 6, 0, 2.02, .1, '#c9b48a'); B(.52, .045, .045, 0, 2.24, .1, '#c9b48a'); hoehe = 3.1; }
    fuss = .25; }
  else if (t === 'kreuz') { const hh = h || 5, m = objMaterial(o), c = objFarbe(o, OBJ_METALL.test(m) ? '#3c3e40' : OBJ_STEIN.test(m) ? '#a7a398' : '#5f4430'); B(.2, hh, .18, 0, hh / 2, 0, c); B(hh * .38, .18, .18, 0, hh * .74, 0, c); hoehe = hh; fuss = .12; }
  else if (t === 'bildstock') { const c = objFarbe(o, '#ece8df'); B(.62, 1.55, .52, 0, .775, 0, c); B(.38, .44, .05, 0, 1.18, .25, '#3a332e'); B(.2, .26, .02, 0, 1.18, .28, '#a87a4a');
    for (const s of [1, -1]) B(.82, .04, .44, 0, 1.72, s * .15, '#8a4a35', 0, s * .6); hoehe = 1.9; fuss = .35; }
  else if (t === 'grenzstein') { B(.26, .55, .2, 0, .27, 0, objFarbe(o, '#aaa59a')); hoehe = .55; }
  else if (t === 'meilenstein') { const c = objFarbe(o, '#b2ad9f'); B(.46, .85, .3, 0, .425, 0, c); Cy(.23, .23, .3, 10, 0, .85, 0, c, Math.PI / 2); hoehe = 1.1; fuss = .25; }
  else if (t === 'fahnenmast') { const hh = h || 9; Cy(.055, .08, hh, 8, 0, hh / 2, 0, '#e9e9e5'); Sp(.09, 0, hh + .07, 0, '#c9a35a');
    const fy = hh - .85; B(1.5, 1.5, .02, .8, fy, 0, '#d52b1e'); B(.94, .28, .035, .8, fy, 0, '#ffffff'); B(.28, .94, .035, .8, fy, 0, '#ffffff'); hoehe = hh; }
  else if (t === 'uhr') { const hh = h || 3.3; Cy(.07, .09, hh, 8, 0, hh / 2, 0, '#2f3b35'); Cy(.38, .38, .1, 18, 0, hh + .3, 0, '#2a2c2c', Math.PI / 2); Cy(.34, .34, .13, 18, 0, hh + .3, 0, '#f2f0e8', Math.PI / 2); hoehe = hh + .7; }
  else if (t === 'obelisk') { const hh = h || 4, c = objFarbe(o, '#b4ae9f'); B(1.3, .45, 1.3, 0, .225, 0, c); T.push([taperBox(.7, hh, .7, .55, .55), c, M(0, .45 + hh / 2, 0)]); T.push([new THREE.ConeGeometry(.28, .4, 4), c, M(0, .45 + hh + .2, 0, 0, Math.PI / 4)]); hoehe = hh + .9; fuss = .65; }
  else if (t === 'saeule') { const hh = h || 3.5, c = objFarbe(o, '#c9c3b5'); B(.9, .35, .9, 0, .175, 0, c); Cy(.27, .31, hh, 12, 0, .35 + hh / 2, 0, c); B(.7, .2, .7, 0, .45 + hh, 0, c); hoehe = hh + .6; fuss = .45;
    if (o.fig) { const g = objHex(o.c2) || (/vergold|gold/i.test(o.fig) ? '#b8953f' : '#5e5136'), y0 = .55 + hh, s = .55;      // Figur auf der Säule
      Cy(.13 * s, .2 * s, .9 * s, 8, 0, y0 + .45 * s, 0, g); B(.36 * s, .1 * s, .18 * s, 0, y0 + .95 * s, 0, g); Sp(.1 * s, 0, y0 + 1.1 * s, 0, g); hoehe = y0 + 1.2 * s; } }
  else if (t === 'stele') { const hh = h || 1.8, c = objFarbe(o, '#a9a499'); B(.9, .2, .5, 0, .1, 0, c); B(.7, hh, .24, 0, .2 + hh / 2, 0, c); hoehe = hh + .2; fuss = .45; }
  else if (t === 'wasserrad') { const R = (h || 3.2) / 2; Cy(R, R, .5, 14, 0, R + .1, 0, '#4a3a2a', 0, Math.PI / 2, true); Cy(.15, .15, .7, 8, 0, R + .1, 0, '#3c3e40', 0, Math.PI / 2); for (let k = 0; k < 4; k++) B(R * 2, .1, .08, 0, R + .1, 0, '#4a3a2a', 0, 0, k * Math.PI / 4); hoehe = 2 * R; fuss = .3; }
  else if (t === 'bank') { const m = objMaterial(o), holz = objFarbe(o, '#7a5a3c'), bein = m === 'concrete' || m === 'beton' || m === 'stein' ? '#a9a69e' : '#3a3d3f', L = +o.l || 1.8;   // Sitzbank: Latten, Lehne, zwei Wangen
    for (const sx of [-L / 2 + .2, L / 2 - .2]) { B(.07, .45, .5, sx, .225, 0, bein); B(.07, .5, .06, sx, .68, -.23, bein, 0, -.15); }
    for (let k = 0; k < 3; k++) B(L, .04, .12, 0, .47, -.15 + k * .14, holz);
    for (let k = 0; k < 2; k++) B(L, .1, .03, 0, .64 + k * .16, -.25 - k * .025, holz, 0, -.15);
    hoehe = .95; }
  else return null;
  return { T, hoehe, fuss, box, kreis };
}
// Ausrichtung: Brunnen längs der nächsten Strasse, Kreuze und Bildstöcke mit der Vorderseite zur Strasse, gepflegte Richtung (Grad, 0 = Längsachse nach Osten) hat Vorrang
function objWinkel(o, X, Z, rnd) {
  if (typeof o.r === 'number') return o.r * Math.PI / 180;
  const hit = nearRoad(X, Z, 9, 30);
  if (!hit) return rnd() * Math.PI;
  if (o.t === 'wegkreuz' || o.t === 'bildstock' || o.t === 'denkmal' || o.t === 'gedenkstein' || o.t === 'statue' || o.t === 'stele' || o.t === 'bank') return Math.atan2(hit.x - X, hit.z - Z);
  return Math.atan2(-hit.tz, hit.tx);
}
function objHaus(R, x, z, rand) {   // geschlossenes Haus aus swissBUILDINGS3D bei (x, z): unter seinem Dach, innerhalb seiner Aussenwände oder näher als rand an einer?
  // Antwort { innen, dach, d, kn } oder null: d = Abstand zur nächsten Aussenwand, kn = Wände bis 3.5 m, nächste zuerst: [Abstand, Fusspunkt x, z, Normale nach aussen x, z].
  // Offene Bauten (Flugdach, Markthalle, gedeckte Brücke) zählen nicht. Die Wände sind beim Bau der Objekte noch nicht als Kollision registriert.
  if (!R.b3) return null; const U = R.b3.U, lx = x - R.x0, lz = z - R.z0; let best = null;
  for (const C of R.b3.ch) { if (Math.abs(C.x - x) > 260 || Math.abs(C.z - z) > 260) continue; let p = C.off;
    for (let bi = 0; bi < C.n; bi++) { const fl = U[p] >> 8, nV = U[p + 2], nT = U[p + 3], nE = U[p + 4], nI = U[p + 5], bx = (U[p + 6] + U[p + 7] * 65536 - 100000) / 10, bz = (U[p + 8] + U[p + 9] * 65536 - 100000) / 10, v0 = p + 12, t0 = v0 + nV * 3, e0 = t0 + nT * 3; p = e0 + nE * 2 + nI * 2;
      if (fl & 1) continue;
      const X = i => bx + U[v0 + i * 3] / 10, Z = i => bz + U[v0 + i * 3 + 2] / 10; let xa = 1e9, xb = -1e9, za = 1e9, zb = -1e9;
      for (let i = 0; i < nV; i++) { const vx = X(i), vz = Z(i); if (vx < xa) xa = vx; if (vx > xb) xb = vx; if (vz < za) za = vz; if (vz > zb) zb = vz; }
      if (lx < xa - rand || lx > xb + rand || lz < za - rand || lz > zb + rand) continue;
      let dach = false, innen = false, d = 1e9; const kn = [];
      for (let i = 0; i < nT && !dach; i++) { const a = U[t0 + i * 3], b = U[t0 + i * 3 + 1], c = U[t0 + i * 3 + 2], ax = X(a), az = Z(a), qx = X(b), qz = Z(b), cx = X(c), cz = Z(c);
        if (Math.abs((qx - ax) * (cz - az) - (cx - ax) * (qz - az)) < 1e-6) continue;
        const d1 = (lx - qx) * (az - qz) - (ax - qx) * (lz - qz), d2 = (lx - cx) * (qz - cz) - (qx - cx) * (lz - cz), d3 = (lx - ax) * (cz - az) - (cx - ax) * (lz - az);
        if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) dach = true; }
      for (let i = 0; i < nE; i++) { const ia = U[e0 + i * 2], ib = U[e0 + i * 2 + 1], ax = X(ia), az = Z(ia), dx = X(ib) - ax, dz = Z(ib) - az, L2 = dx * dx + dz * dz;
        if ((az > lz) !== (az + dz > lz) && lx < ax + (lz - az) * dx / dz) innen = !innen;          // Strahltest: innerhalb der Aussenwände (Innenhöfe liegen aussen)
        if (L2 < 1e-6) continue; const t = clamp(((lx - ax) * dx + (lz - az) * dz) / L2, 0, 1), ex = ax + dx * t, ez = az + dz * t, e = Math.hypot(lx - ex, lz - ez);
        if (e < d) d = e; if (e < 3.5) { const L = Math.sqrt(L2); kn.push([e, ex + R.x0, ez + R.z0, -dz / L, dx / L]); } }   // die Kanten sind so gerichtet, dass (-dz, dx) nach aussen zeigt
      if (d > 1e8 || !(dach || innen || d < rand)) continue;
      if (!best || (innen && !best.innen) || (innen === best.innen && (dach && !best.dach || dach === best.dach && d < best.d))) best = { innen, dach, d, kn }; } }
  if (best) best.kn.sort((a, b) => a[0] - b[0]);
  return best; }
const objImHaus = (R, x, z, rand) => !!objHaus(R, x, z, rand);
async function buildObjekte(R, list) {                // in Häppchen (≤ 8 ms je Bild), damit grosse Städte beim Nachladen nicht ruckeln
  const x0 = R.x0, z0 = R.z0, rnd = rng32(R.ix * 31337 + R.iz * 7331 | 0), felder = new Map(), drop = function () { this.array = null; }; R.objN = []; R.objW = []; R.objMs = []; R.objK = [];
  let t0 = performance.now(), n = 0; const feld = new Map(); if (R.b3) for (const C of R.b3.ch) feld.set(Math.floor(C.x / 400) + ',' + Math.floor(C.z / 400), C.n);
  const dicht = (x, z) => feld.get(Math.floor(x / 400) + ',' + Math.floor(z / 400)) || 0; R.objF = [];          // objF: Grundflächen [x, z, r] (kein Gras darin)
  for (const o of list) {
    if (performance.now() - t0 > 8) { await tick(); t0 = performance.now(); if (R.dead) return; }       // Zeit nach jedem Objekt prüfen: die Hausprüfung kann in Altstädten einige ms kosten
    let X = o.x, Z = o.z; if (X < x0 - 50 || X > x0 + REG + 50 || Z < z0 - 50 || Z > z0 + REG + 50) continue;
    if (o.ivs) {                                       // IVS-Wegbegleiter (Lage auf einige Meter genau): an den Rand des nächsten Wegs rücken, nie auf die Fahrbahn oder in ein Haus
      const hit = nearRoad(X, Z, 9, 30); if (!hit) continue; const nx = -hit.tz, nz = hit.tx, sd = (X - hit.x) * nx + (Z - hit.z) * nz >= 0 ? 1 : -1,
        ab = hit.rd.w / 2 + (hit.rd.cls <= 5 && dicht(X, Z) > 12 ? 2.4 : 1.4);       // im Ort hinter Trottoir und Fussgängerspur
      X = hit.x + nx * sd * ab; Z = hit.z + nz * sd * ab; if (collide(X, Z, .6, H(X, Z) + 1) || objImHaus(R, X, Z, .6) || (R.wm && regWater(R, X, Z))) continue; }
    if (o.t === 'kirche') { R.objK.push({ x: X, z: Z, n: o.n, g: o.g, bau: o.bau, nGl: o.gl, ton: o.ton }); continue; }      // nur Glockenstandort (Geräusche), kein Körper
    if (!o.ivs && o.q !== 1) { const hit = nearRoad(X, Z, 3, 12); if (hit && hit.d < hit.rd.w / 2 + .6) {           // ungenauer Punkt auf einer Hauptstrasse: an den Strassenrand
        const nx = -hit.tz, nz = hit.tx, sd = (X - hit.x) * nx + (Z - hit.z) * nz >= 0 ? 1 : -1, ab = hit.rd.w / 2 + 1.8, nX = hit.x + nx * sd * ab, nZ = hit.z + nz * sd * ab;
        if (!objImHaus(R, nX, nZ, .5)) { X = nX; Z = nZ; } } }                       // nur verschieben, wenn dort kein Haus steht
    let wand = null;                                   // OSM-Punkt unter dem Dach eines Hauses: tief drin = Innenraum, nahe der Wand = Wandbrunnen, Fassadenfigur, Uhr, Relief
    if (!o.ivs && o.q !== 1 && o.t !== 'gedenktafel') { const hs = objHaus(R, X, Z, 0); if (hs && hs.dach) { if (hs.d > 3) continue; wand = hs; } }   // Innenraum (Schulhaus, Halle, Museum): ohne Innenräume nicht sichtbar
    if (R.wm && regWater(R, X, Z) && o.t !== 'brunnen') continue;
    const wasser = o.t === 'brunnen' || o.t === 'trinkbrunnen';
    if (wand && !wasser) { if (o.n) R.objN.push({ x: X, z: Z, n: o.n, t: o.t }); continue; }     // an der Fassade: Name in der Ortsanzeige, kein freistehender Körper
    const m = objTeile(o, rnd); let aw = null;
    if (wand) { const tf = ((m && (m.box ? Math.max(-m.box[2], m.box[3]) : m.kreis || m.fuss)) || .3) + .05;   // Wandbrunnen: mit dem Rücken an die Hauswand, die Längsseite ihr entlang
      for (const [, fx, fz, nx, nz] of wand.kn) { for (const sg of [1, -1]) { const nX = fx + sg * nx * tf, nZ = fz + sg * nz * tf, h2 = objHaus(R, nX, nZ, 0);   // nächste Wand zuerst; an einer Brandmauer steht das Nachbarhaus
          if (h2 && h2.innen) continue; X = nX; Z = nZ; aw = Math.atan2(sg * nx, sg * nz); break; } if (aw != null) break; }
      if (aw == null) continue; }
    if (o.n) R.objN.push({ x: X, z: Z, n: o.n, t: o.t });
    if (wasser) R.objW.push({ x: X, z: Z, gross: o.t === 'brunnen' && brunnenForm(o) !== 'trinkbrunnen' });
    if (!m) continue;
    const y = H(X, Z) - .03, a0 = objWinkel(o, X, Z, rnd), a = aw == null ? a0 : aw, ca = Math.cos(a), sa = Math.sin(a), W0 = TM(X - x0, y, Z - z0, 1, 1, 1, 0, a, 0);
    const k = Math.floor((X - x0) / 400) + ',' + Math.floor((Z - z0) / 400); let f = felder.get(k); if (!f) felder.set(k, f = { T: [], x: (Math.floor((X - x0) / 400) + .5) * 400 + x0, z: (Math.floor((Z - z0) / 400) + .5) * 400 + z0 });
    for (const p of m.T) { p[2] = W0.clone().multiply(p[2]); f.T.push(p); }
    if (m.fuss || m.box || m.kreis) { const top = y + m.hoehe, P = (u, v) => [X + u * ca + v * sa, Z - u * sa + v * ca], s = m.fuss, b = m.box;      // Kollision: Grundfläche wie der Körper
      const q = b ? [P(b[0], b[2]), P(b[1], b[2]), P(b[1], b[3]), P(b[0], b[3])] : m.kreis ? Array.from({ length: 8 }, (_, k) => P(Math.cos(k * Math.PI / 4) * m.kreis, Math.sin(k * Math.PI / 4) * m.kreis)) : [P(-s, -s), P(s, -s), P(s, s), P(-s, s)];
      q.reverse();                                          // Umlaufsinn wie bei den Gebäuden: aussen bleibt aussen
      for (let i = 0; i < q.length; i++) { const p0 = q[i], p1 = q[(i + 1) % q.length]; regSeg(R, p0[0], p0[1], p1[0], p1[1], top); }
      const rr = b ? Math.max(Math.abs(b[0]), Math.abs(b[1]), Math.abs(b[2]), Math.abs(b[3])) : m.kreis || s; R.objF.push([X, Z, rr + .4]); }
  }
  for (const f of felder.values()) { if (!f.T.length) continue; const g = merge(f.T); for (const p of f.T) p[0].dispose(); g.computeBoundingSphere();
    for (const k in g.attributes) g.attributes[k].onUpload(drop);               // nach dem Hochladen auf die Grafikkarte die Kopie im Hauptspeicher freigeben
    const ms = new THREE.Mesh(g, zPropMat); ms.castShadow = ms.receiveShadow = true; ms.userData.c = { x: f.x, z: f.z }; R.g.add(ms); R.objMs.push(ms);
    if (performance.now() - t0 > 8) { await tick(); t0 = performance.now(); if (R.dead) return; } }
}
// nächstes benanntes Objekt (für die Ortsanzeige) und nächster Brunnen (für das Plätschern)
function objektNear(x, z, r) { let best = null, bd = r; for (const R of regions.values()) { if (R.state !== 'ready' || !R.objN || x < R.x0 - r || x > R.x0 + REG + r || z < R.z0 - r || z > R.z0 + REG + r) continue;
    for (const o of R.objN) { const d = Math.hypot(o.x - x, o.z - z); if (d < bd) { bd = d; best = o; } } } return best; }
function brunnenNear(x, z, r) { let best = null, bd = r; for (const R of regions.values()) { if (R.state !== 'ready' || !R.objW || x < R.x0 - r || x > R.x0 + REG + r || z < R.z0 - r || z > R.z0 + REG + r) continue;
    for (const o of R.objW) { const d = Math.hypot(o.x - x, o.z - z) * (o.gross ? 1 : 1.8); if (d < bd) { bd = d; best = o; } } } return best ? { o: best, d: bd } : null; }
function objVisible(px, pz) { for (const R of regions.values()) if (R.state === 'ready' && R.objMs) for (const m of R.objMs) { const c = m.userData.c; m.visible = Math.hypot(c.x - px, c.z - pz) < OBJ_SICHT + 300; } }
