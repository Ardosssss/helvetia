// Lokale Vorschau des Pilots Fläcke, ohne Deployment: Chromium öffnet das Spiel unter der GitHub-Pages-Adresse, die Seite selbst (index.html,
// pilot/, strassen/) kommt aber aus diesem Arbeitsbaum. Spieldaten (Regionen, Luftbilder) lädt das Spiel unverändert vom öffentlichen Datenspeicher.
//   npm install playwright && npx playwright install chromium
//   node pilot/test/vorschau.js            Desktop-Fenster, startet am Mittleren Fläckenbrunnen
//   node pilot/test/vorschau.js handy      Handy-Ansicht (iPhone 13, Touch)
//   node pilot/test/vorschau.js lokal      Spieldaten aus den lokalen Ordnern r/, o/, z/ … (nach eigenem Pipeline-Lauf)
const { chromium, devices } = require('playwright'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), BASE = 'https://ardosssss.github.io/helvetia/', A = process.argv.slice(2), HANDY = A.includes('handy'), LOKAL = A.includes('lokal');
(async () => { const b = await chromium.launch({ headless: false }); const ctx = await b.newContext(HANDY ? { ...devices['iPhone 13'] } : { viewport: null }); const p = await ctx.newPage();
  await p.route(BASE + '**', r => { let u = new URL(r.request().url()).pathname.replace('/helvetia/', ''); if (!u) u = 'index.html'; const f = path.join(ROOT, u);
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: u.endsWith('.html') ? 'text/html' : u.endsWith('.json') ? 'application/json' : undefined }); });
  await p.goto(BASE + (LOKAL ? '?data=lokal' : ''), { timeout: 180000 }); await p.waitForSelector('#go:not([disabled])', { timeout: 300000 });
  if (HANDY) await p.tap('#go'); else await p.click('#go'); await p.waitForTimeout(2000);
  await p.evaluate(async () => { await window.__g.goTo(-2523.0, -44087.5, 0.315, 'Fläcke Beromünster'); window.__g.cam(0.315, -0.04, 0.85); });   // Nordseite der Fläcke, Blick auf Fischer, LUKB, Dolder
  console.log('Spiel läuft am Mittleren Fläckenbrunnen. Steuerung wie im Spiel (WASD, E Auto, G Garage; auf dem Handy Joystick).');
  console.log('Fenster schliessen zum Beenden.'); await new Promise(res => p.on('close', res)); await b.close(); })().catch(e => { console.error('FEHLER', e.message); process.exit(1); });
