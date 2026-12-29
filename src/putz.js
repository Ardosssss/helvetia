/* ============================================================ Verwitterung von Hausmauern
   Die Fassaden waren makellos glatt. Der Shader legt auf Wandflächen (nicht auf Fenster, Läden und Türen) ein feines Putzkorn, wolkige Tönung, senkrechte Ablaufspuren und im Erdgeschoss
   einen dunkleren Spritzwasserstreifen über dem Boden. Lage und Stärke sind gestreut, das Alter je Haus fest aus seiner Wandfarbe (genähert, nicht aus Daten).
   putzTex: Rot Korn, Grün Wolken, Blau Ablaufspuren (0 = keine), Alpha feine Wolken; nahtlose Kachel. */
const putzTex = (() => { const N = coarse ? 256 : 512, r = rng32(77123), D = new Uint8Array(N * N * 4), B = new Float32Array(N * N);
  const netz = p => { const g = new Float32Array(p * p).map(() => r()); return (x, y) => { const X = x * p / N, Y = y * p / N, i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), i1 = (i + 1) % p, j1 = (j + 1) % p; return (g[j * p + i] * (1 - u) + g[j * p + i1] * u) * (1 - v) + (g[j1 * p + i] * (1 - u) + g[j1 * p + i1] * u) * v; }; };
  const n4 = netz(4), n8 = netz(8), n16 = netz(16), n32 = netz(32), n128 = netz(N / 4), n2 = netz(N / 2);
  for (let i = 0; i < 120; i++) { const x0 = r() * N, y0 = r() * N, l = N * (.12 + r() * .55), w = N * (.004 + r() * r() * .03), s = .25 + r() * .75; for (let q = 0; q < l; q++) { const y = Math.floor(y0 + q) % N, f = s * Math.min(1, q / (4 + .16 * l)) * (1 - q / l), m = Math.ceil(w * 2.2); for (let d = -m; d <= m; d++) { const x = ((Math.floor(x0 + d) % N) + N) % N, k = y * N + x; B[k] = Math.max(B[k], f * Math.exp(-d * d / (w * w))); } } }   // Spuren laufen in der Kachel nach unten aus (y wächst nach unten, im Shader gespiegelt)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x; D[k * 4] = 255 * clamp(.5 + (r() - .5) * .55 + (n2(x, y) - .5) * .7 + (n128(x, y) - .5) * .35, 0, 1); D[k * 4 + 1] = 255 * (n4(x, y) * .45 + n8(x, y) * .33 + n16(x, y) * .22); D[k * 4 + 2] = 255 * clamp(B[k], 0, 1); D[k * 4 + 3] = 255 * (n16(x, y) * .5 + n32(x, y) * .5); }
  const t = new THREE.DataTexture(D, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = coarse ? 2 : 8; t.needsUpdate = true; return t; })();
// In onBeforeCompile aufrufen. wand: GLSL-Ausdruck für den Wandanteil (0 bis 1); erd: Erdgeschoss mit Wandkoordinaten aus c_zone.js (v 0,01 = 0,5 m unter, 0,99 = 3,1 m über dem Boden); stark: Faktor
function putzAlt(sh, wand, erd, stark = 1) { sh.uniforms.ptTex = { value: putzTex };
  sh.vertexShader = 'varying vec3 vPw, vPn;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vPw = transformed; vPn = objectNormal;');
  sh.fragmentShader = 'varying vec3 vPw, vPn; uniform sampler2D ptTex;\n' + sh.fragmentShader.replace('#include <alphamap_fragment>', `{ float pD = length(vViewPosition), pM = ${wand};
      if (pM > .02 && pD < ${coarse ? '160.0' : '420.0'}) { vec2 pT = normalize(vec2(-vPn.z, vPn.x) + 1e-5), pA = vec2(dot(vPw.xz, pT), -vPw.y);
        #ifdef USE_COLOR
          float pX = .82 + .47 * sin(dot(vColor.rb / max(vColor.g, .01), vec2(19.0, 11.0)));                      // Alter des Hauses aus dem Farbton (die Helligkeit ändert sich von unten nach oben)
        #else
          float pX = .7;
        #endif
        vec4 g2 = texture2D(ptTex, pA / vec2(7.3, 11.0) + .31), g3 = texture2D(ptTex, pA / 23.0 + .67);
        float pF = 1.0 + (g3.g - .5) * .30 * pX, pS = g2.b * smoothstep(.30, .62, g3.a) * pX;
        ${coarse ? '' : 'if (pD < 22.0) pF += (texture2D(ptTex, pA / 1.4).r - .5) * .34 * (1.0 - smoothstep(6.0, 22.0, pD));'}
        vec3 pC = diffuseColor.rgb * pF * mix(vec3(1.0), vec3(.70, .69, .65), min(pS * .8, .75));
        ${erd ? 'float hB = (vMapUv.y - .01) * 3.67 - .5, pB = (1.0 - smoothstep(.05, .60, hB + (g2.a - .5) * .7)) * (.35 + .5 * pX); pC = mix(pC, pC * vec3(.60, .575, .52) + vec3(.010, .008, .005), min(pB, .8));' : ''}
        diffuseColor.rgb = mix(diffuseColor.rgb, pC, pM * ${stark.toFixed(2)} * (1.0 - smoothstep(${coarse ? '110.0, 160.0' : '280.0, 420.0'}, pD))); } }
    #include <alphamap_fragment>`); }
