/* ============================================================ Dorfstrassen Beromünster, Gunzwil, Neudorf, Hildisrieden (Kanton Luzern)
   Belegte Angaben aus strassen/dorf.json (pipeline/strassen_dorf.py; Quellen OpenStreetMap, swissTLM3D, swissALTI3D, SWISSIMAGE – strassen/QUELLEN.md):
   Breite je Strassenstück, Trottoirs je Seite mit Randstein, Mittel-, Rand- und Velostreifen, gelbe Fussgängerstreifen, getrennt erfasste Trottoirs,
   der befestigte Strassenraum der Fläcke und das Gelände an den Strassen (25-m-Gitter an swissALTI3D angeglichen).
   Fehlt die Datei (z. B. im Artifact), bleibt alles wie bisher. Die Regionsdaten r/*.json werden nicht verändert. */
let DORF = null;
const dorfBereit = (typeof fetch === 'function' ? fetch('strassen/dorf.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => { DORF = d && d.v === 1 ? d : null;
  if (DORF) { DORF.zgrid = new Map(); DORF.zebra.forEach((zb, j) => { const k = GK(Math.floor(zb[0] / 40), Math.floor(zb[1] / 40)); let l = DORF.zgrid.get(k); if (!l) DORF.zgrid.set(k, l = []); l.push(j); }); }   // Fussgängerstreifen nach 40-m-Zellen
  return DORF; });
// Trottoir: 6 % heller als die Fahrbahn (Klasse 4, 0x5b5f63) und neutral grau, gemessen im 10-cm-Orthofoto Beromünster (586 besonnte Trottoir-, 1674 Fahrbahnpunkte)
const DORF_KERB = .11, DORF_GELB = C3(0xf0c419), DORF_TROTT = C3(0x62615e), DORF_STEIN = C3(0xb5b2aa), DORF_PLATZ = C3(0x63676c);
// Gelände: Gitterpunkte (global i, j) um dh anheben/absenken, bevor R.hc entsteht; Randpunkte gehören zwei Regionen und werden in beiden gesetzt
function dorfGelaende(R) { if (!DORF) return 0; const bx = R.ix * 320, bz = R.iz * 320; let n = 0;
  for (const [i, j, dh] of DORF.gelaende) { const li = i - bx, lj = j - bz; if (li < 0 || lj < 0 || li > 320 || lj > 320) continue; R.dem[lj * NL + li] += dh; n++; }
  return n; }
// Merkmale der Strassenstücke einer Region: [q, k0, k1, Breite, Trottoir l, r, Mitte, Rand, Velo l, r, Fläcke], gesucht über die Endknoten k0|k1
// (die Stücknummer q gilt nur für den Stand der Regionsdaten beim Erfassen; neu erzeugte Daten zählen die Stücke anders)
function dorfStrassen(R) { const L = DORF && DORF.roads[R.ix + '_' + R.iz]; return L ? new Map(L.map(a => [a[1] + '|' + a[2], a])) : null; }
function dorfMerkmale(rd, a) { if (!a || a[1] !== rd.k0 || a[2] !== rd.k1) return;                     // nur wenn das Stück noch dasselbe ist
  rd.w = a[3]; rd.sw = [a[4], a[5]]; rd.mitte = a[6]; rd.rand = a[7]; rd.velo = [a[8], a[9]]; rd.flaecke = a[10]; rd.dorf = true; }
// Kreuzungen: Trottoir, Randstein, Rand- und Velolinien enden je Seite dort, wo die andere Strasse (mit Trottoir und 1 m Rundung) beginnt – schrittweise geprüft, also auch bei spitzen Winkeln.
// Die Fortsetzung derselben Strasse zählt nicht; ist sie breiter, enden die Trottoirs nach ihrer Verlängerung. Die Leitlinie endet nur an Strassen bis Klasse 4. Fusswege unterbrechen nichts.
function dorfSchnitte(S) { const t = {}, P = (rd, s, q) => { roadPos(rd, clamp(s, .01, rd.len - .01), t); return [t.x - t.tz * q, t.z + t.tx * q]; };
  const dir = e => { const rd = e.rd, a = P(rd, e.end ? rd.len : 0, 0), b = P(rd, e.end ? rd.len - Math.min(3, rd.len) : Math.min(3, rd.len), 0), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const drin = (o, x, z, r, rK) => { const Q = o.rd.pts, n = o.rd.n; let acc = 0;              // liegt (x, z) auf den ersten 30 m von o? hinter dem Knoten zählt nur der Kreis rK
    for (let k = 0; k < n - 1 && acc < 30; k++) { const i0 = o.end ? n - 1 - k : k, i1 = o.end ? i0 - 1 : i0 + 1, ax = Q[i0 * 2], az = Q[i0 * 2 + 1], dx = Q[i1 * 2] - ax, dz = Q[i1 * 2 + 1] - az, l2 = dx * dx + dz * dz || 1, u = ((x - ax) * dx + (z - az) * dz) / l2, uc = clamp(u, 0, 1);
      if (Math.hypot(x - ax - dx * uc, z - az - dz * uc) < (k === 0 && u <= 0 ? rK : r)) return true; acc += Math.sqrt(l2); }
    return false; };
  for (const l of S.nodes.values()) { const fahr = l.filter(o => o.rd.cls <= 5), viele = fahr.length >= 3;
    for (const e of fahr) { const rd = e.rd; if (!rd.dorf) continue; const hw = rd.w / 2, u = dir(e), cS = [0, 0], cK = [0, 0]; let cM = 0;
      for (const o of fahr) { if (o === e) continue; const v = dir(o), cos = u[0] * v[0] + u[1] * v[1], ow = o.rd.w / 2, osw = o.rd.sw ? Math.max(o.rd.sw[0], o.rd.sw[1]) : 0;
        if (!viele || cos < -.85 || (rd.name && o.rd.name === rd.name && cos < -.5)) {
          if (ow > hw + .1 && cos < -.5) { const ex = !(o.rd.fl & 1) ? o.rd.w * .45 : 0; cS[0] = Math.max(cS[0], ex + .3); cS[1] = Math.max(cS[1], ex + .3); } continue; }
        for (let s = 0; s <= Math.min(rd.len, 25); s += .5) { const sp = e.end ? rd.len - s : s;
          for (const [i, sg] of [[0, -1], [1, 1]]) { const sw = rd.sw[i];
            if (sw > 0 && s >= cS[i]) for (const q of [hw, hw + sw / 2, hw + sw]) { const [x, z] = P(rd, sp, sg * q); if (drin(o, x, z, ow + osw + 1, ow)) { cS[i] = s + .5; break; } }
            if (s >= cK[i]) { const [x, z] = P(rd, sp, sg * (hw - .3)); if (drin(o, x, z, ow + 1, ow)) cK[i] = s + .5; } }
          if (o.rd.cls <= 4 && s >= cM) { const [x, z] = P(rd, sp, 0); if (drin(o, x, z, ow + .5, 0)) cM = s + .5; } } }
      rd['cS' + e.end] = cS; rd['cK' + e.end] = cK; rd['cM' + e.end] = cM; } }
  // Trottoirs für ground(): Zellen der Dorfstrassen mit Trottoir
  S.tgrid = new Map(); for (const rd of S.roads) { if (!rd.dorf || rd.fl & 1 || !(rd.sw[0] > 0 || rd.sw[1] > 0)) continue; const r = rd.w / 2 + Math.max(rd.sw[0], rd.sw[1]), P_ = rd.pts;
    for (let i = 0; i < rd.n - 1; i++) { const a0 = Math.floor((Math.min(P_[i * 2], P_[i * 2 + 2]) - r) / 40), a1 = Math.floor((Math.max(P_[i * 2], P_[i * 2 + 2]) + r) / 40), b0 = Math.floor((Math.min(P_[i * 2 + 1], P_[i * 2 + 3]) - r) / 40), b1 = Math.floor((Math.max(P_[i * 2 + 1], P_[i * 2 + 3]) + r) / 40);
      for (let x = a0; x <= a1; x++) for (let z = b0; z <= b1; z++) { const k = GK(x, z); let L = S.tgrid.get(k); if (!L) S.tgrid.set(k, L = []); L.push(rd.ix, i); } } } }
// Höhe der Trottoiroberkante bei (x, z) oder -1e9 (für ground in c_zone.js: Figuren stehen auf dem erhöhten Trottoir)
function dorfTrottoir(S, a, x, z) { let g = -1e9;
  for (let q = 0; q < a.length; q += 2) { const rd = S.roads[a[q]], i = a[q + 1], P_ = rd.pts, x1 = P_[i * 2], z1 = P_[i * 2 + 1], dx = P_[i * 2 + 2] - x1, dz = P_[i * 2 + 3] - z1, l2 = dx * dx + dz * dz || 1, u = ((x - x1) * dx + (z - z1) * dz) / l2; if (u < 0 || u > 1) continue;
    const l = Math.sqrt(l2), d = ((x - x1) * -dz + (z - z1) * dx) / l, sd = d > 0 ? 1 : 0, ad = Math.abs(d), hw = rd.w / 2, sw = rd.sw[sd]; if (!(sw > 0) || ad < hw || ad > hw + sw) continue;
    const s = rd.cum[i] + u * l; if (s < (rd.cS0 ? rd.cS0[sd] : 0) || s > rd.len - (rd.cS1 ? rd.cS1[sd] : 0)) continue; g = Math.max(g, H(x, z) + .17 - rd.cls * .004 + DORF_KERB); }
  return g; }
// Band zwischen den Querabständen a..b (positiv = rechte Seite in Fahrrichtung), entlang s0..s1, dem Gelände folgend
function dorfBand(o, rd, a, b, lift, c, s0, s1, ox, oz, t) { if (s1 - s0 < .3) return; const n = Math.max(1, Math.ceil((s1 - s0) / 2.5)), base = o.pos.length / 3;
  for (let k = 0; k <= n; k++) { const s = s0 + (s1 - s0) * k / n; roadPos(rd, clamp(s, .01, rd.len - .01), t); const nx = -t.tz, nz = t.tx;
    for (const q of [b, a]) { const x = t.x + nx * q, z = t.z + nz * q; dorfRand(o, x, z, lift, ox, oz); o.pos.push(x - ox, H(x, z) + lift, z - oz); o.nor.push(0, 1, 0); o.col.push(c[0], c[1], c[2]); o.uv.push(x / 4, z / 4); }
    if (k) { const p = base + (k - 1) * 2; o.idx.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); } } }
// Punkt ausserhalb der eigenen Region: zum Nachführen merken (strassenNachfuehren in c_zone.js), Index = nächster Punkt (+ d)
function dorfRand(o, x, z, lift, ox, oz, d = 0) { if (x < ox || x > ox + REG || z < oz || z > oz + REG) (o.rand || (o.rand = [])).push(o.pos.length / 3 + d, x, z, lift); }
// Randstein: senkrechte Fläche bei Querabstand q von der Fahrbahn bis zur Trottoirhöhe
function dorfKante(o, rd, q, y0, y1, c, s0, s1, ox, oz, t) { if (s1 - s0 < .3) return; const n = Math.max(1, Math.ceil((s1 - s0) / 2.5)), base = o.pos.length / 3, sg = q > 0 ? -1 : 1;
  for (let k = 0; k <= n; k++) { const s = s0 + (s1 - s0) * k / n; roadPos(rd, clamp(s, .01, rd.len - .01), t); const x = t.x - t.tz * q, z = t.z + t.tx * q, h = H(x, z);
    dorfRand(o, x, z, y0, ox, oz); dorfRand(o, x, z, y1, ox, oz, 1); o.pos.push(x - ox, h + y0, z - oz, x - ox, h + y1, z - oz); for (let i = 0; i < 2; i++) { o.nor.push(-t.tz * sg, 0, t.tx * sg); o.col.push(c[0], c[1], c[2]); o.uv.push(s / 4, i * .1); }
    if (k) { const p = base + (k - 1) * 2; o.idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2, p, p + 2, p + 1, p + 1, p + 2, p + 3); } } }   // beidseitig sichtbar
// Stirnfläche quer zur Achse bei s von Querabstand qa bis qb (Trottoirende)
function dorfStirn(o, rd, s, qa, qb, y0, y1, c, ox, oz, t) { roadPos(rd, clamp(s, .01, rd.len - .01), t); const base = o.pos.length / 3;
  for (const q of [qa, qb]) { const x = t.x - t.tz * q, z = t.z + t.tx * q, h = H(x, z); dorfRand(o, x, z, y0, ox, oz); dorfRand(o, x, z, y1, ox, oz, 1); o.pos.push(x - ox, h + y0, z - oz, x - ox, h + y1, z - oz); for (let i = 0; i < 2; i++) { o.nor.push(t.tx, 0, t.tz); o.col.push(c[0], c[1], c[2]); o.uv.push(q / 4, i * .1); } }
  o.idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base, base + 2, base + 1, base + 1, base + 2, base + 3); }
// Fussgängerstreifen auf diesem Stück: Lage s entlang der Achse
function dorfZebras(rd) { const Z = []; if (!DORF || !DORF.zgrid) return Z; const hw = rd.w / 2, P_ = rd.pts, seen = new Set();
  for (let i = 0; i < rd.n - 1; i++) { const x1 = P_[i * 2], z1 = P_[i * 2 + 1], dx = P_[i * 2 + 2] - x1, dz = P_[i * 2 + 3] - z1, l2 = dx * dx + dz * dz || 1, l = Math.sqrt(l2);
    for (let cx = Math.floor((Math.min(x1, x1 + dx) - 5) / 40); cx <= Math.floor((Math.max(x1, x1 + dx) + 5) / 40); cx++) for (let cz = Math.floor((Math.min(z1, z1 + dz) - 5) / 40); cz <= Math.floor((Math.max(z1, z1 + dz) + 5) / 40); cz++) {
      const L = DORF.zgrid.get(GK(cx, cz)); if (!L) continue;
      for (const j of L) { const zb = DORF.zebra[j], u = ((zb[0] - x1) * dx + (zb[1] - z1) * dz) / l2; if (u < -.01 || u > 1.01 || seen.has(j)) continue;
        if (Math.abs((zb[0] - x1) * dz - (zb[1] - z1) * dx) / l > hw + .5 || Math.abs(zb[2] * dx + zb[3] * dz) / l < .7) continue; seen.add(j); Z.push(rd.cum[i] + clamp(u, 0, 1) * l); } } }
  return Z; }
// Abschnitte von a..b ohne die Bereiche ±r um die Fussgängerstreifen Z
function dorfFrei(a, b, Z, r) { let iv = [[a, b]]; for (const z of Z) iv = iv.flatMap(([p, q]) => z + r <= p || z - r >= q ? [[p, q]] : [[p, z - r], [z + r, q]].filter(([u, v]) => v - u > .3)); return iv; }
// Strich-Markierung (weiss oder gelb) bei Querabstand q: Strich d, Lücke g, Breite b; nicht über Fussgängerstreifen
function dorfStriche(o, rd, q, d, g, b, c, s0, s1, ox, oz, t, Z) { for (let s = s0; s + d <= s1; s += d + g) if (!Z.some(z => s < z + 2.3 && s + d > z - 2.3)) dorfBand(o, rd, q - b / 2, q + b / 2, .2 - rd.cls * .004 + .04, c, s, s + d, ox, oz, t); }
// alles, was ein Dorfstrassenstück zusätzlich zur Fahrbahn zeichnet (Lc: Schichten der Region: 0 Trottoir/Platz, 1 Fahrbahn, 2 Markierung)
function dorfZeichnen(rd, Lc, ox, oz) { const t = {}, w = rd.w, hw = w / 2, lift = .17 - rd.cls * .004, L = rd.len, Z = dorfZebras(rd), cS0 = rd.cS0 || [0, 0], cS1 = rd.cS1 || [0, 0], cK0 = rd.cK0 || [0, 0], cK1 = rd.cK1 || [0, 0], cM0 = rd.cM0 || 0, cM1 = rd.cM1 || 0, top = lift + DORF_KERB;
  for (const [i, sg] of [[0, -1], [1, 1]]) { const sw = rd.sw[i], a = cS0[i], b = L - cS1[i]; if (!(sw > 0) || rd.fl & 1 || b - a < .3) continue;   // Trottoir (links = negative Querabstände), Randstein zur Fahrbahn, Aussenkante und Enden bis zum Boden
    dorfBand(Lc[0], rd, sg > 0 ? hw : -hw - sw, sg > 0 ? hw + sw : -hw, top, DORF_TROTT, a, b, ox, oz, t); dorfBand(Lc[0], rd, sg > 0 ? hw : -hw - .15, sg > 0 ? hw + .15 : -hw, top + .004, DORF_STEIN, a, b, ox, oz, t);   // Randstein oben, 15 cm (genähert)
    dorfKante(Lc[0], rd, sg * hw, lift - .05, top, DORF_STEIN, a, b, ox, oz, t); dorfKante(Lc[0], rd, sg * (hw + sw), -.05, top, DORF_STEIN, a, b, ox, oz, t);
    dorfStirn(Lc[0], rd, a, sg * hw, sg * (hw + sw), -.05, top, DORF_STEIN, ox, oz, t); dorfStirn(Lc[0], rd, b, sg * hw, sg * (hw + sw), -.05, top, DORF_STEIN, ox, oz, t); }
  if (rd.mitte && !(rd.fl & 2) && !(rd.fl & 1)) dorfStriche(Lc[2], rd, 0, 3, 6, .12, WHITE, cM0 + 1.5, L - cM1 - 1.5, ox, oz, t, Z);   // Leitlinie 3 m / 6 m (Orthofoto)
  if (rd.rand) for (const [i, sg] of [[0, -1], [1, 1]]) for (const [a, b] of dorfFrei(cK0[i], L - cK1[i], Z, 2.3)) dorfBand(Lc[2], rd, sg * (hw - .3) - .06, sg * (hw - .3) + .06, lift + .045, WHITE, a, b, ox, oz, t);   // Randlinien ausserorts
  for (const [i, sg] of [[0, -1], [1, 1]]) if (rd.velo[i] && w > 4.5 && !(rd.fl & 1)) dorfStriche(Lc[2], rd, sg * (hw - 1.4), 3, 3, .12, DORF_GELB, cK0[i] + 1, L - cK1[i] - 1, ox, oz, t, Z);   // Velostreifen gelb
  if (rd.flaecke) for (const [i, sg] of [[0, -1], [1, 1]]) dorfStriche(Lc[2], rd, sg * (hw - .1), 1.5, 1.5, .12, WHITE, cK0[i], L - cK1[i], ox, oz, t, Z); }   // Fläcke: unterbrochene Fahrbahnränder (Orthofoto)
// Zusätze einer Region: Fussgängerstreifen, getrennte Trottoirs, Strassenraum der Fläcke (jeweils der Region, in der ihr erster Punkt liegt)
function dorfZusaetze(R) { if (!DORF) return; const x0 = R.x0, z0 = R.z0, inR = (x, z) => x >= x0 && x < x0 + REG && z >= z0 && z < z0 + REG;
  const L = [0, 1].map(() => ({ pos: [], nor: [], col: [], uv: [], idx: [], rand: [] })), V = (o, x, lift, z, c) => { dorfRand(o, x, z, lift, x0, z0); o.pos.push(x - x0, H(x, z) + lift, z - z0); o.nor.push(0, 1, 0); o.col.push(c[0], c[1], c[2]); o.uv.push(x / 4, z / 4); return o.pos.length / 3 - 1; };
  for (const [x, z, dx, dz, w] of DORF.zebra) { if (!inR(x, z)) continue; const nx = -dz, nz = dx;                  // gelbe Balken 0.5 m, Abstand 0.5 m, 4 m lang (genähert)
    for (let q = -w / 2 + .45; q <= w / 2 - .45 + 1e-6; q += 1) { const a = [], cx = x + nx * q, cz = z + nz * q;
      for (const [u, v] of [[-2, -.25], [2, -.25], [2, .25], [-2, .25]]) { const px = cx + dx * u + nx * v, pz = cz + dz * u + nz * v; a.push(V(L[1], px, .215, pz, DORF_GELB)); }
      L[1].idx.push(a[0], a[2], a[1], a[0], a[3], a[2]); } }
  for (const T of DORF.trottoir) { if (!inR(T[2], T[3])) continue; const w = T[0] / 2, n = (T.length - 2) / 2, P = k => [T[2 + k * 2], T[3 + k * 2]];
    for (let k = 0; k < n - 1; k++) { const [ax, az] = P(k), [bx, bz] = P(k + 1), l = Math.hypot(bx - ax, bz - az); if (l < .05) continue; const ux = (bx - ax) / l, uz = (bz - az) / l, m = Math.ceil(l / 4), base = L[0].pos.length / 3;
      for (let i = 0; i <= m; i++) { const x = ax + (bx - ax) * i / m, z = az + (bz - az) * i / m; V(L[0], x - uz * w, .14, z + ux * w, DORF_TROTT); V(L[0], x + uz * w, .14, z - ux * w, DORF_TROTT);
        if (i) { const p = base + (i - 1) * 2; L[0].idx.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); } } } }
  for (const F of DORF.flaechen) { if (!inR(F[0], F[1])) continue; const con = []; for (let k = 0; k < F.length; k += 2) con.push(new THREE.Vector2(F[k], F[k + 1]));
    let tris; try { tris = THREE.ShapeUtils.triangulateShape(con, []); } catch (e) { continue; }
    const fein = (a, b, c, d) => { const l = Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(b[0] - c[0], b[1] - c[1]), Math.hypot(c[0] - a[0], c[1] - a[1]));     // auf <= 3 m teilen, damit die Fläche dem Gelände folgt
      if (l <= 3 || d > 7) { const ids = [a, b, c].map(p => V(L[0], p[0], .1, p[1], DORF_PLATZ)); const cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (cr < 0) L[0].idx.push(ids[0], ids[1], ids[2]); else L[0].idx.push(ids[0], ids[2], ids[1]); return; }
      const ab = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], bc = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2], ca = [(c[0] + a[0]) / 2, (c[1] + a[1]) / 2]; fein(a, ab, ca, d + 1); fein(ab, b, bc, d + 1); fein(ca, bc, c, d + 1); fein(ab, bc, ca, d + 1); };
    for (const t of tris) fein([con[t[0]].x, con[t[0]].y], [con[t[1]].x, con[t[1]].y], [con[t[2]].x, con[t[2]].y], 0); }
  L.forEach((o, i) => { if (!o.idx.length) return; const m = new THREE.Mesh(geo({ position: o.pos, normal: o.nor, color: o.col, uv: o.uv }, o.idx), zRoadMat[i ? 2 : 0]); m.receiveShadow = true; m.frustumCulled = false; if (o.rand.length) m.userData.rand = o.rand; R.g.add(m); }); }
