"""Land eines Punktes für Fahnen (faehren.py, fahnen.py): laender(pbf) -> f(lon, lat) = 'CH', 'LI', 'DE', 'FR', 'IT' oder 'AT'.

Schweiz und Liechtenstein nach ihrer Landesfläche aus OSM (Relation mit ISO3166-1, admin_level=2, ODbL). Die Flächen der Nachbarländer sind im Auszug mit Randzone
nicht geschlossen; für sie gilt die Lage (genähert, nur in der Randzone rund um die Schweiz richtig):
Italien südlich 46,5 Grad ausser westlich 7,2 Grad (dort nur südlich 45,87 und östlich 6,87 Grad: Aostatal) und in Livigno (östlich 9,9 und südlich 46,64 Grad) und im Vinschgau (östlich 10,35 und südlich 46,86 Grad);
Frankreich westlich 7,2 Grad und westlich des Rheins unterhalb von Basel; Österreich östlich 9,53 Grad südlich 47,52 Grad und um Bregenz; sonst Deutschland.
"""
import osmium
from shapely.geometry import Point, Polygon
from shapely.ops import unary_union
from shapely.prepared import prep

def lage(lon, lat):
    if lon < 7.2: return 'IT' if lat < 45.87 and lon > 6.87 else 'FR'
    if lat < 46.5 or lon > 9.9 and lat < 46.64 or lon > 10.35 and lat < 46.86: return 'IT'
    if lat > 47.4 and lon < 7.589 - (lat - 47.59) * .6: return 'FR'
    if lon > 9.53 and lat < 47.52 or lon > 9.735 and lat < 47.59: return 'AT'
    return 'DE'

def laender(pbf):
    F = {'CH': [], 'LI': []}
    filt = osmium.filter.TagFilter(('ISO3166-1', 'CH'), ('ISO3166-1', 'LI'))
    for o in osmium.FileProcessor(pbf).with_areas(filt).with_filter(filt):
        if o.is_area() and o.tags.get('admin_level') == '2':
            F[o.tags.get('ISO3166-1')] += [Polygon([(n.lon, n.lat) for n in r], [[(n.lon, n.lat) for n in i] for i in o.inner_rings(r)]).buffer(0) for r in o.outer_rings()]
    assert F['CH'], 'Landesgrenze der Schweiz fehlt im Auszug'
    P = {k: prep(unary_union(v)) for k, v in F.items() if v}
    def f(lon, lat):
        p = Point(lon, lat)
        for k, v in P.items():
            if v.contains(p): return k
        return lage(lon, lat)
    return f

if __name__ == '__main__':                                 # Probe an bekannten Orten
    import sys
    f = laender(sys.argv[1])
    for soll, n, lon, lat in [('CH', 'Bern', 7.44, 46.95), ('LI', 'Vaduz', 9.52, 47.14), ('DE', 'Konstanz', 9.173, 47.664), ('DE', 'Weil', 7.612, 47.594), ('FR', 'Saint-Louis', 7.561, 47.588),
                              ('FR', 'Évian', 6.59, 46.40), ('FR', 'Chamonix', 6.87, 45.923), ('IT', 'Courmayeur', 6.972, 45.79), ('IT', 'Como', 9.08, 45.81), ('IT', 'Domodossola', 8.29, 46.115),
                              ('AT', 'Feldkirch', 9.60, 47.237), ('AT', 'Bregenz', 9.747, 47.503), ('DE', 'Lindau', 9.683, 47.546), ('IT', 'Mals', 10.546, 46.69), ('AT', 'Nauders', 10.50, 46.89),
                              ('CH', 'Diessenhofen', 8.748, 47.689), ('DE', 'Büsingen', 8.69, 47.697), ('IT', 'Livigno', 10.135, 46.538), ('IT', 'Campione', 8.971, 45.97), ('CH', 'Müstair', 10.445, 46.626),
                              ('FR', 'Mulhouse', 7.34, 47.75), ('AT', 'Lustenau', 9.66, 47.43), ('IT', 'Chiavenna', 9.40, 46.32), ('DE', 'Waldshut', 8.22, 47.623)]:
        g = f(lon, lat); print('ok ' if g == soll else 'FALSCH', n, g, '' if g == soll else 'soll ' + soll)
