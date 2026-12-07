# Pilot Fläcke Beromünster: Häuser am Mittleren Fläckenbrunnen

Erster spielbarer Ausschnitt mit massstäblichen Fassaden im bestehenden Spiel, ohne zweite Karte. Betroffen sind nur die Strassenwände dieser drei Häuser:

| Haus | swissBUILDINGS3D EGID | Strassenwand | Höhen (m ü. M.) |
|---|---|---|---|
| Conditorei Fischer, Fläcke 13 | 219759 | 9.9 m | Trottoir 638.57, Traufe 647.5, First 652.4 |
| Luzerner Kantonalbank, Fläcke 15 | 219705 | 11.7 m | Trottoir 639.10, Traufe 647.4, First 653.5 |
| Haus zum Dolder, Fläcke 17 | 219706 | 10.4 m | Trottoir 639.49, Traufe 650.5, Quergiebel 652.8 bis 655.2 |

Daten: `pilot/flaecke.json`. Code: `src/pilot.js`, eingehängt in `b3Build` (`src/c_zone.js`). Fehlt `pilot/flaecke.json`, verhält sich das Spiel wie vorher.

## Geometrie: swissBUILDINGS3D, unverändert

- Lage, Grundriss, Höhe und Dach stammen wie bisher aus swissBUILDINGS3D 3.0 (Stand 2024, Kachel 1130-11) in `r/-1_-6.b3z`.
  - Geprüft gegen die Originalkachel `data/b3d/t2/1130-11.pkl`: Trauf- und Firsthöhen, Geländepunkte und Gebäude-IDs sind gleich.
  - Der amtliche 3D-Kachelserver (3d.geo.admin.ch) ist aus dieser Umgebung nicht erreichbar.
- Die Fassadenfläche reicht genau bis zur Dachkante des Gebäudemodells.
  - Beim Dolder schliesst das den Quergiebel ein.
  - Die Stufenwände des Quergiebels liegen 0.2 bis 0.6 m vor der Wand. Sie werden in der Fassadenebene nicht zusätzlich gezeichnet, damit keine Geometrie doppelt entsteht.
- **Bodenhöhe:** Bisher setzte das Spiel ein Haus nach dem tiefsten Geländepunkt rund um das Gebäude. Die LUKB stand dadurch 0.96 m zu tief, weil der Anbau hinten tiefer liegt. Ihre Traufe lag deshalb sichtbar unter der von Fischer.
  - Pilothäuser werden jetzt nach dem Trottoir vor der Strassenfassade gesetzt (swissALTI3D, 0.8 m vor der Wand).
  - Verschiebung: Fischer +0.05 m, LUKB −0.23 m, Dolder −0.17 m gegenüber dem echten Gelände.
- **Brunnen:** Der Mittlere Fläckenbrunnen hat neu eine gepflegte Richtung (18°), wie auf dem Foto. Der Brunnenstock steht am Westende vor der Hausgrenze 13|15 statt vor Fischer. Eingetragen in `stil/objekte/beromuenster.json` (Quelle für den nächsten Objektdaten-Lauf) und als Korrektur in `pilot/flaecke.json` (`objekte`), die das Spiel beim Laden der Region anwendet. Die Objektdaten `o/` bleiben unverändert.

## Fassaden: eigene Zeichnung nach Fotos

Keine Fotos und keine Bildausschnitte im Spiel. Gezeichnet werden Fenster, Läden, Gewände, Gesimse, Schaufenster, Türen und Schriften auf einer Leinwand von 64 Pixel pro Meter. Gesimse, Fensterbänke, Verdachungen, Gewände, Läden, Pilaster und Rohre stehen als flache Körper 3 bis 22 cm vor der Wand. Nachts leuchten einzelne Fenster und die Schaufenster.

Referenzen. Sie wurden nur angesehen und vermessen, nicht kopiert:

| Referenz | verwendet für |
|---|---|
| fotodok.swiss, Datei SM181101_266_1721 (Simon Meyer, 1. 11. 2018), «Mittlerer Fläckenbrunnen» | Fischer: Erdgeschoss, Schriftband, 1. OG. LUKB: Ostteil von Erdgeschoss und 1. OG. Lage des Brunnenstocks. Farben gemessen (diffuses Licht, Weissabgleich unbekannt) |
| beromuenster.ch, Sehenswürdigkeiten, Bild «Haus zum Dolder» (Frontalansicht) | Dolder: ganze Fassade. Höhen über die Trauf- und Firsthöhe aus swissBUILDINGS3D geeicht: Giebelfuss Foto 13.2 m / Modell 13.3 m, First 15.5 / 15.7 m |
| Wikimedia Commons, «2004 beromuenster flecken.jpg» | nur zur Bestätigung von Reihenfolge und Geschosszahl der Südzeile, zu unscharf für Masse |
| stil/orte/beromuenster.json (frühere Messungen) | Hauptfarben der drei Häuser |

Massstab im fotodok-Bild: rund 55 Pixel pro Meter, aus Fensterhöhe, Türhöhe und der Fassadenbreite von Fischer (9.9 m laut swissBUILDINGS3D). Lagen sind auf etwa ±10 cm genau, Höhen auf etwa ±15 cm.

## Belegt und genähert

Das Feld `beleg` in `pilot/flaecke.json` sagt für jedes Teil, woher es stammt.

**Fischer, Fläcke 13**
- Belegt (Foto):
  - Erdgeschoss hell blaugrau mit gebänderten Pilastern, Doppelglastür und zwei Schaufenstern mit feinen Stäben.
  - Gesims über dem Erdgeschoss.
  - Goldene Antiqua-Schrift «CONDITOREI FISCHER», Farbe gemessen #c28d65.
  - 1. OG mit 5 Achsen: weisse Sprossenfenster, je Flügel 2 × 3 Scheiben; taubenblaue Läden mit rotem Ährenzeichen; graue Bänke.
  - Fallrohr an der Westkante.
- Genähert:
  - Das Schaufenster ganz links ist im Foto angeschnitten.
  - Das 2. OG ist nicht fotografiert: gleiche Achsen und Läden wie im 1. OG, Höhe aus der Traufe.
  - Die Läden sind flach gezeichnet; ob sie Jalousien haben, ist im Foto nicht sicher.

**LUKB, Fläcke 15**
- Belegt (Foto):
  - Weisse Lisene an der Grenze zu Nr. 13.
  - Olivgraue Bandrustika im Erdgeschoss mit grauem Sockel.
  - Doppelfenster mit Eisengitter.
  - Schrift «Kantonalbank» in Weiss.
  - Tafel, Briefkasten, Defibrillator-Zeichen und Hausnummer 15.
  - Eingang mit Steinrahmen und Voluten.
  - Gurtgesims.
  - 1. OG Ostteil mit drei Fenstern: dunkelgrüne Jalousieläden, weisse Verdachungen, schmiedeiserne Balkonette.
- Genähert:
  - Westteil, gespiegelt bzw. mit gleichem Achsabstand: zweites Gitterfenster, 4. und 5. Achse im 1. OG, westliche Lisene.
  - Das ganze 2. OG.
  - Die Haustür ist dunkel, Füllungen sind nicht erkennbar.

**Dolder, Fläcke 17**
- Belegt (Foto): gelbe Fassade mit 5 Achsen auf 3 Obergeschossen.
  - Graue Gewände, Bänke und Verdachungen; graue Jalousieläden.
  - Schrift «ZUM DOLDER».
  - Grau gebändertes Erdgeschoss mit Holztür (Rautenfüllung), verglastem Museumseingang zwischen grauen Torflügeln und zwei Leuchten.
  - Kräftiges Traufgesims.
  - Quergiebel mit drei Rundbogenfenstern und Lünette mit Speichen.
- Genähert:
  - Das Foto ist klein (198 × 300 Pixel). Fensterlagen sind deshalb nur auf etwa ±15 cm genau.
  - Das Dachgeschoss ist im Foto schmaler als der Quergiebel. Das Spiel folgt der Breite aus swissBUILDINGS3D (0.95 bis 9.65 m).

**Überall genähert:** Fensterglas mit angedeuteten Vorhängen, Auslagen in den Schaufenstern, Rauputz, Verschmutzung am Sockel, das Ährenzeichen auf Fischers Läden als einfache Form.

## Offen: benötigte Ansichten

- **Fischer und LUKB, ganze Höhe:** frontale Aufnahme von der Nordseite der Fläcke bis zur Traufe, etwa vom Trottoir vor Fläcke 12/14. Nötig für das 2. OG und den Westteil der LUKB (Fenster, Läden, Eingang).
- **Fläcke 11, frontal:** Das Haus bleibt bis dahin beim bisherigen Platzhalter. Die Zuordnung der Farbe ist «tief».
- **Dolder, grössere Frontalaufnahme:** für genaue Fensterlagen und die Breite des Dachgeschosses.
- **Mittlerer Fläckenbrunnen, Draufsicht oder Masse:** Länge des Trogs und der Nebentrog. Im Spiel steht weiterhin der allgemeine Rechtecktrog.

Eigene oder ausdrücklich freigegebene Fotos dieser Ansichten können direkt als Vorlage dienen. Street View oder Google-Bilder werden nicht verwendet.

## Tests (7. 12. 2026, Branch `claude/flaecke-pilot`)

Alle Tests liefen im echten Spiel (Chromium mit Software-Grafik, im Container keine GPU). Es gab keine Seitenfehler.

- **Vorher/Nachher:** Gleiche Kamera auf Strassenhöhe an 5 Stellen, je Desktop (1280 × 720) und Handy (iPhone 13). Die Stellen sind: Brunnen, gegenüber, nah, Dolder, Zeile von Osten.
- **Testfahrt:** Ein Auto wird im Spiel erzeugt, man steigt ein und fährt die Fläcke von Osten nach Westen an Fischer, LUKB und Dolder vorbei. Auf dem Desktop mit der Taste W und Lenken mit A/D, auf dem Handy mit dem Touch-Joystick.
  - Desktop: 56 m, höchstens 10.9 m/s, nie langsamer geworden.
  - Handy: 56 m, höchstens 12 m/s, höchstens 6 cm von der Fahrbahnachse.
  - Die Handy-Fahrt läuft auch mit den Daten vom öffentlichen Datenspeicher (`pilot/test/fahrt.js`).
- **Ladezeit bis «Los»:** 5–11 s. Bis die Fläcke steht: 5–17 s, lokal und ohne Cache.
- **Bilder pro Sekunde:** Gleiche Fahrt vorher 1.5 und nachher 1.5. Mit Software-Grafik ist der absolute Wert nicht aussagekräftig.
  - Zeichenaufwand am Brunnen: vorher 625 Zeichenaufrufe und 366 883 Dreiecke, nachher 567 und 340 477.
  - Nachher gibt es 6 Texturen mehr: Leinwand und Nachtbild für jede der drei Fassaden.
- **Doppelte Geometrie:** In jeder der drei Fassadenebenen (±0.7 m) gibt es nachher 0 senkrechte Dreiecke ausser denen des Pilots. Vorher waren es 4, 4 und 8 Standardwände.
- **Freie Fahrbahn:** Entlang der Fläckeachse wurden 168 Proben auf Mitte und Rändern geprüft, keine ist blockiert. Zwischen Fahrbahnrand und Fassade bleiben mindestens 7.9 m.
- **Kollision:** Die Figur läuft frontal auf jede Fassade zu und bleibt 0.42 m vor der Wand stehen, wie vorher. Kein Bauteil auf Gehhöhe ragt so weit vor.
- **Bodenhöhe:** Das Gelände an den Fassaden liegt bei 638.50–639.50 m. Das Trottoir aus swissALTI3D weicht davon höchstens 0.23 m ab. Die Wand reicht 0.5 m unter das Gelände.

### Selbst ausprobieren (ohne Deployment)

```
git fetch origin claude/flaecke-pilot && git checkout claude/flaecke-pilot
npm install playwright && npx playwright install chromium
node pilot/test/vorschau.js          # Spielfenster am Brunnen (Desktop)
node pilot/test/vorschau.js handy    # Handy-Ansicht mit Touch
node pilot/test/fahrt.js handy video # automatische Testfahrt mit Video im Ordner video/
```

Die Skripte öffnen das Spiel unter der GitHub-Pages-Adresse, liefern aber index.html und `pilot/` aus dem eigenen Arbeitsbaum. Nur so erlaubt der öffentliche Datenspeicher den Zugriff. Die Live-Seite bleibt unverändert.
