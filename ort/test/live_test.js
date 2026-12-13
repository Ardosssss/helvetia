const { chromium } = require('playwright'); const S = (process.argv[2] || '.') + '/';   // Live-Test: Seitenfehler, HTTP-Fehler, Objektdateien; node ort/test/live_test.js ausgabeordner
require('fs').mkdirSync(S, { recursive: true });
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const E = [], N = [], O = new Set();
  p.on('pageerror', e => E.push(e.message)); p.on('response', r => { const u = r.url(); if (r.status() >= 400) N.push(r.status() + ' ' + u.split('/').slice(-2).join('/')); if (/\/o\/.*\.json/.test(u)) O.add(r.status() + ' ' + u.split('/').pop().split('?')[0]); });
  await p.goto('https://ardosssss.github.io/helvetia/?nc=' + Date.now(), { timeout: 180000 }); await p.waitForSelector('#go:not([disabled])', { timeout: 300000 }); await p.click('#go'); await p.waitForTimeout(3000);
  for (const [x, z, a, pitch, zoom, n] of [[-33570, -14480, 0.8, 0.75, 45, 'langnau'], [-41102, -22087, 1.57, 0.25, 9, 'uli'], [-56309, -16235, 0.6, 0.75, 45, 'ostermundigen']]) {
    await p.evaluate(async ([x, z, a]) => { const g = window.__g; await g.goTo(x, z, a, ''); g.state.time = 13.2; }, [x, z, a]);
    for (let i = 0; i < 90; i++) { await p.waitForTimeout(1000); if (i > 20 && await p.evaluate(() => !window.__g.busy && !window.__g.regBusy)) break; }
    await p.evaluate(([a, pitch, zoom]) => { const g = window.__g; g.state.time = 13.2; g.cam(a, pitch, zoom); }, [a, pitch, zoom]); await p.waitForTimeout(5000);
    await p.screenshot({ path: S + n + '.png' });
  }
  console.log(JSON.stringify({ seitenfehler: E.slice(0, 5), http_fehler: N.length, beispiele: N.slice(0, 8), objektdateien: [...O] })); await b.close(); })();
