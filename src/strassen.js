/* ============================================================ Dorfstrassen Beromünster, Gunzwil, Neudorf, Hildisrieden (Kanton Luzern)
   Belegte Angaben aus strassen/dorf.json (pipeline/strassen_dorf.py; Quellen OpenStreetMap, swissTLM3D, swissALTI3D, SWISSIMAGE – strassen/QUELLEN.md):
   Breite je Strassenstück, Trottoirs je Seite mit Randstein, Mittel-, Rand- und Velostreifen, gelbe Fussgängerstreifen, getrennt erfasste Trottoirs,
   der befestigte Strassenraum der Fläcke und das Gelände an den Strassen (25-m-Gitter an swissALTI3D angeglichen).
   Fehlt die Datei (z. B. im Artifact), bleibt alles wie bisher. Die Regionsdaten r/*.json werden nicht verändert. */
let DORF = null;
const dorfBereit = (typeof fetch === 'function' ? fetch('strassen/dorf.json').then(r => r.ok ? r.json() : null) : Promise.resolve(null)).catch(() => null).then(d => { DORF = d && d.v === 1 ? d : null; return DORF; });
const DORF_KERB = .11, DORF_GELB = C3(0xf0c419), DORF_TROTT = C3(0x9c9a94), DORF_STEIN = C3(0xb5b2aa), DORF_PLATZ = C3(0x63676c);
// Gelände: Gitterpunkte (global i, j) um dh anheben/absenken, bevor R.hc entsteht; Randpunkte gehören zwei Regionen und werden in beiden gesetzt
function dorfGelaende(R) { if (!DORF) return 0; const bx = R.ix * 320, bz = R.iz * 320; let n = 0;
  for (const [i, j, dh] of DORF.gelaende) { const li = i - bx, lj = j - bz; if (li < 0 || lj < 0 || li > 320 || lj > 320) continue; R.dem[lj * NL + li] += dh; n++; }
  return n; }
// Merkmale der Strassenstücke einer Region: Stück q -> [q, k0, k1, Breite, Trottoir l, r, Mitte, Rand, Velo l, r, Fläcke]
function dorfStrassen(R) { const L = DORF && DORF.roads[R.ix + '_' + R.iz]; return L ? new Map(L.map(a => [a[0], a])) : null; }
function dorfMerkmale(rd, a) { if (!a || a[1] !== rd.k0 || a[2] !== rd.k1) return;                     // nur wenn das Stück noch dasselbe ist
  rd.w = a[3]; rd.sw = [a[4], a[5]]; rd.mitte = a[6]; rd.rand = a[7]; rd.velo = [a[8], a[9]]; rd.flaecke = a[10]; rd.dorf = true; }
// Trottoirs und Linien enden vor Kreuzungen: um die halbe Breite der anderen Strassen plus Rundung
function dorfSchnitte(S) { for (const l of S.nodes.values()) { if (l.length < 3) continue; for (const e of l) { let m = 0; for (const o of l) if (o.rd !== e.rd) m = Math.max(m, o.rd.w / 2 + Math.max(o.rd.sw ? Math.max(o.rd.sw[0], o.rd.sw[1]) : 0, 0)); e.rd['cut' + e.end] = m + 1.2; } } }
// Band zwischen den Querabständen a..b (positiv = rechte Seite in Fahrrichtung), entlang s0..s1, dem Gelände folgend
function dorfBand(o, rd, a, b, lift, c, s0, s1, ox, oz, t) { if (s1 - s0 < .3) return; const n = Math.max(1, Math.ceil((s1 - s0) / 2.5)), base = o.pos.length / 3;
  for (let k = 0; k <= n; k++) { const s = s0 + (s1 - s0) * k / n; roadPos(rd, clamp(s, .01, rd.len - .01), t); const nx = -t.tz, nz = t.tx;
    for (const q of [b, a]) { const x = t.x + nx * q, z = t.z + nz * q; o.pos.push(x - ox, H(x, z) + lift, z - oz); o.nor.push(0, 1, 0); o.col.push(c[0], c[1], c[2]); o.uv.push(x / 4, z / 4); }
    if (k) { const p = base + (k - 1) * 2; o.idx.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); } } }
// Randstein: senkrechte Fläche bei Querabstand q von der Fahrbahn bis zur Trottoirhöhe
function dorfKante(o, rd, q, y0, y1, c, s0, s1, ox, oz, t) { if (s1 - s0 < .3) return; const n = Math.max(1, Math.ceil((s1 - s0) / 2.5)), base = o.pos.length / 3, sg = q > 0 ? -1 : 1;
  for (let k = 0; k <= n; k++) { const s = s0 + (s1 - s0) * k / n; roadPos(rd, clamp(s, .01, rd.len - .01), t); const x = t.x - t.tz * q, z = t.z + t.tx * q, h = H(x, z);
    o.pos.push(x - ox, h + y0, z - oz, x - ox, h + y1, z - oz); for (let i = 0; i < 2; i++) { o.nor.push(-t.tz * sg, 0, t.tx * sg); o.col.push(c[0], c[1], c[2]); o.uv.push(s / 4, i * .1); }
    if (k) { const p = base + (k - 1) * 2; o.idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2, p, p + 2, p + 1, p + 1, p + 2, p + 3); } } }   // beidseitig sichtbar
// Strich-Markierung (weiss oder gelb) bei Querabstand q: Strich d, Lücke g, Breite b
function dorfStriche(o, rd, q, d, g, b, c, s0, s1, ox, oz, t) { for (let s = s0; s + d <= s1; s += d + g) dorfBand(o, rd, q - b / 2, q + b / 2, .2 - rd.cls * .004 + .04, c, s, s + d, ox, oz, t); }
// alles, was ein Dorfstrassenstück zusätzlich zur Fahrbahn zeichnet (Lc: Schichten der Region: 0 Trottoir/Platz, 1 Fahrbahn, 2 Markierung)
function dorfZeichnen(rd, Lc, ox, oz) { const t = {}, w = rd.w, hw = w / 2, lift = .17 - rd.cls * .004, c0 = rd.cut0 || 0, c1 = rd.len - (rd.cut1 || 0);
  for (const [i, sg] of [[0, -1], [1, 1]]) { const sw = rd.sw[i]; if (!(sw > 0) || rd.fl & 1) continue;       // Trottoir (links = negative Querabstände), Randstein zur Fahrbahn
    dorfBand(Lc[0], rd, sg > 0 ? hw : -hw - sw, sg > 0 ? hw + sw : -hw, lift + DORF_KERB, DORF_TROTT, c0, c1, ox, oz, t); dorfKante(Lc[0], rd, sg * hw, lift - .05, lift + DORF_KERB, DORF_STEIN, c0, c1, ox, oz, t); }
  if (rd.mitte && !(rd.fl & 2) && !(rd.fl & 1)) dorfStriche(Lc[2], rd, 0, 3, 6, .12, WHITE, c0 + 1.5, c1 - 1.5, ox, oz, t);   // Leitlinie 3 m / 6 m (Orthofoto)
  if (rd.rand) for (const sg of [-1, 1]) dorfBand(Lc[2], rd, sg * (hw - .3) - .06, sg * (hw - .3) + .06, lift + .045, WHITE, c0, c1, ox, oz, t);   // Randlinien ausserorts
  for (const [i, sg] of [[0, -1], [1, 1]]) if (rd.velo[i] && w > 4.5) dorfStriche(Lc[2], rd, sg * (hw - 1.4), 3, 3, .12, DORF_GELB, c0 + 1, c1 - 1, ox, oz, t);   // Velostreifen gelb
  if (rd.flaecke) for (const sg of [-1, 1]) dorfStriche(Lc[2], rd, sg * (hw - .1), 1.5, 1.5, .12, WHITE, c0, c1, ox, oz, t); }   // Fläcke: unterbrochene Fahrbahnränder (Orthofoto)
// Zusätze einer Region: Fussgängerstreifen, getrennte Trottoirs, Strassenraum der Fläcke (jeweils der Region, in der ihr erster Punkt liegt)
function dorfZusaetze(R) { if (!DORF) return; const x0 = R.x0, z0 = R.z0, inR = (x, z) => x >= x0 && x < x0 + REG && z >= z0 && z < z0 + REG;
  const L = [0, 1].map(() => ({ pos: [], nor: [], col: [], uv: [], idx: [] })), V = (o, x, y, z, c) => { o.pos.push(x - x0, y, z - z0); o.nor.push(0, 1, 0); o.col.push(c[0], c[1], c[2]); o.uv.push(x / 4, z / 4); return o.pos.length / 3 - 1; };
  for (const [x, z, dx, dz, w] of DORF.zebra) { if (!inR(x, z)) continue; const nx = -dz, nz = dx;                  // gelbe Balken 0.5 m, Abstand 0.5 m, 4 m lang (genähert)
    for (let q = -w / 2 + .45; q <= w / 2 - .45 + 1e-6; q += 1) { const a = [], cx = x + nx * q, cz = z + nz * q;
      for (const [u, v] of [[-2, -.25], [2, -.25], [2, .25], [-2, .25]]) { const px = cx + dx * u + nx * v, pz = cz + dz * u + nz * v; a.push(V(L[1], px, H(px, pz) + .215, pz, DORF_GELB)); }
      L[1].idx.push(a[0], a[2], a[1], a[0], a[3], a[2]); } }
  for (const T of DORF.trottoir) { if (!inR(T[2], T[3])) continue; const w = T[0] / 2, n = (T.length - 2) / 2, P = k => [T[2 + k * 2], T[3 + k * 2]];
    for (let k = 0; k < n - 1; k++) { const [ax, az] = P(k), [bx, bz] = P(k + 1), l = Math.hypot(bx - ax, bz - az); if (l < .05) continue; const ux = (bx - ax) / l, uz = (bz - az) / l, m = Math.ceil(l / 4), base = L[0].pos.length / 3;
      for (let i = 0; i <= m; i++) { const x = ax + (bx - ax) * i / m, z = az + (bz - az) * i / m; V(L[0], x - uz * w, H(x - uz * w, z + ux * w) + .14, z + ux * w, DORF_TROTT); V(L[0], x + uz * w, H(x + uz * w, z - ux * w) + .14, z - ux * w, DORF_TROTT);
        if (i) { const p = base + (i - 1) * 2; L[0].idx.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); } } } }
  for (const F of DORF.flaechen) { if (!inR(F[0], F[1])) continue; const con = []; for (let k = 0; k < F.length; k += 2) con.push(new THREE.Vector2(F[k], F[k + 1]));
    let tris; try { tris = THREE.ShapeUtils.triangulateShape(con, []); } catch (e) { continue; }
    const fein = (a, b, c, d) => { const l = Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(b[0] - c[0], b[1] - c[1]), Math.hypot(c[0] - a[0], c[1] - a[1]));     // auf <= 3 m teilen, damit die Fläche dem Gelände folgt
      if (l <= 3 || d > 7) { const ids = [a, b, c].map(p => V(L[0], p[0], H(p[0], p[1]) + .1, p[1], DORF_PLATZ)); const cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (cr < 0) L[0].idx.push(ids[0], ids[1], ids[2]); else L[0].idx.push(ids[0], ids[2], ids[1]); return; }
      const ab = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], bc = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2], ca = [(c[0] + a[0]) / 2, (c[1] + a[1]) / 2]; fein(a, ab, ca, d + 1); fein(ab, b, bc, d + 1); fein(ca, bc, c, d + 1); fein(ab, bc, ca, d + 1); };
    for (const t of tris) fein([con[t[0]].x, con[t[0]].y], [con[t[1]].x, con[t[1]].y], [con[t[2]].x, con[t[2]].y], 0); }
  L.forEach((o, i) => { if (!o.idx.length) return; const m = new THREE.Mesh(geo({ position: o.pos, normal: o.nor, color: o.col, uv: o.uv }, o.idx), zRoadMat[i ? 2 : 0]); m.receiveShadow = true; m.frustumCulled = false; R.g.add(m); }); }
