#!/usr/bin/env python3
"""Echtes Orthofoto für die Fokusbilder: Gebäude an ihre wahre Lage, verdeckter Boden aufgefüllt.

Das 10-cm-Luftbild (SWISSIMAGE) ist kein senkrechtes Bild. Dächer liegen darin um k · Höhe über Boden versetzt
(k je 140-m-Feld gemessen, ort/neigung.json, pipeline/kamine_lidar.py). Neben jedem Haus liegt im Bild deshalb
Dach und Fassade auf dem Boden, und das Spiel legt dieses Bild auf das Gelände.

Verfahren (nur Gebäude; Bäume bleiben, wie sie im Bild sind):
  1. Gebäudehöhe über Boden aus der Punktwolke swissSURFACE3D 2026 (Klasse 6, höchster Punkt je 0,2-m-Zelle),
     Boden (Klasse 2) als Geländemodell. Umriss geschlossen und geglättet, Flächen unter 4 m² weg.
     Randzellen (oft Fassadenpunkte, zu tief) bekommen die Dachhöhe der Nachbarzellen.
  2. Dachpixel p: Farbe aus dem Bild an p + k · h(p). Fassaden fallen damit weg.
  3. Sichtbarkeit: Jedes Gebäudepixel überdeckt im Bild die Strecke p → p + k · h(p) (Fassade + Dach).
     Bodenpixel unter dieser Strecke sind im Bild verdeckt (Saum 0,4 m). Dachpixel, die ein höheres Nachbarhaus
     um mehr als 1 m überdeckt, werden aus dem eigenen Dach gefüllt.
  4. Verdeckter Boden: der nächste sichtbare Boden wird über die Lochkante gespiegelt (Rasen bleibt Rasen,
     Belag bleibt Belag; Struktur statt Verwischen), leicht weichgezeichnet. Gebäude liefern keine Farbe.
  5. Sichtbarer Boden bleibt Pixel für Pixel das Original.

Ausgabe: z/f_<name>_o.jpg; ort/fokus.json: datei = Orthofoto, datei_roh = Originalbild, ortho = true.
Das Spiel nimmt für ortho-Bilder keinen Bildversatz mehr (Dach liegt schon an der wahren Stelle).
Messende Skripte (Kamine, Solar, Mauern, Kleinbauten, Fokusobjekte) lesen weiter das Originalbild (datei_roh).
Nach einem neuen Lauf von fokus.py muss dieses Skript erneut laufen.

  cd pipeline && python3 orthofoto.py [name ...]      ohne Namen: alle Fokusbilder mit Punktwolke
"""
import os, sys, json, time
import numpy as np, cv2
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kamine_lidar import game
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
LID = os.path.join(ROOT, 'data', 'beromuenster', 'lidar')
Image.MAX_IMAGE_PIXELS = None
G = .2


def gelaende(gx, gz, z, c, fo, n):
    ix = np.clip(((gx - fo['x0']) / G).astype(int), 0, n - 1); iz = np.clip(((gz - fo['z0']) / G).astype(int), 0, n - 1)
    s = c == 2; T = np.full((n, n), np.nan, np.float32); k = (iz * n + ix)[s]; o = np.lexsort((z[s], k)); k = k[o]; f = np.r_[True, k[1:] != k[:-1]]
    T.flat[k[f]] = z[s][o][f]                                                     # tiefster Bodenpunkt je Zelle
    idx = ndimage.distance_transform_edt(np.isnan(T), return_distances=False, return_indices=True)
    return ndimage.uniform_filter(T[tuple(idx)], 9), ix, iz


def gebaeude(gx, gz, z, c, fo, n):
    T, ix, iz = gelaende(gx, gz, z, c, fo, n)
    s = c == 6; HB = np.full((n, n), -1., np.float32); np.maximum.at(HB, (iz[s], ix[s]), z[s] - T[iz[s], ix[s]])
    m = HB > 1.0
    m = ndimage.binary_closing(m, np.ones((3, 3)), iterations=2); m = ndimage.binary_fill_holes(m)
    lab, nl = ndimage.label(m); gr = ndimage.sum(m, lab, range(1, nl + 1)); m &= np.r_[False, gr >= 100][lab]     # >= 4 m²
    idx = ndimage.distance_transform_edt(~(HB > 1.0), return_distances=False, return_indices=True)
    HB = np.where(m, HB[tuple(idx)], 0).astype(np.float32)
    HB = np.where(m, ndimage.median_filter(HB, 3), 0)
    rand = m & ~ndimage.binary_erosion(m, np.ones((3, 3)), iterations=2)
    HB = np.where(rand, ndimage.grey_dilation(HB, size=(5, 5)), HB)
    HB = ndimage.grey_dilation(HB, size=(5, 5)) * (~m) + HB * m                   # Höhe über den Rand fortsetzen: glatte Kante
    return HB, m


def ortho(fo, ng):
    name = fo['name']; roh = fo.get('datei_roh', fo['datei'])
    I = np.asarray(Image.open(os.path.join(ROOT, roh)).convert('RGB')); W = I.shape[0]; px = (fo['x1'] - fo['x0']) / W
    d = np.load(os.path.join(LID, f'{name}.npz')); gx, gz = game(d['E'], d['N'])
    n = int(round((fo['x1'] - fo['x0']) / G))
    HB, m = gebaeude(gx, gz, d['z'].astype(np.float32), d['c'], fo, n)
    yy = ((np.arange(W) + .5) * px / G).astype(int).clip(0, n - 1); Hi = HB[yy][:, yy]
    Mi = cv2.GaussianBlur(cv2.resize(m.astype(np.float32), (W, W), interpolation=cv2.INTER_LINEAR), (0, 0), 1.6) > .5
    Hi = np.where(Mi, Hi, 0).astype(np.float32); B = Hi > 0
    kx = np.zeros((W, W), np.float32); kz = np.zeros((W, W), np.float32); zel = ng['zelle']
    for key, (a, b) in ng['k'].items():
        i, j = map(int, key.split('_')); sl = (slice(int(j * zel / px), int((j + 1) * zel / px)), slice(int(i * zel / px), int((i + 1) * zel / px))); kx[sl] = a; kz[sl] = b
    kx = cv2.GaussianBlur(kx, (0, 0), 60); kz = cv2.GaussianBlur(kz, (0, 0), 60)    # weicher Übergang zwischen den Feldern
    rr, cc = np.mgrid[0:W, 0:W].astype(np.float32)
    sc = cc + kx * Hi / px; sr = rr + kz * Hi / px
    Hw = np.full((W, W), -1, np.float32); br, bc = np.nonzero(B); hb = Hi[br, bc]; dx = kx[br, bc] * hb / px; dz = kz[br, bc] * hb / px
    N = int(np.ceil(np.abs(np.r_[dx, dz]).max())) + 2 if len(hb) else 1
    for f in np.linspace(0, 1, N):
        np.maximum.at(Hw, (np.clip(np.round(br + dz * f).astype(np.int32), 0, W - 1), np.clip(np.round(bc + dx * f).astype(np.int32), 0, W - 1)), hb * f)
    del rr, cc
    dach_sicht = B & (Hi >= Hw[np.clip(np.round(sr).astype(np.int32), 0, W - 1), np.clip(np.round(sc).astype(np.int32), 0, W - 1)] - 1.0)
    loch = (~B) & (Hw > .3)
    loch = cv2.dilate(loch.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))).astype(bool) & ~B
    O = cv2.remap(I, sc, sr, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT); del sc, sr
    unb = loch | cv2.dilate(B.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
    qi, qj = ndimage.distance_transform_edt(unb, return_distances=False, return_indices=True)
    hr, hc = np.nonzero(loch); q_r = qi[hr, hc]; q_c = qj[hr, hc]; del qi, qj
    m_r = np.clip(2 * q_r - hr, 0, W - 1); m_c = np.clip(2 * q_c - hc, 0, W - 1)
    ok = ~unb[m_r, m_c]; m_r = np.where(ok, m_r, q_r); m_c = np.where(ok, m_c, q_c)
    F = O.copy(); F[hr, hc] = I[m_r, m_c]; Fb = cv2.GaussianBlur(F, (0, 0), .8); F[hr, hc] = Fb[hr, hc]
    O = np.where(loch[..., None], F, O)
    O = np.where(((~B) & ~loch)[..., None], I, O)
    dl = (B & ~dach_sicht).astype(np.uint8)
    if dl.any(): O = cv2.inpaint(O, dl, 4, cv2.INPAINT_TELEA)
    aus = f'z/f_{name}_o.jpg'
    Image.fromarray(O).save(os.path.join(ROOT, aus), quality=88, optimize=True)
    return aus, roh, dict(gebaeude=round(float(B.mean()), 3), boden_verdeckt=round(float(loch.mean()), 3), dach_verdeckt=round(float(dl.mean()), 4))


def main():
    FJ = os.path.join(ROOT, 'ort', 'fokus.json'); L = json.load(open(FJ)); NG = json.load(open(os.path.join(ROOT, 'ort', 'neigung.json')))['bilder']
    namen = sys.argv[1:] or [b['name'] for b in L['bilder'] if os.path.exists(os.path.join(LID, b['name'] + '.npz'))]
    for b in L['bilder']:
        if b['name'] not in namen: continue
        if b['name'] not in NG: print(b['name'], 'ohne Bildversatz, übersprungen'); continue
        t = time.time(); aus, roh, st = ortho(b, NG[b['name']])
        b['datei'] = aus; b['datei_roh'] = roh; b['ortho'] = True
        print(b['name'], aus, st, int(time.time() - t), 's')
    json.dump(L, open(FJ, 'w'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
