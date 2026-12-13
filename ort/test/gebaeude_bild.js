// Gebäude im echten Spiel ansehen (Vorher/Nachher-Bilder für die Gebäudeprüfung)
// node ort/test/gebaeude_bild.js index.html '[[x,z,blickrichtung_rad,neigung,zoom,"name"],...]' ausgabeordner
// OHNE=lb/: Dateien unter diesem Pfad fehlen lassen (z. B. ohne Landschaft 1,56 m)
// RDIR=/pfad: Regionsdateien r/*.b3z aus diesem Ordner statt aus r/ (z. B. Stand vor der Wandkorrektur)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), HTML = process.argv[2] || path.join(ROOT, 'index.html'), BASE = 'https://ardosssss.github.io/helvetia/';
const SICHT = JSON.parse(process.argv[3]), OUT = process.argv[4] || '.', RDIR = process.env.RDIR;
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 960, height: 540 } }); const p = await ctx.newPage(); const W = [];
  await p.route(BASE + '**', r => { let u = new URL(r.request().url()).pathname.replace('/helvetia/', ''); if (!u) u = 'index.html';
    let f = u === 'index.html' ? HTML : path.join(ROOT, u); if (RDIR && /^r\/.*\.b3z$/.test(u)) f = path.join(RDIR, path.basename(u));
    if (!fs.existsSync(f) || (process.env.OHNE && u.startsWith(process.env.OHNE))) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: u.endsWith('.html') ? 'text/html' : u.endsWith('.json') ? 'application/json' : undefined }); });
  p.on('pageerror', e => W.push('PE ' + e.message));
  await p.goto(BASE + '?data=lokal', { timeout: 180000 }); await p.waitForSelector('#go:not([disabled])', { timeout: 300000 }); await p.click('#go'); await p.waitForTimeout(2000);
  fs.mkdirSync(OUT, { recursive: true });
  for (const [x, z, a, pitch, zoom, name] of SICHT) {
    await p.evaluate(async ([x, z, a, pitch, zoom]) => { const g = window.__g; await g.goTo(x, z, a, ''); g.state.time = 13.2; g.cam(a, pitch, zoom); }, [x, z, a, pitch, zoom]);
    for (let i = 0; i < 120; i++) { await p.waitForTimeout(1000); const ok = await p.evaluate(() => !window.__g.busy && !window.__g.regBusy); if (ok && i > 20) break; }
    await p.evaluate(([a, pitch, zoom]) => { const g = window.__g; g.state.time = 13.2; g.cam(a, pitch, zoom); }, [a, pitch, zoom]); await p.waitForTimeout(4000);
    await p.screenshot({ path: path.join(OUT, name + '.png') });
  }
  console.log(JSON.stringify({ fehler: W.slice(0, 5) })); await b.close(); })();
