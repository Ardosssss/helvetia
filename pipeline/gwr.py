"""Gebaeude- und Wohnungsregister (BFS, OGD): Gebaeudeklasse, Bauperiode und Geschosszahl je EGID.
Quelle: https://public.madd.bfs.admin.ch/<ch|kanton>.zip, Ergebnis ../data/gwr.pkl fuer regions.py,
dazu ../data/gwr_xy.npz (EGID mit Koordinate LV95) zum Aufteilen zusammengefasster Haeuserbloecke."""
import csv, io, os, pickle, sys, zipfile
import numpy as np
from geo import fetch
D = '../data/gwr/'; os.makedirs(D, exist_ok=True)
out = {}; XY = []
for k in (sys.argv[1:] or ['ch']):        # ch = ganze Schweiz (rund 950 MB), einzelne Kantone: lu be ...
    z = D + f'gwr_{k}.zip'
    if not os.path.exists(z) and fetch(f'https://public.madd.bfs.admin.ch/{k}.zip', z, timeout=600) is None: sys.exit(f'Download {k} fehlgeschlagen')
    with zipfile.ZipFile(z).open('gebaeude_batiment_edificio.csv') as fh:
        for r in csv.DictReader(io.TextIOWrapper(fh, 'utf-8'), delimiter='\t'):
            try: e = int(r['EGID'])
            except ValueError: continue
            num = lambda s: int(s) if s.isdigit() else 0
            out[e] = (num(r['GKLAS']), num(r['GBAUP']), min(31, num(r['GASTW'])), num(r['GBAUJ']))
            try:
                if r['GSTAT'] in ('', '1004') and r['GKODE'] and r['GKODN']: XY.append((e, float(r['GKODE']), float(r['GKODN'])))
            except ValueError: pass
pickle.dump(out, open('../data/gwr.pkl', 'wb'), protocol=4)
a = np.array(XY, dtype=np.float64); np.savez_compressed('../data/gwr_xy.npz', egid=a[:, 0].astype(np.int64), e=a[:, 1], n=a[:, 2])
print(len(out), 'Gebaeude')
