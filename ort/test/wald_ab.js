// node ort/test/wald_ab.js <desktop|handy> <index.html> <name> — Waldorte: Standbild (Bildzeit, Dreiecke, Baum-Instanzen) und Flug 25 m/s (Ruckler)
const { chromium, devices } = require('playwright'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), BASE = 'https://ardosssss.github.io/helvetia/', GER = process.argv[2] || 'desktop', IDX = process.argv[3] || ROOT + '/index.html', NAME = process.argv[4] || 'x';
const OUT = process.env.OUT || require('os').tmpdir();
const ORTE = [[-152980, 25576, 0.6, 0.35, 30, 'jura'], [-33953, -18904, 0.6, 0.35, 30, 'emmental'], [-2590, -44065, 0.6, 0.35, 30, 'flaecke']];
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext(GER === 'handy' ? { ...devices['Pixel 7'] } : { viewport: { width: 960, height: 540 } }); const p = await ctx.newPage();
  await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__cpu = []; window.__dt = []; let lt = 0; window.requestAnimationFrame = cb => raf(t => { if (lt) window.__dt.push(t - lt); lt = t; const s = performance.now(); cb(t); window.__cpu.push(performance.now() - s); }); });
  await p.route(BASE + '**', r => { let u = new URL(r.request().url()).pathname.replace('/helvetia/', ''); if (!u) u = 'index.html'; const f = u === 'index.html' ? IDX : path.join(ROOT, u);
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: u.endsWith('.html') ? 'text/html' : u.endsWith('.json') ? 'application/json' : undefined }); });
  await p.goto(BASE + '?data=lokal', { timeout: 180000 }); await p.waitForSelector('#go:not([disabled])', { timeout: 300000 }); await p.click('#go'); await p.waitForTimeout(2000);
  const res = {}; const st = a => { const d = a.slice().sort((x, y) => x - y); return { n: d.length, med: +d[d.length >> 1].toFixed(1), p95: +d[Math.floor(d.length * .95)].toFixed(1), p99: +d[Math.floor(d.length * .99)].toFixed(1), max: +d[d.length - 1].toFixed(1) }; };
  for (const [x, z, a, pitch, zoom, n] of ORTE) {
    await p.evaluate(async ([x, z, a]) => { const g = window.__g; await g.goTo(x, z, a, ''); g.state.time = 13.2; }, [x, z, a]);
    for (let i = 0; i < 120; i++) { await p.waitForTimeout(1000); if (i > 25 && await p.evaluate(() => !window.__g.busy && !window.__g.regBusy)) break; }
    await p.evaluate(([a, pitch, zoom]) => { const g = window.__g; g.state.time = 13.2; g.cam(a, pitch, zoom); }, [a, pitch, zoom]); await p.waitForTimeout(5000);
    await p.evaluate(() => { window.__cpu.length = 0; window.__dt.length = 0; }); await p.waitForTimeout(6000);
    const s = await p.evaluate(() => { const g = window.__g, i = g.renderer.info.render; let inst = 0, ch = [0, 0, 0, 0]; for (const R of g.regions.values()) if (R.tr) for (const C of R.tr.ch) if (C.ms) { ch[C.lod]++; for (const m of C.ms) if (m.visible) inst += m.count; } return { cpu: window.__cpu.slice(), dt: window.__dt.slice(), calls: i.calls, tri: i.triangles, inst, ch }; });
    await p.screenshot({ path: path.join(OUT, GER + '_' + NAME + '_' + n + '.png') });
    // Flug: 25 m/s geradeaus in Blickrichtung, 16 s
    await p.evaluate(() => { window.__cpu.length = 0; window.__dt.length = 0; });
    await p.evaluate(([x, z, a]) => new Promise(ok => { const g = window.__g, t0 = performance.now(); const f = () => { const t = (performance.now() - t0) / 1000; g.tp(x - Math.sin(a) * 25 * t, z - Math.cos(a) * 25 * t); if (t < 16) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); }), [x, z, a]);
    const fl = await p.evaluate(() => ({ cpu: window.__cpu.slice(), dt: window.__dt.slice() }));
    res[n] = { stand: { bildzeit: st(s.dt), cpu: st(s.cpu), calls: s.calls, dreiecke: s.tri, baeume: s.inst, chunks_lod: s.ch.slice(1) }, flug: { bildzeit: st(fl.dt), cpu: st(fl.cpu), ueber50ms: fl.dt.filter(v => v > 50).length } };
  }
  console.log(JSON.stringify({ ger: GER, name: NAME, res })); await b.close(); })();
