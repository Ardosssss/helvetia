"""glb-Dateien verkleinern: Eckfarben (COLOR_0, bei Helvetia die Bereichsbits 0/1 je Kanal) als normierte Bytes, Normalen als normierte vorzeichenbehaftete Bytes.

Farben: für die Bereiche verlustfrei (0 -> 0, 1 -> 255). Normalen: Richtung auf 1/127 genau (unter 0,5°), mit KHR_mesh_quantization und 4 Bytes Abstand je Ecke wie im glTF-Standard.
Das Spiel liest beides (glbLesen und glbBereich in src/mensch.js). Spart je Ecke 12 Bytes (Farben aus 32 Bit) bzw. 4 Bytes (aus 16 Bit) und 8 Bytes bei den Normalen.
Ohne Blender lauffähig: python3 glb_klein.py datei.glb [...]. bau.statisch_exportieren und mensch.py rufen es nach dem Export auf.
"""
import json, struct, sys


def verkleinern(pfad):
    """Wandelt COLOR_0 (Gleitkomma oder 16 Bit) in normierte Bytes und NORMAL (Gleitkomma) in normierte Bytes um und schreibt die Datei neu. Rückgabe: gesparte Bytes."""
    b = open(pfad, 'rb').read()
    if b[:4] != b'glTF': raise ValueError('kein glb: ' + pfad)
    o, js, bin_ = 12, None, b''
    while o + 8 <= len(b):
        n, t = struct.unpack_from('<II', b, o)
        if t == 0x4E4F534A: js = json.loads(b[o + 8:o + 8 + n])
        elif t == 0x004E4942: bin_ = b[o + 8:o + 8 + n]
        o += 8 + n
    acc, bv = js['accessors'], js['bufferViews']
    art = {}                                                                                    # Accessor -> 'farbe' oder 'normale'
    for m in js['meshes']:
        for pr in m['primitives']:
            A = pr['attributes']
            if 'COLOR_0' in A and acc[A['COLOR_0']]['componentType'] in (5126, 5123): art[A['COLOR_0']] = 'farbe'
            if 'NORMAL' in A and acc[A['NORMAL']]['componentType'] == 5126 and acc[A['NORMAL']]['type'] == 'VEC3': art[A['NORMAL']] = 'normale'
    if not art: return 0
    nutzer = {}
    for i, a in enumerate(acc): nutzer.setdefault(a.get('bufferView'), []).append(i)
    sicht = {}
    for i in art:
        v = acc[i]['bufferView']
        if len(nutzer[v]) != 1 or acc[i].get('byteOffset', 0) or bv[v].get('byteStride'): raise ValueError('geteilte oder verschränkte Sicht in ' + pfad)
        sicht[v] = i
    neu = bytearray()
    for k, v in enumerate(bv):
        while len(neu) % 4: neu.append(0)                                                       # jede Sicht auf 4 Bytes ausgerichtet
        d = bin_[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
        if k in sicht:
            a = acc[sicht[k]]
            if art[sicht[k]] == 'farbe':
                if a['componentType'] == 5126: w = [x for x in struct.unpack('<%df' % (len(d) // 4), d)]
                else: w = [x / 65535 for x in struct.unpack('<%dH' % (len(d) // 2), d)]
                d = bytes(max(0, min(255, round(x * 255))) for x in w); a['componentType'] = 5121; a['normalized'] = True
                for g in ('min', 'max'): a.pop(g, None)
            else:
                w = struct.unpack('<%df' % (len(d) // 4), d); q = bytearray()
                for e in range(0, len(w), 3):
                    x, y, z = w[e:e + 3]; l = (x * x + y * y + z * z) ** .5 or 1
                    q += struct.pack('<bbbb', *(max(-127, min(127, round(c / l * 127))) for c in (x, y, z)), 0)
                d = bytes(q); a['componentType'] = 5120; a['normalized'] = True; v['byteStride'] = 4
                for g in ('min', 'max'): a.pop(g, None)
        v['byteOffset'] = len(neu); v['byteLength'] = len(d); neu += d
    while len(neu) % 4: neu.append(0)
    js['buffers'][0]['byteLength'] = len(neu)
    if any(t == 'normale' for t in art.values()):
        for f in ('extensionsUsed', 'extensionsRequired'):
            if 'KHR_mesh_quantization' not in js.setdefault(f, []): js[f].append('KHR_mesh_quantization')
    j = json.dumps(js, separators=(',', ':')).encode()
    j += b' ' * ((4 - len(j) % 4) % 4)
    aus = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(j) + 8 + len(neu)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(neu), 0x004E4942) + bytes(neu)
    open(pfad, 'wb').write(aus)
    return len(b) - len(aus)


if __name__ == '__main__':
    for p in sys.argv[1:]: print(p, 'gespart', verkleinern(p), 'Bytes')
