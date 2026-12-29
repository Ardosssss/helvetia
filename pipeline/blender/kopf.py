"""Kopf der Menschenfigur als Abstandsfunktion (eigene Arbeit): Schädel, Jochbeine, Brauenbogen, Augenhöhlen, Nase, Lippen, Kinn, Ohren und Haar als glatt verschmolzene Ellipsoide und Kapseln.

mensch.py baut daraus die Haut (koerper) und zieht nach dem Reduzieren jede Ecke des Kopfs wieder genau auf diese Form (aufziehen). Die Farbgrenzen (Lidspalt, Iris, Brauen, Lippen, Haaransatz) sind
Regeln auf derselben Form (bereich_kopf). Masse in Metern, Spielachsen (y oben, +z vorn, +x links der Figur); Proportionen nach üblichen Mittelwerten für Erwachsene (Kopfhöhe um 22,5 cm, Breite um 15 cm,
Augen auf halber Höhe, Nase und Ohren zwischen Brauen und Nasengrund). lang = Figur mit langen Haaren: schmalerer Kiefer, flacherer Brauenbogen, vollere Lippen."""
import math
import numpy as np

AUGE_X, AUGE_Y = .0315, 1.7415


def ell(P, c, r):
    q = (P - np.array(c)) / np.array(r); k0 = np.linalg.norm(q, axis=-1); k1 = np.linalg.norm(q / np.array(r), axis=-1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-9)


def kapsel(P, a, b, ra, rb):
    a, b = np.array(a), np.array(b); ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(P - a - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)


def vereint(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)      # glatte Vereinigung
def ohne(a, b, k): h = np.clip(.5 - .5 * (a + b) / k, 0, 1); return a + (-b - a) * h + k * h * (1 - h)          # glatt abziehen
def stufe(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


# Haaransatz: Höhe über dem Winkel um den Kopf (0 vorn, pi hinten)
ANSATZ = np.array([(0, 1.803), (.35, 1.806), (.65, 1.807), (.86, 1.797), (1.02, 1.776), (1.15, 1.753), (1.26, 1.736), (1.34, 1.738), (1.46, 1.766), (1.60, 1.776), (1.80, 1.775), (1.97, 1.762), (2.12, 1.735), (2.35, 1.700), (2.7, 1.678), (3.1416, 1.672)])


def ansatz(P):
    """> 0 im Haar (Höhe über dem Haaransatz, Meter)."""
    x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]; w = np.arctan2(x, z + .004); return y - np.interp(w, ANSATZ[:, 0], ANSATZ[:, 1])


def haut(P, lang):
    Q = P.copy(); Q[..., 0] = np.abs(Q[..., 0]); b = .93 if lang else 1.0                                         # spiegelgleich
    d = ell(Q, (0, 1.762, -.012), (.0755, .087, .0955))                                                          # Hirnschädel
    d = vereint(d, ell(Q, (0, 1.712, .028), (.060 * b, .078, .062)), .035)                                         # Gesicht
    d = vereint(d, ell(Q, (0, 1.667, .020), (.0535 * b, .034, .056)), .022)                                        # Kiefer
    d = vereint(d, ell(Q, (0, 1.6425, .0665), (.0205 * b, .0145, .0165)), .022)                                      # Kinn
    d = vereint(d, ell(Q, (.0445 * b, 1.7165, .0575), (.021, .013, .021)), .022)                                    # Jochbein
    d = vereint(d, ell(Q, (.026, 1.7600, .0775), (.028, .0075, .0105 if not lang else .0085)), .014)                  # Brauenbogen
    d = ohne(d, ell(Q, (AUGE_X, 1.7415, .1010), (.0185, .0120, .0150)), .013)                                     # Augenhöhle
    d = vereint(d, ell(Q, (AUGE_X, AUGE_Y, .0725), (.0140, .0118, .0128)), .0035)                                   # Augapfel mit Lidern
    n = .9 if lang else 1.0
    d = vereint(d, kapsel(Q, (0, 1.7540, .0850), (0, 1.7180, .1015), .0060, .0072 * n), .012)                       # Nasenrücken
    d = vereint(d, ell(Q, (0, 1.7120, .1040), (.0098 * n, .0085, .0110)), .008)                                     # Nasenspitze
    d = vereint(d, ell(Q, (.0110 * n, 1.7090, .0945), (.0066, .0068, .0095)), .005)                                 # Nasenflügel
    d = vereint(d, ell(Q, (0, 1.6805, .0790), (.0270, .0165, .0130)), .012)                                        # Mundpartie
    v = 1.18 if lang else 1.0
    d = vereint(d, ell(Q, (.0065, 1.6835, .0885), (.0165, .0042 * v, .0055)), .0045)                                # Oberlippe
    d = vereint(d, ell(Q, (0, 1.6745, .0880), (.0165, .0048 * v, .0058)), .0045)                                    # Unterlippe
    d = ohne(d, ell(Q, (0, 1.6793, .0975), (.0235, .0012, .0060)), .0025)                                          # Mundspalt
    d = vereint(d, kapsel(Q, (0, 1.665, -.012), (0, 1.52, -.018), .0525 * (.9 if lang else 1), .0595 * (.92 if lang else 1)), .012)   # Hals
    d = vereint(d, kapsel(Q, (.0615, 1.695, -.016), (.018, 1.535, .026), .0085, .0080), .018)                       # Kopfwender (Halsmuskel)
    if not lang: d = vereint(d, ell(Q, (0, 1.618, .037), (.0075, .012, .0085)), .012)                              # Kehlkopf
    o = Q - np.array((.0745, 1.7365, -.008)); s, c = math.sin(.20), math.cos(.20); o = np.stack([o[..., 0], o[..., 1] * c + o[..., 2] * s, o[..., 2] * c - o[..., 1] * s], -1)   # Ohr leicht nach hinten geneigt
    ohr = ell(o, (.0045, 0, 0), (.0085, .0315, .0185)); ohr = ohne(ohr, ell(o, (.0140, .003, .0030), (.0070, .0195, .0095)), .005)
    return vereint(d, ohr, .006), ohr


def kopf(P, lang):
    """Abstand zur Oberfläche samt Haar."""
    d, ohr = haut(P, lang); f = ansatz(P); w = np.arctan2(P[..., 0], P[..., 2] + .004); y = P[..., 1]
    strähne = np.sin(w * 23 + 3 * np.sin(y * 60)) * .5 + np.sin(w * 41 + y * 90 + 1.3) * .3                          # leichte Wellen im Haar
    dick = (.0065 + .0095 * stufe(1.745, 1.825, y)) * stufe(-.001, .016, f) + .0011 * strähne * stufe(.012, .035, f)
    dick = dick * stufe(.000, .007, ohr)                                                                          # Ohr bleibt frei
    d = d - dick
    if lang:
        h = ell(P, (0, 1.668, -.050), (.0860, .150, .0560)); h = np.maximum(h, P[..., 2] - .012); d = vereint(d, h - .0015 * strähne, .014)   # lange Haare bis über die Schultern
    return d


def aufziehen(P, lang, schritte=8, h=2e-4):
    """Punkte entlang der Steigung auf die Oberfläche schieben; Rückgabe Punkte und Normalen."""
    P = np.array(P, float); E = np.eye(3) * h
    def steigung(P): g = np.stack([kopf(P + e, lang) - kopf(P - e, lang) for e in E], -1) / (2 * h); return g / np.maximum(np.linalg.norm(g, axis=-1, keepdims=True), 1e-9)
    for _ in range(schritte): P -= steigung(P) * np.clip(kopf(P, lang), -.012, .012)[..., None] * .8
    return P, steigung(P)


def kugel(lang, n=150):
    """Geschlossene Fläche des Kopfs (ohne langes Haar) aus Strahlen von der Kopfmitte: Punkte je Breiten- und Längenkreis."""
    M = np.array((0, 1.735, 0)); th, ph = np.meshgrid(np.linspace(0, math.pi, n), np.linspace(0, 2 * math.pi, 2 * n, endpoint=False), indexing='ij')
    R = np.stack([np.sin(th) * np.sin(ph), np.cos(th), np.sin(th) * np.cos(ph)], -1); t = np.full(th.shape, .16)
    for _ in range(80): t -= np.clip(kopf(M + R * t[..., None], lang), -.01, .02) * .6
    return M + R * t[..., None]


def bereich_kopf(p, lang, B):
    """Bereich eines Punkts am Kopf. B: Bereichsnummern (HAUT, HAARE, AUGEN, WEISS, LIPPEN)."""
    x, y, z = abs(p[0]), p[1], p[2]
    if z > .045 and y < 1.79:
        u = (x - AUGE_X) / .0142; e = y - AUGE_Y - .0010 * u
        if abs(u) < 1:
            o, m = .0054 * (1 - u * u) ** .75, -.0040 * (1 - u * u)
            if m < e < o: return B['AUGEN'] if (x - AUGE_X) ** 2 + (e - .0008) ** 2 < .0056 ** 2 else B['WEISS']
            if o <= e < o + (.0022 if lang else .0015): return B['AUGEN']                                         # Wimpernrand
        t = (x - .0135) / .036
        if 0 < t < 1 and abs(y - (1.7595 + .0062 * math.sin(min(t, .75) / .75 * 1.5) - .012 * max(0, t - .62))) < (.0030 if not lang else .0022) * (1 - .75 * t * t): return B['HAARE']   # Braue
        if x < .0245:
            v = x / .0245; k = 1 - v * v
            if abs(y - 1.6793 - .0010 * v * v) < .00055: return B['AUGEN']                                         # Mundspalt
            if 1.6793 <= y < 1.6793 + (.0076 if lang else .0062) * k * (1 - .28 * math.exp(-(x / .0045) ** 2)) or 1.6793 - (.0090 if lang else .0074) * k ** .8 < y < 1.6793: return B['LIPPEN']
        if y < 1.7075 and z > .085 and ((x - .0068) / .0036) ** 2 + ((y - 1.7045) / .0024) ** 2 < 1: return B['AUGEN']   # Nasenlöcher
        return B['HAUT']
    P = np.array([p], float)
    if lang and y < 1.80 and z < .0125 and (((p[0]) / .0860) ** 2 + ((y - 1.668) / .150) ** 2 + ((z + .05) / .0560) ** 2) < 1.10: return B['HAARE']
    if ansatz(P)[0] > .0008 and haut(P, lang)[1][0] > .0025: return B['HAARE']
    return B['HAUT']
