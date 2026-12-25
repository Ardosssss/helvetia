/* ============================================================ Klanglandschaft: Umgebungsgeräusche der ganzen Schweiz, alles im Browser mit WebAudio erzeugt (keine Tondateien).
   Was zu hören ist, ergibt sich aus dem Ort und der Tageszeit: Höhe über Meer (Mittelland, Voralpen, Alpen), echte Bäume (Wald, Gärten, Hecken),
   Gebäudedichte (Weiler, Dorf, Stadt), Wasser (See, Fluss, Bach), Strassen (Autobahn), Brunnen und Kirchen aus o/ sowie den Wahrzeichen.
   Laufende Klangbetten: Wind mit Böen (in der Höhe stärker, oben pfeifend), Laubrauschen, Wellen am Seeufer, Fluss und Bach, Autobahn, Stadtgemurmel,
   Brunnenplätschern, Heuschrecken am Tag und Grillen am Abend auf Wiesen, Frösche am Wasser in der Nacht.
   Einzelne Stimmen mit festem Standort (man geht an ihnen vorbei): Amsel, Kohlmeise, Buchfink, Rotkehlchen, Zaunkönig, Hausrotschwanz, Feldlerche, Goldammer,
   Haussperling, Mauersegler, Rabenkrähe, Mäusebussard, Kuckuck, Buntspecht, Ringeltaube, Waldkauz; in den Alpen Alpendohle und Murmeltier.
   Kuhherden mit Glocken und Treicheln auf Weiden, Kirchenglocken (Stundenschlag; Morgen-, Mittags- und Abendläuten), vorbeifahrende Autos des Spielverkehrs,
   fahrende Züge (Rollen, Fahrmotor, Bremsen, Signalhorn) und die Glocken der Bahnübergänge.
   Richtung und Entfernung: Stereo-Panorama zur Blickrichtung, Lautstärke nach Abstand, Luftdämpfung der Höhen, etwas Nachhall für Entferntes. */
const KL = { an: false, q: [], buf: {}, b: null, sing: [], herden: [], autos: new Map(), zuege: new Map(), bue: new Map(), schiffe: new Map(), boot: null, fall: null, jet: null, heli: null, kirchen: [], laeuten: [], klingend: new Set(), lmK: null, um: null, umT: 0, bt: 0, kt: 0, pt: 0,
  gust: .5, gustZ: .5, gustT: 0, stunde: null, lx: 0, lz: 0, fx: 0, fz: 1, rx: -1, rz: 0 };
const KL_FREI = /theater|museum|schule|scheune|speicher|haus\b|bahnhof|station|hotel|restaurant|kaplanei|propstei|mission|baptist|viva kirche|egw\b|freikirche|neuapostol|methodist|chrischona|heilsarmee|adventist|pfingst|vineyard|\bicf\b|\bfeg\b|zeugen|evangelische gemeinde|gemeinde für christus|begegnung|mormon|moschee|synagog|tempel der/i;
const KL_KIRCHE = /kirche|kapelle|chäppeli|chappeli|(^|\s|frau|gross)münster|kathedrale|\bdom\b|basilika|stift|kloster|église|eglise|chapelle|temple|collégiale|abbatiale|chiesa|cappella|oratorio|santuario|abbazia/i;
const klRnd = (a, b) => a + Math.random() * (b - a);

function klangStart() {
  if (KL.an || !ac) return; KL.an = true;
  const out = ac.createGain(), comp = ac.createDynamicsCompressor(), amb = ac.createGain(), kab = ac.createBiquadFilter();
  out.gain.value = 0; comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = .006; comp.release.value = .35;
  kab.type = 'lowpass'; kab.frequency.value = 20000; kab.Q.value = .5;
  amb.connect(kab); kab.connect(out); out.connect(comp); comp.connect(ac.destination);
  Object.assign(KL, { out, amb, kab, hall: null });
  const c = chars[active]; KL.lx = c.x; KL.lz = c.z;
  // Klangpuffer der Reihe nach je Bild aufbauen (keine Ruckler beim Start)
  KL.q.push(() => { KL.buf.braun = klRausch('braun', 7, 2); }, () => { KL.buf.rosa = klRausch('rosa', 6, 2); }, () => { KL.buf.weiss = klRausch('weiss', 5, 2); },
    () => { const h = ac.createConvolver(), g = ac.createGain(); h.buffer = klHallBuf(); g.gain.value = .9; h.connect(g); g.connect(KL.amb); KL.hall = h; },
    () => { KL.buf.brunnen = klBrunnenBuf(); }, () => { KL.buf.grillen = klGrillenBuf(); }, () => { KL.buf.heu = klHeuBuf(); }, () => { KL.buf.frosch = klFroschBuf(); },
    () => { KL.buf.glocke = klGlockeBuf(); }, () => { KL.buf.kuhG = klKuhBuf(0); }, () => { KL.buf.kuhT = klKuhBuf(1); }, () => { KL.buf.klingel = klKlingelBuf(); }, klBetten);
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else if (sound) ac.resume(); });
  const wecken = () => { if (ac && sound && ac.state === 'suspended' && !document.hidden) ac.resume(); };     // Browser ohne Nutzergeste: beim ersten Tippen/Klick starten
  for (const e of ['pointerdown', 'keydown', 'touchend']) document.addEventListener(e, wecken, { passive: true });
}

/* ---------- Klangpuffer (einmal berechnet, dann in Schleife oder als Einzelschlag abgespielt) */
function klNaht(a, L, F) { for (let i = 0; i < F; i++) { const u = i / F; a[i] = a[i] * u + a[L + i] * (1 - u); } }      // nahtlose Schleife
function klPuffer(kan, sek, sr, fill, peak) {
  const L = Math.floor(sek * sr), F = Math.floor(.06 * sr), b = ac.createBuffer(kan, L, sr);
  for (let c = 0; c < kan; c++) { const a = new Float32Array(L + F); fill(a, sr, c); klNaht(a, L, F); let pk = 1e-9; if (peak) for (let i = 0; i < L; i++) pk = Math.max(pk, Math.abs(a[i]));
    const d = b.getChannelData(c), s = peak ? peak / pk : 1; for (let i = 0; i < L; i++) d[i] = a[i] * s; }
  return b; }
const klSR = hz => Math.min(ac.sampleRate, hz);           // Abtastrate für berechnete Klänge (Hintergrund braucht keine 48 kHz)
function klRausch(art, sek, kan) {
  return klPuffer(kan, sek, klSR(art === 'weiss' ? 32000 : 22050), a => { let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, br = 0;
    for (let i = 0; i < a.length; i++) { const w = Math.random() * 2 - 1;
      if (art === 'weiss') a[i] = w * .5;
      else if (art === 'rosa') { b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852; b3 = .8665 * b3 + w * .3104856; b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898; a[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .12; b6 = w * .115926; }
      else { br = (br + .02 * w) / 1.02; a[i] = br * 3.6; } } }); }
function klTeilton(d, sr, f, v, T, ph, ab) {          // gedämpfte Sinusschwingung (Rotationsverfahren, schnell): Frequenz f, Stärke v, Nachklingzeit T (-60 dB)
  const w = 2 * Math.PI * f / sr, cw = Math.cos(w), sw = Math.sin(w), dec = Math.exp(-6.9 / (T * sr)), n = Math.min(d.length - (ab || 0), Math.ceil(T * 1.3 * sr)), att = sr * .002;
  let re = Math.cos(ph), im = Math.sin(ph), a = v; for (let i = 0; i < n; i++) { d[(ab || 0) + i] += im * a * (i < att ? i / att : 1); const r = re * cw - im * sw; im = re * sw + im * cw; re = r; a *= dec; } }
function klHallBuf() { const sr = ac.sampleRate, L = Math.floor(2.4 * sr), b = ac.createBuffer(2, L, sr);          // Aussenhall: kurz, nach hinten dunkler
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < L; i++) { const t = i / sr, k = .9 - .75 * Math.min(1, t / 1.4); l += k * ((Math.random() * 2 - 1) - l); d[i] = l * Math.exp(-t * 3.4) * (t < .015 ? t / .015 : 1) * .45; } }
  return b; }
function klBrunnenBuf() {                            // Plätschern: Rauschen im Band 0.5–5 kHz mit Schwankung plus Tropfen (kurze, nach oben gleitende Töne)
  return klPuffer(1, 6, klSR(32000), (a, sr) => { let l1 = 0, l2 = 0, m = .7, mz = .7;
    for (let i = 0; i < a.length; i++) { if (i % 700 === 0) mz = .45 + Math.random() * .55; m += (mz - m) * .004; const w = Math.random() * 2 - 1; l1 += .5 * (w - l1); l2 += .065 * (l1 - l2); a[i] = (l1 - l2) * .5 * m; }
    for (let k = 0; k < 6 * 42; k++) { const s0 = Math.random() * (a.length - .05 * sr) | 0, f0 = 450 + Math.random() * 1700, st = 1.4 + Math.random() * 2.4, n = (.007 + Math.random() * .026) * sr | 0, v = .06 + Math.random() * .34; let ph = 0;
      for (let i = 0; i < n; i++) { const u = i / n; ph += 2 * Math.PI * f0 * Math.pow(st, u) / sr; a[s0 + i] += Math.sin(ph) * v * (1 - u) * (1 - u) * Math.min(1, i / (.0015 * sr)); } } }, .8); }
function klGrillenBuf() {                            // Feldgrillen: je Tier 3–4 Silben bei 4.3–5 kHz, Zirpen alle 0.3–0.6 s; nahe und entfernte Tiere
  return klPuffer(2, 8, klSR(32000), (a, sr) => { for (let k = 0; k < 7; k++) { const f = 4300 + Math.random() * 700, per = .3 + Math.random() * .3, pu = 3 + (Math.random() * 2 | 0), v = k < 2 ? .5 + Math.random() * .4 : .07 + Math.random() * .18, syl = .017 + Math.random() * .007, lu = .013 + Math.random() * .007, w = 2 * Math.PI * f / sr;
    for (let t0 = Math.random() * per; t0 < a.length / sr - .2; t0 += per * (.96 + Math.random() * .08)) { if (Math.random() < .05) continue;
      for (let p = 0; p < pu; p++) { const s0 = (t0 + p * (syl + lu)) * sr | 0, n = syl * sr | 0; for (let i = 0; i < n; i++) { const u = Math.sin(Math.PI * i / n); a[s0 + i] += Math.sin(w * (s0 + i)) * v * u * u; } } } } }, .7); }
function klHeuBuf() {                                // Heuschrecken (Grashüpfer): Strophen aus schnellen, kratzenden Rauschsilben im Band 4–14 kHz, dazwischen Pausen
  return klPuffer(2, 9, klSR(32000), (a, sr) => { for (let k = 0; k < 6; k++) { const v = k < 2 ? .45 + Math.random() * .4 : .1 + Math.random() * .2, rate = 7 + Math.random() * 24, duty = .3 + Math.random() * .3;
    for (let t = Math.random() * 3; t < a.length / sr - 2.6; ) { const dur = .7 + Math.random() * 1.8, n = Math.floor(dur * rate);
      for (let s = 0; s < n; s++) { const s0 = (t + s / rate) * sr | 0, m = duty / rate * sr | 0, e0 = .5 + .5 * s / n; let l1 = 0, l2 = 0;
        for (let i = 0; i < m; i++) { const w = Math.random() * 2 - 1; l1 += .82 * (w - l1); l2 += .38 * (l1 - l2); a[s0 + i] += (l1 - l2) * v * e0 * Math.pow(Math.sin(Math.PI * i / m), 1.5); } }
      t += dur + 1.2 + Math.random() * 4.5; } } }, .6); }
function klFroschBuf() {                             // Wasserfrösche: gepulste Rufe (20–38 Pulse/s) mit Resonanzen um 1 und 2.3 kHz
  return klPuffer(2, 8, klSR(22050), (a, sr) => { for (let k = 0; k < 5; k++) { const f1 = 750 + Math.random() * 600, f2 = 2000 + Math.random() * 600, rate = 20 + Math.random() * 18, v = k < 2 ? .5 + Math.random() * .4 : .12 + Math.random() * .2;
    for (let t = Math.random() * 2; t < a.length / sr - 1.5; ) { const dur = .25 + Math.random() * .9, n = Math.floor(dur * rate);
      for (let p = 0; p < n; p++) { const s0 = (t + p / rate) * sr | 0, m = .022 * sr | 0, e0 = Math.sqrt(Math.sin(Math.PI * (p + .5) / n)); for (let i = 0; i < m; i++) { const e = Math.exp(-i / (.0055 * sr)); a[s0 + i] += (Math.sin(2 * Math.PI * f1 * i / sr) * .7 + Math.sin(2 * Math.PI * f2 * i / sr) * .3) * e * v * e0; } }
      t += dur + (Math.random() < .4 ? .2 + Math.random() * .3 : 1.4 + Math.random() * 3.5); } } }, .7); }
function klGlockeBuf() {                             // Kirchenglocke, Schlagton 300 Hz: Unterton, Prime, kleine Terz, Quinte, Nominal und Mixtur; jeder Teilton doppelt (Schwebung)
  const sr = 24000, L = 9 * sr, b = ac.createBuffer(1, L, sr), d = b.getChannelData(0), f = 300;
  for (const [r, v, T] of [[.5, .32, 10], [1, .5, 6.5], [1.2, .42, 4.8], [1.5, .2, 3.2], [2, .62, 3.6], [2.5, .2, 2.4], [2.67, .14, 2.1], [3, .17, 1.7], [4, .09, 1.1], [5.33, .05, .8]]) {
    klTeilton(d, sr, f * r, v, T, Math.random() * 6.3); klTeilton(d, sr, f * r * (1.0009 + Math.random() * .002), v * .55, T * .9, Math.random() * 6.3); }
  let l = 0; for (let i = 0; i < .03 * sr; i++) { const w = Math.random() * 2 - 1; l += .5 * (w - l); d[i] += (w - l) * .6 * Math.exp(-i / (.005 * sr)); }      // Klöppelanschlag
  let pk = 0; for (let i = 0; i < L; i++) pk = Math.max(pk, Math.abs(d[i])); for (let i = 0; i < L; i++) d[i] *= .9 / pk; return b; }
function klKlingelBuf() {                           // Läutwerk eines Bahnübergangs: heller Glockenschlag um 1.25 kHz (genähert)
  const sr = 24000, L = Math.floor(.6 * sr), b = ac.createBuffer(1, L, sr), d = b.getChannelData(0);
  for (const [r, v, T] of [[1, .6, .45], [1.004, .35, .4], [2.76, .3, .22], [5.4, .14, .1]]) klTeilton(d, sr, 1250 * r, v, T, Math.random() * 6.3);
  let pk = 0; for (let i = 0; i < L; i++) pk = Math.max(pk, Math.abs(d[i])); for (let i = 0; i < L; i++) d[i] *= .9 / pk; return b; }
function klKuhBuf(treichel) {                        // Kuhglocke: gegossene Glocke (hell, länger) oder geschmiedete Treichel aus Blech (tief, dumpf, rasselnd)
  const sr = 24000, L = Math.floor((treichel ? 1.4 : 2.3) * sr), b = ac.createBuffer(1, L, sr), d = b.getChannelData(0), f = treichel ? 350 : 800;
  const P = treichel ? [[1, 1, .9], [1.47, .7, .6], [2.03, .55, .5], [2.69, .42, .36], [3.42, .3, .28], [4.5, .2, .2], [5.6, .12, .15]] : [[1, 1, 1.6], [2.32, .5, 1.1], [2.98, .36, .9], [4.13, .25, .6], [5.45, .15, .45], [6.9, .08, .3]];
  for (const [r, v, T] of P) { klTeilton(d, sr, f * r, v, T, Math.random() * 6.3); klTeilton(d, sr, f * r * 1.0045, v * .4, T * .8, Math.random() * 6.3); }
  let l = 0, l2 = 0; for (let i = 0; i < .02 * sr; i++) { const w = Math.random() * 2 - 1; l += .35 * (w - l); l2 += .12 * (l - l2); d[i] += (l - l2) * (treichel ? .8 : .4) * Math.exp(-i / (.004 * sr)); }      // Klöppel: dumpfer Anschlag
  let pk = 0; for (let i = 0; i < L; i++) pk = Math.max(pk, Math.abs(d[i])); for (let i = 0; i < L; i++) d[i] *= .85 / pk; return b; }

/* ---------- Bausteine */
function klFilter(typ, f, q) { const b = ac.createBiquadFilter(); b.type = typ; b.frequency.value = f; b.Q.value = q == null ? .7 : q; return b; }
function klSchleife(buf, rate) { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate || 1; s.start(ac.currentTime + .05, Math.random() * buf.duration * .9); return s; }
function klKette(x, z, h, ref) {                     // Quelle mit Ort: Eingang -> Luftdämpfung -> Abstand -> Panorama -> Ausgang (+ Hallanteil)
  const inp = ac.createGain(), lp = klFilter('lowpass', 18000, .5), g = ac.createGain(), pan = ac.createStereoPanner ? ac.createStereoPanner() : null, send = ac.createGain();
  inp.connect(lp); lp.connect(g); if (pan) { g.connect(pan); pan.connect(KL.amb); } else g.connect(KL.amb); if (KL.hall) { g.connect(send); send.connect(KL.hall); }
  const k = { inp, lp, g, pan, send, x, z, h: h || 0, ref: ref || 10, d: 1e9 }; klPos(k, true); return k; }
function klPos(k, sofort) {
  const dx = k.x - KL.lx, dz = k.z - KL.lz, d = Math.max(1, Math.hypot(dx, dz, k.h)), e = Math.max(1, Math.hypot(dx, dz)), vol = Math.min(1, k.ref / d),
    rechts = clamp((dx * KL.rx + dz * KL.rz) / e, -1, 1) * Math.min(1, e / 4), hinten = Math.max(0, -(dx * KL.fx + dz * KL.fz) / e),
    fc = Math.max(350, Math.min(18000, 21000 / (1 + d / 150)) * (1 - .4 * hinten)), hall = .05 + .55 * d / (d + 260);
  k.d = d;
  if (sofort) { k.g.gain.value = vol; k.lp.frequency.value = fc; if (k.pan) k.pan.pan.value = rechts * .9; k.send.gain.value = hall; return; }
  const t = ac.currentTime; k.g.gain.setTargetAtTime(vol, t, .1); k.lp.frequency.setTargetAtTime(fc, t, .1); if (k.pan) k.pan.pan.setTargetAtTime(rechts * .9, t, .1); k.send.gain.setTargetAtTime(hall, t, .2); }
function klWeg(k) { for (const n of [k.inp, k.lp, k.g, k.pan, k.send]) if (n) try { n.disconnect(); } catch (e) { /* schon getrennt */ } }
function klTon(z, t, fz, d, v, typ, vib) {           // Ton mit Tonhöhenverlauf fz (Zahl oder Liste gleichmässig verteilter Stützwerte), Hüllkurve, optional Vibrato [Hz, Tiefe]
  const o = ac.createOscillator(), g = ac.createGain(), a = Math.min(.012, d * .3), r = Math.min(.035, d * .35), F = Array.isArray(fz) ? fz : [fz];
  o.type = typ || 'sine'; o.frequency.setValueAtTime(F[0], t); for (let i = 1; i < F.length; i++) o.frequency.exponentialRampToValueAtTime(F[i], t + d * i / (F.length - 1));
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + d - r); g.gain.linearRampToValueAtTime(0, t + d);
  o.connect(g); g.connect(z); o.start(t); o.stop(t + d + .02);
  if (vib) { const m = ac.createOscillator(), mg = ac.createGain(); m.frequency.value = vib[0]; mg.gain.value = vib[1]; m.connect(mg); mg.connect(o.frequency); m.start(t); m.stop(t + d + .02); } }
function klTriller(z, t, f0, f1, d, rate, v, fm, fmTyp) {   // schneller Triller: Amplitude im Takt rate, optional gleichlaufende Tonhöhenbewegung (fm in Hz)
  const o = ac.createOscillator(), am = ac.createGain(), g = ac.createGain(), l1 = ac.createOscillator(), l1g = ac.createGain(), e = t + d + .02;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); l1.frequency.value = rate; l1g.gain.value = .5; am.gain.value = .5; l1.connect(l1g); l1g.connect(am.gain);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.03, d * .2)); g.gain.setValueAtTime(v, t + d * .8); g.gain.linearRampToValueAtTime(0, t + d);
  o.connect(am); am.connect(g); g.connect(z); o.start(t); l1.start(t); o.stop(e); l1.stop(e);
  if (fm) { const l2 = ac.createOscillator(), l2g = ac.createGain(); l2.type = fmTyp || 'sawtooth'; l2.frequency.value = rate; l2g.gain.value = fm; l2.connect(l2g); l2g.connect(o.frequency); l2.start(t); l2.stop(e); } }
function klRauschTon(z, t, d, f, q, v, f1, am) {     // gefiltertes Rauschen (kratzige Laute), optional mit Rauigkeit (am in Hz)
  if (!KL.buf.weiss) return; const s = ac.createBufferSource(), b = klFilter('bandpass', f, q), g = ac.createGain(); s.buffer = KL.buf.weiss; s.loop = true;
  if (f1) { b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f1, t + d); }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.015, d * .2)); g.gain.setValueAtTime(v, t + d * .7); g.gain.linearRampToValueAtTime(0, t + d);
  s.connect(b); b.connect(g);
  if (am) { const r = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); r.gain.value = .5; l.frequency.value = am; lg.gain.value = .5; l.connect(lg); lg.connect(r.gain); g.connect(r); r.connect(z); l.start(t); l.stop(t + d + .02); } else g.connect(z);
  s.start(t, Math.random() * 3); s.stop(t + d + .02); }
function klKrah(z, t, p) {                           // Krähenruf: rauer Sägezahn mit Rauschen durch zwei Formanten
  const d = .26 + Math.random() * .14, o = ac.createOscillator(), j = ac.createOscillator(), jg = ac.createGain(), b1 = klFilter('bandpass', 1250 * p, 1.5), b2 = klFilter('bandpass', 2500 * p, 2.2), g = ac.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(560 * p, t); o.frequency.linearRampToValueAtTime(455 * p, t + d); j.frequency.value = 33; jg.gain.value = 28; j.connect(jg); jg.connect(o.frequency);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.7, t + .03); g.gain.setValueAtTime(.6, t + d * .55); g.gain.linearRampToValueAtTime(0, t + d);
  o.connect(b1); o.connect(b2); b1.connect(g); b2.connect(g); g.connect(z); o.start(t); j.start(t); o.stop(t + d + .02); j.stop(t + d + .02); klRauschTon(z, t, d, 1400 * p, 1.2, .12); }
function klKlopf(z, t, v, p) {                       // Specht: Schnabelschlag aufs Holz
  const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(950 * p, t); o.frequency.exponentialRampToValueAtTime(620 * p, t + .03);
  g.gain.setValueAtTime(v * .6, t); g.gain.exponentialRampToValueAtTime(.001, t + .035); o.connect(g); g.connect(z); o.start(t); o.stop(t + .04); klRauschTon(z, t, .018, 1900, 1.3, v * .3); }

/* ---------- Vögel und Tiere: Lebensraum- und Tageszeitgewicht, Abstand, Höhe, Pausen, Gesang */
function klAmselMotiv(p) { const n = 3 + Math.random() * 5 | 0, m = []; let f = (1500 + Math.random() * 900) * p;
  for (let k = 0; k < n; k++) { const d = .06 + Math.random() * .17, f1 = f * (.8 + Math.random() * .45); m.push({ f: Math.random() < .35 ? [f, f1 * 1.15, f1] : [f, f1], d, g: .02 + Math.random() * .07, v: .35 + Math.random() * .4, vib: Math.random() < .3 ? [26 + Math.random() * 10, f * .02] : null }); f = clamp(f1 * (.85 + Math.random() * .35), 1100 * p, 3200 * p); }
  return m; }
const KL_ARTEN = {
  amsel: { w: (U, Z) => (.9 * U.siedlung * (.4 + .6 * U.baeume) + .6 * U.wald + .3 * U.wiese * U.baeume) * (.25 * Z.tag + 1.1 * Z.morgen + Z.abend) * (1 - .8 * U.alpin), d: [15, 90], h: [3, 12], ref: 14, pause: [2.5, 7],
    init(i) { i.mot = [0, 1, 2, 3].map(() => klAmselMotiv(i.p)); },
    lied(i, z, t) { let u = t; for (const n of i.mot[Math.random() * 4 | 0]) { klTon(z, u, n.f, n.d, n.v, 'sine', n.vib); u += n.d + n.g; }
      const tw = 2 + Math.random() * 6 | 0; for (let k = 0; k < tw; k++) { const f = (5200 + Math.random() * 2600) * i.p; klTon(z, u, [f, f * (Math.random() < .5 ? .7 : 1.25)], .02 + Math.random() * .025, .12); u += .035 + Math.random() * .03; } return u - t; } },
  kohlmeise: { w: (U, Z) => (.7 * U.siedlung + .6 * U.wald + .25 * U.baeume) * (.5 * Z.tag + .9 * Z.morgen + .2 * Z.abend) * (1 - U.alpin), d: [10, 70], h: [3, 10], ref: 10, pause: [2.5, 6],
    init(i) { i.hoch = (5600 + Math.random() * 1200) * i.p; i.tief = (3500 + Math.random() * 900) * i.p; i.drei = Math.random() < .3; },
    lied(i, z, t) { let u = t; const n = 3 + Math.random() * 5 | 0; for (let k = 0; k < n; k++) { klTon(z, u, [i.hoch, i.hoch * .93], .07, .45); u += .1; if (i.drei) { klTon(z, u, [i.hoch * .97, i.hoch * .9], .06, .4); u += .09; } klTon(z, u, [i.tief * 1.04, i.tief], .11, .5); u += .17; } return u - t; } },
  buchfink: { w: (U, Z) => (.9 * U.wald + .45 * U.siedlung * U.baeume + .2 * U.baeume) * (.6 * Z.tag + .9 * Z.morgen + .3 * Z.abend) * (1 - .5 * U.alpin), d: [20, 100], h: [4, 14], ref: 12, pause: [5, 10],
    init(i) { i.n1 = 5 + Math.random() * 3 | 0; i.n2 = 3 + Math.random() * 3 | 0; i.f = (5200 + Math.random() * 700) * i.p; },
    lied(i, z, t) { let u = t, f = i.f; for (let k = 0; k < i.n1; k++) { klTon(z, u, [f, f * .78], .045, .35); u += .075; f *= .97; } f *= .85;
      for (let k = 0; k < i.n2; k++) { klTon(z, u, [f * 1.05, f * .8], .07, .42); u += .11; f *= .95; } klTon(z, u, [2600 * i.p, 5400 * i.p, 3000 * i.p], .26, .45); return u + .28 - t; } },
  rotkehlchen: { w: (U, Z) => (.6 * U.wald + .4 * U.siedlung * U.baeume) * (.15 * Z.tag + .9 * Z.morgen + Z.abend + .15 * Z.nacht * U.siedlung), d: [10, 60], h: [1.5, 8], ref: 9, pause: [2.5, 6],
    lied(i, z, t) { let u = t, f = (3500 + Math.random() * 3000) * i.p; const n = 8 + Math.random() * 14 | 0;
      for (let k = 0; k < n; k++) { if (Math.random() < .18) { klTriller(z, u, f, f * (.8 + Math.random() * .4), .25, 22 + Math.random() * 20, .3, f * .15); u += .27; }
        else { const d = .03 + Math.random() * .12; klTon(z, u, [f, f * (.7 + Math.random() * .6)], d, .25 + Math.random() * .25); u += d + .015 + Math.random() * .05; }
        f = clamp(f * (.75 + Math.random() * .5), 2200 * i.p, 8200 * i.p); } return u - t; } },
  zaunkoenig: { w: (U, Z) => (.6 * U.wald + .2 * U.baeume) * (.4 * Z.tag + .8 * Z.morgen + .3 * Z.abend) * (1 - .6 * U.alpin), d: [10, 60], h: [.5, 4], ref: 11, pause: [6, 12],
    lied(i, z, t) { let u = t; const seg = 4 + Math.random() * 3 | 0; for (let k = 0; k < seg; k++) { const f = (4200 + Math.random() * 3500) * i.p;
      if (Math.random() < .55) { const d = .4 + Math.random() * .6; klTriller(z, u, f, f * (.85 + Math.random() * .3), d, 24 + Math.random() * 16, .5, f * .12); u += d + .03; }
      else { const n = 4 + Math.random() * 5 | 0; for (let q = 0; q < n; q++) { klTon(z, u, [f * 1.1, f * .85], .035, .45); u += .05; } } } return u - t; } },
  hausrotschwanz: { w: (U, Z) => (.6 * U.siedlung + .5 * U.alpin * (U.siedlung + .3)) * (.3 * Z.tag + 1.1 * Z.morgen + .4 * Z.abend), d: [15, 80], h: [6, 14], ref: 11, pause: [5, 9],
    lied(i, z, t) { let u = t; klTon(z, u, [3400 * i.p, 3000 * i.p], .18, .4); u += .24; const n = 4 + Math.random() * 4 | 0; for (let k = 0; k < n; k++) { klTon(z, u, [4200 * i.p, 3600 * i.p], .04, .32); u += .065; }
      u += .5 + Math.random() * .4; klRauschTon(z, u, .45, 5200 * i.p, 2.5, .4, 0, 55); u += .5; klTon(z, u, [3800 * i.p, 3300 * i.p], .1, .3); u += .15; klTon(z, u, [3600 * i.p, 3200 * i.p], .1, .28); return u + .12 - t; } },
  feldlerche: { w: (U, Z) => U.wiese * (1 - U.baeume) * (1 - U.siedlung) * (.9 * Z.tag + .8 * Z.morgen) * (1 - sstep(2100, 2400, U.alt)) * (.3 + .7 * sstep(700, 1100, U.alt)), d: [30, 140], h: [35, 70], ref: 16, pause: [0, .12], leben: [40, 100],
    lied(i, z, t) { let u = t; while (u - t < 2) { const r = Math.random(), f = (2200 + Math.random() * 2800) * i.p;
      if (r < .2) { const d = .15 + Math.random() * .3; klTriller(z, u, f, f * (.8 + Math.random() * .5), d, 25 + Math.random() * 25, .3, f * .18); u += d; }
      else if (r < .3) u += .05 + Math.random() * .08; else { const d = .035 + Math.random() * .09; klTon(z, u, [f, f * (.6 + Math.random() * .9)], d, .22 + Math.random() * .2); u += d + .008; } } return u - t; } },
  goldammer: { w: (U, Z) => .6 * U.wiese * (.3 + .7 * U.baeume) * (.7 * Z.tag + .6 * Z.morgen) * (1 - U.alpin), d: [20, 90], h: [2, 6], ref: 11, pause: [5, 10],
    init(i) { i.f = (5600 + Math.random() * 900) * i.p; i.n = 6 + Math.random() * 5 | 0; i.e = (3700 + Math.random() * 700) * i.p; i.zwei = Math.random() < .4; },
    lied(i, z, t) { let u = t; for (let k = 0; k < i.n; k++) { klTon(z, u, [i.f * 1.05, i.f * .92], .055, .35); u += .11; } u += .02;
      if (i.zwei) { klTon(z, u, [i.e * 1.08, i.e * 1.06], .25, .36); u += .28; } klTon(z, u, [i.e, i.e * .96], .42, .4); return u + .44 - t; } },
  spatz: { w: (U, Z) => 1.1 * U.siedlung * (.8 * Z.tag + .6 * Z.morgen + .3 * Z.abend), d: [8, 40], h: [3, 9], ref: 9, pause: [1, 5],
    lied(i, z, t) { let u = t; const n = 2 + Math.random() * 9 | 0; for (let k = 0; k < n; k++) { const f = (3000 + Math.random() * 1300) * i.p, d = .06 + Math.random() * .05; klTon(z, u, [f * .85, f * 1.08, f * .9], d, .3, 'triangle'); u += d + .08 + Math.random() * .3; } return u - t; } },
  mauersegler: { w: (U, Z) => (.7 * U.stadt + .45 * U.siedlung) * (.4 * Z.tag + .3 * Z.morgen + Z.abend * (1 - Z.nacht)) * (1 - U.alpin), d: [110, 140], h: [12, 40], ref: 11, pause: [.6, 2.2], flug: 15, leben: [9, 14],
    lied(i, z, t) { if (i.k.d > 95) return .3; let u = t; const n = 1 + Math.random() * 3 | 0; for (let k = 0; k < n; k++) { const f = 5600 + Math.random() * 1800, d = .3 + Math.random() * .45; klTriller(z, u, f, f * .9, d, 65 + Math.random() * 30, .35, f * .1, 'sine'); u += d * (.3 + Math.random() * .7); } return u - t; } },
  kraehe: { w: (U, Z) => (.35 * U.wiese + .25 * U.siedlung + .2 * U.wald) * (.7 * Z.tag + .5 * Z.morgen) * (1 - .7 * U.alpin), d: [40, 200], h: [6, 25], ref: 28, pause: [8, 25],
    lied(i, z, t) { let u = t; const n = 2 + Math.random() * 3 | 0; for (let k = 0; k < n; k++) { klKrah(z, u, i.p); u += .42 + Math.random() * .25; } return u - t; } },
  bussard: { w: (U, Z) => (.4 * U.wiese + .15 * U.wald) * Z.tag * (1 - .5 * U.alpin), d: [80, 260], h: [60, 120], ref: 40, pause: [18, 50], kreis: 6,
    lied(i, z, t) { let u = t; const n = 1 + Math.random() * 3 | 0; for (let k = 0; k < n; k++) { const d = .75 + Math.random() * .4; klTon(z, u, [2900 * i.p, 2700 * i.p, 1900 * i.p], d, .35, 'sine', [9, 40]); klRauschTon(z, u, d, 2400 * i.p, 3, .08, 1800 * i.p); u += d + 1.4 + Math.random() * 1.2; } return u - t; } },
  kuckuck: { w: (U, Z) => (.3 * U.wiese * (.3 + .7 * U.baeume) + .3 * U.wald) * (.5 * Z.tag + .8 * Z.morgen) * (1 - .7 * U.siedlung) * (1 - .6 * U.alpin), d: [90, 320], h: [6, 15], ref: 45, pause: [25, 70],
    lied(i, z, t) { let u = t; const n = 6 + Math.random() * 10 | 0, f = (700 + Math.random() * 80) * i.p;
      for (let k = 0; k < n; k++) { klTon(z, u, [f * 1.01, f], .17, .5); klTon(z, u, [f * 2.02, f * 2], .17, .05); u += .27; klTon(z, u, [f * .83, f * .8], .26, .45); klTon(z, u, [f * 1.66, f * 1.6], .26, .04); u += .6 + Math.random() * .15; } return u - t; } },
  specht: { w: (U, Z) => (.5 * U.wald + .15 * U.baeume) * (.6 * Z.tag + .6 * Z.morgen) * (1 - .5 * U.alpin), d: [30, 150], h: [6, 16], ref: 20, pause: [8, 22],
    lied(i, z, t) { let u = t; if (Math.random() < .75) { const n = 10 + Math.random() * 8 | 0; let dt = .06; for (let k = 0; k < n; k++) { klKlopf(z, u, .9 - k / n * .55, i.p); u += dt; dt *= .985; } }
      else { const n = 1 + Math.random() * 4 | 0; for (let k = 0; k < n; k++) { klTon(z, u, [2400 * i.p, 1800 * i.p], .03, .4, 'triangle'); u += .5 + Math.random() * .6; } } return u - t; } },
  taube: { w: (U, Z) => (.4 * U.wald + .4 * U.siedlung) * (.6 * Z.tag + .5 * Z.morgen) * (1 - U.alpin), d: [20, 120], h: [5, 18], ref: 16, pause: [10, 25],
    lied(i, z, t) { let u = t; const f = (430 + Math.random() * 60) * i.p, r = 3 + Math.random() * 3 | 0;
      for (let q = 0; q < r; q++) { for (const [d, m] of [[.28, 1], [.5, 1.08], [.25, .97], [.25, 1], [.42, .96]]) { klTon(z, u, [f * m * 1.02, f * m], d * .85, .45); klTon(z, u, [f * m * 2.04, f * m * 2], d * .85, .08); u += d; } u += .25; } return u - t; } },
  waldkauz: { w: (U, Z) => (.8 * U.wald + .4 * U.siedlung * U.baeume) * Z.nacht * (1 - .7 * U.alpin), d: [40, 160], h: [6, 15], ref: 30, pause: [8, 24],
    lied(i, z, t) { let u = t; if (Math.random() < .78) { const f = (640 + Math.random() * 60) * i.p; klTon(z, u, [f * 1.05, f], .85, .5); klTon(z, u, [f * 2.1, f * 2], .85, .04); u += .85 + 2.8 + Math.random() * 1.2;
      klTon(z, u, [f * .98, f * .95], .22, .35); u += .55; klTon(z, u, [f * .95, f * 1.02, f * .92], 1.3, .5, 'sine', [16, f * .06]); u += 1.35; }
      else { const f = (1350 + Math.random() * 200) * i.p; klTon(z, u, [f * .9, f * 1.2, f], .35, .45, 'triangle'); u += .4; } return u - t; } },
  alpendohle: { w: (U, Z) => U.alpin * Z.tag * 1.2, d: [30, 160], h: [15, 60], ref: 20, pause: [2, 8], kreis: 9,
    lied(i, z, t) { let u = t; const n = 1 + Math.random() * 3 | 0; for (let k = 0; k < n; k++) { const f = (3200 + Math.random() * 900) * i.p, d = .25 + Math.random() * .2; klTriller(z, u, f * .9, f * 1.15, d, 38 + Math.random() * 12, .4, f * .06, 'sine'); u += d + .15 + Math.random() * .3; } return u - t; } },
  murmeltier: { w: (U, Z) => U.alpin * U.wiese * Z.tag * sstep(1700, 1900, U.alt) * (1 - sstep(2700, 2900, U.alt)), d: [60, 250], h: [0, 1], ref: 35, pause: [20, 60],
    lied(i, z, t) { let u = t; const n = 1 + Math.random() * 4 | 0, f = (2700 + Math.random() * 400) * i.p; for (let k = 0; k < n; k++) { klTon(z, u, [f * 1.08, f], .16, .55); klTon(z, u, [f * 2.1, f * 2], .16, .05); u += .6 + Math.random() * .5; } return u - t; } } };

function klFeld(i, j) {                                   // Gebäudezahl im 400-m-Feld (i, j) in Weltkoordinaten, aus der zugehörigen Region
  const R = regions.get(RK(Math.floor(i * 400 / REG), Math.floor(j * 400 / REG))); if (!R || R.state !== 'ready' || !R.b3) return 0;
  if (!R.klB) { R.klB = new Map(); for (const C of R.b3.ch) R.klB.set(Math.floor(C.x / 400) + ',' + Math.floor(C.z / 400), C.n); }
  return R.klB.get(i + ',' + j) || 0; }
/* ---------- Umfeld des Spielers (2x pro Sekunde) */
function klUmfeld(x, z, y) {
  const U = { alt: H(x, z), wald: 0, baeume: 0, siedlung: 0, stadt: 0, wiese: 0, alpin: 0, see: 0, fluss: 0, bach: 0, wx: x, wz: z, auto: 1e4, ax: x, az: z, strasse: 1e4, flug: 0, region: false };
  U.flug = Math.max(0, y - U.alt);
  let nB = 0, dichte = 0;
  for (const R of regions.values()) { if (R.state !== 'ready' || x < R.x0 - 80 || x > R.x0 + REG + 80 || z < R.z0 - 80 || z > R.z0 + REG + 80) continue;
    if (x >= R.x0 && x < R.x0 + REG && z >= R.z0 && z < R.z0 + REG) U.region = true;
    if (R.tr) for (const C of R.tr.ch) { const cx = C.x0 + R.x0, cz = C.z0 + R.z0; if (x < cx - 60 || x > cx + 460 || z < cz - 60 || z > cz + 460) continue; const T = R.tr.U;
      for (let i = 0; i < C.n; i++) { const p = C.off + i * 3, dx = cx + T[p] / 4 - x, dz = cz + T[p + 1] / 4 - z; if (dx * dx + dz * dz < 3600) nB++; } }
    if (R.b3 && x >= R.x0 && x < R.x0 + REG && z >= R.z0 && z < R.z0 + REG) {           // Gebäude je 400-m-Feld, zwischen den Feldmitten weich verteilt (auch über die Regionsgrenze)
      const fx = x / 400 - .5, fz = z / 400 - .5, i0 = Math.floor(fx), j0 = Math.floor(fz), u = fx - i0, v = fz - j0, g = klFeld;
      dichte = g(i0, j0) * (1 - u) * (1 - v) + g(i0 + 1, j0) * u * (1 - v) + g(i0, j0 + 1) * (1 - u) * v + g(i0 + 1, j0 + 1) * u * v; } }
  U.nB = nB; U.dichte = Math.round(dichte);
  if (U.region) { U.wald = sstep(22, 110, nB); U.baeume = sstep(2, 22, nB); U.siedlung = sstep(12, 80, dichte); U.stadt = sstep(110, 260, dichte); }
  else { const w = sstep(450, 800, U.alt) * (1 - sstep(1750, 2150, U.alt)); U.wald = .3 * w; U.baeume = .45 * w; U.siedlung = placeAt(x, z) ? .35 : 0; }
  // Wasser: Stichproben auf Ringen; grosse Wasserfläche = See, schmale = Fluss oder Bach
  const RING = [12, 30, 60, 110, 180], anteil = []; let sx = 0, sz = 0, n = 0; U.wd = 1e4;
  for (const r of RING) { let k = 0; for (let a = 0; a < 12; a++) { const qx = x + Math.cos(a * .5236) * r, qz = z + Math.sin(a * .5236) * r; if (waterLevel(qx, qz) > -1e8) { k++; sx += qx; sz += qz; n++; if (r < U.wd) U.wd = r; } } anteil.push(k / 12); }
  if (waterLevel(x, z) > -1e8) U.wd = 0;
  if (n) { U.wx = sx / n; U.wz = sz / n; const gross = anteil[4] > .3 || anteil[3] > .45; if (gross) U.see = 1 - sstep(10, 170, U.wd); else U.fluss = (1 - sstep(8, 120, U.wd)) * (.5 + .5 * Math.min(1, (anteil[2] + anteil[3]) * 2)); U.bach = !gross && anteil[2] + anteil[3] < .3 ? 1 : 0; }
  const a = nearRoad(x, z, 0, 900); if (a) { U.auto = a.d; U.ax = a.x; U.az = a.z; }
  const s = nearRoad(x, z, 2, 160, false, 1); if (s) U.strasse = s.d;
  U.alpin = sstep(1450, 1950, U.alt);
  U.wiese = (1 - U.wald) * (1 - .85 * U.siedlung) * (1 - .8 * U.see) * (1 - sstep(2600, 3000, U.alt));
  return U; }
function klZeit(h) { const el = Math.sin((h - 6) / 12 * Math.PI), g = (m, s) => Math.exp(-((h - m) ** 2) / (2 * s * s));
  return { h, tag: sstep(-.05, .22, el), morgen: g(6.3, 1.1), abend: g(18.2, .9), nacht: 1 - sstep(-.28, -.02, el) }; }

/* ---------- Klangbetten (laufende Schleifen, nur Lautstärke und Filter werden nachgeführt) */
function klBetten() {
  const B = KL.buf, mk = (buf, rate, ...f) => { const s = klSchleife(buf, rate), g = ac.createGain(); g.gain.value = 0; let n = s; for (const x of f) { n.connect(x); n = x; } n.connect(g); return { s, g, f }; },
    raus = (o, pan) => { if (pan && ac.createStereoPanner) { o.pan = ac.createStereoPanner(); o.g.connect(o.pan); o.pan.connect(KL.amb); } else o.g.connect(KL.amb); return o; };
  KL.b = {
    wind: raus(mk(B.braun, 1, klFilter('lowpass', 400, .6))), pfeif: raus(mk(B.rosa, .9, klFilter('bandpass', 1500, 7))),
    laub: raus(mk(B.weiss, 1, klFilter('highpass', 1700, .5), klFilter('lowpass', 7500, .5))),
    see: raus(mk(B.braun, .8, klFilter('lowpass', 420, .7)), 1), spritz: raus(mk(B.brunnen, .55, klFilter('lowpass', 2400, .6)), 1),        // Wellen: Dünung und kleine Schwappgeräusche
    fluss: raus(mk(B.rosa, 1, klFilter('highpass', 140, .5), klFilter('bandpass', 700, .5)), 1), bach: raus(mk(B.brunnen, .72, klFilter('lowpass', 3800, .6)), 1),   // Bach: Gurgeln und Blubbern
    verkehr: raus(mk(B.braun, .75, klFilter('lowpass', 500, .5)), 1), stadt: raus(mk(B.rosa, .8, klFilter('bandpass', 520, .5))),
    brunnen: raus(mk(B.brunnen, 1), 1), grillen: raus(mk(B.grillen, 1)), heu: raus(mk(B.heu, 1)), frosch: raus(mk(B.frosch, 1), 1) };
  if (KL.hall) for (const k of ['brunnen', 'frosch', 'stadt']) { const s = ac.createGain(); s.gain.value = .25; KL.b[k].g.connect(s); s.connect(KL.hall); }
}
function klPan(o, x, z) { if (!o.pan) return; const dx = x - KL.lx, dz = z - KL.lz, e = Math.max(1, Math.hypot(dx, dz)); o.pan.pan.setTargetAtTime(clamp((dx * KL.rx + dz * KL.rz) / e, -1, 1) * Math.min(1, e / 6) * .8, ac.currentTime, .25); }
function klBettenSetzen(U, Z, dt, fz) {
  const t = ac.currentTime, b = KL.b, set = (o, v, tc) => o.g.gain.setTargetAtTime(v, t, tc || .4), h = Z.h, boden = 1 - sstep(25, 140, U.flug);
  KL.gustT -= dt; if (KL.gustT <= 0) { KL.gustT = 1.5 + Math.random() * 5; KL.gustZ = Math.pow(Math.random(), .7); } KL.gust += (KL.gustZ - KL.gust) * Math.min(1, dt * .8);
  const ruhe = 1 - .45 * Z.nacht * (1 - U.alpin);           // nachts ist es im Mittelland meist windstill, in den Alpen weht der Bergwind weiter
  const g = KL.gust, offen = .25 + .6 * U.wiese + .8 * U.alpin, wb = (.05 + .1 * offen + .18 * U.alpin + .12 * sstep(700, 1600, U.alt) + .15 * sstep(20, 200, U.flug)) * (1 - .55 * U.stadt) * ruhe;
  set(b.wind, wb * (.3 + .7 * g)); b.wind.f[0].frequency.setTargetAtTime(220 + 650 * g * (.6 + .4 * U.alpin), t, .4);
  set(b.pfeif, .05 * U.alpin * g * g);
  set(b.laub, (U.wald * .5 + U.baeume * .18) * (.15 + .85 * g) * (.7 + .3 * Math.random()) * .3 * ruhe * ruhe * boden, .12);
  const w = .5 + .3 * Math.sin(t * 2 * Math.PI / 5.3) + .2 * Math.sin(t * 2 * Math.PI / 8.9 + 1);
  set(b.see, U.see * (.06 + .12 * w) * boden, .5); set(b.spritz, U.see * (.025 + .15 * Math.max(0, w - .45)) * boden, .25); klPan(b.see, U.wx, U.wz); klPan(b.spritz, U.wx, U.wz);
  set(b.fluss, U.fluss * (U.bach ? .07 : .2) * boden); set(b.bach, U.fluss * U.bach * .14 * (.8 + .2 * Math.random()) * boden, .2); klPan(b.fluss, U.wx, U.wz); klPan(b.bach, U.wx, U.wz);
  const av = .32 * Math.pow(clamp(60 / (U.auto + 20), 0, 1), .9) * (.55 + .45 * Z.tag), sv = .05 * clamp(25 / (U.strasse + 10), 0, 1) * (.3 + .7 * Z.tag);
  set(b.verkehr, Math.max(av, sv)); b.verkehr.f[0].frequency.setTargetAtTime(170 + 1600 * clamp(80 / (U.auto + 40), 0, 1), t, .5); if (av > sv) klPan(b.verkehr, U.ax, U.az); else if (b.verkehr.pan) b.verkehr.pan.pan.setTargetAtTime(0, t, .5);
  set(b.stadt, U.stadt * (.3 + .7 * Z.tag) * .1);
  const br = brunnenNear(KL.lx, KL.lz, 55);
  if (br) { const gr = br.o.gross, d = Math.max(1, br.d); set(b.brunnen, Math.pow(Math.min(1, (gr ? 3.2 : 2) / d), 1.05) * (gr ? .55 : .32), .25); b.brunnen.s.playbackRate.setTargetAtTime(gr ? 1 : 1.3, t, .3); klPan(b.brunnen, br.o.x, br.o.z); }
  else set(b.brunnen, 0, .3);
  const wn = clamp(U.wiese + .35 * U.siedlung * U.baeume, 0, 1) * (1 - sstep(1900, 2300, U.alt)) * (1 - .9 * U.stadt) * boden;
  const heuZ = sstep(9, 11.5, h) * (1 - sstep(17.5, 19.5, h)), grZ = h >= 12 ? sstep(17.5, 19.5, h) : 1 - sstep(2.5, 5, h), frZ = h >= 12 ? sstep(19, 21, h) : 1 - sstep(1, 3.5, h);
  set(b.heu, wn * heuZ * .15 * (1 - .5 * sstep(1300, 2000, U.alt)), .8); set(b.grillen, wn * grZ * .17 * (1 - sstep(1100, 1500, U.alt)), .8);
  set(b.frosch, Math.max(U.see * .7, U.fluss * .5) * frZ * .16 * (1 - sstep(900, 1200, U.alt)) * boden, .8); klPan(b.frosch, U.wx, U.wz);
}

/* ---------- Vögel: ortsfeste Sänger erscheinen, singen und verschwinden je nach Lebensraum und Tageszeit */
function klSaenger(U, Z, dt) {
  const t = ac.currentTime, boden = 1 - sstep(25, 140, U.flug), gw = {}, zahl = {}; let summe = 0;
  for (const n in KL_ARTEN) { gw[n] = Math.max(0, KL_ARTEN[n].w(U, Z)) * boden; summe += gw[n]; zahl[n] = 0; }
  for (const i of KL.sing) zahl[i.art]++;
  const soll = Math.min(12, Math.round(summe * 3));
  for (let j = KL.sing.length - 1; j >= 0; j--) { const i = KL.sing[j], A = KL_ARTEN[i.art];
    if (A.flug) { i.x += i.vx * dt; i.z += i.vz * dt; i.k.x = i.x; i.k.z = i.z; }
    else if (A.kreis) { i.phi += dt * A.kreis / i.rad; i.k.x = i.ax + Math.cos(i.phi) * i.rad; i.k.z = i.az + Math.sin(i.phi) * i.rad; }
    klPos(i.k);
    if (Math.hypot(i.k.x - KL.lx, i.k.z - KL.lz) > 300 || t > i.ende || gw[i.art] < .015) { i.stop = true; if (t > i.frei) { klWeg(i.k); KL.sing.splice(j, 1); continue; } }
    if (!i.stop && t >= i.next - .1) { const s = Math.max(t + .05, i.next), dur = A.lied(i, i.k.inp, s); i.frei = s + dur + .3; i.next = i.frei + klRnd(A.pause[0], A.pause[1]) / clamp(gw[i.art] * 1.6, .3, 1); } }
  if (KL.sing.length < soll && Math.random() < dt * 1.2) {
    let r = 0; const W = {}; for (const n in gw) { W[n] = gw[n] / (1 + 1.6 * zahl[n]); r += W[n]; } r *= Math.random(); let art = null; for (const n in W) { r -= W[n]; if (r <= 0) { art = n; break; } }
    if (art) { const A = KL_ARTEN[art], wink = Math.random() * TAU, d = A.d[0] * Math.pow(A.d[1] / A.d[0], Math.random()), i = { art, p: klRnd(.93, 1.07), x: KL.lx + Math.cos(wink) * d, z: KL.lz + Math.sin(wink) * d, frei: 0, stop: false };
      i.ende = t + (A.leben ? klRnd(A.leben[0], A.leben[1]) : klRnd(45, 160)); i.next = t + (A.flug ? .5 : klRnd(.3, Math.max(1, A.pause[1] * .6)));
      if (A.flug) { const ziel = wink + Math.PI + klRnd(-.5, .5); i.vx = Math.cos(ziel) * A.flug; i.vz = Math.sin(ziel) * A.flug; }
      if (A.kreis) { i.ax = i.x; i.az = i.z; i.rad = klRnd(25, 60); i.phi = Math.random() * TAU; }
      if (A.init) A.init(i); i.k = klKette(i.x, i.z, klRnd(A.h[0], A.h[1]), A.ref); KL.sing.push(i); } }
}

/* ---------- Kuhherden auf Weiden: Glocken (gegossen) und Treicheln (Blech); grasen = vereinzelt, gehen = im Schritt */
function klHerden(U, Z, dt) {                           // Kuhglocken der sichtbaren Herden (src/kuehe.js): grasende Kühe läuten oft, stehende selten, gehende im Schritt
  const t = ac.currentTime;
  if (KL.buf.kuhG && KL.buf.kuhT) for (const h of KH.H) if (h.mx !== undefined && Math.hypot(h.mx - KL.lx, h.mz - KL.lz) < 650 && !KL.herden.some(q => q.h === h))
    KL.herden.push({ h, k: klKette(h.mx, h.mz, 1, 22), kuehe: h.K.map(kuh => { const tr = Math.random() < .3; const sf = h.art === 'schaf' ? 1.9 : 1; return { kuh, tr, f: (tr ? klRnd(.72, 1.35) : klRnd(.75, 1.4)) * sf, v: klRnd(.5, 1) / sf, next: t + klRnd(.2, 4), schritt: klRnd(.55, .75) / sf }; }) });   // Schafe: kleinere, hellere Glocken
  for (let j = KL.herden.length - 1; j >= 0; j--) { const H0 = KL.herden[j];
    if (!KH.H.includes(H0.h) || Math.hypot(H0.h.mx - KL.lx, H0.h.mz - KL.lz) > 650) { klWeg(H0.k); KL.herden.splice(j, 1); continue; }
    H0.k.x = H0.h.mx; H0.k.z = H0.h.mz; klPos(H0.k);
    for (const c of H0.kuehe) { if (t < c.next - .1) continue; const s = Math.max(t + .05, c.next), buf = c.tr ? KL.buf.kuhT : KL.buf.kuhG, schlag = (u, v) => { const q = ac.createBufferSource(), g = ac.createGain(); q.buffer = buf; q.playbackRate.value = c.f * klRnd(.985, 1.015); g.gain.value = v * c.v; q.connect(g); g.connect(H0.k.inp); q.start(u); };
      if (c.kuh.zust === 'geh') { schlag(s, klRnd(.6, 1)); if (Math.random() < .5) schlag(s + klRnd(.12, .2), klRnd(.3, .6)); c.next = s + c.schritt * klRnd(.92, 1.08); }
      else { const g = c.kuh.gras; schlag(s, klRnd(g ? .3 : .2, g ? .9 : .6)); if (Math.random() < .3) schlag(s + klRnd(.15, .35), klRnd(.2, .5)); c.next = s + klRnd(g ? 1 : 3, g ? 5 : 10) * (H0.h.art === 'schaf' ? .7 : 1); } } }
}

/* ---------- Kirchenglocken: Stundenschlag zur vollen Spielstunde; Morgen-, Mittags- und Abendläuten mit dem ganzen Geläut */
function klKirchen() {
  if (!KL.lmK && LMGRID.size) { const seen = new Set(); KL.lmK = [];          // Kirchen unter den Wahrzeichen (Name und Grundriss)
    for (const A of LMGRID.values()) for (const l of A) { if (seen.has(l)) continue; seen.add(l); const n = l.name || ''; if (!KL_KIRCHE.test(n) || KL_FREI.test(n)) continue;
      KL.lmK.push({ x: (l.x0 + l.x1) / 2, z: (l.z0 + l.z1) / 2, g: Math.max(l.x1 - l.x0, l.z1 - l.z0), n, bau: /kapelle|chäppeli|chapelle|cappella|oratorio/i.test(n) ? 'chapel' : /münster|kathedrale|\bdom\b|cathédrale|cattedrale|basilika|stiftskirche|collégiale/i.test(n) ? 'cathedral' : 'church' }); } }
  const x = KL.lx, z = KL.lz, L = [], dazu = c => { if (Math.hypot(c.x - x, c.z - z) > 2600) return; if (L.some(q => Math.hypot(q.x - c.x, q.z - c.z) < 50)) return; L.push(c); };
  for (const c of KL.lmK || []) dazu(c);
  for (const R of regions.values()) if (R.state === 'ready' && R.objK) for (const c of R.objK) { const n = c.n || ''; if (KL_FREI.test(n) || c.bau === 'pow' && n && !KL_KIRCHE.test(n)) continue; dazu(c); }
  for (const c of L) if (!c.gl) { const hsh = Math.abs(Math.sin(c.x * 12.9898 + c.z * 78.233) * 43758.5453) % 1, g = c.g || 25, kap = c.bau === 'chapel' || g < 16, gross = c.bau === 'cathedral' || g > 60;
    const f0 = c.ton || (kap ? 560 : gross ? 205 : clamp(560 - g * 6.5, 250, 480)) * (.97 + hsh * .06), n = c.nGl || (kap ? 1 + (hsh > .6) : gross ? 5 : 3 + (hsh > .4)), R0 = [1, 1.189, 1.335, 1.498, 1.782, 2];
    c.gl = R0.slice(0, n).map(r => f0 * r); c.versatz = hsh * 6; c.spiel = 0; }
  L.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)); KL.kirchen = L; }
function klStunde(h) {
  if (ac.state !== 'running') return; if (KL.laeuten.length > 1500) KL.laeuten.length = 0;
  const t = ac.currentTime, zahl = h % 12 || 12, laeut = h === 6 || h === 11 || h === 19;
  for (const c of KL.kirchen.slice(0, 3)) { if (Math.hypot(c.x - KL.lx, c.z - KL.lz) > 2200) continue; const s = t + .5 + c.versatz, f = c.gl[Math.min(1, c.gl.length - 1)];
    for (let k = 0; k < zahl; k++) KL.laeuten.push({ c, f, t: s + k * 1.9, v: .95 });
    if (laeut) { const start = s + zahl * 1.9 + 3, dauer = c.gl.length > 1 ? klRnd(28, 40) : klRnd(14, 20);
      c.gl.slice().reverse().forEach((f, k) => { const iv = clamp(1.55 * 300 / f, .75, 1.75), a = start + k * klRnd(1.8, 3), e = start + dauer - k * klRnd(1, 2); let u = a, n = 0;
        while (u < e) { const rest = e - u; KL.laeuten.push({ c, f, t: u, v: Math.min(1, .35 + n * .25) * Math.min(1, .3 + rest / 4) }); u += iv * (n % 2 ? 1.04 : .96) + klRnd(-.02, .02); n++; } }); } } }
function klLaeuten() {
  if (!KL.buf.glocke) return; const t = ac.currentTime;
  for (let j = KL.laeuten.length - 1; j >= 0; j--) { const s = KL.laeuten[j]; if (s.t > t + .6) continue; KL.laeuten.splice(j, 1); if (s.t < t - .3) continue; const c = s.c;
    if (!c.k) { c.k = klKette(c.x, c.z, 25, 45); KL.klingend.add(c); } c.bis = Math.max(c.bis || 0, s.t + 9);
    const q = ac.createBufferSource(), g = ac.createGain(); q.buffer = KL.buf.glocke; q.playbackRate.value = s.f / 300; g.gain.value = s.v * .9; q.connect(g); g.connect(c.k.inp); q.start(Math.max(t, s.t)); }
  for (const c of KL.klingend) { if (t > c.bis) { klWeg(c.k); c.k = null; KL.klingend.delete(c); } else klPos(c.k); } }

/* ---------- Vorbeifahrende Autos (Spielverkehr): Reifenrauschen und Motor, mit Dopplereffekt */
function klAutos(dt) {
  const t = ac.currentTime, nah = [];
  for (const c of traffic) if (c.live && c.kind !== 'velo') { const d = Math.hypot(c.x - KL.lx, c.z - KL.lz); if (d < 85) nah.push([d, c]); }   // Velos ohne Motor
  nah.sort((a, b) => a[0] - b[0]); const halten = new Set(nah.slice(0, 4).map(q => q[1]));
  for (const [c, A] of KL.autos) if (!halten.has(c)) { A.k.g.gain.setTargetAtTime(0, t, .15); A.s.stop(t + .6); A.o.stop(t + .6); setTimeout(() => klWeg(A.k), 900); KL.autos.delete(c); }
  for (const c of halten) { let A = KL.autos.get(c);
    if (!A) { const k = klKette(c.x, c.z, .5, 9), s = klSchleife(KL.buf.rosa, 1), bp = klFilter('bandpass', 900, .7), o = ac.createOscillator(), lp = klFilter('lowpass', 260, .8), og = ac.createGain(), sg = ac.createGain();
      o.type = 'sawtooth'; o.frequency.value = 55; og.gain.value = .05; sg.gain.value = .55; s.connect(bp); bp.connect(sg); sg.connect(k.inp); o.connect(lp); lp.connect(og); og.connect(k.inp); o.start();
      A = { k, s, o, og, bp, sg, lx: c.x, lz: c.z }; KL.autos.set(c, A); }
    const vx = (c.x - A.lx) / Math.max(dt, .016), vz = (c.z - A.lz) / Math.max(dt, .016); A.lx = c.x; A.lz = c.z;
    const dx = KL.lx - c.x, dz = KL.lz - c.z, d = Math.max(1, Math.hypot(dx, dz)), vr = clamp((vx * dx + vz * dz) / d, -40, 40), dop = 343 / (343 - vr), sp = clamp(Math.hypot(vx, vz), 0, 40);
    A.k.x = c.x; A.k.z = c.z; klPos(A.k); A.sg.gain.setTargetAtTime(.15 + .55 * clamp(sp / 14, 0, 1.2), t, .1); A.bp.frequency.setTargetAtTime((500 + 45 * sp) * dop, t, .1); const di = c.kind === 'truck' || c.kind === 'bus' ? 1 : c.kind === 'tractor' ? 2 : c.kind === 'moto' ? 3 : 0;   // Diesel: Lastwagen und Bus tief, Traktor tief und laut (genähert)
    A.o.frequency.setTargetAtTime((di === 1 ? 24 + sp * 1.5 : di === 2 ? 28 + sp * 4 : di === 3 ? 60 + sp * 4.5 : 38 + sp * 2.2) * dop, t, .1); A.og.gain.setTargetAtTime(di === 1 ? .11 : di === 2 ? .14 : di === 3 ? .1 : .05, t, .2); }   // Motorrad: hoch und rau
}

/* ---------- Züge (zuege.js): Linienquelle am nächsten Punkt des Zuges. Rollgeräusch (tief, mit dem Tempo lauter und heller), Schienenrauschen,
   Fahrmotor als steigender Umrichterton, Bremsquietschen beim Anhalten; Signalhorn (zwei Töne), wenn die Figur am Gleis vor dem Zug steht.
   Bahnübergänge: Glockenschlag zweimal je Sekunde, solange das Blinklicht an ist. Alles genähert. */
function klFall() {                                    // Rauschen des nächsten Wasserfalls (src/wasserfall.js) bis 400 m: Band- und Tiefpassrauschen, lauter mit Fallhöhe und Breite (genähert)
  const t = ac.currentTime; let best = null, bd = 400; for (const o of WF.A.values()) { const d = Math.hypot(o.ux - KL.lx, o.uz - KL.lz); if (d < bd) { bd = d; best = o; } }
  let A = KL.fall; if (!best) { if (A) { A.g.gain.setTargetAtTime(0, t, .5); if (!A.aus) A.aus = t + 2; else if (t > A.aus) { A.a.stop(); A.b.stop(); klWeg(A.k); KL.fall = null; } } return; }
  const st = clamp(Math.sqrt(best.fall * Math.min(best.w, 30)) / 12, .15, 1.5);
  if (!A) { const k = klKette(best.ux, best.uz, 2, 30), a = klSchleife(KL.buf.rosa, 1), ab = klFilter('bandpass', 700, .5), b = klSchleife(KL.buf.braun, 1), bl = klFilter('lowpass', 300, .7), g = ac.createGain();
    g.gain.value = 0; a.connect(ab); ab.connect(g); b.connect(bl); bl.connect(g); g.connect(k.inp); A = KL.fall = { k, a, b, g, aus: 0 }; }
  A.aus = 0; A.k.x = best.ux; A.k.z = best.uz; A.k.ref = 20 + 30 * st; klPos(A.k); A.g.gain.setTargetAtTime(.5 * st, t, .5); }
function klPosthorn() {                               // Dreiklanghorn der Postautos auf Bergstrassen (über 900 m, bis 600 m von der Figur): cis – e – a, alle 35 bis 90 s je Bus (genähert)
  const t = ac.currentTime;
  for (const c of traffic) { if (!c.live || c.kind !== 'bus' || (c.lv > 0 && c.lv !== 0xf4c400)) continue; const d = Math.hypot(c.x - KL.lx, c.z - KL.lz); if (d > 600) continue;
    if (c.horn === undefined) c.horn = t + 5 + Math.random() * 30; if (t < c.horn) continue; c.horn = t + 35 + Math.random() * 55; if (H(c.x, c.z) < 900) continue;
    const k = klKette(c.x, c.z, 1.5, 70); let u = t + .05;
    for (const [f, dd] of [[554.4, .38], [659.3, .38], [440, .75]]) { klTon(k.inp, u, f, dd, .16, 'sawtooth'); klTon(k.inp, u, f * 2, dd, .05, 'square'); klTon(k.inp, u, f / 2, dd, .08, 'triangle'); u += dd + .04; }
    setTimeout(() => klWeg(k), (u - t + 1.5) * 1000); } }
function klSport() {                                   // Ballkontakte (src/tennis.js, src/fussball.js) bis 90 m: Tennis hell «plopp», Fussball dumpfer Stoss; Seilbahnstützen: Rollen klacken, wenn ein Fahrzeug vorbeifährt (genähert)
  const t = ac.currentTime;
  for (const e of TNS.klang.splice(0)) { if (Math.hypot(e[0] - KL.lx, e[1] - KL.lz) > 90) continue; const k = klKette(e[0], e[1], 1, 25); klRauschTon(k.inp, t + .02, .05, 1500, 3, e[2] ? .7 : .5); klTon(k.inp, t + .02, [700, 420], .06, .25, 'triangle'); setTimeout(() => klWeg(k), 600); }
  for (const e of FB.klang.splice(0)) { if (Math.hypot(e[0] - KL.lx, e[1] - KL.lz) > 90) continue; const k = klKette(e[0], e[1], .2, e[2] ? 30 : 20); klRauschTon(k.inp, t + .02, .08, 380, 1.5, e[2] ? .9 : .55); klTon(k.inp, t + .02, [150, 80], .1, e[2] ? .5 : .3, 'sine'); setTimeout(() => klWeg(k), 700); }
  if (!SB.L.length) return; if (KL.seilT === undefined) KL.seilT = 0; if (t < KL.seilT) return;                                                                // nächste Stütze einer Umlaufbahn bis 120 m
  let best = null, bd = 120; for (const L of SB.L) { if (L.art === 32 || !L._sb) continue; for (let i = 1; i < L.n - 1; i++) { const d = Math.hypot(L.P[i * 2] - KL.lx, L.P[i * 2 + 1] - KL.lz); if (d < bd) { bd = d; best = [L, i]; } } }
  if (!best) { KL.seilT = t + 2; return; } const [L, i] = best, B = L._sb, lauf = state.time >= 8.5 && state.time <= 17; if (!lauf) { KL.seilT = t + 3; return; }
  KL.seilT = t + B.ab / B.v / 2;                                                                                                                                 // zwei Seile: halber Abstand
  const x = L.P[i * 2], z = L.P[i * 2 + 1], k = klKette(x, z, leitHoehe(L, i), 35); let u = t + .03; for (let r = 0; r < 4; r++) { klRauschTon(k.inp, u, .035, 900 + r * 60, 2.5, .45); klTon(k.inp, u, 160, .04, .12, 'square'); u += .11 + Math.random() * .03; }
  setTimeout(() => klWeg(k), (u - t + .6) * 1000); }
function klHeli() {                                    // Rotorschlag des Helikopters (src/helikopter.js) bis 3 km: tiefes Rauschen, im Takt der Blätter gepulst (genähert 18 Hz)
  const t = ac.currentTime, h = HK.H, yb = H(KL.lx, KL.lz); let A = KL.heli; const d = h ? Math.hypot(h.x - KL.lx, h.z - KL.lz, h.y - yb) : 1e9;
  if (d > 3000) { if (A) { A.g.gain.setTargetAtTime(0, t, .8); if (!A.aus) A.aus = t + 3; else if (t > A.aus) { A.n.stop(); A.l.stop(); klWeg(A.k); KL.heli = null; } } return; }
  if (!A) { const k = klKette(h.x, h.z, 0, 150), n = klSchleife(KL.buf.braun, 1), lp = klFilter('lowpass', 520, .9), m = ac.createGain(), l = ac.createOscillator(), ld = ac.createGain(), g = ac.createGain();
    l.type = 'triangle'; l.frequency.value = 18; ld.gain.value = .45; m.gain.value = .55; g.gain.value = 0; n.connect(lp); lp.connect(m); l.connect(ld); ld.connect(m.gain); m.connect(g); g.connect(k.inp); l.start(); A = KL.heli = { k, n, l, g, aus: 0 }; }
  A.aus = 0; A.k.x = h.x; A.k.z = h.z; A.k.h = h.y - yb; klPos(A.k); A.g.gain.setTargetAtTime(h.phase === 'boden' ? .45 : .7, t, .5); }
function klJet() {                                     // Triebwerke des nächsten Flugzeugs im An- oder Abflug (src/flugzeuge.js) bis 6 km: tiefes Grollen und Rauschen, beim Start lauter (genähert)
  const t = ac.currentTime, yb = H(KL.lx, KL.lz); let best = null, bd = 6000; for (const p of FG.L) if (p.art) { const d = Math.hypot(p.x - KL.lx, p.z - KL.lz, p.y - yb); if (d < bd) { bd = d; best = p; } }
  let A = KL.jet; if (!best) { if (A) { A.g.gain.setTargetAtTime(0, t, .8); if (!A.aus) A.aus = t + 3; else if (t > A.aus) { A.a.stop(); A.b.stop(); klWeg(A.k); KL.jet = null; } } return; }
  if (!A) { const k = klKette(best.x, best.z, 0, 300), a = klSchleife(KL.buf.braun, 1), al = klFilter('lowpass', 380, .8), b = klSchleife(KL.buf.rosa, 1), bb = klFilter('bandpass', 1100, .7), g = ac.createGain();
    g.gain.value = 0; a.connect(al); al.connect(g); b.connect(bb); bb.connect(g); g.connect(k.inp); A = KL.jet = { k, a, b, g, bb, aus: 0 }; }
  const st = best.art === 2 && best.y - best.platz.ele < 1500 ? 1 : .55;                                                                                             // Startschub
  A.aus = 0; A.k.x = best.x; A.k.z = best.z; A.k.h = best.y - yb; klPos(A.k); A.bb.frequency.setTargetAtTime(best.art === 2 ? 1300 : 950, t, .5); A.g.gain.setTargetAtTime(.6 * st, t, .6); }
function klVoegel() {                                  // Rufe der sichtbaren Vogelgruppen (src/voegel.js) bis 350 m: Krähen krächzen, Möwen rufen «kjau», Milane pfeifen (genähert)
  const t = ac.currentTime;
  for (const e of MT.pfiff.splice(0)) { if (Math.hypot(e[0] - KL.lx, e[1] - KL.lz) > 300) continue; const k = klKette(e[0], e[1], .5, 35), f = (2700 + Math.random() * 400); let u = t + .05;   // Murmeltier pfeift beim Flüchten (src/kuehe.js)
    for (let i = 0; i < 2 + Math.random() * 3; i++) { klTon(k.inp, u, [f * 1.08, f], .16, .55); klTon(k.inp, u, [f * 2.1, f * 2], .16, .05); u += .45 + Math.random() * .3; } setTimeout(() => klWeg(k), (u - t + 1) * 1000); }
  for (const e of WD.ruf.splice(0)) { if (Math.hypot(e[0] - KL.lx, e[1] - KL.lz) > 300) continue; const k = klKette(e[0], e[1], .7, 40); let u = t + .1;   // Reh schreckt (src/wild.js): rauer, tiefer Bellruf, 2 bis 4 Mal
    for (let i = 0; i < 2 + Math.random() * 3 | 0; i++) { klRauschTon(k.inp, u, .28, 900, 2.2, .5, 600, 70); klTon(k.inp, u, [420, 300], .26, .18, 'sawtooth'); u += .9 + Math.random() * .8; } setTimeout(() => klWeg(k), (u - t + 1) * 1000); }
  for (const g of VG.G) { if (Math.hypot(g.x - KL.lx, g.z - KL.lz) > 350) continue; if (g.kn === undefined) g.kn = t + Math.random() * 4; if (t < g.kn) continue;
    const b = g.B[Math.random() * g.B.length | 0], k = klKette(b.x, b.z, g.hg, g.art === 'milan' ? 45 : 30), p = .92 + Math.random() * .16; let u = t + .05;
    if (g.art === 'dohle') { const n = 1 + Math.random() * 3 | 0; for (let i = 0; i < n; i++) { const f = (3200 + Math.random() * 900) * p, d = .25 + Math.random() * .2; klTriller(k.inp, u, f * .9, f * 1.15, d, 38 + Math.random() * 12, .4, f * .06, 'sine'); u += d + .15 + Math.random() * .3; } g.kn = u + 1.5 + Math.random() * 5; }   // Alpendohle: hoher Triller
    else if (g.art === 'kraehe') { const n = 2 + Math.random() * 3 | 0; for (let i = 0; i < n; i++) { klKrah(k.inp, u, p); u += .42 + Math.random() * .25; } g.kn = u + 3 + Math.random() * 9; }
    else if (g.art === 'moewe') { const n = 1 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) { const dd = .22 + Math.random() * .12; klTon(k.inp, u, [1500 * p, 2100 * p, 1250 * p], dd, .12, 'sawtooth'); klTon(k.inp, u, [1500 * p, 2100 * p, 1250 * p], dd, .3, 'sine'); u += dd + .1 + Math.random() * .15; } g.kn = u + 2 + Math.random() * 6; }
    else { klTon(k.inp, u, [2700 * p, 3100 * p, 2300 * p], .8, .3, 'sine', [7, 50]); u += .9; for (let i = 0; i < 3; i++) { klTon(k.inp, u, [2900 * p, 2500 * p], .14, .22, 'sine'); u += .2; } g.kn = u + 12 + Math.random() * 25; }
    setTimeout(() => klWeg(k), (u - t + 1.5) * 1000); } }
function klBoot() {                                    // Aussenbordmotor des nächsten fahrenden Motorboots (src/schiffe.js) bis 300 m: Zweitakt-Summen nach Tempo (genähert)
  const t = ac.currentTime; let best = null, bd = 300; for (const B of BOOT.L) if (B.art === 'motor' && B.v > .5) { const d = Math.hypot(B.x - KL.lx, B.z - KL.lz); if (d < bd) { bd = d; best = B; } }
  let A = KL.boot; if (!best) { if (A) { A.g.gain.setTargetAtTime(0, t, .3); if (!A.aus) A.aus = t + 1.5; else if (t > A.aus) { A.o.stop(); A.n.stop(); klWeg(A.k); KL.boot = null; } } return; }
  if (!A) { const k = klKette(best.x, best.z, 1, 18), o = ac.createOscillator(), bp = klFilter('bandpass', 900, 1.4), n = klSchleife(KL.buf.rosa, 1), nb = klFilter('bandpass', 1800, 1), g = ac.createGain();
    o.type = 'sawtooth'; o.frequency.value = 120; g.gain.value = 0; o.connect(bp); bp.connect(g); n.connect(nb); nb.connect(g); g.connect(k.inp); o.start(); A = KL.boot = { k, o, n, g, bp, aus: 0 }; }
  A.aus = 0; const f = clamp(best.v / 10, 0, 1); A.k.x = best.x; A.k.z = best.z; klPos(A.k); A.o.frequency.setTargetAtTime(95 + 75 * f, t, .3); A.bp.frequency.setTargetAtTime(700 + 600 * f, t, .3); A.g.gain.setTargetAtTime(.08 + .12 * f, t, .3); }
function klSchiffe() {                                 // Kursschiffe (src/schiffe.js): tiefer Dieselmotor, Wasserrauschen am Bug nach Tempo, Typhon beim Ablegen (Tonhöhen genähert)
  const t = ac.currentTime, nah = new Set();
  for (const S of SCH.L) if (Math.hypot(S.x - KL.lx, S.z - KL.lz) < 700) nah.add(S);
  for (const [S, A] of KL.schiffe) if (!nah.has(S)) { A.k.g.gain.setTargetAtTime(0, t, .4); for (const q of A.q) q.stop(t + 1.5); setTimeout(() => klWeg(A.k), 1800); KL.schiffe.delete(S); }
  for (const S of nah) { let A = KL.schiffe.get(S);
    if (!A) { const k = klKette(S.x, S.z, 3, 30), m = klSchleife(KL.buf.braun, .7), ml = klFilter('lowpass', 140, 1.2), mg = ac.createGain(), o = ac.createOscillator(), ol = klFilter('lowpass', 260, 1), og = ac.createGain(),
        w = klSchleife(KL.buf.rosa, .8), wb = klFilter('bandpass', 700, .6), wg = ac.createGain();
      o.type = 'sawtooth'; o.frequency.value = 40; for (const g of [mg, og, wg]) g.gain.value = 0;
      m.connect(ml); ml.connect(mg); mg.connect(k.inp); o.connect(ol); ol.connect(og); og.connect(k.inp); w.connect(wb); wb.connect(wg); wg.connect(k.inp); o.start();
      A = { k, mg, o, og, wg, q: [m, o, w], horn: S.horn }; KL.schiffe.set(S, A); }
    const f = clamp(S.v / S.vmax, 0, 1); A.k.x = S.x; A.k.z = S.z; klPos(A.k);
    A.mg.gain.setTargetAtTime(.25 + .45 * f, t, .5); A.o.frequency.setTargetAtTime(36 + 14 * f, t, .8); A.og.gain.setTargetAtTime(.04 + .05 * f, t, .5); A.wg.gain.setTargetAtTime(.35 * f, t, .5);
    if (S.horn > A.horn) { A.horn = S.horn; const hk = klKette(S.x, S.z, 10, 160), e = ac.createGain(), lp = klFilter('lowpass', 1100, .8); e.gain.value = 0; e.connect(lp); lp.connect(hk.inp);
      for (const fr of [155, 233]) { const os = ac.createOscillator(); os.type = 'sawtooth'; os.frequency.value = fr; os.connect(e); os.start(t); os.stop(t + 3.2); }   // ein langer Ton
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.3, t + .15); e.gain.setValueAtTime(.3, t + 2.6); e.gain.linearRampToValueAtTime(0, t + 3.0); setTimeout(() => klWeg(hk), 3800); } }
}
function klZuege(dt) {
  const t = ac.currentTime, halten = new Map();
  for (const Z of ZUG.L) { const p = Z.pts; let bd = 1e9, bx = 0, bz = 0;
    for (let i = 0; i + 3 < p.length; i += 2) { const x1 = p[i], z1 = p[i + 1], dx = p[i + 2] - x1, dz = p[i + 3] - z1, l2 = dx * dx + dz * dz || 1, u = clamp(((KL.lx - x1) * dx + (KL.lz - z1) * dz) / l2, 0, 1), x = x1 + dx * u, z = z1 + dz * u, d = Math.hypot(x - KL.lx, z - KL.lz);
      if (d < bd) { bd = d; bx = x; bz = z; } }
    if (bd < 450) halten.set(Z, [bx, bz]); }
  for (const [Z, A] of KL.zuege) if (!halten.has(Z)) { A.k.g.gain.setTargetAtTime(0, t, .3); for (const q of A.q) q.stop(t + 1.2); setTimeout(() => klWeg(A.k), 1500); KL.zuege.delete(Z); }
  for (const [Z, [bx, bz]] of halten) { let A = KL.zuege.get(Z);
    if (!A) { const k = klKette(bx, bz, 1, 28), r = klSchleife(KL.buf.braun, 1), rl = klFilter('lowpass', 300, .7), rg = ac.createGain(), h = klSchleife(KL.buf.rosa, 1), hb = klFilter('bandpass', 2200, 1.1), hg = ac.createGain(),
        o = ac.createOscillator(), ol = klFilter('lowpass', 1400, 1), og = ac.createGain(), w = klSchleife(KL.buf.weiss, 1), wb = klFilter('bandpass', 3700, 22), wg = ac.createGain();
      o.type = 'sawtooth'; o.frequency.value = 90; for (const g of [rg, hg, og, wg]) g.gain.value = 0;
      r.connect(rl); rl.connect(rg); rg.connect(k.inp); h.connect(hb); hb.connect(hg); hg.connect(k.inp); o.connect(ol); ol.connect(og); og.connect(k.inp); w.connect(wb); wb.connect(wg); wg.connect(k.inp); o.start();
      A = { k, rg, rl, hg, o, og, wg, q: [r, h, o, w], v: Z.v, horn: Z.horn || 0 }; KL.zuege.set(Z, A); }
    const v = Z.v, f = clamp(v / 30, 0, 1.3), gu = Z.art === 'gueter' ? 1.35 : Z.art === 'tram' ? .7 : 1, bremst = v < A.v - .2 * dt && v > .3 && v < 7;
    A.k.x = bx; A.k.z = bz; klPos(A.k);
    A.rg.gain.setTargetAtTime((.04 + .85 * f) * gu, t, .2); A.rl.frequency.setTargetAtTime(160 + 340 * f, t, .2); A.hg.gain.setTargetAtTime(.22 * f * f * gu, t, .2);
    A.o.frequency.setTargetAtTime(Z.art === 'gueter' ? 60 + v * 9 : 110 + v * 21, t, .2); A.og.gain.setTargetAtTime(v > .3 ? (Z.art === 'gueter' ? .05 : .035) : .012, t, .3);
    A.wg.gain.setTargetAtTime(bremst ? .1 : 0, t, .15); A.v = v;
    if ((Z.horn || 0) > A.horn && Z.art === 'tram' && KL.buf.klingel) { A.horn = Z.horn; const k = zugOrt(Z.kopf, {}), hk = klKette(k.x, k.z, 2, 40);   // Tram: Warnglocke zweimal
      for (const dt2 of [0, .35]) { const q = ac.createBufferSource(), g = ac.createGain(); q.buffer = KL.buf.klingel; q.playbackRate.value = .78; g.gain.value = .6; q.connect(g); g.connect(hk.inp); q.start(t + dt2); } setTimeout(() => klWeg(hk), 1800); }
    if ((Z.horn || 0) > A.horn) { A.horn = Z.horn; const k = zugOrt(Z.kopf, {}), hk = klKette(k.x, k.z, 4, 120), e = ac.createGain(), lp = klFilter('lowpass', 2400, .8); e.gain.value = 0; e.connect(lp); lp.connect(hk.inp);
      for (const fr of [370, 466]) { const os = ac.createOscillator(); os.type = 'sawtooth'; os.frequency.value = fr; os.connect(e); os.start(t); os.stop(t + 1.6); }   // Zweiklang-Signalhorn (Tonhöhen genähert)
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.22, t + .06); e.gain.setValueAtTime(.22, t + 1.3); e.gain.linearRampToValueAtTime(0, t + 1.5); setTimeout(() => klWeg(hk), 2200); } }
  if (!KL.buf.klingel) return;
  for (const b of ZUG.BL) { const d = Math.hypot(b.x - KL.lx, b.z - KL.lz); let B = KL.bue.get(b);
    if (b.blink && d < 220) { if (!B) { B = { k: klKette(b.x, b.z, 2, 22), n: t }; KL.bue.set(b, B); }
      klPos(B.k); while (B.n < t + .3) { if (B.n > t - .1) { const q = ac.createBufferSource(), g = ac.createGain(); q.buffer = KL.buf.klingel; g.gain.value = .5; q.connect(g); g.connect(B.k.inp); q.start(B.n); } B.n += .5; } }
    else if (B) { setTimeout(() => klWeg(B.k), 900); KL.bue.delete(b); } }
  for (const [b, B] of KL.bue) if (!ZUG.BL.includes(b)) { klWeg(B.k); KL.bue.delete(b); }
}

/* ---------- Hauptschleife (aus frame) */
function updKlang(dtSpiel, px, pz, py, fz) {
  if (!KL.an || !ac) return;
  if (KL.q.length) { const jetzt = performance.now(); if (jetzt - (KL.qt || 0) < 150) return; KL.qt = jetzt;      // Klangpuffer verteilt aufbauen (ein Puffer je 150 ms)
    const f = KL.q.shift(); try { f(); } catch (e) { console.warn('Klang', e); } return; }
  if (!KL.b) return;
  if (!sound || ac.state !== 'running') KL.stunde = Math.floor(state.time);               // Stunde mitführen, damit beim Einschalten nicht verspätet geschlagen wird
  if (!sound) { if (ac.state === 'running') ac.suspend(); return; }                       // Ton aus: alles anhalten, nichts mehr erzeugen
  if (ac.state === 'suspended' && !document.hidden && !KL.weckt) { KL.weckt = true; ac.resume().finally(() => { KL.weckt = false; }); }
  if (ac.state !== 'running') return;
  const t = ac.currentTime, dt = clamp(t - (KL.tl || t), 0, .5), a = camYaw; KL.tl = t;           // Zeitgeber nach der Audiouhr (unabhängig von der Bildrate)
  KL.lx = px; KL.lz = pz; KL.fx = Math.sin(a); KL.fz = Math.cos(a); KL.rx = -Math.cos(a); KL.rz = Math.sin(a);
  KL.out.gain.setTargetAtTime(sound && started && !busy ? .85 : 0, t, busy ? .05 : .6);
  const heli = fz && fz.t.heli; KL.amb.gain.setTargetAtTime(fz ? (heli ? .22 : .5) : 1, t, .3); KL.kab.frequency.setTargetAtTime(fz ? (heli ? 900 : 1500) : 20000, t, .3);
  KL.umT -= dt; if (KL.umT <= 0 || !KL.um) { KL.umT = .5; KL.um = klUmfeld(px, pz, py); }
  const U = KL.um, Z = klZeit(state.time);
  KL.bt -= dt; if (KL.bt <= 0) { klBettenSetzen(U, Z, .1 - KL.bt, fz); KL.bt = .1; }
  KL.pt -= dt; if (KL.pt <= 0) { klSaenger(U, Z, .15 - KL.pt); klHerden(U, Z, .15 - KL.pt); klLaeuten(); KL.pt = .15; }
  KL.kt -= dt; if (KL.kt <= 0) { KL.kt = 2; klKirchen(); }
  const st = Math.floor(state.time); if (KL.stunde === null) KL.stunde = st; else if (st !== KL.stunde) { KL.stunde = st; if (KL.kirchen.length) klStunde(st); }
  klAutos(dtSpiel); klZuege(dt); klSchiffe(); klBoot(); klVoegel(); klFall(); klJet(); klPosthorn(); klSport(); klHeli();
}
