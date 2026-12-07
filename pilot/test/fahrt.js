// Testfahrt durch den Pilotabschnitt im echten Spiel: Auto erzeugen, einsteigen, mit Tastatur (Desktop) bzw. Touch-Joystick (Handy) die Fläcke entlang nach Westen fahren.
// Ohne Deployment: die Seite kommt aus diesem Arbeitsbaum (unter der GitHub-Pages-Adresse), die Spieldaten vom öffentlichen Datenspeicher.
//   node pilot/test/fahrt.js desktop [video-ordner] [lokal]     node pilot/test/fahrt.js handy [video-ordner]
// Ausgabe: fahrt_<desktop|handy>.json (Spur, Tempo, Abstand zur Fahrbahnachse, Bilder pro Sekunde, Seitenfehler) und ein Schlussbild.
const { chromium, devices } = require('playwright'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), HTML = path.join(ROOT, 'index.html'), [GER = 'desktop', VID] = process.argv.slice(2).filter(a => a !== 'lokal'), LOKAL = process.argv.includes('lokal'), OUT = 'fahrt_' + GER + '.json', BASE = 'https://ardosssss.github.io/helvetia/';
(async () => { const b = await chromium.launch({ args: process.env.SOFTGL ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : [] });
  const opt = GER === 'handy' ? { ...devices['iPhone 13'] } : { viewport: { width: 1280, height: 720 } }; if (VID) opt.recordVideo = { dir: VID, size: GER === 'handy' ? { width: 390, height: 664 } : { width: 1280, height: 720 } };
  const ctx = await b.newContext(opt); const p = await ctx.newPage(); const W = [];
  await p.route(BASE + '**', r => { let u = new URL(r.request().url()).pathname.replace('/helvetia/', ''); if (!u) u = 'index.html'; const f = u === 'index.html' ? HTML : path.join(ROOT, u); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    let body = fs.readFileSync(f); if (u === 'index.html') { let t = body.toString('utf8'); const k = t.lastIndexOf('\n})();\n</script>'); t = t.slice(0, k) + '\nwindow.__t = { ground, collide, H };' + t.slice(k); body = Buffer.from(t, 'utf8'); }
    r.fulfill({ status: 200, body, contentType: u.endsWith('.html') ? 'text/html' : u.endsWith('.json') ? 'application/json' : undefined }); });
  p.on('pageerror', e => W.push('PE ' + e.message)); p.on('console', m => { if (m.type() === 'error') W.push('CE ' + m.text().slice(0, 200)); });
  const t0 = Date.now(); await p.goto(BASE + (LOKAL ? '?data=lokal' : ''), { timeout: 180000 }); await p.waitForSelector('#go:not([disabled])', { timeout: 300000 }); const tStart = Date.now() - t0;
  if (GER === 'handy') await p.tap('#go'); else await p.click('#go'); await p.waitForTimeout(2000);
  // Start auf der Fläcke östlich von Fischer, Blick nach Westen
  const t1 = Date.now();
  const st = await p.evaluate(async () => { const g = window.__g; await g.goTo(-2486, -44090, -1.25, ''); const h = g.nearRoad(-2486, -44090, 4, 30); let dx = h.tx, dz = h.tz; if (dx > 0) { dx = -dx; dz = -dz; } const a = Math.atan2(dx, dz); await g.goTo(h.x, h.z, a, ''); g.state.time = 13.2; return { x: h.x, z: h.z, a, name: h.rd.name, w: h.rd.w }; });
  const tOrt = Date.now() - t1; await p.waitForTimeout(2500);
  const v0 = await p.evaluate(() => { const g = window.__g, v = g.spawnHere('sedan', 0x2a6fb0); if (!v) return null; g.enterVehicle(g.chars[g.active], v); return { x: v.x, z: v.z }; });
  await p.waitForTimeout(1500);
  await p.evaluate(() => { window.__fr = []; const f = t => { window.__fr.push(t); if (window.__fr.length < 100000) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const cdp = GER === 'handy' ? await ctx.newCDPSession(p) : null, J = { x: 90, y: 560 }, R = 46; let touch = false;
  const lenk = async (st, gas) => { if (GER === 'handy') { const pt = { x: J.x + st * R * .8, y: J.y - gas * R, id: 1 }; if (!touch) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: J.x, y: J.y, id: 1 }] }); touch = true; } await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [pt] }); }
    else { await p.keyboard[gas > 0 ? 'down' : 'up']('KeyW'); await p.keyboard[st < -.2 ? 'down' : 'up']('KeyA'); await p.keyboard[st > .2 ? 'down' : 'up']('KeyD'); } };
  const spur = []; const tf = Date.now();
  for (let k = 0; k < 220; k++) {
    const s = await p.evaluate(() => { const g = window.__g, ch = g.chars[g.active], v = ch.veh; if (!v) return null; const f = 9, h = g.nearRoad(v.x + Math.sin(v.a) * f, v.z + Math.cos(v.a) * f, 4, 30); let w = 0;
      if (h) { let dx = h.tx, dz = h.tz; if (dx > 0) { dx = -dx; dz = -dz; } const tx = h.x + dx * 3 - v.x, tz = h.z + dz * 3 - v.z; w = Math.atan2(tx, tz) - v.a; while (w > Math.PI) w -= 2 * Math.PI; while (w < -Math.PI) w += 2 * Math.PI; }
      const r = g.nearRoad(v.x, v.z, 4, 30); return { x: v.x, z: v.z, y: v.y, a: v.a, sp: Math.hypot(v.vx, v.vz), w, ab: r ? r.d : null, rw: r ? r.rd.w : null }; });
    if (!s) break; spur.push(s); if (s.x < -2546) break;
    const st = clamp(-s.w * 2.2, -1, 1), gas = s.sp < 9 ? 1 : 0; await lenk(st, gas); await p.waitForTimeout(90); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  if (GER === 'handy') await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); else { for (const k of ['KeyW', 'KeyA', 'KeyD']) await p.keyboard.up(k); }
  const dauer = (Date.now() - tf) / 1000;
  const fr = await p.evaluate(() => { const f = window.__fr; const d = []; for (let i = 1; i < f.length; i++) d.push(f[i] - f[i - 1]); d.sort((a, b) => a - b); return { n: f.length, s: (f[f.length - 1] - f[0]) / 1000, med: d[d.length >> 1], p95: d[Math.floor(d.length * .95)] }; });
  await p.screenshot({ path: OUT.replace('.json', '_ende.png') });
  const res = { ger: GER, ladenBisStart_s: tStart / 1000, ortLaden_s: tOrt / 1000, start: st, auto: v0, fahrt_s: dauer, schritte: spur.length, strecke_m: spur.length ? Math.hypot(spur[spur.length - 1].x - spur[0].x, spur[spur.length - 1].z - spur[0].z) : 0,
    vmax: Math.max(...spur.map(s => s.sp)), abAchseMax: Math.max(...spur.map(s => s.ab || 0)), fps: fr.s ? +(fr.n / fr.s).toFixed(1) : null, frameMs: { median: fr.med && +fr.med.toFixed(1), p95: fr.p95 && +fr.p95.toFixed(1) }, spur, fehler: W };
  fs.writeFileSync(OUT, JSON.stringify(res)); const { spur: _s, ...kurz } = res; console.log(JSON.stringify(kurz)); await ctx.close(); await b.close(); })().catch(e => { console.error('FEHLER', e.message); process.exit(1); });
