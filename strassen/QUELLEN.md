# Dorfstrassen Beromünster, Gunzwil, Neudorf, Hildisrieden (Kanton Luzern)

`dorf.json` ergänzt das Spielnetz in den vier Dörfern und auf ihren Verbindungen. Erzeugt wird die Datei von `pipeline/strassen_dorf.py`, gelesen von `src/strassen.js`.
Die Regionsdaten (`r/*.json`, aus OSM) bleiben unverändert. Fehlt `dorf.json`, verhält sich das Spiel wie vorher.

Gebiet:
- Kreise von 1000 m um die Dorfkerne.
- Die kürzesten Verbindungen im Spielnetz: Gunzwil–Beromünster 1.2 km (Hauptstrasse K 57, Schuelgass, Staldenrain, Stift, Fläcke), Beromünster–Neudorf 4.0 km (Luzernerstrasse, H363.1) und Neudorf–Hildisrieden 3.3 km (Luzernerstrasse, H363.1, Aarauerstrasse).

## Quellen (alle offen)

| Quelle | Lizenz / Herkunft | verwendet für |
|---|---|---|
| OpenStreetMap, lokaler Auszug `data/ch.osm.pbf` | © OpenStreetMap-Mitwirkende, ODbL | Lage aller Strassen und Kreuzungen (wie bisher). Neu: Trottoirs je Seite (`sidewalk:*`), Velostreifen (`cycleway:*=lane`), Spurmarkierung (`lane_markings`), innerorts/ausserorts (`maxspeed`), Fussgängerstreifen (Knoten `crossing`, `crossing:markings`), getrennt erfasste Trottoirs (`footway=sidewalk`), Gebäude an der Fläcke |
| swissTLM3D Strassen und Wege | © swisstopo, OGD. Abfrage über `api3.geo.admin.ch`, Ebene `ch.swisstopo.swisstlm3d-strassen`, Datenstand 24.02.2026, Zwischenspeicher `data/strassen/tlm_*.json` | Breitenklasse je Strassenstück (Objektart «3m Strasse», «4m Strasse», «6m Strasse» …) |
| swissALTI3D 2 m | © swisstopo, OGD, lokal `data/alti/` | wahre Höhe der Strassenachse und der Hausecken |
| SWISSIMAGE 10 cm (WMTS `wmts.geo.admin.ch`) | © swisstopo, OGD | Nur zum Nachmessen von Breiten und Markierungen. Es kommen keine Bilder ins Spiel. |
| swissBUILDINGS3D (schon im Spiel, `r/*.b3z`) | © swisstopo, OGD | Hausecken für die Geländeanpassung |

Street View und Google-Bilder werden nicht verwendet.

## Zuordnung zu OSM

Jedes Spielstück wird dem OSM-Weg zugeordnet, dessen Abschnitt zwischen den beiden Endknoten geometrisch dasselbe Stück ist (Hausdorff-Abstand unter 3 m). Bei Schlaufen gewinnt so die richtige Zufahrt, nicht das kurze Stück der Hauptstrasse zwischen ihren beiden Einmündungen. Die Fahrtrichtung kommt aus diesem Abschnitt. Alle 1038 Stücke haben eine passende Zuordnung.

## Breite der Fahrbahn

Die Breite folgt der swissTLM3D-Klasse des Stücks, wenn mindestens 60 % seiner Länge innerhalb von 6 m einer TLM-Linie dieser Klasse liegen. Gezählt werden nur TLM-Linien, die ungefähr parallel zum Stück laufen (Winkel unter etwa 37°), damit an Kreuzungen nicht die Querstrasse die Klasse bestimmt. Ausnahmen:
- Steht in OSM `width=*`, gilt diese Angabe.
- Einbahnstücke (Kreisel) behalten ihre Breite.
- Zweispurig markierte Strassen (`lanes>=2`) werden nie schmaler als 5.5 m.

Den Objektkatalog swissTLM3D konnte ich von hier aus nicht öffnen. Die Klassengrenzen sind deshalb nicht am Original geprüft. Die Spielbreite je Klasse ist der Mittelwert der eigenen Messungen im Orthofoto SWISSIMAGE, gemessen quer zur Achse mit 1-m-Massstab:

| TLM-Klasse | Messstellen (Fahrbahn, m) | im Spiel | vorher im Spiel |
|---|---|---|---|
| 6m Strasse | Luzernerstrasse Neudorf 7.0; Luzernerstrasse Hildisrieden 6.9 (zwischen den Randlinien) | 7.0 | 7.2 |
| 4m Strasse | H363.1 Beromünster–Neudorf 6.3; Hauptstrasse Gunzwil 5.7; Don Boscostrasse 5.8; Aarauerstrasse Hildisrieden 5.9 | 5.9 | 7.2 / 5.6 |
| 3m Strasse | Corneliweg 4.2; Länzeweid 3.6 | 3.8 | 5.6 |
| 2m Weg (im Spiel als Strasse) | Riedhof 3.0 | 3.0 | 5.6 / 3.6 |
| 8m / 10m Strasse | keine Messung | 9.0 / 11.0 (genähert) | 7.2 |

## Trottoirs, Markierungen, Querungen

- **Trottoir je Seite:** wo OSM `sidewalk:left/right/both=yes` angibt. Höhe 11 cm über der Fahrbahn mit Randstein, die Aussenkante und die Enden reichen bis zum Boden. Spielfigur und Fussgänger stehen auf dem Trottoir. Die Breite ist 1.8 m, wenn OSM keine angibt (genähert). Bei `no` oder ohne Angabe gibt es kein Trottoir.
- **Getrennt erfasste Trottoirs** (`footway=sidewalk`, bei `sidewalk=separate`): an ihrer OSM-Lage, mit drei Abgleichen. Liegen sie parallel so nah an der Achse, dass sie auf die gemessene Fahrbahn reichen würden, rücken sie direkt neben die Fahrbahn (die OSM-Lage ist hier ungenauer als die Breite). Wo die Strasse auf derselben Seite schon ein eigenes Trottoir hat, entfällt das doppelte. Über Fahrbahnen hinweg sind sie unterbrochen. Von 11.1 km bleiben 9.4 km.
- **An Kreuzungen** enden Trottoir, Randstein, Rand- und Velolinien je Seite dort, wo die andere Strasse mit ihrem Trottoir und 1 m Rundung beginnt (Rundung genähert). Das wird schrittweise geprüft und gilt deshalb auch bei spitzen Winkeln. Auf der Seite ohne Einmündung laufen sie durch. Die Fortsetzung derselben Strasse zählt nicht; ist sie breiter, endet das Trottoir nach ihrer Verbreiterung. Die Leitlinie endet nur an Strassen bis Klasse 4, Fusswege unterbrechen nichts.
- **Mittellinie** («Leitlinie»): Strich 3 m, Lücke 6 m, ausgesetzt über Fussgängerstreifen (wie Rand-, Velo- und Fläckelinien). Das ist im Orthofoto gemessen, an der H363.1 und an der Aarauerstrasse. Gezeichnet wird sie bei `lane_markings=yes` oder auf Haupt-, Verbindungs- und Sammelstrassen ab 5.5 m, die keine Einbahn sind. Bei `lane_markings=no` gibt es keine. Mit Velostreifen auf beiden Seiten ist es eine Kernfahrbahn ohne Mittellinie, wie im Orthofoto in Neudorf.
- **Randlinien:** nur ausserorts, also bei `maxspeed` ab 60 oder `CH:rural`, auf Kantonsstrassen. Im Orthofoto belegt an der H363.1 (eine Seite), an der Hauptstrasse Gunzwil, an der Aarauerstrasse und an der Luzernerstrasse Hildisrieden.
- **Velostreifen:** gelb unterbrochen, 3 m Strich und 3 m Lücke, 1.4 m vom Rand. Gezeichnet bei OSM `cycleway=lane`. Im Orthofoto in Neudorf belegt.
- **Fussgängerstreifen:** gelbe Balken bei OSM-Knoten mit gemalten Streifen (`crossing:markings` zebra, ladder, yes oder ohne Angabe bei `crossing=marked/uncontrolled/zebra`), das sind 59 Stück. Querungen nur mit farbigem Belag (`surface`) oder ohne Markierung bekommen keine Balken. Balken 0.5 m breit mit 0.5 m Abstand, 4 m lang (Mass genähert).
- **Fläcke Beromünster:** Der ganze Strassenraum zwischen den Hausfluchten ist befestigt, im Orthofoto rund 20 m breit. Die Fläche ergibt sich aus einem Band von 12.5 m um die Achse ohne die OSM-Gebäude und ohne die im Luftbild deutlich grünen Flächen (Garten am Ostende, 128 m²; Luftbild des Spiels aus SWISSIMAGE, 1-m-Raster), das sind 3647 m². Die Fahrbahnränder sind unterbrochen markiert, wie im Orthofoto. Parkfelder, die blaue Zone und die Trottoirs an den Hausfronten sind nicht einzeln dargestellt.

## Gelände an den Strassen

Das Spielgelände ist ein 25-m-Gitter aus dem geglätteten swissALTI3D. An den Strassen lag es im Median 0.28 m daneben, bei 90 % der Strecke bis 0.83 m und an der Spittelgass bis 3.9 m.

In den vier Dörfern und auf den Verbindungen werden die Gitterpunkte nach kleinsten Quadraten angepasst. Zwei Arten von Proben gehen ein:
- **Strassenachse:** alle 2.5 m die wahre Höhe aus swissALTI3D, Gewicht 1.
- **Hausecken:** die Ecken von swissBUILDINGS3D bis 40 m neben den Strassen, Gewicht 0.6.

Die Anpassung ist geglättet und auf 3 m begrenzt. Ausgenommen sind alle Gitterpunkte bis 35 m um Brücken, weil das Widerlager feststeht (geprüft: an allen Brückenenden ändert sich das Gelände um 0.000 m), sowie Gitterpunkte im Wasser.

Ergebnis an den Strassen:
- **Höhe:** Median 0.28 → 0.05 m, 90 % 0.83 → 0.22 m.
- **Steigung über 30 m:** Fehler im Median 0.59 → 0.18 Prozentpunkte, 90 % 1.76 → 0.65.

An den Hausecken liegt das Gelände im Median 0.34 → 0.31 m neben swissALTI3D. Gebäude und Kleinobjekte stehen weiter auf dem Gelände: Gepflegte Objekte behalten ihre Lage, nur ihre Höhe folgt dem Gelände.

Gebäude (1962 bis 40 m neben den Strassen):
- **Haus gegenüber der nächsten Strasse** (das sieht man im Spiel, weil das Haus auf dem Spielgelände sitzt): Abweichung im Median 0.75 → 0.61 m, 90 % 1.85 → 1.66 m; 1109 besser, 405 schlechter.
- **Hausboden gegenüber GELAENDEPUNKT von swissBUILDINGS3D:** Median 0.48 → 0.54 m, 90 % 1.38 → 1.45 m; 608 besser, 1003 schlechter. Dieser Wert wird etwas schlechter, weil GELAENDEPUNKT und swissALTI3D selbst im Median 0.59 m auseinanderliegen und die Anpassung swissALTI3D folgt.

Gitterpunkte selbst gegen swissALTI3D: Median 0.16 → 0.25 m, 90 % 0.62 → 0.89 m. Das ist der Preis der Strassenhöhen, siehe «Dämme und Einschnitte» unten.

**Regionsgrenzen im Spiel:** Gitterpunkte auf einer Regionsgrenze stehen in beiden Regionen, mit identischem Wert. Fehlt beim Bau die Nachbarregion, nimmt das Spiel jetzt die eigene Kopie statt des groben Landesmodells. Fahrbahnpunkte jenseits der Grenze werden nachgeführt, sobald die Nachbarregion bereit ist. In der Fahrprobe lag die Fahrbahn an der Grenze bei Neudorf vorher je nach Ladereihenfolge bis 3–4 m unter dem Boden. Jetzt liegt sie auf allen drei Verbindungen zwischen −0.12 und +0.45 m zum Boden.

Neu erzeugen: `cd pipeline && python3 strassen_dorf.py`. Der lokale OSM-Auszug, swissALTI3D und `r/` müssen vorhanden sein. Fehlende TLM-Kacheln lädt das Skript über die öffentliche Schnittstelle.

## Offen, nicht belegt oder genähert

- **Mittellinie:** Ob sie durchgezogen oder unterbrochen ist, ist in OSM nicht erfasst. Das Spiel zeichnet sie überall unterbrochen. Im Orthofoto ist sie an der Hauptstrasse Gunzwil (ausserorts) und an der Luzernerstrasse Hildisrieden durchgezogen.
- **Breite Seitenstreifen:** Die Luzernerstrasse Hildisrieden hat neben den Randlinien je 2–2.5 m breite Seitenstreifen, gesamt 11.6 m befestigt. Das Spiel zeichnet nur die 7-m-Fahrbahn.
- **Fläcke:** Parkierung in der Mitte und am Rand, blaue Zone und die Trottoirs an den Hausfronten sind nicht dargestellt.
- **Kurze Knicke:** Das 25-m-Gitter kann Steigungswechsel unter etwa 25 m nicht abbilden. An einzelnen Stellen bleibt die Steigung über 5 m deutlich falsch, zum Beispiel am Stift bei der Fläcke (Spiel 20 %, echt 5 %). Über 20 m stimmt sie viel besser als vorher.
- **Kreuzungen:** Sie liegen wie bisher an der OSM-Lage, im Median 1.3 m neben swissTLM3D. Abgerundete Ecken und Verkehrsinseln gibt es nicht.
- **Strassen ohne TLM-Treffer:** 111 Stücke, meist Zufahrten, Einbahnen und Kreiselteile, behalten die alte Breite.
- **Dämme und Einschnitte:** Ein 25-m-Gitter kann einen Strassendamm und das Feld 8 m daneben nicht zugleich tragen. Die Anpassung bevorzugt die Strasse, das Gelände daneben wird zur breiten Kuppe oder Mulde. Beispiele: Strasse 23 bei 8.1968/47.2165 (Damm 3.5 m): Feld 8 m neben der Strasse 3.1 m zu hoch, vorher 0.3 m. Sempacherstrasse Hildisrieden (Einschnitt): Feld 10–15 m daneben bis 3.5 m zu tief. 141 Gitterpunkte liegen über 1 m weiter von swissALTI3D weg als vorher.
- **Einzelne Häuser:** An der Spittelgass Beromünster (8.1949/47.2049) steht ein Haus gegenüber der Strasse 5.7 m zu tief (vorher 6.1 m), absolut 4.8 m (vorher 3.0 m). In Hildisrieden (8.2268/47.1525) wird ein Haus gegenüber der Strasse schlechter (−0.90 → −1.34 m).
