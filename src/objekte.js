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
  if (f === 'jet_water') return 'fontaene';               // Wasserstrahl: height ist die Strahlhöhe, nicht die eines Brunnenstocks
  return 'trog_rechteck';
}
// Netz aus modelle/moebel.glb nach Bereichen getrennt, je Bereich eine Farbe aus F (Teile für merge), null ohne Modell
const _objBlR = new Map();
function objBlenderTeile(n, F, m = null) { const V = KUH.Moeb && KUH.Moeb[n]; if (!V) return null; let L = _objBlR.get(n);
  if (!L) { const I = V.idx.array, J = new Map(); for (let i = 0; i < I.length; i += 3) { const r = V.reg[I[i]]; let a = J.get(r); if (!a) J.set(r, a = []); a.push(I[i], I[i + 1], I[i + 2]); }
    L = [...J].map(([r, a]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', V.pos); g.setAttribute('normal', V.nor); g.setIndex(a); return [g, r]; }); _objBlR.set(n, L); }
  return L.map(([g, r]) => [g, F[r] || F[0], m || new THREE.Matrix4()]); }   // ohne Matrix: am Ursprung des Objekts (sonst bricht buildObjekte für die ganze Region ab)
// Büste: Oberkörper der Menschenfigur, unten offen, steht auf einem Fuss. Schnittkante am Rumpf auf 1,25 m, zu den Schultern hin ansteigend (keine Armstummel); Ecken darunter liegen genau auf der Kante
let _objBueste = null;
function objBueste() { if (_objBueste) return _objBueste; const f = 0x808080, S = menschStatisch({ skin: f, hair: f, top: f, sleeve: f, oberarm: f, bottom: f, beine: f, shoes: f, collar: f, long: false }, () => null, coarse ? '_fern' : '_grob'); if (!S) return null;
  const a = S.attributes.position.array.slice(), I = S.index.array, J = [], kante = x => { const t = Math.max(0, Math.min(1, (Math.abs(x) - .12) / .13)); return 1.25 + .16 * t * t; }, frei = k => a[k * 3 + 1] > kante(a[k * 3]);
  for (let i = 0; i < I.length; i += 3) if (frei(I[i]) || frei(I[i + 1]) || frei(I[i + 2])) J.push(I[i], I[i + 1], I[i + 2]);
  for (const k of new Set(J)) a[k * 3 + 1] = Math.max(a[k * 3 + 1], kante(a[k * 3]));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('normal', S.attributes.normal); g.setIndex(J); return _objBueste = g; }
// Korpus am Wegkreuz: Menschenfigur aus Blender mit ausgebreiteten Armen, einfarbig
let _objKorpus = null;
function objKorpus() { if (_objKorpus) return _objKorpus; const f = 0x808080;
  return _objKorpus = menschStatisch({ skin: f, hair: f, top: f, sleeve: f, oberarm: f, bottom: f, beine: f, shoes: f, collar: f, long: false }, P => { P.armL.rotation.z = 1.4; P.armR.rotation.z = -1.4; return null; }, '_fern'); }
// Statue: Menschenfigur aus Blender (mensch.glb) in fester Haltung, einfarbig (Farbe setzt merge), null, solange die Figur nicht geladen ist
let _objStatue = null;
function objStatue() { if (_objStatue) return _objStatue; const f = 0x808080;
  return _objStatue = menschStatisch({ skin: f, hair: f, top: f, sleeve: f, oberarm: f, bottom: f, beine: f, shoes: f, collar: f, long: false }, P => {   // Standbein links, rechter Arm angewinkelt nach vorn
    P.armR.rotation.x = -.55; P.foreR.rotation.x = -1.25; P.armL.rotation.z = .08; P.legR.rotation.x = -.08; P.shinR.rotation.x = .12; return null; }, coarse ? '_fern' : '_grob'); }
// Netz aus modelle/moebel.glb als Teil [Geometrie, Farbe, Matrix] (null, solange das Modell nicht geladen ist)
const _objBl = new Map();
function objBlender(n, c, m) { const V = KUH.Moeb && KUH.Moeb[n]; if (!V) return null; let g = _objBl.get(n);
  if (!g) { g = new THREE.BufferGeometry(); g.setAttribute('position', V.pos); g.setAttribute('normal', V.nor); g.setIndex(V.idx); _objBl.set(n, g); } return [g, c, m]; }
// Teile eines Objekts in seinem eigenen Koordinatensystem (Ursprung am Boden in der Mitte, +x = Längsachse, +z = Vorderseite)
function objTeile(o, rnd, li = Infinity) {          // li: lichte Höhe unter einem offenen Dach (Perrondach, Flugdach)
  const T = [], M = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => TM(x, y, z, sx, sy, sz, rx, ry, rz);
  const B = (w, h, d, x, y, z, c, ry = 0, rx = 0, rz = 0) => T.push([new THREE.BoxGeometry(w, h, d), c, M(x, y, z, rx, ry, rz)]);
  const Cy = (rt, rb, h, seg, x, y, z, c, rx = 0, rz = 0, offen = false) => T.push([new THREE.CylinderGeometry(rt, rb, h, seg, 1, offen), c, M(x, y, z, rx, 0, rz)]);
  const Sp = (r, x, y, z, c) => T.push([new THREE.SphereGeometry(r, 8, 6), c, M(x, y, z)]);
  const Ic = (r, x, y, z, c, sx, sy, sz, ry) => T.push([new THREE.IcosahedronGeometry(r, 0), c, M(x, y, z, 0, ry, 0, sx, sy, sz)]);
  const stein = objFarbe(o, '#a7a398'), t = o.t, h = +o.h || 0;
  let hoehe = 1, fuss = 0, box = null, kreis = 0, strahl = 0;  // Höhe (für Kollision); strahl: Höhe eines Wasserstrahls (eigenes, durchscheinendes Netz); Grundfläche: fuss = halbe Seite eines Quadrats, box = [u0, u1, v0, v1], kreis = Radius (Achteck); 0 = keine Kollision
  if (t === 'brunnen') {
    const form = brunnenForm(o), c2 = objHex(o.c2), holz = objMaterial(o) === 'wood' || objMaterial(o) === 'holz';
    if (form === 'trinkbrunnen') { const TB = objBlender('trinkbrunnen', stein, M(0, 0, 0)); if (TB) T.push(TB); else { Cy(.13, .16, .95, 8, 0, .475, 0, stein); Cy(.24, .14, .12, 8, 0, .9, 0, stein); } Cy(.02, .02, .18, 6, .12, .82, 0, '#5b5f63', 0, Math.PI / 2); hoehe = 1; fuss = .2; }   // Säule mit Becken aus Blender
    else if (form === 'stein_block') { const L = +o.l || 1.1, W = +o.b || .8; B(L, .7, W, 0, .35, 0, stein); B(.3, 1.25, .3, -L / 2 + .15, .62, 0, stein); B(L - .3, .03, W - .2, .12, .66, 0, OBJ_WASSER); Cy(.025, .025, .3, 6, -L / 2 + .42, .95, 0, '#5b5f63', 0, Math.PI / 2); hoehe = 1.25; fuss = Math.max(L, W) / 2; }
    else if (form === 'fontaene') {                  // rundes Becken, darin ein Wasserstrahl (objFontaene); Strahlhöhe nach OSM height (höchstens 12 m), sonst 2.5 m genähert. Im See: nur der Strahl
      const R = (+o.b || 3) / 2, hb = .5, hj = clamp(h || 2.5, .5, 12);
      Cy(R, R, hb, 18, 0, hb / 2, 0, stein, 0, 0, true); Cy(R - .1, R - .1, .04, 18, 0, hb - .12, 0, OBJ_WASSER); Cy(R + .04, R + .04, .08, 18, 0, hb, 0, stein, 0, 0, true);
      hoehe = hb + hj; kreis = R + .04; strahl = hj; }
    else if (form === 'trog_achteck' || form === 'trog_rund' || form === 'schale') {
      const rund = form !== 'trog_achteck', seg = rund ? 18 : 8, R = (+o.b || (rund ? 2.4 : 3.4)) / 2, hb = form === 'schale' ? .5 : .78, y0 = form === 'schale' ? .55 : 0,
        c3 = objHex(o.c3), c4 = objHex(o.c4);                                  // c3: farbig gefasste Säule, c4: Kapitell/Vergoldung
      if (form === 'schale') { const SS = objBlender('schalensockel', stein, M(0, 0, 0)); if (SS) T.push(SS); else Cy(.25, .35, .55, 10, 0, .275, 0, stein); }
      if (+o.stufe > 0) Cy(R + .7, R + .75, +o.stufe, seg, 0, +o.stufe / 2 - .02, 0, objHex(o.c5) || stein);     // flache Plattform (Stufe) unter dem Trog
      const R0 = rund ? 1.2 : 1.7, BT = objBlender(form === 'schale' ? 'schale' : rund ? 'brunnenrund' : 'brunnen8', stein, M(0, 0, 0, 0, 0, 0, R / R0, 1, R / R0));   // Trog bzw. Schale aus Blender, auf den Radius gestreckt
      if (BT) T.push(BT); else { Cy(R, R * (form === 'schale' ? .55 : 1), hb, seg, 0, y0 + hb / 2, 0, stein, 0, 0, true); Cy(R + .04, R + .04, .08, seg, 0, y0 + hb, 0, stein, 0, 0, true); }
      Cy(R - .12, R - .12, .04, seg, 0, y0 + hb - .14, 0, OBJ_WASSER);
      if (form !== 'schale') { const hs = h || (rund ? 1.4 : 3.2), sc = c3 || (c2 && form === 'trog_achteck' && !o.fig ? c2 : stein), BS = [objBlender('saeulenfuss', sc, M(0, 0, 0)), objBlender('saeulenschaft', sc, M(0, .2, 0, 0, 0, 0, 1, hs - .2, 1)), objBlender('saeulenkapitell', c4 || stein, M(0, hs, 0))];
        if (BS.every(Boolean)) T.push(...BS); else { Cy(.2, .27, hs, 8, 0, hs / 2, 0, sc); Cy(.34, .26, .16, 8, 0, hs + .08, 0, c4 || stein); }   // Säule aus Blender: Fuss, gestreckter Schaft, Kapitell
        if (c4) for (const f of [.3, .55, .8]) Cy(.23, .23, .07, 8, 0, hs * f, 0, c4);                      // goldene Ringe an der Säule
        for (const s of [1, -1]) { Cy(.02, .02, .4, 6, s * .38, Math.min(hs, 1.1), 0, '#5b5f63', 0, Math.PI / 2); Cy(.015, .015, Math.min(hs, 1.1) - (hb - .14), 5, s * .6, (Math.min(hs, 1.1) + hb - .14) / 2, 0, OBJ_STRAHL); }
        if (o.fig || form === 'trog_achteck') { const fc = c2 || '#b8a27c', y = hs + .16, k = o.fig ? clamp(hs / 2.6, 1, 1.7) : 1;      // Figur auf dem Stock, bei hohen Säulen lebensgross
          if (objStatue()) T.push([objStatue(), fc, M(0, y, 0, 0, 0, 0, k / 1.75, k / 1.75, k / 1.75)]); else { Cy(.13 * k, .19 * k, .75 * k, 8, 0, y + .375 * k, 0, fc); B(.42 * k, .1 * k, .16 * k, 0, y + .7 * k, 0, fc); Sp(.11 * k, 0, y + .86 * k, 0, objHex(o.c6) || fc); } hoehe = y + k; } else hoehe = hs + .2; }   // Figur aus der Blender-Menschenfigur
      else hoehe = y0 + hb;
      kreis = R + (+o.stufe > 0 ? .7 : 0);
    } else if (form === 'modern') { const L = +o.l || 2.6, W = +o.b || 2.6; B(L, .35, W, 0, .175, 0, stein); B(L - .3, .03, W - .3, 0, .34, 0, OBJ_WASSER); hoehe = .4; fuss = Math.max(L, W) / 2; }
    else {                                              // klassischer Schweizer Dorfbrunnen: rechteckiger Trog, Brunnenstock mit Röhre an der Schmalseite
      const L = +o.l || 3.0, W = +o.b || 1.3, Ht = .8, d = holz ? .12 : .17, tc = holz ? objFarbe(o, '#6f5238') : stein, sc = c2 || (holz ? '#6f5238' : stein), hs = h || 1.75;
      const BT = objBlender('brunnentrog', tc, M(0, 0, 0, 0, 0, 0, L / 3, 1, W / 1.3));                       // Trog aus Blender (modelle/moebel.glb), auf Länge und Breite gestreckt
      if (BT) T.push(BT); else { B(L, Ht, d, 0, Ht / 2, W / 2 - d / 2, tc); B(L, Ht, d, 0, Ht / 2, -W / 2 + d / 2, tc); B(d, Ht, W - 2 * d, L / 2 - d / 2, Ht / 2, 0, tc); B(d, Ht, W - 2 * d, -L / 2 + d / 2, Ht / 2, 0, tc); B(L - 2 * d, .2, W - 2 * d, 0, .1, 0, tc); }
      B(L - 2 * d, .03, W - 2 * d, 0, Ht - .13, 0, OBJ_WASSER);
      const sx = -L / 2 - .19, BS = [objBlender('brunnenfuss', sc, M(sx, 0, 0)), objBlender('brunnenschaft', sc, M(sx, .26, 0, 0, 0, 0, 1, hs - .26, 1)), objBlender('brunnenkapitell', sc, M(sx, hs - .03, 0))];   // Stock: Fuss, gestreckter Schaft, Kapitell
      if (BS.every(Boolean)) T.push(...BS); else { B(.36, hs, .36, sx, hs / 2, 0, sc); B(.48, .12, .48, sx, hs + .06, 0, sc); }
      if (o.fig) { const fc = c2 || '#c9a35a'; if (objStatue()) T.push([objStatue(), fc, M(sx, hs + .12, 0, 0, 0, 0, .42, .42, .42)]); else { Cy(.11, .15, .55, 8, sx, hs + .4, 0, fc); Sp(.09, sx, hs + .75, 0, fc); } hoehe = hs + .85; } else { Sp(.12, sx, hs + .2, 0, sc); hoehe = hs + .3; }   // Figur auf dem Stock aus der Blender-Menschenfigur
      const ry = Math.min(hs - .35, 1.25); Cy(.025, .025, .5, 6, sx + .38, ry, 0, '#5b5f63', 0, Math.PI / 2); Cy(.016, .016, ry - (Ht - .13), 5, sx + .62, (ry + Ht - .13) / 2, 0, OBJ_STRAHL);
      box = [sx - .2, L / 2, -W / 2, W / 2];
    }
  } else if (t === 'trinkbrunnen') { const TB = objBlender('trinkbrunnen', stein, M(0, 0, 0)); if (TB) T.push(TB); else { Cy(.12, .15, .95, 8, 0, .475, 0, stein); Cy(.23, .14, .12, 8, 0, .9, 0, stein); } Cy(.02, .02, .16, 6, .1, .84, 0, '#5b5f63', 0, Math.PI / 2); hoehe = 1; fuss = .2; }
  else if (t === 'skulptur') { const hh = h || 2.2, c = objFarbe(o, '#7c7064'); B(.9, .45, .9, 0, .225, 0, '#9c9890'); B(.5, hh * .45, .34, 0, .45 + hh * .225, 0, c, .35); B(.42, hh * .35, .3, .1, .45 + hh * .62, 0, c, 1.1, 0, .18); Ic(.28, 0, .45 + hh * .9, 0, c, 1, 1.2, 1, rnd() * 3); hoehe = .45 + hh; fuss = .45; }
  else if (t === 'statue') { const tot = h || 2.7, ph = Math.min(1.25, tot * .42), fh = tot - ph, c = objFarbe(o, '#5e5136'), so = objHex(o.c2) || '#a7a398', y0 = ph + .06,
      buste = o.fig === 'buste' || /bust/i.test(String(o.artwork_type || '') + String(o.memorial || ''));
    B(.95, ph, .95, 0, ph / 2, 0, so); B(1.1, .12, 1.1, 0, ph - .06, 0, so); B(.8, .06, .8, 0, ph + .03, 0, so);            // Sockel mit Gesims und Plinthe
    if (buste) { const s = Math.min(1.2, fh / 1.0), BU = objBueste();
      if (BU) { B(.4 * s, .12 * s, .3 * s, 0, y0 + .06 * s, 0, c); T.push([BU, c, M(0, y0 + .1 * s - 1.25 * 1.5 * s, 0, 0, 0, 0, 1.5 * s, 1.5 * s, 1.5 * s)]); }   // Büste: Oberkörper der Blender-Menschenfigur auf einem kleinen Fuss
      else { Cy(.2 * s, .27 * s, .45 * s, 10, 0, y0 + .22 * s, 0, c); B(.56 * s, .2 * s, .3 * s, 0, y0 + .52 * s, 0, c); Cy(.05 * s, .06 * s, .12 * s, 6, 0, y0 + .66 * s, 0, c); Sp(.15 * s, 0, y0 + .82 * s, 0, c); } }
    else if (objStatue()) T.push([objStatue(), c, M(0, y0, 0, 0, 0, 0, fh / 1.75, fh / 1.75, fh / 1.75)]);   // stehende Figur aus der Blender-Menschenfigur (feste Haltung), auf die Figurhöhe gestreckt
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
    if (OBJ_STEIN.test(m)) { const hh = h || 2.4, sh = hh - .5, bw = Math.min(1.1, .34 * hh), SK = [objBlender('steinkreuz_sockel', w, M(0, 0, 0)), objBlender('steinkreuz_schaft', w, M(0, .5, 0, 0, 0, 0, 1, sh, 1)), objBlender('steinkreuz_balken', w, M(0, .5 + sh * .78, 0, 0, 0, 0, bw, 1, 1))];   // aus Blender, auf Höhe und Balkenlänge gestreckt
      if (SK.every(Boolean)) T.push(...SK); else { B(.7, .5, .5, 0, .25, 0, w); B(.18, sh, .16, 0, .5 + sh / 2, 0, w); B(bw, .16, .16, 0, .5 + sh * .78, 0, w); } hoehe = hh; }
    else if (OBJ_METALL.test(m)) { B(.6, .5, .5, 0, .25, 0, '#9c9890'); B(.06, 2.0, .06, 0, 1.5, 0, w === '#5f4430' ? '#3c3e40' : w); B(.7, .06, .06, 0, 2.1, 0, w === '#5f4430' ? '#3c3e40' : w); hoehe = 2.5; }
    else { const WK = objBlenderTeile('wegkreuz', [w, '#9c9890', '#4e3526', '#e8e2d0']), KO = objKorpus();   // aus Blender: Sockel, gefaste Balken, Dächlein, dazu der Korpus aus der Menschenfigur
      if (WK) T.push(...WK); else { B(.5, .3, .4, 0, .15, 0, '#9c9890'); B(.15, 2.9, .13, 0, 1.45, 0, w); B(1.1, .13, .13, 0, 2.25, 0, w); for (const s of [1, -1]) B(.78, .03, .44, 0, 3.0 - .06, s * .18, '#4e3526', 0, s * .62); }   // Dächlein
      if (KO) T.push([KO, '#c9b48a', M(0, 1.78, .1, 0, 0, 0, .32, .32, .32)]); else { Cy(.055, .045, .55, 6, 0, 2.02, .1, '#c9b48a'); B(.52, .045, .045, 0, 2.24, .1, '#c9b48a'); } hoehe = 3.1; }
    fuss = .25; }
  else if (t === 'kreuz') { const hh = h || 5, m = objMaterial(o), c = objFarbe(o, OBJ_METALL.test(m) ? '#3c3e40' : OBJ_STEIN.test(m) ? '#a7a398' : '#5f4430'); B(.2, hh, .18, 0, hh / 2, 0, c); B(hh * .38, .18, .18, 0, hh * .74, 0, c); hoehe = hh; fuss = .12; }
  else if (t === 'bildstock') { const c = objFarbe(o, '#ece8df'), BS = objBlenderTeile('bildstock', [c, '#a87a4a', '#3a332e', '#8a4a35']);   // aus Blender: Sockel, Pfeiler, Gesims, Nische mit Bild, Satteldach
    if (BS) T.push(...BS); else { B(.62, 1.55, .52, 0, .775, 0, c); B(.38, .44, .05, 0, 1.18, .25, '#3a332e'); B(.2, .26, .02, 0, 1.18, .28, '#a87a4a'); for (const s of [1, -1]) B(.82, .04, .44, 0, 1.72, s * .15, '#8a4a35', 0, s * .6); }
    hoehe = 1.9; fuss = .35; }
  else if (t === 'grenzstein') { B(.26, .55, .2, 0, .27, 0, objFarbe(o, '#aaa59a')); hoehe = .55; }
  else if (t === 'meilenstein') { const c = objFarbe(o, '#b2ad9f'); B(.46, .85, .3, 0, .425, 0, c); Cy(.23, .23, .3, 10, 0, .85, 0, c, Math.PI / 2); hoehe = 1.1; fuss = .25; }
  else if (t === 'fahnenmast') { const hh = h || 9; Cy(.055, .08, hh, 8, 0, hh / 2, 0, '#e9e9e5'); Sp(.09, 0, hh + .07, 0, '#c9a35a');
    const fy = hh - .85; B(1.5, 1.5, .02, .8, fy, 0, '#d52b1e'); B(.94, .28, .035, .8, fy, 0, '#ffffff'); B(.28, .94, .035, .8, fy, 0, '#ffffff'); hoehe = hh; }
  else if (t === 'uhr') { const hh = h || 3.3;
    if (li < hh + .8 && li >= 2.4) { const r = clamp((li - 2.2) / 2, .2, .38), yc = li - .25 - r;          // unter dem Perrondach: hängt am Dach (unter niedrigen Dächern kleiner, Unterkante um 2 m)
      Cy(.025, .025, .3, 6, 0, li - .15, 0, '#2f3b35'); Cy(r, r, .1, 18, 0, yc, 0, '#2a2c2c', Math.PI / 2); Cy(r - .04, r - .04, .13, 18, 0, yc, 0, '#f2f0e8', Math.PI / 2); hoehe = li - .15; }
    else { Cy(.07, .09, hh, 8, 0, hh / 2, 0, '#2f3b35'); Cy(.38, .38, .1, 18, 0, hh + .3, 0, '#2a2c2c', Math.PI / 2); Cy(.34, .34, .13, 18, 0, hh + .3, 0, '#f2f0e8', Math.PI / 2); hoehe = hh + .7; } }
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
  return { T, hoehe, fuss, box, kreis, strahl };
}
// Ausrichtung: Brunnen längs der nächsten Strasse, Kreuze und Bildstöcke mit der Vorderseite zur Strasse, gepflegte Richtung (Grad, 0 = Längsachse nach Osten) hat Vorrang
function objWinkel(o, X, Z, rnd) {
  if (typeof o.r === 'number') return o.r * Math.PI / 180;
  const hit = nearRoad(X, Z, 9, 30);
  if (!hit) return rnd() * Math.PI;
  if (o.t === 'wegkreuz' || o.t === 'bildstock' || o.t === 'denkmal' || o.t === 'gedenkstein' || o.t === 'statue' || o.t === 'stele' || o.t === 'bank') return Math.atan2(hit.x - X, hit.z - Z);
  return Math.atan2(-hit.tz, hit.tx);
}
// ---------- Häuser beim Platzieren (swissBUILDINGS3D): Die Dachflächen sind verlässlich (lückenlos, mit Vordach bis 0.5 m über die Wand). Die Aussenwand-Kanten
// bilden dagegen oft keine geschlossenen Ringe (offene Ketten, einzelne Kanten im Haus, selten verkehrte Normale). Darum entscheidet das Dach,
// die Wände liefern nur Abstände und Wandlinien. Offene Bauten (Flugdach, Perrondach, Markthalle, gedeckte Brücke) zählen nicht als Haus.
function objIdx(R, ms) {             // Verzeichnis der Häuser einer Region: Lage im Datenblock, Hüllrechteck (lokal), 50-m-Raster; grosse Hallen stehen in jedem berührten Feld
  const B3 = R.b3; let I = B3.ix; if (I && I.fertig) return I;               // mit ms: höchstens so viele Millisekunden bauen, sonst null (weiter beim nächsten Aufruf)
  if (!I) I = B3.ix = { P: [], Q: [], g: new Map(), st: null, n: 0, c: 0, b: 0, p: -1, fertig: false, sh: new Map() };
  const U = B3.U, t0 = performance.now();
  while (I.c < B3.ch.length) { const C = B3.ch[I.c]; if (I.p < 0) I.p = C.off;
    while (I.b < C.n) { const p = I.p, nV = U[p + 2], bx = (U[p + 6] + U[p + 7] * 65536 - 100000) / 10, bz = (U[p + 8] + U[p + 9] * 65536 - 100000) / 10, v0 = p + 12; let xa = 65535, xb = 0, za = 65535, zb = 0;
      for (let i = 0; i < nV; i++) { const vx = U[v0 + i * 3], vz = U[v0 + i * 3 + 2]; if (vx < xa) xa = vx; if (vx > xb) xb = vx; if (vz < za) za = vz; if (vz > zb) zb = vz; }
      const k = I.P.length, x1 = bx + xa / 10, x2 = bx + xb / 10, z1 = bz + za / 10, z2 = bz + zb / 10; I.P.push(p); I.Q.push(x1, x2, z1, z2);
      for (let i = Math.floor(x1 / 50); i <= Math.floor(x2 / 50); i++) for (let j = Math.floor(z1 / 50); j <= Math.floor(z2 / 50); j++) { const key = (i + 64) * 4096 + j + 64; let a = I.g.get(key); if (!a) I.g.set(key, a = []); a.push(k); }
      I.p = v0 + nV * 3 + U[p + 3] * 3 + U[p + 4] * 2 + U[p + 5] * 2; I.b++;
      if (ms && (I.P.length & 63) === 0 && performance.now() - t0 > ms) return null; }
    I.c++; I.b = 0; I.p = -1; }
  I.P = Int32Array.from(I.P); I.Q = Float32Array.from(I.Q); I.st = new Uint32Array(I.P.length); I.fertig = true; return I; }
function objUm(R, lx, lz, m, f) {    // f(p) für jedes Haus, dessen Hüllrechteck (plus m) den Punkt enthält (lokale Koordinaten); f gibt false zurück = genug
  const I = objIdx(R), s = ++I.n, Q = I.Q, i1 = Math.floor((lx + m) / 50), j0 = Math.floor((lz - m) / 50), j1 = Math.floor((lz + m) / 50);
  for (let i = Math.floor((lx - m) / 50); i <= i1; i++) for (let j = j0; j <= j1; j++) { const a = I.g.get((i + 64) * 4096 + j + 64); if (!a) continue;
    for (const k of a) { if (I.st[k] === s) continue; I.st[k] = s; const q = k * 4; if (lx < Q[q] - m || lx > Q[q + 1] + m || lz < Q[q + 2] - m || lz > Q[q + 3] + m) continue; if (f(I.P[k]) === false) return; } } }
function objDach(U, p, lx, lz) {     // liegt (lx, lz) im Grundriss einer Dachfläche dieses Hauses (Vordach eingeschlossen)? Gerechnet in Dezimetern ab dem Hausursprung
  const nV = U[p + 2], nT = U[p + 3], v0 = p + 12, t0 = v0 + nV * 3, x = (lx - (U[p + 6] + U[p + 7] * 65536 - 100000) / 10) * 10, z = (lz - (U[p + 8] + U[p + 9] * 65536 - 100000) / 10) * 10;
  for (let i = 0; i < nT; i++) { const a = v0 + U[t0 + i * 3] * 3, b = v0 + U[t0 + i * 3 + 1] * 3, c = v0 + U[t0 + i * 3 + 2] * 3, ax = U[a], az = U[a + 2], qx = U[b], qz = U[b + 2], cx = U[c], cz = U[c + 2];
    if ((qx - ax) * (cz - az) === (cx - ax) * (qz - az)) continue;             // senkrechte Fläche
    const d1 = (x - qx) * (az - qz) - (ax - qx) * (z - qz), d2 = (x - cx) * (qz - cz) - (qx - cx) * (z - cz), d3 = (x - ax) * (cz - az) - (cx - ax) * (z - az);
    if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) return true; }
  return false; }
// Aussenwand-Kanten eines Hauses als [ax, az, bx, bz, ...] in dm ab dem Hausursprung: gemessener Grundriss (Beromünster, src/ort.js), sonst die Wandkanten der Regionsdatei
const _objK = new WeakMap();
function objKanten(R, p) { const U = R.b3.U; let m = _objK.get(U); if (!m) _objK.set(U, m = new Map()); let k = m.get(p); if (k) return k;
  const h = ORT ? ortHaus(R, p, U) : null, fp = h && h[15];
  if (fp) { const a = []; for (const rg of fp) { const n = rg.length / 3; for (let j = 0; j < n; j++) { const c = (j + 1) % n * 3; a.push(rg[j * 3], rg[j * 3 + 2], rg[c], rg[c + 2]); } } k = Int32Array.from(a); }
  else { const nV = U[p + 2], nE = U[p + 4], v0 = p + 12, e0 = v0 + nV * 3 + U[p + 3] * 3; k = new Int32Array(nE * 4);
    for (let i = 0; i < nE; i++) { const a = v0 + U[e0 + i * 2] * 3, b = v0 + U[e0 + i * 2 + 1] * 3; k[i * 4] = U[a]; k[i * 4 + 1] = U[a + 2]; k[i * 4 + 2] = U[b]; k[i * 4 + 3] = U[b + 2]; } }
  if (ORT) m.set(p, k); return k; }                                                   // vor dem Laden von ORT nicht merken
const objOffen = (R, p) => !!(R.b3.U[p] >> 8 & 1) || !!(ORT && ORT.typname[ortHaus(R, p, R.b3.U)?.[4]] === 'unterstand');   // offener Bau (Dach auf Stützen): Flugdach oder Unterstand laut GWR
const objFuss = (R, p) => !!(ORT && R.b3 && ortHaus(R, p, R.b3.U)?.[15]);   // Haus mit gemessenem Grundriss (Vordach bis ~1.6 m)
function objWandAb(R, p, lx, lz) {   // Abstand (m) zur nächsten Aussenwand-Kante dieses Hauses
  const U = R.b3.U, K = objKanten(R, p), x = (lx - (U[p + 6] + U[p + 7] * 65536 - 100000) / 10) * 10, z = (lz - (U[p + 8] + U[p + 9] * 65536 - 100000) / 10) * 10; let d2 = 1e18;
  for (let i = 0; i < K.length; i += 4) { const ax = K[i], az = K[i + 1], dx = K[i + 2] - ax, dz = K[i + 3] - az, L2 = dx * dx + dz * dz; if (!L2) continue;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1), ex = ax + dx * t - x, ez = az + dz * t - z, e = ex * ex + ez * ez; if (e < d2) d2 = e; }
  return Math.sqrt(d2) / 10; }
function objInnen(R, p, lx, lz, ie = -1, sgn = 1) {   // innerhalb der Aussenwände dieses Hauses? 16 Strahlen, jeder zählt die erste getroffene Wand: von innen (die Normale zeigt mit
  // dem Strahl) oder von aussen. Offene Wandketten lassen Strahlen durch (zählen nicht), einzelne verkehrt gerichtete Kanten werden überstimmt. ie/sgn: Kante ie mit Richtung sgn werten.
  const U = R.b3.U, K = objKanten(R, p), nE = K.length / 4, x = (lx - (U[p + 6] + U[p + 7] * 65536 - 100000) / 10) * 10, z = (lz - (U[p + 8] + U[p + 9] * 65536 - 100000) / 10) * 10; let vin = 0, vout = 0;
  for (let k = 0; k < 16; k++) { const w = (k + .5) * Math.PI / 8, rx = Math.cos(w), rz = Math.sin(w); let bt = 1e9, bs = 0;
    for (let i = 0; i < nE; i++) { const ax = K[i * 4] - x, az = K[i * 4 + 1] - z, dx = K[i * 4 + 2] - K[i * 4], dz = K[i * 4 + 3] - K[i * 4 + 1], den = rx * dz - rz * dx; if (!den) continue;
      const t = (ax * dz - az * dx) / den; if (t <= 0 || t >= bt) continue; const q = (ax * rz - az * rx) / den; if (q < 0 || q > 1) continue; bt = t; bs = (rz * dx - rx * dz) * (i === ie ? sgn : 1); }
    if (bt < 1e9) { if (bs > 0) vin++; else vout++; } }
  return vin > vout; }
function objImInnern(R, x, z, pe = -1, ie = -1, sgn = 1) { const U = R.b3.U, lx = x - R.x0, lz = z - R.z0; let ja = false;      // unter dem Dach und innerhalb der Wände eines geschlossenen Hauses?
  objUm(R, lx, lz, 0, p => { if (!objOffen(R, p) && objDach(U, p, lx, lz) && objInnen(R, p, lx, lz, p === pe ? ie : -1, sgn)) { ja = true; return false; } }); return ja; }
function objGrundFrei(R, m, X, Z, a, pe, ie, sgn) {   // Grundfläche (um 3 cm eingezogen) ausserhalb aller geschlossenen Häuser? Zwei Prüfungen:
  // 1) keine Aussenwand schneidet die Grundfläche auf mehr als 5 cm (Hausecken, dünne Mauern zwischen den Rasterpunkten);
  // 2) kein Punkt eines Rasters von höchstens 0.3 m (beim Rund Mitte und Ringe) liegt im Haus (Dach + Strahlen, für Wandringe mit Lücken; die eigene Wand pe/ie zählt mit der gewählten Seite).
  const ca = Math.cos(a), sa = Math.sin(a), b = m.box, r = m.kreis || m.fuss || .3, kr = !b && !!m.kreis, S = .3, e = .03, rr = r - e,
    u0 = (b ? b[0] : -r) + e, u1 = (b ? b[1] : r) - e, v0 = (b ? b[2] : -r) + e, v1 = (b ? b[3] : r) - e,
    U = R.b3.U, lx = X - R.x0, lz = Z - R.z0, ext = kr ? r : Math.max(Math.hypot(u0, v0), Math.hypot(u1, v0), Math.hypot(u0, v1), Math.hypot(u1, v1));
  let quer = false;
  objUm(R, lx, lz, ext, p => { if (objOffen(R, p)) return; const K = objKanten(R, p), nE = K.length / 4,
      bx = (U[p + 6] + U[p + 7] * 65536 - 100000) / 10 - lx, bz = (U[p + 8] + U[p + 9] * 65536 - 100000) / 10 - lz;
    for (let i = 0; i < nE; i++) { const wx = bx + K[i * 4] / 10, wz = bz + K[i * 4 + 1] / 10, dx = (K[i * 4 + 2] - K[i * 4]) / 10, dz = (K[i * 4 + 3] - K[i * 4 + 1]) / 10,
        au = wx * ca - wz * sa, av = wx * sa + wz * ca, du = dx * ca - dz * sa, dv = dx * sa + dz * ca, L = Math.hypot(du, dv); if (L < .01) continue;   // Kante in Objektkoordinaten
      let t0 = 0, t1 = 1;
      if (kr) { const A = L * L, B = au * du + av * dv, D = B * B - A * (au * au + av * av - rr * rr); if (D <= 0) continue; const s = Math.sqrt(D); t0 = Math.max(0, (-B - s) / A); t1 = Math.min(1, (-B + s) / A); }
      else for (const [q, w] of [[-du, au - u0], [du, u1 - au], [-dv, av - v0], [dv, v1 - av]]) { if (!q) { if (w < 0) { t1 = -1; break; } continue; } const t = w / q; if (q < 0) { if (t > t0) t0 = t; } else if (t < t1) t1 = t; }
      if ((t1 - t0) * L > .05) { quer = true; return false; } } });
  if (quer) return false;
  const P = (u, v) => !objImInnern(R, X + u * ca + v * sa, Z - u * sa + v * ca, pe, ie, sgn);
  if (kr) { if (!P(0, 0)) return false; const nr = Math.max(1, Math.ceil(rr / S));
    for (let i = nr; i >= 1; i--) { const q = rr * i / nr, n = Math.max(8, Math.ceil(2 * Math.PI * q / S)); for (let k = 0; k < n; k++) if (!P(Math.cos(k * 2 * Math.PI / n) * q, Math.sin(k * 2 * Math.PI / n) * q)) return false; }
    return true; }
  const nu = Math.max(2, Math.ceil((u1 - u0) / S)), nv = Math.max(2, Math.ceil((v1 - v0) / S));
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) if (!P(u0 + (u1 - u0) * i / nu, v0 + (v1 - v0) * j / nv)) return false;
  return true; }
function objHaus(R, x, z, rand) {    // geschlossenes Haus bei (x, z)? { dach, d } oder null
  // dach: unter dem Dach eines geschlossenen Hauses; d: Abstand zur nächsten Aussenwand der Häuser, deren Dach den Punkt deckt (ohne Dach: aller Häuser bis rand).
  // null, wenn kein Dach den Punkt deckt und keine Aussenwand näher als rand ist.
  if (!R.b3) return null; const U = R.b3.U, lx = x - R.x0, lz = z - R.z0; let dach = false, d = 1e9, dr = 1e9;
  objUm(R, lx, lz, rand, p => { if (objOffen(R, p)) return; const w = objWandAb(R, p, lx, lz); if (objDach(U, p, lx, lz)) { dach = true; if (w < d) d = w; } else if (w < dr) dr = w; });
  return dach ? { dach, d } : dr < rand ? { dach, d: dr } : null; }
const objImHaus = (R, x, z, rand) => !!objHaus(R, x, z, rand);        // unter einem geschlossenen Dach oder näher als rand an einer Aussenwand
function objUnterDach(R, x, z) { const U = R.b3.U, lx = x - R.x0, lz = z - R.z0; let ja = false; objUm(R, lx, lz, 0, p => { if (!objOffen(R, p) && objDach(U, p, lx, lz)) { ja = true; return false; } }); return ja; }
function objWaende(R, x, z, r) {     // Aussenwände geschlossener Häuser näher als r: [Abstand, Fusspunkt x, z, Richtung x, z, Haus, Kante, Länge], nächste zuerst
  const U = R.b3.U, lx = x - R.x0, lz = z - R.z0, W = [];
  objUm(R, lx, lz, r, p => { if (objOffen(R, p)) return; const K = objKanten(R, p), nE = K.length / 4, bx = (U[p + 6] + U[p + 7] * 65536 - 100000) / 10, bz = (U[p + 8] + U[p + 9] * 65536 - 100000) / 10;
    for (let i = 0; i < nE; i++) { const ax = bx + K[i * 4] / 10, az = bz + K[i * 4 + 1] / 10, dx = (K[i * 4 + 2] - K[i * 4]) / 10, dz = (K[i * 4 + 3] - K[i * 4 + 1]) / 10, L = Math.hypot(dx, dz); if (L < .05) continue;
      const ux = dx / L, uz = dz / L, s = clamp((lx - ax) * ux + (lz - az) * uz, 0, L), fx = ax + ux * s, fz = az + uz * s, e = Math.hypot(lx - fx, lz - fz); if (e < r) W.push([e, fx + R.x0, fz + R.z0, ux, uz, p, i, L]); } });
  return W.sort((a, b) => a[0] - b[0]); }
function objAnWand(R, x, z, m) {     // Wandbrunnen: mit dem Rücken an eine Hauswand bis 3.5 m vom Punkt, die Längsseite ihr entlang. Bedingungen:
  // hinter dem Trog steht ein Haus (0.6 m hinter der Wandlinie liegt Dach, bei einer dünnen Mauer 0.25 m); vor der Wand ist der Platz frei (weiter als das Vordach, 0.55 m, von der Wand kein geschlossenes Dach);
  // kein Punkt der Grundfläche liegt innerhalb der Wände eines Hauses (Strahlprüfung, die eigene Wand zählt mit der gewählten Seite).
  // Beide Seiten jeder Wand werden versucht (die gespeicherte Richtung ist selten verkehrt), dazu Verschiebungen der Wand entlang bis 2 m: so ragt der Trog nicht ins Nachbarhaus
  // und steht nicht über eine Hausecke hinaus. Brandmauern (Dach auf beiden Seiten), zu enge Gassen und Kanten unter 0.8 m (Treppenstufen schräger Grundrisse) fallen weg.
  // Antwort { x, z, a } oder null.
  const b = m && m.box, r = (m && (m.kreis || m.fuss)) || .3, u0 = b ? b[0] : -r, u1 = b ? b[1] : r, v0 = b ? b[2] : -r, v1 = b ? b[3] : r, tf = -v0 + .05;
  const us = [u0 + .05, u0 + (u1 - u0) * .25, (u0 + u1) / 2, u0 + (u1 - u0) * .75, u1 - .05], vs = [(v0 + v1) / 2, v1 + .2].filter(v => tf + v > .55), ur = [u0 + Math.min(.3, (u1 - u0) / 4), (u0 + u1) / 2, u1 - Math.min(.3, (u1 - u0) / 4)];
  for (const [, fx, fz, ux, uz, pw, iw] of objWaende(R, x, z, 3.5).filter(w => w[7] >= .8).slice(0, 8)) for (const sg of [1, -1]) { const ax = -uz * sg, az = ux * sg, lx = ux * sg, lz = uz * sg;   // vorne (von der Wand weg), Längsachse
    for (const dv of [0, -.25, .25, -.5, .5, -.75, .75, -1, 1, -1.25, 1.25, -1.5, 1.5, -1.75, 1.75, -2, 2]) { const cx = fx + ux * dv + ax * tf, cz = fz + uz * dv + az * tf; let ok = true;
      for (const u of ur) if (!objUnterDach(R, cx + lx * u - ax * (tf + .6), cz + lz * u - az * (tf + .6)) && !objUnterDach(R, cx + lx * u - ax * (tf + .25), cz + lz * u - az * (tf + .25))) { ok = false; break; }   // Rückwand (dünne Mauer: Dach nur 0.25 m tief)
      for (let i = 0; ok && i < us.length; i++) for (const v of (objFuss(R, pw) ? [1.8 - tf] : vs)) if (objUnterDach(R, cx + lx * us[i] + ax * v, cz + lz * us[i] + az * v)) { ok = false; break; }   // vorne frei
      if (ok && objGrundFrei(R, m || {}, cx, cz, Math.atan2(ax, az), pw, iw, sg)) return { x: cx, z: cz, a: Math.atan2(ax, az) }; } }
  return null; }
function objLichte(R, x, z) {        // lichte Höhe unter einem offenen Bau (Flugdach, Perrondach, Markthalle) bei (x, z), sonst Infinity. Dachhöhe wie in b3Build gesetzt.
  if (!R.b3) return Infinity; const U = R.b3.U, lx = x - R.x0, lz = z - R.z0; let best = Infinity;
  objUm(R, lx, lz, 0, p => { if (!objOffen(R, p)) return;
    const nV = U[p + 2], nT = U[p + 3], nE = U[p + 4], bx = (U[p + 6] + U[p + 7] * 65536 - 100000) / 10, bz = (U[p + 8] + U[p + 9] * 65536 - 100000) / 10, by = U[p + 10] / 10, gr = U[p + 11] / 10,
      v0 = p + 12, t0 = v0 + nV * 3, e0 = t0 + nT * 3, px = (lx - bx) * 10, pz = (lz - bz) * 10; let y = Infinity;
    for (let i = 0; i < nT; i++) { const a = v0 + U[t0 + i * 3] * 3, b = v0 + U[t0 + i * 3 + 1] * 3, c = v0 + U[t0 + i * 3 + 2] * 3, ax = U[a], az = U[a + 2], qx = U[b] - ax, qz = U[b + 2] - az, cx = U[c] - ax, cz = U[c + 2] - az, det = qx * cz - cx * qz;
      if (!det) continue; const l1 = ((px - ax) * cz - cx * (pz - az)) / det, l2 = (qx * (pz - az) - (px - ax) * qz) / det; if (l1 < -1e-9 || l2 < -1e-9 || l1 + l2 > 1 + 1e-9) continue;
      const yy = U[a + 1] + (U[b + 1] - U[a + 1]) * l1 + (U[c + 1] - U[a + 1]) * l2; if (yy < y) y = yy; }
    if (y === Infinity) return;
    const SH = objIdx(R).sh; let sh = SH.get(p);                                    // Höhenverschiebung des Baus wie in b3Build, je Bau einmal
    if (sh === undefined) { let ym = 65535, xa = 65535, xb = 0, za = 65535, zb = 0, gmin = 1e9;
      for (let i = 0; i < nV; i++) { const q = v0 + i * 3; if (U[q + 1] < ym) ym = U[q + 1]; if (U[q] < xa) xa = U[q]; if (U[q] > xb) xb = U[q]; if (U[q + 2] < za) za = U[q + 2]; if (U[q + 2] > zb) zb = U[q + 2]; }
      for (let i = 0; i < nE; i += nE > 10 ? 2 : 1) { const a = v0 + U[e0 + i * 2] * 3, g = H(bx + U[a] / 10 + R.x0, bz + U[a + 2] / 10 + R.z0); if (g < gmin) gmin = g; }
      if (gmin > 1e8) gmin = H(bx + (xa + xb) / 20 + R.x0, bz + (za + zb) / 20 + R.z0);
      sh = gr ? clamp(gmin - gr, -5, 5) : 0; if (by + ym / 10 + sh < gmin + 2.1) sh = gmin + 2.1 - by - ym / 10; SH.set(p, sh); }
    const li = by + y / 10 + sh - H(x, z); if (li < best) best = li; });
  return best; }
function dachHoeheAt(x, z) {         // Höhe (m ü. M.) der obersten Dachfläche bei (x, z), sonst -Infinity. Zum Gehen auf Dächern nach dem Klettern; nur mit fertigem Hausverzeichnis.
  const R = regions.get(RK(Math.floor(x / REG), Math.floor(z / REG))); if (!R || !R.b3 || !R.b3.ix || !R.b3.ix.fertig) return -Infinity;
  const U = R.b3.U, lx = x - R.x0, lz = z - R.z0; let best = -Infinity;
  objUm(R, lx, lz, 0, p => { const nV = U[p + 2], nT = U[p + 3], bx = (U[p + 6] + U[p + 7] * 65536 - 100000) / 10, bz = (U[p + 8] + U[p + 9] * 65536 - 100000) / 10, by = U[p + 10] / 10,
      v0 = p + 12, t0 = v0 + nV * 3, px = (lx - bx) * 10, pz = (lz - bz) * 10; let y = -Infinity;
    for (let i = 0; i < nT; i++) { const a = v0 + U[t0 + i * 3] * 3, b = v0 + U[t0 + i * 3 + 1] * 3, c = v0 + U[t0 + i * 3 + 2] * 3, ax = U[a], az = U[a + 2], qx = U[b] - ax, qz = U[b + 2] - az, cx = U[c] - ax, cz = U[c + 2] - az, det = qx * cz - cx * qz;
      if (!det) continue; const l1 = ((px - ax) * cz - cx * (pz - az)) / det, l2 = (qx * (pz - az) - (px - ax) * qz) / det; if (l1 < -1e-9 || l2 < -1e-9 || l1 + l2 > 1 + 1e-9) continue;
      const yy = U[a + 1] + (U[b + 1] - U[a + 1]) * l1 + (U[c + 1] - U[a + 1]) * l2; if (yy > y) y = yy; }
    if (y === -Infinity) return; const yy = by + y / 10 + objVersatz(R, p); if (yy > best) best = yy; });
  return best; }
function objVersatz(R, p) {          // Höhenverschiebung eines Baus wie in b3Build (je Bau einmal gerechnet)
  const U = R.b3.U, SH = objIdx(R).sh; let sh = SH.get(p); if (sh !== undefined) return sh;
  const nV = U[p + 2], nT = U[p + 3], nE = U[p + 4], bx = (U[p + 6] + U[p + 7] * 65536 - 100000) / 10, bz = (U[p + 8] + U[p + 9] * 65536 - 100000) / 10, by = U[p + 10] / 10, gr = U[p + 11] / 10, v0 = p + 12, e0 = v0 + nV * 3 + nT * 3;
  let ym = 65535, xa = 65535, xb = 0, za = 65535, zb = 0, gmin = 1e9;
  for (let i = 0; i < nV; i++) { const q = v0 + i * 3; if (U[q + 1] < ym) ym = U[q + 1]; if (U[q] < xa) xa = U[q]; if (U[q] > xb) xb = U[q]; if (U[q + 2] < za) za = U[q + 2]; if (U[q + 2] > zb) zb = U[q + 2]; }
  for (let i = 0; i < nE; i += nE > 10 ? 2 : 1) { const a = v0 + U[e0 + i * 2] * 3, g = H(bx + U[a] / 10 + R.x0, bz + U[a + 2] / 10 + R.z0); if (g < gmin) gmin = g; }
  if (gmin > 1e8) gmin = H(bx + (xa + xb) / 20 + R.x0, bz + (za + zb) / 20 + R.z0);
  sh = gr ? clamp(gmin - gr, -5, 5) : 0; if (by + ym / 10 + sh < gmin + 2.1) sh = gmin + 2.1 - by - ym / 10; SH.set(p, sh); return sh; }
function objUfer(R, x, z) {          // wie weit (m) liegt (x, z) in einem Gewässer, nach den genauen Umrissen (die Wassermaske hat 3.9-m-Zellen)? 0 = an Land
  const P = R.wpolys; if (!P) return 0; const lx = x - R.x0, lz = z - R.z0; let best = 0;
  if (!R.wbb) R.wbb = P.map(([con]) => { let xa = 1e9, xb = -1e9, za = 1e9, zb = -1e9; for (const q of con) { if (q.x < xa) xa = q.x; if (q.x > xb) xb = q.x; if (q.y < za) za = q.y; if (q.y > zb) zb = q.y; } return [xa, xb, za, zb]; });
  for (let k = 0; k < P.length; k++) { const b = R.wbb[k]; if (lx < b[0] || lx > b[1] || lz < b[2] || lz > b[3]) continue; let inn = false, d = 1e9;
    for (const r of [P[k][0], ...P[k][1]]) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[j], c = r[i], dx = c.x - a.x, dz = c.y - a.y, L2 = dx * dx + dz * dz || 1, t = clamp(((lx - a.x) * dx + (lz - a.y) * dz) / L2, 0, 1);
      if ((c.y > lz) !== (a.y > lz) && lx < a.x + (lz - a.y) * dx / dz) inn = !inn; const e = Math.hypot(lx - a.x - dx * t, lz - a.y - dz * t); if (e < d) d = e; }
    if (inn && d > best) best = d; }
  return best; }
function objWasserY(R, x, z) {       // Höhe der gezeichneten Wasserfläche bei (x, z) (Dreiecke aus c_zone.js, Ecken auf rawH + .08, linear dazwischen), null = keine
  const T = R.wtri, P = R.wpolys; if (!T || !P) return null; if (!R.wbb) objUfer(R, x, z); const A = T.p, I = T.i, lx = x - R.x0, lz = z - R.z0; let y = null;
  for (let k = 0; k < P.length; k++) { const b = R.wbb[k]; if (lx < b[0] || lx > b[1] || lz < b[2] || lz > b[3]) continue;
    for (let t = T.k[k * 2]; t < T.k[k * 2 + 1]; t += 3) { const a = I[t] * 3, q = I[t + 1] * 3, c = I[t + 2] * 3, ax = A[a], az = A[a + 2], qx = A[q] - ax, qz = A[q + 2] - az, cx = A[c] - ax, cz = A[c + 2] - az, det = qx * cz - cx * qz;
      if (!det) continue; const l1 = ((lx - ax) * cz - cx * (lz - az)) / det, l2 = (qx * (lz - az) - (lx - ax) * qz) / det; if (l1 < -1e-6 || l2 < -1e-6 || l1 + l2 > 1 + 1e-6) continue;
      const yy = A[a + 1] + (A[q + 1] - A[a + 1]) * l1 + (A[c + 1] - A[a + 1]) * l2; if (y === null || yy > y) y = yy; } }
  return y; }
function wasserSicht(x, z) {         // sichtbare Wasserhöhe für Figur und Kamera: Seespiegel, aber nicht unter der gezeichneten Fläche (liegt zwischen den Uferpunkten bis über 1 m höher)
  const wl = waterLevel(x, z); if (wl < -1e8) return wl; const R = regions.get(RK(Math.floor(x / REG), Math.floor(z / REG))), wy = R ? objWasserY(R, x, z) : null;
  return wy !== null && wy - .08 > wl ? wy - .08 : wl; }
function objWasserA(R, x, z) {       // Fläche (m²) des Gewässers, in dem (x, z) liegt (grösstes, ohne Inseln); 0 = keines
  const P = R.wpolys; if (!P) return 0; if (!R.wbb) objUfer(R, x, z); const lx = x - R.x0, lz = z - R.z0, F = r => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j].x - r[i].x) * (r[j].y + r[i].y); return Math.abs(s / 2); }; let best = 0;
  for (let k = 0; k < P.length; k++) { const b = R.wbb[k]; if (lx < b[0] || lx > b[1] || lz < b[2] || lz > b[3]) continue; let inn = false;
    for (const r of [P[k][0], ...P[k][1]]) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[j], c = r[i]; if ((c.y > lz) !== (a.y > lz) && lx < a.x + (lz - a.y) * (c.x - a.x) / (c.y - a.y)) inn = !inn; }
    if (inn) best = Math.max(best, P[k][1].reduce((s, h) => s - F(h), F(P[k][0]))); }
  return best; }
/* Fontäne im See oder Teich und Wasserstrahl im Becken: Tropfen im Vertex-Shader (kein Trog, keine Kollision). Jeder Tropfen steigt mit der Austrittsgeschwindigkeit für die Strahlhöhe h
   (v = Wurzel aus 2 g h; Jet d'eau 140 m: 52 m/s), wird oben langsam und fällt als Gischt mit begrenzter Fallgeschwindigkeit; der Wind (bootWind, 4 m/s mit Böen, genähert) trägt die Gischt fort.
   Attribute: position = (h, Zufall, Zufall), ft = (Phase, Zufall, Zufall, Zufall). Hohe Strahlen (ab 60 m) sind abends bis 23.15 Uhr weiss angestrahlt (genähert). */
const OBJ_F = { t: { value: 0 }, wind: { value: new THREE.Vector2(2, 2) }, geo: new Map(), mat: null, hell: null };
function objStrahlMat() { const m = new THREE.PointsMaterial({ color: 0xffffff, size: 1, transparent: true, depthWrite: false });
  m.onBeforeCompile = sh => { sh.uniforms.fT = OBJ_F.t; sh.uniforms.fW = OBJ_F.wind; sh.vertexShader = 'attribute vec4 ft;\nuniform float fT;\nuniform vec2 fW;\nvarying float fA;\nvarying float fS;\nfloat fG;\n' + sh.vertexShader.replace('#include <begin_vertex>', `
    float h = position.x * (.9 + .1 * ft.y), v = sqrt(19.62 * h), los = position.z < .5 ? mix(1., .3 + 1.4 * position.z, smoothstep(5., 80., position.x)) : 1., tu = v / 9.81 * los, ho = v * tu - 4.905 * tu * tu, vf = mix(3. + 1.6 * sqrt(h), 7. + 7. * ft.z, smoothstep(6., 40., h)), ta = vf / 9.81, T = tu + ho / vf + ta * .8;     // Steigzeit (hohe Strahlen: die Hälfte löst sich schon unterwegs als Vorhang ab), Fallgeschwindigkeit der Gischt, Dauer
    float t = fract(fT / T + ft.x) * T, tf = max(0., t - tu), ts = min(t, tu), w = ft.w * 6.2832, gross = smoothstep(5., 80., h), y = v * ts - 4.905 * ts * ts - vf * (tf - ta * (1. - exp(-tf / ta)));
    float r = (.02 + sqrt(position.y) * mix(mix(.075, .026, smoothstep(2., 16., position.x)), .014, gross) * v * (ts + tf * mix(1., .55, gross))); vec3 transformed = vec3(cos(w) * r, max(y, 0.), sin(w) * r);
    float trieb = (.12 * ts + tf * (.55 + .45 * ft.z)) * mix(.12, 1., gross); transformed.xz += fW * trieb + vec2(sin(fT * .7 + t * 1.3 + w), cos(fT * .6 + t * 1.1 + w)) * tf * .28 * gross;
    float o = clamp(y / h, 0., 1.); fG = mix(mix(.03 + .012 * h, .07 + .042 * h, o), mix(.7, 3.8, o), gross) + tf * mix(.03 + .02 * h, .75, gross); fA = tf > 0. ? mix(.42, .13, gross) * (1. - smoothstep(.7, 1., tf / (T - tu))) : mix(.75, .62, o); fS = position.z;`)
    .replace('gl_PointSize = size;', 'gl_PointSize = max(fG * projectionMatrix[1][1], 0.);').replace('#include <fog_vertex>', '#include <fog_vertex>\nif (gl_PointSize < 1.5) { fA *= gl_PointSize / 1.5; gl_PointSize = 1.5; }');
    sh.fragmentShader = 'varying float fA;\nvarying float fS;\n' + sh.fragmentShader.replace('#include <color_fragment>', 'vec2 fp = gl_PointCoord - .5; float fr = length(fp) * 2., fn = .75 + .25 * sin(fp.x * 17. + fS * 40.) * sin(fp.y * 13. + fS * 23.); diffuseColor.a = fA * fn * (1. - smoothstep(.15, 1., fr)); diffuseColor.rgb *= .92 + .08 * fp.y * -2.;'); };
  return m; }
function objFontaene(R, x, y, z, h) { if (!OBJ_F.mat) { OBJ_F.mat = objStrahlMat(); OBJ_F.hell = objStrahlMat(); }
  const hr = Math.round(h * 2) / 2 || .5; let g = OBJ_F.geo.get(hr); if (!g) { const n = Math.round((hr >= 60 ? 4600 : 160 + 34 * Math.sqrt(hr) * Math.min(7, hr)) * (coarse ? .45 : 1)), P = new Float32Array(n * 3), F = new Float32Array(n * 4), rnd = rng32(hr * 977 | 0);
    for (let i = 0; i < n; i++) { P[i * 3] = hr; P[i * 3 + 1] = rnd(); P[i * 3 + 2] = rnd(); F[i * 4] = i / n; F[i * 4 + 1] = rnd(); F[i * 4 + 2] = rnd(); F[i * 4 + 3] = rnd(); }
    g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('ft', new THREE.BufferAttribute(F, 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, hr / 2, 0), hr * .9 + 2); OBJ_F.geo.set(hr, g); }
  const m = new THREE.Points(g, hr >= 60 ? OBJ_F.hell : OBJ_F.mat); m.position.set(x - R.x0, y, z - R.z0); m.renderOrder = 2; R.g.add(m); }
function updFontaenen(dt) { if (!OBJ_F.mat) return; const t = OBJ_F.t.value = (OBJ_F.t.value + dt) % 7200, w = bootWind(), v = 4 + 1.4 * Math.sin(t * .13) + .7 * Math.sin(t * .41 + 2), day = fgTag().day, k = .1 + .9 * day;
  OBJ_F.wind.value.set(Math.sin(w) * v, Math.cos(w) * v); OBJ_F.mat.color.setRGB(k * .97, k * .99, k * 1.02); const a = state.time > 12 && state.time < 23.25 ? Math.max(k, .85) : k; OBJ_F.hell.color.setRGB(a, a, a * 1.02); }
async function buildObjekte(R, list) {                // in Häppchen (≤ 8 ms je Bild), damit grosse Städte beim Nachladen nicht ruckeln
  const x0 = R.x0, z0 = R.z0, rnd = rng32(R.ix * 31337 + R.iz * 7331 | 0), felder = new Map(), drop = function () { this.array = null; }; R.objN = []; R.objW = []; R.objMs = []; R.objK = [];
  let t0 = performance.now(), n = 0; const feld = new Map(); if (R.b3) for (const C of R.b3.ch) feld.set(Math.floor(C.x / 400) + ',' + Math.floor(C.z / 400), C.n);
  const dicht = (x, z) => feld.get(Math.floor(x / 400) + ',' + Math.floor(z / 400)) || 0; R.objF = [];          // objF: Grundflächen [x, z, r] (kein Gras darin)
  if (R.b3) while (!objIdx(R, 6)) { await tick(); t0 = performance.now(); if (R.dead) return; }                   // Hausverzeichnis für die Dachprüfungen, auch in Häppchen
  const ufer = (x, z) => R.wm && R.wpolys && [0, 4, -4].some(dx => [0, 4, -4].some(dz => regWater(R, x + dx, z + dz))) ? objUfer(R, x, z) : 0;   // wie weit im Wasser (genaue Umrisse; nur nahe der Wassermaske)
  for (const o of list) {
    if (performance.now() - t0 > 8) { await tick(); t0 = performance.now(); if (R.dead) return; }       // Zeit nach jedem Objekt prüfen: die Hausprüfung kann in Altstädten einige ms kosten
    let X = o.x, Z = o.z; if (X < x0 - 50 || X > x0 + REG + 50 || Z < z0 - 50 || Z > z0 + REG + 50) continue;
    if (o.ivs) {                                       // IVS-Wegbegleiter (Lage auf einige Meter genau): an den Rand des nächsten Wegs rücken, nie auf die Fahrbahn oder in ein Haus
      const hit = nearRoad(X, Z, 9, 30); if (!hit) continue; const nx = -hit.tz, nz = hit.tx, sd = (X - hit.x) * nx + (Z - hit.z) * nz >= 0 ? 1 : -1,
        ab = hit.rd.w / 2 + Math.max(hit.rd.cls <= 5 && dicht(X, Z) > 12 ? 2.4 : 1.4, hit.rd.sw ? hit.rd.sw[sd > 0 ? 1 : 0] + .6 : 0);       // im Ort hinter Trottoir und Fussgängerspur (Dorfstrassen: belegtes Trottoir)
      X = hit.x + nx * sd * ab; Z = hit.z + nz * sd * ab; if (collide(X, Z, .6, H(X, Z) + 1) || objImHaus(R, X, Z, .6) || (R.wm && regWater(R, X, Z))) continue; }
    if (o.t === 'kirche') { R.objK.push({ x: X, z: Z, n: o.n, g: o.g, bau: o.bau, nGl: o.gl, ton: o.ton }); continue; }      // nur Glockenstandort (Geräusche), kein Körper
    if (!o.ivs && o.q !== 1) { const hit = nearRoad(X, Z, 3, 12); if (hit && hit.d < hit.rd.w / 2 + .6) {           // ungenauer Punkt auf einer Hauptstrasse: an den Strassenrand
        const nx = -hit.tz, nz = hit.tx, sd = (X - hit.x) * nx + (Z - hit.z) * nz >= 0 ? 1 : -1, ab = hit.rd.w / 2 + Math.max(1.8, hit.rd.sw ? hit.rd.sw[sd > 0 ? 1 : 0] + .6 : 0), nX = hit.x + nx * sd * ab, nZ = hit.z + nz * sd * ab;
        if (!objImHaus(R, nX, nZ, .5)) { X = nX; Z = nZ; } } }                       // nur verschieben, wenn dort kein Haus steht
    let wand = null;                                   // OSM-Punkt unter dem Dach eines Hauses: tief drin = Innenraum, nahe der Wand = Wandbrunnen, Fassadenfigur, Uhr, Relief
    if (!o.ivs && o.q !== 1 && o.t !== 'gedenktafel') { const hs = objHaus(R, X, Z, 0); if (hs) { if (hs.d > 3) continue; wand = hs; } }   // Innenraum (Schulhaus, Halle, Museum): ohne Innenräume nicht sichtbar
    let uf = ufer(X, Z);
    if (uf > 2 && o.t !== 'brunnen') continue;                                          // im Wasser; bis 2 m vom Ufer bleibt es (Figuren am Graben, Steine am See)
    const wasser = o.t === 'brunnen' || o.t === 'trinkbrunnen';
    if (wand && (!wasser || uf > 2)) { if (o.n) R.objN.push({ x: X, z: Z, n: o.n, t: o.t }); continue; }     // an der Fassade: Name in der Ortsanzeige, kein freistehender Körper
    if (uf > 2) { const fl = objWasserA(R, X, Z);                                       // Brunnen im Gewässer: im See oder Teich (über 1000 m²) und als Wasserstrahl nur die Fontäne, kein Trog
      if (fl > 1000 || brunnenForm(o) === 'fontaene') { const wy = objWasserY(R, X, Z); if (o.n) R.objN.push({ x: X, z: Z, n: o.n, t: o.t }); R.objW.push({ x: X, z: Z, gross: true });
        objFontaene(R, X, wy != null ? wy : H(X, Z), Z, +o.h || (fl > 1000 ? 6 : 2.5)); continue; } }      // Strahlhöhe nach OSM height bzw. gepflegter Angabe, sonst genähert
    const li = wand ? Infinity : objLichte(R, X, Z), m = objTeile(uf > 2 && !o.form ? Object.assign({}, o, { form: 'trog_rund' }) : o, rnd, li); let aw = null, neu = false;   // im Becken (als Wasserfläche gezeichnet): runder Mittelteil; neu: Platz verlegt
    if (wand) { const w = objAnWand(R, X, Z, m); if (!w) { if (o.n) R.objN.push({ x: X, z: Z, n: o.n, t: o.t }); continue; } X = w.x; Z = w.z; aw = w.a; neu = true; }   // Wandbrunnen: Rücken an die Hauswand, Längsseite ihr entlang; kein Platz: nur der Name
    if (m && m.hoehe > li - .1) { if (o.n) R.objN.push({ x: X, z: Z, n: o.n, t: o.t }); continue; }   // passt nicht unter das offene Dach (Relief, Mastfigur): nur der Name
    let a1 = null;
    if (!wand && m && R.b3) { a1 = objWinkel(o, X, Z, rnd);
      const vr = (m.fuss || .3) + .25;                                                    // Vorderseite nicht gegen eine Hauswand (auch dünne Mauern): Proben vor der Grundfläche
      if (typeof o.r !== 'number' && /^(statue|denkmal|gedenkstein|stele|bank|wegkreuz|bildstock)$/.test(o.t) && [vr, vr + .5, vr + 1.25].some(d => objUnterDach(R, X + Math.sin(a1) * d, Z + Math.cos(a1) * d))) {
        const W = objWaende(R, X, Z, 4)[0]; if (W && Math.hypot(X - W[1], Z - W[2]) > .01) a1 = Math.atan2(X - W[1], Z - W[2]); } }        // (die Strasse liegt hinter dem Haus): von der Wand weg
    if (!wand && m && (m.box || m.kreis || m.fuss) && R.b3 && !objGrundFrei(R, m, X, Z, a1)) {   // Punkt knapp vor einer Hauswand, der Körper ragt hinein:
      const w = wasser && !o.ivs && o.q !== 1 && uf <= 2 ? objAnWand(R, X, Z, m) : null;       // Brunnen an die Wand; sonst von der Wand weg rücken (bis 1 m), dann drehen
      if (w) { X = w.x; Z = w.z; aw = w.a; neu = true; }
      else { let ok = false; const W = objWaende(R, X, Z, 4)[0];
        if (W) { const ex = X - W[1], ez = Z - W[2], el = Math.hypot(ex, ez) || 1; for (let d = .1; d <= 1.001 && !ok; d += .1) if (objGrundFrei(R, m, X + ex / el * d, Z + ez / el * d, a1)) { X += ex / el * d; Z += ez / el * d; ok = neu = true; } }
        for (let k = 1; k < 12 && !ok; k++) { const b = a1 + (k & 1 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 12; if (objGrundFrei(R, m, X, Z, b)) { a1 = b; ok = true; } }
        if (!ok) { if (o.n) R.objN.push({ x: X, z: Z, n: o.n, t: o.t }); continue; } } }       // steckt im Haus (Wandrelief, Nische): nur der Name
    if (!wand && m && !(m.box || m.kreis || m.fuss) && R.b3 && objImInnern(R, X, Z)) { if (o.n) R.objN.push({ x: X, z: Z, n: o.n, t: o.t }); continue; }   // Körper ohne Grundfläche (gepflegte Bank) mitten im Haus: nur der Name
    if (neu && m && m.hoehe > objLichte(R, X, Z) - .1) { if (o.n) R.objN.push({ x: X, z: Z, n: o.n, t: o.t }); continue; }   // verlegter Platz unter einem niedrigen Vordach: nur der Name
    if (neu) uf = ufer(X, Z);
    const wy = uf > 0 ? objWasserY(R, X, Z) : null;                                     // gezeichnete Wasserfläche an der endgültigen Stelle (Ufer: Figuren am Graben, Brunnen im Becken)
    if (m && wy != null && wy > H(X, Z) && wy - rawH(R, X, Z) > 1.5) { if (o.n) R.objN.push({ x: X, z: Z, n: o.n, t: o.t }); continue; }   // Wasserfläche hier weit über dem Gelände gezeichnet (Weiher am Fels): Körper versunken oder schwebend, nur der Name
    if (o.n) R.objN.push({ x: X, z: Z, n: o.n, t: o.t });
    if (wasser) R.objW.push({ x: X, z: Z, gross: o.t === 'brunnen' && brunnenForm(o) !== 'trinkbrunnen' });
    if (!m) continue;
    const y = (wy != null ? Math.max(H(X, Z), wy + .02) : H(X, Z)) - .03, a0 = a1 != null ? a1 : objWinkel(o, X, Z, rnd), a = aw == null ? a0 : aw, ca = Math.cos(a), sa = Math.sin(a), W0 = TM(X - x0, y, Z - z0, 1, 1, 1, 0, a, 0);   // im Wasser: auf der gezeichneten Wasserfläche, nicht am abgesenkten Grund
    const k = Math.floor((X - x0) / 400) + ',' + Math.floor((Z - z0) / 400); let f = felder.get(k); if (!f) felder.set(k, f = { T: [], x: (Math.floor((X - x0) / 400) + .5) * 400 + x0, z: (Math.floor((Z - z0) / 400) + .5) * 400 + z0 });
    for (const p of m.T) { p[2] = W0.clone().multiply(p[2]); f.T.push(p); }
    if (m.strahl) objFontaene(R, X, y + .38, Z, m.strahl);                              // Wasserstrahl aus dem Becken (Wasserspiegel .38 über dem Boden)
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
