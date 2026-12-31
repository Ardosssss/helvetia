/* ============================================================ Strassennamen an Kreuzungen
   Wo im Siedlungsgebiet Strassen mit verschiedenen Namen zusammentreffen (Strassennetz der Regionsdaten, Namen aus OpenStreetMap), steht an einer Ecke ein Pfosten
   mit je einer Namenstafel für jede Strasse, parallel zu ihr (höchstens drei). Es zählen Knoten mit mindestens drei Armen der Klassen 1 bis 5 ohne Brücken;
   als Siedlungsgebiet gilt, wo bis 150 m mindestens drei solche Knoten liegen. Die Ecke ist die mit dem Winkel nächst 90°, der Pfosten steht 1,1 m neben beiden Fahrbahnen,
   nicht auf einer Strasse und nicht im Haus. OSM verzeichnet die Tafeln nicht: Lage genähert. Tafeln blau mit weissem Rand und weisser Schrift, wie in den meisten Gemeinden
   (Farbe, Masse und Schrift genähert). Gebaut in 200-m-Feldern bis 230 m von der Figur (Handy 160 m, Sparbetrieb 120 m), höchstens ein Feld je halbe Sekunde. */
const SN = { F: 200, Z: new Map(), T: 0 };
const SN_SICHT = 230, SN_HOCH = .22, SN_EM = .105, SN_RW = 512, SN_RH = 56, SN_MAX = 56, SN_BLAU = '#0e518d';
const SN_PFOSTEN = new THREE.MeshLambertMaterial({ color: 0x8e9396 });
const SN_ROHR = (() => { const g = new THREE.CylinderGeometry(.032, .032, 1, 6).toNonIndexed(); return { p: g.attributes.position.array, n: g.attributes.normal.array }; })();
const _snT = {}; let _snMess = null;
function snRegion(x, z) { const R = regions.get(RK(Math.floor(x / REG), Math.floor(z / REG))); return R && R.state === 'ready' && R.set ? R : null; }
// Knoten der Region (nur die im eigenen Quadrat) nach 200-m-Feldern; einmal je Strassennetz
function snIndex(R) { const S = R.set; if (S._sn) return S._sn; const M = new Map();
  for (const k of S.nodes.keys()) { const i = k.indexOf(','), x = +k.slice(0, i) / 10, z = +k.slice(i + 1) / 10; if (x < R.x0 || x >= R.x0 + REG || z < R.z0 || z >= R.z0 + REG) continue;
    const ck = Math.floor(x / SN.F) + ',' + Math.floor(z / SN.F); let l = M.get(ck); if (!l) M.set(ck, l = []); l.push({ k, x, z, A: null }); }
  return S._sn = M; }
// Arme eines Knotens (alle geladenen Regionen, doppelte Stücke an der Regionsgrenze nur einmal), nach Richtung sortiert
function snArme(o, L) { if (o.A) return o.A; const A = [];
  for (const R of L) { const l = R.set.nodes.get(o.k); if (!l) continue;
    for (const e of l) { const rd = e.rd; if (rd.cls < 1 || rd.cls > 5 || rd.fl & 1 || rd.len < 2) continue;
      roadPos(rd, e.end ? Math.max(0, rd.len - 8) : Math.min(rd.len, 8), _snT); const a = Math.atan2(_snT.x - o.x, _snT.z - o.z);
      if (A.some(q => q.n === rd.name && Math.abs(angDiff(q.a, a)) < .15)) continue; A.push({ a, w: rd.w, n: rd.name, c: rd.cls }); } }
  A.sort((p, q) => p.a - q.a); return o.A = A; }
function snZelle(cx, cz, L) { const x0 = cx * SN.F, z0 = cz * SN.F, R = snRegion(x0 + 1, z0 + 1); if (!R) return null;
  const c = { k: cx + ',' + cz, cx, cz, x0, z0, ms: [], n: 0 }, Q = []; let nT = 0;
  for (const o of snIndex(R).get(c.k) || []) { if (nT >= SN_MAX) break; const A = snArme(o, L); if (A.length < 3) continue;
    if (new Set(A.filter(q => q.n).map(q => q.n)).size < 2) continue;
    let dicht = 0;
    for (let a = cx - 1; a <= cx + 1 && dicht < 3; a++) for (let b = cz - 1; b <= cz + 1 && dicht < 3; b++) { const RR = snRegion(a * SN.F + 1, b * SN.F + 1); if (!RR) continue;
      for (const p of snIndex(RR).get(a + ',' + b) || []) if (Math.abs(p.x - o.x) < 150 && Math.abs(p.z - o.z) < 150 && Math.hypot(p.x - o.x, p.z - o.z) < 150 && snArme(p, L).length >= 3 && ++dicht >= 3) break; }
    if (dicht < 3) continue;
    const hs = h2(Math.round(o.x * 10), Math.round(o.z * 10)); let bi = -1, bs = 1e9;
    for (let i = 0; i < A.length; i++) { let g = A[(i + 1) % A.length].a - A[i].a; if (g <= 0) g += TAU; if (g < .9) continue; const s = Math.abs(g - Math.PI / 2) + ((hs * 7 + i * .37) % 1) * .25; if (s < bs) { bs = s; bi = i; } }
    if (bi < 0) continue; const P = A[bi], N = A[(bi + 1) % A.length]; let g = N.a - P.a; if (g <= 0) g += TAU;
    const b = P.a + g / 2, d = Math.min(16, (Math.max(P.w, N.w) / 2 + 1.1) / Math.sin(Math.min(g, Math.PI) / 2)); let x = 0, z = 0, ok = false;
    for (const f of [1, 1.35, .8]) { x = o.x + Math.sin(b) * d * f; z = o.z + Math.cos(b) * d * f; const q = eckeRaus(x, z, .45); if (q) [x, z] = q; const r = nearRoad(x, z, 6, 12, true); if (r && r.d < r.rd.w / 2 + .5) continue;
      const RR = snRegion(x, z); if (RR && objImHaus(RR, x, z, .3)) continue; ok = true; break; }
    if (!ok) continue;
    const nm = []; for (const q of [P, N, ...A.slice().sort((p, q) => p.c - q.c)]) if (q.n && !nm.some(e => e[0] === q.n)) nm.push([q.n, q.a]);
    const T = nm.slice(0, Math.min(3, SN_MAX - nT)); nT += T.length; Q.push({ x, y: H(x, z), z, T }); }
  if (Q.length) snBauen(c, Q); c.q = Q;   // c.q: Pfosten mit Namen (für Prüfungen)
  return c; }
function snBauen(c, Q) { const g = _snMess || (_snMess = document.createElement('canvas').getContext('2d')), F = 'Arial, Helvetica, sans-serif', PV = SN_RH / SN_HOCH;
  const P = [], N = [], L = [];
  for (const q of Q) { const y0 = q.y - .15, h = 2.72 + .15, R = SN_ROHR;   // Pfosten bis 2,72 m
    for (let i = 0; i < R.p.length; i += 3) { P.push(q.x - c.x0 + R.p[i], y0 + (R.p[i + 1] + .5) * h, q.z - c.z0 + R.p[i + 2]); N.push(R.n[i], R.n[i + 1], R.n[i + 2]); }
    q.T.forEach(([n, s], k) => { g.font = `bold 40px ${F}`; const tm = g.measureText(n).width / 40 * SN_EM; L.push({ x: q.x, z: q.z, y: q.y + 2.46 - k * .27, a: s - Math.PI / 2, n, tm, W: clamp(tm + .16, .55, 1.3) }); }); }   // Tafeln übereinander, die oberste 2,46 bis 2,68 m
  const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gp.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  const mp = new THREE.Mesh(gp, SN_PFOSTEN); mp.position.set(c.x0, 0, c.z0); scene.add(mp); c.ms.push(mp);
  const n = L.length, tex = canvasTex(SN_RW, SN_RH * n, (cx) => { cx.fillStyle = SN_BLAU; cx.fillRect(0, 0, SN_RW, SN_RH * n); cx.textAlign = 'center'; cx.textBaseline = 'middle';
    L.forEach((e, i) => { const y = SN_RH * i, ph = SN_RW / e.W, rv = .014 * PV, rh = .014 * ph, iv = .02 * PV, ih = .02 * ph; cx.fillStyle = '#f4f4f0';   // weisser Rand 14 mm breit, 20 mm vom Tafelrand
      cx.fillRect(ih, y + iv, SN_RW - 2 * ih, rv); cx.fillRect(ih, y + SN_RH - iv - rv, SN_RW - 2 * ih, rv); cx.fillRect(ih, y + iv, rh, SN_RH - 2 * iv); cx.fillRect(SN_RW - ih - rh, y + iv, rh, SN_RH - 2 * iv);
      const sx = ph / PV * Math.min(1, (e.W - .12) / e.tm); cx.save(); cx.translate(SN_RW / 2, y + SN_RH / 2 + 1); cx.scale(sx, 1); cx.font = `bold ${Math.round(SN_EM * PV)}px ${F}`; cx.fillText(e.n, 0, 0); cx.restore(); }); });
  const S = [], UV = [], NS = [];
  L.forEach((e, i) => { const ux = Math.cos(e.a), uz = -Math.sin(e.a), fx = Math.sin(e.a), fz = Math.cos(e.a), v0 = 1 - (i + 1) / n, v1 = 1 - i / n, w = e.W / 2, y0 = e.y, y1 = e.y + SN_HOCH;
    for (const sg of [1, -1]) { const o = .045 + sg * .012, bx = e.x + fx * o - c.x0, bz = e.z + fz * o - c.z0, q = (s, yy) => [bx + ux * s * sg, yy, bz + uz * s * sg];   // neben dem Pfosten; Rückseite gespiegelt, damit die Schrift lesbar bleibt
      const V = [q(-w, y0), q(w, y0), q(w, y1), q(-w, y1)], T = [[0, v0], [1, v0], [1, v1], [0, v1]];
      for (const k of [0, 1, 2, 0, 2, 3]) { S.push(...V[k]); UV.push(...T[k]); NS.push(fx * sg, 0, fz * sg); } } });
  const gs = new THREE.BufferGeometry(); gs.setAttribute('position', new THREE.Float32BufferAttribute(S, 3)); gs.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); gs.setAttribute('normal', new THREE.Float32BufferAttribute(NS, 3));
  const mat = new THREE.MeshLambertMaterial({ map: tex }), ms = new THREE.Mesh(gs, mat); ms.position.set(c.x0, 0, c.z0); ms.userData.frei = () => { tex.dispose(); mat.dispose(); }; scene.add(ms); c.ms.push(ms); c.n = n; }
function snFrei(c) { for (const m of c.ms) { scene.remove(m); m.geometry.dispose(); if (m.userData.frei) m.userData.frei(); } SN.Z.delete(c.k); }
function updStrassennamen(px, pz) { if (!started) return; const now = performance.now(); if (now - SN.T < 500) return; SN.T = now;
  const sicht = SPAR ? 120 : coarse ? 160 : SN_SICHT, ab = (cx, cz) => Math.hypot(Math.max(cx * SN.F - px, 0, px - (cx + 1) * SN.F), Math.max(cz * SN.F - pz, 0, pz - (cz + 1) * SN.F));
  for (const c of [...SN.Z.values()]) if (ab(c.cx, c.cz) > sicht + 60) snFrei(c);
  const W = []; for (let cx = Math.floor((px - sicht) / SN.F); cx <= Math.floor((px + sicht) / SN.F); cx++) for (let cz = Math.floor((pz - sicht) / SN.F); cz <= Math.floor((pz + sicht) / SN.F); cz++) { if (SN.Z.has(cx + ',' + cz)) continue; const d = ab(cx, cz); if (d <= sicht) W.push([d, cx, cz]); }
  if (!W.length) return; W.sort((a, b) => a[0] - b[0]); const L = []; for (const R of regions.values()) if (R.state === 'ready' && R.set) L.push(R);
  for (const [, cx, cz] of W) { const c = snZelle(cx, cz, L); if (c) { SN.Z.set(c.k, c); return; } } }
