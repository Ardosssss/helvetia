// Gebäude-Kollision im echten Spiel: Wände ohne Lücke, Wandrichtung, Figur läuft frontal auf Wände zu (auch auf verkehrt laufende Wandstücke)
// node ort/test/kollision_gebaeude.js index.html '[[x,z,"Name"],...]'   (Fläcke, Gunzwil, Luzern: siehe ort/QUELLEN.md)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), HTML = process.argv[2] || path.join(ROOT, 'index.html'), BASE = 'https://ardosssss.github.io/helvetia/';
const ORTE = JSON.parse(process.argv[3] || '[[-2590,-44065,"Fläcke"]]');
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 960, height: 540 } }); const p = await ctx.newPage(); const W = [];
  await p.route(BASE + '**', r => { let u = new URL(r.request().url()).pathname.replace('/helvetia/', ''); if (!u) u = 'index.html'; const f = u === 'index.html' ? HTML : path.join(ROOT, u); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    let body = fs.readFileSync(f); if (u === 'index.html') { let t = body.toString('utf8'); const k = t.lastIndexOf('\n})();\n</script>'); t = t.slice(0, k) + '\nwindow.__t = { objIdx, ortHaus, get ORT() { return ORT; } };' + t.slice(k); body = Buffer.from(t, 'utf8'); }
    r.fulfill({ status: 200, body, contentType: u.endsWith('.html') ? 'text/html' : u.endsWith('.json') ? 'application/json' : undefined }); });
  p.on('pageerror', e => W.push('PE ' + e.message));
  await p.goto(BASE + '?data=lokal', { timeout: 180000 }); await p.waitForSelector('#go:not([disabled])', { timeout: 300000 }); await p.click('#go'); await p.waitForTimeout(2000);
  const out = [];
  for (const [x, z, name] of ORTE) {
    await p.evaluate(async ([x, z]) => { await window.__g.goTo(x, z, 0, ''); }, [x, z]);
    for (let i = 0; i < 90; i++) { await p.waitForTimeout(1000); const ok = await p.evaluate(() => !window.__g.busy && !window.__g.regBusy); if (ok && i > 25) break; }
    const r = await p.evaluate(([cx, cz, RAD]) => { const g = window.__g, D = g.figur.dachHoeheAt, ch = g.chars[g.active];
      const innen = (x, z) => D(x, z) - g.H(x, z) > 2.0;
      const segs = []; for (const R of g.regions.values()) { if (!R.segArr) continue; const S = R.segArr; for (let o = 0; o < S.length; o += 5) { const ax = S[o], az = S[o + 1], bx = S[o + 2], bz = S[o + 3], top = S[o + 4]; const mx = (ax + bx) / 2, mz = (az + bz) / 2; if (Math.hypot(mx - cx, mz - cz) > RAD + 80) continue; segs.push([ax, az, bx, bz, top]); } }
      // A: Richtung (collide schiebt immer auf die linke Seite +o): Haus muss auf der -o-Seite liegen
      const A = { richtig: 0, verkehrt: 0, unklar: 0, bsp: [] }, gut = [], vk = [];
      for (const [ax, az, bx, bz, top] of segs) { const l = Math.hypot(bx - ax, bz - az); if (l < 1.5) continue; const mx = (ax + bx) / 2, mz = (az + bz) / 2; if (top - g.H(mx, mz) < 2.2) continue;
        const ox = -(bz - az) / l, oz = (bx - ax) / l, pl = innen(mx + ox * 1.6, mz + oz * 1.6), mi = innen(mx - ox * 1.6, mz - oz * 1.6);
        if (Math.hypot(mx - cx, mz - cz) > RAD) continue;
        if (mi && !pl) { A.richtig++; gut.push([mx, mz, ox, oz]); } else if (pl && !mi) { A.verkehrt++; vk.push([mx, mz, -ox, -oz]); if (A.bsp.length < 8) A.bsp.push([+mx.toFixed(1), +mz.toFixed(1)]); } else A.unklar++; }
      // B: geschlossene Gebäude (nicht offen, kein Unterstand) ohne Wand ringsum: Punkte unter dem Dach, Strahlen in 8 Richtungen (40 m)
      const kreuzt = (x, z, dx, dz) => { for (const [ax, az, bx, bz, top] of segs) { if (top < g.H(x, z) + 1.5) continue; const ex = bx - ax, ez = bz - az, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue; const t = ((ax - x) * ez - (az - z) * ex) / den, u = ((ax - x) * dz - (az - z) * dx) / den; if (t > 0 && t < 40 && u >= 0 && u <= 1) return true; } return false; };
      const B = { bauten: 0, offen: 0, ohneWand: 0, bsp: [] };
      for (const R of g.regions.values()) { if (!R.b3 || !R.b3.U) continue; const U = R.b3.U, I = window.__t.objIdx(R);
        for (let k = 0; k < I.P.length; k++) { const q = k * 4, p = I.P[k], mx = R.x0 + (I.Q[q] + I.Q[q + 1]) / 2, mz = R.z0 + (I.Q[q + 2] + I.Q[q + 3]) / 2; if (Math.hypot(mx - cx, mz - cz) > RAD) continue;
          const fl = U[p] >> 8, oh = window.__t.ORT ? window.__t.ortHaus(R, p, U) : null, ust = oh && window.__t.ORT.typname[oh[4]] === 'unterstand'; if (fl & 1 || ust) { B.offen++; continue; }
          const P = []; for (let x = R.x0 + I.Q[q] + 1; x < R.x0 + I.Q[q + 1]; x += 2) for (let z = R.z0 + I.Q[q + 2] + 1; z < R.z0 + I.Q[q + 3]; z += 2) if (innen(x, z)) P.push([x, z]);
          if (!P.length) continue; B.bauten++; let n0 = 0; const S = P.filter((_, i) => i % Math.max(1, Math.floor(P.length / 6)) === 0);
          for (const [x, z] of S) { let n = 0; for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4; if (!kreuzt(x, z, Math.sin(a), Math.cos(a))) n++; } if (n >= 5) n0++; }
          if (n0 * 2 > S.length) { B.ohneWand++; if (B.bsp.length < 12) B.bsp.push([+mx.toFixed(0), +mz.toFixed(0), +(I.Q[q + 1] - I.Q[q]).toFixed(0), +(I.Q[q + 3] - I.Q[q + 2]).toFixed(0)]); } } }
      return { segs: segs.length, A, B, gut: gut.filter((_, i) => i % Math.max(1, Math.floor(gut.length / 40)) === 0).slice(0, 40).concat(vk.slice(0, 60)), nGut: Math.min(40, gut.length) }; }, [x, z, 160]);
    // C: Figur rennt 3 s frontal auf 40 Wände zu (updChar direkt, 0,05 s je Schritt)
    const C = await p.evaluate(([gut, nGut]) => { const g = window.__g, ch = g.chars[g.active]; let drin = 0, i = 0; const bsp = [];
      for (const [mx, mz, ox, oz] of gut) { g.tp(mx + ox * 2.2, mz + oz * 2.2); ch.y = g.ground(ch.x, ch.z, 1e9); ch.vx = ch.vz = ch.vy = 0; ch.kl = ch.mantel = null; ch.grounded = true;
        const yaw = Math.atan2(-ox, -oz); g.cam(yaw, -.1); for (let k = 0; k < 60; k++) g.figur.updChar(ch, .05, { ix: 0, iy: 1, run: k % 2 === 0, jump: false, schlag: false });
        const d = (ch.x - mx) * ox + (ch.z - mz) * oz; let wd = 1e9; for (const R of g.regions.values()) { if (!R.segArr) continue; const S = R.segArr; for (let o = 0; o < S.length; o += 5) { if (Math.abs(S[o] - ch.x) > 60 || Math.abs(S[o + 1] - ch.z) > 60) continue; const ax = S[o], az = S[o + 1], ex = S[o + 2] - ax, ez = S[o + 3] - az, l2 = ex * ex + ez * ez, t = l2 ? Math.max(0, Math.min(1, ((ch.x - ax) * ex + (ch.z - az) * ez) / l2)) : 0; wd = Math.min(wd, Math.hypot(ch.x - ax - ex * t, ch.z - az - ez * t)); } }
        const unterDach = g.figur.dachHoeheAt(ch.x, ch.z) - g.H(ch.x, ch.z) > 2.0;
        if (unterDach && d < -.2) { drin++; if (bsp.length < 10) bsp.push([+mx.toFixed(1), +mz.toFixed(1), +d.toFixed(2), +wd.toFixed(2), i >= nGut ? 'vk' : 'gut']); } i++; }
      return { geprueft: gut.length, durch: drin, bsp }; }, [r.gut, r.nGut]);
    delete r.gut; out.push({ name, ...r, C }); console.log(JSON.stringify(out[out.length - 1]));
  }
  console.log('Fehler', W.length, W.slice(0, 5)); await b.close(); })();
