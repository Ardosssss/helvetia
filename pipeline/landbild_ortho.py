#!/usr/bin/env python3
"""Landschaftskacheln 1,56 m (lb/f_*.jpg): Boden neben den Häusern ohne verschmierte Dachfarbe.

SWISSIMAGE mit 1,56 m je Pixel zeigt die Dächer unscharf; Dachfarbe läuft 3 bis 5 m auf den Boden neben dem Haus. Im Spiel
stehen die 3D-Häuser am wahren Ort, daneben lag dann rote oder weisse Dachfarbe auf dem Boden (aus der Nähe wie Schnee).
Hier werden Grundriss plus 2 Pixel (3,1 m) aus dem freien Boden daneben gefüllt (gewichtetes Mittel, grob nach fein),
mit weichem Saum. Schatten (Helligkeit unter 60) zählen nicht als Quelle, sonst werden enge Gassen und Höfe schwarz.
Ein echtes Orthofoto wie bei den Ortsbildern (ortsbilder.feld_k misst den Dachversatz) geht bei 1,56 m nicht: in Langnau
fanden 434 von 441 Feldern keine Kanten; der Versatz ist hier höchstens etwa ein Pixel, sichtbar ist vor allem die Unschärfe.

Die unveränderten Kacheln bleiben in data/lb_roh/ für die Dachfarben (regions.lb156). Herkunft: R2, solange dort die
Originale liegen (MD5 wie in data/fein_fertig.json), sonst neu aus dem WMTS (landbild_fein.erzeugen).
Gebäude aus r/*.b3z (Dreiecke der Dachflächen, je Gebäude die höchste Höhe über Gelände; unter 0,8 m nicht) und die
Gebäude ohne Vermessungsdach aus r/*.json (Grundriss, ohne schwebende Teile).

  cd pipeline && python3 landbild_ortho.py <i_j,...|alle> [--aus ORDNER]   (Standard ../lb/, Bilanz ../data/lb_ortho.json)"""
import os, sys, json, math, zlib, time, hashlib, subprocess, shutil
import numpy as np, cv2
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); S = 6400; REG = 8000
ROH = os.path.join(ROOT, 'data', 'lb_roh'); R2 = 'https://pub-fb46c74520864c0ab68934bf502da03f.r2.dev/'
_cache = {}


def roh(i, j):
    """Pfad der unveränderten Kachel (holt sie bei Bedarf), None wenn es sie nicht gibt"""
    f = os.path.join(ROH, f'f_{i}_{j}.jpg')
    if os.path.exists(f): return f
    os.makedirs(ROH, exist_ok=True); soll = json.load(open(os.path.join(ROOT, 'data', 'fein_fertig.json'))).get(f'{i}_{j}')
    if soll:
        lok = os.path.join(ROOT, 'lb', f'f_{i}_{j}.jpg')
        if os.path.exists(lok) and hashlib.md5(open(lok, 'rb').read()).hexdigest() == soll:
            subprocess.run(['cp', lok, f + '.tmp']); os.replace(f + '.tmp', f); return f
        r = subprocess.run(['curl', '-sf', '-o', f + '.tmp', R2 + f'lb/f_{i}_{j}.jpg'])
        if r.returncode == 0 and hashlib.md5(open(f + '.tmp', 'rb').read()).hexdigest() == soll: os.replace(f + '.tmp', f); return f
        if os.path.exists(f + '.tmp'): os.remove(f + '.tmp')
    import landbild_fein as LF                                                                 # Original nicht (mehr) in R2: neu aus dem WMTS
    cwd = os.getcwd(); os.chdir(os.path.dirname(os.path.abspath(__file__)))
    try: out = LF.erzeugen(i, j, ROH)[0]
    finally: os.chdir(cwd)
    return out


def gebaeude(ix, iz):
    """Liste (Polygon in Spielkoordinaten als Dreiecke, Höhe über Gelände) je Gebäude einer Region"""
    k = (ix, iz)
    if k in _cache: return _cache[k]
    p = os.path.join(ROOT, 'r', f'{ix}_{iz}.b3z'); out = []
    if os.path.exists(p):
        raw = zlib.decompress(open(p, 'rb').read()); nC = int(np.frombuffer(raw, '<u4', 2)[1])
        dr = np.frombuffer(raw, '<u4', nC * 4, 8).reshape(nC, 4); U = np.frombuffer(raw, '<u2', offset=8 + nC * 16).astype(np.int64)
        for c in dr:
            q = int(c[2])
            for _ in range(int(c[1])):
                nV, nT, nE, nI = (int(U[q + j]) for j in range(2, 6)); v0 = q + 12; t0 = v0 + nV * 3
                bx = (U[q + 6] + U[q + 7] * 65536 - 100000) / 10 + ix * REG; bz = (U[q + 8] + U[q + 9] * 65536 - 100000) / 10 + iz * REG; by = U[q + 10] / 10; gr = U[q + 11] / 10
                V = U[v0:t0].reshape(-1, 3) / 10.0; T = U[t0:t0 + nT * 3].reshape(-1, 3)
                if nT:
                    h = by + float(V[:, 1].max()) - gr if gr else float(V[:, 1].max() - V[:, 1].min()) + 3    # ohne Geländepunkt (viele FileGDB-Kacheln): Dachhöhe + 3 m
                    if h > .8: out.append((np.c_[bx + V[:, 0], bz + V[:, 2]][T], h))
                q = t0 + nT * 3 + nE * 2 + nI * 2
    pj = os.path.join(ROOT, 'r', f'{ix}_{iz}.json')                                           # Gebäude ohne Vermessungsdach (nur Grundriss)
    if os.path.exists(pj):
        for b in json.load(open(pj)).get('bld', []):
            h, base = b[0] / 10, b[3] / 10
            if h > .8 and base == 0 and len(b) >= 11: out.append((np.asarray(b[5:], np.float64).reshape(-1, 2) / 10 + [ix * REG, iz * REG], h))
    if len(_cache) > 12: _cache.clear()
    _cache[k] = out; return out


def hoehen(i, j, W):
    x0, z0 = i * S, j * S; px = S / W; Hb = np.zeros((W, W), np.float32)
    for ix in range(math.floor((x0 - 50) / REG), math.floor((x0 + S + 50) / REG) + 1):
        for iz in range(math.floor((z0 - 50) / REG), math.floor((z0 + S + 50) / REG) + 1):
            for tri, h in gebaeude(ix, iz):
                if tri[..., 0].max() < x0 or tri[..., 0].min() > x0 + S or tri[..., 1].max() < z0 or tri[..., 1].min() > z0 + S: continue
                pts = np.round((tri - [x0, z0]) / px * 4).astype(np.int32)                 # 2 Bit Unterpixel
                if pts.ndim == 2: cv2.fillPoly(Hb, [pts], float(h), lineType=cv2.LINE_8, shift=2); continue    # Grundriss (Vieleck)
                for t in pts: cv2.fillConvexPoly(Hb, t, float(h), lineType=cv2.LINE_8, shift=2)
    return Hb


def fuellen(I, m, schatten=60):
    """Maskierte Pixel (m) aus der Umgebung füllen: gewichtetes Mittel der freien Nachbarn, grob nach fein (Bildpyramide).
    Schatten (Helligkeit unter `schatten`) und Wasser zählen nicht als Quelle, sonst werden enge Gassen und Höfe schwarz."""
    F = I.astype(np.float32); L = F @ np.float32([.299, .587, .114])
    w = ((~m) & (L > schatten)).astype(np.float32); out = F.copy(); offen = m.copy(); s = 2.0
    while offen.any() and s < 300:
        num = cv2.GaussianBlur(F * w[..., None], (0, 0), s); den = cv2.GaussianBlur(w, (0, 0), s)
        ok = offen & (den > .02); out[ok] = num[ok] / den[ok, None]; offen &= ~ok; s *= 2
    return out


def speichern(A, aus, i, j):
    out = os.path.join(aus, f'f_{i}_{j}.jpg')                                                  # wie landbild_fein: Qualität 74, progressiv
    Image.fromarray(A).save(out + '.tmp', 'JPEG', quality=74, optimize=True, progressive=True); os.replace(out + '.tmp', out)


def kachel(i, j, aus, rand=2):
    """Boden ohne Dachfarbe: Grundrisse plus Rand (rand Pixel, 2 = 3,1 m) aus dem freien Boden daneben füllen, weicher Saum."""
    t = time.time(); src = roh(i, j)
    if not src: return dict(kachel=f'{i}_{j}', fehlt=True)
    I = np.asarray(Image.open(src).convert('RGB')); W = I.shape[0]
    Hb = hoehen(i, j, W); B = Hb > 0
    if B.mean() < 1e-4:
        shutil.copy(src, os.path.join(aus, f'f_{i}_{j}.jpg')); return dict(kachel=f'{i}_{j}', gebaeude=0, s=round(time.time() - t))
    m = cv2.dilate(B.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * rand + 1, 2 * rand + 1))) > 0
    F = fuellen(I, m)
    a = cv2.GaussianBlur(m.astype(np.float32), (0, 0), .8)[..., None]                         # weicher Übergang am Rand
    Out = (I * (1 - a) + F * a).clip(0, 255).astype(np.uint8)
    speichern(Out, aus, i, j)
    return dict(kachel=f'{i}_{j}', gebaeude=round(float(B.mean()), 4), gefuellt=round(float(m.mean()), 4), s=round(time.time() - t))


def _job(a):
    i, j, aus = a
    try: return kachel(i, j, aus)
    except Exception as e: return dict(kachel=f'{i}_{j}', fehler=str(e)[:200])


if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]; aus = sys.argv[sys.argv.index('--aus') + 1] if '--aus' in sys.argv else os.path.join(ROOT, 'lb')
    if '--aus' in sys.argv: a = [x for x in a if x != aus]
    os.makedirs(aus, exist_ok=True); bil = os.path.join(ROOT, 'data', 'lb_ortho.json')
    if a[0] == 'alle':
        B = json.load(open(bil)) if os.path.exists(bil) else {}
        T = [tuple(map(int, k.split('_'))) for k, v in json.load(open(os.path.join(ROOT, 'data', 'fein_fertig.json'))).items() if v and k not in B]
        print('Kacheln offen', len(T), 'fertig', len(B), flush=True); t0 = time.time()
        with ProcessPoolExecutor(int(os.environ.get('JOBS', 4))) as ex:
            for n, r in enumerate(ex.map(_job, [(i, j, aus) for i, j in T]), 1):
                if 'fehler' not in r: B[r['kachel']] = r
                else: print(json.dumps(r, ensure_ascii=False), flush=True)
                if n % 20 == 0 or n == len(T):
                    json.dump(B, open(bil, 'w')); print(n, '/', len(T), round(time.time() - t0), 's', flush=True)
    else:
        for key in a[0].split(','):
            i, j = map(int, key.split('_')); print(json.dumps(kachel(i, j, aus), ensure_ascii=False), flush=True)
