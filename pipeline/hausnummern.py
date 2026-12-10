"""Hausnummern an den Gebäudeeingängen der Gemeinde Beromünster -> ort/hausnummern.json

Quelle: Gebäude- und Wohnungsregister GWR (Kanton Luzern, data/gwr/gwr_lu.zip, Datei eingang_entree_entrata.csv): je Eingang
Strasse, Hausnummer (DEINR) und Lage (DKODE/DKODN, LV95). Lage am Haus wie die Türen in pipeline/beromuenster.py: der Eingang
geht an die nächste Aussenwand des gemessenen Grundrisses (ort/beromuenster.json, Feld 15), höchstens 3 m entfernt, nicht näher als
0,65 m an einer Hausecke. Das Schild hängt 0,95 m neben der Türmitte auf 1,9 m Höhe. Form und Farbe des Schilds sind genähert.
Aufruf: python3 hausnummern.py
"""
import os, sys, csv, io, json, math, zipfile, collections
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..'); sys.path.insert(0, HERE)
from pyproj import Transformer
from geo import wx, wz
GWRZ = os.path.join(ROOT, 'data', 'gwr', 'gwr_lu.zip'); OUT = os.path.join(ROOT, 'ort', 'hausnummern.json'); GDE = '1081'
T = Transformer.from_crs('EPSG:2056', 'EPSG:4326', always_xy=True)
def game(E, N): lo, la = T.transform(E, N); return float(wx(lo)), float(wz(la))

def main():
    from shapely.geometry import Polygon, Point, LineString
    zg = zipfile.ZipFile(GWRZ)
    with zg.open('gebaeude_batiment_edificio.csv') as fh:
        GEB = {int(r['EGID']) for r in csv.DictReader(io.TextIOWrapper(fh, 'utf-8'), delimiter='\t') if r['GGDENR'] == GDE and r['EGID'].isdigit()}
    EIN = collections.defaultdict(list)
    with zg.open('eingang_entree_entrata.csv') as fh:
        for r in csv.DictReader(io.TextIOWrapper(fh, 'utf-8'), delimiter='\t'):
            if r['EGID'].isdigit() and int(r['EGID']) in GEB and r['DKODE'] and r['DEINR']: EIN[int(r['EGID'])].append(r)
    H = json.load(open(os.path.join(ROOT, 'ort', 'beromuenster.json'))); out = []; n_ein = n_ohne = 0
    for key, L in H['haeuser'].items():
        ix, iz = map(int, key.split('_'))
        for h in L:
            eg = h[3]
            if eg not in EIN: continue
            if len(h) < 16 or not h[15]: n_ohne += len(EIN[eg]); continue
            ringe = [[(ix * 8000 + (h[1] + r[i]) / 10, iz * 8000 + (h[2] + r[i + 2]) / 10) for i in range(0, len(r), 3)] for r in h[15]]
            P = Polygon(ringe[0], ringe[1:]) if len(ringe[0]) >= 3 else None
            if P is None: continue
            gesehen = set()
            for e in EIN[eg]:
                n_ein += 1; nr = e['DEINR'].strip()
                if (nr, e['STRNAME']) in gesehen: continue
                ex, ez = game(float(e['DKODE']), float(e['DKODN'])); best = None
                for R in ringe:
                    for k in range(len(R)):
                        (ax, az), (qx, qz) = R[k], R[(k + 1) % len(R)]; Lk = math.hypot(qx - ax, qz - az)
                        if Lk < 1.6: continue
                        ux, uz = (qx - ax) / Lk, (qz - az) / Lk; s = (ex - ax) * ux + (ez - az) * uz; d = LineString([(ax, az), (qx, qz)]).distance(Point(ex, ez))
                        if -.3 <= s <= Lk + .3 and d < 3 and (best is None or d < best[0]): best = (d, ax, az, ux, uz, Lk, min(max(s, .65), Lk - .65))
                if not best: continue
                _, ax, az, ux, uz, Lk, s = best
                nx, nz = -uz, ux
                if P.contains(Point(ax + ux * s + nx * .3, az + uz * s + nz * .3)): nx, nz = -nx, -nz      # Normale nach aussen
                sp = s + .95 if s + .95 <= Lk - .2 else s - .95                                              # Schild neben der Tür
                out.append([round(ax + ux * sp + nx * .03, 2), round(az + uz * sp + nz * .03, 2), round(nx, 3), round(nz, 3), nr]); gesehen.add((nr, e['STRNAME']))
    json.dump(dict(v=1, gemeinde='Beromünster (BFS 1081)',
                   quelle='Hausnummer und Lage des Eingangs: GWR Kanton Luzern (BFS, freie Nutzung mit Quellenangabe); Wand: gemessener Grundriss swissBUILDINGS3D. Schild genähert (pipeline/hausnummern.py)',
                   felder='nummern[] = [x, z, Normale x, Normale z, Hausnummer]; Schild 0,95 m neben der Türmitte, 1,9 m über Boden', nummern=out),
              open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('Eingänge mit Nummer', n_ein, '| Schilder', len(out), '| Häuser ohne Grundriss (Eingänge)', n_ohne)

if __name__ == '__main__': main()
