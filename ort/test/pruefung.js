// Prüfung des Beromünster-Ausbaus im echten Spiel (lokal, ohne Deployment):
//   1. Testfahrt Luzernerstrasse -> Fläcke -> Westende mit Tastatur (desktop) bzw. Touch-Joystick (handy)
//   2. Gehprobe: Figur läuft frontal auf geplante Fassaden zu und muss davor stehen bleiben
//   3. Doppelte Geometrie: Wandebene jeder Prüfwand darf nur einmal belegt sein (Fenster/Türen liegen 1-4 cm davor)
//   4. Zeichenaufwand (renderer.info) am Fläcke-Brunnen
// Aufruf: node ort/test/pruefung.js <desktop|handy> [index.html]     Ausgabe: ort/test/pruefung_<gerät>.json
// Die Seite kommt aus diesem Arbeitsbaum unter der GitHub-Pages-Adresse (der Datenspeicher erlaubt nur diese Herkunft), Regionen aus r/ (?data=lokal).
const { chromium, devices } = require('playwright'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), [GER = 'desktop', HTML = path.join(ROOT, 'index.html')] = process.argv.slice(2), BASE = 'https://ardosssss.github.io/helvetia/', WAENDE = require('./waende.json');
const OUT = path.join(__dirname, 'pruefung_' + GER + (process.env.TAG ? '_' + process.env.TAG : '') + '.json');
const ROUTE = [[-2300, -44030, 'Luzernerstrasse'], [-2432, -44079, 'Luzernerstrasse'], [-2590, -44065, 'Fläcke']];   // Start Luzernerstrasse, bis zu ihrem Ende am Fläcke-Ostende (Rosengarten), die Fläcke hinauf zum Westende; gelenkt wird entlang der genannten Strasse
const NUR_FAHRT = !!process.env.NUR_FAHRT;   // nur Testfahrt (Gehprobe/Geometrie überspringen)
const NUR_WAENDE = !!process.env.NUR_WAENDE;   // nur Gehprobe/Geometrie (Testfahrt überspringen); NUR_WAND=<id> nur diese Prüfwand
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext(GER === 'handy' ? { ...devices['iPhone 13'] } : { viewport: { width: 1280, height: 720 } }); const p = await ctx.newPage(); const W = [];
  await p.route(BASE + '**', r => { let u = new URL(r.request().url()).pathname.replace('/helvetia/', ''); if (!u) u = 'index.html'; const f = u === 'index.html' ? HTML : path.join(ROOT, u); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    let body = fs.readFileSync(f); if (u === 'index.html') { let t = body.toString('utf8'); t = t.replace("<script>\n(() => {", "<script>\nTHREE.BufferAttribute.prototype.onUpload = function () { return this; };\n(() => {"); const k = t.lastIndexOf('\n})();\n</script>');
      t = t.slice(0, k) + '\nwindow.__t = { regions, ground, collide, renderer, nearRoad, exitVehicle };' + t.slice(k); body = Buffer.from(t, 'utf8'); }
    r.fulfill({ status: 200, body, contentType: u.endsWith('.html') ? 'text/html' : u.endsWith('.json') ? 'application/json' : undefined }); });
  p.on('pageerror', e => W.push('PE ' + e.message)); p.on('console', m => { if (m.type() === 'error') W.push('CE ' + m.text().slice(0, 200)); });
  await p.goto(BASE + '?data=lokal', { timeout: 180000 }); await p.waitForSelector('#go:not([disabled])', { timeout: 300000 });
  if (GER === 'handy') await p.tap('#go'); else await p.click('#go'); await p.waitForTimeout(2000);
  const cdp = GER === 'handy' ? await ctx.newCDPSession(p) : null, J = { x: 90, y: 560 }, RJ = 46; let touch = false;
  const stick = async (st, gas) => { if (GER === 'handy') { if (!gas && !st) { if (touch) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); touch = false; } return; }
      if (!touch) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: J.x, y: J.y, id: 1 }] }); touch = true; }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: J.x + st * RJ * .8, y: J.y - gas * RJ, id: 1 }] }); }
    else { await p.keyboard[gas > 0 ? 'down' : 'up']('KeyW'); await p.keyboard[st < -.2 ? 'down' : 'up']('KeyA'); await p.keyboard[st > .2 ? 'down' : 'up']('KeyD'); } };
  const res = { ger: GER, html: path.basename(HTML) };

  // 1. Testfahrt
  if (!NUR_WAENDE) {
  await p.evaluate(async ([x, z]) => { const g = window.__g; await g.goTo(x, z, -1.3, ''); const h = g.nearRoad(x, z, 4, 40); let dx = h.tx, dz = h.tz; if (dx > 0) { dx = -dx; dz = -dz; } await g.goTo(h.x, h.z, Math.atan2(dx, dz), ''); g.state.time = 13.2; }, ROUTE[0]);
  await p.waitForTimeout(4000);
  res.auto = await p.evaluate(() => { const g = window.__g, v = g.spawnHere('sedan', 0x2a6fb0); if (!v) return null; g.enterVehicle(g.chars[g.active], v); return { x: +v.x.toFixed(1), z: +v.z.toFixed(1) }; }); await p.waitForTimeout(1500);
  await p.evaluate(() => { window.__fr = []; const f = t => { window.__fr.push(t); if (window.__fr.length < 100000) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const spur = []; let wp = 1; const tf = Date.now();
  for (let k = 0; k < 3000 && wp < ROUTE.length && Date.now() - tf < 900000; k++) {
    const s = await p.evaluate(([zx, zz, name]) => { const g = window.__g, T = window.__t, v = g.chars[g.active].veh; if (!v) return null; const f = 9, lx = v.x + Math.sin(v.a) * f, lz = v.z + Math.cos(v.a) * f; let w = 0, h = null, bd = 40;
      for (const S of g.roadSets) for (const rd of S.roads) { if (rd.name !== name) continue; const P = rd.pts; for (let i = 0; i < rd.n - 1; i++) { const x1 = P[i * 2], z1 = P[i * 2 + 1], dx = P[i * 2 + 2] - x1, dz = P[i * 2 + 3] - z1, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((lx - x1) * dx + (lz - z1) * dz) / l2)), px = x1 + dx * t, pz = z1 + dz * t, d = Math.hypot(lx - px, lz - pz); if (d < bd) { bd = d; const l = Math.sqrt(l2); h = { x: px, z: pz, tx: dx / l, tz: dz / l }; } } }
      if (!h) h = g.nearRoad(lx, lz, 4, 30);
      if (h) { let dx = h.tx, dz = h.tz; if (dx * (zx - h.x) + dz * (zz - h.z) < 0) { dx = -dx; dz = -dz; } const tx = h.x + dx * 3 - v.x, tz = h.z + dz * 3 - v.z; w = Math.atan2(tx, tz) - v.a; while (w > Math.PI) w -= 2 * Math.PI; while (w < -Math.PI) w += 2 * Math.PI; }
      const r = g.nearRoad(v.x, v.z, 4, 30); return { x: +v.x.toFixed(1), z: +v.z.toFixed(1), sp: +Math.hypot(v.vx, v.vz).toFixed(2), w, ab: r ? +r.d.toFixed(2) : null, rw: r ? r.rd.w : null, st: r ? r.rd.name || '' : '', kol: T.collide(v.x, v.z, .3, T.ground(v.x, v.z, 1e9) + .6) ? 1 : 0, ziel: Math.hypot(zx - v.x, zz - v.z) }; }, ROUTE[wp]);
    if (!s) break; spur.push(s); if (s.ziel < 14) { wp++; continue; }
    await stick(Math.max(-1, Math.min(1, -s.w * 2.2)), s.sp < 8 ? 1 : 0); await p.waitForTimeout(90); }
  await stick(0, 0); if (GER !== 'handy') for (const k of ['KeyW', 'KeyA', 'KeyD']) await p.keyboard.up(k);
  const fr = await p.evaluate(() => { const f = window.__fr, d = []; for (let i = 1; i < f.length; i++) d.push(f[i] - f[i - 1]); d.sort((a, b) => a - b); return { n: f.length, s: (f[f.length - 1] - f[0]) / 1000, med: d[d.length >> 1], p95: d[Math.floor(d.length * .95)] }; });
  let weg = 0; for (let i = 1; i < spur.length; i++) weg += Math.hypot(spur[i].x - spur[i - 1].x, spur[i].z - spur[i - 1].z);
  res.fahrt = { ziele: ROUTE.length - 1, erreicht: wp - 1, dauer_s: (Date.now() - tf) / 1000, weg_m: Math.round(weg), vmax: Math.max(...spur.map(s => s.sp)), abAchseMax: Math.max(...spur.map(s => s.ab || 0)),
    kollisionsproben: spur.filter(s => s.kol).length, proben: spur.length, spur: spur.filter((s, i) => i % 10 === 0).map(s => [s.x, s.z, s.sp, s.ab]), strassen: [...new Set(spur.map(s => s.st))], fps: fr.s ? +(fr.n / fr.s).toFixed(1) : null, frameMs: { median: fr.med && +fr.med.toFixed(1), p95: fr.p95 && +fr.p95.toFixed(1) } };
  await p.screenshot({ path: OUT.replace('.json', '_fahrt.png') });
  await p.evaluate(() => { const g = window.__g, ch = g.chars[g.active]; if (ch.veh) window.__t.exitVehicle(ch); });

  }
  // 2. Gehprobe und 3. doppelte Geometrie je Prüfwand
  res.waende = [];
  for (const w of NUR_FAHRT ? [] : WAENDE.filter(w => !process.env.NUR_WAND || w.id === process.env.NUR_WAND)) { const [ax, az, bx, bz] = w.wand, L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux, x = ax + ux * L / 2 + nx * 4, z = az + uz * L / 2 + nz * 4, a = Math.atan2(-nx, -nz);
    await p.evaluate(async ([x, z, a]) => { const g = window.__g, ch = g.chars[g.active]; if (ch.veh) window.__t.exitVehicle(ch); await g.goTo(x, z, a, ''); g.state.time = 13.2; g.cam(a, -.05, .8); }, [x, z, a]); await p.waitForTimeout(3500);
    await stick(0, 1); await p.waitForTimeout(4000);   // gehen, bis die Figur steht: Das Spiel rechnet höchstens 0,05 s je Bild, bei 1,4 Bildern/s also in Zeitlupe
    for (let k = 0, vor = null; k < 60; k++) { const q = await p.evaluate(() => { const g = window.__g, ch = g.chars[g.active]; return [ch.x, ch.z]; }); if (vor && Math.hypot(q[0] - vor[0], q[1] - vor[1]) < .01) break; vor = q; await p.waitForTimeout(3000); } await stick(0, 0); if (GER !== 'handy') await p.keyboard.up('KeyW'); await p.waitForTimeout(500);
    const r = await p.evaluate(([ax, az, ux, uz, nx, nz, L]) => { const g = window.__g, T = window.__t, ch = g.chars[g.active], d = (ch.x - ax) * nx + (ch.z - az) * nz, wx = ax + ux * L / 2, wz = az + uz * L / 2;
      // Belegung der Wandebene (|Abstand| < 8 mm) auf einem 0,5-m-Raster: 1 = einfach, 2+ = doppelt
      const tri = []; for (const R of T.regions.values()) { if (!R.g) continue; R.g.traverse(m => { if (!m.isMesh || !m.geometry.attributes.position || !m.geometry.attributes.position.array) return; const P = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : P.count, o = R.g.position;
        for (let t = 0; t < n; t += 3) { const v = [0, 1, 2].map(k => { const i = I ? I.getX(t + k) : t + k; return [P.getX(i) + o.x, P.getY(i), P.getZ(i) + o.z]; }); const ds = v.map(q => (q[0] - ax) * nx + (q[2] - az) * nz); if (Math.max(...ds.map(Math.abs)) > .008) continue;
          const ss = v.map(q => (q[0] - ax) * ux + (q[2] - az) * uz); if (Math.max(...ss) < 0 || Math.min(...ss) > L) continue; tri.push(v.map((q, k) => [ss[k], q[1]])); } }); }
      const inn = (t, s, y) => { const [a, b, c] = t, d1 = (s - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (y - b[1]), d2 = (s - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (y - c[1]), d3 = (s - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1]); return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)); };
      let y0 = 1e9, y1 = -1e9; for (const t of tri) for (const q of t) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } let einfach = 0, doppelt = 0;
      for (let s = .25; s < L; s += .5) for (let y = y0 + .25; y < y1; y += .5) { const c = tri.filter(t => inn(t, s, y)).length; if (c === 1) einfach++; else if (c > 1) doppelt++; }
      return { abstandFigur: +d.toFixed(2), wandBlockiert: T.collide(wx + nx * .15, wz + nz * .15, .3, T.ground(wx + nx * .15, wz + nz * .15, 1e9) + .6), vorFrei: !T.collide(wx + nx * 1.2, wz + nz * 1.2, .3, T.ground(wx + nx * 1.2, wz + nz * 1.2, 1e9) + .6), wandDreiecke: tri.length, rasterEinfach: einfach, rasterDoppelt: doppelt }; }, [ax, az, ux, uz, nx, nz, L]);
    await p.screenshot({ path: OUT.replace('.json', '_' + w.id.replace(/[^A-Za-zäöüÄÖÜ0-9]+/g, '_') + '.png') });
    res.waende.push({ id: w.id, egid: w.egid, laenge: +L.toFixed(1), ...r }); }

  // 4. Zeichenaufwand am Brunnen auf der Fläcke
  await p.evaluate(async () => { const g = window.__g; await g.goTo(-2523.0, -44087.5, 0.315, ''); g.state.time = 13.2; g.cam(0.315, -0.04, 0.85); }); await p.waitForTimeout(9000);
  res.render = await p.evaluate(() => { const i = window.__t.renderer.info; return { calls: i.render.calls, dreiecke: i.render.triangles, texturen: i.memory.textures, geometrien: i.memory.geometries }; });
  res.fehler = W; fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res)); await b.close(); })().catch(e => { console.error('FEHLER', e.message); process.exit(1); });
