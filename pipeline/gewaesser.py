"""Bäche, Flüsse und Gräben der Gemeinde Beromünster und Umgebung -> ort/gewaesser.json

Quelle: OpenStreetMap (lokaler Schweiz-Auszug data/ch.osm.pbf, ODbL), waterway=river/stream/canal/ditch/drain als Linien.
Die Regionsdateien enthalten nur Wasserflächen (ab 120 m²); offene Bachläufe fehlten bisher im Spiel.
  - Eingedolte Abschnitte (tunnel=*, covered=yes, location=underground) werden weggelassen.
  - Breite: OSM-Tag width, sonst genähert je Art (Fluss 5 m, Kanal 3 m, Bach 1,2 m, Graben 0,6 m).
  - Gebiet wie pipeline/umgebung_osm.py (8,14 bis 8,24 °E, 47,16 bis 47,25 °N).
Aufruf: python3 gewaesser.py
"""
import os, json, re
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..')
PBF = os.path.join(ROOT, 'data', 'ch.osm.pbf'); OUT = os.path.join(ROOT, 'ort', 'gewaesser.json')
LON0, LON1, LAT0, LAT1 = 8.14, 8.24, 47.16, 47.25
BREITE = {'river': 5.0, 'canal': 3.0, 'stream': 1.2, 'ditch': .6, 'drain': .6}   # genähert, wo OSM keine Breite führt

def breite(t, art):
    w = t.get('width')
    if w:
        m = re.match(r'^\s*([0-9]+(?:[.,][0-9]+)?)\s*(m)?\s*$', w)
        if m: return min(25., max(.3, float(m.group(1).replace(',', '.'))))
    return BREITE[art]

def main():
    import osmium
    out = []; n_tunnel = 0
    fp = osmium.FileProcessor(PBF).with_locations().with_filter(osmium.filter.KeyFilter('waterway'))
    for o in fp:
        art = o.tags.get('waterway')
        if art not in BREITE or not o.is_way(): continue
        try: pts = [(n.location.lon, n.location.lat) for n in o.nodes]
        except Exception: continue
        if len(pts) < 2 or not any(LON0 < a < LON1 and LAT0 < c < LAT1 for a, c in pts): continue
        t = dict(o.tags)
        if t.get('tunnel') or t.get('covered') == 'yes' or t.get('location') == 'underground': n_tunnel += 1; continue
        out.append(dict(id='w%d' % o.id, art=art, b=round(breite(t, art), 2), b_osm=bool(t.get('width')), name=t.get('name'), zeitweise=t.get('intermittent') == 'yes',
                        p=[[round((lo - 8.225) * 76300, 2), round(-(la - 46.81) * 111200, 2)] for lo, la in pts]))
    json.dump(dict(v=1, gebiet='Beromünster (BFS 1081) und Umgebung',
                   quelle='OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL), waterway=river/stream/canal/ditch/drain ohne eingedolte Abschnitte; Breite aus width, sonst genähert (pipeline/gewaesser.py)',
                   felder='linien[] = {art, b Breite m, b_osm (Breite aus OSM), name, zeitweise, p [[x, z], ...]}', linien=out),
              open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('Gewässer:', len(out), 'Linien, eingedolt weggelassen:', n_tunnel)

if __name__ == '__main__': main()
