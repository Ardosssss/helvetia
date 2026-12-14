// Hauptprozessor-Zeit je Bild (JS + Übergabe der Zeichenbefehle), unabhängig von der Grafik: rAF-Rückrufe werden gemessen
const { chromium, devices } = require('playwright'); const fs = require('fs'); const path = require('path');
const ROOT = '/home/user/helvetia', BASE = 'https://ardosssss.github.io/helvetia/', GER = process.argv[2] || 'desktop';
const ORTE = [[-152980, 25576, 0.6, 0.35, 30, 'jura'], [-33953, -18904, 0.6, 0.35, 30, 'emmental'], [-2590, -44065, 0.6, 0.35, 30, 'flaecke'], [24363, -62661, 2.6, 0.45, 22, 'zuerich']];
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext(GER === 'handy' ? { ...devices['Pixel 7'] } : { viewport: { width: 960, height: 540 } }); const p = await ctx.newPage();
  await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__cpu = []; window.requestAnimationFrame = cb => raf(t => { const s = performance.now(); cb(t); window.__cpu.push(performance.now() - s); }); });
  await p.route(BASE + '**', r => { let u = new URL(r.request().url()).pathname.replace('/helvetia/', ''); if (!u) u = 'index.html'; const f = path.join(ROOT, u);
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: u.endsWith('.html') ? 'text/html' : u.endsWith('.json') ? 'application/json' : undefined }); });
  await p.goto(BASE + '?data=lokal', { timeout: 180000 }); await p.waitForSelector('#go:not([disabled])', { timeout: 300000 }); await p.click('#go'); await p.waitForTimeout(2000);
  const res = {};
  for (const [x, z, a, pitch, zoom, n] of ORTE) {
    await p.evaluate(async ([x, z, a]) => { const g = window.__g; await g.goTo(x, z, a, ''); g.state.time = 13.2; }, [x, z, a]);
    for (let i = 0; i < 120; i++) { await p.waitForTimeout(1000); if (i > 25 && await p.evaluate(() => !window.__g.busy && !window.__g.regBusy)) break; }
    await p.evaluate(([a, pitch, zoom]) => { const g = window.__g; g.state.time = 13.2; g.cam(a, pitch, zoom); }, [a, pitch, zoom]); await p.waitForTimeout(4000);
    await p.evaluate(() => { window.__cpu.length = 0; }); await p.waitForTimeout(8000);
    res[n] = await p.evaluate(() => { const d = window.__cpu.slice().sort((a, b) => a - b), i = window.__g.renderer.info.render; return { bilder: d.length, cpu_ms_median: +d[d.length >> 1].toFixed(1), cpu_ms_p95: +d[Math.floor(d.length * .95)].toFixed(1), calls: i.calls, dreiecke: i.triangles }; });
  }
  console.log(JSON.stringify({ ger: GER, res })); await b.close(); })();
