"""OpenStreetMap-Auszug für die Umgebung der Gemeinde Beromünster (lokaler Schweiz-Auszug data/ch.osm.pbf, ODbL):
Pools, Spielplätze samt Geräten, Hecken, Gebüsch, Obstgärten, Gärten, Einzelbäume. Ergebnis: data/beromuenster/osm_umgebung.json (Cache)."""
import os, json, time, osmium
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); PBF = os.path.join(ROOT, 'data', 'ch.osm.pbf'); OUT = os.path.join(ROOT, 'data', 'beromuenster', 'osm_umgebung.json')
LON0, LON1, LAT0, LAT1 = 8.14, 8.24, 47.16, 47.25
def gx(lon): return round((lon - 8.225) * 76300, 2)
def gz(lat): return round(-(lat - 46.81) * 111200, 2)
def inbox(lon, lat): return LON0 < lon < LON1 and LAT0 < lat < LAT1
def art(t):
    if t.get('leisure') in ('swimming_pool', 'playground', 'garden', 'pitch', 'park'): return 'leisure=' + t['leisure']
    if 'playground' in t: return 'playground=' + t['playground']
    if t.get('natural') in ('scrub', 'tree_row', 'tree', 'wood', 'shrubbery'): return 'natural=' + t['natural']
    if t.get('barrier') == 'hedge': return 'barrier=hedge'
    if t.get('landuse') in ('orchard', 'grass', 'flowerbed', 'allotments', 'vineyard'): return 'landuse=' + t['landuse']
    if t.get('amenity') in ('bench', 'shelter') or t.get('leisure') == 'picnic_table': return 'amenity=' + t.get('amenity', 'picnic_table')
    return None
def main():
    if os.path.exists(OUT) and os.path.getmtime(OUT) > os.path.getmtime(PBF): print('Cache aktuell'); return
    t0 = time.time(); out = []
    fp = osmium.FileProcessor(PBF).with_locations().with_filter(osmium.filter.KeyFilter('leisure', 'playground', 'natural', 'barrier', 'landuse', 'amenity'))
    for o in fp:
        a = art(o.tags)
        if not a: continue
        tags = {k: v for k, v in o.tags if k in ('leisure', 'playground', 'natural', 'barrier', 'landuse', 'amenity', 'location', 'indoor', 'covered', 'access', 'leaf_type', 'species', 'genus', 'height', 'name', 'surface', 'min_age', 'max_age', 'swimming_pool', 'denotation')}
        if o.is_node():
            if not o.location.valid() or not inbox(o.location.lon, o.location.lat): continue
            out.append({'t': 'n', 'id': o.id, 'a': a, 'tags': tags, 'p': [gx(o.location.lon), gz(o.location.lat)]})
        elif o.is_way():
            try: pts = [(n.location.lon, n.location.lat) for n in o.nodes]
            except Exception: continue
            if not pts or not any(inbox(*q) for q in pts): continue
            out.append({'t': 'w', 'id': o.id, 'a': a, 'tags': tags, 'zu': o.is_closed(), 'p': [[gx(lo), gz(la)] for lo, la in pts]})
    json.dump(out, open(OUT, 'w'), ensure_ascii=False); print('OSM-Umgebung:', len(out), 'Objekte in', round(time.time() - t0), 's')
if __name__ == '__main__': main()
