/* ============================================================ Fahrende Züge auf den Gleisen aus bahn/ (OpenStreetMap, ODbL)
   Start nur auf elektrifizierten Hauptgleisen (ohne Strassenbahn, Nebengleis, Standseilbahn), knapp ausserhalb der Gleis-Sichtweite oder an einem
   Tunnelportal; am Ende eines Gleisstücks weiter auf dem Anschlussgleis, das am geradesten weiterführt. Linksverkehr auf Doppelspur (wie in der Schweiz).
   Regional- und Schmalspurzüge halten an jedem Bahnsteig, Doppelstockzüge nur an langen (ab 200 m), Güterzüge nie; an Kopfgleisen wenden die Züge,
   in Tunnelportale fahren sie hinein (Tunnel fehlen in den Daten). Kurven begrenzen das Tempo (v ≈ √(1,65·R)), ein vorausfahrender Zug ebenso.
   Kein Fahrplan. Zugarten, Masse, Farben und Tempi genähert: weiss mit dunklem Fensterband und roter Front ähnlich den SBB-Regionalzügen,
   Doppelstockzüge, Güterzüge mit roter Lok (Container-, Kessel- und Schiebewandwagen), rote Schmalspurzüge; vorne drei weisse Lichter, hinten zwei rote. */
const ZUG = { V: new Map(), E: new Map(), ver: 0, L: [], spawnT: 0, pause: 0, pauseT: 0, t: 0, G: {}, BU: new Map(), BL: [] };   // BU: Möbelfeld -> Bahnübergänge, BL: alle gebauten Bahnübergänge
const ZUG_MAX = coarse ? 2 : 3, ZUG_TMAX = coarse ? 2 : 4, ZUG_LMAX = ZUG_MAX + ZUG_TMAX, ZUG_SICHT = BAHN_SICHT, ZUG_CAP = coarse ? 24 : 56;
const zugSegL = (w, i) => w.cum[i + 1] - w.cum[i];
// Knotenverzeichnis (1-m-Raster) aller Gleise ausser Strassen- und Standseilbahn, für die Anschlüsse an den Gleisenden
const zugArtOk = (w, w2) => w.fl & 4 ? w2.fl & 68 : !(w2.fl & 4);           // Trams nur auf Tram- und Stadtbahngleisen, Züge nie auf Tramgleisen
function zugGleis(w) { if (w.fl & 16) return; ZUG.ver++; const P = w.P;
  for (let j = 0; j < w.n; j++) { const k = Math.round(P[j * 2]) + ',' + Math.round(P[j * 2 + 1]); let a = ZUG.V.get(k); if (!a) ZUG.V.set(k, a = []); a.push(w, j); }
  for (const e of [0, 1]) { const j = e ? w.n - 1 : 0, k = Math.floor(P[j * 2] / 500) + ',' + Math.floor(P[j * 2 + 1] / 500); let a = ZUG.E.get(k); if (!a) ZUG.E.set(k, a = []); a.push(w, e); } }   // Gleisenden im 500-m-Raster (Tunnellücken)
function zugEnde(w, e) { const P = w.P, j = e ? w.n - 1 : 0, k = e ? w.n - 2 : 1, ux = P[j * 2] - P[k * 2], uz = P[j * 2 + 1] - P[k * 2 + 1], l = Math.hypot(ux, uz) || 1; return [P[j * 2], P[j * 2 + 1], ux / l, uz / l]; }   // Endpunkt, Richtung nach aussen
function zugPrell(x, z) { const cx = Math.floor(x / BAHN_F), cz = Math.floor(z / BAHN_F);   // Prellbock näher als 25 m?
  for (let a = cx - 1; a <= cx + 1; a++) for (let b = cz - 1; b <= cz + 1; b++) for (const s of BAHN.ZS.get(BAHN_FK(a, b)) || []) if (s[0] === 5 && Math.hypot(s[1] - x, s[2] - z) < 25) return true;
  return false; }
// Gleisende e (0 Anfang, 1 Ende) -> { typ 1: weiter auf (w, i, t, d) | 2: offen (Tunnelportal oder Daten noch nicht geladen) | 3: Kopfgleis }
function zugWeiter(w, e) { const C = w.zW || (w.zW = [null, null]), c = C[e]; if (c && c.v === ZUG.ver) return c.r;   // Anschlussgleis am Ende e oder null
  const j = e ? w.n - 1 : 0, [ex, ez, hx, hz] = zugEnde(w, e);
  let r = null, bs = .77; const rx = Math.round(ex), rz = Math.round(ez);
  for (let a = rx - 1; a <= rx + 1; a++) for (let b = rz - 1; b <= rz + 1; b++) { const A = ZUG.V.get(a + ',' + b); if (!A) continue;
    for (let q = 0; q < A.length; q += 2) { const w2 = A[q], j2 = A[q + 1], Q = w2.P; if ((w2 === w && j2 === j) || !zugArtOk(w, w2)) continue;
      if (Math.abs(Q[j2 * 2] - ex) > .8 || Math.abs(Q[j2 * 2 + 1] - ez) > .8) continue;
      for (const dd of [1, -1]) { const jn = j2 + dd; if (jn < 0 || jn >= w2.n) continue;
        const ux = Q[jn * 2] - Q[j2 * 2], uz = Q[jn * 2 + 1] - Q[j2 * 2 + 1], ul = Math.hypot(ux, uz); if (ul < .01) continue;
        const s = (ux * hx + uz * hz) / ul - (w2.fl & 8 ? .12 : 0);                                  // Nebengleise nur, wenn nichts anderes weiterführt
        if (s > bs) { bs = s; r = dd > 0 ? { typ: 1, w: w2, i: j2, t: 0, d: 1 } : { typ: 1, w: w2, i: j2 - 1, t: zugSegL(w2, j2 - 1), d: -1 }; } } } }
  C[e] = { v: ZUG.ver, r }; return r; }
// Gleisende e (0 Anfang, 1 Ende) -> { typ 1: weiter auf (w, i, t, d) | 2: offen (Tunnelportal ohne Gegenstück, Daten noch nicht geladen) | 3: Kopfgleis |
//   4: Lücke bis zu einem gegenüberliegenden Gleisende (Tunnel, in den Daten weggelassen), als Bezierkurve zwischen den Portalen durchfahren }
function zugBerg(w, e) { const [ex, ez, hx, hz] = zugEnde(w, e); if (feinN && feinGleis(ex, ez)) return true; const y = bahnY(w, e ? w.cum[w.n - 1] : 0, ex, ez);   // Gelände steigt vor dem Gleisende an: Tunnelportal
  for (const s of [12, 25, 45]) if (H(ex + hx * s, ez + hz * s) > y + 3.5) return true; return false; }
function zugSeite(w, e) { const C = w.zS || (w.zS = [null, null]), c = C[e]; if (c && c.v === ZUG.ver) return c.r;   // Seite (±1) des benachbarten offenen Gleisendes (Doppelspur), 0 ohne
  const [ex, ez, hx, hz] = zugEnde(w, e); let r = 0, bd = 7;
  for (let a = Math.floor((ex - 7) / 500); a <= Math.floor((ex + 7) / 500); a++) for (let b = Math.floor((ez - 7) / 500); b <= Math.floor((ez + 7) / 500); b++) for (let A = ZUG.E.get(a + ',' + b) || [], q = 0; q < A.length; q += 2) {
    const w2 = A[q], e2 = A[q + 1]; if (w2 === w && e2 === e) continue; const [bx, bz, vx, vz] = zugEnde(w2, e2), d = Math.hypot(bx - ex, bz - ez); if (d >= bd || d < .5 || vx * hx + vz * hz < .9 || zugWeiter(w2, e2)) continue;
    bd = d; r = Math.sign(hx * (bz - ez) - hz * (bx - ex)); }
  C[e] = { v: ZUG.ver, r }; return r; }
function zugGegenende(w, e) { const C = w.zL || (w.zL = [null, null]), c = C[e]; if (c && c.v === ZUG.ver) return c.r;   // nächstes offenes Gleisende gegenüber (bis 5 km, beide Richtungen höchstens 35° daneben)
  const [ex, ez, hx, hz] = zugEnde(w, e); let best = null, bd = 1e9;
  for (let a = Math.floor((ex - 5000) / 500); a <= Math.floor((ex + 5000) / 500); a++) for (let b = Math.floor((ez - 5000) / 500); b <= Math.floor((ez + 5000) / 500); b++) { const A = ZUG.E.get(a + ',' + b); if (!A) continue;
    for (let q = 0; q < A.length; q += 2) { const w2 = A[q], e2 = A[q + 1]; if ((w2 === w && e2 === e) || !zugArtOk(w, w2)) continue; const [bx, bz, vx, vz] = zugEnde(w2, e2), dx = bx - ex, dz = bz - ez, D = Math.hypot(dx, dz); if (D < 1 || D > 5000) continue;
      const ca = (dx * hx + dz * hz) / D, cb = -(dx * vx + dz * vz) / D; if (ca < .82 || cb < .82) continue; let sc = D * (2.05 - ca - cb); if (sc >= bd || zugWeiter(w2, e2) || zugPrell(bx, bz)) continue;
      const sa = zugSeite(w, e), sb = sa ? zugSeite(w2, e2) : 0; if (sa && sb === sa) { sc *= 3; if (sc >= bd) continue; }   // Doppelspur: Nachbargleis drüben auf der Gegenseite, sonst über Kreuz
      bd = sc; best = [w2, e2, bx, bz, vx, vz, D]; } }
  C[e] = { v: ZUG.ver, r: best }; return best; }
function zugAnschluss(w, e) { const C = w.zA || (w.zA = [null, null]), c = C[e]; if (c && c.v === ZUG.ver) return c;
  let r = zugWeiter(w, e); const [ex, ez, hx, hz] = zugEnde(w, e);
  if (!r && zugPrell(ex, ez)) r = { typ: 3 };
  if (!r && feinN) r = tunnelGegen(w, e, ex, ez, hx, hz);                      // Tunnel mit bekanntem anderem Portal (src/portale.js), auch in engen Bögen
  if (!r) { const best = zugGegenende(w, e);                                 // Lücke nur gegenseitig (A ist auch das beste Gegenende von B); über 150 m nur zwischen zwei Portalen am Hang
    if (best) { const [w2, e2, bx, bz, vx, vz, D] = best, b2 = zugGegenende(w2, e2);
      if (b2 && b2[0] === w && b2[1] === e && (D <= 150 || (zugBerg(w, e) && zugBerg(w2, e2))))
        r = { typ: 4, tun: true, w2, e2, L: D, A: [ex, ez], P1: [ex + hx * D / 3, ez + hz * D / 3], P2: [bx + vx * D / 3, bz + vz * D / 3], B: [bx, bz], yA: zugEndY(w, e), yB: zugEndY(w2, e2) }; } }
  if (!r) { const tun = zugBerg(w, e);
    const rk = (x, z) => Math.floor(x / REG) + '_' + Math.floor(z / REG), geladen = BAHN.R.get(rk(ex, ez)) === true && BAHN.R.get(rk(ex + hx * 40, ez + hz * 40)) === true;
    r = { typ: tun || !geladen ? 2 : 3, tun }; }
  r.v = ZUG.ver; C[e] = r; return r; }
// Läufer längs der Gleise: { w, i, t, d } auf Abschnitt i (t Meter ab Knoten i, d Richtung) oder { ext, w, e, off, d } geradeaus hinter einem offenen Gleisende
function zugVor(c, ds) {                                                    // um ds weiter; Rückgabe: was an einem Kopfgleis nicht mehr gefahren werden konnte
  for (let g = 0; g < 400 && ds > 1e-9; g++) {
    if (c.ext) { if (c.d > 0) { c.off += ds; if (!c.g || c.off <= c.g.L) return 0; ds = c.off - c.g.L; const g = c.g, w2 = g.w2; c.w = w2; c.ext = false; c.g = null;   // durch die Lücke aufs Gleis drüben
          if (g.e2) { c.i = w2.n - 2; c.t = zugSegL(w2, c.i); c.d = -1; } else { c.i = 0; c.t = 0; c.d = 1; } continue; }
      c.off -= ds; if (c.off >= 0) return 0; ds = -c.off; const w = c.w;
      c.ext = false; c.g = null; if (c.e) { c.i = w.n - 2; c.t = zugSegL(w, c.i); c.d = -1; } else { c.i = 0; c.t = 0; c.d = 1; } continue; }
    const w = c.w, L = zugSegL(w, c.i);
    if (c.d > 0) { const r = L - c.t; if (ds <= r) { c.t += ds; return 0; } ds -= r; if (c.i < w.n - 2) { c.i++; c.t = 0; continue; } c.t = L; }
    else { if (ds <= c.t) { c.t -= ds; return 0; } ds -= c.t; if (c.i > 0) { c.i--; c.t = zugSegL(w, c.i); continue; } c.t = 0; }
    const e = c.d > 0 ? 1 : 0, a = zugAnschluss(w, e);
    if (a.typ === 1) { c.w = a.w; c.i = a.i; c.t = a.t; c.d = a.d; continue; }
    if (a.typ === 2 || a.typ === 4) { c.ext = true; c.e = e; c.off = 0; c.d = 1; c.g = a.typ === 4 ? a : null; continue; }
    return ds; }
  return 0; }
function zugEndY(w, e) { const Y = w.zY || (w.zY = [null, null]); if (Y[e] === null) { const j = e ? w.n - 1 : 0, x = w.P[j * 2], z = w.P[j * 2 + 1]; Y[e] = w.fl & 4 && bahnBuendig(w, x, z) ? bahnStrasseY(x, z, w) : bahnY(w, e ? w.cum[w.n - 1] : 0, x, z) + .42; } return Y[e]; }
function zugOrt(c, o) { const w = c.w, P = w.P, tun = c.ext && feinN ? tunnelZug(c, o) : 0; if (tun === 1) return o;                            // Lage auf Schienenoberkante (Gleishöhe + 0,42 m)
  if (c.ext && c.g) { const g = c.g, t = Math.min(1, Math.max(0, c.off / g.L)), u = 1 - t, b0 = u * u * u, b1 = 3 * u * u * t, b2 = 3 * u * t * t, b3 = t * t * t;
    o.x = b0 * g.A[0] + b1 * g.P1[0] + b2 * g.P2[0] + b3 * g.B[0]; o.z = b0 * g.A[1] + b1 * g.P1[1] + b2 * g.P2[1] + b3 * g.B[1]; o.y = g.yA + (g.yB - g.yA) * t - Math.min(8, .1 * Math.max(0, Math.min(c.off, g.L - c.off) - (tun ? 130 : 0))); return o; }   // im Tunnel 10 % abgesenkt: taucht am Portal ins Gelände
  if (c.ext) { const j = c.e ? w.n - 1 : 0, k = c.e ? w.n - 2 : 1; let ux = P[j * 2] - P[k * 2], uz = P[j * 2 + 1] - P[k * 2 + 1]; const l = Math.hypot(ux, uz) || 1;
    o.x = P[j * 2] + ux / l * c.off; o.z = P[j * 2 + 1] + uz / l * c.off; o.y = zugEndY(w, c.e) - Math.min(8, .1 * Math.max(0, c.off - (tun ? 130 : 0))); return o; }
  const L = zugSegL(w, c.i), f = L > 0 ? c.t / L : 0, i = c.i; o.x = P[i * 2] + (P[i * 2 + 2] - P[i * 2]) * f; o.z = P[i * 2 + 1] + (P[i * 2 + 3] - P[i * 2 + 1]) * f;
  o.y = w.fl & 4 && bahnBuendig(w, o.x, o.z) ? bahnStrasseY(o.x, o.z, w) : bahnY(w, w.cum[i] + c.t, o.x, o.z) + .42; return o; }   // Tram: Rillenschiene bündig in der Fahrbahn
const zugKlon = c => Object.assign({}, c);
function zugSteig(x, z) { const a = BAHN.B.get(GK(Math.floor(x / 40), Math.floor(z / 40))); if (!a) return null;
  for (const q of a) if (x >= q.xa && x <= q.xb && z >= q.za && z <= q.zb && bahnInnen(q, x, z)) return q; return null; }
function zugBelegt(x, z, r, ohne) { for (const Z of ZUG.L) { if (Z === ohne) continue; const p = Z.pts; for (let i = 0; i < p.length; i += 2) if (Math.abs(p[i] - x) < r && Math.abs(p[i + 1] - z) < r && Math.hypot(p[i] - x, p[i + 1] - z) < r) return true; } return false; }

// ---- Wagenkästen: Vorlagen mit Vertexfarben (Ursprung Schienenoberkante, Wagenmitte; +z zum Ende a), dazu die Fensterscheiben (nachts beleuchtet)
const ZUG_MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
const ZUG_GLAS = new THREE.MeshLambertMaterial({ color: '#1d2327', emissive: '#cdb98e', emissiveIntensity: 0 }); nightMats.push(ZUG_GLAS);
const ZUG_GITTER = new THREE.MeshLambertMaterial({ color: '#4a4f53' });
const ZUG_WEISS = '#eceeec', ZUG_ROT = '#cf2029', ZUG_BAND = '#3a4045', ZUG_TUER = '#5e6469', ZUG_DACH = '#b8bbbd', ZUG_UNTER = '#2c2f32', ZUG_DREH = '#242628', ZUG_SCHEIBE = '#1a1f23', ZUG_BALG = '#2a2c2e';
function zugBauer() { const P = [], N = [], C = [], col = new THREE.Color(), a1 = new THREE.Vector3(), a2 = new THREE.Vector3(), n = new THREE.Vector3();
  const nor = (a, b, c) => { a1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); a2.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); return n.crossVectors(a1, a2); };
  const tri = (a, b, c, hex, ref) => { nor(a, b, c); if (ref && n.x * (a[0] - ref[0]) + n.y * (a[1] - ref[1]) + n.z * (a[2] - ref[2]) < 0) { const t = b; b = c; c = t; nor(a, b, c); }
    n.normalize(); col.set(hex); for (const p of [a, b, c]) { P.push(p[0], p[1], p[2]); N.push(n.x, n.y, n.z); C.push(col.r, col.g, col.b); } };
  const quad = (a, b, c, d, hex, ref) => { tri(a, b, c, hex, ref); tri(a, c, d, hex, ref); };
  const FL = [[0, 2, 6, 4], [1, 3, 7, 5], [0, 1, 5, 4], [2, 3, 7, 6], [0, 1, 3, 2], [4, 5, 7, 6]];   // Flächen x-, x+, y-, y+, z-, z+ (Ecke i: x = i&1, y = i>>1&1, z = i>>2)
  const hexa = (K, farbe) => { const ref = [0, 0, 0]; for (const k of K) { ref[0] += k[0] / 8; ref[1] += k[1] / 8; ref[2] += k[2] / 8; }
    FL.forEach((f, fi) => quad(K[f[0]], K[f[1]], K[f[2]], K[f[3]], typeof farbe === 'function' ? farbe(fi) : farbe, ref)); };
  const kiste = (x0, x1, y0, y1, z0, z1, farbe) => hexa([[x0, y0, z0], [x1, y0, z0], [x0, y1, z0], [x1, y1, z0], [x0, y0, z1], [x1, y0, z1], [x0, y1, z1], [x1, y1, z1]], farbe);
  const stab = (A, B, r, hex) => { const u = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize(), v = new THREE.Vector3().crossVectors(u, Math.abs(u.x) < .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize(), w = new THREE.Vector3().crossVectors(u, v);
    const K = []; for (let i = 0; i < 8; i++) { const Q = i >> 2 ? B : A, sv = (i & 1 ? 1 : -1) * r, sw = (i >> 1 & 1 ? 1 : -1) * r; K.push([Q[0] + v.x * sv + w.x * sw, Q[1] + v.y * sv + w.y * sw, Q[2] + v.z * sv + w.z * sw]); } hexa(K, hex); };
  const dach = (W, y3, h, z0, z1, hex) => { const m = 6, phi = .9, R = h / (1 - Math.cos(phi)), Q = [], ref = [0, y3 - .5, (z0 + z1) / 2];   // Tonnendach
    for (let k = 0; k <= m; k++) { const th = -phi + 2 * phi * k / m; Q.push([W / 2 * Math.sin(th) / Math.sin(phi), y3 + R * (Math.cos(th) - Math.cos(phi))]); }
    for (let k = 0; k < m; k++) { const [xa, ya] = Q[k], [xb, yb] = Q[k + 1]; quad([xa, ya, z0], [xb, yb, z0], [xb, yb, z1], [xa, ya, z1], hex, ref);
      for (const z of [z0, z1]) tri([0, y3, z], [xa, ya, z], [xb, yb, z], hex, ref); } };
  const zylinder = (r, l, y, z, hex) => { const g = new THREE.CylinderGeometry(r, r, l, 16, 1).toNonIndexed(); g.applyMatrix4(TM(0, y, z, 1, 1, 1, Math.PI / 2, 0, 0)); col.set(hex);
    const p = g.attributes.position, q = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(q.getX(i), q.getY(i), q.getZ(i)); C.push(col.r, col.g, col.b); } };
  const geo = () => { if (!P.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; };
  return { tri, quad, hexa, kiste, stab, dach, zylinder, geo }; }
function zugDrehgestelle(B, L, b) { for (const s of [-1, 1]) { B.kiste(-1.15, 1.15, .12, .88, s * b - 1.4, s * b + 1.4, ZUG_DREH); B.kiste(-1.32, 1.32, .5, .62, s * b - 1.1, s * b + 1.1, '#3a3d40'); } }
function zugStromabnehmer(B, yt, zp, hk = 5.45) { const F = '#4b4f53';                // Scherenstromabnehmer bis zum Fahrdraht (5,5 m über Schienenoberkante)
  B.kiste(-.75, .75, yt, yt + .16, zp - .55, zp + .55, '#5a5e62'); B.stab([0, yt + .16, zp + .6], [0, yt + .95, zp - .3], .045, F); B.stab([0, yt + .95, zp - .3], [0, hk, zp + .15], .035, F);
  B.kiste(-.95, .95, hk - .03, hk + .05, zp + .06, zp + .24, '#33363a'); }
// Personenwagen bzw. Lok: o = { W, L, b, y0 Kastenboden, y1 Dachansatz, dh Dachhöhe, baender [[ya, yb]], tueren [z], tb Türbreite, kab [Enden mit Führerstand ±1], farbe, stirn, tuer, pant [z], tief }
function zugPersonenwagen(o) { const K = zugBauer(), G = zugBauer(), W = o.W, L = o.L, h = W / 2, kab = o.kab || [], zA = kab.includes(-1) ? -L / 2 + 2.1 : -L / 2, zB = kab.includes(1) ? L / 2 - 2.1 : L / 2;
  K.kiste(-h, h, o.y0, o.y1, zA, zB, o.farbe); K.dach(W, o.y1, o.dh, zA, zB, ZUG_DACH);
  if (o.tief) K.kiste(-h, h, o.tief, o.y0 + .01, -o.b + 2.2, o.b - 2.2, o.farbe);                             // tiefer Boden zwischen den Drehgestellen (Doppelstock)
  if (o.y0 > .7) K.kiste(-h + .3, h - .3, .55, o.y0, -L / 2 + 3.6, L / 2 - 3.6, ZUG_UNTER);
  zugDrehgestelle(K, L, o.b);
  const inTuer = z => (o.tueren || []).some(t => Math.abs(z - t) < o.tb / 2 + .25);
  for (const [ya, yb] of o.baender || []) for (const s of [-1, 1]) {
    K.kiste(s > 0 ? h : -h - .012, s > 0 ? h + .012 : -h, ya, yb, zA + .5, zB - .5, ZUG_BAND);                  // dunkles Fensterband
    for (let z = zA + 1.3; z < zB - 1.1; z += 1.62) { if (inTuer(z) || inTuer(z + 1.3)) continue; const x = s * (h + .022);     // Scheiben 1,3 m, Säulen dazwischen
      G.quad([x, ya + .09, z], [x, yb - .09, z], [x, yb - .09, z + 1.3], [x, ya + .09, z + 1.3], '#ffffff', [0, (ya + yb) / 2, z + .65]); } }
  for (const t of o.tueren || []) for (const s of [-1, 1]) { const yt = (o.baender && o.baender.length ? o.baender[0][1] : o.y1 - .5) + .2, yu = (o.tief && Math.abs(t) < o.b - 2.2 ? o.tief : o.y0) + .06;
    K.kiste(s > 0 ? h : -h - .02, s > 0 ? h + .02 : -h, yu, yt, t - o.tb / 2, t + o.tb / 2, o.tuer || ZUG_TUER);
    const x = s * (h + .03), ya = yt - 1.0; for (const z0 of [t - o.tb / 2 + .1, t + .05]) G.quad([x, ya, z0], [x, yt - .12, z0], [x, yt - .12, z0 + o.tb / 2 - .15], [x, ya, z0 + o.tb / 2 - .15], '#ffffff', [0, ya, z0 + .3]); }
  for (const e of [-1, 1]) if (!kab.includes(e) && !o.ohneBalg) K.kiste(-1, 1, o.y0 + .15, o.y1 - .1, e > 0 ? L / 2 : -L / 2 - .28, e > 0 ? L / 2 + .28 : -L / 2, ZUG_BALG);   // Faltenbalg
  const yW = o.yW || o.y0 + 1.0, yS = o.yS || o.y1 - .3, yT = o.y1 + o.dh * .75;
  for (const e of kab) { const Z = (z, x, y) => [x, y, e * z], zN = L / 2 - 2.1, F = fi => (e > 0 ? fi === 5 : fi === 4);   // Führerstand: Front nach aussen geneigt, Scheibe dunkel
    K.hexa([Z(zN, -h, o.y0), Z(zN, h, o.y0), Z(zN, -h, yW), Z(zN, h, yW), Z(L / 2, -h + .12, o.y0), Z(L / 2, h - .12, o.y0), Z(L / 2, -h + .12, yW), Z(L / 2, h - .12, yW)], o.stirn);
    K.hexa(e > 0 ? [Z(zN, -h, yW), Z(zN, h, yW), Z(zN, -h, yS), Z(zN, h, yS), Z(L / 2, -h + .12, yW), Z(L / 2, h - .12, yW), Z(L / 2 - .7, -h + .2, yS), Z(L / 2 - .7, h - .2, yS)]
      : [Z(L / 2, -h + .12, yW), Z(L / 2, h - .12, yW), Z(L / 2 - .7, -h + .2, yS), Z(L / 2 - .7, h - .2, yS), Z(zN, -h, yW), Z(zN, h, yW), Z(zN, -h, yS), Z(zN, h, yS)], fi => F(fi) ? ZUG_SCHEIBE : o.stirn);
    K.hexa(e > 0 ? [Z(zN, -h, yS), Z(zN, h, yS), Z(zN, -h * .8, yT), Z(zN, h * .8, yT), Z(L / 2 - .7, -h + .2, yS), Z(L / 2 - .7, h - .2, yS), Z(L / 2 - 1.3, -h * .7, yT), Z(L / 2 - 1.3, h * .7, yT)]
      : [Z(L / 2 - .7, -h + .2, yS), Z(L / 2 - .7, h - .2, yS), Z(L / 2 - 1.3, -h * .7, yT), Z(L / 2 - 1.3, h * .7, yT), Z(zN, -h, yS), Z(zN, h, yS), Z(zN, -h * .8, yT), Z(zN, h * .8, yT)], o.stirn);
    for (const s of [-1, 1]) K.kiste(s > 0 ? h : -h - .015, s > 0 ? h + .015 : -h, yW + .1, yS - .05, e > 0 ? zN - 1.1 : -zN + .2, e > 0 ? zN - .2 : -zN + 1.1, ZUG_SCHEIBE); }   // Seitenfenster Führerstand
  for (const zp of o.pant || []) zugStromabnehmer(K, o.y1 + o.dh, zp, o.fd);
  if (o.sockel) for (const s of [-1, 1]) K.kiste(s > 0 ? h : -h - .008, s > 0 ? h + .008 : -h, o.y0, o.sockel[0], zA, zB, o.sockel[1]);   // farbiger Sockel (Tram)
  return { k: K.geo(), g: G.geo(), L, b: o.b, kab, W, hoch: o.y1 + o.dh, lu: o.y0 + .42, lo: [(yS + yT) / 2, .94] }; }
function zugGueterBlender(art) {                          // Güterwagen aus Blender (modelle/zug.glb, pipeline/blender/zug.py): Farben wie bisher, 0-3 je Art, 4 Dach, 5 Unterbau, 6 Drehgestell, 8 Puffer, 10 Metall
  const M = KUH.Zug; if (!M || !(M[art] || M[art + '_grob'])) return null; const R = '#3a3c3e', L = { contA: 19.7, contB: 19.7, kessel: 16.2, schiebe: 23 }[art];
  const P = { contA: [R, '#9a3c30', '#2e5e8e', R], contB: [R, '#d5d1c3', '#3d6a4a', '#85898c'], kessel: [R, '#cfd1d2', '#b9bbbc', '#8e9194'], schiebe: ['#a6aaad', R, '#6c7175', R] }[art];
  const k = tierGeo(M, art, [...P, '#9a9ea1', R, ZUG_DREH, R, '#2a2b2d', R, '#4b4f53']); if (!k) return null;
  return { k, g: null, L, b: L * .36, kab: [], lu: 1.05, lo: null, W: 2.85, hoch: art === 'kessel' ? 4.32 : art === 'schiebe' ? 4.28 : 3.86 }; }
function zugGueterwagen(art) { const B = zugGueterBlender(art); if (B) return B; const K = zugBauer(), L = { contA: 19.7, contB: 19.7, kessel: 16.2, schiebe: 23 }[art], b = L * .36, R = '#3a3c3e';
  if (art !== 'schiebe') { K.kiste(-1.4, 1.4, .95, 1.25, -L / 2, L / 2, R); K.kiste(-1.2, 1.2, .62, .95, -L / 2 + 2.4, L / 2 - 2.4, ZUG_UNTER); }
  zugDrehgestelle(K, L, b);
  for (const e of [-1, 1]) for (const s of [-1, 1]) K.kiste(s * .88 - .17, s * .88 + .17, .88, 1.2, e > 0 ? L / 2 : -L / 2 - .45, e > 0 ? L / 2 + .45 : -L / 2, '#2a2b2d');   // Puffer
  const box = (z0, z1, c) => { K.kiste(-1.22, 1.22, 1.27, 3.86, z0, z1, c); for (let z = z0 + .5; z < z1 - .3; z += .9) for (const s of [-1, 1]) K.kiste(s > 0 ? 1.22 : -1.235, s > 0 ? 1.235 : -1.22, 1.35, 3.78, z, z + .12, c); };   // Container mit Sicken
  if (art === 'contA') { box(-9.4, 2.79, '#9a3c30'); box(3.05, 9.11, '#2e5e8e'); }
  if (art === 'contB') { box(-9.4, -3.34, '#d5d1c3'); box(-3.08, 2.98, '#3d6a4a'); box(3.24, 9.3, '#85898c'); }
  if (art === 'kessel') { K.zylinder(1.4, 12.6, 2.72, 0, '#cfd1d2'); K.kiste(-.42, .42, 4.0, 4.32, -.5, .5, '#b9bbbc'); K.kiste(-.35, .35, 4.12, 4.16, -6.2, 6.2, '#8e9194'); }
  if (art === 'schiebe') { K.kiste(-1.42, 1.42, .95, 1.25, -L / 2, L / 2, R); K.kiste(-1.42, 1.42, 1.25, 4.02, -L / 2 + .35, L / 2 - .35, '#a6aaad'); K.dach(2.84, 4.02, .26, -L / 2 + .35, L / 2 - .35, '#9a9ea1');
    for (const z of [-L / 4, 0, L / 4]) for (const s of [-1, 1]) K.kiste(s > 0 ? 1.42 : -1.445, s > 0 ? 1.445 : -1.42, 1.3, 3.98, z - .07, z + .07, '#6c7175'); }
  return { k: K.geo(), g: null, L, b, kab: [], lu: 1.05, lo: null, W: 2.85, hoch: art === 'kessel' ? 4.32 : art === 'schiebe' ? 4.28 : 3.86 }; }
const ZUG_O = {                                            // Masse und Farben der Personenwagen, Loks und Trams (pipeline/blender/zug.py baut mit denselben Massen)
  regioK: { W: 2.9, L: 25, b: 8.6, y0: 1, y1: 3.55, dh: .45, baender: [[1.9, 2.8]], tueren: [-7, 5.2], tb: 1.3, kab: [1], farbe: ZUG_WEISS, stirn: ZUG_ROT, yW: 1.95, yS: 3.15 },
  regioM: { W: 2.9, L: 25, b: 8.6, y0: 1, y1: 3.55, dh: .45, baender: [[1.9, 2.8]], tueren: [-7, 7], tb: 1.3, farbe: ZUG_WEISS, pant: [-3] },
  dostoK: { W: 2.8, L: 26.8, b: 9.6, y0: 1.1, y1: 4.2, dh: .42, baender: [[1.05, 1.85], [2.7, 3.6]], tueren: [-11.2, 8.6], tb: 1.3, kab: [1], farbe: ZUG_WEISS, stirn: ZUG_ROT, tief: .5, yW: 2.25, yS: 3.5 },
  dostoM: { W: 2.8, L: 26.8, b: 9.6, y0: 1.1, y1: 4.2, dh: .42, baender: [[1.05, 1.85], [2.7, 3.6]], tueren: [-11.2, 11.2], tb: 1.3, farbe: ZUG_WEISS, tief: .5, pant: [0] },
  schmalK: { W: 2.65, L: 18, b: 6.2, y0: .95, y1: 3.2, dh: .38, baender: [[1.75, 2.6]], tueren: [-5.8, 3.6], tb: 1.2, kab: [1], farbe: '#b3222a', stirn: '#b3222a', tuer: '#8a1a21', yW: 1.8, yS: 2.85 },
  schmalM: { W: 2.65, L: 18, b: 6.2, y0: .95, y1: 3.2, dh: .38, baender: [[1.75, 2.6]], tueren: [-6, 6], tb: 1.2, farbe: '#b3222a', tuer: '#8a1a21', pant: [-2.5] },
  schmalWK: { W: 2.65, L: 18, b: 6.2, y0: .95, y1: 3.2, dh: .38, baender: [[1.75, 2.6]], tueren: [-5.8, 3.6], tb: 1.2, kab: [1], farbe: ZUG_WEISS, stirn: ZUG_ROT, yW: 1.8, yS: 2.85 },
  schmalWM: { W: 2.65, L: 18, b: 6.2, y0: .95, y1: 3.2, dh: .38, baender: [[1.75, 2.6]], tueren: [-6, 6], tb: 1.2, farbe: ZUG_WEISS, pant: [-2.5] },
  lok: { W: 2.95, L: 18.6, b: 5.7, y0: 1.15, y1: 3.75, dh: .32, kab: [-1, 1], farbe: ZUG_ROT, stirn: ZUG_ROT, pant: [-4.2, 4.2], ohneBalg: true, yW: 2.2, yS: 3.25,
    baender: [[2.4, 3.3]], tueren: [] },
  ...Object.fromEntries(['b', 'g', 'r', 'o'].flatMap(k => { const c = { b: '#1f5aa5', g: '#2f8a3e', r: '#c8202a', o: '#d4462c' }[k], T = { W: 2.4, y0: .32, y1: 3.2, dh: .26, baender: [[.98, 2.5]], tb: 1.3, farbe: ZUG_WEISS, yW: 1.0, yS: 2.6, fd: 5.78, sockel: [.92, c] };
    return [['tramK' + k, Object.assign({}, T, { L: 9.6, b: 3.0, tueren: [-2.6], kab: [1], stirn: c })], ['tramM' + k, Object.assign({}, T, { L: 7.6, b: 2.3, tueren: [0], pant: [0] })]]; })) };   // Tram: Niederflur, Sockel und Front in der Stadtfarbe (genähert)
const ZUG_TYP = { ...Object.fromEntries(Object.keys(ZUG_O).map(n => [n, () => zugBlender(n, ZUG_O[n]) || zugPersonenwagen(ZUG_O[n])])),   // Blender-Modell, sonst wie bisher aus Kisten
  contA: () => zugGueterwagen('contA'), contB: () => zugGueterwagen('contB'), kessel: () => zugGueterwagen('kessel'), schiebe: () => zugGueterwagen('schiebe') };
function zugBlender(n, o) {                                // Personenwagen, Lok und Tram aus Blender (modelle/zug.glb, pipeline/blender/zug.py): Farben je Typ wie bisher, Lampenlagen aus denselben Massen
  const art = n.replace(/^schmalW/, 'schmal').replace(/^(tram[KM])[bgro]$/, '$1'), M = KUH.Zug; if (!M || !(M[art] || M[art + '_grob'])) return null;
  const k = tierGeo(M, art, [o.farbe, o.stirn || o.farbe, ZUG_BAND, o.tuer || ZUG_TUER, ZUG_DACH, ZUG_UNTER, ZUG_DREH, ZUG_SCHEIBE, ZUG_BALG, o.sockel ? o.sockel[1] : o.farbe, '#4b4f53']);
  if (!k) return null; const g = tierGeo(M, art + '_glas', ['#ffffff']), yS = o.yS || o.y1 - .3, yT = o.y1 + o.dh * .75;
  return { k, g, L: o.L, b: o.b, kab: o.kab || [], W: o.W, hoch: o.y1 + o.dh, lu: o.y0 + .42, lo: [(yS + yT) / 2, 1.22] }; }   // obere Lampe auf der stärker geneigten Stirn
function zugTyp(n) { let G = ZUG.G[n]; if (G) return G; const V = ZUG_TYP[n](); G = ZUG.G[n] = Object.assign(V, { n: 0 }); ABM['zug_' + n] = [V.L / 2, V.W / 2 + .03, V.hoch];   // Kastenmasse für die Kollision (d_ent.js)
  G.mk = new THREE.InstancedMesh(V.k, ZUG_MAT, ZUG_CAP); G.mk.castShadow = !coarse; G.mk.receiveShadow = true; G.mk.frustumCulled = false; G.mk.count = 0; scene.add(G.mk);
  if (V.g) { G.mg = new THREE.InstancedMesh(V.g, n === 'lok' ? ZUG_GITTER : ZUG_GLAS, ZUG_CAP); G.mg.frustumCulled = false; G.mg.count = 0; scene.add(G.mg); }   // Lok: Lüftergitter statt Fenster, unbeleuchtet
  return G; }
const ZUG_LAMPE = new THREE.BoxGeometry(.24, .18, .07);
function zugLampen() { if (ZUG.lw) return; ZUG.lw = new THREE.InstancedMesh(ZUG_LAMPE, new THREE.MeshBasicMaterial({ color: '#fff7de' }), ZUG_LMAX * 3); ZUG.lr = new THREE.InstancedMesh(ZUG_LAMPE, new THREE.MeshBasicMaterial({ color: '#ff2a1a' }), ZUG_LMAX * 2);
  for (const m of [ZUG.lw, ZUG.lr]) { m.frustumCulled = false; m.count = 0; scene.add(m); } }

// ---- Zugarten und Aufstellung
function zugArt(w) { const r = Math.random(); if (w.fl & 4) return 'tram';
  if (w.spur < 1.3 || w.fl & 32) return 'schmal';
  return r < .45 ? 'regio' : r < .72 ? 'dosto' : 'gueter'; }
function zugZusammen(art, x, z) { const r = Math.random, F = [], sw = x > 47000 || (z > 18000 && x > -40000) ? 'schmal' : 'schmalW';   // Schmalspur rot in Graubünden, im Wallis und in Uri, sonst weiss mit roter Front (genähert)
  if (art === 'regio') { F.push(['regioK', false]); for (let i = 1 + (r() * 3 | 0); i > 0; i--) F.push(['regioM', false]); F.push(['regioK', true]); }
  else if (art === 'dosto') { F.push(['dostoK', false]); for (let i = 2 + (r() * 3 | 0); i > 0; i--) F.push(['dostoM', false]); F.push(['dostoK', true]); }
  else if (art === 'tram') { const k = Math.hypot(x + 48450, z + 82290) < 15000 ? 'g' : Math.hypot(x + 59900, z + 15570) < 15000 ? 'r' : x < -120000 ? 'o' : 'b';   // Basel grün, Bern rot, Genf orangerot, sonst blau (Zürich)
    F.push(['tramK' + k, false]); for (let i = 2 + (r() < .5 ? 1 : 0); i > 0; i--) F.push(['tramM' + k, false]); F.push(['tramK' + k, true]); }
  else if (art === 'schmal') { F.push([sw + 'K', false]); for (let i = r() * 2 | 0; i > 0; i--) F.push([sw + 'M', false]); F.push([sw + 'K', true]); }
  else { F.push(['lok', false]); const n = (coarse ? 5 : 8) + (r() * (coarse ? 3 : 7) | 0), A = ['contA', 'contB', 'kessel', 'schiebe'], a = A[r() * 4 | 0], b = A[r() * 4 | 0];
    for (let i = 0; i < n; i++) F.push([i < n / 2 ? a : (r() < .5 ? 'contA' : b === 'contA' ? 'contB' : b), false]); }
  return F.map(([typ, rev]) => ({ typ, rev, a: null, b: null, m: new THREE.Matrix4(), x: 0, z: 0, s: 0 })); }
const ZUG_TEMPO = { tram: [14, 1.0, 1.1], regio: [33, .9, .8], dosto: [38, .6, .7], gueter: [26, .25, .4], schmal: [19, .6, .7] };   // Höchsttempo m/s, Anfahr- und Bremsverzögerung m/s²
function zugBau(art, kopf) { const o = zugOrt(kopf, {}), F = zugZusammen(art, o.x, o.z), pr = zugKlon(kopf); pr.d = -pr.d; let len = 0;
  const geh = ds => zugVor(pr, ds) === 0, her = () => { const c = zugKlon(pr); c.d = -c.d; return c; };
  for (const f of F) { const G = zugTyp(f.typ); if (!geh(G.L / 2 - G.b)) return null; f.a = her(); if (!geh(2 * G.b)) return null; f.b = her(); const gap = art === 'tram' ? .25 : .6; if (!geh(G.L / 2 - G.b + gap)) return null; len += G.L + gap; }
  const [vmax, acc, br] = ZUG_TEMPO[art], vm = kopf.w.fl & 32 ? 8 : kopf.w.fl & 64 ? Math.min(vmax, 17) : vmax;
  return { art, F, kopf, schluss: her(), len, v: vm * .85, vmax: vm, acc, br, odo: 0, A: [], aT: 0, zust: 'fahrt', wt: 0, wf: 0, bedient: new Set(), gew: false, pts: [], halt: art !== 'gueter', qs: null, plan: null }; }
function zugNeu(px, pz, erzw, tram) {                                             // neuen Zug einsetzen: knapp ausserhalb der Gleis-Sichtweite Richtung Figur, oder aus einem Tunnelportal
  const r0 = erzw ? ZUG_SICHT * .3 : ZUG_SICHT + 60, r1 = erzw ? ZUG_SICHT : ZUG_SICHT + 200, K = [], T = [];
  const c0 = Math.floor((px - r1) / BAHN_F), c1 = Math.floor((px + r1) / BAHN_F), d0 = Math.floor((pz - r1) / BAHN_F), d1 = Math.floor((pz + r1) / BAHN_F);
  for (let cx = c0; cx <= c1; cx++) for (let cz = d0; cz <= d1; cz++) { const L = BAHN.Z.get(BAHN_FK(cx, cz)); if (!L) continue;
    for (let q = 0; q < L.length; q += 2) { const w = L[q], i = L[q + 1], P = w.P; if (tram ? !(w.fl & 4) || w.fl & 8 : !(w.fl & 2) || w.fl & 28) continue;   // Trams nur auf Tramgleisen
      const l = zugSegL(w, i); for (let t = Math.min(20, l / 2); t < l; t += 40) { const f = t / l, x = P[i * 2] + (P[i * 2 + 2] - P[i * 2]) * f, z = P[i * 2 + 1] + (P[i * 2 + 3] - P[i * 2 + 1]) * f, dd = Math.hypot(x - px, z - pz); if (dd >= r0 && dd <= r1) K.push([w, i, t]); }
      if (!erzw && !tram) for (const e of [0, 1]) { if ((e ? w.n - 2 : 0) !== i) continue; const j = e ? w.n - 1 : 0, de = Math.hypot(P[j * 2] - px, P[j * 2 + 1] - pz); if (de < 50 || de > ZUG_SICHT) continue;
        const a = zugAnschluss(w, e); if (a.typ === 4 || (a.typ === 2 && a.tun)) T.push([w, e, a]); } } }
  const ab = tram ? 3.2 : 4.3, tol = tram ? 1 : 1.3, recht = (x, z, tx, tz) => { const rx = -tz, rz = tx, re = bahnGleisNah(x + rx * ab, z + rz * ab, tol), li = bahnGleisNah(x - rx * ab, z - rz * ab, tol); return re && !li ? 1 : li && !re ? -1 : 0; };   // Nachbargleis rechts (1) oder links (-1)
  for (let v = 0; v < 8; v++) { const portal = T.length && (Math.random() < .5 || !K.length); let kopf;
    if (portal) { const [w, e, a] = T[Math.random() * T.length | 0], P = w.P, j = e ? w.n - 1 : 0, k = e ? w.n - 2 : 1, l = Math.hypot(P[j * 2] - P[k * 2], P[j * 2 + 1] - P[k * 2 + 1]) || 1;
      const tx = (P[k * 2] - P[j * 2]) / l, tz = (P[k * 2 + 1] - P[j * 2 + 1]) / l; if (recht(P[j * 2] + tx * 30, P[j * 2 + 1] + tz * 30, tx, tz) < 0) continue;   // Gleis für die Gegenrichtung
      kopf = { ext: true, w, e, off: Math.min(6 + Math.random() * 30, a.typ === 4 ? a.L * .8 : 99), d: -1, g: a.typ === 4 ? a : null }; }
    else { if (!K.length) return false; const [w, i, t] = K[Math.random() * K.length | 0], P = w.P, l = zugSegL(w, i); if (l < 1) continue;
      const tx = (P[i * 2 + 2] - P[i * 2]) / l, tz = (P[i * 2 + 3] - P[i * 2 + 1]) / l, mx = P[i * 2] + tx * t, mz = P[i * 2 + 1] + tz * t, s = recht(mx, mz, tx, tz);
      const sv = tram ? -s : s, d = erzw ? (sv || (Math.random() < .5 ? 1 : -1)) : (tx * (px - mx) + tz * (pz - mz) > 0 ? 1 : -1); if (!erzw && sv && sv !== d) continue;   // Züge links (Nachbargleis rechts), Trams rechts wie der Strassenverkehr
      kopf = { w, i, t, d }; }
    const o = zugOrt(kopf, {}); if (zugBelegt(o.x, o.z, erzw ? 150 : tram ? 200 : 400)) continue;
    const Z = zugBau(zugArt(kopf.w), kopf); if (!Z) continue; ZUG.L.push(Z); zugLampen(); zugZeichnen(px, pz); return true; }
  return false; }
// ---- Vorausschau (alle 0,4 s): Kopfgleis, Bahnsteighalt, Kurven, vorausfahrender Zug -> Einschränkungen [Ort (Laufmeter), Tempo, Grund, Bahnsteige]
function zugSchau(Z) { const p = zugKlon(Z.kopf), o = {}, A = Z.A.filter(e => e[1] > 0 && e[0] < Z.odo && e[0] > Z.odo - Z.len), lim = Math.min(1100, Z.v * Z.v / (2 * Z.br) + 260), W = [];
  zugOrt(p, o); let lx = o.x, lz = o.z, d = 0, lauf = null;
  while (d < lim) { const rest = zugVor(p, 10); d += 10 - rest; zugOrt(p, o);
    if (rest > 0) { A.push([Z.odo + d - (Z.art === 'tram' ? 4 : 8), 0, 'ende']); break; }
    const hx = o.x - lx, hz = o.z - lz, hl = Math.hypot(hx, hz); lx = o.x; lz = o.z; if (hl < .5) continue;
    const an = Math.atan2(hx, hz); W.push(an); if (W.length > 5) W.shift();
    if (W.length === 5) { let da = Math.abs(an - W[0]); if (da > Math.PI) da = 2 * Math.PI - da; const R = 40 / Math.max(da, 1e-4); if (R < 2500) { const vl = Math.sqrt(1.65 * R); if (vl < Z.vmax) A.push([Z.odo + d - 20, vl, 'kurve']); } }
    if (zugBelegt(o.x, o.z, 2.2, Z)) { A.push([Z.odo + d - (Z.art === 'tram' ? 20 : 40), 0, 'folge']); break; }
    if (Z.art === 'tram' && d < 70) { let rot = false; for (const z of AMPEL.L) { if (Math.abs(z.bx - o.x) > 7 || Math.abs(z.bz - o.z) > 7 || z.dx * hx + z.dz * hz < .7 * hl) continue;   // Lichtsignal voraus in Fahrtrichtung
        const st = ampelZustand(z); if (st !== 2 && !(st === 3 && d < 15)) { rot = true; break; } } if (rot) { A.push([Z.odo + d - 2, 0, 'ampel']); break; } }
    if (Z.art === 'tram' && d < 45 && !(ZUG.t < Z.autoIgn)) { let frei = !(Math.abs(o.x - camX) < 2.2 && Math.abs(o.z - camZ) < 2.2);   // Tram bremst für Autos und die Figur auf dem Gleis
      if (frei) for (const t of traffic) if (t.live && Math.abs(t.x - o.x) < 2 && Math.abs(t.z - o.z) < 2) { frei = false; break; }
      if (!frei) { A.push([Z.odo + d - 7, 0, 'auto']); break; } }
    if (d < (Z.art === 'tram' ? 120 : 320) && Z.v > 3 && Math.abs(o.x - camX) < 4 && Math.abs(o.z - camZ) < 4 && Math.hypot(o.x - camX, o.z - camZ) < 2.2 && ZUG.t - (Z.horn || -99) > 6) Z.horn = ZUG.t;   // Figur steht am Gleis vor dem Zug: Signalhorn (klang.js)
    for (const b of ZUG.BL) if (Math.abs(o.x - b.x) < b.r + 8 && Math.abs(o.z - b.z) < b.r + 8 && Math.hypot(o.x - b.x, o.z - b.z) < b.r + 7 && (d < Z.v * 28 + 40 || (Z.v < 1 && d < 80))) b.zuBis = ZUG.t + 1.5;   // Bahnübergang voraus: etwa 28 s vorher schliessen
    if (Z.halt && !Z.plan && !p.ext) { const ov = Z.art === 'tram' ? 2.2 : 2.9, nx = -hz / hl * ov, nz = hx / hl * ov, q = zugSteig(o.x + nx, o.z + nz) || zugSteig(o.x - nx, o.z - nz);
      if (q && !Z.bedient.has(q)) { if (!lauf) lauf = { a: d, b: d, qs: new Set() }; lauf.b = d; lauf.qs.add(q); }
      else if (lauf) { if (lauf.b - lauf.a >= (Z.art === 'dosto' ? 200 : Z.art === 'tram' ? 15 : 40)) Z.plan = [Z.odo + lauf.b - 2, 0, 'halt', [...lauf.qs]]; lauf = null; } } }
  if (Z.plan && Z.plan[0] > Z.odo - 3) A.push(Z.plan); else Z.plan = null;   // einmal geplanter Halt bleibt bis zum Halten bestehen
  Z.A = A; }
function zugWende(Z) { for (const f of Z.F) { f.a.d = -f.a.d; f.b.d = -f.b.d; } Z.kopf.d = -Z.kopf.d; Z.schluss.d = -Z.schluss.d; const k = Z.kopf; Z.kopf = Z.schluss; Z.schluss = k;
  Z.gew = !Z.gew; Z.A = []; Z.aT = 0; Z.v = 0; Z.plan = null; zugAmSteig(Z); }
function zugAmSteig(Z) { const ov = Z.art === 'tram' ? 2.2 : 2.9; for (const f of Z.F) for (const s of [-1, 1]) { const c = Math.cos(f.yaw || 0), sn = Math.sin(f.yaw || 0), q = zugSteig(f.x + c * ov * s, f.z - sn * ov * s); if (q) Z.bedient.add(q); } }   // Bahnsteige längs des stehenden Zuges gelten als bedient
function zugFahr(Z, dt) {
  Z.aT -= dt; if (Z.aT <= 0) { Z.aT = .4; zugSchau(Z); }
  if (Z.zust === 'steht') { Z.wt -= dt; if (Z.wt > 0) return; if (Z.grund === 'ende') zugWende(Z); else { for (const q of Z.qs || []) Z.bedient.add(q); zugAmSteig(Z); Z.plan = null; } Z.zust = 'fahrt'; Z.A = Z.A.filter(e => e[1] > 0); Z.aT = 0; return; }
  let va = Z.vmax, stop = null, sr = 1e9;
  for (const e of Z.A) { const rem = e[0] - Z.odo;
    if (e[1] > 0) { if (rem < -Z.len) continue; va = Math.min(va, rem < 0 ? e[1] : Math.sqrt(e[1] * e[1] + 2 * Z.br * rem)); }
    else { if (rem < -2) continue; va = Math.min(va, Math.sqrt(2 * Z.br * Math.max(0, rem))); if (rem < sr) { sr = rem; stop = e; } } }
  if (stop && sr < 1.5 && Z.v < 1.3) { Z.v = 0;
    if (stop[2] === 'folge') { Z.wf += dt; if (Z.wf > 45) { Z.wf = 0; zugWende(Z); } return; }
    if (stop[2] === 'ampel') return;
    if (stop[2] === 'auto') { Z.wa = (Z.wa || 0) + dt; if (Z.wa > 6) { Z.wa = 0; Z.autoIgn = ZUG.t + 10; Z.aT = 0; } return; }   // nach 6 s Warten weiter (sonst kann es sich verkeilen)
    Z.zust = 'steht'; Z.grund = stop[2]; Z.qs = stop[3]; const tr = Z.art === 'tram'; Z.wt = stop[2] === 'ende' ? (tr ? 40 : 90) + Math.random() * (tr ? 30 : 60) : (tr ? 12 : 22) + Math.random() * (tr ? 10 : 20); return; }
  Z.wf = 0; Z.v = Z.v < va ? Math.min(va, Z.v + Z.acc * dt) : Math.max(va, Z.v - Z.br * 1.6 * dt);
  const ds = Z.v * dt; if (ds <= 0) return;
  const rest = zugVor(Z.kopf, ds), m = ds - rest; if (rest > 0) { Z.v = 0; Z.zust = 'steht'; Z.grund = 'ende'; Z.wt = 90; }
  for (const f of Z.F) { zugVor(f.a, m); zugVor(f.b, m); } zugVor(Z.schluss, m); Z.odo += m; }
// ---- Zeichnen: je Wagentyp ein InstancedMesh (Kasten, Scheiben), Lage aus den beiden Drehgestellen; Lichter an Spitze und Schluss
const _zA = {}, _zB = {}, _zE = new THREE.Euler(0, 0, 0, 'YXZ'), _zQ = new THREE.Quaternion(), _zV = new THREE.Vector3(), _zS = new THREE.Vector3(1, 1, 1), _zM = new THREE.Matrix4();
function zugZeichnen(px, pz) { for (const k in ZUG.G) ZUG.G[k].n = 0; let nw = 0, nr = 0;
  for (const Z of ZUG.L) { Z.pts.length = 0; const ko = zugOrt(Z.kopf, _zA); Z.pts.push(ko.x, ko.z);
    for (const f of Z.F) { const a = zugOrt(f.a, _zA), b = zugOrt(f.b, _zB), dx = a.x - b.x, dz = a.z - b.z, hz = Math.hypot(dx, dz) || 1; Z.pts.push(a.x, a.z, b.x, b.z);
      let yaw = Math.atan2(dx, dz), pit = Math.atan2(a.y - b.y, hz); f.x = (a.x + b.x) / 2; f.z = (a.z + b.z) / 2; f.y = (a.y + b.y) / 2; f.yaw = yaw; if (f.rev) { yaw += Math.PI; pit = -pit; }
      _zE.set(-pit, yaw, 0, 'YXZ'); _zQ.setFromEuler(_zE); f.m.compose(_zV.set(f.x, (a.y + b.y) / 2, f.z), _zQ, _zS);
      const G = zugTyp(f.typ); f.sicht = Math.hypot(f.x - px, f.z - pz) < ZUG_SICHT + 40; if (!f.sicht || G.n >= ZUG_CAP) continue;
      G.mk.setMatrixAt(G.n, f.m); if (G.mg) G.mg.setMatrixAt(G.n, f.m); G.n++; }
    const so = zugOrt(Z.schluss, _zA); Z.pts.push(so.x, so.z);
    let bx0 = 1e9, bz0 = 1e9, bx1 = -1e9, bz1 = -1e9; for (let i = 0; i < Z.pts.length; i += 2) { const x = Z.pts[i], z = Z.pts[i + 1]; if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (z < bz0) bz0 = z; if (z > bz1) bz1 = z; } Z.bb = [bx0, bz0, bx1, bz1];
    const vorn = Z.F[Z.gew ? Z.F.length - 1 : 0], hinten = Z.F[Z.gew ? 0 : Z.F.length - 1];
    for (const [f, aAus, weiss] of [[vorn, !Z.gew, true], [hinten, Z.gew, false]]) { if (!f.sicht) continue; const G = zugTyp(f.typ), zs = (aAus ? 1 : -1) * (f.rev ? -1 : 1), kab = G.kab.includes(zs);
      const P = [[-.85, G.lu, zs * (G.L / 2 + .04)], [.85, G.lu, zs * (G.L / 2 + .04)]]; if (weiss && kab && G.lo) P.push([0, G.lo[0], zs * (G.L / 2 - G.lo[1])]);
      for (const [x, y, z] of P) { _zM.makeTranslation(x, y, z).premultiply(f.m); if (weiss && nw < ZUG_LMAX * 3) ZUG.lw.setMatrixAt(nw++, _zM); else if (!weiss && nr < ZUG_LMAX * 2) ZUG.lr.setMatrixAt(nr++, _zM); } } }
  for (const k in ZUG.G) { const G = ZUG.G[k]; G.mk.count = G.n; G.mk.visible = G.n > 0; G.mk.instanceMatrix.needsUpdate = true; if (G.mg) { G.mg.count = G.n; G.mg.visible = G.n > 0; G.mg.instanceMatrix.needsUpdate = true; } }
  if (ZUG.lw) { ZUG.lw.count = nw; ZUG.lr.count = nr; ZUG.lw.visible = nw > 0; ZUG.lr.visible = nr > 0; ZUG.lw.instanceMatrix.needsUpdate = ZUG.lr.instanceMatrix.needsUpdate = true; } }
function updZuege(dt, px, pz) { ZUG.t += dt; zugBueUpd(dt);
  if (ZUG.t > ZUG.spawnT) { ZUG.spawnT = ZUG.t + 2; let nT = 0; for (const Z of ZUG.L) if (Z.art === 'tram') nT++;
    if (ZUG.L.length - nT < ZUG_MAX && ZUG.t > ZUG.pause && zugNeu(px, pz)) ZUG.pause = ZUG.t + 30 + Math.random() * 70;
    if (nT < ZUG_TMAX && ZUG.t > ZUG.pauseT && zugNeu(px, pz, false, true)) ZUG.pauseT = ZUG.t + 12 + Math.random() * 25; }   // Trams: alle 12 bis 37 s eine (genähert)   // im Mittel alle gut 60 s ein Zug (dichter als im Fahrplan, genähert)
  if (!ZUG.L.length) { if (ZUG.lw && ZUG.lw.visible) zugZeichnen(px, pz); return; }
  for (const Z of ZUG.L) zugFahr(Z, dt);
  ZUG.L = ZUG.L.filter(Z => { const a = zugOrt(Z.kopf, _zA), da = Math.hypot(a.x - px, a.z - pz), b = zugOrt(Z.schluss, _zB), db = Math.hypot(b.x - px, b.z - pz);
    if (Z.schluss.ext && !Z.schluss.g && Z.schluss.d > 0 && Z.schluss.off > 4) return false;   // ganz in einem Tunnel ohne Gegenportal
    return Math.min(da, db) < ZUG_SICHT + 260; });
  zugZeichnen(px, pz); }
// ---- Bahnübergänge (Daten aus moebel.js): Blinklicht wechselt im Sekundentakt, Schranken senken sich 4 s danach in 6 s, öffnen 3 s nach dem letzten Wagen;
//      Autos des Strassenverkehrs warten davor (d_ent.js, rd.bue). Zeiten genähert.
const ZUG_ARM = (() => { const P = []; for (let k = 0; k < 6; k++) P.push([new THREE.BoxGeometry(.09, .5, .06), k % 2 ? '#f4f4f2' : '#c4232b', TM(0, .25 + k * .5, 0)]); return merge(P); })();   // wie die frühere Vorlage, 3 m lang
const ZUG_BLINK = new THREE.CylinderGeometry(.1, .1, .02, 14).rotateX(Math.PI / 2);
function zugBueNeu(k, L) { zugBueFrei(k); if (!L.length) return; ZUG.BU.set(k, L);
  for (const b of L) { b.w = 0; b.zuBis = -1; b.an = 0; b.blink = false; ZUG.BL.push(b); b.reg = [[b.rd, { b, s0: b.s0, s1: b.s1 }]];
    const len = b.rd.cum[b.rd.n - 1];                                                                                                          // liegt der Übergang am Ende des Strassenstücks, auch auf den anschliessenden eintragen
    if (b.s0 < 12) for (const o of nodeOpts(b.rd.k0)) if (o.rd !== b.rd) { const l2 = o.rd.cum[o.rd.n - 1]; b.reg.push([o.rd, o.end === 0 ? { b, s0: -b.s1, s1: -b.s0 } : { b, s0: l2 + b.s0, s1: l2 + b.s1 }]); }
    if (b.s1 > len - 12) for (const o of nodeOpts(b.rd.k1)) if (o.rd !== b.rd) { const l2 = o.rd.cum[o.rd.n - 1], e0 = len - b.s1, e1 = len - b.s0; b.reg.push([o.rd, o.end === 0 ? { b, s0: -e1, s1: -e0 } : { b, s0: l2 + e0, s1: l2 + e1 }]); }
    for (const [rd, e] of b.reg) (rd.bue || (rd.bue = [])).push(e); }
  if (!ZUG.arm) { ZUG.arm = new THREE.InstancedMesh(ZUG_ARM, new THREE.MeshLambertMaterial({ vertexColors: true }), 96); ZUG.bl = new THREE.InstancedMesh(ZUG_BLINK, new THREE.MeshBasicMaterial({ color: '#ff2a14' }), 48);
    ZUG.arm.castShadow = !coarse; for (const m of [ZUG.arm, ZUG.bl]) { m.frustumCulled = false; m.count = 0; scene.add(m); } } }
function zugBueFrei(k) { const L = ZUG.BU.get(k); if (!L) return; ZUG.BU.delete(k);
  for (const b of L) { for (const [rd, e] of b.reg) { const a = rd.bue, i = a ? a.indexOf(e) : -1; if (i >= 0) a.splice(i, 1); } const j = ZUG.BL.indexOf(b); if (j >= 0) ZUG.BL.splice(j, 1); } }
const _bE = new THREE.Euler(0, 0, 0, 'YZX'), _bQ = new THREE.Quaternion(), _bV = new THREE.Vector3(), _bS = new THREE.Vector3(), _bM = new THREE.Matrix4(), _bL = new THREE.Matrix4();
function zugBueUpd(dt) { if (!ZUG.arm) return; let na = 0, nl = 0; const ph = Math.floor(ZUG.t * 2) % 2;
  for (const b of ZUG.BL) {
    for (const Z of ZUG.L) { const p = Z.pts, r = b.r + 14; for (let i = 0; i < p.length; i += 2) if (Math.abs(p[i] - b.x) < r && Math.abs(p[i + 1] - b.z) < r && Math.hypot(p[i] - b.x, p[i + 1] - b.z) < r) { b.zuBis = Math.max(b.zuBis, ZUG.t + 3); break; } }   // Zug auf dem Übergang
    if (b.zuBis > ZUG.t) { b.an += dt; b.blink = true; if (b.an > 4) b.w = Math.min(1, b.w + dt / 6); }
    else { b.an = 0; b.w = Math.max(0, b.w - dt / 6); b.blink = b.w > 0; }
    const th = Math.PI / 2 * b.w * b.w * (3 - 2 * b.w);                                                                                       // sanft anfahren und abbremsen
    for (const [x, y, z, a, l, sd] of b.arme) { if (na >= 96) break; _bE.set(0, a, th * sd, 'YZX'); _bQ.setFromEuler(_bE); _bM.compose(_bV.set(x, y, z), _bQ, _bS.set(1, l / 3, 1)); ZUG.arm.setMatrixAt(na++, _bM); }
    if (b.blink) for (const [x, y, z, a] of b.lampen) { if (nl >= 48) break; _bE.set(0, a, 0, 'YZX'); _bQ.setFromEuler(_bE); _bM.compose(_bV.set(x, y, z), _bQ, _bS.set(1, 1, 1)); _bL.makeTranslation(ph ? .22 : -.22, 2.2, .105); ZUG.bl.setMatrixAt(nl++, _bM.multiply(_bL)); } }
  ZUG.arm.count = na; ZUG.arm.visible = na > 0; ZUG.arm.instanceMatrix.needsUpdate = true; ZUG.bl.count = nl; ZUG.bl.visible = nl > 0; ZUG.bl.instanceMatrix.needsUpdate = true; }
// ---- Kollision: Wagenkästen als Rechtecke (Länge, Breite, Höhe) für Figur und Fahrzeuge (d_ent.js). Wer vorne von einem fahrenden Zug erfasst wird, fliegt zur Seite.
function zugStossFigur(ch, nx, nz, now) { let x = nx, z = nz, ok = false;
  for (const Z of ZUG.L) for (const f of Z.F) { if (f.y === undefined || Math.abs(f.x - x) > 16 || Math.abs(f.z - z) > 16 || ch.y < f.y - 1.6) continue;
    if (!autoStoss(ch, x, z, f.x, f.z, f.yaw, f.y, 'zug_' + f.typ, now)) continue; x = _as.x; z = _as.z; ok = true;
    const G = zugTyp(f.typ), fx = Math.sin(f.yaw), fz = Math.cos(f.yaw), u = (x - f.x) * fx + (z - f.z) * fz, w = (x - f.x) * fz - (z - f.z) * fx;
    if (Z.v > 2 && Math.abs(u) > G.L / 2 - .1) { const s = w >= 0 ? 1 : -1, hw = G.W / 2 + .6; x = f.x + u * fx + s * hw * fz; z = f.z + u * fz - s * hw * fx; ch.vx = s * fz * 7; ch.vz = -s * fx * 7; if (ch === chars[active]) bump(); } }
  _as.x = x; _as.z = z; return ok; }
function zugKreis(x, z, r, y) { let tr = false;                            // Kreis (Fahrzeugecke) gegen Wagenkästen; hit.tvx/tvz: Tempo des Zuges
  for (const Z of ZUG.L) for (const f of Z.F) { if (f.y === undefined || Math.abs(f.x - x) > 18 || Math.abs(f.z - z) > 18) continue; const G = zugTyp(f.typ); if (y < f.y - 1.5 || y > f.y + G.hoch) continue;
    const hl = G.L / 2, hw = G.W / 2, fx = Math.sin(f.yaw), fz = Math.cos(f.yaw), dx = x - f.x, dz = z - f.z, u = dx * fx + dz * fz, w = dx * fz - dz * fx, cu = clamp(u, -hl, hl), cw = clamp(w, -hw, hw);
    let eu = u - cu, ew = w - cw, U, V; const d2 = eu * eu + ew * ew; if (d2 >= r * r) continue;
    if (d2 > 1e-8) { const d = Math.sqrt(d2); eu /= d; ew /= d; U = cu + eu * r; V = cw + ew * r; }
    else if (hl - Math.abs(u) < hw - Math.abs(w)) { eu = Math.sign(u) || 1; ew = 0; U = eu * (hl + r); V = w; } else { eu = 0; ew = Math.sign(w) || 1; U = u; V = ew * (hw + r); }
    x = f.x + U * fx + V * fz; z = f.z + U * fz - V * fx; hit.nx = eu * fx + ew * fz; hit.nz = eu * fz - ew * fx; const sg = Z.gew ? -1 : 1; hit.tvx = fx * Z.v * sg; hit.tvz = fz * Z.v * sg; tr = true; }
  hit.x = x; hit.z = z; return tr; }
// Zug oder Tram auf dem Weg voraus (für den Strassenverkehr, d_ent.js): Prüfpunkte alle 3 m bis weit, Abstand zur Achse des Zuges unter 2,1 m
function zugImWeg(x, z, dx, dz, weit) { const ex = x + dx * weit, ez = z + dz * weit, ax = Math.min(x, ex) - 3, bx = Math.max(x, ex) + 3, az = Math.min(z, ez) - 3, bz = Math.max(z, ez) + 3;
  for (const Z of ZUG.L) { const p = Z.pts, b = Z.bb; if (!b || b[0] > bx || b[2] < ax || b[1] > bz || b[3] < az) continue;
    for (let k = 2; k <= weit; k += 3) { const qx = x + dx * k, qz = z + dz * k;
      for (let i = 0; i + 3 < p.length; i += 2) { const x1 = p[i], z1 = p[i + 1], sx = p[i + 2] - x1, sz = p[i + 3] - z1, l2 = sx * sx + sz * sz || 1, u = clamp(((qx - x1) * sx + (qz - z1) * sz) / l2, 0, 1);
        if (Math.abs(qx - x1 - sx * u) < 2.1 && Math.abs(qz - z1 - sz * u) < 2.1 && Math.hypot(qx - x1 - sx * u, qz - z1 - sz * u) < 2.1) return true; } } }
  return false; }
// ---- Wartende auf den Bahnsteigen: stehende Figuren (je Kleidungsfarbe ein InstancedMesh), Blick zum nächsten Gleis. Hält ein Zug, gehen die Wartenden bis 10 m neben
//      dem Zug zu ihm und steigen ein; danach kommen neue Wartende, aber nur ausserhalb des Blickfelds oder weiter als 70 m. Anzahl je Bahnsteig nach Länge (1 bis 6). Genähert.
const ZUG_WMAX = coarse ? 16 : 40, ZUG_WR = coarse ? 110 : 180, ZUG_WV = [['#2f5d8a', '#23262b', '#2a1d14', '#f0c8a8'], ['#8a2f2f', '#3b4a66', '#14110f', '#e6b594'], ['#d9d4c7', '#5a5348', '#6b4a2a', '#c98f6a'], ['#33363b', '#2d3a2f', '#b8925a', '#9a6a48'], ['#c98a2b', '#23262b', '#8d8d8d', '#e6b594']];
const ZUG_W = { P: [], pl: new Map(), M: null, t: 0, fr: new THREE.Frustum(), pm: new THREE.Matrix4(), kg: new THREE.Sphere(new THREE.Vector3(), 1.2) };
function zugWartendGeo(v) { const [o, u, hr, sk] = ZUG_WV[v];                         // stehend, Blender-Figur (src/mensch.js, ferne Stufe), sonst Kapseln wie bisher
  const MB = menschStatisch({ skin: sk, hair: hr, top: o, sleeve: o, bottom: u, shoes: '#1e1f21', long: v === 1 || v === 4 }, P => { P.armL.rotation.z = .07; P.armR.rotation.z = -.07; P.foreL.rotation.x = P.foreR.rotation.x = -.12; return null; }, '_fern');
  if (MB) return MB; const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 3, 8);
  return merge([[cap(.075, .62), u, TM(-.1, .45, 0)], [cap(.075, .62), u, TM(.1, .45, 0)], [cap(.17, .42), o, TM(0, 1.15, 0, 1.15, 1, .75)], [cap(.05, .5), o, TM(-.26, 1.12, 0, 1, 1, 1, 0, 0, .08)], [cap(.05, .5), o, TM(.26, 1.12, 0, 1, 1, 1, 0, 0, -.08)],
    [new THREE.SphereGeometry(.11, 10, 8), sk, TM(0, 1.6, 0)], [new THREE.SphereGeometry(.115, 10, 6, 0, TAU, 0, Math.PI * .55), hr, TM(0, 1.63, -.01)], [new THREE.BoxGeometry(.2, .06, .26), '#1e1f21', TM(-.1, .03, .04)], [new THREE.BoxGeometry(.2, .06, .26), '#1e1f21', TM(.1, .03, .04)]]); }
function zugWartendGleis(x, z) { const cx = Math.floor(x / BAHN_F), cz = Math.floor(z / BAHN_F); let bd = 12, a = null;   // Richtung zum nächsten Gleis (bis 12 m)
  for (let i = cx - 1; i <= cx + 1; i++) for (let j = cz - 1; j <= cz + 1; j++) { const L = BAHN.Z.get(BAHN_FK(i, j)); if (!L) continue;
    for (let q = 0; q < L.length; q += 2) { const P = L[q].P, k = L[q + 1], x1 = P[k * 2], z1 = P[k * 2 + 1], dx = P[k * 2 + 2] - x1, dz = P[k * 2 + 3] - z1, l2 = dx * dx + dz * dz || 1, t = clamp(((x - x1) * dx + (z - z1) * dz) / l2, 0, 1), px = x1 + dx * t, pz = z1 + dz * t, d = Math.hypot(px - x, pz - z);
      if (d < bd) { bd = d; a = Math.atan2(px - x, pz - z); } } }
  return a; }
function zugWartendNeu(p, sicht) { for (let v = 0; v < 14; v++) { const x = p.xa + Math.random() * (p.xb - p.xa), z = p.za + Math.random() * (p.zb - p.za); if (!bahnInnen(p, x, z)) continue;
    if (ZUG_W.P.some(q => Math.abs(q.x - x) < 1 && Math.abs(q.z - z) < 1)) continue; const a = zugWartendGleis(x, z); if (a === null) continue;
    if (sicht) { ZUG_W.kg.center.set(x, bahnTopBei(p, x, z) + .9, z); if (ZUG_W.fr.intersectsSphere(ZUG_W.kg) && Math.hypot(x - camX, z - camZ) < 70) return false; }   // nicht vor den Augen auftauchen
    ZUG_W.P.push({ x, z, y: bahnTopBei(p, x, z), a: a + (Math.random() - .5) * .9, v: Math.random() * ZUG_WV.length | 0, p, ziel: null }); return true; }
  return false; }
function updWartende(dt, px, pz) { ZUG_W.t += dt;
  if (!ZUG_W.M) ZUG_W.M = ZUG_WV.map((_, v) => { const m = new THREE.InstancedMesh(zugWartendGeo(v), humanMat, ZUG_WMAX); m.castShadow = !coarse; m.frustumCulled = false; m.count = 0; scene.add(m); return m; });
  if (ZUG_W.t > (ZUG_W.n || 0)) { ZUG_W.n = ZUG_W.t + .5; ZUG_W.pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); ZUG_W.fr.setFromProjectionMatrix(ZUG_W.pm);
    for (const [p, st] of ZUG_W.pl) if (Math.hypot((p.xa + p.xb) / 2 - px, (p.za + p.zb) / 2 - pz) > ZUG_WR + 60) { ZUG_W.pl.delete(p); ZUG_W.P = ZUG_W.P.filter(q => q.p !== p); }   // weit weg: abbauen
    const c0 = Math.floor((px - ZUG_WR) / BAHN_F), c1 = Math.floor((px + ZUG_WR) / BAHN_F), d0 = Math.floor((pz - ZUG_WR) / BAHN_F), d1 = Math.floor((pz + ZUG_WR) / BAHN_F);
    for (let i = c0; i <= c1; i++) for (let j = d0; j <= d1; j++) for (const p of BAHN.ZB.get(BAHN_FK(i, j)) || []) { if (Math.hypot((p.xa + p.xb) / 2 - px, (p.za + p.zb) / 2 - pz) > ZUG_WR) continue;
      let st = ZUG_W.pl.get(p); const soll = clamp(Math.round(Math.max(p.xb - p.xa, p.zb - p.za) / 25), 1, 6);
      if (!st) { ZUG_W.pl.set(p, st = { soll, naechst: 0 }); for (let k = 0; k < soll && ZUG_W.P.length < ZUG_WMAX; k++) zugWartendNeu(p, false); continue; }   // neu in Reichweite: gleich besetzen (meist noch fern)
      if (ZUG_W.t > st.naechst && ZUG_W.P.length < ZUG_WMAX && ZUG_W.P.filter(q => q.p === p).length < soll) { st.naechst = ZUG_W.t + 15 + Math.random() * 25; zugWartendNeu(p, true); } }   // langsam wieder auffüllen
    for (const Z of ZUG.L) if (Z.zust === 'steht' && Z.grund === 'halt' && Z.qs && Z.wt > 3) for (const q of ZUG_W.P) { if (q.ziel || !Z.qs.includes(q.p)) continue;   // einsteigen
      const P = Z.pts; let bd = 10, bx = 0, bz = 0; for (let i = 0; i + 3 < P.length; i += 2) { const x1 = P[i], z1 = P[i + 1], dx = P[i + 2] - x1, dz = P[i + 3] - z1, l2 = dx * dx + dz * dz || 1, t = clamp(((q.x - x1) * dx + (q.z - z1) * dz) / l2, 0, 1), x = x1 + dx * t, z = z1 + dz * t, d = Math.hypot(x - q.x, z - q.z); if (d < bd) { bd = d; bx = x; bz = z; } }
      if (bd < 10) { const ux = (q.x - bx) / (bd || 1), uz = (q.z - bz) / (bd || 1); q.ziel = [bx + ux * 1.6, bz + uz * 1.6]; q.warte = Math.random() * 2.5; } } }
  const n = ZUG_WV.map(() => 0), M = _zM, Q = _zQ, V = _zV, S = _zS;
  ZUG_W.P = ZUG_W.P.filter(q => { if (q.ziel) { if ((q.warte -= dt) > 0) return true; const dx = q.ziel[0] - q.x, dz = q.ziel[1] - q.z, d = Math.hypot(dx, dz); if (d < .3) return false; const s = Math.min(d, 1.25 * dt); q.x += dx / d * s; q.z += dz / d * s; q.a = Math.atan2(dx, dz); }
    if (Math.abs(q.x - px) > ZUG_WR + 40 || Math.abs(q.z - pz) > ZUG_WR + 40 || n[q.v] >= ZUG_WMAX) return true;
    Q.setFromAxisAngle(_zV.set(0, 1, 0), q.a); M.compose(V.set(q.x, q.y, q.z), Q, S.set(1, 1, 1)); ZUG_W.M[q.v].setMatrixAt(n[q.v]++, M); return true; });
  ZUG_W.M.forEach((m, v) => { m.count = n[v]; m.visible = n[v] > 0; m.instanceMatrix.needsUpdate = true; }); }
