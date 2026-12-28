"""Gemeinsame Regeln für Bäume aus OpenStreetMap (baeume_osm.py, baeume_grenze.py): Nadelbaum, Zahlen aus Tags, genäherte Höhe."""
import re
NADEL = {'abies', 'picea', 'pinus', 'larix', 'taxus', 'cedrus', 'thuja', 'pseudotsuga', 'juniperus', 'sequoiadendron', 'sequoia',
         'tsuga', 'chamaecyparis', 'cupressus', 'metasequoia', 'taxodium', 'cryptomeria', 'araucaria', 'ginkgo_no'}


def zahl(s, lo, hi):
    if not s: return 0
    m = re.match(r'\s*([0-9]+(?:[.,][0-9]+)?)\s*(m|cm)?\s*$', s)
    if not m: return 0
    v = float(m.group(1).replace(',', '.')) / (100 if m.group(2) == 'cm' else 1)
    return v if lo <= v <= hi else 0


def nadel(t):
    if t.get('leaf_type') == 'needleleaved': return 1
    if t.get('leaf_type') == 'broadleaved': return 0
    for k in ('genus', 'species', 'genus:la', 'species:la'):
        v = (t.get(k) or '').strip().lower().split(' ')[0]
        if v in NADEL: return 1
    return 0




def hoehe(t, n, oid):
    """Höhe aus height (2 bis 40 m), sonst genähert nach denotation, Nadelbaum 3 m mehr, je Baum 85 bis 115 % (fest aus der OSM-Nummer)."""
    h = zahl(t.get('height'), 2, 40)
    if h: return h
    d = t.get('denotation', ''); h = 20 if d in ('natural_monument', 'landmark') else 14 if d == 'park' else 12 if d in ('avenue', 'urban') else 11
    return (h + 3 * n) * (.85 + .3 * ((oid * 2654435761) % 1000) / 999)
