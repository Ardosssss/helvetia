#!/usr/bin/env python3
"""Landesgrenze im Spiel (BORDER in src/a_core.js) aus swissBOUNDARIES3D (swisstopo, Landesgebiet Schweiz, offene Daten).

Bisher hatte die Grenze 145 Punkte (etwa 2 km genau): 539 km² Schweiz lagen ausserhalb (Klettgau, Ramsen, Teile von
Rheinfelden, Les Brenets …), 1074 km² Ausland innerhalb. Neu: äusserer Ring des Landesgebiets, vereinfacht auf TOL Meter
(Douglas-Peucker in Spielkoordinaten), Länge/Breite mit 4 Nachkommastellen (≈ 10 m). Die Enklaven Büsingen und Campione
bleiben innerhalb (ein Ring genügt dem Spiel).
Eingang: ../data/grenzen/x/swissBOUNDARIES3D_1_5_LV95_LN02.gpkg (aus data/grenzen/sb3d.gpkg.zip).
  cd pipeline && python3 grenze_genau.py [--schreiben]     (ohne --schreiben nur zählen)"""
import re, sys, json
import numpy as np, pyogrio, shapely
from pyproj import Transformer
from geo import wx, wz, lon_of, lat_of
TOL = 40
meta, fids, geom, fields = pyogrio.raw.read('../data/grenzen/x/swissBOUNDARIES3D_1_5_LV95_LN02.gpkg', layer='tlm_landesgebiet')
names = list(fields[list(meta['fields']).index('name')]); ch = shapely.force_2d(shapely.from_wkb(geom[names.index('Schweiz')]))
ring = np.asarray(max(ch.geoms, key=lambda g: g.area).exterior.coords)
lon, lat = Transformer.from_crs(2056, 4326, always_xy=True).transform(ring[:, 0], ring[:, 1])
p = shapely.Polygon(np.c_[wx(np.asarray(lon)), wz(np.asarray(lat))]).simplify(TOL)
c = np.asarray(p.exterior.coords)[:-1]
ll = [[round(float(lon_of(x)), 4), round(float(lat_of(z)), 4)] for x, z in c]
out = [ll[0]] + [q for a, q in zip(ll, ll[1:]) if q != a]
print('Punkte', len(out), 'Fläche km²', round(p.area / 1e6), 'Zeichen', len(json.dumps(out, separators=(',', ':'))))
if '--schreiben' in sys.argv:
    f = '../src/a_core.js'; t = open(f, encoding='utf8').read()
    t2 = re.sub(r'const BORDER = \[\[.*?\]\];', 'const BORDER = ' + json.dumps(out, separators=(',', ':')) + ';', t, count=1)
    assert t2 != t; open(f, 'w', encoding='utf8').write(t2); print('geschrieben:', f)
