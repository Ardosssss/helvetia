#!/usr/bin/env python3
"""Standorte von Bahnhofsuhren aus OpenStreetMap (ODbL): amenity=clock, Anzeige nicht digital, bis 80 m von einem Bahnhof/Haltepunkt (railway=station|halt).
Nahe beieinanderliegende Treffer (unter 1,5 m, z. B. zwei Anzeigen an derselben Uhr) werden zu einem Standort zusammengelegt.
Aufruf: PBF=<Auszug> python3 bahnuhr.py -> ../media/bahnuhr.json: [[x, z], ...] Weltkoordinaten (siehe geo.py)."""
import json, math, os, sys
import osmium
from geo import wx, wz
HIER = os.path.dirname(os.path.abspath(__file__))

class Sammler(osmium.SimpleHandler):
    def __init__(self): super().__init__(); self.uhren, self.halte = [], []
    def node(self, n):
        if not n.location.valid(): return
        t = n.tags
        if t.get('amenity') == 'clock' and t.get('display') != 'digital': self.uhren.append((wx(n.location.lon), wz(n.location.lat)))
        if t.get('railway') in ('station', 'halt'): self.halte.append((wx(n.location.lon), wz(n.location.lat)))

def main():
    s = Sammler(); s.apply_file(os.environ['PBF'])
    grid = {}
    for x, z in s.halte: grid.setdefault((int(x // 200), int(z // 200)), []).append((x, z))
    roh = []
    for x, z in s.uhren:
        best = None
        for gx in range(int(x // 200) - 1, int(x // 200) + 2):
            for gz in range(int(z // 200) - 1, int(z // 200) + 2):
                for hx, hz in grid.get((gx, gz), []):
                    d = math.hypot(hx - x, hz - z)
                    if d < 80 and (best is None or d < best): best = d
        if best is not None: roh.append((round(x, 1), round(z, 1)))
    out = []
    for x, z in roh:
        if any(math.hypot(x - ox, z - oz) < 1.5 for ox, oz in out): continue
        out.append((x, z))
    json.dump([list(p) for p in out], open(os.path.join(HIER, '..', 'media', 'bahnuhr.json'), 'w'), separators=(',', ':'))
    print(len(s.uhren), 'Uhren,', len(roh), 'nahe Bahnhof,', len(out), 'nach Zusammenlegung')

if __name__ == '__main__': main()
