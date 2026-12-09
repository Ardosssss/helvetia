#!/usr/bin/env python3
"""Strassenmöblierung der Gemeinde Beromünster aus OpenStreetMap (lokaler Auszug data/ch.osm.pbf, ODbL) -> ort/moebel.json

Lage aus OSM (belegt), Form und Farbe genähert (Schweizer Normalausführung):
  Strassenlampen (highway=street_lamp; Mastfuss bzw. Wandarm nach support/lamp_mount, Höhe nach height), Hydranten (emergency=fire_hydrant,
  Farbe nach colour, sonst rot), Abfalleimer (amenity=waste_basket), Briefkästen (amenity=post_box), Bushaltestellen (highway=bus_stop, Name),
  Signale «Kein Vortritt» und «Stop» (highway=give_way/stop), Leitungsmasten und Strommasten (power=pole/tower) mit Leitungen (power=line/minor_line).
Liegt ein Punkt auf der Fahrbahn (Strassen der Spielregionen r/*.json), wird er an den Fahrbahnrand gerückt; Signale stehen rechts der Fahrtrichtung zur Kreuzung.

  cd pipeline && python3 strassenmoebel.py
"""
import os, sys, json, math, zipfile, csv, io
import numpy as np
import osmium
from shapely.geometry import Point, LineString
from shapely.strtree import STRtree
from pyproj import Transformer
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geo import wx, wz
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
OSMF = os.path.join(ROOT, 'data', 'ch.osm.pbf')
TW = Transformer.from_crs(2056, 4326, always_xy=True)

# Gebiet: GWR-Gebäude der Gemeinde 1081 plus 300 m
with zipfile.ZipFile(os.path.join(ROOT, 'data', 'gwr', 'gwr_lu.zip')) as z, z.open('gebaeude_batiment_edificio.csv') as fh:
    P = [TW.transform(float(r['GKODE']), float(r['GKODN'])) for r in csv.DictReader(io.TextIOWrapper(fh, 'utf-8'), delimiter='\t') if r['GGDENR'] == '1081' and r['GKODE']]
lo0, lo1 = min(p[0] for p in P) - .004, max(p[0] for p in P) + .004; la0, la1 = min(p[1] for p in P) - .003, max(p[1] for p in P) + .003
X0, X1, Z0, Z1 = wx(lo0), wx(lo1), wz(la1), wz(la0)
inn = lambda lo, la: lo0 <= lo <= lo1 and la0 <= la <= la1

# Strassen der Spielregionen (Mittellinie, Breite)
STR, BR = [], []
for ix in range(math.floor(X0 / 8000), math.floor(X1 / 8000) + 1):
    for iz in range(math.floor(Z0 / 8000), math.floor(Z1 / 8000) + 1):
        f = os.path.join(ROOT, 'r', f'{ix}_{iz}.json')
        if not os.path.exists(f): continue
        for a in json.load(open(f)).get('roads', []):
            pts = [(ix * 8000 + a[6 + 2 * k] / 10, iz * 8000 + a[7 + 2 * k] / 10) for k in range((len(a) - 6) // 2)]
            if len(pts) >= 2: STR.append(LineString(pts)); BR.append(a[3] / 10)
tree = STRtree(STR)
def strasse(x, z, r=12):
    """nächste Strasse: (Abstand zur Mittellinie, Breite, Fusspunkt, Richtung, Linie)"""
    best = None
    for j in tree.query(Point(x, z).buffer(r)):
        L = STR[j]; d = L.distance(Point(x, z))
        if best is None or d < best[0]:
            s = L.project(Point(x, z)); q = L.interpolate(s); q2 = L.interpolate(min(L.length, s + .5)); q1 = L.interpolate(max(0, s - .5))
            t = np.array([q2.x - q1.x, q2.y - q1.y]); t /= (np.linalg.norm(t) or 1); best = (d, BR[j], np.array([q.x, q.y]), t, L, s)
    return best
def frei(x, z, abstand=.5):
    """Punkt von jeder Fahrbahn wegrücken (Kreuzungen: mehrere Strassen), höchstens 4 Durchgänge"""
    for _ in range(4):
        bew = False
        for j in tree.query(Point(x, z).buffer(15)):
            L = STR[j]; w = BR[j]; d = L.distance(Point(x, z))
            if d < w / 2 + abstand - .05:
                q = L.interpolate(L.project(Point(x, z))); v = np.array([x - q.x, z - q.y]); n = np.linalg.norm(v)
                if n < .01: s_ = L.project(Point(x, z)); q2 = L.interpolate(min(L.length, s_ + .5)); v = np.array([-(q2.y - q.y), q2.x - q.x]); n = np.linalg.norm(v) or 1
                p = np.array([q.x, q.y]) + v / n * (w / 2 + abstand); x, z = float(p[0]), float(p[1]); bew = True
        if not bew: break
    return x, z
def an_rand(x, z, abstand=.5):
    """Punkt auf der Fahrbahn: an den näheren Fahrbahnrand rücken"""
    st = strasse(x, z)
    if not st or st[0] > st[1] / 2 + .2: return x, z, st
    d, w, q, t, L, s = st; n = np.array([-t[1], t[0]]); sg = 1 if np.dot(np.array([x, z]) - q, n) >= 0 else -1
    p = q + n * sg * (w / 2 + abstand); return float(p[0]), float(p[1]), st

out = {'v': 1, 'quellen': '© OpenStreetMap-Mitwirkende (ODbL), lokaler Auszug data/ch.osm.pbf; Strassen der Spielregionen. Form und Farbe genähert.',
       'felder': 'lampen [x, z, Art 0 Mast/1 Wandarm, Höhe m]; hydranten [x, z, Farbe]; abfall [x, z]; post [x, z]; halt [x, z, Winkel, Name]; signale [x, z, Winkel, 0 Kein Vortritt/1 Stop]; masten [x, z, Höhe, 0 Holz/1 Stahlgitter]; leitungen [[x, z, Höhe], ...] je Leitung',
       'lampen': [], 'hydranten': [], 'abfall': [], 'post': [], 'halt': [], 'signale': [], 'masten': [], 'leitungen': []}
mast_h = {}
def zahl(v, d):
    try: return float(str(v).replace('m', '').strip())
    except Exception: return d
for o in osmium.FileProcessor(OSMF).with_filter(osmium.filter.KeyFilter('highway', 'emergency', 'amenity', 'power')):
    if not o.is_node(): continue
    lo, la = o.location.lon, o.location.lat
    if not inn(lo, la): continue
    t = o.tags; x, z = wx(lo), wz(la)
    if t.get('highway') == 'street_lamp':
        wand = t.get('support') == 'wall_mounted' or t.get('lamp_mount') == 'wall_mounted'
        if not wand: x, z, _ = an_rand(x, z, .6)
        if not wand: x, z = frei(x, z, .6)
        out['lampen'].append([round(x, 1), round(z, 1), 1 if wand else 0, round(min(12, zahl(t.get('height'), 4.5 if wand else 6.0)), 1)])
    elif t.get('emergency') == 'fire_hydrant' and t.get('fire_hydrant:type', 'pillar') == 'pillar':
        x, z, _ = an_rand(x, z, .5); x, z = frei(x, z, .5); out['hydranten'].append([round(x, 1), round(z, 1), t.get('colour', '')])
    elif t.get('amenity') == 'waste_basket': x, z, _ = an_rand(x, z, .4); x, z = frei(x, z, .4); out['abfall'].append([round(x, 1), round(z, 1)])
    elif t.get('amenity') == 'post_box': x, z, _ = an_rand(x, z, .4); x, z = frei(x, z, .4); out['post'].append([round(x, 1), round(z, 1)])
    elif t.get('highway') == 'bus_stop':
        st = strasse(x, z, 25)
        if st:
            d, w, q, tt, L, s = st; n = np.array([-tt[1], tt[0]]); sg = 1 if np.dot(np.array([x, z]) - q, n) >= 0 else -1; p = q + n * sg * (w / 2 + .9)
            p = frei(float(p[0]), float(p[1]), .9)
            out['halt'].append([round(float(p[0]), 1), round(float(p[1]), 1), round(math.atan2(-n[0] * sg, -n[1] * sg), 2), t.get('name', '')])
    elif t.get('highway') in ('give_way', 'stop'):
        st = strasse(x, z, 15)
        if not st: continue
        d, w, q, tt, L, s = st; ende = 0 if s < L.length / 2 else L.length                # Kreuzung: das nähere Ende der Strasse
        k = L.interpolate(ende); dr = np.array([k.x - q[0], k.y - q[1]]); dl = np.linalg.norm(dr)
        if dl < .5: dr = tt * (1 if ende else -1); dl = 1
        dr /= dl; rechts = np.array([-dr[1], dr[0]]); p = q + rechts * (w / 2 + .7)        # rechts der Fahrtrichtung zur Kreuzung
        p = frei(float(p[0]), float(p[1]), .7)
        out['signale'].append([round(float(p[0]), 1), round(float(p[1]), 1), round(math.atan2(-dr[0], -dr[1]), 2), 1 if t['highway'] == 'stop' else 0])
    elif t.get('power') in ('pole', 'tower'):
        h = zahl(t.get('height'), 10.0 if t['power'] == 'pole' else 32.0); mast_h[o.id] = h
        out['masten'].append([round(x, 1), round(z, 1), round(h, 1), 1 if t['power'] == 'tower' else 0])

# Leitungen: Wege power=line/minor_line, Höhe je Knoten vom Mast (ohne Mast 9 m)
for w in osmium.FileProcessor(OSMF).with_locations().with_filter(osmium.filter.KeyFilter('power')):
    if not w.is_way() or w.tags.get('power') not in ('line', 'minor_line'): continue
    pts = []
    for n in w.nodes:
        if not n.location.valid(): continue
        lo, la = n.location.lon, n.location.lat
        pts.append([round(wx(lo), 1), round(wz(la), 1), round(mast_h.get(n.ref, 9.0 if w.tags['power'] == 'minor_line' else 30.0) - .6, 1)])
    if len(pts) >= 2 and any(X0 <= p[0] <= X1 and Z0 <= p[1] <= Z1 for p in pts):
        out['leitungen'].append(pts)
json.dump(out, open(os.path.join(ROOT, 'ort', 'moebel.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print({k: len(v) for k, v in out.items() if isinstance(v, list)})
