/* ============================================================ Strassenmöblierung der ganzen Schweiz (moebel/{ix}_{iz}.json, erzeugt von pipeline/moebel_ch.py aus OpenStreetMap, ODbL)
   Strassenlampen, Bänke, Hydranten, Wanderwegweiser, Bushaltestellen (mit Unterstand), Signale «Kein Vortritt» und «Stop», Abfalleimer, Briefkästen, Poller,
   Sammelstellen, gelbe Fussgängerstreifen, Ampeln an Lichtsignal-Knoten, Schranken und Blinklichter an Bahnübergängen, Spielgeräte, Veloständer, Robidog,
   Parkuhren, Billett- und andere Automaten, Ladestationen, Picknicktische, Feuerstellen, Informationstafeln, Hochsitze, Abfallsammelstellen, Ortstafeln mit Namen, Tempo-Signale, Haltestellennamen, gelbe Velostreifen, Verkehrsinseln, Plateaus und Schwellen, Ladenschilder, Viehroste und Schlagbäume, Halte- und Wartelinien, Trottoirs, Richtungspfeile. Lage aus OSM; Form und Farbe genähert (Schweizer Normalausführung). Punkte auf der Spielfahrbahn rücken an den Rand, Signale stehen rechts der
   Fahrtrichtung zur näheren Kreuzung. Nur nahe der Figur, je 200-m-Feld zu einer Geometrie zusammengefügt (Leuchtenköpfe eigen, nachts leuchtend). Keine Kollision.
   Im Gebiet Beromünster gelten weiter ort/moebel.json und ort/umgebung.json (src/umgebung.js). */
const MOEB_SICHT = coarse ? 70 : 130, MOEB_F = 200;
const MOEB = { R: new Map(), Z: new Map(), F: new Map(), O: new Map(), HN: new Map(), V: new Map(), L: new Map(), TW: new Map(), TG: new Map(), PF: new Map() };   // V: Velostreifen-Stücke je Feld; L: Läden je Feld; TW: Trottoir-Stücke je Feld   // O: Ortstafeln und Tempo-Signale je Feld; HN: Haltestellennamen nach Lage (dm)
const moebMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const MB = (w, h, d, x, y, z, c, rx = 0, ry = 0, rz = 0) => [new THREE.BoxGeometry(w, h, d), c, TM(x, y, z, 1, 1, 1, rx, ry, rz)];
const MC = (r, h, x, y, z, c, n = 6, rx = 0, ry = 0, rz = 0) => [new THREE.CylinderGeometry(r, r, h, n), c, TM(x, y, z, 1, 1, 1, rx, ry, rz)];
function moebBlender() {                                  // Strassenmöbel aus Blender (modelle/moebel.glb, pipeline/blender/moebel.py) ersetzen die Vorlagen aus Kisten: Hauptfarbe, zweite Farbe, dunkel, hell
  const M = KUH.Moeb; if (!M) return; const holz = '#8b6a46', dunkel = '#4a4d50', grau = '#6e7377', hell = '#cfd2d4', lampe = '#8e9398', v = new THREE.Vector3();
  const flach = (n, F) => { const g = tierGeo(M, n, F); if (!g) return null; const I = g.index, A = g.attributes, k = I.count, P = new Float32Array(k * 3), N = new Float32Array(k * 3), C = new Float32Array(k * 3);   // ohne Index, Normalen als Gleitkomma wie MOEB_V
    for (let i = 0; i < k; i++) { const j = I.getX(i); v.fromBufferAttribute(A.position, j).toArray(P, i * 3); v.fromBufferAttribute(A.normal, j).toArray(N, i * 3); v.fromBufferAttribute(A.color, j).toArray(C, i * 3); } return [P, N, C]; };
  const T = { bank: [holz, holz, dunkel, hell], bank0: [holz, holz, dunkel, hell], abfall: ['#4e5a52', grau, '#2f3336', hell], post: ['#f0c000', grau, '#222222', '#f2f2ee'], poller: ['#5a5e62', grau, '#2f3336', '#e8e8e4'],
    velobuegel: ['#8e9398', '#8e9398', dunkel, hell], robidog: ['#2f6b3a', '#2f6b3a', '#1f2a22', '#f2f2ee'],
    unterstand: [grau, '#5c6064', dunkel, '#f2f2ee', '#a9bcc6'], parkuhr: ['#7d8287', '#5c6064', '#1d1f21', '#d9dbdc'], billett: ['#d7d9db', '#2f4f7a', '#1d1f21', '#8e9398'],   // Wartehalle: Glas als fünfter Bereich
    automat: ['#b8352b', '#d9a326', '#1d1f21', '#e8e6e0'], lade: ['#ececea', '#3f9a4e', '#2b2d2f', '#1d1f21'], picknick: [holz, dunkel, dunkel, hell],
    infotafel: ['#6d5c49', '#5c4a36', dunkel, '#e6e2d6'], hochsitz: ['#6d5c49', '#7d6446', '#5c4a36', '#8a7556'], sammelcontainer: ['#3a3e42', '#2b2d2f', '#5c6064', '#9a9ea2'],
    mast: [lampe, lampe, dunkel, hell], mastfuss: [lampe, lampe, '#5c6064', hell], arm: [lampe, '#7d8287', dunkel, hell], kopf: [hell, hell, hell, '#dcdedf'], wandarm: ['#5c6064', '#5c6064', dunkel, hell], wandkopf: [hell, hell, hell, '#efe9dc'],   // Lampen: nur die Leuchtfläche (kopf, wandkopf) leuchtet nachts
    ampel: ['#55595d', '#1d1f21', '#1d1f21', hell, '#a9bcc6', '#5a1712', '#5a4a12', '#1d3a26'],
    blinklicht: ['#8e9398', '#c4232b', '#1d1f21', '#f4f4f2', '#a9bcc6', '#b3261e'], schranke: ['#e8e8e4', '#c4232b', '#5c6064', hell],   // Bahnübergang: die blinkende Lampe und den Baum zeichnet zuege.js
    vortritt: [lampe, '#c4232b', '#a3a8ac', '#f4f4f2'], stop: [lampe, '#c4232b', '#a3a8ac', '#f4f4f2'], halt: [lampe, '#2f7a43', '#a3a8ac', '#f2c61c', '#f2f2ee'] };   // Schilder: Pfosten, Rand bzw. Feld, Rückseite aus Aluminium, Feld bzw. Rand, Namensschild
  const sig = ['#7d8287', '#1d1f21', '#1d1f21', '#f2f2ee', '#a9bcc6', '#3ce070', '#3a3a3a', '#e8e8e4'];   // Bahnsignale (bahn.js): Lampen grün an, dunkel, weiss als Bereiche 5 bis 7
  Object.assign(T, { bahn_haupt: sig, bahn_vor: sig, bahn_zwerg: sig, bahn_prellbock: ['#4a4d50', '#c4232b', '#4a4d50', '#f4f4f2'], bahn_fl_mast: ['#8e9296', '#7a4a32', '#5c6064', hell], bahn_fl_ausleger: ['#8e9296', '#7a4a32', '#5c6064', hell] });   // Fahrleitung: verzinkt, Isolatoren braun   // Lichtsignal: Gläser rot, gelb, grün dunkel als Bereiche 5 bis 7, die leuchtende Lampe zeichnet ampeln.js
  for (const k in T) { const w = flach(k.replace(/^bahn_/, ''), T[k]); if (w) MOEB_V[k] = w; } _bahnSigV = null;   // Bahnsignale neu aus den Blender-Vorlagen
  ['#b5302a', '#e0b81e', '#3f7d3a', '#2f5fa8', '#9a9ea2'].forEach((f, i) => { const w = flach('hydrant', [f, f, '#7a7d80', hell]); if (w) MOEB_V['hydrant' + i] = w; });
  ['#2f7d3a', '#6b4a2b', '#e6e6e0', '#8e9398', '#3c6fa8', '#c9a227'].forEach((f, i) => { const w = flach('container', [f, '#222222', '#5c6064', hell]); if (w) MOEB_V['container' + i] = w; });   // Sammelcontainer in sechs Farben wie bisher
  const metall = ['#3f6f9e', '#b8452e', '#2f8a4e', '#d9a326'], sitz = ['#c8372d', '#e0a82e', '#2a6fb0'];   // Spielgeräte: Farben je Variante wie umgGeraet (src/umgebung.js), Bereiche 5 bis 8 Holz, Fallschutz, Sand, dunkles Holz
  for (const n of ['schaukel', 'rutsche_frei', 'sandkasten', 'spielturm', 'federtier', 'wippe', 'klettergeruest', 'karussell', 'kletterlandschaft']) for (const sd of [1, 2]) {
    const w = flach('sp_' + n, [metall[sd % 4], sitz[sd % 3], '#3a3a3a', '#c9ccce', '#a9bcc6', '#8a6a48', '#b59a6a', '#dcc895', '#6b4d34']); if (w) MOEB_V['sp_' + n + sd] = w; } }
const MOEB_V = (() => { const V = {}, mk = (k, parts) => { const g = merge(parts); V[k] = [g.attributes.position.array, g.attributes.normal.array, g.attributes.color.array]; };   // Vorlagen, Vorderseite +z
  const grau = '#8e9398', dunkel = '#4a4d50', holz = '#8b6a46';
  mk('mast', [MC(.07, 1, 0, .5, 0, grau), MC(.1, .08, 0, .04, 0, '#7d8287')]);                                                             // Lampenmast, Höhe 1 (skaliert)
  mk('arm', [MB(.06, .06, .9, 0, -.05, .42, grau)]); mk('kopf', [MB(.26, .1, .6, 0, -.1, 1.0, '#dcdedf')]);                                 // Ausleger und LED-Kopf in Masthöhe
  mk('wandarm', [MB(.06, .06, .6, 0, 0, .3, '#5c6064')]); mk('wandkopf', [MB(.3, .14, .3, 0, -.1, .62, '#efe9dc')]);
  mk('bank', [MB(1.7, .05, .42, 0, .45, 0, holz), MB(1.7, .34, .05, 0, .72, -.2, holz, -.15), MB(.06, .45, .42, -.75, .22, 0, dunkel), MB(.06, .45, .42, .75, .22, 0, dunkel), MB(.06, .5, .05, -.75, .6, -.19, dunkel), MB(.06, .5, .05, .75, .6, -.19, dunkel)]);
  mk('bank0', [MB(1.7, .05, .42, 0, .45, 0, holz), MB(.06, .45, .42, -.75, .22, 0, dunkel), MB(.06, .45, .42, .75, .22, 0, dunkel)]);
  ['#b5302a', '#e0b81e', '#3f7d3a', '#2f5fa8', '#9a9ea2'].forEach((f, i) => mk('hydrant' + i, [MC(.11, .72, 0, .36, 0, f, 8), MC(.14, .06, 0, .72, 0, f, 8), [new THREE.ConeGeometry(.12, .16, 8), '#cfd2d4', TM(0, .83, 0)], MC(.05, .28, 0, .5, 0, '#cfd2d4', 6, 0, 0, Math.PI / 2), MC(.13, .05, 0, .02, 0, '#7a7d80', 8)]));
  const gelb = '#f2c61c', pfeil = (y, rot) => [[new THREE.BoxGeometry(.62, .14, .02), gelb, TM(0, y, 0, 1, 1, 1, 0, rot, 0).multiply(TM(.33, 0, 0))], [new THREE.CylinderGeometry(.1, .1, .02, 3), gelb, TM(0, y, 0, 1, 1, 1, 0, rot, 0).multiply(TM(.66, 0, 0, 1, 1, 1, Math.PI / 2, 0, -Math.PI / 2))]];
  mk('wegweiser', [MC(.045, 2.6, 0, 1.3, 0, grau), ...pfeil(2.3, 0), ...pfeil(2.12, Math.PI), ...pfeil(1.94, Math.PI / 2), MB(.22, .12, .02, 0, 2.52, .05, '#f4f4f2')]);   // Wanderwegweiser: gelbe Pfeile, Standortschild
  mk('halt', [MC(.04, 2.7, 0, 1.35, 0, grau), MB(.5, .5, .03, 0, 2.4, .05, gelb), MB(.42, .42, .035, 0, 2.4, .05, '#2f7a43'), MB(.5, .2, .03, 0, 2.0, .05, '#f2f2ee')]);
  mk('unterstand', [MB(3.2, .1, 1.6, 0, 2.45, 0, '#6e7377'), MB(3.1, 2.2, .04, 0, 1.2, -.75, '#a9bcc6'), MB(.04, 2.2, 1.5, -1.55, 1.2, 0, '#a9bcc6'), MB(.04, 2.2, 1.5, 1.55, 1.2, 0, '#a9bcc6'),
    MB(.08, 2.4, .08, -1.55, 1.2, .72, '#5c6064'), MB(.08, 2.4, .08, 1.55, 1.2, .72, '#5c6064'), MB(2.2, .05, .38, 0, .48, -.5, '#5c6064')]);                         // Wartehalle: Dach, Glaswände (genähert), Sitzbank
  mk('vortritt', [MC(.03, 2.4, 0, 1.2, 0, grau), [new THREE.CylinderGeometry(.52, .52, .02, 3), '#c4232b', TM(0, 2.1, .04, 1, 1, 1, Math.PI / 2, 0, 0)], [new THREE.CylinderGeometry(.36, .36, .03, 3), '#f4f4f2', TM(0, 2.12, .05, 1, 1, 1, Math.PI / 2, 0, 0)]]);   // Spitze unten
  { const ws = '#f4f4f2', T = []; for (let k = 0; k < 3; k++) { const w = k * TAU / 3 + .35; T.push([new THREE.RingGeometry(.15, .205, 10, 1, w, 1.25), ws, TM(0, 1.22, .062)]); const e = w + 1.25, x = Math.cos(e) * .178, y = Math.sin(e) * .178; T.push([new THREE.CircleGeometry(.075, 3), ws, TM(x, 1.22 + y, .063, 1, 1, 1, 0, 0, e + Math.PI / 2)]); }   // drei Pfeile gegen den Uhrzeigersinn
    mk('kreistafel', [[new THREE.CylinderGeometry(.3, .3, .02, 20), '#1d5fae', TM(0, 1.22, .045, 1, 1, 1, Math.PI / 2, 0, 0)], ...T]); }   // Signal 2.41.1 «Kreisverkehrsplatz»
  mk('stop', [MC(.03, 2.4, 0, 1.2, 0, grau), [new THREE.CylinderGeometry(.34, .34, .02, 8), '#f4f4f2', TM(0, 2.2, .04, 1, 1, 1, Math.PI / 2, Math.PI / 8, 0)], [new THREE.CylinderGeometry(.31, .31, .03, 8), '#c4232b', TM(0, 2.2, .05, 1, 1, 1, Math.PI / 2, Math.PI / 8, 0)]]);
  {  const bl = '#1d5fae', ws = '#f4f4f2', P = Math.PI;                                                                                   // Verkehrsinsel 1,6 × 6 m, Randstein 0,19 m über der Fahrbahn; Signal 2.37 «Hindernis rechts umfahren» (genähert)
    mk('insel', [MB(1.6, .36, 4.4, 0, .18, 0, '#aaa79f'), [new THREE.CylinderGeometry(.8, .8, .36, 12, 1, false, -P / 2, P), '#aaa79f', TM(0, .18, 2.2)], [new THREE.CylinderGeometry(.8, .8, .36, 12, 1, false, P / 2, P), '#aaa79f', TM(0, .18, -2.2)],
      MB(1.36, .02, 4.4, 0, .365, 0, '#8c8b86'), [new THREE.CylinderGeometry(.68, .68, .02, 12, 1, false, -P / 2, P), '#8c8b86', TM(0, .365, 2.2)], [new THREE.CylinderGeometry(.68, .68, .02, 12, 1, false, P / 2, P), '#8c8b86', TM(0, .365, -2.2)]]);
    mk('umfahren', [MC(.04, 1.0, 0, .5, 0, grau), [new THREE.CylinderGeometry(.3, .3, .02, 20), bl, TM(0, 1.25, .045, 1, 1, 1, P / 2, 0, 0)],
      MB(.36, .08, .012, -.03, 1.28, .06, ws, 0, 0, -P / 4), MB(.17, .07, .012, .04, 1.14, .06, ws), MB(.07, .17, .012, .095, 1.195, .06, ws)]); }   // weisser Pfeil nach rechts unten
  mk('apokreuz', [MB(.04, .04, .5, 0, 0, .25, '#7d8287'), MB(.06, .6, .2, 0, 0, .62, '#1f9a4a'), MB(.06, .2, .6, 0, 0, .62, '#1f9a4a')]);   // grünes Apothekenkreuz quer zur Wand (Ausleger 0,5 m)
  mk('abfall', [MC(.04, .9, 0, .45, 0, '#6e7377'), MC(.2, .55, 0, .78, .22, '#4e5a52', 8)]);
  mk('post', [MB(.08, .95, .08, 0, .48, 0, '#6e7377'), MB(.42, .5, .3, 0, 1.15, .05, '#f0c000'), MB(.3, .03, .02, 0, 1.3, .21, '#222222')]);
  mk('poller', [MC(.1, .9, 0, .45, 0, '#5a5e62', 8), MC(.105, .08, 0, .78, 0, '#e8e8e4', 8)]);
  ['#2f7d3a', '#6b4a2b', '#e6e6e0', '#8e9398', '#3c6fa8', '#c9a227'].forEach((f, i) => mk('container' + i, [MB(1.4, 1.5, 1.5, 0, .75, 0, f), MB(1.42, .12, 1.52, 0, 1.56, 0, '#5c6064'), MB(.3, .06, .02, 0, 1.25, .76, '#222222')]));
  for (const n of ['schaukel', 'rutsche_frei', 'sandkasten', 'spielturm', 'federtier', 'wippe', 'klettergeruest', 'karussell', 'kletterlandschaft']) for (const sd of [1, 2]) { const parts = []; umgGeraet(parts, n, 0, 0, 0, 0, sd); mk('sp_' + n + sd, parts); }   // Spielgeräte wie in Beromünster (src/umgebung.js)
  mk('velobuegel', [MB(.05, .8, .05, -.3, .4, 0, '#8e9398'), MB(.05, .8, .05, .3, .4, 0, '#8e9398'), MB(.65, .05, .05, 0, .8, 0, '#8e9398')]);   // Velobügel (Stahlrohr)
  mk('robidog', [MB(.07, 1.25, .07, 0, .62, -.05, '#2f6b3a'), MB(.26, .36, .14, 0, 1.12, .05, '#2f6b3a'), MB(.3, .45, .3, 0, .62, .17, '#2f6b3a'), MB(.2, .05, .02, 0, 1.2, .125, '#f2f2ee')]);   // Robidog: Säcklispender und Behälter, grün
  mk('parkuhr', [MB(.22, 1.45, .2, 0, .72, 0, '#7d8287'), MB(.18, .12, .02, 0, 1.3, .11, '#1d1f21'), MB(.24, .06, .22, 0, 1.47, 0, '#5c6064')]);
  mk('billett', [MB(.75, 1.8, .45, 0, .9, 0, '#d7d9db'), MB(.6, .5, .02, 0, 1.35, .23, '#2f4f7a'), MB(.32, .24, .02, 0, 1.4, .245, '#1d1f21'), MB(.75, .06, .5, 0, 1.83, 0, '#8e9398')]);   // Billettautomat (genähert)
  mk('automat', [MB(.9, 1.85, .8, 0, .92, 0, '#b8352b'), MB(.6, 1.1, .02, -.08, 1.1, .41, '#e8e6e0'), MB(.12, .3, .02, .33, 1.2, .41, '#1d1f21')]);
  mk('lade', [MB(.45, 1.4, .3, 0, .7, 0, '#ececea'), MB(.47, .1, .32, 0, 1.0, 0, '#3f9a4e'), MB(.2, .14, .02, 0, 1.2, .16, '#1d1f21'), MB(.08, .3, .08, .25, .8, .05, '#2b2d2f')]);   // Ladestation
  { const p = []; umgBank(p, 0, 0, 0, 0, true); mk('picknick', p); } { const p = []; umgGeraet(p, 'feuerstelle', 0, 0, 0, 0, 1); mk('feuer', p); }   // wie in Beromünster
  mk('infotafel', [MB(.1, 2.0, .1, -.6, 1.0, 0, '#6d5c49'), MB(.1, 2.0, .1, .6, 1.0, 0, '#6d5c49'), MB(1.25, .85, .06, 0, 1.35, .02, '#5c4a36'), MB(1.1, .7, .02, 0, 1.35, .06, '#e6e2d6'), MB(1.5, .05, .4, 0, 2.02, 0, '#5c4a36', -.25)]);   // Holztafel mit Dach
  mk('hochsitz', [MB(.14, 4.2, .14, -.6, 2.1, -.6, '#6d5c49'), MB(.14, 4.2, .14, .6, 2.1, -.6, '#6d5c49'), MB(.14, 4.4, .14, -.6, 2.1, .9, '#6d5c49', -.18), MB(.14, 4.4, .14, .6, 2.1, .9, '#6d5c49', -.18),
    MB(1.5, .08, 1.5, 0, 3.4, -.3, '#7d6446'), MB(1.5, .9, .05, 0, 3.85, .45, '#7d6446'), MB(1.5, .9, .05, 0, 3.85, -1.05, '#7d6446'), MB(.05, .9, 1.5, -.75, 3.85, -.3, '#7d6446'), MB(.05, .9, 1.5, .75, 3.85, -.3, '#7d6446'), MB(1.8, .06, 1.9, 0, 4.7, -.3, '#5c4a36', .12)]
    .concat(Array.from({ length: 7 }, (_, k) => MB(.7, .05, .08, 0, .45 + k * .45, 1.0 - k * .08, '#7d6446'))));   // Hochsitz: Leiter, Kanzel mit Dach
  mk('sammelcontainer', [MB(1.5, 1.3, 1.2, 0, .65, 0, '#3a3e42'), MB(1.55, .08, 1.25, 0, 1.33, 0, '#2b2d2f'), MB(.5, .3, .04, 0, 1.0, .61, '#5c6064')]);
  mk('ampel', [MC(.06, 3.2, 0, 1.6, 0, '#55595d'), MB(.34, .95, .22, 0, 2.75, .1, '#1d1f21'), MC(.1, .03, 0, 3.05, .22, '#5a1712', 10, Math.PI / 2), MC(.1, .03, 0, 2.75, .22, '#5a4a12', 10, Math.PI / 2),
    MC(.1, .03, 0, 2.45, .22, '#1d3a26', 10, Math.PI / 2), MB(.3, .04, .14, 0, 3.12, .26, '#1d1f21'), MB(.3, .04, .14, 0, 2.82, .26, '#1d1f21'), MB(.3, .04, .14, 0, 2.52, .26, '#1d1f21')]);   // Lichtsignal: alle drei Lampen dunkel; welche leuchtet, zeichnet ampeln.js
  const sb = []; for (let k = 0; k < 6; k++) sb.push(MB(.09, .5, .06, 0, .25 + k * .5, 0, k % 2 ? '#f4f4f2' : '#c4232b'));
  mk('schrankenarm', sb);                                                                                                                  // Schrankenbaum offen (senkrecht), 3 m, rot-weiss; Länge skaliert
  mk('schranke', [MB(.3, 1.1, .3, 0, .55, 0, '#e8e8e4'), MB(.32, .08, .32, 0, 1.1, 0, '#c4232b')]);                                       // Antriebskasten
  mk('blinklicht', [MC(.06, 3.0, 0, 1.5, 0, '#8e9398'), MB(.8, .32, .05, 0, 2.2, .04, '#1d1f21'), MC(.11, .04, -.22, 2.2, .08, '#b3261e', 10, Math.PI / 2), MC(.11, .04, .22, 2.2, .08, '#b3261e', 10, Math.PI / 2),
    MB(1.16, .2, .015, 0, 2.78, .035, '#c4232b', 0, 0, .55), MB(1.16, .2, .015, 0, 2.78, .035, '#c4232b', 0, 0, -.55),
    MB(1.1, .14, .02, 0, 2.78, .045, '#f4f4f2', 0, 0, .55), MB(1.1, .14, .02, 0, 2.78, .045, '#f4f4f2', 0, 0, -.55)]);                        // Blinklicht mit zwei roten Lampen, darüber das Andreaskreuz (weiss mit rotem Rand; genähert)
  return V; })();
// alle Strassen bis Klasse maxCls im Umkreis r: je Strasse der nächste Punkt (wie nearRoad)
function moebStrassen(x, z, maxCls, r) { const out = new Map(), c0 = Math.floor((x - r) / 40), c1 = Math.floor((x + r) / 40), d0 = Math.floor((z - r) / 40), d1 = Math.floor((z + r) / 40);
  for (const S of roadSets) { if (x < S.x0 - r || x > S.x1 + r || z < S.z0 - r || z > S.z1 + r) continue;
    for (let cx = c0; cx <= c1; cx++) for (let cz = d0; cz <= d1; cz++) { const a = S.rgrid.get(GK(cx, cz)); if (!a) continue;
      for (let q = 0; q < a.length; q += 2) { const rd = S.roads[a[q]], i = a[q + 1]; if (rd.cls > maxCls || rd.fl & 1) continue; const P = rd.pts, x1 = P[i * 2], z1 = P[i * 2 + 1], dx = P[i * 2 + 2] - x1, dz = P[i * 2 + 3] - z1, l2 = dx * dx + dz * dz || 1;
        const t = clamp(((x - x1) * dx + (z - z1) * dz) / l2, 0, 1), px = x1 + dx * t, pz = z1 + dz * t, d = Math.hypot(x - px, z - pz); if (d > r) continue; const o = out.get(rd);
        if (!o || d < o.d) { const l = Math.sqrt(l2); out.set(rd, { rd, s: rd.cum[i] + t * l, x: px, z: pz, tx: dx / l, tz: dz / l, d }); } } } }
  return [...out.values()]; }
const MOEB_KOPF = new Set(['kopf', 'wandkopf']);
const MOEB_FK = (cx, cz) => cx + ',' + cz;
function moebRegion(ix, iz, d) { MOEB.R.set(ix + '_' + iz, true); if (!d || !d.m) return;
  const x0 = ix * REG, z0 = iz * REG, neu = new Set();
  for (const e of d.m) { const x = x0 + e[1] / 10, z = z0 + e[2] / 10, k = MOEB_FK(Math.floor(x / MOEB_F), Math.floor(z / MOEB_F)); let a = MOEB.Z.get(k); if (!a) MOEB.Z.set(k, a = []); a.push(e[0], x, z, e[3]); neu.add(k); }
  for (const e of d.o || []) { const x = x0 + e[0] / 10, z = z0 + e[1] / 10, k = MOEB_FK(Math.floor(x / MOEB_F), Math.floor(z / MOEB_F)); if (!MOEB.Z.has(k)) MOEB.Z.set(k, []);
    let a = MOEB.O.get(k); if (!a) MOEB.O.set(k, a = []); a.push({ x, z, h: e[2] / 1000, blau: e[3], n1: e[4], n2: e[5] || '' }); neu.add(k); }
  for (const e of d.v || []) { const art = e[0], sd = e[1]; let s = 0, px = x0 + e[2] / 10, pz = z0 + e[3] / 10;   // Velostreifen in Stücke bis 40 m, je Stück ins Feld seiner Mitte; s = Lauflänge für das Strichmuster
    for (let i = 4; i + 1 < e.length; i += 2) { const qx = x0 + e[i] / 10, qz = z0 + e[i + 1] / 10, L = Math.hypot(qx - px, qz - pz), n = Math.max(1, Math.ceil(L / 40));
      for (let j = 0; j < n; j++) { const ax = px + (qx - px) * j / n, az = pz + (qz - pz) * j / n, bx = px + (qx - px) * (j + 1) / n, bz = pz + (qz - pz) * (j + 1) / n, k = MOEB_FK(Math.floor((ax + bx) / 2 / MOEB_F), Math.floor((az + bz) / 2 / MOEB_F));
        if (!MOEB.Z.has(k)) MOEB.Z.set(k, []); let a = MOEB.V.get(k); if (!a) MOEB.V.set(k, a = []); a.push([ax, az, bx, bz, s + L * j / n, art, sd]); neu.add(k); }
      s += L; px = qx; pz = qz; } }
  for (const e of d.pf || []) { const x = x0 + e[0] / 10, z = z0 + e[1] / 10, k = MOEB_FK(Math.floor(x / MOEB_F), Math.floor(z / MOEB_F)); if (!MOEB.Z.has(k)) MOEB.Z.set(k, []);   // Richtungspfeile
    let a = MOEB.PF.get(k); if (!a) MOEB.PF.set(k, a = []); a.push({ x, z, h: e[2] / 1000, half: e[3], L: e.slice(5, 5 + e[4]) }); neu.add(k); }
  for (const e of d.tw || []) { const b = e[0]; let px = x0 + e[1] / 10, pz = z0 + e[2] / 10;   // Trottoirs: Stücke bis 40 m, je Stück ins Feld seiner Mitte
    for (let i = 3; i + 1 < e.length; i += 2) { const qx = x0 + e[i] / 10, qz = z0 + e[i + 1] / 10, L = Math.hypot(qx - px, qz - pz), n = Math.max(1, Math.ceil(L / 40));
      for (let j = 0; j < n; j++) { const ax = px + (qx - px) * j / n, az = pz + (qz - pz) * j / n, bx = px + (qx - px) * (j + 1) / n, bz = pz + (qz - pz) * (j + 1) / n, k = MOEB_FK(Math.floor((ax + bx) / 2 / MOEB_F), Math.floor((az + bz) / 2 / MOEB_F));
        if (!MOEB.Z.has(k)) MOEB.Z.set(k, []); let a = MOEB.TW.get(k); if (!a) MOEB.TW.set(k, a = []); a.push([ax, az, bx, bz, b]); neu.add(k); }
      px = qx; pz = qz; } }
  for (const e of d.l || []) { const x = x0 + e[0] / 10, z = z0 + e[1] / 10, k = MOEB_FK(Math.floor(x / MOEB_F), Math.floor(z / MOEB_F)); if (!MOEB.Z.has(k)) MOEB.Z.set(k, []);
    let a = MOEB.L.get(k); if (!a) MOEB.L.set(k, a = []); a.push({ x, z, art: e[2], n: e[3], str: e[4] || '' }); neu.add(k); }
  for (const e of d.hn || []) MOEB.HN.set(Math.round(x0 * 10 + e[0]) + ',' + Math.round(z0 * 10 + e[1]), e[2]);
  for (const e of d.t || []) { const x = x0 + e[0] / 10, z = z0 + e[1] / 10, k = MOEB_FK(Math.floor(x / MOEB_F), Math.floor(z / MOEB_F)); if (!MOEB.Z.has(k)) MOEB.Z.set(k, []);
    let a = MOEB.O.get(k); if (!a) MOEB.O.set(k, a = []); a.push({ x, z, h: e[2] / 1000, tempo: true, typ: e[3], wert: e[4] }); neu.add(k); }
  for (const k of [...neu]) if (MOEB.TW.has(k)) { const [a, b] = k.split(',').map(Number); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) neu.add(MOEB_FK(a + i, b + j)); }   // Trottoirs laufen über die Feldgrenze
  for (const k of neu) { const c = MOEB.F.get(k); if (c) moebFrei(c); } }
// Punkt auf einer Fahrbahn (Strassen bis Klasse maxCls) an deren Rand rücken: gibt [x, z, Strasse] zurück
function moebRand(x, z, maxCls, ab) { const r = nearRoad(x, z, maxCls, 14, true); if (!r || r.d >= r.rd.w / 2 + .3) { const q = r && eckeRaus(x, z, .3); return q ? [q[0], q[1], r] : [x, z, r]; }
  let vx = x - r.x, vz = z - r.z, l = Math.hypot(vx, vz); if (l < .01) { vx = -r.tz; vz = r.tx; l = 1; }                                     // auf der Mittellinie: rechte Seite
  x = r.x + vx / l * (r.rd.w / 2 + ab); z = r.z + vz / l * (r.rd.w / 2 + ab); const q = eckeRaus(x, z, Math.min(ab, 1)); return q ? [q[0], q[1], r] : [x, z, r]; }   // in einer ausgerundeten Kreuzungsecke: hinter den Bogen (src/ecken.js)
const moebZebraMat = new THREE.MeshLambertMaterial({ color: 0xf2c200, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });   // Fussgängerstreifen: Schweizer Gelb
function moebZelle(c) { const I = [], L = [], ZB = [], AMP = new Set(), AK = [], HB = [], ZQ = [], SV = [], BUE = [], KG = [], HS = [], BU = [], GT = [], HL = [];   // KG: Lichtkegel der Lampen [x, y, z, r] (nur nachts sichtbar)                                        // Einträge: [Vorlage, x, y, z, Winkel, Höhenfaktor]; ZB: Balken der Fussgängerstreifen
  const zur = (x, z, r) => r ? Math.atan2(r.x - x, r.z - z) : h2(Math.round(x * 7), Math.round(z * 7)) * TAU;   // Vorderseite zur Strasse
  const A = c.e;
  for (let q = 0; q < A.length; q += 4) { const t = A[q], ox = A[q + 1], oz = A[q + 2], v = A[q + 3]; let x = ox, z = oz, r;
    if (t === 12) { const s = nearRoad(x, z, 6, 8, true); if (!s || s.rd.dorf || s.d > s.rd.w / 2 + 1) continue;                            // gelbe Balken 0,5 m, Abstand 0,5 m, 4 m lang, quer über die Fahrbahn (genähert)
      const nx = -s.tz, nz = s.tx, hw = s.rd.w / 2 - .25, n = Math.max(1, Math.floor(hw * 2 / 1.0)), o0 = -(n - 1) / 2; ZQ.push({ rd: s.rd, s: s.s, quer: 0 });   // für Fussgänger und Verkehr (d_ent.js)
      for (let k = 0; k < n; k++) { const o = (o0 + k) * 1.0, cx = s.x + nx * o, cz = s.z + nz * o; ZB.push([cx, cz, s.tx, s.tz, nx, nz]); } continue; }
    if (t === 13) { const ST = moebStrassen(x, z, 5, 12), zur = ST.reduce((m, r) => Math.max(m, r.rd.w / 2), 0) + 1.5, J = { zu: [] }; AK.push(J);   // J: Knoten mit seinen Zufahrten (für ampeln.js)                       // Ampel je Zufahrt: rechts der Fahrtrichtung vor dem Knoten (hinter der breitesten Querstrasse), zum Verkehr gedreht
      for (const s of ST) { const lang = s.rd.cum[s.rd.n - 1], o = s.rd.w / 2 + .5;
        for (const vor of [1, -1]) { const sv = s.s - vor * zur; if (sv < 1 || sv > lang - 1 || (vor > 0 ? s.s : lang - s.s) < zur + 3) continue;
          const dx = s.tx * vor, dz = s.tz * vor, bx = s.x - dx * zur, bz = s.z - dz * zur; let [px, pz] = moebRand(bx - dz * o, bz + dx * o, 5, .5); const a = Math.atan2(-dx, -dz), key = Math.round(px / 4) + ',' + Math.round(pz / 4) + ',' + Math.round(a * 2);
          if (AMP.has(key)) continue; AMP.add(key); const e = ['ampel', px, H(px, pz), pz, a, 1]; I.push(e); J.zu.push({ e, rd: s.rd, sv, vor, dx, dz, bx, bz, w: s.rd.w, sn: s.s }); } } continue; }
    if (t === 27) { const s = nearRoad(x, z, 6, 6, true); if (!s || s.d > 2.5 || s.rd.w < 5) continue; const a = Math.atan2(s.tx, s.tz), y = H(s.x, s.z) + .01;   // Verkehrsinsel auf der Achse, Signale an den Enden zum Verkehr
      I.push(['insel', s.x, y, s.z, a, 1]);
      if (v) { const h = (v - 1) * Math.PI / 180, dx = Math.sin(h), dz = Math.cos(h), q = s.tx * dx + s.tz * dz >= 0 ? -1 : 1; I.push(['umfahren', s.x + s.tx * 2.6 * q, y + .36, s.z + s.tz * 2.6 * q, a + (q > 0 ? 0 : Math.PI), 1]); }
      else for (const q of [1, -1]) I.push(['umfahren', s.x + s.tx * 2.6 * q, y + .36, s.z + s.tz * 2.6 * q, a + (q > 0 ? 0 : Math.PI), 1]);
      continue; }
    if (t === 32 || t === 33) { const s = nearRoad(x, z, 7, 4, true), auf = s && s.d < 2.5, h = (v - 1) * Math.PI / 180;   // Viehrost bzw. Schlagbaum quer über den Weg (Spielfahrbahn, sonst OSM-Richtung, 3,5 m breit)
      GT.push([t, auf ? s.x : x, auf ? s.z : z, auf ? s.tx : Math.sin(h), auf ? s.tz : Math.cos(h), auf ? s.rd.w : 3.5]); continue; }
    if (t >= 28 && t <= 31) { const s = nearRoad(x, z, 6, 6, true); if (!s || s.d > 3) continue; BU.push([s.x, s.z, s.tx, s.tz, s.rd.w, t]); continue; }   // Plateau, Schwelle, Kissen quer über die Fahrbahn
    if (t === 14) { const s = nearRoad(x, z, 6, 8, true); if (!s) continue; let g = BUE.find(q => q.rd === s.rd && Math.abs(q.s0 - s.s) < 25 && Math.abs(q.s1 - s.s) < 25);   // Bahnübergang: Knoten derselben Strasse (je Gleis einer) zusammenfassen
      if (!g) BUE.push(g = { rd: s.rd, s0: s.s, s1: s.s, b: 0, li: 0 }); g.s0 = Math.min(g.s0, s.s); g.s1 = Math.max(g.s1, s.s); g.b = Math.max(g.b, v & 7); g.li |= v & 8; continue; }
    if (t >= 22 && t <= 26) { let r; [x, z, r] = moebRand(x, z, 7, t === 25 ? 1.5 : .8); const nah = r && r.d < 20 ? r : null, a = t === 22 || t === 23 || t === 25 ? h2(Math.round(x * 3), Math.round(z * 3)) * TAU : zur(x, z, nah);
      I.push([['picknick', 'feuer', 'infotafel', 'hochsitz', 'sammelcontainer'][t - 22], x, H(x, z), z, a, 1]); continue; }   // Tische, Feuerstellen, Hochsitze frei gedreht; Tafeln und Container zur Strasse
    if (t >= 16 && t <= 21) { let r; [x, z, r] = moebRand(x, z, 6, .6); const a = zur(x, z, r && r.d < 20 ? r : nearRoad(x, z, 6, 20, true)), y = H(x, z);   // Velos, Automaten, Ladestation: zur Strasse
      if (t === 16) { const n = Math.max(2, Math.min(12, v ? Math.ceil(v / 2) : 4)), ux = Math.cos(a), uz = -Math.sin(a);            // Bügel in einer Reihe, je zwei Plätze
        for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * .9, px = x + ux * o, pz = z + uz * o; I.push(['velobuegel', px, H(px, pz), pz, a + Math.PI / 2, 1]); } }
      else I.push([['robidog', 'parkuhr', 'billett', 'automat', 'lade'][t - 17], x, y, z, a, 1]);
      continue; }
    if (t === 15) { const g = v & 31, ang = v >> 5, n = ['', 'schaukel', 'rutsche_frei', 'sandkasten', 'spielturm', 'federtier', 'wippe', 'klettergeruest', 'karussell', 'kletterlandschaft'][g]; if (!n) continue;   // Spielgerät, Richtung aus der längsten Kante
      [x, z] = moebRand(x, z, 7, 1.6); const a = ang ? Math.atan2(Math.sin((ang - 1) * Math.PI / 180), -Math.cos((ang - 1) * Math.PI / 180)) : h2(Math.round(x * 3), Math.round(z * 3)) * TAU;
      I.push(['sp_' + n + (1 + (Math.round(x) + Math.round(z) & 1)), x, H(x, z), z, a, 1]); (SPIEL.get(c.k) || SPIEL.set(c.k, []).get(c.k)).push({ x, y: H(x, z), z, n }); continue; }   // Spielgeräte für die Kinder (src/sitzende.js)
    if (t === 10) { const s = nearRoad(x, z, 5, 10, true); if (s && (s.d < s.rd.w / 2 + .2 || eckeBei(x, z, .1))) continue; I.push(['poller', x, H(x, z), z, 0, 1]); continue; }   // Poller nicht auf befahrbarer Spielfahrbahn
    if (t === 6 || t === 7) { const s = nearRoad(x, z, 5, 12, true); let a = h2(Math.round(x * 5), Math.round(z * 5)) * TAU;                        // Signal rechts der Fahrtrichtung zur näheren Kreuzung
      if (s) { const lang = s.rd.cum[s.rd.n - 1], vor = s.s > lang / 2 ? 1 : -1, dx = s.tx * vor, dz = s.tz * vor, o = s.rd.w / 2 + .6; x = s.x - dz * o; z = s.z + dx * o; a = Math.atan2(-dx, -dz); { const q = eckeRaus(x, z, .5); if (q) [x, z] = q; }
        if (s.d < 3 && s.rd.w >= 4 && !s.rd.dorf) HL.push([t, s.x, s.z, dx, dz, s.rd.w, !!(s.rd.fl & 2)]);   // Halte- bzw. Wartelinie quer über den eigenen Fahrstreifen
        if (s.d < 6) SV.push({ rd: s.rd, sv: s.s, vor, stop: t === 7 }); }                                                                     // für den Strassenverkehr (d_ent.js)
      I.push([t === 6 ? 'vortritt' : 'stop', x, H(x, z), z, a, 1]); if (t === 6 && krNahe(x, z, 14)) I.push(['kreistafel', x, H(x, z), z, a, 1]); continue; }   // am Kreisel: Signal 2.41.1 darunter
    if (t === 5) { [x, z, r] = moebRand(x, z, 5, .7); const y = H(x, z);                                                                       // Haltestelle: Tafel quer zur Strasse, Wartehalle zur Strasse
      const a = r ? Math.atan2(r.tx, r.tz) : 0; I.push(['halt', x, y, z, a, 1]); if (r && r.d < 16) HB.push({ rd: r.rd, s: r.s, dir: (x - r.x) * -r.tz + (z - r.z) * r.tx >= 0 ? 1 : -1, x, z, y }); const hn = MOEB.HN.get(Math.round(ox * 10) + ',' + Math.round(oz * 10)); if (hn && HS.length < 64) HS.push([x, y, z, a, hn]);   // Bushalt für die Fahrtrichtung auf dieser Seite; Haltestellenname
      if (v === 1) { const az = zur(x, z, r), bx = x - Math.sin(az) * 1.2, bz = z - Math.cos(az) * 1.2; I.push(['unterstand', bx + Math.cos(az) * 2.2, H(bx, bz), bz - Math.sin(az) * 2.2, az, 1]); }
      continue; }
    [x, z, r] = moebRand(x, z, t === 2 || t === 4 ? 7 : 6, t === 11 ? 1.1 : .5); const aufB = brAuf(x, z); if (aufB) { [x, z] = aufB; r = aufB[3]; } const y = aufB ? aufB[2] : H(x, z);   // auf einer Brücke: Höhe der Fahrbahn (src/bruecke.js)
    if (t === 1) { const h = Math.abs(v) / 10 || (v < 0 ? 4.5 : 6), a = zur(x, z, r && r.d < 25 ? r : nearRoad(x, z, 6, 25, true));            // Lampe: Kopf zur Fahrbahn
      if (v < 0) { I.push(['wandarm', x, y + h, z, a, 1]); L.push(['wandkopf', x, y + h, z, a, 1]); } else { I.push(['mast', x, y, z, a, h], ['arm', x, y + h, z, a, 1]); if (MOEB_V.mastfuss) I.push(['mastfuss', x, y, z, a, 1]); L.push(['kopf', x, y + h, z, a, 1]); }   // Mastfuss nur mit dem Blender-Modell
      const kx = x + Math.sin(a) * (v < 0 ? .6 : 1.0), kz = z + Math.cos(a) * (v < 0 ? .6 : 1.0); KG.push([kx, ground(kx, kz, y + 2) + .07, kz, Math.min(9, h * 1.25)]); }   // Lichtkegel wie in Beromünster: auf der Fahrbahn, nicht darunter
    else if (t === 2) { const g = v % 1000, a = g ? Math.atan2(Math.sin((g - 1) * Math.PI / 180), -Math.cos((g - 1) * Math.PI / 180)) : r && r.d < 15 ? zur(x, z, r) : h2(Math.round(x * 3), Math.round(z * 3)) * TAU;
      I.push([v >= 1000 ? 'bank0' : 'bank', x, y, z, a, 1]); (BANK.get(c.k) || BANK.set(c.k, []).get(c.k)).push({ x, y, z, a }); }   // Bänke für die Sitzenden (src/sitzende.js)                                                                                   // Bank: Blickrichtung aus direction, sonst zur Strasse
    else if (t === 3) I.push(['hydrant' + (v | 0) % 5, x, y, z, h2(Math.round(x * 3), Math.round(z * 3)) * TAU, 1]);
    else if (t === 4) I.push(['wegweiser', x, y, z, r ? Math.atan2(r.tx, r.tz) : 0, 1]);
    else if (t === 8) I.push(['abfall', x, y, z, zur(x, z, r), 1]);
    else if (t === 9) I.push(['post', x, y, z, zur(x, z, r), 1]);
    else if (t === 11) { const a = zur(x, z, r), n = Math.max(1, Math.min(6, v | 0)), ux = Math.cos(a), uz = -Math.sin(a);                         // Sammelstelle: Reihe von Containern
      for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * 1.6, px = x + ux * o, pz = z + uz * o; I.push(['container' + k % 6, px, H(px, pz), pz, a, 1]); } } }
  const tp = {}, BQ = [];                                                                                                                       // BQ: Bahnübergänge für zuege.js (Schranken und Blinklicht bewegt)
  for (const g of BUE) { const hw = g.rd.w / 2, lang = g.rd.cum[g.rd.n - 1], q = { rd: g.rd, s0: g.s0, s1: g.s1, arme: [], lampen: [] }; roadPos(g.rd, (g.s0 + g.s1) / 2, tp); q.x = tp.x; q.z = tp.z; q.r = (g.s1 - g.s0) / 2 + 3; BQ.push(q);                                                                  // Schranken an den Aussenkanten: je Zufahrt rechts (Vollschranke auch links) 3,5 m vor dem äussersten Gleis
    for (const [vor, sv] of [[1, g.s0 - 3.5], [-1, g.s1 + 3.5]]) { if (sv < 0 || sv > lang) continue; roadPos(g.rd, sv, tp); const dx = tp.tx * vor, dz = tp.tz * vor, a = Math.atan2(-dx, -dz);
      for (const seite of g.b === 3 ? [1, -1] : [1]) { const o = (hw + .6) * seite, px = tp.x - dz * o, pz = tp.z + dx * o, py = H(px, pz);
        if (g.b) { const e = ['schranke', px, py, pz, a, 1]; I.push(e); q.arme.push([e, g.b === 1 ? hw * 2 : hw, seite]); }       // Schrankenbaum zeichnet zuege.js (offen senkrecht, zu waagrecht)
        if (g.li && seite === 1) { const qx = px - dz * .5, qz = pz + dx * .5, e = ['blinklicht', qx, H(qx, qz), qz, a, 1]; I.push(e); q.lampen.push(e); } } } }
  const MS0 = []; moebTrottoir(c, MS0);                                                       // zuerst die Trottoirs (begehbar), dann die Möbel darauf
  const LS = MOEB.L.get(c.k), LM = LS ? moebLaeden(c, LS, I) : null;
  if (MOEB.TG.size) { const hb = (x, z) => { const b = moebTwBoden(x, z, 1e9); return b > -1e8 ? b + .1 - H(x, z) : 0; };           // auf einem Trottoir: um dessen Höhe anheben
    for (const e of I) { const d = hb(e[1], e[3]); if (d > 0) e[2] += d; } for (const e of L) { const d = hb(e[1], e[3]); if (d > 0) e[2] += d; }
    for (const e of HS) { const d = hb(e[0], e[2]); if (d > 0) e[1] += d; } for (const e of KG) { const d = hb(e[0], e[2]); if (d > 0) e[1] = Math.max(e[1], H(e[0], e[2]) + d + .07); } }
  ampelNeu(c.k, AK.filter(J => J.zu.length)); busHaltNeu(c.k, HB); zebraNeu(c.k, ZQ); vortrittNeu(c.k, SV);                                                                                              // Lichtsignale schalten (ampeln.js), nach dem Anheben
  zugBueNeu(c.k, BQ.filter(q => q.arme.length || q.lampen.length).map(q => Object.assign(q, { arme: q.arme.map(([e, l, sd]) => [e[1], e[2] + 1.15, e[3], e[4], l, sd]), lampen: q.lampen.map(e => [e[1], e[2], e[3], e[4]]) })));   // nach dem Anheben auf Trottoirs
  const ms = [...MS0];
  if (LM) { scene.add(LM); ms.push(LM); }
  for (const [list, mat] of [[I, moebMat], [L, umgLampMat]]) { if (!list.length) continue; let n = 0; for (const it of list) n += MOEB_V[it[0]][0].length;
    const P = new Float32Array(n), N = new Float32Array(n), C = new Float32Array(n); let o = 0;
    for (const [k, x, y, z, a, sy] of list) { const [vp, vn, vc] = MOEB_V[k], cs = Math.cos(a), sn = Math.sin(a), X = x - c.x0, Z = z - c.z0;
      for (let i = 0; i < vp.length; i += 3, o += 3) { const px = vp[i], pz = vp[i + 2], nx = vn[i], nz = vn[i + 2];
        P[o] = X + px * cs + pz * sn; P[o + 1] = y + vp[i + 1] * sy; P[o + 2] = Z - px * sn + pz * cs; N[o] = nx * cs + nz * sn; N[o + 1] = vn[i + 1]; N[o + 2] = -nx * sn + nz * cs; C[o] = vc[i]; C[o + 1] = vc[i + 1]; C[o + 2] = vc[i + 2]; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    const m = new THREE.Mesh(g, mat); m.position.set(c.x0, 0, c.z0); m.receiveShadow = true; m.castShadow = !coarse && mat === moebMat; scene.add(m); ms.push(m); }
  if (KG.length) { const P = [], UV = [], X = []; for (const [x, y, z, r] of KG) { const k = P.length / 3, X0 = x - c.x0, Z0 = z - c.z0; P.push(X0 - r, y, Z0 - r, X0 + r, y, Z0 - r, X0 + r, y, Z0 + r, X0 - r, y, Z0 + r); UV.push(0, 0, 1, 0, 1, 1, 0, 1); X.push(k, k + 2, k + 1, k, k + 3, k + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(X); g.computeVertexNormals();
    const m = new THREE.Mesh(g, umgKegelMat); m.position.set(c.x0, 0, c.z0); m.renderOrder = 2; ms.push(m); scene.add(m); }
  if (ZB.length) { const P = new Float32Array(ZB.length * 18); let o = 0;
    for (const [cx, cz, tx, tz, nx, nz] of ZB) { const V = [[-.25, -2], [.25, -2], [.25, 2], [-.25, 2]].map(([a, b]) => { const x = cx + nx * a + tx * b, z = cz + nz * a + tz * b; return [x - c.x0, H(x, z) + .21, z - c.z0]; });
      for (const i of [0, 1, 2, 0, 2, 3]) { P[o++] = V[i][0]; P[o++] = V[i][1]; P[o++] = V[i][2]; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, moebZebraMat); m.position.set(c.x0, 0, c.z0); m.receiveShadow = true; scene.add(m); ms.push(m); }
  if (HS.length) moebHaltNamen(c, HS, ms);
  const VS = MOEB.V.get(c.k); if (VS) moebVelo(c, VS, ms);
  if (BU.length) moebSchwellen(c, BU, ms);
  if (GT.length) moebGatter(c, GT, ms);
  if (HL.length) moebHaltelinien(c, HL, ms);
  const PFs = MOEB.PF.get(c.k); if (PFs) moebPfeile(c, PFs, ms);
  const OT = MOEB.O.get(c.k) || [], POST = []; for (const o of OT) if (!o.tempo) moebOrtstafel(o, ms);
  for (const o of OT) if (o.tempo) moebTempo(o, c, ms, POST, OT);
  if (POST.length) { const m = new THREE.Mesh(merge(POST), moebMat); m.position.set(c.x0, 0, c.z0); m.castShadow = !coarse; scene.add(m); ms.push(m); }
  c.ms = ms; }
// Ortstafel (Signal 4.27 Ortsbeginn auf Hauptstrassen blau, 4.29 auf Nebenstrassen weiss): rechts für den einfahrenden Verkehr, zu ihm gedreht. Schrift, Masse und Farben genähert
const moebRueckMat = new THREE.MeshLambertMaterial({ color: 0x8e9396 });
let _moebMess = null;
function moebOrtstafel(o, ms) { const g = _moebMess || (_moebMess = document.createElement('canvas').getContext('2d')), F = 'Arial, Helvetica, sans-serif';
  g.font = `bold 100px ${F}`; const w1 = g.measureText(o.n1).width / 100 * .3; g.font = `bold 100px ${F}`; const w2 = o.n2 ? g.measureText(o.n2).width / 100 * .14 : 0;   // Schrift 0,3 m bzw. 0,14 m (Kegelhöhe)
  const W = Math.max(.9, Math.min(4.5, Math.max(w1, w2) + .4)), Hb = o.n2 ? .72 : .52, ppm = coarse ? 140 : 220, cw = Math.min(1024, Math.round(W * ppm)), ch = Math.round(Hb * cw / W);
  const tex = canvasTex(cw, ch, (c, w, h) => { const k = w / W, blau = o.blau, bg = blau ? '#1060ad' : '#f4f4f1', fg = blau ? '#ffffff' : '#141414';
    c.fillStyle = blau ? '#ffffff' : '#141414'; c.beginPath(); c.roundRect(0, 0, w, h, .05 * k); c.fill();
    c.fillStyle = bg; c.beginPath(); c.roundRect(.03 * k, .03 * k, w - .06 * k, h - .06 * k, .035 * k); c.fill();
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; const sx = Math.min(1, (W - .3) / Math.max(w1, w2, .01));
    c.save(); c.translate(w / 2, (o.n2 ? .29 : Hb / 2) * k); c.scale(sx, 1); c.font = `bold ${Math.round(.3 * k)}px ${F}`; c.fillText(o.n1, 0, 0); c.restore();
    if (o.n2) { c.save(); c.translate(w / 2, .56 * k); c.scale(sx, 1); c.font = `bold ${Math.round(.14 * k)}px ${F}`; c.fillText(o.n2, 0, 0); c.restore(); } });
  let x = o.x, z = o.z, dx = Math.sin(o.h), dz = Math.cos(o.h); const s = nearRoad(x, z, 6, 30, true);
  if (s) { const vor = s.tx * dx + s.tz * dz >= 0 ? 1 : -1, ab = s.rd.w / 2 + 1.2 + W / 2; dx = s.tx * vor; dz = s.tz * vor; x = s.x - dz * ab; z = s.z + dx * ab; }   // rechts der Fahrtrichtung
  const a = Math.atan2(-dx, -dz), y0 = H(x, z), unten = 1.4, top = unten + Hb;
  const fm = new THREE.MeshLambertMaterial({ map: tex }), bm = new THREE.Mesh(new THREE.BoxGeometry(W, Hb, .04), [moebRueckMat, moebRueckMat, moebRueckMat, moebRueckMat, fm, moebRueckMat]);
  o.platz = { x, z, a, top: y0 + top };
  bm.position.set(x, y0 + unten + Hb / 2, z); bm.rotation.y = a; bm.castShadow = !coarse; bm.userData.frei = () => { tex.dispose(); fm.dispose(); }; scene.add(bm); ms.push(bm);
  const pg = new THREE.BoxGeometry(.06, 1, .06), P = [], ux = Math.cos(a), uz = -Math.sin(a), ox = Math.sin(a) * -.05, oz = Math.cos(a) * -.05;   // zwei Pfosten hinter der Tafel
  for (const sg of [-1, 1]) { const px = x + ux * sg * (W / 2 - .2) + ox, pz = z + uz * sg * (W / 2 - .2) + oz, yb = H(px, pz) - y0 - .3, l = top - yb; P.push([pg, '#9aa0a3', TM(px - x, yb + l / 2, pz - z, 1, l, 1)]); }
  const pm = new THREE.Mesh(merge(P), moebMat); pg.dispose(); pm.position.set(x, y0, z); pm.castShadow = !coarse; scene.add(pm); ms.push(pm); }
// Trottoirs an Strassen mit sidewalk-Angabe: 1,8 m breit am Rand der Spielfahrbahn, Oberfläche 12 cm über der Fahrbahn, Randstein zur Fahrbahn, Aussenkante bis
// unter das Gelände. Alle 3 m (Handy 4 m) die nächste Spielfahrbahn (ohne Brücken, nicht die Dorfstrassen von Beromünster); unterbrochen, wo die Trottoirmitte auf einer
// anderen Fahrbahn liegt (Kreuzungen, Einmündungen). Belag, Farbe und Randstein wie bei den Dorfstrassen (src/strassen.js): Asphalt mit der Belagtextur der Strassen
// (zRoadMat), oben an der Fahrbahnkante 15 cm Randstein. Farben und Masse genähert; begehbar (moebTwBoden)
const MOEB_TW_OBEN = { r: DORF_TROTT[0], g: DORF_TROTT[1], b: DORF_TROTT[2] }, MOEB_TW_RAND = { r: DORF_STEIN[0], g: DORF_STEIN[1], b: DORF_STEIN[2] }, MOEB_TW_KANTE = .15;
// Richtungspfeile je Fahrspur (turn:lanes) 15 m vor dem Wegende: weiss, 5 m lang, als Geometrie (Schaft, Spitze; links/rechts als Abzweig, leicht links/rechts schräg).
// Spurbreite aus der Spielfahrbahn: Einbahn über die ganze Breite, sonst rechte Hälfte. Form und Masse genähert
function moebPfeile(c, PFs, ms) { const P = [];
  const tri = (A, B, C) => { const up = ((B[0] - A[0]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[0] - A[0])) < 0; for (const p of up ? [A, B, C] : [A, C, B]) P.push(p[0] - c.x0, p[1], p[2] - c.z0); };
  for (const e of PFs) { const s = nearRoad(e.x, e.z, 4, 6, true); if (!s || s.d > 3 || s.rd.dorf) continue;
    const hx = Math.sin(e.h), hz = Math.cos(e.h), sg = s.tx * hx + s.tz * hz >= 0 ? 1 : -1, dx = s.tx * sg, dz = s.tz * sg, rx = -dz, rz = dx, w = s.rd.w, n = e.L.length;
    const lw = e.half ? (w / 2 - .4) / n : (w - .8) / n; if (lw < 2.2) continue;                                                          // zu schmal für die angegebenen Spuren
    e.L.forEach((code, i) => { if (!code) return; const q = e.half ? (i + .5) * lw : -w / 2 + .4 + (i + .5) * lw, bx = s.x + rx * q, bz = s.z + rz * q;
      const pt = (u, v) => { const x = bx + rx * u + dx * v, z = bz + rz * u + dz * v; return [x, H(x, z) + .218, z]; }, Q = (a, b, cc, d) => { tri(a, b, cc); tri(a, cc, d); };
      Q(pt(-.08, -2.5), pt(.08, -2.5), pt(.08, code & 2 ? 1.6 : .7), pt(-.08, code & 2 ? 1.6 : .7));                                    // Schaft
      if (code & 2) tri(pt(-.35, 1.6), pt(.35, 1.6), pt(0, 2.5));                                                                         // geradeaus
      for (const [bit, sgn] of [[1, -1], [4, 1]]) if (code & bit) { Q(pt(0, .45), pt(0, .75), pt(sgn * .55, .75), pt(sgn * .55, .45)); tri(pt(sgn * .55, .15), pt(sgn * .55, 1.05), pt(sgn * .95, .6)); }   // links, rechts
      for (const [bit, sgn] of [[8, -1], [16, 1]]) if (code & bit) { const a = sgn * .45, b = 1.7; Q(pt(-.08, .4), pt(.08, .4), pt(a + .08, b), pt(a - .08, b)); tri(pt(a - .3, b - .15), pt(a + .3, b + .15), pt(a + sgn * .2, b + .8)); } }); }   // leicht links, leicht rechts
  if (!P.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, moebWeissMat); m.position.set(c.x0, 0, c.z0); m.receiveShadow = true; scene.add(m); ms.push(m); }
// Trottoirs begehbar (bodenHook wie Bahnsteige und Stege): Vierecke im 20-m-Raster, Oberfläche 0,29 m über dem Gelände
const MOEB_TG = (gx, gz) => gx + ',' + gz;
function moebTgEintragen(c, Q, h) { let xa = 1e9, xb = -1e9, za = 1e9, zb = -1e9; for (let i = 0; i < 8; i += 2) { xa = Math.min(xa, Q[i]); xb = Math.max(xb, Q[i]); za = Math.min(za, Q[i + 1]); zb = Math.max(zb, Q[i + 1]); }
  const e = { k: c.k, Q, h }; if (!c.tg) c.tg = new Set();
  for (let gx = Math.floor(xa / 20); gx <= Math.floor(xb / 20); gx++) for (let gz = Math.floor(za / 20); gz <= Math.floor(zb / 20); gz++) { const k = MOEB_TG(gx, gz); let a = MOEB.TG.get(k); if (!a) MOEB.TG.set(k, a = []); a.push(e); c.tg.add(k); } }
function moebTgFrei(c) { if (!c.tg) return; for (const k of c.tg) { const a = MOEB.TG.get(k); if (!a) continue; const b = a.filter(e => e.k !== c.k); if (b.length) MOEB.TG.set(k, b); else MOEB.TG.delete(k); } c.tg = null; }
function moebImViereck(Q, x, z) { let sg = 0; for (let i = 0; i < 8; i += 2) { const ax = Q[i], az = Q[i + 1], bx = Q[(i + 2) % 8], bz = Q[(i + 3) % 8], cr = (bx - ax) * (z - az) - (bz - az) * (x - ax); if (cr === 0) continue; const s = cr > 0 ? 1 : -1; if (sg && s !== sg) return false; sg = s; } return true; }
function moebTwBoden(x, z, y) { const a = MOEB.TG.get(MOEB_TG(Math.floor(x / 20), Math.floor(z / 20))); if (!a) return -1e9;
  for (const e of a) if (moebImViereck(e.Q, x, z)) { const t = H(x, z) + (e.h || .29); return y >= t - 2.6 ? t - .1 : -1e9; }
  return -1e9; }
{ const alt = bodenHook; bodenHook = (x, z, y) => { const a = alt ? alt(x, z, y) : -1e9, b = moebTwBoden(x, z, y); return b > a ? b : a; }; }
/* Trottoirs: Die Stücke der Karte (auch der Nachbarfelder) werden je Strasse und Seite zu durchgehenden Abschnitten verbunden und wie die Fahrbahn in Kurven dichter unterteilt.
   Aussen läuft der Boden auf 0,9 m sanft auf die Höhe des Trottoirs hinauf (Farbe des Bodens aus dem Luftbild), an Kreuzungen und Enden ist der Randstein abgesenkt. Genähert. */
function moebTwLage(t) { if (t.lage !== undefined && t.lv === roadSets.size) return t.lage; t.lv = roadSets.size; const [ax, az, bx, bz] = t, r = nearRoad((ax + bx) / 2, (az + bz) / 2, 6, 6, true); if (!r || r.d > 4 || r.rd.dorf) return t.lage = null;   // Fahrbahn des Stücks (Mitte)
  const L = Math.hypot(bx - ax, bz - az), sg = r.tx * (bx - ax) + r.tz * (bz - az) >= 0 ? 1 : -1; const s = (x, z) => { let b = null, bd = 9; const P = r.rd.pts; for (let i = 0; i < r.rd.n - 1; i++) { const dx = P[i * 2 + 2] - P[i * 2], dz = P[i * 2 + 3] - P[i * 2 + 1], l2 = dx * dx + dz * dz || 1, u = clamp(((x - P[i * 2]) * dx + (z - P[i * 2 + 1]) * dz) / l2, 0, 1), d = Math.hypot(x - P[i * 2] - dx * u, z - P[i * 2 + 1] - dz * u); if (d < bd) { bd = d; b = r.rd.cum[i] + u * Math.sqrt(l2); } } return b ?? clamp(r.s + (x - r.x) * r.tx + (z - r.z) * r.tz, 0, r.rd.len); };
  const s0 = s(ax, az), s1 = s(bx, bz); if (L < .5 || Math.abs(s1 - s0) < .3) return t.lage = null; return t.lage = { rd: r.rd, a: Math.min(s0, s1), b: Math.max(s0, s1), bits: sg > 0 ? t[4] : (t[4] & 1) << 1 | (t[4] & 2) >> 1 }; }
const moebTwRandMat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
function moebTrottoir(c, ms) { const P = [], C = [], UV = [], BP = [], BC = [], BR = 1.8, HB = .12, BO = 1.1, RD = new Map();
  const quad = (A, B, Cc, D, col, nx, ny, nz, cb) => { const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = Cc[0] - A[0], vy = Cc[1] - A[1], vz = Cc[2] - A[2];
    const ok = (uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz > 0, F = new Map([[A, col], [B, cb || col], [Cc, cb || col], [D, col]]);
    for (const p of ok ? [A, B, Cc, A, Cc, D] : [A, Cc, B, A, D, Cc]) { const q = F.get(p); P.push(p[0] - c.x0, p[1], p[2] - c.z0); C.push(q.r, q.g, q.b); UV.push(p[0] / 4, (p[2] + p[1]) / 4); } };
  const cx = Math.floor((c.x0 + 1) / MOEB_F), cz = Math.floor((c.z0 + 1) / MOEB_F); for (let a = cx - 1; a <= cx + 1; a++) for (let b = cz - 1; b <= cz + 1; b++) for (const t of MOEB.TW.get(MOEB_FK(a, b)) || []) { const l = moebTwLage(t); if (!l) continue; let q = RD.get(l.rd); if (!q) RD.set(l.rd, q = [[], []]); for (const k of [0, 1]) if (l.bits & (1 << k)) q[k].push([l.a, l.b]); }
  const boden = (x, z) => { const f = wiFarbe(x, z, null); if (!f) return MOEB_TW_OBEN; const q = wiBoden(f[0], f[1], f[2], wiDichte(x, z), f[4]), k = .8; return { r: q[0] * k, g: q[1] * k, b: q[2] * k }; }, t = {};
  const ort = (ix, iz, nx, nz, br, bo, rd, rd2) => { const mx = ix + nx * br / 2, mz = iz + nz * br / 2, o = nearRoad(mx, mz, 6, 8, true); if (o && o.rd !== rd && o.rd !== rd2 && o.d < o.rd.w / 2 + .2) return null;   // auf einer anderen Fahrbahn: Lücke
    if (trogDa(ix, iz)) { const f = trogWeit(ix, iz, ix + nx * br, iz + nz * br, H(ix, iz)); if (f < .55) return null; if (f < 1) { br *= f; bo = .02; } }      // an einer Rampenmauer: bis zur Mauer (src/trog.js)
    const ox = ix + nx * br, oz = iz + nz * br, kx = ix + nx * MOEB_TW_KANTE, kz = iz + nz * MOEB_TW_KANTE, bx = ox + nx * bo, bz = oz + nz * bo; return { ix, iz, ox, oz, kx, kz, bx, bz, nx, nz, mx, mz, hb: bahnBesetzt(mx, mz, 2.6) ? .015 : HB, ...(hi => trogDa(ix, iz) ? { hi, ho: trogGleich(H(ox, oz), hi), hk: trogGleich(H(kx, kz), hi), hd: trogGleich(H(bx, bz), hi) } : { hi, ho: H(ox, oz), hk: H(kx, kz), hd: H(bx, bz) })(H(ix, iz)) }; }, EK = new Map();
  const stueck = (a, e, links) => { const ux = (a.mx + e.mx) / 2, uz = (a.mz + e.mz) / 2; if (Math.floor(ux / MOEB_F) !== cx || Math.floor(uz / MOEB_F) !== cz) return; const ya = a.hi + .17 + a.hb, ye = e.hi + .17 + e.hb, yo = a.ho + .17 + a.hb, yp = e.ho + .17 + e.hb, yk = a.hk + .17 + a.hb, yl = e.hk + .17 + e.hb;
    quad([a.ix, ya, a.iz], [e.ix, ye, e.iz], [e.kx, yl, e.kz], [a.kx, yk, a.kz], MOEB_TW_RAND, 0, 1, 0);                                                      // Randstein oben (15 cm)
    quad([a.kx, yk, a.kz], [e.kx, yl, e.kz], [e.ox, yp, e.oz], [a.ox, yo, a.oz], MOEB_TW_OBEN, 0, 1, 0);                                                      // Oberfläche (Asphalt)
    moebTgEintragen(c, [a.ix, a.iz, e.ix, e.iz, e.ox, e.oz, a.ox, a.oz], .17 + (a.hb + e.hb) / 2);
    quad([a.ix, a.hi + .16, a.iz], [e.ix, e.hi + .16, e.iz], [e.ix, ye, e.iz], [a.ix, ya, a.iz], MOEB_TW_RAND, -a.nx, 0, -a.nz);                            // Randstein zur Fahrbahn
    a.f = a.f || boden(a.bx, a.bz); e.f = e.f || boden(e.bx, e.bz); for (const [p, y, f, al] of links ? [[a, 0, a.f, 1], [e, 0, e.f, 1], [e, 1, e.f, 0], [a, 0, a.f, 1], [e, 1, e.f, 0], [a, 1, a.f, 0]] : [[a, 0, a.f, 1], [e, 1, e.f, 0], [e, 0, e.f, 1], [a, 0, a.f, 1], [a, 1, a.f, 0], [e, 1, e.f, 0]]) { BP.push((y ? p.bx : p.ox) - c.x0, y ? p.hd + .03 : p.ho + .16 + p.hb, (y ? p.bz : p.oz) - c.z0); BC.push(f.r, f.g, f.b, al); } };   // Boden aussen: läuft durchsichtig in das Gelände aus
  for (const [rd, SE] of RD) { const w2 = rd.w / 2, weiter = [rd.k0, rd.k1].map(k => { const l = rd.set.nodes.get(k), F = l ? l.filter(o => o.rd.cls <= 5) : []; return F.length === 2; }), alle = bogenStellen(rd, rd.sp ? rd.spN : Math.max(1, Math.ceil(rd.len / (coarse ? 4 : 3))));
    for (const k of [0, 1]) { if (!SE[k].length) continue; const sd = k ? -1 : 1, V = SE[k].sort((a, b) => a[0] - b[0]), M = []; for (const v of V) { const m = M[M.length - 1]; if (m && v[0] - m[1] < 3) m[1] = Math.max(m[1], v[1]); else M.push([v[0], v[1]]); }
      for (const m of M) { let k0 = rd.ek && rd.ek[0][k], k1 = rd.ek && rd.ek[1][k]; if (k0 && m[1] < k0.s + .3 || k1 && m[0] > rd.len - k1.s - .3) continue;      // liegt ganz in der Ecke
        if (k0 && m[0] < k0.s + 2.5) m[0] = k0.s; else { k0 = null; if (m[0] < 2.5) m[0] = 0; } if (k1 && m[1] > rd.len - k1.s - 2.5) m[1] = rd.len - k1.s; else { k1 = null; if (m[1] > rd.len - 2.5) m[1] = rd.len; }
        for (const q of [k0, k1]) if (q && q.e) EK.set(q.e, (EK.get(q.e) || 0) | (q.e.A.rd === rd && q.e.A.end === (q === k1 ? 1 : 0) ? 1 : 2)); if (m[1] - m[0] < .3) continue; const Q = [m[0]]; for (const s of alle) { while (s - Q[Q.length - 1] > 4.2) Q.push(Math.min(s, Q[Q.length - 1] + 3)); if (s > Q[Q.length - 1] + .4 && s < m[1] - .4) Q.push(s); if (s >= m[1]) break; } while (m[1] - Q[Q.length - 1] > 4.2) Q.push(Q[Q.length - 1] + 3); Q.push(m[1]);
        const E = Q.map(s => { if (rd.bogig && s > .8 && s < rd.len - .8) bogenPos(rd, s, t); else roadPos(rd, clamp(s, .01, rd.len - .01), t); const nx = -t.tz * sd, nz = t.tx * sd, mx = t.x + nx * (w2 + BR / 2), mz = t.z + nz * (w2 + BR / 2); if (Math.abs(mx - c.x0 - MOEB_F / 2) > MOEB_F / 2 + 12 || Math.abs(mz - c.z0 - MOEB_F / 2) > MOEB_F / 2 + 12) return 0;   // weit ausserhalb des Felds: zeichnet das Nachbarfeld
          return ort(t.x + nx * w2, t.z + nz * w2, nx, nz, BR, BO, rd); });
        for (let q = 0; q < E.length; q++) { const e = E[q]; if (!e) continue; if (E[q - 1] === null || E[q + 1] === null || q === 0 && !k0 && !(m[0] === 0 && weiter[0]) || q === E.length - 1 && !k1 && !(m[1] === rd.len && weiter[1])) e.hb = .015; }   // Ende oder Querung: abgesenkt
        for (let q = 0; q + 1 < E.length; q++) if (E[q] && E[q + 1]) stueck(E[q], E[q + 1], k === 1); } } }
  for (const [e, q] of EK) { const N = clamp(Math.ceil(Math.abs(e.da) * e.r / (coarse ? 2 : 1.1)), 2, 8), br = Math.min(BR, e.r - .2), bo = Math.min(BO, e.r - br - .05), L = [];      // Trottoir um die Ecke (src/ecken.js)
    for (let i = 0; i <= N; i++) { const [x, z, nx, nz] = ekBogen(e, i / N, e.r), p = ort(x, z, nx, nz, br, bo, e.A.rd, e.B.rd); if (p && (i === 0 && !(q & 1) || i === N && !(q & 2))) p.hb = .015; L.push(p); }
    for (let i = 0; i <= N; i++) if (L[i] && (L[i - 1] === null || L[i + 1] === null)) L[i].hb = .015; for (let i = 0; i < N; i++) if (L[i] && L[i + 1]) stueck(L[i], L[i + 1], e.da > 0); }
  if (!P.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, zRoadMat[0]); m.position.set(c.x0, 0, c.z0); m.receiveShadow = true; scene.add(m); ms.push(m);
  if (!BP.length) return; const b = new THREE.BufferGeometry(), N = new Float32Array(BP.length); for (let i = 1; i < N.length; i += 3) N[i] = 1; b.setAttribute('position', new THREE.Float32BufferAttribute(BP, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(BC, 4)); b.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  const q = new THREE.Mesh(b, moebTwRandMat); q.position.set(c.x0, 0, c.z0); q.receiveShadow = true; scene.add(q); ms.push(q); }
// Markierungen zu den Signalen «Stop» (durchgezogene Haltelinie 0,5 m, davor «STOP» auf der Fahrbahn) und «Kein Vortritt» (Wartelinie aus 0,5-m-Strichen, 0,3 m breit)
// am Signalknoten quer über den eigenen Fahrstreifen (Einbahn: ganze Breite). Masse genähert
const moebWeissMat = new THREE.MeshLambertMaterial({ color: 0xf0f0ec, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
let _moebStopMat = null;
function moebHaltelinien(c, HL, ms) { const P = [], Q = [], QU = [];
  const quad = (V, U) => { const up = ((V[1][0] - V[0][0]) * (V[2][2] - V[0][2]) - (V[1][2] - V[0][2]) * (V[2][0] - V[0][0])) < 0, I = up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    for (const i of I) { (U ? Q : P).push(V[i][0] - c.x0, V[i][1], V[i][2] - c.z0); if (U) QU.push(U[i][0], U[i][1]); } };
  for (const [t, sx, sz, dx, dz, w, ein] of HL) { const rx = -dz, rz = dx, q0 = ein ? -w / 2 + .2 : .1, q1 = w / 2 - .2, pt = (l, q, y = .215) => { const x = sx + dx * l + rx * q, z = sz + dz * l + rz * q; return [x, H(x, z) + y, z]; };
    if (t === 7) { quad([pt(-.5, q0), pt(-.5, q1), pt(0, q1), pt(0, q0)]);
      const qm = (q0 + q1) / 2, bw = Math.min(2.2, q1 - q0 - .3) / 2; if (bw > .5) quad([pt(-5.5, qm - bw, .217), pt(-5.5, qm + bw, .217), pt(-2.5, qm + bw, .217), pt(-2.5, qm - bw, .217)], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
    else for (let q = q0; q + .5 <= q1 + .01; q += 1) quad([pt(-.3, q), pt(-.3, q + .5), pt(0, q + .5), pt(0, q)]); }
  if (P.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, moebWeissMat); m.position.set(c.x0, 0, c.z0); m.receiveShadow = true; scene.add(m); ms.push(m); }
  if (Q.length) { if (!_moebStopMat) _moebStopMat = new THREE.MeshLambertMaterial({ alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, map: canvasTex(128, 256, (g, W, Hh) => {   // «STOP», längs gestreckt, zum Fahrer lesbar
      g.fillStyle = '#f0f0ec'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(W / 2, Hh / 2); g.scale(1, 4.2); g.font = 'bold 48px Arial, Helvetica, sans-serif'; g.fillText('STOP', 0, 0); g.restore(); }) });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(QU, 2)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, _moebStopMat); m.position.set(c.x0, 0, c.z0); m.receiveShadow = true; scene.add(m); ms.push(m); } }
// Viehroste (Stahlstäbe quer über den Weg über einer dunklen Grube, 2,4 m lang, Betonränder) und Schlagbäume (weisser Pfosten rechts am Wegrand, rot-weisser Baum
// offen, 80° hochgestellt; ob er in Wirklichkeit offen ist, sagt OSM nicht). Masse und Farben genähert, keine Kollision
function moebGatter(c, GT, ms) { const T = [];
  for (const [t, x, z, tx, tz, w] of GT) { const a = Math.atan2(tx, tz), y = H(x, z) + .17, X = x - c.x0, Z = z - c.z0;
    if (t === 32) { T.push([new THREE.BoxGeometry(w, .02, 2.4), '#1c1c1c', TM(X, y - .03, Z, 1, 1, 1, 0, a, 0)]);
      for (let k = 0; k < 11; k++) { const o = -1.1 + k * .22; T.push([new THREE.BoxGeometry(w, .04, .05), '#5d6166', TM(X + tx * o, y + .02, Z + tz * o, 1, 1, 1, 0, a, 0)]); }
      for (const o of [-1.27, 1.27]) T.push([new THREE.BoxGeometry(w, .05, .15), '#9a9890', TM(X + tx * o, y + .005, Z + tz * o, 1, 1, 1, 0, a, 0)]); continue; }
    const rx = -tz, rz = tx, px = X + rx * (w / 2 + .4), pz = Z + rz * (w / 2 + .4), yb = H(px + c.x0, pz + c.z0), L = w + .3, n = Math.max(2, Math.round(L / .5)), f = 10 * Math.PI / 180;
    T.push([new THREE.BoxGeometry(.16, 1.0, .16), '#e6e6e0', TM(px, yb + .5, pz, 1, 1, 1, 0, a, 0)], [new THREE.BoxGeometry(.24, .22, .3), '#d8d8d2', TM(px, yb + 1.0, pz, 1, 1, 1, 0, a, 0)]);
    for (let k = 0; k < n; k++) { const d = L / n * (k + .5), bx = px - rx * Math.sin(f) * d, bz = pz - rz * Math.sin(f) * d, by = yb + 1.05 + Math.cos(f) * d;
      T.push([new THREE.BoxGeometry(.07, L / n, .07), k % 2 ? '#f2f2ee' : '#c8201e', TM(bx, by, bz, 1, 1, 1, 0, a, -f)]); } }
  const g = merge(T); for (const [q] of T) q.dispose(); const m = new THREE.Mesh(g, moebMat); m.position.set(c.x0, 0, c.z0); m.castShadow = !coarse; m.receiveShadow = true; scene.add(m); ms.push(m); }
// Plateaus (table: 1,5 m Rampe, 4 m eben, 8 cm), Schwellen (hump 3,7 m, 7 cm; bump 0,9 m, 6 cm) und Kissen (cushion: zwei Polster 1,8 × 3 m, 7 cm) über die Fahrbahn; Profil und Farbe genähert, keine Kollision
const moebSchwelleMat = new THREE.MeshLambertMaterial({ color: 0x4b4e52, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
function moebSchwellen(c, BU, ms) { const P = [];
  const quad = V => { const up = ((V[1][0] - V[0][0]) * (V[2][2] - V[0][2]) - (V[1][2] - V[0][2]) * (V[2][0] - V[0][0])) < 0; for (const i of up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) P.push(V[i][0] - c.x0, V[i][1], V[i][2] - c.z0); };
  for (const [x, z, tx, tz, w, t] of BU) { const nx = -tz, nz = tx;
    const prof = t === 28 ? [[-3.5, 0], [-2, .08], [2, .08], [3.5, 0]] : t === 29 ? [[-1.85, 0], [-1.2, .045], [-.55, .066], [0, .07], [.55, .066], [1.2, .045], [1.85, 0]] : t === 30 ? [[-.45, 0], [-.2, .055], [.2, .055], [.45, 0]] : [[-1.5, 0], [-1.1, .07], [1.1, .07], [1.5, 0]];
    const quer = t === 31 ? [[-w / 4 - .9, -w / 4 + .9], [w / 4 - .9, w / 4 + .9]] : [[-w / 2 + .25, w / 2 - .25]];
    for (const [q0, q1] of quer) for (let i = 0; i + 1 < prof.length; i++) { const [l0, h0] = prof[i], [l1, h1] = prof[i + 1];
      const pt = (l, q, h) => { const px = x + tx * l + nx * q, pz = z + tz * l + nz * q; return [px, H(px, pz) + .17 + h, pz]; };
      quad([pt(l0, q0, h0), pt(l1, q0, h1), pt(l1, q1, h1), pt(l0, q1, h0)]); } }
  if (!P.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, moebSchwelleMat); m.position.set(c.x0, 0, c.z0); m.receiveShadow = true; scene.add(m); ms.push(m); }
// Velostreifen: gelbe Linie (12 cm) im Abstand der Streifenbreite (höchstens 1,5 m, sonst 20 % der Fahrbahn) vom Fahrbahnrand, unterbrochen 1,5/1,5 m oder durchgezogen;
// alle 50 m ein gelbes Velosymbol in Streifenmitte, zum Velo-Verkehr lesbar. Busspuren (art + 8): 3,1 m breit, durchgezogene gelbe Linie, alle 50 m «BUS» (15 m vor einem allfälligen Velosymbol). Lage an der nächsten Spielfahrbahn (ohne Brücken). Masse genähert
const moebVeloMat = new THREE.MeshLambertMaterial({ color: 0xf2c200, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
let _moebPiktoMat = null, _moebBusMat = null;
function moebVelo(c, VS, ms) { const P = [], Q = [], QU = [];
  const lage = (x, z, dx, dz, sd, ab, bus) => { const r = nearRoad(x, z, 6, 6, true); if (!r || r.d > 4) return null;   // Busspur 3,1 m (höchstens halbe Fahrbahn - 0,3 m)
    if (r.rd.zebra && r.rd.zebra.some(z => Math.abs(z.s - r.s) < 2.3)) return null;                                    // unterbrochen an Fussgängerstreifen, wie die Dorfstrassen-Markierung (src/strassen.js)
    let tx = r.tx, tz = r.tz; if (tx * dx + tz * dz < 0) { tx = -tx; tz = -tz; } const lane = bus ? Math.min(3.1, r.rd.w / 2 - .3) : Math.min(1.5, r.rd.w * .2), o = (r.rd.w / 2 - lane * ab) * sd;
    if (bus && ab === 1 && r.rd.w / 2 - lane < .4) return null;                                                     // zu schmal für eine Trennlinie: nur der Schriftzug
    return [r.x - tz * o, r.z + tx * o, tx, tz]; };
  const BQ = [], BQU = [], quad = (V, U, bus) => { const up = ((V[1][0] - V[0][0]) * (V[2][2] - V[0][2]) - (V[1][2] - V[0][2]) * (V[2][0] - V[0][0])) < 0, I = up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    const PP = U ? (bus ? BQ : Q) : P, UU = bus ? BQU : QU; for (const i of I) { PP.push(V[i][0] - c.x0, V[i][1], V[i][2] - c.z0); if (U) UU.push(U[i][0], U[i][1]); } };
  const ecke = (p, w) => { const nx = -p[3] * w, nz = p[2] * w; return [[p[0] - nx, H(p[0] - nx, p[1] - nz) + .215, p[1] - nz], [p[0] + nx, H(p[0] + nx, p[1] + nz) + .215, p[1] + nz]]; };
  for (const [ax, az, bx, bz, s0, art, sd] of VS) { const L = Math.hypot(bx - ax, bz - az); if (L < .1) continue; const dx = (bx - ax) / L, dz = (bz - az) / L, voll = (art & 3) === 2, bus = !!(art & 8);
    const at = s => { const f = (s - s0) / L; return lage(ax + (bx - ax) * f, az + (bz - az) * f, dx, dz, sd, 1, bus); };
    const k0 = Math.floor(s0 / 3), k1 = Math.floor((s0 + L) / 3);
    for (let k = k0; k <= k1; k++) { const sa = Math.max(s0, k * 3), sb = Math.min(s0 + L, k * 3 + (voll ? 3 : 1.5)); if (sb - sa < .05) continue;
      const pa = at(sa), pb = at(sb); if (!pa || !pb) continue; const A = ecke(pa, .06), B = ecke(pb, .06); quad([A[0], B[0], B[1], A[1]]); }
    const s1 = bus ? 10 : 25; for (let m = Math.ceil((s0 - s1) / 50); s1 + m * 50 < s0 + L; m++) { const sm = s1 + m * 50, f = (sm - s0) / L, gegen = sd < 0 && !(art & 4);   // BUS 15 m vor dem Velosymbol   // Gegenrichtung auf dem linken Streifen einer Zweirichtungsstrasse
      const p = lage(ax + (bx - ax) * f, az + (bz - az) * f, dx, dz, sd, .5, bus); if (!p) continue; const tx = gegen ? -p[2] : p[2], tz = gegen ? -p[3] : p[3], rx = -tz, rz = tx;
      const pt = (l, w) => { const x = p[0] + tx * l + rx * w, z = p[1] + tz * l + rz * w; return [x, H(x, z) + .217, z]; }, hl = bus ? 2.0 : .85, hw = bus ? .8 : .45;   // BUS 1,6 × 4 m
      quad([pt(-hl, -hw), pt(-hl, hw), pt(hl, hw), pt(hl, -hw)], [[0, 0], [1, 0], [1, 1], [0, 1]], bus); } }
  if (P.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, moebVeloMat); m.position.set(c.x0, 0, c.z0); m.receiveShadow = true; scene.add(m); ms.push(m); }
  if (Q.length) { if (!_moebPiktoMat) _moebPiktoMat = new THREE.MeshLambertMaterial({ alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, map: canvasTex(128, 128, (g) => {   // Velo von der Seite, zum Fahrer hin aufrecht (gestreckt)
      g.strokeStyle = '#f2c200'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round'; for (const x of [34, 94]) { g.beginPath(); g.arc(x, 90, 24, 0, TAU); g.stroke(); }
      g.beginPath(); g.moveTo(34, 90); g.lineTo(56, 50); g.lineTo(62, 90); g.lineTo(34, 90); g.moveTo(56, 50); g.lineTo(88, 50); g.lineTo(62, 90); g.moveTo(88, 50); g.lineTo(94, 90); g.moveTo(88, 50); g.lineTo(84, 36); g.lineTo(96, 34); g.moveTo(48, 40); g.lineTo(62, 40); g.moveTo(54, 40); g.lineTo(56, 50); g.stroke(); }) });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(QU, 2)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, _moebPiktoMat); m.position.set(c.x0, 0, c.z0); m.receiveShadow = true; scene.add(m); ms.push(m); }
  if (BQ.length) { if (!_moebBusMat) _moebBusMat = new THREE.MeshLambertMaterial({ alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, map: canvasTex(128, 256, (g, W, Hh) => {   // gelbes «BUS», längs gestreckt
      g.fillStyle = '#f2c200'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(W / 2, Hh / 2); g.scale(1, 4.5); g.font = 'bold 56px Arial, Helvetica, sans-serif'; g.fillText('BUS', 0, 0); g.restore(); }) });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(BQ, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(BQU, 2)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, _moebBusMat); m.position.set(c.x0, 0, c.z0); m.receiveShadow = true; scene.add(m); ms.push(m); } }
// Ladenschilder: Name weiss auf dunkler Tafel (0,5 m hoch, Mitte 3 m über dem Boden) an der nächsten Aussenwand eines geschlossenen Hauses bis 15 m: zuerst die Wand an der Strasse der Adresse (addr:street), dann Wände mit Strasse davor;
// je Wandkante ohne Überlappung, sonst die nächste Wand. Apotheken mit grünem Kreuz quer zur Wand. Farben, Masse und Schrift genähert. Höchstens 48 Schilder je 200-m-Feld (Handy 24)
let _moebLM = null;
function moebLaeden(c, LS, I) { const g = _moebLM || (_moebLM = document.createElement('canvas').getContext('2d')), F = 'Arial, Helvetica, sans-serif', RW = 512, RH = 64, PV = RH / .5;
  const S = [], belegt = [];
  for (const o of LS) { if (S.length >= (coarse ? 24 : 48)) break; const R = regions.get(RK(Math.floor(o.x / REG), Math.floor(o.z / REG))); if (!R || !R.b3) continue;
    g.font = `bold 40px ${F}`; const tm = g.measureText(o.n).width / 40 * .3, K = [];
    for (const [e, fx, fz, ux, uz, p, k, L] of objWaende(R, o.x, o.z, 15)) { if (L < 1.4) continue; if (K.length && K[0].sc <= e - (o.str ? 10 : 0)) break;   // nach Abstand; die Strasse der Adresse vor allen anderen
      let nx = -uz, nz = ux; if (objImInnern(R, fx + nx * .4, fz + nz * .4)) { nx = -nx; nz = -nz; if (objImInnern(R, fx + nx * .4, fz + nz * .4)) continue; }   // Aussenseite: nicht innerhalb der Wände eines Hauses (Vordach und Lauben zählen nicht)
      const r = nearRoad(fx + nx * 5, fz + nz * 5, 6, 8, true); K.push({ sc: e + (r ? (o.str && r.rd.name === o.str ? -10 : 0) : 6), fx, fz, ux, uz, nx, nz, L, p, k }); K.sort((a, b) => a.sc - b.sc); }
    for (const w of K) { const Wd = Math.max(.8, Math.min(5, tm + .3, w.L - .2));
      if (belegt.some(q => q.p === w.p && q.k === w.k && Math.abs((w.fx - q.x) * w.ux + (w.fz - q.z) * w.uz) < (Wd + q.w) / 2 + .2)) continue;
      belegt.push({ p: w.p, k: w.k, x: w.fx, z: w.fz, w: Wd }); const y = H(w.fx, w.fz) + 3;
      S.push({ x: w.fx + w.nx * .05, z: w.fz + w.nz * .05, y, rx: w.nz, rz: -w.nx, nx: w.nx, nz: w.nz, W: Wd, n: o.n, tm });   // rechts für den Betrachter vor der Wand
      if (o.art === 3) { const sx = w.fx + w.nz * (Wd / 2 + .45), sz = w.fz - w.nx * (Wd / 2 + .45); I.push(['apokreuz', sx, y + .5, sz, Math.atan2(w.nx, w.nz), 1]); }
      break; } }
  if (!S.length) return null; const n = S.length;
  const tex = canvasTex(RW, RH * n, (cx) => { cx.fillStyle = '#2b2f34'; cx.fillRect(0, 0, RW, RH * n); cx.fillStyle = '#f4f4f0'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    S.forEach((e, i) => { const sx = (RW / e.W) / PV * Math.min(1, (e.W - .2) / e.tm); cx.save(); cx.translate(RW / 2, RH * i + RH / 2 + 2); cx.scale(sx, 1); cx.font = `bold ${Math.round(.3 * PV)}px ${F}`; cx.fillText(e.n, 0, 0); cx.restore(); }); });
  const P = [], UV = [], N = [];
  S.forEach((e, i) => { const v0 = 1 - (i + 1) / n + .5 / (RH * n), v1 = 1 - i / n - .5 / (RH * n), w = e.W / 2, q = (s, yy) => [e.x + e.rx * s - c.x0, yy, e.z + e.rz * s - c.z0];
    const V = [q(-w, e.y - .25), q(w, e.y - .25), q(w, e.y + .25), q(-w, e.y + .25)], T = [[0, v0], [1, v0], [1, v1], [0, v1]];
    for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...V[k]); UV.push(...T[k]); N.push(e.nx, 0, e.nz); } });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  const mat = new THREE.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: nightMats.length ? nightMats[0].emissiveIntensity : 0 }), m = new THREE.Mesh(geo, mat);   // nachts beleuchtet (genähert)
  nightMats.push(mat); m.position.set(c.x0, 0, c.z0); m.userData.frei = () => { const i = nightMats.indexOf(mat); if (i >= 0) nightMats.splice(i, 1); tex.dispose(); mat.dispose(); }; return m; }
// Namensschilder der Haltestellen: schwarze Schrift auf dem weissen Schild unter der Haltestellentafel (2,0 m), beidseitig; je Feld ein Bild mit einer Zeile je Name (auch für die Haltestellen im Gebiet Beromünster, src/umgebung.js)
let _moebHM = null;
function moebHaltNamen(c, HS, ms) { const g = _moebHM || (_moebHM = document.createElement('canvas').getContext('2d')), F = 'Arial, Helvetica, sans-serif', RW = 512, RH = 48, PV = RH / .2;   // Zeile 512 × 48 Pixel = Schild W × 0,2 m
  const L = HS.map(([x, y, z, a, n]) => { g.font = `bold 40px ${F}`; const tm = g.measureText(n).width / 40 * .12; return { x, y, z, a, n, tm, W: Math.max(.5, Math.min(1.3, tm + .1)) }; });   // Schrift 0,12 m
  const tex = canvasTex(RW, RH * L.length, (cx) => { cx.fillStyle = '#f2f2ee'; cx.fillRect(0, 0, RW, RH * L.length); cx.fillStyle = '#141414'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    L.forEach((e, i) => { const ph = RW / e.W, sx = ph / PV * Math.min(1, (e.W - .08) / e.tm); cx.save(); cx.translate(RW / 2, RH * i + RH / 2 + 1); cx.scale(sx, 1); cx.font = `bold ${Math.round(.12 * PV)}px ${F}`; cx.fillText(e.n, 0, 0); cx.restore(); }); });
  const P = [], UV = [], N = [], n = L.length;
  L.forEach((e, i) => { const ux = Math.cos(e.a), uz = -Math.sin(e.a), fx = Math.sin(e.a), fz = Math.cos(e.a), v0 = 1 - (i + 1) / n, v1 = 1 - i / n, w = e.W / 2, y0 = e.y + 1.9, y1 = e.y + 2.1;
    for (const sg of [1, -1]) { const o = .05 + sg * .017, bx = e.x + fx * o - c.x0, bz = e.z + fz * o - c.z0, q = (s, yy) => [bx + ux * s * sg, yy, bz + uz * s * sg];   // Rückseite gespiegelt, damit die Schrift lesbar bleibt
      const V = [q(-w, y0), q(w, y0), q(w, y1), q(-w, y1)], T = [[0, v0], [1, v0], [1, v1], [0, v1]];
      for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...V[k]); UV.push(...T[k]); N.push(fx * sg, 0, fz * sg); } } });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  const mat = new THREE.MeshLambertMaterial({ map: tex }), m = new THREE.Mesh(geo, mat); m.position.set(c.x0, 0, c.z0); m.userData.frei = () => { tex.dispose(); mat.dispose(); }; scene.add(m); ms.push(m); }
// Tempo-Signale (2.30 Höchstgeschwindigkeit, 2.30.1 «50 generell», 2.59.1 Zone): rechts der Fahrbahn für die Fahrtrichtung, zum Verkehr gedreht; Masse, Schrift und Farben genähert
const MOEB_TEMPO = new Map();
let _moebKreis = null;
function moebTempoVorlage(typ, wert) { const k = typ + '_' + wert; let v = MOEB_TEMPO.get(k); if (v) return v;
  const rund = typ === 1, W = rund ? (wert > 50 ? .8 : .6) : .6, Hh = rund ? W : .86, ppm = coarse ? 200 : 320, cw = Math.round(W * ppm), ch = Math.round(Hh * ppm), F = 'Arial, Helvetica, sans-serif';
  const scheibe = (c, cx, cy, r) => { c.fillStyle = '#d52b1e'; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(cx, cy, r * .8, 0, TAU); c.fill();
    c.fillStyle = '#111111'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `bold ${Math.round(r * (wert >= 100 ? .82 : 1.02))}px ${F}`; c.fillText(String(wert), cx, cy + r * .05); };
  const vorn = canvasTex(cw, ch, (c, w, h) => { if (rund) { scheibe(c, w / 2, h / 2, w / 2 - 1); return; }
    c.fillStyle = '#141414'; c.beginPath(); c.roundRect(0, 0, w, h, w * .05); c.fill(); c.fillStyle = '#f4f4f1'; c.beginPath(); c.roundRect(w * .035, w * .035, w - w * .07, h - w * .07, w * .035); c.fill();
    scheibe(c, w / 2, w * .45, w * .36); c.fillStyle = '#111111'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `bold ${Math.round(w * (typ === 2 ? .16 : .2))}px ${F}`; c.fillText(typ === 2 ? 'generell' : 'ZONE', w / 2, h - w * .2); });
  const fm = new THREE.MeshLambertMaterial({ map: vorn, alphaTest: .5 });
  let rm = moebRueckMat; if (rund) { if (!_moebKreis) _moebKreis = canvasTex(64, 64, (c, w) => { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 1, 0, TAU); c.fill(); }); rm = new THREE.MeshLambertMaterial({ color: 0x8e9396, map: _moebKreis, alphaTest: .5 }); }
  const w2 = W / 2, h2 = Hh / 2, P = [-w2, -h2, .012, w2, -h2, .012, w2, h2, .012, -w2, h2, .012, w2, -h2, -.012, -w2, -h2, -.012, -w2, h2, -.012, w2, h2, -.012];   // Vorderseite +z, Rückseite -z
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1], 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1], 2)); geo.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); geo.addGroup(0, 6, 0); geo.addGroup(6, 6, 1);
  v = { geo, mats: [fm, rm], W, Hh }; MOEB_TEMPO.set(k, v); return v; }
function moebTempo(o, c, ms, POST, OT) { const v = moebTempoVorlage(o.typ, o.wert); let x = o.x, z = o.z, dx = Math.sin(o.h), dz = Math.cos(o.h), a, y, yb;
  const ot = OT.find(q => q.platz && Math.hypot(q.x - o.x, q.z - o.z) < 4 && Math.cos(q.platz.a - Math.atan2(-dx, -dz)) > .7);   // am selben Pfosten wie eine Ortstafel: darüber
  if (ot) { ({ x, z, a } = ot.platz); y = ot.platz.top + .12 + v.Hh / 2; yb = H(x, z); }
  else { const s = nearRoad(x, z, 6, 30, true);
    if (s) { const vor = s.tx * dx + s.tz * dz >= 0 ? 1 : -1, ab = s.rd.w / 2 + .9 + v.W / 2; dx = s.tx * vor; dz = s.tz * vor; x = s.x - dz * ab; z = s.z + dx * ab; }   // rechts der Fahrtrichtung
    a = Math.atan2(-dx, -dz); yb = H(x, z); y = yb + 1.6 + v.Hh / 2; }
  const m = new THREE.Mesh(v.geo, v.mats); m.position.set(x, y, z); m.rotation.y = a; m.userData.geteilt = true; m.castShadow = !coarse; scene.add(m); ms.push(m);
  const px = x - Math.sin(a) * .04, pz = z - Math.cos(a) * .04, top = y + v.Hh * .3, l = top - yb + .3; POST.push([MOEB_PF, '#9aa0a3', TM(px - c.x0, yb - .3 + l / 2, pz - c.z0, 1, l, 1)]); }
const MOEB_PF = new THREE.CylinderGeometry(.03, .03, 1, 8);
const BANK = new Map(), SPIEL = new Map();             // Sitzbänke (Lage, Blickrichtung) und Spielgeräte je Zelle
function moebFrei(c) { BANK.delete(c.k); SPIEL.delete(c.k); moebTgFrei(c); zugBueFrei(c.k); ampelFrei(c.k); busHaltNeu(c.k, []); zebraNeu(c.k, []); vortrittNeu(c.k, []); if (c.ms) for (const m of c.ms) { scene.remove(m); if (!m.userData.geteilt) m.geometry.dispose(); if (m.userData.frei) m.userData.frei(); } c.ms = null; MOEB.F.delete(c.k); }
let _moebT = 0;
function updMoebel(px, pz) { const now = performance.now(); if (now - _moebT < 350) return; _moebT = now;
  const ix = Math.floor(px / REG), iz = Math.floor(pz / REG);
  for (let a = ix - 1; a <= ix + 1; a++) for (let b = iz - 1; b <= iz + 1; b++) { const k = a + '_' + b; if (MOEB.R.has(k)) continue;
    const dx = Math.max(a * REG - px, 0, px - (a + 1) * REG), dz = Math.max(b * REG - pz, 0, pz - (b + 1) * REG); if (Math.hypot(dx, dz) > MOEB_SICHT + 300) continue;
    const R = regions.get(RK(a, b)); if (!R || R.state !== 'ready') continue;
    MOEB.R.set(k, 'laden'); (typeof fetch === 'function' ? fetch('moebel/' + k + '.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => moebRegion(a, b, d)); }
  const abst = (cx, cz) => Math.hypot(Math.max(cx * MOEB_F - px, 0, px - (cx + 1) * MOEB_F), Math.max(cz * MOEB_F - pz, 0, pz - (cz + 1) * MOEB_F));
  for (const c of [...MOEB.F.values()]) if (abst(c.cx, c.cz) > MOEB_SICHT + 60) moebFrei(c);
  const W = [], c0 = Math.floor((px - MOEB_SICHT) / MOEB_F), c1 = Math.floor((px + MOEB_SICHT) / MOEB_F), d0 = Math.floor((pz - MOEB_SICHT) / MOEB_F), d1 = Math.floor((pz + MOEB_SICHT) / MOEB_F);
  for (let cx = c0; cx <= c1; cx++) for (let cz = d0; cz <= d1; cz++) { const k = MOEB_FK(cx, cz); if (MOEB.F.has(k) || !MOEB.Z.has(k)) continue; const d = abst(cx, cz); if (d <= MOEB_SICHT) W.push([d, cx, cz, k]); }
  W.sort((p, q) => p[0] - q[0]); const t0 = performance.now(); let neu = 0;
  for (const [, cx, cz, k] of W) { if (neu >= 3 || neu && performance.now() - t0 > 20) break;
    const x = (cx + .5) * MOEB_F, z = (cz + .5) * MOEB_F, R = regions.get(RK(Math.floor(x / REG), Math.floor(z / REG))); if (!R || R.state !== 'ready') continue;
    const c = { k, cx, cz, x0: cx * MOEB_F, z0: cz * MOEB_F, e: MOEB.Z.get(k), ms: null }; MOEB.F.set(k, c); moebZelle(c); neu++; } }
