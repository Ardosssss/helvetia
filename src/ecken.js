/* ============================================================ Runde Ecken an Einmündungen
   Wo sich zwei Fahrbahnen (Klassen 1 bis 5, keine Brücken) an einem Knoten mit mindestens drei Armen treffen, ist die Fahrbahnecke mit einem Kreisbogen ausgerundet:
   zwischen beiden Rändern liegt ein Belagszwickel bis zum Bogen, das Trottoir (src/moebel.js) und das Trottoirband der Städte laufen aussen mit. Der Halbmesser richtet sich nach
   der kleineren Strasse und dem Winkel (genähert, die Karte kennt nur Achsen). Dorfstrassen von Beromünster haben eigene Ecken (src/strassen.js).
   Ecke: K Schnittpunkt der Ränder, C Bogenmitte, r Halbmesser, A/B Arme { rd, end, s: Abstand des Bogenanfangs vom Knoten }, a0 Anfangswinkel, da Winkelweg von A nach B. */
const EK_R = [0, 8, 7, 6, 4.5, 2.5], EK_RAND = .3, _ekT = {};
// Punkt am Arm: s Meter vom Knoten weg, q Meter quer (+: Seite (−dz, dx)), Richtung vom Knoten weg
function ekPos(a, s, q, o) { const rd = a.rd; if (!rd.sp) bogenStellen(rd, Math.max(1, Math.ceil(rd.len / (rd.dorf ? 2.5 : 8)))); const u = a.end ? rd.len - s : s, g = a.end ? -1 : 1; if (rd.bogig && u > .8 && u < rd.len - .8) bogenPos(rd, u, _ekT); else roadPos(rd, clamp(u, .01, rd.len - .01), _ekT);
  o.dx = _ekT.tx * g; o.dz = _ekT.tz * g; o.x = _ekT.x - o.dz * q; o.z = _ekT.z + o.dx * q; return o; }
function ekRechnen(S, A, B) { const wa = A.rd.w / 2, wb = B.rd.w / 2, pa = {}, pb = {}, mx = a => { const l = S.nodes.get(a.end ? a.rd.k0 : a.rd.k1); return l && l.length > 2 ? a.rd.len * .5 - .1 : a.rd.len - .3; }, ma = mx(A), mb = mx(B);
  let sa = Math.min(6, ma), sb = Math.min(6, mb), e = null; const r0 = A.rd.kr || B.rd.kr ? Math.max(6, EK_R[Math.max(A.rd.cls, B.rd.cls)]) : EK_R[Math.max(A.rd.cls, B.rd.cls)];
  for (let i = 0; i < 4; i++) { ekPos(A, sa, wa, pa); ekPos(B, sb, -wb, pb); const X = pa.dx * pb.dz - pa.dz * pb.dx; let f = Math.atan2(X, pa.dx * pb.dx + pa.dz * pb.dz); if (f < 0) f += TAU; if (f < .45 || f > 2.75) return null;
    const ex = pb.x - pa.x, ez = pb.z - pa.z, u = (ex * pb.dz - ez * pb.dx) / X, v = (ex * pa.dz - ez * pa.dx) / X, ka = sa + u, kb = sb + v; if (ka < -2 || kb < -2 || ka > ma - .8 || kb > mb - .8) return null;
    const th = Math.tan(f / 2), T = Math.min(r0 * clamp(f / 1.5708, .35, 1.4) / th, ma - ka, mb - kb), r = T * th; if (r < 1) return null; sa = ka + T; sb = kb + T; e = { ka, kb, r, f, K: [pa.x + pa.dx * u, pa.z + pa.dz * u] }; }
  ekPos(A, sa, wa, pa); ekPos(B, sb, -wb, pb); const r = e.r, x = pa.x - pa.dz * r, z = pa.z + pa.dx * r; e.v = [pb.x + pb.dz * r - x, pb.z - pb.dx * r - z]; if (Math.hypot(...e.v) > 1) return null;   // Arme zu krumm für einen gemeinsamen Bogen
  e.M = [x, z]; e.C = [x + e.v[0] / 2, z + e.v[1] / 2]; e.A = { rd: A.rd, end: A.end, s: sa }; e.B = { rd: B.rd, end: B.end, s: sb }; e.Ta = [pa.x, pa.z]; e.Tb = [pb.x, pb.z]; e.a0 = Math.atan2(-pa.dx, pa.dz); e.da = angDiff(e.a0, Math.atan2(pb.dx, -pb.dz));
  if (Math.abs(Math.abs(e.da) - (Math.PI - e.f)) > .35) return null; return e; }
// Punkt auf dem Bogen (u 0..1 von A nach B) mit dem Halbmesser h, [x, z, nx, nz]: n zeigt zur Bogenmitte (vom Belag weg). Bei krummen Armen wandert die Mitte, damit beide Enden genau anschliessen
function ekBogen(e, u, h) { const w = e.a0 + e.da * u, c = Math.cos(w), s = Math.sin(w); return [e.M[0] + e.v[0] * u + c * h, e.M[1] + e.v[1] * u + s * h, -c, -s]; }
// Ecken eines Strassennetzes, vor den Bändern: S.el Liste, S.eg Raster (40 m), rd.ek[Ende][Seite] = { e, s } (Seite 0: +(−tz, tx), s: Bogenanfang ab diesem Ende);
// e = null: Rand läuft am Knoten gerade durch (keine Strasse auf dieser Seite)
function* eckenSuchen(S) { let tB = performance.now(); const d = {}; S.eg = new Map(); S.el = [];
  for (const l of S.nodes.values()) { if (l.length < 3) continue; const L = l.filter(a => a.rd.cls >= 1 && a.rd.cls <= 5 && !(a.rd.fl & 1) && a.rd.len > 1.5); if (L.length < 2 || L.length + l.filter(a => a.rd.cls === 0).length < 3) continue;
    if (performance.now() - tB > (busy || !started ? 150 : 20)) { yield; tB = performance.now(); }
    const W = L.map(a => { ekPos(a, Math.min(6, a.rd.len * .6), 0, d); return { rd: a.rd, end: a.end, w: Math.atan2(d.dz, d.dx) }; }).sort((a, b) => a.w - b.w);
    for (let i = 0; i < W.length; i++) { const A = W[i], B = W[(i + 1) % W.length]; if (A.rd === B.rd || A.rd.dorf || B.rd.dorf) continue; let f = B.w - A.w; if (f <= 0) f += TAU; const g = f > 2.75 && f < 3.7, e = g ? null : ekRechnen(S, A, B); if (!e && !g) continue;
      for (const [a, sd] of [[A, 1], [B, -1]]) { const E = a.rd.ek || (a.rd.ek = [[null, null], [null, null]]); E[a.end][(sd > 0) === !a.end ? 0 : 1] = { e, s: e ? (sd > 0 ? e.A : e.B).s : 0 }; } if (!e) continue; S.el.push(e);
      const X = [e.K[0], e.Ta[0], e.Tb[0], e.C[0]], Z = [e.K[1], e.Ta[1], e.Tb[1], e.C[1]]; for (let gx = Math.floor(Math.min(...X) / 40); gx <= Math.floor(Math.max(...X) / 40); gx++) for (let gz = Math.floor(Math.min(...Z) / 40); gz <= Math.floor(Math.max(...Z) / 40); gz++) { const q = GK(gx, gz); let m = S.eg.get(q); if (!m) S.eg.set(q, m = []); m.push(e); } } } }
function* eckenBau(S, layer, ox, oz, eigen, urbanAt) { let tB = performance.now(); for (const e of S.el) { if (performance.now() - tB > (busy || !started ? 150 : 20)) { yield; tB = performance.now(); } ekZeichnen(e, layer(Math.floor(e.K[0] / 1000) + ',' + Math.floor(e.K[1] / 1000)), ox, oz, eigen, urbanAt); } S.ecken = S.el.length; S.el = null; }
// Querschnitte einer Fahrbahn, dazu einer je Bogenanfang: Wassersteine und Randstein beginnen genau dort
function ekStellen(rd, SP) { if (!rd.ek) return SP; const Z = []; for (const end of [0, 1]) for (const q of rd.ek[end]) if (q && q.e) { const s = end ? rd.len - q.s : q.s; if (s > .5 && s < rd.len - .5) Z.push(s); } if (!Z.length) return SP;
  return SP.filter((s, i) => i === 0 || i === SP.length - 1 || !Z.some(z => Math.abs(z - s) < .4)).concat(Z).sort((a, b) => a - b); }
// Abstand zur Kreuzung am Rand k (0/1) bei s: im Bogenbereich 0, am Bogenanfang der Wert, ab dem src/asphalt.js den Rand zeichnet, danach frei; ohne Ecke der Abstand zum Knoten wie bisher
function ekRest(rd, k, s, kreuz) { let r = 99; for (const end of [0, 1]) { const q = rd.ek && rd.ek[end][k], d = end ? rd.len - s : s; r = Math.min(r, q ? !q.e || d > q.s + .02 ? 99 : d < q.s - .02 ? 0 : rd.w * .525 + 1.7 : kreuz[end] ? d : 99); } return r; }
function ekZeichnen(e, Lc, ox, oz, eigen, urbanAt) { const { A, B, C, K, r } = e, a = A.rd, b = B.rd, cls = Math.min(a.cls, b.cls), ort = urbanAt && urbanAt(K[0], K[1]) ? 1 : 0, saat = ((K[0] * 7.13 + K[1] * 3.77) % 1 + 1) % 1, N = 2 * clamp(Math.ceil(Math.abs(e.da) * r / (coarse ? 5 : 2.2)), 1, coarse ? 3 : 5), t = {};
  const band = (o, Q, lift, code, col) => { const b0 = o.pos.length / 3, fb = o.fb || (o.fb = []), fe = o.fe || (o.fe = []); while (fb.length < b0 * 3) { fb.push(0); fe.push(0); }
    for (const [x, z, q, s, c] of Q) { if (eigen && (x < ox || x > ox + REG || z < oz || z > oz + REG)) o.rand.push(o.pos.length / 3, x, z, lift); o.pos.push(x - ox, H(x, z) + lift, z - oz); o.nor.push(0, 1, 0); o.col.push(c[0], c[1], c[2]); o.uv.push(x / 4, z / 4); fb.push(q, -1000 - s, 6); fe.push(12, code, saat); }
    for (let i = 0; i + 3 < Q.length; i += 2) for (const [p, q, w] of [[i, i + 1, i + 2], [i + 2, i + 1, i + 3]]) { const u = (Q[q][1] - Q[p][1]) * (Q[w][0] - Q[p][0]) - (Q[q][0] - Q[p][0]) * (Q[w][1] - Q[p][1]); if (u > 0) o.idx.push(b0 + p, b0 + q, b0 + w); else o.idx.push(b0 + p, b0 + w, b0 + q); } };
  const Q = [], R = [], bl = Math.hypot(C[0] - K[0], C[1] - K[1]) || 1, bi = EK_RAND / Math.sin(e.f / 2) / bl, Ki = [K[0] - (C[0] - K[0]) * bi, K[1] - (C[1] - K[1]) * bi], ri = Math.max(.2, r - 1.8), tr = q => q.cls >= 1 && q.cls <= 4 && !q.dorf && urbanAt && urbanAt(q.pts[0], q.pts[1]);
  for (let i = 0; i <= N; i++) { const [x, z] = ekBogen(e, i / N, r), [jx, jz] = ekBogen(e, i / N, ri), s = Math.abs(e.da) * r * i / N, h = N / 2; let ix, iz;
    if (i === h) [ix, iz] = Ki; else if (i < h) { ekPos(A, A.s + (e.ka - A.s) * i / h, a.w / 2 - EK_RAND, t); ix = t.x; iz = t.z; } else { ekPos(B, B.s + (e.kb - B.s) * (N - i) / h, EK_RAND - b.w / 2, t); ix = t.x; iz = t.z; }
    const c = RC[i <= h ? a.cls : b.cls]; Q.push([x, z, 6, s, c], [ix, iz, Math.max(0, 6 - Math.hypot(x - ix, z - iz)), s, c]); R.push([x, z, 4.2, s, SWC], [jx, jz, 2.4 + r - ri + 1.8, s, SWC]); }
  band(Lc[1], Q, .178 - cls * .004, cls * 2 + ort, RC); if (tr(a) || tr(b)) band(Lc[0], R, .094, 100, SWC); }
// Ecke, in deren Belagszwickel (um m Meter Richtung Haus verbreitert) der Punkt liegt, sonst null
function eckeBei(x, z, m) { const g = GK(Math.floor(x / 40), Math.floor(z / 40)); for (const S of roadSets) { const l = S.eg && S.eg.get(g); if (!l) continue;
    for (const e of l) { if (Math.hypot(x - e.C[0], z - e.C[1]) > e.r - m && moebImViereck([e.K[0], e.K[1], e.Ta[0], e.Ta[1], e.C[0], e.C[1], e.Tb[0], e.Tb[1]], x, z)) return e; } } return null; }
// Pfosten in einem Zwickel: auf das Trottoir hinter den Bogen gerückt (m Meter vom Randstein)
function eckeRaus(x, z, m) { const e = eckeBei(x, z, m); if (!e) return null; const dx = x - e.C[0], dz = z - e.C[1], l = Math.hypot(dx, dz) || 1, f = Math.max(.2, e.r - m) / l; return [e.C[0] + dx * f, e.C[1] + dz * f]; }
