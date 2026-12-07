/* ============================================================ Pilot Fläcke Beromünster: Häuser am Mittleren Fläckenbrunnen
   Form, Höhe und Dach bleiben aus swissBUILDINGS3D (r/*.b3z, Renderer b3Build). Nur die Strassenwand der Pilothäuser bekommt statt der
   wiederholten Kachel eine eigene, massstäbliche Fassade: Fenster je Geschoss, Läden, Gewände, Gesimse, Schaufenster, Türen und Schriften
   nach Fotos (pilot/flaecke.json, Herkunft je Teil im Feld beleg; Quellen in pilot/QUELLEN.md). Gezeichnet wird auf eine Leinwand, Gesimse,
   Bänke, Läden und Gewände stehen zusätzlich als flache Körper vor der Wand. Fehlt die Datei, bleibt alles wie bisher. */
let PILOT = null;
const pilotBereit = (typeof fetch === 'function' ? fetch('pilot/flaecke.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => {
  PILOT = d && d.v === 1 ? d : null; if (!PILOT) return null;
  for (const h of PILOT.haeuser) { const [ax, az, bx, bz] = h.wand, L = Math.hypot(bx - ax, bz - az); h.L = L; h.ux = (bx - ax) / L; h.uz = (bz - az) / L; h.mx = (ax + bx) / 2; h.mz = (az + bz) / 2; }
  // schon gebaute Gebäudekacheln in der Nähe neu bauen
  if (typeof regions !== 'undefined') for (const R of regions.values()) if (R.b3) for (const C of R.b3.ch) if (C.ms && Math.hypot(C.x - PILOT.mitte[0], C.z - PILOT.mitte[1]) < PILOT.radius + 400) C.lod = 0;
  return PILOT; });
// Pilothaus zu einem Gebäude (Rechteck in Weltkoordinaten) und Index seiner Strassenwand; sonst null
function pilotHaus(xa, xb, za, zb, U, e0, nE, x0, z0) { if (!PILOT) return null; const cx = (xa + xb) / 2, cz = (za + zb) / 2; if (Math.hypot(cx - PILOT.mitte[0], cz - PILOT.mitte[1]) > PILOT.radius + 40) return null;
  for (const h of PILOT.haeuser) { if (h.mx < xa - 1 || h.mx > xb + 1 || h.mz < za - 1 || h.mz > zb + 1) continue; const [ax, az, bx, bz] = h.wand;
    for (let i = 0; i < nE; i++) { const a = U[e0 + i * 2], b = U[e0 + i * 2 + 1], px = B3X[a] + x0, pz = B3Z[a] + z0, qx = B3X[b] + x0, qz = B3Z[b] + z0;
      if (Math.hypot(px - ax, pz - az) < .35 && Math.hypot(qx - bx, qz - bz) < .35) return { h, ei: i }; } }
  return null; }
const _pilotTex = new Map();
// Oberkante der Wand entlang der Strassenwand: Dachfläche des Gebäudes knapp hinter der Wand (Giebel und Quergiebel aus swissBUILDINGS3D)
function pilotProfil(U, t0, nT, ax, az, ux, uz, L, ya, yb) {
  const nx = -uz, nz = ux, top = s => { const x = ax + ux * s - nx * .08, z = az + uz * s - nz * .08; let best = -1e9;
    for (let i = 0; i < nT; i++) { const a = U[t0 + i * 3], b = U[t0 + i * 3 + 1], c = U[t0 + i * 3 + 2], x1 = B3X[a], z1 = B3Z[a], x2 = B3X[b], z2 = B3Z[b], x3 = B3X[c], z3 = B3Z[c], d = (z2 - z3) * (x1 - x3) + (x3 - x2) * (z1 - z3); if (Math.abs(d) < 1e-6) continue;
      const l1 = ((z2 - z3) * (x - x3) + (x3 - x2) * (z - z3)) / d, l2 = ((z3 - z1) * (x - x3) + (x1 - x3) * (z - z3)) / d, l3 = 1 - l1 - l2; if (l1 < -.002 || l2 < -.002 || l3 < -.002) continue;
      const y = l1 * B3Y[a] + l2 * B3Y[b] + l3 * B3Y[c]; if (y > best) best = y; }
    return best > -1e8 ? best : ya + (yb - ya) * s / L; };
  const P = []; let ps = 0, py = top(.02); P.push([0, py]);
  for (let s = .2; s < L + .1; s += .2) { const q = Math.min(s, L - .02), y = top(q);
    if (Math.abs(y - py) > .45) { let lo = ps, hi = q; for (let k = 0; k < 8; k++) { const m = (lo + hi) / 2; if (Math.abs(top(m) - py) < .25) lo = m; else hi = m; } P.push([lo, py], [hi, top(hi)]); }   // senkrechter Sprung (Quergiebel)
    P.push([q === L - .02 ? L : q, y]); ps = q; py = y; if (q >= L - .02) break; }
  return P; }
// Leinwand der Fassade: u 0..L, Höhe über Trottoir -0.6..top; Leuchtbild für die Nacht
function pilotLeinwand(h, prof, base) {
  const ppm = 64, ymax = Math.max(...prof.map(p => p[1])) - base + .15, W = Math.min(1024, Math.ceil(h.L * ppm)), Hc = Math.min(1280, Math.ceil((ymax + .6) * ppm)), kx = W / h.L, ky = Hc / (ymax + .6);
  const cv = document.createElement('canvas'), ce = document.createElement('canvas'); cv.width = ce.width = W; cv.height = ce.height = Hc; const g = cv.getContext('2d'), e = ce.getContext('2d'); e.fillStyle = '#000'; e.fillRect(0, 0, W, Hc);
  const X = u => u * kx, Y = y => (ymax - y) * ky, R = (u0, y0, u1, y1, c) => { g.fillStyle = c; g.fillRect(X(u0), Y(y1), X(u1) - X(u0), Y(y0) - Y(y1)); };
  g.fillStyle = h.wandfarbe; g.fillRect(0, 0, W, Hc);
  { const im = g.getImageData(0, 0, W, Hc), D = im.data; for (let i = 0, p = 0; i < D.length; i += 4, p++) { const n = (h2(p % W + 17, (p / W | 0) + 5) - .5) * 10 + (h2((p % W >> 3) + 3, (p / W | 0) >> 3) - .5) * 6; D[i] = clamp(D[i] + n, 0, 255); D[i + 1] = clamp(D[i + 1] + n, 0, 255); D[i + 2] = clamp(D[i + 2] + n, 0, 255); } g.putImageData(im, 0, 0); }
  const lit = (u0, y0, u1, y1, k) => { e.fillStyle = k; e.fillRect(X(u0), Y(y1), X(u1) - X(u0), Y(y0) - Y(y1)); };
  const glas = (u0, y0, u1, y1, arch) => { const path = c => { c.beginPath(); if (arch) { const r = (u1 - u0) / 2; c.moveTo(X(u0), Y(y0)); c.lineTo(X(u0), Y(y1 - r)); c.arc(X(u0 + r), Y(y1 - r), r * kx, Math.PI, 0); c.lineTo(X(u1), Y(y0)); c.closePath(); } else c.rect(X(u0), Y(y1), X(u1) - X(u0), Y(y0) - Y(y1)); };
    g.fillStyle = '#2c363d'; path(g); g.fill(); const gr = g.createLinearGradient(X(u0), Y(y1), X(u1), Y(y0)); gr.addColorStop(0, 'rgba(185,212,232,.5)'); gr.addColorStop(.45, 'rgba(185,212,232,.06)'); gr.addColorStop(1, 'rgba(255,255,255,.12)'); g.fillStyle = gr; path(g); g.fill(); return path; };
  const linie = (u0, y0, u1, y1, w, c) => { g.strokeStyle = c; g.lineWidth = Math.max(1, w * kx); g.beginPath(); g.moveTo(X(u0), Y(y0)); g.lineTo(X(u1), Y(y1)); g.stroke(); };
  const fugen = (u0, u1, y0, y1, a, c) => { for (let y = y0 + a; y < y1 - .02; y += a) { linie(u0, y, u1, y, .025, c); linie(u0, y - .03, u1, y - .03, .015, 'rgba(255,255,255,.18)'); } };
  for (const t of h.teile) {
    if (t.art === 'flaeche') R(t.u0, t.y0, t.u1, t.y1, t.farbe);
    else if (t.art === 'fugen') fugen(t.u0, t.u1, t.y0, t.y1, t.abstand, t.farbe);
    else if (t.art === 'band') { R(t.u0, t.y, t.u1, t.y + t.h, t.farbe); linie(t.u0, t.y + t.h, t.u1, t.y + t.h, .02, 'rgba(255,255,255,.35)'); linie(t.u0, t.y, t.u1, t.y, .03, 'rgba(0,0,0,.28)'); }
    else if (t.art === 'pilaster') for (const [u0, u1] of t.u) { R(u0, t.y0, u1, t.y1, t.farbe); linie(u0 + .01, t.y0, u0 + .01, t.y1, .02, 'rgba(255,255,255,.3)'); linie(u1 - .01, t.y0, u1 - .01, t.y1, .025, 'rgba(0,0,0,.18)'); }
    else if (t.art === 'schaufenster') { R(t.u0 - .06, t.y0 - .1, t.u1 + .06, t.y1 + .06, t.rahmen); glas(t.u0, t.y0, t.u1, t.y1);
      g.fillStyle = 'rgba(255,236,205,.16)'; for (let k = 0; k < 3; k++) { const y = t.y0 + .25 + k * .42; g.fillRect(X(t.u0 + .1), Y(y + .05), X(t.u1 - .1) - X(t.u0 + .1), 2); }   // Auslage angedeutet
      if (t.staebe) for (let u = t.u0 + t.staebe; u < t.u1 - .03; u += t.staebe) linie(u, t.y0, u, t.y1, .012, 'rgba(210,214,218,.7)');
      lit(t.u0, t.y0, t.u1, t.y1, '#ffe2b0'); }
    else if (t.art === 'tuer') { const G = t.gewaende; if (G) R(t.u0 - G.b, t.y0, t.u1 + G.b, t.y1 + G.b, G.farbe);
      if (t.volute) { const c = (t.u0 + t.u1) / 2, w = (t.u1 - t.u0) / 2 + (G ? G.b : .2), y1 = t.y1 + (G ? G.b : 0); g.fillStyle = t.volute.farbe; g.beginPath(); g.moveTo(X(c - w - .05), Y(y1)); g.lineTo(X(c - w - .05), Y(y1 + .25)); g.quadraticCurveTo(X(c - w * .4), Y(t.volute.y1 + .05), X(c), Y(t.volute.y1)); g.quadraticCurveTo(X(c + w * .4), Y(t.volute.y1 + .05), X(c + w + .05), Y(y1 + .25)); g.lineTo(X(c + w + .05), Y(y1)); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(60,50,40,.45)'; g.lineWidth = 1.5; for (const sg of [-1, 1]) { g.beginPath(); g.arc(X(c + sg * w * .55), Y(y1 + .3), .11 * kx, 0, TAU); g.stroke(); } }
      if (t.glas) { R(t.u0, t.y0, t.u1, t.y1, t.farbe); const n = t.fluegel || 1, fw = .07, wd = (t.u1 - t.u0) / n; for (let k = 0; k < n; k++) { const a = t.u0 + k * wd + fw, b = t.u0 + (k + 1) * wd - fw; glas(a, t.y0 + .12, b, t.y1 - fw); lit(a, t.y0 + .12, b, t.y1 - fw, '#ffdcaa');
          if (t.sprossen) { const [sc, sr] = t.sprossen; for (let q = 1; q < sc; q++) linie(a + (b - a) * q / sc, t.y0 + .12, a + (b - a) * q / sc, t.y1 - fw, .03, t.farbe); for (let q = 1; q < sr; q++) linie(a, t.y0 + .12 + (t.y1 - fw - t.y0 - .12) * q / sr, b, t.y0 + .12 + (t.y1 - fw - t.y0 - .12) * q / sr, .03, t.farbe); } } }
      else { R(t.u0, t.y0, t.u1, t.y1, t.farbe); const n = t.fluegel || 1, wd = (t.u1 - t.u0) / n; for (let k = 0; k < n; k++) { const a = t.u0 + k * wd, b = a + wd; g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = Math.max(1, .025 * kx); g.strokeRect(X(a + .08), Y(t.y1 - .1), X(b - .08) - X(a + .08), Y(t.y0 + .15) - Y(t.y1 - .1));
          if (t.rauten) { const cx = (a + b) / 2, hw = (b - a) / 2 - .12; for (const [yc, hh] of [[t.y0 + .55, .4], [t.y0 + 1.5, .5]]) { g.beginPath(); g.moveTo(X(cx), Y(yc + hh)); g.lineTo(X(cx + hw), Y(yc)); g.lineTo(X(cx), Y(yc - hh)); g.lineTo(X(cx - hw), Y(yc)); g.closePath(); g.stroke(); } g.fillStyle = '#5b3d1f'; g.beginPath(); g.arc(X(cx), Y(t.y0 + 1.05), .05 * kx, 0, TAU); g.fill(); } }
        if (n > 1) linie((t.u0 + t.u1) / 2, t.y0, (t.u0 + t.u1) / 2, t.y1, .02, 'rgba(0,0,0,.5)'); } }
    else if (t.art === 'schrift') { const px = t.h * ky / .7, n = t.text.length; g.font = `600 ${px}px ${t.font === 'serif' ? "'Cinzel','Trajan Pro',Georgia,'Times New Roman',serif" : "'Frutiger','Helvetica Neue',Arial,sans-serif"}`; g.textBaseline = 'alphabetic';
      const w0 = g.measureText(t.text).width, ziel = X(t.u1) - X(t.u0), sp = n > 1 ? Math.max(0, (ziel - w0) / (n - 1)) : 0, sc = Math.min(1, ziel / w0);
      let x = X(t.u0); g.save(); g.translate(x, Y(t.y)); g.scale(sc, 1); x = 0;
      for (const ch of t.text) { const w = g.measureText(ch).width; g.fillStyle = 'rgba(0,0,0,.35)'; g.fillText(ch, x + 1.2, 1.2); if (t.hell) { const gr = g.createLinearGradient(0, -px * .7, 0, 0); gr.addColorStop(0, t.hell); gr.addColorStop(.55, t.farbe); gr.addColorStop(1, t.farbe); g.fillStyle = gr; } else g.fillStyle = t.farbe; g.fillText(ch, x, 0); x += w + sp / sc; }
      g.restore(); }
    else if (t.art === 'schild') { R(t.u0, t.y0, t.u1, t.y1, t.farbe); if (t.rand) { g.strokeStyle = t.rand; g.lineWidth = 1; g.strokeRect(X(t.u0), Y(t.y1), X(t.u1) - X(t.u0), Y(t.y0) - Y(t.y1)); }
      if (t.kreuz) { const cu = (t.u0 + t.u1) / 2, cy = (t.y0 + t.y1) / 2, a = (t.u1 - t.u0) * .32, b = a / 3; R(cu - b, cy - a, cu + b, cy + a, t.kreuz); R(cu - a, cy - b, cu + a, cy + b, t.kreuz); }
      if (t.text) { g.fillStyle = t.textfarbe || '#333'; g.font = `700 ${(t.y1 - t.y0) * ky * .85}px Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t.text, X((t.u0 + t.u1) / 2), Y((t.y0 + t.y1) / 2)); g.textAlign = 'left'; } }
    else if (t.art === 'rohr') { R(t.u - .05, t.y0, t.u + .05, t.y1, t.farbe); linie(t.u - .03, t.y0, t.u - .03, t.y1, .015, 'rgba(255,255,255,.3)'); for (let y = t.y0 + 1; y < t.y1; y += 2) R(t.u - .07, y, t.u + .07, y + .05, '#5f6264'); }
    else if (t.art === 'lunette') { const cu = t.u, cy = t.y, r = t.r; g.fillStyle = t.gewaende; g.beginPath(); g.arc(X(cu), Y(cy), (r + .1) * kx, Math.PI, 0); g.closePath(); g.fill();
      g.fillStyle = '#2c363d'; g.beginPath(); g.arc(X(cu), Y(cy), r * kx, Math.PI, 0); g.closePath(); g.fill(); g.strokeStyle = t.rahmen; g.lineWidth = Math.max(1.5, .05 * kx); g.beginPath(); g.arc(X(cu), Y(cy), r * kx, Math.PI, 0); g.closePath(); g.stroke();
      g.beginPath(); g.arc(X(cu), Y(cy), r * .35 * kx, Math.PI, 0); g.stroke(); for (let k = 1; k < 5; k++) { const a = Math.PI + k * Math.PI / 5; g.beginPath(); g.moveTo(X(cu) + Math.cos(a) * r * .35 * kx, Y(cy) + Math.sin(a) * r * .35 * kx); g.lineTo(X(cu) + Math.cos(a) * r * kx, Y(cy) + Math.sin(a) * r * kx); g.stroke(); }
      R(cu - r - .12, cy - .1, cu + r + .12, cy, t.gewaende); }
    else if (t.art === 'ortgang') { g.strokeStyle = t.farbe; g.lineWidth = t.h * ky; g.beginPath(); let on = false; for (const [s, y] of prof) { if (s < t.u0 - .01 || s > t.u1 + .01) continue; const yy = Y(y - base - t.h / 2); if (!on) { g.moveTo(X(s), yy); on = true; } else g.lineTo(X(s), yy); } g.stroke(); }
    else if (t.art === 'fenster') { const G = t.gewaende, gb = G ? G.b : 0, li = new Set(t.licht || []);
      t.u.forEach((uc, k) => { const u0 = uc - t.b / 2, u1 = uc + t.b / 2, y0 = t.y0, y1 = t.y0 + t.h;
        if (t.verdachung) R(u0 - gb - .1, y1 + gb, u1 + gb + .1, y1 + gb + t.verdachung.h, t.verdachung.farbe);
        if (t.bank) R(u0 - gb - .05, y0 - gb - t.bank.h, u1 + gb + .05, y0 - gb, t.bank.farbe);
        if (G) { g.fillStyle = G.farbe; if (t.bogen) { const r = t.b / 2 + gb; g.beginPath(); g.moveTo(X(u0 - gb), Y(y0 - gb)); g.lineTo(X(u0 - gb), Y(y1 - t.b / 2)); g.arc(X(uc), Y(y1 - t.b / 2), r * kx, Math.PI, 0); g.lineTo(X(u1 + gb), Y(y0 - gb)); g.closePath(); g.fill(); } else R(u0 - gb, y0 - gb, u1 + gb, y1 + gb, G.farbe); }
        if (t.laeden) { const L_ = t.laeden, lb = L_.b; for (const [a, b] of [[u0 - gb - lb - .02, u0 - gb - .02], [u1 + gb + .02, u1 + gb + lb + .02]]) { R(a, y0, b, y1, L_.farbe);
          g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 1; g.strokeRect(X(a) + .5, Y(y1) + .5, X(b) - X(a) - 1, Y(y0) - Y(y1) - 1);
          if (L_.typ === 'jalousie') { for (let y = y0 + .08; y < y1 - .06; y += .06) linie(a + .05, y, b - .05, y, .012, 'rgba(0,0,0,.3)'); linie(a + .03, (y0 + y1) / 2, b - .03, (y0 + y1) / 2, .03, 'rgba(0,0,0,.25)'); }
          else { g.strokeRect(X(a + .07), Y(y1 - .07), X(b - .07) - X(a + .07), Y(y0 + .07) - Y(y1 - .07)); if (L_.ornament) { const cu = (a + b) / 2, cy = y1 - (y1 - y0) * .33, s = (b - a) * .32;   // Ährenzeichen (Fischer): Raute mit Ähre
              g.fillStyle = L_.ornament; g.beginPath(); g.moveTo(X(cu), Y(cy + s)); g.lineTo(X(cu + s * .7), Y(cy)); g.lineTo(X(cu), Y(cy - s)); g.lineTo(X(cu - s * .7), Y(cy)); g.closePath(); g.fill(); g.fillStyle = L_.farbe; for (let q = 0; q < 3; q++) { g.beginPath(); g.ellipse(X(cu), Y(cy + s * .45 - q * s * .38), s * .16 * kx, s * .22 * ky, 0, 0, TAU); g.fill(); } } } } }
        const parts = t.doppel ? [[u0, uc - .06], [uc + .06, u1]] : [[u0, u1]];
        if (t.doppel) R(uc - .06, y0, uc + .06, y1, G ? G.farbe : t.rahmen);
        for (const [a, b] of parts) { const path = glas(a, y0, b, y1, t.bogen);
          if (y1 - y0 > .9 && !t.gitter) { g.save(); path(g); g.clip(); g.fillStyle = 'rgba(238,236,230,.32)'; g.fillRect(X(a), Y(y0 + (y1 - y0) * .62), X(b) - X(a), Y(y0) - Y(y0 + (y1 - y0) * .62)); g.restore(); }   // Vorhang angedeutet
          if (li.has(k)) lit(a, y0, b, y1, k % 2 ? '#ffe3b5' : '#ffd49a');
          const fw = .055; g.strokeStyle = t.rahmen; g.lineWidth = Math.max(1.5, fw * kx); path(g); g.stroke(); linie((a + b) / 2, y0, (a + b) / 2, y1 - (t.bogen ? (b - a) / 2 : 0), .05, t.rahmen);
          const [sc, sr] = t.sprossen || [2, 2], top = t.bogen ? y1 - (b - a) / 2 : y1; for (let q = 1; q < sc; q++) if (q * 2 !== sc) linie(a + (b - a) * q / sc, y0, a + (b - a) * q / sc, top, .022, t.rahmen); for (let q = 1; q < sr; q++) linie(a, y0 + (top - y0) * q / sr, b, y0 + (top - y0) * q / sr, .022, t.rahmen);
          linie(a, y0 + .02, b, y0 + .02, .04, 'rgba(0,0,0,.25)'); }
        if (t.gitter) { for (let u = u0 + .09; u < u1; u += .19) linie(u, y0, u, y1, .022, t.gitter); for (let y = y0 + .15; y < y1; y += .3) linie(u0, y, u1, y, .022, t.gitter); g.strokeStyle = t.gitter; g.lineWidth = 2; g.strokeRect(X(u0), Y(y1), X(u1) - X(u0), Y(y0) - Y(y1)); }
        if (t.balkonett) { const yb = y0 + .1, yt = y0 + .45; linie(u0 + .05, yt, u1 - .05, yt, .03, t.balkonett); linie(u0 + .05, yb, u1 - .05, yb, .025, t.balkonett); for (let u = u0 + .1; u < u1 - .05; u += .09) linie(u, yb, u, yt, .012, t.balkonett);
          g.strokeStyle = t.balkonett; g.lineWidth = 1.5; for (const c of [uc - t.b * .22, uc + t.b * .22]) { g.beginPath(); g.arc(X(c), Y((yb + yt) / 2), .08 * kx, 0, TAU); g.stroke(); } } }); } }
  // Sockel leicht verschmutzt, unter Gesimsen Schatten
  const gr = g.createLinearGradient(0, Y(.6), 0, Y(-.6)); gr.addColorStop(0, 'rgba(40,35,30,0)'); gr.addColorStop(1, 'rgba(40,35,30,.28)'); g.fillStyle = gr; g.fillRect(0, Y(.6), W, Y(-.6) - Y(.6));
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  const em = new THREE.CanvasTexture(ce); em.colorSpace = THREE.SRGBColorSpace; em.wrapS = em.wrapT = THREE.ClampToEdgeWrapping;
  const m = new THREE.MeshLambertMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0 }); nightMats.push(m); return { m, ymax, cv };
}
// Fassade der Strassenwand in o (pos, nor, uv, idx): Wandfläche bis zur Dachkante, davor Gesimse, Bänke, Läden, Gewände und Rahmen als flache Körper
function pilotFassade(o, h, U, t0, nT, ax, az, qx, qz, ya, yb, bot, base) {
  const L = h.L, ux = (qx - ax) / Math.hypot(qx - ax, qz - az), uz = (qz - az) / Math.hypot(qx - ax, qz - az), nx = -uz, nz = ux, prof = pilotProfil(U, t0, nT, ax, az, ux, uz, L, ya, yb);
  let T = _pilotTex.get(h.id); if (!T) _pilotTex.set(h.id, T = pilotLeinwand(h, prof, base)); h._mat = T.m; const Hy = T.ymax + .6, V = y => clamp((y - base + .6) / Hy, 0, 1);
  const n1 = nx * 127 | 0, n3 = nz * 127 | 0, P = (s, d) => [ax + ux * s + nx * d, az + uz * s + nz * d];
  const quad = (A, B, C, D, uvA, uvB, uvC, uvD, nn) => { const k = o.pos.length / 3; o.pos.push(...A, ...B, ...C, ...D); for (let i = 0; i < 4; i++) o.nor.push(...nn); o.uv.push(...uvA, ...uvB, ...uvC, ...uvD); o.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  // Wandfläche: Streifen zwischen Boden und Dachkante
  for (let i = 1; i < prof.length; i++) { const [s0, y0] = prof[i - 1], [s1, y1] = prof[i]; if (s1 - s0 < .005) continue; const [x0, z0] = P(s0, 0), [x1, z1] = P(s1, 0);
    quad([x0, bot, z0], [x1, bot, z1], [x1, y1, z1], [x0, y0, z0], [s0 / L, V(bot)], [s1 / L, V(bot)], [s1 / L, V(y1)], [s0 / L, V(y0)], [n1, 0, n3]); }
  // flache Körper: Quader von s0..s1, y0..y1 (über Trottoir), Tiefe d vor der Wand; alle Flächen nehmen die Leinwand an ihrer Lage
  const quader = (s0, s1, y0, y1, d) => { if (s1 <= s0 || y1 <= y0 || !(d > 0)) return; s0 = clamp(s0, 0, L); s1 = clamp(s1, 0, L); const Y0 = base + y0, Y1 = base + y1, [a0, b0] = P(s0, 0), [a1, b1] = P(s1, 0), [c0, e0] = P(s0, d), [c1, e1] = P(s1, d), u0 = s0 / L, u1 = s1 / L, v0 = V(Y0), v1 = V(Y1);
    quad([c0, Y0, e0], [c1, Y0, e1], [c1, Y1, e1], [c0, Y1, e0], [u0, v0], [u1, v0], [u1, v1], [u0, v1], [n1, 0, n3]);                                                     // vorne
    quad([c0, Y1, e0], [c1, Y1, e1], [a1, Y1, b1], [a0, Y1, b0], [u0, v1], [u1, v1], [u1, v1], [u0, v1], [0, 127, 0]);                                                    // oben
    quad([a0, Y0, b0], [a1, Y0, b1], [c1, Y0, e1], [c0, Y0, e0], [u0, v0], [u1, v0], [u1, v0], [u0, v0], [0, -127, 0]);                                                   // unten
    quad([a0, Y0, b0], [c0, Y0, e0], [c0, Y1, e0], [a0, Y1, b0], [u0, v0], [u0, v0], [u0, v1], [u0, v1], [-ux * 127 | 0, 0, -uz * 127 | 0]);                              // Seiten
    quad([c1, Y0, e1], [a1, Y0, b1], [a1, Y1, b1], [c1, Y1, e1], [u1, v0], [u1, v0], [u1, v1], [u1, v1], [ux * 127 | 0, 0, uz * 127 | 0]); };
  for (const t of h.teile) {
    if (t.art === 'band') quader(t.u0, t.u1, t.y, t.y + t.h, t.tiefe);
    else if (t.art === 'pilaster') for (const [u0, u1] of t.u) quader(u0, u1, t.y0, t.y1, t.tiefe);
    else if (t.art === 'flaeche' && t.relief) quader(t.u0, t.u1, t.y0, t.y1, t.relief);
    else if (t.art === 'rohr') quader(t.u - .05, t.u + .05, t.y0, t.y1, .09);
    else if (t.art === 'tuer' && t.gewaende) { const G = t.gewaende; quader(t.u0 - G.b, t.u0, t.y0, t.y1 + G.b, G.tiefe); quader(t.u1, t.u1 + G.b, t.y0, t.y1 + G.b, G.tiefe); quader(t.u0, t.u1, t.y1, t.y1 + G.b, G.tiefe); }
    else if (t.art === 'fenster') { const G = t.gewaende, gb = G ? G.b : 0;
      for (const uc of t.u) { const u0 = uc - t.b / 2, u1 = uc + t.b / 2, y0 = t.y0, y1 = t.y0 + t.h;
        if (G && !t.bogen) { quader(u0 - gb, u0, y0 - gb, y1 + gb, G.tiefe); quader(u1, u1 + gb, y0 - gb, y1 + gb, G.tiefe); quader(u0, u1, y1, y1 + gb, G.tiefe); }
        if (t.bank) quader(u0 - gb - .05, u1 + gb + .05, y0 - gb - t.bank.h, y0 - gb, t.bank.tiefe);
        if (t.verdachung) quader(u0 - gb - .1, u1 + gb + .1, y1 + gb, y1 + gb + t.verdachung.h, t.verdachung.tiefe);
        if (t.laeden) { const lb = t.laeden.b; quader(u0 - gb - lb - .02, u0 - gb - .02, y0, y1, .035); quader(u1 + gb + .02, u1 + gb + lb + .02, y0, y1, .035); } } } }
  return prof; }
// gepflegte Korrekturen an Kleinobjekten im Pilotgebiet (z. B. Richtung des Brunnens), ohne die Objektdaten o/*.json neu zu erzeugen
function pilotObjekte(list) { if (!PILOT || !PILOT.objekte) return; for (const k of PILOT.objekte) { const o = list.find(q => q.id === k.id); if (o) Object.assign(o, k.setze); } }
// Prüfhilfe für Tests: Pilothäuser mit ihrer Wand und Material
function pilotStand() { return PILOT ? PILOT.haeuser.map(h => ({ id: h.id, gebaut: !!h._mat, L: +(h.L || 0).toFixed(2) })) : null; }
