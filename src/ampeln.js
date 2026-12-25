/* ============================================================ Lichtsignale mit Phasen (Knoten aus moebel.js, OSM highway=traffic_signals)
   Je Knoten werden die Zufahrten nach Richtung in zwei Gruppen geteilt (gleich- und gegenläufige Zufahrten zusammen). Ablauf wie in der Schweiz:
   Rot – Rot-Gelb (1,5 s) – Grün – Gelb (3 s) – Rot; zwischen den Gruppen 2 s alles Rot. Die Gruppe mit der breiteren Strasse hat 24 s Grün, die andere 16 s.
   Nur eine Gruppe (Fussgängersignal auf gerader Strecke): 30 s Grün, 14 s Rot. Jeder Knoten beginnt zu einer anderen Zeit. Zeiten genähert, ohne Anforderung.
   Autos (d_ent.js, rd.ampel) halten bei Rot und Rot-Gelb vor dem Mast, bei Gelb nur, wenn sie noch mehr als 12 m davor sind; Trams ebenso (zuege.js). */
const AMPEL = { F: new Map(), L: [], t: 0, m: null };
const AMPEL_LAMPE = new THREE.CylinderGeometry(.095, .095, .02, 14).rotateX(Math.PI / 2), AMPEL_Y = [3.05, 2.75, 2.45];   // Rot, Gelb, Grün (Höhe am Mast)
function ampelNeu(k, JL) { ampelFrei(k); if (!JL.length) return; AMPEL.F.set(k, JL);
  for (const J of JL) { const d0 = J.zu[0]; let wa = 0, wb = 0;
    for (const z of J.zu) { z.g = Math.abs(z.dx * d0.dx + z.dz * d0.dz) > .7 ? 0 : 1; if (z.g) wb = Math.max(wb, z.w); else wa = Math.max(wa, z.w); }
    J.zwei = J.zu.some(z => z.g); const ga = wa >= wb ? 24 : 16, gb = wa >= wb ? 16 : 24; J.gr = [ga, gb]; J.zyk = J.zwei ? ga + gb + 10 : 47.5;
    J.off = ((Math.abs(Math.round(d0.bx * 7 + d0.bz * 13)) % 997) / 997) * J.zyk;
    for (const z of J.zu) { z.J = J; const [x, y, zz, a] = [z.e[1], z.e[2], z.e[3], z.e[4]], M = new THREE.Matrix4().compose(new THREE.Vector3(x, y, zz), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a), new THREE.Vector3(1, 1, 1));
      z.M = AMPEL_Y.map(h => M.clone().multiply(new THREE.Matrix4().makeTranslation(0, h, .235)));
      z.reg = [[z.rd, { z, sv: z.sv, vor: z.vor }]]; const len = z.rd.cum[z.rd.n - 1];                                                   // auch auf dem Strassenstück davor eintragen, wenn der Mast nahe am Anfang steht
      if (z.vor > 0 && z.sv < 45) for (const o of nodeOpts(z.rd.k0)) if (o.rd !== z.rd) { const l2 = o.rd.cum[o.rd.n - 1]; z.reg.push([o.rd, o.end === 0 ? { z, sv: -z.sv, vor: -1 } : { z, sv: l2 + z.sv, vor: 1 }]); }
      if (z.vor < 0 && z.sv > len - 45) for (const o of nodeOpts(z.rd.k1)) if (o.rd !== z.rd) { const l2 = o.rd.cum[o.rd.n - 1], e = len - z.sv; z.reg.push([o.rd, o.end === 0 ? { z, sv: -e, vor: -1 } : { z, sv: l2 + e, vor: 1 }]); }
      for (const [rd, e] of z.reg) (rd.ampel || (rd.ampel = [])).push(e); AMPEL.L.push(z); }
    if (!J.zwei) { const z = J.zu[0]; J.fq = { J, rd: z.rd, s: z.sn, quer: 0 }; (z.rd.fussampel || (z.rd.fussampel = [])).push(J.fq); } }   // Fussgängerampel: Querung am Signalknoten (d_ent.js)
  if (!AMPEL.m) { AMPEL.m = ['#ff2a1a', '#ffb21a', '#3cff6e'].map(c => { const m = new THREE.InstancedMesh(AMPEL_LAMPE, new THREE.MeshBasicMaterial({ color: c }), 400); m.frustumCulled = false; m.count = 0; scene.add(m); return m; }); } }
function ampelFrei(k) { const JL = AMPEL.F.get(k); if (!JL) return; AMPEL.F.delete(k);
  for (const J of JL) { if (J.fq) { const a = J.fq.rd.fussampel, i = a ? a.indexOf(J.fq) : -1; if (i >= 0) a.splice(i, 1); } } for (const J of JL) for (const z of J.zu) { for (const [rd, e] of z.reg || []) { const a = rd.ampel, i = a ? a.indexOf(e) : -1; if (i >= 0) a.splice(i, 1); } const j = AMPEL.L.indexOf(z); if (j >= 0) AMPEL.L.splice(j, 1); } }
// Zustand einer Zufahrt: 0 Rot, 1 Rot-Gelb, 2 Grün, 3 Gelb
function ampelZustand(z) { const J = z.J, t = (AMPEL.t + J.off) % J.zyk;
  if (!J.zwei) return t < 30 ? 2 : t < 33 ? 3 : t < 46 ? 0 : 1;
  const [ga, gb] = J.gr, p = z.g ? (t - ga - 5 + J.zyk) % J.zyk : t, gg = z.g ? gb : ga;   // Gruppe 1 ist um Grün A + 5 s versetzt
  return p < gg ? 2 : p < gg + 3 ? 3 : p >= J.zyk - 1.5 ? 1 : 0; }
function ampelRotRest(J) { const t = (AMPEL.t + J.off) % J.zyk; return !J.zwei && t >= 33 && t < 46 ? 46 - t : 0; }   // Fussgängerampel: verbleibendes Rot für die Autos (s)
function updAmpeln(dt) { AMPEL.t += dt; if (!AMPEL.m) return; const n = [0, 0, 0];
  for (const z of AMPEL.L) { const s = ampelZustand(z), an = s === 0 ? [0] : s === 1 ? [0, 1] : s === 2 ? [2] : [1];
    for (const i of an) if (n[i] < 400) AMPEL.m[i].setMatrixAt(n[i]++, z.M[i]); }
  AMPEL.m.forEach((m, i) => { m.count = n[i]; m.visible = n[i] > 0; m.instanceMatrix.needsUpdate = true; }); }
