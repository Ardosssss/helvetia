// Figur gegen Autos (geparkt, Verkehr), Sträucher, Hecken; Überklettern; Schaden bei Zusammenstoss. node autos.js <index.html> <bilderordner>
// node ort/test/kollision_autos.js index.html <bilderordner>   (Bilder bleiben ausserhalb des Repositorys)
const ROOT = path.resolve(__dirname, '..', '..'), HTML = process.argv[2], OUT = process.argv[3], BASE = 'https://ardosssss.github.io/helvetia/'; fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 960, height: 540 } }); const p = await ctx.newPage(); const W = [];
  await p.route(BASE + '**', r => { let u = new URL(r.request().url()).pathname.replace('/helvetia/', ''); if (!u) u = 'index.html'; const f = u === 'index.html' ? HTML : path.join(ROOT, u); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    let body = fs.readFileSync(f); if (u === 'index.html') { let t = body.toString('utf8'); const k = t.lastIndexOf('\n})();\n</script>'); t = t.slice(0, k) + '\nwindow.__t = { UMG: () => UMG, autoFrei, traffic, spawnVehicle, enterVehicle, exitVehicle, RAUCH: typeof RAUCH !== "undefined" ? RAUCH : [] };' + t.slice(k); body = Buffer.from(t, 'utf8'); }
    r.fulfill({ status: 200, body, contentType: u.endsWith('.html') ? 'text/html' : u.endsWith('.json') ? 'application/json' : undefined }); });
  p.on('pageerror', e => W.push('PE ' + e.message));
  await p.goto(BASE + '?data=lokal', { timeout: 180000 }); await p.waitForSelector('#go:not([disabled])', { timeout: 300000 }); await p.click('#go'); await p.waitForTimeout(2000);
  const X0 = -2470, Z0 = -44040;   // Fläcke Ost, Parkplatz/Strasse
  await p.evaluate(async ([x, z]) => { await window.__g.goTo(x, z, 0, ''); }, [X0, Z0]); for (let i = 0; i < 70; i++) { await p.waitForTimeout(1000); if (i > 30 && await p.evaluate(() => !window.__g.busy && !window.__g.regBusy)) break; }
  const res = {};
  // Hilfsfunktion im Seitenkontext: Figur von (sx,sz) Richtung (tx,tz) laufen lassen
  await p.evaluate(() => { const g = window.__g; window.__lauf = (sx, sz, tx, tz, n, sprung) => { const ch = g.chars[g.active]; if (ch.veh) window.__t.exitVehicle(ch); g.tp(sx, sz); ch.y = g.ground(sx, sz, 1e9); ch.vx = ch.vz = ch.vy = 0; ch.kl = ch.mantel = null; ch.grounded = true; ch.stolpern = 0;
      g.cam(Math.atan2(tx - sx, tz - sz), -.1); let minD = 1e9; for (let k = 0; k < n; k++) { g.figur.updChar(ch, .05, { ix: 0, iy: k < n - 10 ? 1 : 0, run: false, jump: !!sprung && k >= sprung && k < sprung + 2, schlag: false }); } return { x: ch.x, z: ch.z, y: ch.y }; }; });
  // 1. geparktes Auto (frisch hingestellt), 12 Richtungen
  res.auto = await p.evaluate(() => { const g = window.__g, T = window.__t, ch = g.chars[g.active], v = g.spawnHere('sedan', 0x2a6fb0); if (!v) return null; v.awake = false;
    const fx = Math.sin(v.a), fz = Math.cos(v.a), lok = (x, z) => [(x - v.x) * fx + (z - v.z) * fz, (x - v.x) * fz - (z - v.z) * fx]; let drin = 0; const L = [];
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, sx = v.x + Math.sin(a) * 4, sz = v.z + Math.cos(a) * 4, e = window.__lauf(sx, sz, v.x, v.z, 70); const [u, w] = lok(e.x, e.z), tiefe = Math.min(2.27 - Math.abs(u), .92 - Math.abs(w)); if (tiefe > 0) drin++; L.push(+tiefe.toFixed(2)); }
    // Überklettern von der Seite (1,4 m hoch: Sprung vor dem Auto)
    const sx = v.x + fz * 1.8, sz = v.z - fx * 1.8, e = window.__lauf(sx, sz, v.x, v.z, 60, 12), [u, w] = lok(e.x, e.z);
    return { drin, tiefe: L, ueber: { w: +w.toFixed(2), u: +u.toFixed(2), andereSeite: w < -.92 } }; });
  console.log('auto', JSON.stringify(res.auto));
  // 2. Verkehrsauto: anhalten, 8 Richtungen
  res.verkehr = await p.evaluate(() => { const g = window.__g, T = window.__t, ch = g.chars[g.active]; const t = T.traffic.find(q => q.live && !isNaN(q.a) && Math.hypot(q.x - ch.x, q.z - ch.z) < 400); if (!t) return 'keins';
    t.wait = 1e9; const fx = Math.sin(t.a), fz = Math.cos(t.a), lok = (x, z) => [(x - t.x) * fx + (z - t.z) * fz, (x - t.x) * fz - (z - t.z) * fx]; let drin = 0; const L = [];
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, e = window.__lauf(t.x + Math.sin(a) * 4, t.z + Math.cos(a) * 4, t.x, t.z, 70); const [u, w] = lok(e.x, e.z), M = { sedan: [2.27, .92], sport: [2.3, .97], suv: [2.37, .99], bus: [5.52, 1.27] }[t.kind], tiefe = Math.min(M[0] - Math.abs(u), M[1] - Math.abs(w)); if (tiefe > 0) drin++; L.push(+tiefe.toFixed(2)); }
    t.wait = 0; return { kind: t.kind, drin, tiefe: L }; });
  console.log('verkehr', JSON.stringify(res.verkehr));
  // 3. Sträucher und Hecken in gebauten Zellen nahe der Figur
  res.busch = await p.evaluate(() => { const g = window.__g, U = window.__t.UMG(), ch = g.chars[g.active]; if (!U) return 'keine Umgebung'; const S = [], Hk = [];
    for (const c of U.F.values()) { if (!c.ms || !c.kante) continue; for (const b of c.busch) { if (Math.hypot(b[0] - ch.x, b[1] - ch.z) > 300) continue; (b[3] ? Hk : S).push(b); } }
    const frei = (x, z) => !g.collide(x, z, .45, g.ground(x, z, 1e9) + .3);
    const st = { geprueft: 0, drin: 0, ueber: 0, ueberOk: 0, tiefe: [] };
    for (const b of S.filter(b => b[2] >= 1.2).slice(0, 25)) { const r = Math.min(1.4, .5 + b[2] * .28) * .85; let a = 0, sx, sz; for (; a < 8; a++) { sx = b[0] + Math.sin(a) * (r + 2.2); sz = b[1] + Math.cos(a) * (r + 2.2); if (frei(sx, sz)) break; } if (a === 8) continue;
      const e = window.__lauf(sx, sz, b[0], b[1], 60); const d = Math.hypot(e.x - b[0], e.z - b[1]); st.geprueft++; if (d < r) st.drin++; st.tiefe.push(+(d - r).toFixed(2));
      const e2 = window.__lauf(sx, sz, b[0], b[1], 70, 25), d2 = Math.hypot(e2.x - b[0], e2.z - b[1]), seite = (e2.x - b[0]) * (sx - b[0]) + (e2.z - b[1]) * (sz - b[1]); st.ueber++; if (seite < 0 && d2 > r) st.ueberOk++; else if (d2 > r) st.abbruch = (st.abbruch || 0) + 1; else st.imBusch = (st.imBusch || 0) + 1; }
    const hk = { geprueft: 0, drin: 0 };
    for (const b of Hk.filter(b => b[2] >= 1).slice(0, 25)) { for (let a = 0; a < 4; a++) { const sx = b[0] + Math.sin(a * 1.57) * 3, sz = b[1] + Math.cos(a * 1.57) * 3; if (!frei(sx, sz)) continue; const e = window.__lauf(sx, sz, b[0], b[1], 60), d = Math.hypot(e.x - b[0], e.z - b[1]); hk.geprueft++; if (d < .3) hk.drin++; } }
    return { straeucher: S.length, hecken: Hk.length, st, hk }; });
  console.log('busch', JSON.stringify(res.busch));
  // 4. Schaden: mit 45 km/h in ein stehendes Auto, dann mit 80 km/h (Totalschaden, Rauch)
  res.schaden = await p.evaluate(async () => { const g = window.__g, T = window.__t, ch = g.chars[g.active]; if (ch.veh) T.exitVehicle(ch);
    const v = g.spawnHere('sedan', 0x9b1c1c); if (!v) return 'kein Platz'; const fx = Math.sin(v.a), fz = Math.cos(v.a);
    const o = T.spawnVehicle('sedan', v.x + fx * 9, v.z + fz * 9, v.a + Math.PI / 2, 0xc0c5c9); g.enterVehicle(ch, v); g.cam(v.a, -.15, .9);
    const fahr = async (kmh) => { v.vx = fx * kmh / 3.6; v.vz = fz * kmh / 3.6; v.awake = true; for (let i = 0; i < 80; i++) { await new Promise(r => setTimeout(r, 100)); if (Math.hypot(v.vx, v.vz) < 1 && i > 5) break; } };
    await fahr(45); const s1 = { v: +(v.schaden || 0).toFixed(2), o: +(o.schaden || 0).toFixed(2), eigen: !!o.eigen };
    window.__ziel = o; window.__v = v; return { s1, kaputt: !!v.kaputt }; });
  console.log('schaden1', JSON.stringify(res.schaden));
  await p.evaluate(() => { const g = window.__g, o = window.__ziel, ch = g.chars[g.active]; window.__t.exitVehicle(ch); g.tp(o.x + Math.sin(o.a + 2.6) * 6, o.z + Math.cos(o.a + 2.6) * 6); g.cam(o.a + 2.6 + Math.PI, -.25, .8); });
  await p.waitForTimeout(2500); await p.screenshot({ path: path.join(OUT, 'beule.png') });
  res.schaden2 = await p.evaluate(async () => { const g = window.__g, T = window.__t, ch = g.chars[g.active], v = window.__v, o = window.__ziel;
    g.tp(o.x - Math.sin(o.a + Math.PI / 2) * 14, o.z - Math.cos(o.a + Math.PI / 2) * 14); v.x = o.x - Math.sin(o.a + Math.PI / 2) * 10; v.z = o.z - Math.cos(o.a + Math.PI / 2) * 10; v.a = o.a + Math.PI / 2; v.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), v.a);
    g.enterVehicle(ch, v); const fx = Math.sin(v.a), fz = Math.cos(v.a); v.vx = fx * 80 / 3.6; v.vz = fz * 80 / 3.6; v.awake = true;
    for (let i = 0; i < 80; i++) { await new Promise(r => setTimeout(r, 100)); if (Math.hypot(v.vx, v.vz) < 1 && i > 5) break; }
    await new Promise(r => setTimeout(r, 2500)); T.exitVehicle(ch);
    return { v: +(v.schaden || 0).toFixed(2), o: +(o.schaden || 0).toFixed(2), vKaputt: !!v.kaputt, oKaputt: !!o.kaputt, rauch: T.RAUCH.filter(q => q.t < 1).length }; });
  console.log('schaden2', JSON.stringify(res.schaden2));
  await p.evaluate(() => { const g = window.__g, o = window.__ziel; g.tp(o.x + Math.sin(o.a + 2.2) * 9, o.z + Math.cos(o.a + 2.2) * 9); g.cam(o.a + 2.2 + Math.PI, -.2, .9); }); await p.waitForTimeout(2500);
  await p.screenshot({ path: path.join(OUT, 'totalschaden.png') });
  console.log('Fehler', W.length, W.slice(0, 4)); fs.writeFileSync(path.join(OUT, 'autos.json'), JSON.stringify(res, null, 1)); await b.close(); })();
