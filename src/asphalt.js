/* ============================================================ Asphalt aus der Nähe
   Fahrbahnen und Trottoirs (zRoadMat 0 und 1 in src/c_zone.js) hatten ein 4-m-Bild mit hellen Flecken, das sich sichtbar wiederholte. Jetzt gerechnet im Shader:
   Körnung aus Splitt (eigene Kachel, zweimal verdreht gemischt), wolkige Helligkeit, hellere Radspuren und dunkler Mittelstreifen je Fahrspur, Flickstellen, Leitungsgräben,
   vergossene Risse, Naht in der Mitte, Schachtdeckel, im Ort eine Reihe Wassersteine mit Einlaufrosten, am Trottoir ein Randstein. Lage und Zahl genähert (gestreut, je Strasse fest).
   Dafür bekommen Fahrbahnen je Ecke (strGeo in src/c_zone.js) die Länge s, Querabstand und halbe Breite sowie Abstand zur nächsten Kreuzung, Klasse·2 + Ort und eine Zufallszahl; ohne diese Angaben (hw = 0) nur Körnung. */
const asKorn = (() => { const N = coarse ? 256 : 512, r = rng32(4711), t = canvasTex(N, N, g => { g.fillStyle = '#a9a9a8'; g.fillRect(0, 0, N, N); const n = N * N / 9.5 | 0;
    for (let i = 0; i < n; i++) { const x = r() * N, y = r() * N, a = 1.0 + r() * 1.25, q = r(), v = q < .025 ? 224 + r() * 22 : q < .12 ? 146 + r() * 24 : 182 + r() * 34, w = (r() - .5) * 7; g.fillStyle = `rgb(${v + w | 0},${v | 0},${v - w | 0})`;
      for (const dx of x < 4 ? [0, N] : x > N - 4 ? [0, -N] : [0]) for (const dy of y < 4 ? [0, N] : y > N - 4 ? [0, -N] : [0]) { g.beginPath(); g.ellipse(x + dx, y + dy, a, a * (.6 + r() * .4), r() * 3.1, 0, TAU); g.fill(); } }
    const im = g.getImageData(0, 0, N, N); let m = 0; for (let i = 0; i < N * N; i++) m += im.data[i * 4 + 1]; m = 200 / (m / (N * N)); for (let i = 0; i < N * N * 4; i++) if (i % 4 < 3) im.data[i] = Math.min(255, im.data[i] * m); g.putImageData(im, 0, 0); }, true);   // Mittel 200 wie das bisherige Belagsbild
  t.anisotropy = coarse ? 4 : 8; return t; })();
function asBelag(mat, i) { mat.map = asKorn; mat.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute float asS; attribute vec2 asQ; attribute vec3 asE; varying vec3 vFb, vFe; varying vec2 vFw;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n  vFb = vec3(asQ.x * .002, asS, asQ.y * .002); vFe = asE * vec3(.05, 1.0, 1.0 / 255.0); vFw = abs(normal.y) < .5 ? uv * 4.0 : position.xz;');   // senkrechte Randsteine über ihre Länge
    sh.fragmentShader = (coarse ? '#define AS_HANDY\n' : '') + `varying vec3 vFb, vFe; varying vec2 vFw;
      float asH(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float asN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(asH(i), asH(i + vec2(1.0, 0.0)), f.x), mix(asH(i + vec2(0.0, 1.0)), asH(i + 1.0), f.x), f.y); }
      float asL(float d, float b, float px) { return clamp((b - d) / max(px, .003) + .5, 0.0, 1.0) * min(1.0, 2.0 * b / max(px, .001)); }   // Linie der halben Breite b, weich bei grossem Bildpunkt\n` +
    sh.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>', `
      vec2 w = vFw; float px = max(length(dFdx(w)), length(dFdy(w))) * .7, sk = vFe.y > 11.5 && vFe.y < 99.0 ? 2.6 : 1.0;      // Wege (Klasse 6, 7): gröberer Kies
      vec3 korn = texture2D(map, w / (1.45 * sk)).rgb;
      #ifndef AS_HANDY
        korn = mix(korn, texture2D(map, mat2(.8, .6, -.6, .8) * w / (1.9 * sk) + .37).rgb, smoothstep(.35, .65, asN(w * .7)));
      #endif
      float ton = 1.0 + .16 * (asN(w * .11) - .5) + .12 * (asN(w * .47 + 7.3) - .5); vec3 fest = vec3(0.0); float fa = 0.0;    // fest/fa: andere Stoffe (Eisen, Granit)
      float hw = vFb.z, q = vFb.x, s = vFb.y;
      if (hw > .1) { float code = floor(vFe.y + .5), ed = vFe.z, rand = hw - abs(q), frei = smoothstep(1.05 * hw + 1.0, 1.05 * hw + 1.6, vFe.x);
        if (code > 99.0) {                                                                                                   // Trottoir neben der Fahrbahn: Randstein
          float d = hw - 1.8 - abs(q); fa = clamp((d + .16) / max(px, .003) + .5, 0.0, 1.0) * frei; fest = vec3(.36, .355, .34) * (.86 + .28 * asH(vec2(floor(s), ed))) * (1.0 - .55 * asL(.5 - abs(fract(s) - .5), .006, px)); }
        else if (code > 15.5 && code < 17.5) { float a = (abs(q) - min(.74, hw * .5)) / .26, sp = exp(-a * a), n = asN(w * 1.3) * .6 + asN(w * 4.7) * .4, mi = (1.0 - smoothstep(.16, .44, abs(q) + .30 * (n - .5))) * (1.0 - smoothstep(1.75, 2.1, hw)) * step(code, 16.5), ra = 1.0 - smoothstep(.05, .42, rand + .5 * (n - .5));   // Naturstrasse: verdichtete Fahrspuren, Gras in der Mitte schmaler Strassen und am Rand
          ton *= 1.0 + .10 * sp - .10 * (1.0 - sp) * n; fest = vec3(.175, .215, .085) * (.55 + .9 * korn.g) * (.8 + .4 * n); fa = clamp(max(mi * .85, ra * .75) * smoothstep(.22, .5, n + .15), 0.0, 1.0); }
        else if (code < 11.5) { float kl = floor(code * .5), ort = code - 2.0 * kl;
          float nl = max(1.0, floor(2.0 * hw / 2.9 + .25)), lw = 2.0 * hw / nl, u = (fract((q + hw) / lw) - .5) * lw, a = (abs(u) - .78) / .30, sp = exp(-a * a), mi = exp(-u * u * 7.0), wo = (.5 + asN(vec2(s * .06, ed * 31.0))) * step(-900.0, s);
          ton *= 1.0 + (.085 * sp - .075 * mi) * wo;                                                                           // Radspuren blank gefahren, dazwischen Öl und Gummi
          #ifndef AS_HANDY
          if (px < .12 && s > -900.0) {                                                                                       // s unter -900: Kreuzungsecke (src/ecken.js)
            float alt = asH(vec2(ed * 29.0, 3.3)), ue = asN(w * 9.0) - .5, br = .35 + .65 * smoothstep(.30, .62, asN(w * 1.7 + 11.0));      // alt: Zustand der Strasse (die meisten sind neu belegt); ue: unebene Kanten; br: Fugen stellenweise verwaschen
            float z = floor(s / 13.0), h = asH(vec2(z, ed * 97.0));
            if (h < (alt < .62 ? .05 : .26)) { float h1 = asH(vec2(z, ed * 97.0 + 3.1)), h2_ = asH(vec2(z + .5, ed * 97.0 + 5.7)), L = .7 + 2.4 * h1, B = .4 + .7 * h2_, d = max(abs(s - (z + .5) * 13.0) - L, abs(q - (h1 - .5) * max(0.0, 2.0 * hw - 2.0 * B - .3)) - B) + .035 * ue, tf = asH(vec2(z, ed * 97.0 + 8.8));   // Flickstelle: frisch dunkler, alt fast gleich oder heller; Fuge nur leicht dunkler
              ton *= mix(1.0, (tf < .3 ? .84 : .93 + .14 * tf) + .05 * (asN(w * 2.3 + 5.0) - .5), smoothstep(-.02 - px, .02 + px, -d)); ton *= 1.0 - .20 * br * asL(abs(d), .012, px); }
            if (asH(vec2(ed * 53.0, 1.7)) < (alt < .62 ? .10 : .32)) { float s0 = asH(vec2(ed * 53.0, 2.9)) * 30.0, qg = (asH(vec2(ed * 53.0, 4.3)) - .5) * hw, d = max(abs(s - s0 - 24.0) - 22.0, abs(q - qg) - .42) + .03 * ue;                                                 // Leitungsgraben
              ton *= mix(1.0, .90 + .13 * asH(vec2(ed * 53.0, 7.9)), smoothstep(-.02 - px, .02 + px, -d)); ton *= 1.0 - .18 * br * asL(abs(d), .011, px); }
            float zr = floor(s / 17.0), hr = asH(vec2(zr, ed * 61.0));
            if (kl > .5 && hr < (alt < .62 ? .12 : .42)) { float sr = (zr + .3 + .4 * asH(vec2(zr, ed * 61.0 + 9.0))) * 17.0 + 1.1 * (asN(vec2(q * .55, zr + ed * 9.0)) - .5) + .22 * (asN(vec2(q * 3.1, zr)) - .5); ton *= 1.0 - .42 * br * asL(abs(s - sr), .016, px); }     // vergossener Riss quer
            if (asH(vec2(ed * 71.0, 6.1)) < .6 && 2.0 * hw > 4.5) ton *= 1.0 - .24 * br * asL(abs(q + .05 - .10 * asN(vec2(s * .35, ed * 5.0))), .008, px);                                                                  // Naht der Einbaubahnen
            float zs = floor(s / 29.0), hs = asH(vec2(zs, ed * 83.0));
            if (ort > .5 && hs < .55) { vec2 p = vec2(s - (zs + .25 + .5 * asH(vec2(zs, ed * 83.0 + 2.0))) * 29.0, q - (hs / .55 - .5) * hw); float r = length(p), in_ = clamp((.33 - r) / max(px, .003) + .5, 0.0, 1.0);                          // Schachtdeckel: Guss mit Noppen, dunkler Spalt
              vec2 n = abs(fract(p * 13.0) - .5); fa = in_; fest = vec3(.115, .11, .105) * (.8 + .55 * smoothstep(.20, .26, min(n.x, n.y) + .5 * smoothstep(.012, .03, px))); fest *= 1.0 - .75 * asL(abs(r - .285), .008, px); fest *= mix(1.0, 1.5, smoothstep(.292, .30, r)); }
          }
          #endif
          if (ort > .5 && kl > .5) { float g = clamp((.135 - rand) / max(px, .003) + .5, 0.0, 1.0) * frei * step(4.0, 2.0 * hw), id = floor(s / .16), f = smoothstep(.0, .10, min(fract(s / .16), 1.0 - fract(s / .16)) + .3 * smoothstep(.02, .06, px)) * smoothstep(.0, .012 + px, .135 - rand);   // Wassersteine
            if (g > .001) { fa = max(fa, g); fest = mix(fest, vec3(.30, .295, .28) * (.72 + .5 * asH(vec2(id, ed * 19.0 + sign(q)))) * (.45 + .55 * f), g); }
            #ifndef AS_HANDY
            float zd = floor(s / 26.0), hd = asH(vec2(zd, ed * 41.0 + sign(q))); vec2 p = vec2(s - (zd + .2 + .6 * hd) * 26.0, rand - .34);                                                                                     // Einlaufrost
            float e = clamp((.2 - max(abs(p.x), abs(p.y))) / max(px, .003) + .5, 0.0, 1.0) * frei * step(4.5, 2.0 * hw); if (e > .001 && px < .15) { fest = mix(fest, vec3(.12) * mix(step(.45, fract(p.x * 17.0)), .5, smoothstep(.01, .03, px)) + .012, e); fa = max(fa, e); }
            #endif
          } else { float st = (1.0 - smoothstep(.05, .30, rand + .22 * (asN(w * 1.9) - .5))) * frei; fest = vec3(.27, .245, .20) * korn.g; fa = max(fa, .55 * st * step(.5, kl)); }                                                                    // ausserorts: Staub und Erde am Rand
        } }
      diffuseColor.rgb = mix(vColor * korn * ton, fest, fa);`); };
  mat.customProgramCacheKey = () => 'asphalt3' + coarse; mat.needsUpdate = true; }
asBelag(zRoadMat[0]); asBelag(zRoadMat[1]);
// Markierungen (zRoadMat 2): Farbe leicht abgefahren, die Körnung des Belags schaut durch
{ const mat = zRoadMat[2]; mat.map = asKorn; mat.onBeforeCompile = sh => {
    sh.vertexShader = 'varying vec2 vFw;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n  vFw = position.xz;');
    sh.fragmentShader = `varying vec2 vFw; float asH(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float asN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(asH(i), asH(i + vec2(1.0, 0.0)), f.x), mix(asH(i + vec2(0.0, 1.0)), asH(i + 1.0), f.x), f.y); }\n` +
    sh.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>', `
      vec2 w = vFw; float korn = texture2D(map, w / 1.45).g, ab = asN(w * .8) * .45 + asN(w * 7.0) * .3 + korn * .42;      // korn im Mittel .58
      diffuseColor.rgb = mix(vColor * (.42 + .28 * korn), vec3(.21 * korn), .75 * smoothstep(.60, .80, 1.22 - ab));`); };
  mat.customProgramCacheKey = () => 'asphaltM1'; mat.needsUpdate = true; }
