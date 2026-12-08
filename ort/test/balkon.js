// Aufruf: node ort/test/balkon.js [[x,z],...]  (Ausgabe ort/test/balkon/, nicht im Repository)
// Balkone im Spiel finden (Platte #bdbab2 über dem Erdgeschoss) und von schräg oben fotografieren
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), BASE = 'https://ardosssss.github.io/helvetia/', OUT = path.join(__dirname, 'balkon'); fs.mkdirSync(OUT, { recursive: true });
const ORTE = JSON.parse(process.argv[2] || '[[-3224.2,-44061.0],[-2967.6,-44028.5],[-1135.3,-40991.6]]');
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); const W = [];
  await p.route(BASE + '**', r => { let u = new URL(r.request().url()).pathname.replace('/helvetia/', ''); if (!u) u = 'index.html'; const f = path.join(ROOT, u); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    let body = fs.readFileSync(f); if (u === 'index.html') body = Buffer.from(body.toString('utf8').replace("<script>\n(() => {", "<script>\nTHREE.BufferAttribute.prototype.onUpload = function () { return this; };\n(() => {"), 'utf8');
    r.fulfill({ status: 200, body, contentType: u.endsWith('.html') ? 'text/html' : u.endsWith('.json') ? 'application/json' : undefined }); });
  p.on('pageerror', e => W.push('PE ' + e.message));
  await p.goto(BASE + '?data=lokal', { timeout: 180000 }); await p.waitForSelector('#go:not([disabled])', { timeout: 300000 }); await p.click('#go'); await p.waitForTimeout(2000);
  const R = [];
  for (const [k, [tx, tz]] of ORTE.entries()) {
    await p.evaluate(async ([x, z]) => { const g = window.__g; await g.goTo(x, z + 18, 0, ''); g.state.time = 13.2; }, [tx, tz]); await p.waitForTimeout(30000);
    const B = await p.evaluate(([tx, tz]) => { const g = window.__g, cl = new Map(); g.scene.updateMatrixWorld(true);
      g.scene.traverse(m => { if (!m.isMesh || !m.geometry || !m.geometry.attributes.color || !m.geometry.attributes.position || !m.geometry.attributes.position.array) return; const P = m.geometry.attributes.position, C = m.geometry.attributes.color, e = m.matrixWorld.elements;
        for (let i = 0; i < P.count; i++) { const r = C.getX(i), gg = C.getY(i), bb = C.getZ(i); if (Math.abs(r - .509) > .025 || Math.abs(gg - .491) > .025 || Math.abs(bb - .445) > .025) continue;
          const x = P.getX(i) + e[12], y = P.getY(i) + e[13], z = P.getZ(i) + e[14]; if (Math.hypot(x - tx, z - tz) > 90) continue; const hg = y - g.H(x, z); if (hg < 2.3 || hg > 14) continue;
          const key = Math.round(x / 3) + ',' + Math.round(z / 3); let c = cl.get(key); if (!c) cl.set(key, c = { n: 0, x: 0, y: 0, z: 0 }); c.n++; c.x += x; c.y += y; c.z += z; } });
      return [...cl.values()].filter(c => c.n >= 4).map(c => ({ n: c.n, x: c.x / c.n, y: c.y / c.n, z: c.z / c.n, d: Math.hypot(c.x / c.n - tx, c.z / c.n - tz) })).sort((a, b) => a.d - b.d).slice(0, 3); }, [tx, tz]);
    const H2 = await p.evaluate(([tx, tz]) => { const g = window.__g, h = new Map(); let nm = 0, na = 0; g.scene.traverse(m => { if (!m.isMesh || !m.geometry || !m.geometry.attributes.color || !m.geometry.attributes.position) return; nm++; if (!m.geometry.attributes.position.array) { na++; return; } const P = m.geometry.attributes.position, C = m.geometry.attributes.color, e = m.matrixWorld.elements;
      for (let i = 0; i < P.count; i += 4) { const x = P.getX(i) + e[12], y = P.getY(i) + e[13], z = P.getZ(i) + e[14]; if (Math.hypot(x - tx, z - tz) > 40) continue; const hg = y - g.H(x, z); if (hg < 2.3 || hg > 8) continue; const k = [C.getX(i), C.getY(i), C.getZ(i)].map(v => v.toFixed(2)).join(','); h.set(k, (h.get(k) || 0) + 1); } });
      return { nm, na, top: [...h.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12) }; }, [tx, tz]);
    console.log(JSON.stringify(H2));
    R.push({ ort: [tx, tz], balkone: B });
    if (!B.length) continue; const q = B[0];
    for (const [j, [dx, dz]] of [[4, 4], [-4, 4], [4, -4], [-4, -4]].entries()) { await p.evaluate(([x, y, z, dx, dz]) => { window.__freeCam = [x + dx, y + 3.2, z + dz, x, y + .4, z]; }, [q.x, q.y, q.z, dx, dz]); await p.waitForTimeout(1800); await p.screenshot({ path: `${OUT}/b${k}_${j}.png` }); }
    await p.evaluate(() => { window.__freeCam = null; }); }
  console.log(JSON.stringify(R), W.slice(0, 3)); await b.close(); })().catch(e => { console.error('FEHLER', e.message); process.exit(1); });
