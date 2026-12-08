// Lokale Vorschau (Pilot Fläcke und Beromünster-Ausbau), ohne Deployment: Chromium öffnet das Spiel unter der GitHub-Pages-Adresse, die Seite selbst (index.html,
// ort/, pilot/, strassen/) kommt aber aus diesem Arbeitsbaum. Spieldaten (Regionen, Luftbilder) lädt das Spiel unverändert vom öffentlichen Datenspeicher.
//   npm install playwright && npx playwright install chromium
//   node pilot/test/vorschau.js            Desktop-Fenster, startet am Mittleren Fläckenbrunnen
//   node pilot/test/vorschau.js handy      Handy-Ansicht (iPhone 13, Touch)
//   node pilot/test/vorschau.js lokal      Spieldaten aus den lokalen Ordnern r/, o/, z/ … (nach eigenem Pipeline-Lauf)
//   node pilot/test/vorschau.js stift      Start in einem Quartier: flaecke, stift, badgass, gaerbigass, hirschen, bahnhof, aargauer, buechweid, gunzwil, neudorf, schwarzenbach
const { chromium, devices } = require('playwright'); const fs = require('fs'); const path = require('path');
const ORTE = { stift: [-2707.1, -44132.7, 'Stift'], badgass: [-2604.7, -44128.2, 'Badgass'], gaerbigass: [-2476.0, -44039.4, 'Gärbigass'], hirschen: [-2598.0, -44009.1, 'Hirschenplatz'], bahnhof: [-2682.4, -44254.1, 'alter Bahnhof'],
  aargauer: [-2578.1, -44226.3, 'Aargauerstrasse'], buechweid: [-1810.1, -44065.0, 'Buechweid'], gunzwil: [-3632.5, -44670.8, 'Gunzwil'], neudorf: [-1215.2, -41061.1, 'Neudorf'], schwarzenbach: [-1052.6, -46992.0, 'Schwarzenbach'] };
const ROOT = path.resolve(__dirname, '..', '..'), BASE = 'https://ardosssss.github.io/helvetia/', A = process.argv.slice(2), HANDY = A.includes('handy'), LOKAL = A.includes('lokal');
(async () => { const b = await chromium.launch({ headless: false }); const ctx = await b.newContext(HANDY ? { ...devices['iPhone 13'] } : { viewport: null }); const p = await ctx.newPage();
  await p.route(BASE + '**', r => { let u = new URL(r.request().url()).pathname.replace('/helvetia/', ''); if (!u) u = 'index.html'; const f = path.join(ROOT, u);
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: u.endsWith('.html') ? 'text/html' : u.endsWith('.json') ? 'application/json' : undefined }); });
  await p.goto(BASE + (LOKAL ? '?data=lokal' : ''), { timeout: 180000 }); await p.waitForSelector('#go:not([disabled])', { timeout: 300000 });
  if (HANDY) await p.tap('#go'); else await p.click('#go'); await p.waitForTimeout(2000);
  const ORT = ORTE[A.find(a => ORTE[a])];
  if (ORT) await p.evaluate(async ([tx, tz, n]) => { const g = window.__g; await g.goTo(tx, tz + 15, 0, ''); const h = g.nearRoad(tx, tz, 9, 45, true, 1); const dx = tx - (h ? h.x : tx), dz = tz - (h ? h.z : tz + 15), d = Math.hypot(dx, dz) || 1, k = Math.max(11, d + 1.5), a = Math.atan2(dx, dz);
    await g.goTo(tx - dx / d * k, tz - dz / d * k, a, n); g.cam(a, -.06, .8); }, ORT);   // auf der nächsten Strasse, Blick zum Haus
  else await p.evaluate(async () => { await window.__g.goTo(-2523.0, -44087.5, 0.315, 'Fläcke Beromünster'); window.__g.cam(0.315, -0.04, 0.85); });   // Nordseite der Fläcke, Blick auf Fischer, LUKB, Dolder
  console.log('Spiel läuft ' + (ORT ? 'in ' + ORT[2] : 'am Mittleren Fläckenbrunnen') + '. Steuerung wie im Spiel (WASD, E Auto, G Garage; auf dem Handy Joystick).');
  console.log('Fenster schliessen zum Beenden.'); await new Promise(res => p.on('close', res)); await b.close(); })().catch(e => { console.error('FEHLER', e.message); process.exit(1); });
