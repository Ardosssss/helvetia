#!/usr/bin/env python3
"""3D-Gebäude für die ganze Schweiz: Abdeckung erweitern, Regionen paketweise bauen.

Bisher hatten nur 136 Regionen (je 8 × 8 km) Gebäude, und auch dort nur im Kanton Luzern und in Kreisen um 183 Orte
(data/coverage.pkl). Neu ist die Abdeckung die Landesgrenze des Spiels (BORDER in src/a_core.js) plus 500 m.

Schritte:
  python3 ganze_schweiz.py abdeckung   neue Abdeckung und Regionsliste (alte Stände als *_alt gesichert)
  python3 b3d_list.py                  Kachelliste swissBUILDINGS3D für die neue Abdeckung
  python3 ganze_schweiz.py plan        Pakete festlegen (data/gs_plan.json)
  python3 ganze_schweiz.py lauf [N]    Pakete abarbeiten (fortsetzbar, data/gs_fertig.json); N = höchstens so viele Pakete

Je Paket: Gebäudekacheln laden und zerlegen (b3d_fetch / b3d_gdb, bleiben in data/b3d/t2), Höhenkacheln swissALTI3D
und Landschaftskacheln 1,56 m (Dachfarbe) laden, regions.py für die Regionen des Pakets, danach die geladenen Höhen- und
Landschaftskacheln wieder löschen (die vorher vorhandenen bleiben).
Regionen, die schon ganz abgedeckt waren, bleiben unverändert. In den Beromünster-Regionen mit Fassadenplänen
(ort/beromuenster.json) bleibt die Gebäudedatei, wie sie ist; neu abgedeckte Gebäude kommen als zusätzliche Teile dazu
(Startstellen der bestehenden Gebäude bleiben gleich)."""
import os, sys, json, math, pickle, re, time, shutil, subprocess, zlib
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from multiprocessing import Pool
from shapely.geometry import Polygon, box
from geo import *

D = '../data/'; R2 = 'https://pub-fb46c74520864c0ab68934bf502da03f.r2.dev/'
ORT = {(-1, -7), (-1, -6), (-1, -5), (0, -6), (0, -5)}
PAKET = 60


def grenze():
    t = open('../src/a_core.js', encoding='utf8').read(); m = re.search(r'const BORDER = (\[\[.*?\]\]);', t)
    return Polygon([(wx(lo), wz(la)) for lo, la in json.loads(m.group(1))])


def rbox(k, rand=0): return box(k[0] * REG - rand, k[1] * REG - rand, (k[0] + 1) * REG + rand, (k[1] + 1) * REG + rand)


def abdeckung():
    alt = pickle.load(open(D + 'coverage.pkl', 'rb'))
    if not os.path.exists(D + 'coverage_alt.pkl'):
        shutil.copy(D + 'coverage.pkl', D + 'coverage_alt.pkl'); shutil.copy(D + 'regions.json', D + 'regions_alt.json')
        if os.path.exists(D + 'b3d_tiles.json'): shutil.copy(D + 'b3d_tiles.json', D + 'b3d_tiles_alt.json')
    cov = grenze().buffer(500); x0, z0, x1, z1 = cov.bounds
    regs = sorted((ix, iz) for ix in range(math.floor(x0 / REG), math.floor(x1 / REG) + 1) for iz in range(math.floor(z0 / REG), math.floor(z1 / REG) + 1) if cov.intersects(rbox((ix, iz))))
    alte = set(map(tuple, json.load(open(D + 'regions_alt.json')))); regs = sorted(set(regs) | alte)
    pickle.dump({'lu': alt['lu'], 'cov': cov}, open(D + 'coverage.pkl', 'wb')); json.dump(regs, open(D + 'regions.json', 'w'))
    print('Abdeckung km²', round(cov.area / 1e6), 'Regionen', len(regs), 'davon bisher', len(alte))


def plan():
    cov = pickle.load(open(D + 'coverage.pkl', 'rb'))['cov']; cov_alt = pickle.load(open(D + 'coverage_alt.pkl', 'rb'))['cov']
    regs = [tuple(k) for k in json.load(open(D + 'regions.json'))]; alte = set(map(tuple, json.load(open(D + 'regions_alt.json'))))
    todo = []; voll = []
    for k in regs:
        if k in alte:
            b = rbox(k).intersection(cov)
            if b.is_empty or b.intersection(cov_alt).area / b.area > .995: voll.append(k); continue
        todo.append(k)
    todo.sort(key=lambda k: (k[0] // 3, k[1], k[0]))                                            # Streifen von 3 Regionen: Nachbarn teilen sich Kacheln
    P = [todo[i:i + PAKET] for i in range(0, len(todo), PAKET)]
    json.dump(dict(pakete=P, unveraendert=voll), open(D + 'gs_plan.json', 'w'))
    print('zu bauen', len(todo), 'Regionen in', len(P), 'Paketen; unverändert (schon ganz abgedeckt)', len(voll))


# ---------------------------------------------------------------- Höhenkacheln swissALTI3D (2 m)
def alti_liste(k):
    ix, iz = k; lo0, lo1 = lon_of(ix * REG) - .004, lon_of((ix + 1) * REG) + .004; la1, la0 = lat_of(iz * REG) + .003, lat_of((iz + 1) * REG) - .003
    url = f'https://data.geo.admin.ch/api/stac/v0.9/collections/ch.swisstopo.swissalti3d/items?bbox={lo0:.5f},{la0:.5f},{lo1:.5f},{la1:.5f}&limit=100'; out = {}
    while url:
        d = fetch(url)
        if d is None: print('Höhen-Liste fehlgeschlagen', k, flush=True); break
        d = json.loads(d)
        for f in d['features']:
            _, year, key = f['id'].split('_')
            for a in f['assets'].values():
                if a['href'].endswith('_2_2056_5728.tif') and (key not in out or year > out[key][0]): out[key] = (year, a['href'])
        url = next((l['href'] for l in d.get('links', []) if l['rel'] == 'next'), None)
    return out


def alti_laden(regs):
    items = {}
    with ThreadPoolExecutor(6) as ex:
        for res in ex.map(alti_liste, regs):
            for key, (y, h) in res.items():
                if key not in items or y > items[key][0]: items[key] = (y, h)
    neu = [(key, h) for key, (y, h) in items.items() if not os.path.exists(D + 'alti/' + key + '.tif')]
    def dl(t): return t[0] if fetch(t[1], D + 'alti/' + t[0] + '.tif') else None
    with ThreadPoolExecutor(8) as ex: ok = [k for k in ex.map(dl, neu) if k]
    return ok, set(items)


# ---------------------------------------------------------------- Landschaftskacheln 1,56 m (Dachfarbe, aus dem eigenen Datenspeicher)
def lb_laden(regs):
    """Unveränderte 1,56-m-Kacheln für die Dachfarbe (regions.lb156) nach data/lb_roh/: aus R2, solange dort noch die
    Originale liegen (MD5 wie in data/fein_fertig.json), sonst neu aus dem WMTS (landbild_ortho.roh)"""
    import landbild_ortho as LO
    fein = {tuple(v) for v in json.load(open('../w/index.json')).get('fein', [])}; S = 6400
    want = {(i, j) for k in regs for i in range(math.floor(k[0] * REG / S), math.floor(((k[0] + 1) * REG - 1) / S) + 1) for j in range(math.floor(k[1] * REG / S), math.floor(((k[1] + 1) * REG - 1) / S) + 1)} & fein
    def dl(t):
        f = f'data/lb_roh/f_{t[0]}_{t[1]}.jpg'
        if os.path.exists('../' + f): return None
        return f if LO.roh(*t) else None
    with ThreadPoolExecutor(4) as ex: neu = [f for f in ex.map(dl, sorted(want)) if f]
    return neu, {f'data/lb_roh/f_{i}_{j}.jpg' for i, j in want}


# ---------------------------------------------------------------- Gebäudekacheln
def b3d_laden(regs):
    import b3d_fetch, b3d_gdb
    tiles = json.load(open(D + 'b3d_tiles.json')); B = [rbox(k, 500) for k in regs]; items = []; gdb = []
    for key, t in tiles.items():
        if not re.match(r'^\d{4}-\d{2}$', key) or os.path.exists(D + 'b3d/t2/' + key + '.pkl'): continue
        bb = t['bbox']; b = box(wx(bb[0]), wz(bb[3]), wx(bb[2]), wz(bb[1]))
        if not any(b.intersects(q) for q in B): continue
        if t['url']: items.append((key, t))
        elif t.get('gdb'): gdb.append((key, t))
    n = 0; fehl = []
    with Pool(4) as pool:
        for key, r, _ in pool.imap_unordered(b3d_fetch.work, items):
            if isinstance(r, int): n += max(r, 0)
            else: fehl.append((key, r))
        for key, r in pool.imap_unordered(b3d_gdb.work, gdb):
            if isinstance(r, int): n += max(r, 0)
            else: fehl.append((key, r))
    return len(items), len(gdb), n, fehl


# ---------------------------------------------------------------- Beromünster: neue Gebäude anhängen
def ort_anhaengen(k, alt_b3z):
    """Hängt an die bisherige Gebäudedatei (alt_b3z) die Gebäude der neu gebauten an, deren Mitte ausserhalb der alten Abdeckung liegt."""
    import shapely
    cov_alt = pickle.load(open(D + 'coverage_alt.pkl', 'rb'))['cov']; neu_p = f'../r/{k[0]}_{k[1]}.b3z'
    def lies(p):
        raw = zlib.decompress(open(p, 'rb').read()); nC = int(np.frombuffer(raw, '<u4', 2)[1])
        return np.frombuffer(raw, '<u4', nC * 4, 8).reshape(nC, 4).copy(), np.frombuffer(raw, '<u2', offset=8 + nC * 16).copy()
    dA, UA = lies(alt_b3z); dN, UN = lies(neu_p); U = UN.astype(np.int64); zus = []; anz = 0
    for c in dN:
        p = int(c[2]); recs = []
        for _ in range(int(c[1])):
            nV, nT, nE, nI = (int(U[p + q]) for q in range(2, 6)); pe = p + 12 + nV * 3 + nT * 3 + nE * 2 + nI * 2
            bx = (U[p + 6] + U[p + 7] * 65536 - 100000) / 10; bz = (U[p + 8] + U[p + 9] * 65536 - 100000) / 10; Vr = U[p + 12:p + 12 + nV * 3].reshape(-1, 3) / 10
            cx, cz = k[0] * REG + bx + Vr[:, 0].mean(), k[1] * REG + bz + Vr[:, 2].mean()
            if not cov_alt.contains(shapely.Point(cx, cz)): recs.append(UN[p:pe])
            p = pe
        if recs: zus.append((int(c[0]), recs)); anz += len(recs)
    off = len(UA); hd = [0x31443342, len(dA) + len(zus)] + [int(v) for d in dA for v in d]; pay = [UA]
    for ck, recs in zus:
        n = sum(len(r) for r in recs); hd += [ck, len(recs), off, n]; off += n; pay += recs
    open(neu_p, 'wb').write(zlib.compress(np.array(hd, np.uint32).tobytes() + np.concatenate(pay).astype(np.uint16).tobytes(), 9))
    return anz


def holen(regs):
    t0 = time.time(); a, g, nb, fehl = b3d_laden(regs)
    alti_neu, alti_bed = alti_laden(regs); lb_neu, lb_bed = lb_laden(regs)
    return dict(txt=f'  Gebäudekacheln: {a} CityGML, {g} FileGDB, {nb} Gebäude, Fehler {fehl[:5]}; Höhenkacheln {len(alti_bed)}, neu {len(alti_neu)}; Landschaftskacheln {len(lb_neu)} neu; {round(time.time() - t0)} s',
                alti_neu=alti_neu, alti_bed=alti_bed, lb_neu=lb_neu, lb_bed=lb_bed)


def lauf(nmax):
    """Pakete abarbeiten. Während regions.py ein Paket baut, werden die Daten des nächsten schon geladen.
    Selbst geladene Höhen- und Landschaftskacheln werden gelöscht, sobald kein laufendes oder folgendes Paket sie braucht."""
    P = json.load(open(D + 'gs_plan.json'))['pakete']; fp = D + 'gs_fertig.json'; fertig = json.load(open(fp)) if os.path.exists(fp) else []
    offen = [n for n in range(len(P)) if n not in fertig][:nmax]
    if not offen: print('nichts zu tun'); return
    eigen_alti, eigen_lb = set(), set(); bereit = holen([tuple(k) for k in P[offen[0]]])
    for q, n in enumerate(offen):
        regs = [tuple(k) for k in P[n]]; t0 = time.time(); h = bereit
        print(f'== Paket {n + 1}/{len(P)}: {len(regs)} Regionen', flush=True); print(h['txt'], flush=True)
        eigen_alti |= set(h['alti_neu']); eigen_lb |= set(h['lb_neu'])
        os.makedirs(D + 'gs_ort_alt', exist_ok=True); ortp = [k for k in regs if k in ORT]
        for k in ortp: shutil.copy(f'../r/{k[0]}_{k[1]}.b3z', D + f'gs_ort_alt/{k[0]}_{k[1]}.b3z')
        arg = ','.join(f'{k[0]}_{k[1]}' for k in regs)
        proc = subprocess.Popen([sys.executable, 'regions.py', arg], stdout=open(D + f'gs_regions_{n}.log', 'w'), stderr=subprocess.STDOUT, env=dict(os.environ, JOBS='4'))
        nxt = offen[q + 1] if q + 1 < len(offen) else None
        bereit = holen([tuple(k) for k in P[nxt]]) if nxt is not None else None        # gleichzeitig: Daten des nächsten Pakets
        if proc.wait() != 0:
            for k in ortp: shutil.copy(D + f'gs_ort_alt/{k[0]}_{k[1]}.b3z', f'../r/{k[0]}_{k[1]}.b3z')
            print('  regions.py FEHLER, siehe', D + f'gs_regions_{n}.log', flush=True); sys.exit(1)
        for k in ortp: print('  Beromünster', k, 'angehängt', ort_anhaengen(k, D + f'gs_ort_alt/{k[0]}_{k[1]}.b3z'), flush=True)
        if bereit: eigen_alti |= set(bereit['alti_neu']); eigen_lb |= set(bereit['lb_neu'])
        noch_a = bereit['alti_bed'] if bereit else set(); noch_l = bereit['lb_bed'] if bereit else set()
        for key in [x for x in eigen_alti if x not in noch_a]:
            try: os.remove(D + 'alti/' + key + '.tif')
            except OSError: pass
            eigen_alti.discard(key)
        for f in [x for x in eigen_lb if x not in noch_l]:
            try: os.remove('../' + f)
            except OSError: pass
            eigen_lb.discard(f)
        fertig.append(n); json.dump(fertig, open(fp, 'w'))
        print(f'  Paket {n + 1} fertig in {round(time.time() - t0)} s; Speicher frei {shutil.disk_usage("..").free // 2**30} GB', flush=True)


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['abdeckung']: abdeckung()
    elif a[:1] == ['plan']: plan()
    elif a[:1] == ['lauf']: lauf(int(a[1]) if len(a) > 1 else 10 ** 6)
    else: print(__doc__)
