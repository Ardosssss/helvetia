/* ============================================================ Ortsbild: Fassadenarten, Profile je Kanton und Ort, Wahrzeichen
   Die Angaben stehen in stil/*.json (von Menschen und Recherche-Agenten gepflegt) und werden mit pipeline/stil.py zu media/stil.json.
   Jede Fassadenart ist eine gezeichnete Kachel: zwei Fensterachsen breit, oben zwei Geschosse (256 x 256), unten das Erdgeschoss (256 x 128).
   Im Alphakanal steht, welche Stellen die Wandfarbe des Hauses annehmen (Verputz, Holz, Stein: 255), welche ihre eigene Farbe behalten (Läden, Balken: 128)
   und welche Öffnungen sind (Fenster und Türen: 40, Glas der Schaufenster: 64, Raum dahinter in schau.js). Öffnungen liegen in der Nähe 16 cm hinter der Wand (stilMaterial), Lauben haben einen begehbar wirkenden Gang dahinter. */
const TYKEYS = ['altes_wohnhaus', 'wohnblock', 'buero', 'industrie', 'altstadt', 'holzhaus', 'modernes_haus', 'scheune'];
const VDEF = ['putz', 'wohnblock', 'buero', 'industrie', 'altstadt', 'holz_hell', 'modern', 'scheune'];
// mat: Material der Obergeschosse, gm: des Erdgeschosses (putz | holz | stein), sh: Fensterläden, col: Grundfarbe für Holz/Stein ohne Ortsangabe
const VARIANT = {
  putz: { mat: 'putz', gm: 'putz', sh: true }, putz_glatt: { mat: 'putz', gm: 'putz' }, altstadt: { mat: 'putz', gm: 'putz' }, bemalt: { mat: 'putz', gm: 'putz' },
  laube: { mat: 'stein', gm: 'stein', col: '#b9b291' }, sandstein: { mat: 'stein', gm: 'stein', col: '#b5ae8c' }, kalkstein: { mat: 'stein', gm: 'stein', sh: true, col: '#d9c793' },
  riegel: { mat: 'putz', gm: 'putz', sh: true }, chalet: { mat: 'holz', gm: 'putz', sh: true, col: '#a8784c' }, holz_hell: { mat: 'holz', gm: 'holz', sh: true, col: '#c29a6b' },
  holz_dunkel: { mat: 'holz', gm: 'stein', col: '#5e402b' }, schindel: { mat: 'putz', gm: 'putz' }, engadin: { mat: 'putz', gm: 'putz' },
  stein: { mat: 'stein', gm: 'stein', sh: true, col: '#a29b8f' }, mediterran: { mat: 'putz', gm: 'putz', sh: true }, romand: { mat: 'putz', gm: 'putz', sh: true },
  gruenderzeit: { mat: 'putz', gm: 'stein', col: '#c9c2b2' }, hotel: { mat: 'putz', gm: 'putz' }, kirche: { mat: 'putz', gm: 'putz' },
  wohnblock: { mat: 'putz', gm: 'putz', photo: 1 }, buero: { mat: 'putz', gm: 'putz', photo: 2 }, industrie: { mat: 'putz', gm: 'putz', photo: 3 },
  blech: { mat: 'holz', gm: 'holz', col: '#cdd1d2' }, modern: { mat: 'putz', gm: 'putz' }, scheune: { mat: 'holz', gm: 'holz', col: '#a07a55' },
  backstein: { mat: 'ziegel', gm: 'ziegel', col: '#9a5a44' }, fabrik: { mat: 'putz', gm: 'putz' },
  riegel_dunkel: { mat: 'putz', gm: 'putz', sh: true }, schindel_holz: { mat: 'holz', gm: 'holz', col: '#8a6a4c' },
  altstadt_laeden: { mat: 'putz', gm: 'putz', sh: true },
  dom: { mat: 'stein', gm: 'stein', col: '#b0a898' }, dom_rund: { mat: 'stein', gm: 'stein', col: '#b0a898' },   // steinerne Kirchen, spitz- oder rundbogig (src/dom.js)
  palast: { mat: 'stein', gm: 'stein', col: '#c2b9a6' }, burg_ziegel: { mat: 'ziegel', gm: 'ziegel', col: '#a06c55' }, burg_kranz: { mat: 'stein', gm: 'stein', col: '#a29b8f' },   // Prunkbauten (src/palast.js); Burg aus Backstein und Burg aus Bruchstein, beide mit Gusserkerkranz unter dem Dach (burgKranz)
  burg: { mat: 'stein', gm: 'stein', col: '#a29b8f' }, stein_ohne: { mat: 'stein', gm: 'stein', col: '#a29b8f' }   // stein_ohne: Wahrzeichen aus Bruchstein ohne Angabe von Läden (houseStyle)
};
const SHUT = ['#3f5a3a', '#5d7a4e', '#7f9478', '#6f8796', '#4d6a86', '#8a8f92', '#55595c', '#8b2e24', '#6b4a32', '#e9e7e0', '#b08a3e', '#2f4a5c', '#43666b'];
const SHUT3 = SHUT.map(C3);
function shutQ(hex) { if (!hex) return SHUT[0]; const c = C3(hex); let best = 0, bd = 1e9; SHUT3.forEach((s, i) => { const d = (s[0] - c[0]) ** 2 + (s[1] - c[1]) ** 2 + (s[2] - c[2]) ** 2; if (d < bd) { bd = d; best = i; } }); return SHUT[best]; }

/* ---------- Zeichnen: Farbbild g, Maske m (weiss = Wandfarbe des Hauses, schwarz = eigene Farbe), Nachtfenster e */
function drawFacade(v0, shut, ground) {
  // Spielarten: gleiche Zeichnung wie die Grundart, andere Balken- bzw. Materialfarbe
  const v = v0 === 'riegel_dunkel' ? 'riegel' : v0 === 'schindel_holz' ? 'schindel' : v0 === 'altstadt_laeden' ? 'altstadt' : v0 === 'stein_ohne' ? 'stein' : v0, BEAM = v0 === 'riegel_dunkel' ? '#2e2620' : '#6a3528', LAD = v0 === 'altstadt_laeden';
  const W = 256, H = ground ? 128 : 256, Q = coarse && v !== 'backstein' ? 1 : 2, mk = () => { const c = document.createElement('canvas'); c.width = W * Q; c.height = H * Q; c.getContext('2d', { willReadFrequently: true }).scale(Q, Q); return c; };   // Desktop doppelt so fein (1,3 cm je Bildpunkt)
  const cg = mk(), cm = mk(), ce = mk(), g = cg.getContext('2d'), m = cm.getContext('2d'), e = ce.getContext('2d');
  m.fillStyle = '#fff'; m.fillRect(0, 0, W, H); e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  const rnd = rng32([...v].reduce((a, ch) => a * 31 + ch.charCodeAt(0) | 0, ground ? 7 : 3));
  // Formen in Farbe (eigene Farbe: fix=true) oder als Wandfläche (fix=false: nimmt die Hausfarbe an)
  const R = (x, y, w, h, col, fix = true) => { g.fillStyle = col; g.fillRect(x, y, w, h); if (fix) { m.fillStyle = '#000'; m.fillRect(x, y, w, h); } };
  const P = (path, col, fix = true, stroke = 0) => { for (const [c, k, f] of [[g, col, 1], [m, '#000', fix]]) { if (!f) continue; c.beginPath(); path(c); if (stroke) { c.lineWidth = stroke; c.strokeStyle = k; c.stroke(); } else { c.fillStyle = k; c.fill(); } } };
  const tuere = (x, y, w, h) => { m.fillStyle = '#00f'; m.fillRect(x, y, w, h); };
  const lit = (x, y, w, h, k = '#ffd9a0') => { e.fillStyle = k; e.fillRect(x, y, w, h); };
  // Grundflächen (nehmen die Hausfarbe an): hell zeichnen, die Hausfarbe multipliziert sich darauf
  const plaster = (y0 = 0, y1 = H, base = 242) => { g.fillStyle = `rgb(${base},${base - 2},${base - 6})`; g.fillRect(0, y0, W, y1 - y0); };
  // Quadermauer: feine Stoss- und Lagerfugen (rund 1,5 cm), jeder Stein etwas anders hell, darin schwache Schichtung wie beim Sandstein. Vorher waren nur die Lagerfugen dunkel und 3 cm dick: das sah wie eine Holzverkleidung aus
  const ashlar = (y0, y1, rowH, bw) => { g.fillStyle = '#efece4'; g.fillRect(0, y0, W, y1 - y0); let row = 0; const stoss = [];
    for (let y = y0; y < y1; y += rowH, row++) { let x = row % 2 ? -bw / 2 : 0; while (x < W) { const w = bw * (.75 + rnd() * .5), l = 224 + rnd() * 26 | 0, wa = rnd() * 7 | 0; g.fillStyle = `rgb(${l + wa * .4},${l - 3},${l - 8 - wa})`; g.fillRect(x, y, w, rowH);
        for (let k = 0; k < 3; k++) { g.fillStyle = `rgba(${rnd() < .5 ? '90,80,62' : '255,250,236'},${(.03 + rnd() * .06).toFixed(3)})`; g.fillRect(x, y + 1 + rnd() * (rowH - 4), w, 1 + rnd() * 2.5); } x += w; if (x < W) stoss.push([x, y]); } }
    g.fillStyle = 'rgba(62,55,42,.42)'; for (const [x, y] of stoss) g.fillRect(x - .3, y, .6, rowH); for (let y = y0; y < y1; y += rowH) g.fillRect(0, y - .3, W, .6); g.fillRect(0, y1 - .3, W, .3);
    g.fillStyle = 'rgba(255,252,240,.30)'; for (const [x, y] of stoss) g.fillRect(x + .3, y, .5, rowH); for (let y = y0; y < y1; y += rowH) g.fillRect(0, y + .3, W, .5); };   // helle Kante neben der Fuge
  // Gurtgesims: vorstehendes helles Band, darunter sein Schatten (vorher ein flacher dunkler Strich)
  const gurt = (y, h) => { R(0, y, W, h, 'rgba(255,252,244,.55)', false); R(0, y, W, .7, 'rgba(255,255,250,.7)', false); const q = g.createLinearGradient(0, y + h, 0, y + h + 6); q.addColorStop(0, 'rgba(48,42,32,.62)'); q.addColorStop(.35, 'rgba(48,42,32,.34)'); q.addColorStop(1, 'rgba(48,42,32,0)'); g.fillStyle = q; g.fillRect(0, y + h, W, 6); if (y + h + 6 > H) { g.save(); g.translate(0, -H); g.fillStyle = q; g.fillRect(0, y + h, W, 6); g.restore(); } };
  // Bruchstein: unregelmässige, kantige Steine in groben Lagen mit Mörtelfugen (vorher ovale Kiesel); Lagen gehen am Kachelrand auf, Steine laufen waagrecht über den Rand
  const rubble = (y0, y1) => { g.fillStyle = '#c4bcad'; g.fillRect(0, y0, W, y1 - y0); let y = y0;
    while (y < y1 - .1) { let h = 6 + rnd() * 6.5; if (y1 - y - h < 5) h = y1 - y; const x0 = rnd() * 14; let x = x0;
      while (x < x0 + W - .1) { let w = h * (.9 + rnd() * 1.9); if (x0 + W - x - w < 6) w = x0 + W - x; const teil = h > 9 && w < 14 && rnd() < .35 ? 2 : 1;
        for (let k = 0; k < teil; k++) { const hh = h / teil, yy = y + k * hh, J = () => (rnd() - .5) * 1.7, l = 192 + rnd() * 63, wa = rnd() * 16 - 4, e = [[x + .8 + J() * .6, yy + .8 + J() * .5], [x + w * (.35 + rnd() * .3), yy + .5 + J() * .5], [x + w - .8 + J() * .6, yy + .8 + J() * .5], [x + w - .6 + J() * .5, yy + hh * .5], [x + w - .9 + J() * .6, yy + hh - .8 + J() * .4], [x + w * (.35 + rnd() * .3), yy + hh - .5 + J() * .4], [x + .9 + J() * .6, yy + hh - .8 + J() * .4]];
          for (const dx of x + w > W ? [0, -W] : [0]) { const weg = () => { g.beginPath(); e.forEach(([a, b], q) => q ? g.lineTo(a + dx, b) : g.moveTo(a + dx, b)); g.closePath(); };
            weg(); g.fillStyle = `rgb(${l},${l - 3 - wa * .3},${l - 9 - wa})`; g.fill(); g.lineJoin = 'round'; g.strokeStyle = 'rgba(38,33,26,.5)'; g.lineWidth = .7; g.stroke();
            g.save(); weg(); g.clip(); const q = g.createLinearGradient(0, yy, 0, yy + hh); q.addColorStop(0, 'rgba(255,250,238,.26)'); q.addColorStop(.3, 'rgba(255,250,238,0)'); q.addColorStop(.72, 'rgba(30,26,20,0)'); q.addColorStop(1, 'rgba(30,26,20,.30)'); g.fillStyle = q; g.fillRect(x + dx - 2, yy - 1, w + 4, hh + 2); g.restore(); } }
        x += w; } y += h; } };
  const boards = (y0, y1, vertical, pw, gap = 'rgba(40,25,15,.55)') => { for (let p = 0; p < (vertical ? W : y1 - y0); p += pw) { const l = 205 + rnd() * 45 | 0; g.fillStyle = `rgb(${l},${l - 8},${l - 22})`;
      if (vertical) g.fillRect(p, y0, pw, y1 - y0); else g.fillRect(0, y0 + p, W, pw);
      g.fillStyle = 'rgba(90,60,35,.12)'; for (let k = 0; k < 4; k++) { const q = p + pw * .15 + rnd() * pw * .7; if (vertical) g.fillRect(q, y0, Math.min(1, pw / 12), y1 - y0); else g.fillRect(0, y0 + q, W, Math.min(1, pw / 12)); }
      const f = Math.min(1.6, pw / 9); g.fillStyle = gap; if (vertical) g.fillRect(p, y0, f, y1 - y0); else g.fillRect(0, y0 + p, W, f); } };
  // Trapezblech: senkrechte Sicken alle 21 cm, Tafelstoss alle 3,4 m, Schraubenreihen (Hallen, src/nutzbau.js)
  const blech = () => { g.fillStyle = '#f0f1f0'; g.fillRect(0, 0, W, H); for (let x = 0; x < W; x += 8) { for (const [d, b, c] of [[0, 1.4, 'rgba(20,24,28,.34)'], [1.4, 1.2, 'rgba(20,24,28,.14)'], [3.6, .9, 'rgba(255,255,255,.75)'], [5.6, 1.4, 'rgba(20,24,28,.10)']]) { g.fillStyle = c; g.fillRect(x + d, 0, b, H); } } for (let y = 0; y < H; y += 128) { g.fillStyle = 'rgba(20,24,28,.30)'; g.fillRect(0, y, W, .8); g.fillStyle = 'rgba(20,24,28,.30)'; for (let x = 4; x < W; x += 8) g.fillRect(x, y + 4, .8, .8); } for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(60,62,60,${.02 + rnd() * .04})`; g.fillRect(rnd() * W, 0, 2 + rnd() * 9, H); } };
  const shingles = (y0, y1) => { g.fillStyle = '#e9e4da'; g.fillRect(0, y0, W, y1 - y0); for (let y = y0, r = 0; y < y1; y += 7, r++) for (let x = r % 2 ? -4 : 0; x < W; x += 8) { const l = 215 + rnd() * 35 | 0; g.fillStyle = `rgb(${l},${l - 3},${l - 8})`;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8, y); g.lineTo(x + 8, y + 6); g.arc(x + 4, y + 6, 4, 0, Math.PI); g.closePath(); g.fill(); g.strokeStyle = 'rgba(60,50,40,.35)'; g.lineWidth = .8; g.stroke(); } };
  // Backstein/Klinker: Steine nehmen die Wandfarbe an, Fugen bleiben hell
  // 28 x 7,7 cm samt Fuge (vorher 64 x 19 cm)
  const sn = q => Math.round(q * Q) / Q;   // auf ganze Bildpunkte, sonst brechen feine Fugen ab
  const bricks = (y0, y1) => { const bw = W / 24, bh = 3.2; g.fillStyle = '#ece6de'; g.fillRect(0, y0, W, y1 - y0);
    for (let y = y0, r = 0; y < y1 - .1; y += bh, r++) for (let x = r % 2 ? -bw / 2 : 0; x < W - .1; x += bw) { const l = 206 + rnd() * 49 | 0; g.fillStyle = `rgb(${l},${l - 5},${l - 9})`; g.fillRect(x, y, bw, bh); if (x < 0) g.fillRect(x + W, y, bw, bh); }
    for (let y = y0, r = 0; y < y1 - .1; y += bh, r++) { R(0, sn(y), W, 1 / Q, '#cbc4b8'); for (let x = r % 2 ? bw / 2 : 0; x < W; x += bw) R(sn(x), sn(y), 1 / Q, sn(y + bh) - sn(y), '#cbc4b8'); } };
  const soldier = (x, y, w) => { R(x, y, w, 9.5, 'rgb(186,178,172)', false); for (let q = x; q <= x + w; q += 3.2) R(sn(q), y, 1 / Q, 9.5, '#cbc4b8'); R(x, y - 1 / Q, w, 1 / Q, '#cbc4b8'); };
  const linie = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, VERL = (x, y, w, h, a, c = '40,34,26') => { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x, y, w, h); };
  // Fensterladen: Rahmen mit Lamellen (Jalousieladen) oder Bretter mit Querleisten (Holzhäuser), Schlagschatten auf der Wand
  const laden = (x, y, w, h, col, bretter) => { linie(x + .8, y + 1.6, w + .9, h + .6, 'rgba(34,29,22,.32)'); R(x, y, w, h, col);
    if (bretter) { for (let q = 3.6; q < w - 1; q += 3.6) { linie(x + q, y, .6, h, 'rgba(0,0,0,.34)'); linie(x + q + .6, y, .5, h, 'rgba(255,255,255,.10)'); } for (const f of [.14, .80]) { linie(x + .8, y + h * f, w - 1.6, 3.2, 'rgba(255,255,255,.09)'); linie(x + .8, y + h * f + 3.2, w - 1.6, .7, 'rgba(0,0,0,.38)'); } }
    else { const a = 1.7, mi = h > 40 ? [[a, h * .5 - .8], [h * .5 + .8, h - a]] : [[a, h - a]]; for (const [u, o] of mi) { linie(x + a, y + u, w - 2 * a, o - u, 'rgba(0,0,0,.16)'); for (let q = u + .4; q < o - .8; q += 1.7) { linie(x + a, y + q, w - 2 * a, .7, 'rgba(255,255,255,.17)'); linie(x + a, y + q + 1.0, w - 2 * a, .6, 'rgba(0,0,0,.34)'); } } }
    linie(x, y, w, .5, 'rgba(255,255,255,.22)'); linie(x, y, .5, h, 'rgba(255,255,255,.14)'); linie(x + w - .5, y, .5, h, 'rgba(0,0,0,.26)'); linie(x, y + h - .5, w, .5, 'rgba(0,0,0,.30)'); };
  // Haustür: Futter, ein oder zwei Flügel mit Füllungen, Drücker, Schwelle, Schatten des Sturzes. glas: oberste Füllung verglast
  const haustuer = (x, y, w, h, col, glas = false) => { R(x, y, w, h, col); linie(x, y, 2.2, h, 'rgba(255,255,255,.13)'); linie(x + w - 2.2, y, 2.2, h, 'rgba(255,255,255,.08)'); linie(x, y, w, 2.6, 'rgba(255,255,255,.12)');
    const n = w > 41 ? 2 : 1, a = x + 2.8, b = x + w - 2.8, bw = (b - a) / n, y0 = y + 3.2, hh = h - 5; for (let k = 0; k < n; k++) { const u = a + k * bw; linie(u - .3, y0, .6, hh, 'rgba(0,0,0,.55)'); linie(u + bw - .3, y0, .6, hh, 'rgba(0,0,0,.55)');
      [[.05, .36], [.41, .60], [.65, .95]].forEach(([p, q], i) => { const X = u + 2.6, Y = y0 + hh * p, BB = bw - 5.2, HH = hh * (q - p); if (i === 0 && glas) { linie(X, Y, BB, HH, '#2b3740'); const s = g.createLinearGradient(X, Y, X + BB, Y + HH); s.addColorStop(0, 'rgba(170,205,230,.38)'); s.addColorStop(.6, 'rgba(170,205,230,.02)'); g.fillStyle = s; g.fillRect(X, Y, BB, HH); linie(X + BB / 2 - .5, Y, 1, HH, col); }
        else { linie(X, Y, BB, HH, 'rgba(255,255,255,.05)'); linie(X, Y + HH - .7, BB, .7, 'rgba(255,255,255,.20)'); linie(X + BB - .7, Y, .7, HH, 'rgba(255,255,255,.14)'); } linie(X, Y, BB, .8, 'rgba(0,0,0,.45)'); linie(X, Y, .8, HH, 'rgba(0,0,0,.36)'); }); }
    const gx = n === 2 ? x + w / 2 + 1.2 : b - 2.4; linie(gx, y0 + hh * .50, 1.3, 4.4, '#c9c2b0'); linie(gx - 2.4, y0 + hh * .52, 3.4, .9, '#d8d2c2'); linie(x, y + h - 1.8, w, 1.8, '#8d897f'); VERL(x, y, w, 7, .55, '8,8,10'); };
  // Rundbogentür oder -tor: Bretter, Mittelfuge, Querfries auf Kämpferhöhe
  const bogentuer = (x, w, yk, y1, path, col) => { P(path, col); g.save(); g.beginPath(); path(g); g.clip(); const yo = yk - w / 2; for (let q = 4; q < w; q += 4.4) { linie(x + q, yo, .7, y1 - yo, 'rgba(0,0,0,.36)'); linie(x + q + .7, yo, .5, y1 - yo, 'rgba(255,255,255,.09)'); } linie(x + w / 2 - .6, yk, 1.2, y1 - yk, 'rgba(0,0,0,.6)'); linie(x, yk - 1.5, w, 3, col); linie(x, yk + 1.5, w, .8, 'rgba(0,0,0,.5)'); linie(x, yk - 1.7, w, .6, 'rgba(255,255,255,.2)');
    linie(x + w / 2 + 2, yk + (y1 - yk) * .45, 1.4, 5, '#c9c2b0'); linie(x, y1 - 2, w, 2, 'rgba(0,0,0,.3)'); g.lineWidth = 5; g.strokeStyle = 'rgba(6,6,8,.40)'; g.beginPath(); path(g); g.stroke(); g.restore(); };
  // Bleiglas: kleine Scheiben in Blei, meist farblos, von aussen dunkel; einzelne farbig (gestreut, genähert)
  const bogenpfad = (c, x, y, w, h) => { c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); c.clip(); };
  const bleiglas = (x, y, w, h) => { g.save(); e.save(); bogenpfad(g, x, y, w, h); bogenpfad(e, x, y, w, h); const n = Math.round(w / 4.8), sx = w / n, sy = 5.6;   // nachts leuchtet jede Scheibe in ihrer Farbe, die Bleiruten bleiben dunkel
    for (let j = 0; j * sy < h; j++) for (let i = 0; i < n; i++) { const q = rnd(), l = .75 + rnd() * .5, a = (rnd() * 4) | 0, rand = i === 0 || i === n - 1 || (j % 12 === 0), k = rand && q < .55 ? a : q < .08 ? 4 : 5, c = [[70, 30, 34], [30, 44, 84], [84, 66, 26], [30, 62, 46], [78, 62, 34], [50, 62, 66]][k], d = [[196, 62, 48], [70, 104, 190], [232, 178, 62], [84, 150, 92], [228, 182, 104], [222, 188, 138]][k];
      g.fillStyle = `rgb(${c.map(v => v * l | 0).join()})`; g.fillRect(x + i * sx, y + j * sy, sx, sy); e.fillStyle = `rgb(${d.map(v => Math.min(255, v * (.6 + .4 * l)) | 0).join()})`; e.fillRect(x + i * sx, y + j * sy, sx, sy); }
    for (const [c, f] of [[g, 'rgba(14,14,13,.85)'], [e, '#000']]) { c.fillStyle = f; for (let i = 1; i < n; i++) c.fillRect(x + i * sx - .3, y, .6, h); for (let j = 1; j * sy < h; j++) c.fillRect(x, y + j * sy - .3, w, .6); for (let j = 1; j * 22.4 < h; j++) c.fillRect(x, y + j * 22.4 - .6, w, 1.2); c.restore(); } };
  // Masswerk: Mittelpfosten, zwei Spitzbögen und ein Rund im Bogenfeld
  const masswerk = (x, y, w, h) => { const s = y + w * .62, q = w / 2; for (const [c, L] of [[g, [[.9, 'rgba(30,26,20,.45)'], [0, '#cfc8b8']]], [e, [[0, '#000']]]]) { c.save(); bogenpfad(c, x, y, w, h); c.lineWidth = 3; for (const [d, f] of L) { c.strokeStyle = f; c.beginPath(); for (const a of [x, x + q]) { c.moveTo(a + d, s + 14 + d); c.lineTo(a + d, s + d); c.quadraticCurveTo(a + q * .12 + d, s - q * .55 + d, a + q / 2 + d, s - q * .78 + d); c.quadraticCurveTo(a + q * .88 + d, s - q * .55 + d, a + q + d, s + d); } c.stroke(); c.beginPath(); c.arc(x + q + d, y + w * .22 + d, w * .135, 0, TAU); c.stroke(); } if (c === e) c.fillRect(x + q - 1.6, s, 3.2, h); c.restore(); } };
  // Fenster mit Rahmen, Sprossen, Läden, Gewände, Bogen
  const win = (x, y, w, h, o = {}) => { const fr = o.frame || '#f7f6f1', fw = o.fw || 3;
    if (o.surround) R(x - o.sw, y - o.sw, w + 2 * o.sw, h + 2 * o.sw + (o.sillH || 0), o.surround); if (o.surround) { const a = x - o.sw, b = y - o.sw, u = w + 2 * o.sw, q = h + 2 * o.sw + (o.sillH || 0); linie(a, b, u, .5, 'rgba(255,255,255,.35)'); linie(a, b, .5, q, 'rgba(255,255,255,.2)'); linie(a + u - .5, b, .5, q, 'rgba(45,38,28,.28)'); linie(a + u, b + 1, .7, q, 'rgba(45,38,28,.26)'); VERL(a, b + q, u, 3, .34); }
    if (o.shut && o.shutW !== 0) { const sw = o.shutW ?? w / 2 - 1; for (const a of [x - sw - 3, x + w + 3]) laden(a, y - 1, sw, h + 2, o.shut, v === 'chalet' || v === 'holz_hell' || v === 'stein'); }
    const glass = c => { c.beginPath(); if (o.arch) { c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); } else c.rect(x, y, w, h); };
    const tief = () => { m.fillStyle = m.strokeStyle = '#00f'; m.lineWidth = fw; m.beginPath(); glass(m); m.fill(); m.stroke(); };                       // Öffnung samt Rahmen (Maske blau)
    P(glass, '#2f3d47'); if (o.schau) schauBild(g, x, y, w, h, rnd); if (o.blei) bleiglas(x, y, w, h); const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, 'rgba(170,205,230,.42)'); gr.addColorStop(.6, 'rgba(170,205,230,0)'); g.fillStyle = gr; glass(g); g.fill();
    P(glass, fr, true, fw);
    if (o.vorhang) for (const [a, b] of [[x, w * .20], [x + w * .83, w * .17]]) { R(a, y, b, h, 'rgba(226,226,220,.62)'); for (let q = a + 1; q < a + b; q += 2.6) linie(q, y, .9, h, 'rgba(40,44,48,.22)'); }   // Vorhänge an den Seiten (genähert)
    P(glass, fr, true, fw);
    if (o.mull !== 'none') P(c => { c.moveTo(x + w / 2, y + (o.arch ? w / 2 : 0)); c.lineTo(x + w / 2, y + h); if (o.mull !== 'v') { const yy = y + h * (o.trans || .42); c.moveTo(x, yy); c.lineTo(x + w, yy); } }, fr, true, Math.max(1.5, fw - 1));
    { const s = (x0, y0, x1, y1, xx, yy, ww, hh) => { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, 'rgba(8,10,14,.42)'); q.addColorStop(1, 'rgba(8,10,14,0)'); g.save(); glass(g); g.clip(); g.fillStyle = q; g.fillRect(xx, yy, ww, hh); g.restore(); };
      s(0, y, 0, y + 9, x, y, w, 9); s(x, 0, x + 5, 0, x, y, 5, h); s(x + w, 0, x + w - 5, 0, x + w - 5, y, 5, h); }                                                   // Schatten des Sturzes und der Leibung
    if (o.blei) masswerk(x, y, w, h);
    tief(); if (o.schau) { m.fillStyle = '#0ff'; m.fillRect(x + fw / 2, y + fw / 2, w / 2 - fw / 2 - (fw - 1) / 2, h - fw); m.fillRect(x + w / 2 + (fw - 1) / 2, y + fw / 2, w / 2 - fw / 2 - (fw - 1) / 2, h - fw); }
    if (o.sill) { R(x - 4, y + h + 1, w + 8, 4, o.sill); linie(x - 4, y + h + 1, w + 8, .7, 'rgba(255,255,255,.4)'); linie(x - 4, y + h + 4.3, w + 8, .7, 'rgba(40,34,26,.35)'); VERL(x - 4, y + h + 5, w + 8, 4, .42); }
    if (o.lit) { e.fillStyle = o.lit; e.beginPath(); glass(e); e.fill(); e.strokeStyle = '#000'; e.lineWidth = fw; e.stroke();                                          // Rahmen und Sprossen leuchten nicht (und gelten nicht als Glas)
      if (o.mull !== 'none') { e.lineWidth = Math.max(1.5, fw - 1); e.beginPath(); e.moveTo(x + w / 2, y + (o.arch ? w / 2 : 0)); e.lineTo(x + w / 2, y + h); if (o.mull !== 'v') { const yy = y + h * (o.trans || .42); e.moveTo(x, yy); e.lineTo(x + w, yy); } e.stroke(); } } };
  const SH = v0 === 'stein_ohne' ? null : shut || '#4f6b4a', STONE = '#c3bcaa', axes = [0, 128];
  const floors = ground ? [0] : [0, 128];
  if (ground) {
    // ---------------------------------------------- Erdgeschoss (Sockelzone 0..128, Boden bei etwa y = 112)
    const fl = 112;
    if (v === 'laube') { ashlar(0, H, 21, 44); for (const ax of axes) { const bogen = c => { c.moveTo(ax + 16, H); c.lineTo(ax + 16, 54); c.arc(ax + 64, 54, 48, Math.PI, 0); c.lineTo(ax + 112, H); c.closePath(); };
        P(bogen, '#4a443b'); m.fillStyle = '#00f'; m.beginPath(); bogen(m); m.fill(); P(c => { c.moveTo(ax + 14, 54); c.arc(ax + 64, 54, 50, Math.PI, 0); }, 'rgba(70,64,52,.55)', false, 1.5); } }      // der Gang dahinter entsteht im Shader (stilMaterial)
    else if (v === 'sandstein' || v === 'kalkstein' || v === 'gruenderzeit') { if (v === 'gruenderzeit') { plaster(0, H, 236); for (let y = 6; y < H; y += 14) R(0, y, W, 2, 'rgba(60,55,45,.35)', false); } else ashlar(0, H, v === 'kalkstein' ? 18 : 21, v === 'kalkstein' ? 58 : 44);
      win(18, 30, 92, 72, { frame: '#5b5148', mull: 'v', surround: v === 'kalkstein' ? '#e2d6b0' : STONE, sw: 5, lit: '#ffe9c4', schau: true }); haustuer(160, 34, 48, fl - 34, '#5a4431', true); tuere(160, 34, 48, fl - 34); }
    else if (v === 'chalet' || v === 'engadin' || v === 'romand' || v === 'putz' || v === 'riegel' || v === 'mediterran' || v === 'kirche' || v === 'putz_glatt' || v === 'hotel' || v === 'altstadt' || v === 'bemalt' || v === 'schindel') {
      if (v === 'schindel') shingles(0, H); else plaster(0, H, v === 'engadin' ? 246 : 240);
      R(0, fl, W, H - fl, 'rgba(80,74,64,.55)', false);
      if (v === 'altstadt' || v === 'bemalt') { win(14, 22, 100, 82, { frame: '#3c3a36', fw: 4, mull: 'v', lit: '#ffe2b0', schau: true }); R(10, 14, 108, 6, v === 'bemalt' ? '#8b3a2e' : '#6d6a62'); bogentuer(150, 52, 46, fl, c => { c.moveTo(150, fl); c.lineTo(150, 46); c.arc(176, 46, 26, Math.PI, 0); c.lineTo(202, fl); c.closePath(); }, '#634430'); if (v === 'bemalt') { R(0, 0, W, 8, '#b5853a'); for (let x = 4; x < W; x += 16) R(x, 2, 8, 4, '#7c2d22'); } }
      else if (v === 'kirche') { bogentuer(150, 52, 50, fl, c => { c.moveTo(150, fl); c.lineTo(150, 50); c.arc(176, 50, 26, Math.PI, 0); c.lineTo(202, fl); c.closePath(); }, '#64432b'); R(30, 40, 50, 6, 'rgba(0,0,0,.08)', false); }
      else if (v === 'engadin') { bogentuer(18, 92, 46, fl, c => { c.moveTo(18, fl); c.lineTo(18, 46); c.arc(64, 46, 46, Math.PI, 0); c.lineTo(110, fl); c.closePath(); }, '#64452e'); P(c => { c.moveTo(18, 46); c.arc(64, 46, 46, Math.PI, 0); }, '#d9d4c8', true, 6);
        win(170, 48, 26, 28, { frame: '#e8e3d6', fw: 2, mull: 'none', surround: '#dcd6c8', sw: 7, lit: '#ffd9a0' }); for (let x = 8; x < W; x += 24) R(x, 6, 12, 3, '#8d8a82'); }
      else if (v === 'hotel') { for (const ax of axes) { win(ax + 24, 26, 80, 76, { frame: '#f5f3ee', fw: 4, mull: 'cross', arch: true, lit: '#ffe2b0' }); R(ax, 18, 6, 94, '#e6e1d4'); } }
      else { const door = v === 'chalet' ? '#6a4429' : v === 'mediterran' ? '#5e4a2c' : v === 'romand' ? '#5b5f63' : v === 'putz_glatt' ? '#4c5157' : '#6b4a32';
        haustuer(40, 30, 38, fl - 30, door, v !== 'chalet'); tuere(40, 30, 38, fl - 30); win(154, 34, 40, 54, { shut: VARIANT[v] && VARIANT[v].sh ? SH : null, shutW: 16, louver: v === 'mediterran', sill: '#cfc9bb', lit: '#ffd9a0', mull: v === 'putz_glatt' ? 'v' : 'cross' });
        if (v === 'riegel') { R(0, 0, W, 8, BEAM); R(0, fl - 8, W, 8, BEAM); R(0, 0, 8, fl, BEAM); R(124, 0, 8, fl, BEAM); R(248, 0, 8, fl, BEAM); }
        if (v === 'romand') { R(0, fl - 20, W, 20, '#cfc6b4'); } } }
    else if (v === 'holz_hell' || v === 'scheune') { boards(0, H, true, 8); if (v === 'scheune') { P(c => c.rect(30, 14, 120, fl - 14), '#6a4a2e'); P(c => { c.moveTo(90, 14); c.lineTo(90, fl); c.moveTo(30, 14); c.lineTo(90, fl); c.lineTo(150, 14); }, '#3b2818', true, 3); }
      else { haustuer(40, 30, 36, fl - 30, '#6a472b'); tuere(40, 30, 36, fl - 30); win(154, 38, 40, 46, { frame: '#f3f0e8', shut: SH, shutW: 15, lit: '#ffd9a0' }); } }
    else if (v === 'blech') blech();
    else if (v.startsWith('burg')) { if (v !== 'burg_ziegel') rubble(0, H); else bricks(0, H); P(c => { c.moveTo(20, fl); c.lineTo(20, 58); c.arc(50, 58, 30, Math.PI, 0); c.lineTo(80, fl); c.closePath(); }, '#b3ab9c'); for (let q = 0; q < 9; q++) { const w = Math.PI * (1 + q / 8); g.strokeStyle = 'rgba(38,33,26,.5)'; g.lineWidth = .7; g.beginPath(); g.moveTo(50 + Math.cos(w) * 22, 58 + Math.sin(w) * 22); g.lineTo(50 + Math.cos(w) * 30, 58 + Math.sin(w) * 30); g.stroke(); } for (let q = 66; q < fl; q += 9) { linie(20, q, 8, .7, 'rgba(38,33,26,.5)'); linie(72, q, 8, .7, 'rgba(38,33,26,.5)'); }
      bogentuer(28, 44, 58, fl, c => { c.moveTo(28, fl); c.lineTo(28, 58); c.arc(50, 58, 22, Math.PI, 0); c.lineTo(72, fl); c.closePath(); }, '#5c4330'); win(189, 40, 6, 34, { frame: '#3a352c', fw: 1, mull: 'none', surround: '#bcb4a5', sw: 5 }); }
    else if (v === 'holz_dunkel' || v === 'stein') { rubble(0, H); haustuer(36, 34, 40, fl - 34, '#583a26'); tuere(36, 34, 40, fl - 34); win(160, 46, 30, 34, { frame: '#d8d2c4', fw: 3, mull: 'none', surround: '#b9b2a4', sw: 5, shut: v === 'stein' ? SH : null, shutW: 14, lit: '#ffd9a0' }); }
    else if (v === 'backstein') { bricks(0, H); soldier(12, 12, 104); win(16, 22, 96, 84, { frame: '#3c3a36', fw: 4, mull: 'v', lit: '#ffe2b0', schau: true }); soldier(152, 24, 60); haustuer(158, 34, 48, fl - 34, '#54412f', true); tuere(158, 34, 48, fl - 34); }
    else if (v === 'fabrik') { plaster(0, H, 236); R(0, fl - 14, W, 14, 'rgb(200,195,186)', false); P(c => c.rect(22, 16, 124, fl - 16), '#4d524c'); for (let q = 22; q < 146; q += 15) R(q, 16, 2, fl - 16, '#3a3e3a'); R(22, 16, 124, 5, '#2f332f');
      win(178, 28, 56, 64, { frame: '#59626a', fw: 3, mull: 'cross', trans: .5, lit: '#ffe2b0' }); }
    else if (v === 'modern') { plaster(0, H, 244); win(26, 28, 82, 81, { frame: '#4a4f54', fw: 3.4, mull: 'v', lit: '#ffe9c4', vorhang: true }); R(22, 109, 90, 3, '#8d9196'); haustuer(160, 30, 44, fl - 30, '#565b60', true); tuere(160, 30, 44, fl - 30); }   // raumhohes Fenster 2,2 m breit mit Vorhang, Haustür (vorher an jeder Achse eine 3 m breite blaue Scheibe)
    else { plaster(0, H, 236); win(20, 30, 90, 70, { frame: '#9aa0a6', mull: 'v', lit: '#ffe9c4' }); haustuer(160, 34, 44, fl - 34, '#4f555b', true); tuere(160, 34, 44, fl - 34); }
    R(0, fl, W, 3, 'rgba(0,0,0,.18)', false);
  } else {
    // ---------------------------------------------- Obergeschosse: zwei Achsen (x 0..128, 128..256), zwei Geschosse (y 0..128, 128..256)
    const per = (fn) => { for (const fy of floors) for (const ax of axes) fn(ax, fy, (ax / 128) + (fy / 128) * 2); };
    const litK = k => ['#ffd9a0', '#ffe2b4', '#fff0d8', '#ffe9c4'][k];   // jedes Fenster kann leuchten; welche an sind, wählt fensterMaske (Farben genähert)
    if (v === 'blech') blech();
    else if (v === 'putz' || v === 'romand' || v === 'mediterran' || v === 'riegel' || v === 'putz_glatt') {
      plaster(0, H, v === 'mediterran' ? 238 : 242);
      if (v === 'riegel') { const B = BEAM; per((ax, fy) => { R(ax, fy, 8, 128, B); R(ax, fy + 120, 128, 8, B); R(ax, fy, 128, 6, B); P(c => { c.moveTo(ax + 8, fy + 120); c.lineTo(ax + 30, fy + 6); }, B, true, 6); }); R(248, 0, 8, H, B); }
      per((ax, fy, k) => { const w = v === 'putz_glatt' ? 50 : v === 'romand' ? 40 : v === 'mediterran' ? 38 : 40, h = v === 'romand' || v === 'mediterran' ? 70 : v === 'putz_glatt' ? 62 : 58;
        win(ax + (128 - w) / 2, fy + (124 - h) / 2 - 2, w, h, { shut: VARIANT[v].sh ? SH : null, shutW: v === 'mediterran' ? 18 : 13, louver: v === 'mediterran' || v === 'romand', sill: v === 'romand' ? '#d3ccbd' : '#e4e0d6',
          surround: v === 'romand' ? '#d9d2c2' : null, sw: 4, mull: v === 'putz_glatt' ? 'v' : 'cross', lit: litK(k) }); });
      if (v !== 'riegel') R(0, 124, W, 3, 'rgba(0,0,0,.07)', false); }
    else if (v === 'altstadt' || v === 'bemalt' || v === 'gruenderzeit' || v === 'hotel') {
      plaster(0, H, v === 'hotel' ? 246 : 240);
      for (const fy of floors) if (v === 'bemalt') R(0, fy + 120, W, 5, '#b9853b'); else gurt(fy + (v === 'altstadt' ? 118 : 116), v === 'altstadt' ? 4 : 6);
      if (v === 'bemalt') { for (const fy of floors) for (let x = 3; x < W; x += 14) { R(x, fy + 121, 7, 3, '#7c2d22'); } R(0, 0, 10, H, '#c9a24a'); R(5, 0, 2, H, '#7c2d22'); }
      per((ax, fy, k) => { const w = v === 'hotel' ? 46 : 36, h = v === 'hotel' ? 74 : 70, x = ax + (128 - w) / 2, y = fy + 22;
        win(x, y, w, h, { surround: v === 'bemalt' ? ['#a8413a', '#3f6a5a', '#c48a2f', '#4b5f8a'][k] : v === 'gruenderzeit' ? '#d9d2c2' : '#cbc4b2', sw: v === 'bemalt' ? 7 : 5, sill: '#bdb5a3', frame: '#f7f6f1', mull: 'cross', trans: .35, lit: litK(k), arch: v === 'hotel' && fy === 0, shut: LAD ? SH : null, shutW: 17 });
        if (v === 'gruenderzeit') P(c => { c.moveTo(x - 10, y - 8); c.lineTo(x + w / 2, y - 22); c.lineTo(x + w + 10, y - 8); c.closePath(); }, '#d2cab8'); if (v === 'gruenderzeit') { g.strokeStyle = 'rgba(48,42,32,.45)'; g.lineWidth = .8; g.beginPath(); g.moveTo(x - 6.5, y - 9.4); g.lineTo(x + w / 2, y - 19.6); g.lineTo(x + w + 6.5, y - 9.4); g.closePath(); g.stroke(); linie(x - 10, y - 8, w + 20, .8, 'rgba(255,255,255,.35)'); VERL(x - 10, y - 7.2, w + 20, 3, .40); }
        if (v === 'hotel' || (v === 'gruenderzeit' && fy === 128)) { R(x - 14, y + h + 2, w + 28, 4, '#55595c'); for (let q = x - 14; q <= x + w + 14; q += 6) R(q, y + h - 14, 1.6, 16, '#55595c'); R(x - 14, y + h - 16, w + 28, 2, '#55595c'); }
        if (v === 'bemalt' && (k === 1 || k === 2)) { R(ax + 6, fy + 98, 22, 20, '#6d8a5c'); R(ax + 100, fy + 98, 22, 20, '#c06a3a'); } }); }
    else if (v === 'laube' || v === 'sandstein' || v === 'kalkstein') {
      ashlar(0, H, v === 'kalkstein' ? 18 : 21, v === 'kalkstein' ? 58 : 44); for (const fy of floors) gurt(fy + 115, 6);
      per((ax, fy, k) => { win(ax + 44, fy + 22, 40, 72, { surround: v === 'kalkstein' ? '#e8dcb6' : '#cfc7ad', sw: 6, sill: '#b6ae92', sillH: 4, frame: '#f2efe6', mull: 'cross', trans: .32, shut: v === 'kalkstein' ? SH : null, shutW: 14, louver: true, lit: litK(k) }); }); }
    else if (v === 'chalet') {
      boards(0, H, false, 12); for (const fy of floors) { R(0, fy + 112, W, 10, '#e9dcc0'); for (let x = 2; x < W; x += 10) P(c => { c.arc(x + 4, fy + 117, 3.2, 0, TAU); }, '#8a5a34'); }
      per((ax, fy, k) => { for (const dx of [22, 72]) { win(ax + dx, fy + 34, 34, 50, { frame: '#f4f0e6', fw: 3, mull: 'cross', shut: SH, shutW: 8, lit: k === 0 && dx === 22 ? '#ffd9a0' : null }); R(ax + dx - 4, fy + 86, 42, 8, '#7a4b2a'); for (let q = 0; q < 6; q++) P(c => c.arc(ax + dx + 4 + q * 7, fy + 84, 3, 0, TAU), q % 2 ? '#c8322a' : '#e04a3a'); } }); }
    else if (v === 'holz_hell' || v === 'scheune' || v === 'holz_dunkel') {
      boards(0, H, v !== 'holz_dunkel', v === 'holz_dunkel' ? 14 : v === 'scheune' ? 8 : 16);
      if (v === 'holz_dunkel') per((ax, fy, k) => { win(ax + 48, fy + 40, 32, 38, { frame: '#e6e0d2', fw: 3, mull: 'cross', lit: k === 0 ? '#ffd9a0' : null }); });
      else if (v === 'holz_hell') per((ax, fy, k) => { win(ax + 44, fy + 34, 40, 50, { frame: '#f3f0e8', fw: 3, mull: 'cross', shut: SH, shutW: 14, lit: litK(k) }); });
      else per((ax, fy, k) => { if (k === 1) win(ax + 50, fy + 52, 26, 22, { frame: '#4a3524', mull: 'none' }); }); }
    else if (v === 'schindel') {
      shingles(0, H); per((ax, fy, k) => { for (const dx of [10, 46, 82]) win(ax + dx, fy + 36, 32, 46, { frame: '#f6f3ec', fw: 3, mull: 'cross', trans: .3, lit: k === 0 && dx === 46 ? '#ffd9a0' : null }); R(ax + 6, fy + 86, 116, 4, '#e8e2d6'); }); }
    else if (v === 'engadin') {
      plaster(0, H, 247); per((ax, fy, k) => { win(ax + 51, fy + 46, 26, 30, { frame: '#e8e3d6', fw: 2, mull: 'cross', surround: '#dcd6c8', sw: 9, lit: litK(k) });
        P(c => { c.rect(ax + 34, fy + 28, 60, 66); }, '#8d8a82', true, 2); for (let q = 0; q < 5; q++) P(c => c.arc(ax + 40 + q * 12, fy + 24, 3, 0, TAU), '#8d8a82'); });
      for (let y = 0; y < H; y += 16) { R(0, y, 12, 8, '#9a978e'); R(244, y + 8, 12, 8, '#9a978e'); } }
    else if (v.startsWith('burg')) {   // Scharten und wenige kleine Fenster, versetzt (genähert); Gewände aus demselben Stein, etwas heller, Holzrahmen dunkel (vorher graue Gewände und weisse Rahmen: aus der Ferne weisse Punkte)
      if (v !== 'burg_ziegel') rubble(0, H); else bricks(0, H); const gew = (x, y, w, h) => { R(x, y, w, h, 'rgba(255,251,240,.30)', false); linie(x, y, w, .6, 'rgba(255,255,255,.35)'); linie(x + w, y, .7, h, 'rgba(38,33,26,.35)'); linie(x, y + h, w, .7, 'rgba(38,33,26,.45)'); };
      per((ax, fy, k) => { if (k === 0) { gew(ax + 56, fy + 29, 16, 50); win(ax + 61, fy + 34, 6, 40, { frame: '#3a352c', fw: 1, mull: 'none' }); } if (k === 3) { gew(ax + 48, fy + 35, 32, 42); win(ax + 53, fy + 40, 22, 32, { frame: '#5a4a39', fw: 2, mull: 'cross', lit: litK(k) }); } }); }
    else if (v === 'stein') {
      rubble(0, H); per((ax, fy, k) => { win(ax + 46, fy + 36, 34, 44, { frame: '#e2ddd2', fw: 3, mull: 'cross', surround: '#c6bfb0', sw: 5, shut: SH, shutW: 16, lit: litK(k) }); }); }
    else if (v === 'backstein') {
      bricks(0, H); for (const fy of floors) R(0, fy + 121, W, 5, '#d6cfc2');
      per((ax, fy, k) => { const x = ax + 40, y = fy + 26, w = 48, h = 72; soldier(x - 5, y - 11, w + 10); win(x, y, w, h, { frame: '#f2efe8', fw: 4, mull: 'cross', trans: .3, sill: '#d6cfc2', lit: litK(k) }); }); }
    else if (v === 'fabrik') {
      plaster(0, H, 238); for (const ax of axes) R(ax, 0, 10, H, 'rgb(222,218,208)', false);
      per((ax, fy, k) => { const x = ax + 22, y = fy + 18, w = 84, h = 90, arc = c => { c.moveTo(x, y + h); c.lineTo(x, y + 12); c.quadraticCurveTo(x + w / 2, y - 6, x + w, y + 12); c.lineTo(x + w, y + h); c.closePath(); };
        P(arc, '#34414b'); const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, 'rgba(170,205,230,.35)'); gr.addColorStop(.7, 'rgba(170,205,230,0)'); g.fillStyle = gr; g.beginPath(); arc(g); g.fill();
        if (litK(k)) { e.fillStyle = '#ffe2b0'; e.beginPath(); arc(e); e.fill(); }
        for (let q = x + 12; q < x + w; q += 12) R(q, y + 4, 2, h - 4, '#5d666e'); for (let q = y + 16; q < y + h; q += 12) R(x, q, w, 2, '#5d666e');
        P(c => { c.moveTo(x - 4, y + 12); c.quadraticCurveTo(x + w / 2, y - 12, x + w + 4, y + 12); }, '#cdc5b4', true, 5); R(x - 4, y + h, w + 8, 5, '#cdc5b4'); }); }
    else if (v === 'kirche') {
      plaster(0, H, 244); for (const ax of axes) { win(ax + 40, 36, 48, 190, { arch: true, frame: '#d6cfbf', fw: 3.5, mull: 'v', surround: '#d8d2c4', sw: 6, blei: true }); R(ax, 0, 6, H, 'rgba(0,0,0,.05)', false); } }
    else if (v === 'modern') {
      plaster(0, H, 245); per((ax, fy, k) => { win(ax + 27, fy + 20, 74, 84, { frame: '#3d4146', fw: 5, mull: 'v', lit: litK(k) }); R(ax + 23, fy + 106, 82, 5, '#8d9196'); }); }
    else { plaster(0, H, 236); per((ax, fy, k) => win(ax + 30, fy + 26, 68, 66, { frame: '#9aa0a6', mull: 'v', lit: litK(k) })); }
  }
  // feines Rauschen, dann Maske in den Alphakanal: Wandfläche 255, eigene Farbe 128
  const im = g.getImageData(0, 0, W * Q, H * Q), mm = m.getImageData(0, 0, W * Q, H * Q).data, D = im.data;
  for (let i = 0, p = 0; i < D.length; i += 4, p++) { const n = (h2(p % (W * Q) + v.length * 37, (p / (W * Q) | 0) + (ground ? 911 : 0)) - .5) * 9; D[i] = clamp(D[i] + n, 0, 255); D[i + 1] = clamp(D[i + 1] + n, 0, 255); D[i + 2] = clamp(D[i + 2] + n, 0, 255); D[i + 3] = mm[i] > 127 ? 255 : mm[i + 2] > 127 ? mm[i + 1] > 127 ? 64 : 40 : 128; }
  g.putImageData(im, 0, 0);
  const map = new THREE.CanvasTexture(cg); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.premultiplyAlpha = false;
  const em = new THREE.CanvasTexture(ce); em.colorSpace = THREE.SRGBColorSpace; em.wrapS = em.wrapT = THREE.RepeatWrapping; return { map, em };
}
// Material, das die Hausfarbe nur auf Wandflächen anwendet (Maske im Alphakanal der Kachel)
// Erdgeschosse: Achse der Tür in der gezeichneten Kachel (0 links, 1 rechts) und jede wievielte Kachel (6,8 m) die Tür behält; sonst steht dort die Fensterachse daneben.
// Stadthäuser mit Läden haben mehr Türen als Wohnhäuser (genähert). Ohne Eintrag (Laube, Hotel, Scheune, Fabrik): wie gezeichnet.
const ERD_TUER = { putz: [0, 3], putz_glatt: [0, 3], chalet: [0, 3], engadin: [0, 3], romand: [0, 3], riegel: [0, 3], riegel_dunkel: [0, 3], mediterran: [0, 3], schindel: [0, 3], schindel_holz: [0, 3], holz_hell: [0, 3], holz_dunkel: [0, 3], stein: [0, 3],
  sandstein: [1, 2], kalkstein: [1, 2], gruenderzeit: [1, 2], altstadt: [1, 2], altstadt_laeden: [1, 2], bemalt: [1, 2], backstein: [1, 2], burg: [0, 6], burg_ziegel: [0, 6], burg_kranz: [0, 6], stein_ohne: [0, 3], kirche: [1, 3], modern: [1, 3], industrie: [1, 4] };
/* tief: Öffnungen (Alpha 40) liegen so viele Meter hinter der Wand (0: flach, z. B. Atlas der Fassadenpläne, Handy). Der Blickstrahl wird bis zur Fensterebene verfolgt: Trifft er sie nicht mehr in
   der Öffnung, sieht man Sturz, Leibung oder Bank in der Farbe, die dort am Rand steht (Wand, Gewände oder Rahmen). laube: hinter dem 55 cm dicken Pfeiler ein 2,9 m tiefer Gang mit Boden, Decke, Schaufenster und Tür (genähert, nach Berner Lauben), nachts beleuchtet. */
function stilMaterial(map, em, raster = null, tuer = null, tief = 0, laube = false, glatt = null, schau = null) {     // raster: Fenster je Kachel (Spalten, Geschosse; dritter Wert 1: Kirche, ein Fenster über zwei Geschosse) für fensterMaske; ohne (Atlas der Fassadenpläne): Nachtfenster wie gezeichnet
  const m = new THREE.MeshLambertMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true }); if (coarse && !laube) tief = 0;
  m.onBeforeCompile = sh => { if (raster) fensterMaske(sh, raster);
    // Tür nur in jeder n-ten Kachel, je Wand versetzt; Ableitungen der ungeteilten Koordinate, damit an den Achsgrenzen keine Naht entsteht
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `float tMask = 1.0, tLicht = -1.0, tGl = 0.0, tGlas = 0.0; vec3 tFar = vec3(1.0, .80, .52); vec3 tHell = vec3(1.0);
      #ifdef USE_MAP
      vec2 tU = vMapUv${tief || tuer ? ', tX = dFdx(vMapUv), tY = dFdy(vMapUv)' : ''};
      ${glatt ? 'if (vMapUv.x < -256.0) { tGl = 1.0; vec2 ga = vec2(tU.x + 512.0, tU.y) / glR.zw; tU = glR.xy + mix(fract(ga), abs(fract(ga * .5) * 2.0 - 1.0), glM) * glR.zw; }' : ''}
      ${tuer ? `if (${tuer[0] ? 'fract(tU.x) >= .5' : 'fract(tU.x) < .5'} && tGl < .5 && mod(floor(tU.x) + floor(fract(sin(fSeed * 12.9898) * 43758.5453) * ${tuer[1]}.), ${tuer[1]}.) > .5) tU.x += ${tuer[0] ? '-.5' : '.5'};` : ''}
      vec4 sampledDiffuseColor = ${tief || tuer ? 'textureGrad(map, tU, tX, tY)' : 'texture2D(map, tU)'}; tMask = smoothstep(${laube ? '.20, .34' : '.6, .9'}, sampledDiffuseColor.a); float tD = length(vViewPosition);
      ${tief ? `float tOff = 1.0 - smoothstep(.27, .36, sampledDiffuseColor.a);
      if (tOff > .02 && tD < ${laube ? '260.0' : '70.0'}) { vec3 P = -vViewPosition, Px = dFdx(P), Py = dFdy(P), Ng = normalize(cross(Px, Py)), r1 = cross(Py, Ng), r2 = cross(Ng, Px); float det = dot(Px, r1); vec3 V = P / tD;
        vec2 dU = vec2(dot(r1 * tX.x + r2 * tY.x, V), dot(r1 * tX.y + r2 * tY.y, V)) / (det * max(-dot(V, Ng), .14));   // Verschiebung in der Kachel je Meter Tiefe
        float t1 = ${tief.toFixed(3)}${laube ? '' : ' * (1.0 - smoothstep(35.0, 70.0, tD))'}; vec2 q = tU + dU * t1; vec4 s1 = textureGrad(map, q, tX, tY);
        if (s1.a > .32) { float seite = step(textureGrad(map, vec2(tU.x, q.y), tX, tY).a, .32), h = mix(dU.y > 0.0 ? .42 : 1.0, .66, seite);   // Leibung (seitlich), Sturz oben dunkel, Bank unten hell
          float wand = smoothstep(.6, .9, s1.a); sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, mix(s1.rgb, vec3(.80, .79, .76), wand) * h, tOff); tMask = mix(tMask, wand, tOff); tLicht = 0.0; }
        else {${laube ? ` vec2 b = tU + dU * 3.45; vec3 c; float L = 0.0, wx = fract(b.x * 2.0), by = (b.y - .06) / .88;
          if (b.y > .94) { float f = clamp((.94 - tU.y) / max(b.y - tU.y, 1e-4), 0.0, 1.0); c = vec3(.52, .49, .43) * mix(.50, .30, f); L = .10; }                                   // Gewölbe
          else if (b.y < .06) { float f = clamp((tU.y - .06) / max(tU.y - b.y, 1e-4), 0.0, 1.0); vec2 pl = abs(fract((tU + (b - tU) * f) * vec2(12.0, 1.0) + vec2(0.0, f * 6.0)) - .5); c = vec3(.34, .33, .31) * mix(1.0, .42, f) * (1.0 - .18 * step(.46, max(pl.x, pl.y))); L = .06; }   // Bodenplatten
          else { float gx = smoothstep(.10, .11, wx) * (1.0 - smoothstep(.62, .63, wx)), gy = smoothstep(.13, .14, by) * (1.0 - smoothstep(.72, .73, by)), tx = smoothstep(.70, .71, wx) * (1.0 - smoothstep(.92, .93, wx)) * (1.0 - smoothstep(.74, .75, by));
            float rx = smoothstep(.125, .135, wx) * (1.0 - smoothstep(.595, .605, wx)) * smoothstep(.16, .17, by) * (1.0 - smoothstep(.69, .70, by)) * (1.0 - smoothstep(.006, .010, .012 - abs(wx - .365)));
            vec3 wand = vec3(.62, .58, .48) * (.86 + .14 * by), aus = mix(vec3(.30, .26, .20), vec3(.12, .14, .15), smoothstep(.2, .6, by)) * (.7 + .6 * fract(sin(floor(wx * 14.0) * 12.9 + floor(b.x * 2.0) * 7.7) * 43758.5));   // Auslage: unten Waren, oben dunkles Glas
            c = mix(wand, vec3(.16, .13, .10), gx * gy); c = mix(c, aus, rx); c = mix(c, vec3(.20, .13, .08), tx); c *= .40 * (1.0 - .35 * by); L = mix(.07, .42, rx); }
          float fern = smoothstep(90.0, 240.0, tD); c = mix(c, vec3(.13, .12, .10), fern); L = mix(L, .2, fern); sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, c, tOff); tLicht = L; ` : ` sampledDiffuseColor = s1; tU = q; ${tief && schau ? SCHAU_GLSL : ''} `}} }
      ${raster && !tuer && !laube && raster[1] === 2 ? `if (tD < 160.0 && tLicht < 0.0 && sampledDiffuseColor.a < .32) { vec2 rq = tU * vec2(${raster[0].toFixed(1)}, ${raster[1].toFixed(1)}), rl = fract(rq); float rh = fract(sin(dot(floor(rq), vec2(12.9898, 78.233)) + fSeed * 2.713) * 43758.5453), rn = 1.0 - smoothstep(80.0, 160.0, tD);
        float gl = (1.0 - smoothstep(.15, .21, dot(sampledDiffuseColor.rgb, vec3(.3, .6, .1)))) * rn, s = abs(rl.x - .5), v = step(.45, fract(rh * 7.31)) * smoothstep(0.0, .012, s - .045 - .075 * fract(rh * 13.7));   // jedes Fenster etwas anders: Räume heller oder dunkler, rund die Hälfte mit Vorhang an den Seiten (gestreut, genähert)
        sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb * mix(1.0, .55 + .8 * rh, gl), vec3(.34, .335, .32) * (.86 + .14 * sin(rl.x * 190.0)) * (.75 + .5 * fract(rh * 3.3)), gl * v * .8);
        tHell = mix(vec3(1.0), mix(vec3(1.0, .90, .74), vec3(1.0, .74, .46), fract(rh * 5.3)) * (.35 + .75 * fract(rh * 9.7)) * mix(1.0, .72, v) * (.75 + .4 * rl.y), rn); }` : ''}` : ''}   // tHell: nachts jedes Zimmer anders hell und anders warm, Vorhänge gedämpft
      diffuseColor *= sampledDiffuseColor; diffuseColor.a = opacity;
      #endif`)
      .replace('#include <color_fragment>', '#ifdef USE_COLOR\ndiffuseColor.rgb *= mix(vec3(1.0), vColor, tMask);\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('texture2D(emissiveMap, vEmissiveMapUv)', tief || tuer ? '(tLicht >= 0.0 ? vec4(tFar * tLicht, 1.0) : textureGrad(emissiveMap, tU, tX, tY) * vec4(tHell, 1.0))' : 'texture2D(emissiveMap, vEmissiveMapUv) * vec4(tHell * (1.0 - tGl), 1.0)'); if (tief) sh.fragmentShader = sh.fragmentShader.replace('fGlas = clamp(', 'fGlas = tGlas > .5 ? 1.0 : step(tLicht, -.5) * clamp('); if (raster) putzAlt(sh, 'tMask', raster[1] === 1 && !raster[2]);
    if (glatt) { sh.uniforms.glR = { value: new THREE.Vector4(...glatt.slice(0, 4)) }; sh.uniforms.glM = { value: new THREE.Vector2(glatt[4], glatt[5]) }; sh.fragmentShader = 'uniform vec4 glR; uniform vec2 glM;\n' + sh.fragmentShader; }
    if (tief && schau) { sh.uniforms.schauT = { value: schauTextur() }; sh.uniforms.sfR = { value: new THREE.Vector4(schau[0] / 256, 1 - (schau[1] + schau[3]) / 128, schau[2] / 256, schau[3] / 128) }; sh.fragmentShader = 'uniform sampler2D schauT; uniform vec4 sfR;\n' + sh.fragmentShader; } };
  m.customProgramCacheKey = () => 'stilmask5' + (glatt ? 'glatt' : '') + (tief && schau ? 'schau' : '') + (raster ? 'Fenster' + raster.join('x') : '') + (tuer ? 'Tuer' + tuer.join('x') : '') + (tief ? 'tief' + tief : '') + (laube ? 'laube' : ''); nightMats.push(m); return m;
}
/* Fensterlose Wände (Stufen zwischen Häusern, schmale Vorsprünge, niedrige Wandstücke über dem Erdgeschoss) zeigten einen 12 cm hohen Streifen der Kachel über die ganze Wand gedehnt:
   verwaschene dunkle Bänder. Jetzt holen sie einen fensterlosen Ausschnitt derselben Fassadenart im richtigen Massstab. Bildpunkte der Kachel [x, y, Breite, Höhe] (y nach unten, 256 = Breite),
   danach je Achse: 1 gespiegelt aneinandergesetzt, 0 wiederholt (Muster mit eigener Richtung oder Versatz). Kennzeichen in der Wandkoordinate: u = -512 + Meter / 6,8. */
const GLATT_U = -512, GLATT_OG = { putz: [-22, 2, 44, 120, 1, 1], riegel: [101, 0, 31, 128, 1, 0], altstadt: [-24, 8, 48, 106, 1, 1], bemalt: [123, 2, 10, 94, 1, 1], sandstein: [-36, 21, 72, 84, 1, 1], kalkstein: [-25, 18, 50, 90, 1, 1],
  chalet: [-10, .8, 20, 108, 1, 1], holz_hell: [0, 88, 256, 70, 0, 1], scheune: [0, 0, 160, 256, 0, 1], holz_dunkel: [-44, .8, 88, 252, 1, 1], schindel: [0, 91, 256, 70, 0, 0], engadin: [97, 0, 62, 256, 1, 1], stein: [-26, 0, 52, 256, 1, 1],
  backstein: [-21.333, 0, 42.667, 108.8, 0, 0], fabrik: [113, 0, 14, 256, 1, 1], kirche: [8, 0, 25, 256, 1, 1], burg: [-44, 0, 88, 256, 1, 1] };
GLATT_OG.blech = [0, 0, 256, 256, 0, 0]; const GLATT_EG = { putz: [80, 54, 1], schindel: [80, 48, 0], riegel: [80, 48, 1], laube: [116, 24, 1], sandstein: [117, 41, 1], altstadt: [120, 28, 1], kirche: [84, 62, 1], engadin: [115, 46, 1], hotel: [108, 18, 1], holz_hell: [80, 48, 0], scheune: [160, 112, 0],
  stein: [80, 60, 1], burg: [90, 80, 1], backstein: [117.333, 32, 0], fabrik: [149, 26, 1], modern: [132, 28, 1], industrie: [113, 45, 1] };
const GLATT_WIE = { burg_ziegel: ['backstein', 'backstein'], burg_kranz: ['burg', 'burg'], laube: ['sandstein', 'laube'], kalkstein: ['kalkstein', 'sandstein'], gruenderzeit: ['altstadt', 'sandstein'], hotel: ['altstadt', 'hotel'], altstadt_laeden: ['altstadt', 'altstadt'], bemalt: ['bemalt', 'altstadt'], riegel_dunkel: ['riegel', 'riegel'],
  schindel_holz: ['schindel', 'schindel'], holz_dunkel: ['holz_dunkel', 'stein'], chalet: ['chalet', 'putz'], stein_ohne: ['stein', 'stein'], modern: ['putz', 'modern'], industrie: ['putz', 'industrie'] };
function glattFeld(v, erd) { const w = (GLATT_WIE[v] || [v, v])[erd ? 1 : 0]; if (erd) { const [x, b, m] = GLATT_EG[w] || GLATT_EG.putz; return [x / 256, 0, b / 256, 1, m, 0]; } const [x, y, b, h, mx, my] = GLATT_OG[w] || GLATT_OG.putz; return [x / 256, 1 - (y + h) / 256, b / 256, h / 256, mx, my]; }
const _facCache = new Map(), _gfCache = new Map();
function facKey(v, shut) { return VARIANT[v] && VARIANT[v].sh ? v + '|' + shutQ(shut) : v; }
function facMatOf(key) { if (key === 'glashaus') return glhMat(); if (key === 'trafo') return trfMat(); if (key.startsWith('silo|')) return siloMat(+key[5]); if (domArt(key)) return domMat(key); if (palArt(key)) return palMat(key); if (key === 'kirche.teile') return kirMat(); let m = _facCache.get(key); if (!m) { const [v, s] = key.split('|'), V = VARIANT[v] || VARIANT.putz; if (v === 'block') m = blkMat(); else if (V.photo && typeof zFac !== 'undefined' && zFac[V.photo]) m = zFac[V.photo]; else { const t = drawFacade(v in VARIANT ? v : 'putz', s, false); m = stilMaterial(t.map, t.em, v === 'kirche' ? [2, 1, 1] : [2, 2], null, v === 'kirche' ? .3 : .16, false, glattFeld(v, false)); } _facCache.set(key, m); } return m; }
function gfMatOf(key) { if (domArt(key)) return domMat(key); if (palArt(key)) return palMat(key); let m = _gfCache.get(key); if (!m) { const [v, s] = key.split('|'), ph = VARIANT[v] && VARIANT[v].photo; if (ph === 1 || ph === 2) m = blkErdMat(ph === 2); else { const t = drawFacade(v in VARIANT ? v : 'putz', s, true); m = stilMaterial(t.map, t.em, [2, 1], ERD_TUER[v] || null, v === 'laube' ? .55 : .16, v === 'laube', glattFeld(v, true), SCHAU[v] || null); } _gfCache.set(key, m); } return m; }

/* ---------- Profile: Kanton (Raster 500 m), Bereiche (Kreise), Wahrzeichen (Gebäude-Rechteck) */
let STIL = null, KTRAS = null, KTW = 0, KTH = 0, KTX0 = 0, KTZ0 = 0, KTS = 500, LMGRID = new Map(), BEGRID = new Map();
const STILDEF = { fass: VDEF.slice(), putz: null, holz: [], stein: [], laeden: [], dach: [], id: 'grund' };
function compileProfile(p, parent) {
  const q = Object.assign({}, parent || STILDEF); q.fass = (parent || STILDEF).fass.slice();
  if (p.fassaden) TYKEYS.forEach((k, i) => { const f = p.fassaden[k]; if (Array.isArray(f)) { const ok = f.filter(v => VARIANT[v]); if (ok.length) q.fass[i] = ok.length > 1 ? ok : ok[0]; } else if (f && VARIANT[f]) q.fass[i] = f; });
  for (const k of ['putz', 'holz', 'stein', 'dach']) if (p[k] && p[k].length) q[k] = p[k].map(C3);
  if (p.laeden && p.laeden.length) q.laeden = p.laeden.slice();
  q.id = p.id || q.id; q.name = p.name || q.name; return q;
}
async function loadStil() {
  try {
    const [s, im, ki] = await Promise.all([getJSON('media/stil.json'), loadImage('media/kantone.png'), getJSON('media/kirchen.json').catch(() => [])]);
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, im.width, im.height).data; KTRAS = new Uint8Array(im.width * im.height); for (let i = 0; i < KTRAS.length; i++) KTRAS[i] = d[i * 4];
    KTW = im.width; KTH = im.height; KTX0 = s.raster.x0; KTZ0 = s.raster.z0; KTS = s.raster.step;
    const kt = {}; for (const [code, p] of Object.entries(s.kantone)) kt[code] = compileProfile(p, STILDEF);
    const be = s.bereiche.map(b => Object.assign(compileProfile(b, kt[b.kanton] || STILDEF), { x: b.x, z: b.z, r: b.r, nk: b.nk ? b.kanton : null }));
    for (const b of be) for (let i = Math.floor((b.x - b.r) / 2000); i <= Math.floor((b.x + b.r) / 2000); i++) for (let j = Math.floor((b.z - b.r) / 2000); j <= Math.floor((b.z + b.r) / 2000); j++) { const k = i + ',' + j; let a = BEGRID.get(k); if (!a) BEGRID.set(k, a = []); a.push(b); }
    for (const a of BEGRID.values()) a.sort((p, q) => p.r - q.r);
    for (const l of s.wahrzeichen) { l.wc = l.wand ? C3(l.wand) : null; l.dc = l.dach ? C3(l.dach) : null; l.gc = l.sockel ? C3(l.sockel) : null; for (let i = Math.floor(l.x0 / 100); i <= Math.floor(l.x1 / 100); i++) for (let j = Math.floor(l.z0 / 100); j <= Math.floor(l.z1 / 100); j++) { const k = i + ',' + j; let a = LMGRID.get(k); if (!a) LMGRID.set(k, a = []); a.push(l); } }
    kirchenLaden(ki);
    STIL = { kt, codes: s.codes, n: s.wahrzeichen.length };
  } catch (e) { STIL = null; }
}
// Kirchen und Kapellen (media/kirchen.json, pipeline/kirchen.py, OpenStreetMap): Fassade "kirche". Ein ausdrückliches Wahrzeichen auf demselben Gebäude hat Vorrang (fehlt ihm nur die
// Fassadenart, bekommt es sie). Steht höchstens 12 m daneben eine eingetragene Kirche (Turm und Schiff einzeln erfasst), gilt deren Wandfarbe, sonst heller Kalkputz (genähert).
function kirchenLaden(K) { const art = l => l.fassade === 'kirche' || domArt(l.fassade || ''); for (const [x0, z0, x1, z1, name] of K) { const l0 = landmarkAt((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0); if (l0 && l0.fassade) continue; let w = l0 && l0.wc;
    if (!w) { for (let i = Math.floor((x0 - 12) / 100); i <= Math.floor((x1 + 12) / 100) && !w; i++) for (let j = Math.floor((z0 - 12) / 100); j <= Math.floor((z1 + 12) / 100) && !w; j++) for (const l of LMGRID.get(i + ',' + j) || []) if (!l.auto && l.wc && art(l) && l.x0 - 12 < x1 && x0 - 12 < l.x1 && l.z0 - 12 < z1 && z0 - 12 < l.z1) { w = l.wc; break; } }
    w = w || C3('#eeeae1'); if (l0) { l0.fassade = 'kirche'; l0.wc = w; continue; } const l = { name: name || '', x0, z0, x1, z1, fassade: 'kirche', wc: w, dc: null, gc: null, auto: 1 };
    for (let i = Math.floor(x0 / 100); i <= Math.floor(x1 / 100); i++) for (let j = Math.floor(z0 / 100); j <= Math.floor(z1 / 100); j++) { const k = i + ',' + j; let a = LMGRID.get(k); if (!a) LMGRID.set(k, a = []); a.push(l); } } }
function kantonAt(x, z) { if (!STIL) return null; const i = Math.floor((x - KTX0) / KTS), j = Math.floor((z - KTZ0) / KTS), id = i >= 0 && j >= 0 && i < KTW && j < KTH ? KTRAS[j * KTW + i] : 0; return id ? STIL.codes[id] : null; }
function styleAt(x, z) {
  if (!STIL) return STILDEF;
  const code = kantonAt(x, z);
  // kleinster Kreis gewinnt; Regionen aus Kantonsdateien gelten nur im eigenen Kanton
  const a = BEGRID.get(Math.floor(x / 2000) + ',' + Math.floor(z / 2000)); if (a) for (const b of a) if ((x - b.x) ** 2 + (z - b.z) ** 2 < b.r * b.r && (!b.nk || !code || b.nk === code)) return b;
  return (code && STIL.kt[code]) || STILDEF;
}
// Wahrzeichen gehören genau zu einem Gebäude: gleiche Mitte und gleiche Ausdehnung wie in media/stil.json (aus denselben Daten berechnet)
function landmarkAt(x, z, w, d) { const a = LMGRID.get(Math.floor(x / 100) + ',' + Math.floor(z / 100)); if (!a) return null;
  for (const l of a) if (Math.abs((l.x0 + l.x1) / 2 - x) < 1.5 && Math.abs((l.z0 + l.z1) / 2 - z) < 1.5 && Math.abs(l.x1 - l.x0 - w) < 2.5 && Math.abs(l.z1 - l.z0 - d) < 2.5) return l; return null; }
function landmarkNear(x, z, r) { let best = null, bd = r; for (let i = Math.floor((x - r) / 100); i <= Math.floor((x + r) / 100); i++) for (let j = Math.floor((z - r) / 100); j <= Math.floor((z + r) / 100); j++) { const a = LMGRID.get(i + ',' + j); if (!a) continue;
    for (const l of a) { if (!l.name) continue; const d = Math.max(0, Math.hypot((l.x0 + l.x1) / 2 - x, (l.z0 + l.z1) / 2 - z) - Math.min(l.x1 - l.x0, l.z1 - l.z0) / 2); if (d < bd) { bd = d; best = l; } } } return best; }
// Aussehen eines Hauses: Fassadenart, Farbe der Obergeschosse und des Erdgeschosses (linear), Läden, Dachfarbe
const _stOut = { up: '', blk: -1, gf: '', cu: [1, 1, 1], cg: [1, 1, 1], roof: null, lm: null };
function houseStyle(ty, cx, cz, seed1, seed2, wallFallback, bw, bd) {
  const lm = bw ? landmarkAt(cx, cz, bw, bd) : null, st = styleAt(cx, cz);
  let v = lm && VARIANT[lm.fassade] ? lm.fassade : st.fass[ty] || VDEF[ty];
  if (typeof v !== 'string') v = v[Math.min(v.length - 1, (seed1 * 7.13 + seed2 * 3.71) % 1 * v.length | 0)];   // Mischung im Ort
  if (lm && v === 'stein' && !lm.laeden) v = 'stein_ohne';
  const V = VARIANT[v] || VARIANT.putz;
  // Listen sind nach Häufigkeit geordnet: vordere Einträge kommen öfter vor (s^1.5)
  const pick = (pal, s) => pal && pal.length ? pal[Math.min(pal.length - 1, Math.pow(s, 1.5) * pal.length | 0)] : null;
  const shut = lm && lm.laeden ? lm.laeden : pick(st.laeden, seed2);
  const colOf = mat => mat === 'putz' ? (pick(st.putz, seed1) || wallFallback) : mat === 'holz' ? (pick(st.holz, seed1) || C3(V.col || '#b48a5e')) : mat === 'ziegel' ? C3(V.col) : (pick(st.stein, seed1) || C3(V.col || '#aaa395'));
  // Erdgeschoss: eigene Farbe des Wahrzeichens ("sockel"), sonst wie die Obergeschosse bzw. das Material der Fassadenart
  let cu = lm && lm.wc ? lm.wc : colOf(V.mat), cg = lm && lm.gc ? lm.gc : lm && lm.wc && V.gm === V.mat ? lm.wc : colOf(V.gm);
  // Burgen: die Kachel aus Bruchstein mit ihren Fugen ist im Mittel um ein Drittel dunkler und gelber als die verputzte; die Wandfarbe ist aber am Foto samt Fugen bestimmt. Ausgleich je Farbkanal (gemessene Kachelmittel: Bruchstein .589 .559 .501, Putz .870 .854 .821)
  if (v === 'burg' || v === 'burg_kranz') { const h = c => c.map((q, i) => Math.min(1, q * [1.48, 1.53, 1.64][i])), gl = cg === cu; cu = h(cu); cg = gl ? cu : h(cg); }
  // zweites Wahrzeichen auf demselben (verschmolzenen) Haus: Farben und Adresspunkte für die geteilte Wand (src/c_zone.js b3Build)
  let sp = null;
  if (lm && lm.px !== undefined) { const a = LMGRID.get(Math.floor(cx / 100) + ',' + Math.floor(cz / 100)) || [];
    for (const l of a) if (l !== lm && l.px !== undefined && l.x0 === lm.x0 && l.z0 === lm.z0 && l.x1 === lm.x1 && l.z1 === lm.z1) {
      sp = { ax: lm.px, az: lm.pz, bx: l.px, bz: l.pz, ta: lm.ta || 0, tg: lm.tg || null, cu: l.wc || cu, cg: l.gc || (l.wc && V.gm === V.mat ? l.wc : cg) }; break; } }
  // Wohnblöcke und Büros: Bauart als Ebene des Texturstapels (src/bloecke.js)
  const blk = V.photo === 1 || V.photo === 2; _stOut.blk = !blk ? -1 : lm ? (V.photo === 1 ? 0 : 4) : blkEbene(V.photo === 2, cx, cz, seed1, seed2, bw ? Math.min(bw, bd) : 20);
  _stOut.up = blk ? 'block' : domArt(v) ? v + '|' + (lm && lm.wand || V.col) : facKey(v, shut); _stOut.gf = domArt(v) ? _stOut.up : facKey(v, shut); _stOut.cu = cu; _stOut.cg = cg; _stOut.roof = lm && lm.dc ? lm.dc : pick(st.dach, seed2); _stOut.lm = lm; _stOut.sp = sp; return _stOut;
}
