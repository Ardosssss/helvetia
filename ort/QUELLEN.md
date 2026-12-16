# Beromünster LU: Fassaden für die ganze Gemeinde

Die Ortsteile sind Beromünster, Gunzwil, Neudorf, Schwarzenbach und die Weiler. Das ist die Gemeinde 1081. Hildisrieden gehört nicht dazu und wird nicht verändert.

Die Geometrie der Gebäude bleibt unverändert. Das sind die bestehenden Regionen `r/*.b3z` aus swissBUILDINGS3D. Neu bekommt jedes zugeordnete Gebäude einen Fassadenplan. Der Plan legt fest:

- Fenster, Läden, Türen, Schaufenster und Sockel;
- die Wandfarbe, wenn sie belegt ist.

Das Spiel zeichnet diese Teile als dünne Schicht vor die vorhandene Wand. Die Kollision ändert sich nicht. Eine zweite Karte gibt es nicht.

- **Import:** `pipeline/beromuenster.py`. Wiederholbar, räumlich begrenzt, mit Cache. `python3 beromuenster.py --offline` arbeitet nur mit dem Cache.
- **Ergebnis:**
  - `ort/beromuenster.json` enthält die Pläne je Region und b3z-Gebäude. Das Format steht im Feld `felder`.
  - `ort/bilanz.json` enthält die Abdeckung je Ortsteil, Baugruppe und Strasse.
- **Spiel:** `src/ort.js` enthält den Fensteratlas und die Wandzeichnung. Der Einbau in `b3Build` liegt in `src/c_zone.js`. Pläne gelten nur bei voller Detailstufe.

## Quellen und Nutzungsbedingungen

| Daten | Bezug | Stand | Bedingungen |
|---|---|---|---|
| swissBUILDINGS3D 3.0 (Gebäudegeometrie, EGID, Dachhöhen) | STAC `https://data.geo.admin.ch/api/stac/v1`, Collection `ch.swisstopo.swissbuildings3d_3_0`. Nur Kacheln mit Gebäuden der Gemeinde: 1110-33, 1129-22, 1129-24, 1130-11 bis -14, 1130-31, 1130-32. Je Kachel das neueste Item (2024) | Manifest `data/beromuenster/stac_manifest.json` | Offene Geodaten des Bundes (OGD). Freie Nutzung mit Quellenangabe «© swisstopo». Das STAC-Feld `license` lautet «proprietary». Massgebend sind die swisstopo-Nutzungsbedingungen für OGD. |
| Gebäude- und Wohnungsregister GWR, Kanton Luzern | `https://public.madd.bfs.admin.ch/lu.zip` (Gebäude und Eingänge, Gemeinde 1081) | GWR-Export vom 8.12.2026 | `license.pdf` im Paket: «Freie Nutzung. Quellenangabe ist Pflicht» (Bundesamt für Statistik; Eidg. Gebäude- und Wohnungsregister). Kommerziell und nicht kommerziell. |
| Bauinventar Kanton Luzern (Objekte, Baugruppen, Bewertung) | `https://download.geo.lu.ch/produkt/bilukdvx_col_v4`, Shapefile über das öffentliche Download-Formular | Version 3, Revision 291 vom 19.11.2026. Geladen am 8.12.2026 | Zugang «A: öffentlich», Nutzungsbedingungen «Open-By» (freie Nutzung mit Quellenangabe Kanton Luzern). Die Seite geoportal.lu.ch/nutzungsbedingungen war aus dieser Umgebung nicht erreichbar. Der Wortlaut ist darum nicht geprüft. |
| Läden und Dienstleister (Lage, Art) | OpenStreetMap, lokaler Schweiz-Auszug `data/ch.osm.pbf`; nur `shop=*` (ohne Hofladen, Werkstatt) sowie Bank, Post, Apotheke, Café, Imbiss | Auszug vom 21.11.2026; Cache `data/beromuenster/osm_laeden.json` | © OpenStreetMap-Mitwirkende, Open Database License (ODbL). Im Spiel nur das Merkmal «Schaufenster im Erdgeschoss», keine Namen oder Logos. |
| Farben und Schriftzüge nach Fotos | `stil/orte/beromuenster.json` (Commons, beromuenster.ch und weitere Fotoquellen je Eintrag) | wie dort angegeben | Fotos werden nur angesehen und verlinkt, nie ins Repository kopiert oder als Textur verwendet. Kein Google und kein Street View. |
| Gemessene Grundrisse (Wandlinie) | swissBUILDINGS3D 3.0, Ebene «Floor» der FileGDB derselben Kacheln (Asset `…gdb.zip` neben `…citygml.zip`). Cache `data/beromuenster/floor/<kachel>.pkl`, die GDB wird nach dem Lesen gelöscht | wie oben (Items 2024) | wie swissBUILDINGS3D (OGD, «© swisstopo») |
| Laser-Punktwolke (Kaminlage und Orthofoto in den Fokusflächen) | swissSURFACE3D, STAC `https://data.geo.admin.ch/api/stac/v0.9`, Collection `ch.swisstopo.swisssurface3d`, Items `swisssurface3d_2026_<E>-<N>` (`.copc.laz`). Gelesen wird nur der Ausschnitt der fünf Fokusflächen (Bereichsabfrage). Cache `data/beromuenster/lidar/<fokus>.npz` | Befliegung 2026, Abruf 9.12.2026 | Offene Geodaten des Bundes (OGD), freie Nutzung mit Quellenangabe «© swisstopo» |
| Geländemodell (Orthofoto der Gemeindekacheln) | swissALTI3D 2 m, STAC `https://data.geo.admin.ch/api/stac/v0.9`, Collection `ch.swisstopo.swissalti3d`, neuestes Item je km-Kachel (`…_2_2056_5728.tif`, COG). Gelesen wird nur der Ausschnitt um die Dächer einer Kachel, kein Cache | Abruf 10.12.2026 | Offene Geodaten des Bundes (OGD), freie Nutzung mit Quellenangabe «© swisstopo» |
| Solaranlagen (Leistung, Neigung, Ausrichtung, EGID) | BFE, Elektrizitätsproduktionsanlagen: STAC `ch.bfe.elektrizitaetsproduktionsanlagen`, CSV `…_2056.csv.zip` (Anlagen und Teilflächen). Cache `data/bfe/epa.csv.zip`, nach 30 Tagen neu | Abruf 9.12.2026 | opendata.swiss, Nutzungsbedingung «BY»: freie Nutzung mit Quellenangabe «Bundesamt für Energie BFE» |
| Mauern (Lage, Grundriss, Höhe) | swissBUILDINGS3D 3.0 Ebene «Floor», Objektart «Mauer gross» / «Mauer gross gedeckt» (dieselben Kacheln); OpenStreetMap `barrier=wall/retaining_wall/city_wall/fence` (lokaler Auszug); Höhe aus swissSURFACE3D 2026 (COPC-Bereichsabfrage) | Abruf 10.12.2026 | swisstopo OGD («© swisstopo»); OSM ODbL («© OpenStreetMap-Mitwirkende») |
| Kleinbauten (Lage, Form, Dach) | swissSURFACE3D 2026, Gebäudepunkte ohne swissBUILDINGS3D-Gebäude (Cache der Fokusflächen); Dachfarbe SWISSIMAGE 10 cm | Abruf 9.12.2026 | swisstopo OGD («© swisstopo») |
| Bäche, Flüsse, Gräben (Lage, Breite) | OpenStreetMap, lokaler Auszug `data/ch.osm.pbf`, `waterway=*` ohne Eindolungen | Auszug vom 21.11.2026 | ODbL («© OpenStreetMap-Mitwirkende») |
| Hausnummern (Nummer, Eingang) | GWR Kanton Luzern, Eingänge (`eingang_entree_entrata.csv`), wie oben | GWR-Export wie oben | wie GWR oben |
| Ortsbilder der 183 Orte (Luftbild als Orthofoto) | SWISSIMAGE 10 cm, STAC `https://data.geo.admin.ch/api/stac/v0.9`, Collection `ch.swisstopo.swissimage-dop10`, neuestes Jahr je km-Kachel (COG, nur der Ausschnitt). Höhen: Spieldächer `r/*.b3z`, swissALTI3D 2 m, Baumkronen swissSURFACE3D (neuestes Jahr je Kachel, wie oben) | Abruf 10./11.12.2026 | swisstopo OGD («© swisstopo») |
| Pilot Fischer, LUKB und Dolder (Fläcke 13 bis 17) | `pilot/flaecke.json`, `pilot/QUELLEN.md` | Pilot 5f82f8f | unverändert übernommen |

Es gibt keine kostenpflichtige API, keine Anmeldung und kein Umgehen von Sperren. Bei jedem Lauf gilt:

- **GWR:** Ein HEAD-Request prüft «Last-Modified». Die Datei wird nur neu geladen, wenn sie neuer ist.
- **STAC-Kacheln:** Eine Kachel wird nur neu geladen, wenn ihr Item neuer als der Cache ist.
- **Bauinventar:** Es wird nach 30 Tagen neu geladen.
- **Wiederholungen:** Jeder Abruf wird höchstens 3 Mal wiederholt.

## Zuordnung zur vorhandenen Geometrie

1. **Spielgebäude der Gemeinde:** Massgebend sind alle Gebäude in den Regionen (-1,-7), (-1,-6), (-1,-5), (0,-6) und (0,-5) mit einem GWR-Gebäudepunkt der Gemeinde im Umkreis von 35 m. Das ergibt 3069 Spielgebäude.
2. **EGID:** Zuerst zählt ein GWR-Punkt im Grundriss, mit 0,5 m Toleranz. Das ergibt 2778 Gebäude, dazu 32 mit mehreren Punkten, bei denen der nächste zählt. Sonst zählt das swissBUILDINGS3D-Gebäude mit gleicher Lage (unter 4 m) und gleicher Firsthöhe (unter 0,6 m). Das ergibt 8 Gebäude. 251 Gebäude bleiben ohne EGID, meist Nebenbauten.
3. **Grundriss:** Er entsteht aus den Wandkanten des b3z-Gebäudes. Ist der Wandring offen, gilt die Hülle der Wandecken, zum Beispiel bei Gärbigass 5.
   Für die Wände selbst gilt seit dem 9.12.2026 der **gemessene Grundriss** (Floor-Ebene), siehe «Wände auf dem gemessenen Grundriss».
4. **Kein Duplikat:** Ein Plan gilt nur, wenn Offset und Bezugspunkt (bx, bz) im Spiel noch übereinstimmen. Die geplante Wand ersetzt die bisherige Wandfläche, statt eine zweite davorzusetzen. Siehe die Prüfung «doppelte Geometrie» unten.
5. **Terrain:** Sockel und Türen beginnen am tiefsten Wandpunkt aus swissBUILDINGS3D. Höhe und Geländeanschluss bleiben, wie sie sind.

## Regeln je Gebäude

- **Ausgenommen:**
  - Kirchen und Kapellen (GKLAS 1272 oder Bauinventar). Sie haben eigene Darstellungen.
  - Kleinbauten unter 12 m².
  - Wände unter 1,6 m Länge oder unter 2,2 m Traufhöhe.
  - Die Pilotfassaden. Sie bleiben, wie sie sind.
- **Fenstertyp:**
  - aus GWR-Bauzeit, Gebäudeklasse und Bauinventar;
  - innerhalb einer Baugruppe des Bauinventars (Flecken, Stift, Oberdorf, Bahnhof) bei Bauzeit vor 1946 der Typ «alt»;
  - Typen: alt, zwischen, nachkrieg, neu, gross, scheune.
  - Wohngebäude (GKLAS 11xx) werden nie als Scheune eingestuft, auch wenn das Inventarobjekt einen ganzen Hof mit Scheune beschreibt.
  - Masse, Achsabstand und Brüstung sind typische Werte je Typ und nicht gemessen.
- **Geschosse:** GWR-Anzahl (GASTW) bis zur Traufe, sonst aus der Traufhöhe.
- **Brandmauern:** Wände, an die ein Nachbar direkt anstösst, bekommen keine Fenster.
- **Stufenwände:** Das sind Wände eines höheren Gebäudeteils über einem tieferen Dach. Sie bekommen Fenster nach Fenstertyp, aber ohne Sockel und ohne Türen. Achsen und Geschosse sind dort immer genähert.
- **Türen:** Jeder GWR-Eingang ergibt eine Tür an der nächsten Wand, höchstens 3 m entfernt. Die Lage entlang der Wand folgt dem Eingangspunkt.
- **Läden und Schaufenster:** an der Eingangswand bei Gebäudeklasse 1230/1231 (Gross- und Detailhandel, Gaststätten) oder wenn OpenStreetMap im Gebäude einen Laden, eine Bank, Post, Apotheke, ein Café oder einen Imbiss führt. Zuordnung über die Adresse (Strasse, Nummer, PLZ = GWR-Eingang) oder über den OSM-Punkt im Grundriss. Hat das Gebäude keinen Eingang an einer Fensterwand, kommt das Schaufenster an die Wand beim OSM-Punkt. Restaurants, Hofläden, Werkstätten und Pilothäuser bekommen keines aus OSM.
- **Fensterläden:** beim Typ alt und zwischen.
- **Farben:**
  - Belegt sind sie nur dort, wo `stil/orte/beromuenster.json` ein Foto mit Farbe für das Gebäude hat.
  - Sonst bleibt die bisherige Farbe der Engine, eine prozedurale Näherung.
  - Neue Farben werden nicht erfunden.
- **Schriftzüge:** nur nach Foto: GASTHOF OCHSEN (Fläcke 18), Trattoria Sonne (Fläcke 20), Rosengarten (Fläcke 3).

Jeder Plan trägt Beleg-Bits (`beleg` in `ort/beromuenster.json`). Belegt heisst aus Daten oder Foto. Alles ohne Bit ist eine prozedurale Annäherung:

| Bit | Merkmal |
|---|---|
| 1 | Geometrie (swissBUILDINGS3D) |
| 2 | EGID |
| 4 | Geschosse (GWR) |
| 8 | Bauzeit (GWR, ohne Platzhalter 1923) |
| 16 | Nutzung (GKLAS) |
| 32 | Eingänge (GWR) |
| 64 | Bauinventar |
| 128 | Wandfarbe nach Foto |
| 256 | ganze Fassade nach Foto (Pilot) |
| 512 | Erdgeschossfarbe nach Foto |
| 1024 | Laden im Erdgeschoss nach OpenStreetMap |
| 2048 | Wände auf dem gemessenen Grundriss (Dachvorsprung gemessen) |
| 4096 | Solaranlage laut BFE-Register (Lage der Module auf dem Dach genähert) |
| 8192 | Haustechnik laut GWR (Kamin, Wärmepumpe aussen, Sonnenkollektoren; Lage genähert) |
| 16384 | Kamin an gemessener Stelle (Punktwolke swissSURFACE3D 2026, Gegenprobe im Luftbild) |
| 32768 | Lage der Solarmodule aus dem lagekorrigierten 10-cm-Luftbild |

## Wände auf dem gemessenen Grundriss, Dachvorsprung, Untersicht, Dachgeschoss (9.12.2026)

Vorher standen die Wände an der Dachkante. Die Regionsdatei rückt sie nur um einen geschätzten Vorsprung von 0,2 bis 0,5 m ein. Die Dächer wirkten deshalb wie Deckel ohne Vordach.

- **Grundriss (gemessen):**
  - swissBUILDINGS3D 3.0 führt neben dem Dach (Ebene «Roof») die Grundfläche des Gebäudes (Ebene «Floor»). Sie liegt innerhalb des Dachumrisses.
  - Je Spielgebäude zählt die Floor-Fläche innerhalb seines Dachumrisses, bei geteilten Blöcken nur der eigene Teil.
  - Spalten unter 12 cm zwischen Gebäudeteilen werden geschlossen.
  - Die Fläche muss 45 bis 100 % des Dachumrisses betragen, und der mittlere Vorsprung darf höchstens 3,5 m sein. Sonst bleiben die Wände an der Dachkante wie bisher, mit geschätztem Vorsprung.
- **Wandoberkante:** Sie liegt an der Dachfläche senkrecht über der Wand. An Firsten, Graten und Dachstufen wird ein Wandpunkt eingefügt. So folgt die Giebelwand dem Dach.
- **Ergebnis:**
  - 2611 von 3069 Spielgebäuden haben Wände auf dem gemessenen Grundriss, davon 2451 mit Fassadenplan.
  - Der gemessene Vorsprung beträgt im Median 0,82 m, beim 90-%-Wert 1,6 m. Bauernhäuser und Scheunen haben die grössten Vorsprünge.
  - Ohne Grundriss bleiben 458 Gebäude: Kleinbauten, offene Bauten und Gebäude ohne passende Floor-Fläche.
- **Fassadenplan:**
  - Fenster, Türen (GWR-Eingänge), Läden und Balkone werden auf den Grundrisskanten geplant.
  - Grundrisskanten in einer Linie (Richtung unter 3°, seitlich unter 5 cm) bilden eine Wandflucht. Das betrifft zum Beispiel Wände, die an einem Quergiebel geteilt sind.
  - Geschosshöhe und Fensterachsen gelten für die ganze Flucht. Jedes Stück bekommt die Achsen, die auf ihm liegen. So bleibt der Fensterrhythmus durchgehend.
  - Die Kollision im Spiel liegt an der Grundrisswand, man kann also unter das Vordach gehen.
  - Kleinobjekte wie Wandbrunnen und Gedenktafeln richten sich an derselben Wand aus.
- **Untersicht und Stirnbrett (genähert):**
  - Unter geneigten Dachflächen liegt 14 cm tiefer eine Untersicht. Sie ist nur dort sichtbar, wo das Dach über die Wand ragt.
  - An freien Dachrändern (Traufe, Ortgang) sitzt ein Brett bis 6 cm unter die Untersicht.
  - Farben sind nicht gemessen: Holz (#7b5c3e, Brett #5c4431) bei den Typen alt, zwischen und scheune; hell (#cfc9bd bzw. #dedbd4) bei nachkrieg, neu und gross.
- **Fenster im Dachgeschoss:**
  - Bedingung: Das GWR zählt mehr Geschosse (GASTW), als unter der Traufe Platz haben.
  - Dann bekommt die Giebelwand höchstens zwei Reihen Fenster, aber nur dort, wo die Wand unter dem Dach hoch genug ist.
  - Lage und Grösse sind genähert: gleiche Achsen wie darunter, bei alt und zwischen ein kleineres Giebelfenster.
- **Ortsnamen:** Die Schilder ferner Orte werden jetzt von Häusern, Bäumen und Hügeln verdeckt. Vorher schwebten sie auf Strassenhöhe vor den Fassaden.

## Nebenbauten und Solarmodule (9.12.2026)

Anlass waren drei Street-View-Aufnahmen (Chappelhof 2, Fläcke, Huebmattstrasse). Sie wurden nur angesehen und nicht als Quelle für Farben, Formen oder Texturen genutzt. Sie zeigten, welche Arten von Merkmalen fehlen. Belegt ist jedes Merkmal mit den Daten unten.

- **Garagen und Unterstände (GWR):**
  - Gebäudeklasse 1242 (Garagen) mit der Gebäudebezeichnung (GBEZ) «Auto-Unterstand», «Unterstand» oder «Carport», aber ohne «Garage», «Halle» oder «Raum», wird als offener Bau dargestellt. Das Dach aus swissBUILDINGS3D steht auf Stützen, mit einer 25 cm starken Platte; Farbe Beton, genähert.
  - Man kann darunter gehen.
  - Beispiel: Der «Neue Autounterstand» (EGID 191001570, 2012) neben Huebmattstrasse 4 war bisher eine geschlossene Kiste mit Fenster.
  - Ergebnis: 35 Unterstände.
- **Garagen:**
  - Übrige Gebäude der Klasse 1242 haben keine Wohnfenster mehr.
  - Tore stehen an GWR-Eingängen, sonst an der Wand zur nächsten Strasse aus den Regionsdateien. Die Lage ist dort genähert, mit einem Tor je 2,9 m Wandlänge.
  - Ergebnis: 196 Garagen, davon 72 Tore mit genäherter Lage.
- **Sonstige Nebenbauten:** Klasse 1274 (sonstige Hochbauten) und Veloräume haben keine Wohnfenster, nur Türen an GWR-Eingängen. Ergebnis: 251 Gebäude.
- **Landwirtschaft:** Die Klassen 1276, 1277 und 1278 (Tierhaltung, Pflanzenbau, andere) gelten jetzt als Scheune statt als Wohnhaus.
- **Solarmodule (BFE-Register):**
  - Belegt sind Anlagen mit EGID eines Gebäudes der Gemeinde: 430, davon 407 auf Gebäuden mit Plan. Das Feld «Municipality» des Registers nennt die Ortschaft (Gunzwil, Neudorf, Schwarzenbach LU), deshalb wird über die EGID zugeordnet.
  - Die Modulfläche ergibt sich aus der Leistung mit 5,5 m² je kW. Dieser Faktor ist genähert.
  - Wo das Register Teilflächen mit Ausrichtung führt, liegt das Feld auf der Dachfläche mit dieser Ausrichtung (±67,5°). Sonst liegt es auf der sonnigsten grossen Dachfläche.
  - Das Rechteck sitzt 35 cm vom Dachrand und 12 cm über dem Dach; bei integrierten Anlagen 4 cm, auf Flachdächern 25 cm.
  - Lage und Form auf dem Dach sind genähert. Die Module sind dunkel mit hellem Rahmen, 1,04 × 1,72 m.
  - Lage aus dem Luftbild (10.12.2026, `pipeline/solar_luftbild.py`, nur Fokusflächen): Jede Dachfläche wird auf einem 20-cm-Raster abgetastet, im 10-cm-Luftbild um den gemessenen Bildversatz verschoben (k · Höhe über Boden, siehe Kamine).
    - Modulpixel: dunkel und bläulich bis neutral. Flecken ab 3 m², zu mindestens 60 % gefüllt, im Mittel bläulich und nicht schwarz. Dunkle Eternit- und Schattendächer fallen so heraus.
    - Übernommen nur, wenn die gefundene Fläche zur Leistung im Register passt (0,4- bis 2,2-mal die genäherte Fläche). Das Rechteck folgt den Achsen der Dachfläche.
    - Ergebnis: 61 von 164 Häusern mit Anlage in den Fokusflächen (Chappelhof 29 von 58, Beromünster 1 von 17, Gunzwil 10 von 36, Neudorf 17 von 37, Schwarzenbach 4 von 16), 90 Felder. Die übrigen behalten die genäherte Lage.
    - Sichtprüfung über allen gefundenen Feldern im Luftbild: rund 80 bis 85 % liegen auf echten Modulfeldern. Fehlfunde sind dunkle Flachdach- und Terrassenteile.
    - Übrige Gemeinde (`solar_luftbild.py --gemeinde`): SWISSIMAGE 10 cm als COG-Ausschnitt je Haus, Bildversatz aus dem Kaminlauf (Zelle 140 m, sonst Median der verlässlichen Zellen im Umkreis von 600 m). 248 Häuser mit Anlage geprüft, bei 60 ist die Lage gemessen. Stichprobe von 36 Häusern im Bild: rund 85 % der Felder liegen auf echten Modulen.
    - Zusammen: 121 Häuser mit 200 Feldern an gemessener Lage. Die übrigen Anlagen behalten die genäherte Lage.
  - Ergebnis: 585 Felder, zusammen 31 800 m². Nach Ortsteil: Beromünster 153, Gunzwil 115, Neudorf 102, Schwarzenbach 25, Weiler 12.
  - Beispiel: Chappelhof 2 mit 9,9 kW ergibt ein Feld von 10,5 × 5,2 m.
- **Balkone aus der Punktwolke (geprüft, nicht übernommen):** Ich habe Gebäudepunkte 1,1 bis 2,8 m vor den Wänden gesucht, unter der Traufe und ausserhalb aller Dachflächen. Viele Funde liegen aber auf verlängerten Dächern, Carports, Pergolen und Markisen. Ohne Seitenansicht lässt sich das nicht trennen. Die Balkone bleiben genähert.
- **Balkone am Hang:** Ein genäherter Balkon entfällt, wenn seine Platte weniger als 2 m über dem Gelände vor der Wand läge.
- **Ohne Daten geblieben:** Was die Aufnahmen sonst zeigen, bleibt ohne offene Quelle und wird nicht übernommen: Wandfarben, dunkle Verkleidungen der Obergeschosse, Lamellenstoren, Sonnenstoren und Balkongeländer. Eigene Fotos der Hausbesitzer oder der Gemeinde würden das erlauben.
- **Huebmattstrasse 6:** Die Adresse gibt es im GWR nicht. Das Haus mit dem Unterstand ist Huebmattstrasse 4 (EGID 219975). Das GWR führt Baujahr 1901 ohne Umbaujahr, das Spiel zeigt es deshalb als Altbau mit Läden.

## Haustechnik nach GWR und Ziegelstruktur (9.12.2026)

- **Kamine:**
  - Bedingung: Wärmeerzeuger Heizung (GWAERZH1/2) ist ein Heizkessel oder Ofen (7430, 7431, 7436), oder der Warmwasser-Erzeuger ist ein Heizkessel (7630). Dazu gehört ein brennbarer Energieträger: Gas 7520, Heizöl 7530, Holz 7540 bis 7543.
  - Ergebnis: 680 gemauerte Kamine und 105 Edelstahlrohre. Eine zweite Feuerung (Heizung 2, zum Beispiel ein Holzofen) ergibt einen zweiten Kamin.
  - Form: gemauert bei Holz und bei Bauzeit vor 1990 (55 bzw. 45 cm, Abdeckplatte), sonst ein Edelstahlrohr von 20 cm. Die Form ist genähert.
  - Lage, genähert: auf dem First (Mittel der höchsten Dachpunkte), sonst über dem Grundriss. Der Kamin ragt 0,75 bis 1 m über das Dach.
  - Das Luftbild zeigt die echten Kamine oft an anderer Stelle.
  - Versuch, die Lage zu belegen: Ich habe Erhebungen von 0,6 bis 4 m Höhe und bis 3 m² Fläche gesucht, im Oberflächenmodell swissSURFACE3D (0,5 m) minus der Dachfläche aus swissBUILDINGS3D. Die Gegenprobe mit dem 10-cm-Luftbild (Fläcke) zeigt aber: Die Funde liegen oft an Lukarnenkanten, schmale Kamine fehlen. Das Ergebnis wurde deshalb nicht übernommen.
  - Zweiter Versuch: Kaminschatten im 10-cm-Luftbild. Gesucht wurden dunkle, längliche Flecken von 0,12 bis 1,6 m² auf dem Dach (Streckung über 2, Breite unter 75 cm). Es gab 63 Funde auf 31 Häusern an der Fläcke. Die Sichtprüfung zeigte einzelne Treffer, aber viele Fehlfunde an Dach- und Terrassenkanten und übersehene Kamine. Auch das wurde nicht übernommen, die Lage bleibt genähert.
  - Dritter Versuch, übernommen für die fünf Fokusflächen (Chappelhof, Beromünster, Gunzwil, Neudorf, Schwarzenbach, je 420 × 420 m). Code: `pipeline/kamine_lidar.py`.
    - Quelle: Laser-Punktwolke swissSURFACE3D 2026 (rund 19 Punkte pro m², Gebäudepunkte getrennt klassiert). Nur der Ausschnitt der Fokusfläche wird gelesen.
    - Gesucht werden kleine Erhebungen auf dem Dach: mindestens 4 Gebäudepunkte, höchstens 1,6 m gross, 0,6 bis 3,5 m über der nächsten Dachebene. Die Dachebenen kommen aus der Punktwolke selbst (bis drei Ebenen im Umkreis von 2,6 m). Grat, First und Lukarnen fallen so heraus.
    - Warum die ersten beiden Versuche scheiterten: Das 10-cm-Luftbild ist nicht senkrecht aufgenommen. Dächer liegen darin um 0,13 bis 0,27 m je Meter Höhe versetzt, bei einem 12 m hohen Haus also bis 3 m. An der Flecken-Nordseite zeigt der Versatz sogar in die andere Richtung, das Bild stammt dort aus einem anderen Flugstreifen. Die Gegenproben verglichen also falsche Stellen.
    - Der Versatz wird jetzt je 140-m-Feld aus dem Vergleich der Kanten von Höhenmodell und Luftbild bestimmt. Felder ohne klares Ergebnis erhalten den Median der übrigen. In Gunzwil ist der Versatz nahe null, der Ort liegt fast senkrecht unter der Aufnahme.
    - Gegenprobe an der versetzten Stelle im Luftbild: heller Kopf (95-%-Wert mindestens 45 über dem Median der Umgebung), Kontrast (Streuung mindestens 30) und kein Grün (keine Pflanze).
    - Sichtprüfung mit Ausschnitten von 4 × 4 m um jeden Fund: Fläcke 13 von 15 sichtbaren Kaminen gefunden. Chappelhof (Regeln vorher festgelegt, unabhängige Probe): von 42 Funden mindestens 33 klar Kamine, 75 % der erkennbaren Kamine gefunden. Über alle fünf Flächen sind rund 85 % der 315 Funde im Bild klar Kamine. Die Fehlfunde sind meist Aufbauten und Brüstungen auf Flachdächern.
    - Ergebnis in den Fokusflächen: 315 Kamine auf 250 Häusern (Chappelhof 42, Beromünster 131, Gunzwil 47, Neudorf 63, Schwarzenbach 32). Sie ersetzen dort die genäherten Kamine.
    - Art: gemauert, wenn der Fund mindestens 50 cm gross ist oder nach der GWR-Regel. Höhe über dem Dach wie gemessen (0,5 bis 2,5 m). Breite 0,8 × Fundgrösse (40 bis 80 cm).
    - Auch Häuser ohne Feuerung im GWR erhalten einen gemessenen Kamin. Das sind oft alte Kamine bei Häusern, die heute mit einer Wärmepumpe heizen.
    - Übrige Gemeinde (`kamine_lidar.py --nur-gemeinde`): 1755 Häuser in 468 Zellen von 140 m. Die Gegenprobe nutzt das neueste SWISSIMAGE 10 cm (swisstopo, OGD), gelesen als Ausschnitt aus den COG-Dateien (meist Befliegung 2024).
      - Der Bildversatz wird je Zelle bestimmt. Er gilt als verlässlich, wenn der beste Versatz deutlich über dem Median aller geprüften Versätze liegt und nicht am Rand des Suchbereichs. Diese Regel gilt auch dort, wo der Ort fast senkrecht unter der Aufnahme liegt (Versatz nahe null). In 257 von 468 Zellen gilt das nicht; dort wird der Median der verlässlichen Zellen im Umkreis von 600 m verwendet.
      - Ergebnis: 1353 Erhebungen, davon 464 im Bild bestätigt.
      - Sichtprüfung: Von 60 bestätigten Funden sind nur rund zwei Drittel klar Kamine; die Fehlfunde sind Dachränder und Flachdachbrüstungen. Die Bildmerkmale trennen das nicht sauber.
      - Deshalb gilt ausserhalb der Fokusflächen: Die Messung bestimmt nur die Lage eines Kamins, den das GWR belegt (Feuerung). Es kommen keine Kamine dazu, und es werden höchstens so viele gemessene Kamine übernommen, wie das GWR Feuerungen führt. In einer Stichprobe von 72 solchen Funden sind rund 80 % klar Kamine.
      - Ergebnis im Spiel: Bei 180 Häusern steht der GWR-Kamin jetzt an der gemessenen Stelle.
      - Versuch mit strengeren Regeln für Häuser ohne Feuerung im GWR (10.12.2026). Die Regeln wurden vorher festgelegt: mindestens 8 Punkte, Spitze 0,8 bis 2,6 m über dem Dach, Helligkeit im Bild mindestens 70. Das ergab 100 Funde. Davon wurden 60 zufällig gewählt und im Bild geprüft (Ausschnitt 4 × 4 m, um den Bildversatz verschoben):
        - 41 sind klar Kamine (68 %).
        - 8 sind Dachränder oder Kanten.
        - 7 sind runde Aufbauten mit rundem Schatten, vermutlich Satellitenschüsseln.
        - 4 sind unklar.
        - Das liegt unter der Schwelle von 80 %. Deshalb wurde der Versuch nicht übernommen, und diese Häuser bekommen keinen Kamin.
        - Nachgeprüft an denselben 60 Funden: Auch weitere Messwerte trennen die Fehlfunde nicht. Viele echte Kamine liegen 0,5 bis 0,7 m vom Grundrissrand, ebenso wie die Fehlfunde an Kanten. Die Höhe über Boden schliesst gleich viele echte Kamine aus wie Fehlfunde. Die runden Aufbauten gleichen den Kaminen in Punktzahl, Höhe über Dach, Ausdehnung und Helligkeit.
      - Wo kein Fund bestätigt ist, bleibt die Lage genähert. Ohne Gegenprobe im Bild wären an der Fläcke nur rund ein Drittel der Funde Kamine.
- **Wärmepumpen:**
  - Bedingung: Wärmepumpe (7410, 7411) mit Energieträger Luft (7501).
  - Ergebnis: 115 Aussengeräte, je 1 × 0,8 × 0,4 m, hellgrau mit Lüftergitter, auf einem Sockel.
  - Lage, genähert: an der Wand, die am weitesten von der nächsten Strasse wegschaut (Gartenseite), nicht an Eingang, Laden oder Brandmauer.
  - Wärmepumpen mit Erdsonde haben kein Aussengerät und bekommen keines.
- **Sonnenkollektoren:**
  - Bedingung: Warmwasser mit Energieträger «Sonne (thermisch)» (7570) oder Erzeuger «Thermische Solaranlage» (7620).
  - Ergebnis: 11 Felder zu rund 5 m², platziert wie die Solarmodule.
- **Ziegelstruktur:**
  - Geneigte Dachflächen mit Luftbild (Neigung 14° bis 75°) bekommen bis rund 120 m Entfernung eine Ziegelstruktur. Die Reihen liegen 33 cm auseinander und folgen dem Gefälle; die Ziegel sind 24 cm breit und versetzt.
  - Farbe, Flecken und Dachfenster bleiben aus dem Luftbild.
  - Die Dachdeckung selbst ist nicht belegt. Blech- und Eternitdächer bekommen dieselbe Struktur. Das ist eine Näherung.
- **Boden, Feinstruktur nach Belag:** Bis 30 m vor der Kamera bekommt das Luftbild eine Körnung von 1 bis 2 cm.
  - Grün im Luftbild (Rasen, Wiese): stärker und unregelmässig.
  - Grau ohne Farbe (Asphalt, Beton, Platten): fein.
  - Sonst (Kies, Erde): grob.
  - Der Belag selbst kommt aus der Farbe des Luftbilds. Die Bodenbedeckung der amtlichen Vermessung (geodienste.ch) ist in dieser Umgebung gesperrt.
- **Fensterglas:**
  - Die Scheiben im Fensteratlas haben eine Glasmaske. Dort spiegelt sich der aktuelle Himmel, abhängig vom Blickwinkel: flach betrachtet stark, frontal schwach (Fresnel). Nach unten gespiegelt zeigt das Glas eine dunkle Gegenseite.
  - Es wird nichts erfunden: Gespiegelt werden nur die Himmelsfarben des Spiels.

## Dachtextur lagekorrigiert (10.12.2026)

- Die Dächer tragen das Luftbild als Textur. Das Luftbild ist aber nicht senkrecht aufgenommen: Ein Dachpunkt liegt darin um k · Höhe über Boden versetzt, bei einem 12 m hohen Dach bis 3 m (siehe Kamine).
- Bisher wurde die Textur ohne diesen Versatz aufgelegt. Dachfenster, Kamine, Modulfelder und Grate des Bildes lagen deshalb neben der Dachform, und die gemessenen 3D-Kamine und -Module standen doppelt.
- Jetzt verschiebt das Spiel die Texturkoordinaten jeder Dachecke um k · (Höhe über dem Hausfuss). k gilt je 140-m-Feld des Fokusbilds und steht in `ort/neigung.json` (geschrieben von `pipeline/kamine_lidar.py`).
- Für die fünf 10-cm-Fokusbilder; dort ist der Versatz gemessen und mit Kaminen und Modulfeldern geprüft. Für die übrige Gemeinde siehe «Luftbild 20 cm für die übrige Gemeinde».
- In Gunzwil ist der Versatz nahe null (Ort fast senkrecht unter der Aufnahme), dort ändert sich nichts.
- Geprüft für die Ortsbilder ausserhalb (`z/l_*.jpg`, 1 m je Pixel): Der Kantenvergleich mit der Punktwolke ergibt dort keinen verlässlichen Versatz (Werte am Rand des Suchbereichs, je Feld widersprüchlich, nicht passend zum 10-cm-Bild derselben Stelle). Bei 1 m je Pixel sind 1 bis 3 m Versatz zu wenig Bildpunkte. Deshalb keine Korrektur ausserhalb der Fokusflächen. **Überholt am 11.12.2026:** Die Ortsbilder sind jetzt aus dem 10-cm-Bild neu gerechnet und dort in 20 cm gemessen, siehe «Ortsbilder als Orthofoto».

## Echtes Orthofoto für die fünf Fokusbilder (10.12.2026)

- **Problem:** Das Spiel legt das Luftbild auch auf den Boden. Wegen des Bildversatzes liegen neben jedem Haus Dachrand und Fassade auf dem Boden. Bei einem 10 m hohen Haus ist dieser Streifen 1 bis 3 m breit.
- **Verfahren:** `pipeline/orthofoto.py` (Umsetzung):
  - Gebäudehöhe über Boden aus der Punktwolke swissSURFACE3D 2026: Klasse 6, höchster Punkt je 0,2-m-Zelle. Das Gelände kommt aus Klasse 2.
  - Umriss geschlossen und geglättet; Flächen unter 4 m² fallen weg.
  - Randzellen haben oft Fassadenpunkte und sind daher zu tief. Sie bekommen die Dachhöhe der Nachbarn.
  - Jeder Dachpunkt nimmt seine Farbe vom Bildpunkt Lage + k · Höhe. k ist der gemessene Bildversatz je 140-m-Feld (`ort/neigung.json`).
  - Verdeckt ist der Boden unter der Strecke Hausfuss → versetztes Dach, also Fassade und Dach im Bild, mit einem Saum von 0,4 m.
  - Verdeckter Boden wird mit dem angrenzenden sichtbaren Boden gefüllt, über die Lochkante gespiegelt. Rasen bleibt Rasen, Belag bleibt Belag.
  - Gebäude geben keine Farbe ab. Sichtbarer Boden bleibt Pixel für Pixel das Original.
  - Baumkronen: Klasse 3 über 3 m, Einzelbäume und Gruppen von 8 bis 500 m². Jede Krone bekommt eine einzige Höhe (75-%-Wert) und wird als Ganzes verschoben. Wald (grössere Flächen) blieb zuerst, wie er im Bild ist: Als Block verschoben entstanden blockige Flecken in den Kronenlücken. Seit dem 11.12.2026 wird er mit geglätteter Kronenhöhe verschoben, siehe «Wald an der wahren Stelle».
    - Grund: Ein erster Versuch mit der Höhe je Pixel war fleckig, weil die Kronen in der Punktwolke zu unruhig sind.
    - So liegt die Krone im Bild unter dem 3D-Baum des Spiels. Die versetzte zweite Krone daneben (bei 10 bis 20 m hohen Bäumen 2 bis 6 m) ist mit Boden gefüllt.
  - Dachteile, die im Bild hinter einem höheren Bauteil liegen (Kirchendach hinter dem Turm, tieferer Hallenteil), werden mit dem sichtbaren Dach daneben gespiegelt. Vorher wurde dort verwischt.
- **Ergebnis:** `z/f_<name>_o.jpg`. In `ort/fokus.json` steht `datei` = Orthofoto, `datei_roh` = Originalbild und `ortho` = true.
  - Das Spiel nimmt für diese Bilder keinen Bildversatz mehr; die Dächer liegen schon an der wahren Stelle.
  - Kamine, Solar, Mauern, Kleinbauten und Fokusobjekte messen weiter im Originalbild.
  - Nach einem neuen Lauf von `fokus.py` muss `orthofoto.py` erneut laufen.
- **Anteile:**

  | Fokusbild | Gebäude und Kronen | Boden verdeckt | Dach verdeckt (hinter höherem Bauteil, gespiegelt) |
  |---|---|---|---|
  | Chappelhof | 21 % | 4,4 % | 0,22 % |
  | Fläcke | 29 % | 5,6 % | 0,48 % |
  | Gunzwil | 27 % | 1,5 % | 0,04 % |
  | Neudorf | 24 % | 4,8 % | 0,26 % |
  | Schwarzenbach | 18 % | 3,1 % | 0,12 % |
- **Sichtprüfung** (Ausschnitte Chappelhof, Fläcke, Neudorf, Gunzwil, Original neben Orthofoto):
  - Die Fassaden auf dem Boden sind weg, Dachränder sitzen auf dem Hausfuss.
  - Die gefüllten Streifen tragen die Struktur des Nachbarbodens.
- **Grenzen:**
  - Gespiegelt wird auch, was am Lochrand steht, etwa der Teil eines Autos.
  - Wo der Umriss in der Punktwolke vom Bild abweicht, bleibt ein schmaler heller Rest der Dachkante.
  - Was im Original wirklich unter dem Dachrand liegt (Sockel, Kies), ist nicht bekannt; die Füllung ist genähert.
  - Die 20-cm-Gemeindebilder: siehe unten «Orthofoto der Gemeindekacheln».
- **Prüfung** (`pruefung_*_ortho.json`):
  - Handy: Wegpunkte 2 von 2, 0 Kollisionen, 9 von 9 Prüfwänden bei 0,42 m, keine doppelte Geometrie, 0 Fehler. Abweichung von der Fahrbahnachse 1,30 m, 8,5 Bilder/s, 135 Texturen.
  - Desktop: dieselben Werte (2 von 2, 0 Kollisionen, 9 von 9, keine doppelte Geometrie, 0 Fehler), 1,7 Bilder/s.
  - Die Achsabweichung war bei der Desktop-Fahrt einmal 5,7 m: Das Auto stockte an der Einmündung zur Fläcke. Die Nachfahrt (`pruefung_desktop_ortho_fahrt2.json`) ergab 1,83 m, wie bei früheren Läufen (1,4 bis 2,3 m). Geometrie ändert das Orthofoto nicht.
  - Nachtrag 11.12.2026: Seither 6 weitere Desktop-Fahrten mit Orthofotos (`_ortho_g`, `_ortho_baum`, `_ortho_v3`, `_ortsbild`, `_wald` und die Nachfahrt): 1,37 bis 1,83 m. Die 5,7 m kamen nicht wieder vor. Es war ein einmaliges Stocken der Testfahrt bei Software-Grafik (Chromium ohne Grafikkarte, 1,4 bis 2,5 Bilder/s), kein Fehler der Strasse oder der Bilder.
  - Freie Kamera an 7 Stellen (Chappelhof, Fläcke) vorher und nachher: 0 Seitenfehler.
- **Orthofoto der Gemeindekacheln (20 cm):** `pipeline/orthofoto.py --gemeinde`.
  - Dort gibt es keine Punktwolke im Cache. Die Dachhöhe kommt aus den Dachdreiecken der Spielgebäude (`r/*.b3z`, swissBUILDINGS3D), je Bildpunkt gerastert.
  - Das Gelände darunter kommt aus swissALTI3D 2 m: neuestes Jahr je km-Kachel, nur der Ausschnitt als COG-Bereichsabfrage, bilinear.
  - So liegt jedes Dach im Orthofoto genau unter dem Spieldach. Die Dachtextur im Spiel sieht vorher (Bildversatz) und nachher (Orthofoto) gleich aus.
  - Bildversatz und Füllung wie bei den Fokusbildern (Saum 0,4 m, Übergang zwischen den 140-m-Feldern 6 m).
  - Baumkronen: swissSURFACE3D 2026, COPC-Bereichsabfrage in 0,7-m-Auflösung (rund 1,4 Mio. Punkte, 5 s je Kachel), nur Boden und Vegetation. Gleiche Regel wie in den Fokusbildern (8 bis 500 m²; Wald seit 11.12.2026 mit geglätteter Höhe).
  - **Bildversatz neu gemessen (Dachkanten, `orthofoto.schaetze_k`):**
    - 100 der 166 Kacheln hatten bisher Versatz 0. Das war keine Messung, sondern ein Rückfall: Der Kantenvergleich mit der Punktwolke fand dort keine deutliche Spitze.
    - Neu: Kanten der Spieldächer (r/*.b3z, Gradient der Dachhöhe) gegen Kanten im Bild. Versatz in Schritten von 0,04, dann 0,01, Suchbereich ±0,4.
    - Verlässlich ab 2500 Kantenpunkten je 140-m-Feld, Spitze 3,5 Standardabweichungen über dem Median aller Versätze, |k| höchstens 0,35: 296 von 551 Feldern.
    - Ein Feld, das um mehr als 0,15 vom Median seiner Nachbarn (600 m) abweicht, gilt als Ausreisser. Übrige Felder: Median der verlässlichen im Umkreis von 600 m, sonst der alte Wert.
    - Gegenprobe: Wo die alte Messung einen Wert hatte (84 Felder), liegt die neue im Mittel 0,02 (kx) bzw. 0,03 (kz) daneben.
    - Sichtprüfung mit eingezeichneten Dachumrissen:
      - In einer Kachel mit altem Wert 0 sitzen die Umrisse erst mit dem neuen Versatz auf den Dächern.
      - In 4 Feldern mit der grössten Abweichung alt/neu (über 0,1) sitzt der neue Versatz auf den Dachkanten, der alte liegt südlich daneben.
    - Jetzt haben nur noch 13 Kacheln Versatz 0.
  - **Fehler behoben:** Das grobe Koordinatenraster (33 × 33) wurde mit verschobenen Ecken auf das Bild übertragen. Das Gelände unter den Dächern lag dadurch bis 1,5 % der Kachelbreite daneben (weniger als ein Bildpunkt Versatz). Behoben in `orthofoto.fein`.
  - 166 Kacheln:
    - 140 als Orthofoto (`z/g_*_o.jpg`, zusammen 131 MB). Dort sind im Mittel 0,6 % der Fläche verdeckter Boden, höchstens 3,7 %.
    - 13 mit Versatz null und 13 mit Versatz unter einem Bildpunkt (verdeckter Boden unter 0,05 %): Original behalten.
  - Frühere Stände (27 Kacheln nur Gebäude, dann 45 Kacheln mit Bäumen) waren live; dieser Stand ersetzt sie.
  - Prüfung dieses Stands (`pruefung_*_ortho_v3.json`): Handy und Desktop je Wegpunkte 2 von 2, 0 Kollisionen, 9 von 9 Prüfwänden, keine doppelte Geometrie, 0 Fehler; Abweichung von der Fahrbahnachse 0,90 m bzw. 1,37 m.
  - Sichtprüfung an 4 zufälligen Kacheln (je die Stelle mit der grössten Änderung): Dächer auf dem Hausfuss, Fassadenstreifen durch Boden ersetzt.
  - Freie Kamera an 2 Stellen vorher und nachher: 0 Seitenfehler.
  - Grenzen: Gebäude ohne swissBUILDINGS3D-Dach (nur OSM-Umriss) werden nicht verschoben. Wald siehe «Wald an der wahren Stelle».
  - Prüfung (`pruefung_*_ortho_g.json`, alle 32 Orthofotos): Handy und Desktop je Wegpunkte 2 von 2, 0 Kollisionen, 9 von 9 Prüfwänden bei 0,42 m, keine doppelte Geometrie, 0 Fehler. Abweichung von der Fahrbahnachse 1,01 m bzw. 1,40 m; 8,1 bzw. 1,7 Bilder/s. Damit drei Desktop-Fahrten mit Orthofoto: 5,7 m (Stocken an der Einmündung), 1,83 m, 1,40 m.
- **Wald an der wahren Stelle (11.12.2026):**
  - Vorher lag der Wald im Bild um k · Kronenhöhe versetzt, bei 25 m hohen Bäumen und k = 0,2 um 5 m. Die 3D-Bäume des Spiels stehen aber an der wahren Stelle aus swissSURFACE3D. Am Waldrand lag deshalb ein dunkler Kronenstreifen auf Wiese oder Weg neben den 3D-Bäumen.
  - Neu (`kronen_raster` in `pipeline/orthofoto.py`): Wald (zusammenhängende Kronen über 500 m², Lücken im Kronendach unter 300 m² gehören dazu) bekommt eine geglättete Kronenhöhe. Das ist das Mittel der Kronenhöhe im Umkreis von 2,5 m, nur über Wald gerechnet, damit der Waldrand die volle Höhe behält. Damit verschiebt sich der Wald stetig und ohne Flecken. Freigelegter Boden am Waldrand wird wie bei den Dächern gespiegelt aufgefüllt.
  - Pilot an 2 Waldkacheln: Mit den Spielkronen als Vorlage passte der Waldrand im Bild vorher am besten bei k = (0,33, −0,01), mit schwachem Messsignal (z = 2,0). Nachher passt er bei k = 0 mit z = 4,1. Der Rest-Versatz ist also weg. Bei der zweiten Kachel ist der Dachversatz fast null, dort ändert sich der Wald kaum.
  - Gemeindekacheln: alle neu gerechnet. 150 sind jetzt Orthofotos; 10 kamen dazu, weil der Wald dort mehr als einen Bildpunkt verschiebt. Die Fokusbilder enthalten keinen Wald über 500 m² und bleiben gleich.
  - Sichtprüfung an 6 Kacheln (je die Stelle mit der grössten Änderung): Waldränder und Baumgruppen sitzen an der wahren Stelle. Wege und Wiese am Rand sind gespiegelt aufgefüllt. Im Nadelwald mit starkem Versatz wirken die Kronen leicht verzogen; am Boden verdecken die 3D-Bäume diese Stellen.
  - Prüfung (`pruefung_*_wald.json`): Handy und Desktop je Wegpunkte 2 von 2, 0 Kollisionen, 9 von 9 Prüfwänden bei 0,42 m, keine doppelte Geometrie, 0 Fehler. Abweichung von der Fahrbahnachse 0,89 m bzw. 1,37 m.
- **Grenze steile Turmhelme:** Die Kirchturmspitze an der Fläcke ist zu steil für eine Umrechnung von oben: Die Höhe ändert sich auf 2 m um 20 m, und das Bild zeigt dort die Seitenflächen. Die Spitze bleibt unscharf. Der 3D-Turm des Spiels ist davon nicht betroffen. Nachmessung am Turm der Stiftskirche (55 m, 12.12.2026):
  - Die steilen Helmflächen, 762 m², bekommen nur die Dachfarbe, kein Luftbild. Das Luftbild kommt nur auf Flächen mit Normalen-y ≥ 0,35.
  - Mit Luftbild texturiert sind oberhalb von 25 m nur 3,5 m².
  - Von oben und von der Seite liegt kein verschmierter Turmhelm auf dem Boden neben dem Turm.
  - Seit 12.12.2026 bekommen Turmhelme oberhalb von 25 m gar kein Luftbild mehr, auch nicht die flachen Teile (`helmY` in `src/c_zone.js`), sondern die Dachfarbe.
    - Als Turmhelm gilt ein Bau, dessen Flächen oberhalb von 25 m über Boden mehr als 5-mal so viel steile wie flache Fläche haben, mindestens 20 m² steil.
    - Geprüft: Fläcke 1 von 4 Bauten über 25 m (Stiftskirche); Zürich-Innenstadt (1,5 km) 7 von 396, alle Kirchtürme.
    - Hochhäuser mit flachem Dach (bis 4629 m² flach) sind nicht betroffen.
    - Vorher/nachher an zwei Zürcher Türmen kaum ein Unterschied, keine Nebenwirkung an Nachbardächern.
- Nachprüfung mit Kronen und gespiegelten Dachteilen: freie Kamera Chappelhof und Fläcke, 0 Seitenfehler. Fahr- und Wandprüfung (`pruefung_*_ortho_baum.json`): Handy und Desktop je Wegpunkte 2 von 2, 0 Kollisionen, 9 von 9 Prüfwänden, keine doppelte Geometrie, 0 Fehler; Abweichung von der Fahrbahnachse 0,97 m bzw. 1,37 m.
- **Nicht übernommen: Schatten aus dem Luftbild entfernen.**
  - Sonnenstand aus dem Bild gemessen: Schattenmaske aus dem 0,2-m-Höhenmodell, Suche über Azimut und Höhe. Bester Wert 106° / 42°.
  - Drei Arten der Aufhellung versucht: Verstärkung je Farbkanal; Übertragung von Mittelwert und Streuung mit Entrauschen; eigene Behandlung von Rasen im Schatten.
  - Ergebnis: violettes Rauschen und helle Säume, später grau-violette Flecken auf Rasen. Das Bild war nicht besser als mit Schatten. Die Schatten bleiben.

## Luftbild 20 cm für die übrige Gemeinde (10.12.2026)

- `pipeline/gemeinde_bilder.py`: 166 Kacheln à 420 × 420 m, je mit mindestens einem Haus ausserhalb der fünf 10-cm-Fokusbilder (zuerst 62 Kacheln ab 10 Häusern, dann Weiler ab 3 Häusern, dann Einzelhöfe). Sie decken alle 1846 übrigen Häuser ab. Bei 2 abgelegenen Kacheln gibt es keinen Bildversatz im Umkreis von 600 m; dort bleibt die Dachtextur unkorrigiert.
- Quelle: SWISSIMAGE 10 cm (© swisstopo, offene Daten), neuestes Jahr je km-Kachel. Gelesen wird nur der Ausschnitt aus der COG-Datei, in der Übersichtsstufe 20 cm, umgerechnet wie die Fokusbilder. Je Kachel 2048 px, zusammen 152 MB.
- 20 statt 10 cm, weil das Spiel im Umkreis der Kamera mehrere Bilder zugleich hält. Neu lädt es höchstens die 9 nächsten scharfen Bilder (Handy 4) und gibt weiter entfernte frei.
- Gelände und Dächer bekommen dort 20 cm statt der 1-m-Ortsbilder. Die Dachtextur ist mit dem Bildversatz aus dem Kaminlauf lagekorrigiert (je 140-m-Feld; sonst Median im Umkreis von 600 m), Eintrag in `ort/neigung.json`.
- Die Bilder liegen wie die Fokusbilder unter `z/` und nicht im Repository.
- Prüfung (`pruefung_*_gbild.json`): Desktop und Handy je Wegpunkte 2 von 2, 0 Kollisionen, 9 von 9 Prüfwänden bei 0,42 m, keine doppelte Geometrie, 0 Seitenfehler. Abweichung von der Fahrbahnachse Desktop 1,37 m, Handy 0,97 m. Texturen an der Fläcke 178 (Desktop) und 137 (Handy), vorher 179 und 136; Bilder/s 1,4 und 6,7 wie vorher.
- Mit allen 119 Kacheln (Handy, `pruefung_handy_gbild119.json`): Wegpunkte 2 von 2, 0 Kollisionen, 9 von 9 Prüfwänden bei 0,42 m, keine doppelte Geometrie, 0 Seitenfehler, 134 Texturen, 6,5 Bilder/s.
- Mit allen 166 Kacheln (`pruefung_*_gbild166.json`): Desktop und Handy je Wegpunkte 2 von 2, 0 Kollisionen, 9 von 9 Prüfwänden bei 0,42 m, keine doppelte Geometrie, 0 Seitenfehler; Abweichung von der Fahrbahnachse 1,37 m bzw. 0,95 m; Bilder/s 1,4 bzw. 6,5 wie vorher. Desktop: 562 Zeichenaufrufe statt 393 und 537 000 statt 498 000 Dreiecke an der Fläcke, weil jedes nahe Bild eigene Boden- und Dachstücke hat. Handy: 165 Zeichenaufrufe wie vorher (höchstens 4 Bilder).
- Vorschau (Artefakt): alle 166 Kacheln, für die Grenze von 256 MB je Version mit JPEG-Qualität 58 statt 85 neu gespeichert (gleiche Auflösung).

## Ortsbilder als Orthofoto (11.12.2026)

- **Bisher:** `z/<id>.jpg`, 1 m je Pixel. Die Dächer lagen im Bild um k · Höhe neben dem Hausfuss, ohne Korrektur (siehe «Dachtextur lagekorrigiert»).
- **Neu:** `pipeline/ortsbilder.py` rechnet alle 183 Orte aus `w/places.json` neu aus SWISSIMAGE 10 cm. Es nimmt das neueste Jahr je km-Kachel und liest nur den Ausschnitt aus der COG-Datei.
- **Auflösung:** mindestens 2048 px und mindestens 1 m je Pixel wie bisher, höchstens 4096 px. Das ist die Grenze für Desktop im Spiel; das Handy verkleinert weiter auf 2048 px wie bisher.
  - 114 Dörfer: 2048 px, also 0,78 m statt 1 m je Pixel.
  - 48 Orte mit 2400 px, 14 mit 3200 px, 6 mit 4000 px: gleich fein wie bisher, aber schärfer.
  - 1 Ort mit 4,8 km Bildbreite: 4096 px (1,17 m). Das alte Bild hatte 4800 px, wurde im Spiel aber ebenfalls auf 4096 px verkleinert.
  - Ein erster Durchgang mit fest 2048 px hätte die grossen Orte unschärfer gemacht (bis 2 m je Pixel). Er wurde in der Sichtprüfung bemerkt und für 66 Orte neu gerechnet.
- **Bildversatz (erster Durchgang, überholt am 12.12.2026, siehe «Versatz je Feld»):** gemessen in den 6 Feldern à 300 m mit den meisten Dachkanten, in 20 cm. Es ist derselbe Kantenvergleich wie bei den Gemeindekacheln (Spieldächer über swissALTI3D).
  - Ein Wert gilt für den ganzen Ort, und nur wenn mindestens 3 Felder verlässlich sind und übereinstimmen (Median-Abweichung höchstens 0,07 je Achse). Sonst bleibt das Bild, wie es aufgenommen ist.
  - Korrigiert: 132 von 183 Orten. Median |k| 0,015 (Ost-West) und 0,045 (Nord-Süd), höchstens 0,105 und 0,185; ein 12 m hohes Dach rückt also um bis zu 2,2 m.
  - Nicht korrigiert: 49 Orte mit widersprüchlichen Feldern, zum Beispiel bei mehreren Flugstreifen im Bild, und 2 Orte mit Versatz null.
- **Orthofoto:** wie bei den Fokusbildern. Dächer und Einzelbäume (Kronen 8 bis 500 m²) kommen an die wahre Stelle, verdeckter Boden wird gespiegelt aufgefüllt. Wald seit 11.12.2026 ebenfalls (siehe «Wald an der wahren Stelle»). Im Mittel waren 0,35 % des Bodens verdeckt, höchstens 4,3 % (Winterthur).
- **Grenzlücken:** Ausserhalb der SWISSIMAGE-Abdeckung bleibt das neue Bild schwarz. Das betrifft nur Rheinfelden: Die deutsche Seite macht 11 % des Bildes aus. Seit 12.12.2026 kommen dort die DOP20 Baden-Württemberg hinein (siehe unten); vorher war es das alte Ortsbild, weichgezeichnet.
- **Spiel:** `ort/ortsbilder.json` enthält je Ort Datei, Breite, Versatz und Messwerte. `initPlaces` nimmt `z/<id>_o.jpg`, sonst das alte Bild. Die Bilder liegen unter `z/` und nicht im Repository. Zusammen sind es 276 MB, bisher 152 MB. Geladen wird je Ort wie bisher.
- **Sichtprüfung:**
  - Vorher und nachher im Massstab 1:1 an Winterthur, Bern, Basel, Zürich, Luzern, Rheinfelden und 6 zufälligen Orten.
  - Dächer auf dem Grundriss (in Bern zum Beispiel der Münsterturm), keine Säume, keine Nähte, keine schwarzen Flächen. Alle 183 Bilder wurden zusätzlich automatisch auf grosse schwarze Flächen geprüft: keine.
- **Prüfung** (`pruefung_*_ortsbild.json`, mit allen 140 Gemeinde-Orthofotos und den neuen Ortsbildern):
  - Handy und Desktop je Wegpunkte 2 von 2, 0 Kollisionen, 9 von 9 Prüfwänden bei 0,42 m, keine doppelte Geometrie, 0 Fehler.
  - Abweichung von der Fahrbahnachse 0,85 m (Handy) und 1,37 m (Desktop); 10,2 bzw. 2,5 Bilder/s.
  - Freie Kamera über Zürich (4000 px), Ruswil und Rheinfelden: Bilder geladen, 0 Seitenfehler.
- **Laufzeit:** etwa 5 Stunden mit 3 Prozessen, grosse Städte je etwa 10 Minuten und bis 3 GB Speicher. Abbrüche durch Verbindungsfehler (2 Orte) holt der nächste Lauf nach; er überspringt fertige Orte.

### Ortsbilder: Versatz je Feld und Bäume überall (12.12.2026)

- **Befund:** Ein Versatz für den ganzen Ort stimmt nicht. In Emmen zeigen die Dachkanten, je 300-m-Feld im Ortsbild selbst gemessen (1 m), einen Sägezahn quer zu den Ost-West-Flugstreifen von SWISSIMAGE:
  - Nord-Süd-Versatz zeilenweise −0,05 / +0,05 / +0,13 / −0,10 / −0,02 / +0,10 / −0,08, längs der Zeile fast gleich.
  - Das passt zur Aufnahme: 300 m quer zum Streifen ändern k um etwa 0,08, das entspricht rund 3700 m Flughöhe über Grund. Der Sprung zum nächsten Streifen beträgt etwa 0,23.
  - Der bisherige Wert +0,105 war in rund der Hälfte der Felder falsch, teils mit falschem Vorzeichen.
- **Wahl der Füllregel:** an 12 Orten geprüft. Jedes sichere Feld wurde weggelassen und aus den übrigen vorhergesagt, 168 Felder.

  | Regel | Fehler Median | 90 % |
  |---|---|---|
  | Sichere Felder derselben Zeile (bis 3 Felder, nach Abstand gewichtet) | 0,027 | 0,05 |
  | Ein Versatz für den ganzen Ort (bisher) | 0,06 | 0,16 |
  | Keine Korrektur | 0,07 | 0,19 |
  | Nachbarn quer zur Zeile (3×3) | 0,065 | 0,14 |

  Mittelsichere Messungen (z ≥ 2,5, mindestens 1000 Kantenpixel) weichen von der Zeilenvorhersage im Median 0,04 ab.
- **Regel je Feld** (`feld_k` in `pipeline/ortsbilder.py`), in dieser Reihenfolge:
  1. Sichere eigene Messung (wie bei den Gemeindekacheln). Ausreisser werden verworfen: mehr als 0,1 neben mindestens zwei übereinstimmenden Nachbarn der Zeile.
  2. Sichere Felder derselben Zeile.
  3. Mittelsichere eigene Messung.
  4. Mittelsichere Felder der Zeile.
  5. Sonst 0.
- **Gemessen nur an Dachkanten:** Mit Baumkronen rasteten 16 von 168 sicheren Feldern bei −0,30 bis −0,34 ein (Orte AL, AR, TH), vermutlich an den Schattenkanten der Bäume. Mit Dächern allein lag nur 1 von 106 über 0,2. Werte über 0,22 gelten als unplausibel. Angewendet wird der Versatz trotzdem auf Dächer und Bäume, denn die Schrägsicht verschiebt beide gleich.
- **Bäume für alle Orte:** Für 72 Orte gibt es swissSURFACE3D nur als LAS-ZIP 2020, ohne COPC. Darunter sind 61 der 132 Orte, die bisher einen Versatz hatten; dort fehlte bisher jede Baumkorrektur.
  - Neu: Höhe über Boden = swissSURFACE3D Raster (Oberflächenmodell 0,5 m, COG, auf 1 m gemittelt) minus swissALTI3D, Spielgebäude mit 2 m Rand ausgenommen.
  - Unterschied: Das Modell ist von 2020, das Luftbild ist neuer. Gefällte oder neue Bäume liegen deshalb falsch.
  - Bäume aus der Punktwolke: 111 Orte; aus dem Oberflächenmodell: 72 Orte.
- **Ergebnis für alle 183 Orte** (8886 Felder):

  | Quelle des Versatzes | Anteil |
  |---|---|
  | Sicher gemessen | 5 % |
  | Aus der Zeile | 14 % |
  | Mittelsicher | 21 % |
  | Mittelsicher aus der Zeile | 30 % |
  | Ohne Korrektur (keine Dächer messbar: Wiese, Wald, See) | 30 % |

  - Die 45 bisher unkorrigierten Orte haben jetzt alle einen Versatz. Nur AP und Altwis bleiben ohne, dort sind keine Dächer messbar.
  - Die Spanne des Nord-Süd-Versatzes je Ort liegt im Median bei 0,24.
  - Messwerte je Feld: `pipeline/ortsbilder_messung/<ort>.json`.
- **Sichtprüfung** mit den Umrissen der Spieldächer über vorher und nachher, je an der Stelle mit der grössten Änderung. Zürich Hauptbahnhof, Bern (2 Felder), St. Gallen (vorher unkorrigiert), Emmen, Winterthur (+0,185 → −0,18), AL, Basel:
  - Die Dachtextur liegt jetzt im Umriss.
  - Vorher ragten Dächer 2 bis 3 m über den Umriss, mit sichtbaren Fassadenstreifen daneben.
  - Zwischen den Feldern gibt es keine Nähte (6 m weicher Übergang).
- Keine schwarzen Flächen in den 183 Bildern. Zusammen 270 MB.

### Rheinfelden: deutsche Seite aus den Orthophotos Baden-Württemberg (12.12.2026)

- **Bisher:** Nördlich der Grenze im Rhein reicht SWISSIMAGE nicht hin. Dort lag das alte, grobe Ortsbild, weichgezeichnet, mit sichtbarer Kante (11 % des Bildes).
- **Neu:** Digitale Orthophotos 20 cm Farbe des Landesamts für Geoinformation und Landentwicklung Baden-Württemberg (DOP20, «grenzscharf – Landesgrenze»).
  - Lizenz: offene Daten, Datenlizenz Deutschland – Namensnennung – Version 2.0 (dl-de/by-2-0); so steht es in den Dienstangaben (AccessConstraints) und im INSPIRE-Metadatensatz.
  - Quellenvermerk: «Datenquelle: LGL, www.lgl-bw.de, dl-de/by-2-0», verändert (zugeschnitten, umgerechnet, Farben angeglichen). Er steht auch in der Quellenzeile des Spiels.
  - Abruf: WMS `owsproxy.lgl-bw.de/owsproxy/ows/WMS_LGL-BW_ATKIS_DOP_20_C`, Ebene `IMAGES_DOP_20_RGB`, Version 1.1.1 in EPSG:4326 (Länge vor Breite). Das Spielraster ist in Länge und Breite linear, deshalb sind keine Umrechnungsfehler zu erwarten.
  - Anfragen über 2400 px liefert der Dienst leer. Deshalb werden 2×2 Kacheln in 0,5 m geholt und auf 1 m verkleinert. Zwischenspeicher: `data/dop_bw/`.
  - Für diesen Host wurde die Netzwerkfreigabe der Umgebung erweitert (`owsproxy.lgl-bw.de`), mit Zustimmung.
- **Einfügen** (`luecken` in `pipeline/ortsbilder.py`):
  - Wo SWISSIMAGE fehlt, kommen die DOP20 hinein.
  - Farben: je Kanal Quantile 1 bis 99 % auf der gemeinsamen Fläche an SWISSIMAGE angeglichen. SWISSIMAGE reicht ein Stück über die Grenze, die gemeinsame Fläche ist also gross.
  - Übergang weich auf wenigen Metern. Nur wo beide Quellen fehlen, bleibt das alte Ortsbild.
  - Gebäude auf der deutschen Seite hat das Spiel keine, deshalb gibt es dort keine Lagekorrektur.
- **Sichtprüfung:** Die deutsche Seite ist so scharf wie die Schweizer Seite, an der früheren Kante ist keine Naht zu sehen.
- **Grenze:** Nördlich des Ausschnitts (2,4 km) gilt die allgemeine Stufe ausserhalb der Ortsbilder: Landeskacheln von 102,4 km, rund 25 m je Pixel (`w/n_*.jpg`), darunter das Landesbild mit 91 m je Pixel. Das ist gleich wie in der Schweizer Landschaft zwischen den Orten. Die Figur kommt dort nicht hin, das Spiel endet an der Landesgrenze.

### Landschaft zwischen den Orten: 6,25 m für die ganze Schweiz (12.12.2026)

- **Bisher:** Ausserhalb der Ortsbilder und der scharfen Strassenkacheln hatte die Landschaft 25 m je Pixel (`w/n_*.jpg`, 102,4 km). Nur der Kanton Luzern hatte 6,25 m (`w/l_*.jpg`, 9 Kacheln à 25,6 km, `nat.py` Stufe `lu14`).
- **Neu:** `pipeline/landbild.py` erzeugt dieselbe 6,25-m-Ebene für die ganze Schweiz.
  - Gebiet: Landesgrenze des Spiels (`BORDER` in `src/a_core.js`) plus 3 km.
  - Ergebnis: 98 Kacheln, davon 89 neu, zusammen 324 MB.
  - Quelle: SWISSIMAGE (© swisstopo, offene Daten) über WMTS, Zoomstufe 14, auf das Spielraster umgerechnet wie bisher.
  - Ohne Zwischenspeicher der WMTS-Kacheln. Abgerufen: 289 Teilbilder je Kachel, 0 fehlend.
  - `w/index.json`: Liste `lu` von 9 auf 98, sonst unverändert. Das Spiel lädt aus dieser Ebene wie bisher höchstens 3 Kacheln (Handy 1) und verkleinert sie auf dem Handy.
- **Vergleich** zwischen Bern und Thun aus 350 m Höhe: Felder, Feldwege, Waldränder und Strassen sind jetzt zu erkennen, vorher waren sie verschwommen. 0 Seitenfehler.
- **Leere Stellen im Ausland:** Wo der WMTS ausserhalb der Schweiz kein Bild liefert, standen weisse Rechtecke. Gefunden in 5 Kacheln mit 0,1 bis 1,9 % der Fläche, am meisten an der Grenze zu Italien.
  - Erkannt an reinem Weiss ohne Struktur; Schnee hat Struktur und bleibt.
  - Gefüllt aus der Landesebene 25 m, sonst aus dem Landesbild 91 m, mit weichem Rand (`fuellen` in `landbild.py`). Leer bleiben höchstens 0,11 %, dort fehlt auch das alte Bild.
  - Der Wechsel der Auflösung an der Abdeckungsgrenze bleibt sichtbar.
  - Hochgeladen mit Freigabe (12.12.2026): 13 gefüllte Kacheln (46,5 MB), öffentlich per MD5 geprüft.

### Landschaft zwischen den Orten: 1,56 m für die ganze Schweiz (13.12.2026)

- **Neu:** `pipeline/landbild_fein.py` erzeugt eine vierte Stufe mit 1,56 m je Pixel.
  - Kacheln von 6,4 km, 4096 Pixel. Gebiet: Landesgrenze des Spiels plus 1 km.
  - Ergebnis: 1190 Kacheln, zusammen 3,46 GB, Ordner `lb/` im Datenspeicher.
  - Quelle: SWISSIMAGE (© swisstopo, offene Daten) über WMTS, Zoomstufe 16, wie die 6,25-m-Stufe auf das Spielraster umgerechnet.
  - Abgerufen: 332 520 Teilbilder, 0 fehlend.
  - Leere Stellen im Ausland aus der 6,25-m-Stufe gefüllt. Betroffen: 18 Kacheln mit mehr als 0,1 % Fläche, höchstens 20 % (Grenze zu Italien).
- **Hochladen:** In Paketen zu 40 Kacheln. Nach jedem Paket wurde jede Kachel öffentlich per MD5 geprüft und dann lokal gelöscht.
- **Spiel:** Liste `fein` in `w/index.json`. Gleiche Stufe wie die 6,25-m-Kacheln; wo beide vorhanden sind, gewinnt die feinere.
  - Geladen werden nur die nächsten Kacheln bis 4 km: Desktop 4, Handy 2.
  - Ohne diese Grenze wollten die Geländestücke bis weit hinaus feine Kacheln, und dieselben Kacheln wurden immer wieder geladen. Probe über 80 s mit einem Ortswechsel von 6 km: vorher 26 Anfragen für 15 Kacheln, jetzt 7 Anfragen für 7 Kacheln.
- **Prüfung:**
  - Lokal mit den 100 Kacheln rund um Beromünster, aus dem eigenen Datenspeicher geholt.
  - `pruefung_*_gebaeude.json`: Handy und Desktop je 2 von 2 Zielen, 0 Kollisionen, 9 von 9 Prüfwänden, 0 Fehler.

## Strassenmöblierung aus OpenStreetMap (9.12.2026)

`pipeline/strassenmoebel.py` liest den lokalen OSM-Auszug (`data/ch.osm.pbf`, ODbL) für das Gebiet der Gemeinde plus 300 m und schreibt `ort/moebel.json`. Die Lage stammt aus OSM. Form und Farbe sind genähert und folgen der üblichen Schweizer Ausführung.

| Objekt | OSM | Anzahl | Darstellung (genähert) |
|---|---|---|---|
| Strassenlampen | `highway=street_lamp`; `support`/`lamp_mount` (Wandarm), `height` | 612 | Mast 6 m (oder OSM-Höhe), LED-Kopf zur Fahrbahn; nachts leuchtend, mit warmem Lichtkegel am Boden |
| Hydranten | `emergency=fire_hydrant` (Überflur), `colour` | 351 | 0,85 m, rot (oder OSM-Farbe), Kappe und Abgänge silbern |
| Abfalleimer, Briefkästen | `amenity=waste_basket`, `post_box` | 30, 7 | Eimer am Pfosten; Briefkasten gelb |
| Bushaltestellen | `highway=bus_stop` | 70 | Pfosten mit Haltestellentafel, rechts neben der Fahrbahn, zur Strasse gedreht |
| Signale | `highway=give_way`, `stop` | 119 | «Kein Vortritt» (Dreieck, Spitze unten) bzw. «Stop», rechts der Fahrtrichtung zum näheren Strassenende (Kreuzung) |
| Leitungsmasten | `power=pole`, `tower`; Leitungen `power=line`, `minor_line` | 307, 15 Leitungen | Holzmast 10 m mit Querträger, Stahlgittermast 32 m vereinfacht; Drähte mit Durchhang (1,8 % der Spannweite) |

- **Lage auf der Fahrbahn:** Liegt ein Punkt in OSM auf der Fahrbahn einer Spielstrasse, wird er an deren Rand gerückt. An Kreuzungen wird gegen alle nahen Strassen geprüft.
- **Datenlage:** In der Altstadt (Fläcke) führt OSM kaum Strassenlampen. Es werden keine erfunden.

## Mauern und Zäune (10.12.2026)

`pipeline/mauern.py` schreibt `ort/mauern.json`. Das Spiel baut die Mauern im Umgebungsfeld (`src/umgebung.js`) und gibt ihnen eine Kollision wie Hauswänden. Niedrige Mauern lassen sich überklettern.

**Grosse Mauern: 36 Stück, rund 1,5 km**
- Quelle: swissBUILDINGS3D 3.0, Ebene «Floor», Objektart «Mauer gross» (29) und «Mauer gross gedeckt» (7). Dieselben Kacheln wie für die Gebäude, © swisstopo, OGD, Cache `data/beromuenster/mauern_b3d.json`.
- Die bisherige Pipeline liess Mauern weg (`b3d_gdb.py`: `SKIP`).
- Die Teilflächen je UUID werden vereinigt. Die Form ist der gemessene Grundriss, Höfe bleiben offen.
- Lage: 26 beim Stift Beromünster (Gartenmauern, Stützmauer um den Chor, Mauern am Stiftsbezirk), 3 Friedhofsmauern St. Agatha in Neudorf, 3 in Schwarzenbach, übrige verstreut.
- Lagekontrolle: Über das 10-cm-Luftbild gelegt, decken sich die Grundrisse am Stift und in Neudorf genau mit den sichtbaren Mauern. Auch «gedeckt» passt zu den Mauern mit Ziegelabdeckung im Bild.
- Nicht auf der Spielfahrbahn: Die Dorfstrassen im Spiel (`strassen/dorf.json`) sind aus Mittellinie und Breitenklasse genähert und liegen stellenweise über echten Mauern. Das betrifft die Ostseite des Stifts und die Südwestecke des Friedhofs Neudorf. Dort ist die Mauerfläche ausgeschnitten (halbe Fahrbahnbreite plus 25 cm), damit Autos nicht in einer Mauer stecken. Das sind 97 von 1360 m² (7 %); aus 36 Mauern werden 38 Teile.
- Höhe: Oberkante über dem Boden je Eckpunkt (Eckpunkte alle 2 m), gemessen in swissSURFACE3D 2026. Das 90. Perzentil der Punkte (Klassen 1, 2, 6) in der Mauerfläche im Umkreis von 1,5 m, minus dem Median der Bodenpunkte 0,5 bis 3 m ausserhalb. Gemessen sind 77 % der Eckpunkte, sonst gilt die Gesamthöhe aus swissBUILDINGS3D. Median 1,9 m.
- Bei Stützmauern ist der Boden ausserhalb der Mittelwert beider Seiten. Die Mauer steht deshalb auf dem geglätteten Spielgelände etwa richtig.
- Krone: Farbe aus dem 10-cm- bzw. 20-cm-Luftbild, innerhalb der um 15 cm verkleinerten Fläche, am um den Bildversatz verschobenen Ort. Gemessen bei 22 Mauern. Bewuchs (grünlich) und Schatten (dunkel) zählen nicht.
- Genähert: Wandfarbe (von oben nicht sichtbar; Putz hell bei gedeckten Mauern, sonst Stein hellgrau). Krone bei gedeckten Mauern ohne Messwert ziegelbraun, sonst grau.

**Mauern und Zäune aus OpenStreetMap: 10 Linien, 291 m**
- Quelle: `barrier=wall`, `retaining_wall`, `city_wall`, `fence`. Nur dort übernommen, wo keine swissBUILDINGS3D-Mauer liegt (16 von 26 Linien waren doppelt). Darunter sind 5 Stützmauern, 4 Mauern und 1 Zaun.
- Höhe aus swissSURFACE3D, alle 0,5 m:
  - Oberkante: 90. Perzentil der Punkte im Umkreis von 0,3 m.
  - Boden: Median der Bodenpunkte 0,6 bis 2,5 m links und rechts. Bei Stützmauern auch der Höhensprung zwischen beiden Seiten.
  - Geglättet über 2,5 m. Bei 2 Linien ohne Messpunkte ist die Höhe genähert (Mauer 1,2 m, Stützmauer 1 m).
- Genähert: Stärke (Mauer 35 cm, Steinmauer 50 cm, Stützmauer 40 cm), Farbe, Zaun als Pfosten alle 2,5 m mit zwei Latten.
- Kronenfarbe nicht übernommen: Eine 1-Pixel-Linie trifft die schmale Krone im Bild nicht sicher. Die Proben zeigten oft Gras oder Schatten.

**Tests mit den Mauern** (`pruefung_*_mauern.json`):
- Handy:
  - Fahrt: Wegpunkte 2 von 2, 0 Kollisionen, grösste Abweichung von der Fahrbahnachse 1,01 m.
  - Gehprobe: 9 von 9 Prüfwänden bei 0,42 m, keine doppelte Geometrie, 0 Seitenfehler.
  - 163 Zeichenaufrufe, 282 000 Dreiecke, 6,5 Bilder/s.
- Desktop:
  - Fahrt: Wegpunkte 2 von 2, 0 Kollisionen, grösste Abweichung von der Fahrbahnachse 2,30 m. Das liegt in der Streuung der A/B-Läufe von 1,8 bis 2,3 m bei 1,4 Bildern/s.
  - Gehprobe: 9 von 9 Prüfwänden bei 0,42 m, 0 Seitenfehler.
  - 500 Zeichenaufrufe, 527 000 Dreiecke.
- Gehprobe an drei Mauern (Handy; je eine gerade Aussenkante der Stiftsmauer Nord, der Stiftsmauer Süd und der Friedhofsmauer Neudorf): Die Figur bleibt jeweils 0,42 m vor der Mauer stehen, die Mauer hält auf, davor ist frei.
- Bildvergleich vorher und nachher, freie Kamera:
  - Stift und Neudorf sind von oben zu sehen.
  - Die Gartenmauern und die Stützmauer am Chor stehen dort, wo das Luftbild sie zeigt.
  - Die Friedhofsmauer fasst den Friedhof ein.

**Mauern allein aus der Punktwolke: geprüft, nicht übernommen**
- Gesucht wurden längliche Erhebungen der Klasse 1 (laut swisstopo unter anderem Mauern) von 0,35 bis 3,2 m Höhe in den fünf Fokusflächen: mindestens 3 m lang, höchstens 1 m breit, mindestens 3 m von Dachpunkten entfernt, nicht in Vegetation, nicht bei Autos, Pools und Trampolinen. Das ergab 239 Kandidaten.
- Stichprobe von 48 im Luftbild:
  - 13 sind Mauern oder Zäune.
  - 7 sind Fehlfunde: Spielgeräte, Tore, eine Baustelle, Fahrzeuge, ein Carport.
  - 28 lassen sich nicht beurteilen: im Schatten oder unter dem versetzten Dach.
- Das sind 65 % der beurteilbaren Funde, zu wenig.

## Kleinbauten aus der Punktwolke (10.12.2026)

`pipeline/kleinbauten.py` schreibt `ort/kleinbauten.json`. Erfasst sind Gartenhäuser, Schöpfe, Carports, Anbauten, Vordächer und Terrassendächer, die in swissBUILDINGS3D fehlen und deshalb bisher nicht im Spiel waren. Nur in den fünf Fokusflächen, mit der Punktwolke swissSURFACE3D 2026 und den 10-cm-Luftbildern.

**Erkennung**
- Gebäudepunkte (Klasse 6) mehr als 1 m von jedem Spielgebäude (Dachdreiecke der Regionsdateien) und nicht auf einer Mauer, auf 25 cm gerastert und zu Flecken verbunden. Das ergab 321 Flecken ab 4 m².
- Lernstichprobe: 48 Flecken im Luftbild. 21 waren Kleinbauten. Fehlfunde waren Sonnenschirme, Aufstellpools, Büsche und Bäume, Streifen an Dachkanten und ein Zelt.
- Daraus die Regel, vor der Prüfung festgelegt:
  - Fläche mindestens 6 m², Breite mindestens 2 m, Füllgrad des Rechtecks mindestens 0,6;
  - Höhe über Boden 1,8 bis 4,5 m;
  - Dach eben oder zweiseitig eben (mittlere Abweichung höchstens 0,16 m);
  - höchstens 5 % Vegetationspunkte, höchstens 30 % grün im Luftbild.
- Prüfstichprobe: 40 neue, zufällig gewählte Flecken, die die Regel erfüllen.
  - 33 sind klar Kleinbauten (82 %).
  - 3 sind Fehlfunde (Streifen an Gebäuden).
  - 4 sind unklar (im Schatten).
- Ergebnis Fokusflächen: 96 Flecken erfüllen die Regel. 6 liegen auf der genäherten Spielfahrbahn, 3 sind schon als Grundriss-Gebäude im Spiel (siehe unten). Übernommen sind 87 Kleinbauten: 17 im Chappelhof, 15 in Beromünster, 29 in Gunzwil, 20 in Neudorf, 6 in Schwarzenbach.

**Übrige Gemeinde** (`kleinbauten.py --gemeinde`)
- Zellen von 140 m wie im Kaminlauf, 455 Zellen.
- Daten: Punktwolke als COPC-Bereichsabfrage, SWISSIMAGE 10 cm als COG-Ausschnitt, Bildversatz je Zelle aus dem Kaminlauf.
- Ergebnis: 1021 Flecken, davon erfüllen 302 die Regel (261 ausserhalb der Fokusflächen).
- Erste Prüfstichprobe: 40 Funde. 26 sind Kleinbauten, 3 runde Silos (als Rechteck falsch), 3 Fehlfunde (ein Auto oder Anhänger, ein Sonnenschirm, ein Randstreifen), 8 unklar. Das sind 65 bis 72 %, zu wenig.
  - Aufgeteilt: Freistehende Funde (mindestens 2 m vom nächsten Haus) waren 12 von 14 richtig. Funde am Haus nur 15 von 26 (meist unklar im Schatten neben dem Haus).
- Daraus die engere Regel für die übrige Gemeinde, vor der zweiten Prüfung festgelegt:
  - Nur freistehende Funde.
  - Grosse, fast runde Funde gelten als Silo (fast quadratisches Rechteck, Füllgrad 0,72 bis 0,86).
- Zweite Prüfstichprobe: 30 neue freistehende Funde. 28 sind richtig, 26 Kleinbauten und 2 Silos (93 %). Die Fehlfunde: ein Baumschatten und eine Erdfläche.
- Silos: Alle 7 Silo-Funde einzeln im Bild geprüft.
  - 6 sind runde Gülle- oder Wassertanks (über 119 m²; vier mit Zeltdach, zwei offen).
  - 1 (30,6 m²) ist ein Gartenhaus mit Walmdach. Deshalb gilt die Silo-Form erst ab 45 m².
  - Silos werden als Zylinder gezeigt: Höhe gemessen, Abdeckung in der Farbe aus dem Luftbild, Wand genähert.
- Doppelt: Das Spiel baut auch Gebäude aus den Grundrissen der Regionsdateien (`r/*.json`, Feld `bld`). 14 Funde lagen auf einem solchen Gebäude und sind weggelassen, darunter 2 Silos.
  - Dabei zeigte sich: Runde Tanks aus diesen Grundrissen stellt das Spiel als Haus mit Fenstern und Satteldach dar.
  - Ersatz statt Doppel: Ist der Grundriss rund (4πA/U² ≥ 0,9), deckt sich mit einem runden Silo-Fund (Mittelpunkte weniger als 2,5 m auseinander) und gibt es nur dieses eine Gebäude, dann bleibt das Silo. Der Eintrag trägt `ersetzt` mit der Mitte des Grundrisses.
    - Das Spiel lässt beim Aufbau der Region dieses eine Grundriss-Haus weg (`src/c_zone.js`). Die Regionsdateien bleiben unverändert.
    - Das betrifft 4 Tanks, alle im Bild geprüft: drei mit Zeltdach, einer offen.
    - Für diese Tanks gilt die Regel «nur freistehend» nicht: Zwei unabhängige Quellen zeigen denselben runden Tank.
    - Bildvergleich vorher/nachher: An allen drei geprüften Orten steht statt eines runden Hauses mit Fenstern, Läden und Satteldach ein Tank.
    - Tests (`pruefung_*_tank.json`): Handy und Desktop je Fahrt 2 von 2, 0 Kollisionen, 9 von 9 Prüfwänden bei 0,42 m, keine doppelte Geometrie, 0 Seitenfehler; grösste Abweichung von der Fahrbahnachse 1,02 m bzw. 1.37 m.
  - Liegt ein Fund näher als 2 m an einem solchen Gebäude, gilt er als «am Haus».
- Übernommen in der übrigen Gemeinde: 94 Kleinbauten, davon 8 Silos (4 ersetzen ein Grundriss-Haus).
- Zusammen 181 Kleinbauten: 81 Pultdächer, 56 Flachdächer, 36 Satteldächer, 8 Silos. 51 davon offen.

**Form**
- Grundriss: das kleinste umschliessende Rechteck.
- Dach: eine Ebene (39 Flachdächer, 41 Pultdächer, Höhe je Ecke gemessen) oder zwei Ebenen (10 Satteldächer, First in der Längsachse, First- und Traufhöhe gemessen).
- Dachfarbe: Median des Luftbilds am um den Bildversatz verschobenen Ort.

**Genähert**
- Ob ein Kleinbau offen oder geschlossen ist, lässt sich aus der Punktwolke nicht messen. Auch Bodenpunkte unter dem Dach trennen das nicht.
- Näher als 2 m an einem Haus gilt er als offen: Dach mit 12 cm Stirn auf vier Pfosten, man kann darunter durchgehen. Das betrifft 51 Kleinbauten, nur in den Fokusflächen, zum Beispiel das Vordach über dem Trottoir in Gunzwil und Terrassendächer.
- Weiter weg gilt er als geschlossener Schopf oder Gartenhaus.
- Wandfarbe hell (Holz oder Putz unbekannt).
- Kollision: Geschlossene Kleinbauten halten an allen Wänden auf, offene nur an den Pfosten.

**Tests mit Kleinbauten** (`pruefung_*_klein.json`):
- Handy: Fahrt 2 von 2 Wegpunkten, 0 Kollisionen, grösste Abweichung von der Fahrbahnachse 1,01 m. Gehprobe 9 von 9 Prüfwänden bei 0,42 m, keine doppelte Geometrie, 0 Seitenfehler. 167 Zeichenaufrufe, 283 000 Dreiecke.
- Desktop: Fahrt 2 von 2 Wegpunkten, 0 Kollisionen, grösste Abweichung 1,37 m. Gehprobe 9 von 9 bei 0,42 m, 0 Seitenfehler. 483 Zeichenaufrufe, 516 000 Dreiecke.
- Mit den 177 Kleinbauten der ganzen Gemeinde (`pruefung_*_klein2.json`):
  - Handy: Fahrt 2 von 2 Wegpunkten, 0 Kollisionen, grösste Abweichung von der Fahrbahnachse 0,99 m. Gehprobe 9 von 9 bei 0,42 m, keine doppelte Geometrie, 0 Seitenfehler. 163 Zeichenaufrufe.
  - Desktop: Fahrt 2 von 2 Wegpunkten, 0 Kollisionen, grösste Abweichung 1,48 m. Gehprobe 9 von 9 bei 0,42 m, 0 Seitenfehler. 486 Zeichenaufrufe, 504 000 Dreiecke.
  - Bilder: Silos stehen als Zylinder neben den Höfen. Freistehende Schöpfe in Neudorf, Oberdorf und Gunzwil stehen als geschlossene Bauten mit Sattel- oder Pultdach da.
- Bildvergleich vorher und nachher, freie Kamera: Gunzwil Hauptstrasse, Dorfstrasse und Chappelhof.
  - Freistehende Schöpfe stehen als geschlossene Bauten da.
  - Das Vordach über dem Trottoir in Gunzwil und ein Terrassendach im Chappelhof stehen auf Pfosten. Die Fassade dahinter bleibt sichtbar.

## Bäche, Flüsse und Gräben (10.12.2026)

`pipeline/gewaesser.py` schreibt `ort/gewaesser.json`. Die Regionsdateien enthalten nur Wasserflächen ab 120 m². Offene Bachläufe fehlten deshalb im Spiel, auch die Wyna im Kanal durch Beromünster.

- Quelle: OpenStreetMap (ODbL), `waterway=river/stream/canal/ditch/drain` als Linien, Gebiet wie die übrige Umgebung (8,14 bis 8,24 °E, 47,16 bis 47,25 °N).
- Eingedolte Abschnitte (`tunnel`, `covered=yes`, `location=underground`) sind weggelassen: 170 Linien.
- Übernommen: 305 Linien, rund Bäche 69.7 km, Flüsse 7.2 km, Gräben 7.3 km.
- Lagekontrolle: Über die 10-cm-Luftbilder der Fokusflächen gelegt, liegen die Linien auf den sichtbaren Gewässern, zum Beispiel auf dem Wynakanal in Beromünster und auf dem Bach im Wald bei Gunzwil.
- Breite: aus dem OSM-Tag `width` bei 31 Linien (die Wyna 6 bis 8 m). Sonst genähert: Fluss 5 m, Kanal 3 m, Bach 1,2 m, Graben 0,6 m.
- Darstellung: Wasserband 5 cm über dem Gelände, quer waagrecht, in Stücken von höchstens 2 m. Die Wasserfarbe ist genähert.
- Wo ein Bach eine Strasse kreuzt, fehlt das Band auf der Fahrbahn (halbe Fahrbahnbreite plus Bachbreite plus 50 cm). Dort fliesst das Wasser unter der Strasse durch.
- Nicht übernommen: Ufer und Bachbett als Geländeform; das Gelände bleibt swissALTI3D wie bisher.
- Tests (`pruefung_*_bach.json`): Handy und Desktop je Fahrt 2 von 2, 0 Kollisionen, 9 von 9 Prüfwänden bei 0,42 m, keine doppelte Geometrie, 0 Seitenfehler; grösste Abweichung von der Fahrbahnachse 1.01 m bzw. 1.35 m. Bilder: Bach im Wald bei Gunzwil, Wyna im Kanal in Beromünster.

## Hausnummern (10.12.2026)

`pipeline/hausnummern.py` schreibt `ort/hausnummern.json`. Das Spiel zeigt an jedem Hauseingang die Hausnummer.

- Nummer und Lage: GWR Kanton Luzern, Eingänge (`eingang_entree_entrata.csv`, Felder `DEINR`, `DKODE`/`DKODN`). Von 2514 Eingängen mit Nummer bekommen 1993 ein Schild. Mehrere Eingänge mit derselben Adresse am selben Haus erhalten ein Schild. 148 Eingänge gehören zu Häusern ohne gemessenen Grundriss und bleiben ohne Schild.
- Lage am Haus wie die Türen: Der Eingang geht an die nächste Aussenwand des gemessenen Grundrisses, höchstens 3 m entfernt und nicht näher als 0,65 m an einer Hausecke. Das Schild hängt 0,95 m neben der Türmitte auf 1,9 m Höhe.
- Genähert: Form und Farbe des Schilds (blaues Schild mit weissen Ziffern). Für Beromünster ist keine offene Quelle zur Schildform bekannt.
- Bilder: Chappelhof, Under Müli und Under Brugg. Die Nummern «25», «12» und «12a» stehen lesbar neben den Türen.
- Tests (`pruefung_*_nummern.json`): Handy und Desktop je Fahrt 2 von 2, 0 Kollisionen, 9 von 9 Prüfwänden bei 0,42 m, keine doppelte Geometrie, 0 Seitenfehler; grösste Abweichung von der Fahrbahnachse 1.01 m bzw. 1.37 m.

## Livegang (10.12.2026, mit Freigabe)

- Datenspeicher (Cloudflare R2, `pipeline/upload.py z`): 171 Dateien übertragen, die 166 Gemeindekacheln `z/g_*.jpg` und die 5 Fokusbilder `z/f_*.jpg`. Alle übrigen Ordner (w, r, n, f, o) waren schon aktuell. Stichprobe öffentlich gelesen: gleiche Grösse wie lokal.
- Vorprüfung: neuer Spielcode mit den Daten aus dem Datenspeicher (ohne `?data=lokal`): 0 Fehler, 82 Anfragen an den Datenspeicher.
- Live-Branches: `claude/spiel-import` und `claude/darstellung-bero-gunzwil` per Fast-Forward von df9d3a8 auf fdd4bcd (103 Commits, ohne Force-Push). GitHub Pages lieferte die neue Seite nach rund 40 s aus.
- Live-Test auf https://ardosssss.github.io/helvetia/ (ohne Umleitung): 0 Seitenfehler, 90 Anfragen an den Datenspeicher. Sichtbar: Chappelhof, die Stiftsmauern, der ersetzte Tank in Hochdorf und die Hausnummer «12» in Under Brugg.
- Vollständige Prüfung auf der Live-Seite (`pruefung_*_live.json`; die echte Seite von GitHub Pages, nur die Testschnittstelle eingefügt, Daten aus dem Datenspeicher):
  - Handy: Fahrt 2 von 2 Wegpunkten, 0 Kollisionen, grösste Abweichung von der Fahrbahnachse 0,90 m. 9 von 9 Prüfwänden bei 0,42 m, keine doppelte Geometrie, 0 Seitenfehler, 8,6 Bilder/s.
  - Desktop: Fahrt 2 von 2 Wegpunkten, 0 Kollisionen, grösste Abweichung 1,62 m (Streuung der Läufe bei Software-Grafik 1,4 bis 2,3 m). 9 von 9 Prüfwänden bei 0,42 m, 0 Seitenfehler.
- Amtliche Vermessung (geodienste.ch): Für den Kanton Luzern verlangt der Datenbezug eine Freigabe, einen Vertrag und Gebühren (100 Franken/ha im Baugebiet, 4 Franken/ha übriges Gebiet, laut `info/services.json`). Deshalb nicht bezogen. Kostenpflichtige Quellen sind ausgeschlossen. Der freie WMS liefert nur Kartenbilder; daraus werden keine Daten abgeleitet.

## Livegang Orthofotos (10.12.2026, mit Freigabe)

- Datenspeicher (`pipeline/upload.py z`): genau die 32 neuen Orthofotos übertragen (5 × `z/f_*_o.jpg`, 27 × `z/g_*_o.jpg`, 49,2 MB). Öffentlicher Abruf aller 32 geprüft: MD5 identisch mit der lokalen Datei.
- Live-Branches: `claude/spiel-import` und `claude/darstellung-bero-gunzwil` per Fast-Forward von 1f31db4 auf 970dffe (ohne Force-Push). `index.html` auf GitHub Pages ist identisch mit dem Arbeitsstand.
- Live-Test auf https://ardosssss.github.io/helvetia/ mit freier Kamera (Chappelhof, Fläcke, Gemeindekachel südöstlich): Orthofotos aus dem Datenspeicher geladen, 0 Seitenfehler, keine Fehlantworten, 83 Anfragen an den Datenspeicher.
- Zweiter Livegang (mit Freigabe): Orthofotos mit Einzelbäumen, 50 Bilder (5 Fokusbilder, 45 Gemeindekacheln). 49 übertragen (61,7 MB), eines war schon identisch. Öffentlicher Abruf aller 50 geprüft: MD5 identisch. Live-Branches per Fast-Forward von 6531e71 auf bfd9862. Live-Test: 0 Seitenfehler, 84 Anfragen an den Datenspeicher.
- Dritter Livegang (11.12.2026, mit Freigabe): alle 183 Ortsbilder als Orthofoto und alle 140 Gemeindekacheln mit neu gemessenem Bildversatz, zusammen 323 Bilder (406,8 MB, in 121 s übertragen). Öffentlicher Abruf aller 323 geprüft: MD5 identisch. Live-Branches per Fast-Forward von 10ae2ed auf c5f8fd5. Live-Test mit freier Kamera (Fläcke, Gemeinde bei Sursee, Zürich, Ruswil): neue Ortsbilder, Gemeindekacheln und Fokusbild aus dem Datenspeicher geladen (Zürich in 4000 px), 146 Anfragen, 0 Seitenfehler, keine Fehlantwort.
- Vierter Livegang (12.12.2026, mit Freigabe):
  - Hochgeladen: 182 Ortsbilder mit Versatz je Feld und Bäumen, 134 Gemeindekacheln mit dem Wald an der wahren Stelle. Zusammen 316 Bilder (394,7 MB, in 100 s übertragen).
  - Öffentlicher Abruf aller 316 geprüft: MD5 identisch.
  - Live-Branches per Fast-Forward von d8092c0 auf 64d7d94. Damit ist auch die neue Kollision live.
  - Live-Test mit freier Kamera über St. Gallen, Emmen und Beromünster: die neuen Bilder `_o.jpg` geladen, 0 Seitenfehler.
  - Prüfläufe mit diesem Stand (`pruefung_*_livegang4*.json`): Handy und Desktop je 2 von 2 Zielen, 0 Kollisionen, 9 von 9 Prüfwänden, 0 Fehler.
  - Abweichung von der Fahrbahnachse: Handy 0,95 m. Desktop im ersten Lauf 2,28 m, im zweiten Lauf 1,36 m, also Streuung der Software-Grafik.
- Fünfter Livegang (12.12.2026, mit Freigabe):
  - Hochgeladen: `z/RF_o.jpg`, Rheinfelden mit DOP20 Baden-Württemberg (1,8 MB). Öffentlich per MD5 geprüft.
  - Live-Branches per Fast-Forward von 64d7d94 auf d0cb8b2. Damit ist der Quellenvermerk LGL in der Quellenzeile live.
  - Live-Test mit freier Kamera über Rheinfelden: Bild geladen, deutsche Seite scharf, 0 Seitenfehler.
- Sechster Livegang (12.12.2026, mit Freigabe):
  - Hochgeladen: 89 neue Landschaftskacheln (6,25 m, ganze Schweiz) und `w/index.json`, zusammen 307,6 MB, in 38 s übertragen.
  - Öffentlich per MD5 geprüft: alle 98 Kacheln und `index.json` identisch.
  - Live-Branches per Fast-Forward von a59fc1f auf ec8bb01, mit der Turmhelm-Regel.
  - Live-Test zwischen Bern und Thun: neue Landschaft sichtbar, 0 Seitenfehler.
    - Nach 14 s lud rechts noch eine Nachbarkachel, nach 45 s war alles geladen.
    - Schärfe im Vordergrund live wie lokal: Laplace-Varianz 109,5 gegen 109,7.
  - Prüfläufe (`pruefung_*_landbild.json`): Handy und Desktop je 2 von 2 Zielen, 0 Kollisionen, 9 von 9 Prüfwänden, 0 Fehler. Abweichung von der Achse 0,98 m bzw. 1,39 m.
- Siebter Livegang (13.12.2026, mit Freigabe):
  - Hochgeladen: alle 136 Regionen `r/*.b3z` mit der Wandkorrektur (69,4 MB, in 46 s übertragen). Dazu `w/index.json` mit der Liste `fein` der 1190 Landschaftskacheln 1,56 m; die Kacheln selbst waren schon geprüft im Datenspeicher.
  - Öffentlich per MD5 geprüft: alle 136 Regionen und `index.json` identisch.
  - Live-Branches per Fast-Forward von aefd195 auf c2a2431. Live sind damit die Ebene 1,56 m mit begrenztem Laden und die angepassten Startstellen in `ort/beromuenster.json`.
  - Live-Test mit freier Kamera: Littauerboden und Schenkon mit Fassade, zwischen Bern und Thun die Landschaft 1,56 m, auf der Fläcke die Fassadenpläne wie zuvor.
    - 0 Seitenfehler, keine Fehlantworten.
    - 17 Anfragen nach Landschaftskacheln für 16 verschiedene über 4 Orte (rund 60 km).
- Achter Livegang (13.12.2026, mit Freigabe): Gebäude für die ganze Schweiz.
  - Hochgeladen: 1480 Regionsdateien `r/` (766 `*.json`, 723 `*.b3z`, zusammen 0,85 GB, in 491 s übertragen), 9 Landesstrassen-Dateien `n/` und `w/index.json`.
  - Öffentlich per MD5 geprüft: alle 1657 Dateien in `r/`, `n/` und `w/` identisch.
  - Live-Branches per Fast-Forward von b1c2bfb auf 6fdaa0e. Live ist damit `ort/beromuenster.json` mit den Startstellen zu den neuen Gebäudedateien.
  - Live-Test mit freier Kamera in Bern, Zermatt, Langnau und auf der Fläcke:
    - Häuser überall sichtbar, auf der Fläcke die Fassadenpläne wie zuvor.
    - 0 Seitenfehler.
    - Fehlantworten nur für Kleinobjekt-Dateien `o/` von Regionen, die keine haben (Langnau). Die gibt es nur für die 136 bisherigen Regionen. Das Spiel fängt das ab.

## Abdeckung (Lauf vom 8.12.2026)

| Ortsteil | Spielgebäude | verbessert | Türen an GWR-Eingängen | Farbe nach Foto | Bauinventar | unverändert: Kleinbau / ohne Fensterwand / Kirche |
|---|---|---|---|---|---|---|
| Beromünster | 1098 | **943** | 731 | 60 | 252 | 74 / 72 / 9 |
| Gunzwil | 862 | **725** | 470 | 0 | 32 | 71 / 62 / 4 |
| Neudorf | 755 | **638** | 439 | 0 | 38 | 45 / 67 / 5 |
| Schwarzenbach | 198 | **124** | 75 | 0 | 11 | 54 / 19 / 1 |
| Weiler | 156 | **112** | 40 | 0 | 13 | 26 / 18 / 0 |

In Beromünster verteilen sich die verbesserten Gebäude so auf die Baugruppen des Bauinventars:

| Baugruppe | verbessert |
|---|---|
| Flecken | 142 |
| Stift | 46 |
| Bahnhof | 15 |
| Oberdorf | 15 |
| übriger Ort und Wohnquartiere | 725 |

Dazu kommen 3 Detailfassaden nach Foto aus dem Pilot und 3 Schriftzüge.

Schaufenster nach OpenStreetMap: 29 Gebäude, davon 26 zusätzlich zur GWR-Nutzung. Beromünster 17 (14), Gunzwil 8 (8), Neudorf 3 (3), Weiler 1 (1).

## Fehlende Fotos und Messwerte

- **Fensterlagen, Fenstermasse, Gewände, Sprossen:** Sie sind bei keinem Gebäude gemessen. Die Achsen werden gleichmässig über die Wand verteilt. Ausnahme ist der Pilot (Fischer, LUKB, Dolder).
- **Wandfarben:**
  - In Beromünster stammen sie bei 60 Gebäuden aus Fotos.
  - In Gunzwil, Neudorf, Schwarzenbach und den Weilern fehlen Farbfotos ganz.
  - Dort bleibt die Engine-Farbe, eine Näherung.
- **Türen:** Der GWR-Eingang ist ein Adresspunkt und nicht die gemessene Türlage. Türform und -farbe sind genähert.
- **Schaufenster:** Ihre Zahl, Breite und Lage am Gebäude sind nicht erfasst. Gesetzt sind sie nach Gebäudeklasse (GWR) oder nach OpenStreetMap. Fehlt ein Laden in OSM und hat das Gebäude eine andere Klasse, fehlt er auch im Spiel. Das gesamte Erdgeschoss der Ladenwand bekommt Schaufenster, eine Näherung.
- **Bauzeit:** 355 Gebäude der Gemeinde tragen genau 1923 (GBAUP 8012). Das gilt als Platzhalter und damit als unbekannt. In Beromünster fehlt bei 230 verbesserten Gebäuden eine verwertbare Bauzeit, bei 213 die Geschosszahl.
- **Dächer:** Sie bleiben die swissBUILDINGS3D-Form. Lukarnen, Dachfenster, Ziegelart und Dachfarbe sind nicht ergänzt.
- **Benötigte eigene oder freigegebene Fotos:**
  - Fläcke-Nordseite in ganzer Höhe;
  - Fläcke 11 frontal;
  - Hotel Hirschen frontal, für Fensterlagen und Giebeldetails;
  - Stiftsbezirk, Chorherrenhöfe einzeln;
  - Badgass und Gärbigass;
  - alter Bahnhof (Bahnhofstrasse 10);
  - Ortskerne Gunzwil, Neudorf und Schwarzenbach.

## Umgebung: Pools, Sträucher, Hecken, Bäume, Spielplätze, Bänke, Balkone

Erzeugt von `pipeline/umgebung_osm.py` (OSM-Auszug) und `pipeline/umgebung.py` und gespeichert in `ort/umgebung.json`. Im Spiel zeichnet sie `src/umgebung.js`. Gebaut wird je 200-m-Feld, sobald die Figur näher als 430 m ist. Diese Objekte haben keine Kollision, deshalb ändert sich an Fahrbahn und Gehwegen nichts.

| Objekt | Quelle | Regel | Belegt / genähert |
|---|---|---|---|
| Pools | OSM `leisure=swimming_pool` (ohne `indoor`/`covered`); sonst Luftbild SWISSIMAGE (die Luftbildkacheln des Spiels, 0,39 m/px) | Türkis bis blaue Fläche ausserhalb der Häuser. Fläche 9 bis 110 m², kompakt, kein Ring (Trampolin). Grün und Blau deutlich über Rot, hell genug, damit Solardach, Container und Folientunnel herausfallen. | Lage, Grösse, Ausrichtung und Wasserfarbe aus dem Luftbild belegt. Beckenrand und Tiefe genähert. Runde Becken als Aufstellpool. |
| Sträucher und Hecken | swissSURFACE3D 0,5 m minus swissALTI3D (lokaler Cache von `trees.py`), Luftbild | Vegetation 0,7 bis 3,5 m hoch, grün im Luftbild, nicht am Kronenrand von Bäumen, nicht an Häusern. Je Fleck Sträucher auf einem 2-m-Raster. Längliche Flecken zählen als Hecke. Dazu OSM `barrier=hedge`, wo das Höhenmodell nichts zeigt. | Lage und Höhe belegt. Art und Form der Pflanzen genähert (runde Büsche). |
| Bäume | wie bisher `pipeline/trees.py`: Standort, Höhe, Krone, Nadel- oder Laubbaum aus swissSURFACE3D | neu: Kronenfarbe je Baum aus dem Luftbild, als Faktor zur mittleren Kronenfarbe der Gemeinde. Bäume in OSM-Obstgärten (`landuse=orchard`) sind breiter, runder und heller. | 110 815 Kronenfarben belegt. Baumart genähert. |
| Spielplätze | OSM `leisure=playground` (Fläche bzw. Punkt); Geräte gesichtet im Luftbild SWISSIMAGE 10 cm | Geräte nach Fläche: Sandkasten, ab 80 m² Schaukel, ab 120 m² Federtier, ab 150 m² Rutschturm, ab 300 m² Klettergerüst, ab 500 m² Wippe, ab 800 m² Karussell | Lage und Fläche belegt. Geräte genähert: OSM nennt in der Gemeinde keine einzelnen Geräte. |
| Bänke und Picknicktische | OSM `amenity=bench`, `leisure=picnic_table` | ohne Doppel zu den Kleinobjekten. Blick zur nächsten Strasse. | Lage belegt, Ausrichtung genähert |
| Balkone | keine Geodaten vorhanden | Wohnhäuser (GKLAS 1110 bis 1130), nach Bauzeit mit Wahrscheinlichkeit (neu 85 %, Nachkrieg 70 %, Zwischenkrieg 35 %, Einfamilienhaus × 0,75). An der Wand zur Sonne (Süd bis West), nicht an Eingang, Laden oder Brandmauer. Je Obergeschoss ein Balkon. Geländer nach Bauzeit (Glas, Brüstung, Holzlatten). Meist Tisch und zwei Stühle, Topfpflanzen, manchmal ein Sonnenschirm. | ganz genähert |
| Dachfenster, Solaranlagen | Dächer tragen im Ortsgebiet das Luftbild SWISSIMAGE als Textur | Echte Dachfenster und Solaranlagen sind dort schon sichtbar. Prozedurale Dachfenster würden sie verdoppeln, deshalb keine. Lukarnen kommen aus der swissBUILDINGS3D-Geometrie. | belegt durch Luftbild und Geometrie |
| Schaufenster | wie oben (GWR-Nutzung, OSM) | neu: helles Ladeninneres und nur die Achsen beim Eingang, nicht mehr das ganze Erdgeschoss | Lage belegt, Gestaltung genähert |

Google Maps und Street View werden nicht verwendet, weder angesehen noch heruntergeladen. Fotos wären nur aus eigenen oder ausdrücklich freigegebenen Quellen möglich.

**Abdeckung (8.12.2026):**

| Ortsteil | Pools | Spielplätze (Geräte; Sandflächen und Hüpfspiel aus dem Luftbild) | Sträucher und Heckenteile | Bänke | Obstgärten | Balkone (genähert) |
|---|---|---|---|---|---|---|
| Beromünster | 19 | 5 (17; 3 Sandflächen, 1 Hüpfspiel) | 7332 | 19 | 5 | 174 |
| Gunzwil | 21 | 1 (1) | 7535 | 20 | 5 | 100 |
| Neudorf | 20 | 5 (15) | 6466 | 12 | 0 | 101 |
| Schwarzenbach | 2 | 1 (2; 1 Hüpfspiel) | 1348 | 5 | 8 | 11 |
| Weiler | 5 | 0 | 1754 | 2 | 0 | 9 |

Der einzige Spielplatz in Gunzwil liegt beim Schulhaus (Grasweg 10). Er ist klein und hat Belag, deshalb steht dort nur ein Sandkasten.

**Prüfung der Luftbild-Pools:** Ich habe alle Treffer auf einem Übersichtsbild angesehen.

- Nach der Farbregel bleiben 53. Darunter sind 2 erkannte Fehler: Zelte und eine Plane.
- 4 echte Pools mit dunklem oder grünlichem Wasser fallen heraus.
- Abgedeckte Pools sind nicht erkennbar.
- Ein Pool, der laut OSM existiert, war im Luftbild grünlich. Er wird trotzdem gezeichnet (Freibad, OSM).

**Zweiter Durchgang für Pools mit dunklem oder grünlichem Wasser:**
- Er ergab 34 Kandidaten. Nach Sichtprüfung im Luftbild waren davon 9 eindeutig Pools. Der Rest waren Planen, Solaranlagen, Folientunnel und Fahrzeuge.
- Die geprüfte Liste steht in `pipeline/umgebung_geprueft.json`. Der Lauf übernimmt aus dem zweiten Durchgang nur diese Treffer.
- Insgesamt sind es 67 Pools.

**Spielplatz-Untergrund aus dem Luftbild:**
- Je Spielplatz misst die Pipeline die Anteile von Sand oder Kies, Belag und Wiese.
- Sandflächen ab 4 m² werden als Fläche gezeichnet, die Geräte stehen darauf.
- Auf Pausenplätzen mit mehr als 50 % Belag ist ein Hüpfspiel aufgemalt. Geräte gibt es dort nur so viele, wie die übrige Fläche zulässt.

**Kronenbreite:**
- Für 111 696 Bäume misst die Pipeline sie im Höhenmodell: in 8 Richtungen bis die Höhe unter 35 % der Baumhöhe fällt, davon der Median.
- Vorher war sie aus der Höhe geschätzt. Schmale Pappeln und breite Linden unterscheiden sich jetzt wie im Gelände.

**Blumenbeete:** Im Luftbild (0,39 m/px) sind sie praktisch nicht zu erkennen. Mit gelockerten Regeln fand die Prüfung in einer ganzen Kachel nur 0 bis 3 farbige Flecken im Grün. Erfundene Beete gibt es keine.

**Luftbild SWISSIMAGE 10 cm** (© swisstopo, offene Daten, Befliegung 2024, STAC `ch.swisstopo.swissimage-dop10`):
- **Abdeckung:** 22 Kacheln zu 1 km² mit mindestens 40 Gebäuden der vier Ortsteile. Sie werden einzeln geladen, ausgewertet, das Ergebnis je Kachel gespeichert (`data/beromuenster/si10/`) und das Bild wieder gelöscht.
- **Spielplätze:** Alle 12 habe ich in voller Auflösung angesehen. Erkennbare Geräte und ihre Lage auf etwa 1 m sind in `pipeline/umgebung_geprueft.json` festgehalten. Erfasst sind:
  - Schaukeln, Rutschen, Spieltürme, Klettergerüste und -landschaften, Reck, Drehscheibe, Federtier,
  - Basketballkörbe, Kletterpyramide, Sonnensegel, Fussballtore, Feuerstellen, ein buntes Hüpfspiel.
  - Die Art ist nach der Form von oben bestimmt, Farben und Bauweise sind genähert.
- **Gärten:**
  - Trampoline: runde dunkle Matte mit blauem oder türkisem Randpolster, 5 Stück.
  - Sonnenschirme: rund, in Gartenumgebung, nicht auf Asphalt, 18 Stück. Farbe aus dem Luftbild; Tisch und Stühle darunter sind genähert.
  - Blühsträucher: gelb oder violett, mit Laub durchmischt, 13 Stück.
  - Die Regeln wurden an Stichproben im Bild geprüft und so lange verschärft, bis die Treffer stimmten.
  - Rote und rosa Flecken sind im Luftbild meist Spielzeug, Rutschen, Autos oder Maschinen und fallen deshalb weg. Darum sind es wenige, dafür sichere Treffer.
- **Balkonmöbel:** Sie bleiben unsichtbar, weil Balkone unter dem Dach liegen.

**Bildrate auf echten Geräten:** Die Adresse des Spiels um `?fps` ergänzen (oder in der Vorschau `#fps`). Oben in der Mitte stehen dann Bilder pro Sekunde, Median und 95-%-Wert der Bildzeit sowie die gezeichneten Dreiecke. Hier in der Umgebung gibt es keine echte Grafikkarte und kein echtes Handy; die Werte mit Software-Grafik sagen über Geräte nichts aus.

**Fehlt oder nur genähert:**
- **Spielgeräte:** Typ, Zahl und Farbe sind überall genähert.
- **Gunzwil:** In OSM ist nur der kleine Spielplatz beim Schulhaus (Grasweg 10) erfasst. Weitere öffentliche Spielplätze in Gunzwil sind weder in OSM noch auf der Gemeindewebsite verzeichnet.
- **Fotos:** Für echte Geräte bräuchte es eigene oder freigegebene Fotos der Spielplätze.
- **Balkone:** Ob ein Haus Balkone hat, wie viele und mit welchen Möbeln, ist nicht belegt.
  - Im Spiel geprüft (`ort/test/balkon.js`, Prüfkamera von schräg oben) in Neudorf (Rossweid), Beromünster (Oberdorf, Ryn) und Gunzwil (Zentrum): Glasgeländer oder Brüstung; auf der Platte Tisch, Stühle und Topfpflanzen.
  - swissBUILDINGS3D 3.0 enthält keine Balkone. Eine Kachel (1130-13) hat nur Dach-, Wand- und Bodenflächen, keine Gebäudeinstallationen.
  - Im Oberflächenmodell zeigt sich eine Balkonplatte vor der Wand bei 1 von 2979 geprüften Wänden (Häuser ab 1960, Traufe ab 5 m). Balkone liegen dort innerhalb des Dachumrisses.
  - Deshalb bleiben Lage und Möbel genähert.
- **Gartenpflanzen unter 0,7 m:** Blumenbeete und Rabatten sind nicht erfasst.
- **Baum- und Strauchart:** Sie ist unbekannt. Form, Breite und Farbe stammen aus den Daten.
  - Der kantonale Datensatz «Einzelbäume» (Kanton Luzern, opendata.swiss, Geodatenshop EINZBAUM_DS) enthält Standort, Höhe und Kronendurchmesser, aber keine Baumart. Das sind dieselben Grössen, die die Pipeline selbst aus swissSURFACE3D misst.
  - Ein offener Baumkataster mit Arten für Beromünster ist nicht bekannt.

## Hecken als geschnittene Hecken (ganze Gemeinde)

- Betroffen sind 7851 Heckenpunkte: 5836 aus dem Höhenmodell (Streifen mindestens 5 m lang und höchstens 3,2 m breit) und 2015 aus OSM (`barrier=hedge`).
- Bisher waren sie Kugeln wie die Sträucher. Jetzt sind sie geschnittene Blöcke: senkrechte Seiten, oben leicht gerundet, Laubtextur.
- Länge 2,3 m. Die Richtung folgt den Nachbarpunkten im Umkreis von 3,2 m (Hauptachse).
- Höhe aus dem Höhenmodell. Bei OSM-Hecken ist die Höhe mit 1,3 m genähert.
- Breite genähert: 1,05 m, bei OSM-Hecken 0,85 m.
- Freistehende Sträucher bleiben Kugeln.

## Spielplätze ohne OSM-Eintrag (Schulen und Kindergärten, SWISSIMAGE 10 cm)

**Suche:** Geprüft wurden alle 16 Schul- und Kindergartengebäude der Gemeinde (GWR, Gebäudeklasse 1263). Wo kein Spielplatz im Umkreis von 120 m bekannt war, wurde das 10-cm-Luftbild angesehen.

**Gefunden und eingetragen:** 3 Spielplätze. Lage und Ausrichtung je Gerät sind von Auge bestimmt (`pipeline/umgebung_geprueft.json`, `spielplaetze_ohne_osm`). Übernommen wird mit `pipeline/spielplatz_ergaenzen.py` bzw. `umgebung.py`.

| Ort | Geräte |
|---|---|
| Schulhaus Büel, Gunzwil | Nestschaukel, Spielturm mit grüner Rutsche, abgedeckter Sandkasten auf Fallschutzbelag; Allwetterplatz mit 2 Kleinfeldtoren |
| Kindergarten Schützefeld, Beromünster | Sandkasten mit Holzrand, blaue Hangrutsche |
| Kindergarten Wilhelmshöchi, Beromünster | Schaukelgestell |

- Unklare Gegenstände (Gartenzelt, oranges Rohr, dunkle Fläche) sind nicht übernommen.
- Ohne Spielplatz im Bild: Kantonsschule Am Sandhübel (Gymnasium).
- Damit sind es im Spiel 15 Spielplätze in der Gemeinde, dazu der Spielplatz an der Chappelhofstrasse aus dem Fokusgebiet.

## Trampoline in allen Ortsteilen (SWISSIMAGE 10 cm, Sichtprüfung)

- **Vorher:** 5 Trampoline, gefunden von einer Suche nach blauem Randpolster. Sie übersah die meisten, allein an der Chappelhofstrasse 14.
- **Suche:** `pipeline/trampolin_suche.py` und `trampolin_kacheln.py`, über alle 22 Kacheln mit Gebäuden der vier Ortsteile. Gesucht wird eine dunkle Matte (schwarz bis blaugrau, nicht grünlich), die in mindestens 13 von 16 Richtungen beim gleichen Radius endet (1,0-2,5 m). Dazu Garten rundum, nicht auf Häusern und höchstens 40 m vom nächsten Haus.
  - Abgestimmt an den 14 von Hand eingepassten Trampolinen der Chappelhofstrasse: 13 von 14 gefunden, bei 70 Kandidaten statt vorher 1865.
- **Sichtprüfung:** Alle 903 Kandidaten wurden auf 12-m-Ausschnitten von Auge geprüft (`pipeline/trampoline_sichtung.json`).
  - 49 sind bestätigt, davon 9 mit von Auge geschätztem Versatz, weil das Trampolin neben der Ausschnittmitte lag.
  - Unsichere Fälle sind gestrichen: blaue Aufstellpools, runde Tische, Feuerstellen, halb verdeckte Objekte.
- **Übernahme:** `pipeline/trampolin_uebernehmen.py` schreibt `pipeline/trampoline_geprueft.json` und das Feld `trampoline` in `ort/umgebung.json`. `umgebung.py` übernimmt die Liste bei jedem Lauf.
  - Im Spiel stehen jetzt 51 Trampoline (vorher 5), dazu die 14 der Chappelhofstrasse.
  - Doppelte entfallen: Alle 13 Funde im Chappelhof-Gebiet liegen weniger als 3 m neben den dort eingepassten Trampolinen.
- **Polsterfarbe:** bei 18 gemessen (blau, türkis, rot), sonst ein grauer Rahmen, genähert.
- **Grenzen:** Versteckte Trampoline (unter Bäumen, im Schatten) und solche ohne dunkle Matte fehlen weiterhin.

## Fokus Chappelhofstrasse (Umkreis 200 m)

Gebiet: Quadrat 420 × 420 m um die Chappelhofstrasse (Mitte im Spiel x −2113,7, z −43 857,5).

**Boden und Dächer: SWISSIMAGE 10 cm**
- Quelle: Befliegung 2024, © swisstopo, offene Daten.
- `pipeline/fokus.py` rechnet das Bild auf Spielkoordinaten um. Ergebnis: `z/f_chappelhof.jpg` mit 4096 px, also etwa 10 cm pro Pixel, und `ort/fokus.json`.
- Das Spiel legt das Bild vor die 0,39-m-Kacheln, auf Gelände und Dächer. Auf den Dächern sieht man so Solaranlagen, Kies und Begrünung wie im Luftbild.
- Auf dem Handy wird das Bild auf 2048 px verkleinert, das sind etwa 20 cm pro Pixel.

**Weitere Ortskerne mit 10-cm-Luftbild:** `pipeline/fokus.py`, je 420 × 420 m um das dichteste Gebäudequadrat des Ortsteils (GWR).
- Beromünster mit Fläcke und Stift, Gunzwil, Neudorf, Schwarzenbach.
- Boden und Dächer zeigen dort ebenfalls 10 cm statt 0,39 m.
- Gegenstände (Autos, Trampoline) sind nur an der Chappelhofstrasse einzeln erfasst. Trampoline gibt es in allen Ortsteilen aus der Sichtprüfung oben.

**Gegenstände, von Auge im 10-cm-Bild erfasst**
- Die Erfassung liegt in `pipeline/fokus_geprueft.json`. Jedes Objekt wurde danach am Bildausschnitt kontrolliert.
- `pipeline/fokus_objekte.py` misst Farben und passt die Trampoline ein.
- **Geparkte Autos:** 95, davon 13 Lieferwagen oder Wohnmobile.
  - Lage und Längsachse stammen aus dem Bild. 6 unsichere Fälle sind gestrichen.
  - Die Farbe ist der Median der Dachfläche des Autos im Bild.
  - Genähert: das Modell (Limousine bzw. Lieferwagen). Front und Heck sind im Bild nicht bestimmbar und fest zufällig gesetzt.
  - Kollision: Umriss 1,5 m hoch. Fahrende Autos auf der Strasse sind nicht übernommen.
  - Im Fokusgebiet verteilt das Spiel keine zufälligen Parkautos mehr.
  - Eine automatische Suche wurde geprüft und verworfen. Von 172 Kandidaten waren nur wenige Autos, der Rest Dächer, Felder und Schatten.
- **Trampoline:** 14. Vorher war im Gebiet keins, weil die automatische Suche mit blauem Randpolster keins fand.
  - Mitte und Radius sind per Kreissuche eingepasst: innen dunkle Matte, am Rand Rahmen oder Polster.
  - Die Polsterfarbe ist bei 4 gemessen (blau oder türkis). Sonst ist ein grauer Rahmen genähert.
  - Sträucher aus dem Höhenmodell, die auf einem Trampolin oder Auto lagen, sind entfernt: 2 bzw. 4. Das Netz oder das Auto war dort als Strauch erkannt worden.
- **Spielplatz an der Chappelhofstrasse:** Er ist nicht in OSM erfasst.
  - Im Bild ist ein Schaukelgerüst zu sehen. Seine Ausrichtung ist genähert.
  - Eine dunkle Fläche daneben (etwa 2 × 4,5 m) ist unklar und nicht übernommen.
- **Kiesplatz westlich:** 2 Tischtennistische aus Beton. Masse nach Norm, Farbe genähert.
- **Pools:** Die 5 erkannten Pools stimmen mit dem Bild überein. Korrigiert ist ein achteckiger Aufstellpool, der als Rechteck erkannt war. Ergänzt ist ein runder Aufstellpool, dunkelblau und wohl abgedeckt, der übersehen worden war. Die Farbe ist gemessen.

**Bildstand:** Sommer 2024. Autos und Trampoline können heute anders stehen.

**Prüfung mit Fokusgebiet** (`ort/test/pruefung.js`, 8.12.2026):

| | Desktop | Handy (Touch) |
|---|---|---|
| Fahrt | 2 von 2 Wegpunkten, 0 Kollisionen | 2 von 2 Wegpunkten, 0 Kollisionen |
| Gehprobe | 9 von 9 Wänden halten bei 0,42 m | 9 von 9 Wänden halten bei 0,42 m |
| Doppelte Geometrie | keine | keine |
| Seitenfehler | 0 | 0 |
| Bildrate (Software-Grafik) | 2,8 fps | 11,6 fps (vorher 11,5 fps) |

- Die geparkten Autos kosten je 200-m-Feld nur einen zusätzlichen Zeichenaufruf.
- Ohne die Datei `z/f_chappelhof.jpg` fällt das Spiel auf die 0,39-m-Kacheln zurück. Die Datei liegt nicht im Repository, weil `/z/` dort ausgeschlossen ist. Erzeugen lässt sie sich mit `pipeline/fokus.py`.

**Nicht umgesetzt:**
- **Fassadenfarben:** Es gibt kein offenes Fassadenbild. Google Street View ist ausgeschlossen. Versucht wurde, die Wandfarbe aus den im Luftbild schräg sichtbaren Wandstreifen zu messen. Die Bildneigung, aus der Dachkanten-Lage geschätzt, streut aber von Haus zu Haus stark (53 Häuser geprüft, keine einheitliche Richtung). Die gemessenen Flächen lagen teils auf den Dächern. Deshalb ist nichts übernommen, die Wandfarben bleiben genähert.
  - Zweiter Versuch (10.12.2026) mit dem jetzt gemessenen Bildversatz je 140-m-Feld (siehe Kamine). Die versetzte Traufe deckt sich im Bild mit dem Dachrand, darunter ist an Wänden, die vom Versatz wegschauen, ein Streifen der Fassade sichtbar. Gelesen wurde dieser Streifen von 1,2 m Höhe bis unter den Dachvorsprung, entzerrt Zeile für Zeile.
  - Ergebnis: Nur 68 Häuser in den fünf Fokusflächen haben einen genügend breiten Streifen, meist 0,3 bis 0,7 m im Bild. Die entzerrten Streifen zeigen nur bei rund einem Drittel klar eine Fassade mit Fenstern. Sonst liegen sie auf Ziegeln des Dachvorsprungs, auf Boden oder im Schatten.
  - Gegenprobe mit den Fotofarben: nur 5 Häuser überschneiden sich. Bei Hirschenplatz 1 zeigt das Foto die rosa Hauptfassade, der Streifen die hell verputzte Südseite. Ein Haus hat also oft mehrere Farben.
  - Deshalb ist auch dieser Versuch nicht übernommen. Die Wandfarben bleiben genähert, ausser den 60 Häusern mit Fotofarbe.
  - Geprüft (10.12.2026): Das Bauinventar des Kantons Luzern (Open-By) führt je Objekt nur Name, Baugattung, Bewertung, Baugruppe, Gebäudenummer und EGID, keine Beschreibung von Material oder Farbe. Auch daraus lassen sich keine Wandfarben ableiten.
- **Gartenzäune:** nicht im Spiel.
- **Gartenhäuschen und Folientunnel:** Folientunnel der Gärtnerei im Südwesten und Gartenhäuschen unter 10 m², soweit nicht in swissBUILDINGS3D.

## Kollision: Gebäude, Autos, Sträucher und Hecken (11.12.2026)

Wunsch: Die Figur soll nicht durch Autos und nicht in Gebäude gehen, durch Gebüsch nur kletternd. Bei einem Zusammenstoss soll ein Auto beschädigt sein.

**Gebäude** (`src/c_zone.js`, `collide`)
- Bestand gemessen mit `ort/test/kollision_gebaeude.js` im Umkreis von 160 m:
  - Fläcke: 141 Bauten. Gunzwil: 62 Bauten. Luzern: 22 Bauten.
  - Offene Bauten (Unterstände, Perrondächer) nicht gezählt.
  - Kein geschlossenes Gebäude ohne Wände.
- **Fehler:** `collide` schob immer auf die linke Seite eines Wandstücks. Einzelne Stücke laufen verkehrt herum, vor allem bei gemessenen Grundrissen: Fläcke 28 von 817, Gunzwil 7 von 412, Luzern 6 von 125. An diesen Stellen wurde die Figur ins Haus geschoben.
- **Neu:** Die Wand schiebt auf die Seite zurück, auf der die Figur vor dem Schritt stand. Der Schritt ist kürzer als der Radius: Figur höchstens 0,3 m bei 0,42 m, Fahrzeug höchstens 0,9 m bei mindestens 1,2 m. Nach einer Verschiebung wird bis zu dreimal nachgeprüft, für spitze Ecken.
- **Probe:** Die Figur rennt 3 s frontal auf 40 Wände und auf alle verkehrt laufenden Stücke zu. Gezählt wird, ob sie danach unter einem Dach hinter der Wandlinie steht.

  | Ort | Alt | Neu |
  |---|---|---|
  | Fläcke | 6 von 68 | 1 von 68 |
  | Gunzwil | 5 von 47 | 0 von 47 |
  | Luzern | – | 0 von 46 |

  Der eine Fall auf der Fläcke steht 0,42 m vor der Wand eines hohen Hausteils unter dessen Dach, 6,3 m über Boden. Nachmessung (12.12.2026, Kantenparität mit 16 Strahlen von 150 m Länge): 15 von 16 Strahlen kreuzen eine gerade Zahl von Wänden. Die Figur steht also ausserhalb jedes geschlossenen Grundrisses, unter dem Dachvorsprung. Der eine ungerade Strahl kreuzt vermutlich eine offene Linie wie einen Zaun; auch vom Startpunkt aus sind 3 von 16 Strahlen ungerade. Im Spiel bewegt geprüft: Von der Endlage aus rennt die Figur 4 s in 16 Richtungen und kommt in 9 Richtungen über 19 m weit, bis 23 m. In einem geschlossenen Raum wäre das nicht möglich. Damit kommt die Figur auf der Fläcke in 0 von 68 Proben ins Haus.

**Autos** (`src/d_ent.js`, `autoStoss`)
- Für die Figur sind geparkte und fahrende Autos, Verkehrsautos und Busse jetzt Rechtecke aus Länge, Breite und Höhe des Modells. Bisher waren es Kreise, und Verkehrsautos hatten gar keine Kollision.
- Bis 1,4 m Höhe (Limousine, Sportwagen) springt die Figur darüber. Höhere Autos werden wie eine Wand erklettert.
- Probe (`ort/test/kollision_autos.js`): geparktes Auto aus 12 Richtungen, Verkehrsauto aus 8 Richtungen. Die Figur bleibt jedes Mal 0,42 m vor der Karosserie. Seitlich darüber springen landet auf der anderen Seite.

**Sträucher und Hecken** (`src/umgebung.js`, `umgBuschKante`)
- Kollisionskanten in der gezeichneten Grösse:
  - Strauch: Achteck mit 85 % des Radius.
  - Hecke: Block wie gezeichnet.
  - Höhe jeweils bis zur gezeichneten Oberkante. Das gilt auch für Autos.
- Darüber kommt man nur mit der Sprungtaste. Gelandet wird erst hinter dem Hindernis: Es muss eine gerade Zahl von Kanten gekreuzt sein, und die Stelle darf in keinem Strauch liegen. Bisher wäre die Figur 0,95 m hinter der Kante gelandet, also mitten im Strauch.
- Gibt es innerhalb von 3,9 m keine freie Stelle, etwa in dichtem Gebüsch, bricht der Sprung ab.
- Probe:
  - 25 Sträucher von 1,2 bis 2,9 m: alle blockiert.
  - Darüber springen: 13 auf der anderen Seite, 12 abgebrochen (Nachbarsträucher dahinter), 0 im Strauch.
  - Hecken: 64 Anläufe, alle blockiert.

**Schaden** (`beschaedige`, `updRauch`)
- Ab 3 m/s Annäherung (rund 11 km/h) bekommen beide Autos eine Beule am Aufprallpunkt und zerkratzten, graueren Lack. Das gilt Auto gegen Auto, Verkehrsauto und Wand.
- Stärke genähert: (Geschwindigkeit − 3 m/s) / 14. 50 km/h ergibt etwa 0,5.
- Ein beschädigtes Auto fährt langsamer, bis −45 %. Ab halbem Schaden raucht der Motorraum.
- Ab 1 ist es Totalschaden: Das Auto fährt nicht mehr, ein Verkehrsauto bleibt als Wrack stehen, bis es ausser Sicht ist.
- Probe: 50 km/h gegen die Flanke eines stehenden Autos ergibt 0,51 für beide. Danach 75 km/h: beide Totalschaden, Rauch sichtbar.
- Genähert: Form der Beule, Schadensschwelle, Rauch. Nicht nach Messdaten.

**Prüfung** (`pruefung_*_kollision.json`)

| Gerät | Ziele | Kollisionen | Prüfwände (bei 0,42 m) | Abweichung von der Achse | Bilder/s | Fehler |
|---|---|---|---|---|---|---|
| Handy | 2 von 2 | 0 | 9 von 9 | 0,93 m | 9 | 0 |
| Desktop | 2 von 2 | 0 | 9 von 9 | 1,78 m | 1,8 | 0 |

- Die Desktop-Achse liegt im bisherigen Bereich von 1,37 bis 1,83 m.
- Desktop lief mit Software-Grafik, gleichzeitig mit dem Neulauf der Ortsbilder.

## Gebäudeprüfung: Wände, Dächer, Höhen (13.12.2026)

Wunsch: alle Dächer und Gebäude prüfen, ob sie wie in echt aussehen und richtig gezeichnet werden.

**Prüfung über alle Gebäude** (`pipeline/gebaeude_pruefung.py`, Ergebnis `ort/test/gebaeude_pruefung.json`)
- Liest alle 136 Regionen `r/*.b3z` so, wie das Spiel sie baut (`b3Build`): 304 973 Gebäude.
- Dach: Jedes Gebäude hat Dachflächen. Die Dachfarbe ist bei 304 938 gemessen (99,99 %), sonst eine Ersatzfarbe.
- Höhe:
  - Das Spiel hebt 42 218 Gebäude an, weil ihre Traufe sonst weniger als 2,1 m über dem Spielgelände läge.
  - Anhebung im Median 0,6 m, über 1 m bei 10 439, über 3 m bei 1639. Ursache ist meist das 25-m-Höhenraster des Spiels an Hängen.
  - Bei 4532 Gebäuden weicht das Spielgelände mehr als 5 m vom echten Boden ab.
  - Die zwei Gebäude über 120 m sind echt: Roche-Türme in Basel, 205 und 178 m.
- Weitere Befunde:
  - 62 Gebäude mit überwiegend entarteten Dreiecken.
  - 17 Gebäude, deren Wände mehrheitlich ins Dach zeigen.
  - 10 Gebäude doppelt an fast gleicher Stelle, aber nicht ganz gleich.
  - Diese bleiben unverändert.

**Fehler 1: fehlende Wandstücke an Anbauten**
- Ursache in `pipeline/regions.py` (`wall_edges`): Eine Dachkante wird nur Aussenwand, wenn ihre Mitte am Gebäudeumriss liegt.
- Läuft eine lange Dachkante an einem Anbau vorbei, liegt die Mitte am Anbau. Dann bekommt die ganze Kante keine Wand, auch die Stücke links und rechts des Anbaus.
- Im Spiel sah man dort unter das Dach ins Haus, bei Hallen über die ganze Länge. Beispiel Littauerboden: Seite von 121 m ohne Wand. Man konnte auch hineinlaufen.
- Ebenso: Stufenwände (höherer Hausteil über tieferem Dach), die zugleich am Umriss liegen, reichten nur bis knapp unter das tiefste Dach, nicht bis zum Boden.

**Fehler 2: doppelte Wände**
- Wo zwei Dachteile dieselbe Umrisskante haben, entstanden zwei gleich hohe Wände an derselben Stelle. Sie flimmern im Spiel.
- Betroffen: 86 211 Gebäude mit zusammen 532 km.
- Dazu kommen 3 Gebäude, die zweimal genau gleich in den Daten standen.

**Korrektur** (`pipeline/wandluecken.py`, die Regionen werden nicht neu gerechnet)
- **Lücken:** Die Stücke der Dachkante, die am Umriss liegen (≤ 9 cm, wie in `regions.py`), kommen als Aussenwände dazu.
  - Ohne Dachvorsprung, weil die Nachbarwände am Stoss auch nicht zurückversetzt sind.
  - Löcher im Umriss unter 1 m² (Spalten zwischen Dachteilen) bekommen keine Wand.
- **Doppelte Wände:** Die tiefere, bei gleicher Höhe die spätere, wird um das überdeckte Stück gekürzt. Ist sie ganz überdeckt, hat sie die Länge 0 und das Spiel lässt sie weg.
- **Stufenwände vor einer Aussenwand:**
  - Verdeckt von einer gleich hohen oder höheren: Sie fällt weg.
  - Höher als die Aussenwand: Sie wird selbst Aussenwand bis zum Boden.
- **Schutz vor fehlerhaften Rohdaten:**
  - Vor allem in Genf, aber auch in Lausanne, Chur, im Wallis und in Solothurn überlappen sich Dachdreiecke stark oder ragen als lange Spitzen hinaus. Genf: 34 % der Gebäude mit mehr als 1,3-facher Dreiecksfläche, saubere Regionen unter 1 %.
  - Dort keine neuen Wände, sonst stünden Wandflossen unter den Fehlern: Gebäude über 1,2-fach ganz, über 1,05-fach je Dreieck (Spitzen und Dreiecke, die grösstenteils unter anderen liegen).
  - Geschützt: 10 289 Gebäude. Ihre schon vorhandenen Fehlwände bleiben. Eine Behebung bräuchte neu zerlegte Rohdaten.
- **Nummern bleiben:**
  - Vorhandene Eckpunkte und Wände behalten ihre Nummer, neue kommen hinten dazu. Die Fassadenpläne für Beromünster zählen Wände nach Nummer.
  - Bei geplanten Beromünster-Häusern wird nur ergänzt, nicht gekürzt.
  - Weil die Datensätze länger werden, verschieben sich die Startstellen der folgenden Gebäude. Die Tabelle alt → neu ist in `ort/beromuenster.json` übernommen, alle Häuser wurden gefunden.
- **Läufe:** zwei Durchgänge.
  - Erster Durchgang: 126 298 Gebäude geändert, 255 km Wand ergänzt, 596 km doppelte Wand gekürzt.
  - Zweiter Durchgang (zuvor angehängte Reststücke): 24 535 Gebäude, 0,2 km ergänzt, 13,7 km gekürzt.

**Ergebnis** (`ort/test/gebaeude_wandkorrektur.json`, alle geschlossenen Gebäude mit Wänden)

| Messung | vorher | nachher |
|---|---|---|
| Gebäude mit mehr als 1 m Umriss ohne Wand (Probe alle 0,5 m, keine Wand näher als 1,3 m) | 17 399 | 5534 |
| Umriss ohne Wand | 120,3 km | 52,6 km |
| Aussenwand doppelt über Aussenwand (gleiche Richtung, ≤ 12 cm) | 532,3 km | 8,9 km |
| Aussenwand doppelt über Stufenwand | 77,7 km | 0,6 km |
| Gebäude mit doppelten Wänden | 86 211 | 4350 |

- Keine Region ist schlechter geworden.
- Der grösste Teil der übrigen Lücken liegt in den geschützten Gebäuden: Genf allein 25,5 km.
- Nach innen zeigende Wände: Luzern vorher 0,92 %, nachher 0,79 % der Wandlänge. Die Korrektur fügt keine verkehrten Wände hinzu.
- Bilder im Spiel (`ort/test/gebaeude_bild.js`, gleicher Blick vorher und nachher):
  - Littauerboden und Schenkon: Vorher sah man unter dem Dach quer durch das Gebäude, jetzt steht die Fassade.
  - Bauernhaus bei Beromünster: Anbau-Stoss geschlossen.
- Kollision: Die neuen Wände sind auch Kollisionswände. Man kann dort nicht mehr ins Haus laufen.
- Prüfläufe (`pruefung_*_gebaeude.json`):

  | Gerät | Ziele | Kollisionen | Prüfwände (bei 0,42 m) | doppelte Geometrie | Abweichung von der Achse | Fehler |
  |---|---|---|---|---|---|---|
  | Handy | 2 von 2 | 0 | 9 von 9 | 0 | 0,93 m | 0 |
  | Desktop | 2 von 2 | 0 | 9 von 9 | 0 | 1,52 m | 0 |

**Noch offen** (Stand nach diesem Abschnitt; erledigt im folgenden Abschnitt «Gebäude für die ganze Schweiz»)
- 3D-Gebäude gab es nur in den 136 Regionen von je 8 × 8 km, rund ein Fünftel der Schweiz.
- Fehlerhafte Rohdaten (Genf, Lausanne, Chur, Wallis, Solothurn): Dachspitzen und Fehlwände.

## Gebäude für die ganze Schweiz (13.12.2026)

Wunsch: Häuser nicht nur in den Städten und im Raum Luzern, sondern im ganzen Land.

**Bisher:** Gebäude nur in 136 Regionen und dort nur im Kanton Luzern und in Kreisen um die 183 Orte (`data/coverage.pkl`). Selbst in Bern stand nur das Zentrum, Genf war zu 16 % abgedeckt.

**Neu:** Abdeckung ist die Landesgrenze des Spiels (`BORDER` in `src/a_core.js`) plus 500 m, 42 478 km².
- 766 Regionen statt 136, davon 723 mit Gebäuden. Die übrigen liegen fast ganz im Ausland.
- 2 750 518 Gebäude statt 304 973.
- Datenmenge: Gebäudedateien `r/*.b3z` 511 MB, Regionsdateien `r/*.json` 263 MB.

**Ablauf** (`pipeline/ganze_schweiz.py`, 14 Pakete zu höchstens 60 Regionen, fortsetzbar)
- Je Paket:
  - Gebäudekacheln laden und zerlegen: 1763 Kacheln CityGML, 1145 FileGDB. Sie bleiben in `data/b3d/t2`.
  - Höhenkacheln swissALTI3D 2 m laden: 46 070 Kacheln. Bisher hatte das Höhenraster 25 m nur in der alten Abdeckung Feindaten, sonst das Landesraster 100 m.
  - Landschaftskacheln 1,56 m laden (unverändert, `data/lb_roh/`). Sie geben die Dachfarbe, wo es keine schärferen Bilder gibt (`lb156` in `regions.py`).
  - `regions.py` für die Regionen des Pakets laufen lassen. Bei Einzelregionen lädt es nur die Gebäudekacheln, die sie berühren.
  - Höhen- und Landschaftskacheln danach wieder löschen. Während ein Paket gebaut wird, lädt das Skript schon das nächste.
  - Dauer: 4 bis 10 Minuten je Paket, ohne Fehler.
- **Unverändert:** 10 Regionen, die schon ganz abgedeckt waren (Raum Luzern).
- **Beromünster:** In den drei Regionen mit Fassadenplänen, die über den Kanton hinausreichen, blieb die Gebäudedatei, wie sie war. Die neu abgedeckten Gebäude kamen als zusätzliche Teile dazu: (-1,-7) 10 142, (-1,-6) 1865, (0,-6) 99. Die Startstellen der bestehenden Häuser bleiben so gleich, alle Fassadenpläne gelten weiter.
- **Landesstrassen** (`n/`): neu berechnet. Weil die Regionen jetzt das ganze Land abdecken, bleiben 9 Dateien statt 30.
- **Danach:** Wandkorrektur (`wandluecken.py`) über alle 723 Regionen.
  - 947 710 Gebäude geändert, 1703 km Wand ergänzt, 3671 km doppelte Wand gekürzt.
  - 74 546 Gebäude geschützt (fehlerhafte Rohdaten), 25 doppelte Gebäude entfernt.

**FileGDB-Rohdaten repariert** (`pipeline/b3d_gdb.py`)
- 36 % der Kacheln gibt es nur als FileGDB, vor allem Jahrgang 2020 und 2022.
- Dort kommen die Dächer teils als TIN, teils als MultiPatch. GDAL wandelt MultiPatch in Dreiecke um.
  - TIN ist sauber: Dreiecksfläche gleich Grundfläche.
  - Bei MultiPatch liegen viele Flächen übereinander, in Genf bei 56 % der Gebäude, mit Höhenunterschieden im Median von 2,6 m.
  - Ausserdem gibt es lange, dünne Splitterdreiecke. Sie ergaben die Spitzen und die Wände entlang der Spitzen.
- **Neu:** Splitterdreiecke aus MultiPatch fallen weg: länger als 2 m und weniger als 2 % so hoch wie lang.
  - Genfer Probekachel: 12 003 von 112 377 Dreiecken, 5,5 m² Grundfläche je Gebäude, keine Löcher im Dach.
  - Die übereinanderliegenden Flächen bleiben. Sie sind unter dem höheren Dach unsichtbar. Sie wegzulassen gäbe Löcher, weil sie oft nur teilweise bedeckt sind.
  - Die 35 alten FileGDB-Kacheln (Genf u. a.) wurden damit neu geladen.

**Prüfung**
- Alle Gebäude (`ort/test/gebaeude_pruefung.json`):
  - Dachfarbe gemessen bei 99,998 %.
  - Angehoben 16 % (Median 0,5 m, über 3 m bei 5377).
  - Spielgelände mehr als 5 m neben dem echten Boden bei 0,4 %.
  - 284 Gebäude mit entarteten Dreiecken, 244 mit mehrheitlich verkehrten Wänden, 38 fast doppelt.
- Die 13 Gebäude über 120 m sind echt, etwa der Sendeturm St. Chrischona (246 m), Bantiger, Uetliberg und die Roche-Türme.
- Bilder im Spiel: Bern, Sion, Lugano, St. Moritz, Zermatt, Langnau, Fläcke. Häuser mit Dach, Wänden und gemessener Dachfarbe; auf der Fläcke die Fassadenpläne wie zuvor; 0 Seitenfehler.
- Zeichenaufwand Innenstadt Bern (jetzt mit allen 23 433 Häusern statt nur dem Zentrum), Software-Grafik:

  | Ort | Desktop | Handy |
  |---|---|---|
  | Bern | 1414 Aufrufe, 0,97 Mio. Dreiecke, 2,0 Bilder/s | 373 Aufrufe, 0,40 Mio. Dreiecke, 9,4 Bilder/s |
  | Fläcke | 589 Aufrufe, 0,44 Mio. Dreiecke, 4,0 Bilder/s | 158 Aufrufe, 0,19 Mio. Dreiecke, 12,0 Bilder/s |


## Boden neben den Häusern ohne Dachfarbe (Landschaft 1,56 m, 13.12.2026)

**Befund:** In Orten ohne eigenes Ortsbild (zum Beispiel Langnau, Ostermundigen, Dörfer) liegt neben den 3D-Häusern weisse oder rote Farbe auf dem Boden, aus der Nähe wie Schnee.
- Ursache: SWISSIMAGE mit 1,56 m je Pixel (`lb/`, WMTS Zoom 16) zeigt die Dächer unscharf. Dachfarbe läuft 3 bis 5 m auf den Boden neben dem Haus. Im Spiel wird ein Pixel rund 28-fach vergrössert.
- Ein echtes Orthofoto wie bei den Ortsbildern ging nicht. Die Messung des Dachversatzes (`ortsbilder.feld_k`) fand in Langnau bei 434 von 441 Feldern keine Kanten. Grundriss und Bild liegen höchstens etwa einen Pixel auseinander.

**Neu** (`pipeline/landbild_ortho.py`):
- Grundriss jedes Gebäudes plus 2 Pixel (3,1 m) aus dem freien Boden daneben füllen. Verfahren: gewichtetes Mittel, grob nach fein, mit weichem Saum.
- Gebäude: Dachdreiecke aus `r/*.b3z` und Grundrisse ohne Vermessungsdach aus `r/*.json`.
- Schatten (Helligkeit unter 60) zählen nicht als Quelle. Erster Versuch ohne diese Regel: In der Berner Altstadt wurden Gassen und Höfe schwarz.
- Kacheln ohne Gebäude bleiben unverändert.
- Die unveränderten Kacheln liegen in `data/lb_roh/`. Daraus misst `regions.py` weiter die Dachfarbe (`lb156`). Im Datenspeicher gibt es danach nur die gefüllten Kacheln. Darum holt `ganze_schweiz.py` die Originale nur, wenn ihre MD5-Summe zu `data/fein_fertig.json` passt, sonst neu aus dem WMTS.
- Gebäude ohne Geländepunkt (`gr` = 0, viele FileGDB-Kacheln, etwa im Wallis) zählen mit. Ein erster Lauf hatte sie übersehen.
- 1190 Kacheln, 0 Fehler, 54 Minuten mit 4 Prozessen. Gebäude bedecken im Mittel 1,5 % einer Kachel, gefüllt werden 2,6 %, höchstens 30 %. 184 Kacheln ohne Gebäude bleiben unverändert, 1006 sind geändert (3,15 GB).

**Gegenprobe Gebäude mit dem GWR** (3,18 Mio. Gebäudepunkte, eidg. Gebäude- und Wohnungsregister):
- 92,8 % der GWR-Punkte liegen in einem Spielgebäude oder höchstens 3 m daneben. Im Median sind es 94 % je Region, nur 8 von 612 Regionen liegen unter 80 %.
- Der Rest sind vor allem Punkte ohne Haus: projektierte oder unterirdische Bauten und Kleinbauten.
- Rund 7100 Gebäude liegen ausserhalb der Spielgrenze. Die Landesgrenze im Spiel (`BORDER`, 145 Punkte) ist stark vereinfacht. Ausserhalb liegen der Klettgau und Ramsen (SH), Teile von Rheinfelden und Möhlin sowie Les Brenets. Dorthin kann die Figur nicht gehen.
- Gegenüber der genauen Grenze (swissBOUNDARIES3D) liegen 539 km² Schweiz ausserhalb der Spielgrenze und 1074 km² Ausland innerhalb. Das ist noch offen.

**Vergleich im Spiel** (lokal, Software-Grafik, Mittag):
- Langnau von oben: deutlich weniger weisse Flecken neben den Häusern, der Boden ist grauer.
- Ostermundigen: keine Verschlechterung, neben den Wohnblöcken etwas sauberer.
- Auf Strassenhöhe ist der Unterschied klein.
- Die Ortsbilder (183 Orte) und die Gemeindebilder haben schon ein eigenes Orthofoto. Dort ändert sich nichts.

## Kleinobjekte für die ganze Schweiz (13.12.2026)

**Bisher:** Brunnen, Wegkreuze, Bildstöcke, Denkmäler, Kirchen (Glockenstandorte) usw. nur in den 136 alten Regionen (`o/*.json`, 11 843 Objekte). Die übrigen 630 Regionen fragten `o/…json` vergeblich an (404, vom Spiel abgefangen).

**Neu:** `pipeline/objekte.py` mit der Abdeckung ganze Schweiz neu gerechnet (gleiche Regeln, OSM-Auszug vom 21.11.2026, IVS-Wegbegleiter ASTRA, gepflegte Angaben aus `stil/objekte`).
- 63 364 Objekte in 716 Regionen, eine Datei für jede der 766 Regionen (leere Liste, wo nichts steht), 5,1 MB.
- Davon 15 438 Trinkbrunnen, 9795 Brunnen, 7138 Kirchen, 5707 Grenzsteine, 5428 Wegkreuze, 3582 Bildstöcke, 3438 Skulpturen.
- Alte Objekte: 11 595 von 11 843 unverändert oder ergänzt. 247 IVS-Wegbegleiter sind durch dasselbe Objekt aus OSM ersetzt (gleiche Familie, weniger als 35 m entfernt; OSM ist genauer). Eine doppelte Kirche (Punkt und Gebäude) ist zusammengelegt.

## Genaue Landesgrenze (13.12.2026)

**Bisher:** `BORDER` in `src/a_core.js` hatte 145 Punkte und war etwa 2 km genau.
- 539 km² Schweiz lagen ausserhalb, darunter der Klettgau und Ramsen (SH), Teile von Rheinfelden und Möhlin sowie Les Brenets. Dort lagen 14 203 GWR-Gebäude, wohin die Figur nicht gehen konnte.
- 1074 km² Ausland lagen innerhalb, etwa Teile von Konstanz und Lörrach.

**Neu** (`pipeline/grenze_genau.py`):
- Quelle: äusserer Ring des Landesgebiets aus swissBOUNDARIES3D 1.5 (swisstopo, offene Daten), vereinfacht auf 40 m: 4738 Punkte, Länge und Breite auf 4 Nachkommastellen.
- Abweichung der Fläche: 0,2 km². Ausserhalb liegen nur noch 49 GWR-Punkte.
- Die Enklaven Büsingen und Campione bleiben innerhalb (ein Ring).
- Prüfung im Spiel (`insideCH`): Kanten je 1-km-Band, 0,25 µs je Aufruf.
- Alle 183 Orte liegen innerhalb.
- Proben: Wilchingen, Ramsen, Rheinfelden und Campione liegen innerhalb; Konstanz, Lörrach und Annecy ausserhalb.

**Daten für die neuen Grenzgebiete:**
- Gebäudeabdeckung = bisherige Abdeckung plus genaue Grenze plus 500 m: 43 111 km², 772 Regionen (6 neu).
- Gebäude in Grenznähe im Ausland bleiben, damit man sie von der Grenze aus sieht.
- 144 Regionen neu gebaut (`ganze_schweiz.py`, 3 Pakete, 14 Minuten, 0 Fehler). Danach die Wandkorrektur: 82 991 von 217 162 Gebäuden geändert.
- Landesstrassen (`n/`): Keine Datei mehr nötig, die Regionen decken jetzt alle Strassen aus dem Schweizer OSM-Auszug ab (`nat` leer).
- 20 neue Landschaftskacheln 1,56 m (WMTS) für die Gebiete ausserhalb der alten Grenze. 385 Bodenkacheln neu gefüllt.
- Kleinobjekte neu: 63 837 in 772 Dateien.

**Prüfung (lokal, Software-Grafik):**
- Wilchingen und Ramsen mit ganzen Dörfern.
- Regression, Seitenfehler jeweils 0:

  | | Handy | Desktop |
  |---|---|---|
  | Fahrten | 2/2 | 2/2 |
  | Kollisionen | 0 | 0 |
  | Abweichung von der Achse | 0,94 m | 1,88 m |
  | Prüfwände | 9/9 | 9/9 |
  | Doppelte Geometrie | 0 | 0 |

## Echte Bäume für die ganze Schweiz (13.12.2026)

**Bisher:** Einzelbäume nur in 136 Regionen (Kanton Luzern und die Orte, `trees.py`). Sonst war Wald nur eine Fläche mit Luftbild.

**Neu** (`pipeline/baeume_ch.py`): 86,7 Mio. Bäume in 608 weiteren Regionen, 744 Regionen haben jetzt echte Bäume, 428 MB `r/*.trz`.

**Verfahren** wie `trees.py`: Oberflächenmodell minus Geländemodell, Gebäude ausgespart, Kronenspitzen als lokale Maxima ab 3,5 m.
- Quellen: swissSURFACE3D Raster, swissALTI3D 2 m.
- Oberflächenmodell nur in der 1-m-Stufe des COG, per HTTP-Bereichsabfrage gelesen. Das sind rund 140 statt 570 GB.
  - Probe Bern 2597-1194: 95 % der Bäume decken sich mit der vollen Auflösung (≤ 2 m), 6 % weniger Bäume.
  - 35 277 Kilometerkacheln, 1 h 42 min mit 10 Prozessen.
  - An der Landesgrenze sind Kacheln beschnitten. Sie werden aufs volle Raster gelegt.
- Gebäude aus den Spielregionen, Farbprobe aus den unveränderten Landschaftskacheln 1,56 m.

**Gegen Fehlstellen** (zuerst bis 192 000 «Bäume» je km² auf Gletschern und Seen, wo Oberflächen- und Geländemodell abweichen):
- Die Krone muss sich um mindestens 0,8 m von der Umgebung (7 m) abheben.
- Grau und Weiss zählen nicht (Fels, Eis, Schnee, Beton).
- Baumgrenze 2350 m ü. M.
- Sichtprobe Vallée de Joux und Alpweide: Bäume nur im Wald und auf den Baumgruppen, keine auf Wasser oder Weide.

**Nadel/Laub:** nach dem Waldmischungsgrad LFI (BAFU, aus Sentinel-1/2, 10 m Raster, Laubbaumanteil je Zelle; opendata.swiss «BY», Quelle BAFU; Stand 31.10.2023).
- Die bisherige Regel nach der Kronenform erkannte in dichten Beständen kaum Nadelbäume, auch bei voller Auflösung (Vallée de Joux: 4 %).
- Neu ist jeder Baum mit der Wahrscheinlichkeit 1 − Laubanteil am Ort ein Nadelbaum. Landesweit sind es 58,5 % Nadelbäume.
- Proben: Laubanteil Vallée de Joux 9 %, Emmental 31 %, Tessin 85 %, Sihlwald 42 %.
- Das gilt auch für die 136 bisherigen Regionen (Sicherung in `data/trz_vor_mischung`). Der Kronenradius ist angepasst, die Verbreiterung im dichten Wald bleibt.
- Im Spiel ist das Nadelbaumbild fast neutral grau (49/49/47) und wirkte grauviolett. Es hat jetzt einen dunkelgrünen Fichtenton (genähert).

**Bildrate** (Software-Grafik, gleiche Ansicht ohne und mit neuen Bäumen):

| Ort | Desktop | Handy |
|---|---|---|
| Emmental | 3,3 → 2,2 Bilder/s, Dreiecke 185 000 → 281 000 | 8,7 → 7,3 Bilder/s |
| Vallée de Joux (dichter Wald) | 3,3 → 1,2 Bilder/s, Dreiecke 133 000 → 341 000 | 8,2 → 6,0 Bilder/s |

## Ältere Jahrgänge von swissBUILDINGS3D (14.12.2026)

**Befund:**
- swisstopo veröffentlicht je Kachel mehrere Jahrgänge. `b3d_list.py` nimmt nur den neuesten.
- Der neueste enthält oft nur den neu beflogenen Streifen. Beispiele: Payerne (1184-41) mit 27 von 2682 GWR-Gebäuden mit Dach, 1176-11 mit 2 von 2181.
- Landesweit hatten 85,5 % der GWR-Gebäude ein vermessenes Dach. In 326 Kacheln waren es unter 80 %, dort standen nur OSM-Grundrisse oder gar nichts.

**Neu** (`pipeline/b3d_jahre.py`):
- In 294 Kacheln mit mehreren Jahrgängen die älteren Jahrgänge laden: 362 Dateien, FileGDB oder CityGML.
- Zusammenführen vom neuesten zum ältesten Jahrgang. Ein älteres Gebäude kommt nur dazu, wenn:
  - es kein neueres Gebäude überdeckt (mehr als 10 % seiner Fläche), und
  - entweder seine EGID im GWR steht und im Neueren fehlt, oder es ausserhalb des neu beflogenen Gebiets liegt (40 m um die neueren Gebäude).
  - So kommen abgebrochene Häuser im neu beflogenen Gebiet nicht zurück.
- Ergebnis: 26 530 Gebäude dazu, zum Beispiel Payerne 1958 und 1176-11 1661. Die Originale liegen in `data/b3d/t2_vor_jahre/`.
- 302 Regionen neu gebaut (6 Pakete, 0 Fehler). Danach die Wandkorrektur: 438 127 von 1 211 272 Gebäuden geändert.
- 2385 Bäume entfernt, die jetzt in einem Gebäude stünden. 750 Bodenkacheln neu gefüllt.
- Gegenprobe mit dem GWR: Gebäude mit vermessenem Dach 85,5 % → 86,4 %. Kacheln unter 80 %: 326 → 255. Fehlende Dächer dort: 89 600 → 50 700. Der Rest kommt in keinem Jahrgang vor, meist kleine Nebenbauten.
- Bild im Spiel (Payerne, Cudrefin): statt einfacher Klötze aus OSM-Grundrissen echte Dachformen mit gemessener Dachfarbe, auch die Kirche.

**Neuenburgersee:** Am Süd- und Ostufer stieg der Anteil der Gebäude mit vermessenem Dach auf das übliche Landesniveau um 85 %:

| Kachel | Ort | vorher | nachher |
|---|---|---|---|
| 1164-42 | Südufer | 11 % | 90 % |
| 1165-13 | Südufer | 9 % | 87 % |
| 1165-31 | Südufer | 14 % | 83 % |
| 1183-44 | Südufer | 11 % | 89 % |
| 1184-21 | Payerne | 31 % | 84 % |
| 1184-41 | Payerne | 1 % | 92 % |
| 1184-42 | | 41 % | 85 % |

**Bäume, Abstufung nach Entfernung:**
- Volle Dichte nur bis 450 m (Handy 300 m), bis 900 m (600 m) jeder zweite Baum mit 15 % breiterer Krone, weiter weg wie bisher jeder dritte.
- Im dichten Wald 13 % weniger Dreiecke, optisch kaum ein Unterschied.
- Mit Software-Grafik bleibt die Bildrate gleich. Sie hängt an der Pixelfüllung der Baumbilder. Auf echter Grafik ist sie nicht gemessen.
- Danach (14.12., Livegang 12): In mittlerer und grosser Entfernung 2 statt 3 gekreuzte Flächen je Baum. Optisch kein Unterschied, nochmals 13 % weniger Dreiecke.
  - Vergleich auf derselben Maschine, Software-Grafik, Desktop: Emmental und Fläcke je 1,3 → 1,5 Bilder/s, Vallée de Joux 1,0 → 1,0.
  - Auf dieser Maschine liegt auch die Fläcke ohne viel Wald nur bei 1,3 bis 1,8 Bilder/s. Für echte Grafikkarten sagen diese Messungen wenig, messen kann ich das hier nicht.

## Fassaden aus Wikidata-Objekten, sechzehnte Runde, Teil 4: Nachträge Biel (15.12.2026)

Der zweite Download-Durchgang hat 24 der 76 fehlenden Biel-Fotos geliefert. Ein Hilfsagent hat sie abgelesen.

- **Weggelassen:** Untergasse 28 (zwei Häuser), Industriegasse 7 (Häuserzeile), Schlachthof (Hofansicht einer Anlage), reformierte Kirche Mett.
- **Von mir zurückgenommen:**
  - Gerbergasse 17, 21, 23 und 29: Wie in der vierzehnten Runde passen die Hausnummern der Gerbergasse nicht sicher zu den Wikidata-Adressen.
  - Obergasse 11 («Zwei Wohnhäuser», nur eines im Bild), Burggasse 6 (vielleicht Hofansicht), Strandbad Nidau (Material unklar).
- **Schon eingetragen:** Sieben Objekte sind übersprungen, weil sie schon einen Eintrag haben, meist über ihre zweite Adresse: Obergässli 4, Untergasse 22, Unterer Quai 27 und 29, Burggasse 17, General-Dufour-Strasse 13 und Solothurnstrasse 1. Marktgasse 18 kam doppelt vor (zwei Adressen, ein Haus).
- **Farben:** genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:** 5 neue Einträge in der Berner Kantonsdatei; landesweit 4576 Wahrzeichen; 5 neu, 0 geändert, 0 entfallen; keine Überlappung über 80 %.

| Adresse | Wikidata-Objekt | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Rue du Marché / Marktgasse 18 (Biel) | Wohnhaus mit Gaststätte (1905) ([Q123263572](https://www.wikidata.org/wiki/Q123263572)) | backstein, Wand #b06a4c, Sockel #8f8e89 | [Foto](https://commons.wikimedia.org/wiki/File:Marktgasse-18.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Burggasse / Rue du Bourg 18 (Biel) | Wohnhaus mit Laden (spätmittelalterlich / 18. Jh.) ([Q123400166](https://www.wikidata.org/wiki/Q123400166)) | altstadt_laeden, Wand #b4b5b1, Läden #8a3424 | [Foto](https://commons.wikimedia.org/wiki/File:Burggasse-18.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Obergässli / Ruelle du Haut 2 (Biel) | Wohnhaus (1840/50) ([Q124756489](https://www.wikidata.org/wiki/Q124756489)) | altstadt, Wand #e2b88a, Läden #3c6e3e, Sockel #6c6c6a | [Foto](https://commons.wikimedia.org/wiki/File:Obergaessli-2.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Brunngasse / Rue des Fontaines 4 (Biel) | Wohnhaus (16. Jh.) ([Q123358693](https://www.wikidata.org/wiki/Q123358693)) | altstadt, Wand #f0c69a, Läden #b07880 | [Foto](https://commons.wikimedia.org/wiki/File:Obergasse-5.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Rue Centrale / Zentralstrasse 30 (Biel) | Mehrfamilienhaus mit Laden (1860) ([Q123358684](https://www.wikidata.org/wiki/Q123358684)) | putz, Wand #e4c68a | [Foto](https://commons.wikimedia.org/wiki/File:Zentralstrasse-30.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |

## Livegang 42 (16.12.2026)

- Beide Live-Branches stehen auf 7640cfa. Neu sind 245 Fassaden aus Wikidata-Objekten in 24 Kleinstädten (siebzehnte Runde) und die 5 Biel-Nachträge aus der sechzehnten Runde, Teil 4.
- Geändert sind nur Stildaten (`stil/kantone/*.json`, `media/stil.json`). Kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` mit 4821 Wahrzeichen.
- Live-Test in Stein am Rhein bei der Brodlaubegass 1:
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler;
  - Objektdateien mit Status 200;
  - 11 von 12 Luftbildern über den Hintergrundweg.
- Die Ortsanzeige nennt «Brodlaubegass 1».

## Fassaden aus Wikidata-Objekten, siebzehnte Runde: 24 Kleinstädte (16.12.2026)

Gleiches Verfahren wie in den Runden davor, jetzt für historische Kleinstädte mit vielen erfassten Häusern. Sechs Hilfsagenten haben die Bögen abgelesen. Danach habe ich ihre unsicheren Zeilen zurückgenommen. Neu weggelassen ist dabei auch alles, was nur über die Bildmitte oder über die Nummernfolge der Nachbarhäuser zugeordnet war. Sicher zugeordnet gelten Häuser mit Hausname oder passender Hausnummer auf der Fassade. In Stein am Rhein betrifft das zum Beispiel «Zur Vorderen Krone», «Zum Steinbock», «Zur Harfe» und «Zum schwarzen Horn».

| Ort | Objekte | freies Bild | Adresse bestätigt | Kandidaten | Fotos geliefert | eingetragen |
|---|---|---|---|---|---|---|
| Stein am Rhein | 86 | 71 | 67 | 63 | 63 | 46 |
| Laupen | 85 | 79 | 75 | 73 | 53 | 40 |
| Büren an der Aare | 76 | 61 | 57 | 54 | 37 | 20 |
| Bischofszell | 40 | 33 | 29 | 28 | 28 | 17 |
| Weinfelden | 27 | 27 | 26 | 24 | 22 | 16 |
| Diessenhofen | 29 | 25 | 22 | 18 | 18 | 11 |
| Bremgarten | 48 | 31 | 22 | 18 | 18 | 14 |
| Moudon | 31 | 26 | 24 | 22 | 20 | 12 |
| Arbon | 26 | 16 | 14 | 13 | 13 | 8 |
| Laufenburg | 24 | 21 | 13 | 13 | 12 | 6 |
| Saint-Maurice | 28 | 21 | 17 | 13 | 13 | 5 |
| Murten | 21 | 16 | 12 | 11 | 11 | 8 |
| Estavayer-le-Lac | 21 | 17 | 15 | 10 | 9 | 8 |
| Ascona | 16 | 15 | 10 | 10 | 10 | 6 |
| Gruyères | 15 | 12 | 7 | 7 | 7 | 4 |
| La Neuveville | 12 | 10 | 7 | 7 | 7 | 3 |
| Rorschach | 13 | 6 | 6 | 5 | 5 | 4 |
| Küsnacht | 16 | 8 | 5 | 5 | 5 | 4 |
| Le Locle | 15 | 9 | 11 | 5 | 5 | 3 |
| Romont | 11 | 6 | 6 | 4 | 4 | 2 |
| Wohlen | 13 | 5 | 4 | 4 | 4 | 2 |
| Sierre | 11 | 5 | 4 | 4 | 4 | 3 |
| Lichtensteig | 11 | 9 | 4 | 3 | 3 | 2 |
| Grenchen | 17 | 4 | 3 | 1 | 1 | 1 |

- **Beim Ablesen weggelassen:** Kirchen, Kapellen, Klöster und die Abtei Saint-Maurice samt Grabung und Höhle; Schlösser und Burgen aus der Ferne (Gruyères, Arbon, Laufenburg, Sierre, Ascona); die gedeckte Brücke in Gruyères; Häuserzeilen ohne Namen oder passende Nummer; ein Schulwandbild, ein Schwarzweissfoto, eine Fassade hinter Baugerüst; Häuser hinter Bäumen oder im tiefen Schatten.
- **Von mir zurückgenommen:**
  - Stein am Rhein: Haus Blume, Hintere Krone, Winde, Krone (Häuserzeilen), Schütti (umgebaut, nicht bestätigt), Ritter St. Georg (tiefer Schatten).
  - Thurgau: elf Häuser in Diessenhofen, Arbon, Bischofszell und Weinfelden, die nur über Nachbarn oder die Bildmitte zugeordnet waren oder im Schatten liegen.
  - Rorschach bis Moudon: neun Zeilen, darunter zwei Häuser im Bild, Schatten, HDR und das offene Schützenhaus in Moudon.
  - Le Locle bis Büren: zehn Zeilen, darunter Reihenhäuser ohne Nummer, Nebelbilder, ein Farbfilter und eine Glasfassade.
  - Laupen: sechs Zeilen mit nur vermuteter Hausnummer, unsicherer Zuordnung oder Schatten.
  - Murten: das Collège (Hauptmotiv ist ein Tambourenumzug).
- **Gleiche Spielhäuser:** Murten Hauptgasse 43 ist das schon eingetragene Grosshaus des Venners Peter Schmid. Bischofszell Marktgasse 12 und 14 bilden ein Spielhaus; eingetragen ist Nr. 12.
- **Namen:** Bei Stein am Rhein und Büren an der Aare enthielten die amtlichen Adressen abgeschnittene Ortsnamen («8260 Stein», «3294 Büren an»). Die Einträge heissen jetzt nur «Strasse Nr»; den Ort nennt die Ortsanzeige.
- **Farben:** genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 245 neue Einträge in den Kantonsdateien SH, BE, TG, FR, AG, VD, SG, TI, VS, ZH, NE und SO.
  - Landesweit sind es jetzt 4821 Wahrzeichen auf Spielgebäuden.
  - Gegenüber dem vorherigen Stand: 245 neu, 0 geändert, 0 entfallen.
  - Kein neuer Eintrag überlappt einen anderen mehr als zu 80 %; höchstens 72 %.
  - Unverändert 720 automatisch erkannte Kirchen.
- **Sichtprüfung** (lokal, vorher und nachher, Brodlaubegass 1 in Stein am Rhein, Hauptgasse 23 in Murten, ein Riegelhaus in Bischofszell): 0 Seitenfehler. Die Schilder nennen die neuen Häuser.

| Adresse | Wikidata-Objekt | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Chlini Schanz 33 (Stein am Rhein) | Altes Waschhaus ([Q29880221](https://www.wikidata.org/wiki/Q29880221)) | putz, Wand #ebe9e3 | [Foto](https://commons.wikimedia.org/wiki/File:Altes_Waschhaus_Stein_am_Rhein_P1030501.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Fronhof 16 (Stein am Rhein) | Fronhof ([Q29880239](https://www.wikidata.org/wiki/Q29880239)) | riegel_dunkel, Wand #eeede8, Läden #2f6650 | [Foto](https://commons.wikimedia.org/wiki/File:Fronhof_in_Stein_am_Rhein_SH.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2020 |
| Chlini Schanz 6 (Stein am Rhein) | Lagerhaus ([Q29880272](https://www.wikidata.org/wiki/Q29880272)) | riegel_dunkel, Wand #e8e7e3, Läden #d2a548 | [Foto](https://commons.wikimedia.org/wiki/File:Kindergarten_Schanz_Stein_am_Rhein_P1030494.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Mühlenstrasse 16 (Stein am Rhein) | Ökonomiegebäude ([Q29880286](https://www.wikidata.org/wiki/Q29880286)) | scheune, Wand #4e3828, Sockel #c9c2b2 | [Foto](https://commons.wikimedia.org/wiki/File:Obere_M%C3%BChle_Stein_am_Rhein_P1030543.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Grossi Schanz 15 (Stein am Rhein) | Pfarrhaus ([Q29880294](https://www.wikidata.org/wiki/Q29880294)) | putz, Wand #efeee8, Läden #9aa572 | [Foto](https://commons.wikimedia.org/wiki/File:Katholisches_Pfarrhaus_Stein_am_Rhein_P1030593.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Brodlaubegass 9 (Stein am Rhein) | Haus Räppli ([Q29880299](https://www.wikidata.org/wiki/Q29880299)) | altstadt, Wand #e6d3b2 | [Foto](https://commons.wikimedia.org/wiki/File:Zum_oberen_Raben_Stein_am_Rhein_P1030358.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Understadt 18 (Stein am Rhein) | Haus zum Lindwurm ([Q29525056](https://www.wikidata.org/wiki/Q29525056)) | altstadt, Wand #f0e8de, Läden #b5bcb6, Sockel #7f8a8e | [Foto](https://commons.wikimedia.org/wiki/File:Stein_am_Rhein_Haus_Lindwurm.jpg) · Gnubold · CC BY-SA 3.0 · 2011 |
| Oberstadt 1 (Stein am Rhein) | Haus zum Weissen Adler ([Q29525065](https://www.wikidata.org/wiki/Q29525065)) | bemalt, Wand #d0cac0 | [Foto](https://commons.wikimedia.org/wiki/File:Schweiz,_Stein_am_Rhein,_Haus_zum_Weissen_Adler,_Oberstadt_1.jpg) · Elke Wetzig · CC BY-SA 3.0 · 2011 |
| Rathausplatz 7 (Stein am Rhein) | Haus zur Vorderen Krone ([Q29525074](https://www.wikidata.org/wiki/Q29525074)) | bemalt, Wand #b98a7c | [Foto](https://commons.wikimedia.org/wiki/File:KGS_4455,_Rathausplatz_7_Stein_am_Rhein_20240324_0342.jpg) · Tilman2007 · CC BY-SA 4.0 · 2024 |
| Propstei 4 (Stein am Rhein) | Ehemalige Propstei-Trotte ([Q29526911](https://www.wikidata.org/wiki/Q29526911)) | schindel, Wand #b89a78, Sockel #c8c6c0 | [Foto](https://commons.wikimedia.org/wiki/File:Ehemalige_Propstei-Trotte.jpg) · Gnubold Micha Ruh · CC BY-SA 3.0 · 2011 |
| Rathausplatz 2 (Stein am Rhein) | Haus Adler ([Q29880220](https://www.wikidata.org/wiki/Q29880220)) | bemalt, Wand #cdc8c8 | [Foto](https://commons.wikimedia.org/wiki/File:Stein_am_Rhein_Hotel_Restaurant_Adler.jpg) · JoachimKohler-HB · CC BY-SA 3.0 · 2011 |
| Rhigass 4 (Stein am Rhein) | Haus Bären ([Q29880222](https://www.wikidata.org/wiki/Q29880222)) | bemalt, Wand #b0472f, Sockel #8f8475 | [Foto](https://commons.wikimedia.org/wiki/File:Zum_schwarzen_B%C3%A4r_Stein_am_Rhein_P1030312.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Brodlaubegass 1 (Stein am Rhein) | Haus Brodlaube ([Q29880228](https://www.wikidata.org/wiki/Q29880228)) | altstadt_laeden, Wand #e8e6e2 | [Foto](https://commons.wikimedia.org/wiki/File:Brodlaube_Stein_am_Rhein_P1030510.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Rhigass 3 (Stein am Rhein) | Haus Chlosterstübli ([Q29880232](https://www.wikidata.org/wiki/Q29880232)) | altstadt, Wand #e6cdcc, Läden #6b3532 | [Foto](https://commons.wikimedia.org/wiki/File:Chlosterst%C3%BCbli_Stein_am_Rhein_P1030386.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Schwarzhorngass 12 (Stein am Rhein) | Haus Dankbarkeit ([Q29880234](https://www.wikidata.org/wiki/Q29880234)) | altstadt, Wand #ded3b4, Läden #4c6b48 | [Foto](https://commons.wikimedia.org/wiki/File:Dankbarkeit_Stein_am_Rhein_P1030332.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Oberstadt 17 (Stein am Rhein) | Haus Harfe ([Q29880242](https://www.wikidata.org/wiki/Q29880242)) | riegel_dunkel, Wand #ecebe8, Läden #2c6470 | [Foto](https://commons.wikimedia.org/wiki/File:Zur_Harfe_Stein_am_Rhein_P1030325.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Understadt 8 (Stein am Rhein) | Haus zum Hirzli ([Q29880247](https://www.wikidata.org/wiki/Q29880247)) | riegel_dunkel, Wand #eeece6 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Hirzli,_Understadt_8_in_Stein_am_Rhein.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2011 |
| Rathausplatz 4 (Stein am Rhein) | Haus zum Steinadler ([Q29880248](https://www.wikidata.org/wiki/Q29880248)) | altstadt_laeden, Wand #ebe5d3, Läden #1f5a42 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Steinadler_Stein_am_Rhein_P1030505.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Oberstadt 4 (Stein am Rhein) | Haus zum Steinbock ([Q29880251](https://www.wikidata.org/wiki/Q29880251)) | bemalt, Wand #c8c1b3 | [Foto](https://commons.wikimedia.org/wiki/File:Stein_am_Rhein_Oberstadt_4.jpg) · Ymblanter · CC BY-SA 4.0 · 2020 |
| Chirchhofplatz 22 (Stein am Rhein) | Helferei ([Q29880253](https://www.wikidata.org/wiki/Q29880253)) | riegel_dunkel, Wand #f0efea | [Foto](https://commons.wikimedia.org/wiki/File:Helferei_Stein_am_Rhein_P1030319.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Rathausplatz 3 (Stein am Rhein) | Haus Hirschen ([Q29880257](https://www.wikidata.org/wiki/Q29880257)) | bemalt, Wand #8f8e7e | [Foto](https://commons.wikimedia.org/wiki/File:Hirschen_Stein_am_Rhein_P1030395.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Rhigass 8 (Stein am Rhein) | Hotel Rheinfels ([Q29880258](https://www.wikidata.org/wiki/Q29880258)) | hotel, Wand #e9d4ac | [Foto](https://commons.wikimedia.org/wiki/File:Rheinfels_Stein_am_Rhein_P1030304.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Chirchhofplatz 8 (Stein am Rhein) | Jägerhaus ([Q29880260](https://www.wikidata.org/wiki/Q29880260)) | altstadt, Wand #d8bba5 | [Foto](https://commons.wikimedia.org/wiki/File:J%C3%A4gerhaus_Stein_am_Rhein_P1030388.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Fischmarkt 3 (Stein am Rhein) | Haus Kleeblatt ([Q29880267](https://www.wikidata.org/wiki/Q29880267)) | putz, Wand #f0efec | [Foto](https://commons.wikimedia.org/wiki/File:Kleeblatt_Stein_am_Rhein_P1030380.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Metzggass 3 (Stein am Rhein) | Haus Kleiner Raben ([Q29880268](https://www.wikidata.org/wiki/Q29880268)) | riegel_dunkel, Wand #eeeeec, Läden #4b504c | [Foto](https://commons.wikimedia.org/wiki/File:Kleiner_Raben_Stein_am_Rhein_P1030600.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Chlosterhof 5 (Stein am Rhein) | Magazingebäude ([Q29880273](https://www.wikidata.org/wiki/Q29880273)) | riegel_dunkel, Wand #eeeeec | [Foto](https://commons.wikimedia.org/wiki/File:Magazingeb%C3%A4ude_Stein_am_Rhein_P1030553.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Rathausplatz 15 (Stein am Rhein) | Haus Meise ([Q29880279](https://www.wikidata.org/wiki/Q29880279)) | altstadt_laeden, Wand #c4807c | [Foto](https://commons.wikimedia.org/wiki/File:Zur_Meise_Stein_am_Rhein_P1030329.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Rathausplatz 8 (Stein am Rhein) | Haus Morenkönig ([Q29880280](https://www.wikidata.org/wiki/Q29880280)) | altstadt_laeden, Wand #efefec | [Foto](https://commons.wikimedia.org/wiki/File:Zum_Morenk%C3%B6nig_Stein_am_Rhein_P1030401.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Bärengass 16 (Stein am Rhein) | No-e-Wili Hus ([Q29880285](https://www.wikidata.org/wiki/Q29880285)) | altstadt, Wand #ecebea, Läden #858a85 | [Foto](https://commons.wikimedia.org/wiki/File:No-e-Wili_Hus_Stein_am_Rhein_P1030334.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Rathausplatz 23 (Stein am Rhein) | Haus Pelikan ([Q29880292](https://www.wikidata.org/wiki/Q29880292)) | bemalt, Wand #c8c2b4 | [Foto](https://commons.wikimedia.org/wiki/File:Stein_am_Rhein_Pelikan.jpg) · JoachimKohler-HB · CC BY-SA 3.0 · 2011 |
| Understadt 9 (Stein am Rhein) | Haus Raben ([Q29880297](https://www.wikidata.org/wiki/Q29880297)) | altstadt, Wand #ecebe8 | [Foto](https://commons.wikimedia.org/wiki/File:Raben_Stein_am_Rhein_P1030344.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Rhigass 5 (Stein am Rhein) | Haus Regenbogen (Torhaus) ([Q29880300](https://www.wikidata.org/wiki/Q29880300)) | riegel_dunkel, Wand #e8e2dc, Läden #7e3330 | [Foto](https://commons.wikimedia.org/wiki/File:Torhaus_Stein_am_Rhein_P1030551.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Charregass 5 (Stein am Rhein) | Restarant Schwanen ([Q29880302](https://www.wikidata.org/wiki/Q29880302)) | riegel, Wand #eef0f0, Sockel #b5b2ad | [Foto](https://commons.wikimedia.org/wiki/File:Schwanen_Stein_am_Rhein_P1030306.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Rhigass 7 (Stein am Rhein) | Haus Roseneck mit Scheune ([Q29880305](https://www.wikidata.org/wiki/Q29880305)) | riegel_dunkel, Wand #eeedeb, Läden #8a2b25 | [Foto](https://commons.wikimedia.org/wiki/File:Roseneck_Stein_am_Rhein_P1030611.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Undergass 7 (Stein am Rhein) | Haus Rotgerbi ([Q29880307](https://www.wikidata.org/wiki/Q29880307)) | altstadt, Wand #eeedea, Läden #b23f40 | [Foto](https://commons.wikimedia.org/wiki/File:KGS_14314,_Undergass_7_Stein_am_Rhein_20240324_0041.jpg) · Tilman2007 · CC BY-SA 4.0 · 2024 |
| Rathausplatz 17 (Stein am Rhein) | Haus Schwarzes Horn ([Q29880313](https://www.wikidata.org/wiki/Q29880313)) | bemalt, Wand #d4c2aa | [Foto](https://commons.wikimedia.org/wiki/File:KGS_14358,_Rathausplatz_17_Stein_am_Rhein_20240324_0007.jpg) · Tilman2007 · CC BY-SA 4.0 · 2024 |
| Chirchhofplatz 20 (Stein am Rhein) | Haus Seerose ([Q29880314](https://www.wikidata.org/wiki/Q29880314)) | altstadt, Wand #dcae88 | [Foto](https://commons.wikimedia.org/wiki/File:Seerose_Stein_am_Rhein_P1030320.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Espiweg 22 (Stein am Rhein) | Haus Segner ([Q29880316](https://www.wikidata.org/wiki/Q29880316)) | putz, Wand #f0f0f0, Läden #3a4644 | [Foto](https://commons.wikimedia.org/wiki/File:Segner_Stein_am_Rhein_P1030565.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Uf Burg 5 (Stein am Rhein) | Speicher ([Q29880319](https://www.wikidata.org/wiki/Q29880319)) | riegel_dunkel, Wand #e6e4de | [Foto](https://commons.wikimedia.org/wiki/File:Speicher_auf_Burg_Stein_am_Rhein_P1030302.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Oberstadt 11 (Stein am Rhein) | Haus Weinberg ([Q29880330](https://www.wikidata.org/wiki/Q29880330)) | altstadt_laeden, Wand #c0473c, Läden #8a3028 | [Foto](https://commons.wikimedia.org/wiki/File:Zum_Weinberg_Stein_am_Rhein_P1030422.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Bahnhofstrasse 9 (Stein am Rhein) | Wohnhaus, Bahnhofstrasse 9 ([Q29880338](https://www.wikidata.org/wiki/Q29880338)) | gruenderzeit, Wand #c3a06b, Sockel #96958e | [Foto](https://commons.wikimedia.org/wiki/File:Bahnhofstrasse_9_Stein_am_Rhein_P1030468.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Bahnhofstrasse 11 (Stein am Rhein) | Wohnhaus, Bahnhofstrasse 11 ([Q29880339](https://www.wikidata.org/wiki/Q29880339)) | gruenderzeit, Wand #c3a06b, Sockel #96958e | [Foto](https://commons.wikimedia.org/wiki/File:Bahnhofstrasse_9_Stein_am_Rhein_P1030468.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Espiweg 1 (Stein am Rhein) | Wohnhaus ([Q29880341](https://www.wikidata.org/wiki/Q29880341)) | riegel_dunkel, Wand #efedea, Läden #2e6b3e | [Foto](https://commons.wikimedia.org/wiki/File:Zum_Weinberg_Stein_am_Rhein_P1030485.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Chirchhofplatz 15 (Stein am Rhein) | Zeughaus ([Q29880343](https://www.wikidata.org/wiki/Q29880343)) | stein, Wand #aca494 | [Foto](https://commons.wikimedia.org/wiki/File:Zeughaus_Stein_am_Rhein_P1030390.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Obergass 18 (Stein am Rhein) | Haus zum Augustiner ([Q29880344](https://www.wikidata.org/wiki/Q29880344)) | altstadt, Wand #c98073, Läden #6e7358 | [Foto](https://commons.wikimedia.org/wiki/File:Zum_Augustiner_Stein_am_Rhein_P1030580.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Im Schloss 10 (Stein am Rhein) | Wohnhaus Schlössli ([Q29883472](https://www.wikidata.org/wiki/Q29883472)) | putz, Wand #e9e5da | [Foto](https://commons.wikimedia.org/wiki/File:Im_Schl%C3%B6ssli_10-12,_Wagenhausen_TG.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2015 |
| Bahnhofstrasse 13 (Murten) | Bahnhof Murten ([Q5846782](https://www.wikidata.org/wiki/Q5846782)) | putz, Wand #e4e2dc | [Foto](https://commons.wikimedia.org/wiki/File:Murten-Morat_railway_station.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Hauptgasse 23 (Murten) | Haus Herrenschwand ([Q29696754](https://www.wikidata.org/wiki/Q29696754)) | laube, Wand #ecebe6, Sockel #cdae80 | [Foto](https://commons.wikimedia.org/wiki/File:Murten_Hauptgasse_23.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Hauptgasse 33 (Murten) | Haus des Venners Himer Herrenschwand ([Q29696885](https://www.wikidata.org/wiki/Q29696885)) | laube, Wand #eeeee9, Läden #4f7564 | [Foto](https://commons.wikimedia.org/wiki/File:Murten_Hauptgasse_33.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Schlossgasse 16 (Murten) | Handwerkerhaus ([Q29697004](https://www.wikidata.org/wiki/Q29697004)) | sandstein, Wand #b0aa98 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_R%C3%BCbenloch,_Murten.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Alte Freiburgstrasse 1 (Murten) | Landgut Weibel Bei den Scheuren ([Q29697040](https://www.wikidata.org/wiki/Q29697040)) | putz, Wand #e8e8e2, Läden #a6b7ba | [Foto](https://commons.wikimedia.org/wiki/File:Murten_Alte_Freiburgstrasse_3.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Ryf 66 (Murten) | Stadtmagazin ([Q29697069](https://www.wikidata.org/wiki/Q29697069)) | putz, Wand #f4f3ee, Läden #2f5840 | [Foto](https://commons.wikimedia.org/wiki/File:Murten_Stadtmagazin.JPG) · René Merz · CC BY-SA 3.0 · 2013 |
| Hauptgasse 25 (Murten) | Haus von Johannes Herrenschwanden (Tea-room Monnier) ([Q29697088](https://www.wikidata.org/wiki/Q29697088)) | laube, Wand #ece8de, Läden #a3302c | [Foto](https://commons.wikimedia.org/wiki/File:Murten_Hauptgasse_25.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Raffor 14 (Murten) | Altes Zollhaus dann Haus Derron ([Q29697103](https://www.wikidata.org/wiki/Q29697103)) | putz, Wand #f4e6c2, Läden #eeede9 | [Foto](https://commons.wikimedia.org/wiki/File:Zollhaus_Murten.JPG) · René Merz · CC BY-SA 3.0 · 2013 |
| Place Saint Claude 1 (Estavayer-le-Lac) | Ehemalige Gemeindeschule, danach Café de la Croix Fédérale ([Q29689551](https://www.wikidata.org/wiki/Q29689551)) | altstadt, Wand #ebe9e4, Läden #9a9fa8 | [Foto](https://commons.wikimedia.org/wiki/File:Caf%C3%A9_de_la_Croix_F%C3%A9d%C3%A9rale_(Estavayer-le-Lac).JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Rue de l'Hôtel de Ville 10 (Estavayer-le-Lac) | Haus Treytorrens ([Q29689724](https://www.wikidata.org/wiki/Q29689724)) | romand, Wand #f2f1ec, Sockel #a89a7c | [Foto](https://commons.wikimedia.org/wiki/File:Rue_de_l%27H%C3%B4tel-de-Ville_10,_Estavayer-le-Lac.JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Impasse Motte-Châtel 1 (Estavayer-le-Lac) | Haus Juat ([Q29689758](https://www.wikidata.org/wiki/Q29689758)) | romand, Wand #e9e0cf, Läden #ebe5d6 | [Foto](https://commons.wikimedia.org/wiki/File:Impasse_de_Motte-Ch%C3%A2tel_1,_Estavayer-le-Lac.JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Rue de la Rochette 3 (Estavayer-le-Lac) | Haus Vevey ([Q29689791](https://www.wikidata.org/wiki/Q29689791)) | putz, Wand #f5eedb | [Foto](https://commons.wikimedia.org/wiki/File:Maison_de_Vevey_(Estavayer-le-Lac).JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Rue du Musée 11 (Estavayer-le-Lac) | Haus der Regenten ([Q29689825](https://www.wikidata.org/wiki/Q29689825)) | romand, Wand #ece6d8 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_des_R%C3%A9gents_(Estavayer-le-Lac).JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Rue de Forel 6 (Estavayer-le-Lac) | Haus Griset de Forel ([Q29689857](https://www.wikidata.org/wiki/Q29689857)) | altstadt, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_Griset_de_Forel_(Estavayer-le-Lac).JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Impasse Motte-Châtel 8 (Estavayer-le-Lac) | Haus der Herren von Estavayer, bekannt als die Sires ([Q108165352](https://www.wikidata.org/wiki/Q108165352)) | altstadt, Wand #ebebe7 | [Foto](https://commons.wikimedia.org/wiki/File:Motte_Ch%C3%A2tel_8_Estavayer_le_Lac_Aug_2011.JPG) · WWHenderson20 · CC BY-SA 3.0 · 2011 |
| Grand-Rue 48 (Estavayer-le-Lac) | Haus Pontherose ([Q108168981](https://www.wikidata.org/wiki/Q108168981)) | sandstein, Wand #c2b192 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_Pontherose,_Estavayer-le-Lac.JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Route de Saussivue 73a (Gruyères) | Scheune Laviau ([Q29479171](https://www.wikidata.org/wiki/Q29479171)) | scheune, Wand #ad9e80 | [Foto](https://commons.wikimedia.org/wiki/File:Grange_de_Laviau_Gruy%C3%A8res_Nov_2011.jpg) · WWHenderson20 · CC BY-SA 3.0 · 2011 |
| Rue du Bourg 39 (Gruyères) | Haus Gachet ([Q29479172](https://www.wikidata.org/wiki/Q29479172)) | romand, Wand #f0efea, Läden #c9cdd1 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_du_Bourg_39_Gruy%C3%A8res_Aug_2011.jpg) · WWHenderson20 · CC BY-SA 3.0 · 2011 |
| Rue du Bourg 7 (Gruyères) | Haus Castella ([Q29479173](https://www.wikidata.org/wiki/Q29479173)) | altstadt, Wand #f1ece3 | [Foto](https://commons.wikimedia.org/wiki/File:Habitation_-_Fribourg_-_Gruy%C3%A8res_-_Rue_du_Bourg_7_-_2.jpg) · Pro1968 · CC BY-SA 3.0 · 2011 |
| Rue du Bourg 47 (Gruyères) | Haus bekannt als Chalamala ([Q29479176](https://www.wikidata.org/wiki/Q29479176)) | romand, Wand #f3ece1 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_dite_de_Chalamala_-_Fribourg_-_Gruy%C3%A8res_-_Rue_du_Bourg_47_-_2.jpg) · Pro1968 · CC BY-SA 3.0 · 2011 |
| Grand Rue 20 (Romont) | Haus des Bannerträgers Antoine de Malliard, dann Auberge du Cerf ([Q29697839](https://www.wikidata.org/wiki/Q29697839)) | sandstein, Wand #cfc0a5, Sockel #b6b29d | [Foto](https://commons.wikimedia.org/wiki/File:H%C3%B4tel_du_Cerf_(Romont).JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Grand Rue 18 (Romont) | Mietshaus von Charles Bosson ([Q29697857](https://www.wikidata.org/wiki/Q29697857)) | gruenderzeit, Wand #dfd2b7 | [Foto](https://commons.wikimedia.org/wiki/File:Grand-Rue_18,_Romont.JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Schmiedgasse 16 (Diessenhofen) | Altes Schulhaus / Ehemaliges Zunfthaus zum Grimmen Löwen ([Q29882672](https://www.wikidata.org/wiki/Q29882672)) | altstadt, Wand #eaefda, Läden #8f928a | [Foto](https://commons.wikimedia.org/wiki/File:Diessenhofen_altes_Schulhaus.jpg) · Plutowiki · CC0 · 2020 |
| Hauptstrasse 17 (Diessenhofen) | Haus Zum Wildenmann / Zur Goldenen Sau ([Q29882677](https://www.wikidata.org/wiki/Q29882677)) | altstadt_laeden, Wand #eeeeea, Läden #b38a2a, Sockel #a6a59f | [Foto](https://commons.wikimedia.org/wiki/File:Diessenhofen_Hauptstrasse_17.jpg) · Plutowiki · CC0 · 2020 |
| Kirchgasse 18 (Diessenhofen) | Klosterhaus ([Q29882681](https://www.wikidata.org/wiki/Q29882681)) | bemalt, Wand #eeedea | [Foto](https://commons.wikimedia.org/wiki/File:%22Klosterhaus%22,_Kirchgasse_20,_Diessenhofen.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2017 |
| Hintergasse 49 (Diessenhofen) | Rathaus ([Q29882691](https://www.wikidata.org/wiki/Q29882691)) | putz, Wand #efebe5, Läden #7fa3a3 | [Foto](https://commons.wikimedia.org/wiki/File:Rathaus_Diessenhofen_TG.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2017 |
| Schlattingerstrasse 6 (Diessenhofen) | Villa Rosenheim ([Q29882697](https://www.wikidata.org/wiki/Q29882697)) | gruenderzeit, Wand #c8a272, Sockel #b4b1aa | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Rosenheim_Diessenhofen_P1030159.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Steinerstrasse 10 (Diessenhofen) | Wohnhaus Lindenhof ([Q29882704](https://www.wikidata.org/wiki/Q29882704)) | putz, Wand #efefea, Läden #24392f | [Foto](https://commons.wikimedia.org/wiki/File:Lindenhof_Diessenhofen_P1030169.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Hauptstrasse 10 (Diessenhofen) | Wohnhaus Neuhaus ([Q29882706](https://www.wikidata.org/wiki/Q29882706)) | altstadt_laeden, Wand #eae7e1 | [Foto](https://commons.wikimedia.org/wiki/File:Hauptstr._10_in_Diessenhofen_TG.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2021 |
| Hintergasse 47 (Diessenhofen) | Wohnhaus Oberhof ([Q29882707](https://www.wikidata.org/wiki/Q29882707)) | putz, Wand #ebecea, Läden #c4532b | [Foto](https://commons.wikimedia.org/wiki/File:Diessenhofen_Oberhof.JPG) · Zairon · CC BY-SA 3.0 · 2012 |
| Basadingerstrasse 1 (Diessenhofen) | Wohnhaus Rebstock ([Q29882709](https://www.wikidata.org/wiki/Q29882709)) | altstadt_laeden, Wand #e0c3b3, Sockel #a8a49c | [Foto](https://commons.wikimedia.org/wiki/File:Diessenhofen_Basadingerstrasse_1.jpg) · Plutowiki · CC0 · 2020 |
| Hauptstrasse 16 (Diessenhofen) (Diessenhofen) | Wohnhaus Zum Pelikan ([Q29882711](https://www.wikidata.org/wiki/Q29882711)) | bemalt, Wand #e9ddcb | [Foto](https://commons.wikimedia.org/wiki/File:Pelikan_Diessenhofen_P1030178.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Hauptstrasse 1 (Diessenhofen) | Wohnhaus Zum Wilden Mann ([Q29882715](https://www.wikidata.org/wiki/Q29882715)) | riegel_dunkel, Wand #eef0ee, Läden #2f6a52 | [Foto](https://commons.wikimedia.org/wiki/File:%22Zum_Wilden_Mann%22,_Hauptstr._1_in_Diessenhofen.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2017 |
| Bahnhofstrasse 48 (Arbon) | Bahnhof Arbon ([Q15964072](https://www.wikidata.org/wiki/Q15964072)) | putz, Wand #ead3c4, Läden #b86e5a | [Foto](https://commons.wikimedia.org/wiki/File:Arbon_Bahnhof_4022343.JPG) · Bobo11 · CC BY-SA 3.0 · 2014 |
| Bahnhofstrasse 2 (Arbon) | Rothes Haus ([Q29882446](https://www.wikidata.org/wiki/Q29882446)) | putz, Wand #d4a596, Läden #969694 | [Foto](https://commons.wikimedia.org/wiki/File:Arbon_Rothes_Haus_4022302.JPG) · Bobo11 · CC BY-SA 3.0 · 2014 |
| Postgasse 8 (Arbon) | Posthof ([Q29882451](https://www.wikidata.org/wiki/Q29882451)) | stein, Wand #918e87 | [Foto](https://commons.wikimedia.org/wiki/File:ArbonPosthof.jpg) · Global Fish · CC BY-SA 4.0 · 2024 |
| Promenadenstrasse 17 (Arbon) | Promenadenschulhaus ([Q29882452](https://www.wikidata.org/wiki/Q29882452)) | putz, Wand #e4dccb, Läden #376b48 | [Foto](https://commons.wikimedia.org/wiki/File:Promenadenschulhaus_Arbon.JPG) · Lokolia · CC BY-SA 4.0 · 2021 |
| Rebenstrasse 4 (Arbon) | Rebenschulhaus ([Q29882457](https://www.wikidata.org/wiki/Q29882457)) | putz, Wand #e0e0dc | [Foto](https://commons.wikimedia.org/wiki/File:Rebenschulhaus_Arbon.JPG) · Lokolia · CC BY-SA 4.0 · 2021 |
| Promenadenstrasse 13 (Arbon) | Turnhallenschulhaus ([Q29882476](https://www.wikidata.org/wiki/Q29882476)) | putz, Wand #eceae4, Läden #4e8a56 | [Foto](https://commons.wikimedia.org/wiki/File:Turnhallenschulhaus_Arbon.JPG) · Lokolia · CC BY-SA 4.0 · 2021 |
| Badgasse 2 (Arbon) | Wohnhaus ([Q29882483](https://www.wikidata.org/wiki/Q29882483)) | putz, Wand #d0cec9 | [Foto](https://commons.wikimedia.org/wiki/File:ArbonBadgasseTurmhaus.jpg) · Global Fish · CC BY-SA 4.0 · 2024 |
| Hauptstrasse 5 (Arbon) | Wohnhaus Eintracht / Spanische Weinhalle ([Q29882491](https://www.wikidata.org/wiki/Q29882491)) | riegel_dunkel, Wand #ececea, Läden #7a7a7a | [Foto](https://commons.wikimedia.org/wiki/File:ArbonHauptstr5.jpg) · Global Fish · CC BY-SA 4.0 · 2024 |
| Fabrikstrasse 30a (Bischofszell) | Typorama ([Q27479839](https://www.wikidata.org/wiki/Q27479839)) | industrie, Wand #cfcfca | [Foto](https://commons.wikimedia.org/wiki/File:Typorama_Eingang.jpg) · 1-Byte · CC BY 4.0 · 2026 |
| Kirchgasse 5 (Bischofszell) | Dallerhaus ([Q29525766](https://www.wikidata.org/wiki/Q29525766)) | putz, Wand #efefeb | [Foto](https://commons.wikimedia.org/wiki/File:Bischofszell-Dallerhaus.jpg) · Roland Zumbuehl · CC BY-SA 3.0 · 2011 |
| Marktgasse 7 (Bischofszell) | Doppelhaus Rebstock /Rosenstock ([Q29525770](https://www.wikidata.org/wiki/Q29525770)) | bemalt, Wand #f0efeb, Läden #1f5a40 | [Foto](https://commons.wikimedia.org/wiki/File:Bischofszell-Rebstock-Rosenstock.jpg) · Roland Zumbuehl · CC BY-SA 3.0 · 2011 |
| Marktgasse 4 (Bischofszell) | Doppelhaus ([Q29525788](https://www.wikidata.org/wiki/Q29525788)) | altstadt, Wand #f3f3f1, Läden #8f9a8a | [Foto](https://commons.wikimedia.org/wiki/File:Bischofszell_H%C3%A4user_Marktgasse_4_%26_6-2.jpg) · JoachimKohler-HB · CC BY-SA 3.0 · 2015 |
| Bahnhofstrasse 5 (Bischofszell) | Bezirksgebäude ([Q29882587](https://www.wikidata.org/wiki/Q29882587)) | putz, Wand #efedea, Läden #a9a397 | [Foto](https://commons.wikimedia.org/wiki/File:Bischofszell_Bezirksgeb%C3%A4ude_(Bahnhofstr._5).jpg) · JoachimKohler-HB · CC BY-SA 3.0 · 2015 |
| Neugasse 18 (Bischofszell) | Ehemaliges Gasthaus Zur Krone ([Q29882592](https://www.wikidata.org/wiki/Q29882592)) | riegel_dunkel, Wand #f1efea, Läden #6a7a58 | [Foto](https://commons.wikimedia.org/wiki/File:Bischofszell_Ehem._Gasthaus_zur_Krone_(Neugasse_18).jpg) · JoachimKohler-HB · CC BY-SA 3.0 · 2015 |
| Grubplatz 6 (Bischofszell) | Gasthaus Linde ([Q29882594](https://www.wikidata.org/wiki/Q29882594)) | hotel, Wand #efeeec | [Foto](https://commons.wikimedia.org/wiki/File:Gasthaus_(Hotel)_Linde_Bischofszell.jpg) · JoachimKohler-HB · CC BY-SA 3.0 · 2015 |
| Hofplatz 3 (Bischofszell) | Helmsdorfischer Freihof ([Q29882601](https://www.wikidata.org/wiki/Q29882601)) | putz, Wand #eeeeea, Läden #3e6450 | [Foto](https://commons.wikimedia.org/wiki/File:Bischofszell_Helmsdorfischer_Freihof_(Hofplatz_3).jpg) · JoachimKohler-HB · CC BY-SA 3.0 · 2015 |
| Obertor 4 (Bischofszell) | Schulhaus Obertor ([Q29882613](https://www.wikidata.org/wiki/Q29882613)) | gruenderzeit, Wand #f0dcc6 | [Foto](https://commons.wikimedia.org/wiki/File:Obertorschulhaus_in_Bischofszell_TG_(2015).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2015 |
| Kirchgasse 4 (Bischofszell) | Wohnhaus ([Q29882620](https://www.wikidata.org/wiki/Q29882620)) | bemalt, Wand #cfb39b | [Foto](https://commons.wikimedia.org/wiki/File:Bischofszell_Wohnhaus_Kirchgasse_4.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2015 |
| Sandbänkli 5 (Bischofszell) | Wohnhaus ([Q29882627](https://www.wikidata.org/wiki/Q29882627)) | gruenderzeit, Wand #ece5d3, Sockel #98a39a | [Foto](https://commons.wikimedia.org/wiki/File:Sandb%C3%A4nkli_5_Bischofszell.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Marktgasse 36 (Bischofszell) | Wohnhaus Zum Bürgerheim ([Q29882632](https://www.wikidata.org/wiki/Q29882632)) | altstadt, Wand #f0f0ec, Läden #93aeb4 | [Foto](https://commons.wikimedia.org/wiki/File:Bischofszell_Wohnhaus_B%C3%BCrgerhof_(Marktgasse_36).jpg) · JoachimKohler-HB · CC BY-SA 3.0 · 2015 |
| Hofplatz 7 (Bischofszell) | Wohnhaus Zum Goldenen Adler ([Q29882634](https://www.wikidata.org/wiki/Q29882634)) | altstadt, Wand #efefec, Läden #7389a6, Sockel #a7adb2 | [Foto](https://commons.wikimedia.org/wiki/File:Bischofszell_Wohnhaus_Zum_Goldenen_Adler_(Hofplatz_7).jpg) · JoachimKohler-HB · CC BY-SA 3.0 · 2015 |
| Kirchgasse 25 (Bischofszell) | Wohnhaus Zum Grünen Hof, Anwilscher Freihof ([Q29882636](https://www.wikidata.org/wiki/Q29882636)) | altstadt, Wand #a9b07e, Läden #2e4a48 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Zum_gr%C3%BCnen_Hof_(Kirchgasse_25).jpg) · JoachimKohler-HB · CC BY-SA 3.0 · 2015 |
| Kirchgasse 15 (Bischofszell) | Wohnhaus Zum Licht ([Q29882638](https://www.wikidata.org/wiki/Q29882638)) | altstadt, Wand #ececec, Sockel #9a9d9f | [Foto](https://commons.wikimedia.org/wiki/File:Bischofszell_Wohnhaus_zum_Licht_(Kirchgasse_15).jpg) · JoachimKohler-HB · CC BY-SA 3.0 · 2015 |
| Marktgasse 12 (Bischofszell) | Wohnhaus Zur Schreibstube ([Q29882644](https://www.wikidata.org/wiki/Q29882644)) | altstadt_laeden, Wand #f2ede9 | [Foto](https://commons.wikimedia.org/wiki/File:Bischofszell_Wohnhaus_Zur_Schreibstube_(Marktgasse_12).jpg) · JoachimKohler-HB · CC BY-SA 3.0 · 2015 |
| Sonnenstrasse 1 (Bischofszell) | Zum Schlössli ([Q29882650](https://www.wikidata.org/wiki/Q29882650)) | putz, Wand #efefec, Läden #26473d | [Foto](https://commons.wikimedia.org/wiki/File:Kindergarten_zum_Schl%C3%B6ssli_Bischofszell.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Untere Bühlstrasse 12 (Weinfelden) | Bauernhaus Lauershof ([Q29883509](https://www.wikidata.org/wiki/Q29883509)) | putz, Wand #f2f1ec, Läden #cf8592 | [Foto](https://commons.wikimedia.org/wiki/File:Untere_B%C3%BChlstrasse_12_P1020209.jpg) · Lokolia · CC BY-SA 4.0 · 2017 |
| Schützenstrasse 28 (Weinfelden) | Ehemaliges Eisenbahnstellwerk ([Q29883511](https://www.wikidata.org/wiki/Q29883511)) | putz, Wand #d0b89a | [Foto](https://commons.wikimedia.org/wiki/File:Ehemaliges_Eisenbahnstellwerk_Weinfelden.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2017 |
| Rathausstrasse 8 (Weinfelden) | Gasthaus zum Löwen ([Q29883513](https://www.wikidata.org/wiki/Q29883513)) | riegel_dunkel, Wand #efefec, Läden #2e4b3b | [Foto](https://commons.wikimedia.org/wiki/File:Weinfelden_Wirtschaft_zum_L%C3%B6wen.jpg) · JoachimKohler-HB · CC BY-SA 3.0 · 2011 |
| Schwärzeweg 10 (Weinfelden) | Herrensitz Schwärzi ([Q29883516](https://www.wikidata.org/wiki/Q29883516)) | putz, Wand #f2f2ef, Läden #d2cbb8 | [Foto](https://commons.wikimedia.org/wiki/File:Herrensitz_Schw%C3%A4rzi_Schw%C3%A4rzeweg_10_8570_Weinfelden_1020108.jpg) · Lokolia · CC BY-SA 4.0 · 2017 |
| Thomas-Bornhauser-Strasse 12 (Weinfelden) | Stellmacherhaus ([Q29883723](https://www.wikidata.org/wiki/Q29883723)) | modern, Wand #efefed | [Foto](https://commons.wikimedia.org/wiki/File:Stellmacherhaus_Thomas-Bornhauser-Strasse_1210200.jpg) · Lokolia · CC BY-SA 4.0 · 2017 |
| Frauenfelderstrasse 10 (Weinfelden) | Wöschhüsli ([Q29883725](https://www.wikidata.org/wiki/Q29883725)) | putz, Wand #efede6, Läden #2f4d45 | [Foto](https://commons.wikimedia.org/wiki/File:Waschhaus_Frauenfelderstrasse_8b_8570_Weinfelden_1020018.jpg) · Lokolia · CC BY-SA 4.0 · 2017 |
| Frauenfelderstrasse 29 (Weinfelden) | Wirtschaft Zum Eigenhof ([Q29883726](https://www.wikidata.org/wiki/Q29883726)) | riegel_dunkel, Wand #f0efea, Läden #3f8577 | [Foto](https://commons.wikimedia.org/wiki/File:Wirtschaft_Zum_Eigenhof_Frauenfelderstrasse_29_8570_Weinfelden_1020019.jpg) · Lokolia · CC BY-SA 4.0 · 2017 |
| Wilerstrasse 6 (Weinfelden) | Wohnhaus Schwyzerhüsli ([Q29883728](https://www.wikidata.org/wiki/Q29883728)) | holz_hell, Wand #b9a57a, Läden #4d5442 | [Foto](https://commons.wikimedia.org/wiki/File:Wilerstrasse_6_8570_Weinfelden_1020013.jpg) · Lokolia · CC BY-SA 4.0 · 2017 |
| Frauenfelderstrasse 35 (Weinfelden) | Wohnhaus Alte Farb ([Q29883729](https://www.wikidata.org/wiki/Q29883729)) | riegel, Wand #eeeeec, Läden #d2b98f | [Foto](https://commons.wikimedia.org/wiki/File:%C2%B0Alte_Farb%22_Weinfelden.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2018 |
| Frauenfelderstrasse 37 (Weinfelden) | Wohnhaus Gubler ([Q29883732](https://www.wikidata.org/wiki/Q29883732)) | riegel_dunkel, Wand #efefec, Läden #2b3d36, Sockel #b0a796 | [Foto](https://commons.wikimedia.org/wiki/File:%22Haus_Muntprat_-_Haus_Gubler%22,_Weinfelden.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2018 |
| Frauenfelderstrasse 8 (Weinfelden) | Wohnhaus Haffterhaus ([Q29883734](https://www.wikidata.org/wiki/Q29883734)) | putz, Wand #eeeeec, Läden #2a4a40 | [Foto](https://commons.wikimedia.org/wiki/File:Weinfelden_Haffterhaus_Frauenfelderstr_8_R%C3%BCckseite_org.jpg) · JoachimKohler-HB · CC BY-SA 3.0 · 2011 |
| Frauenfelderstrasse 6 (Weinfelden) | Wohnhaus Hirschen ([Q29883736](https://www.wikidata.org/wiki/Q29883736)) | altstadt_laeden, Wand #ddcfcd, Läden #36506e | [Foto](https://commons.wikimedia.org/wiki/File:Frauenfelderstrasse_6_8570_Weinfelden_1020096.jpg) · Lokolia · CC BY-SA 4.0 · 2017 |
| Frauenfelderstrasse 16 (Weinfelden) | Wohnhaus Zum Komitee ([Q29883739](https://www.wikidata.org/wiki/Q29883739)) | putz, Wand #f3f4f1, Läden #7a9a90 | [Foto](https://commons.wikimedia.org/wiki/File:WeinfeldenVerwaltngsgericht.JPG) · Pingelig · CC BY-SA 3.0 · 2013 |
| Frauenfelderstrasse 41 (Weinfelden) | Wohnhaus Zur Farb mit angebautem Riegelbau ([Q29883743](https://www.wikidata.org/wiki/Q29883743)) | riegel, Wand #eeeeee, Läden #d4ba86 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_%22Zur_Farb%22_in_Weinfelden.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2011 |
| Thomas-Bornhauser-Strasse 10 (Weinfelden) | Thurgauerhof ([Q97464847](https://www.wikidata.org/wiki/Q97464847)) | modern, Wand #cbcbc6 | [Foto](https://commons.wikimedia.org/wiki/File:WeinfldnThurgauerhof.JPG) · Pingelig · CC BY-SA 3.0 · 2013 |
| Bahnhofstrasse 1 (Weinfelden) | Nebengebäude Weinfelden ([Q127421306](https://www.wikidata.org/wiki/Q127421306)) | modern, Wand #c47c55 | [Foto](https://commons.wikimedia.org/wiki/File:WF054_Weinfelden_MaxVogt_20240713_164344.jpg) · Moritz Twente · CC BY-SA 4.0 · 2024 |
| Promenadenstrasse 92 (Rorschach) | Villa Wichenstain ([Q29786777](https://www.wikidata.org/wiki/Q29786777)) | backstein, Wand #c88c55 | [Foto](https://commons.wikimedia.org/wiki/File:Rorschach_Promenadenstrasse_92.jpg) · Hadi · CC BY-SA 4.0 · 2023 |
| Hauptstrasse 39 (Rorschach) | Kettenhaus (von Bayer) ([Q118780366](https://www.wikidata.org/wiki/Q118780366)) | altstadt_laeden, Wand #d8cba8 | [Foto](https://commons.wikimedia.org/wiki/File:Rorschach_Hauptstrasse_39.jpg) · Hadi · CC BY-SA 4.0 · 2023 |
| Hauptstrasse 49 (Rorschach) | Engelapotheke ([Q118783886](https://www.wikidata.org/wiki/Q118783886)) | altstadt, Wand #b5463a | [Foto](https://commons.wikimedia.org/wiki/File:Rorschach_Hauptstrasse_49.jpg) · Hadi · CC BY-SA 4.0 · 2023 |
| Hauptstrasse 45 (Rorschach) | Restaurant Mariaberg ([Q118788368](https://www.wikidata.org/wiki/Q118788368)) | gruenderzeit, Wand #e4d7ae, Sockel #a9a598 | [Foto](https://commons.wikimedia.org/wiki/File:Rorschach_Hauptstrasse_45.jpg) · Hadi · CC BY-SA 4.0 · 2023 |
| Hauptgasse 12 (Lichtensteig) | Rathaus ([Q29786507](https://www.wikidata.org/wiki/Q29786507)) | laube, Wand #f0f0ec, Läden #82937e | [Foto](https://commons.wikimedia.org/wiki/File:Rathaus_Hauptgasse_Lichtensteig.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2018 |
| Stadtbrücke 3 (Lichtensteig) | Spinnerei Stadtbrücke ([Q29786508](https://www.wikidata.org/wiki/Q29786508)) | industrie, Wand #f0eeea | [Foto](https://commons.wikimedia.org/wiki/File:Spinnerei_Lichtensteig.jpg) · 1-Byte · CC BY-SA 4.0 · 2018 |
| Bärengässli 7 (Wohlen) | Ehemaliges Fabrikgebäude der Firma Isler ([Q29581615](https://www.wikidata.org/wiki/Q29581615)) | putz, Wand #ebebe8 | [Foto](https://commons.wikimedia.org/wiki/File:Wohlen_Fabrik_Isler.jpg) · Voyager · CC BY-SA 3.0 · 2013 |
| Bifangstrasse 21 (Wohlen) | Mehrfamilienhaus ([Q29581620](https://www.wikidata.org/wiki/Q29581620)) | putz_glatt, Wand #e9e0c6 | [Foto](https://commons.wikimedia.org/wiki/File:Mehrfamilienhaus_Bifangstrasse_21,_Wohlen_AG_20230909-jag9889.jpg) · Jag9889 · CC BY-SA 4.0 · 2023 |
| Antonigasse 24 (Bremgarten) | Weissenbach-Haus ([Q19362305](https://www.wikidata.org/wiki/Q19362305)) | altstadt, Wand #eeeeea | [Foto](https://commons.wikimedia.org/wiki/File:Weissenbach-Haus,_Bremgarten_AG.jpg) · Cmdr Zod · CC BY-SA 3.0 · 2012 |
| Pfarrgasse 1 (Bremgarten) | Alte Pfrund (Schwarzes Schloss) ([Q29575773](https://www.wikidata.org/wiki/Q29575773)) | altstadt, Wand #ecebe6, Läden #b3403a | [Foto](https://commons.wikimedia.org/wiki/File:Bremgarten_Schenkgasse_7.jpg) · Paebi · CC BY-SA 4.0 · 2017 |
| Schulgasse 2 (Bremgarten) | Ehemalige Ehrenkaplanei ([Q29575778](https://www.wikidata.org/wiki/Q29575778)) | riegel_dunkel, Wand #eef0ee, Läden #bfa462 | [Foto](https://commons.wikimedia.org/wiki/File:Bremgarten_Ehrenkaplanei.jpg) · Paebi · CC BY-SA 4.0 · 2017 |
| Schodolergasse 6 (Bremgarten) | Ehemalige Kaplaneigebäude St. Anna ([Q29575779](https://www.wikidata.org/wiki/Q29575779)) | riegel_dunkel, Wand #f0eee8, Läden #7f9c8a | [Foto](https://commons.wikimedia.org/wiki/File:Bremgarten_Schodolergasse_6.jpg) · Paebi · CC BY-SA 4.0 · 2017 |
| Sternengasse 12 (Bremgarten) | Gasthaus "zum Sternen" ([Q29575786](https://www.wikidata.org/wiki/Q29575786)) | altstadt, Wand #efcaa5 | [Foto](https://commons.wikimedia.org/wiki/File:Bremgarten_Sternen.jpg) · Paebi · CC BY-SA 4.0 · 2017 |
| Reussgasse 1 (Bremgarten) | Haus (1641) ([Q29575791](https://www.wikidata.org/wiki/Q29575791)) | altstadt, Wand #e6c787, Läden #b0b4b0 | [Foto](https://commons.wikimedia.org/wiki/File:Bremgarten_Reussgasse_1.jpg) · Paebi · CC BY-SA 4.0 · 2017 |
| Reussgasse 17 (Bremgarten) | Haus Reussgasse 17 sowie die in Nr. 15 übergreifenden Räume ([Q29575794](https://www.wikidata.org/wiki/Q29575794)) | altstadt, Wand #ececea, Läden #4a7ba0 | [Foto](https://commons.wikimedia.org/wiki/File:Bremgarten_Reussgasse_17.jpg) · Paebi · CC BY-SA 4.0 · 2017 |
| Schodolergasse 16 (Bremgarten) | Katechetenhaus ([Q29575797](https://www.wikidata.org/wiki/Q29575797)) | riegel_dunkel, Wand #f0eeea, Läden #41667c | [Foto](https://commons.wikimedia.org/wiki/File:Bremgarten_Schodolergasse_16.jpg) · Paebi · CC BY-SA 4.0 · 2017 |
| Spiegelgasse 9 (Bremgarten) (Bremgarten) | Kornhaus ([Q29575798](https://www.wikidata.org/wiki/Q29575798)) | putz, Wand #ecece8 | [Foto](https://commons.wikimedia.org/wiki/File:Bremgarten_Kornhaus.jpg) · Paebi · CC BY-SA 4.0 · 2017 |
| Pfarrgasse 2 (Bremgarten) | Pfarrhelferhaus ([Q29575801](https://www.wikidata.org/wiki/Q29575801)) | putz, Wand #f0f0ec, Läden #7d8c6c | [Foto](https://commons.wikimedia.org/wiki/File:Bremgarten_Pfarrhelferhaus.jpg) · Paebi · CC BY-SA 4.0 · 2017 |
| Pfarrgasse 4 (Bremgarten) | Römisch-katholisches Pfarrhaus ([Q29575804](https://www.wikidata.org/wiki/Q29575804)) | putz, Wand #eef0ee, Läden #3f6a46 | [Foto](https://commons.wikimedia.org/wiki/File:Bremgarten_Pfarrhaus.jpg) · Paebi · CC BY-SA 4.0 · 2017 |
| Schodolergasse 8 (Bremgarten) | Sigristenhaus ([Q29575806](https://www.wikidata.org/wiki/Q29575806)) | riegel_dunkel, Wand #f0efea, Läden #3e6b62 | [Foto](https://commons.wikimedia.org/wiki/File:Bremgarten_Sigristenhaus.jpg) · Paebi · CC BY-SA 4.0 · 2017 |
| Am Bogen 10 (Bremgarten) | Zum Strauss ehemalige Landschreiberei ([Q29575813](https://www.wikidata.org/wiki/Q29575813)) | altstadt_laeden, Wand #d8dbbf, Läden #34604a | [Foto](https://commons.wikimedia.org/wiki/File:Bremgarten_Strauss.jpg) · Paebi · CC BY-SA 4.0 · 2017 |
| Marktgasse 1 (Bremgarten) | Haus "zur Sonne" ([Q29575814](https://www.wikidata.org/wiki/Q29575814)) | hotel, Wand #cfa7a0, Läden #c8ccce | [Foto](https://commons.wikimedia.org/wiki/File:Bremgarten_Sonne.jpg) · Paebi · CC BY-SA 4.0 · 2017 |
| Gerichtsgasse 86 (Laufenburg) | Gerichtsgebäude ([Q19362339](https://www.wikidata.org/wiki/Q19362339)) | putz, Wand #f2f0eb, Läden #8a2b2e | [Foto](https://commons.wikimedia.org/wiki/File:Gerichtsgeb%C3%A4ude_Laufenburg2.JPG) · FIXKL · CC BY-SA 3.0 · 2012 |
| Zeughausgässli 101 (Laufenburg) | Altes Zeughaus ([Q29576381](https://www.wikidata.org/wiki/Q29576381)) | putz, Wand #ebe8df | [Foto](https://commons.wikimedia.org/wiki/File:Laufenburg_AG_Altes_Zeughaus_Zeughausg%C3%A4ssli.jpg) · PantaRhei · CC BY-SA 4.0 · 2017 |
| Fischergasse 152 (Laufenburg) | Gasthaus "Zum Meerfräulein" ([Q29576403](https://www.wikidata.org/wiki/Q29576403)) | altstadt, Wand #e6e1d8, Läden #9b3a2e | [Foto](https://commons.wikimedia.org/wiki/File:Laufenburg_Gasthaus_zum_Meerfr%C3%A4ulein.jpg) · User:Mattes · CC BY-SA 2.0 · 2012 |
| Herrengasse 108 (Laufenburg) | Kaplanei (Herman Suter-Haus) ([Q29576410](https://www.wikidata.org/wiki/Q29576410)) | altstadt, Wand #dcdcd8, Läden #2f7a8c | [Foto](https://commons.wikimedia.org/wiki/File:Laufenburg_AG_Hermann_Suter_Haus_Herrengasse.jpg) · PantaRhei · CC BY-SA 4.0 · 2017 |
| Obere Wasengasse 91 (Laufenburg) | Wohnhaus Obere Wasengasse 91 ([Q29576431](https://www.wikidata.org/wiki/Q29576431)) | altstadt, Wand #d2d6b4, Läden #6e6a66 | [Foto](https://commons.wikimedia.org/wiki/File:Laufenburg_AG_Obere_Wasengasse_91.jpg) · PantaRhei · CC BY-SA 4.0 · 2017 |
| Laufenplatz 145 (Laufenburg) | Rathaus ([Q29576433](https://www.wikidata.org/wiki/Q29576433)) | altstadt, Wand #c75a42 | [Foto](https://commons.wikimedia.org/wiki/File:CHE_%E2%80%94_Laufenburg_AG_%E2%80%94_Rathaus_-_2012_Mattes.jpg) · User:Mattes · CC BY-SA 2.0 · 2012 |
| Theodor-Brunner-Weg 4 (Küsnacht) | Zehntentrotte ([Q184675](https://www.wikidata.org/wiki/Q184675)) | scheune, Wand #e6e4de, Sockel #cbbaa2 | [Foto](https://commons.wikimedia.org/wiki/File:Zehntentrotte,_Theodor-Brunner-Weg_4_in_K%C3%BCsnacht_2011-08-26_15-09-48_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2010 |
| Seestrasse 228 (Küsnacht) | Wohnhaus von C. G. Jung ([Q29574118](https://www.wikidata.org/wiki/Q29574118)) | putz, Wand #ddb873, Läden #253a2c | [Foto](https://commons.wikimedia.org/wiki/File:K%C3%BCsnacht_-_Wohnhaus_von_C._G._Jung,_Seestrasse_228_2011-08-26_15-00-52_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2010 |
| Hornweg 28 (Küsnacht) | Landsitz Seehof mit Dépendance und Badehaus ([Q29932848](https://www.wikidata.org/wiki/Q29932848)) | putz, Wand #f0f0ec, Läden #26322a | [Foto](https://commons.wikimedia.org/wiki/File:Jung-Institut.JPG) · User:Parpan05 · CC BY 3.0 · 2011 |
| Bahnhofstrasse 1 (Küsnacht) | Aufnahmegebäude Küsnacht ZH ([Q127164350](https://www.wikidata.org/wiki/Q127164350)) | modern, Wand #8c9094 | [Foto](https://commons.wikimedia.org/wiki/File:KUES028_Kuesnacht_MaxVogt_20240705_165116.jpg) · Moritz Twente · CC BY-SA 4.0 · 2024 |
| Lindenstrasse 17 (Grenchen) | Schulhaus I ([Q29880812](https://www.wikidata.org/wiki/Q29880812)) | putz, Wand #e8d8a8 | [Foto](https://commons.wikimedia.org/wiki/File:2016-02-06-Grenchen_(Foto_Dietrich_Michael_Weidmann)_(53).JPG) · Dietrich Michael Weidmann · CC BY-SA 3.0 · 2016 |
| Place de l'Hôtel-de-Ville 1 (Moudon) | Rathaus ([Q3146002](https://www.wikidata.org/wiki/Q3146002)) | laube, Wand #cdc2ae | [Foto](https://commons.wikimedia.org/wiki/File:H%C3%B4tel_de_Ville_Moudon_Aug_2011.jpg) · WWHenderson20 · CC BY-SA 3.0 · 2011 |
| Grand-Rue 8 (Moudon) | Maison Tacheron ([Q3279012](https://www.wikidata.org/wiki/Q3279012)) | romand, Wand #f6f2ee, Sockel #a9aaa5 | [Foto](https://commons.wikimedia.org/wiki/File:Tacheron_House_Moudon_Aug_2011.jpg) · WWHenderson20 · CC BY-SA 3.0 · 2011 |
| Rue du Château 34 (Moudon) | Maison d'Arnay ([Q3279175](https://www.wikidata.org/wiki/Q3279175)) | romand, Wand #e6d6bc, Läden #7a6450 | [Foto](https://commons.wikimedia.org/wiki/File:Moudon_-_Maison_bernoise.jpg) · Ludovic Péron · CC BY-SA 3.0 · 2011 |
| Rue du Château 21 (Moudon) | Ehemaliger Kornspeicher ([Q3280270](https://www.wikidata.org/wiki/Q3280270)) | stein, Wand #a49888 | [Foto](https://commons.wikimedia.org/wiki/File:Old_Granary_M%C3%A9zi%C3%A8res_Moudon_Aug_2011.jpg) · WWHenderson20 · CC BY-SA 3.0 · 2011 |
| Rue du Château 50 (Moudon) | Herrenhaus Rochefort ([Q3280271](https://www.wikidata.org/wiki/Q3280271)) | romand, Wand #ecdcc8, Läden #b5322c | [Foto](https://commons.wikimedia.org/wiki/File:De_Rochefort_House_Moudon_Aug_2011.jpg) · WWHenderson20 · CC BY-SA 3.0 · 2011 |
| Place de la Gare 2 (Moudon) | Bahnhof Moudon ([Q15964186](https://www.wikidata.org/wiki/Q15964186)) | putz, Wand #dbaba0, Läden #4c8c6c | [Foto](https://commons.wikimedia.org/wiki/File:Moudon_railway_station.JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Rue Mauborget 6 (Moudon) | Ehemaliges Bürgerspital ([Q29891235](https://www.wikidata.org/wiki/Q29891235)) | sandstein, Wand #a8ac9c, Läden #7e2c34 | [Foto](https://commons.wikimedia.org/wiki/File:Ancien_H%C3%B4pital_de_Malte,_Moudon.JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Place de l'Hôtel-de-Ville 3 (Moudon) | Ehemaliges Rathaus, später Postamt ([Q29891243](https://www.wikidata.org/wiki/Q29891243)) | romand, Wand #e3b47f, Sockel #9c9479 | [Foto](https://commons.wikimedia.org/wiki/File:Ehemaliges_Rathaus,_sp%C3%A4ter_Postamt,_Moudon_VD_20221003-jag9889.jpg) · Jag9889 · CC BY-SA 4.0 · 2022 |
| Place Saint-Etienne 5 (Moudon) | Ehemaliger Getreidespeicher und Waffenlager ([Q29891262](https://www.wikidata.org/wiki/Q29891262)) | romand, Wand #e4dece | [Foto](https://commons.wikimedia.org/wiki/File:Ancien_grenier_bernois,_Moudon.JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Grand-Rue 7 (Moudon) | Haus ([Q29891273](https://www.wikidata.org/wiki/Q29891273)) | sandstein, Wand #ada595 | [Foto](https://commons.wikimedia.org/wiki/File:Grand-Rue_7,_Moudon.JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Rue Grenade 14 (Moudon) | Haus ([Q29891278](https://www.wikidata.org/wiki/Q29891278)) | sandstein, Wand #aaa79c | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Grenade_14,_Moudon.JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Rue du Château 48 (Moudon) | Maison de Denezy ([Q29891280](https://www.wikidata.org/wiki/Q29891280)) | romand, Wand #c9c3b2, Läden #b02c28 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_de_Denezy,_Moudon.JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Rue de la Gare 1 (Le Locle) | Bahnhof Le Locle ([Q935212](https://www.wikidata.org/wiki/Q935212)) | romand, Wand #ecebe6, Läden #b4bec6 | [Foto](https://commons.wikimedia.org/wiki/File:Le_Locle_Gare.JPG) · Paebi · CC BY-SA 3.0 · 2014 |
| Rue Marie-Anne-Calame 5 (Le Locle) | Ehemalige Hauptpost ([Q29523050](https://www.wikidata.org/wiki/Q29523050)) | romand, Wand #ebeae5 | [Foto](https://commons.wikimedia.org/wiki/File:H%C3%B4tel_des_Postes_Le_Locle_Aug_2013.jpg) · WWHenderson20 · CC BY-SA 3.0 · 2013 |
| Rue du Crêt-Vaillant 28 (Le Locle) | Wohngebäude ([Q29523070](https://www.wikidata.org/wiki/Q29523070)) | kalkstein, Wand #d4c9b6 | [Foto](https://commons.wikimedia.org/wiki/File:Cr%C3%AAt-Vaillant_28_Le_Locle_Aug_2013.jpg) · WWHenderson20 · CC BY-SA 3.0 · 2013 |
| Rue de Plantzette 51 (Sierre) | Klinik Sainte-Claire ([Q29927441](https://www.wikidata.org/wiki/Q29927441)) | modern, Wand #ede6d8 | [Foto](https://commons.wikimedia.org/wiki/File:Clinique_Sainte_Claire.jpg) · Arnaud Zufferey · CC BY-SA 3.0 · 2013 |
| Route du Simplon 35 (Sierre) | Haus de Chastonay – Glarey ([Q29927458](https://www.wikidata.org/wiki/Q29927458)) | romand, Wand #efefec, Läden #d8955a | [Foto](https://commons.wikimedia.org/wiki/File:Maison_De_Chastonay.jpg) · Arnaud Zufferey · CC BY-SA 3.0 · 2013 |
| Rue du Bourg 30 (Sierre) | Haus Pancrace de Courten ([Q29927460](https://www.wikidata.org/wiki/Q29927460)) | romand, Wand #efeee9, Läden #6e7d86 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_de_Courten.jpg) · Arnaud Zufferey · CC BY-SA 3.0 · 2013 |
| Avenue des Terreaux 25 (Saint-Maurice) | La Gloriette ([Q29927151](https://www.wikidata.org/wiki/Q29927151)) | putz, Wand #ef9a68, Läden #e6dccf | [Foto](https://commons.wikimedia.org/wiki/File:La_Gloriette_Saint_Maurice.JPG) · Vaquins · CC BY-SA 3.0 · 2014 |
| Rue Saint-Sigismond 8 (Saint-Maurice) | Altes Gebäude Kollegium Saint-Maurice ([Q114302829](https://www.wikidata.org/wiki/Q114302829)) | putz, Wand #d6d2c6 | [Foto](https://commons.wikimedia.org/wiki/File:Col%C3%A8ge-st-maurice-4a.jpg) · Albins · CC BY-SA 3.0 · 2013 |
| Avenue du Simplon 6 (Saint-Maurice) | médiathèque Valais St-Maurice ([Q124707909](https://www.wikidata.org/wiki/Q124707909)) | gruenderzeit, Wand #d2c7b3, Läden #e4e3de, Sockel #a8aaa6 | [Foto](https://commons.wikimedia.org/wiki/File:B%C3%A2timent_de_la_m%C3%A9diath%C3%A8que_Valais_St-Maurice_face_sud-est.jpg) · George Eddy du 93 · CC BY-SA 4.0 · 2024 |
| Grand-Rue 9 (Saint-Maurice) | Alte Post ([Q131387477](https://www.wikidata.org/wiki/Q131387477)) | gruenderzeit, Wand #f3f1ea, Sockel #8e8a82 | [Foto](https://commons.wikimedia.org/wiki/File:Ancienne_poste_Grand-Rue_9,_Saint-Maurice_VS_01.jpg) · Martin Thurnherr · CC BY-SA 4.0 · 2024 |
| Avenue du Simplon 4 (Saint-Maurice) | Druckerei Saint-Augustin ([Q131387565](https://www.wikidata.org/wiki/Q131387565)) | gruenderzeit, Wand #d2bfb0 | [Foto](https://commons.wikimedia.org/wiki/File:Imprimerie_Saint-Augustin_Av._du_Simplon_4_VS_01.jpg) · Martin Thurnherr · CC BY-SA 4.0 · 2024 |
| Piazzetta San Pietro 4 (Ascona) | Casa Serodine ([Q1046436](https://www.wikidata.org/wiki/Q1046436)) | mediterran, Wand #bcb6ae | [Foto](https://commons.wikimedia.org/wiki/File:Ascona_-_Casa_Serodine_20160628.jpg) · Pymouss · CC BY-SA 4.0 · 2016 |
| Via Borgo 34 (Ascona) | Museum der modernen Kunst der Gemeinde Ascona ([Q18019535](https://www.wikidata.org/wiki/Q18019535)) | mediterran, Wand #e9e8e4 | [Foto](https://commons.wikimedia.org/wiki/File:Ascona_musee_communal_2011-07-10_14_27_53_PICT3229.JPG) · Romano1246 · CC BY-SA 3.0 · 2011 |
| Strada Collina 80 (Ascona) | Casa Anatta ([Q43269234](https://www.wikidata.org/wiki/Q43269234)) | holz_dunkel, Wand #6f4d42, Läden #63a575, Sockel #e8e7e3 | [Foto](https://commons.wikimedia.org/wiki/File:Ascona_Monte_Verit%C3%A0_Casa_Anatta_1K4A3756_(cropped).jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Via Losone 3 (Ascona) | Teatro San Materno ([Q56876695](https://www.wikidata.org/wiki/Q56876695)) | modern, Wand #e6dacf | [Foto](https://commons.wikimedia.org/wiki/File:Ascona_San_Materno_2011-07-10_17_08_31_PICT3276.JPG) · Romano1246 · CC BY-SA 3.0 · 2011 |
| Piazza Giuseppe Motta 37 (Ascona) | Leihbibliothek von Aschgunen ([Q56877416](https://www.wikidata.org/wiki/Q56877416)) | mediterran, Wand #e8e8e6, Läden #e4e2dc | [Foto](https://commons.wikimedia.org/wiki/File:Ascona_-_Biblioteca_popolare_20160628.jpg) · Pymouss · CC BY-SA 4.0 · 2016 |
| Piazzetta San Pietro 1 (Ascona) | mairie d'Ascona ([Q69789662](https://www.wikidata.org/wiki/Q69789662)) | mediterran, Wand #b04a3c, Sockel #75767a | [Foto](https://commons.wikimedia.org/wiki/File:Ascona_-_Municipio_20160628-02.jpg) · Pymouss · CC BY-SA 4.0 · 2016 |
| Rue du Port 14 (La Neuveville) | Bernerhaus ([Q19362635](https://www.wikidata.org/wiki/Q19362635)) | romand, Wand #d8d2bc | [Foto](https://commons.wikimedia.org/wiki/File:La_Neuveville_Bernerhaus3.jpg) · Ginkgo · CC BY 3.0 · 2011 |
| Rue du Marché 27 (La Neuveville) | Drachenhaus ([Q19362636](https://www.wikidata.org/wiki/Q19362636)) | romand, Wand #eeede8, Läden #8d9aa3, Sockel #c8a782 | [Foto](https://commons.wikimedia.org/wiki/File:Maison-Des-Dragons-La-Neuveville.jpg) · L.d.man · CC BY-SA 3.0 · 2011 |
| Rue de la Tour 12 (La Neuveville) | Ehemaliger fürstbischöflicher Kornspeicher ([Q29672879](https://www.wikidata.org/wiki/Q29672879)) | romand, Wand #e4e1dc, Sockel #c9ad80 | [Foto](https://commons.wikimedia.org/wiki/File:2026_Architecture-Industrielle_Fabrique-Grenier-ErismannSchinz_Neuveville_IMG_20260509_160133.jpg) · Gilliane · CC BY-SA 4.0 · 2026 |
| Solothurnstrasse 20 (Büren an der Aare) | Stotzerhaus mit Oekonomiegebäuden ([Q29651886](https://www.wikidata.org/wiki/Q29651886)) | putz, Wand #efefea, Läden #46857a, Sockel #bdbdb6 | [Foto](https://commons.wikimedia.org/wiki/File:Stotzerhaus_ehem._Kohlerhaus_B%C3%BCren_an_der_Aare.jpg) · Andreas Paul Dietrich · CC BY-SA 4.0 · 2014 |
| Spittelgasse 36 (Büren an der Aare) | Alter Spittel ([Q29651875](https://www.wikidata.org/wiki/Q29651875)) | altstadt, Wand #d2cfca | [Foto](https://commons.wikimedia.org/wiki/File:Spittel_B%C3%BCren_an_der_Aare.jpg) · Andreas Paul Dietrich · CC BY-SA 4.0 · 2014 |
| Hauptgasse 10 (Büren an der Aare) | Rathaus ([Q29651882](https://www.wikidata.org/wiki/Q29651882)) | altstadt, Wand #ecebe8 | [Foto](https://commons.wikimedia.org/wiki/File:Rathaus_B%C3%BCren_an_der_Aare.jpg) · Andreas Paul Dietrich · CC BY-SA 4.0 · 2014 |
| Aarbergstrasse 18 (Büren an der Aare) | Schulhaus (1896/97) ([Q112671446](https://www.wikidata.org/wiki/Q112671446)) | gruenderzeit, Wand #e2c59b, Sockel #dcd8d0 | [Foto](https://commons.wikimedia.org/wiki/File:B%C3%BCren_an_der_Aare_-_Schulhaus_1896_und_1997.jpg) · Alfred Weyeneth · CC BY-SA 4.0 · 2019 |
| Hauptgasse 45 (Büren an der Aare) | Restaurant Ochsen (um 1890) ([Q112671477](https://www.wikidata.org/wiki/Q112671477)) | altstadt_laeden, Wand #e4b8a7, Sockel #cdc4b8 | [Foto](https://commons.wikimedia.org/wiki/File:B%C3%BCren_an_der_Aare_v7.jpg) · Rudolphous · CC BY-SA 4.0 · 2014 |
| Hauptgasse 32 (Büren an der Aare) | Wohn- und Geschäftsgebäude (1752) ([Q142245712](https://www.wikidata.org/wiki/Q142245712)) | altstadt_laeden, Wand #dacabb, Läden #9a3229 | [Foto](https://commons.wikimedia.org/wiki/File:Wohn-_und_Gesch%C3%A4ftshaus_Hauptgasse_32_B%C3%BCren.jpg) · Urs Schönholzer · CC BY 4.0 · 2026 |
| Aareweg 1 (Büren an der Aare) | Restaurant Baselstab (1902) ([Q142245735](https://www.wikidata.org/wiki/Q142245735)) | hotel, Wand #ecebe6, Läden #7c2234 | [Foto](https://commons.wikimedia.org/wiki/File:Restaurant_Baselstab_Aareweg_2_B%C3%BCren.jpg) · Urs Schönholzer · CC BY 4.0 · 2026 |
| Hauptgasse 16 (Büren an der Aare) | Hotel Krone (Ende 18. Jh.) ([Q142245750](https://www.wikidata.org/wiki/Q142245750)) | hotel, Wand #bdb1a2, Läden #a8704f, Sockel #e6e6e4 | [Foto](https://commons.wikimedia.org/wiki/File:Hotel_Krone_Hauptgasse_16_B%C3%BCren.jpg) · Urs Schönholzer · CC BY 4.0 · 2026 |
| Aarbergstrasse 10 (Büren an der Aare) | Wohnhaus (1897) ([Q142245761](https://www.wikidata.org/wiki/Q142245761)) | gruenderzeit, Wand #d9a68a | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Aarbergstrasse_10_B%C3%BCren.jpg) · Urs Schönholzer · CC BY 4.0 · 2026 |
| Aarbergstrasse 26 (Büren an der Aare) | Kocher-Büetiger-Haus (1806) ([Q142245765](https://www.wikidata.org/wiki/Q142245765)) | holz_hell, Wand #b8a08a, Sockel #e9e9e5 | [Foto](https://commons.wikimedia.org/wiki/File:Bauernhaus_Aarbergstr_26_B%C3%BCren.jpg) · Urs Schönholzer · CC BY 4.0 · 2026 |
| Reibenweg 2 (Büren an der Aare) | Bauernhaus (1773) ([Q142245768](https://www.wikidata.org/wiki/Q142245768)) | putz, Wand #eeeeec, Läden #a51e24 | [Foto](https://commons.wikimedia.org/wiki/File:Bauernhaus_Reibenw_2_B%C3%BCren.jpg) · Urs Schönholzer · CC BY 4.0 · 2026 |
| Hauptgasse 2 (Büren an der Aare) | Gasthof zur Alten Post (um 1820) ([Q142270761](https://www.wikidata.org/wiki/Q142270761)) | hotel, Wand #ccb1a2, Läden #959a80 | [Foto](https://commons.wikimedia.org/wiki/File:Gasthof_zur_alten_Post_Hauptgasse_2_B%C3%BCren.jpg) · Urs Schönholzer · CC BY 4.0 · 2026 |
| Hauptgasse 31 (Büren an der Aare) | Wohn- und Geschäftshaus (17. Jh.) ([Q142270767](https://www.wikidata.org/wiki/Q142270767)) | laube, Wand #dfb474, Läden #5f8f8b, Sockel #d6d4cc | [Foto](https://commons.wikimedia.org/wiki/File:Wohn-_und_Gesch%C3%A4ftshaus_Hauptgasse_31_B%C3%BCren.jpg) · Urs Schönholzer · CC BY 4.0 · 2026 |
| Hauptgasse 14 (Büren an der Aare) | Hotel Bären (1847) ([Q142270769](https://www.wikidata.org/wiki/Q142270769)) | hotel, Wand #e0cfa0, Läden #85736a, Sockel #d6d5d0 | [Foto](https://commons.wikimedia.org/wiki/File:Hotel_B%C3%A4ren_Hauptgasse_14_B%C3%BCren.jpg) · Urs Schönholzer · CC BY 4.0 · 2026 |
| Aarbergstrasse 1 (Büren an der Aare) | Wohnstock Lindenhof (1. Viertel 19. Jh.) ([Q142270780](https://www.wikidata.org/wiki/Q142270780)) | putz, Wand #e2ded5, Läden #436058 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnstock_Aarbergstr_1_B%C3%BCren.jpg) · Urs Schönholzer · CC BY 4.0 · 2026 |
| Aarbergstrasse 15 (Büren an der Aare) | Bauernhaus (1. Hälfte 19. Jh.) ([Q142270781](https://www.wikidata.org/wiki/Q142270781)) | putz, Wand #ecebe6, Läden #2a3a35 | [Foto](https://commons.wikimedia.org/wiki/File:Bauernhaus_Aarbergstr_15_B%C3%BCren.jpg) · Urs Schönholzer · CC BY 4.0 · 2026 |
| Aarbergstrasse 23 (Büren an der Aare) | Ehemaliges Bauernhaus (2. Hälfte 18. Jh.) ([Q142270792](https://www.wikidata.org/wiki/Q142270792)) | riegel_dunkel, Wand #ecebe7 | [Foto](https://commons.wikimedia.org/wiki/File:Ehemaliges_Bauernhaus_Aarbergstr_23_B%C3%BCren.jpg) · Urs Schönholzer · CC BY 4.0 · 2026 |
| Hauptgasse 35 (Büren an der Aare) | Zollhaus (1829) ([Q142270798](https://www.wikidata.org/wiki/Q142270798)) | altstadt, Wand #c8ad94, Läden #b02a1e, Sockel #dddbd5 | [Foto](https://commons.wikimedia.org/wiki/File:Zollhaus_S%C3%BCdfassade_Hauptgasse_35_B%C3%BCren.jpg) · Urs Schönholzer · CC BY 4.0 · 2026 |
| Bahnhofstrasse 28 (Büren an der Aare) | Wohngebäude (1889/90) ([Q142270809](https://www.wikidata.org/wiki/Q142270809)) | gruenderzeit, Wand #d8b282, Läden #3c4a30 | [Foto](https://commons.wikimedia.org/wiki/File:Wohngeb%C3%A4ude_Bahnhofstrasse_28_B%C3%BCren.jpg) · Urs Schönholzer · CC BY 4.0 · 2026 |
| Bahnhofstrasse 22 (Büren an der Aare) | Ehemalige Uhrenfabrik (1919/20) ([Q142270811](https://www.wikidata.org/wiki/Q142270811)) | backstein, Wand #c07b5e, Sockel #a49f97 | [Foto](https://commons.wikimedia.org/wiki/File:Fabrikgeb%C3%A4ude_Bahnhofstrasse_22_B%C3%BCren.jpg) · Urs Schönholzer · CC BY 4.0 · 2026 |
| Mühlestrasse 28a (Laupen) | Turnhalle zum Primarschulhaus (1934) ([Q130688376](https://www.wikidata.org/wiki/Q130688376)) | putz, Wand #cbcfc8 | [Foto](https://commons.wikimedia.org/wiki/File:Turnhalle_2_M%C3%BChlestrasse_28a_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Freienhof 1 (Laupen) | Freienhof mit alter Kaplanei ([Q29673000](https://www.wikidata.org/wiki/Q29673000)) | putz, Wand #e9e8e3 | [Foto](https://commons.wikimedia.org/wiki/File:Freienhof_Laupen_P1020441.jpg) · Lokolia · CC BY-SA 4.0 · 2017 |
| Neuengasse 4 (Laupen) (Laupen) | Gemeindehaus (1845) ([Q124816576](https://www.wikidata.org/wiki/Q124816576)) | riegel, Wand #edece9, Läden #163e36 | [Foto](https://commons.wikimedia.org/wiki/File:Gemeindehaus_in_Laupen.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Neueneggstrasse 7 (Laupen) | Wohnhaus (um 1850) ([Q130688156](https://www.wikidata.org/wiki/Q130688156)) | riegel, Wand #e0dcd7, Läden #9e7f7a | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Neueneggstrasse_7_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Neuengasse 7 (Laupen) | Gasthof Löwen (1865) ([Q130688161](https://www.wikidata.org/wiki/Q130688161)) | riegel, Wand #d3d5d4, Läden #6b8a8f, Sockel #a9b3a8 | [Foto](https://commons.wikimedia.org/wiki/File:Gasthof_L%C3%B6wen_Neuengasse_7_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Bleikeweg 4 (Laupen) | Ehemalige Bleiche (2. Hälfte 18. Jh.) ([Q130688163](https://www.wikidata.org/wiki/Q130688163)) | putz, Wand #e4e3df | [Foto](https://commons.wikimedia.org/wiki/File:Ehemalige_Bleiche_Bleikeweg_4_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Kreuzplatz 5 (Laupen) | Balmer- oder Burgerhaus (1522) ([Q130688184](https://www.wikidata.org/wiki/Q130688184)) | altstadt, Wand #e8e8e5 | [Foto](https://commons.wikimedia.org/wiki/File:Balmer-_oder_Burgerhaus_Kreuzplatz_5_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Murtenstrasse 3 (Laupen) | Wohnhaus mit Werkstatt (Mitte 19. Jh.) ([Q130688185](https://www.wikidata.org/wiki/Q130688185)) | schindel, Wand #c6ba95, Läden #a34f42 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_mit_Werkstatt_Murtenstrasse_3_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Neueneggstrasse 5 (Laupen) | Wohnhaus (1. Hälfte 19. Jh.) ([Q130688186](https://www.wikidata.org/wiki/Q130688186)) | putz, Wand #dcd4c0 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Neueneggstrasse_5_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Neueneggstrasse 2 (Laupen) | Villa Freiburghaus (1904) ([Q130688190](https://www.wikidata.org/wiki/Q130688190)) | gruenderzeit, Wand #d6d2c7, Läden #6b7d6f, Sockel #cfcab0 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Freiburghaus_Neueneggstrasse_2_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Kreuzplatz 3 (Laupen) | Wohnhaus (1707) ([Q130688194](https://www.wikidata.org/wiki/Q130688194)) | riegel_dunkel, Wand #e3e4e2 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Kreuzplatz_1-3_Laupen.jpg) · Uschoen · CC BY 4.0 · 2024 |
| Neuengasse 5 (Laupen) (Laupen) | Gasthof Sternen (1866) ([Q130688196](https://www.wikidata.org/wiki/Q130688196)) | riegel_dunkel, Wand #e9eaea, Läden #842d2d, Sockel #9fa196 | [Foto](https://commons.wikimedia.org/wiki/File:Gasthof_Sternen_Neuengasse_5_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Neuengasse 5a (Laupen) | Saalanbau zum Gasthof Sternen (1923–1925) ([Q130688199](https://www.wikidata.org/wiki/Q130688199)) | putz, Wand #bdbcad | [Foto](https://commons.wikimedia.org/wiki/File:Saalanbau_zum_Gasthof_Sternen_Neuengasse_5a_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Bärenplatz 11 (Laupen) | Wohn- und Geschäftshaus (1849) ([Q130688215](https://www.wikidata.org/wiki/Q130688215)) | riegel, Wand #dfe0d7, Läden #1c2224, Sockel #bbbcb3 | [Foto](https://commons.wikimedia.org/wiki/File:Wohn-_und_Gesch%C3%A4ftshaus_B%C3%A4renplatz_11_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Murtenstrasse 1 (Laupen) | Ehemaliges Bauernhaus (2. Hälfte 19. Jh.) ([Q130688218](https://www.wikidata.org/wiki/Q130688218)) | riegel, Wand #e5e3dc, Läden #758779, Sockel #b5b09a | [Foto](https://commons.wikimedia.org/wiki/File:Ehemaliges_Bauernhaus_Murtenstrasse_1_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Murtenstrasse 11 (Laupen) (Laupen) | Wohnhaus mit Ökonomieteil (um 1840) ([Q130688219](https://www.wikidata.org/wiki/Q130688219)) | schindel, Wand #a9b7c0, Läden #7f8f7c, Sockel #bdaf84 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_mit_%C3%96konomieteil_Murtenstrasse_11_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Bärenplatz 3 (Laupen) | Wohn- und Geschäftshaus (um 1860) ([Q130688226](https://www.wikidata.org/wiki/Q130688226)) | riegel, Wand #ecedec, Läden #4a5d55, Sockel #585f60 | [Foto](https://commons.wikimedia.org/wiki/File:Raiffeisenbank_in_Laupen_BE.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Bahnhofstrasse 3 (Laupen) (Laupen) | Wohn- und Geschäftshaus der Konsumgenossenschaft Laupen (1914) ([Q130688242](https://www.wikidata.org/wiki/Q130688242)) | putz, Wand #d4ccaf, Sockel #c4c6c3 | [Foto](https://commons.wikimedia.org/wiki/File:Wohn-_und_Gesch%C3%A4ftshaus_Bahnhofstrasse_3_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Beim Tor 4 (Laupen) | Wohnhaus (um 1800) ([Q130688244](https://www.wikidata.org/wiki/Q130688244)) | riegel, Wand #e2e5e2, Läden #286270 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Beim_Tor_4_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Neuengasse 2 (Laupen) (Laupen) | Wohn- und Geschäftshaus (um 1850) ([Q130688248](https://www.wikidata.org/wiki/Q130688248)) | riegel, Wand #e8e8e2, Läden #3e4c43, Sockel #737367 | [Foto](https://commons.wikimedia.org/wiki/File:Gesch%C3%A4ftshaus_Neuengasse_2_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Bösingenstrasse 16 (Laupen) | Wohn- und Praxishaus (1897) ([Q130688253](https://www.wikidata.org/wiki/Q130688253)) | gruenderzeit, Wand #dfe0de, Läden #5f8580 | [Foto](https://commons.wikimedia.org/wiki/File:Wohn-_und_Praxishaus_B%C3%B6singenstrasse_16_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Läubliplatz 12 (Laupen) | Wohnhaus (1611) ([Q130688254](https://www.wikidata.org/wiki/Q130688254)) | riegel_dunkel, Wand #e9e4d7, Läden #437468, Sockel #c4bba9 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_L%C3%A4ubliplatz_12_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Neuengasse 10 (Laupen) (Laupen) | Wohnhaus mit Geschäft (um 1850) ([Q130688257](https://www.wikidata.org/wiki/Q130688257)) | riegel, Wand #dcddd9, Läden #4f5f5b | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_mit_Gesch%C3%A4ft_Neuengasse_10_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Kreuzplatz 7 (Laupen) | Wohnhaus (1540) ([Q130688269](https://www.wikidata.org/wiki/Q130688269)) | altstadt, Wand #e6e8e8 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Kreuzplatz_7_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Neuengasse 1 (Laupen) | Wohn- und Geschäftshaus (1850) ([Q130688272](https://www.wikidata.org/wiki/Q130688272)) | riegel_dunkel, Wand #dcdfde, Sockel #c0c0bf | [Foto](https://commons.wikimedia.org/wiki/File:Wohn-_und_Gesch%C3%A4ftshaus_2_Neuengasse_1_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Kirchgässli 1 (Laupen) | Wohnhaus (18. Jh.) ([Q130688277](https://www.wikidata.org/wiki/Q130688277)) | riegel, Wand #dfe1e0 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Kirchg%C3%A4ssli_1_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Bösingenstrasse 14 (Laupen) | Wohnhaus (um 1910) ([Q130688281](https://www.wikidata.org/wiki/Q130688281)) | putz, Wand #d0d2d0, Läden #9c9c8e | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_B%C3%B6singenstrasse_14_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Neuengasse 8 (Laupen) | Wohnhaus mit Laden (um 1840) ([Q130688285](https://www.wikidata.org/wiki/Q130688285)) | riegel, Wand #e9e8de, Läden #3c534d, Sockel #8c8876 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_mit_Laden_Neuengasse_8_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Bärenplatz 1 (Laupen) | Wohn- und Geschäftshaus (1913) ([Q130688290](https://www.wikidata.org/wiki/Q130688290)) | putz, Wand #c7c4b7, Sockel #85857a | [Foto](https://commons.wikimedia.org/wiki/File:Wohn-_und_Gesch%C3%A4ftshaus_B%C3%A4renplatz_1_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Krautgasse 10 (Laupen) | Kartonagenfabrik (1900) ([Q130688291](https://www.wikidata.org/wiki/Q130688291)) | backstein, Wand #c9b294, Sockel #cccbc4 | [Foto](https://commons.wikimedia.org/wiki/File:Kartonagenfabrik_Krautgasse_10_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Marktgasse 4 (Laupen) | Ehemaliges Wachthaus zum Murtentor (1634) ([Q130688298](https://www.wikidata.org/wiki/Q130688298)) | riegel_dunkel, Wand #e6e2d5 | [Foto](https://commons.wikimedia.org/wiki/File:Ehemaliges_Wachthaus_zum_Murtentor_Marktgasse_4_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Bärenplatz 8 (Laupen) | Wohnhaus (1840) ([Q130688322](https://www.wikidata.org/wiki/Q130688322)) | riegel_dunkel, Wand #ebe9dc, Läden #335d5b | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_B%C3%A4renplatz_8_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Mühlestrasse 8 (Laupen) | Bauernhaus (1852) ([Q130688323](https://www.wikidata.org/wiki/Q130688323)) | holz_dunkel, Wand #3a2a24, Läden #56614f | [Foto](https://commons.wikimedia.org/wiki/File:Bauernhaus_M%C3%BChlestrasse_8_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Neueneggstrasse 3 (Laupen) | Wohn- und Geschäftshaus (1. Hälfte 19. Jh.) ([Q130688327](https://www.wikidata.org/wiki/Q130688327)) | riegel_dunkel, Wand #e6e6e5, Läden #4e5c51 | [Foto](https://commons.wikimedia.org/wiki/File:Wohn-_und_Gesch%C3%A4ftshaus_Neueneggstrasse_3_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Bösingenstrasse 13 (Laupen) | Biskuitfabrik Ritz AG (1895–1910) ([Q130688328](https://www.wikidata.org/wiki/Q130688328)) | industrie, Wand #cbc9cb, Läden #6c7a71, Sockel #6e8296 | [Foto](https://commons.wikimedia.org/wiki/File:Biskuitfabrik_Ritz_AG_B%C3%B6singenstrasse_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Bärenplatz 7 (Laupen) | Alte Gerberei (1842) ([Q130688330](https://www.wikidata.org/wiki/Q130688330)) | riegel_dunkel, Wand #e9e9e6, Läden #3a5a50 | [Foto](https://commons.wikimedia.org/wiki/File:Laupen_Alte_Gerberei.jpg) · Marianabeauty · CC BY-SA 4.0 · 2017 |
| Murtenstrasse 13 (Laupen) | Wohnhaus (1843) ([Q130688354](https://www.wikidata.org/wiki/Q130688354)) | riegel, Wand #e6e6df, Läden #3c3f3a, Sockel #a3a495 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Murtenstrasse_13_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Bärenplatz 5 (Laupen) | Gasthof Bären (1857) ([Q130688357](https://www.wikidata.org/wiki/Q130688357)) | hotel, Wand #e6e6e4, Läden #2c3a33 | [Foto](https://commons.wikimedia.org/wiki/File:Laupen_Gasthof_B%C3%A4ren.jpg) · Marianabeauty · CC BY-SA 4.0 · 2017 |
| Mühlestrasse 5 (Laupen) | Wohnhaus mit Schmiede (1912) ([Q130688380](https://www.wikidata.org/wiki/Q130688380)) | riegel, Wand #e1e1db, Läden #2a4844 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_mit_Schmiede_M%C3%BChlestrasse_5_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Mühlestrasse 6 (Laupen) | Bauernhaus (1851) ([Q130688384](https://www.wikidata.org/wiki/Q130688384)) | riegel_dunkel, Wand #e6e7e2, Läden #4a6763, Sockel #ab9e80 | [Foto](https://commons.wikimedia.org/wiki/File:Bauernhaus_M%C3%BChlestrasse_6_Laupen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |

## Livegang 41 (15.12.2026)

- Beide Live-Branches stehen auf ede08a3: Runde 16 Teil 2 und 3 mit 74 Fassaden aus Wikidata-Objekten (Aarberg 30, Lyss 25, Nachträge 19).
- Geändert sind nur Stildaten (`stil/kantone/*.json`, `media/stil.json`). Kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` mit 4571 Wahrzeichen.
- Live-Test am Stadtplatz in Aarberg:
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler;
  - Objektdateien mit Status 200;
  - 12 von 13 Luftbildern über den Hintergrundweg.
- Die Ortsanzeige nennt «Stadtplatz 40».

## Fassaden aus Wikidata-Objekten, sechzehnte Runde, Teil 3: Nachträge (15.12.2026)

Der zweite Download-Durchgang hat weitere zurückgehaltene Fotos geliefert: 2 für Rheinfelden, 1 für Nidau, 1 für Einsiedeln, 2 für Kreuzlingen, 2 für Lenzburg, 1 für Interlaken und 18 für Burgdorf. Ein Hilfsagent hat sie abgelesen, für Rheinfelden zusammen mit den ersten 5 Fotos.

- **Weggelassen:** St. Josefskirche und die Bronzefigur Aurora in Rheinfelden; Kantonsschule Kreuzlingen (Panorama); Bödelibad Interlaken (Fernsicht); 1. Ergänzungsbau Technikum Burgdorf (verdeckt, Material unklar).
- **Von mir zurückgenommen (Burgdorf):** Hohengasse 5 (zwei Häuser im Bild), Rütschelengasse 13 und Kirchbühl 4 (schräg, ohne lesbare Nummer), ein Haus mit unlesbarer Nummer in einer Gassenzeile, das ehemalige Comptoir (Backstein oder Stein knapp).
- **Gleiche Spielhäuser:** Pfisterngasse 25, Kirchbühl 5 und Kirchbühl 8 liegen auf Spielhäusern mit Einträgen aus Teil 2 der fünfzehnten Runde und sind nicht eingetragen.
- **Farben:** genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 19 neue Einträge (Rheinfelden 5, Nidau 1, Einsiedeln 1, Kreuzlingen 1, Lenzburg 2, Burgdorf 9).
  - Landesweit sind es jetzt 4571 Wahrzeichen auf Spielgebäuden.
  - Gegenüber Teil 2: 19 neu, 0 geändert, 0 entfallen.
  - Keine Überlappung über 80 %.
- **Sichtprüfung** (lokal, vorher und nachher, Haus zur Sonne an der Marktgasse 12 in Rheinfelden): 0 Seitenfehler.

| Adresse | Wikidata-Objekt | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Marktgasse 12 (Rheinfelden) | Fricktaler Museum ([Q20012471](https://www.wikidata.org/wiki/Q20012471)) | altstadt, Wand #e8e8ea, Läden #8a9aa3 | [Foto](https://commons.wikimedia.org/wiki/File:Rheinfelden_AG_2012-09-09_Mattes_Batch_(27).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Bahnhofstrasse 20 (Rheinfelden) | Hugenfeldschulhaus ([Q20012735](https://www.wikidata.org/wiki/Q20012735)) | putz, Wand #dcc6b0 | [Foto](https://commons.wikimedia.org/wiki/File:2018-Rheinfelden-Schulhaus-Hugenfeld.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2018 |
| Jagdgasse 5 (Rheinfelden) | Alter Ochsen ([Q29580546](https://www.wikidata.org/wiki/Q29580546)) | altstadt, Wand #e2d8d0, Läden #737c82 | [Foto](https://commons.wikimedia.org/wiki/File:2018-Rheinfelden-Alter-Ochsen.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2018 |
| Zollrain 3 (Rheinfelden) | Nussbaumerhaus ([Q29580584](https://www.wikidata.org/wiki/Q29580584)) | putz, Wand #e6e5e0, Läden #7a929b | [Foto](https://commons.wikimedia.org/wiki/File:2018-Rheinfelden-Nussbaumerhaus.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2018 |
| Schützenweg 6 (Rheinfelden) | Turnhalle ([Q29580589](https://www.wikidata.org/wiki/Q29580589)) | putz, Wand #dedcd8, Sockel #b0a290 | [Foto](https://commons.wikimedia.org/wiki/File:2018-Rheinfelden-Turnhalle.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2018 |
| Schulgasse 15 (Nidau) | Ehemaliges Pfarrhaus ([Q112438015](https://www.wikidata.org/wiki/Q112438015)) | altstadt, Wand #c8c1b2, Läden #66625e | [Foto](https://commons.wikimedia.org/wiki/File:2020-Nidau-Schulgasse15.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Hauptstrasse 78 (Einsiedeln) | Rathaus ([Q29881501](https://www.wikidata.org/wiki/Q29881501)) | bemalt, Wand #e5e0d8, Sockel #b4a89a | [Foto](https://commons.wikimedia.org/wiki/File:B-Einsiedeln-Rathaus.jpg) · Roland Zumbuehl · CC BY 3.0 · 2012 |
| Bärenstrasse 6 (Kreuzlingen) | Rosenegg mit Hinterhaus (Schulhaus Museum) ([Q134518034](https://www.wikidata.org/wiki/Q134518034)) | putz, Wand #e4e6e2 | [Foto](https://commons.wikimedia.org/wiki/File:Museum_Rosenegg_Kreuzlingen.JPG) · JoachimKohler-HB · CC BY-SA 4.0 · 2013 |
| Bleicherain 7 (Lenzburg) | Müllerhaus Lenzburg ([Q83630486](https://www.wikidata.org/wiki/Q83630486)) | putz, Wand #e8e8e4, Läden #7a7a72 | [Foto](https://commons.wikimedia.org/wiki/File:201105_M%C3%BCllerhaus_001.JPG) · Boehlich · CC0 · 2011 |
| Schützenmatte 7 (Lenzburg) | Cholerahaus / Schützenhaus ([Q113016748](https://www.wikidata.org/wiki/Q113016748)) | putz, Wand #e2d6c4, Läden #7a4a3c | [Foto](https://commons.wikimedia.org/wiki/File:2022-Lenzburg-Schuetzenhaus.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2022 |
| Rütschelengasse 29 (Burgdorf) | Wohnhaus mit Café (1899/1900) ([Q126363238](https://www.wikidata.org/wiki/Q126363238)) | gruenderzeit, Wand #d8a088, Läden #6a5248, Sockel #c4c2ae | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernR%C3%BCtschelen29.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Lyssachstrasse 8 (Burgdorf) | Ehemaliges Firmencomptoir (1873) ([Q126363324](https://www.wikidata.org/wiki/Q126363324)) | sandstein, Wand #aaa388, Läden #2f5a42 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernLyssach8.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Kirchbühl 2 (Burgdorf) | Hotel Stadthaus ([Q29651912](https://www.wikidata.org/wiki/Q29651912)) | hotel, Wand #e0d8c8, Sockel #a29c84 | [Foto](https://commons.wikimedia.org/wiki/File:Hotel_Stadthaus,_Burgdorf_(2).jpg) · Ginkgo2g · CC BY-SA 3.0 · 2013 |
| Mühlegasse 20 (Burgdorf) | Wohnhaus der Unteren Mühle (1868/1869) ([Q126363237](https://www.wikidata.org/wiki/Q126363237)) | sandstein, Wand #b3af91, Läden #3e7566 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernM%C3%BChle20.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Alter Markt 2 (Burgdorf) | Doppelwohnhaus (um 1650) ([Q126363313](https://www.wikidata.org/wiki/Q126363313)) | putz, Wand #f0f2ea, Läden #8e8e86 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernAlterMarkt2.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Waldegg 4 (Burgdorf) | Ehemalige Wasenmeisterei (1754/1756) ([Q126363318](https://www.wikidata.org/wiki/Q126363318)) | putz, Wand #f2f2ee, Läden #42664a | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernWaldeggHaus.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Sägegasse 17 (Burgdorf) | Turnhalle (1896/1897) ([Q126363423](https://www.wikidata.org/wiki/Q126363423)) | putz, Wand #d4dccf | [Foto](https://commons.wikimedia.org/wiki/File:TBdfBernS%C3%A4geg17.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Metzgergasse 11 (Burgdorf) | Wohnhaus mit Gewerbe (16. Jh.) ([Q126363242](https://www.wikidata.org/wiki/Q126363242)) | altstadt_laeden, Wand #c89497, Sockel #a4a89c | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernMetzg11.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Gotthelfstrasse 34 (Burgdorf) | Gotthelfschulhaus (1877/1878) ([Q126363370](https://www.wikidata.org/wiki/Q126363370)) | putz, Wand #f0f3ec, Sockel #b2b39f | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernGotthStr34.jpg) · Idohl · CC BY-SA 4.0 · 2020 |

## Fassaden aus Wikidata-Objekten, sechzehnte Runde, Teil 2: Aarberg und Lyss (15.12.2026)

Gleiches Verfahren wie in Teil 1. Ein zweiter, langsamerer Download-Durchgang hat einen Teil der zurückgehaltenen Fotos nachgeholt: 7 in Aarberg, 9 in Lyss. Ein Hilfsagent hat die Bögen und Nachtragsbögen abgelesen.

| Ort | Objekte | freies Bild | Adresse bestätigt | Kandidaten | Fotos geliefert | eingetragen |
|---|---|---|---|---|---|---|
| Aarberg | 71 | 68 | 66 | 62 | 43 | 30 |
| Lyss | 63 | 61 | 51 | 50 | 33 | 25 |

- **Beim Ablesen weggelassen:** Kirchen und die Abdankungshalle Lyss; Stadtplatz 1 und Restaurant Jäger in Aarberg (tiefer Schatten oder starkes Abendlicht); Murtenstrasse 2 (verdeckt); Försterschule Lyss (kein Hauptmotiv).
- **Von mir zurückgenommen:** Aarberg Stadtplatz 45 (drei Häuser im Bild); in Lyss vier Häuser mit wenig sichtbarer Wand, aus der Ferne oder mit unsicherer Fassadenart.
- **Gleiche Spielhäuser:** Am Aarberger Stadtplatz bilden mehrere Häuser zusammen ein Spielhaus: 40–46, 9–13, 34/38 und 54/56. Dasselbe gilt für Bahnhofstrasse 1 und 1a. Eingetragen ist jeweils die tiefste Nummer.
- **Farben:** genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 55 neue Einträge in der Berner Kantonsdatei.
  - Landesweit sind es jetzt 4552 Wahrzeichen auf Spielgebäuden.
  - Gegenüber Teil 1: 55 neu, 0 geändert, 0 entfallen.
  - Kein neuer Eintrag überlappt einen anderen mehr als zu 80 %; höchstens 79 %.
- **Sichtprüfung** (lokal, vorher und nachher, Stadtplatz 40 und Bahnhof in Aarberg, Hauptstrasse 8 in Lyss): 0 Seitenfehler. Die Schilder nennen die neuen Häuser.

| Adresse | Wikidata-Objekt | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Bahnhofstrasse 9 (Aarberg) | Bahnhof Aarberg ([Q5845568](https://www.wikidata.org/wiki/Q5845568)) | putz, Wand #e9a898, Sockel #bab5a2 | [Foto](https://commons.wikimedia.org/wiki/File:Bahnhof_Aarberg_2020.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Kappelenstrasse 1 (Aarberg) | Liechtihaus ([Q19362460](https://www.wikidata.org/wiki/Q19362460)) | riegel, Wand #ebe8df, Läden #3b6347 | [Foto](https://commons.wikimedia.org/wiki/File:Aarberg,_Liechtihus2.jpg) · Ginkgo · CC BY 3.0 · 2011 |
| Stadtplatz 37a (Aarberg) | Ehemaliges Transformatorenhaus (1920) ([Q105981993](https://www.wikidata.org/wiki/Q105981993)) | putz, Wand #cdc9bf | [Foto](https://commons.wikimedia.org/wiki/File:Aarberg-Transformatorenhaus-1920.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Stadtplatz 37 (Aarberg) | Feuerwehrmagazin (19. Jh.) ([Q105982082](https://www.wikidata.org/wiki/Q105982082)) | holz_hell, Wand #b0a79b | [Foto](https://commons.wikimedia.org/wiki/File:Altes_Feuerwehrmagazin.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Stadtplatz 26 (Aarberg) | Rathaus (1817) ([Q114615615](https://www.wikidata.org/wiki/Q114615615)) | sandstein, Wand #cac3ae | [Foto](https://commons.wikimedia.org/wiki/File:Aarberger_Rathaus_von_1817.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2018 |
| Stadtplatz 4 (Aarberg) | Ehemaliges Spital ([Q114616177](https://www.wikidata.org/wiki/Q114616177)) | altstadt, Wand #e6d6c2, Läden #36507f | [Foto](https://commons.wikimedia.org/wiki/File:Aarberg-ehemaliges-Spital-1751.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Nidaustrasse 7 (Aarberg) | Sekundarschulhaus mit Turnhalle (1914/15) ([Q114616994](https://www.wikidata.org/wiki/Q114616994)) | putz, Wand #d8cfc0 | [Foto](https://commons.wikimedia.org/wiki/File:Primarschulhaus_Nidaustrasse_in_Aarberg.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2018 |
| Stadtplatz 12 (Aarberg) | Wohn- und Geschäftshaus (18. Jh.) ([Q126341786](https://www.wikidata.org/wiki/Q126341786)) | riegel, Wand #e9e9e5, Läden #2f6343 | [Foto](https://commons.wikimedia.org/wiki/File:Aarberg-12.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Stadtplatz 14 (Aarberg) | Wohn- und Geschäftshaus (1914) ([Q126341788](https://www.wikidata.org/wiki/Q126341788)) | altstadt_laeden, Wand #f3b07a, Läden #a8404a, Sockel #c4bea9 | [Foto](https://commons.wikimedia.org/wiki/File:Aarberg-14.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Stadtplatz 16 (Aarberg) | Wohn- und Geschäftshaus (um 1800) ([Q126341790](https://www.wikidata.org/wiki/Q126341790)) | altstadt_laeden, Wand #eeeff0, Läden #6385b0, Sockel #cdbfa8 | [Foto](https://commons.wikimedia.org/wiki/File:Aarberg-16.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Stadtplatz 25 (Aarberg) | Wohn- und Geschäftshaus (18. Jh.). ([Q126341800](https://www.wikidata.org/wiki/Q126341800)) | altstadt_laeden, Wand #ebe5dc, Läden #4672a0 | [Foto](https://commons.wikimedia.org/wiki/File:Aarberg-25.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Stadtplatz 30 (Aarberg) | Wohn- und Geschäftshaus (1830) ([Q126341809](https://www.wikidata.org/wiki/Q126341809)) | sandstein, Wand #c6b99e, Läden #ece9dc | [Foto](https://commons.wikimedia.org/wiki/File:Aarberg30.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Stadtplatz 34 (Aarberg) | Wohn- / Geschäftshaus (frühes 19. Jh.) ([Q126341815](https://www.wikidata.org/wiki/Q126341815)) | altstadt_laeden, Wand #e8e9ea, Läden #7393c0 | [Foto](https://commons.wikimedia.org/wiki/File:Aarberg-38-1858.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Stadtplatz 40 (Aarberg) | Wohn- und Geschäftshaus (1858). ([Q126341821](https://www.wikidata.org/wiki/Q126341821)) | altstadt_laeden, Wand #ddcdb0, Läden #b8452f | [Foto](https://commons.wikimedia.org/wiki/File:Aarberg-40.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Stadtplatz 5 (Aarberg) | Wohn- und Gewerbehaus (1783) ([Q126341830](https://www.wikidata.org/wiki/Q126341830)) | altstadt_laeden, Wand #e6e3de, Läden #4d7a8a | [Foto](https://commons.wikimedia.org/wiki/File:Stadtplatz_5_in_Aarberg_BE_(cropped1).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2018 |
| Stadtplatz 54 (Aarberg) | Wohn- und Geschäftshaus (18./19. Jh.) ([Q126341838](https://www.wikidata.org/wiki/Q126341838)) | altstadt_laeden, Wand #f0efed, Läden #5f8580 | [Foto](https://commons.wikimedia.org/wiki/File:Aarberg-54-2.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Stadtplatz 9 (Aarberg) | Wohn- und Geschäftshaus (1913/14) ([Q126341846](https://www.wikidata.org/wiki/Q126341846)) | altstadt_laeden, Wand #efe2cc, Läden #52646e | [Foto](https://commons.wikimedia.org/wiki/File:Aarberg-9.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Bielstrasse 12 (Aarberg) | Ehemaliges Armenhaus (1792) ([Q126342097](https://www.wikidata.org/wiki/Q126342097)) | riegel, Wand #eef0f1, Läden #1f4a3e | [Foto](https://commons.wikimedia.org/wiki/File:Ehemaliges_Armenhaus_Aarberg.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Lyssstrasse 12 (Aarberg) | Ehemaliges Bauernhaus (1801) ([Q126342099](https://www.wikidata.org/wiki/Q126342099)) | holz_dunkel, Wand #94643f | [Foto](https://commons.wikimedia.org/wiki/File:Aarberg-Lyssstrasse-12-1801.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Stadtplatz 29 (Aarberg) | Ehemaliges Stadthaus des Klosters Frienisberg (um 1200) ([Q126342105](https://www.wikidata.org/wiki/Q126342105)) | hotel, Wand #ecebe5, Läden #93b884 | [Foto](https://commons.wikimedia.org/wiki/File:Aarberg_-_Gasthaus_Krone_Hotel_Couronne.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2018 |
| Stadtplatz 47 (Aarberg) | Ehemaliges Zollhaus (1745) ([Q126342107](https://www.wikidata.org/wiki/Q126342107)) | altstadt, Wand #d6d2c9, Läden #2e4a3e | [Foto](https://commons.wikimedia.org/wiki/File:Aarberg-47.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Stadtplatz 2 (Aarberg) | Gasthof Falken (1780) ([Q126342109](https://www.wikidata.org/wiki/Q126342109)) | hotel, Wand #ebe4d8, Läden #4c8454 | [Foto](https://commons.wikimedia.org/wiki/File:Gasthof_Falken_Aarberg.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2018 |
| Lyssstrasse 4 (Aarberg) | Gasthof zum Kreuz (1791) ([Q126342111](https://www.wikidata.org/wiki/Q126342111)) | hotel, Wand #ede4d0, Läden #2b6450 | [Foto](https://commons.wikimedia.org/wiki/File:Aarberg-Kreuz-1791.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Stadtplatz 20 (Aarberg) | Restaurant Schwanen (um 1800) ([Q126342128](https://www.wikidata.org/wiki/Q126342128)) | altstadt_laeden, Wand #f1f1ef, Läden #2e8a6c | [Foto](https://commons.wikimedia.org/wiki/File:Aarberg-Schwanen-20.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Stadtplatz 62 (Aarberg) | Restaurant zur Brücke (1779) ([Q126342130](https://www.wikidata.org/wiki/Q126342130)) | altstadt, Wand #ecebe9, Läden #b5373a | [Foto](https://commons.wikimedia.org/wiki/File:Restaurant_zur_Br%C3%BCcke_in_Aarberg_BE_(2018)_(cropped).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2018 |
| Aareweg 6 (Aarberg) | Wohn- und Gewerbehaus (um 1910) ([Q126342139](https://www.wikidata.org/wiki/Q126342139)) | riegel, Wand #f4f1e8, Läden #a2b48e | [Foto](https://commons.wikimedia.org/wiki/File:Aarberg-Aareweg-6-1910.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2018 |
| Murtenstrasse 11 (Aarberg) | Wohn- und Geschäftshaus (1895) ([Q126342141](https://www.wikidata.org/wiki/Q126342141)) | gruenderzeit, Wand #d8d6cb, Läden #2f7048, Sockel #979892 | [Foto](https://commons.wikimedia.org/wiki/File:Aarberg-Murtenstrasse-1895.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Murtenstrasse 15 (Aarberg) | Wohnhaus (1905) ([Q126342146](https://www.wikidata.org/wiki/Q126342146)) | putz, Wand #f1f1ef, Läden #24463a | [Foto](https://commons.wikimedia.org/wiki/File:Aarberg-Murtenstrasse-15.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Bahnhofstrasse 1 (Aarberg) (Aarberg) | Wohnstock (um 1800) ([Q126342148](https://www.wikidata.org/wiki/Q126342148)) | putz, Wand #dfe0de, Läden #959ba0 | [Foto](https://commons.wikimedia.org/wiki/File:Aarberg-Bahnhofstrasse1-1800.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Radelfingenstrasse 5 (Aarberg) | Wohnstock (1842 / 1856) ([Q126342152](https://www.wikidata.org/wiki/Q126342152)) | putz, Wand #eeefee, Läden #20585a | [Foto](https://commons.wikimedia.org/wiki/File:Aarberg-Radelfingenstrasse-5-1820.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Herrengasse 4 (Lyss) (Lyss) | Sieberhaus ([Q109361143](https://www.wikidata.org/wiki/Q109361143)) | riegel, Wand #d8c38f, Läden #6b3630 | [Foto](https://commons.wikimedia.org/wiki/File:2014-Herrengasse-12.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2014 |
| Herrengasse 10 (Lyss) | Altes Schulhaus ([Q112675603](https://www.wikidata.org/wiki/Q112675603)) | riegel, Wand #ebe9e1 | [Foto](https://commons.wikimedia.org/wiki/File:2014-Herrengasse-Schule-9.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2014 |
| Hauptstrasse 3 (Lyss) | Wohn- und Geschäftshaus (1902) ([Q112679008](https://www.wikidata.org/wiki/Q112679008)) | gruenderzeit, Wand #d6cab0, Läden #3b4a40 | [Foto](https://commons.wikimedia.org/wiki/File:2014-Hirschenplatz-8.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2014 |
| Hauptstrasse 3a (Lyss) | Remise ([Q112761991](https://www.wikidata.org/wiki/Q112761991)) | scheune, Wand #6b4530, Sockel #c6bba8 | [Foto](https://commons.wikimedia.org/wiki/File:2020-Hauptstrasse-Remise-Bornhaus.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Bernstrasse 14 (Lyss) | Ehemalige Mittlere Mühle ([Q112762049](https://www.wikidata.org/wiki/Q112762049)) | putz, Wand #e3d8b8, Läden #4a3a30 | [Foto](https://commons.wikimedia.org/wiki/File:2020-mittlere-Muehle.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Mühleplatz 8 (Lyss) | Ehemalige Untere Mühle und angebautes Wohnhaus ([Q112765343](https://www.wikidata.org/wiki/Q112765343)) | putz, Wand #eeeeeb | [Foto](https://commons.wikimedia.org/wiki/File:Lyss-Alte-Muehle.jpg) · Roland Zumbuehl · CC BY 3.0 · 2013 |
| Hauptstrasse 8 (Lyss) | Wohn- und Geschäftshaus (um 1895) ([Q112784343](https://www.wikidata.org/wiki/Q112784343)) | gruenderzeit, Wand #e9e5df, Läden #8c7462, Sockel #d3bda2 | [Foto](https://commons.wikimedia.org/wiki/File:2014-Hauptstrasse-10.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2014 |
| Bielstrasse 27 (Lyss) | Cinema ([Q112798413](https://www.wikidata.org/wiki/Q112798413)) | putz, Wand #aeaaa2 | [Foto](https://commons.wikimedia.org/wiki/File:2014-Bielstrasse-56.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2014 |
| Fabrikstrasse 14 (Lyss) | Fabrikantenvilla Roth (1926) ([Q112805550](https://www.wikidata.org/wiki/Q112805550)) | putz, Wand #d6d7d3, Läden #5b5f5c | [Foto](https://commons.wikimedia.org/wiki/File:2014-Fabrikstrasse-Roth.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2014 |
| Walkeweg 6 (Lyss) | Ehemalige Fabrikantenvilla Arni ([Q112805928](https://www.wikidata.org/wiki/Q112805928)) | putz, Wand #efefe9, Läden #3c6444 | [Foto](https://commons.wikimedia.org/wiki/File:2014-Walkeweg.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2014 |
| Stegmattweg 17 (Lyss) | Sekundarschulhaus ([Q112817437](https://www.wikidata.org/wiki/Q112817437)) | modern, Wand #c9c3b4 | [Foto](https://commons.wikimedia.org/wiki/File:2014-Stegmattschulhaus-Sek.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2014 |
| Bielstrasse 53 (Lyss) | Gasthaus-Restaurant "Sonne" ([Q112831982](https://www.wikidata.org/wiki/Q112831982)) | hotel, Wand #ece8de, Läden #2e6a3c | [Foto](https://commons.wikimedia.org/wiki/File:2014-Restaurant-Sonne.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2014 |
| Herrengasse 20 (Lyss) | Wohn- und Geschäftshaus (1906) ([Q112832677](https://www.wikidata.org/wiki/Q112832677)) | riegel, Wand #ebebea, Läden #2b4a40 | [Foto](https://commons.wikimedia.org/wiki/File:2016-3-Herrengasse.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2016 |
| Herrengasse 40 (Lyss) | Stöckli (1820) ([Q112847721](https://www.wikidata.org/wiki/Q112847721)) | schindel, Wand #dcd3ab | [Foto](https://commons.wikimedia.org/wiki/File:2017-Herrengasse-St%C3%B6ckli.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2017 |
| Hirschenplatz 2 (Lyss) | Hotel Hirschen ([Q112848559](https://www.wikidata.org/wiki/Q112848559)) | hotel, Wand #ededea, Läden #7c2f2f | [Foto](https://commons.wikimedia.org/wiki/File:Lyss-Hirschenplatz.jpg) · Roland Zumbuehl · CC BY 3.0 · 2013 |
| Herrengasse 25 (Lyss) | Ehemaliges Wohn- und Gewerbehaus / heute Wohnhaus ([Q112849146](https://www.wikidata.org/wiki/Q112849146)) | riegel, Wand #f0eee8 | [Foto](https://commons.wikimedia.org/wiki/File:2014-Herrengasse-W%C3%BCthrich.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2014 |
| Bürenstrasse 14 (Lyss) | Fabrikantenvilla ([Q112850737](https://www.wikidata.org/wiki/Q112850737)) | putz, Wand #dfab8c, Läden #4f6fae | [Foto](https://commons.wikimedia.org/wiki/File:2014-Buerenstrasse-Villa.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2014 |
| Beundengasse 24 (Lyss) | Wohnanlage ([Q112852931](https://www.wikidata.org/wiki/Q112852931)) | wohnblock, Wand #cfcfcd | [Foto](https://commons.wikimedia.org/wiki/File:2014-Westring.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2014 |
| Fluhrain 5 (Lyss) | Villa Spang ([Q112864002](https://www.wikidata.org/wiki/Q112864002)) | backstein, Wand #a5604a | [Foto](https://commons.wikimedia.org/wiki/File:2020-Lyss-Fluhrain-5.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Bernstrasse 14a (Lyss) | Scheune ([Q112865929](https://www.wikidata.org/wiki/Q112865929)) | scheune, Wand #5a4840 | [Foto](https://commons.wikimedia.org/wiki/File:2020-mittlere-Muehle-Scheune.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Bernstrasse 24 (Lyss) | Ehemaliges Bauernhaus (um 1860) ([Q112868535](https://www.wikidata.org/wiki/Q112868535)) | riegel, Wand #e6e3dc, Läden #6a4a44 | [Foto](https://commons.wikimedia.org/wiki/File:Bernstrasse-24.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2014 |
| Hohfuhrenweg 12 (Lyss) | Villa Feldmann (1960) ([Q124963312](https://www.wikidata.org/wiki/Q124963312)) | modern, Wand #604c40 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Feldmann_(Hohfuhrenweg_12,_Lyss)_20251101_9562.jpg) · AnBuKu · CC BY-SA 4.0 · 2025 |
| Steinweg 30 (Lyss) | Betriebsgebäude (1924) ([Q126371284](https://www.wikidata.org/wiki/Q126371284)) | holz_dunkel, Wand #87705f | [Foto](https://commons.wikimedia.org/wiki/File:Steinweg_30_25.5.2024.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2024 |
| Steinweg 30a (Lyss) | Materialschuppen (1890) ([Q126373256](https://www.wikidata.org/wiki/Q126373256)) | holz_dunkel, Wand #776e63 | [Foto](https://commons.wikimedia.org/wiki/File:Steinweg_30a.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2024 |
| Steinweg 30c (Lyss) | Lokomotivremise (1880) ([Q126373449](https://www.wikidata.org/wiki/Q126373449)) | holz_hell, Wand #968a7b | [Foto](https://commons.wikimedia.org/wiki/File:Steinweg_30c.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2024 |

## Livegang 40 (15.12.2026)

- Beide Live-Branches stehen auf 5b0d297: Runde 16 Teil 1 mit 141 Fassaden aus Wikidata-Objekten in 16 Orten.
- Geändert sind nur Stildaten (`stil/kantone/*.json`, `media/stil.json`). Kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` mit 4497 Wahrzeichen.
- Live-Test in Zofingen beim Gemeindeschulhaus (General-Guisan-Strasse 14):
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler;
  - Objektdateien mit Status 200;
  - 13 von 14 Luftbildern über den Hintergrundweg.
- Die Ortsanzeige nennt «General-Guisan-Strasse 14»; das Schulhaus erscheint live hellgrau.

## Fassaden aus Wikidata-Objekten, sechzehnte Runde, Teil 1: 16 weitere Orte (15.12.2026)

Gleiches Verfahren wie in Runde 15. Vier Hilfsagenten haben die Bögen abgelesen. Danach habe ich ihre unsicheren Zeilen zurückgenommen: unklare Zuordnung, Fotos mit Farbfilter oder HDR, tiefer Schatten, Hofansichten. Aarberg, Lyss, Rheinfelden und Nidau fehlen hier noch. Wikimedia Commons hat dort zu viele Fotos zurückgehalten (Drosselung, HTTP 429); sie werden nachgeladen.

| Ort | Objekte | freies Bild | Adresse bestätigt | Kandidaten | Fotos geliefert | eingetragen |
|---|---|---|---|---|---|---|
| Zofingen | 59 | 55 | 43 | 39 | 39 | 33 |
| Lenzburg | 55 | 54 | 41 | 39 | 36 | 26 |
| Brugg | 50 | 43 | 33 | 25 | 24 | 19 |
| Interlaken | 56 | 51 | 43 | 8 | 7 | 6 |
| Nyon | 23 | 21 | 16 | 11 | 11 | 4 |
| Herzogenbuchsee | 19 | 19 | 15 | 15 | 15 | 12 |
| Belp | 19 | 19 | 16 | 15 | 15 | 11 |
| Davos | 18 | 10 | 6 | 3 | 3 | 1 |
| Martigny | 17 | 13 | 10 | 4 | 4 | 2 |
| Morges | 16 | 10 | 8 | 8 | 8 | 4 |
| Worb | 15 | 13 | 13 | 12 | 12 | 8 |
| Einsiedeln | 13 | 8 | 7 | 6 | 4 | 2 |
| Mendrisio | 12 | 12 | 7 | 7 | 7 | 3 |
| Münsingen | 11 | 7 | 6 | 6 | 6 | 2 |
| Brig | 10 | 8 | 6 | 3 | 3 | 2 |
| Uster | 12 | 9 | 9 | 8 | 8 | 6 |

- **Beim Ablesen weggelassen:** Kirchen, Kapellen und Klöster; Friedhofsbauten; Schlösser aus der Ferne (Nyon, Belp, Worb); Museumsstücke, Tafeln und Bahnsteige; Gassenansichten mit unklarem Haus; ein Schwarzweissfoto; eine Baustelle.
- **Von mir zurückgenommen:**
  - Zofingen: Amtshaus (dasselbe Foto unter zwei Adressen), Helferei (Häuserzeile), Pfistergasse 26 (Strassenansicht).
  - Lenzburg: Schlossscheune (tiefer Schatten), Schulhaus Angelrain (zwei verschiedene Fassaden), katholisches Pfarrhaus (nur aus der Nachbarschaft erschlossen), Kosthaus Hero (im Hintergrund).
  - Brugg: Kornhaus (HDR-Foto, Ausschnitt), Hauptstrasse 39 (zwei Häuser), Kaserne und Kabelwerke (starker Farbfilter).
  - Nyon: Rue de la Colombière 28 (nur über die Nachbarnummer zugeordnet), Vieux Collège (Hofansicht).
  - Herzogenbuchsee: Kornhaus (das Foto zeigt das Gemeindehaus, das eingetragen ist).
  - Morges: Casino-Théâtre und ein Haus im tiefen Schatten. Martigny: ein Haus im Gegenlicht. Einsiedeln: Chärnehus (hinter einem Baum).
- **Brig:** Das Haus Fernanda von Stockalper liegt auf dem Rechteck des schon eingetragenen Stockalperpalasts und ist nicht eingetragen.
- **Fassadenarten:** Für Nyon und Morges ist `romand` verwendet, für Mendrisio `mediterran`.
- **Farben:** genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 141 neue Einträge in den Kantonsdateien AG, BE, VD, GR, VS, SZ, TI und ZH.
  - Landesweit sind es jetzt 4497 Wahrzeichen auf Spielgebäuden.
  - Gegenüber dem vorherigen Stand: 141 neu, 0 geändert, 0 entfallen.
  - Kein neuer Eintrag überlappt einen anderen mehr als zu 80 %; höchstens 36 %.
  - Unverändert 720 automatisch erkannte Kirchen.
- **Sichtprüfung** (lokal, vorher und nachher, Neuhaus und Gemeindeschulhaus in Zofingen, Aavorstadt 1 in Lenzburg): 0 Seitenfehler. Die Schilder nennen die neuen Häuser. Das Gemeindeschulhaus erscheint jetzt hellgrau statt gelb.

| Adresse | Wikidata-Objekt | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| General-Guisan-Strasse 12 (Zofingen) | Ehemaliges Schützenhaus ([Q439617](https://www.wikidata.org/wiki/Q439617)) | putz, Wand #eeede7, Läden #c8c8c2 | [Foto](https://commons.wikimedia.org/wiki/File:Altes_schuetzenhaus_zofingen.jpg) · Claudio Minonzio · CC BY-SA 3.0 · 2013 |
| Untere Grabenstrasse 28 (Zofingen) | Bahnhof Zofingen ([Q801665](https://www.wikidata.org/wiki/Q801665)) | putz, Wand #e6e0cf, Läden #24465a | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen_Bahnhofgebaeude.jpg) · Voyager · CC BY-SA 3.0 · 2011 |
| Klösterligasse 2 (Zofingen) | Klösterli ([Q1351616](https://www.wikidata.org/wiki/Q1351616)) | putz, Wand #f2f0ea, Läden #8e8a84 | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen_Kloesterli.jpg) · Voyager · CC BY-SA 3.0 · 2011 |
| Aarburgerstrasse 21 (Zofingen) | Ehemaliges Siechenhaus ([Q1531459](https://www.wikidata.org/wiki/Q1531459)) | riegel, Wand #e8e2d6, Sockel #bcaa7a | [Foto](https://commons.wikimedia.org/wiki/File:Siechenhaus_Zofingen.jpg) · Claudio Minonzio · CC BY-SA 3.0 · 2013 |
| Vordere Hauptgasse 63 (Zofingen) | St. Urbanhof ([Q1634858](https://www.wikidata.org/wiki/Q1634858)) | altstadt_laeden, Wand #dcc396 | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen_StUrbanHof.jpg) · Voyager · CC BY-SA 3.0 · 2011 |
| General-Guisan-Strasse 14 (Zofingen) | Gemeindeschulhaus ([Q19362410](https://www.wikidata.org/wiki/Q19362410)) | gruenderzeit, Wand #e0e0da | [Foto](https://commons.wikimedia.org/wiki/File:Gemeindeschulhaus_Zofingen.jpg) · Claudio Minonzio · CC BY-SA 3.0 · 2013 |
| General-Guisan-Strasse 18 (Zofingen) | Museum Zofingen ([Q19362412](https://www.wikidata.org/wiki/Q19362412)) | sandstein, Wand #aaa690 | [Foto](https://commons.wikimedia.org/wiki/File:Museum_zofingen.jpg) · Claudio Minonzio · CC BY-SA 3.0 · 2013 |
| Hintere Hauptgasse 14 (Zofingen) | Sennenhof ([Q19362413](https://www.wikidata.org/wiki/Q19362413)) | putz, Wand #e9e6dc | [Foto](https://commons.wikimedia.org/wiki/File:Sennenhof_zofingen.jpg) · Claudio Minonzio · CC BY-SA 3.0 · 2013 |
| Vordere Hauptgasse 44 (Zofingen) | Ehemaliges Zunfthaus zu Ackerleuten ([Q29581759](https://www.wikidata.org/wiki/Q29581759)) | altstadt_laeden, Wand #ebece6 | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen_Vordere_Hauptgasse_44.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Niklaus-Thut-Platz 21 (Zofingen) | Ehemaliges Wachthaus ([Q29581762](https://www.wikidata.org/wiki/Q29581762)) | sandstein, Wand #b0a678, Läden #5f8287 | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen_Wachthaus.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Engelgasse 1 (Zofingen) | Ehemaliges Waisenhaus ([Q29581765](https://www.wikidata.org/wiki/Q29581765)) | altstadt_laeden, Wand #eceeea, Läden #8f3c43 | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen_Engelgasse_1.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Rathausgasse 2 (Zofingen) | Ehemaliges Zunfthaus zu Metzgern ([Q29581770](https://www.wikidata.org/wiki/Q29581770)) | sandstein, Wand #bfae86 | [Foto](https://commons.wikimedia.org/wiki/File:Ehemaliges_Zunfthaus_zu_Metzgern_Zofingen.jpg) · Claudio Minonzio · CC BY-SA 3.0 · 2013 |
| Vordere Hauptgasse 8 (Zofingen) | Gasthaus "Zum Goldenen Ochsen" ([Q29581794](https://www.wikidata.org/wiki/Q29581794)) | altstadt, Wand #ede9da | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen_Goldener_Ochsen.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Kanzleigässli 6 (Zofingen) | Haus "Zum Grossen Bären" ([Q29581801](https://www.wikidata.org/wiki/Q29581801)) | altstadt, Wand #ebece5, Läden #9ea392 | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen_Kanzleig%C3%A4ssli_6.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Gerbergasse 7 (Zofingen) | Haus "Zum Mohren" ([Q29581805](https://www.wikidata.org/wiki/Q29581805)) | altstadt_laeden, Wand #e9e8dd, Läden #7a3038 | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen_Gerbergasse_7.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Engelgasse 3 (Zofingen) | Haus ([Q29581813](https://www.wikidata.org/wiki/Q29581813)) | altstadt_laeden, Wand #ebe2b5 | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen_Engelgasse_3.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Gerbergasse 11 (Zofingen) | Haus ([Q29581818](https://www.wikidata.org/wiki/Q29581818)) | altstadt, Wand #dccca0, Läden #879a58 | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen_Gerbergasse_11.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Pfistergasse 30 (Zofingen) | Haus ([Q29581826](https://www.wikidata.org/wiki/Q29581826)) | altstadt, Wand #e3cd7c | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen_Pfistergasse_30.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Schulgasse 5 (Zofingen) | Haus ([Q29581830](https://www.wikidata.org/wiki/Q29581830)) | sandstein, Wand #bdbca2 | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen_Schulgasse_5.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Vordere Hauptgasse 25 (Zofingen) | Haus ([Q29581834](https://www.wikidata.org/wiki/Q29581834)) | altstadt_laeden, Wand #e2e4de, Läden #6a5545 | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen_Vordere_Hauptgasse_25.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Vordere Hauptgasse 28 (Zofingen) | Haus ([Q29581837](https://www.wikidata.org/wiki/Q29581837)) | altstadt_laeden, Wand #e2d9b8 | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen_Vordere_Hauptgasse_28_30.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Bottensteinerstrasse 1 (Zofingen) | Landgut Pomern ([Q29581848](https://www.wikidata.org/wiki/Q29581848)) | putz, Wand #e6e4d2 | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen_Landgut_Pommern.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Vordere Hauptgasse 84 (Zofingen) | Löwenapotheke ([Q29581853](https://www.wikidata.org/wiki/Q29581853)) | altstadt_laeden, Wand #ecebe2, Läden #2f5a48 | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen_Vordere_Hauptgasse_84.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Niklaus-Thut-Platz 1 (Zofingen) | Markthalle ([Q29581857](https://www.wikidata.org/wiki/Q29581857)) | laube, Wand #ece8de, Läden #b8383c | [Foto](https://commons.wikimedia.org/wiki/File:Markthalle_zofingen.jpg) · Claudio Minonzio · CC BY-SA 3.0 · 2013 |
| Hintere Hauptgasse 7 (Zofingen) | Münzturm mit Plätzliliegenschaft ([Q29581859](https://www.wikidata.org/wiki/Q29581859)) | putz, Wand #eceee8 | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen_Hintere_Hauptgasse_7.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Niklaus-Thut-Platz 9 (Zofingen) | Neuhaus ([Q29581862](https://www.wikidata.org/wiki/Q29581862)) | sandstein, Wand #bab28a, Läden #7c3434 | [Foto](https://commons.wikimedia.org/wiki/File:Neuhaus_Zofingen.jpg) · Claudio Minonzio · CC BY-SA 3.0 · 2013 |
| Rathausgasse 3 (Zofingen) | Haus ([Q29581879](https://www.wikidata.org/wiki/Q29581879)) | altstadt, Wand #b85860 | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen_Rathausgasse_3.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Rathausgasse 6 (Zofingen) | Restaurant Rebstock ([Q29581882](https://www.wikidata.org/wiki/Q29581882)) | altstadt, Wand #e9ece8 | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen_Rathausgasse_6.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Rathausgasse 13 (Zofingen) | Schweizerhaus ([Q29581891](https://www.wikidata.org/wiki/Q29581891)) | altstadt, Wand #e2dcb8, Läden #8a9aa6 | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen_Rathausgasse_13.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Hintere Hauptgasse 21 (Zofingen) | Treppenturm der ehemalige Stiftsschaffnerei ([Q29581910](https://www.wikidata.org/wiki/Q29581910)) | putz, Wand #f4f1e6 | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen,_Stiftschaffnerei.jpg) · Funck77 · CC BY-SA 4.0 · 2016 |
| Vordere Hauptgasse 74 (Zofingen) | Zur Alten Kanzlei ([Q29581927](https://www.wikidata.org/wiki/Q29581927)) | sandstein, Wand #c2c0a0 | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen_Alte_Kanzlei.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Fegergasse 18 (Zofingen) | Schlachthaus ([Q106452329](https://www.wikidata.org/wiki/Q106452329)) | putz, Wand #a6a894 | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen_Fegergasse_18_20.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Hintere Hauptgasse 15 (Zofingen) | Evangelisch-reformiertes Pfarrhaus ([Q106475767](https://www.wikidata.org/wiki/Q106475767)) | altstadt, Wand #ebedea, Läden #3d8299 | [Foto](https://commons.wikimedia.org/wiki/File:Zofingen_Hintere_Hauptgasse_15_17.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Rathausgasse 16 (Lenzburg) | Rathaus ([Q19362345](https://www.wikidata.org/wiki/Q19362345)) | altstadt, Wand #d8aa9c, Läden #8e9284 | [Foto](https://commons.wikimedia.org/wiki/File:201105_Rathaus_HDR_2.jpg) · Boehlich · CC0 · 2011 |
| Schützenmattstrasse 7 (Lenzburg) | Villa Malaga ([Q19362348](https://www.wikidata.org/wiki/Q19362348)) | putz, Wand #e8e6e0, Läden #8a8677 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Malaga_2021-09.jpg) · Lantus · CC BY-SA 3.0 · 2021 |
| Aavorstadt 1 (Lenzburg) | Wohnhaus und Bankgebäude ([Q29576484](https://www.wikidata.org/wiki/Q29576484)) | gruenderzeit, Wand #ebe2da, Läden #557055 | [Foto](https://commons.wikimedia.org/wiki/File:Lenzburg_Aavorstadt1.jpg) · User:Voyager · CC BY-SA 3.0 · 2013 |
| Aavorstadt 8 (Lenzburg) | Wohnhaus Aavorstadt 8 ([Q29576489](https://www.wikidata.org/wiki/Q29576489)) | altstadt_laeden, Wand #e2aea2, Läden #8e968e | [Foto](https://commons.wikimedia.org/wiki/File:Lenzburg_Aavorstadt8.jpg) · User:Voyager · CC BY-SA 3.0 · 2013 |
| Aavorstadt 18 (Lenzburg) | Altes Landgericht ([Q29576493](https://www.wikidata.org/wiki/Q29576493)) | riegel_dunkel, Wand #f2efe8 | [Foto](https://commons.wikimedia.org/wiki/File:Lenzburg_AltesLandgericht.jpg) · User:Voyager · CC BY-SA 3.0 · 2013 |
| Aavorstadt 2 (Lenzburg) | Berufsschulhaus ([Q29576495](https://www.wikidata.org/wiki/Q29576495)) | putz, Wand #f0f0ec, Läden #3c6a66 | [Foto](https://commons.wikimedia.org/wiki/File:Lenzburg_Berufsschulhaus.jpg) · User:Voyager · CC BY-SA 3.0 · 2013 |
| Rathausgasse 32 (Lenzburg) | Ehemaliges Amtshaus ([Q29576507](https://www.wikidata.org/wiki/Q29576507)) | altstadt, Wand #e8d08c, Sockel #b2b0a6 | [Foto](https://commons.wikimedia.org/wiki/File:Lenzburg_Amtshaus.jpg) · User:Voyager · CC BY-SA 3.0 · 2013 |
| Kronenplatz 18 (Lenzburg) | Gasthaus "zur Krone" ([Q29576509](https://www.wikidata.org/wiki/Q29576509)) | hotel, Wand #f0de9a, Läden #3f6b42 | [Foto](https://commons.wikimedia.org/wiki/File:Lenzburg_HotelKrone.jpg) · User:Voyager · CC BY-SA 3.0 · 2013 |
| Bachstrasse 40 (Lenzburg) | Obere Mühle am Aabach ([Q29576530](https://www.wikidata.org/wiki/Q29576530)) | putz, Wand #f2f1ec | [Foto](https://commons.wikimedia.org/wiki/File:Lenzburg_ObereMuehle.jpg) · User:Voyager · CC BY-SA 3.0 · 2013 |
| Rathausgasse 31 (Lenzburg) | Wohnhaus Rathausgasse 31 ([Q29576538](https://www.wikidata.org/wiki/Q29576538)) | sandstein, Wand #c2b9a5 | [Foto](https://commons.wikimedia.org/wiki/File:Lenzburg_Rathausgasse31.jpg) · User:Voyager · CC BY-SA 3.0 · 2013 |
| Rathausgasse 36 (Lenzburg) | Ehemalige Landschreiberei ([Q29576541](https://www.wikidata.org/wiki/Q29576541)) | altstadt_laeden, Wand #f1f0ec | [Foto](https://commons.wikimedia.org/wiki/File:Lenzburg_Landschreiberei.jpg) · User:Voyager · CC BY-SA 3.0 · 2013 |
| Rathausgasse 38 (Lenzburg) | Wohnhaus Rathausgasse 38 ([Q29576544](https://www.wikidata.org/wiki/Q29576544)) | altstadt_laeden, Wand #efd0c8 | [Foto](https://commons.wikimedia.org/wiki/File:Lenzburg_Rathausgasse38.jpg) · User:Voyager · CC BY-SA 3.0 · 2013 |
| Schlossgasse 2 (Lenzburg) | Wohnhaus Schlossgasse 2 ([Q29576548](https://www.wikidata.org/wiki/Q29576548)) | putz, Wand #e3cd8a | [Foto](https://commons.wikimedia.org/wiki/File:Lenzburg_Schlossgasse2.jpg) · User:Voyager · CC BY-SA 3.0 · 2013 |
| Schützenmattstrasse 6 (Lenzburg) | Wohnhaus Schützenmattstrasse 6 ([Q29576558](https://www.wikidata.org/wiki/Q29576558)) | putz, Wand #f4f4f1, Läden #3a6e58 | [Foto](https://commons.wikimedia.org/wiki/File:Lenzburg_Schuetzenmattstrasse6.jpg) · User:Voyager · CC BY-SA 3.0 · 2013 |
| Kronenplatz 24 (Lenzburg) | Försterhaus ([Q29576560](https://www.wikidata.org/wiki/Q29576560)) | putz, Wand #e3dfd3 | [Foto](https://commons.wikimedia.org/wiki/File:Lenzburg_Foersterhaus.jpg) · User:Voyager · CC BY-SA 3.0 · 2013 |
| Schützenmattstrasse 5 (Lenzburg) | Rosenhaus ([Q29576563](https://www.wikidata.org/wiki/Q29576563)) | putz, Wand #e8d88e, Läden #4b5a4f | [Foto](https://commons.wikimedia.org/wiki/File:Lenzburg_Rosenhaus.jpg) · User:Voyager · CC BY-SA 3.0 · 2013 |
| Kirchgasse 2 (Lenzburg) | Stadtbibliothek (ehemaliges Asyl) ([Q29576569](https://www.wikidata.org/wiki/Q29576569)) | altstadt, Wand #f2efe6 | [Foto](https://commons.wikimedia.org/wiki/File:Lenzburg_Stadtbibliothek.jpg) · User:Voyager · CC BY-SA 3.0 · 2013 |
| Steinbrüchliweg 1 (Lenzburg) | Haus ([Q29576576](https://www.wikidata.org/wiki/Q29576576)) | putz, Wand #eeece6, Läden #36594f | [Foto](https://commons.wikimedia.org/wiki/File:Lenzburg_Steinbruechliweg1.jpg) · User:Voyager · CC BY-SA 3.0 · 2013 |
| Schützenmattstrasse 3 (Lenzburg) | Villa Hünerwadel ([Q29576585](https://www.wikidata.org/wiki/Q29576585)) | putz, Wand #e6e5e0, Läden #48494c | [Foto](https://commons.wikimedia.org/wiki/File:Lenzburg_VillaHuenerwadel.jpg) · User:Voyager · CC BY-SA 3.0 · 2013 |
| Bahnhofstrasse 23 (Lenzburg) | Katholisches Pfarreizentrum ([Q113019186](https://www.wikidata.org/wiki/Q113019186)) | modern, Wand #e8dcc4, Sockel #a19d94 | [Foto](https://commons.wikimedia.org/wiki/File:2022-Lenzburg-Pfarreiheim.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2022 |
| Angelrainstrasse 4 (Lenzburg) | Villa Irmiger ([Q113031939](https://www.wikidata.org/wiki/Q113031939)) | putz, Wand #e6d4b6, Läden #3e5f48 | [Foto](https://commons.wikimedia.org/wiki/File:2022-Lenzburg-Jugendstilhaus-Irmiger.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2022 |
| Angelrainstrasse 6 (Lenzburg) | Villa Häusler ([Q113032153](https://www.wikidata.org/wiki/Q113032153)) | putz, Wand #efe2cc, Läden #5c4a3a | [Foto](https://commons.wikimedia.org/wiki/File:2022-Lenzburg-Herrschaftshaus-Haeusler.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2022 |
| Bahnhofstrasse 19 (Lenzburg) | Fabrikgebäude / Schulgebäude ([Q113032710](https://www.wikidata.org/wiki/Q113032710)) | backstein, Wand #c99a5f, Sockel #a39f94 | [Foto](https://commons.wikimedia.org/wiki/File:2022-Lenzburg-Hitachi.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2022 |
| Bleicherain 2 (Lenzburg) | Bleiche-Wohnhaus ([Q113055930](https://www.wikidata.org/wiki/Q113055930)) | putz, Wand #e6d38f, Läden #23479a | [Foto](https://commons.wikimedia.org/wiki/File:2022-Lenzburg-Bleichenrain-2.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2022 |
| Aavorstadt 31 (Lenzburg) | Doppelwohnhaus ([Q113060811](https://www.wikidata.org/wiki/Q113060811)) | putz, Wand #e6dcc8, Läden #2f5a35 | [Foto](https://commons.wikimedia.org/wiki/File:2022-Lenzburg-Aavorstadt-31-33.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2022 |
| Aavorstadt 37 (Lenzburg) | Wohnhaus (1845) ([Q113061905](https://www.wikidata.org/wiki/Q113061905)) | putz, Wand #d8a593, Läden #8d8a84, Sockel #bdb5a3 | [Foto](https://commons.wikimedia.org/wiki/File:2022-Lenzburg-Aavorstadt-37.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2022 |
| Lagerstrasse 1 (Brugg) | Stiftung Historisches Erbe der SBB ([Q155336](https://www.wikidata.org/wiki/Q155336)) | industrie, Wand #d6d8da | [Foto](https://commons.wikimedia.org/wiki/File:17_FFS_Historic_Brugg_250617.jpg) · NAC · CC BY-SA 4.0 · 2017 |
| Laurstrasse 10 (Brugg) | Schweizer Bauernverband ([Q2256617](https://www.wikidata.org/wiki/Q2256617)) | putz, Wand #ebe2d0 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_des_Schweizer_Bauern.jpg) · Brinkley · CC BY-SA 4.0 · 2017 |
| Klosterzelgstrasse 2 (Brugg) | Ehemals Höhere Technische Lehranstalt ([Q19362401](https://www.wikidata.org/wiki/Q19362401)) | modern, Wand #b9ddd8 | [Foto](https://commons.wikimedia.org/wiki/File:Windisch_Fachhochschule.jpg) · Voyager · CC BY-SA 3.0 · 2010 |
| Hauptstrasse 12 (Brugg) | Ehemalige Alte Post ([Q29575826](https://www.wikidata.org/wiki/Q29575826)) | gruenderzeit, Wand #e4dfcf, Sockel #c0bca8 | [Foto](https://commons.wikimedia.org/wiki/File:Brugg_Alte_Post.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Spiegelgasse 9 (Brugg) | Ehemalige Färberei ([Q29575827](https://www.wikidata.org/wiki/Q29575827)) | altstadt, Wand #ece7e7, Läden #2f6e4c | [Foto](https://commons.wikimedia.org/wiki/File:Faerberei.jpg) · KGS Brugg · CC BY-SA 3.0 · 2015 |
| Schulthess-Allee 25 (Brugg) | Ehemaliges Salzhaus ([Q29575832](https://www.wikidata.org/wiki/Q29575832)) | putz, Wand #efeeea, Läden #1e1e1e | [Foto](https://commons.wikimedia.org/wiki/File:Salzhaus_in_Brugg.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2021 |
| Vorstadt 5 (Brugg) | Stadtbefestigung Brugg ([Q29575842](https://www.wikidata.org/wiki/Q29575842)) | stein, Wand #b8b2a4 | [Foto](https://commons.wikimedia.org/wiki/File:Brugg_Farbturm.JPG) · Paebi · CC BY-SA 3.0 · 2012 |
| Kirchgasse 8 (Brugg) | Frölichhaus ([Q29575844](https://www.wikidata.org/wiki/Q29575844)) | altstadt_laeden, Wand #e3c9c4, Läden #2d4038 | [Foto](https://commons.wikimedia.org/wiki/File:Froehlichhaus.jpg) · KGS Brugg · CC BY-SA 4.0 · 2017 |
| Stapferstrasse 2 (Brugg) | Postgebäude ([Q29575854](https://www.wikidata.org/wiki/Q29575854)) | buero, Wand #e8e6e3 | [Foto](https://commons.wikimedia.org/wiki/File:Postgebaeude_stapferstrasse.jpg) · KGS Brugg · CC BY-SA 4.0 · 2017 |
| Rathausplatz 4 (Brugg) | Haus ([Q29575859](https://www.wikidata.org/wiki/Q29575859)) | altstadt, Wand #eeedea, Läden #a2a9b5 | [Foto](https://commons.wikimedia.org/wiki/File:Rathausplatz_4_Brugg.jpg) · KGS Brugg · CC BY-SA 4.0 · 2015 |
| Laurstrasse 6 (Brugg) | Schilplin-Haus ([Q29575863](https://www.wikidata.org/wiki/Q29575863)) | putz, Wand #d2745a, Läden #9c9c94 | [Foto](https://commons.wikimedia.org/wiki/File:Schilplinhaus.jpg) · KGS Brugg · CC BY-SA 4.0 · 2015 |
| Hauptstrasse 3 (Brugg) | Stadthaus mit Pavillon ([Q29575867](https://www.wikidata.org/wiki/Q29575867)) | putz, Wand #e6cc7c, Läden #a5a8a6 | [Foto](https://commons.wikimedia.org/wiki/File:Brugg_Stadthaus02.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Spitalrain 7 (Brugg) | Städtisches Bürgerasyl ([Q29575868](https://www.wikidata.org/wiki/Q29575868)) | putz, Wand #dcc79f, Läden #2a4a35 | [Foto](https://commons.wikimedia.org/wiki/File:Buergerasyl_brugg.jpg) · KGS Brugg · CC BY-SA 4.0 · 2017 |
| Museumstrasse 6 (Brugg) | Stapfer-Schulhaus ([Q29575871](https://www.wikidata.org/wiki/Q29575871)) | putz, Wand #dcc185, Sockel #d6d3c8 | [Foto](https://commons.wikimedia.org/wiki/File:Stapferschulhaus.jpg) · KGS Brugg · CC BY-SA 4.0 · 2015 |
| Storchengasse 1 (Brugg) | Storchenturm ([Q29575873](https://www.wikidata.org/wiki/Q29575873)) | stein, Wand #aca89c, Läden #1e1e1e | [Foto](https://commons.wikimedia.org/wiki/File:Brugg_Storchenturm.JPG) · Paebi · CC BY-SA 3.0 · 2012 |
| Hauptstrasse 21 (Brugg) | Zulauf-Haus ([Q29575876](https://www.wikidata.org/wiki/Q29575876)) | altstadt_laeden, Wand #efecea, Läden #33473d | [Foto](https://commons.wikimedia.org/wiki/File:Zulauf_haus.jpg) · KGS Brugg · CC BY-SA 4.0 · 2017 |
| Hauptstrasse 30 (Brugg) | Zum Pfauen ([Q29575877](https://www.wikidata.org/wiki/Q29575877)) | altstadt_laeden, Wand #e6e2d8 | [Foto](https://commons.wikimedia.org/wiki/File:Brugg_zum_Pfauen.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Hauptstrasse 48 (Brugg) | Zum Roten Bären ([Q29575879](https://www.wikidata.org/wiki/Q29575879)) | altstadt, Wand #f0f0ee | [Foto](https://commons.wikimedia.org/wiki/File:Brugg_Hauptstr48.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Hauptstrasse 23 (Brugg) | Zum Scharfen Eck ([Q29575882](https://www.wikidata.org/wiki/Q29575882)) | altstadt, Wand #eeedea | [Foto](https://commons.wikimedia.org/wiki/File:Zum_Scharfen_Eck.jpg) · KGS Brugg · CC BY-SA 3.0 · 2015 |
| Schloss 1 (Interlaken) | Kloster Interlaken ([Q1775392](https://www.wikidata.org/wiki/Q1775392)) | putz, Wand #efeeea, Läden #2f6a4c | [Foto](https://commons.wikimedia.org/wiki/File:2011-07-21-Interlaken_(Foto_Dietrich_Michael_Weidmann)_047.JPG) · Dietrich Michael Weidmann · CC BY-SA 3.0 · 2011 |
| Höheweg 117 (Interlaken) | Kiosk ([Q29673892](https://www.wikidata.org/wiki/Q29673892)) | holz_dunkel, Wand #6b4f3a | [Foto](https://commons.wikimedia.org/wiki/File:Kiosk_H%C3%B6heweg.JPG) · Westernbuddha · CC BY-SA 3.0 · 2014 |
| Höheweg 46 (Interlaken) | Wohnhaus (um 1500/1907) ([Q126301146](https://www.wikidata.org/wiki/Q126301146)) | holz_hell, Wand #e2d6c0, Läden #2e5a3c | [Foto](https://commons.wikimedia.org/wiki/File:H%C3%B6heweg_46_in_Interlaken.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Lindenallee 56 (Interlaken) | Einfamilienhaus (1911) ([Q126301150](https://www.wikidata.org/wiki/Q126301150)) | holz_dunkel, Wand #66473a, Läden #b2c290, Sockel #f2f0e8 | [Foto](https://commons.wikimedia.org/wiki/File:CH-BE-Wohnhaus_-_Lindenallee_56_-_Interlaken_(3).jpg) · Rectilinium · CC BY-SA 4.0 · 2024 |
| Kanalpromenade 34 (Interlaken) | Wohnhaus Bel-Air (um 1870/80) ([Q126300381](https://www.wikidata.org/wiki/Q126300381)) | holz_hell, Wand #dcb08a, Läden #486a4e, Sockel #efefeb | [Foto](https://commons.wikimedia.org/wiki/File:Kanalpromenade_34,_Interlaken._Wohnhaus_%22Bel_Air%22.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2017 |
| Neugasse 9 (Interlaken) | Wohnhaus mit Laden (um 1890/1895) ([Q126301156](https://www.wikidata.org/wiki/Q126301156)) | gruenderzeit, Wand #f0e0c8, Läden #2f5f3a | [Foto](https://commons.wikimedia.org/wiki/File:CH-BE-Wohnhaus_-_Neugasse_9_-_Interlaken_(2b).jpg) · Rectilinium · CC BY-SA 4.0 · 2024 |
| Rue de la Porcelaine 11 (Nyon) | Ehemalige Porzellanfabrik ([Q29891291](https://www.wikidata.org/wiki/Q29891291)) | romand, Wand #d4c8be, Läden #a8b3c0 | [Foto](https://commons.wikimedia.org/wiki/File:Ancienne_porcelainerie_de_Nyon.jpg) · DarDarCH · CC BY-SA 4.0 · 2020 |
| Place du Marché 1 (Nyon) | Haus ([Q29891304](https://www.wikidata.org/wiki/Q29891304)) | laube, Wand #ecebe6, Läden #67706a | [Foto](https://commons.wikimedia.org/wiki/File:Immeuble,_angle_Place_du_March%C3%A9_et_Grand-Rue_(Nyon).jpg) · DarDarCH · CC BY-SA 4.0 · 2020 |
| Rue Delafléchère 1 (Nyon) | Haus ([Q29891305](https://www.wikidata.org/wiki/Q29891305)) | romand, Wand #ecece8, Läden #2b6a7c | [Foto](https://commons.wikimedia.org/wiki/File:Immeuble,_Rue_Delafl%C3%A9ch%C3%A8re_1_(Nyon).jpg) · DarDarCH · CC BY-SA 4.0 · 2020 |
| Rue de Rive 53 (Nyon) | Caesar Turm ([Q29891319](https://www.wikidata.org/wiki/Q29891319)) | stein, Wand #dccfb2 | [Foto](https://commons.wikimedia.org/wiki/File:Nyon,_Tour_C%C3%A9sar.jpg) · Leemburg-CH · CC BY-SA 4.0 · 2017 |
| Lagerstrasse 9 (Herzogenbuchsee) | Bahnhof Herzogenbuchsee ([Q5846371](https://www.wikidata.org/wiki/Q5846371)) | putz, Wand #e6dec4, Läden #3b4038 | [Foto](https://commons.wikimedia.org/wiki/File:Herzogenbuchsee_railway_station.jpg) · Martin Rechsteiner · CC0 · 2017 |
| Kirchgasse 1 (Herzogenbuchsee) | Gasthof Kreuz ([Q19362601](https://www.wikidata.org/wiki/Q19362601)) | putz, Wand #ecebe6, Läden #3a5e4a | [Foto](https://commons.wikimedia.org/wiki/File:Herzogenbuchsee_Zum_Kreuz_3.jpg) · Ginkgo · CC BY 3.0 · 2011 |
| Lagerstrasse 14 (Herzogenbuchsee) | Poststelle Herzogenbuchsee ([Q101005981](https://www.wikidata.org/wiki/Q101005981)) | putz, Wand #e8cfa6, Sockel #c4c2b0 | [Foto](https://commons.wikimedia.org/wiki/File:Post_office_Lagerstrasse_14_Herzogenbuchsee.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Bernstrasse 2 (Herzogenbuchsee) (Herzogenbuchsee) | Gemeindehaus ([Q117054032](https://www.wikidata.org/wiki/Q117054032)) | putz, Wand #f0efea, Läden #2c4f3e | [Foto](https://commons.wikimedia.org/wiki/File:2011-11-30-Mezlando_(Foto_Dietrich_Michael_Weidmann)_122.JPG) · Dietrich Michael Weidmann · CC BY-SA 3.0 · 2011 |
| Schlyffiweg 2 (Herzogenbuchsee) | Bauernhaus (1786) ([Q132716984](https://www.wikidata.org/wiki/Q132716984)) | riegel, Wand #ebe8e0 | [Foto](https://commons.wikimedia.org/wiki/File:Bauernhaus_Schlyffiweg_2_Nieder%C3%B6nz.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Aeschistrasse 16 (Herzogenbuchsee) | Schürchhaus (1900) in Niederönz ([Q132716987](https://www.wikidata.org/wiki/Q132716987)) | riegel, Wand #e9e8e2, Läden #2f5c4e | [Foto](https://commons.wikimedia.org/wiki/File:Sch%C3%BCrchhaus-02_Aeschistrasse_16_Nieder%C3%B6nz.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Zürichstrasse 2 (Herzogenbuchsee) | Hotel Sonne (1762) ([Q140730140](https://www.wikidata.org/wiki/Q140730140)) | putz, Wand #eee2c2, Läden #7f8670 | [Foto](https://commons.wikimedia.org/wiki/File:2011-11-30-Mezlando_(Foto_Dietrich_Michael_Weidmann)_116.JPG) · Dietrich Michael Weidmann · CC BY-SA 3.0 · 2011 |
| Niedermattweg 3 (Herzogenbuchsee) | Wohngebäude (1987/1988) ([Q140773014](https://www.wikidata.org/wiki/Q140773014)) | modern, Wand #c9c6be | [Foto](https://commons.wikimedia.org/wiki/File:Betonschalen-Wohngeb%C3%A4ude_Niedermattweg_3_Ober%C3%B6nz.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Bahnhofstrasse 19 (Herzogenbuchsee) | Wohnhaus (um 1870) ([Q140775892](https://www.wikidata.org/wiki/Q140775892)) | gruenderzeit, Wand #d8d2c0, Läden #cac5b8 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Bahnhofstrasse_19_Herzogenbuchsee.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Bernstrasse 23 (Herzogenbuchsee) | Wohnstock (um 1795) ([Q140794375](https://www.wikidata.org/wiki/Q140794375)) | putz, Wand #e6cfa4, Läden #2c5242, Sockel #bcb8a8 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnstock_Bernstrasse_23_Herzogenbuchsee.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Bahnhofstrasse 14 (Herzogenbuchsee) (Herzogenbuchsee) | Villa (um 1870) ([Q140795353](https://www.wikidata.org/wiki/Q140795353)) | gruenderzeit, Wand #ece4c8, Läden #1f4a40, Sockel #b8b6a0 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Bahnhofstrasse_14_Herzogenbuchsee.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Bahnhofstrasse 25 (Herzogenbuchsee) | Villa (nach 1860) ([Q140795595](https://www.wikidata.org/wiki/Q140795595)) | gruenderzeit, Wand #e6eaec, Sockel #b6b4a2 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_02_Bahnhofstrasse_25_Herzogenbuchsee.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Seftigenstrasse 118 (Belp) | Schloss Oberried mit Dependenzen ([Q1030112](https://www.wikidata.org/wiki/Q1030112)) | putz, Wand #ecece8, Läden #7d8ea2 | [Foto](https://commons.wikimedia.org/wiki/File:Campagna_Oberried01843.jpg) · WillYs Fotowerkstatt · CC BY 3.0 · 2011 |
| Rubigenstrasse 35 (Belp) | Neues Schloss ([Q1980394](https://www.wikidata.org/wiki/Q1980394)) | putz, Wand #f2f2ee, Läden #35574f | [Foto](https://commons.wikimedia.org/wiki/File:Belp_neues_Schloss_2.jpg) · WillYs Fotowerkstatt · CC BY-SA 3.0 · 2013 |
| Dorfstrasse 34a (Belp) | Ehemaliges Ofen- und Waschhaus ([Q113112154](https://www.wikidata.org/wiki/Q113112154)) | putz, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Belp_-_Dorfstrasse_34a.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Dorfstrasse 36 (Belp) | Ehemaliges Schulhaus (1759) ([Q113112249](https://www.wikidata.org/wiki/Q113112249)) | riegel, Wand #f0f0ec | [Foto](https://commons.wikimedia.org/wiki/File:Belp_-_Dorfstrasse_36.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Dorfstrasse 32a (Belp) | Pfrundspeicher (1748) ([Q139922272](https://www.wikidata.org/wiki/Q139922272)) | putz, Wand #efefea, Läden #b0363a | [Foto](https://commons.wikimedia.org/wiki/File:Belp_-_Dorfstrasse_32a.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Dorfstrasse 57 (Belp) | Herrenstock (1809) ([Q139922550](https://www.wikidata.org/wiki/Q139922550)) | putz, Wand #ece6d6, Läden #a3342a | [Foto](https://commons.wikimedia.org/wiki/File:Belp_-_Dorfstrasse_57.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Seftigenstrasse 45 (Belp) | Lindenhofgut (um 1800) ([Q139939444](https://www.wikidata.org/wiki/Q139939444)) | putz, Wand #f0eee4, Läden #2c5a46 | [Foto](https://commons.wikimedia.org/wiki/File:Lindenhofgut_Seftigenstrasse_49_Belp.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Käsereistrasse 1 (Belp) | Bauernhaus (um 1830/40) ([Q140039687](https://www.wikidata.org/wiki/Q140039687)) | riegel_dunkel, Wand #e6e3da, Läden #2e5a3e | [Foto](https://commons.wikimedia.org/wiki/File:Belp_-_K%C3%A4sereistrasse_1.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Käsereistrasse 1b (Belp) | Speicher (1751) ([Q140041356](https://www.wikidata.org/wiki/Q140041356)) | holz_dunkel, Wand #76563e | [Foto](https://commons.wikimedia.org/wiki/File:Belp_-_K%C3%A4sereistrasse_1b.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Bahnhofstrasse 1 (Belp) | Wohn- und Geschäftshaus (um 1811) ([Q140048431](https://www.wikidata.org/wiki/Q140048431)) | putz, Wand #efefea, Läden #3a3d3e | [Foto](https://commons.wikimedia.org/wiki/File:Belp_-_Bahnhofstrasse_1.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Rubigenstrasse 16 (Belp) | Wohn- und Geschäftshaus (1880) ([Q140059691](https://www.wikidata.org/wiki/Q140059691)) | riegel, Wand #eceeec, Läden #9ab0bc | [Foto](https://commons.wikimedia.org/wiki/File:Belp_-_Rubigenstrasse_16.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Promenade 43 (Davos) | Alte Post ([Q29784676](https://www.wikidata.org/wiki/Q29784676)) | putz, Wand #c5c0b8, Sockel #9a9088 | [Foto](https://commons.wikimedia.org/wiki/File:DavosPost.jpg) · Global Fish · CC BY-SA 4.0 · 2025 |
| Avenue de la Gare 6 (Martigny) | Museum der Erdwissenschaften ([Q27485044](https://www.wikidata.org/wiki/Q27485044)) | gruenderzeit, Wand #e3c79f, Sockel #a9adb0 | [Foto](https://commons.wikimedia.org/wiki/File:Martigny_-_Avenue_de_la_Gare_6.jpg) · Tiia Monto · CC BY-SA 4.0 · 2019 |
| Rue Marc Morand 13 (Martigny) | Hotel Clerc ([Q29892276](https://www.wikidata.org/wiki/Q29892276)) | hotel, Wand #eaebe8, Läden #65676b | [Foto](https://commons.wikimedia.org/wiki/File:H%C3%B4tel_Clerc_2013-09-29_13-36-03.jpg) · vaquins · CC BY-SA 3.0 · 2013 |
| Grand-Rue 54 (Morges) | Gebäude ([Q3278626](https://www.wikidata.org/wiki/Q3278626)) | sandstein, Wand #c4b3a5, Sockel #a3826e | [Foto](https://commons.wikimedia.org/wiki/File:Morges_-_Mus%C3%A9e_Alexis_Forel_01.jpg) · Pymouss · CC BY-SA 3.0 · 2011 |
| Grand-Rue 83 (Morges) (Morges) | Ehemaliges Haus Redard ([Q29891196](https://www.wikidata.org/wiki/Q29891196)) | altstadt_laeden, Wand #cfcfc8 | [Foto](https://commons.wikimedia.org/wiki/File:Ancienne_Maison_Redard.jpg) · Stedewa · CC BY-SA 4.0 · 2018 |
| Rue Docteur-Yersin 1 (Morges) | Maison de Seigneux ([Q29891221](https://www.wikidata.org/wiki/Q29891221)) | putz, Wand #ebe3d2, Läden #cfccc4 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_de_Seigneux.jpg) · Stedewa · CC BY-SA 4.0 · 2018 |
| Place Saint-Louis 2 (Morges) | Gericht ([Q29891228](https://www.wikidata.org/wiki/Q29891228)) | romand, Wand #e2e2df, Läden #aeb0ad | [Foto](https://commons.wikimedia.org/wiki/File:Ancien_tribunal_du_district_de_Morges.jpg) · Stedewa · CC BY-SA 4.0 · 2018 |
| Brauereiweg 1 (Worb) | Brauerei Albert Egger ([Q1999697](https://www.wikidata.org/wiki/Q1999697)) | industrie, Wand #d9d9d4, Sockel #7d8086 | [Foto](https://commons.wikimedia.org/wiki/File:Brauerei_Albert_Egger.JPG) · Onderwijsgek · CC BY-SA 3.0 nl · 2010 |
| Bahnhofstrasse 3 (Worb) | Altes Sekundarschulhaus (1908) ([Q115224670](https://www.wikidata.org/wiki/Q115224670)) | putz, Wand #d3c2ad, Sockel #a2957c | [Foto](https://commons.wikimedia.org/wiki/File:2014-Worb-Schulhaus-Zentrum.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2014 |
| Bahnhofstrasse 5 (Worb) | Turnhalle (1921) ([Q115225547](https://www.wikidata.org/wiki/Q115225547)) | putz, Wand #c2b8ac, Läden #d8dad6, Sockel #8a897e | [Foto](https://commons.wikimedia.org/wiki/File:Worb_Bahnhofstrasse_5.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Enggisteinstrasse 4 (Worb) | Pfarrhaus (1889/90) ([Q115226651](https://www.wikidata.org/wiki/Q115226651)) | putz, Wand #d9c3ba, Läden #586552 | [Foto](https://commons.wikimedia.org/wiki/File:Worb_Enggisteinstrasse_4_Pfarrhaus.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Enggisteinstrasse 4a (Worb) | Pfarrstöckli (1. Hälfte 19. Jahrhundert) ([Q115226946](https://www.wikidata.org/wiki/Q115226946)) | riegel, Wand #e8eaea, Läden #34403a | [Foto](https://commons.wikimedia.org/wiki/File:Worb_Enggisteinstrasse_4a_Pfarrst%C3%B6ckli.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Enggisteinstrasse 3 (Worb) | Gasthof Löwen (1744–1746) ([Q115227326](https://www.wikidata.org/wiki/Q115227326)) | putz, Wand #eceae4, Läden #2f3f2a | [Foto](https://commons.wikimedia.org/wiki/File:2014-Worb-Loewen.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2014 |
| Enggisteinstrasse 8 (Worb) | Wohnhaus (1870) ([Q115255748](https://www.wikidata.org/wiki/Q115255748)) | putz, Wand #b3b1aa, Läden #635040 | [Foto](https://commons.wikimedia.org/wiki/File:Worb_Enggisteinstrasse_8.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Enggisteinstrasse 7 (Worb) | Villa (1913) ([Q115256719](https://www.wikidata.org/wiki/Q115256719)) | putz, Wand #c8b68f, Sockel #a19e92 | [Foto](https://commons.wikimedia.org/wiki/File:Worb_Enggisteinstrasse_7.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Klostermühlestrasse 16 (Einsiedeln) | Haus Klostermühle ([Q29881487](https://www.wikidata.org/wiki/Q29881487)) | putz, Wand #d8d9d2 | [Foto](https://commons.wikimedia.org/wiki/File:Klosterm%C3%BChle.4223.JPG) · Chris.urs-o · CC BY-SA 4.0 · 2014 |
| Schwanenstrasse 29 (Einsiedeln) | Haus Tulipan ([Q29881491](https://www.wikidata.org/wiki/Q29881491)) | backstein, Wand #a14e38, Sockel #6f6c62 | [Foto](https://commons.wikimedia.org/wiki/File:Tulipan.4210.JPG) · Chris.urs-o · CC BY-SA 4.0 · 2014 |
| Via Vincenzo Vela 16 (Mendrisio) | Haus Croci ([Q29527371](https://www.wikidata.org/wiki/Q29527371)) | mediterran, Wand #dcbb85, Läden #c6c6c8 | [Foto](https://commons.wikimedia.org/wiki/File:Casa_Croci_(Mendrisio).jpg) · WPestana · CC BY-SA 3.0 · 2011 |
| Via Pontico Virunio 6 (Mendrisio) | Palazzo Pollini ([Q29527393](https://www.wikidata.org/wiki/Q29527393)) | mediterran, Wand #dbc0ae | [Foto](https://commons.wikimedia.org/wiki/File:Palazzo_Pollini_I_(Mendrisio).jpg) · WPestana · CC BY-SA 3.0 · 2011 |
| Via Alfonso Turconi 25 (Mendrisio) | Hospiz der Heiligen Jungfrau (Turconi-Palast / Architekturakademie) ([Q29884523](https://www.wikidata.org/wiki/Q29884523)) | mediterran, Wand #d9bf78, Sockel #a8a9a5 | [Foto](https://commons.wikimedia.org/wiki/File:Palazzo_Turconi_Mendrisio.jpg) · Civvì · CC BY-SA 4.0 · 2020 |
| Bernstrasse 26 (Münsingen) | Gasthof Bären ([Q29673585](https://www.wikidata.org/wiki/Q29673585)) | holz_dunkel, Wand #5e3f28, Sockel #eeece6 | [Foto](https://commons.wikimedia.org/wiki/File:Muensingen_Wynhus_Baeren_2.jpg) · WillYs Fotowerkstatt · CC BY-SA 3.0 · 2013 |
| Schlossstrasse 15 (Münsingen) | Ehemalige Orangerie (1775) ([Q132083408](https://www.wikidata.org/wiki/Q132083408)) | putz, Wand #ecebe8, Läden #22545e | [Foto](https://commons.wikimedia.org/wiki/File:Ehemalige_Orangerie_Schlossstrasse_15_M%C3%BCnsingen.jpg) · Urs Schönholzer · CC BY 4.0 · 2026 |
| Bahnhofplatz 1 (Brig) | Bahnhof Brig ([Q2082964](https://www.wikidata.org/wiki/Q2082964)) | putz, Wand #e6e3d9, Sockel #8e9298 | [Foto](https://commons.wikimedia.org/wiki/File:Bahnhof_Brig_2022-09-30_02.jpg) · Leonhard Lenz · CC0 · 2022 |
| Bahnhofstrasse 9a (Brig) | World Nature Forum ([Q140199041](https://www.wikidata.org/wiki/Q140199041)) | modern, Wand #cecccb | [Foto](https://commons.wikimedia.org/wiki/File:World_Nature_Forum_Naters_2022-09-30_01.jpg) · Leonhard Lenz · CC0 · 2022 |
| Schlossweg 1 (Uster) | Schloss Uster ([Q685261](https://www.wikidata.org/wiki/Q685261)) | putz, Wand #efe8d6, Läden #56684f | [Foto](https://commons.wikimedia.org/wiki/File:Das_%27Schloss%27_in_Uster,_Ansicht_von_der_Burgstrasse_2012-11-14_13-31-24_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2012 |
| Industriestrasse 1a (Uster) | Bahnhof Uster mit zwei Lokremisen ([Q29574267](https://www.wikidata.org/wiki/Q29574267)) | industrie, Wand #e2c88e | [Foto](https://commons.wikimedia.org/wiki/File:Bahnhof_Uster_mit_zwei_Lok-Remisen_2011-08-07_14-47-42_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Gerichtsstrasse 17 (Uster) | Bezirksgebäude ([Q29933172](https://www.wikidata.org/wiki/Q29933172)) | putz, Wand #bdbcb6 | [Foto](https://commons.wikimedia.org/wiki/File:Bezirksgeb%C3%A4ude_Kulturg%C3%BCter_2397.jpg) · Ponte1112 · CC BY-SA 3.0 · 2013 |
| Florastrasse 18 (Uster) | Ehemalige Fabrikantenvilla Trüb / Grunholzer / Zangger ([Q29933176](https://www.wikidata.org/wiki/Q29933176)) | gruenderzeit, Wand #cfa3a2, Läden #4a6f8c | [Foto](https://commons.wikimedia.org/wiki/File:Uster_Florastr18.JPG) · Paebi · CC BY-SA 3.0 · 2010 |
| Florastrasse 26 (Uster) | Kinderkrippe ([Q29933178](https://www.wikidata.org/wiki/Q29933178)) | putz, Wand #eceeed, Läden #3d5a48 | [Foto](https://commons.wikimedia.org/wiki/File:Kulturg%C3%BCter_2384.JPG) · Ponte1112 · CC BY-SA 3.0 de · 2013 |
| Hasenbühlstrasse 10 (Uster) | Primarschulanlage Hasenbühl ([Q29933183](https://www.wikidata.org/wiki/Q29933183)) | putz, Wand #dfcdbd, Sockel #d0b791 | [Foto](https://commons.wikimedia.org/wiki/File:Uster_-_Hasenb%C3%BChlstrasse_2011-09-02_13-00-54.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |

## Livegang 39 (15.12.2026)

- Beide Live-Branches stehen auf d5b6165: Runde 15 Teil 1 und 2 mit 226 Fassaden aus Wikidata-Objekten (Kantonshauptorte, Burgdorf, Langenthal, Sursee, Kreuzlingen). Dazu kommen 23 Berner Namen, die jetzt ohne Postleitzahl geschrieben sind.
- Geändert sind nur Stildaten (`stil/kantone/*.json`, `media/stil.json`). Kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` mit 4356 Wahrzeichen.
- Live-Test in Burgdorf beim Pfarrhaus Kirchbühl 26:
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler;
  - Objektdateien mit Status 200;
  - 21 von 22 Luftbildern über den Hintergrundweg.
- Die Ortsanzeige nennt «Kirchbühl 26».

## Fassaden aus Wikidata-Objekten, fünfzehnte Runde, Teil 2: Burgdorf, Langenthal, Sursee, Kreuzlingen (15.12.2026)

Gleiches Verfahren wie in Teil 1. Burgdorf ist im Berner Bauinventar dicht mit Bildern erfasst. Zwei Hilfsagenten haben die Burgdorfer Bögen nach denselben Regeln abgelesen wie in Bern und Biel. Stichproben habe ich selbst geprüft (Rütschelengasse 10 und 12, Kirchbühl 26, Kreuzgraben 4, Hofstatt 1, Gotthelfstrasse 20 und 46, Kornhausgasse 13a); sie stimmen. Langenthal, Sursee und Kreuzlingen habe ich selbst abgelesen.

| Ort | Objekte | freies Bild | Adresse bestätigt | Kandidaten | Fotos geliefert | eingetragen |
|---|---|---|---|---|---|---|
| Burgdorf | 324 | 257 | 224 | 203 | 173 | 138 |
| Langenthal | 7 | 6 | 6 | 6 | 3 | 2 |
| Sursee | 14 | 8 | 7 | 4 | 4 | 1 |
| Kreuzlingen | 148 | 79 | 28 | 25 | 23 | 16 |

- **Burgdorf, weggelassen beim Ablesen:**
  - Häuser mit verschiedenfarbigen Nachbarn, bei denen nicht klar ist, welches gemeint ist; Collagen; Gassenansichten.
  - Flachsspinnerei (Fabrikareal), Kirchliches Zentrum Neumatt, Freibad, Kesselhaus, Technikum und Gymnasium (Ausschnitte oder Fernsichten), Häuser hinter Bäumen.
- **Von mir zurückgenommen (11):** Friedeggstrasse 5 (Gegenlicht), Hohengasse 41 (Fahne, dunkle Gasse), Kantonalbank (stark nachbearbeitetes Foto), Siedlung Lerchenbühl (Collage), Chalet Heiniger (Turm und Holzflügel verschieden), ein Haus mit unklarem Licht, ein Glaskiosk, zwei Schuppen aus gemischten Materialien, die ehemalige Abdankungshalle und ein Haus, bei dem Gelb oder Weiss offen blieb.
- **Gleiche Spielhäuser:** In der Altstadt bilden mehrmals zwei Häuser ein Spielhaus: Hohengasse 35/37, Schmiedengasse 1/3, 9/11 und 13/15, Metzgergasse 17/19. Eingetragen ist jeweils die tiefere Nummer.
- **Langenthal und Sursee:** Kaufhaus, Kirche Maria Königin und die reformierte Kirche ohne geliefertes Foto. Gasthof Bären (Strassenansicht), Kapuzinerkloster, Museum Sankturbanhof (Glasbau) und Hexenturm (Fernsicht) weggelassen.
- **Kreuzlingen:** Viele Wikidata-Objekte im Rechteck liegen in Konstanz und fallen bei der amtlichen Schweizer Adresse heraus. Weggelassen: Kirchen, Stift, die Bahnhöfe (Bahnsteig, Kiosk vor dem Gebäude) und zwei Objekte ohne geliefertes Foto.
- **Farben:** genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 157 neue Einträge in den Kantonsdateien BE, LU und TG.
  - Landesweit sind es jetzt 4356 Wahrzeichen auf Spielgebäuden.
  - Gegenüber Teil 1: 157 neu, 0 geändert, 0 entfallen.
  - Kein neuer Eintrag überlappt einen anderen mehr als zu 80 %; höchstens 66 %.
  - Unverändert 720 automatisch erkannte Kirchen.
- **Sichtprüfung** (lokal, vorher und nachher, Pfarrhaus Kirchbühl 26 und Pferdestall Kreuzgraben 4 in Burgdorf, Römerburg in Kreuzlingen): 0 Seitenfehler. Die Schilder nennen jetzt die neuen Häuser.

| Adresse | Wikidata-Objekt | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Hohengasse 35 (Burgdorf) | Haus zum Ochsen ([Q19362550](https://www.wikidata.org/wiki/Q19362550)) | laube, Wand #9a9d8c | [Foto](https://commons.wikimedia.org/wiki/File:Burgdorf_Haus_zum_Ochsen.jpg) · WillYs Fotowerkstatt · CC BY 3.0 · 2011 |
| Kreuzgraben 2 (Burgdorf) | Villa Roth ([Q19362555](https://www.wikidata.org/wiki/Q19362555)) | putz, Wand #eceae2 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Roth_Burgdorf_Oct_2011.jpg) · WWHenderson20 · CC BY-SA 3.0 · 2011 |
| Bahnhofstrasse 14 (Burgdorf) | Wohn- und Geschäftshaus (1914/1916) ([Q126363113](https://www.wikidata.org/wiki/Q126363113)) | putz, Wand #cfae5a | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernBahnhofstr14.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Friedeggstrasse 3 (Burgdorf) | Wohn- und Geschäftshaus (1903) ([Q126363115](https://www.wikidata.org/wiki/Q126363115)) | gruenderzeit, Wand #e3ded0 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernFriedegg3.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Lyssachstrasse 12 (Burgdorf) | Wohn- und Geschäftshaus (1903) ([Q126363123](https://www.wikidata.org/wiki/Q126363123)) | putz, Wand #d5b889, Läden #5d7a5a | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernLyssach12.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Schmiedengasse 17 (Burgdorf) | Wohn- und Geschäftshaus (1867) ([Q126363125](https://www.wikidata.org/wiki/Q126363125)) | altstadt_laeden, Wand #b3b49f, Läden #7f9580 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernSchmieden17.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Lyssachstrasse 11 (Burgdorf) | Wohn- und Geschäftshaus / Jugendgericht (1849) ([Q126363128](https://www.wikidata.org/wiki/Q126363128)) | putz, Wand #ecece6, Läden #3f7f58, Sockel #8e8a7a | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernLyssach11.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Schmiedengasse 13 (Burgdorf) | Wohn- und Gewerbehaus (1706/1708) ([Q126363134](https://www.wikidata.org/wiki/Q126363134)) | altstadt_laeden, Wand #9c9a8e | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernSchmieden13.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Schmiedengasse 23 (Burgdorf) | Wohn- und Gewerbehaus (1867/1868) ([Q126363135](https://www.wikidata.org/wiki/Q126363135)) | altstadt_laeden, Wand #bcb8a0 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernSchmieden25.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Grünaustrasse 18 (Burgdorf) | Wohnhaus (1907) ([Q126363144](https://www.wikidata.org/wiki/Q126363144)) | gruenderzeit, Wand #f2f1e8, Läden #234538 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernGr%C3%BCnau18.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Grünaustrasse 24 (Burgdorf) | Wohnhaus (1900) ([Q126363145](https://www.wikidata.org/wiki/Q126363145)) | putz, Wand #f2eedb, Läden #2d5a3a | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernGr%C3%BCnau24.png) · Idohl · CC BY-SA 4.0 · 2020 |
| Hofstatt 9 (Burgdorf) | Wohnhaus (1572) ([Q126363147](https://www.wikidata.org/wiki/Q126363147)) | altstadt, Wand #d8d6cc, Läden #2c5a42 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernHofstatt9.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Hohengasse 39 (Burgdorf) | Wohnhaus (1818/1820) ([Q126363157](https://www.wikidata.org/wiki/Q126363157)) | laube, Wand #aab09f | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernHohen39.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Hohengasse 43 (Burgdorf) | Wohnhaus (1855/1858) ([Q126363160](https://www.wikidata.org/wiki/Q126363160)) | laube, Wand #a6a48e | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernHohen43.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Pfisterngasse 17 (Burgdorf) | Wohnhaus (1867/1868) ([Q126363212](https://www.wikidata.org/wiki/Q126363212)) | altstadt_laeden, Wand #a8b19c, Läden #245046, Sockel #c3c6c2 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernSchmieden18.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Schmiedengasse 9 (Burgdorf) | Wohnhaus (1706/1708) ([Q126363227](https://www.wikidata.org/wiki/Q126363227)) | laube, Wand #a3a597 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernSchmieden9.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Lyssachstrasse 14 (Burgdorf) | Wohnhaus mit Gewerbe (1927) ([Q126363241](https://www.wikidata.org/wiki/Q126363241)) | putz, Wand #a3ad98, Läden #2e5c48 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernLyssach14.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Lyssachstrasse 15 (Burgdorf) | Wohnhaus mit Laden (1873) ([Q126363246](https://www.wikidata.org/wiki/Q126363246)) | putz, Wand #e6e6e0, Läden #2a5545 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernLyssach15.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Pfisterngasse 13 (Burgdorf) | Wohnhaus mit Laden (1866) ([Q126363248](https://www.wikidata.org/wiki/Q126363248)) | altstadt_laeden, Wand #b8b6a0, Läden #3d6b4c | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernSchmieden14.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Pfisterngasse 21 (Burgdorf) | Wohnhaus mit Laden (1867) ([Q126363249](https://www.wikidata.org/wiki/Q126363249)) | altstadt_laeden, Wand #c6c2a8 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernSchmieden22.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Schmiedengasse 27 (Burgdorf) | Wohnhaus mit Laden (1866) ([Q126363251](https://www.wikidata.org/wiki/Q126363251)) | altstadt_laeden, Wand #b2ad97 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernSchmieden27.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Lyssachstrasse 10 (Burgdorf) | Villa / Alters- und Pflegeheim (1865) ([Q126363263](https://www.wikidata.org/wiki/Q126363263)) | putz, Wand #d6cda0, Läden #2d5a40 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernLyssach10.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Bahnhofstrasse 88 (Burgdorf) | Bürohaus mit Laden (1881/1882) ([Q126363304](https://www.wikidata.org/wiki/Q126363304)) | gruenderzeit, Wand #eceeec, Läden #9aa39c | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernBahnhhofstr88.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Húnyadigässli 4a (Burgdorf) | Cinéma Palace (1923) ([Q126363307](https://www.wikidata.org/wiki/Q126363307)) | putz, Wand #f3ead5 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernHunyadiPalace.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Grünaustrasse 20 (Burgdorf) | Doppelwohnhaus (1901) ([Q126363314](https://www.wikidata.org/wiki/Q126363314)) | putz, Wand #e0d9c0, Läden #2a5a4a | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernGr%C3%BCnau20-22.png) · Idohl · CC BY-SA 4.0 · 2020 |
| Hofstatt 6 (Burgdorf) | Ehemaliger Stock (Ende 18. Jh.) ([Q126363326](https://www.wikidata.org/wiki/Q126363326)) | putz, Wand #e6e6e0, Läden #8c4b32 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernHofstatt6.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Bahnhofstrasse 35 (Burgdorf) | Ehemaliges Postgebäude (1924/1925) ([Q126363337](https://www.wikidata.org/wiki/Q126363337)) | putz, Wand #e6e4da | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernBahnhhofstr35.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Lyssachstrasse 83 (Burgdorf) | Ehemaliges Verwaltungsgebäude der Gas- und Wasserversorgung (1911) ([Q126363341](https://www.wikidata.org/wiki/Q126363341)) | putz, Wand #bfd2d6 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernLyssach83.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Pestalozzistrasse 12a (Burgdorf) | Ehemaliges Waschhaus (um 1890) ([Q126363342](https://www.wikidata.org/wiki/Q126363342)) | holz_dunkel, Wand #8f5c3c, Läden #a3b3a3 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernPestalozzi12a.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Rütschelengasse 10 (Burgdorf) | Geschäftshaus (1870/1871) ([Q126363368](https://www.wikidata.org/wiki/Q126363368)) | sandstein, Wand #a0a491 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernR%C3%BCtschelen10.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Rütschelengasse 12 (Burgdorf) | Juvethaus (1840) ([Q126363376](https://www.wikidata.org/wiki/Q126363376)) | altstadt, Wand #aeae9a, Läden #2f644c | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernR%C3%BCtschelen12.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Kirchbühl 26 (Burgdorf) | Pfarrhaus (1727/1728) ([Q126363400](https://www.wikidata.org/wiki/Q126363400)) | putz, Wand #efefea, Läden #2e624c, Sockel #9e9e8a | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernKirchb26.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Kreuzgraben 4 (Burgdorf) | Pferdestall und Remise (1902/1903) ([Q126363402](https://www.wikidata.org/wiki/Q126363402)) | backstein, Wand #c7834f | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernKreugraben4Remise.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Hofstatt 1 (Burgdorf) | Restaurant Hofstatt (um 1850) ([Q126363406](https://www.wikidata.org/wiki/Q126363406)) | altstadt_laeden, Wand #b9af95, Läden #8ea4aa | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernHofstatt1.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Neuengasse 2 (Burgdorf) | Stöckli (1792) ([Q126363416](https://www.wikidata.org/wiki/Q126363416)) | riegel_dunkel, Wand #e8e6dc | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernNeuen2.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Lyssachstrasse 5 (Burgdorf) | Villa (1865/1866) ([Q126363433](https://www.wikidata.org/wiki/Q126363433)) | putz, Wand #bec5a5, Läden #7f8782 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernLyssach5.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Neuengasse 4 (Burgdorf) | Villa (kurz nach 1840) ([Q126363434](https://www.wikidata.org/wiki/Q126363434)) | putz, Wand #ecedeb, Sockel #8d927e | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernNeuen4.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Pestalozzistrasse 10 (Burgdorf) | Villa (1860) ([Q126363437](https://www.wikidata.org/wiki/Q126363437)) | putz, Wand #ece2bf, Läden #34454e | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernPestalozzi10.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Technikumstrasse 18 (Burgdorf) | Villa Jurablick (1902) ([Q126363443](https://www.wikidata.org/wiki/Q126363443)) | putz, Wand #f2f2ec, Läden #2f6250 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernTechStr18.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Technikumstrasse 6 (Burgdorf) | Villa Sonnegg (1893) ([Q126363447](https://www.wikidata.org/wiki/Q126363447)) | putz, Wand #ece8d8 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernTechStr6A.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Pfisterngasse 19 (Burgdorf) | Warenhaus (1868) ([Q126363451](https://www.wikidata.org/wiki/Q126363451)) | altstadt_laeden, Wand #aba58b | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernSchmieden20.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Kirchbühl 29 (Burgdorf) | Waschhaus (1827) ([Q126363452](https://www.wikidata.org/wiki/Q126363452)) | putz, Wand #eeeeea, Läden #2f5040 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernKirchb29.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Schmiedengasse 2 (Burgdorf) | Zunfthaus zu Pfistern (1814/1816) ([Q126363458](https://www.wikidata.org/wiki/Q126363458)) | altstadt_laeden, Wand #d0cdb5 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernSchmieden2.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Schmiedengasse 1 (Burgdorf) | Zunfthaus zu Schneidern / "Spanische Weinhalle" (1706/1707) ([Q127161504](https://www.wikidata.org/wiki/Q127161504)) | altstadt_laeden, Wand #a2a390 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernSchmieden1.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Metzgergasse 15 (Burgdorf) | Ehemaliges Niederspital ([Q19362547](https://www.wikidata.org/wiki/Q19362547)) | putz, Wand #e8e6da | [Foto](https://commons.wikimedia.org/wiki/File:Burgdorf_Niederspital_Frontseite.jpg) · WillYs Fotowerkstatt · CC BY 3.0 · 2011 |
| Hohengasse 4 (Burgdorf) | Grosshaus ([Q19362549](https://www.wikidata.org/wiki/Q19362549)) | altstadt, Wand #ece9dc, Sockel #bfae88 | [Foto](https://commons.wikimedia.org/wiki/File:Burgdorf_Grosshaus.jpg) · WillYs Fotowerkstatt · CC BY 3.0 · 2011 |
| Kirchbühl 18 (Burgdorf) | Wohn- und Geschäftshaus (1866) ([Q126363120](https://www.wikidata.org/wiki/Q126363120)) | altstadt, Wand #c0b99c, Läden #417c62 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernKirchb18.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Kirchbühl 3 (Burgdorf) | Wohn- und Geschäftshaus (um 1600) ([Q126363121](https://www.wikidata.org/wiki/Q126363121)) | laube, Wand #e2dcc6, Sockel #a2a092 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernKirchb3.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Kirchbühl 7 (Burgdorf) | Wohn- und Gewerbehaus (Mitte 16. Jh.) ([Q126363130](https://www.wikidata.org/wiki/Q126363130)) | laube, Wand #b9beb0 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernKirchb7.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Hohengasse 10 (Burgdorf) | Wohnhaus (1572) ([Q126363148](https://www.wikidata.org/wiki/Q126363148)) | laube, Wand #d5d3cb | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernHohen10.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Kirchbühl 12 (Burgdorf) | Wohnhaus (1865/1866) ([Q126363169](https://www.wikidata.org/wiki/Q126363169)) | altstadt, Wand #c6c1a5 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernKirchb12.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Kirchbühl 13 (Burgdorf) | Wohnhaus (1850/1860) ([Q126363170](https://www.wikidata.org/wiki/Q126363170)) | altstadt, Wand #a9a790 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernKirchb13.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Kirchbühl 15 (Burgdorf) | Wohnhaus (1867) ([Q126363171](https://www.wikidata.org/wiki/Q126363171)) | altstadt_laeden, Wand #b8b29c | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernKirchb15.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Kirchbühl 16 (Burgdorf) | Wohnhaus (1867) ([Q126363172](https://www.wikidata.org/wiki/Q126363172)) | altstadt, Wand #b4b29a | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernKirchb16.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Kirchbühl 6 (Burgdorf) | Wohnhaus (1710/1720) ([Q126363173](https://www.wikidata.org/wiki/Q126363173)) | laube, Wand #c6c4ba | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernKirchb6.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Kirchbühl 9 (Burgdorf) | Wohnhaus (1858) ([Q126363174](https://www.wikidata.org/wiki/Q126363174)) | laube, Wand #b0b8aa | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernKirchb9.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Metzgergasse 17 (Burgdorf) | Wohnhaus (1591) ([Q126363184](https://www.wikidata.org/wiki/Q126363184)) | altstadt_laeden, Wand #c6cabd | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernMetzger17.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Rütschelengasse 11 (Burgdorf) | Wohnhaus (1869) ([Q126363220](https://www.wikidata.org/wiki/Q126363220)) | altstadt_laeden, Wand #b2aea0, Läden #a0583a | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernR%C3%BCtschelen11.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Rütschelengasse 23 (Burgdorf) | Wohnhaus (1795) ([Q126363224](https://www.wikidata.org/wiki/Q126363224)) | putz, Wand #e6e0c2, Läden #2f6c42 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernR%C3%BCtschelen23.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Hohengasse 3 (Burgdorf) | Wohnhaus mit Laden (1830/15. Jh.) ([Q126363243](https://www.wikidata.org/wiki/Q126363243)) | altstadt_laeden, Wand #e8e8e2 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernHohen3.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Rütschelengasse 9 (Burgdorf) | Wohnhaus mit Laden (1862) ([Q126363250](https://www.wikidata.org/wiki/Q126363250)) | altstadt_laeden, Wand #b5ae98 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernR%C3%BCtschelen9.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Hohengasse 1 (Burgdorf) | Wohnhaus mit Läden (1859) ([Q126363253](https://www.wikidata.org/wiki/Q126363253)) | altstadt_laeden, Wand #ebebe6, Läden #3d7651, Sockel #a8ab9c | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernHohen1.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Platanenstrasse 2 (Burgdorf) | Wohnhaus mit Läden (1903) ([Q126363255](https://www.wikidata.org/wiki/Q126363255)) | gruenderzeit, Wand #e2e2d6, Sockel #8d9486 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernPlatanen2.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Hohengasse 6 (Burgdorf) | Ehemaliges städtisches Kaufhaus (1733/1734) ([Q126363345](https://www.wikidata.org/wiki/Q126363345)) | altstadt_laeden, Wand #dcddd5, Läden #2b2b2b, Sockel #9a9e8c | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernHohen6.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Sägegasse 33 (Burgdorf) | Gasthof Landhaus (1901) ([Q126363364](https://www.wikidata.org/wiki/Q126363364)) | putz, Wand #f2f2ee, Läden #255844 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernS%C3%A4geLandh.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Kirchbühl 23 (Burgdorf) | Kirchbühlhaus (1867/1868) ([Q126363379](https://www.wikidata.org/wiki/Q126363379)) | sandstein, Wand #a3a088 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernKirchb23.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Sägegasse 19 (Burgdorf) | Markthalle (1931/32) ([Q126363387](https://www.wikidata.org/wiki/Q126363387)) | modern, Wand #a2a5a3 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernMarkthalle.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Kirchbühl 11 (Burgdorf) | Marktlaube (1855/1856) ([Q126363388](https://www.wikidata.org/wiki/Q126363388)) | laube, Wand #a6ad9a | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernKirchb11.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Kirchbühl 19 (Burgdorf) | Rathaus (1869/1870) ([Q126363404](https://www.wikidata.org/wiki/Q126363404)) | putz, Wand #b2bab4, Sockel #a8a080 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernKirchb19.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Kirchbühl 17 (Burgdorf) | Städtische Verwaltung (1868) ([Q126363415](https://www.wikidata.org/wiki/Q126363415)) | sandstein, Wand #a8a38e | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernKirchb17.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Rütschelengasse 21 (Burgdorf) | Torwächterhaus (1764) ([Q126363420](https://www.wikidata.org/wiki/Q126363420)) | sandstein, Wand #c2bfae, Läden #5f7a62 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernR%C3%BCtschelen21.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Inneres Sommerhaus 1 (Burgdorf) | Inneres Sommerhaus ([Q29651915](https://www.wikidata.org/wiki/Q29651915)) | putz, Wand #efe8d8 | [Foto](https://commons.wikimedia.org/wiki/File:Inneres_Sommerhaus_(1).jpg) · Ginkgo2g · CC BY-SA 3.0 · 2013 |
| Kirchbergstrasse 43f (Burgdorf) | Geleise- und Tiefbau AG (ehemalige Werkstätte EBT) ([Q29651906](https://www.wikidata.org/wiki/Q29651906)) | backstein, Wand #a08668 | [Foto](https://commons.wikimedia.org/wiki/File:BahnRemiseBurgdBern.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Lorraine 7 (Burgdorf) | Gewerbehaus Lorraine (ehemalige Bierbrauerei) ([Q29651909](https://www.wikidata.org/wiki/Q29651909)) | backstein, Wand #d4b994, Sockel #877960 | [Foto](https://commons.wikimedia.org/wiki/File:Ehm._Braui_Lorraine_Burgdorf.jpg) · Ginkgo2g · CC BY-SA 3.0 · 2013 |
| Wynigenstrasse 13 (Burgdorf) | Schützenhaus ([Q29651925](https://www.wikidata.org/wiki/Q29651925)) | putz, Wand #d8c8b0 | [Foto](https://commons.wikimedia.org/wiki/File:Sch%C3%BCtzenhaus,Burgdorf_(1).jpg) · Ginkgo2g · CC BY-SA 3.0 · 2013 |
| Hohengasse 31 (Burgdorf) | Wohn- und Geschäftshaus (1841) ([Q126363119](https://www.wikidata.org/wiki/Q126363119)) | altstadt_laeden, Wand #b0ac98, Läden #50644f | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernHohen31.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Wynigenstrasse 19 (Burgdorf) | Wohn- und Geschäftshaus (1896/1897) ([Q126363127](https://www.wikidata.org/wiki/Q126363127)) | gruenderzeit, Wand #d6d6cc, Sockel #b5a572 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernWynigen19.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Dammstrasse 6 (Burgdorf) | Wohnhaus (um 1870) ([Q126363142](https://www.wikidata.org/wiki/Q126363142)) | holz_hell, Wand #c1c7ba | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernDammstr6.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Eystrasse 13 (Burgdorf) | Wohnhaus (um 1911) ([Q126363143](https://www.wikidata.org/wiki/Q126363143)) | putz, Wand #e6e0ca, Läden #586a58 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernEy13.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Hohengasse 33 (Burgdorf) | Wohnhaus (1751) ([Q126363154](https://www.wikidata.org/wiki/Q126363154)) | sandstein, Wand #aaab9c | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernHohen33.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Mühlegasse 18 (Burgdorf) | Wohnhaus (1716/1717) ([Q126363200](https://www.wikidata.org/wiki/Q126363200)) | altstadt_laeden, Wand #727c82, Sockel #e2e2dc | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernM%C3%BChle18.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Mühlegasse 3 (Burgdorf) | Wohnhaus (1716) ([Q126363201](https://www.wikidata.org/wiki/Q126363201)) | altstadt_laeden, Wand #ddc270, Sockel #c4c7b0 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernM%C3%BChlegasse3.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Wynigenstrasse 2 (Burgdorf) | Wohnhaus (1895) ([Q126363231](https://www.wikidata.org/wiki/Q126363231)) | backstein, Wand #d8c29e, Läden #a03c32, Sockel #6e7268 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernWynigen2.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Wynigenstrasse 21 (Burgdorf) | Wohnhaus (um 1800) ([Q126363232](https://www.wikidata.org/wiki/Q126363232)) | holz_hell, Wand #b2ad9c, Läden #6c7048 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernWynigen21.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Wynigenstrasse 6 (Burgdorf) | Wohnhaus (um 1896) ([Q126363233](https://www.wikidata.org/wiki/Q126363233)) | gruenderzeit, Wand #efede4, Läden #3d6b45, Sockel #a39a7e | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernWynigen6.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Wynigenstrasse 8 (Burgdorf) | Wohnhaus (1916) ([Q126363234](https://www.wikidata.org/wiki/Q126363234)) | putz, Wand #eeede8, Läden #7a2020 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernWynigen8.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Gotthelfstrasse 46 (Burgdorf) | Wohnhaus mit Gewerbe (1899/1900) ([Q126363239](https://www.wikidata.org/wiki/Q126363239)) | gruenderzeit, Wand #e3ddcc | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernGotthStr46.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Dammstrasse 62 (Burgdorf) | Wohnhaus mit Läden (um 1900) ([Q126363252](https://www.wikidata.org/wiki/Q126363252)) | gruenderzeit, Wand #eff1e9, Läden #285040, Sockel #b8b08c | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernDamm62.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Kornhausgasse 13a (Burgdorf) | Wohnhaus mit Läden (1906) ([Q126363254](https://www.wikidata.org/wiki/Q126363254)) | altstadt_laeden, Wand #d8d0a4, Sockel #9ca396 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernKornhGasse.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Gotthelfstrasse 20 (Burgdorf) | Wohnhaus mit Werkstatt (1866) ([Q126363256](https://www.wikidata.org/wiki/Q126363256)) | putz, Wand #eeede0, Läden #8fa88d | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernGotthStr20.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Gysnauweg 7 (Burgdorf) | Ehemalige Bad- und Waschanstalt (1869) ([Q126363316](https://www.wikidata.org/wiki/Q126363316)) | putz, Wand #e6e9e3, Sockel #b9b39b | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernGysnau7.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Polieregasse 7 (Burgdorf) | Ehemalige Zwirnerei Bucher (1916/1917) ([Q126363322](https://www.wikidata.org/wiki/Q126363322)) | putz, Wand #ddd5a8, Sockel #c9cabf | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernPoliere7.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Kirchbergstrasse 21 (Burgdorf) | Ehemaliger Tröckne-Turm der Leinwandweberei Schmid (1861) ([Q126363327](https://www.wikidata.org/wiki/Q126363327)) | sandstein, Wand #9e9d86 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernSchmidTurm.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Bucherstrasse 2 (Burgdorf) | Ehemaliges Spirituslager der Eidgenössischen Alkoholverwaltung (vor 1891) ([Q126363339](https://www.wikidata.org/wiki/Q126363339)) | backstein, Wand #cecbbc, Läden #d8725a | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernBucher2.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Bucherstrasse 1 (Burgdorf) | Ehemaliges Verwaltungsgebäude der Burgdorf-Thun-Bahn (1881) ([Q126363340](https://www.wikidata.org/wiki/Q126363340)) | sandstein, Wand #a49d82 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernBucher1.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Felsegghöheweg 21 (Burgdorf) | Felseggschlösschen (1866) ([Q126363354](https://www.wikidata.org/wiki/Q126363354)) | putz, Wand #eeede6, Läden #d8d8cf | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernFelseneggSchloss.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Sägegasse 15 (Burgdorf) | Pestalozzischulhaus (1897/1899) ([Q126363399](https://www.wikidata.org/wiki/Q126363399)) | gruenderzeit, Wand #e3e3df, Sockel #9e9e97 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernS%C3%A4geSchul.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Kirchbergstrasse 11 (Burgdorf) | Silo- und Müllereigebäude (1943/1945) ([Q126363411](https://www.wikidata.org/wiki/Q126363411)) | industrie, Wand #bfc0b9 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernKirchbStr11.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Alter Markt 6 (Burgdorf) | Truberhaus (um 1200) ([Q126363422](https://www.wikidata.org/wiki/Q126363422)) | putz, Wand #efefea | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernAlterMarkt6.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Wynigenstrasse 20 (Burgdorf) | Villa (1886) ([Q126363440](https://www.wikidata.org/wiki/Q126363440)) | gruenderzeit, Wand #e0dccb | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernWynigen20.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Lorraine 12a (Burgdorf) | Wohnüberbauung Lorraine (1976) ([Q126363456](https://www.wikidata.org/wiki/Q126363456)) | modern, Wand #b4b5b4 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernlorraine12a-f.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Neuengasse 5 (Burgdorf) | Ehemalige Mädchenschule ([Q19362546](https://www.wikidata.org/wiki/Q19362546)) | sandstein, Wand #a3aca3 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernSchmieden30.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Alpenstrasse 71 (Burgdorf) | Wohnhaus (1926) ([Q126363139](https://www.wikidata.org/wiki/Q126363139)) | putz, Wand #ecede8, Läden #7d8f8a | [Foto](https://commons.wikimedia.org/wiki/File:Alpen71.jpg) · Idohl · CC BY-SA 4.0 · 2021 |
| Jungfraustrasse 29 (Burgdorf) | Wohnhaus (1906) ([Q126363165](https://www.wikidata.org/wiki/Q126363165)) | gruenderzeit, Wand #f1efe4 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernJugfrau29.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Jungfraustrasse 34 (Burgdorf) | Wohnhaus (1877) ([Q126363166](https://www.wikidata.org/wiki/Q126363166)) | putz, Wand #d6d8d2, Läden #5f7f94 | [Foto](https://commons.wikimedia.org/wiki/File:BdBernJugfrau34.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Jungfraustrasse 36 (Burgdorf) | Wohnhaus (um 1896) ([Q126363168](https://www.wikidata.org/wiki/Q126363168)) | schindel, Wand #d6dce0, Läden #2e5a74 | [Foto](https://commons.wikimedia.org/wiki/File:BdBernJugfrau36.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Neuengasse 10 (Burgdorf) | Wohnhaus (1839) ([Q126363207](https://www.wikidata.org/wiki/Q126363207)) | altstadt, Wand #e9e9e3, Läden #213832, Sockel #8c8c79 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernNeuen10.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Pestalozzistrasse 7 (Burgdorf) | Wohnhaus (1912) ([Q126363210](https://www.wikidata.org/wiki/Q126363210)) | holz_dunkel, Wand #4b3d35, Sockel #e8e8e4 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernPestalozzi7.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Pfisterngasse 27 (Burgdorf) | Wohnhaus (1866) ([Q126363216](https://www.wikidata.org/wiki/Q126363216)) | altstadt_laeden, Wand #d6d2bd, Sockel #8e8d87 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernSchmieden28.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Scheunenstrasse 10 (Burgdorf) | Wohnhaus (1872/1874) ([Q126363225](https://www.wikidata.org/wiki/Q126363225)) | gruenderzeit, Wand #d8d8d3 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernScheunen10.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Oberburgstrasse 1 (Burgdorf) | Bauernhaus Frommgut (1842) ([Q126363272](https://www.wikidata.org/wiki/Q126363272)) | riegel, Wand #e6dcc4, Läden #2e4a35 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernOberburgstr1.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Alpenstrasse 15 (Burgdorf) | Chalet Alpina (1894) ([Q126363305](https://www.wikidata.org/wiki/Q126363305)) | holz_dunkel, Wand #3e3028, Läden #ecece8 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernAlpen15.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Pestalozzistrasse 37 (Burgdorf) | Doppeleinfamilienhaus (1907) ([Q126363311](https://www.wikidata.org/wiki/Q126363311)) | putz, Wand #ecebe5, Läden #1d4357 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernPestalozzi37-39.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Bernstrasse 9 (Burgdorf) | Ehemaliges Lager- und Bürogebäude (1859/60) ([Q126363332](https://www.wikidata.org/wiki/Q126363332)) | riegel, Wand #f2e6c4, Läden #94b090 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernBernstr9.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Oberburgstrasse 8 (Burgdorf) | Ehemaliges Lagerhaus der Tabakfabrik Schürch (1875) ([Q126363333](https://www.wikidata.org/wiki/Q126363333)) | sandstein, Wand #bcbca6, Läden #6f9480 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernOberburgstr8.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Oberburgstrasse 22 (Burgdorf) | Ehemaliges Ofenhaus des Schlossgutes (1792) ([Q126363336](https://www.wikidata.org/wiki/Q126363336)) | putz, Wand #f0efea, Läden #4a4036, Sockel #a9ab9e | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernOberburgstr22.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Oberburgstrasse 24 (Burgdorf) | Ehemaliges Schlossgut (1700) ([Q126363338](https://www.wikidata.org/wiki/Q126363338)) | putz, Wand #efeee8, Läden #66744e | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernOberburgstr24.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Hofgutweg 3 (Burgdorf) | Ehemaliges Weinhändler-Comptoir (1892/1893) ([Q126363343](https://www.wikidata.org/wiki/Q126363343)) | gruenderzeit, Wand #d9d7cc, Läden #3e5a4e | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernHofgut3.png) · Idohl · CC BY-SA 4.0 · 2020 |
| Alpenstrasse 29 (Burgdorf) | Einfamilienhaus (1929) ([Q126363346](https://www.wikidata.org/wiki/Q126363346)) | modern, Wand #e8e5d3 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernAlpen29.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Zähringerstrasse 30 (Burgdorf) | Einfamilienhaus (1951/1952) ([Q126363349](https://www.wikidata.org/wiki/Q126363349)) | putz, Wand #f0efea, Läden #9e3a2e | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernZ%C3%A4hr30.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Jungfraustrasse 23 (Burgdorf) | Ergänzungsgebäude des Gymnasiums (1958) ([Q126363353](https://www.wikidata.org/wiki/Q126363353)) | modern, Wand #d6d9d6 | [Foto](https://commons.wikimedia.org/wiki/File:BdBernJugfrauGymDepend.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Kreuzgraben 16 (Burgdorf) | Gammeterhaus (1834/1835) ([Q126363355](https://www.wikidata.org/wiki/Q126363355)) | putz, Wand #e8e8e2 | [Foto](https://commons.wikimedia.org/wiki/File:GammHausBurgdBern.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Bernstrasse 61 (Burgdorf) | Gasthof und Restaurant Steinhof (1901) ([Q126363365](https://www.wikidata.org/wiki/Q126363365)) | hotel, Wand #d8d6c2, Läden #8c3329, Sockel #aeab90 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernBernstrSteinhof.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Bernstrasse 15 (Burgdorf) | Gärtnerhaus (um 1895) ([Q126363374](https://www.wikidata.org/wiki/Q126363374)) | holz_dunkel, Wand #5a4030 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernBernstr15.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Scheunenstrasse 3 (Burgdorf) | Käsemagazin (1853) ([Q126363384](https://www.wikidata.org/wiki/Q126363384)) | riegel, Wand #e6e4da, Läden #2f4a3e | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernScheunen3.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Technikumstrasse 15 (Burgdorf) | Mehrfamilienhaus (1931) ([Q126363389](https://www.wikidata.org/wiki/Q126363389)) | putz, Wand #d2c9a6, Sockel #a9aba5 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernTechStr15_-_Kopie.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Bernstrasse 2 (Burgdorf) (Burgdorf) | Musikschule, ehemaliges Waisenhaus (1832/1833) ([Q126363395](https://www.wikidata.org/wiki/Q126363395)) | sandstein, Wand #b2a88b | [Foto](https://commons.wikimedia.org/wiki/File:Burgdorf_BE,_Musikschule_Bernstrasse_(cropped).jpg) · Lantus (talk) · CC BY-SA 3.0 · 2015 |
| Bernstrasse 63 (Burgdorf) | Remise des Gasthofs Steinhof (um 1905) ([Q126363405](https://www.wikidata.org/wiki/Q126363405)) | holz_hell, Wand #c2bba6 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernBernstrSteinhofRemise.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Bernstrasse 13 (Burgdorf) | Villa (1877/1878) ([Q126363429](https://www.wikidata.org/wiki/Q126363429)) | putz, Wand #ebede7 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernBernstr13.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Frommgutweg 4 (Burgdorf) | Villa (1916/1917) ([Q126363430](https://www.wikidata.org/wiki/Q126363430)) | putz, Wand #eeeee8, Läden #50625a | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernFromm4.png) · Idohl · CC BY-SA 4.0 · 2020 |
| Oberburgstrasse 12 (Burgdorf) | Villa (1875) ([Q126363435](https://www.wikidata.org/wiki/Q126363435)) | sandstein, Wand #8a8a70 | [Foto](https://commons.wikimedia.org/wiki/File:BBdfBernOberburgstr12.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Oberburgstrasse 4 (Burgdorf) | Villa (1909/1910) ([Q126363436](https://www.wikidata.org/wiki/Q126363436)) | putz, Wand #f2ebcf, Läden #82a090 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernOberburgstr4.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Scheunenstrasse 20 (Burgdorf) | Villa (1874) ([Q126363438](https://www.wikidata.org/wiki/Q126363438)) | putz, Wand #ecece8, Läden #4f7d72 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernScheunen20.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Pestalozzistrasse 2 (Burgdorf) | Villa Dür (1877) ([Q126363441](https://www.wikidata.org/wiki/Q126363441)) | gruenderzeit, Wand #f2ecd0, Läden #7e866c | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernPestalozzi2.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Oberburgstrasse 2 (Burgdorf) | Villa Joliette (1850) ([Q126363442](https://www.wikidata.org/wiki/Q126363442)) | putz, Wand #e4e6e4, Läden #7b8794 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernOberburgstr2.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| August-Dür-Weg 4 (Burgdorf) | Villa Sonnenbühl (1911) ([Q126363448](https://www.wikidata.org/wiki/Q126363448)) | putz, Wand #e5e0d0, Läden #5b5e3e, Sockel #8a8883 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernAugD%C3%BCr4.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Bernstrasse 19 (Burgdorf) | Wirtschaft zum Freischütz (1874) ([Q126363453](https://www.wikidata.org/wiki/Q126363453)) | riegel, Wand #e7e5dc, Läden #1f3a30 | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernBernstr19.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Oberburgstrasse 26 (Burgdorf) | Wohnstock (1870) ([Q126363455](https://www.wikidata.org/wiki/Q126363455)) | putz, Wand #cfd0cb, Läden #a9b0ac | [Foto](https://commons.wikimedia.org/wiki/File:BdfBernOberburgstr26.jpg) · Idohl · CC BY-SA 4.0 · 2020 |
| Mühleweg 23 (Langenthal) | Mühle ([Q19362638](https://www.wikidata.org/wiki/Q19362638)) | putz, Wand #eceeee | [Foto](https://commons.wikimedia.org/wiki/File:Langenthal-Muehle.jpg) · Roland Zumbuehl · CC BY-SA 3.0 · 2011 |
| Bahnhofstrasse 11 (Langenthal) | Ehemaliges Amthaus ([Q29672895](https://www.wikidata.org/wiki/Q29672895)) | putz, Wand #dcd8ca, Läden #a9a68d | [Foto](https://commons.wikimedia.org/wiki/File:B-Langenthal-altes-Amtshaus-Museum.jpg) · Roland Zumbuehl · CC BY 3.0 · 2010 |
| Rathausplatz 9 (Sursee) | Haus Beck ([Q29785825](https://www.wikidata.org/wiki/Q29785825)) | putz, Wand #edeae3 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Beck_(Schultheissenhaus),_Sursee.jpg) · S. H. Jones · CC BY-SA 3.0 · 2013 |
| Seeweg 3 (Kreuzlingen) | Ehemaliges Kornhaus und Trotte (Seeburgscheune) ([Q29526788](https://www.wikidata.org/wiki/Q29526788)) | putz, Wand #dcdad3, Läden #a83a35 | [Foto](https://commons.wikimedia.org/wiki/File:Kreuzlingen-Seeburgscheune.jpg) · Roland Zumbuehl · CC BY-SA 3.0 · 2011 |
| Pestalozzistrasse 11 (Kreuzlingen) | »Laubsägelihaus« ([Q118901385](https://www.wikidata.org/wiki/Q118901385)) | holz_dunkel, Wand #7a4a33, Läden #b0453a | [Foto](https://commons.wikimedia.org/wiki/File:2-st%C3%B6ckiges_Holzhaus_Pestalozzistr._11.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2012 |
| Säntisstrasse 20 (Kreuzlingen) | Haus Felsenruh ([Q134524983](https://www.wikidata.org/wiki/Q134524983)) | putz, Wand #e6c769 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Felsenruh_S%C3%A4ntisstrasse_20_Kreuzlingen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Wasenstrasse 22 (Kreuzlingen) | Ehemalige Schuhfabrik Weill, Gewerbehaus ([Q29883146](https://www.wikidata.org/wiki/Q29883146)) | industrie, Wand #ddd3b8 | [Foto](https://commons.wikimedia.org/wiki/File:TdSFabrik.JPG) · Pingelig · CC BY-SA 3.0 · 2010 |
| Gemeindeplatz 1 (Kreuzlingen) | Ehemaliges Schulhaus ([Q29883148](https://www.wikidata.org/wiki/Q29883148)) | riegel_dunkel, Wand #f0efea, Läden #5a7088 | [Foto](https://commons.wikimedia.org/wiki/File:Kreuzlingen_Musikschule_20130713.jpg) · JoachimKohler-HB · CC BY-SA 3.0 · 2013 |
| Bernrainstrasse 1 (Kreuzlingen) | Gasthaus Adler / Zum englischen Gruss ([Q29883149](https://www.wikidata.org/wiki/Q29883149)) | putz, Wand #eeeeee, Läden #8a929a | [Foto](https://commons.wikimedia.org/wiki/File:Englischergruss.JPG) · Pingelig · CC BY-SA 3.0 · 2010 |
| Hauptstrasse 16 (Kreuzlingen) | Villa Roberta ([Q29883168](https://www.wikidata.org/wiki/Q29883168)) | gruenderzeit, Wand #d9d3cf | [Foto](https://commons.wikimedia.org/wiki/File:Hauptstrasse_16_in_Kreuzlingen.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2020 |
| Burgstrasse 8 (Kreuzlingen) | Wohnhaus Römerburg ([Q29883170](https://www.wikidata.org/wiki/Q29883170)) | putz, Wand #efefec | [Foto](https://commons.wikimedia.org/wiki/File:RoemerburgVonNorden.jpg) · Pingelig · CC BY-SA 3.0 · 2014 |
| Hauptstrasse 74 (Kreuzlingen) | Wohnhaus Sallmann ([Q29883172](https://www.wikidata.org/wiki/Q29883172)) | putz, Wand #eef0ef, Läden #3e7a64 | [Foto](https://commons.wikimedia.org/wiki/File:HausSallmannKreuzlingen.JPG) · Pingelig · CC BY-SA 3.0 · 2011 |
| Konstanzerstrasse 32 (Kreuzlingen) | Apollo ([Q47361727](https://www.wikidata.org/wiki/Q47361727)) | putz_glatt, Wand #dcabb1 | [Foto](https://commons.wikimedia.org/wiki/File:ApolloKreuzlingen.JPG) · Pingelig · CC BY-SA 3.0 · 2010 |
| Hauptstrasse 14 (Kreuzlingen) | Villa Belle-Vue ([Q108562220](https://www.wikidata.org/wiki/Q108562220)) | gruenderzeit, Wand #e5d8bb | [Foto](https://commons.wikimedia.org/wiki/File:Hauptstrasse_14_in_Kreuzlingen.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2020 |
| Hauptstrasse 33 (Kreuzlingen) | Credit Suisse ([Q118901586](https://www.wikidata.org/wiki/Q118901586)) | gruenderzeit, Wand #e8dcc4, Sockel #9a958c | [Foto](https://commons.wikimedia.org/wiki/File:Bankgeb%C3%A4ude_Hauptstrasse_33_in_Kreuzlingen.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2012 |
| Hauptstrasse 70 (Kreuzlingen) | Hotel Löwen ([Q134508996](https://www.wikidata.org/wiki/Q134508996)) | hotel, Wand #e8e8e6 | [Foto](https://commons.wikimedia.org/wiki/File:Hotel_L%C3%B6wen_Kreuzlingen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Hauptstrasse 76 (Kreuzlingen) | Restaurant Bären ([Q134520946](https://www.wikidata.org/wiki/Q134520946)) | riegel_dunkel, Wand #ecebe6, Läden #b4b8bc | [Foto](https://commons.wikimedia.org/wiki/File:B%C3%A4renplatz(kreisel)_und_Gasthof_B%C3%A4ren_in_Kreuzlingen_(2012).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2012 |
| Konstanzerstrasse 52 (Kreuzlingen) | Wohnhaus Villa Mon-Bijou ([Q134524589](https://www.wikidata.org/wiki/Q134524589)) | bemalt, Wand #e2d4bd | [Foto](https://commons.wikimedia.org/wiki/File:VillaKonstanzerstr.JPG) · Pingelig · CC BY-SA 3.0 · 2010 |
| Storenstrasse 1 (Kreuzlingen) | Wohnhaus ([Q134525222](https://www.wikidata.org/wiki/Q134525222)) | holz_hell, Wand #d6a878, Läden #b2283a | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Storenstrasse_1_in_Kreuzlingen.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2013 |

## Fassaden aus Wikidata-Objekten, fünfzehnte Runde, Teil 1: Kantonshauptorte (15.12.2026)

Gleiches Verfahren wie in den Runden davor, jetzt für die Kantonshauptorte, die bisher keine Wikidata-Runde hatten. Die kleinen Orte habe ich selbst abgelesen, ohne Hilfsagenten.

| Ort | Objekte | freies Bild | Adresse bestätigt | Kandidaten | eingetragen |
|---|---|---|---|---|---|
| Liestal | 25 | 17 | 15 | 4 | 4 |
| Delémont | 24 | 11 | 5 | 1 | 1 |
| Altdorf | 45 | 38 | 30 | 17 | 11 |
| Schwyz | 52 | 47 | 38 | 20 | 15 |
| Sarnen | 14 | 8 | 6 | 0 | 0 |
| Stans | 14 | 6 | 4 | 1 | 1 |
| Glarus | 18 | 9 | 8 | 1 | 1 |
| Herisau | 55 | 52 | 49 | 39 | 34 |
| Appenzell | 27 | 23 | 22 | 3 | 2 |
| Beromünster | 11 | 4 | 4 | 0 | 0 |

- **Kandidaten:** Objekte auf einem Spielhaus mit höchstens zwei GWR-Gebäuden, nicht bei einer Kirche, ohne Namensfilter-Treffer. Doppelte Einträge (gleiches Objekt, gleiches Spielhaus) sind schon vor dem Herunterladen entfernt.
- **Weggelassen beim Ablesen:**
  - Altdorf: Getreidesilo (kein Foto geliefert), Sackmagazin (Luftbild), Fabrik Dätwyler (Ausschnitt mit Baugerüst), Haus Dr. Hirzel (hinter Bäumen), Kapuzinerinnenkloster St. Karl, Personalhaus der Draht- und Gummiwerke (unklar, ob das Foto diesen Bau zeigt).
  - Schwyz: Dominikanerinnenkloster (Kirchenfront), Hettlingerhäuser (zwei Häuser im Bild), Haus Alte Post (unklar, welches Haus gemeint ist), Mittleres Feldli (zu weit weg), Kapelle Büeler.
  - Herisau: Figurentheater-Museum (zwei Häuser), Schmiedgasse 56 (Häuserzeile), Schmiedgasse 62 (zwei verschiedene Bauteile), Bachstrasse 15 und 17 (unklar, welche Doppelhaus-Hälfte gemeint ist).
  - Appenzell: Brauerei Locher (das Foto zeigt Bierflaschen).
- **Fassadenarten:** Getäferte Appenzeller Häuser mit Fensterreihen sind als `schindel` mit ihrer gestrichenen Farbe eingetragen, die braunen Strickbauten als `holz_dunkel`.
- **Namen:** 23 ältere Berner Einträge trugen Postleitzahl und Ort im Namen, z. B. «Birchi 1 3047 Bremgarten». Sie heissen jetzt «Birchi 1, Bremgarten». Geändert ist nur das Namensfeld.
- **Farben:** genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 69 neue Einträge in den Kantonsdateien BL, JU, UR, SZ, NW, GL, AR und AI.
  - Landesweit sind es jetzt 4199 Wahrzeichen auf Spielgebäuden.
  - Gegenüber dem vorherigen Stand: 69 neu, 23 umbenannt, 0 entfallen.
  - Kein neuer Eintrag überlappt einen anderen mehr als zu 80 %.
  - Unverändert 720 automatisch erkannte Kirchen.
- **Sichtprüfung** (lokal, vorher und nachher, Haus Huon in Altdorf, Bachstrasse 21 in Herisau, Haus zum Bären in Schwyz): 0 Seitenfehler. Die Schilder nennen jetzt die neuen Häuser.

| Adresse | Wikidata-Objekt | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Rheinstrasse 28 (Liestal) | Berrigut ([Q29678744](https://www.wikidata.org/wiki/Q29678744)) | putz, Wand #e8e7e1, Läden #8e9ba6 | [Foto](https://commons.wikimedia.org/wiki/File:Berrigut-Liestal-01.jpg) · Port(u*o)s · CC BY-SA 3.0 · 2015 |
| Feldsägeweg 7 (Liestal) | Feldmühle ([Q29678801](https://www.wikidata.org/wiki/Q29678801)) | putz, Wand #eeece4, Läden #3b5a40 | [Foto](https://commons.wikimedia.org/wiki/File:Feldm%C3%BChle-Liestal-04.jpg) · Port(u*o)s · CC BY-SA 3.0 · 2015 |
| Widmannstrasse 5 (Liestal) | Rotacker Schulhaus ([Q29678961](https://www.wikidata.org/wiki/Q29678961)) | putz, Wand #e9e0cd, Läden #7b402d, Sockel #d9d3c6 | [Foto](https://commons.wikimedia.org/wiki/File:Rotacker-Schulhaus-1919-Wilhelm-Brodtbeck-Haupteingang.jpg) · Port(u*o)s · CC BY-SA 3.0 · 2015 |
| Kreuzbodenweg 2 (Liestal) | Villa Scholer ([Q29679042](https://www.wikidata.org/wiki/Q29679042)) | putz, Wand #eeede9, Läden #8b9090 | [Foto](https://commons.wikimedia.org/wiki/File:Villa-Scholer-1838-Strasse-02.jpg) · Port(u*o)s · CC BY-SA 3.0 · 2015 |
| Rue de l'Hôpital 52 (Delémont) | Altersheim (ehemaliges Ursulinenkloster) ([Q29785392](https://www.wikidata.org/wiki/Q29785392)) | putz, Wand #ede9db, Läden #6f7363, Sockel #d8cfae | [Foto](https://commons.wikimedia.org/wiki/File:Couvent_des_Ursulines.jpg) · Pelerin · CC BY-SA 3.0 · 2011 |
| Herrengasse 10 (Altdorf) | Crivellihaus ([Q29890217](https://www.wikidata.org/wiki/Q29890217)) | putz, Wand #e9d8a2, Läden #b9b9b2 | [Foto](https://commons.wikimedia.org/wiki/File:Crivelli_Epp_West.JPG) · Kaelingisler2 · CC BY-SA 3.0 · 2015 |
| Gotthardstrasse 3 (Altdorf) | Haus Dr. F. Schmid ([Q29890225](https://www.wikidata.org/wiki/Q29890225)) | putz, Wand #e3d9a9, Läden #3f5e3d | [Foto](https://commons.wikimedia.org/wiki/File:Isenm%C3%A4nnisches_Haus_Nord.JPG) · Kaelingisler2 · CC BY-SA 3.0 · 2015 |
| Attinghauserstrasse 37 (Altdorf) | Haus Huon ([Q29890228](https://www.wikidata.org/wiki/Q29890228)) | putz, Wand #daa498, Läden #a7b5a3 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Huon_Altdorf.JPG) · Kaelingisler2 · CC BY-SA 3.0 · 2015 |
| Gotthardstrasse 14 (Altdorf) | Haus in der Stoffelmatte ([Q29890230](https://www.wikidata.org/wiki/Q29890230)) | putz, Wand #ecebe6, Läden #7d9a5b | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Schmid_Stoffelmatte_S%C3%BCd.JPG) · Kaelingisler2 · CC BY-SA 3.0 · 2015 |
| Gotthardstrasse 9 (Altdorf) | Haus Lusser ([Q29890231](https://www.wikidata.org/wiki/Q29890231)) | putz, Wand #eeeee9, Läden #3d5b41 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Schmid_Lusser_Sued.JPG) · Kaelingisler2 · CC BY-SA 3.0 · 2015 |
| Gemeindehausplatz 1 (Altdorf) | Haus Martin Gamma mit Oekonomiegebäude ([Q29890233](https://www.wikidata.org/wiki/Q29890233)) | putz, Wand #ead4c4, Läden #ece9e3 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Gamma_Ost.JPG) · Kaelingisler2 · CC BY-SA 3.0 · 2015 |
| Vogelsanggasse 18 (Altdorf) | Haus oberer Vogelsang (mit Baumbestand) ([Q29890235](https://www.wikidata.org/wiki/Q29890235)) | putz, Wand #e2d99c, Läden #6d9a4f | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Muheim_im_Vogelsang.JPG) · Kaelingisler2 · CC BY-SA 3.0 · 2015 |
| Kapuzinerweg 24 (Altdorf) | Haus Waldegg mit Baumbestand ([Q29890238](https://www.wikidata.org/wiki/Q29890238)) | putz, Wand #e7e5dd, Läden #c9c9c3 | [Foto](https://commons.wikimedia.org/wiki/File:Altdorf_Waldegg.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Gotthardstrasse 2 (Altdorf) | Haus Walker-Kesselbach ([Q29890241](https://www.wikidata.org/wiki/Q29890241)) | putz, Wand #d99b7c, Läden #6f6548 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Muheim_Walker-Kesselbach.JPG) · Kaelingisler2 · CC BY-SA 3.0 · 2015 |
| Winterberg 1 (Altdorf) | Haus Winterberg ([Q29890242](https://www.wikidata.org/wiki/Q29890242)) | putz, Wand #e4e3dd, Läden #b6b7b1 | [Foto](https://commons.wikimedia.org/wiki/File:Winterberg_Muheim_Suedost.JPG) · Kaelingisler2 · CC BY-SA 3.0 · 2015 |
| Bahnhofstrasse 9 (Altdorf) | Postgebäude ([Q29890266](https://www.wikidata.org/wiki/Q29890266)) | gruenderzeit, Wand #d4a24b, Sockel #b5b3ad | [Foto](https://commons.wikimedia.org/wiki/File:Post_Altdorf_Nordfassade.JPG) · Kaelingisler2 · CC BY-SA 3.0 · 2015 |
| Bahnhofstrasse 3 (Schwyz) | Schwyzer Kantonalbank ([Q2257957](https://www.wikidata.org/wiki/Q2257957)) | buero, Wand #adaca8 | [Foto](https://commons.wikimedia.org/wiki/File:Schwyzer_Kantonalbank_in_Schwyz.jpg) · EconAmbiente · CC BY-SA 4.0 · 2022 |
| Herrengasse 7 (Schwyz) | Haus ([Q29881900](https://www.wikidata.org/wiki/Q29881900)) | putz, Wand #ebe9e3 | [Foto](https://commons.wikimedia.org/wiki/File:Herrengasse_7_%26_9_in_Schwyz.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Hauptplatz 5 (Schwyz) | Haus (1656) ([Q29881904](https://www.wikidata.org/wiki/Q29881904)) | putz, Wand #efeee9, Läden #6f8d88 | [Foto](https://commons.wikimedia.org/wiki/File:Hauptplatz_5_in_Schwyz_SZ.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Herrengasse 12 (Schwyz) | Haus (Bären) ([Q29881912](https://www.wikidata.org/wiki/Q29881912)) | bemalt, Wand #ecdca2, Läden #5a7ea6 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_%22zum_B%C3%A4ren%22_(Schwyz,_2022).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Schützenstrasse 36 (Schwyz) | Haus (Brüöl) ([Q29881917](https://www.wikidata.org/wiki/Q29881917)) | putz, Wand #efefea, Läden #b9bdb6 | [Foto](https://commons.wikimedia.org/wiki/File:Schwyz_Br%C3%BC%C3%B6l.jpg) · Paebi · CC BY-SA 4.0 · 2016 |
| Rickenbachstrasse 1 (Schwyz) | Haus (Hotel Drei Könige) ([Q29881925](https://www.wikidata.org/wiki/Q29881925)) | putz, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:%22Drei_K%C3%B6nigen%22,_Rickenbachstrasse_1_in_Schwyz_(2022).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Strehlgasse 11 (Schwyz) | Haus (Hotel Hediger) ([Q29881927](https://www.wikidata.org/wiki/Q29881927)) | hotel, Wand #eeeeec, Läden #c3c4c1 | [Foto](https://commons.wikimedia.org/wiki/File:Stehlgasse_11_(Notariat)_in_Schwyz.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Archivgasse 12 (Schwyz) | Haus (Metzghofstatt) ([Q29881935](https://www.wikidata.org/wiki/Q29881935)) | putz, Wand #eeede8, Läden #3f7a4a | [Foto](https://commons.wikimedia.org/wiki/File:Archivgasse_12_in_Schwyz_SZ.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Strehlgasse 4 (Schwyz) | Haus (Metzghofstatt, altes Notariat) ([Q29881936](https://www.wikidata.org/wiki/Q29881936)) | putz, Wand #dfd4bd, Läden #b2aea3 | [Foto](https://commons.wikimedia.org/wiki/File:Strehlgasse_4_in_Schwyz_SZ.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Theodosiusweg 13 (Schwyz) | Oberes Feldli (Schornohaus) ([Q29881940](https://www.wikidata.org/wiki/Q29881940)) | putz, Wand #f0efea, Läden #6f9a5a | [Foto](https://commons.wikimedia.org/wiki/File:Theodosiusweg_13_%22Schornohaus%22_in_Schwyz_(2022).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Herrengasse 56 (Schwyz) | Haus (Palais Kyd / Kappelmatt) ([Q29881943](https://www.wikidata.org/wiki/Q29881943)) | putz, Wand #e8dfcf | [Foto](https://commons.wikimedia.org/wiki/File:Herrengasse_56_in_Schwyz.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Herrengasse 17 (Schwyz) | Haus (Spittel) ([Q29881951](https://www.wikidata.org/wiki/Q29881951)) | putz, Wand #ebebe7, Läden #3d6e42 | [Foto](https://commons.wikimedia.org/wiki/File:Spittel,_Herrengasse_17_in_Schwyz.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Kollegiumstrasse 5 (Schwyz) | Haus (Unteres Feldli) ([Q29881953](https://www.wikidata.org/wiki/Q29881953)) | putz, Wand #efeeea, Läden #6f9f86 | [Foto](https://commons.wikimedia.org/wiki/File:Kollegiumstrasse_5_in_Schwyz_82022)-2.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Herrengasse 37 (Schwyz) | Schulhaus ([Q29881989](https://www.wikidata.org/wiki/Q29881989)) | gruenderzeit, Wand #e7e0c8, Sockel #b8b6b0 | [Foto](https://commons.wikimedia.org/wiki/File:Schulhaus_Herrengasse_37_in_Schwyz.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Hauptplatz 3 (Schwyz) | Hotel Wysses Rössli ([Q132299328](https://www.wikidata.org/wiki/Q132299328)) | hotel, Wand #ece6d8, Läden #8e8e86 | [Foto](https://commons.wikimedia.org/wiki/File:Hotel_%22Wysses_R%C3%B6ssli%22,_Hauptplatz_3_in_Schwyz_(2022).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Rathausplatz 1 (Stans) | Rathaus ([Q29523478](https://www.wikidata.org/wiki/Q29523478)) | putz, Wand #eeede9 | [Foto](https://commons.wikimedia.org/wiki/File:Stans_rathaus_2_thm.JPG) · Scoutboy · CC BY 3.0 · 2011 |
| Zaunplatz 36 (Glarus) | Zaunschulhaus ([Q29712616](https://www.wikidata.org/wiki/Q29712616)) | putz, Wand #ece9e0, Läden #8c6d45 | [Foto](https://commons.wikimedia.org/wiki/File:Zaunschulhaus,_Glarus.JPG) · YHH1029 · CC BY-SA 3.0 · 2014 |
| Oberdorfstrasse 2 (Herisau) | Altes Pfarrhaus ([Q122938626](https://www.wikidata.org/wiki/Q122938626)) | putz, Wand #efeeea, Läden #a3392f, Sockel #c2c0b8 | [Foto](https://commons.wikimedia.org/wiki/File:Oberdorfstrasse_2_in_Herisau_AR.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Oberdorfstrasse 4b (Herisau) | Haus ([Q130646831](https://www.wikidata.org/wiki/Q130646831)) | putz, Wand #e3e2dc, Läden #2f4a3a | [Foto](https://commons.wikimedia.org/wiki/File:Herisau_Oberdorfstrasse_4b_01.jpg) · ZivilschutzKGSAR · CC BY-SA 4.0 · 2022 |
| Kasernenstrasse 17 (Herisau) | Haus ([Q130647150](https://www.wikidata.org/wiki/Q130647150)) | putz, Wand #edece6, Läden #8fae8a | [Foto](https://commons.wikimedia.org/wiki/File:Kasernenstrasse_17_in_Herisau.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Buchenstrasse 2 (Herisau) | Haus ([Q130647306](https://www.wikidata.org/wiki/Q130647306)) | putz, Wand #eeeeea, Läden #9ea58c | [Foto](https://commons.wikimedia.org/wiki/File:Buchenstrasse_2_in_Herisau_AR.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Buchenstrasse 5 (Herisau) | Haus ([Q130647626](https://www.wikidata.org/wiki/Q130647626)) | schindel, Wand #e9e9e6, Läden #2e5a43 | [Foto](https://commons.wikimedia.org/wiki/File:Buchenstrasse_5_in_Herisau_AR.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Poststrasse 10 (Herisau) | Postgebäude ([Q130681869](https://www.wikidata.org/wiki/Q130681869)) | gruenderzeit, Wand #eeeeea, Sockel #8f8e8a | [Foto](https://commons.wikimedia.org/wiki/File:Postgeb%C3%A4ude_in_Herisau.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Poststrasse 12 (Herisau) | Schulhaus Zentrum Werken ([Q130705642](https://www.wikidata.org/wiki/Q130705642)) | putz, Wand #e3dccb, Läden #6d5c3a | [Foto](https://commons.wikimedia.org/wiki/File:Poststrasse_12_(Zentrum_Werken)_in_Herisau.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Poststrasse 15 (Herisau) | Schulhaus Emdwiese ([Q130706048](https://www.wikidata.org/wiki/Q130706048)) | putz, Wand #e8e2cf, Läden #2f7a45 | [Foto](https://commons.wikimedia.org/wiki/File:Ehem._Schulhaus_Emdwiese_(Grundbuchamt).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Poststrasse 14 (Herisau) | Pfarrhaus Friedeck ([Q130706739](https://www.wikidata.org/wiki/Q130706739)) | putz, Wand #d7d6d0, Läden #3d6e6a | [Foto](https://commons.wikimedia.org/wiki/File:Poststrasse_14_(Friedeck)_in_Herisau.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Poststrasse 19 (Herisau) | Haus ([Q130707103](https://www.wikidata.org/wiki/Q130707103)) | putz, Wand #e29f8b | [Foto](https://commons.wikimedia.org/wiki/File:Poststrasse_19_(%22Wyburg%22)_in_Herisau_AR.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Poststrasse 22 (Herisau) | Fabrikantenhaus ([Q130709706](https://www.wikidata.org/wiki/Q130709706)) | schindel, Wand #dad8d0, Läden #8db39a | [Foto](https://commons.wikimedia.org/wiki/File:Poststrasse_22_in_Herisau.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Schmiedgasse 48 (Herisau) | Mansardwalmdachhaus ([Q130709864](https://www.wikidata.org/wiki/Q130709864)) | schindel, Wand #efefeb, Läden #2f7a3f | [Foto](https://commons.wikimedia.org/wiki/File:Schmiedgasse_48_in_Herisau.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Schmiedgasse 54 (Herisau) | Giebelhaus ([Q130710084](https://www.wikidata.org/wiki/Q130710084)) | schindel, Wand #ebebe7 | [Foto](https://commons.wikimedia.org/wiki/File:Schmiedgasse_54_in_Herisau_AR_(2019).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Gossauerstrasse 17 (Herisau) | Haus ([Q130719903](https://www.wikidata.org/wiki/Q130719903)) | schindel, Wand #e8e6df, Läden #b0533f | [Foto](https://commons.wikimedia.org/wiki/File:Gossauerstrasse_17_(Speiserestaurant_%22zur_Harmonie%22)_in_Herisau.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Mühlebühl 20 (Herisau) | Haus ([Q130720085](https://www.wikidata.org/wiki/Q130720085)) | putz, Wand #efefec | [Foto](https://commons.wikimedia.org/wiki/File:M%C3%BChleb%C3%BChl_20_in_Herisau.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Mühlebühl 24 (Herisau) | Haus ([Q130720187](https://www.wikidata.org/wiki/Q130720187)) | putz, Wand #f0f0ee, Läden #3f78ae | [Foto](https://commons.wikimedia.org/wiki/File:M%C3%BChleb%C3%BChl_24_in_Herisau.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Bachstrasse 1 (Herisau) | Fachwerkhaus ([Q130721613](https://www.wikidata.org/wiki/Q130721613)) | riegel, Wand #e6e8e6, Läden #4f7c7e | [Foto](https://commons.wikimedia.org/wiki/File:Bachstrasse_1_in_Herisau_AR.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Bachstrasse 7 (Herisau) | Haus ([Q130725510](https://www.wikidata.org/wiki/Q130725510)) | putz, Wand #d8e6dc | [Foto](https://commons.wikimedia.org/wiki/File:Bachstrasse_7_in_Herisau_AR.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Bachstrasse 9 (Herisau) | Eckhaus ([Q130726176](https://www.wikidata.org/wiki/Q130726176)) | schindel, Wand #ece6b8, Läden #7b9ab3 | [Foto](https://commons.wikimedia.org/wiki/File:Bachstrasse_9.jpg) · Brouwetter · CC BY-SA 4.0 · 2019 |
| Bachstrasse 13 (Herisau) | Haus ([Q130730511](https://www.wikidata.org/wiki/Q130730511)) | holz_dunkel, Wand #5a4232, Läden #b8312a | [Foto](https://commons.wikimedia.org/wiki/File:Bachstrasse_13.jpg) · Brouwetter · CC BY-SA 4.0 · 2019 |
| Bachstrasse 19 (Herisau) | Doppelhaus-Hälfte ([Q130731410](https://www.wikidata.org/wiki/Q130731410)) | holz_dunkel, Wand #5b3e2c | [Foto](https://commons.wikimedia.org/wiki/File:Bachstrasse_19_in_Herisau_AR_(cropped).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Bachstrasse 21 (Herisau) | Doppelhaus-Hälfte ([Q130731624](https://www.wikidata.org/wiki/Q130731624)) | holz_dunkel, Wand #5a3f2d | [Foto](https://commons.wikimedia.org/wiki/File:Bachstrasse_21_in_Herisau_AR_(cropped).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Bachstrasse 23 (Herisau) | Haus ([Q130731673](https://www.wikidata.org/wiki/Q130731673)) | holz_dunkel, Wand #6a4430 | [Foto](https://commons.wikimedia.org/wiki/File:Bachstrasse_23_und_23a_in_Herisau_AR.jpg) · JoachimKohler-hb · CC BY-SA 4.0 · 2019 |
| Bachstrasse 25 (Herisau) | Wohnhaus ([Q130737210](https://www.wikidata.org/wiki/Q130737210)) | schindel, Wand #e9e9e6 | [Foto](https://commons.wikimedia.org/wiki/File:Bachstrasse_25_in_Herisau_AR_(cropped).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Bachstrasse 37 (Herisau) | Eckhaus ([Q130738001](https://www.wikidata.org/wiki/Q130738001)) | schindel, Wand #c8a7a1 | [Foto](https://commons.wikimedia.org/wiki/File:Bachstrasse_37_in_Herisau_AR.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Bachstrasse 10 (Herisau) | Haus am Bach ([Q130739106](https://www.wikidata.org/wiki/Q130739106)) | schindel, Wand #ecdca6, Läden #6f6a6e | [Foto](https://commons.wikimedia.org/wiki/File:Bachstrasse_10_in_Herisau_AR.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Bachstrasse 6 (Herisau) | Haus Restaurant Taube ([Q130739526](https://www.wikidata.org/wiki/Q130739526)) | putz, Wand #ebe8e0, Läden #7a4a32 | [Foto](https://commons.wikimedia.org/wiki/File:Bachstrasse_6_(Restaurant_Taube)_in_Herisau_AR.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Sonnenhof 1 (Herisau) | Fabrikantenbau ([Q130739943](https://www.wikidata.org/wiki/Q130739943)) | schindel, Wand #e7e6e1, Läden #4a4f50 | [Foto](https://commons.wikimedia.org/wiki/File:Sonnenhof_1_-_5_in_Herisau.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Buchenstrasse 9 (Herisau) | Doppelhaus-Hälfte ([Q130740512](https://www.wikidata.org/wiki/Q130740512)) | schindel, Wand #dcdcd8 | [Foto](https://commons.wikimedia.org/wiki/File:Buchenstrasse_9_in_Herisau_AR.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Buchenstrasse 11 (Herisau) | Doppelhaus-Hälfte ([Q130740803](https://www.wikidata.org/wiki/Q130740803)) | schindel, Wand #dcdcd8 | [Foto](https://commons.wikimedia.org/wiki/File:Buchenstrasse_9_in_Herisau_AR.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Buchenstrasse 22 (Herisau) | Eckhaus ([Q130740834](https://www.wikidata.org/wiki/Q130740834)) | putz, Wand #eeeeec, Läden #2c6b55 | [Foto](https://commons.wikimedia.org/wiki/File:Buchenstrasse_22_in_Herisau_AR.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Buchenstrasse 24 (Herisau) | Haus Restaurant Schmiedstube ([Q130740880](https://www.wikidata.org/wiki/Q130740880)) | schindel, Wand #e9e8e3, Läden #9b3a37 | [Foto](https://commons.wikimedia.org/wiki/File:Buchenstrasse_24_(Restaurant_Schmiedstube)_in_Herisau_AR.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Ebnetstrasse 1 (Herisau) | Altersheim Ebnet ([Q130740946](https://www.wikidata.org/wiki/Q130740946)) | putz, Wand #ebebe8, Läden #b5b8b6 | [Foto](https://commons.wikimedia.org/wiki/File:Altersheim_Ebnet_in_Herisau.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Bachstrasse 5 (Herisau) | Haus ([Q130746429](https://www.wikidata.org/wiki/Q130746429)) | putz, Wand #eeeeec, Läden #3c6a52 | [Foto](https://commons.wikimedia.org/wiki/File:Bachstrasse_5_in_Herisau.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Alte Weissbadstrasse 2 (Appenzell) | Haus Tschölis ([Q29581974](https://www.wikidata.org/wiki/Q29581974)) | holz_dunkel, Wand #4a3527, Sockel #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Tsch%C3%B6lis_Appenzell_P1030801.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Weissbadstrasse 43 (Appenzell) | Heidenhaus, Grubenmann, früher Baumanns Heimat ([Q29650389](https://www.wikidata.org/wiki/Q29650389)) | holz_dunkel, Wand #7a5236, Läden #2f6a4a | [Foto](https://commons.wikimedia.org/wiki/File:Heidenhaus_Weissbadstrasse_43_Appenzell_P1030798.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |

## Livegang 38 (15.12.2026)

- Beide Live-Branches stehen auf d6ade1f: 136 Fassaden aus Wikidata-Objekten in Biel und 4 nachgeladene in Bern.
- Geändert sind nur Stildaten (`stil/kantone/be.json`, `media/stil.json`). Kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` mit 4130 Wahrzeichen.
- Live-Test in der Bieler Altstadt beim Oberen Thellunghaus (Obergasse 20):
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler;
  - Objektdateien mit Status 200;
  - 23 von 24 Luftbildern über den Hintergrundweg.
- Die Ortsanzeige nennt «Rue Haute / Obergasse 20 · Biel».

## Fassaden aus Wikidata-Objekten, vierzehnte Runde: Biel (15.12.2026)

Gleiches Verfahren wie in den Runden davor. Biel ist zweisprachig; viele Objekte tragen eine deutsche und eine französische Adresse und erscheinen darum doppelt. Gezählt ist hier je Objekt. Damit haben alle 30 Städte der Wikidata-Suche ihre Runde.

- **Suche:** 455 Wikidata-Objekte, davon 366 mit freiem Bild und amtlich bestätigter Adresse.
- **Zuordnung:** 276 Objekte auf 272 Spielhäusern. Nach der Prüfung auf höchstens zwei GWR-Gebäude je Spielhaus und auf Kirchennähe bleiben 247.
- **Namensfilter:** 7 weggelassen (Friedhof und Abdankungshalle Madretsch; dazu Kindergarten Rittermatte, Pförtnerhaus Stadtpark, Reihenhäuser «Rainpark», Villa Elfenau und Villa Jägerstein, deren Namen «Garten» oder «Park» enthalten). Diese Häuser bleiben ohne Eintrag.
- **Fotos angesehen:** 212 von 240 Objekten. Wikimedia Commons lieferte für 28 Objekte kein Bild aus (Drosselung, HTTP 429). Die 77 Bögen haben drei Hilfsagenten nach denselben Regeln wie in Bern abgelesen. Stichproben habe ich selbst gegen die Bögen geprüft (Obergasse 4, Oberes Thellunghaus, Wasenstrasse 34, Bözingenstrasse 32 und 36); sie stimmen.
- **Beim Ablesen weggelassen (42 Objekte):**
  - Kirchen, Synagoge, Krematorium;
  - Innenräume, historische Schwarzweissbilder, Fotos von Stadtmodellen, Dämmerungsaufnahmen;
  - Häuserzeilen in mehreren Farben, bei denen nicht klar ist, welches Haus gemeint ist (u. a. Untergasse 28, Obergasse 27, Mittelstrasse 11, Dufourstrasse 49);
  - Häuser hinter Bäumen, Unterstände ohne Wand, Ausschnitte von Grossbauten (Neues Museum Biel, Kino Rex, Schlachthof).
- **Von mir zurückgenommen (21 Objekte, unsichere Zuordnung):**
  - Gerbergasse 15, 19, 21, 23, 27 und 31: Die Hausnummern auf den Fotos passen nicht zu den Wikidata-Adressen.
  - Obergasse 10, Plänkestrasse 11, Neuengasse 19, Jean-Sessler-Strasse 3, Unionsgasse 8, Zentralstrasse 11, General Motors, Lokomotivdepot, Schlössli Mett, Sekundarschule Rittermatte, Gefängnis, Rüschlistrasse 5, das Pfarrhaus Mett (nur Rückseite) und zwei Häuser, die zur Hälfte von Pflanzen verdeckt sind.
- **Nicht eingetragen (13 Objekte):**
  - 12 Objekte liegen auf einem Spielhaus, das schon einen Eintrag hat oder ein Rechteck mit einer anderen Zeile dieser Runde teilt.
    - Bei Collègegasse 1/2, Obergässli 4/6 und Obergasse 16/18 bilden je zwei Häuser ein Spielhaus; eingetragen ist das erste.
    - Untergasse 41, Gerbergasse 45, Nidaugasse 24, Rathausgässli 6, Ring 11, Ring 14, Brunngasse 11, Rosiusturm (Römergässli 4) und Museumstrasse 1 liegen auf Rechtecken mit älteren Einträgen.
  - Juravorstadt 9 hat schon einen Eintrag aus einer früheren Runde.
- **Bern, Nachtrag:** Die 21 in der dreizehnten Runde fehlenden Berner Fotos wurden nachgeladen. Davon kamen 5 durch. Eingetragen sind 4: Taunerhaus Hubelstrasse 27, Hochhaus Schwabgut (Schwabstrasse 70), Bauernhaus Flugbrunnen 394 und Landsitz Birchi in Bremgarten. Die Kirche an der Oberen Zollgasse ist weggelassen.
- **Farben:** genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 140 neue Einträge in der Berner Kantonsdatei (136 Biel, 4 Bern).
  - Landesweit sind es jetzt 4130 Wahrzeichen auf Spielgebäuden.
  - Gegenüber dem vorherigen Stand: 140 neu, 0 geändert, 0 entfallen.
  - Kein neuer Eintrag überlappt einen anderen mehr als zu 80 %.
  - Unverändert 720 automatisch erkannte Kirchen.
  - Die Kantonsdatei ist nur ergänzt.
- **Sichtprüfung** (lokal, vorher und nachher, Oberes Thellunghaus, Wasenstrasse 34, Flugbrunnen 394): 0 Seitenfehler.
  - Die Schilder nennen jetzt die neuen Häuser.
  - Das Bauernhaus Flugbrunnen erscheint weiss mit dunklem Riegelwerk statt lachsfarben.

| Adresse | Wikidata-Objekt | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Kanalgasse / Rue du Canal 31 (Biel) | Ehemaliges französisches Pfarrhaus (um 1750) ([Q123262713](https://www.wikidata.org/wiki/Q123262713)) | altstadt, Wand #dddbd6 | [Foto](https://commons.wikimedia.org/wiki/File:Untergasse-10.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Kanalgasse / Rue du Canal 35 (Biel) | Wohnhaus  (Ende 16. Jh.) ([Q123263266](https://www.wikidata.org/wiki/Q123263266)) | altstadt, Wand #ebd3b8, Läden #8a9c78 | [Foto](https://commons.wikimedia.org/wiki/File:Untergasse-14.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Rue de Nidau / Nidaugasse 1 (Biel) | Wohn- und Geschäftshaus (1896) ([Q123363376](https://www.wikidata.org/wiki/Q123363376)) | gruenderzeit, Wand #d3d1ca | [Foto](https://commons.wikimedia.org/wiki/File:Nidaugasse-1.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Burggasse / Rue du Bourg 20 (Biel) | Wohnhaus (1840/1850) ([Q123363381](https://www.wikidata.org/wiki/Q123363381)) | altstadt_laeden, Wand #e8c8a0, Läden #3f8a4a, Sockel #6b6c70 | [Foto](https://commons.wikimedia.org/wiki/File:Burggasse-20.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Burggasse / Rue du Bourg 31 (Biel) | Wohnhaus (1471) ([Q123367990](https://www.wikidata.org/wiki/Q123367990)) | altstadt, Wand #ebbd94, Läden #24402f, Sockel #8f8a83 | [Foto](https://commons.wikimedia.org/wiki/File:Burggasse-31.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Collègegasse / Rue du Collège 1 (Biel) | Wohnhaus (um 1640) ([Q123385373](https://www.wikidata.org/wiki/Q123385373)) | altstadt_laeden, Wand #9f4641, Läden #e0e0dc, Sockel #8e8d8a | [Foto](https://commons.wikimedia.org/wiki/File:Collegegasse-1.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Obergässli / Ruelle du Haut 4 (Biel) | Wohnhaus (1596) ([Q124756490](https://www.wikidata.org/wiki/Q124756490)) | altstadt, Wand #9e9c8e | [Foto](https://commons.wikimedia.org/wiki/File:Obergaessli-4.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Rue Basse / Untergasse 22 (Biel) | Wohnhaus (2. Hälfte 16. Jh.) ([Q124756498](https://www.wikidata.org/wiki/Q124756498)) | altstadt, Wand #a97b60 | [Foto](https://commons.wikimedia.org/wiki/File:Untergasse-22.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Faubourg du Jura / Juravorstadt 2a (Biel) | Wartehäuschen der städtischen Verkehrsbetriebe (1933) ([Q113501779](https://www.wikidata.org/wiki/Q113501779)) | modern, Wand #e2c38c | [Foto](https://commons.wikimedia.org/wiki/File:Wartehaus-Juravorstadt-2a.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Rue Haute / Obergasse 22 (Biel) | Wohnhaus (15. Jh. / 14. Jh.) ([Q116852444](https://www.wikidata.org/wiki/Q116852444)) | laube, Wand #a8946a, Läden #6d5c4c, Sockel #c9c2b4 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Obergasse_22.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Rue Haute / Obergasse 31 (Biel) | Wohnhaus (1876) ([Q117075596](https://www.wikidata.org/wiki/Q117075596)) | putz, Wand #f3f2ec, Läden #4f6585 | [Foto](https://commons.wikimedia.org/wiki/File:Obergasse_31-33,_Biel_-_Bienne.jpg) · Rudolf H. Boettcher · CC BY-SA 4.0 · 2022 |
| Faubourg du Jura / Juravorstadt 3 (Biel) | Ehemaliger Zehntenspeicher ([Q123263421](https://www.wikidata.org/wiki/Q123263421)) | putz, Wand #e2dcc6 | [Foto](https://commons.wikimedia.org/wiki/File:Zehntenspeicher_Biel_Juravorstadt-3.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Faubourg du Jura / Juravorstadt 1 (Biel) | Ehemaliges Zollhaus (15. Jh.) ([Q123263588](https://www.wikidata.org/wiki/Q123263588)) | altstadt, Wand #c6876f, Läden #a8352f | [Foto](https://commons.wikimedia.org/wiki/File:Ehemaliges_Zollhaus_Juravorstadt_1.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Rue Basse / Untergasse 25 (Biel) | Wohnhaus mit Restaurant ([Q123263655](https://www.wikidata.org/wiki/Q123263655)) | altstadt_laeden, Wand #cfd3d3, Läden #9ea2a6, Sockel #b39a6a | [Foto](https://commons.wikimedia.org/wiki/File:Untergasse-25.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Faubourg du Jura / Juravorstadt 10 (Biel) | Wohnhaus (um 1836) ([Q124756472](https://www.wikidata.org/wiki/Q124756472)) | putz, Wand #e2cea8, Sockel #aeaeac | [Foto](https://commons.wikimedia.org/wiki/File:Juravorstadt-10.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Faubourg du Jura / Juravorstadt 21 (Biel) | Wohnhaus mit Kaufladen (1857) ([Q124756505](https://www.wikidata.org/wiki/Q124756505)) | putz, Wand #ecebe8, Läden #d6aa50 | [Foto](https://commons.wikimedia.org/wiki/File:Juravorstadt-21.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Brunngasse / Rue des Fontaines 1 (Biel) | Ehemalige Brauerei Moll (um 1855) ([Q126300706](https://www.wikidata.org/wiki/Q126300706)) | altstadt, Wand #c2bab0, Läden #2e5352 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Brunngasse_1.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Rue Haute / Obergasse 8 (Biel) | Haus zur Schal (um 1760) ([Q126300714](https://www.wikidata.org/wiki/Q126300714)) | altstadt, Wand #d8c08e, Läden #2f6264 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Obergasse_8.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Brunngasse / Rue des Fontaines 3 (Biel) | Wohnhaus (Ende 19. Jh.) ([Q126300733](https://www.wikidata.org/wiki/Q126300733)) | altstadt, Wand #c8c5ae | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Brunngasse_3.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Rue Haute / Obergasse 6 (Biel) | Wohngebäude (um 1750) ([Q126300750](https://www.wikidata.org/wiki/Q126300750)) | altstadt_laeden, Wand #bec1d0, Sockel #c2b07a | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Obergasse_6.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Brunngasse / Rue des Fontaines 9 (Biel) | Wohnhaus mit Feuerwehrgarage (2. H. 19. Jh.) ([Q126300816](https://www.wikidata.org/wiki/Q126300816)) | altstadt, Wand #bfc3cc, Läden #b4b59c | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Brunngasse_9.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Rue Haute / Obergasse 4 (Biel) | Wohnhaus mit Läden (1852) ([Q126300829](https://www.wikidata.org/wiki/Q126300829)) | altstadt_laeden, Wand #dddad0, Läden #7b8268, Sockel #b09a6a | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Obergasse_4.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Rue Haute / Obergasse 20 (Biel) | Oberes Thellunghaus (1666 / 16.Jh.) ([Q136695610](https://www.wikidata.org/wiki/Q136695610)) | laube, Wand #a39e8e, Läden #23595c, Sockel #cac6bc | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Obergasse_20.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Rue Haute / Obergasse 24 (Biel) | Fürstenhaus (16.Jh.) ([Q136698304](https://www.wikidata.org/wiki/Q136698304)) | altstadt, Wand #dcd6c8 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Obergasse_24_24a.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Rue Haute / Obergasse 14 (Biel) | Zwei Wohnhäuser (1619) ([Q136700598](https://www.wikidata.org/wiki/Q136700598)) | laube, Wand #d6d0c5, Läden #535640 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Obergasse_14_14a.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2025 |
| Rue Haute / Obergasse 16 (Biel) | Wohnhaus (um 1600) ([Q136702281](https://www.wikidata.org/wiki/Q136702281)) | laube, Wand #c9aea7, Läden #5e5955, Sockel #c8c5be | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Obergasse_16_16a.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2025 |
| Rue Basse / Untergasse 23 (Biel) | Wohnhaus (1. Hälfte 19. Jh.) ([Q136705626](https://www.wikidata.org/wiki/Q136705626)) | altstadt_laeden, Wand #d3c6ba | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Untergasse_23.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2025 |
| Rue du Jura / Jurastrasse 1 (Biel) | Wohn- und Gewerbebau (um 1800) ([Q136749193](https://www.wikidata.org/wiki/Q136749193)) | putz, Wand #ccc9a0, Läden #344d40 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Jurastrasse_1.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2025 |
| Faubourg du Lac / Seevorstadt 17 (Biel) | Ehemalige Dependance des Landsitzes "Seefels" ([Q29651805](https://www.wikidata.org/wiki/Q29651805)) | stein, Wand #cfc8b8, Läden #56704a | [Foto](https://commons.wikimedia.org/wiki/File:Seevorstadt-17.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Faubourg du Lac / Seevorstadt 21 (Biel) | Talstation der Drahtseilbahn Magglingen ([Q29651833](https://www.wikidata.org/wiki/Q29651833)) | riegel_dunkel, Wand #e8e8e4 | [Foto](https://commons.wikimedia.org/wiki/File:Talstation_Magglingenbahn_Biel.jpg) · TimotheusB · CC BY 4.0 · 2015 |
| Faubourg du Lac / Seevorstadt 46 (Biel) | Wohnheim Mutter und Kind ([Q114680114](https://www.wikidata.org/wiki/Q114680114)) | modern, Wand #d0d4d6 | [Foto](https://commons.wikimedia.org/wiki/File:Heim_Mutter_und_Kind,_Biel.jpg) · Rudolf H. Boettcher · CC BY-SA 4.0 · 2022 |
| Schüsspromenade / Promenade de la Suze 24 (Biel) | Ehemaliges Kesselhaus der Indienne-Manufaktur (1798) ([Q123263427](https://www.wikidata.org/wiki/Q123263427)) | putz, Wand #e8e8e5 | [Foto](https://commons.wikimedia.org/wiki/File:Schuesspromenade-24.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Schüsspromenade / Promenade de la Suze 18 (Biel) | Ehemaliges Mechanikgebäude der Indienne-Manufaktur (1766) ([Q123263429](https://www.wikidata.org/wiki/Q123263429)) | putz, Wand #e6e4d6, Läden #213d36 | [Foto](https://commons.wikimedia.org/wiki/File:Schuesspromenade-18-2.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Faubourg du Lac / Seevorstadt 54 (Biel) | Ehemaliges Tröcknegebäude der Indienne-Manufaktur (1785/86) ([Q123263433](https://www.wikidata.org/wiki/Q123263433)) | putz, Wand #d9bfbc, Läden #c2c5ca, Sockel #b4b5b8 | [Foto](https://commons.wikimedia.org/wiki/File:Seevorstadt-54-56.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Rue Karl-Neuhaus / Karl-Neuhaus-Strasse 34 (Biel) | Villa mit Praxis (um 1875) ([Q123263441](https://www.wikidata.org/wiki/Q123263441)) | gruenderzeit, Wand #ddd6cc | [Foto](https://commons.wikimedia.org/wiki/File:Karl-Neuhausstrasse34-unt-Quai-35.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Rue Karl-Neuhaus / Karl-Neuhaus-Strasse 8 (Biel) | Wohn- und Bürohaus (1906) ([Q123263445](https://www.wikidata.org/wiki/Q123263445)) | putz, Wand #ebeae6, Läden #7a2d2b | [Foto](https://commons.wikimedia.org/wiki/File:Neuhausstrasse-8.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Rue Karl-Neuhaus / Karl-Neuhaus-Strasse 11 (Biel) | Doppelwohnhaus (1928) ([Q123358673](https://www.wikidata.org/wiki/Q123358673)) | putz, Wand #c9c4bc | [Foto](https://commons.wikimedia.org/wiki/File:Neuhausstrasse-11-13.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Quai du Bas / Unterer Quai 31 (Biel) | Mehrfamilienhaus ([Q123363373](https://www.wikidata.org/wiki/Q123363373)) | gruenderzeit, Wand #e3e3e2, Sockel #9a988e | [Foto](https://commons.wikimedia.org/wiki/File:Unt-Quai-31.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Rüschlistrasse / Rue du Rüschli 2 (Biel) | Wohn- und Geschäftshaus (1899) ([Q123367989](https://www.wikidata.org/wiki/Q123367989)) | gruenderzeit, Wand #eeeeea, Sockel #9a9890 | [Foto](https://commons.wikimedia.org/wiki/File:Rueschlistrasse-2-Seevorstadt-58.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Plänkestrasse / Rue de la Plänke 6 (Biel) | Doppelwohnhaus (1904) ([Q123375508](https://www.wikidata.org/wiki/Q123375508)) | gruenderzeit, Wand #9e9c98 | [Foto](https://commons.wikimedia.org/wiki/File:Plaenkestrasse-6-8.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Rue Karl-Neuhaus / Karl-Neuhaus-Strasse 21 (Biel) | Wohnhaus (1891) ([Q124756474](https://www.wikidata.org/wiki/Q124756474)) | gruenderzeit, Wand #cdc9bf | [Foto](https://commons.wikimedia.org/wiki/File:Karl-Neuhausstrasse-21.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Neuengasse / Rue Neuve 20 (Biel) | Wohnhaus (1891) ([Q124756481](https://www.wikidata.org/wiki/Q124756481)) | gruenderzeit, Wand #c8c4b9 | [Foto](https://commons.wikimedia.org/wiki/File:Neuengasse-20.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Quai du Bas / Unterer Quai 27 (Biel) | Wohnhaus (1902/03) ([Q124756495](https://www.wikidata.org/wiki/Q124756495)) | backstein, Wand #b5785c, Sockel #ddd1bf | [Foto](https://commons.wikimedia.org/wiki/File:Unt-Quai-27.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Quai du Bas / Unterer Quai 29 (Biel) | Wohnhaus (1898) ([Q124756496](https://www.wikidata.org/wiki/Q124756496)) | gruenderzeit, Wand #e7e3d6 | [Foto](https://commons.wikimedia.org/wiki/File:Unt-Quai-29.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Quai du Bas / Unterer Quai 102a (Biel) | Autogarage mit Wohnung (1912) ([Q136801752](https://www.wikidata.org/wiki/Q136801752)) | putz, Wand #e3d9c4, Sockel #bfa47c | [Foto](https://commons.wikimedia.org/wiki/File:Car_garage_with_Apartment_(1912).jpg) · Barochat · CC BY-SA 3.0 · 2026 |
| Rue Centrale / Zentralstrasse 45 (Biel) | Haus Jordi-Kocher ([Q19362529](https://www.wikidata.org/wiki/Q19362529)) | gruenderzeit, Wand #ddd2ba | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Jordi-Kocher,_Biel,_Juni_2022.jpg) · Lantus · CC BY-SA 3.0 · 2022 |
| Rue Jakob-Rosius / Jakob-Rosius-Strasse 3 (Biel) | Haus Byfang ([Q29651797](https://www.wikidata.org/wiki/Q29651797)) | putz, Wand #dcd3c3, Läden #b4b5b0 | [Foto](https://commons.wikimedia.org/wiki/File:Rosius-1-3.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Lindenegg / Coin-des-Tilleuls 5 (Biel) | Villa Lindenegg ([Q112686917](https://www.wikidata.org/wiki/Q112686917)) | putz, Wand #e8e3d4, Läden #aaa27a | [Foto](https://commons.wikimedia.org/wiki/File:Lindenegg_Biel.jpg) · Tankstellenidau · CC BY-SA 3.0 · 2011 |
| Burggasse / Rue du Bourg 17 (Biel) | Ehemalige städtische Badstube (1608) ([Q123263420](https://www.wikidata.org/wiki/Q123263420)) | altstadt_laeden, Wand #e2d9cb | [Foto](https://commons.wikimedia.org/wiki/File:Burggasse-17.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Quai du Bas / Unterer Quai 45 (Biel) | Ehemaliges Hotel zum Blauen Kreuz ([Q123263426](https://www.wikidata.org/wiki/Q123263426)) | hotel, Wand #dcd8cf | [Foto](https://commons.wikimedia.org/wiki/File:Unterer-Quai-45.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Rüschlistrasse / Rue du Rüschli 12 (Biel) | Villa La Prévôtoise (um 1860) ([Q123263440](https://www.wikidata.org/wiki/Q123263440)) | putz, Wand #d9d8d2, Läden #3f6b3d, Sockel #8e8a74 | [Foto](https://commons.wikimedia.org/wiki/File:Rueschlistrasse-12.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Adam-Friedrich-Molz-Gasse / Rue Adam-Friedrich-Molz 8 (Biel) | Wohn- und Geschäftshaus (1913) ([Q123263447](https://www.wikidata.org/wiki/Q123263447)) | gruenderzeit, Wand #737769, Sockel #c4a46a | [Foto](https://commons.wikimedia.org/wiki/File:Molzgasse-8.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Rüschlistrasse / Rue du Rüschli 28 (Biel) | Wohnhauszeile ([Q123263497](https://www.wikidata.org/wiki/Q123263497)) | gruenderzeit, Wand #e8e2d8, Läden #8a94a2, Sockel #9ea2a8 | [Foto](https://commons.wikimedia.org/wiki/File:Rueschlistrasse-28.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Burggasse / Rue du Bourg 21 (Biel) | Erstes Bieler Amthaus (1858) ([Q123263589](https://www.wikidata.org/wiki/Q123263589)) | putz, Wand #e4e2dc, Sockel #807a5c | [Foto](https://commons.wikimedia.org/wiki/File:Burggasse-21.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| General-Dufour-Strasse / Rue du Général-Dufour 13 (Biel) | Wohn- und Geschäftshaus (1899) ([Q123344888](https://www.wikidata.org/wiki/Q123344888)) | backstein, Wand #ad8c80, Sockel #e0d4bc | [Foto](https://commons.wikimedia.org/wiki/File:Dufourstrasse-13.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Burggasse / Rue du Bourg 13 (Biel) | Wohnhaus (spätmittelalterlich) ([Q123358694](https://www.wikidata.org/wiki/Q123358694)) | altstadt_laeden, Wand #c9c0b6, Läden #6a4a36 | [Foto](https://commons.wikimedia.org/wiki/File:Burggasse-13.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Rue de Nidau / Nidaugasse 62 (Biel) | Wohn- und Geschäftshaus (1898) ([Q123367988](https://www.wikidata.org/wiki/Q123367988)) | backstein, Wand #cd9a78 | [Foto](https://commons.wikimedia.org/wiki/File:Nidaugasse-62-Sesslerstrasse-7.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Burggasse / Rue du Bourg 4 (Biel) | Wohnhaus (1844) ([Q123367991](https://www.wikidata.org/wiki/Q123367991)) | altstadt, Wand #e2cdbd | [Foto](https://commons.wikimedia.org/wiki/File:Burggasse-4.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Burggasse / Rue du Bourg 9 (Biel) | Wohnhaus (spätmittelalterlich) ([Q123375511](https://www.wikidata.org/wiki/Q123375511)) | altstadt_laeden, Wand #b8b6a4, Läden #2e5a46 | [Foto](https://commons.wikimedia.org/wiki/File:Burggasse-9.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Rue Jakob-Rosius / Jakob-Rosius-Strasse 6 (Biel) | Wohnhaus (1840) ([Q124756471](https://www.wikidata.org/wiki/Q124756471)) | putz, Wand #c9b2a3, Läden #5a3a2a | [Foto](https://commons.wikimedia.org/wiki/File:Rosius-6.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Rüschlistrasse / Rue du Rüschli 24 (Biel) | Wohnhaus (um 1890) ([Q124756492](https://www.wikidata.org/wiki/Q124756492)) | gruenderzeit, Wand #dbbbb0, Sockel #a5a6a0 | [Foto](https://commons.wikimedia.org/wiki/File:Rueschlistrasse-24.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Rue de Nidau / Nidaugasse 34 (Biel) | Wohnhaus mit Kaufladen (1911) ([Q124756507](https://www.wikidata.org/wiki/Q124756507)) | putz, Wand #c6bdb4 | [Foto](https://commons.wikimedia.org/wiki/File:Nidaugasse-28.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Kanalgasse / Rue du Canal 1 (Biel) | Blumensteinhaus (1748) ([Q126300702](https://www.wikidata.org/wiki/Q126300702)) | putz, Wand #d0cdc6 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Kanalgasse_1-front.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Rue de Nidau / Nidaugasse 46 (Biel) | Wohn- und Geschäftshaus "Hohes Eck" (1852) ([Q126340986](https://www.wikidata.org/wiki/Q126340986)) | putz, Wand #c4bca9 | [Foto](https://commons.wikimedia.org/wiki/File:Nidaugasse-46.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Rathausgässli / Ruelle de l'Hôtel-de-Ville 3 (Biel) | Verwaltungsgebäude (2. Hälfte 18. Jh.) ([Q126300724](https://www.wikidata.org/wiki/Q126300724)) | altstadt, Wand #e2e0da, Läden #857f55, Sockel #b5ad98 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Rathausgaessli_3.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Kanalgasse / Rue du Canal 11 (Biel) | Wohn- und Geschäftshaus (um 1870) ([Q126300728](https://www.wikidata.org/wiki/Q126300728)) | kalkstein, Wand #aca58b | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Kanalgasse_11.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Kanalgasse / Rue du Canal 7 (Biel) | Wohn- und Geschäftshaus (1701) ([Q126300730](https://www.wikidata.org/wiki/Q126300730)) | altstadt_laeden, Wand #dcdeda, Läden #8fb7ad | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Schmiedengasse_8.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Untergässli / Ruelle du Bas 4 (Biel) | Wohnhaus (16. Jh. / 2. Hälfte 19. Jh.) ([Q126300805](https://www.wikidata.org/wiki/Q126300805)) | altstadt_laeden, Wand #dddcda, Läden #6a3a55 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Untergaessli_4.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Kanalgasse / Rue du Canal 13 (Biel) | Wohnhaus mit Kaufladen (1893) ([Q126300818](https://www.wikidata.org/wiki/Q126300818)) | backstein, Wand #b6a17e, Sockel #9a9890 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Kanalgasse_13.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Untergässli / Ruelle du Bas 6 (Biel) | Wohnhaus mit Werkstatt/Laden (16. Jh.) ([Q126300831](https://www.wikidata.org/wiki/Q126300831)) | altstadt_laeden, Wand #b9c7ba | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Untergaessli_6.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Rue Jakob-Rosius / Jakob-Rosius-Strasse 18 (Biel) | Wohnhaus mit Restaurant (1736) ([Q136695167](https://www.wikidata.org/wiki/Q136695167)) | altstadt_laeden, Wand #e0dfda | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Jakob-Rosius-Strasse_18.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2025 |
| Faubourg du Lac / Seevorstadt 6 (Biel) | Ehemaliges Hauptgebäude OMEGA ([Q29651794](https://www.wikidata.org/wiki/Q29651794)) | buero, Wand #aab1b3 | [Foto](https://commons.wikimedia.org/wiki/File:Swatchgroup_Biel.jpg) · TimotheusB · CC BY 4.0 · 2015 |
| Place de la Gare / Bahnhofplatz 8 (Biel) | Wohn- und Geschäftshaus Atlantic House ([Q113483473](https://www.wikidata.org/wiki/Q113483473)) | modern, Wand #93c5b5 | [Foto](https://commons.wikimedia.org/wiki/File:Atlantic_House_Fassade.jpg) · Schiplagerheide · CC0 · 2022 |
| Rue Johann-Verresius / Johann-Verresius-Strasse 4 (Biel) | 6 Mehrfamilienhäuser ([Q113500116](https://www.wikidata.org/wiki/Q113500116)) | wohnblock, Wand #d0d0cc | [Foto](https://commons.wikimedia.org/wiki/File:Johann-Verresius-Strasse_4-14,_Biel_-_Bienne.jpg) · Rudolf H. Boettcher · CC BY-SA 4.0 · 2022 |
| Rue des Marchandises / Güterstrasse 4 (Biel) | 4 Mehrfamilienhäuser ([Q113500218](https://www.wikidata.org/wiki/Q113500218)) | wohnblock, Wand #e2e0d8 | [Foto](https://commons.wikimedia.org/wiki/File:G%C3%BCterstrasse,_Biel_-_Bienne.jpg) · Rudolf H. Boettcher · CC BY-SA 4.0 · 2022 |
| Rue d'Aarberg / Aarbergstrasse 119 (Biel) | Aarbergerhof ([Q113501981](https://www.wikidata.org/wiki/Q113501981)) | modern, Wand #efe7a6 | [Foto](https://commons.wikimedia.org/wiki/File:Aarbergerhof,_Biel_-_Bienne.jpg) · Rudolf H. Boettcher · CC BY-SA 4.0 · 2022 |
| Rue du Débarcadère / Ländtestrasse 1 (Biel) | Einfamilienhaus ([Q113825797](https://www.wikidata.org/wiki/Q113825797)) | modern, Wand #e6e8e3 | [Foto](https://commons.wikimedia.org/wiki/File:L%C3%A4ndtestrasse_1,_Biel_-_Bienne.jpg) · Rudolf H. Boettcher · CC BY-SA 4.0 · 2022 |
| Rue de la Gare / Bahnhofstrasse 2 (Biel) | 5 Wohn- und Geschäftshäuser (1932–1940) ([Q136769287](https://www.wikidata.org/wiki/Q136769287)) | modern, Wand #e9e6e0 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_-_Bienne_-_Bahnhofstrasse_2,_4,_6,_8,_12_-_panoramio_(22)_(cropped).jpg) · Patrick Nouhailler's… · CC BY-SA 3.0 · 2013 |
| Rue des Prés / Mattenstrasse 1 (Biel) | Achtteilige Mehrfamilienhauszeile (1932/33) ([Q136802930](https://www.wikidata.org/wiki/Q136802930)) | wohnblock, Wand #e6dad5 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Murtenstrasse_49_51_53_55_57.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2026 |
| Rue du Viaduc / Viaduktstrasse 31 (Biel) | Wohnhaus mit Uhrenatelier (1906) ([Q136821062](https://www.wikidata.org/wiki/Q136821062)) | riegel_dunkel, Wand #e6dab8, Läden #a03832 | [Foto](https://commons.wikimedia.org/wiki/File:Residential_Building_with_Watchmaker%27s_Workshop_(1906).jpg) · Barochat · CC BY-SA 3.0 · 2026 |
| Schüsspromenade / Promenade de la Suze 14d (Biel) | Kleinfabrik mit Turbinenhaus und Stauwehr (1893) ([Q136890660](https://www.wikidata.org/wiki/Q136890660)) | putz, Wand #efeeeb | [Foto](https://commons.wikimedia.org/wiki/File:Parc_Elfenau_Biel-Bienne_-_panoramio_(1).jpg) · Patrick Nouhailler's… · CC BY-SA 3.0 · 2013 |
| General-Dufour-Strasse / Rue du Général-Dufour 25 (Biel) | Wohn- und Geschäftshaus «Sporting» ([Q111329216](https://www.wikidata.org/wiki/Q111329216)) | modern, Wand #e4e6e8 | [Foto](https://commons.wikimedia.org/wiki/File:Sporting_-_Biel_Bienne.jpg) · Rudolf H. Boettcher · CC BY-SA 4.0 · 2022 |
| Freiestrasse / Rue Franche 2 (Biel) | Wohn- und Geschäftshaus (1960) ([Q111436329](https://www.wikidata.org/wiki/Q111436329)) | modern, Wand #edf0f0 | [Foto](https://commons.wikimedia.org/wiki/File:Biel,_Freiestrasse_2.jpg) · Rudolf H. Boettcher · CC BY-SA 4.0 · 2022 |
| Faubourg du Jura / Juravorstadt 41 (Biel) | Villa Choisy ([Q111462439](https://www.wikidata.org/wiki/Q111462439)) | putz, Wand #ece4cc | [Foto](https://commons.wikimedia.org/wiki/File:Biel,_Villa_Choisy.jpg) · Rudolf H. Boettcher · CC BY-SA 4.0 · 2022 |
| Rue des Tanneurs / Gerbergasse 56 (Biel) | Grand Garage Göuffi ([Q113501145](https://www.wikidata.org/wiki/Q113501145)) | putz, Wand #e8e8e4, Läden #c4c5c2 | [Foto](https://commons.wikimedia.org/wiki/File:Grand_Garage_G%C3%B6uffi,_Biel_-_Bienne.jpg) · Rudolf H. Boettcher · CC BY-SA 4.0 · 2022 |
| Faubourg du Jura / Juravorstadt 14 (Biel) | Doppel-Zweifamilienhaus (1929) ([Q123263409](https://www.wikidata.org/wiki/Q123263409)) | putz, Wand #d8c098 | [Foto](https://commons.wikimedia.org/wiki/File:Juravorstadt-14-16.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Neumarktstrasse / Rue du Marché-Neuf 64 (Biel) | Wohlfahrtshaus der Vereinigten Drahtwerke Biel ([Q123263516](https://www.wikidata.org/wiki/Q123263516)) | putz, Wand #d0c7b6 | [Foto](https://commons.wikimedia.org/wiki/File:Wohlfahrtshaus_der_Vereinigten_Drahtwerke_Biel-01.jpg) · MHM55 · CC BY-SA 4.0 · 2022 |
| General-Dufour-Strasse / Rue du Général-Dufour 44 (Biel) | Wohnhaus mit Laden (1897) ([Q126300821](https://www.wikidata.org/wiki/Q126300821)) | gruenderzeit, Wand #c2a660, Sockel #c3c2bd | [Foto](https://commons.wikimedia.org/wiki/File:Biel_General-Dufour-Strasse_44.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| General-Dufour-Strasse / Rue du Général-Dufour 75 (Biel) | Wohnhaus (1902) ([Q126300823](https://www.wikidata.org/wiki/Q126300823)) | backstein, Wand #b8714f, Sockel #a9a9a7 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_General-Dufour-Strasse_75-77-quer.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Rue du Jura / Jurastrasse 27 (Biel) | Wohnhaus (1906) ([Q136768484](https://www.wikidata.org/wiki/Q136768484)) | gruenderzeit, Wand #e2cfa2 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Jurastrasse_27_Mittelstrasse_16.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2025 |
| Rue Centrale / Zentralstrasse 99 (Biel) | Wohn- und Geschäftshaus (1902/03) ([Q136779393](https://www.wikidata.org/wiki/Q136779393)) | gruenderzeit, Wand #c89d88, Sockel #ddd0a4 | [Foto](https://commons.wikimedia.org/wiki/File:Residential_and_Commercial_Building_(1902-03).jpg) · Barochat · CC BY-SA 3.0 · 2026 |
| Rue Centrale / Zentralstrasse 101 (Biel) | Etagenwohnhaus mit Laden (1902) ([Q136779784](https://www.wikidata.org/wiki/Q136779784)) | gruenderzeit, Wand #eeebe1 | [Foto](https://commons.wikimedia.org/wiki/File:Apartment_Building_with_Shop_(1902).jpg) · Barochat · CC BY-SA 3.0 · 2026 |
| Rue Centrale / Zentralstrasse 105 (Biel) | Doppel-Mehrfamilienhaus mit Läden (1900) ([Q136779897](https://www.wikidata.org/wiki/Q136779897)) | gruenderzeit, Wand #dcc79c | [Foto](https://commons.wikimedia.org/wiki/File:Double_Apartment_Building_with_Shops_(1900).jpg) · Barochat · CC BY-SA 3.0 · 2026 |
| Rue des Prés / Mattenstrasse 88 (Biel) | Mattenhof (1875) ([Q136789218](https://www.wikidata.org/wiki/Q136789218)) | putz, Wand #e4c5b8 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Mattenstrasse_88.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2026 |
| Gottfried-Ischer-Weg / Chemin Gottfried-Ischer 7 (Biel) | Bauernhaus ([Q29651814](https://www.wikidata.org/wiki/Q29651814)) | holz_dunkel, Wand #503c30, Sockel #ebebea | [Foto](https://commons.wikimedia.org/wiki/File:Gottfried-Ischerweg-7.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2017 |
| Faubourg du Jura / Juravorstadt 39 (Biel) | Villa Favorita ([Q123260189](https://www.wikidata.org/wiki/Q123260189)) | putz, Wand #e0d2a6, Läden #bdbcb0 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Favorita,_Biel_-_Bienne.jpg) · Rudolf H. Boettcher · CC BY-SA 4.0 · 2022 |
| Rue des Fleurs / Blumenstrasse 40 (Biel) | Doppelwohnhaus (1903) ([Q123263410](https://www.wikidata.org/wiki/Q123263410)) | putz, Wand #c9bfae, Läden #7e5444 | [Foto](https://commons.wikimedia.org/wiki/File:2021-Blumenstrasse-40-42.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| General-Dufour-Strasse / Rue du Général-Dufour 147 (Biel) | Vier Wohn- und Geschäftshäuser (1926–1930) ([Q123263437](https://www.wikidata.org/wiki/Q123263437)) | putz, Wand #f5d6cf, Läden #a8424f | [Foto](https://commons.wikimedia.org/wiki/File:2021-Dufourstrasse-147-151.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Bubenberg-Strasse / Rue Bubenberg 9 (Biel) | Gesellschaftshaus ([Q123263501](https://www.wikidata.org/wiki/Q123263501)) | putz, Wand #d9d1b6 | [Foto](https://commons.wikimedia.org/wiki/File:Bubenbergstrasse-9_ehemailiges_Restaurant_Union.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Bözingenstrasse / Rue de Boujean 34 (Biel) | Lagerhaus mit Wohnungen ([Q123263506](https://www.wikidata.org/wiki/Q123263506)) | industrie, Wand #d6d6d3, Sockel #74787a | [Foto](https://commons.wikimedia.org/wiki/File:2021-Boezingenstrasse-34.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Bözingenstrasse / Rue de Boujean 38 (Biel) | Mehrfamilienhaus mit Laden (1898/99) ([Q123263513](https://www.wikidata.org/wiki/Q123263513)) | gruenderzeit, Wand #b5a391, Sockel #c2b59d | [Foto](https://commons.wikimedia.org/wiki/File:2021-Boezingenstrasse-38.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| General-Dufour-Strasse / Rue du Général-Dufour 166 (Biel) | Wohnhaus Sporthof ([Q123263571](https://www.wikidata.org/wiki/Q123263571)) | wohnblock, Wand #cdc3b0 | [Foto](https://commons.wikimedia.org/wiki/File:2021-Dufourstrasse-166.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Rue Jakob-Stämpfli / Jakob-Stämpfli-Strasse 43 (Biel) | Ehemaliges Wohlfahrtsgebäude Omega SA ([Q123263586](https://www.wikidata.org/wiki/Q123263586)) | modern, Wand #dccbb3 | [Foto](https://commons.wikimedia.org/wiki/File:2021-Wohlfahtsgebaeude-Omega-8.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Rue du Wasen / Wasenstrasse 34 (Biel) | Wohnüberbauung Im Wasen ([Q123263890](https://www.wikidata.org/wiki/Q123263890)) | putz, Wand #cbb382, Läden #3d6a5f | [Foto](https://commons.wikimedia.org/wiki/File:2021-Wasenstrasse-34-46.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| General-Dufour-Strasse / Rue du Général-Dufour 141 (Biel) | Zwei Wohnhäuser mit Laden und Restaurant ([Q123263897](https://www.wikidata.org/wiki/Q123263897)) | gruenderzeit, Wand #ecebe7, Sockel #d4c9b5 | [Foto](https://commons.wikimedia.org/wiki/File:2021-Dufourstrasse-141-143.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Bözingenstrasse / Rue de Boujean 32 (Biel) | Wohn- und Geschäftshaus (1898) ([Q123344887](https://www.wikidata.org/wiki/Q123344887)) | backstein, Wand #bca67c | [Foto](https://commons.wikimedia.org/wiki/File:2021-Boezingenstrasse-32.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Bözingenstrasse / Rue de Boujean 36 (Biel) | Mehrfamilienhaus (1899) ([Q123358680](https://www.wikidata.org/wiki/Q123358680)) | gruenderzeit, Wand #d5d5d2 | [Foto](https://commons.wikimedia.org/wiki/File:2021-Boezingenstrasse-36.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Bözingenstrasse / Rue de Boujean 42 (Biel) | Mehrfamilienhaus (1897) ([Q123363372](https://www.wikidata.org/wiki/Q123363372)) | gruenderzeit, Wand #e2dccb, Läden #2f4c3f | [Foto](https://commons.wikimedia.org/wiki/File:2021-Boezingenstrasse-42.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Bözingenstrasse / Rue de Boujean 47 (Biel) | Wohnhaus (1946) ([Q123382616](https://www.wikidata.org/wiki/Q123382616)) | modern, Wand #ebebea | [Foto](https://commons.wikimedia.org/wiki/File:2021-Boezingenstrasse-47.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Faubourg du Jura / Juravorstadt 43 (Biel) | Remise Villa Choisy ([Q123424219](https://www.wikidata.org/wiki/Q123424219)) | backstein, Wand #b8695a | [Foto](https://commons.wikimedia.org/wiki/File:Biel_-_Bienne,_Villa_Choisy_-_Remise.jpg) · Rudolf H. Boettcher · CC BY-SA 4.0 · 2022 |
| Rue du Wasen / Wasenstrasse 10 (Biel) | Wohnhaus (1902) ([Q124756503](https://www.wikidata.org/wiki/Q124756503)) | backstein, Wand #c47a52, Sockel #cfc9b8 | [Foto](https://commons.wikimedia.org/wiki/File:2021-Wasenstrasse-10.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Rue du Wasen / Wasenstrasse 14 (Biel) | Mehrfamilienhaus (1840) ([Q124756504](https://www.wikidata.org/wiki/Q124756504)) | putz, Wand #e0dbca, Läden #2a4a3a | [Foto](https://commons.wikimedia.org/wiki/File:2021-Wasenstrasse-14-16.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Faubourg du Jura / Juravorstadt 29 (Biel) | Wohnhaus mit Kaufladen (um 1860) ([Q124756506](https://www.wikidata.org/wiki/Q124756506)) | altstadt_laeden, Wand #ecebe9, Läden #c8c8c6, Sockel #d8c4a6 | [Foto](https://commons.wikimedia.org/wiki/File:Juravorstadt-29.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Rue de l'Elfenau / Elfenaustrasse 2 (Biel) | Mehrfamilienhäuser (1884) ([Q136849404](https://www.wikidata.org/wiki/Q136849404)) | gruenderzeit, Wand #e2d5d4, Läden #7c2a35 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Elfenaustrasse_6_8.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2025 |
| Plänkestrasse / Rue de la Plänke 4 (Biel) | Wohnhaus (1904) ([Q136889110](https://www.wikidata.org/wiki/Q136889110)) | gruenderzeit, Wand #dcc1a7 | [Foto](https://commons.wikimedia.org/wiki/File:Residential_Building_(1904).jpg) · Barochat · CC BY-SA 3.0 · 2026 |
| Neuengasse / Rue Neuve 37 (Biel) | Wohnhäuser mit Läden (1858–1861) ([Q136731635](https://www.wikidata.org/wiki/Q136731635)) | putz, Wand #7d95ae | [Foto](https://commons.wikimedia.org/wiki/File:2024-Neuengasse-37-39-41.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2024 |
| Rue de l'Industrie / Industriegasse 3 (Biel) | Wohnhauszeile (1913) ([Q136733900](https://www.wikidata.org/wiki/Q136733900)) | gruenderzeit, Wand #dddbd5, Läden #476660 | [Foto](https://commons.wikimedia.org/wiki/File:2024-Industriegasse-3.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2024 |
| Rue de l'Union / Unionsgasse 2 (Biel) | Vierfamilienhaus (um 1875) ([Q136736354](https://www.wikidata.org/wiki/Q136736354)) | putz, Wand #e2bea0, Läden #5d7276, Sockel #aeaea6 | [Foto](https://commons.wikimedia.org/wiki/File:2024-Unionsgasse-2-2a.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2024 |
| Rüschlistrasse / Rue du Rüschli 9 (Biel) | Villenartiges Zweifamilienhaus (um 1870/1875) ([Q136736494](https://www.wikidata.org/wiki/Q136736494)) | gruenderzeit, Wand #e9cf9c, Läden #2f5f5c, Sockel #aeada7 | [Foto](https://commons.wikimedia.org/wiki/File:2024-Rueschlistrasse-9.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2024 |
| Rue de l'Industrie / Industriegasse 2 (Biel) | Wohnhauszeile (1876) ([Q136744537](https://www.wikidata.org/wiki/Q136744537)) | gruenderzeit, Wand #e2ddcc, Läden #2d473c | [Foto](https://commons.wikimedia.org/wiki/File:2024-Industriegasse-2-4-6-8.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2024 |
| Rue Centrale / Zentralstrasse 33 (Biel) | Wohnhaus mit Laden (um 1880) ([Q136758825](https://www.wikidata.org/wiki/Q136758825)) | gruenderzeit, Wand #c9cacd | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Zentralstrasse_33.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2026 |
| Rue de la Gare / Bahnhofstrasse 53 (Biel) | Wohn- und Geschäftshaus (1904) ([Q136802228](https://www.wikidata.org/wiki/Q136802228)) | gruenderzeit, Wand #eceeef | [Foto](https://commons.wikimedia.org/wiki/File:Residential_and_Commercial_Building_(1904).jpg) · Barochat · CC BY-SA 3.0 · 2026 |
| Paul-Robert-Weg / Chemin Paul-Robert 25 (Biel) | Campagne Oberes Ried ([Q123263407](https://www.wikidata.org/wiki/Q123263407)) | putz, Wand #ebebe9, Läden #2b5546 | [Foto](https://commons.wikimedia.org/wiki/File:Paul-Robertweg-25.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Route de Soleure / Solothurnstrasse 1 (Biel) | Ehemalige Drahtwerke / Schraubenfabrik (1918) ([Q123263416](https://www.wikidata.org/wiki/Q123263416)) | industrie, Wand #e4e2dd, Sockel #bfbdb6 | [Foto](https://commons.wikimedia.org/wiki/File:Solothurnstrasse-1.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Route de Soleure / Solothurnstrasse 7 (Biel) | Ehemaliges Schulhaus ([Q123263431](https://www.wikidata.org/wiki/Q123263431)) | putz, Wand #e8e8e4, Läden #973236 | [Foto](https://commons.wikimedia.org/wiki/File:Ehemaliges_Schulhaus_Solothurnstrasse_7_-_2020-Biel-Solothurnstrasse-5_(cropped).jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Bözingenstrasse / Rue de Boujean 71 (Biel) | Ehemaliges Siechenhaus (1581–1596) ([Q123263432](https://www.wikidata.org/wiki/Q123263432)) | putz, Wand #e7e2d8, Läden #7e3a3a | [Foto](https://commons.wikimedia.org/wiki/File:2021-Boezingenstrasse-71-75-1.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Route de Soleure / Solothurnstrasse 4 (Biel) | Alte Öle (1811) ([Q123263476](https://www.wikidata.org/wiki/Q123263476)) | putz, Wand #ebebe9, Läden #5c3a2c | [Foto](https://commons.wikimedia.org/wiki/File:Alte_Oele_Boezingen.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Paul-Robert-Weg / Chemin Paul-Robert 5 (Biel) | Pächterhaus des Landsitzes Unteres Ried ([Q123263517](https://www.wikidata.org/wiki/Q123263517)) | putz, Wand #ebebe9, Läden #2b5f5f | [Foto](https://commons.wikimedia.org/wiki/File:Paul-Robertweg-5.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Rue de la Poste / Poststrasse 23 (Biel) | Schulhaus Mett ([Q123263523](https://www.wikidata.org/wiki/Q123263523)) | putz, Wand #ebedee | [Foto](https://commons.wikimedia.org/wiki/File:Poststrasse-23.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Route de Soleure / Solothurnstrasse 8 (Biel) | Ehemaliges Wohnhaus ([Q123263587](https://www.wikidata.org/wiki/Q123263587)) | putz, Wand #abaeb6, Läden #a7b4c6, Sockel #d4cfc6 | [Foto](https://commons.wikimedia.org/wiki/File:2021-Solothurnstrasse-8.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Route de Soleure / Solothurnstrasse 13 (Biel) | Wohnhaus mit Läden und Restaurant ([Q123263654](https://www.wikidata.org/wiki/Q123263654)) | putz, Wand #e4c4bd, Läden #a33340 | [Foto](https://commons.wikimedia.org/wiki/File:Solothurnstrasse-13.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Bözingenstrasse / Rue de Boujean 77 (Biel) | Zweifamilienhaus ([Q123263898](https://www.wikidata.org/wiki/Q123263898)) | putz, Wand #eceeee, Läden #2b4a42 | [Foto](https://commons.wikimedia.org/wiki/File:2021-Boezingenstrasse-77.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2021 |
| Route de Soleure / Solothurnstrasse 10 (Biel) | Ehemaliges Bauernhaus (1839) ([Q123344880](https://www.wikidata.org/wiki/Q123344880)) | putz, Wand #d3c5b6, Läden #4a3b37 | [Foto](https://commons.wikimedia.org/wiki/File:Solothurnstrasse-10.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Route de Soleure / Solothurnstrasse 5 (Biel) | Wohnhaus (um 1878) ([Q124343455](https://www.wikidata.org/wiki/Q124343455)) | putz, Wand #e6e4d8, Läden #4a6342 | [Foto](https://commons.wikimedia.org/wiki/File:Solothurnstrasse-7.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Hermann-Lienhard-Strasse / Rue Hermann-Lienhard 47 (Biel) | Gasthof zum Wilden Mann ([Q124756424](https://www.wikidata.org/wiki/Q124756424)) | putz, Wand #e9e5dd, Läden #a8443c | [Foto](https://commons.wikimedia.org/wiki/File:Wilder-Mann-2023.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2023 |
| Gottfried-Ischer-Weg / Chemin Gottfried-Ischer 8 (Biel) | Wohnstock (1848) ([Q124756470](https://www.wikidata.org/wiki/Q124756470)) | putz, Wand #f0f0ee, Läden #e8e8e6 | [Foto](https://commons.wikimedia.org/wiki/File:Ischerweg-8.jpg) · Andreas59Mathys · CC BY-SA 4.0 · 2020 |
| Hubelstrasse 27 (Bern) | Ehemaliges Taunerhaus ([Q105682649](https://www.wikidata.org/wiki/Q105682649)) | putz, Wand #e4e0d3 | [Foto](https://commons.wikimedia.org/wiki/File:2020-Ostermundigen-Taunerhaus.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2020 |
| Schwabstrasse 70 (Bern) | Wohnhochhäuser Schwabgut ([Q114217766](https://www.wikidata.org/wiki/Q114217766)) | wohnblock, Wand #cdcac2 | [Foto](https://commons.wikimedia.org/wiki/File:2020-Buempliz-Hochhaeuser-Schwabgut.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2020 |
| Flugbrunnen 394 (Bern) | Bauernhaus (1831) ([Q115156552](https://www.wikidata.org/wiki/Q115156552)) | riegel_dunkel, Wand #efece3, Läden #76877a | [Foto](https://commons.wikimedia.org/wiki/File:Bauernhaus_Flugbrunnen_394.jpg) · Uschoen · CC BY-SA 4.0 · 2021 |
| Birchi 1 3047 Bremgarten (Bern) | Landsitz (um 1700/1710) ([Q140466386](https://www.wikidata.org/wiki/Q140466386)) | putz, Wand #ebe8df, Läden #5c3b29 | [Foto](https://commons.wikimedia.org/wiki/File:2026-Bremgarten-BE-Landsitz-Birchi_(cropped).jpg) · Roland Zumbuehl · CC BY 4.0 · 2026 |

## Livegang 37 (15.12.2026)

- Beide Live-Branches stehen auf 46bc5fe: 341 Fassaden aus Wikidata-Objekten in Bern.
- Geändert sind nur Stildaten (`stil/kantone/be.json`, `media/stil.json`). Kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` mit 3990 Wahrzeichen.
- Live-Test bei der Waldau an der Bolligenstrasse in Bern:
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler;
  - Objektdateien mit Status 200;
  - 15 von 16 Luftbildern über den Hintergrundweg.
- Die Ortsanzeige nennt «Bolligenstrasse 117»; die Heil- und Pflegeanstalt Waldau erscheint live gelb.

## Fassaden aus Wikidata-Objekten, dreizehnte Runde: Bern (15.12.2026)

Gleiches Verfahren wie in den Runden davor. In Bern sind neben den Laubenhäusern der Altstadt besonders viele Villen, Mehrfamilienhäuser um 1900, Landsitze, Bauernhäuser und Siedlungen der Aussenquartiere einzeln mit Bild erfasst (Bauinventar).

- **Suche:** 1547 Wikidata-Objekte, davon 941 mit freiem Bild und amtlich bestätigter Adresse.
- **Zuordnung:** 868 Spielhäuser. Nach der Prüfung auf höchstens zwei GWR-Gebäude je Spielhaus und auf Kirchennähe bleiben 832.
- **Namensfilter:** 200 weggelassen, davon 165 Brunnen (Brunnen, Spiel-, Hof- und Zierbrunnen), dazu Archive, Sammlungen, Gärten, Friedhöfe, Gräber und Stolpersteine. Ein paar echte Häuser fallen mit heraus (z. B. Villen, deren Name auf «-brunnen» endet); sie bleiben ohne Eintrag.
- **Fotos angesehen:** 632, auf 106 Bögen, abgelesen von drei Hilfsagenten nach denselben Regeln wie in Basel. Ich habe Stichproben selbst gegen die Bögen geprüft. Weggelassen sind 288:
  - 21 Fotos, die Wikimedia Commons nicht auslieferte;
  - rund 150 Kunstwerke im öffentlichen Raum («ohne Titel», Reliefs, Wandbilder, Figuren), Brunnen und Details ohne Wandfarbe;
  - Kirchen, Kapellen und kirchliche Zentren;
  - Innenräume, Bahnsteige, Schilder, ein Antennenturm, Luftbilder, ein Freibad;
  - Häuser hinter Bäumen, im Gegenlicht oder weit weg; Ausschnitte von Grossbauten; Glasfassaden;
  - ein Foto, das nicht zur Adresse passt (Hochschulstrasse 6 zeigt die Bibliothek an der Münstergasse);
  - 26 Zeilen, die beim Ablesen unsicher blieben. Darunter die Reiheneinfamilienhäuser am Sprengerweg (nur Fotos der ganzen Zeile), Ensingerstrasse 33 (das Foto zeigt die Nachbarhälfte Nr. 35), Häuser in Zeilen der Münster- und Gerechtigkeitsgasse sowie Luftbilder und Fernsichten.
- **Nicht eingetragen oder zurückgenommen:**
  - 2 Zeilen liegen auf demselben Spielhaus wie eine andere Zeile dieser Runde.
  - Hirschengraben 24 hat schon einen Eintrag aus einer früheren Runde.
  - Gerechtigkeitsgasse 44 bildete mit Nr. 42 dasselbe Rechteck und ist zurückgenommen.
- **Farben:** genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 341 neue Einträge in der Berner Kantonsdatei.
  - Landesweit sind es jetzt 3990 Wahrzeichen auf Spielgebäuden.
  - Gegenüber dem vorherigen Stand: 341 neu, 0 geändert, 0 entfallen.
  - Kein neuer Eintrag überlappt einen anderen mehr als zu 80 %; höchstens 66 %.
  - Unverändert 720 automatisch erkannte Kirchen.
  - Die Kantonsdatei ist nur ergänzt.
- **Sichtprüfung** (lokal, vorher und nachher, Waldau und Landsitz Rothus an der Bolligenstrasse): 0 Seitenfehler.
  - Die Heil- und Pflegeanstalt Waldau erscheint jetzt hellgelb.
  - Der Landsitz Rothus erscheint rötlich, auf der Schattenseite dunkler.

| Adresse | Wikidata-Objekt | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Monbijoustrasse 61 (Bern) | Unia ([Q364949](https://www.wikidata.org/wiki/Q364949)) | sandstein, Wand #b8b8a4 | [Foto](https://commons.wikimedia.org/wiki/File:Bern,_Monbijoustrasse_61,_DSC05215-1.jpg) · Krol:k · CC BY-SA 3.0 · 2011 |
| Jubiläumsstrasse 101 (Bern) | Ka-We-De ([Q8984935](https://www.wikidata.org/wiki/Q8984935)) | modern, Wand #e6d8b6 | [Foto](https://commons.wikimedia.org/wiki/File:Ka-We-De_DSC05005.jpg) · Krol:k · CC BY-SA 3.0 · 2011 |
| Tierparkweg 2 (Bern) | Restaurant Dählhölzli ([Q106628823](https://www.wikidata.org/wiki/Q106628823)) | holz_dunkel, Wand #6a4c3e | [Foto](https://commons.wikimedia.org/wiki/File:Bern,_Restaurant_D%C3%A4hlh%C3%B6lzli,_Switzerland_-_panoramio.jpg) · Николай Максимович · CC BY 3.0 · 2011 |
| Sulgeneckstrasse 70 (Bern) | Verwaltungsgebäude ([Q126511412](https://www.wikidata.org/wiki/Q126511412)) | buero, Wand #eeeeea | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Sulgeneckstrasse_70.jpg) · Hadi · CC BY-SA 4.0 · 2024 |
| Tillierstrasse 56 (Bern) | Wohnhaus (1916 / 17) ([Q139505540](https://www.wikidata.org/wiki/Q139505540)) | putz, Wand #e3e0d6, Läden #284a40 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_(1916-17)_Tillierstrasse_56,_Bern_20220209_3063_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2022 |
| Jubiläumsstrasse 97 (Bern) | Ehemaliges Hotel Silvahof und Apartmenthaus (1934/35 und 1938) ([Q139595772](https://www.wikidata.org/wiki/Q139595772)) | wohnblock, Wand #e4e2dc, Sockel #9a4e3c | [Foto](https://commons.wikimedia.org/wiki/File:Ehemaliges_Hotel_Silvahof_und_Apartmenthaus_(1934-35_und_1938)_Jubil%C3%A4umsstrasse_97,_99,_Bern_20220209_3084.jpg) · AnBuKu · CC BY-SA 4.0 · 2022 |
| Zimmerwaldstrasse 6 (Bern) | Blumenhof ([Q1030105](https://www.wikidata.org/wiki/Q1030105)) | putz, Wand #eeebe2, Läden #b03a36 | [Foto](https://commons.wikimedia.org/wiki/File:Funck77_0026.jpg) · Funck77 · CC BY-SA 4.0 · 2012 |
| Kirchenfeldstrasse 25 (Bern) | Gymnasium Kirchenfeld ([Q1558147](https://www.wikidata.org/wiki/Q1558147)) | sandstein, Wand #bdb39b | [Foto](https://commons.wikimedia.org/wiki/File:St%C3%A4dtisches_Gymnasium_Kirchenfeld_05.JPG) · Marianabeauty · CC BY-SA 3.0 · 2013 |
| Felsenaustrasse 51 (Bern) | Kraftwerk Felsenau ([Q5442615](https://www.wikidata.org/wiki/Q5442615)) | industrie, Wand #f0f0ec | [Foto](https://commons.wikimedia.org/wiki/File:Kraftwerk_Bern-Felsenau.jpg) · SelfishSeahorse · CC BY 3.0 · 2013 |
| Strandweg 60 (Bern) | Infozentrum Eichholz ([Q60949524](https://www.wikidata.org/wiki/Q60949524)) | putz, Wand #b4382c | [Foto](https://commons.wikimedia.org/wiki/File:Infozentrum_Eichholz.jpg) · LauraMarlin · CC BY-SA 4.0 · 2018 |
| Reichenbachstrasse 39 (Bern) | Altersheim Jolimont ([Q113934589](https://www.wikidata.org/wiki/Q113934589)) | modern, Wand #aaaaa4 | [Foto](https://commons.wikimedia.org/wiki/File:Altersheim_Jolimont_Reichenbachstrasse_41_Bern.jpg) · Urs Schönholzer · CC BY 4.0 · 2026 |
| Seftigenstrasse 243 (Bern) | Villa Bernau (um 1730) ([Q118793122](https://www.wikidata.org/wiki/Q118793122)) | putz, Wand #d4a79c, Läden #3f4a52, Sockel #c8c0aa | [Foto](https://commons.wikimedia.org/wiki/File:Wabern,_Seftigenstrasse_243_von_Osten.jpg) · Hadi · CC BY-SA 4.0 · 2023 |
| Kirchstrasse 210 (Bern) | Kirchgemeindesaal (1948) ([Q126363058](https://www.wikidata.org/wiki/Q126363058)) | putz, Wand #d8d0c2 | [Foto](https://commons.wikimedia.org/wiki/File:Wabern,_Kirchstrasse_210.jpg) · Hadi · CC BY-SA 4.0 · 2023 |
| Belpstrasse 1d (Bern) | Wasch- und Pförtnerhaus (17. Jh.) ([Q141452803](https://www.wikidata.org/wiki/Q141452803)) | schindel, Wand #3e3a35, Läden #2f7458 | [Foto](https://commons.wikimedia.org/wiki/File:Wasch-_und_Pf%C3%B6rtnerhaus_Belpstrasse_1d_Kehrsatz.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Bernstrasse 54 (Bern) | Herrenstöckli (1. Hälfte 18. Jh.) ([Q141469629](https://www.wikidata.org/wiki/Q141469629)) | putz, Wand #ecebe4, Läden #2c6a4f | [Foto](https://commons.wikimedia.org/wiki/File:Herrenst%C3%B6ckli_Bernstrasse_54_Kehrsatz.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Stapfenstrasse 13a (Bern) | Ofenhaus Köniz ([Q20012558](https://www.wikidata.org/wiki/Q20012558)) | putz, Wand #e8e7e1 | [Foto](https://commons.wikimedia.org/wiki/File:Ofenhaus_K%C3%B6niz.jpg) · = · CC BY-SA 4.0 · 2015 |
| Waldeggstrasse 41 (Bern) | Fabrikgebäude (um 1909) ([Q119145678](https://www.wikidata.org/wiki/Q119145678)) | industrie, Wand #e9e5d6, Sockel #a9a9a6 | [Foto](https://commons.wikimedia.org/wiki/File:Liebefeld-Fabrikgebaeude-1909.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2023 |
| Sollrütistrasse 7c 3098 Schliern (Bern) | Speicher (1666) ([Q119174649](https://www.wikidata.org/wiki/Q119174649)) | holz_dunkel, Wand #6b5a4b, Sockel #b4b2aa | [Foto](https://commons.wikimedia.org/wiki/File:Speicher_Schliern_Sollr%C3%BCtistrasse_7c.jpg) · Hadi · CC BY-SA 4.0 · 2019 |
| Grenzweg 11 (Bern) | Miethaus (1932) ([Q123285144](https://www.wikidata.org/wiki/Q123285144)) | putz, Wand #d4a866, Läden #e2c58e | [Foto](https://commons.wikimedia.org/wiki/File:Liebefeld-Miethaus-Grenzweg.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2023 |
| Muhlernstrasse 230 3098 Schliern (Bern) | Murrihaus (1708) ([Q126363065](https://www.wikidata.org/wiki/Q126363065)) | holz_dunkel, Wand #4e3528, Sockel #9d9a92 | [Foto](https://commons.wikimedia.org/wiki/File:Murrihaus_Schliern_Muhlernstrasse_230.jpg) · Hadi · CC BY-SA 4.0 · 2019 |
| Holligenstrasse 101 (Bern) | Wohnhochhäuser ([Q136335599](https://www.wikidata.org/wiki/Q136335599)) | backstein, Wand #94644a | [Foto](https://commons.wikimedia.org/wiki/File:Holligenstrasse_109.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Morillonstrasse 87 (Bern) | Campagne Bellevue ([Q1030106](https://www.wikidata.org/wiki/Q1030106)) | putz, Wand #ded9c4, Läden #6e7c6c | [Foto](https://commons.wikimedia.org/wiki/File:Bernische_Stiftung_f%C3%BCr_angewandte_Kunst_und_Gestaltung_DSC05284.jpg) · Krol:k · CC BY-SA 3.0 · 2011 |
| Morillonstrasse 45 (Bern) | Villa Morillon ([Q2525462](https://www.wikidata.org/wiki/Q2525462)) | putz, Wand #e0dbc4, Läden #2c3e38 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Villa_Morillon_DSC05263.jpg) · Krol:k · CC BY-SA 3.0 · 2011 |
| Morillonstrasse 75 (Bern) | Zieglerspital ([Q17041712](https://www.wikidata.org/wiki/Q17041712)) | modern, Wand #b0b0ac | [Foto](https://commons.wikimedia.org/wiki/File:BAZ_Bern.jpg) · Medien ORS · CC BY-SA 4.0 · 2020 |
| Gurtenbrauerei 14 (Bern) | Fabrikantenwohnhaus / Schlössli (1893/94) ([Q118869008](https://www.wikidata.org/wiki/Q118869008)) | putz, Wand #efefec | [Foto](https://commons.wikimedia.org/wiki/File:Wabern,_Gurtenbrauerei_14.jpg) · Hadi · CC BY-SA 4.0 · 2023 |
| Dorfstrasse 24 (Bern) | Gasthaus Brauereiwirtschaft  / Heitere Fahne (1870) ([Q126363053](https://www.wikidata.org/wiki/Q126363053)) | putz, Wand #e8dbb4, Läden #b8352c | [Foto](https://commons.wikimedia.org/wiki/File:Wabern,_Dorfstrasse_24_-_Heitere_Fahne.jpg) · Hadi · CC BY-SA 4.0 · 2023 |
| Hildegardstrasse 20a (Bern) | Speicher (1548) ([Q126363077](https://www.wikidata.org/wiki/Q126363077)) | holz_dunkel, Wand #5f5246 | [Foto](https://commons.wikimedia.org/wiki/File:LiebefeldSpeicher2012.JPG) · Hadi · CC BY-SA 3.0 · 2012 |
| Lohnweg 2 (Bern) | Landsitz Lohn ([Q970995](https://www.wikidata.org/wiki/Q970995)) | putz, Wand #f2f0e6, Läden #bf3f32, Sockel #c9bf9f | [Foto](https://commons.wikimedia.org/wiki/File:Kehrsatz_Landsitz_Lohn_DSC05534.jpg) · Krol:k · CC BY-SA 3.0 · 2011 |
| Riedernstrasse 42 (Bern) | Wohnstock Riedern ([Q29651757](https://www.wikidata.org/wiki/Q29651757)) | putz, Wand #ece3c4, Läden #7a2a28 | [Foto](https://commons.wikimedia.org/wiki/File:20150528_Wohnstock_Riedern_DSC05230.JPG) · AnBuKu · CC BY-SA 4.0 · 2015 |
| Wohlei 4b 3033 Wohlen (Bern) | Speicher (1685) ([Q111725403](https://www.wikidata.org/wiki/Q111725403)) | holz_dunkel, Wand #6e6054 | [Foto](https://commons.wikimedia.org/wiki/File:Alter_Speicher_in_Wohlei.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2018 |
| Lilienweg 15 (Bern) | Primarschulhaus (1950) ([Q118907442](https://www.wikidata.org/wiki/Q118907442)) | putz, Wand #f2f1ec | [Foto](https://commons.wikimedia.org/wiki/File:K%C3%B6niz_Lilienweg_Primarschulhaus.jpg) · Hadi · CC BY-SA 4.0 · 2021 |
| Lilienweg 17 (Bern) | Primarschulhaus mit Singsaal (1950) ([Q118926337](https://www.wikidata.org/wiki/Q118926337)) | putz, Wand #efeee9 | [Foto](https://commons.wikimedia.org/wiki/File:K%C3%B6niz,_Lilienweg_17.jpg) · Hadi · CC BY-SA 4.0 · 2021 |
| Sägestrasse 66 (Bern) | Landsitz der Familie Stettler (frühes 18. Jh.) ([Q119146004](https://www.wikidata.org/wiki/Q119146004)) | putz, Wand #e9e9e3, Läden #4f7f72 | [Foto](https://commons.wikimedia.org/wiki/File:K%C3%B6niz,_Landsitz.jpg) · Rudolf H. Boettcher · CC BY-SA 4.0 · 2022 |
| Sägestrasse 67 (Bern) | Lagerhaus Vatter Samen ([Q126363063](https://www.wikidata.org/wiki/Q126363063)) | industrie, Wand #a3a3a0 | [Foto](https://commons.wikimedia.org/wiki/File:Vatter_Samen1.jpg) · Ginkgo2g · CC BY-SA 3.0 · 2012 |
| Zimmerwaldstrasse 11 (Bern) | Bauernhaus (um 1810) ([Q141484907](https://www.wikidata.org/wiki/Q141484907)) | riegel_dunkel, Wand #e8e5da | [Foto](https://commons.wikimedia.org/wiki/File:Bauernhaus_Zimmerwaldstrasse_11_Kehrsatz.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Kirchackerweg 2 (Bern) | Mühle (1817) ([Q141522205](https://www.wikidata.org/wiki/Q141522205)) | putz, Wand #ecebe6, Läden #4a3a30 | [Foto](https://commons.wikimedia.org/wiki/File:M%C3%BChle_Kirchackerweg_2_Kehrsatz.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Pulverstrasse 13 (Bern) | Bundesamt für Energie ([Q1005430](https://www.wikidata.org/wiki/Q1005430)) | buero, Wand #a8805f | [Foto](https://commons.wikimedia.org/wiki/File:BFE_S%C3%BCdosten.jpg) · A. Buser · CC BY-SA 3.0 ch · 2014 |
| Pulverstrasse 8 (Bern) | Stufenbau (ehemalige Nitrozellulosefabrik Worbla AG) ([Q22669980](https://www.wikidata.org/wiki/Q22669980)) | industrie, Wand #a39a80 | [Foto](https://commons.wikimedia.org/wiki/File:Ittigen_Pulverstrasse_8_Stufenbau_DSC00384.JPG) · Beat Estermann · CC BY-SA 3.0 · 2013 |
| Worblaufenstrasse 157 (Bern) | Landsitz Sandhof ([Q111436756](https://www.wikidata.org/wiki/Q111436756)) | putz, Wand #efeee8, Läden #2e5a44, Sockel #a8a69c | [Foto](https://commons.wikimedia.org/wiki/File:Ittigen_Sandhof_DSC00904.JPG) · Beat Estermann · CC BY-SA 3.0 · 2013 |
| Bühlikofen 15 (Bern) | Bauernhaus (1842) ([Q114577250](https://www.wikidata.org/wiki/Q114577250)) | riegel_dunkel, Wand #eceae2, Läden #2a6a4e | [Foto](https://commons.wikimedia.org/wiki/File:Bauernhaus_B%C3%BChlikofen_15_Zollikofen.jpg) · Uschoen · CC BY-SA 4.0 · 2023 |
| Rütti 1 (Bern) | Schulgebäude der landwirtschaftlichen Schule Rüti ([Q115582864](https://www.wikidata.org/wiki/Q115582864)) | putz, Wand #d9c091 | [Foto](https://commons.wikimedia.org/wiki/File:2018-Zollikofen-Inforama-Schulhaus.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2018 |
| Schulhausstrasse 69 (Bern) | Türmlischulhaus (1877) ([Q118372071](https://www.wikidata.org/wiki/Q118372071)) | putz, Wand #e4e0cc, Sockel #a9a89f | [Foto](https://commons.wikimedia.org/wiki/File:T%C3%BCrmlischulhaus_Schulhausstrasse_69_Zollikofen.jpg) · Uschoen · CC BY-SA 4.0 · 2023 |
| Waldeckstrasse 1 (Bern) | Stöckli (Mitte 18. Jh.) ([Q118373708](https://www.wikidata.org/wiki/Q118373708)) | holz_dunkel, Wand #553829, Läden #b0403a | [Foto](https://commons.wikimedia.org/wiki/File:St%C3%B6ckli_Waldeckstrasse_1_Zollikofen.jpg) · Uschoen · CC BY-SA 4.0 · 2023 |
| Bühlikofen 13 (Bern) | Speicher-Stöckli (17. Jh.) ([Q118375459](https://www.wikidata.org/wiki/Q118375459)) | riegel, Wand #e8e7e2 | [Foto](https://commons.wikimedia.org/wiki/File:Speicher-St%C3%B6ckli_B%C3%BChlikofen_13_Zollikofen.jpg) · Uschoen · CC BY-SA 4.0 · 2023 |
| Reichenbachstrasse 74 (Bern) | Obere Mühle (1849) ([Q118390484](https://www.wikidata.org/wiki/Q118390484)) | riegel, Wand #ebeae6, Läden #2e6a4a | [Foto](https://commons.wikimedia.org/wiki/File:Obere_M%C3%BChle_Reichenbachstrasse_74_Zollikofen.jpg) · Uschoen · CC BY-SA 4.0 · 2023 |
| Sägebachweg 2 (Bern) | Stöckli (1827) ([Q118391254](https://www.wikidata.org/wiki/Q118391254)) | riegel, Wand #ecebe6, Läden #2a6644 | [Foto](https://commons.wikimedia.org/wiki/File:St%C3%B6ckli_S%C3%A4gebachweg_2_Zollikofen.jpg) · Uschoen · CC BY-SA 4.0 · 2023 |
| Herrenvogel 1 (Bern) | Bauernhaus (1845) ([Q118391402](https://www.wikidata.org/wiki/Q118391402)) | riegel_dunkel, Wand #ecebe5, Läden #4e3628 | [Foto](https://commons.wikimedia.org/wiki/File:Bauernhaus_Herrenvogel_1_Zollikofen.jpg) · Uschoen · CC BY-SA 4.0 · 2023 |
| Herrenvogel 2 (Bern) | Ofenhaus (Mitte 19. Jh.) ([Q118393832](https://www.wikidata.org/wiki/Q118393832)) | riegel_dunkel, Wand #ebe9e2 | [Foto](https://commons.wikimedia.org/wiki/File:Ofenhaus_Herrenvogel_2_Zollikofen.jpg) · Uschoen · CC BY-SA 4.0 · 2023 |
| Aarestrasse 45 (Bern) | Primarschulhaus Steinibach mit Turnhalle (1959) ([Q118393877](https://www.wikidata.org/wiki/Q118393877)) | modern, Wand #e2cf98 | [Foto](https://commons.wikimedia.org/wiki/File:Primarschulhaus_Aarestrasse_45_Zollikofen.jpg) · Uschoen · CC BY-SA 4.0 · 2023 |
| Bühlikofen 10 (Bern) | Schlössli (1616) ([Q118398941](https://www.wikidata.org/wiki/Q118398941)) | putz, Wand #edede8, Läden #c4843a | [Foto](https://commons.wikimedia.org/wiki/File:Schl%C3%B6ssli_B%C3%BChlikofen_10_Zollikofen.jpg) · Uschoen · CC BY-SA 4.0 · 2023 |
| Waldeckstrasse 42 (Bern) | Ehemaliges Ofenhaus (um 1770) ([Q118402648](https://www.wikidata.org/wiki/Q118402648)) | riegel_dunkel, Wand #e8e0ca, Läden #7a5638 | [Foto](https://commons.wikimedia.org/wiki/File:Ehemaliges_Ofenhaus_Waldeckstrasse_42_Zollikofen.jpg) · Uschoen · CC BY-SA 4.0 · 2023 |
| Wahlackerstrasse 52 (Bern) | Stöckli (1793) ([Q118402989](https://www.wikidata.org/wiki/Q118402989)) | riegel, Wand #e2d7bf, Läden #5e6e5a, Sockel #cbbd9b | [Foto](https://commons.wikimedia.org/wiki/File:St%C3%B6ckli_Wahlackerstrasse_52_Zollikofen.jpg) · Uschoen · CC BY-SA 4.0 · 2023 |
| Längfeldstrasse 1 (Bern) | Stöckli (1811) ([Q118593923](https://www.wikidata.org/wiki/Q118593923)) | riegel, Wand #ebeae4, Läden #4a4a48 | [Foto](https://commons.wikimedia.org/wiki/File:St%C3%B6ckli_L%C3%A4ngfeldstrasse_1_Ittigen.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Fischrainweg 20 (Bern) | Wohnstock (1854–1856) ([Q118612318](https://www.wikidata.org/wiki/Q118612318)) | putz, Wand #ebeae5, Läden #3a6e80 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnstock_Fischrainweg_20_Ittigen.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Fischrainweg 1 (Bern) | Mehrfamilienhaus (1963–1965) ([Q118612723](https://www.wikidata.org/wiki/Q118612723)) | wohnblock, Wand #d4d6d8 | [Foto](https://commons.wikimedia.org/wiki/File:Fischrainweg_1-5_Ittigen.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Fischrainweg 5a (Bern) | Ehemaliges Hallenschwimmbad (1965/66) ([Q118613887](https://www.wikidata.org/wiki/Q118613887)) | modern, Wand #c8c6be | [Foto](https://commons.wikimedia.org/wiki/File:Schwimmbad_Fischrainweg_5a_Ittigen.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Lindenhofstrasse 26 (Bern) | Mehrteiliges Mehrfamilienhaus (1963–1966, Lindenhofstrasse 26–34) ([Q118640827](https://www.wikidata.org/wiki/Q118640827)) | wohnblock, Wand #b8b6ae | [Foto](https://commons.wikimedia.org/wiki/File:Lindenhofstr_26-34_Ittigen.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Worblaufenstrasse 144 (Bern) | Ehemalige Papierfabrik (1906–1912) ([Q118644127](https://www.wikidata.org/wiki/Q118644127)) | industrie, Wand #ddd5bc | [Foto](https://commons.wikimedia.org/wiki/File:Papierfabrik_Worblaufenstr_144_(cropped).jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Worblaufenstrasse 146 (Bern) | Ehemaliges Kesselhaus der Papierfabrik (um 1910) ([Q118645473](https://www.wikidata.org/wiki/Q118645473)) | industrie, Wand #ece3cf | [Foto](https://commons.wikimedia.org/wiki/File:Kesselhaus_Worblaufenstrasse_146_Ittigen.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Altikofenstrasse 180 (Bern) | Stöckli (1828/29) ([Q118645613](https://www.wikidata.org/wiki/Q118645613)) | riegel_dunkel, Wand #eeece4, Läden #5a7a78 | [Foto](https://commons.wikimedia.org/wiki/File:St%C3%B6ckli_Altikofenstrasse_Ittigen.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Lindenhofstrasse 2 (Bern) | Mehrteiliges Mehrfamilienhaus (1963–1967, Lindenhofstrasse 2–6) ([Q118646440](https://www.wikidata.org/wiki/Q118646440)) | wohnblock, Wand #b5b8ba | [Foto](https://commons.wikimedia.org/wiki/File:MFH_Lindenhofstrasse_2-6_Ittigen.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Lindenhofstrasse 8 (Bern) | Mehrteiliges Mehrfamilienhaus (1963–1967, Lindenhofstrasse 8–12) ([Q118671782](https://www.wikidata.org/wiki/Q118671782)) | wohnblock, Wand #c4c4c2 | [Foto](https://commons.wikimedia.org/wiki/File:Lindenhofstr_8-12_Ittigen.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Fischrainweg 7 (Bern) | Postgebäude (1968/69) ([Q118676269](https://www.wikidata.org/wiki/Q118676269)) | modern, Wand #a9a8a4 | [Foto](https://commons.wikimedia.org/wiki/File:Postgeb%C3%A4ude_Fischrainweg_7.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Elfenstrasse 20a (Bern) | Besetzung der polnischen Botschaft in Bern ([Q9386010](https://www.wikidata.org/wiki/Q9386010)) | putz, Wand #cfcfb6, Läden #a7b3bd | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Elfenstrasse_20_Embassy_of_Poland_in_Switzerland_Residence_DSC01366.jpg) · Beat Estermann · CC BY-SA 3.0 · 2014 |
| Elfenauweg 68 (Bern) | Ehemaliges Säuglings- und Mütterheim ([Q29651684](https://www.wikidata.org/wiki/Q29651684)) | modern, Wand #e9e3d6 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Elfenauspital5.jpg) · Ginkgo2g · CC BY-SA 3.0 · 2011 |
| Kirchenfeldstrasse 61 (Bern) | Doppelwohnhaus (1903) ([Q106622699](https://www.wikidata.org/wiki/Q106622699)) | gruenderzeit, Wand #c89a5c | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Kirchenfeldstrasse_61%E2%80%9363.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Elfenstrasse 10 (Bern) | Villa (1905) ([Q117451497](https://www.wikidata.org/wiki/Q117451497)) | putz, Wand #ece3c6 | [Foto](https://commons.wikimedia.org/wiki/File:Italienische_Botschaft_in_Bern.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Muristrasse 39 (Bern) | Wohnhaus (1902) ([Q128212799](https://www.wikidata.org/wiki/Q128212799)) | holz_dunkel, Wand #5a3e2e | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Muristrasse_39.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2019 |
| Museumstrasse 12 (Bern) | Villa (1898) ([Q128601684](https://www.wikidata.org/wiki/Q128601684)) | gruenderzeit, Wand #e8e0c8 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Museumstrasse_12.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2019 |
| Helvetiastrasse 10p (Bern) | Ehemaliges Feuerwehrmagazin (1921) ([Q128732589](https://www.wikidata.org/wiki/Q128732589)) | holz_hell, Wand #d6d3c8 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Helvetiastrasse_10P.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2019 |
| Thunstrasse 67 (Bern) | Villa (1903) ([Q128793073](https://www.wikidata.org/wiki/Q128793073)) | gruenderzeit, Wand #ddd2b2 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Thunstrasse_67.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2019 |
| Kirchenfeldstrasse 78 (Bern) | Villa (1904) ([Q134593220](https://www.wikidata.org/wiki/Q134593220)) | gruenderzeit, Wand #e4dfc6 | [Foto](https://commons.wikimedia.org/wiki/File:Kirchenfeldstrasse_78,_Bern.jpg) · Rudolf H. Boettcher · CC BY-SA 4.0 · 2025 |
| Alpenstrasse 17 (Bern) | Reihenmehrfamilienhäuser (1932) ([Q138766328](https://www.wikidata.org/wiki/Q138766328)) | putz, Wand #d6c6a2 | [Foto](https://commons.wikimedia.org/wiki/File:Reihenmehrfamilienh%C3%A4user_(Alpenstrasse_17,_19,_19a,_21,_Bern)_20211111_1695_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Alpenstrasse 25 (Bern) | Doppeleinfamilienhaus (1897) ([Q138796466](https://www.wikidata.org/wiki/Q138796466)) | backstein, Wand #a3483a, Läden #5e6a6a | [Foto](https://commons.wikimedia.org/wiki/File:Doppeleinfamilienhaus_(1897)_Alpenstrasse_25,_27,_Bern_20211111_DSC_1690.jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Alpenstrasse 35 (Bern) | Villa (1903) ([Q138798169](https://www.wikidata.org/wiki/Q138798169)) | gruenderzeit, Wand #efeee8, Läden #a9c3cf | [Foto](https://commons.wikimedia.org/wiki/File:Villa_(1905)_Alpenstrasse_35,_Bern_20210422_461_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Habsburgstrasse 10 (Bern) | Mehrfamilienhaus (1904) ([Q138809067](https://www.wikidata.org/wiki/Q138809067)) | backstein, Wand #b5523c | [Foto](https://commons.wikimedia.org/wiki/File:0_Mehrfamilienhaus_(1904)_Habsburgstrasse_10,_Bern_20211111_DSC_1688.jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Seminarstrasse 22 (Bern) | Mehrfamilienhaus (1906) ([Q138809400](https://www.wikidata.org/wiki/Q138809400)) | gruenderzeit, Wand #d8a893 | [Foto](https://commons.wikimedia.org/wiki/File:Mehrfamilienhaus_(1906)_Seminarstrasse_22,_Bern_20211119_1853_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Habsburgstrasse 12 (Bern) | Wohnhaus (1904) ([Q138809706](https://www.wikidata.org/wiki/Q138809706)) | putz, Wand #efefea, Läden #7c8180 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_(1904)_Habsburgstrasse_10,_Bern_20260403_9774_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2026 |
| Steinerstrasse 45 (Bern) | Villa (1904) ([Q138819592](https://www.wikidata.org/wiki/Q138819592)) | putz, Wand #f2f2ee, Läden #2e7a50 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_(1904)_Steinerstrasse_45,_Bern_20260421_9851_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2026 |
| Habsburgstrasse 8 (Bern) | Wohnhaus (1904) ([Q138819700](https://www.wikidata.org/wiki/Q138819700)) | gruenderzeit, Wand #efefea, Läden #2a3a32 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_(1904)_Habsburgstrasse_8,_Bern_20260403_9770_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2026 |
| Seminarstrasse 18 (Bern) | Villa (1905) ([Q138820042](https://www.wikidata.org/wiki/Q138820042)) | putz, Wand #ebe5d2, Sockel #6e6a66 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_(1905)_Seminarstrasse_18,_Bern_20211119_1849.jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Ensingerstrasse 48 (Bern) | Villa (1905) ([Q138828702](https://www.wikidata.org/wiki/Q138828702)) | gruenderzeit, Wand #cac6a6 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_(1905)_Ensingerstrasse_48,_48a,_Bern_20210422_465_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Steinerstrasse 34 (Bern) | Villa (1916) ([Q138829145](https://www.wikidata.org/wiki/Q138829145)) | gruenderzeit, Wand #eeeeea | [Foto](https://commons.wikimedia.org/wiki/File:Villa_(1916)_Steinerstrasse_34,_Bern_20210422_437_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Luisenstrasse 47 (Bern) | Wohnhaus (1904) ([Q139265896](https://www.wikidata.org/wiki/Q139265896)) | putz, Wand #e6dab0 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_(1904)_Luisenstrasse_47,_Bern_20211119_1904_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Luisenstrasse 30 (Bern) | Wohnhaus (1898) ([Q139328508](https://www.wikidata.org/wiki/Q139328508)) | gruenderzeit, Wand #e0a73a, Sockel #8a8e88 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_(1898)_Luisenstrasse_30,_Bern_20240329_7966_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2024 |
| Kirchenfeldstrasse 88 (Bern) | Villa (1911) ([Q139500255](https://www.wikidata.org/wiki/Q139500255)) | gruenderzeit, Wand #ecebe4, Läden #8fa4b4 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_(1911)_Kirchenfeldstrasse_88,_88a,_Bern_20211119_1873_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Bümplizstrasse 89 (Bern) | Altes Schloss Bümpliz ([Q439584](https://www.wikidata.org/wiki/Q439584)) | putz, Wand #efede6 | [Foto](https://commons.wikimedia.org/wiki/File:Altes_Schloss_B%C3%BCmpliz.jpg) · Ghormon · CC BY-SA 4.0 · 2020 |
| Europaplatz 1 (Bern) | Haus der Religionen (Bern) ([Q1590795](https://www.wikidata.org/wiki/Q1590795)) | modern, Wand #4a4c50 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_der_Religionen.jpg) · SelfishSeahorse · CC BY 4.0 · 2017 |
| Brünnenstrasse 40 (Bern) | Primarschule Stapfenacker ([Q19362505](https://www.wikidata.org/wiki/Q19362505)) | modern, Wand #e9dc95 | [Foto](https://commons.wikimedia.org/wiki/File:Primarschule_Stapfenacker_Eingang.jpg) · Ginkgo · CC BY 3.0 · 2011 |
| Bernastrasse 28 (Bern) | Eidgenössische Münzstätte ([Q27037187](https://www.wikidata.org/wiki/Q27037187)) | gruenderzeit, Wand #c98e55, Sockel #b5b09a | [Foto](https://commons.wikimedia.org/wiki/File:1-Hauptfassade-Swissmint.jpg) · Hanspeter Koch · CC BY-SA 4.0 · 2016 |
| Abendstrasse 37 (Bern) | Fellerstock ([Q29651669](https://www.wikidata.org/wiki/Q29651669)) | putz, Wand #e4dcc2, Läden #8a9e8a | [Foto](https://commons.wikimedia.org/wiki/File:Fellergut_Fellerstock2.jpg) · Ghormon · CC BY-SA 4.0 · 2020 |
| Hallwylstrasse 4 (Bern) | Bundesverwaltungsgebäude (1902 / 1904) ([Q107065382](https://www.wikidata.org/wiki/Q107065382)) | gruenderzeit, Wand #c8834a, Sockel #b8b29c | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Hallwylstrasse_4.jpg) · Hadi · CC0 · 2021 |
| Lorbeerstrasse 12 (Bern) | Wohnhaus von 1911 ([Q114096810](https://www.wikidata.org/wiki/Q114096810)) | putz, Wand #ddd6c0, Läden #3e7a5a | [Foto](https://commons.wikimedia.org/wiki/File:2020-Buempliz-WH-Lorbeerstrasse-12.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2020 |
| Anemonenweg 16 (Bern) | Reiheneinfamilienhäuser Bethlehemacker I von 1944 ([Q114111556](https://www.wikidata.org/wiki/Q114111556)) | holz_dunkel, Wand #7a5040, Läden #ece9e2 | [Foto](https://commons.wikimedia.org/wiki/File:2020-Buempliz-EFH-Knospenweg.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2020 |
| Aegertenstrasse 46 (Bern) | Schulhaus Kirchenfeld (1891) ([Q139260061](https://www.wikidata.org/wiki/Q139260061)) | gruenderzeit, Wand #dccdbf | [Foto](https://commons.wikimedia.org/wiki/File:Schulhaus_Kirchenfeld_(1891)_Aegertenstrasse_46,_Bern_20220209_2989.jpg) · AnBuKu · CC BY-SA 4.0 · 2022 |
| Bernastrasse 10 (Bern) | Etagenwohnhaus (1896) ([Q139270449](https://www.wikidata.org/wiki/Q139270449)) | gruenderzeit, Wand #d3ac72, Läden #3a6a4e | [Foto](https://commons.wikimedia.org/wiki/File:Etagenwohnhaus_(1896)_Bernastrasse_10,_Bern_20220209_2925_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2022 |
| Aegertenstrasse 1 (Bern) | Herrschaftliches Mietshaus (1898) ([Q139377412](https://www.wikidata.org/wiki/Q139377412)) | gruenderzeit, Wand #d2ad74 | [Foto](https://commons.wikimedia.org/wiki/File:Herrschaftliches_Mietshaus_(1858)_Aegertenstrasse_1,_Bern_20220209_2947_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2022 |
| Aegertenstrasse 7 (Bern) | Doppelvilla (1903) ([Q139482326](https://www.wikidata.org/wiki/Q139482326)) | gruenderzeit, Wand #d6c3b2, Läden #6a4a3a | [Foto](https://commons.wikimedia.org/wiki/File:Doppelvilla_(1903)_Aegertenstrasse_7,_9,_Bern_20220209_2945.jpg) · AnBuKu · CC BY-SA 4.0 · 2022 |
| Schosshaldenstrasse 56 (Bern) | Landsitz Bürenstock ([Q29651700](https://www.wikidata.org/wiki/Q29651700)) | sandstein, Wand #c2b896, Läden #dedbd0 | [Foto](https://commons.wikimedia.org/wiki/File:Landsitz_B%C3%BCrenstock_(1737-1743_)_Schosshaldenstrasse_56,_Bern_20210517_960_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Melchenbühlweg 4 (Bern) | Landsitz Waldeck ([Q29651705](https://www.wikidata.org/wiki/Q29651705)) | putz, Wand #ecebe2 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Landsitz_Waldeck_DSC00763.JPG) · Beat Estermann · CC BY-SA 3.0 · 2013 |
| Bahnhofareal 1 (Bern) | Bahnhof Ostermundigen ([Q31454228](https://www.wikidata.org/wiki/Q31454228)) | riegel, Wand #e6dbb8, Sockel #cfc7ae | [Foto](https://commons.wikimedia.org/wiki/File:Ostermundigen_041216_4.jpg) · NAC · CC BY-SA 4.0 · 2016 |
| Bitziusstrasse 53 (Bern) | Haus Amonn ([Q137709965](https://www.wikidata.org/wiki/Q137709965)) | putz_glatt, Wand #e9e6dc, Sockel #7a5446 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_-_Haus_Ammon_(Bitziusstrasse_53,_Bern)_20260322_DSC_9703_(cropped)_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2026 |
| Jolimontstrasse 2 (Bern) | Ehemaliger Landsitz Sonnenhof (Ende 18. Jh.) ([Q138841116](https://www.wikidata.org/wiki/Q138841116)) | putz, Wand #e4ddc6, Läden #8e2d3a | [Foto](https://commons.wikimedia.org/wiki/File:Ehemaliger_Landsitz_Sonnenhof_(Ende_18._Jh.)_Jolimontstrasse_2,_Bern_20210427_608.jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Haspelweg 40 (Bern) | Villa Sonnen-Heimat (1893) ([Q138846070](https://www.wikidata.org/wiki/Q138846070)) | putz, Wand #e3e0d4, Läden #2d5b3f | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Sonnen-Heimat_(Haspelweg_40,_Bern)_20260322_9643.jpg) · AnBuKu · CC BY-SA 4.0 · 2026 |
| Schosshaldenstrasse 44 (Bern) | Landhaus Rhagor (2. Hälfte 16. Jh.) ([Q138858071](https://www.wikidata.org/wiki/Q138858071)) | riegel_dunkel, Wand #ece9e1 | [Foto](https://commons.wikimedia.org/wiki/File:Landhaus_Rhagor_(2._H%C3%A4lfte_16._Jh.)_Schosshaldenstrasse_44,_Bern_20210427_656_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Schosshaldenstrasse 58 (Bern) | Landgut Bürenstock, Nebengebäude (1853) ([Q138859098](https://www.wikidata.org/wiki/Q138859098)) | riegel, Wand #e8dfbd, Läden #2e4a3c | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Landsitz_B%C3%BCrenstock_DSC00813.JPG) · Beat Estermann · CC BY-SA 3.0 · 2013 |
| Buchserstrasse 2 (Bern) | Doppelhäuser (1934) ([Q139002223](https://www.wikidata.org/wiki/Q139002223)) | wohnblock, Wand #c2beb4 | [Foto](https://commons.wikimedia.org/wiki/File:Doppelh%C3%A4user_(1934)_Buchserstrasse_2%E2%80%934,_Ostring_32%E2%80%9338,_Bern_20210517_761_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Helvetiaplatz 1 (Bern) | Kunsthalle Bern ([Q612774](https://www.wikidata.org/wiki/Q612774)) | putz, Wand #c9c2aa | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Kunsthalle_DSC04962.jpg) · Krol:k · CC BY-SA 3.0 · 2011 |
| Vordere Dorfgasse 12 (Bern) | Hofgut mit Nebenbauten ([Q1565166](https://www.wikidata.org/wiki/Q1565166)) | bemalt, Wand #b8915f | [Foto](https://commons.wikimedia.org/wiki/File:Guemligen_Hofgut_Front.jpg) · WillYs Fotowerkstatt · CC BY 3.0 · 2011 |
| Dorfstrasse 107 (Bern) | Schloss Gümligen ([Q2241361](https://www.wikidata.org/wiki/Q2241361)) | putz, Wand #e9e7df, Läden #7f8a94 | [Foto](https://commons.wikimedia.org/wiki/File:Guemligen_Schloss_mit_Park.jpg) · WillYs Fotowerkstatt · CC BY 3.0 · 2011 |
| Pourtalèsstrasse 35 3074 Muri (Bern) | Villa Mettlen ([Q2525460](https://www.wikidata.org/wiki/Q2525460)) | putz, Wand #d8cfb8, Läden #b4c2ad | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Mettlen_in_Muri_b._Bern_-_Parkseite.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Melchenbühlweg 156 (Bern) | Landsitz Melchenbühl ([Q29651702](https://www.wikidata.org/wiki/Q29651702)) | putz, Wand #ebe4cb, Läden #1e2c27 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Landsitz_Melchenb%C3%BChl_DSC00983.JPG) · Beat Estermann · CC BY-SA 3.0 · 2013 |
| Vordermärchligenweg 32 3112 Allmendingen (Bern) | Speicher ([Q113605500](https://www.wikidata.org/wiki/Q113605500)) | holz_hell, Wand #a38a52 | [Foto](https://commons.wikimedia.org/wiki/File:Allmendingen_bei_Bern_Vorderm%C3%A4rchligenweg_32.jpg) · Hadi · CC BY-SA 4.0 · 2021 |
| Vordermärchligenweg 34 3112 Allmendingen (Bern) | Bauernhaus ([Q113607798](https://www.wikidata.org/wiki/Q113607798)) | riegel_dunkel, Wand #e8e6df | [Foto](https://commons.wikimedia.org/wiki/File:Allmendingen_bei_Bern_Vorderm%C3%A4rchligenweg_34.jpg) · Hadi · CC BY-SA 4.0 · 2021 |
| Kalcheggweg 8 (Bern) | Kalchegggut (3. Viertel 18. Jh.) ([Q117440374](https://www.wikidata.org/wiki/Q117440374)) | putz, Wand #e2e0d8, Läden #34505a | [Foto](https://commons.wikimedia.org/wiki/File:Kalcheggweg_8_in_Bern.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Jupiterstrasse 2 (Bern) | Französische Schule ([Q139230254](https://www.wikidata.org/wiki/Q139230254)) | modern, Wand #c8c4bc | [Foto](https://commons.wikimedia.org/wiki/File:Franz%C3%B6sische_Schule_(1988-91)_Jupiterstrasse_2,_2a,_2b,_2c,_Bern_20220102_2095.jpg) · AnBuKu · CC BY-SA 4.0 · 2022 |
| Dufourstrasse 28 (Bern) | Mehrfamilienhaus (1900) ([Q139398894](https://www.wikidata.org/wiki/Q139398894)) | gruenderzeit, Wand #efece0 | [Foto](https://commons.wikimedia.org/wiki/File:Mehrfamilienhaus_(1900)_Dufourstrasse_28,_Bern_20240823_8379_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2024 |
| Kirchenfeldstrasse 90 (Bern) | Villa (1901) ([Q139407005](https://www.wikidata.org/wiki/Q139407005)) | gruenderzeit, Wand #c2bda8, Läden #d8dcdc | [Foto](https://commons.wikimedia.org/wiki/File:Villa_(1901)_Kirchenfeldstrasse_90,_Bern_20211119_1869_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Muristrasse 66 (Bern) | Etagenwohnhaus La Fadette (1904) ([Q139553590](https://www.wikidata.org/wiki/Q139553590)) | putz, Wand #e5e4de, Läden #3f7d6d | [Foto](https://commons.wikimedia.org/wiki/File:Etagenwohnhaus_La_Fadette_(1904)_Muristrasse_66,_Bern_20220102_2033_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2022 |
| Thunstrasse 61 (Bern) | Doppelvilla (1900) ([Q139576248](https://www.wikidata.org/wiki/Q139576248)) | gruenderzeit, Wand #e2d496, Läden #24412e | [Foto](https://commons.wikimedia.org/wiki/File:Doppelvilla_(1900)_Thunstrasse_61,_63,_Bern_20260421_9865_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2026 |
| Brunnadernrain 31 (Bern) | Villa (1912) ([Q139594268](https://www.wikidata.org/wiki/Q139594268)) | putz, Wand #e6e4dc | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Brunnadernrain_31_Embassy_of_Germany_in_Switzerland_DSC01393.jpg) · Beat Estermann · CC BY-SA 3.0 · 2014 |
| Thunstrasse 59a (Bern) | Remisenpavillon ([Q141641847](https://www.wikidata.org/wiki/Q141641847)) | putz, Wand #e6d4c8 | [Foto](https://commons.wikimedia.org/wiki/File:Remisenpavillon_(Thunstrasse_59a,_Ensingerstrasse_48a,_Bern)_20260929_365.jpg) · AnBuKu · CC BY-SA 4.0 · 2026 |
| Talweg 17 (Bern) | Landsitz "Thal" ([Q1030115](https://www.wikidata.org/wiki/Q1030115)) | putz, Wand #ebeae4, Läden #a63a34 | [Foto](https://commons.wikimedia.org/wiki/File:Ittigen,Talgut_1.jpg) · Ginkgo2g · CC BY-SA 3.0 · 2012 |
| Bolligenstrasse 133 (Bern) | Waldau (ehemaliges Siechen- und Blatternhaus) ([Q2541082](https://www.wikidata.org/wiki/Q2541082)) | putz, Wand #ecebe4, Läden #2e6b48, Sockel #c0b79a | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Waldau_Siechenhausschl%C3%B6ssli_1.jpg) · WillYs Fotowerkstatt · CC BY-SA 3.0 · 2013 |
| Bolligenstrasse 70 (Bern) | Wegmühle ([Q2554308](https://www.wikidata.org/wiki/Q2554308)) | putz, Wand #e8e2d0 | [Foto](https://commons.wikimedia.org/wiki/File:Wegm%C3%BChle_Bolligen2.jpg) · Ginkgo · CC BY 3.0 · 2011 |
| Bolligenstrasse 117 (Bern) | Heil- und Pflegeanstalt Waldau ([Q14654120](https://www.wikidata.org/wiki/Q14654120)) | putz, Wand #ddc78c, Läden #2f5a3e, Sockel #c4bea6 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Waldau_Zentralgeb%C3%A4ude.jpg) · Krol:k · CC BY-SA 3.0 · 2011 |
| Bolligenstrasse 52 (Bern) | Landsitz Rothus ([Q15108572](https://www.wikidata.org/wiki/Q15108572)) | putz, Wand #d99878, Läden #d2d2c9 | [Foto](https://commons.wikimedia.org/wiki/File:Ostermundigen_Landsitz_Rothus_DSC00151.JPG) · Beat Estermann · CC BY-SA 3.0 · 2012 |
| Eisengasse 31 (Bern) | Kleingewerbehaus ([Q19362538](https://www.wikidata.org/wiki/Q19362538)) | holz_dunkel, Wand #5a4230 | [Foto](https://commons.wikimedia.org/wiki/File:Kleingewerbehaus_Eisengasse_Bolligen2.jpg) · Ginkgo · CC BY 3.0 · 2011 |
| Oberdorfstrasse 56a (Bern) | Speicher, Oberdorfstrasse, Ostermundigen ([Q105682865](https://www.wikidata.org/wiki/Q105682865)) | holz_dunkel, Wand #6a4a30 | [Foto](https://commons.wikimedia.org/wiki/File:2020-Ostermundigen-Speicher-Oberdorfstrasse.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2020 |
| Oberdorfstrasse 56 (Bern) | Ehemaliges Bauernhaus ([Q105682956](https://www.wikidata.org/wiki/Q105682956)) | putz, Wand #efeeea, Läden #457468 | [Foto](https://commons.wikimedia.org/wiki/File:Ehemaliges_Bauernhaus_Oberdorfstrasse_56_Ostermundigen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Melchenbühlweg 136a (Bern) | Wohnstock (erbaut Ende 16.Jh.) bekannt als Henzistock ([Q107565949](https://www.wikidata.org/wiki/Q107565949)) | riegel_dunkel, Wand #edece6 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Henzistock.JPG) · Hadi · CC BY-SA 4.0 · 2020 |
| Talweg 30 (Bern) | Ehemalige Käserei (1873) ([Q118569606](https://www.wikidata.org/wiki/Q118569606)) | putz, Wand #e9e8e2, Läden #3f7a4f | [Foto](https://commons.wikimedia.org/wiki/File:Ehemalige_K%C3%A4serei,_Talweg_30,_Ittigen.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Vorderer Schermen 14 (Bern) | Ehemaliges vierfaches Taunerhaus (1718) ([Q118591770](https://www.wikidata.org/wiki/Q118591770)) | holz_dunkel, Wand #5c4232, Sockel #e0dfda | [Foto](https://commons.wikimedia.org/wiki/File:Taunerhaus,_Vorderer_Schermen,_Ittigen.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Hinterer Schermen 29 (Bern) | Schermenmühle (1754) ([Q118592341](https://www.wikidata.org/wiki/Q118592341)) | putz, Wand #e0dbd2, Läden #3a7a55 | [Foto](https://commons.wikimedia.org/wiki/File:Schermenm%C3%BChle,_Hinterer_Schermen_29,_Ittigen.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Papiermühlestrasse 166 (Bern) | Ehemaliges Schulhaus (1860) ([Q118593559](https://www.wikidata.org/wiki/Q118593559)) | riegel, Wand #efefeb, Sockel #c0b89e | [Foto](https://commons.wikimedia.org/wiki/File:Schulhaus_Papierm%C3%BChlestrasse_166,_Ittigen.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Hinterer Schermen 31 (Bern) | Ehemaliges Fabrikgebäude (um 1843) ([Q118593861](https://www.wikidata.org/wiki/Q118593861)) | putz, Wand #f2ead6, Läden #2a3d30 | [Foto](https://commons.wikimedia.org/wiki/File:Ehemaliges_Fabrikgeb%C3%A4ude_Hinterer_Schermen_31_Ittigen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Rain 15 (Bern) | Primarschulhaus (1885/86) ([Q118646103](https://www.wikidata.org/wiki/Q118646103)) | putz, Wand #d4a596, Sockel #bdb8a6 | [Foto](https://commons.wikimedia.org/wiki/File:Schulhaus_Rain,_Ittigen,_1.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Papiermühlestrasse 151 (Bern) | Eidgenössisches Pulververwaltungsgebäude (1876) ([Q118695763](https://www.wikidata.org/wiki/Q118695763)) | putz, Wand #eeeeea, Läden #1d2126 | [Foto](https://commons.wikimedia.org/wiki/File:Pulververwaltung_Papierm%C3%BChlestrasse_151,_Ittigen_(cropped).jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Hinterer Schermen 28 (Bern) | Wüthrichhaus (1859) ([Q118697653](https://www.wikidata.org/wiki/Q118697653)) | riegel, Wand #e0d7c0 | [Foto](https://commons.wikimedia.org/wiki/File:W%C3%BCthrichhaus,_Hinterer_Schermen_28,_Ittigen.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Hinterer Schermen 36 (Bern) | Ehemaliges Bauernhaus Tschirggi ([Q118725690](https://www.wikidata.org/wiki/Q118725690)) | holz_dunkel, Wand #6b3f2e | [Foto](https://commons.wikimedia.org/wiki/File:Bauernhaus,_Hinterer_Schermen_36,_Ittigen.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Bahnhofareal 4 (Bern) | Stellwerk (1912) ([Q125255505](https://www.wikidata.org/wiki/Q125255505)) | putz, Wand #e3cf92, Sockel #a49c90 | [Foto](https://commons.wikimedia.org/wiki/File:Stellwerk_Bahnhofareal_4_Ostermundigen.jpg) · Uschoen · CC BY-SA 4.0 · 2023 |
| Obere Zollgasse 6 (Bern) | Doppel-Mehrfamilienhaus (1908) ([Q130526144](https://www.wikidata.org/wiki/Q130526144)) | putz, Wand #e6e5df, Läden #1f6b4f | [Foto](https://commons.wikimedia.org/wiki/File:Doppel-Mehrfamilienhaus_Obere_Zollgasse_6-8_Ostermundigen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Tiefenmöslistrasse 7 (Bern) | Einfamilienhaus (1934) ([Q130526521](https://www.wikidata.org/wiki/Q130526521)) | putz_glatt, Wand #dca07a, Sockel #a9a8a0 | [Foto](https://commons.wikimedia.org/wiki/File:Einfamilienhaus_Tiefenm%C3%B6slistrasse_7_Ostermundigen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Obere Zollgasse 71 (Bern) | Fabrikgebäude (1962) ([Q130532462](https://www.wikidata.org/wiki/Q130532462)) | industrie, Wand #d5d2d0 | [Foto](https://commons.wikimedia.org/wiki/File:Fabrikg_Obere_Zollgasse_71_Ostermundigen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Papiermühlestrasse 50 (Bern) | Festhalle BEA ([Q131321921](https://www.wikidata.org/wiki/Q131321921)) | modern, Wand #c4a77c | [Foto](https://commons.wikimedia.org/wiki/File:Festhalle_Bernexpo_Bern_-_pic3.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Untere Zollgasse 99 (Bern) | Ehemalige Zollstätte und Wirtshaus ([Q105668318](https://www.wikidata.org/wiki/Q105668318)) | putz, Wand #eeeeeb, Läden #7d9599, Sockel #c2ad80 | [Foto](https://commons.wikimedia.org/wiki/File:2020-Ostermundigen-Zollstaette.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2020 |
| Wegmühlegässli 12 (Bern) | Ostermundigengut (1707) ([Q105682158](https://www.wikidata.org/wiki/Q105682158)) | putz, Wand #efeeea, Läden #6f9d8c | [Foto](https://commons.wikimedia.org/wiki/File:Ostermundigengut_Wegm%C3%BChleg%C3%A4ssli_12_Ostermundigen.jpg) · Uschoen · CC BY-SA 4.0 · 2023 |
| Bernstrasse 60 (Bern) | Primarschulhaus II ([Q105683329](https://www.wikidata.org/wiki/Q105683329)) | putz, Wand #dcdddf | [Foto](https://commons.wikimedia.org/wiki/File:2020-Ostermundigen-Primarschulhaus-II-Bernstrasse.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2020 |
| Kilchgrundstrasse 25 (Bern) | Schulanlage Mösli ([Q105695247](https://www.wikidata.org/wiki/Q105695247)) | modern, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:2020-Ostermundigen-Schule-Moesli.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2020 |
| Bolligenstrasse 42 (Bern) | Bäuerliches Wohnhaus ([Q105702902](https://www.wikidata.org/wiki/Q105702902)) | holz_dunkel, Wand #644a36, Läden #6f8a80, Sockel #e4dcc6 | [Foto](https://commons.wikimedia.org/wiki/File:2020-Ostermundigen-Bauernhaus-Bolligenstrasse-42.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2020 |
| Schiessplatzweg 14 (Bern) | Schützenhaus der Stadt Bern ([Q105703267](https://www.wikidata.org/wiki/Q105703267)) | putz, Wand #f0efec, Läden #b03a35 | [Foto](https://commons.wikimedia.org/wiki/File:2020-Ostermundigen-Schuetzenhaus.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2020 |
| Bolligenstrasse 127 (Bern) | Neues Blatternspital, heute Pfrundhaus (1756–1761) ([Q106684718](https://www.wikidata.org/wiki/Q106684718)) | putz, Wand #eceadf | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Waldau_Pfrundhaus2.jpg) · Krol:k · CC BY-SA 3.0 · 2011 |
| Kistlerstrasse 63 (Bern) | Agilas Bolligen ([Q108716717](https://www.wikidata.org/wiki/Q108716717)) | putz, Wand #ede7d8, Läden #5e3a36 | [Foto](https://commons.wikimedia.org/wiki/File:Agilas_Bolligen_(ehem_Pestalozziheim).jpg) · Uschoen · CC BY-SA 4.0 · 2021 |
| Brunnenhofstrasse 3 (Bern) | Ehemaliges Schulhaus ([Q109156496](https://www.wikidata.org/wiki/Q109156496)) | holz_dunkel, Wand #6a3a26, Läden #5b7a68, Sockel #e8e7e2 | [Foto](https://commons.wikimedia.org/wiki/File:Ehem_Schulhaus_Brunnenhofstr_3_Bolligen.jpg) · Uschoen · CC BY-SA 4.0 · 2021 |
| Bernstrasse 3 (Bern) | Fabrikantenvilla ([Q110449394](https://www.wikidata.org/wiki/Q110449394)) | putz, Wand #ece4bb, Läden #1f5a3c | [Foto](https://commons.wikimedia.org/wiki/File:Fabrikantenvilla_Bernstrasse_3_(2).jpg) · Uschoen · CC BY 4.0 · 2023 |
| Kirchstrasse 9a (Bern) | Ofenhaus (2. Hälfte 18. Jh.) ([Q112043677](https://www.wikidata.org/wiki/Q112043677)) | putz, Wand #e4ded0, Läden #8a3c2a, Sockel #c0ab82 | [Foto](https://commons.wikimedia.org/wiki/File:Ofenhaus_Kirchstrasse_9a_Bolligen.jpg) · Uschoen · CC BY-SA 4.0 · 2021 |
| Bolligenstrasse 126 (Bern) | Gasthof Sternen (1843) ([Q115141790](https://www.wikidata.org/wiki/Q115141790)) | putz, Wand #ecd889, Läden #b5303a, Sockel #c3b48e | [Foto](https://commons.wikimedia.org/wiki/File:Sternen_Bolligen.jpg) · Uschoen · CC BY-SA 4.0 · 2021 |
| Bolligenstrasse 86 (Bern) | Stöckli (1814) ([Q115156319](https://www.wikidata.org/wiki/Q115156319)) | riegel_dunkel, Wand #efefe9, Läden #2e6a45, Sockel #b8aa8a | [Foto](https://commons.wikimedia.org/wiki/File:St%C3%B6ckli,_Bolligenstrasse_86,_Bolligen.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Brunnenhofstrasse 1 (Bern) | Stöckli (1. Hälfte 19. Jahrhundert) ([Q115164026](https://www.wikidata.org/wiki/Q115164026)) | riegel_dunkel, Wand #ebeae4, Läden #b52a30 | [Foto](https://commons.wikimedia.org/wiki/File:St%C3%B6ckli_Brunnenhofstrasse_1.jpg) · Uschoen · CC BY-SA 4.0 · 2021 |
| Eisengasse 25 (Bern) | Stöckli (1838) ([Q115182762](https://www.wikidata.org/wiki/Q115182762)) | riegel_dunkel, Wand #f0efea, Läden #2a6a4a | [Foto](https://commons.wikimedia.org/wiki/File:St%C3%B6ckli_Eisengasse_25.jpg) · Uschoen · CC BY-SA 4.0 · 2021 |
| Talweg 21 (Bern) | Ehemaliges Ökonomiegebäude mit Wohnteil (2. Hälfte 17. Jh.) ([Q118570164](https://www.wikidata.org/wiki/Q118570164)) | holz_dunkel, Wand #4e3626, Läden #b03a35, Sockel #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Thalweg_21_Ittigen.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Talweg 23 (Bern) | Speicher (1792) ([Q118589791](https://www.wikidata.org/wiki/Q118589791)) | holz_dunkel, Wand #6e3a22 | [Foto](https://commons.wikimedia.org/wiki/File:Speicher_Talweg_23_Ittigen.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Sonnenrain 15 (Bern) | Einfamilienhaus (1914) ([Q118593805](https://www.wikidata.org/wiki/Q118593805)) | putz, Wand #e8e4d4, Läden #3c5e58 | [Foto](https://commons.wikimedia.org/wiki/File:EFH_Sonnenrain_15_Ittigen.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Talweg 19 (Bern) | Ofenhaus mit Speicher und Knechtenkammern (4. Viertel 17. Jh.) ([Q118697901](https://www.wikidata.org/wiki/Q118697901)) | holz_dunkel, Wand #4c3626, Läden #b03a35, Sockel #ebebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Thalweg_19_Ittigen_Innenhof.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Talweg 21a (Bern) | Ehemaliger Schweinestall (1. Hälfte 18. Jh.) ([Q118719736](https://www.wikidata.org/wiki/Q118719736)) | putz, Wand #cdcac3 | [Foto](https://commons.wikimedia.org/wiki/File:Thalweg_21a_Ittigen_1.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Gümligentalstrasse 9 (Bern) | Bauernhaus (1796) ([Q123221196](https://www.wikidata.org/wiki/Q123221196)) | riegel, Wand #e8dfae, Läden #6f9a80 | [Foto](https://commons.wikimedia.org/wiki/File:Bauernhaus_G%C3%BCmligentalstrasse_9.jpg) · Uschoen · CC BY 4.0 · 2023 |
| Talweg 15 (Bern) | Ehemalige Pferdescheune ([Q130470006](https://www.wikidata.org/wiki/Q130470006)) | putz, Wand #ecebe6, Läden #b03a35 | [Foto](https://commons.wikimedia.org/wiki/File:Thalweg_15_Ittigen.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Bolligenstrasse 40 (Bern) | Remise (1984/91) ([Q130482604](https://www.wikidata.org/wiki/Q130482604)) | scheune, Wand #8a8178 | [Foto](https://commons.wikimedia.org/wiki/File:Scheune_Bolligenstrasse_40_Ostermundigen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Bolligenstrasse 40a (Bern) | Berge- oder Futterscheune (1984/91) ([Q130482736](https://www.wikidata.org/wiki/Q130482736)) | scheune, Wand #6e665c | [Foto](https://commons.wikimedia.org/wiki/File:Bergescheune_Bolligenstrassse_40a_Ostermundigen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Bolligenstrasse 40b (Bern) | Stallgebäude (1984/91) ([Q130485727](https://www.wikidata.org/wiki/Q130485727)) | scheune, Wand #6c5f52 | [Foto](https://commons.wikimedia.org/wiki/File:Scheune_Bolligenstrasse_40b_Ostermundigen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Bolligenstrasse 40c (Bern) | Mehrzweckstall (1984/91) ([Q130487460](https://www.wikidata.org/wiki/Q130487460)) | scheune, Wand #85644a | [Foto](https://commons.wikimedia.org/wiki/File:Mehrzweckstall_Bolligenstrasse_40c_Ostermundigen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Hubelstrasse 7b (Bern) | Künti-Speicher (1. Hälfte 17. Jh.) ([Q130506788](https://www.wikidata.org/wiki/Q130506788)) | holz_dunkel, Wand #6a5446 | [Foto](https://commons.wikimedia.org/wiki/File:Speicher_Hubelsrasse_7b_Ostermundigen.jpg) · Uschoen · CC BY 4.0 · 2023 |
| Bühlweg 14 (Bern) | Ehemaliges Schulhaus (1746) ([Q130508210](https://www.wikidata.org/wiki/Q130508210)) | holz_dunkel, Wand #4e3222, Läden #1f9a55 | [Foto](https://commons.wikimedia.org/wiki/File:Ehem_Schulhaus_B%C3%BChlweg_14_Ostermundigen.jpg) · Uschoen · CC BY 4.0 · 2023 |
| Bolligenstrasse 50 (Bern) | Ehemaliges Bauern- und Pförtnerhaus (1800/1824) ([Q130525651](https://www.wikidata.org/wiki/Q130525651)) | holz_dunkel, Wand #765a44, Sockel #c2bcae | [Foto](https://commons.wikimedia.org/wiki/File:Bauern_und_Pfortnerhaus_Bolligenstrasse_50_Ostermundigen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Bolligenstrasse 133a (Bern) | Wasch- und Ofenhaus (1762/64) ([Q138978456](https://www.wikidata.org/wiki/Q138978456)) | putz, Wand #ebe5cf | [Foto](https://commons.wikimedia.org/wiki/File:Campus_Bolligenstrasse_K%C3%BCherst%C3%B6ckli.jpg) · Wortulo · CC BY 4.0 · 2024 |
| Bolligenstrasse 135 (Bern) | Ausserkrankenhaus, Spitalbau (1598/99) ([Q138985003](https://www.wikidata.org/wiki/Q138985003)) | holz_dunkel, Wand #4c3c30 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Waldau_Blatternspital_DSC00038.JPG) · Beat Estermann · CC BY-SA 3.0 · 2013 |
| Bolligenstrasse 141c (Bern) | Wohnstock (1829) ([Q138996507](https://www.wikidata.org/wiki/Q138996507)) | putz, Wand #ecebe2, Läden #1d3a48 | [Foto](https://commons.wikimedia.org/wiki/File:Campus_Bolligenstrasse_Althaus_St%C3%B6ckli.jpg) · Wortulo · CC BY 4.0 · 2024 |
| Herrengasse 4 (Bern) | Tscharnerhaus (1760–64) ([Q1336224](https://www.wikidata.org/wiki/Q1336224)) | altstadt, Wand #b5b8a0 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Herrengasse_4-1.jpg) · WillYs Fotowerkstatt · CC BY 3.0 · 2011 |
| Herrengasse 23 (Bern) | Wattenwylhaus ([Q5743927](https://www.wikidata.org/wiki/Q5743927)) | sandstein, Wand #bcb6a4 | [Foto](https://commons.wikimedia.org/wiki/File:Von-Wattenwyl-Haus,_Herrengasse_23,_Nordseite.jpg) · Sandstein · CC BY 3.0 · 2010 |
| Kramgasse 29 (Bern) | Gesellschaftshaus zu Kaufleuten ([Q9319632](https://www.wikidata.org/wiki/Q9319632)) | laube, Wand #bab9a5 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Zunfthaus_zu_Kaufleuten_DSC05998_GIMP.jpg) · Krol:k · CC BY-SA 3.0 · 2011 |
| Münstergasse 2 (Bern) | Diesbachhaus ([Q19362474](https://www.wikidata.org/wiki/Q19362474)) | laube, Wand #b4b2a0, Läden #c9c9c3 | [Foto](https://commons.wikimedia.org/wiki/File:Diesbachhaus.jpg) · Gidoca · CC BY-SA 3.0 · 2011 |
| Kramgasse 61 (Bern) | Kirchbergerhaus ([Q19362500](https://www.wikidata.org/wiki/Q19362500)) | laube, Wand #b9b8aa | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Kirchbergerhaus-2.jpg) · WillYs Fotowerkstatt · CC BY 3.0 · 2011 |
| Münstergasse 6 (Bern) | Unteres Mayhaus ([Q19362521](https://www.wikidata.org/wiki/Q19362521)) | laube, Wand #cbc09a | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Muenstergasse_6.jpg) · WillYs Fotowerkstatt · CC BY 3.0 · 2011 |
| Rathausgasse 22 (Bern) | Ehemaliges Schlachthaus ([Q29651689](https://www.wikidata.org/wiki/Q29651689)) | laube, Wand #c6bb98 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Altes_Schlachthaus.jpg) · Ginkgo2g · CC BY-SA 3.0 · 2013 |
| Mühlenplatz 16 (Bern) | Mattenschulhäuser ([Q29651711](https://www.wikidata.org/wiki/Q29651711)) | putz, Wand #eeeee8, Läden #5e9670, Sockel #c3bca4 | [Foto](https://commons.wikimedia.org/wiki/File:BernMattenschulhaeuser.JPG) · Hadi · CC BY-SA 3.0 · 2013 |
| Mühlenplatz 11 (Bern) | Stadtmühle ([Q29651739](https://www.wikidata.org/wiki/Q29651739)) | sandstein, Wand #c2bcac | [Foto](https://commons.wikimedia.org/wiki/File:BernMatteStadtmuehleMuehlenplatz11.JPG) · Hadi · CC BY-SA 3.0 · 2013 |
| Junkerngasse 51 (Bern) | Besitzer-Stammbaum Zeerleder-Haus ([Q67608945](https://www.wikidata.org/wiki/Q67608945)) | bemalt, Wand #dad6b2 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Zeerlederhaus-1.jpg) · WillYs Fotowerkstatt · CC BY 3.0 · 2011 |
| Marienstrasse 11a (Bern) | Pförtnerhaus (1889) ([Q106351595](https://www.wikidata.org/wiki/Q106351595)) | putz, Wand #eae7da | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Marienstrasse_11A.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Marienstrasse 17 (Bern) | Villa (1888) ([Q106352010](https://www.wikidata.org/wiki/Q106352010)) | putz, Wand #ebe7da, Läden #a8302f | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Marienstrasse_17.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Marienstrasse 12 (Bern) | Doppelwohnhaus (1891) ([Q106615214](https://www.wikidata.org/wiki/Q106615214)) | gruenderzeit, Wand #d49c8b, Läden #dcdedc, Sockel #d4d0c4 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Marienstrasse_12%E2%80%9314.JPG) · Hadi · CC BY-SA 4.0 · 2020 |
| Marienstrasse 15 (Bern) | Villa (1926) ([Q106686197](https://www.wikidata.org/wiki/Q106686197)) | putz, Wand #efebd9, Läden #a9b8c9 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Marienstrasse_15.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Marienstrasse 8 (Bern) | Kirchgemeindehaus Calvin ([Q111288944](https://www.wikidata.org/wiki/Q111288944)) | putz_glatt, Wand #dcbcb6 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Marienstrasse_8.jpg) · Hadi · CC0 · 2020 |
| Thunstrasse 4 (Bern) | Wohn- und Geschäftshaus (1896) ([Q128600329](https://www.wikidata.org/wiki/Q128600329)) | backstein, Wand #c27058, Sockel #aca999 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Thunstrasse_4.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2019 |
| Marienstrasse 11 (Bern) | Villa (1887) ([Q138774679](https://www.wikidata.org/wiki/Q138774679)) | gruenderzeit, Wand #ebe7d8, Läden #8a8f8c | [Foto](https://commons.wikimedia.org/wiki/File:Villa_(1887)_Marienstrasse_11,_Bern_20250409_DSC_9163_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2025 |
| Melchenbühlweg 139 (Bern) | Bauernhof (1751) ([Q139079157](https://www.wikidata.org/wiki/Q139079157)) | holz_dunkel, Wand #4e3a2c, Sockel #d8d6cf | [Foto](https://commons.wikimedia.org/wiki/File:Bauernhof_Melchenb%C3%BChlweg_139_Murifeld.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Englische Anlagen 6 (Bern) | Villa (1886) ([Q139546685](https://www.wikidata.org/wiki/Q139546685)) | putz, Wand #eeefee | [Foto](https://commons.wikimedia.org/wiki/File:Villa_(1886)_Englische_Anlagen_6,_8,_Bern_20211111_1713_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Schwarztorstrasse 21 (Bern) | SWI swissinfo.ch ([Q568173](https://www.wikidata.org/wiki/Q568173)) | buero, Wand #c8c7c3 | [Foto](https://commons.wikimedia.org/wiki/File:Swissinfo_new_headquarters.jpg) · UnderPower · CC BY-SA 4.0 · 2023 |
| Länggassstrasse 31 (Bern) | Ehemaliges Gebäude der Eidgenössischen Alkoholverwaltung ([Q19362475](https://www.wikidata.org/wiki/Q19362475)) | sandstein, Wand #b8b39c | [Foto](https://commons.wikimedia.org/wiki/File:Alkoholverwaltung_01.jpg) · Ginkgo · CC BY 3.0 · 2011 |
| Laupenstrasse 9 (Bern) | Suva-Haus ([Q19362515](https://www.wikidata.org/wiki/Q19362515)) | buero, Wand #dad9d3 | [Foto](https://commons.wikimedia.org/wiki/File:Suvahaus.jpg) · Ginkgo · CC BY 3.0 · 2011 |
| Sulgeneckstrasse 26 (Bern) | Städtische Mädchenschule ([Q29651734](https://www.wikidata.org/wiki/Q29651734)) | sandstein, Wand #c9ad78, Sockel #9e998c | [Foto](https://commons.wikimedia.org/wiki/File:Fraueler_(1).jpg) · Ginkgo2g · CC BY-SA 3.0 · 2013 |
| Effingerstrasse 40 (Bern) | Krebsliga Schweiz ([Q1787012](https://www.wikidata.org/wiki/Q1787012)) | buero, Wand #d9d4c9 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_der_Krebsliga.jpg) · KrebsligaSchweiz · CC0 · 2018 |
| Laupenstrasse 41 (Bern) | Villette-Villen (Landhof und Turmbau) ([Q29651748](https://www.wikidata.org/wiki/Q29651748)) | putz, Wand #ddd6bb, Läden #213a32 | [Foto](https://commons.wikimedia.org/wiki/File:Bern,_Laupenstr._41,_Strassenseite.jpg) · Ginkgo2g · CC BY-SA 3.0 · 2013 |
| Fellerstrasse 18 (Bern) | Schulhaus Tscharnergut ([Q66092162](https://www.wikidata.org/wiki/Q66092162)) | modern, Wand #bdbcb7 | [Foto](https://commons.wikimedia.org/wiki/File:Tscharnergut_Schule_(2).jpg) · Ginkgo2g · CC BY-SA 4.0 · 2016 |
| Mettlenwaldweg 21 (Bern) | Siedlung Thalmatt 1 (1967–1974) ([Q111361285](https://www.wikidata.org/wiki/Q111361285)) | modern, Wand #bbb9b2 | [Foto](https://commons.wikimedia.org/wiki/File:Thalmatt_1_005.jpg) · Ginkgo2g · CC BY 3.0 · 2012 |
| Bümplizstrasse 93 (Bern) | Wohnhaus um 1800 ([Q114109934](https://www.wikidata.org/wiki/Q114109934)) | putz, Wand #cec6b0 | [Foto](https://commons.wikimedia.org/wiki/File:2020-Buempliz-WH-beim-Schloss.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2020 |
| Schwabstrasse 11 (Bern) | Einfamilienhaussiedlung Schwabgut ([Q114242057](https://www.wikidata.org/wiki/Q114242057)) | backstein, Wand #9a5a42 | [Foto](https://commons.wikimedia.org/wiki/File:Schwabgut_Tepppichsiedlung.jpg) · Ghormon · CC BY-SA 4.0 · 2020 |
| Mettlenwaldweg 16 (Bern) | Siedlung Thalmatt 2 (1981-1985) ([Q121052000](https://www.wikidata.org/wiki/Q121052000)) | modern, Wand #b8b6b0 | [Foto](https://commons.wikimedia.org/wiki/File:Thalmatt1.jpg) · Ginkgo · CC BY 3.0 · 2011 |
| Gerechtigkeitsgasse 42 (Bern) | Jenner-Haus ([Q19362485](https://www.wikidata.org/wiki/Q19362485)) | laube, Wand #b8b2a2 | [Foto](https://commons.wikimedia.org/wiki/File:Gerechtigkeitsgasse_42_Frontansicht.JPG) · Eldubhe · CC BY-SA 3.0 · 2011 |
| Gerechtigkeitsgasse 81 (Bern) | Sinner-Haus ([Q19362489](https://www.wikidata.org/wiki/Q19362489)) | laube, Wand #c0b89c | [Foto](https://commons.wikimedia.org/wiki/File:Gerechtigkeitsgasse_81_Gesamtansicht.JPG) · Eldubhe · CC BY-SA 3.0 · 2011 |
| Junkerngasse 32 (Bern) | Morlothaus ([Q19362491](https://www.wikidata.org/wiki/Q19362491)) | laube, Wand #bcbea8 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Morlothaus_DSC05979_GIMP.jpg) · Krol:k · CC BY-SA 3.0 · 2011 |
| Junkerngasse 39 (Bern) | Haus Junkerngasse 39 ([Q19362492](https://www.wikidata.org/wiki/Q19362492)) | laube, Wand #c3c8bb | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Junkerngasse_39.jpg) · WillYs Fotowerkstatt · CC BY 3.0 · 2011 |
| Kramgasse 2 (Bern) | Rathaus Apotheke ([Q108822865](https://www.wikidata.org/wiki/Q108822865)) | laube, Wand #c8c2a6 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Rathausapotheke_01.jpg) · Traumrune · CC BY-SA 3.0 · 2012 |
| Kramgasse 16 (Bern) | Haus Kramgasse 16 ([Q122219007](https://www.wikidata.org/wiki/Q122219007)) | laube, Wand #bab8aa | [Foto](https://commons.wikimedia.org/wiki/File:Kramgasse_16_Bern_20230530_0002.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| Gerberngasse 39 (Bern) | Gebäude ([Q122466716](https://www.wikidata.org/wiki/Q122466716)) | altstadt, Wand #efefec, Läden #1f5a45, Sockel #b3b1a6 | [Foto](https://commons.wikimedia.org/wiki/File:Historisches_Lexikon_der_Schweiz_-_Gerberngasse_39,_Bern.jpg) · Hadi · CC0 · 2023 |
| Alpenstrasse 5 (Bern) | Mehrfamilienhaus (1892) ([Q138766399](https://www.wikidata.org/wiki/Q138766399)) | gruenderzeit, Wand #edece6, Läden #a02f35 | [Foto](https://commons.wikimedia.org/wiki/File:Mehrfamilienhaus_(1892)_Alpenstrasse_5,_Bern_20260403_9817_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2026 |
| Kollerweg 18 (Bern) | Villa (1902) ([Q138807804](https://www.wikidata.org/wiki/Q138807804)) | backstein, Wand #cc6c46 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_(1902)_Kollerweg_18,_Bern_20210401_102_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Kollerweg 11 (Bern) | Einfamilienhaus mit Atelier (1912) ([Q138837013](https://www.wikidata.org/wiki/Q138837013)) | putz, Wand #ede8d6, Läden #c4c6c4 | [Foto](https://commons.wikimedia.org/wiki/File:Einfamilienhaus_mit_Atelier_(1912)_Kollerweg_11,_Bern_20_20210408_298_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2026 |
| Kollerweg 9 (Bern) | Zweifamilienhaus mit Büro (1910/11) ([Q138839516](https://www.wikidata.org/wiki/Q138839516)) | putz, Wand #e8b9a6, Läden #1f7a5e | [Foto](https://commons.wikimedia.org/wiki/File:Zweifamilienhaus_mit_B%C3%BCro_(1910-11)_Kollerweg_9,_Bern_20210408_297_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Wasserwerkgasse 21 (Bern) | Kleingewerbehaus (vor 1850) ([Q139683840](https://www.wikidata.org/wiki/Q139683840)) | schindel, Wand #a3a4a2, Sockel #e2e1dc | [Foto](https://commons.wikimedia.org/wiki/File:Wasserwerkgasse_21_Bern_20240331_0108_(cropped).jpg) · Tilman2007 · CC BY-SA 4.0 · 2024 |
| Bundesgasse 3 (Bern) | Bernerhof ([Q824621](https://www.wikidata.org/wiki/Q824621)) | sandstein, Wand #bab3a0 | [Foto](https://commons.wikimedia.org/wiki/File:D%C3%A9partement_f%C3%A9d%C3%A9ral_des_finances,_Berne.jpg) · Ludovic Péron · CC BY-SA 3.0 · 2011 |
| Bernastrasse 5 (Bern) | Schweizer Schützenmuseum ([Q27479802](https://www.wikidata.org/wiki/Q27479802)) | putz, Wand #e9e4d2, Sockel #8f8f8a | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Schweizerisches_Sch%C3%BCtzenmuseum_DSC00531.JPG) · Beat Estermann · CC BY-SA 3.0 · 2013 |
| Marzilistrasse 1 (Bern) | Glurhaus ([Q29651695](https://www.wikidata.org/wiki/Q29651695)) | putz, Wand #ecebe6, Läden #1e3a32, Sockel #a9aaa6 | [Foto](https://commons.wikimedia.org/wiki/File:Bern-Glurhaus2013.JPG) · Hadi · CC BY-SA 3.0 · 2013 |
| Hochschulstrasse 17 (Bern) | Obergericht des Kantons Bern ([Q29651718](https://www.wikidata.org/wiki/Q29651718)) | sandstein, Wand #c6bd9c | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Obergericht_1.jpg) · Ginkgo2g · CC BY-SA 3.0 · 2013 |
| Feldeggweg 3 (Bern) | Zwei Wohnhäuser (1887) ([Q125455446](https://www.wikidata.org/wiki/Q125455446)) | putz, Wand #e8d38e, Läden #8e2a2a | [Foto](https://commons.wikimedia.org/wiki/File:Feldeggweg_3,_5_-_Bern.jpg) · 1rhb · CC BY-SA 4.0 · 2023 |
| Klösterlistutz 2 (Bern) | Untertorturm ([Q2499186](https://www.wikidata.org/wiki/Q2499186)) | putz, Wand #e6c9a0, Läden #3f8f75, Sockel #a5a590 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Felsenburg_DSC05604.jpg) · Krol:k · CC BY-SA 3.0 · 2011 |
| Papiermühlestrasse 15 (Bern) | Kantonale Militäranstalten ([Q19362498](https://www.wikidata.org/wiki/Q19362498)) | putz, Wand #e2dbb4 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Kantonale_Militaeranstalten_DSC04172.jpg) · Krol:k · CC BY-SA 3.0 · 2011 |
| Bantigerstrasse 6 (Bern) | Backsteinwohnbauten im Obstbergquartier (1893–1902) ([Q29651658](https://www.wikidata.org/wiki/Q29651658)) | backstein, Wand #d8c2a2 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Obstbergweg_2-14_DSC00479.JPG) · Beat Estermann · CC BY-SA 3.0 · 2013 |
| Laubeggstrasse 38 (Bern) | Campagne Schönberg ([Q29651671](https://www.wikidata.org/wiki/Q29651671)) | putz, Wand #d4bc90, Läden #c4c6c0 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Campagne_Sch%C3%B6nberg_DSC00852.JPG) · Beat Estermann · CC BY-SA 3.0 · 2013 |
| Grosser Muristalden 6 (Bern) | Ehemaliges Tramdepot (1889/90) ([Q106614394](https://www.wikidata.org/wiki/Q106614394)) | riegel, Wand #dccfa8 | [Foto](https://commons.wikimedia.org/wiki/File:Restaurant_Altes_Tramdepot_in_Bern.JPG) · Saalebaer · CC0 · 2018 |
| Klösterlistutz 18 (Bern) | Mahogany Hall ([Q111487363](https://www.wikidata.org/wiki/Q111487363)) | putz, Wand #e8e7e2 | [Foto](https://commons.wikimedia.org/wiki/File:Mahogany_Hall_Bern.jpg) · Hadi · CC0 · 2023 |
| Klösterlistutz 16 (Bern) | Stöckli des ehemaligen Gasthofs Klösterli (1759) ([Q128213857](https://www.wikidata.org/wiki/Q128213857)) | putz, Wand #f0f0ec, Läden #2e6e50 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Kl%C3%B6sterlistutz_16.jpg) · Hadi · CC0 · 2023 |
| Grosser Muristalden 3 (Bern) | Ehemalige öffentliche WC-Anlage (1894) ([Q129707424](https://www.wikidata.org/wiki/Q129707424)) | holz_hell, Wand #c4ccd4 | [Foto](https://commons.wikimedia.org/wiki/File:Ehemalige_%C3%B6ffentliche_WC-Anlage_(Grosser_Muristalden_3,_Bern)_05_20210426_534.jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Brunnadernstrasse 2 (Bern) | Villenartiges Etagenwohnhaus (1891) ([Q138747297](https://www.wikidata.org/wiki/Q138747297)) | backstein, Wand #cd7f68, Läden #a3283a | [Foto](https://commons.wikimedia.org/wiki/File:Villenartiges_Etagenwohnhaus_(1891)_Brunnadernstrasse_2,_Bern_20260320_DSC_9607_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2026 |
| Muristrasse 50 (Bern) | Etagenwohnhaus Muristrasse 50 ([Q138789930](https://www.wikidata.org/wiki/Q138789930)) | gruenderzeit, Wand #b67b66, Läden #e0d4a6 | [Foto](https://commons.wikimedia.org/wiki/File:Zwei_Etagenwohnh%C3%A4user_-_Haus_(1895)_Muristrasse_50,_Bern_20210422_397_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Muristrasse 48 (Bern) | Etagenwohnhaus Muristrasse 48 ([Q138790258](https://www.wikidata.org/wiki/Q138790258)) | gruenderzeit, Wand #ad7462, Läden #2a4038 | [Foto](https://commons.wikimedia.org/wiki/File:Zwei_Etagenwohnh%C3%A4user_-_Haus_(1894)_Muristrasse_48,_Bern_20210422_389_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Grosser Muristalden 32 (Bern) | Doppelwohnhaus (1898) ([Q138797722](https://www.wikidata.org/wiki/Q138797722)) | putz, Wand #e6e8e6, Läden #34504a | [Foto](https://commons.wikimedia.org/wiki/File:Doppelwohnhaus_(1898)_Grosser_Muristalden_32%E2%80%9334,_Bern_01_20210408.jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Muristrasse 28b (Bern) | Chalet (um 1905) ([Q138798062](https://www.wikidata.org/wiki/Q138798062)) | holz_dunkel, Wand #5a4636 | [Foto](https://commons.wikimedia.org/wiki/File:Chalet_(um_1905)_Muristrasse_28B,_Bern_05_20210426.jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Seminarstrasse 15 (Bern) | Wohnhaus (1903) ([Q138808283](https://www.wikidata.org/wiki/Q138808283)) | putz, Wand #ece9e2, Läden #8fbfe0 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_(1903)_Seminarstrasse_15,_Bern_20211119_1843_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Habsburgstrasse 6 (Bern) | Mehrfamilienhaus (1906) ([Q138809367](https://www.wikidata.org/wiki/Q138809367)) | gruenderzeit, Wand #dfc088 | [Foto](https://commons.wikimedia.org/wiki/File:Mehrfamilienhaus_(1904)_Habsburgstrasse_6,_Bern_DSC_9765_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2026 |
| Höheweg 38 (Bern) | Villa (1888/89) ([Q138820915](https://www.wikidata.org/wiki/Q138820915)) | putz, Wand #d8d8d0, Läden #2c4a3c | [Foto](https://commons.wikimedia.org/wiki/File:Villa_(1888-89)_H%C3%B6heweg_38,_Bern_20210422_364_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Grosser Muristalden 1a (Bern) | Ehemaliges Tramwartehäuschen (1890) ([Q138840943](https://www.wikidata.org/wiki/Q138840943)) | holz_hell, Wand #efefea | [Foto](https://commons.wikimedia.org/wiki/File:Ehemaliges_Tramwarteh%C3%A4uschen_(1890)_Grosser_Muristalden_1a,_Bern_20260421_9967.jpg) · AnBuKu · CC BY-SA 4.0 · 2026 |
| Schosshaldenstrasse 1 (Bern) | Wohn- und Bürohaus (1964/65) ([Q138845308](https://www.wikidata.org/wiki/Q138845308)) | modern, Wand #3a3d42 | [Foto](https://commons.wikimedia.org/wiki/File:Wohn-_und_B%C3%BCrohaus_(1964-65)_Schosshaldenstrasse_1,_Liebeggweg_27%E2%80%9331,_Bern_20250409_9142_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2025 |
| Höheweg 36 (Bern) | Wohnhaus (1888/89) ([Q138845782](https://www.wikidata.org/wiki/Q138845782)) | putz, Wand #c9a27a, Läden #6e2a3a | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_(H%C3%B6heweg_36,_Bern)_20210422_367_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Höheweg 15 (Bern) | Mehrfamilienhaus (1894) ([Q138848513](https://www.wikidata.org/wiki/Q138848513)) | putz, Wand #efebdf, Läden #4a6a4c | [Foto](https://commons.wikimedia.org/wiki/File:Mehrfamilienhaus_(1894)_H%C3%B6heweg_15,_Bern_20261027_614_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2026 |
| Bantigerstrasse 8 (Bern) | Chalet (1910) ([Q138848615](https://www.wikidata.org/wiki/Q138848615)) | holz_dunkel, Wand #5c3c26, Sockel #eceae4 | [Foto](https://commons.wikimedia.org/wiki/File:Chalet_(Bantigerstrasse_8,_Bern)_20260918_219_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2026 |
| Klaraweg 8 (Bern) | Wohnhaus (1895) ([Q138850670](https://www.wikidata.org/wiki/Q138850670)) | putz, Wand #b6b4a8, Läden #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_(1895)_Klaraweg_8,_8a,_Bern_20260918_204_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2026 |
| Klaraweg 10 (Bern) | Wohnhaus (1896) ([Q138851706](https://www.wikidata.org/wiki/Q138851706)) | backstein, Wand #d2b68a, Läden #9a2a30 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_(1896)_Klaraweg_10,_Bern_20260918_193_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2026 |
| Brügglerweg 7 (Bern) | Doppelmehrfamilienhaus (1932/33) ([Q138854117](https://www.wikidata.org/wiki/Q138854117)) | wohnblock, Wand #eeeeea | [Foto](https://commons.wikimedia.org/wiki/File:Doppelmehrfamilienhaus_(1932-33)_Br%C3%BCgglerweg_7,_9,_Bern_20260918_238_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2026 |
| Liebeggweg 20 (Bern) | Wohnhaus (1904) ([Q138860054](https://www.wikidata.org/wiki/Q138860054)) | putz, Wand #ede2b9, Läden #2f4038 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_(1904)_Liebeggweg_20,_Bern_20210426_573_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Tavelweg 33 (Bern) | Doppelwohnhaus (1903/04) ([Q138861116](https://www.wikidata.org/wiki/Q138861116)) | putz, Wand #e6e3da, Läden #3c6e44 | [Foto](https://commons.wikimedia.org/wiki/File:Doppelwohnhaus_(1903-04)_Tavelweg_33,_35,_Bern_20220105_2233.jpg) · AnBuKu · CC BY-SA 4.0 · 2022 |
| Alter Aargauerstalden 4 (Bern) | Wohnstock (2. Hälfte 18. Jh.) ([Q139550242](https://www.wikidata.org/wiki/Q139550242)) | putz, Wand #e8e8e2, Läden #2e6a4a, Sockel #a4a4a0 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnstock_(2._H._18._Jh.)_Alter_Aargauerstalden_4,_Bern_20220118_785_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2022 |
| Münstergasse 61 (Bern) | Burgerbibliothek und Universitätsbibliothek (Gebäude) ([Q190254](https://www.wikidata.org/wiki/Q190254)) | sandstein, Wand #b5b29c | [Foto](https://commons.wikimedia.org/wiki/File:Zentralbibliothek_bern.jpg) · Gidoca · CC BY-SA 3.0 · 2011 |
| Speichergasse 6 (Bern) | Haus der Kantone ([Q1311921](https://www.wikidata.org/wiki/Q1311921)) | sandstein, Wand #bfbca8 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_der_Kantone.jpg) · Gidoca · CC BY-SA 3.0 · 2011 |
| Bundesplatz 8 (Bern) | Kantonalbankgebäude (1866/67) ([Q1728061](https://www.wikidata.org/wiki/Q1728061)) | sandstein, Wand #b6b3a0 | [Foto](https://commons.wikimedia.org/wiki/File:Kantonalbankgeb%C3%A4ude.jpg) · Gidoca · CC BY-SA 3.0 · 2011 |
| Amthausgasse 5 (Bern) | Burgerhaus ([Q19362472](https://www.wikidata.org/wiki/Q19362472)) | sandstein, Wand #b3b096, Sockel #8e8e88 | [Foto](https://commons.wikimedia.org/wiki/File:Burgerhaus_Amthausgasse5.jpg) · Ginkgo · CC BY 3.0 · 2011 |
| Theaterplatz 13 (Bern) | Hauptwache ([Q19362481](https://www.wikidata.org/wiki/Q19362481)) | sandstein, Wand #b4ad9a | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Hauptwache_frontal.jpg) · Ginkgo · CC BY 3.0 · 2011 |
| Bim Zytglogge 1 (Bern) | Haus Bim Zytglogge 1 ([Q19362482](https://www.wikidata.org/wiki/Q19362482)) | laube, Wand #b6ab8e | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Bim_Zytglogge1.jpg) · Ginkgo · CC BY 3.0 · 2011 |
| Hodlerstrasse 8 (Bern) | Kunstmuseum und Kunsthistorisches Seminar (Gebäude) ([Q19362502](https://www.wikidata.org/wiki/Q19362502)) | sandstein, Wand #bdbba5 | [Foto](https://commons.wikimedia.org/wiki/File:Kunsthaus_di_berna,_ext.,_03.JPG) · Sailko · CC BY-SA 3.0 · 2014 |
| Münstergasse 62 (Bern) | Oberes Mayhaus ([Q19362504](https://www.wikidata.org/wiki/Q19362504)) | laube, Wand #b9baa8 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_von_Mayhaus.jpg) · WillYs Fotowerkstatt · CC BY 3.0 · 2011 |
| Bundesplatz 1 (Bern) | Schweizerische Nationalbank (Gebäude) ([Q19362507](https://www.wikidata.org/wiki/Q19362507)) | sandstein, Wand #d2ccb8 | [Foto](https://commons.wikimedia.org/wiki/File:Schweizerische_Nationalbank_Swiss_National_Bank_in_Bern_by_Robbie_Conceptuel.png) · Conceptuel · CC0 · 2024 |
| Bollwerk 25 (Bern) | Ehemalige Bollwerkpost ([Q29651676](https://www.wikidata.org/wiki/Q29651676)) | sandstein, Wand #c4b996 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_ehem._Bollwerkpost_west.jpg) · Ginkgo2g · CC BY-SA 3.0 · 2013 |
| Waisenhausplatz 30 (Bern) | Ehemaliges Progymnasium Waisenhausplatz ([Q29651679](https://www.wikidata.org/wiki/Q29651679)) | sandstein, Wand #ddcca4 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_ehem.Progymer_1.jpg) · Ginkgo2g · CC BY-SA 3.0 · 2013 |
| Marktgasse 37 (Bern) | Sogenanntes Kaiserhaus ([Q29651731](https://www.wikidata.org/wiki/Q29651731)) | laube, Wand #b6b8aa | [Foto](https://commons.wikimedia.org/wiki/File:Bern,Kaiserhaus_(1).jpg) · Ginkgo2g · CC BY-SA 3.0 · 2013 |
| Waisenhausplatz 32 (Bern) | Waisenhaus (jetzt Polizeiwache) ([Q29651751](https://www.wikidata.org/wiki/Q29651751)) | putz, Wand #ead8bc, Läden #1f5e4a | [Foto](https://commons.wikimedia.org/wiki/File:20210221_Waisenhaus_BE-1.tif) · chrisaliv · CC BY-SA 4.0 · 2021 |
| Amthausgasse 6 (Bern) | Gesellschaftshaus zu Mittellöwen ([Q104523591](https://www.wikidata.org/wiki/Q104523591)) | altstadt_laeden, Wand #b9b3a3 | [Foto](https://commons.wikimedia.org/wiki/File:Bern,_Amthausgasse_6,_Gesellschaft_zu_Mittell%C3%B6wen.jpg) · Funck77 · CC BY-SA 4.0 · 2020 |
| Aarbergergasse 24 (Bern) | Gebäude (nach 1575) ([Q122987541](https://www.wikidata.org/wiki/Q122987541)) | altstadt_laeden, Wand #c4c0b4, Läden #a84c4f | [Foto](https://commons.wikimedia.org/wiki/File:Aarbergergasse_24_in_Bern.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Sonnenbergstrasse 14 (Bern) | Viktoria-Spital ([Q99933648](https://www.wikidata.org/wiki/Q99933648)) | sandstein, Wand #b5b29a | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Viktoria_Krankenhaus.jpg) · WillYs Fotowerkstatt · CC BY 3.0 · 2011 |
| Laubeggstrasse 40 (Bern) | Wohnstock Schönberggut (1856/1858) ([Q106650831](https://www.wikidata.org/wiki/Q106650831)) | putz, Wand #acae9c, Läden #7a7e74 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Campagne_Sch%C3%B6nberg_DSC00846.JPG) · Beat Estermann · CC BY-SA 3.0 · 2013 |
| Laubeggstrasse 49 (Bern) | Etagenwohnhaus (1899) ([Q138824633](https://www.wikidata.org/wiki/Q138824633)) | gruenderzeit, Wand #ddc796, Läden #3b3d3d | [Foto](https://commons.wikimedia.org/wiki/File:Etagenwohnhaus_(1899)_Laubeggstrasse_49,_Bern_20220105_2265_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2022 |
| Bantigerstrasse 15 (Bern) | Villenartiges Wohnhaus (1896/97) ([Q138853364](https://www.wikidata.org/wiki/Q138853364)) | putz, Wand #ecedea, Läden #4d6e56 | [Foto](https://commons.wikimedia.org/wiki/File:Villenartiges_Wohnhaus_(Bantigerstrasse_15,_Bern)_20260918_231_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2026 |
| Brügglerweg 19 (Bern) | Villa (1902) ([Q138853739](https://www.wikidata.org/wiki/Q138853739)) | putz, Wand #eee2bb, Läden #bdbab0 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_(1902)_Br%C3%BCgglerweg_19,_Bern_20210914_0907_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Steigerweg 2 (Bern) | Wohnhaus (1908) ([Q138868349](https://www.wikidata.org/wiki/Q138868349)) | putz, Wand #ececea, Läden #2a4a3a | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_(Steigerweg_2,_Bern)_20220918_266_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2026 |
| Bantigerstrasse 18 (Bern) | Wohnhaus mit Restaurant (1908) ([Q138868405](https://www.wikidata.org/wiki/Q138868405)) | putz, Wand #e8d698, Läden #3d7a4a | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_mit_Restaurant_(Bantigerstrasse_18,_Bern)_20260927_634_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2026 |
| Brügglerweg 22 (Bern) | Wohnhaus (1909) ([Q138868543](https://www.wikidata.org/wiki/Q138868543)) | putz, Wand #e6dfc4, Läden #5e6e60 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_(Br%C3%BCgglerweg_22,_24,_Bern)_20260918_264_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2026 |
| Bolligenstrasse 34 (Bern) | Landsitz Feldegg (um 1720) ([Q138924311](https://www.wikidata.org/wiki/Q138924311)) | putz, Wand #efefeb, Läden #2b4c4a | [Foto](https://commons.wikimedia.org/wiki/File:Landsitz_Feldegg_(um_1720)_Bolligenstrasse_34,_Bern_20260918_311_(cropped).jpg) · AnBuKu · CC BY-SA 4.0 · 2026 |
| Laubeggstrasse 34 (Bern) | Gärtner- und Pförtnerhaus Schönberggut (1856) ([Q138927988](https://www.wikidata.org/wiki/Q138927988)) | putz, Wand #ece8d6, Läden #3f4b47 | [Foto](https://commons.wikimedia.org/wiki/File:G%C3%A4rtner-_und_Pf%C3%B6rtnerhaus_Sch%C3%B6nberggut_(1856)_Laubeggstrasse_34,_Bern_936.jpg) · AnBuKu · CC BY-SA 4.0 · 2022 |
| Reiterstrasse 11 (Bern) | Verwaltungsgebäude (1984/87) ([Q139042879](https://www.wikidata.org/wiki/Q139042879)) | buero, Wand #c6b38e | [Foto](https://commons.wikimedia.org/wiki/File:Verwaltungsgeb%C3%A4ude_(1984-1987)_Reiterstrasse_11,_Bern_20220105_2314.jpg) · AnBuKu · CC BY-SA 4.0 · 2022 |
| Lorrainestrasse 1 (Bern) | Gewerbeschule Bern (Gebäude) ([Q1520485](https://www.wikidata.org/wiki/Q1520485)) | modern, Wand #dcdcd6 | [Foto](https://commons.wikimedia.org/wiki/File:Gewerbeschule_S%C3%BCd-Ost.jpg) · Ginkgo2g · CC BY 3.0 · 2011 |
| Langmauerweg 114 (Bern) | Blutturm ([Q15789074](https://www.wikidata.org/wiki/Q15789074)) | stein, Wand #a6a392 | [Foto](https://commons.wikimedia.org/wiki/File:Blutturm_Bern_DSC04065.jpg) · Krol:k · CC BY-SA 3.0 · 2011 |
| Halegasse 3 (Bern) | Halengut ([Q19946262](https://www.wikidata.org/wiki/Q19946262)) | putz, Wand #e8e2cc, Läden #2e4a3a | [Foto](https://commons.wikimedia.org/wiki/File:Halengut_(2).jpg) · Ginkgo2g · CC BY-SA 4.0 · 2013 |
| Neubrückstrasse 6 (Bern) | Ehemalige Städtische Reitschule ([Q110435503](https://www.wikidata.org/wiki/Q110435503)) | stein, Wand #c9c6bb | [Foto](https://commons.wikimedia.org/wiki/File:Reitschule_DSC04014.jpg) · Krol:k · CC BY-SA 3.0 · 2011 |
| Bernstrasse 2 (Bern) | Wohnhaus (um 1910) ([Q111360793](https://www.wikidata.org/wiki/Q111360793)) | riegel, Wand #e6e2cf, Läden #2f4a48, Sockel #a6a6a2 | [Foto](https://commons.wikimedia.org/wiki/File:Herrenschwanden_039.jpg) · Ginkgo2g · CC BY-SA 3.0 · 2010 |
| Kalchackerstrasse 113 3047 Bremgarten (Bern) | Bauernhaus (1817) ([Q112936203](https://www.wikidata.org/wiki/Q112936203)) | holz_hell, Wand #e6dfbc, Läden #2e5a40 | [Foto](https://commons.wikimedia.org/wiki/File:Hof_Kipfer,_B%C3%B6glihaus.JPG) · Ginkgo2g · CC BY-SA 3.0 · 2013 |
| Kalchackerstrasse 104 3047 Bremgarten (Bern) | Ehemaliger Landsitz Belvédère ([Q112943714](https://www.wikidata.org/wiki/Q112943714)) | putz, Wand #e9e0c6, Läden #3e8a4e | [Foto](https://commons.wikimedia.org/wiki/File:Luternaugut,(Belvedere).jpg) · Ginkgo2g · CC BY-SA 3.0 · 2013 |
| Ländlistrasse 104 3047 Bremgarten (Bern) | Brückenzöllner-Wohnhaus ([Q112945339](https://www.wikidata.org/wiki/Q112945339)) | riegel_dunkel, Wand #e8e6e0, Sockel #a3a59c | [Foto](https://commons.wikimedia.org/wiki/File:Neubr%C3%BCcktreppe_und_%22H%C3%A4mmerlihaus%22.jpg) · Ginkgo2g · CC BY-SA 3.0 · 2013 |
| Mittelstrasse 43 (Bern) | Universität Bern, Uni Mittelstrasse ([Q133054940](https://www.wikidata.org/wiki/Q133054940)) | sandstein, Wand #b3b6a6 | [Foto](https://commons.wikimedia.org/wiki/File:Geb%C3%A4ude_Bibliothek_Mittelstrasse,_Universit%C3%A4tsbibliothek_Bern.jpg) · University Library Bern · CC BY-SA 4.0 · 2021 |
| Kornhausplatz 2 (Bern) | Patrizierhaus (1752-1756) ([Q139714848](https://www.wikidata.org/wiki/Q139714848)) | altstadt_laeden, Wand #bbbcae | [Foto](https://commons.wikimedia.org/wiki/File:Kornhausplatz_2_in_Bern.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2014 |
| Herzwilstrasse 175 3172 Niederwangen (Bern) | Bauernhaus mit Speicher ([Q19362624](https://www.wikidata.org/wiki/Q19362624)) | putz, Wand #d6c9a8, Läden #3e6a50 | [Foto](https://commons.wikimedia.org/wiki/File:Bauernhaus,_Herzwilstrasse_175,_Ostansicht.jpg) · Sandstein · CC BY-SA 3.0 · 2011 |
| Brünnenstrasse 8b (Bern) | Speicher Brünnengut ([Q114411288](https://www.wikidata.org/wiki/Q114411288)) | holz_dunkel, Wand #644f3c | [Foto](https://commons.wikimedia.org/wiki/File:2020-Buempliz-Speicher-Brunnengut.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2020 |
| Feldackerstrasse 1 3173 Oberwangen (Bern) | Bauernhaus (1745) ([Q126363041](https://www.wikidata.org/wiki/Q126363041)) | holz_dunkel, Wand #5a463c, Sockel #e0dac8 | [Foto](https://commons.wikimedia.org/wiki/File:Oberwangen_BE_Feldackerstrasse_1.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Schwendistrasse 98 3172 Niederwangen (Bern) | Bauernhaus (1734) ([Q126363046](https://www.wikidata.org/wiki/Q126363046)) | holz_dunkel, Wand #6e4c34 | [Foto](https://commons.wikimedia.org/wiki/File:Herzwil_(3).jpg) · Ginkgo2g · CC BY-SA 4.0 · 2018 |
| Wangentalstrasse 199 3173 Oberwangen (Bern) | Ehemaliges Bauernhaus (1754) ([Q126363049](https://www.wikidata.org/wiki/Q126363049)) | holz_dunkel, Wand #84593e, Sockel #9a968c | [Foto](https://commons.wikimedia.org/wiki/File:Oberwangen_BE_Wangentalstrasse_199.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Kirchenrain 17 3173 Oberwangen (Bern) | Ehemaliges Wirtshaus (1747) ([Q126363051](https://www.wikidata.org/wiki/Q126363051)) | riegel_dunkel, Wand #ecebe6, Läden #7e2c3a | [Foto](https://commons.wikimedia.org/wiki/File:Oberwangen_BE_Kirchenrain_17.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Wangentalstrasse 219 3173 Oberwangen (Bern) | Mühle (um 1580) ([Q126363066](https://www.wikidata.org/wiki/Q126363066)) | riegel, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Oberwangen_BE_Wangentalstrasse_219.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Feldackerstrasse 9 3173 Oberwangen (Bern) | Speicher (1. Hälfte 16. Jh.) ([Q126363075](https://www.wikidata.org/wiki/Q126363075)) | holz_dunkel, Wand #7a5639 | [Foto](https://commons.wikimedia.org/wiki/File:Oberwangen_BE_Feldackerstrasse_9.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Herzwilstrasse 242 3173 Oberwangen (Bern) | Speicher (1. Hälfte 16. Jh.) ([Q126363076](https://www.wikidata.org/wiki/Q126363076)) | holz_dunkel, Wand #6e5646 | [Foto](https://commons.wikimedia.org/wiki/File:Oberwangen_BE_Herzwilstrasse_242.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Wangentalstrasse 227 3173 Oberwangen (Bern) | Speicher (um 1770) ([Q126363078](https://www.wikidata.org/wiki/Q126363078)) | holz_dunkel, Wand #5a4630 | [Foto](https://commons.wikimedia.org/wiki/File:Oberwangen_BE_Wangentalstrasse_227.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Wangentalstrasse 250 3173 Oberwangen (Bern) | Speicher (2. Hälfte 16. Jh.) ([Q126363079](https://www.wikidata.org/wiki/Q126363079)) | holz_dunkel, Wand #634e3e | [Foto](https://commons.wikimedia.org/wiki/File:Oberwangen_BE_Wangentalstrasse_250.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Bolligenstrasse 113 (Bern) | Schulhaus (1864) ([Q112043156](https://www.wikidata.org/wiki/Q112043156)) | riegel, Wand #edeeea, Läden #c23a2e | [Foto](https://commons.wikimedia.org/wiki/File:Schulhaus_Bolligenstr_113.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Bächer 157 (Bern) | Bauernhaus (1788) ([Q115144168](https://www.wikidata.org/wiki/Q115144168)) | holz_dunkel, Wand #66503f | [Foto](https://commons.wikimedia.org/wiki/File:Bauernhaus_B%C3%A4cher_157.jpg) · Uschoen · CC BY-SA 4.0 · 2021 |
| Bächer 159 (Bern) | Stöckli (1831) ([Q115145453](https://www.wikidata.org/wiki/Q115145453)) | riegel, Wand #eef0ec, Läden #4a7868, Sockel #d6caa6 | [Foto](https://commons.wikimedia.org/wiki/File:St%C3%B6ckli_B%C3%A4cher_159.jpg) · Uschoen · CC BY-SA 4.0 · 2021 |
| Schlupfstrasse 2 (Bern) | Bauernhaus (1888) ([Q115148408](https://www.wikidata.org/wiki/Q115148408)) | putz, Wand #ece8da, Läden #6a9a6a | [Foto](https://commons.wikimedia.org/wiki/File:Bauernhaus_Schlupfstrasse_2.jpg) · Uschoen · CC BY-SA 4.0 · 2021 |
| Hubelgasse 42 (Bern) | Ehemaliges Bauernhaus (1794) ([Q115148530](https://www.wikidata.org/wiki/Q115148530)) | putz, Wand #eeeeea, Läden #3e6e4c | [Foto](https://commons.wikimedia.org/wiki/File:Ehem_Bauernhaus_Hubelgasse_42.jpg) · Uschoen · CC BY-SA 4.0 · 2021 |
| Bantigen 373 (Bern) | Ofenhaus-Speicher (Mitte 18. Jahrhundert) ([Q115159128](https://www.wikidata.org/wiki/Q115159128)) | holz_dunkel, Wand #6e5038, Sockel #cfc1a0 | [Foto](https://commons.wikimedia.org/wiki/File:Speicher_Bantigen_373.jpg) · Uschoen · CC BY-SA 4.0 · 2021 |
| Bantigen 375 (Bern) | Stöckli (1840) ([Q115159599](https://www.wikidata.org/wiki/Q115159599)) | riegel, Wand #eef0ec, Läden #8fbb84 | [Foto](https://commons.wikimedia.org/wiki/File:St%C3%B6ckli_Bantigen_375.jpg) · Uschoen · CC BY-SA 4.0 · 2021 |
| Bantigen 339 (Bern) | Ehemaliges Ofenhaus (1791) ([Q115161843](https://www.wikidata.org/wiki/Q115161843)) | putz, Wand #cbc29f | [Foto](https://commons.wikimedia.org/wiki/File:Ofenhaus_Bantigen_339.jpg) · Uschoen · CC BY-SA 4.0 · 2021 |
| Bantigen 369 (Bern) | Ofenhaus (2. Hälfte 18. Jahrhundert) ([Q115162120](https://www.wikidata.org/wiki/Q115162120)) | stein, Wand #bdb59f | [Foto](https://commons.wikimedia.org/wiki/File:Ofenhaus_Bantigen_369.jpg) · Uschoen · CC BY-SA 4.0 · 2021 |
| Stampachgasse 55 (Bern) | Bauernhaus (1. Hälfte 18. Jahrhundert) ([Q115168898](https://www.wikidata.org/wiki/Q115168898)) | holz_dunkel, Wand #6a5240 | [Foto](https://commons.wikimedia.org/wiki/File:Bauernhaus_Stampachgasse_55_Habstetten.jpg) · Uschoen · CC BY-SA 4.0 · 2021 |
| Gässlisacher 163 (Bern) | Ehemaliges Bauernhaus (1778) ([Q115175884](https://www.wikidata.org/wiki/Q115175884)) | holz_dunkel, Wand #8a6244 | [Foto](https://commons.wikimedia.org/wiki/File:Ehem_Bauernhaus_G%C3%A4ssliacher_163.jpg) · Uschoen · CC BY-SA 4.0 · 2021 |
| Gässlisacher 162 (Bern) | Ofenhausstöckli (1782) ([Q115176013](https://www.wikidata.org/wiki/Q115176013)) | putz, Wand #f0f0ee, Läden #3e7a5a | [Foto](https://commons.wikimedia.org/wiki/File:Ofenhausst%C3%B6ckli_G%C3%A4ssliacher_162.jpg) · Uschoen · CC BY-SA 4.0 · 2021 |
| Kreuzstrasse 18 (Bern) | Stöckli (1834) ([Q118366433](https://www.wikidata.org/wiki/Q118366433)) | riegel_dunkel, Wand #ecebe6, Läden #2f7a4c | [Foto](https://commons.wikimedia.org/wiki/File:St%C3%B6ckli_Kreuzstrasse_18_Zollikofen.jpg) · Uschoen · CC BY-SA 4.0 · 2023 |
| Rüttistrasse 12 (Bern) | Kleinbauernhaus (1778) ([Q118370478](https://www.wikidata.org/wiki/Q118370478)) | holz_dunkel, Wand #6a4c3e | [Foto](https://commons.wikimedia.org/wiki/File:Kleinbauernhaus_R%C3%BCttistrasse_12_Zollikofen.jpg) · Uschoen · CC BY-SA 4.0 · 2023 |
| Ittigenstrasse 4a (Bern) | Doppelspeicher (1614) ([Q118593782](https://www.wikidata.org/wiki/Q118593782)) | holz_dunkel, Wand #6a4e42 | [Foto](https://commons.wikimedia.org/wiki/File:Doppelspeicher,_Ittigenstrasse_4a,_Ittigen.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Asylstrasse 51 (Bern) | Wohnstock mit Scheune (1784) ([Q118680965](https://www.wikidata.org/wiki/Q118680965)) | putz, Wand #f2f2ef, Läden #2e7a4a | [Foto](https://commons.wikimedia.org/wiki/File:Wohnstock_Asylstr_51,_Ittigen.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Utzlenbergstrasse 141 (Bern) | Bauernhaus (1841) ([Q130683454](https://www.wikidata.org/wiki/Q130683454)) | holz_hell, Wand #a8988a, Läden #3e7a5a | [Foto](https://commons.wikimedia.org/wiki/File:Bauernhaus_Utzlenbergstrasse_141_Stettlen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Utzlenbergstrasse 138 (Bern) | Stöckli (1829) ([Q130683457](https://www.wikidata.org/wiki/Q130683457)) | riegel, Wand #eeeeea, Läden #2e7a50 | [Foto](https://commons.wikimedia.org/wiki/File:St%C3%B6ckli_Utzlenbergstrasse_138_Stettlen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Badweg 22a (Bern) | Schlösschen Heimehus mit Speicher ([Q15127921](https://www.wikidata.org/wiki/Q15127921)) | putz, Wand #efeee8 | [Foto](https://commons.wikimedia.org/wiki/File:Heimehus_1.jpg) · Ginkgo2g · CC BY-SA 3.0 · 2010 |
| Möriswilstrasse 48 (Bern) | Speicher (17. Jh.) ([Q29676485](https://www.wikidata.org/wiki/Q29676485)) | holz_dunkel, Wand #6a5444, Sockel #cfcbc0 | [Foto](https://commons.wikimedia.org/wiki/File:M%C3%B6riswil,_Speicher_Nr.48_2.jpg) · Ginkgo2g · CC BY-SA 3.0 · 2013 |
| Bernstrasse 199 (Bern) | Ehemaliges Bauernhaus ([Q105668579](https://www.wikidata.org/wiki/Q105668579)) | riegel, Wand #ece6d6, Läden #4a8a48 | [Foto](https://commons.wikimedia.org/wiki/File:2020-Ostermundigen-Bauernhaus-Bernstrasse-199.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2020 |
| Schwandiweg 15a (Bern) | Speicher, Schwandiweg, Ostermundigen ([Q105682235](https://www.wikidata.org/wiki/Q105682235)) | holz_dunkel, Wand #84604a | [Foto](https://commons.wikimedia.org/wiki/File:2020-Ostermundigen-Speicher-Schwandiweg.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2020 |
| Bernstrasse 197 (Bern) | Stöckli (1740) ([Q105683382](https://www.wikidata.org/wiki/Q105683382)) | riegel, Wand #ece8da, Läden #4a8a4a | [Foto](https://commons.wikimedia.org/wiki/File:2020-Ostermundigen-Stoeckli-Bernstrasse-197.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2020 |
| Herrenschwandenstrasse 7 (Bern) | Wohnstock (1. Viertel 18. Jh.) ([Q111360702](https://www.wikidata.org/wiki/Q111360702)) | riegel, Wand #d8b47c, Läden #9e9c92 | [Foto](https://commons.wikimedia.org/wiki/File:Herrenschwanden_018.jpg) · Ginkgo2g · CC BY-SA 3.0 · 2010 |
| Herrenschwandenstrasse 5b (Bern) | Speicher (1698) ([Q111361198](https://www.wikidata.org/wiki/Q111361198)) | holz_dunkel, Wand #5a4434 | [Foto](https://commons.wikimedia.org/wiki/File:Herrenschwanden_014.jpg) · Ginkgo2g · CC BY-SA 3.0 · 2010 |
| Herrenschwandenstrasse 2 (Bern) | Stöckli (1896) ([Q111363581](https://www.wikidata.org/wiki/Q111363581)) | riegel, Wand #f0f0ec, Läden #2e5a40 | [Foto](https://commons.wikimedia.org/wiki/File:Herrenschwanden_023.JPG) · Ginkgo2g · CC BY-SA 3.0 · 2010 |
| Herrenschwandenstrasse 8 (Bern) | Bauernhaus (1748) ([Q111366783](https://www.wikidata.org/wiki/Q111366783)) | holz_dunkel, Wand #6e4c38 | [Foto](https://commons.wikimedia.org/wiki/File:Herrenschwanden_011.JPG) · Ginkgo2g · CC BY-SA 3.0 · 2010 |
| Flugbrunnenstrasse 24 (Bern) | Wohnstock "Lindenburg" (1720) ([Q112045791](https://www.wikidata.org/wiki/Q112045791)) | putz, Wand #f0efea, Läden #7a4c32 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Flugbrunnenstrasse_24.jpg) · Uschoen · CC BY-SA 4.0 · 2021 |
| Flugbrunnenstrasse 26 (Bern) | Stöckli (1786) ([Q115140056](https://www.wikidata.org/wiki/Q115140056)) | schindel, Wand #7c4c3c, Läden #3b2e28, Sockel #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:St%C3%B6ckli_Flugbrunnenstrasse_26.jpg) · Uschoen · CC BY-SA 4.0 · 2021 |
| Flugbrunnen 397 (Bern) | Stöckli (1856) ([Q115156899](https://www.wikidata.org/wiki/Q115156899)) | putz, Wand #f0eee6, Läden #2e8670 | [Foto](https://commons.wikimedia.org/wiki/File:St%C3%B6ckl_Flugbrunen_397.jpg) · Uschoen · CC BY-SA 4.0 · 2021 |
| Flugbrunnen 418 (Bern) | Speicher (1774) ([Q115157356](https://www.wikidata.org/wiki/Q115157356)) | holz_dunkel, Wand #6a5040 | [Foto](https://commons.wikimedia.org/wiki/File:Speicher_Flugbrunnen_418.jpg) · Uschoen · CC BY-SA 4.0 · 2021 |
| Flugbrunnen 409 (Bern) | Bauernhaus (1775) ([Q115157689](https://www.wikidata.org/wiki/Q115157689)) | holz_dunkel, Wand #8a4e34 | [Foto](https://commons.wikimedia.org/wiki/File:Bauernhaus_Flugbrunnen_409.jpg) · Uschoen · CC BY-SA 4.0 · 2021 |
| Flugbrunnen 410 (Bern) | Stöckli (1853) ([Q115158349](https://www.wikidata.org/wiki/Q115158349)) | putz, Wand #f0efea | [Foto](https://commons.wikimedia.org/wiki/File:St%C3%B6ckli_Flugbrunnen_410.jpg) · Uschoen · CC BY-SA 4.0 · 2021 |
| Quellenstrasse 11 (Bern) | Einfamilienhaus (1968) ([Q115175585](https://www.wikidata.org/wiki/Q115175585)) | modern, Wand #bdb8ae | [Foto](https://commons.wikimedia.org/wiki/File:Einfamilienhaus_Quellenstrasse_11_Bolligen.jpg) · Uschoen · CC BY-SA 4.0 · 2022 |
| Rörswilstrasse 46 (Bern) | Pförtnerhaus (um 1660) ([Q130495125](https://www.wikidata.org/wiki/Q130495125)) | riegel_dunkel, Wand #efede6, Läden #b42a2a | [Foto](https://commons.wikimedia.org/wiki/File:Ostermundigen_R%C3%B6rswil_DSC01059.JPG) · Beat Estermann · CC BY-SA 3.0 · 2013 |
| Rörswilstrasse 44 (Bern) | Gutsscheune (1716) ([Q130503468](https://www.wikidata.org/wiki/Q130503468)) | stein, Wand #bab3a1 | [Foto](https://commons.wikimedia.org/wiki/File:Ostermundigen_R%C3%B6rswil_DSC01064_(cropped2).JPG) · Beat Estermann · CC BY-SA 3.0 · 2013 |
| Schwandiweg 14 (Bern) | Stöckli (1843) ([Q136471873](https://www.wikidata.org/wiki/Q136471873)) | riegel_dunkel, Wand #ebe9e2, Läden #2f5a42 | [Foto](https://commons.wikimedia.org/wiki/File:St%C3%B6ckli_Schwandiweg_14_Ostermundigen.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Aeschenbrunnmattstrasse 6 3047 Bremgarten (Bern) | Ehemaliges Schulhaus und Gemeindeschreiberei (1833) ([Q140466913](https://www.wikidata.org/wiki/Q140466913)) | riegel, Wand #eeeeea | [Foto](https://commons.wikimedia.org/wiki/File:2026-Bremgarten-BE-ehem-Schulhaus.jpg) · Roland Zumbuehl · CC BY 4.0 · 2026 |
| Kirchweg 2 3047 Bremgarten (Bern) | Pfarrhaus (1857) ([Q140517670](https://www.wikidata.org/wiki/Q140517670)) | putz, Wand #cbbfa2, Läden #1f6a40, Sockel #9e9476 | [Foto](https://commons.wikimedia.org/wiki/File:2026-Bremgarten-BE-Ref-Pfarrhaus.jpg) · Roland Zumbuehl · CC BY 4.0 · 2026 |
| Chutzenstrasse 27 3047 Bremgarten (Bern) | Bauernhaus (um 1744) ([Q140524012](https://www.wikidata.org/wiki/Q140524012)) | holz_dunkel, Wand #76563c | [Foto](https://commons.wikimedia.org/wiki/File:2026-Bremgarten-BE-Bauernhaus-Chutzenstrasse.jpg) · Roland Zumbuehl · CC BY 4.0 · 2026 |
| Bolligenstrasse 115 (Bern) | Alte Klinik (1911/13) ([Q138961749](https://www.wikidata.org/wiki/Q138961749)) | putz, Wand #d9c380 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Waldau_Alte_Klinik_DSC00362.JPG) · Beat Estermann · CC BY-SA 3.0 · 2013 |
| Melchenbühlweg 23 (Bern) | Ehemaliger Gasthof (1640) ([Q139044280](https://www.wikidata.org/wiki/Q139044280)) | riegel, Wand #eeebe2, Sockel #d4c6a0 | [Foto](https://commons.wikimedia.org/wiki/File:Ehemaliger_Gasthof_(1640)_Melchenb%C3%BChlweg_23,_Bern_20210517_833.jpg) · AnBuKu · CC BY-SA 4.0 · 2021 |
| Melchenbühlweg 9 (Bern) | Einfamilienhaus (1966/68) ([Q139074666](https://www.wikidata.org/wiki/Q139074666)) | modern, Wand #5e5850 | [Foto](https://commons.wikimedia.org/wiki/File:Einfamilienhaus_(1966%E2%80%931968)_Melchenb%C3%BChlweg_9,_Bern_20220417_3567.jpg) · AnBuKu · CC BY-SA 4.0 · 2022 |

## Livegang 36 (15.12.2026)

- Beide Live-Branches stehen auf 2281cf1: 213 Fassaden aus Wikidata-Objekten in Basel.
- Geändert sind nur Stildaten (`stil/kantone/bs.json`, `media/stil.json`). Kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` mit 3649 Wahrzeichen.
- Live-Test beim Heizwerk Bahnhof in Basel:
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler;
  - Objektdateien mit Status 200;
  - 21 von 22 Luftbildern über den Hintergrundweg.
- Die Ortsanzeige nennt «Solothurnerstrasse 18»; das Heizwerk erscheint live als roter Backsteinbau hinter den Kaminen.

## Fassaden aus Wikidata-Objekten, zwölfte Runde: Basel (15.12.2026)

Gleiches Verfahren wie in den Runden davor. In Basel sind die Altstadthäuser um Marktplatz, Freie Strasse, Gerbergasse, Münsterplatz, Nadelberg und St. Alban-Vorstadt sowie viele Wohnhäuser, Villen und Siedlungen der Aussenquartiere einzeln mit Bild erfasst.

- **Suche:** 870 Wikidata-Objekte, davon 576 mit freiem Bild und amtlich bestätigter Adresse.
- **Zuordnung:** 434 Spielhäuser. Nach der Prüfung auf höchstens zwei GWR-Gebäude je Spielhaus und auf Kirchennähe bleiben 385.
- **Namensfilter:** 43 weggelassen, weil ihr Name auf Brunnen, Stolperstein, Archiv, Sammlung, Garten, Park oder Friedhof lautet. Darunter sind auch einige echte Häuser (z. B. Haus zum Grabeneck, Haus zum Rosgarten, Villa Hirzbrunnen); sie bleiben ohne Eintrag.
- **Fotos angesehen:** 342, auf 57 Bögen. Abgelesen haben zwei Hilfsagenten nach denselben Regeln. Ihre Werte sind von Auge geschätzt und mit Pixelproben gegengeprüft; bei Schatten oder bedecktem Himmel ist es die geschätzte wahre Farbe. Ich habe Stichproben selbst gegen die Bögen geprüft. Weggelassen sind 88:
  - 6 Fotos, die Wikimedia Commons nicht auslieferte;
  - Fassaden im Schatten oder Gegenlicht, Dämmerungs- und Nachtaufnahmen;
  - Häuserzeilen, bei denen nicht klar ist, welches Haus gemeint ist;
  - Kirchen, Kapellen, Statuen, eine Sonnenuhr, ein Briefkasten, ein Relief, Innenräume, Eingangsdetails, Hofansichten und Teilansichten von Grossbauten;
  - Häuser, die grösstenteils hinter Bäumen stehen;
  - 8 Zuordnungen, die beim Ablesen unsicher blieben: Zum Kardinal (Freie Strasse 36 und Pfluggässlein 4), Häuser zum Fälkli und zum Venedig, Alter Salmen, Atlantis, Marktplatz 18 mit Glockengasse 5 und Feldbergstrasse 84.
- **Nicht eingetragen oder zurückgenommen:**
  - 30 Zeilen liegen auf demselben Spielhaus wie eine andere Zeile dieser Runde, meist Eckhäuser mit zwei oder drei Adressen. Übernommen ist nur die erste.
  - 4 Häuser haben schon einen Eintrag aus einer früheren Runde (Schützenmattstrasse 35, Nadelberg 3, Wiesenplatz 7 u. a.).
  - 7 Einträge bildeten mit einem anderen Eintrag praktisch dasselbe Rechteck (über 80 % Überlappung) und sind zurückgenommen: Gerbergasse 3, Leonhardskirchplatz 2, Untere Rebgasse 29, St. Alban-Vorstadt 30, Marktplatz 21, Sattelgasse 1 und Leuengasse 28.
- **Farben:** genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 213 neue Einträge in der Basler Kantonsdatei.
  - Landesweit sind es jetzt 3649 Wahrzeichen auf Spielgebäuden.
  - Gegenüber dem vorherigen Stand: 213 neu, 0 geändert, 0 entfallen.
  - Kein neuer Eintrag überlappt einen anderen mehr als zu 80 %. Bei schmalen Altstadthäusern überlappen sich benachbarte Rechtecke bis zu 75 %.
  - Unverändert 720 automatisch erkannte Kirchen.
  - Die Kantonsdatei ist nur ergänzt.
- **Sichtprüfung** (lokal, vorher und nachher, Vogelsang und Heizwerk beim Bahnhof SBB): 0 Seitenfehler.
  - Das Heizwerk Bahnhof erscheint jetzt als roter Backsteinbau.
  - In der Siedlung Im Vogelsang nennt die Ortsanzeige den neuen Eintrag Eugen Wullschleger-Strasse 1; die Häuser stehen in dieser Ansicht hinter Bäumen.

| Adresse | Wikidata-Objekt | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Gerbergasse 11 (Basel) | Safranzunft ([Q229857](https://www.wikidata.org/wiki/Q229857)) | sandstein, Wand #b3a796 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-08_Mattes_1_(128).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Münsterplatz 16 (Basel) | Reischacherhof ([Q1422695](https://www.wikidata.org/wiki/Q1422695)) | altstadt, Wand #ececea, Läden #1e4038 | [Foto](https://commons.wikimedia.org/wiki/File:M%C3%BCnsterplatz_16_(%22Reischacherhof%22)_in_Basel_(2023).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2023 |
| Münsterplatz 4 (Basel) | Paul Sacher Stiftung ([Q2058581](https://www.wikidata.org/wiki/Q2058581)) | putz_glatt, Wand #e8dad3 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_Paul_Sacher_Stiftung.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Münsterplatz 17 (Basel) | Andlauerhof ([Q20614211](https://www.wikidata.org/wiki/Q20614211)) | altstadt, Wand #e8e8e8, Läden #5e6a58 | [Foto](https://commons.wikimedia.org/wiki/File:M%C3%BCnsterplatz_17_in_Basel_(2023).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2023 |
| Freie Strasse 69 (Basel) | Haus zum Kempfen ([Q20615391](https://www.wikidata.org/wiki/Q20615391)) | sandstein, Wand #b5aea6 | [Foto](https://commons.wikimedia.org/wiki/File:1706_Haus_zum_Kempfen.JPG) · Domi-schnitz64 · CC BY-SA 3.0 · 2013 |
| Freie Strasse 27 (Basel) | Haus zum Steblin ([Q20615531](https://www.wikidata.org/wiki/Q20615531)) | altstadt_laeden, Wand #efe6da, Läden #a09c96, Sockel #8a8a84 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Steblin.JPG) · Chrisderheld · CC BY-SA 3.0 · 2013 |
| Schlüsselberg 3 (Basel) | Haus zum Venedig ([Q23542444](https://www.wikidata.org/wiki/Q23542444)) | altstadt, Wand #d8d8d4, Läden #a66a5e | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Venedig_Schl%C3%BCsselberg_3.jpg) · A. Marugg · CC BY-SA 4.0 · 2019 |
| Pfluggässlein 3 (Basel) | Domus-Haus ([Q25625541](https://www.wikidata.org/wiki/Q25625541)) | modern, Wand #b4bec2 | [Foto](https://commons.wikimedia.org/wiki/File:Domus-Haus_Basel_1959_Rasser_und_Vadi.jpg) · Port(u*o)s · CC BY-SA 3.0 · 2014 |
| Augustinergasse 19 (Basel) | Augustinerhof ([Q29682414](https://www.wikidata.org/wiki/Q29682414)) | altstadt, Wand #e8e6e2, Läden #7c8ca0, Sockel #7d8796 | [Foto](https://commons.wikimedia.org/wiki/File:Augustinergasse_19_(Augustinger-Hof)_in_Basel_(2023).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2023 |
| Münsterplatz 13 (Basel) | Reformiertes Sigristenhaus am Münster ([Q29685081](https://www.wikidata.org/wiki/Q29685081)) | riegel_dunkel, Wand #e0e0dc, Läden #9a4440 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_M%C3%BCnsterplatz_13.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Münsterplatz 19 (Basel) | Schürhof ([Q29685445](https://www.wikidata.org/wiki/Q29685445)) | altstadt, Wand #ebebeb, Läden #3f6158 | [Foto](https://commons.wikimedia.org/wiki/File:M%C3%BCnsterplatz_19_(Museum_der_Kulturen)_in_Basel_(2023).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2023 |
| Freie Strasse 40 (Basel) | Haus zum Rosenfeld ([Q122802176](https://www.wikidata.org/wiki/Q122802176)) | sandstein, Wand #cfad7e | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-09-28_Mattes_(152).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Marktplatz 16 (Basel) | Geschäftshaus »Zur Laute« ([Q122802854](https://www.wikidata.org/wiki/Q122802854)) | gruenderzeit, Wand #d6d4d0 | [Foto](https://commons.wikimedia.org/wiki/File:Freie_Stra%C3%9Fe_2,_Marktplatz_16_Basel_20230531_0084.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| Falknerstrasse 1 (Basel) | Geschäftshaus zum schwarzen Rüden ([Q138327435](https://www.wikidata.org/wiki/Q138327435)) | sandstein, Wand #dcc4a4, Sockel #a06a5c | [Foto](https://commons.wikimedia.org/wiki/File:Falknerstrasse_1_R%C3%BCdengasse_3.jpg) · Oporinus · CC BY-SA 4.0 · 2023 |
| Leonhardsberg 14 (Basel) | Haus Zum Obern Wind ([Q138328544](https://www.wikidata.org/wiki/Q138328544)) | altstadt, Wand #ddd6cc, Läden #2a352e | [Foto](https://commons.wikimedia.org/wiki/File:Leonhardsberg14_20260217_115833.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Falknerstrasse 3 (Basel) | Geschäftshaus Falknerstrasse 3/Freie Strasse 26 ([Q138448127](https://www.wikidata.org/wiki/Q138448127)) | kalkstein, Wand #ddd3c5 | [Foto](https://commons.wikimedia.org/wiki/File:Falkenstra%C3%9Fe_3_Basel_20230531_0073.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| Gerbergasse 45 (Basel) | Zum Rheingold ([Q138653154](https://www.wikidata.org/wiki/Q138653154)) | gruenderzeit, Wand #e6e2dc, Sockel #c2a882 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-09-28_Mattes_(52).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Schlüsselberg 17 (Basel) | Burghof ([Q138770785](https://www.wikidata.org/wiki/Q138770785)) | altstadt, Wand #e8e8e8, Läden #6a6c4c | [Foto](https://commons.wikimedia.org/wiki/File:Schl%C3%BCsselberg_17_Basel_20230531_0129.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| Freie Strasse 29 (Basel) | Geschäftshaus Freie Strasse 29/Schlüsselberg 6 ([Q138785642](https://www.wikidata.org/wiki/Q138785642)) | buero, Wand #c0b8aa | [Foto](https://commons.wikimedia.org/wiki/File:FreieStr29_20260325_112004.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Freie Strasse 34 (Basel) | Zunfthaus zu Hausgenossen ([Q138844123](https://www.wikidata.org/wiki/Q138844123)) | bemalt, Wand #ada39e, Sockel #8c5a4c | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-09-28_Mattes_(156).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Pfluggässlein 6 (Basel) | Haus zum Sonnenberg ([Q140263859](https://www.wikidata.org/wiki/Q140263859)) | altstadt_laeden, Wand #ddd8d0, Läden #5a8a8a | [Foto](https://commons.wikimedia.org/wiki/File:Pflugg%C3%A4sslein6_20260617_103737.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Freie Strasse 81 (Basel) | Geschäftshaus Freie 81/Münsterberg 1 ([Q141712442](https://www.wikidata.org/wiki/Q141712442)) | sandstein, Wand #b4a996 | [Foto](https://commons.wikimedia.org/wiki/File:Immeuble_81_Freie_Strasse_-_B%C3%A2le_(CH-BS)_-_2026-10-01_-_2.jpg) · Chabe01 · CC BY-SA 4.0 · 2026 |
| Freie Strasse 62 (Basel) | Geschäfts- und Wohnhaus Freie Strasse 62 ([Q141724393](https://www.wikidata.org/wiki/Q141724393)) | gruenderzeit, Wand #c8bfae, Sockel #5a5652 | [Foto](https://commons.wikimedia.org/wiki/File:FreieStr62_20261021_112626.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Falknerstrasse 2 (Basel) | Zur Rose ([Q141735050](https://www.wikidata.org/wiki/Q141735050)) | sandstein, Wand #c2bcae | [Foto](https://commons.wikimedia.org/wiki/File:Immeuble_25_Gerbergasse_-_B%C3%A2le_(CH-BS)_-_2026-10-01_-_1.jpg) · Chabe01 · CC BY-SA 4.0 · 2026 |
| Grünpfahlgasse 8 (Basel) | Wohn- und Geschäftshaus ([Q141740485](https://www.wikidata.org/wiki/Q141740485)) | putz_glatt, Wand #d8d4cc | [Foto](https://commons.wikimedia.org/wiki/File:EckhausGruenpfahlgasse_20261015_100911.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Gerbergasse 20 (Basel) | Geschäftshaus ([Q141747844](https://www.wikidata.org/wiki/Q141747844)) | buero, Wand #bdb8b0 | [Foto](https://commons.wikimedia.org/wiki/File:Gerbergasse20_20261016_110445.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Grünpfahlgasse 4 (Basel) | Wohn- und Geschäftshaus ([Q141748245](https://www.wikidata.org/wiki/Q141748245)) | putz, Wand #687c64 | [Foto](https://commons.wikimedia.org/wiki/File:Gruenpfahlgasse4_20261016_110626.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Gerbergasse 14 (Basel) | Geschäftshaus ([Q141752155](https://www.wikidata.org/wiki/Q141752155)) | buero, Wand #bcbab8 | [Foto](https://commons.wikimedia.org/wiki/File:Gerbergasse_14_20261016_110340.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Gerbergasse 26 (Basel) | Eck-Geschäftshaus ([Q141752248](https://www.wikidata.org/wiki/Q141752248)) | buero, Wand #bdb5aa | [Foto](https://commons.wikimedia.org/wiki/File:Gerbergasse26_20261016_110527.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Gerbergasse 81 (Basel) | Haus zur Schär ([Q141806375](https://www.wikidata.org/wiki/Q141806375)) | altstadt_laeden, Wand #d4c4b2, Läden #6f7a3e | [Foto](https://commons.wikimedia.org/wiki/File:Gerbergasse_81_Basel_20230531_0061.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| St. Alban-Tal 37 (Basel) | Schweizerisches Museum für Papier, Schrift und Druck ([Q594378](https://www.wikidata.org/wiki/Q594378)) | riegel_dunkel, Wand #e8ecea, Läden #23392f | [Foto](https://commons.wikimedia.org/wiki/File:Basel_Paper_mill_2.JPG) · JiriMatejicek · CC BY-SA 3.0 · 2013 |
| Rittergasse 19 (Basel) | Hohenfirstenhof ([Q17038068](https://www.wikidata.org/wiki/Q17038068)) | altstadt, Wand #e0d0b4, Läden #9a3330 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-08_Mattes_1_(189).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Speiserstrasse 98 (Basel) | Wohnhaus Zum Neuen Singer ([Q19362842](https://www.wikidata.org/wiki/Q19362842)) | wohnblock, Wand #e2c3be | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_-Zum_Neuen_Singer_-_Speiserstr_98_Basel.jpg) · Stephane Olivier Vuille · CC BY-SA 3.0 · 2011 |
| Rittergasse 12 (Basel) | Eptingerhof ([Q20614841](https://www.wikidata.org/wiki/Q20614841)) | altstadt, Wand #ecebe8, Läden #2b3e36 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_Rittergasse_12.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Utengasse 11 (Basel) | Haus zum Silberberg ([Q20615507](https://www.wikidata.org/wiki/Q20615507)) | altstadt, Wand #dcdcdc, Läden #8f959b, Sockel #6a3c38 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Silberberg.jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2017 |
| St. Alban-Berg 6 (Basel) | Pfefferhof ([Q20616319](https://www.wikidata.org/wiki/Q20616319)) | altstadt, Wand #cfb0b6, Läden #26302c | [Foto](https://commons.wikimedia.org/wiki/File:Pfefferhof_Basel.jpg) · Wm1bl · CC BY-SA 3.0 · 2013 |
| St. Alban-Tal 44 (Basel) | Schindelhof ([Q20754721](https://www.wikidata.org/wiki/Q20754721)) | altstadt, Wand #ebe9ea, Läden #24403a | [Foto](https://commons.wikimedia.org/wiki/File:Schindelhof.JPG) · Chrisderheld · CC BY-SA 3.0 · 2013 |
| Rittergasse 10 (Basel) | Haus zum Delphin ([Q20976920](https://www.wikidata.org/wiki/Q20976920)) | altstadt, Wand #efebe8, Läden #1f7a68, Sockel #b5786a | [Foto](https://commons.wikimedia.org/wiki/File:Rittergasse_10_Basel_20230531_0088.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| St. Alban-Rheinweg 70 (Basel) | Goldener Sternen ([Q29683387](https://www.wikidata.org/wiki/Q29683387)) | altstadt, Wand #e2e2e0, Läden #2a2e33 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_Goldener_Sternen.jpg) · User:Mattes · CC BY 2.0 de · 2012 |
| Webergasse 27 (Basel) | Haus zum Jagberg ([Q29683686](https://www.wikidata.org/wiki/Q29683686)) | altstadt, Wand #f4f4f2, Läden #46595f, Sockel #b4847a | [Foto](https://commons.wikimedia.org/wiki/File:1705_Haus_zum_Jagberg.JPG) · Domi-schnitz64 · CC BY-SA 3.0 · 2013 |
| Rittergasse 23 (Basel) | Rotbergerhof ([Q29683901](https://www.wikidata.org/wiki/Q29683901)) | altstadt, Wand #e2e1dc, Läden #bcb8ae, Sockel #b0a594 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_Rittergasse_25.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Sevogelstrasse 21 (Basel) | Häuser Sevogelplatz ([Q29684129](https://www.wikidata.org/wiki/Q29684129)) | gruenderzeit, Wand #d8d0c0, Läden #5f6b48 | [Foto](https://commons.wikimedia.org/wiki/File:Sevogelstr.21_(H%C3%A4user_Sevogelstr).jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| Wettsteinallee 2 (Basel) | Häusergeviert R. Linder (1888–89) ([Q29684210](https://www.wikidata.org/wiki/Q29684210)) | gruenderzeit, Wand #e2e1dc | [Foto](https://commons.wikimedia.org/wiki/File:H%C3%A4usergeviert_R._Linder_(1888%E2%80%9389).jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| St. Alban-Tal 34 (Basel) | Heusler-Haus ([Q29684243](https://www.wikidata.org/wiki/Q29684243)) | altstadt, Wand #e8e8ea, Läden #4f5d63 | [Foto](https://commons.wikimedia.org/wiki/File:Heusler-Haus_(St.Alban-Tal_34).jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| Sevogelstrasse 61 (Basel) | Sevogelschulhaus (1883, Vischer und Fueter) ([Q29685487](https://www.wikidata.org/wiki/Q29685487)) | backstein, Wand #c09a7c, Sockel #8c5a50 | [Foto](https://commons.wikimedia.org/wiki/File:Sevogelschulhaus.jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| Sevogelstrasse 69 (Basel) | Wohnhaus mit Sgraffiti (1889, R. Friedrich; Sgraffiti, H. Sandreuter) ([Q29686250](https://www.wikidata.org/wiki/Q29686250)) | bemalt, Wand #e6e6e4 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_mit_Sgraffiti.jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| Rittergasse 11 (Basel) | Zum Ulrichsgärtlein ([Q29686318](https://www.wikidata.org/wiki/Q29686318)) | altstadt, Wand #f0ece8, Läden #3c6352 | [Foto](https://commons.wikimedia.org/wiki/File:Rittergasse_11_in_Basel_(Zivilstandsamt).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2023 |
| Kasernenstrasse 36 (Basel) | Sankt Bläsierhof ([Q138793528](https://www.wikidata.org/wiki/Q138793528)) | gruenderzeit, Wand #ddd6cc, Sockel #cdb894 | [Foto](https://commons.wikimedia.org/wiki/File:Blaesierhof_20260326_111535.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Untere Rebgasse 31 (Basel) | Wohngebäude Untere Rebgasse 31 ([Q138818863](https://www.wikidata.org/wiki/Q138818863)) | gruenderzeit, Wand #a4a6a2, Läden #8e3a36 | [Foto](https://commons.wikimedia.org/wiki/File:UntereRebgasse31_20260326_111647.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Oberer Rheinweg 93 (Basel) | Zur Rheinlust ([Q141649216](https://www.wikidata.org/wiki/Q141649216)) | altstadt, Wand #e8ecee, Läden #6a8296 | [Foto](https://commons.wikimedia.org/wiki/File:Kleinbasel,_Oberer_Rheinweg_93,_Ansicht_vom_Martinsturm_Basel_20230531_0036.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| Grenzacherstrasse 124 (Basel) | Hoffmann-La Roche ([Q212646](https://www.wikidata.org/wiki/Q212646)) | modern, Wand #e2e6e8 | [Foto](https://commons.wikimedia.org/wiki/File:Basel,_de_Roche_Turm_Bau_1%2B2_IMG_1617_2022-05-15_14.19.jpg) · Michielverbeek · CC BY-SA 4.0 · 2022 |
| Wettsteinallee 42 (Basel) | Einfamilienhaus Calini ([Q20614758](https://www.wikidata.org/wiki/Q20614758)) | gruenderzeit, Wand #aea597, Läden #4a4c54 | [Foto](https://commons.wikimedia.org/wiki/File:Einfamilienhaus_Calini.jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2017 |
| Wettsteinallee 40 (Basel) | Einfamilienhaus Erlacher, Widmer ([Q20614777](https://www.wikidata.org/wiki/Q20614777)) | putz, Wand #c4b8b0, Läden #2a2c30 | [Foto](https://commons.wikimedia.org/wiki/File:12761_EFH_Erlacher,_Widmer.JPG) · Domi-schnitz64 · CC BY-SA 3.0 · 2013 |
| Grenzacherstrasse 32 (Basel) | Häuserzeile (1895/96) ([Q29684227](https://www.wikidata.org/wiki/Q29684227)) | gruenderzeit, Wand #d8d0bf | [Foto](https://commons.wikimedia.org/wiki/File:Grenzacherstrasse_30%E2%80%9334.jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| Grenzacherstrasse 60 (Basel) | Restaurant Warteck (mit Innerem) ([Q29685166](https://www.wikidata.org/wiki/Q29685166)) | backstein, Wand #c8a77f, Sockel #8e5e55 | [Foto](https://commons.wikimedia.org/wiki/File:Restaurant_Warteck,_Basel.jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2017 |
| St. Alban-Tal 41 (Basel) | Rychenmühle ([Q29685280](https://www.wikidata.org/wiki/Q29685280)) | altstadt, Wand #e6e6e8, Läden #3a5450 | [Foto](https://commons.wikimedia.org/wiki/File:Rychenm%C3%BChle.jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| Florastrasse 45 (Basel) | Wohnhaus Florastrasse 45 ([Q138012041](https://www.wikidata.org/wiki/Q138012041)) | gruenderzeit, Wand #c8a878 | [Foto](https://commons.wikimedia.org/wiki/File:Flora45_20260205_104505.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| St. Johanns-Vorstadt 41 (Basel) | Wohn- und Geschäftshäuser mit ehem. Kino Forum ([Q138019486](https://www.wikidata.org/wiki/Q138019486)) | buero, Wand #d6d2c8 | [Foto](https://commons.wikimedia.org/wiki/File:Johannsvorstadt41_20260206_125050.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| St. Johanns-Vorstadt 29 (Basel) | Gesellschaftshaus zur Mägd ([Q138545901](https://www.wikidata.org/wiki/Q138545901)) | gruenderzeit, Wand #ddd5c4, Sockel #9a6a5a | [Foto](https://commons.wikimedia.org/wiki/File:Immeuble_Z%C3%BCr_Magd_-_B%C3%A2le_(CH-BS)_-_2026-10-01_-_1.jpg) · Chabe01 · CC BY-SA 4.0 · 2026 |
| Greifengasse 2 (Basel) | Café Spitz ([Q1025666](https://www.wikidata.org/wiki/Q1025666)) | hotel, Wand #ece8e0 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_Caf%C3%A9_Spitz_mit_Hotel_Merian.jpg) · Andreas Schwarzkopf · CC BY-SA 3.0 · 2011 |
| Hebelstrasse 2 (Basel) | Markgräflerhof ([Q22696957](https://www.wikidata.org/wiki/Q22696957)) | altstadt, Wand #ab9f78 | [Foto](https://commons.wikimedia.org/wiki/File:Markgr%C3%A4flerhof_Basel_aussen.jpg) · Keimzelle · CC BY-SA 4.0 · 2015 |
| Klingental 15 (Basel) | Beichtigerhaus ([Q23542494](https://www.wikidata.org/wiki/Q23542494)) | altstadt, Wand #f4f4f2, Läden #6a7a96, Sockel #a85c60 | [Foto](https://commons.wikimedia.org/wiki/File:Beichtigerhaus_(KGS_1646).JPG) · Domi-schnitz64 · CC BY-SA 3.0 · 2013 |
| Spitalstrasse 22 (Basel) | Faeschsches Haus ([Q29682932](https://www.wikidata.org/wiki/Q29682932)) | altstadt, Wand #f2f2f0, Läden #8a8c96 | [Foto](https://commons.wikimedia.org/wiki/File:Faeschsches_Haus_(KGS_1672).JPG) · Domi-schnitz64 · CC BY-SA 3.0 · 2013 |
| Totentanz 2 (Basel) | Hebelhaus ([Q29683336](https://www.wikidata.org/wiki/Q29683336)) | altstadt, Wand #e2ddd0, Läden #74807a | [Foto](https://commons.wikimedia.org/wiki/File:Basel_Hebelhaus.jpg) · User:Mattes · CC BY 2.0 de · 2012 |
| Petersgasse 26 (Basel) | Haus zum Steineck ([Q29683932](https://www.wikidata.org/wiki/Q29683932)) | altstadt, Wand #eeeff0, Läden #2d4840 | [Foto](https://commons.wikimedia.org/wiki/File:1721_Haus_zum_Steineck.JPG) · Domi-schnitz64 · CC BY-SA 3.0 · 2013 |
| Martinsgasse 18 (Basel) | Haus zur Eisenburg ([Q29683980](https://www.wikidata.org/wiki/Q29683980)) | altstadt, Wand #e6e6e4, Läden #4e6762 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_Martinsgasse_18.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Augustinergasse 17 (Basel) | Kleiner Markgräflerhof ([Q29684517](https://www.wikidata.org/wiki/Q29684517)) | altstadt, Wand #e8eaee, Läden #c8cacc | [Foto](https://commons.wikimedia.org/wiki/File:Augustinergasse_15,_17_Basel_20230531_0139.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| Petersgasse 34 (Basel) | Schönkindhof ([Q29685404](https://www.wikidata.org/wiki/Q29685404)) | altstadt, Wand #ececec, Läden #4a5c5c | [Foto](https://commons.wikimedia.org/wiki/File:Basel_Petersgasse_34.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Marktplatz 17 (Basel) | Geschäfts- und Wohnhaus Marktplatz 17/Glockengasse 7 ([Q137993209](https://www.wikidata.org/wiki/Q137993209)) | sandstein, Wand #c9b7a0 | [Foto](https://commons.wikimedia.org/wiki/File:Curjel_%26_Moser_Marktplatz_17_Basel.jpg) · Oporinus · CC BY-SA 4.0 · 2022 |
| Marktplatz 11 (Basel) | Geschäftsgebäude Marktplatz 11 ([Q138034064](https://www.wikidata.org/wiki/Q138034064)) | kalkstein, Wand #d4ccbf | [Foto](https://commons.wikimedia.org/wiki/File:Marktplatz_11_Basel_20230531_0082.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| Augustinergasse 21 (Basel) | Haus zur hohen Tanne ([Q138381225](https://www.wikidata.org/wiki/Q138381225)) | altstadt, Wand #e4e5e6, Läden #9a9ea0 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-08_Mattes_1_(167).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Fischmarkt 1 (Basel) | Haus zum vorderen Tanz ([Q138412245](https://www.wikidata.org/wiki/Q138412245)) | gruenderzeit, Wand #d2c09c, Sockel #b8bcbe | [Foto](https://commons.wikimedia.org/wiki/File:Fischmarkt1_20260222_174921.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Eisengasse 14 (Basel) | Kaufhaus Eisengasse 14 ([Q138416889](https://www.wikidata.org/wiki/Q138416889)) | sandstein, Wand #b8b6b4 | [Foto](https://commons.wikimedia.org/wiki/File:Eisengasse14_20260222_174727.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Hutgasse 2 (Basel) | Wohn- und Geschäftshaus Hutgasse 2 ([Q138455437](https://www.wikidata.org/wiki/Q138455437)) | sandstein, Wand #b9ad9c | [Foto](https://commons.wikimedia.org/wiki/File:Hutgasse2_20260306_120727.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Marktplatz 5 (Basel) | Haus zum Gold ([Q138502332](https://www.wikidata.org/wiki/Q138502332)) | buero, Wand #aaa69e | [Foto](https://commons.wikimedia.org/wiki/File:Marktplatz5_20260222_174550.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Eisengasse 12 (Basel) | Wohn- und Geschäftshaus Eisengasse 12/Tanzgässlein 2/Marktgasse 13 ([Q138610611](https://www.wikidata.org/wiki/Q138610611)) | kalkstein, Wand #e2dcc6 | [Foto](https://commons.wikimedia.org/wiki/File:Marktgasse_13_Basel_20230531_0056.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| Marktgasse 11 (Basel) | Gastwirtschaft Zum Stadtkeller ([Q138632631](https://www.wikidata.org/wiki/Q138632631)) | sandstein, Wand #c4b08e | [Foto](https://commons.wikimedia.org/wiki/File:Marktgasse11_20260309_112337.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Petersgraben 19 (Basel) | Geschäftshaus mit Magazin ([Q138656700](https://www.wikidata.org/wiki/Q138656700)) | putz, Wand #cdc4b4 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-09-16_Batch_(71).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Augustinergasse 8 (Basel) | Reinacherhof ([Q138671667](https://www.wikidata.org/wiki/Q138671667)) | altstadt, Wand #ecedee, Läden #a6abb0 | [Foto](https://commons.wikimedia.org/wiki/File:Augustinergasse_8_Basel_20230531_0124.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| Greifengasse 1 (Basel) | Wohn- und Geschäftshaus zum Waldeck ([Q138683407](https://www.wikidata.org/wiki/Q138683407)) | kalkstein, Wand #d6c8b2 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-08_Mattes_1_(83).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Blumenrain 21 (Basel) | Wohn- und Geschäftshaus Blumenrain 21 ([Q138709374](https://www.wikidata.org/wiki/Q138709374)) | wohnblock, Wand #ccc0a2 | [Foto](https://commons.wikimedia.org/wiki/File:Blumenrain21.png) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Schifflände 1 (Basel) | Restaurant Lällekönig ([Q138764521](https://www.wikidata.org/wiki/Q138764521)) | sandstein, Wand #b9a294 | [Foto](https://commons.wikimedia.org/wiki/File:Restaurant_L%C3%A4lle_K%C3%B6nig_-_Basel.jpg) · Américo Toledano · CC BY-SA 4.0 · 2018 |
| Rheinsprung 18 (Basel) | Blaues Haus (Nebengebäude) ([Q138844706](https://www.wikidata.org/wiki/Q138844706)) | altstadt, Wand #dcdad6, Läden #cdcdcd, Sockel #8c8884 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-08_Mattes_1_(140).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Freie Strasse 2 (Basel) | Genferhaus zum roten Turm ([Q139054811](https://www.wikidata.org/wiki/Q139054811)) | sandstein, Wand #c9bfae | [Foto](https://commons.wikimedia.org/wiki/File:ZumRotenTurm_20260409_171404.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Schützenmattstrasse 51 (Basel) | Wohnhäuser (1906, Curjel & Moser) ([Q29686279](https://www.wikidata.org/wiki/Q29686279)) | sandstein, Wand #b4aa98 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnh%C3%A4user_Sch%C3%BCtzenmattstrasse_Basel.jpg) · Wm1bl · CC BY-SA 3.0 · 2012 |
| Gotthelfplatz 1 (Basel) | Gotthelfschulhaus (1899–1902, Flück und Hünerwadel) ([Q29683406](https://www.wikidata.org/wiki/Q29683406)) | gruenderzeit, Wand #f2ede6, Sockel #c99a86 | [Foto](https://commons.wikimedia.org/wiki/File:Gotthelfschulhaus.JPG) · Ivo Andreotti · CC BY-SA 3.0 · 2013 |
| Wielandplatz 1 (Basel) | Polizeiposten ([Q29684834](https://www.wikidata.org/wiki/Q29684834)) | putz, Wand #efe4c4, Läden #b8b47c | [Foto](https://commons.wikimedia.org/wiki/File:Polizeiposten.JPG) · Ivo Andreotti · CC BY-SA 3.0 · 2013 |
| Birsigstrasse 54 (Basel) | Wohnungen Am Viadukt ([Q138006567](https://www.wikidata.org/wiki/Q138006567)) | gruenderzeit, Wand #ddd6ca, Sockel #b4a684 | [Foto](https://commons.wikimedia.org/wiki/File:Am_Viadukt_Basel_03.jpg) · Gryffindor · CC BY-SA 3.0 · 2012 |
| Byfangweg 13 (Basel) | Zum Neuen Venedig ([Q138757221](https://www.wikidata.org/wiki/Q138757221)) | putz, Wand #dcdacd, Sockel #8a8a72 | [Foto](https://commons.wikimedia.org/wiki/File:Kelterborn-1889-Byfangweg_13-IMG_6552-2.jpg) · Oporinus · CC BY-SA 4.0 · 2022 |
| Arnold Böcklin-Strasse 29 (Basel) | Villa ([Q142213083](https://www.wikidata.org/wiki/Q142213083)) | sandstein, Wand #c6c1b4 | [Foto](https://commons.wikimedia.org/wiki/File:L%27exception_%C3%A0_la_fran%C3%A7aise_-_Die_franz%C3%B6sische_Ausnahme.jpg) · Valentin F.R. · CC0 · 2017 |
| Reservoirstrasse 240 (Basel) | Wohnhaus mit Restaurant ([Q141756842](https://www.wikidata.org/wiki/Q141756842)) | putz, Wand #ebecd9 | [Foto](https://commons.wikimedia.org/wiki/File:Bruderholz_ehemaliges_Restaurant_(1).jpg) · EinDao · CC BY-SA 4.0 · 2022 |
| Fringelistrasse 16 (Basel) | Villa (1933, Von der Mühll & Oberrauch) ([Q29685952](https://www.wikidata.org/wiki/Q29685952)) | modern, Wand #e8ebea | [Foto](https://commons.wikimedia.org/wiki/File:1855_Villa.JPG) · Domi-schnitz64 · CC BY-SA 3.0 · 2013 |
| Holeerain 20 (Basel) | Ortsmuseum Binningen ([Q27479831](https://www.wikidata.org/wiki/Q27479831)) | putz, Wand #ddd5c8 | [Foto](https://commons.wikimedia.org/wiki/File:Ortsmuseum_Binningen,_Baselland.jpg) · Laloom · CC BY-SA 4.0 · 2018 |
| Therwilerstrasse 8 (Basel) | Cafe Streuli ([Q29677487](https://www.wikidata.org/wiki/Q29677487)) | gruenderzeit, Wand #ecebe8, Sockel #9a9a96 | [Foto](https://commons.wikimedia.org/wiki/File:Cafe_Streuli.jpg) · Laloom · CC BY-SA 4.0 · 2018 |
| Therwilerstrasse 14 (Basel) | Ehemaliges Schulhaus ([Q29677520](https://www.wikidata.org/wiki/Q29677520)) | altstadt, Wand #ecedeb, Läden #7a8c94 | [Foto](https://commons.wikimedia.org/wiki/File:Ehemaliges_Schulhaus.jpg) · Laloom · CC BY-SA 4.0 · 2018 |
| Petersplatz 10 (Basel) | Stachelschützenhaus ([Q13142922](https://www.wikidata.org/wiki/Q13142922)) | riegel, Wand #eceeed | [Foto](https://commons.wikimedia.org/wiki/File:Stachelsch%C3%BCtzenhaus.jpg) · Chrisderheld · CC BY-SA 3.0 · 2013 |
| Hebelstrasse 30 (Basel) | Holsteinerhof ([Q17038069](https://www.wikidata.org/wiki/Q17038069)) | altstadt, Wand #e6dcd8, Läden #3a3c42 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-10-05_Batch_2_(60).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Spalenvorstadt 13 (Basel) | Haus zur Krähe ([Q20615555](https://www.wikidata.org/wiki/Q20615555)) | bemalt, Wand #9a9274 | [Foto](https://commons.wikimedia.org/wiki/File:Maximilian_Neust%C3%BCck_(1756%E2%80%931834)._Wandgem%C3%A4lde_1816,_Haus_zur_Kr%C3%A4he_in_Basel_2.jpg) · EinDao · CC BY-SA 4.0 · 2023 |
| Hebelstrasse 17 (Basel) | Alumneum (Studentenwohnheim) ([Q29682380](https://www.wikidata.org/wiki/Q29682380)) | altstadt, Wand #e6e6e2, Läden #3a3d45 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-10-02_Mattes_(120).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Schönbeinstrasse 6 (Basel) | Botanisches Institut ([Q29682542](https://www.wikidata.org/wiki/Q29682542)) | gruenderzeit, Wand #eeece4 | [Foto](https://commons.wikimedia.org/wiki/File:Botanisches_Institut_(1896).jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2017 |
| Mittlere Strasse 83 (Basel) | Wohngebäude ([Q140644926](https://www.wikidata.org/wiki/Q140644926)) | putz, Wand #cfae9c, Läden #9a9e9c | [Foto](https://commons.wikimedia.org/wiki/File:MittlereStr83_20260721_105211.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Zu den drei Linden 80 (Basel) | Gymnasium Bäumlihof ([Q1558084](https://www.wikidata.org/wiki/Q1558084)) | modern, Wand #b8b5ae | [Foto](https://commons.wikimedia.org/wiki/File:Gymnasium_baeumlihof.JPG) · Andy Moser · CC BY 3.0 · 2011 |
| Spittelmattweg 31 (Basel) | Barocker Bauernhof ([Q29686473](https://www.wikidata.org/wiki/Q29686473)) | putz, Wand #ebeae6 | [Foto](https://commons.wikimedia.org/wiki/File:Spittelmatthof_Riehen.jpg) · Wm1bl · CC BY-SA 3.0 · 2012 |
| Spitalstrasse 33 (Basel) | Universitäts-Kinderspital beider Basel ([Q2496240](https://www.wikidata.org/wiki/Q2496240)) | modern, Wand #a9b35a | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-10-05_Batch_(57).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Voltastrasse 27 (Basel) | Voltahalle ([Q2532882](https://www.wikidata.org/wiki/Q2532882)) | industrie, Wand #cdc6b8 | [Foto](https://commons.wikimedia.org/wiki/File:Voltahalle.JPG) · Makile · CC BY-SA 3.0 · 2011 |
| Elsässerstrasse 2 (Basel) | Ehemalige öffentliche Bad- und Waschanstalt ([Q29682735](https://www.wikidata.org/wiki/Q29682735)) | gruenderzeit, Wand #eee4d2, Sockel #9b5f50 | [Foto](https://commons.wikimedia.org/wiki/File:Ehemalige_%C3%B6ffentliche_Bad-_und_Waschanstalt.jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2017 |
| St. Johanns-Vorstadt 106 (Basel) | Ehemalige Polizeiwache ([Q29682753](https://www.wikidata.org/wiki/Q29682753)) | putz, Wand #eceeee, Sockel #8e9cab | [Foto](https://commons.wikimedia.org/wiki/File:Ehemalige_Polizeiwache_am_St._Johanns-Tor_in_Basel_(2023).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2023 |
| Flughafenstrasse 4 (Basel) | Wohnhochhaus Entenweid I ([Q142069216](https://www.wikidata.org/wiki/Q142069216)) | wohnblock, Wand #dcd8d0 | [Foto](https://commons.wikimedia.org/wiki/File:Entenweid1_20261106_162023.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Kohlenberg 17 (Basel) | Gymnasium Leonhard ([Q1558166](https://www.wikidata.org/wiki/Q1558166)) | sandstein, Wand #cfb6a0 | [Foto](https://commons.wikimedia.org/wiki/File:Gymnasium_Leonhard_-_Kohlenberg_7_Basel.jpg) · Stephane Olivier Vuille · CC BY-SA 3.0 · 2011 |
| Gundeldingerstrasse 280 (Basel) | Schlösschen Gundeldingen ([Q19362831](https://www.wikidata.org/wiki/Q19362831)) | riegel_dunkel, Wand #e8e5dc, Läden #5f7b6c | [Foto](https://commons.wikimedia.org/wiki/File:008_BS_Schl%C3%B6sschen_gundeldingen.jpg) · Lienberger · CC BY-SA 3.0 · 2011 |
| Sempacherstrasse 60 (Basel) | Gundeldinger-Schulhaus ([Q29683439](https://www.wikidata.org/wiki/Q29683439)) | gruenderzeit, Wand #f0ede8, Sockel #a8695e | [Foto](https://commons.wikimedia.org/wiki/File:Gundeldinger_Schulhaus.jpg) · Wm1bl · CC BY-SA 3.0 · 2012 |
| Dornacherstrasse 192 (Basel) | Maschinenfabrik Burckhardt ([Q29684635](https://www.wikidata.org/wiki/Q29684635)) | industrie, Wand #d2bf9a | [Foto](https://commons.wikimedia.org/wiki/File:Maschinenfabrik_Burckhardt.jpg) · Wm1bl · CC BY-SA 3.0 · 2012 |
| St. Jakobs-Strasse 185 (Basel) | Villa (1858, Stehlin d.J.) ([Q29685874](https://www.wikidata.org/wiki/Q29685874)) | putz_glatt, Wand #ebe3cc | [Foto](https://commons.wikimedia.org/wiki/File:Villa_(1858,_Stehlin_d.J.).jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| Gundeldingerstrasse 170 (Basel) | Villa Grossgundeldingen ([Q29686010](https://www.wikidata.org/wiki/Q29686010)) | gruenderzeit, Wand #d9d2c8 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Grossgundeldingen.jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| Peter Merian-Weg 2 (Basel) | Jacob Burckhardt-Haus ([Q122829001](https://www.wikidata.org/wiki/Q122829001)) | buero, Wand #b8c0cb | [Foto](https://commons.wikimedia.org/wiki/File:Jacob-Burckhardt-Haus_2011-04-25.jpg) · Basmus · CC BY-SA 3.0 · 2011 |
| Solothurnerstrasse 18 (Basel) | Heizwerk Bahnhof ([Q138795873](https://www.wikidata.org/wiki/Q138795873)) | backstein, Wand #a65a45 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_-_IWB_(27527481402).jpg) · Fred Romero from Paris, France · CC BY 2.0 · 2015 |
| Salinenstrasse 17 (Basel) | Einfamilienhaus ([Q141892203](https://www.wikidata.org/wiki/Q141892203)) | putz, Wand #a29c92 | [Foto](https://commons.wikimedia.org/wiki/File:Salinenstr17_20261026_141144.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Steinenvorstadt 55 (Basel) | Pathé Küchlin ([Q17038112](https://www.wikidata.org/wiki/Q17038112)) | gruenderzeit, Wand #e3dcd1 | [Foto](https://commons.wikimedia.org/wiki/File:1757_K%C3%BCchlins_Vari%C3%A9t%C3%A9-Theater.JPG) · Domi-schnitz64 · CC BY-SA 3.0 · 2013 |
| Sbb Bahnareal 9 (Basel) | Rangierbahnhof, Hauptdienstgebäude ([Q19362778](https://www.wikidata.org/wiki/Q19362778)) | buero, Wand #b04a34 | [Foto](https://commons.wikimedia.org/wiki/File:Hauptdienstgeb%C3%A4ude_Rangierbahnhof_Muttenz.jpg) · Wm1bl · CC BY-SA 3.0 · 2012 |
| Gartenstrasse 93 (Basel) | Ulmenhof ([Q20999973](https://www.wikidata.org/wiki/Q20999973)) | gruenderzeit, Wand #edeeec | [Foto](https://commons.wikimedia.org/wiki/File:1845_Ulmenhof.JPG) · Domi-schnitz64 · CC BY-SA 3.0 · 2013 |
| Viaduktstrasse 33 (Basel) | Ausbildungs- und Konferenzzentrum des Schweizerischen Bankverein SBV ([Q122829127](https://www.wikidata.org/wiki/Q122829127)) | buero, Wand #9b6a5e | [Foto](https://commons.wikimedia.org/wiki/File:AusbildungszentrumSBV_20261020_123112.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Barfüsserplatz 10 (Basel) | Haus zum braunen Mutz ([Q138018794](https://www.wikidata.org/wiki/Q138018794)) | sandstein, Wand #cbbd9f | [Foto](https://commons.wikimedia.org/wiki/File:Rudolf_Sandreuter_(1868%E2%80%931926)_Architekt._Restaurant_%C2%ABzum_Braunen_Mutz%C2%BB_in_Basel_(2).jpg) · EinDao · CC BY-SA 4.0 · 2023 |
| Elisabethenstrasse 45 (Basel) | Wohn- und Geschäftshaus ([Q141532559](https://www.wikidata.org/wiki/Q141532559)) | gruenderzeit, Wand #e4ddd0 | [Foto](https://commons.wikimedia.org/wiki/File:Elisabethenstr45_20260922_144615.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Elisabethenstrasse 51 (Basel) | Verwaltungsgebäude der Basler Transport-Versicherungs-Gesellschaft ([Q141541309](https://www.wikidata.org/wiki/Q141541309)) | sandstein, Wand #ad7660 | [Foto](https://commons.wikimedia.org/wiki/File:Elisabethenstr51_20260922_102109.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Gerbergasse 84 (Basel) | Stadthof ([Q141663079](https://www.wikidata.org/wiki/Q141663079)) | gruenderzeit, Wand #efeeea | [Foto](https://commons.wikimedia.org/wiki/File:Gerbergasse84_20261007_085228.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Barfüsserplatz 18 (Basel) | Wohnhaus ([Q141663211](https://www.wikidata.org/wiki/Q141663211)) | altstadt_laeden, Wand #e6e7e6 | [Foto](https://commons.wikimedia.org/wiki/File:Barfi18_20261007_085221.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Centralbahnstrasse 15 (Basel) | Hotelgebäude ([Q141773962](https://www.wikidata.org/wiki/Q141773962)) | hotel, Wand #ebe9e3 | [Foto](https://commons.wikimedia.org/wiki/File:Hotel_Gaia_in_Basel.jpg) · Paradise Chronicle · CC BY-SA 4.0 · 2024 |
| Kohlenberg 1 (Basel) | Geschäftshaus ([Q141806014](https://www.wikidata.org/wiki/Q141806014)) | buero, Wand #c8b48e | [Foto](https://commons.wikimedia.org/wiki/File:Kohlenberg1_20261021_163035.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Freie Strasse 84 (Basel) | Zum goldenen Pokal ([Q141807024](https://www.wikidata.org/wiki/Q141807024)) | sandstein, Wand #b9af9f | [Foto](https://commons.wikimedia.org/wiki/File:FreieStr84_20261022_115717.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Elisabethenstrasse 8 (Basel) | Bürogebäude ([Q142183336](https://www.wikidata.org/wiki/Q142183336)) | sandstein, Wand #c8bba4 | [Foto](https://commons.wikimedia.org/wiki/File:Verwaltungsgeb%C3%A4ude_der_CMS.jpg) · Oporinus · CC BY-SA 4.0 · 2023 |
| St. Alban-Vorstadt 28 (Basel) | Cartoonmuseum Basel ([Q676514](https://www.wikidata.org/wiki/Q676514)) | altstadt, Wand #e5e1dc, Läden #2f7a4c | [Foto](https://commons.wikimedia.org/wiki/File:Foto_2013_SAV-28-01_CMS.jpg) · Cartoonmuseum Basel · CC BY-SA 4.0 · 2011 |
| St. Alban-Vorstadt 5 (Basel) | Haus zum Sausenberg ([Q20615486](https://www.wikidata.org/wiki/Q20615486)) | altstadt, Wand #eef0ef, Läden #6e8796, Sockel #7c8e98 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Sausenberg_Basel.jpg) · Wm1bl · CC BY-SA 3.0 · 2012 |
| St. Alban-Vorstadt 78 (Basel) | Bandfabrik Hoffmann (1836) ([Q29682431](https://www.wikidata.org/wiki/Q29682431)) | altstadt, Wand #ecedeb, Läden #c5cacb, Sockel #c3c5c3 | [Foto](https://commons.wikimedia.org/wiki/File:Bandfabrik_Hoffmann.jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| St. Alban-Vorstadt 35 (Basel) | Gesellschaftshaus zum hohen Dolder ([Q29683361](https://www.wikidata.org/wiki/Q29683361)) | altstadt, Wand #e9e6dc, Läden #2c4a3a | [Foto](https://commons.wikimedia.org/wiki/File:Zum_hohen_Dolder_Basel.jpg) · Wm1bl · CC BY-SA 3.0 · 2012 |
| St. Alban-Vorstadt 72 (Basel) | Haus zum neuen Kettenhof ([Q29683782](https://www.wikidata.org/wiki/Q29683782)) | altstadt, Wand #dcbd85 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_neuen_Kettenhof.jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| Heuberg 12 (Basel) | Haus zum oberen Aarau ([Q29683798](https://www.wikidata.org/wiki/Q29683798)) | altstadt, Wand #eeede6, Läden #77706a | [Foto](https://commons.wikimedia.org/wiki/File:Heuberg_12_Basel_20230531_0155.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| St. Jakobs-Strasse 41 (Basel) | Klassizistische Villa ([Q29684468](https://www.wikidata.org/wiki/Q29684468)) | putz_glatt, Wand #ebe9e3 | [Foto](https://commons.wikimedia.org/wiki/File:Klassizistische_Villa_St._Jakobsstrasse_41_Basel.jpg) · Wm1bl · CC BY-SA 3.0 · 2012 |
| Leonhardsgraben 63 (Basel) | Reformiertes Pfarrhaus zum Oelenberg ([Q29685062](https://www.wikidata.org/wiki/Q29685062)) | altstadt, Wand #f1f0ee, Läden #2f5b40 | [Foto](https://commons.wikimedia.org/wiki/File:1794_Ref._Pfarrhaus_zum_Oelenberg.JPG) · Domi-schnitz64 · CC BY-SA 3.0 · 2013 |
| St. Alban-Vorstadt 25 (Basel) | Rheinhof ([Q29685200](https://www.wikidata.org/wiki/Q29685200)) | putz_glatt, Wand #d6d6d0 | [Foto](https://commons.wikimedia.org/wiki/File:St.-Alban-Vorstadt_25_(Rheinhof).jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| Peter Merian-Strasse 19 (Basel) | Villa ([Q29685857](https://www.wikidata.org/wiki/Q29685857)) | stein, Wand #aaa292 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_(Peter_Merian_Strasse_19).jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| St. Jakobs-Strasse 34 (Basel) | Villa ([Q29685920](https://www.wikidata.org/wiki/Q29685920)) | gruenderzeit, Wand #cf8a72 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_St._Jakobstrasse_34_Basel.jpg) · Wm1bl · CC BY-SA 3.0 · 2012 |
| St. Jakobs-Strasse 46 (Basel) | Villa (1905, Visscher van Gaasbeek) ([Q29685936](https://www.wikidata.org/wiki/Q29685936)) | gruenderzeit, Wand #ecedec | [Foto](https://commons.wikimedia.org/wiki/File:St.Jakobstr.46.jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| St. Alban-Vorstadt 82 (Basel) | Wohnhaus ([Q29686194](https://www.wikidata.org/wiki/Q29686194)) | altstadt, Wand #ebebe8, Läden #d6d7d4 | [Foto](https://commons.wikimedia.org/wiki/File:St.-Alban-Vorstadt_82_(Wohnhaus).jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| St. Alban-Graben 20 (Basel) | Kunstmuseum Basel Neubau ([Q69545079](https://www.wikidata.org/wiki/Q69545079)) | modern, Wand #aeaca0 | [Foto](https://commons.wikimedia.org/wiki/File:Neubau_des_Kunstmuseums_in_Basel.jpg) · Andreas Schwarzkopf · CC BY-SA 3.0 · 2016 |
| Freie Strasse 107 (Basel) | Bank Sarasin »Zum Eichbaum« ([Q122802192](https://www.wikidata.org/wiki/Q122802192)) | sandstein, Wand #a79a82 | [Foto](https://commons.wikimedia.org/wiki/File:Eichbaum_20260617_190326.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Heuberg 31 (Basel) | Wohngebäude Heuberg 31 ([Q138339300](https://www.wikidata.org/wiki/Q138339300)) | altstadt, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-10-05_Batch_2_(145).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Peter Merian-Strasse 23 (Basel) | Wohngebäude Peter Merian-Strasse 23 ([Q138718439](https://www.wikidata.org/wiki/Q138718439)) | gruenderzeit, Wand #e6e1d6 | [Foto](https://commons.wikimedia.org/wiki/File:International_Handball_Federation_Headquarters_in_Basel.jpg) · Paradise Chronicle · CC BY-SA 4.0 · 2024 |
| Aeschenvorstadt 72 (Basel) | Aeschenhaus ([Q138780364](https://www.wikidata.org/wiki/Q138780364)) | buero, Wand #d9d9d6 | [Foto](https://commons.wikimedia.org/wiki/File:Migrosbank_in_Basel.jpg) · Paradise Chronicle · CC BY-SA 4.0 · 2024 |
| Rittergasse 22 (Basel) | Vorderer Ramsteinerhof ([Q141612653](https://www.wikidata.org/wiki/Q141612653)) | altstadt, Wand #efefee, Läden #6f777d | [Foto](https://commons.wikimedia.org/wiki/File:Rittergasse_24_Basel_20230531_0070.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| St. Alban-Vorstadt 53 (Basel) | Remise und Kutscherwohnung ([Q141621912](https://www.wikidata.org/wiki/Q141621912)) | altstadt, Wand #d8d4ca, Läden #c4bdb0 | [Foto](https://commons.wikimedia.org/wiki/File:Albanvorstadt53_20261002_174119.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Aeschenvorstadt 41 (Basel) | BKB-Gebäude Aeschenvorstadt ([Q141665230](https://www.wikidata.org/wiki/Q141665230)) | buero, Wand #9db4b1 | [Foto](https://commons.wikimedia.org/wiki/File:Basler_Kantonalbank_an_der_Aeschenvorstadt.jpg) · Paradise Chronicle · CC BY-SA 4.0 · 2024 |
| Nadelberg 10 (Basel) | Zerkindenhof ([Q191668](https://www.wikidata.org/wiki/Q191668)) | altstadt, Wand #efefed, Läden #a2a6a5 | [Foto](https://commons.wikimedia.org/wiki/File:Zerkindenhof_2.jpg) · Sissacher · CC BY-SA 3.0 · 2011 |
| Nadelberg 6 (Basel) | Schönes Haus und Schöner Hof ([Q8154962](https://www.wikidata.org/wiki/Q8154962)) | altstadt, Wand #eceded, Läden #8c9296 | [Foto](https://commons.wikimedia.org/wiki/File:Sch%C3%B6nes_Haus_und_Sch%C3%B6ner_Hof,_Basel.jpg) · Grubyak · CC BY-SA 3.0 · 2012 |
| Nadelberg 11a (Basel) | Zythüsli ([Q13142957](https://www.wikidata.org/wiki/Q13142957)) | altstadt, Wand #f1f1ef | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-09-16_Batch_(59).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Nadelberg 4 (Basel) | Engelhof ([Q17038037](https://www.wikidata.org/wiki/Q17038037)) | altstadt, Wand #e6e7e6, Läden #9a9e9f, Sockel #b08878 | [Foto](https://commons.wikimedia.org/wiki/File:Engelhof_20260318_112353.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Gemsberg 2 (Basel) | Haus zum Löwenzorn ([Q20615464](https://www.wikidata.org/wiki/Q20615464)) | bemalt, Wand #c9c8c2 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_Gemsberg_2-4.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Spalenberg 2 (Basel) | Haus zer Gans ([Q29683572](https://www.wikidata.org/wiki/Q29683572)) | altstadt_laeden, Wand #eceeed, Läden #4a6f78, Sockel #c69088 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zer_Gans_(KGS_1698).JPG) · Domi-schnitz64 · CC BY-SA 3.0 · 2013 |
| Spalenberg 9 (Basel) | Haus zum Dolder ([Q29683607](https://www.wikidata.org/wiki/Q29683607)) | altstadt_laeden, Wand #efeee8, Läden #7fa596, Sockel #9c665c | [Foto](https://commons.wikimedia.org/wiki/File:Basel_Spalenberg_9.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Stadthausgasse 11 (Basel) | Haus zum hohen Pfeiler ([Q29683670](https://www.wikidata.org/wiki/Q29683670)) | altstadt_laeden, Wand #ecece9, Läden #5e8f72, Sockel #8e4e48 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-08_Mattes_1_(107).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Nadelberg 24 (Basel) | Haus zur Platte ([Q29684062](https://www.wikidata.org/wiki/Q29684062)) | altstadt, Wand #f0f1f1, Läden #2f4a40, Sockel #a3abb0 | [Foto](https://commons.wikimedia.org/wiki/File:1729_Haus_zur_Platte.JPG) · Domi-schnitz64 · CC BY-SA 3.0 · 2013 |
| Unterer Heuberg 1 (Basel) | Haus zur Rothenburg ([Q29684079](https://www.wikidata.org/wiki/Q29684079)) | altstadt, Wand #f1f1ee | [Foto](https://commons.wikimedia.org/wiki/File:Basel_Unterer_Heuberg_1.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Nadelberg 20 (Basel) | Rosshof ([Q29685266](https://www.wikidata.org/wiki/Q29685266)) | altstadt, Wand #efece4, Läden #7d8285 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-10-05_Batch_2_(101).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Nadelberg 23a (Basel) | Zwingerhaus ([Q29686329](https://www.wikidata.org/wiki/Q29686329)) | altstadt, Wand #e6e7e6, Läden #8e9ba3 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_Nadelberg_23a.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Fischmarkt 5 (Basel) | Seidenhaus Hoch ([Q138009308](https://www.wikidata.org/wiki/Q138009308)) | sandstein, Wand #a8746a | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-10-13_Batch_part_2_(44).JPG) · User:Mattes · CC BY-SA 2.0 · 2012 |
| Schneidergasse 11 (Basel) | Zum Gifthüttli ([Q138026210](https://www.wikidata.org/wiki/Q138026210)) | bemalt, Wand #d98d7c | [Foto](https://commons.wikimedia.org/wiki/File:Rudolf_Sandreuter_(1868%E2%80%931926)_Architekt._Restaurant_%C2%ABzum_Gifth%C3%BCttli%C2%BB_in_Basel_(3).jpg) · EinDao · CC BY-SA 4.0 · 2023 |
| Marktplatz 34 (Basel) | Singerhaus ([Q138464145](https://www.wikidata.org/wiki/Q138464145)) | sandstein, Wand #c4baa6 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-10-06_Batch_Part_5_(7).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Marktplatz 36 (Basel) | Märthof ([Q138464637](https://www.wikidata.org/wiki/Q138464637)) | sandstein, Wand #d8cdb9 | [Foto](https://commons.wikimedia.org/wiki/File:Immeuble_M%C3%A4rthof_-_B%C3%A2le_(CH-BS)_-_2026-10-01_-_1.jpg) · Chabe01 · CC BY-SA 4.0 · 2026 |
| Marktplatz 19 (Basel) | Wohn- und Geschäftshaus Marktplatz 19 ([Q138515285](https://www.wikidata.org/wiki/Q138515285)) | sandstein, Wand #c2b49c | [Foto](https://commons.wikimedia.org/wiki/File:Marktplatz19-21_20260226_110155.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Hutgasse 4 (Basel) | Eckhaus Zum Krayel ([Q138583649](https://www.wikidata.org/wiki/Q138583649)) | altstadt_laeden, Wand #e0d2ad | [Foto](https://commons.wikimedia.org/wiki/File:Krayel_20260306_120908.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Marktplatz 30 (Basel) | Geschäftshaus Marktplatz 30 ([Q138690968](https://www.wikidata.org/wiki/Q138690968)) | buero, Wand #d2b88f, Sockel #8e9393 | [Foto](https://commons.wikimedia.org/wiki/File:BrasserieBaselstab_20260309_112719.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Hutgasse 6 (Basel) | Zunfthaus zu Schuhmachern ([Q138757629](https://www.wikidata.org/wiki/Q138757629)) | bemalt, Wand #d4b88a | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-10-02_Mattes_(65).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Schnabelgasse 1 (Basel) | Wohn- und Geschäftshaus Schnabelgasse 1–3/Spalenberg 15 ([Q139034280](https://www.wikidata.org/wiki/Q139034280)) | gruenderzeit, Wand #d8d3cc, Sockel #c8b58e | [Foto](https://commons.wikimedia.org/wiki/File:Galerie_Ethno_Art,_Schnabelgasse_1,_Basel,_Switzerland_-_panoramio.jpg) · M.Strīķis · CC BY-SA 3.0 · 2011 |
| Petersgraben 35 (Basel) | Geschäftshaus ([Q141547142](https://www.wikidata.org/wiki/Q141547142)) | buero, Wand #d2c9bc | [Foto](https://commons.wikimedia.org/wiki/File:Petersgraben35_20260924_105300.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Blumenrain 3 (Basel) | Haus zum Korb ([Q141673252](https://www.wikidata.org/wiki/Q141673252)) | sandstein, Wand #cdb58f | [Foto](https://commons.wikimedia.org/wiki/File:ZumKorb_20261007_084309.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Blumenrain 17 (Basel) | Bankgebäude der Basler Kantonalbank ([Q141724923](https://www.wikidata.org/wiki/Q141724923)) | buero, Wand #bcbebc | [Foto](https://commons.wikimedia.org/wiki/File:Immeuble_2_Spiegelgasse_-_B%C3%A2le_(CH-BS)_-_2026-10-01_-_1.jpg) · Chabe01 · CC BY-SA 4.0 · 2026 |
| Spitalstrasse 18 (Basel) | Fabrikgebäude ([Q142082195](https://www.wikidata.org/wiki/Q142082195)) | industrie, Wand #cdcbc5 | [Foto](https://commons.wikimedia.org/wiki/File:KBHG.jpg) · KBH.G2018 · CC BY-SA 4.0 · 2023 |
| Marktgasse 8 (Basel) | Alte Börse ([Q142236247](https://www.wikidata.org/wiki/Q142236247)) | sandstein, Wand #cfb68f | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-10-13_Batch_part_2_(43).JPG) · User:Mattes · CC BY-SA 2.0 · 2012 |
| Müllheimerstrasse 94 (Basel) | Bläsischulhaus (1883) ([Q20614452](https://www.wikidata.org/wiki/Q20614452)) | gruenderzeit, Wand #e3e5df, Sockel #b0afa2 | [Foto](https://commons.wikimedia.org/wiki/File:Bl%C3%A4sischulhaus_(1883).jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2017 |
| Messeplatz 1 (Basel) | Hauptgebäude der Schweizerischen Mustermesse ([Q29683506](https://www.wikidata.org/wiki/Q29683506)) | modern, Wand #b4bcc6 | [Foto](https://commons.wikimedia.org/wiki/File:Hauptgeb%C3%A4ude_der_Schweizerischen_Mustermesse.jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2017 |
| Efringerstrasse 1 (Basel) | Restaurant Efringerhof (1901) ([Q29685149](https://www.wikidata.org/wiki/Q29685149)) | gruenderzeit, Wand #ece8e0, Sockel #d2c3a5 | [Foto](https://commons.wikimedia.org/wiki/File:1805_Restaurant_Efringerhof.JPG) · Domi-schnitz64 · CC BY-SA 3.0 · 2013 |
| Breisacherstrasse 134 (Basel) | Schulhaus Dreirosen ([Q29685432](https://www.wikidata.org/wiki/Q29685432)) | gruenderzeit, Wand #e0dccf | [Foto](https://commons.wikimedia.org/wiki/File:Schulhaus_Dreirosen.jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2017 |
| Klybeckstrasse 83 (Basel) | Wohn- und Geschäftshäuser Bläsiring 48–50/Klybeckstrasse 83 ([Q138030248](https://www.wikidata.org/wiki/Q138030248)) | wohnblock, Wand #b5705f, Läden #a12f3f | [Foto](https://commons.wikimedia.org/wiki/File:Blaesiring50_20260207_124903.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Bläsiring 50 (Basel) | Wohngebäude Bläsiring 50 ([Q138030326](https://www.wikidata.org/wiki/Q138030326)) | wohnblock, Wand #b5705f, Läden #a12f3f | [Foto](https://commons.wikimedia.org/wiki/File:Blaesiring50_20260207_124903.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Hammerstrasse 82 (Basel) | Wohngebäude Hammerstrasse 82 ([Q138711108](https://www.wikidata.org/wiki/Q138711108)) | gruenderzeit, Wand #d6ccb8 | [Foto](https://commons.wikimedia.org/wiki/File:Hammerstr80_20260317_183000.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Feldbergstrasse 39 (Basel) | Wohnhaus Feldbergstrasse 39 ([Q140008051](https://www.wikidata.org/wiki/Q140008051)) | backstein, Wand #b07a63 | [Foto](https://commons.wikimedia.org/wiki/File:Feldbergstr39_20260605_124713.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Mörsbergerstrasse 5 (Basel) | Wohngebäude Mörsbergerstrasse 5 ([Q140277662](https://www.wikidata.org/wiki/Q140277662)) | gruenderzeit, Wand #ccd2d6 | [Foto](https://commons.wikimedia.org/wiki/File:M%C3%B6rsbergerstr5_20260618_115238.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Mörsbergerstrasse 3 (Basel) | Mehrfamilienhaus ([Q140385406](https://www.wikidata.org/wiki/Q140385406)) | backstein, Wand #ad9e8b | [Foto](https://commons.wikimedia.org/wiki/File:M%C3%B6rsbergerstr3_20260618_115254.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Bläsiring 150 (Basel) | Hammer 1 ([Q141765227](https://www.wikidata.org/wiki/Q141765227)) | modern, Wand #dedbd4 | [Foto](https://commons.wikimedia.org/wiki/File:Hammer1_20261018_091324.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Hammerstrasse 160 (Basel) | Hammer 1 ([Q141765227](https://www.wikidata.org/wiki/Q141765227)) | modern, Wand #dedbd4 | [Foto](https://commons.wikimedia.org/wiki/File:Hammer1_20261018_091324.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Efringerstrasse 25 (Basel) | Hammer 1 ([Q141765227](https://www.wikidata.org/wiki/Q141765227)) | modern, Wand #dedbd4 | [Foto](https://commons.wikimedia.org/wiki/File:Hammer1_20261018_091324.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Bonergasse 71 (Basel) | Fischerhaus Bürgin ([Q1420067](https://www.wikidata.org/wiki/Q1420067)) | altstadt, Wand #f2f2f0, Läden #233f30 | [Foto](https://commons.wikimedia.org/wiki/File:Fischerhaus_B%C3%BCrgin_in_Basel-Kleinh%C3%BCningen_2.jpg) · Andreas Schwarzkopf · CC BY-SA 3.0 · 2015 |
| Dorfstrasse 19 (Basel) | Pfarrhaus Kleinhüningen ([Q29684782](https://www.wikidata.org/wiki/Q29684782)) | altstadt, Wand #efefed, Läden #24402f | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_von_Carl_Gustav_Jung_in_Basel-Kleinh%C3%BCningen.jpg) · Andreas Schwarzkopf · CC BY-SA 3.0 · 2015 |
| Obere Wenkenhofstrasse 29 (Basel) | Wohnhaus Sandreuter ([Q29687303](https://www.wikidata.org/wiki/Q29687303)) | modern, Wand #e9e8e3 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Sandreuter_(1924,_R._Steiger).jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2018 |
| Dorfstrasse 37 (Basel) | Zum Turnerstübli ([Q142293597](https://www.wikidata.org/wiki/Q142293597)) | altstadt, Wand #eeefee, Läden #8a9ca9 | [Foto](https://commons.wikimedia.org/wiki/File:Dorfstr37_20261124_142055.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Riehenstrasse 154 (Basel) | Sandgrube ([Q17038198](https://www.wikidata.org/wiki/Q17038198)) | altstadt, Wand #dcdbd3, Läden #3a4f45, Sockel #ad7765 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_Sandgrube_Suedwestansicht.jpg) · Wsieber · CC BY-SA 3.0 · 2011 |
| Egliseestrasse 85 (Basel) | Eglisee ([Q20825990](https://www.wikidata.org/wiki/Q20825990)) | modern, Wand #dddcd5 | [Foto](https://commons.wikimedia.org/wiki/File:Eglisee_Basel,_Bild_11.JPG) · KusiD · CC BY-SA 4.0 · 2015 |
| Inselstrasse 41 (Basel) | Inselschulhaus ([Q29684341](https://www.wikidata.org/wiki/Q29684341)) | gruenderzeit, Wand #efeeea | [Foto](https://commons.wikimedia.org/wiki/File:1746_Inselschulhaus.JPG) · Domi-schnitz64 · CC BY-SA 3.0 · 2013 |
| Vogelsangstrasse 15 (Basel) | Neue Gewerbeschule (1956) ([Q29684701](https://www.wikidata.org/wiki/Q29684701)) | modern, Wand #c3c2bc | [Foto](https://commons.wikimedia.org/wiki/File:1772_Neue_Gewerbeschule.JPG) · Domi-schnitz64 · CC BY-SA 3.0 · 2013 |
| Eugen Wullschleger-Strasse 1 (Basel) | Genossenschaftssiedlung Im Vogelsang ([Q136343901](https://www.wikidata.org/wiki/Q136343901)) | backstein, Wand #a35a45 | [Foto](https://commons.wikimedia.org/wiki/File:Siedlung_Im_Vogelsang_20250920_140229.jpg) · Zwantzig · CC BY-SA 4.0 · 2025 |
| Eugen Wullschleger-Strasse 22 (Basel) | Genossenschaftssiedlung Im Vogelsang ([Q136343901](https://www.wikidata.org/wiki/Q136343901)) | backstein, Wand #a35a45 | [Foto](https://commons.wikimedia.org/wiki/File:Siedlung_Im_Vogelsang_20250920_140229.jpg) · Zwantzig · CC BY-SA 4.0 · 2025 |
| Eugen Wullschleger-Strasse 40 (Basel) | Genossenschaftssiedlung Im Vogelsang ([Q136343901](https://www.wikidata.org/wiki/Q136343901)) | backstein, Wand #a35a45 | [Foto](https://commons.wikimedia.org/wiki/File:Siedlung_Im_Vogelsang_20250920_140229.jpg) · Zwantzig · CC BY-SA 4.0 · 2025 |
| Paracelsusstrasse 20 (Basel) | Genossenschaftssiedlung Im Vogelsang ([Q136343901](https://www.wikidata.org/wiki/Q136343901)) | backstein, Wand #a35a45 | [Foto](https://commons.wikimedia.org/wiki/File:Siedlung_Im_Vogelsang_20250920_140229.jpg) · Zwantzig · CC BY-SA 4.0 · 2025 |
| Im Heimatland 1 (Basel) | Genossenschaftssiedlung Im Vogelsang ([Q136343901](https://www.wikidata.org/wiki/Q136343901)) | backstein, Wand #a35a45 | [Foto](https://commons.wikimedia.org/wiki/File:Siedlung_Im_Vogelsang_20250920_140229.jpg) · Zwantzig · CC BY-SA 4.0 · 2025 |
| Gärtnerstrasse 46 (Basel) | Pförtnerhaus Aktienmühle ([Q138359225](https://www.wikidata.org/wiki/Q138359225)) | putz, Wand #cbccb6 | [Foto](https://commons.wikimedia.org/wiki/File:Pfoertnerhaus_20260220_151140.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Rosentalstrasse 20 (Basel) | Wohn- und Geschäftshaus Rosentalstrasse 20 ([Q138660779](https://www.wikidata.org/wiki/Q138660779)) | wohnblock, Wand #c0b8aa | [Foto](https://commons.wikimedia.org/wiki/File:Rosentalstr20_20260314_141238.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Maulbeerstrasse 44 (Basel) | Mehrfamilienhaus Maulbeerstrasse 44 ([Q141548600](https://www.wikidata.org/wiki/Q141548600)) | gruenderzeit, Wand #d8d3c6 | [Foto](https://commons.wikimedia.org/wiki/File:Eduard_Pfrunder_Maulbeerstrasse_44_Basel.jpg) · Oporinus · CC BY-SA 4.0 · 2022 |
| Messeplatz 13 (Basel) | Parkhaus der Schweizer Mustermesse ([Q141616194](https://www.wikidata.org/wiki/Q141616194)) | modern, Wand #e8e8e6 | [Foto](https://commons.wikimedia.org/wiki/File:2013_Parkhaus_Messe_Basel.jpg) · Gunnar Klack · CC BY-SA 4.0 · 2013 |
| Feldbergstrasse 60 (Basel) | Ehemaliges Abortgebäude ([Q142036064](https://www.wikidata.org/wiki/Q142036064)) | putz, Wand #ece6da | [Foto](https://commons.wikimedia.org/wiki/File:Feldbergstr60_20261105_123102.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Wenkenstrasse 81 (Basel) | Wohnhaus Colnaghi ([Q19362847](https://www.wikidata.org/wiki/Q19362847)) | modern, Wand #ebebe8 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Colnaghi.jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2018 |
| Sandreuterweg 44 (Basel) | Wohnhaus Schaeffer-von Déchend ([Q19362849](https://www.wikidata.org/wiki/Q19362849)) | modern, Wand #e8e8e4 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Schaeffer-von_D%C3%A9chend.jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2018 |
| Baselstrasse 24 (Basel) | Fischer-Haus ([Q29686721](https://www.wikidata.org/wiki/Q29686721)) | altstadt, Wand #ecebe6, Läden #2c4a38 | [Foto](https://commons.wikimedia.org/wiki/File:1913_Fischerhaus.JPG) · Domi-schnitz64 · CC BY-SA 3.0 · 2013 |
| Oberdorfstrasse 20 (Basel) | Stamm- und Mutterhaus der Diakonissen ([Q29687247](https://www.wikidata.org/wiki/Q29687247)) | gruenderzeit, Wand #f3f1e7, Läden #2f5e48 | [Foto](https://commons.wikimedia.org/wiki/File:Stamm-_und_Mutterhaus_der_Diakonissen.jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2018 |
| Aeussere Baselstrasse 13 (Basel) | Cagliostro-Pavillon ([Q141190692](https://www.wikidata.org/wiki/Q141190692)) | altstadt, Wand #f0f1f0, Läden #9cafbf | [Foto](https://commons.wikimedia.org/wiki/File:Gl%C3%B6cklihof_mit_Cagliostro-Pavillon.jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2018 |

## Livegang 35 (15.12.2026)

- Beide Live-Branches stehen auf 8d73a95: 86 Fassaden aus Wikidata-Objekten in Schaffhausen.
- Geändert sind nur Stildaten (`stil/kantone/sh.json`, `media/stil.json`). Kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` mit 3436 Wahrzeichen.
- Live-Test an der Grubenstrasse in Schaffhausen:
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler;
  - Objektdateien mit Status 200;
  - 16 von 17 Luftbildern über den Hintergrundweg.
- Das Granatenbaumgut erscheint live lachsrot; die Ortsanzeige nennt «Grubenstrasse 91».

## Fassaden aus Wikidata-Objekten, elfte Runde: Schaffhausen (15.12.2026)

Gleiches Verfahren wie in den Runden davor. In Schaffhausen sind viele Altstadthäuser mit Hausnamen («Haus zum …») sowie Landhäuser und Villen am Stadtrand einzeln mit Bild erfasst (Fotos meist von 2023 und 2024).

- **Suche:** 199 Wikidata-Objekte, davon 140 mit freiem Bild und amtlich bestätigter Adresse.
- **Zuordnung:** 121 Spielhäuser; nach der Prüfung auf höchstens zwei GWR-Gebäude je Spielhaus und auf Kirchennähe 114.
- **Namensfilter:** 8 weggelassen, deren Namen auf Archiv, Garten, Friedhof oder Brunnen lauten (Staatsarchiv, Konzernarchiv der Georg Fischer AG, Waldfriedhof, Haus zum Jakobsbrunnen, Villa Erkergut mit Garten, Schulhaus Gelbhausgarten und zwei Kindergärten). Der Filter ist grob; diese Häuser bleiben ohne Eintrag.
- **Fotos angesehen:** 106. Weggelassen sind 19:
  - 6 Fotos, die Wikimedia Commons beim Abruf nicht auslieferte (Kaufleutstube, Haus zum Paradiesvogel, Haus zur Engelburg, Turm am Ort, Haus zur Oberen Giesserei, Zum Oberhaus);
  - Häuserzeilen, auf denen nicht klar ist, welches Haus gemeint ist (Häuser zum Blauen Trauben u. a., Haus zum Grossen Erker, Haus zum Rothen Löwen, Haus zum Goldenen Widder, Haus zum Kleinen Weinberg, Haus zum Weissen Trauben, Haus zum Lindenbaum, Haus Weisser Schlüssel, Zur Gerbe);
  - die beiden Turnhallen des Emmersbergerschulhauses (dasselbe Foto für zwei Adressen), der Eingang zum Museum zu Allerheiligen, die Treppe vor dem BBZ.
- **Nicht eingetragen:** Vordergasse 37 (Samson Haus) hat schon einen Eintrag aus einer früheren Runde.
- **Farben:** von Auge aus besonnten Teilen abgelesen, genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 86 neue Einträge in der Schaffhauser Kantonsdatei.
  - Landesweit sind es jetzt 3436 Wahrzeichen auf Spielgebäuden.
  - Gegenüber dem vorherigen Stand: 86 neu, 0 geändert, 0 entfallen.
  - Kein neuer Eintrag hat dasselbe Rechteck wie ein anderer oder überlappt einen mehr als zu 80 %. Stadthausgasse 21 und 23 überlappen sich zu 32 %.
  - Unverändert 720 automatisch erkannte Kirchen.
  - Die Kantonsdatei ist nur ergänzt.
- **Sichtprüfung** (lokal, vorher und nachher, Vordergasse und Grubenstrasse): 0 Seitenfehler.
  - Das Granatenbaumgut an der Grubenstrasse 91 erscheint jetzt lachsrot.
  - An der Vordergasse erscheint das Haus zum Sittich (Nr. 43) rosa; die Ortsanzeige nennt den neuen Eintrag.

| Adresse | Wikidata-Objekt | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Bahnhofstrasse 27 (Schaffhausen) | Bahnhof Schaffhausen ([Q690055](https://www.wikidata.org/wiki/Q690055)) | sandstein, Wand #cdbfa3 | [Foto](https://commons.wikimedia.org/wiki/File:Bahnhof_Schaffhausen,_Vorderseite.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2017 |
| Freier Platz 10 (Schaffhausen) | Güterhof ([Q1562176](https://www.wikidata.org/wiki/Q1562176)) | riegel, Wand #efede8, Läden #b52a2a | [Foto](https://commons.wikimedia.org/wiki/File:Schaffhausen_-_G%C3%BCterhof_-_Feuerthalen_IMG_9838.JPG) · Roland zh · CC BY-SA 3.0 · 2010 |
| Vorstadt 53 (Schaffhausen) | Hauptsitz Kantonalbank ([Q16058611](https://www.wikidata.org/wiki/Q16058611)) | buero, Wand #e9e1d3 | [Foto](https://commons.wikimedia.org/wiki/File:Hauptsitz_Kantonalbank_Vorstadt_53_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Randenstrasse 34 (Schaffhausen) | Museum im Zeughaus ([Q20182223](https://www.wikidata.org/wiki/Q20182223)) | putz, Wand #dccb8c | [Foto](https://commons.wikimedia.org/wiki/File:Schaffhausen_Museum_im_Zeughaus.JPG) · Paebi · CC BY-SA 4.0 · 2015 |
| Stokarbergstrasse 21 (Schaffhausen) | Asyl Steig ([Q29787454](https://www.wikidata.org/wiki/Q29787454)) | holz_dunkel, Wand #8b6a4c, Läden #4a8a4e | [Foto](https://commons.wikimedia.org/wiki/File:Asyl_Steig_Stokarbergstrasse_21_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Hintergasse 3 (Schaffhausen) | Wohnhaus ([Q29787470](https://www.wikidata.org/wiki/Q29787470)) | riegel, Wand #e9e3d4 | [Foto](https://commons.wikimedia.org/wiki/File:Bauernhaus_Hintergasse_3_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Pfarrweg 1 (Schaffhausen) | Ehemaliges Pfarrhaus ([Q29787480](https://www.wikidata.org/wiki/Q29787480)) | putz_glatt, Wand #e1d8c4 | [Foto](https://commons.wikimedia.org/wiki/File:Ehemaliges_Pfarrhaus_Pfarrweg_1_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Stokarbergstrasse 14 (Schaffhausen) | Generalengut ([Q29787498](https://www.wikidata.org/wiki/Q29787498)) | putz, Wand #e3e2dc | [Foto](https://commons.wikimedia.org/wiki/File:Generalengut_Stokarbergstrasse_14_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Walther-Bringolf-Platz 7 (Schaffhausen) | Haus Zun Drey Königen / Haus Zur Weissen Straussfeder ([Q29787503](https://www.wikidata.org/wiki/Q29787503)) | altstadt, Wand #f0f0ec | [Foto](https://commons.wikimedia.org/wiki/File:Haus_%22Zun_drei_K%C3%B6nigen%22_und_Brunnen_auf_dem_Platz,_Schaffhausen.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2021 |
| Webergasse 13 (Schaffhausen) | Haus zum Eichenen Fass ([Q29787513](https://www.wikidata.org/wiki/Q29787513)) | altstadt_laeden, Wand #ebe6db | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_eichenen_Fass_Webergasse_13_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Repfergasse 21 (Schaffhausen) | Haus zum Elephant ([Q29787517](https://www.wikidata.org/wiki/Q29787517)) | altstadt, Wand #dab37e | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Elephant_Repfergasse_21_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Vorstadt 34 (Schaffhausen) | Haus zum Hagelstein ([Q29787531](https://www.wikidata.org/wiki/Q29787531)) | altstadt, Wand #e5e3dd, Läden #3f6e7a | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Hagelstein_Webergasse_58_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Vorstadt 46 (Schaffhausen) | Haus zum Kronsberg / Zum Bogen ([Q29787541](https://www.wikidata.org/wiki/Q29787541)) | altstadt_laeden, Wand #e5dbc5 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Bogen_Vorstadt_46_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Vorstadt 25 (Schaffhausen) | Haus zum Otter ([Q29787545](https://www.wikidata.org/wiki/Q29787545)) | altstadt_laeden, Wand #efefeb | [Foto](https://commons.wikimedia.org/wiki/File:Vorstadt_25_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Vorstadt 67 (Schaffhausen) | Haus zur Farb, Hinterhaus ([Q29787567](https://www.wikidata.org/wiki/Q29787567)) | altstadt_laeden, Wand #e4c2a5 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zur_Farb_Vorstadt_67_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Rosengässchen 4 (Schaffhausen) | Haus zur Oberen Zufriedenheit ([Q29787592](https://www.wikidata.org/wiki/Q29787592)) | altstadt_laeden, Wand #d9b26c | [Foto](https://commons.wikimedia.org/wiki/File:Schaffhausen_Roseng%C3%A4sschen.jpg) · Ymblanter · CC BY-SA 4.0 · 2020 |
| Walther-Bringolf-Platz 11 (Schaffhausen) | Haus zur Rosenburg ([Q29787595](https://www.wikidata.org/wiki/Q29787595)) | altstadt, Wand #eabbb5, Läden #1f6a52, Sockel #cbbc9e | [Foto](https://commons.wikimedia.org/wiki/File:Schaffhausen_Platz_11_entrance.jpg) · Ymblanter · CC BY-SA 4.0 · 2020 |
| Bachstrasse 56 (Schaffhausen) | Haus zur Weinburg ([Q29787606](https://www.wikidata.org/wiki/Q29787606)) | putz, Wand #f0d9c9, Läden #b8463c | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zur_Weinburg_Bachstrasse_56_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Bühlstrasse 5 (Schaffhausen) | Moosentengut ([Q29787645](https://www.wikidata.org/wiki/Q29787645)) | putz, Wand #ebeae4, Läden #3e5c40 | [Foto](https://commons.wikimedia.org/wiki/File:Moosentengut_B%C3%BChlstrasse_5_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Nordstrasse 111 (Schaffhausen) | Psychiatrische Klinik Breitenau ([Q29787660](https://www.wikidata.org/wiki/Q29787660)) | putz_glatt, Wand #e3e1d9 | [Foto](https://commons.wikimedia.org/wiki/File:Psychiatriezentrum_Breitenau_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Rheinhaldenstrasse 8 (Schaffhausen) | Schauwecker'sches Gut ([Q29787674](https://www.wikidata.org/wiki/Q29787674)) | putz, Wand #ecebe4, Läden #5d7b5b | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Sommerlust_Rheinhaldenstrasse_8_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Nordstrasse 16 (Schaffhausen) | Spittelhof ([Q29880092](https://www.wikidata.org/wiki/Q29880092)) | putz, Wand #ecebe3, Läden #6f7f80 | [Foto](https://commons.wikimedia.org/wiki/File:Spittelhof_Nordstrasse_16_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Mühlentalstrasse 105 (Schaffhausen) | Verwaltungsgebäude der +GF+ ([Q29880104](https://www.wikidata.org/wiki/Q29880104)) | putz, Wand #d8cbb0, Sockel #a9a08e | [Foto](https://commons.wikimedia.org/wiki/File:Kantonale_Verwaltung_Schaffhausen,_M%C3%BChlentalstrasse.jpg) · Rudolf H. Boettcher · CC BY-SA 4.0 · 2020 |
| Buchthalerstrasse 35 (Schaffhausen) | Villa ([Q29880109](https://www.wikidata.org/wiki/Q29880109)) | backstein, Wand #bf5137 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Buchthalerstrasse_35_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Pestalozzistrasse 2 (Schaffhausen) | Villa Freiburg ([Q29880117](https://www.wikidata.org/wiki/Q29880117)) | putz_glatt, Wand #ead8d3, Läden #9a9b98 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Freiburg_Pestalozzistrasse_2_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Freistrasse 2 (Schaffhausen) | Villa Luftgut (Neugut) ([Q29880122](https://www.wikidata.org/wiki/Q29880122)) | sandstein, Wand #c8baa0 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Luftgut_Freistrasse_2_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Bühlstrasse 15 (Schaffhausen) | Villa Rammersbühl ([Q29880126](https://www.wikidata.org/wiki/Q29880126)) | putz, Wand #ebe5d5 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Rammersb%C3%BChl_B%C3%BChlstrasse_15_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Rheinhaldenstrasse 60 (Schaffhausen) | Villa Rheinbühl ([Q29880127](https://www.wikidata.org/wiki/Q29880127)) | stein, Wand #d7d1c5 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Rheinb%C3%BChl_Rheinhaldenstrasse_60_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Hintersteig 1 (Schaffhausen) | Villa Seldenau ([Q29880129](https://www.wikidata.org/wiki/Q29880129)) | putz, Wand #e7c76a | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Seldenau_Hintersteig_1_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Windegghof 69 (Schaffhausen) | Windegghof ([Q29880141](https://www.wikidata.org/wiki/Q29880141)) | riegel, Wand #ede7da, Läden #4e7a50 | [Foto](https://commons.wikimedia.org/wiki/File:Windegghof_Windeggstieg_69_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Bahnhofstrasse 62 (Schaffhausen) | Zollkreisdirektion ([Q29880152](https://www.wikidata.org/wiki/Q29880152)) | sandstein, Wand #c9c0ad | [Foto](https://commons.wikimedia.org/wiki/File:Zollkreisdirektion_Bahnhofstrasse_62_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Stadthausgasse 21 (Schaffhausen) | Gelbes Haus ([Q29787497](https://www.wikidata.org/wiki/Q29787497)) | altstadt_laeden, Wand #e7b85f | [Foto](https://commons.wikimedia.org/wiki/File:Stadthausgasse_21_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Vorstadt 2 (Schaffhausen) | Haus zum Äusseren Engel ([Q29787507](https://www.wikidata.org/wiki/Q29787507)) | altstadt, Wand #eeeeec | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_%C3%84usseren_Engel_Vorstadt_2_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Stadthausgasse 23 (Schaffhausen) | Haus Zum Hinteren Glücksrad ([Q29787533](https://www.wikidata.org/wiki/Q29787533)) | altstadt_laeden, Wand #e9b968 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_hinteren_Gl%C3%BCcksrad_Stadthausgasse_23_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Stadthausgasse 27 (Schaffhausen) | Haus zum Hinteren Schild ([Q29787535](https://www.wikidata.org/wiki/Q29787535)) | altstadt, Wand #cdc2a3 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_hinteren_roten_Schild_Stadthausgasse_27_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Münsterplatz 16 (Schaffhausen) | Haus zum Hinteren Zitronenbaum ([Q29787536](https://www.wikidata.org/wiki/Q29787536)) | altstadt, Wand #e9e8e2 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Hinteren_Zitronenbaum_M%C3%BCnsterplatz_16_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Stadthausgasse 2 (Schaffhausen) | Haus zum Oberen Höfli ([Q29787543](https://www.wikidata.org/wiki/Q29787543)) | altstadt, Wand #ecebe5, Läden #7a5a3a | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Oberen_H%C3%B6fli_Stadthausgasse_2_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Safrangasse 6 (Schaffhausen) | Haus zum Safran ([Q29787551](https://www.wikidata.org/wiki/Q29787551)) | altstadt, Wand #e9bb8f | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Safran_Safrangasse_6_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Schönmaiengässchen 16 (Schaffhausen) | Haus zum Schönmaien ([Q29787555](https://www.wikidata.org/wiki/Q29787555)) | altstadt, Wand #cbc2ae | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Sch%C3%B6nmaien_Sch%C3%B6nmaieng%C3%A4sschen_16_Schaffhausen_(cropped).jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Vordergasse 43 (Schaffhausen) | Haus zum Sittich ([Q29787556](https://www.wikidata.org/wiki/Q29787556)) | altstadt_laeden, Wand #d99c8f | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Sittich._Schaffhausen.jpg) · Hauserphoton · CC BY-SA 4.0 · 2016 |
| Unterstadt 6 (Schaffhausen) | Haus zum Unteren Fels ([Q29787560](https://www.wikidata.org/wiki/Q29787560)) | altstadt, Wand #d8d1c4 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Unteren_Fels_Unterstadt_6_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Walther-Bringolf-Platz 13 (Schaffhausen) | Haus zur Fels ([Q29787576](https://www.wikidata.org/wiki/Q29787576)) | altstadt, Wand #ecedeb, Läden #b3262b | [Foto](https://commons.wikimedia.org/wiki/File:Platz_13_(Haus_zur_Fels)_in_Schaffhausen.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2021 |
| Bachstrasse 2 (Schaffhausen) | Haus zur Goldschmiede ([Q29787579](https://www.wikidata.org/wiki/Q29787579)) | riegel_dunkel, Wand #e8e1d1 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zur_Goldschmiede_Bachstrasse_2_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Münsterplatz 32 (Schaffhausen) | Haus zur Hinteren Glocke ([Q29787583](https://www.wikidata.org/wiki/Q29787583)) | putz, Wand #e8cec2, Sockel #c9b48e | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zur_hinteren_Glocke_M%C3%BCnsterplatz_32_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Unterstadt 29 (Schaffhausen) | Haus zur Jungfrau ([Q29787587](https://www.wikidata.org/wiki/Q29787587)) | altstadt_laeden, Wand #efeae2 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zur_Jungfrau_Unterstadt_29_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Kirchhofplatz 9 (Schaffhausen) | Haus zur Treu ([Q29787598](https://www.wikidata.org/wiki/Q29787598)) | altstadt, Wand #e6d0d4 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zur_Treu_Kirchhofplatz_9_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Pfrundhausgasse 3 (Schaffhausen) | Ochseschüür ([Q29787653](https://www.wikidata.org/wiki/Q29787653)) | putz, Wand #f0f0ee | [Foto](https://commons.wikimedia.org/wiki/File:Schaffhausen_Pfrundhausgasse_3.JPG) · Paebi · CC BY-SA 4.0 · 2015 |
| Schneidergang 7 (Schaffhausen) | Zunfthaus zur Schneiderstube ([Q29880155](https://www.wikidata.org/wiki/Q29880155)) | altstadt_laeden, Wand #ece6e0 | [Foto](https://commons.wikimedia.org/wiki/File:Zunfthaus_zur_Schneiderstube_Schneidergang_7_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Unterstadt 42 (Schaffhausen) | Haus zum Weinberg ([Q112194634](https://www.wikidata.org/wiki/Q112194634)) | altstadt_laeden, Wand #ebeae4 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Weinberg_Unterstadt_42_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Grubenstrasse 91 (Schaffhausen) | Granatenbaumgut ([Q29787500](https://www.wikidata.org/wiki/Q29787500)) | putz, Wand #e5948a, Läden #9aa3a6 | [Foto](https://commons.wikimedia.org/wiki/File:Granatenbaumgut_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Mühlentalstrasse 184 (Schaffhausen) | Stahlwerk III der +GF+ ([Q29880094](https://www.wikidata.org/wiki/Q29880094)) | industrie, Wand #e2e3e5 | [Foto](https://commons.wikimedia.org/wiki/File:Georg_Fischer_AG_-_Werk_IIIGF_Werk_3.jpg) · Rudolf H. Boettcher · CC BY-SA 4.0 · 2020 |
| Korallenstrasse 2 (Schaffhausen) | Villa Solitude ([Q29880131](https://www.wikidata.org/wiki/Q29880131)) | putz, Wand #ddd6bf | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Solitude_Korallenstrasse_2_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Weinsteig 54 (Schaffhausen) | Villa Tabor ([Q29880134](https://www.wikidata.org/wiki/Q29880134)) | putz, Wand #efdcb2, Läden #4e7b52 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Tabor_Weinsteig_54_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Stahlwerkstrasse 9 (Schaffhausen) | Werksiedlung Stahlwerkstrasse ([Q29880139](https://www.wikidata.org/wiki/Q29880139)) | putz, Wand #eceae4, Läden #3f7a4c | [Foto](https://commons.wikimedia.org/wiki/File:Werksiedlung_Stahlwerkstrasse.jpg) · Rudolf H. Boettcher · CC BY-SA 4.0 · 2020 |
| Lochstrasse 19 (Schaffhausen) | Wohngebäude Schwarzadlergüetli, Arbeitersiedlung ([Q29880149](https://www.wikidata.org/wiki/Q29880149)) | putz, Wand #ecd98e | [Foto](https://commons.wikimedia.org/wiki/File:Lochstrasse_19-21,_Schaffhausen.jpg) · Rudolf H. Boettcher · CC BY-SA 4.0 · 2020 |
| Emmersbergstrasse 1 (Schaffhausen) | Dienstgebäude Güterverwaltung ([Q126650943](https://www.wikidata.org/wiki/Q126650943)) | modern, Wand #a9382e | [Foto](https://commons.wikimedia.org/wiki/File:SH057_Schaffhausen_MaxVogt_20240802_115843.jpg) · Moritz Twente · CC BY-SA 4.0 · 2024 |
| Sonnenburggutstrasse 53 (Schaffhausen) | Sonnenburggut ([Q1475540](https://www.wikidata.org/wiki/Q1475540)) | putz, Wand #efefec, Läden #3e5f4e | [Foto](https://commons.wikimedia.org/wiki/File:Sonnenburggut_Schaffhausen_02.jpg) · Podvalov · CC BY-SA 3.0 · 2011 |
| Baumgartenstrasse 23 (Schaffhausen) | Hallen für Neue Kunst ([Q1571473](https://www.wikidata.org/wiki/Q1571473)) | industrie, Wand #e6dcc2 | [Foto](https://commons.wikimedia.org/wiki/File:Hallen-f%C3%BCr-neue-Kunst.JPG) · Wandervogel · CC BY-SA 3.0 · 2011 |
| Herrenacker 9 (Schaffhausen) | Haus zum Luchs ([Q29524896](https://www.wikidata.org/wiki/Q29524896)) | altstadt, Wand #ecebe6, Läden #2f5c45 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Luchs,_Herrenacker_9,_Schaffhausen.jpg) · Rudolf H. Boettcher · CC BY-SA 4.0 · 2020 |
| Stokarbergstrasse 93 (Schaffhausen) | Einfamilienhaus Rebhalde ([Q29787484](https://www.wikidata.org/wiki/Q29787484)) | putz, Wand #e2dcc7, Läden #3f6a4a | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Rebhalde_Stokarbergstrasse_93_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Neustadt 66 (Schaffhausen) | Haus zum Dorrer ([Q29787511](https://www.wikidata.org/wiki/Q29787511)) | altstadt, Wand #e8e0cf, Läden #4d3a33 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Dorrer_Neustadt_66_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Fronwagplatz 8 (Schaffhausen) | Haus zum Einhorn ([Q29787514](https://www.wikidata.org/wiki/Q29787514)) | altstadt_laeden, Wand #ecedeb | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Einhorn_Fronwagplatz_8_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Neustadt 2 (Schaffhausen) | Haus zum Grünen Eck ([Q29787529](https://www.wikidata.org/wiki/Q29787529)) | altstadt, Wand #ddd3ae, Läden #3e6b46 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_gr%C3%BCnen_Eck_Neustadt_2_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Vordersteig 1 (Schaffhausen) | Haus zum Steigeck ([Q29787559](https://www.wikidata.org/wiki/Q29787559)) | putz, Wand #e5d08f | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Steigeck_Vordersteig_1_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Neustadt 1 (Schaffhausen) | Haus zur Beckenburg / zum Vulkan ([Q29787564](https://www.wikidata.org/wiki/Q29787564)) | putz, Wand #dcdcd8 | [Foto](https://commons.wikimedia.org/wiki/File:Zur_Beckenburg_Neustadt_1_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Neustadt 8 (Schaffhausen) | Haus zur Gerechtigkeit ([Q29787578](https://www.wikidata.org/wiki/Q29787578)) | altstadt, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zur_Gerechtigkeit_Neustadt_8_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Neustadt 40 (Schaffhausen) | Haus zur Hoffnungsburg ([Q29787584](https://www.wikidata.org/wiki/Q29787584)) | altstadt, Wand #cbbda3 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zur_Hoffnungsburg_Neustadt_40_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Oberstadt 9 (Schaffhausen) | Haus zur Palme / zur Laterne ([Q29787593](https://www.wikidata.org/wiki/Q29787593)) | altstadt_laeden, Wand #f0e3bd, Sockel #c2b8a5 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zur_Laterne_Oberstadt_11_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Rosengasse 16 (Schaffhausen) | Haus zur Weissen Rose ([Q29787609](https://www.wikidata.org/wiki/Q29787609)) | altstadt, Wand #ebeae5 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zur_weissen_Rose_Rosengasse_16_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Oelbergstrasse 11 (Schaffhausen) | Kutscherhaus ([Q29787624](https://www.wikidata.org/wiki/Q29787624)) | putz, Wand #ecebe4, Läden #3c6a43 | [Foto](https://commons.wikimedia.org/wiki/File:Kutscherhaus_Oelbergstrasse_11_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Randenstrasse 65 (Schaffhausen) | Landhaus Belair ([Q29787626](https://www.wikidata.org/wiki/Q29787626)) | putz, Wand #eeeeea, Läden #a3302f | [Foto](https://commons.wikimedia.org/wiki/File:Landhaus_Belair_Haupttrakt_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Parkstrasse 2 (Schaffhausen) | Landhaus Fäsenstaub ([Q29787627](https://www.wikidata.org/wiki/Q29787627)) | putz, Wand #e8e2cf | [Foto](https://commons.wikimedia.org/wiki/File:Landhaus_F%C3%A4senstaub_Parkstrasse_2_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Im Riet 17 (Schaffhausen) | Landhaus Riet ([Q29787629](https://www.wikidata.org/wiki/Q29787629)) | putz, Wand #eadcd8, Läden #6a7473 | [Foto](https://commons.wikimedia.org/wiki/File:Landhaus_Riet_Im_Riet_17_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Kometsträsschen 65 (Schaffhausen) | Landhaus Vorderer Stokarberg ([Q29787631](https://www.wikidata.org/wiki/Q29787631)) | putz, Wand #ead8a6, Läden #9db7d0 | [Foto](https://commons.wikimedia.org/wiki/File:Zum_vorderen_Stokarberg_Kometstr%C3%A4sschen_65_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Randenstrasse 176 (Schaffhausen) | Landhaus zum Hohlenbaum ([Q29787632](https://www.wikidata.org/wiki/Q29787632)) | putz, Wand #f0efea, Läden #2f7a49 | [Foto](https://commons.wikimedia.org/wiki/File:%22Hohlenbaum%22,_Schaffhausen.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2018 |
| Rosengasse 26 (Schaffhausen) | Musikschule ([Q29787647](https://www.wikidata.org/wiki/Q29787647)) | putz, Wand #eeeeec, Läden #23364f, Sockel #b8b5a6 | [Foto](https://commons.wikimedia.org/wiki/File:Musikschule_Schaffhausen_Geb%C3%A4ude_IMG9326.jpg) · Tinguely23 · CC BY-SA 4.0 · 2021 |
| Tanne 7 (Schaffhausen) | Haus Obere Tanne ([Q29787650](https://www.wikidata.org/wiki/Q29787650)) | altstadt, Wand #ead7b0 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_obere_Tanne_Tanne_7_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Tanne 3 (Schaffhausen) | Restaurant Tanne ([Q29787669](https://www.wikidata.org/wiki/Q29787669)) | altstadt, Wand #cdb791, Läden #6b7a4a | [Foto](https://commons.wikimedia.org/wiki/File:Restaurant_Tanne_Tanne_3_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2023 |
| Stokarbergstrasse 65 (Schaffhausen) | Trotte ([Q29880097](https://www.wikidata.org/wiki/Q29880097)) | putz, Wand #b9b1a4 | [Foto](https://commons.wikimedia.org/wiki/File:Trotte_Stokarbergstrasse_65_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Beckenstube 3 (Schaffhausen) | Untersuchungsgefängnis ([Q29880103](https://www.wikidata.org/wiki/Q29880103)) | putz, Wand #d9ad5a | [Foto](https://commons.wikimedia.org/wiki/File:Beckenstube_3,_Kantonales_Gef%C3%A4ngnis_Schaffhausen.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2021 |
| Friedbergstrasse 68 (Schaffhausen) | Villa ([Q29880108](https://www.wikidata.org/wiki/Q29880108)) | backstein, Wand #d2a064 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Friedbergstrasse_68_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Mühlenstrasse 87 (Schaffhausen) | Villa Friedau ([Q29880119](https://www.wikidata.org/wiki/Q29880119)) | putz, Wand #e7dcb9, Läden #3e6b45 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Friedau_M%C3%BChlenstrasse_87_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Kometsträsschen 41 (Schaffhausen) | Villa Stokarberg (Anna-Stokar-Heim) ([Q29880132](https://www.wikidata.org/wiki/Q29880132)) | putz, Wand #d9cfb3, Läden #9db7d0 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Stokarberg_Kometstr%C3%A4sschen_41_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Stokarbergstrasse 62 (Schaffhausen) | Weissturmgut ([Q29880137](https://www.wikidata.org/wiki/Q29880137)) | putz, Wand #d39a7c, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:Weissturmgut_Stokarbergstrasse_62_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Friedbergstrasse 60 (Schaffhausen) | Wohn- und Atelierhaus Walter Henne ([Q29880148](https://www.wikidata.org/wiki/Q29880148)) | putz, Wand #ddd0b0, Läden #6a4a33 | [Foto](https://commons.wikimedia.org/wiki/File:Atelier_Walter_Henne_Friedbergstrasse_60_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |
| Stokarbergstrasse 125 (Schaffhausen) | Haus zum Storchen ([Q29880154](https://www.wikidata.org/wiki/Q29880154)) | putz, Wand #e7c3a6, Läden #8c3131 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Storchen_Stokarbergstrasse_125_Schaffhausen.jpg) · Lokolia · CC BY-SA 4.0 · 2024 |

## Livegang 34 (15.12.2026)

- Beide Live-Branches stehen auf 550ea9f: 73 Fassaden aus Wikidata-Objekten in Thun.
- Geändert sind nur Stildaten (`stil/kantone/be.json`, `media/stil.json`). Kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` mit 3350 Wahrzeichen.
- Live-Test am Bälliz in Thun:
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler;
  - Objektdateien mit Status 200;
  - 20 von 21 Luftbildern über den Hintergrundweg.
- Das Alte Waisenhaus erscheint live gelb.

## Fassaden aus Wikidata-Objekten, zehnte Runde: Thun (15.12.2026)

Gleiches Verfahren wie in den Runden davor. In Thun sind fast alle Häuser der Oberen Hauptgasse, der Unteren Hauptgasse, des Bälliz und der Freienhofgasse einzeln mit Bild erfasst (Bauinventar, Fotos von 2023).

- **Suche:** 137 Wikidata-Objekte, 129 mit freiem Bild, 118 Adressen amtlich bestätigt.
- **Zuordnung:** 99 Spielhäuser.
- **Fotos angesehen:** 99. Weggelassen sind 19:
  - Fotos, auf denen in der dicht gebauten Oberen Hauptgasse nicht klar ist, welches Haus gemeint ist;
  - eine Wappentafel, eine Kirchtreppe, ein Plätzli, ein Ladentrakt, eine Fernsicht aufs Hotel Beau-Rivage, ein Bürobau aus Glas;
  - Freienhofgasse 11: Strassenblick ohne klares Haus.
- **Nicht eingetragen oder zurückgenommen:**
  - Marktgasse 6 hat schon einen Eintrag aus einer früheren Runde; Obere Hauptgasse 6 liegt auf demselben Spielhaus wie Nr. 8.
  - Obere Hauptgasse 5, 9, 47 und 65 sowie Freienhofgasse 14: In den Häuserzeilen bilden sie mit dem Nachbarhaus ein Spielhaus; übernommen ist nur die erste Farbe.
- **Farben:** von Auge aus besonnten Teilen abgelesen, genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 73 neue Einträge in der Berner Kantonsdatei.
  - Landesweit sind es jetzt 3350 Wahrzeichen auf Spielgebäuden.
  - Gegenüber dem vorherigen Stand: 73 neu, 0 geändert, 0 entfallen.
  - Kein neuer Eintrag hat dasselbe Rechteck wie ein anderer oder überlappt einen mehr als zu 80 %. Bei den schmalen Häusern der Hauptgassen überlappen sich die Rechtecke benachbarter Häuser bis zu 75 %.
  - Unverändert 720 automatisch erkannte Kirchen.
  - Die Kantonsdatei ist nur ergänzt.
- **Sichtprüfung** (lokal, vorher und nachher, Bälliz und Obere Hauptgasse): 0 Seitenfehler.
  - Das Alte Waisenhaus am Bälliz 61 erscheint jetzt gelb.
  - An der Oberen Hauptgasse nennt die Ortsanzeige den neuen Eintrag Nr. 43.

| Adresse | Wikidata-Objekt | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Schwäbisgasse 1 (Thun) | Schwäbisturm ([Q2258068](https://www.wikidata.org/wiki/Q2258068)) | stein, Wand #b7b0a2 | [Foto](https://commons.wikimedia.org/wiki/File:Thun_Schw%C3%A4bisturm_DSC06480.jpg) · Krol:k · CC BY-SA 3.0 · 2011 |
| Rathausplatz 3 (Thun) | Platzschulhaus (ehemaliges Spital) ([Q19362724](https://www.wikidata.org/wiki/Q19362724)) | putz, Wand #ddd9bf, Läden #8a9a85, Sockel #bfb7a2 | [Foto](https://commons.wikimedia.org/wiki/File:Platzschulhaus.jpg) · Gidoca · CC BY-SA 3.0 · 2011 |
| Gerberngasse 1 (Thun) | Velschenhaus ([Q29675490](https://www.wikidata.org/wiki/Q29675490)) | altstadt, Wand #efefea | [Foto](https://commons.wikimedia.org/wiki/File:Velschenhaus_Thun.jpg) · Tobikuehn · CC BY-SA 3.0 · 2014 |
| Obere Hauptgasse 34 (Thun) | Wohnhaus mit Laden (1823) ([Q120066075](https://www.wikidata.org/wiki/Q120066075)) | altstadt_laeden, Wand #cbbaa0 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_34.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 43 (Thun) | Wohnhaus mit Laden (1897) ([Q120066287](https://www.wikidata.org/wiki/Q120066287)) | altstadt_laeden, Wand #d9dcdc | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_43.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Bälliz 12 (Thun) | Wohn- und Geschäftshaus (1901/02) ([Q126363722](https://www.wikidata.org/wiki/Q126363722)) | gruenderzeit, Wand #cdbfa3 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_B%C3%A4lliz_12_1.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Bälliz 29 (Thun) | Wohn- und Geschäftshaus (1924) ([Q126363723](https://www.wikidata.org/wiki/Q126363723)) | putz, Wand #e9e9e4, Läden #3f7a5a | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_B%C3%A4lliz_29_(cropped).jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Bälliz 31 (Thun) | Wohn- und Geschäftshaus (1838) ([Q126363724](https://www.wikidata.org/wiki/Q126363724)) | putz, Wand #ebe6d2, Läden #6f7f6a | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_B%C3%A4lliz_31.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Bälliz 43 (Thun) | Wohn- und Geschäftshaus (1864) ([Q126363727](https://www.wikidata.org/wiki/Q126363727)) | putz_glatt, Wand #a8a092 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_B%C3%A4lliz_43.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Bälliz 45 (Thun) | Wohn- und Geschäftshaus (1913) ([Q126363728](https://www.wikidata.org/wiki/Q126363728)) | putz, Wand #d8c7a2 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_B%C3%A4lliz_45_1.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 19 (Thun) | Wohn- und Geschäftshaus (4. Viertel 19. Jh.) ([Q126363736](https://www.wikidata.org/wiki/Q126363736)) | sandstein, Wand #c5c0b0 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_19_(cropped).jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 70 (Thun) | Wohn- und Geschäftshaus (1875) ([Q126363737](https://www.wikidata.org/wiki/Q126363737)) | altstadt_laeden, Wand #e6dcc8, Läden #7a2a3a | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_70.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Berntorgasse 10 (Thun) | Wohnhaus (1. Hälfte 17. Jh.) ([Q126363742](https://www.wikidata.org/wiki/Q126363742)) | putz, Wand #ecebe6, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:Thun_Berntorgasse_10.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 1 (Thun) | Wohnhaus (1788) ([Q126363743](https://www.wikidata.org/wiki/Q126363743)) | laube, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_01.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 11 (Thun) | Wohnhaus (1559) ([Q126363744](https://www.wikidata.org/wiki/Q126363744)) | altstadt_laeden, Wand #e6e1d5 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_11.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 14 (Thun) | Wohnhaus (1554/55) ([Q126363745](https://www.wikidata.org/wiki/Q126363745)) | altstadt_laeden, Wand #dca66e | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_14_(cropped_and_cropped).jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 7 (Thun) | Wohnhaus (1840 / 1619) ([Q126363747](https://www.wikidata.org/wiki/Q126363747)) | altstadt_laeden, Wand #efeeea | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_07_1.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Berntorgasse 2 (Thun) | Wohnhaus mit Laden (1872/73) ([Q126363749](https://www.wikidata.org/wiki/Q126363749)) | putz_glatt, Wand #dcdcc4 | [Foto](https://commons.wikimedia.org/wiki/File:Thun_Berntorgasse_2.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 24 (Thun) | Wohnhaus mit Laden (2. Viertel 19. Jh.) ([Q126363759](https://www.wikidata.org/wiki/Q126363759)) | altstadt_laeden, Wand #dfa496 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_24_(cropped).jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 26 (Thun) | Wohnhaus mit Laden (1. Viertel 19. Jh.) ([Q126363762](https://www.wikidata.org/wiki/Q126363762)) | altstadt_laeden, Wand #bac4cc | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_26.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 27 (Thun) | Wohnhaus mit Laden (1. Hälfte 19. Jh.) ([Q126363765](https://www.wikidata.org/wiki/Q126363765)) | altstadt_laeden, Wand #efeee9 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_27.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 30 (Thun) | Wohnhaus mit Laden (um 1815) ([Q126363770](https://www.wikidata.org/wiki/Q126363770)) | altstadt_laeden, Wand #dddcd6 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_30_(cropped).jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 31 (Thun) | Wohnhaus mit Laden (1823) ([Q126363773](https://www.wikidata.org/wiki/Q126363773)) | altstadt_laeden, Wand #b7aea6 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_31.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 35 (Thun) | Wohnhaus mit Laden (1872) ([Q126363777](https://www.wikidata.org/wiki/Q126363777)) | altstadt_laeden, Wand #efeeea | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_35.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 39 (Thun) | Wohnhaus mit Laden (um 1820/30) ([Q126363779](https://www.wikidata.org/wiki/Q126363779)) | altstadt_laeden, Wand #e3b33e | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_39_(cropped).jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 44 (Thun) | Wohnhaus mit Laden (um 1800) ([Q126363783](https://www.wikidata.org/wiki/Q126363783)) | altstadt_laeden, Wand #d6cdb6 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_44_(cropped).jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 48 (Thun) | Wohnhaus mit Laden (um 1860) ([Q126363785](https://www.wikidata.org/wiki/Q126363785)) | altstadt_laeden, Wand #d3a750 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_48.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 49 (Thun) | Wohnhaus mit Laden (um 1830) ([Q126363787](https://www.wikidata.org/wiki/Q126363787)) | altstadt_laeden, Wand #efeeea, Läden #5f9a85 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_49_(cropped).jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 52 (Thun) | Wohnhaus mit Laden (12./13. Jh.) ([Q126363790](https://www.wikidata.org/wiki/Q126363790)) | altstadt_laeden, Wand #b9bcbc | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_52.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 54 (Thun) | Wohngebäude mit Laden (1. Viertel 19. Jh.) ([Q126363792](https://www.wikidata.org/wiki/Q126363792)) | altstadt_laeden, Wand #ead0c8 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_54.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 59 (Thun) | Wohnhaus mit Laden (16. Jh.) ([Q126363793](https://www.wikidata.org/wiki/Q126363793)) | laube, Wand #e8dcc8 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_59.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 62 (Thun) | Wohnhaus mit Laden (um 1780) ([Q126363794](https://www.wikidata.org/wiki/Q126363794)) | altstadt_laeden, Wand #d8b9bf | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_62.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 63 (Thun) | Wohnhaus mit Laden (1809/10) ([Q126363795](https://www.wikidata.org/wiki/Q126363795)) | laube, Wand #e6e1d0, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_63.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 8 (Thun) | Wohnhaus mit Laden (1827/28) ([Q126363797](https://www.wikidata.org/wiki/Q126363797)) | laube, Wand #e6dfce | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_08.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Untere Hauptgasse 10 (Thun) | Wohnhaus mit Laden (1809) ([Q126363801](https://www.wikidata.org/wiki/Q126363801)) | laube, Wand #cbb5a8, Läden #2f3f45 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_UntereHauptgasse_10.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Untere Hauptgasse 12 (Thun) | Wohnhaus mit Laden (um 1810) ([Q126363802](https://www.wikidata.org/wiki/Q126363802)) | altstadt_laeden, Wand #ecdfb2 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_UntereHauptgasse_12.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Untere Hauptgasse 13 (Thun) | Wohnhaus mit Laden (Ende 18. Jh.) ([Q126363803](https://www.wikidata.org/wiki/Q126363803)) | altstadt_laeden, Wand #e8e3d4, Läden #3f7a55 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_UntereHauptgasse_13.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Untere Hauptgasse 17 (Thun) | Wohnhaus mit Laden (um 1870) ([Q126363805](https://www.wikidata.org/wiki/Q126363805)) | altstadt_laeden, Wand #d7b29a | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_UntereHauptgasse_17.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Untere Hauptgasse 18 (Thun) | Wohnhaus mit Laden (1911) ([Q126363806](https://www.wikidata.org/wiki/Q126363806)) | sandstein, Wand #cfc6b6 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_UntereHauptgasse_18.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Untere Hauptgasse 4 (Thun) | Wohnhaus mit Laden (um 1820) ([Q126363807](https://www.wikidata.org/wiki/Q126363807)) | laube, Wand #e6e1d3, Läden #3f7a6a | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_UntereHauptgasse_04.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Untere Hauptgasse 9 (Thun) | Wohnhaus mit Laden (18. Jh.) ([Q126363808](https://www.wikidata.org/wiki/Q126363808)) | altstadt_laeden, Wand #e6c48a | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_UntereHauptgasse_09.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Untere Hauptgasse 8 (Thun) | Wohnhaus mit Wirtschaft Zum Schwert (4. Viertel 18. Jh.) ([Q126363809](https://www.wikidata.org/wiki/Q126363809)) | laube, Wand #e8e4d8, Läden #2f6b45 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_UntereHauptgasse_08.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 12 (Thun) | Bürgerhaus (3. Viertel 18. Jh.) ([Q126363813](https://www.wikidata.org/wiki/Q126363813)) | laube, Wand #efeeea, Sockel #c9c4b8 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_12_Baumann-G%C3%A4ssli_(cropped).jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 56 (Thun) | Bürgerhaus (1. Viertel 19. Jh.) ([Q126363815](https://www.wikidata.org/wiki/Q126363815)) | altstadt_laeden, Wand #e6e5e0 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_56.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 58 (Thun) | Bürgerhaus (1778/79) ([Q126363816](https://www.wikidata.org/wiki/Q126363816)) | altstadt_laeden, Wand #e9e7e0 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_58.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 64 (Thun) | Bürgerhaus (um 1820/40) ([Q126363818](https://www.wikidata.org/wiki/Q126363818)) | altstadt_laeden, Wand #e2b9c6 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_64.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 77 (Thun) | Bürgerhaus (1614) ([Q126363819](https://www.wikidata.org/wiki/Q126363819)) | altstadt_laeden, Wand #d7d6d0 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_77.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Bälliz 1 (Thun) | Bürohaus (1973/74) ([Q126363820](https://www.wikidata.org/wiki/Q126363820)) | buero, Wand #cfd1d0 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_B%C3%A4lliz_01.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 10 (Thun) | Doppelwohnhaus (4. Viertel 18. Jh.) ([Q126363824](https://www.wikidata.org/wiki/Q126363824)) | laube, Wand #d9d1c2 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_10_(cropped).jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Untere Hauptgasse 31 (Thun) | Ehemaliges Hotel du Sauvage (1882) ([Q126363828](https://www.wikidata.org/wiki/Q126363828)) | laube, Wand #dcdbcc, Läden #3f7a62 | [Foto](https://commons.wikimedia.org/wiki/File:Thun_Untere_Hauptgasse_31.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Untere Hauptgasse 14 (Thun) | Ehemaliges Warenhaus "Zur Stadt Paris" (1912/14) ([Q126363830](https://www.wikidata.org/wiki/Q126363830)) | sandstein, Wand #d3c3a4 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_UntereHauptgasse_14.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Untere Hauptgasse 2 (Thun) | Zunfthaus zu Metzgern (2. Hälfte 16. Jh.) ([Q126363844](https://www.wikidata.org/wiki/Q126363844)) | laube, Wand #ecebe6, Läden #a33a35 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_UntereHauptgasse_02_1.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 87 (Thun) | Wohn- und Geschäftshaus (1912) ([Q126363739](https://www.wikidata.org/wiki/Q126363739)) | putz, Wand #dcb46c, Läden #e6e3da | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_87.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 81 (Thun) | Wohnhaus mit Laden (18. Jh.) ([Q126363798](https://www.wikidata.org/wiki/Q126363798)) | laube, Wand #e3d6ac, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_81_(cropped).jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Seestrasse 2 (Thun) | Bahnhof Thun ([Q801516](https://www.wikidata.org/wiki/Q801516)) | putz, Wand #e6dfcf, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:2011-07-23_Lago_de_Thun_(Foto_Dietrich_Michael_Weidmann)_461.JPG) · Dietrich Michael Weidmann · CC BY-SA 3.0 · 2011 |
| Seestrasse 41 (Thun) | Reformierte Kirche Scherzligen ([Q1303983](https://www.wikidata.org/wiki/Q1303983)) | kirche, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Reformierte_Kirche_Scherzligen_(Thun,_2014).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2014 |
| Martinstrasse 5 (Thun) | St. Martin ([Q15129599](https://www.wikidata.org/wiki/Q15129599)) | kirche, Wand #e9e9e6 | [Foto](https://commons.wikimedia.org/wiki/File:St.Martin_Thun_02.jpg) · Ginkgo2g · CC BY-SA 4.0 · 2020 |
| Göttibachweg 2 (Thun) | Ehemaliges Hotel Bellevue-Du Parc mit Nebenbauten ([Q19362719](https://www.wikidata.org/wiki/Q19362719)) | hotel, Wand #e6d8a2, Läden #2f6b45 | [Foto](https://commons.wikimedia.org/wiki/File:Thun_G%C3%B6ttibachweg_2.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2026 |
| Allmendstrasse 244 (Thun) | Mannschaftskaserne ([Q19362723](https://www.wikidata.org/wiki/Q19362723)) | sandstein, Wand #d3c8ae | [Foto](https://commons.wikimedia.org/wiki/File:Mannschaftskaserne_Thun_rechter_Teil.jpg) · Next2u · CC BY-SA 3.0 · 2012 |
| Kasernen 266 (Thun) | Dufourkaserne ([Q29675481](https://www.wikidata.org/wiki/Q29675481)) | buero, Wand #e6e5e0 | [Foto](https://commons.wikimedia.org/wiki/File:Dufourkaserne_Kasernen_267_Thun.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Kasernen 241 (Thun) | Offizierskaserne ([Q29675487](https://www.wikidata.org/wiki/Q29675487)) | putz, Wand #ebe9e2, Läden #3f6b55 | [Foto](https://commons.wikimedia.org/wiki/File:Offizierskaserne_Kasernen_241_Thun.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Bälliz 32 (Thun) | Wohn- und Geschäftshaus (1924) ([Q126363725](https://www.wikidata.org/wiki/Q126363725)) | putz, Wand #e9e1cb | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_B%C3%A4lliz_32.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Bälliz 52 (Thun) | Wohn- und Geschäftshaus (1895) ([Q126363729](https://www.wikidata.org/wiki/Q126363729)) | gruenderzeit, Wand #d8ccb6 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_B%C3%A4lliz_52.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Bälliz 61 (Thun) | Altes Waisenhaus (1786) ([Q126363730](https://www.wikidata.org/wiki/Q126363730)) | putz, Wand #e2c55c, Läden #4a5a52 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_B%C3%A4lliz_61.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Bälliz 75 (Thun) | Wohn- und Geschäftshaus (1409/10) ([Q126363731](https://www.wikidata.org/wiki/Q126363731)) | laube, Wand #ddd7cb | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_B%C3%A4lliz_75_(cropped).jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Freienhofgasse 21 (Thun) | Wohn- und Geschäftshaus (1923/24) ([Q126363733](https://www.wikidata.org/wiki/Q126363733)) | laube, Wand #d9d8d1, Läden #3f5a4a | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_Freienhofgasse_21_(cropped).jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 72 (Thun) | Wohn- und Geschäftshaus (1876/77) ([Q126363738](https://www.wikidata.org/wiki/Q126363738)) | putz, Wand #ece4c7, Läden #7a2a45 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_ObereHauptgasse_72.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Freienhofgasse 12 (Thun) | Wohn- und Gewerbehaus (um 1810) ([Q126363740](https://www.wikidata.org/wiki/Q126363740)) | putz, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_Freienhofgasse_12_(cropped).jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Obere Hauptgasse 80 (Thun) | Wohnhaus (1876) ([Q126363748](https://www.wikidata.org/wiki/Q126363748)) | putz, Wand #d8aaa0, Läden #d6d3cc, Sockel #bcb8ad | [Foto](https://commons.wikimedia.org/wiki/File:Thun_Obere_Hauptgasse_80.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Freienhofgasse 2 (Thun) | Doppelwohnhaus mit Läden (1825/26) ([Q126363825](https://www.wikidata.org/wiki/Q126363825)) | putz, Wand #d6cd92, Läden #2f6b72 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_Freienhofgasse_02_(cropped).jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Bälliz 60a (Thun) | Ehemaliges Post- und Telegrafengebäude (1891/92) ([Q126363829](https://www.wikidata.org/wiki/Q126363829)) | gruenderzeit, Wand #e3d6d2, Sockel #b5a88f | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_B%C3%A4lliz_60a.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Freienhofgasse 10 (Thun) | Ehemaliges Wohnhaus mit Werkstätte (1874) ([Q126363831](https://www.wikidata.org/wiki/Q126363831)) | putz, Wand #b9cbd9, Sockel #a59f8a | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_Freienhofgasse_10-10a.jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |
| Freienhofgasse 1 (Thun) | Zunfthaus zu Oberherren (1749) ([Q126363845](https://www.wikidata.org/wiki/Q126363845)) | putz, Wand #ddd2b2, Läden #6a3a30 | [Foto](https://commons.wikimedia.org/wiki/File:2023-06-01_Thun_Freienhofgasse_01_Stadtkirche_(cropped).jpg) · Robert Kropf · CC BY-SA 4.0 · 2023 |

## Livegang 33 (15.12.2026)

- Beide Live-Branches stehen auf d0ca293: 72 Fassaden aus Wikidata-Objekten in Solothurn und Aarau.
- Geändert sind nur Stildaten (`stil/kantone/so.json`, `stil/kantone/ag.json`, `media/stil.json`). Kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` mit 3277 Wahrzeichen.
- Live-Test an der Laurenzenvorstadt in Aarau:
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler;
  - Objektdateien mit Status 200;
  - 20 von 21 Luftbildern über den Hintergrundweg.
- Das Amthaus erscheint live gelb.

## Fassaden aus Wikidata-Objekten, neunte Runde: Solothurn und Aarau (15.12.2026)

Gleiches Verfahren wie in den Runden davor, mit Namensfilter vor dem Ansehen. Die Solothurner Abfrage war in den ersten Läufen abgebrochen und lief neu. In Aarau sind viele schmale Altstadthäuser an der Halde einzeln mit Bild erfasst.

- **Suche:** Solothurn 94, Aarau 124 Wikidata-Objekte; 143 Adressen amtlich bestätigt.
- **Zuordnung:** 105 Spielhäuser, davon 7 durch den Namensfilter ausgesondert.
- **Fotos angesehen:** 98. Weggelassen sind 23:
  - Fotos ohne Fassade: Innenraum, Bücherrücken, Gloriette, Dachuntersicht, Krematorium;
  - Fernsichten und Häuserzeilen (Landsitz Glutzenhübeli, Stadtmauer, Igelweid, Rathausgasse 21), verdeckte Häuser, ein Hof im Abendlicht;
  - moderne Bauten mit mehreren Farben, eine Tennishalle, ein Zugang ohne klare Fassade;
  - Zollrain 4 und 6: dasselbe Foto, unklar welches Haus;
  - vier Bilder, die Wikimedia wegen zu vieler Anfragen nicht auslieferte (Rain 18, 20, 22 und Tellistrasse 58).
- **Nach dem Eintragen zurückgenommen:**
  - Kreuzgasse 4 in Solothurn: Das Spielhaus fällt mit dem bestehenden Eintrag Schaalgasse 2 zusammen.
  - Halden 62 und Halden 54 in Aarau: Im Spiel bilden diese schmalen Häuser je mit dem Nachbarhaus (Halden 64 bzw. 52) ein Spielhaus; übernommen ist nur die erste Farbe.
- **Farben:** von Auge aus besonnten Teilen abgelesen, genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 72 neue Einträge in 2 Kantonsdateien: Aarau 52, Solothurn 20.
  - Landesweit sind es jetzt 3277 Wahrzeichen auf Spielgebäuden.
  - Gegenüber dem vorherigen Stand: 72 neu, 0 geändert, 0 entfallen.
  - Kein neuer Eintrag hat dasselbe Rechteck wie ein anderer oder überlappt einen mehr als zu 80 %. Bei den schmalen Häusern an der Aarauer Halde überlappen sich die Rechtecke benachbarter Häuser bis zu 67 %, weil die Häuser schräg zur Kartenrichtung stehen.
  - Unverändert 720 automatisch erkannte Kirchen.
  - Alle Kantonsdateien sind nur ergänzt.
- **Sichtprüfung** (lokal, vorher und nachher, Laurenzenvorstadt in Aarau und Baselstrasse in Solothurn): 0 Seitenfehler.
  - Das Amthaus an der Laurenzenvorstadt 12 in Aarau erscheint jetzt gelb.
  - Das Patrizierhaus Güetli an der Baselstrasse 49b in Solothurn erscheint lachsrot.

| Adresse | Wikidata-Objekt | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| St. Niklausstrasse 1 (Solothurn) | Müllerhof mit Ökonomiegebäuden ([Q29881260](https://www.wikidata.org/wiki/Q29881260)) | putz, Wand #efefea, Läden #3f6b5a | [Foto](https://commons.wikimedia.org/wiki/File:Solothurn_Cartierhof.JPG) · Paebi · CC BY-SA 3.0 · 2014 |
| Herrenweg 47 (Solothurn) | Fegetzhof ([Q29881273](https://www.wikidata.org/wiki/Q29881273)) | putz, Wand #e6e1d0, Läden #e6e3da | [Foto](https://commons.wikimedia.org/wiki/File:Solothurn_Fegetzhof.JPG) · Paebi · CC BY-SA 3.0 · 2014 |
| Gärtnerstrasse 25 (Solothurn) | Kaiser-Haus ([Q29881290](https://www.wikidata.org/wiki/Q29881290)) | putz, Wand #e6d6b0, Läden #8a5a3a | [Foto](https://commons.wikimedia.org/wiki/File:Kaiserhaus_sojujo_Aug._09_2020_1.jpg) · Sojujo · CC BY-SA 4.0 · 2020 |
| Baselstrasse 99 (Solothurn) | Kapelle und Pfrundhaus zu St. Katharinen ([Q29881291](https://www.wikidata.org/wiki/Q29881291)) | kalkstein, Wand #e3e0d6 | [Foto](https://commons.wikimedia.org/wiki/File:Kapelle_und_Pfrundhaus_zu_St._Katharinen_sojujo_Aug._04_2020.jpg) · Sojujo · CC BY-SA 4.0 · 2020 |
| St. Niklausstrasse 34 (Solothurn) | Kullyhaus ([Q29881301](https://www.wikidata.org/wiki/Q29881301)) | putz, Wand #d8d6cc | [Foto](https://commons.wikimedia.org/wiki/File:Solothurn_Kullyhaus.JPG) · Paebi · CC BY-SA 3.0 · 2014 |
| St. Niklausstrasse 22 (Solothurn) | Neuer Lindenhof ([Q29881311](https://www.wikidata.org/wiki/Q29881311)) | backstein, Wand #d3b98c, Läden #8a3a33 | [Foto](https://commons.wikimedia.org/wiki/File:Solothurn_Lindenhof.JPG) · Paebi · CC BY-SA 3.0 · 2014 |
| Baselstrasse 49b (Solothurn) | Patrizierhaus Güetli ([Q29881317](https://www.wikidata.org/wiki/Q29881317)) | putz, Wand #d98a72, Läden #3f8a45 | [Foto](https://commons.wikimedia.org/wiki/File:Patrizierhaus_G%C3%BCetli_Solothurn.jpg) · Sojujo · CC BY-SA 4.0 · 2020 |
| Ritterquai 17 (Solothurn) | Schützenhaus ([Q29881322](https://www.wikidata.org/wiki/Q29881322)) | putz, Wand #efefea, Läden #b8383a | [Foto](https://commons.wikimedia.org/wiki/File:Solothurn_Ritterhausquai_17.jpg) · Sojujo · CC BY-SA 4.0 · 2020 |
| Bielstrasse 109 (Solothurn) | Touringhaus ([Q29881334](https://www.wikidata.org/wiki/Q29881334)) | modern, Wand #9fb3a6 | [Foto](https://commons.wikimedia.org/wiki/File:Solothurn_touringhaus.jpg) · Gestumblindi · CC BY 3.0 · 2012 |
| Sälirain 24 (Solothurn) | Wohnhaus ([Q29881347](https://www.wikidata.org/wiki/Q29881347)) | putz, Wand #efeee9, Läden #b7bbb6 | [Foto](https://commons.wikimedia.org/wiki/File:Solothurn_Institut_Iseli.jpg) · Paebi · CC BY-SA 3.0 · 2014 |
| Klosterplatz 2 (Solothurn) | Naturmuseum Solothurn ([Q1970398](https://www.wikidata.org/wiki/Q1970398)) | putz, Wand #e8e1cf, Läden #8a5a45 | [Foto](https://commons.wikimedia.org/wiki/File:Naturmuseum_Solothurn.jpg) · Raysydney · CC BY-SA 3.0 · 2011 |
| Hunnenweg 29 (Solothurn) | Spitalhof ([Q29880583](https://www.wikidata.org/wiki/Q29880583)) | putz, Wand #efefea | [Foto](https://commons.wikimedia.org/wiki/File:Spitalhof_Biberist.jpg) · Lu-xin · CC BY-SA 4.0 · 2021 |
| Bielstrasse 1 (Solothurn) | Amthaus I ([Q29881255](https://www.wikidata.org/wiki/Q29881255)) | kalkstein, Wand #e3e2db | [Foto](https://commons.wikimedia.org/wiki/File:Solothurn_Amthaus_I.jpg) · Sojujo · CC BY-SA 4.0 · 2020 |
| Wengistrasse 2 (Solothurn) | Gebäude der ehemaligen Schweizerischen Volksbank ([Q29881276](https://www.wikidata.org/wiki/Q29881276)) | kalkstein, Wand #c9c2ae | [Foto](https://commons.wikimedia.org/wiki/File:Solothurn_2017_03_12_d.jpg) · Gestumblindi · CC BY-SA 4.0 · 2017 |
| Gurzelngasse 11 (Solothurn) | Haus Dr. Reinert ([Q29881281](https://www.wikidata.org/wiki/Q29881281)) | kalkstein, Wand #e2ddd2 | [Foto](https://commons.wikimedia.org/wiki/File:Gurzelngasse_11_Solothurn_20240331_0008.jpg) · Tilman2007 · CC BY-SA 4.0 · 2024 |
| Bielstrasse 24 (Solothurn) | Hermesbühlschulhaus ([Q29881286](https://www.wikidata.org/wiki/Q29881286)) | putz, Wand #e6d7a6 | [Foto](https://commons.wikimedia.org/wiki/File:Solothurn_hermesbuehlschuelhaus.jpg) · Gestumblindi · CC BY 3.0 · 2013 |
| St. Urbangasse 14 (Solothurn) | Kapelle St. Urban ([Q29881294](https://www.wikidata.org/wiki/Q29881294)) | kirche, Wand #efefea | [Foto](https://commons.wikimedia.org/wiki/File:Solothurn_Kapelle_St._Urban.JPG) · Paebi · CC BY-SA 3.0 · 2014 |
| Prisongasse 1 (Solothurn) | Prison ([Q29881321](https://www.wikidata.org/wiki/Q29881321)) | kalkstein, Wand #d6d1c2 | [Foto](https://commons.wikimedia.org/wiki/File:Prisongasse_1_Solothurn_20240331_0086.jpg) · Tilman2007 · CC BY-SA 4.0 · 2024 |
| Amthausplatz 4 (Solothurn) | Gebäude Baloise Bank SoBa ([Q115202017](https://www.wikidata.org/wiki/Q115202017)) | modern, Wand #d9dad6 | [Foto](https://commons.wikimedia.org/wiki/File:Baloise_Bank_SoBa_in_Solothurn.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Hauptgasse 35 (Solothurn) | Ehemaliges Zunfthaus zu Schmieden ([Q141928591](https://www.wikidata.org/wiki/Q141928591)) | kalkstein, Wand #e5e3dc, Läden #5f8a8a | [Foto](https://commons.wikimedia.org/wiki/File:Ehemaliges_Zunfthaus_zu_Schmieden,_Solothurn.jpg) · Rudolf H. Boettcher · CC BY-SA 4.0 · 2026 |
| Schanzmättelistrasse 17 (Aarau) | Zelglischulhaus ([Q29574460](https://www.wikidata.org/wiki/Q29574460)) | putz_glatt, Wand #e6dfc6 | [Foto](https://commons.wikimedia.org/wiki/File:Aarau_Zelglischulhaus.jpg) · Voyager · CC BY-SA 3.0 · 2011 |
| Halden 64 (Aarau) | Brunnhofeckhaus ([Q29574465](https://www.wikidata.org/wiki/Q29574465)) | altstadt, Wand #e3d7a8 | [Foto](https://commons.wikimedia.org/wiki/File:AAR039,_Halden_64_Aargau_20240407_0088.jpg) · Tilman2007 · CC BY-SA 4.0 · 2024 |
| Halden 24 (Aarau) | Haus Halden 24 ([Q29574651](https://www.wikidata.org/wiki/Q29574651)) | altstadt, Wand #e8e6df, Läden #d0462a | [Foto](https://commons.wikimedia.org/wiki/File:AAR023,_Halden_24_Aargau_20240407_0123.jpg) · Tilman2007 · CC BY-SA 4.0 · 2024 |
| Halden 16 (Aarau) | Haus Halden 16 ([Q29574660](https://www.wikidata.org/wiki/Q29574660)) | altstadt, Wand #e6dcb5, Läden #3f6b55 | [Foto](https://commons.wikimedia.org/wiki/File:AAR019,_Halden_16_Aargau_20240407_0105.jpg) · Tilman2007 · CC BY-SA 4.0 · 2024 |
| Halden 22 (Aarau) | Haus Halden 22 ([Q29574664](https://www.wikidata.org/wiki/Q29574664)) | altstadt, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:AAR022,_Halden_22_Aargau_20240407_0125.jpg) · Tilman2007 · CC BY-SA 4.0 · 2024 |
| Halden 26 (Aarau) | Haus Halden 26 ([Q29574667](https://www.wikidata.org/wiki/Q29574667)) | altstadt, Wand #e9e7e1, Läden #8a857a | [Foto](https://commons.wikimedia.org/wiki/File:AAR024,_Halden_26_Aargau_20240407_0119.jpg) · Tilman2007 · CC BY-SA 4.0 · 2024 |
| Halden 28 (Aarau) | Haus Halden 28 ([Q29574669](https://www.wikidata.org/wiki/Q29574669)) | altstadt, Wand #ddd8d3, Läden #d4502e | [Foto](https://commons.wikimedia.org/wiki/File:AAR025,_Halden_28_Aargau_20240407_0118.jpg) · Tilman2007 · CC BY-SA 4.0 · 2024 |
| Halden 32 (Aarau) | Haus Halden 32 ([Q29574676](https://www.wikidata.org/wiki/Q29574676)) | altstadt, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:AAR027,_Halden_32_Aargau_20240407_0116.jpg) · Tilman2007 · CC BY-SA 4.0 · 2024 |
| Halden 44 (Aarau) | Haus Halden 44 mit Tor ([Q29574689](https://www.wikidata.org/wiki/Q29574689)) | putz, Wand #f0efea, Läden #6a3a33 | [Foto](https://commons.wikimedia.org/wiki/File:Aarau_Haldentor.jpg) · Voyager · CC BY-SA 3.0 · 2011 |
| Halden 48 (Aarau) | Haus Halden 48 ([Q29574696](https://www.wikidata.org/wiki/Q29574696)) | altstadt, Wand #ebeae5 | [Foto](https://commons.wikimedia.org/wiki/File:AAR032,_Halden_48_Aargau_20240407_0096.jpg) · Tilman2007 · CC BY-SA 4.0 · 2024 |
| Halden 50 (Aarau) | Haus Halden 50 ([Q29574699](https://www.wikidata.org/wiki/Q29574699)) | altstadt, Wand #d8dde3 | [Foto](https://commons.wikimedia.org/wiki/File:AAR033,_Halden_50_Aargau_20240407_0095.jpg) · Tilman2007 · CC BY-SA 4.0 · 2024 |
| Halden 52 (Aarau) | Haus Halden 52 ([Q29574702](https://www.wikidata.org/wiki/Q29574702)) | altstadt, Wand #ddd2b3 | [Foto](https://commons.wikimedia.org/wiki/File:AAR034,_Halden_52_Aargau_20240407_0094.jpg) · Tilman2007 · CC BY-SA 4.0 · 2024 |
| Halden 60 (Aarau) | Haus Halden 60 ([Q29574709](https://www.wikidata.org/wiki/Q29574709)) | altstadt, Wand #d6d5cf | [Foto](https://commons.wikimedia.org/wiki/File:AAR037,_Halden_60_Aargau_20240407_0128.jpg) · Tilman2007 · CC BY-SA 4.0 · 2024 |
| Milchgasse 29 (Aarau) | Altersheim Aarau ([Q29574844](https://www.wikidata.org/wiki/Q29574844)) | putz, Wand #efefea | [Foto](https://commons.wikimedia.org/wiki/File:Building_Milchgasse_19_Altersheim_Aarau_01.jpg) · Martin Thurnherr · CC BY-SA 4.0 · 2025 |
| Rain 24 (Aarau) | Haus Rain 24 ([Q29574869](https://www.wikidata.org/wiki/Q29574869)) | altstadt_laeden, Wand #eeede8, Läden #c9c3b6, Sockel #b5b5ae | [Foto](https://commons.wikimedia.org/wiki/File:Wohn-_und_Gesch%C3%A4ftshaus_Rain_24_Aarau.jpg) · Urs Schönholzer · CC BY 4.0 · 2026 |
| Halden 42 (Aarau) | Häuser Halden 42 ([Q29574900](https://www.wikidata.org/wiki/Q29574900)) | altstadt, Wand #e3d6ac, Läden #2f7a72 | [Foto](https://commons.wikimedia.org/wiki/File:AAR029,_Halden_42_Aargau_20240407_0131.jpg) · Tilman2007 · CC BY-SA 4.0 · 2024 |
| Halden 58 (Aarau) | Häuser Halden 58 ([Q29574905](https://www.wikidata.org/wiki/Q29574905)) | altstadt, Wand #e3cf86 | [Foto](https://commons.wikimedia.org/wiki/File:AAR036,_Halden_58_Aargau_20240407_0090.jpg) · Tilman2007 · CC BY-SA 4.0 · 2024 |
| Halden 20 (Aarau) | Restaurant Halde ([Q29574972](https://www.wikidata.org/wiki/Q29574972)) | altstadt, Wand #e4cdb6, Läden #a8a196 | [Foto](https://commons.wikimedia.org/wiki/File:2018-Aarau-Restaurant-Halde.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2018 |
| Bachstrasse 83 (Aarau) | Herosé-Stift ([Q1613866](https://www.wikidata.org/wiki/Q1613866)) | putz, Wand #efeee9, Läden #2f4a3f | [Foto](https://commons.wikimedia.org/wiki/File:Aarau_Herosestift.jpg) · Voyager · CC BY-SA 3.0 · 2011 |
| Küttigerstrasse 21 (Aarau) | Villa Blumenhalde ([Q2524876](https://www.wikidata.org/wiki/Q2524876)) | putz, Wand #e6dc8f, Läden #6a7a5f | [Foto](https://commons.wikimedia.org/wiki/File:Aarau_Blumenhalde.jpg) · Voyager · CC BY-SA 3.0 · 2011 |
| Rohrerstrasse 24 (Aarau) | Ehemalige Fabrik Riggenbach / Zeughaus ([Q19362279](https://www.wikidata.org/wiki/Q19362279)) | industrie, Wand #e6dbb4 | [Foto](https://commons.wikimedia.org/wiki/File:Aarau_Fabrik_Rickenbach.jpg) · Voyager · CC BY-SA 3.0 · 2010 |
| Feerstrasse 17 (Aarau) | Aargauisches Naturmuseum (Gebäude) ([Q29574451](https://www.wikidata.org/wiki/Q29574451)) | putz_glatt, Wand #d6d6d0 | [Foto](https://commons.wikimedia.org/wiki/File:Naturama_1.jpg) · Rudolf Künzli · CC BY-SA 3.0 · 2011 |
| Bahnhofstrasse 61 (Aarau) | Bankgebäude UBS ([Q29574455](https://www.wikidata.org/wiki/Q29574455)) | kalkstein, Wand #d8d1c0 | [Foto](https://commons.wikimedia.org/wiki/File:Aarau_UBS.jpg) · Voyager · CC BY-SA 3.0 · 2011 |
| Feerstrasse 13 (Aarau) | Doppelwohnhaus ([Q29574468](https://www.wikidata.org/wiki/Q29574468)) | putz, Wand #ecebe6, Läden #3f7a45 | [Foto](https://commons.wikimedia.org/wiki/File:Building_Feerstrasse_13-15_in_Aarau_01.jpg) · Martin Thurnherr · CC BY-SA 4.0 · 2025 |
| Bahnhofstrasse 79 (Aarau) | Ehemalige Gewerbeschule ([Q29574471](https://www.wikidata.org/wiki/Q29574471)) | stein, Wand #cfc3a8 | [Foto](https://commons.wikimedia.org/wiki/File:Aarau_Karl-Moser-Haus.jpg) · Voyager · CC BY-SA 3.0 · 2011 |
| Rathausgasse 20 (Aarau) | Haus Rathausgasse 20 ([Q29574877](https://www.wikidata.org/wiki/Q29574877)) | altstadt, Wand #9a9a96 | [Foto](https://commons.wikimedia.org/wiki/File:Aarau_Rathausgasse20.jpg) · Voyager · CC BY-SA 3.0 · 2013 |
| Rathausgasse 27 (Aarau) | Haus Rathausgasse 27 ([Q29574883](https://www.wikidata.org/wiki/Q29574883)) | altstadt, Wand #e6dcd8, Läden #7a3a33 | [Foto](https://commons.wikimedia.org/wiki/File:Aarau_Rathausgasse27.jpg) · Voyager · CC BY-SA 3.0 · 2013 |
| Bahnhofstrasse 67 (Aarau) | Hauptpost ([Q29574610](https://www.wikidata.org/wiki/Q29574610)) | kalkstein, Wand #cfc9bb | [Foto](https://commons.wikimedia.org/wiki/File:Aarau_Hauptpost.jpg) · Voyager · CC BY-SA 3.0 · 2011 |
| Weltistrasse 24 (Aarau) | Haus ([Q29574634](https://www.wikidata.org/wiki/Q29574634)) | putz, Wand #e9dcb2, Läden #5a7a5a | [Foto](https://commons.wikimedia.org/wiki/File:2018-Aarau-Weltistrasse-24-26.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2018 |
| Laurenzenvorstadt 48 (Aarau) | Infanteriekaserne ([Q29574921](https://www.wikidata.org/wiki/Q29574921)) | putz, Wand #e6c7a2, Sockel #cfcbc0 | [Foto](https://commons.wikimedia.org/wiki/File:Aarau_Infanteriekaserne.jpg) · Voyager · CC BY-SA 3.0 · 2013 |
| Kantonsspital Aarau 1 (Aarau) | Verwaltungsgebäude Kantonsspital ([Q29574927](https://www.wikidata.org/wiki/Q29574927)) | putz_glatt, Wand #e1c8bd | [Foto](https://commons.wikimedia.org/wiki/File:2018-Aarau-Kantonsspital-Verwaltung.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2018 |
| Mühlemattstrasse 74 (Aarau) | Teehaus ([Q29575007](https://www.wikidata.org/wiki/Q29575007)) | putz, Wand #e6dcb5, Läden #2f6b55 | [Foto](https://commons.wikimedia.org/wiki/File:Building_M%C3%BChlemattstrasse_74.1_Teehaus_in_Aarau_01.jpg) · Martin Thurnherr · CC BY-SA 4.0 · 2025 |
| Erlinsbacherstrasse 2 (Aarau) | Wirtshaus zum Weinberg ([Q29575017](https://www.wikidata.org/wiki/Q29575017)) | putz, Wand #e6e1d3, Läden #8a6a45 | [Foto](https://commons.wikimedia.org/wiki/File:2018-Aarau-Restaurant-Weinberg.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2018 |
| Feerstrasse 8 (Aarau) | Wohnhaus ([Q29575021](https://www.wikidata.org/wiki/Q29575021)) | putz, Wand #efefea, Sockel #a39d90 | [Foto](https://commons.wikimedia.org/wiki/File:Building_Feerstrasse_8_in_Aarau_01.jpg) · Martin Thurnherr · CC BY-SA 4.0 · 2025 |
| Buchserstrasse 27 (Aarau) | Wohnhaus ([Q29575024](https://www.wikidata.org/wiki/Q29575024)) | putz, Wand #d9d7d2, Läden #9a9a96 | [Foto](https://commons.wikimedia.org/wiki/File:Buchserstrasse_27_Aarau_-_Wohnhaus_01.jpg) · Martin Thurnherr · CC BY-SA 4.0 · 2026 |
| Laurenzenvorstadt 19 (Aarau) | Häuser Laurenzenvorstadt (westliche Reihe) ([Q116054436](https://www.wikidata.org/wiki/Q116054436)) | putz, Wand #ece9df, Läden #7a7a62 | [Foto](https://commons.wikimedia.org/wiki/File:Aarau,_Laurenzenvorstadt_19_._25.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2021 |
| Laurenzenvorstadt 12 (Aarau) | Amthaus (ehemaliges Spital dann Kantonsschule) ([Q480228](https://www.wikidata.org/wiki/Q480228)) | putz, Wand #e9cf6c, Sockel #bcb8ad | [Foto](https://commons.wikimedia.org/wiki/File:Aarau_Amthaus.jpg) · Voyager · CC BY-SA 3.0 · 2011 |
| Adelbändli 2 (Aarau) | Christkatholisches Pfarrhaus (ehemalige Helferei) ([Q1083898](https://www.wikidata.org/wiki/Q1083898)) | putz, Wand #ecebe6, Läden #2f3f3a | [Foto](https://commons.wikimedia.org/wiki/File:Aarau_Chr-kath_Pfarrhaus.jpg) · Voyager · CC BY-SA 3.0 · 2010 |
| Bahnhofstrasse 46 (Aarau) | Pestalozzischulhaus ([Q14559466](https://www.wikidata.org/wiki/Q14559466)) | sandstein, Wand #cfc6a8 | [Foto](https://commons.wikimedia.org/wiki/File:Aarau_Pestalozzischulhaus.jpg) · Voyager · CC BY-SA 3.0 · 2011 |
| Kasinostrasse 5 (Aarau) | Bezirksgericht (ehemaliges Casino) ([Q29574457](https://www.wikidata.org/wiki/Q29574457)) | putz, Wand #c9806a, Läden #5f7a55 | [Foto](https://commons.wikimedia.org/wiki/File:Aarau_Bezirksgericht.jpg) · Voyager · CC BY-SA 3.0 · 2013 |
| Bahnhofstrasse 9 (Aarau) | Häuser ([Q29574641](https://www.wikidata.org/wiki/Q29574641)) | putz, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Building_Bahnhofstrasse_9-11_Aarau_01.jpg) · Martin Thurnherr · CC BY-SA 4.0 · 2025 |
| Bahnhofstrasse 38 (Aarau) | Villa Zurlinden ([Q29574646](https://www.wikidata.org/wiki/Q29574646)) | putz_glatt, Wand #e3e3df, Läden #8fb0bf | [Foto](https://commons.wikimedia.org/wiki/File:Aarau_Turnerheim.jpg) · Voyager · CC BY-SA 3.0 · 2013 |
| Halden 6 (Aarau) | Haus Halden 6 ([Q29574706](https://www.wikidata.org/wiki/Q29574706)) | altstadt, Wand #e8e6df | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Halden_6_Aarau.jpg) · Urs Schönholzer · CC BY 4.0 · 2026 |
| Kronengasse 8 (Aarau) | Haus ([Q29574728](https://www.wikidata.org/wiki/Q29574728)) | altstadt, Wand #e3ddd2, Sockel #cfc7b3 | [Foto](https://commons.wikimedia.org/wiki/File:Building_Kronengasse_8_in_Aarau_01.jpg) · Martin Thurnherr · CC BY-SA 4.0 · 2025 |
| Pelzgasse 13 (Aarau) | Haus ([Q29574852](https://www.wikidata.org/wiki/Q29574852)) | altstadt_laeden, Wand #e9e6de, Läden #4a4e52 | [Foto](https://commons.wikimedia.org/wiki/File:Building_Pelzgasse_13_in_Aarau_01.jpg) · Martin Thurnherr · CC BY-SA 4.0 · 2025 |
| Hintere Vorstadt 11 (Aarau) | Haus ([Q29574910](https://www.wikidata.org/wiki/Q29574910)) | altstadt_laeden, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Building_Hintere_Vorstadt_11_in_Aarau_01.jpg) · Martin Thurnherr · CC BY-SA 4.0 · 2025 |
| Pelzgasse 15 (Aarau) | Hunziker-Haus ([Q29574917](https://www.wikidata.org/wiki/Q29574917)) | putz, Wand #e6e0c6, Läden #9aa3a8 | [Foto](https://commons.wikimedia.org/wiki/File:Aarau_Hunzikerhaus.jpg) · Voyager · CC BY-SA 3.0 · 2013 |
| Bahnhofstrasse 49 (Aarau) | Neue Aargauer Bank ([Q29574948](https://www.wikidata.org/wiki/Q29574948)) | kalkstein, Wand #d8cdb0 | [Foto](https://commons.wikimedia.org/wiki/File:Aarau_NAB.jpg) · Voyager · CC BY-SA 3.0 · 2011 |
| Graben 9 (Aarau) | Oboussierhaus ([Q29574951](https://www.wikidata.org/wiki/Q29574951)) | putz, Wand #efefea, Läden #3f7a50 | [Foto](https://commons.wikimedia.org/wiki/File:Aarau_Oboussierhaus.jpg) · Voyager · CC BY-SA 3.0 · 2013 |
| Kasernenstrasse 20 (Aarau) | Reithalle / Turnhalle ([Q29574968](https://www.wikidata.org/wiki/Q29574968)) | putz, Wand #c2b27a | [Foto](https://commons.wikimedia.org/wiki/File:Aarau_Reithalle.jpg) · Voyager · CC BY-SA 3.0 · 2013 |
| Metzgergasse 3 (Aarau) | Restaurant zur Waage ([Q29574979](https://www.wikidata.org/wiki/Q29574979)) | altstadt, Wand #e6e3dc | [Foto](https://commons.wikimedia.org/wiki/File:Building_Metzgergasse_3_in_Aarau_01.jpg) · Martin Thurnherr · CC BY-SA 4.0 · 2025 |
| Graben 15 (Aarau) | Stadtbibliothek (Hübscher-Haus) ([Q29575003](https://www.wikidata.org/wiki/Q29575003)) | putz, Wand #efefea, Läden #8e9296, Sockel #9a9a96 | [Foto](https://commons.wikimedia.org/wiki/File:Aarau_Stadtbibliothek.jpg) · Voyager · CC BY-SA 3.0 · 2013 |

## Livegang 32 (15.12.2026)

- Beide Live-Branches stehen auf 34eab06: 80 Fassaden aus Wikidata-Objekten in Olten, Sitten, Yverdon, La Chaux-de-Fonds, Frauenfeld und Rapperswil.
- Geändert sind nur Stildaten (`stil/kantone/*.json`, `media/stil.json`). Kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` mit 3205 Wahrzeichen.
- Live-Test an der Schulstrasse in Frauenfeld:
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler;
  - Objektdateien mit Status 200;
  - 21 von 22 Luftbildern über den Hintergrundweg.
- Das Schulhaus Spanner erscheint live ockergelb.

## Fassaden aus Wikidata-Objekten, achte Runde: Olten, Sitten, Yverdon, La Chaux-de-Fonds, Frauenfeld, Rapperswil (15.12.2026)

Gleiches Verfahren wie in der sechsten und siebten Runde, mit Namensfilter vor dem Ansehen.

- **Suche:** 307 Wikidata-Objekte, 245 mit freiem Bild, 187 Adressen amtlich bestätigt.
- **Zuordnung:** 127 Spielhäuser, davon 7 durch den Namensfilter ausgesondert.
- **Fotos angesehen:** 120. Weggelassen sind 40:
  - Fotos ohne Fassade: Ausstellungsstücke, Tafeln, Skulpturen, ein Gemälde, ein Musikpavillon, ein Klostergarten, ein Zooeingang;
  - Luftbilder, Fernsichten, Gleisanlagen und Bilder mit unklarer Zuordnung;
  - Fotos im Abend- oder Dämmerlicht (mehrere in Yverdon), im Schatten, bei bedecktem Himmel mit flauen Farben;
  - Bauten aus zwei gleich starken Teilen (Kapuzinerkloster Sitten, Hochschule Rapperswil), verdeckte Häuser.
- **Farben:** von Auge aus besonnten Teilen abgelesen, genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 80 neue Einträge in 6 Kantonsdateien: Frauenfeld 30, Rapperswil 14, Sitten 11, Olten 10, La Chaux-de-Fonds 9, Yverdon 6.
  - Landesweit sind es jetzt 3205 Wahrzeichen auf Spielgebäuden.
  - Gegenüber dem vorherigen Stand: 80 neu, 0 geändert, 0 entfallen.
  - Kein neuer Eintrag hat dasselbe Rechteck wie ein anderer oder überlappt einen mehr als zu 80 %. Teilüberlappungen bis 44 % gibt es bei den Riegelhäusern Herrenberg 51 und 53 in Rapperswil und am Klosterplatz in Olten.
  - Unverändert 720 automatisch erkannte Kirchen.
  - Alle Kantonsdateien sind nur ergänzt.
- **Sichtprüfung** (lokal, vorher und nachher, Schulstrasse in Frauenfeld und Engelplatz in Rapperswil): 0 Seitenfehler.
  - Das Schulhaus Spanner an der Schulstrasse 1 in Frauenfeld erscheint jetzt ockergelb.
  - Das Haus zum Alten Sternen am Engelplatz 2 in Rapperswil erscheint lachsrot.

| Adresse | Wikidata-Objekt | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Hauptgasse 6 (Olten) | Hotel Löwen ([Q29881126](https://www.wikidata.org/wiki/Q29881126)) | putz, Wand #ece9df, Läden #3f6b4a | [Foto](https://commons.wikimedia.org/wiki/File:Olten_Zunfthaus_zum_L%C3%B6wen.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Aarburgerstrasse 7 (Olten) | Martin-Disteli-Haus ([Q29881138](https://www.wikidata.org/wiki/Q29881138)) | putz, Wand #bfc1b7, Läden #8fa07f | [Foto](https://commons.wikimedia.org/wiki/File:Martin-Disteli-Haus_von_Westen.jpg) · Fundriver · CC BY-SA 3.0 ch · 2022 |
| Klosterplatz 5 (Olten) | Rathskeller ([Q29881143](https://www.wikidata.org/wiki/Q29881143)) | bemalt, Wand #e8dcc8 | [Foto](https://commons.wikimedia.org/wiki/File:Olten_Rathskeller_1.JPG) · Zairon · CC BY-SA 3.0 · 2012 |
| Bahnhofstrasse 4 (Olten) | Restaurant Zollhüsli ([Q29881144](https://www.wikidata.org/wiki/Q29881144)) | putz, Wand #efeeea, Läden #b8383a | [Foto](https://commons.wikimedia.org/wiki/File:Olten_Zollh%C3%BCsli.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Munzingerplatz 10 (Olten) | Schulhaus Hübeli ([Q29881147](https://www.wikidata.org/wiki/Q29881147)) | putz_glatt, Wand #b9c3b7, Sockel #a9a9a2 | [Foto](https://commons.wikimedia.org/wiki/File:Olten_Schulhaus_H%C3%BCbeli.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Ringstrasse 30 (Olten) | Villa Sonneck ([Q29881158](https://www.wikidata.org/wiki/Q29881158)) | sandstein, Wand #dccba0 | [Foto](https://commons.wikimedia.org/wiki/File:2020-Olten-Villa-Sonneck.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2020 |
| Zielempgasse 16 (Olten) | Wehranlagen Olten ([Q29881161](https://www.wikidata.org/wiki/Q29881161)) | putz, Wand #efefea | [Foto](https://commons.wikimedia.org/wiki/File:Olten_Zielempgasse_16.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Baslerstrasse 221 (Olten) | Christkatholische Kreuzkirche Trimbach ([Q29881377](https://www.wikidata.org/wiki/Q29881377)) | kirche, Wand #efefea | [Foto](https://commons.wikimedia.org/wiki/File:Trimbach_kristankatolika_preghejo_073.JPG) · Dietrich Michael Weidmann · CC BY-SA 3.0 · 2011 |
| Baslerstrasse 211 (Olten) | Traube ([Q90416519](https://www.wikidata.org/wiki/Q90416519)) | putz, Wand #d8bf8a, Läden #b33a35 | [Foto](https://commons.wikimedia.org/wiki/File:Trimbach_restoracio_Traube_082.JPG) · Dietrich Michael Weidmann · CC BY-SA 3.0 · 2011 |
| Amthausquai 3 (Olten) | Konzertsaal in Olten ([Q115024995](https://www.wikidata.org/wiki/Q115024995)) | kalkstein, Wand #d7d3c7 | [Foto](https://commons.wikimedia.org/wiki/File:Olten_Konzertsaal.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Rue du Tunnel 4 (Sitten) | Maison de la Cible ([Q29928299](https://www.wikidata.org/wiki/Q29928299)) | stein, Wand #bdb7a8, Läden #3fb59a | [Foto](https://commons.wikimedia.org/wiki/File:Maison_de_la_Cible_2013-09-19_11-46-36.jpg) · vaquins · CC BY-SA 3.0 · 2013 |
| Rue du Rawil 9 (Sitten) | Wohnhaus ([Q29928322](https://www.wikidata.org/wiki/Q29928322)) | wohnblock, Wand #e5e6e1 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_rue_du_Rawyl_9,_Sion.jpg) · Arnaud Zufferey · CC BY-SA 3.0 · 2013 |
| Rue des Châteaux 22 (Sitten) | Kantonale Strafvollzugsanstalt (ehemalige Staatskanzlei) ([Q29928458](https://www.wikidata.org/wiki/Q29928458)) | putz, Wand #e2d8b8 | [Foto](https://commons.wikimedia.org/wiki/File:Kantonale_Strafvollzugsanstalt_(ehemalige_Staatskanzlei)_2013-09-19_11-44-07.jpg) · vaquins · CC BY-SA 3.0 · 2013 |
| Rue de la Dixence 76 (Sitten) | Elektrizitätswerk Chandoline ([Q29928467](https://www.wikidata.org/wiki/Q29928467)) | industrie, Wand #d8c79a | [Foto](https://commons.wikimedia.org/wiki/File:Usine_EOS.jpg) · Vaquins · CC BY-SA 3.0 · 2014 |
| Rue du Grand-Pont 6 (Sitten) | Ehemalige Herberge Le Lion d’Or ([Q29927700](https://www.wikidata.org/wiki/Q29927700)) | altstadt_laeden, Wand #e2ddd2, Läden #8a3a33 | [Foto](https://commons.wikimedia.org/wiki/File:Ehemalige_Herberge_Le_Lion_d%E2%80%99Or_2013-09-17_17-49-19.jpg) · vaquins · CC BY-SA 3.0 · 2013 |
| Rue de Lausanne 7 (Sitten) | Ehemalige Präfektur des Départements Simplon (Maison de Kalbermatten) ([Q29927761](https://www.wikidata.org/wiki/Q29927761)) | putz, Wand #d8d4c6 | [Foto](https://commons.wikimedia.org/wiki/File:Ehemalige_Pr%C3%A4fektur_des_D%C3%A9partements_Simplon_(Maison_de_Kalbermatten)_2013-09-17_18-45-43.jpg) · vaquins · CC BY-SA 3.0 · 2013 |
| Rue des Cèdres 8 (Sitten) | Kantonalbank ([Q29927844](https://www.wikidata.org/wiki/Q29927844)) | buero, Wand #a39c90 | [Foto](https://commons.wikimedia.org/wiki/File:Banque_Cantonale_Sion.jpg) · Vaquins · CC BY-SA 3.0 · 2014 |
| Rue du Grand-Pont 4 (Sitten) | Casino ([Q29927959](https://www.wikidata.org/wiki/Q29927959)) | putz, Wand #e3a984 | [Foto](https://commons.wikimedia.org/wiki/File:Casino,_rue_du_Grd-Pont,_Sion.jpg) · Steve Vaquin · CC BY-SA 3.0 · 2013 |
| Place du Midi 46 (Sitten) | Gebäude "Les Rochers" ([Q29928071](https://www.wikidata.org/wiki/Q29928071)) | wohnblock, Wand #e6e3d6 | [Foto](https://commons.wikimedia.org/wiki/File:Gesch%C3%A4fts-_und_Wohnhaus_Les_Rochers_2013-09-17_17-51-37.jpg) · vaquins · CC BY-SA 3.0 · 2013 |
| Rue du Vieux-Collège 1 (Sitten) | Maison de la Diète ([Q29928317](https://www.wikidata.org/wiki/Q29928317)) | putz, Wand #eeede8, Läden #3f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_de_la_Di%C3%A8te_2013-09-19_11-40-00.jpg) · vaquins · CC BY-SA 3.0 · 2013 |
| Rue des Creusets 31 (Sitten) | Maison du Diable ([Q29928331](https://www.wikidata.org/wiki/Q29928331)) | putz, Wand #c9604a, Läden #7a7a55 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_Diable_Sion.jpg) · Vaquins · CC BY-SA 3.0 · 2014 |
| Rue du Lac 48 (Yverdon) | Ehemaliges Haus Mandrot ([Q29891661](https://www.wikidata.org/wiki/Q29891661)) | kalkstein, Wand #cfb782, Läden #3d6a8a | [Foto](https://commons.wikimedia.org/wiki/File:Yverdon_Rue_du_Lac_48.JPG) · Paebi · CC BY-SA 3.0 · 2014 |
| Place Pestalozzi 13 (Yverdon) | Ehemalige Markthalle und ehemaliges Casino "Café du château ([Q29891664](https://www.wikidata.org/wiki/Q29891664)) | kalkstein, Wand #cdb377 | [Foto](https://commons.wikimedia.org/wiki/File:Yverdon_Pestalozzi_12.JPG) · Paebi · CC BY-SA 3.0 · 2014 |
| Place Pestalozzi 14 (Yverdon) | Ehemaliges Gefängnis, Haus Ailleurs ([Q29891666](https://www.wikidata.org/wiki/Q29891666)) | kalkstein, Wand #c9b07a, Läden #e6e6e2 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_d%27Ailleurs_d%27Yverdon_les_Bains.jpg) · Olivier Anh · CC BY-SA 3.0 · 2011 |
| Quai de l'Ancienne-Douane 1 (Yverdon) | Kollegium ([Q29891680](https://www.wikidata.org/wiki/Q29891680)) | kalkstein, Wand #bfb28a, Sockel #c39a84 | [Foto](https://commons.wikimedia.org/wiki/File:Yverdon_Coll%C3%A8ge.JPG) · Paebi · CC BY-SA 3.0 · 2014 |
| Rue du Four 23 (Yverdon) | Maison Constançon, ancienne maison Bourgeois ([Q29891709](https://www.wikidata.org/wiki/Q29891709)) | putz, Wand #b9bbb4, Läden #b33a3a, Sockel #d0b06a | [Foto](https://commons.wikimedia.org/wiki/File:Yverdon_Rue_du_Four_23.JPG) · Paebi · CC BY-SA 3.0 · 2014 |
| Rue du Lac 6 (Yverdon) | Haus Gonset, ehemaliges Haus Haldimand ([Q29891736](https://www.wikidata.org/wiki/Q29891736)) | kalkstein, Wand #d2b984, Läden #6a4a45 | [Foto](https://commons.wikimedia.org/wiki/File:Yverdon_Rue_du_Lac_6.JPG) · Paebi · CC BY-SA 3.0 · 2014 |
| Rue du Progrès 33 (La Chaux-de-Fonds) | Bibliothèque de la Ville de La Chaux-de-Fonds, Département des manuscrits et fonds spéciaux ([Q2901561](https://www.wikidata.org/wiki/Q2901561)) | gruenderzeit, Wand #e1c96b, Sockel #bab5a8 | [Foto](https://commons.wikimedia.org/wiki/File:LaChauxDeFondsBiblioth%C3%A9queCH1.jpg) · Tomleighmartin · CC0 · 2011 |
| Rue de la Loge 8 (La Chaux-de-Fonds) | Loge l’Amitié ([Q29522868](https://www.wikidata.org/wiki/Q29522868)) | putz, Wand #e3d8b6, Läden #3f86c0 | [Foto](https://commons.wikimedia.org/wiki/File:LaChauxDeFondsLogel%27Amiti%C3%A9CH2.jpg) · Tomleighmartin · CC0 · 2011 |
| Place de la Gare 6 (La Chaux-de-Fonds) | La Chaux-de-Fonds ([Q3096773](https://www.wikidata.org/wiki/Q3096773)) | kalkstein, Wand #dcc189, Läden #b8383a | [Foto](https://commons.wikimedia.org/wiki/File:La_Chaux-de-Fonds_Gare.JPG) · Paebi · CC BY-SA 3.0 · 2014 |
| Avenue Léopold-Robert 73 (La Chaux-de-Fonds) | Ehemalige Fabrik Eberhard und Maison de l’Aigle ([Q29785928](https://www.wikidata.org/wiki/Q29785928)) | kalkstein, Wand #dccca3 | [Foto](https://commons.wikimedia.org/wiki/File:La_Chaux-de-Fonds_Eberhard.jpg) · Gestumblindi · CC BY-SA 4.0 · 2021 |
| Avenue Léopold-Robert 56 (La Chaux-de-Fonds) | Ehemaliges Warenhaus Grosch & Greiff, dann Au Printemps ([Q29785931](https://www.wikidata.org/wiki/Q29785931)) | buero, Wand #e8e5dc | [Foto](https://commons.wikimedia.org/wiki/File:La_Chaux-de-Fonds_Warenhaus_Grosch_Greiff.jpg) · Gestumblindi · CC BY-SA 4.0 · 2021 |
| Rue de la Serre 68 (La Chaux-de-Fonds) | Volkshaus ([Q131540152](https://www.wikidata.org/wiki/Q131540152)) | kalkstein, Wand #c9c5b6 | [Foto](https://commons.wikimedia.org/wiki/File:Volkshaus_Maison_du_Peuple_La_Chaux-de-Fonds.jpg) · Spyridon · CC BY-SA 4.0 · 2022 |
| Avenue Léopold-Robert 41 (La Chaux-de-Fonds) | Gebäude Avenue Léopold-Robert 41 ([Q140530035](https://www.wikidata.org/wiki/Q140530035)) | altstadt_laeden, Wand #d9b5a7, Läden #d6d3cc, Sockel #7d7f80 | [Foto](https://commons.wikimedia.org/wiki/File:Avenue_L%C3%A9opold-Robert_no_39-41_a.jpg) · MHM55 · CC BY-SA 4.0 · 2022 |
| Rue de la Serre 38 (La Chaux-de-Fonds) | Geburtshaus von Le Corbusier ([Q140600977](https://www.wikidata.org/wiki/Q140600977)) | putz, Wand #e9e6da, Läden #b9bdc2 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_natale_du_Corbusier.jpg) · Spyridon · CC BY-SA 4.0 · 2022 |
| Avenue Léopold-Robert 63 (La Chaux-de-Fonds) | Hôtel des Postes ([Q141044836](https://www.wikidata.org/wiki/Q141044836)) | kalkstein, Wand #d1ae6e | [Foto](https://commons.wikimedia.org/wiki/File:Mus_Natural_History_La_Chaux_Aug_2013.jpg) · WWHenderson20 · CC BY-SA 3.0 · 2013 |
| Neuhauserstrasse 7 (Frauenfeld) | Thurgauisch-Schaffhauserische Maturitätsschule für Erwachsene ([Q1688698](https://www.wikidata.org/wiki/Q1688698)) | putz, Wand #ebe5cc, Läden #2f5a50 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Erica_Neuhauserstrasse_7_8500_Frauenfeld_P1020319.JPG) · Lokolia · CC0 · 2017 |
| Kurzenerchingerstrasse 8 (Frauenfeld) | Bildungszentrum für Technik Frauenfeld ([Q15107649](https://www.wikidata.org/wiki/Q15107649)) | modern, Wand #2f3437 | [Foto](https://commons.wikimedia.org/wiki/File:2014_BZT_Frauenfeld_Bau_2.jpg) · Sevku · CC BY-SA 4.0 · 2014 |
| Zürcherstrasse 175 (Frauenfeld) | Rüpplinsche Kaplanei ([Q20176874](https://www.wikidata.org/wiki/Q20176874)) | putz, Wand #c9c3b3, Läden #8a3a33 | [Foto](https://commons.wikimedia.org/wiki/File:Frauenfeld_R%C3%BCpplinsche_Kaplanei_Z%C3%BCrcherstr175.jpg) · JoachimKohler-HB · CC BY-SA 3.0 · 2013 |
| Bankplatz 5 (Frauenfeld) | Bernerhaus ([Q21036859](https://www.wikidata.org/wiki/Q21036859)) | putz, Wand #efefea, Läden #5a8a72 | [Foto](https://commons.wikimedia.org/wiki/File:FrnfldBernerhaus.JPG) · Pingelig · CC BY-SA 3.0 · 2012 |
| Laubgasse 45 (Frauenfeld) | Bauernhaus ([Q29882855](https://www.wikidata.org/wiki/Q29882855)) | riegel, Wand #e9e6dc | [Foto](https://commons.wikimedia.org/wiki/File:Laubgasse_45_8500_Frauenfeld_P1020188.jpg) · Lokolia · CC BY-SA 4.0 · 2017 |
| Promenadenstrasse 16 (Frauenfeld) | Ehemalige Druckerei Huber Verlag ([Q29882861](https://www.wikidata.org/wiki/Q29882861)) | putz_glatt, Wand #e2dcc6, Sockel #b3ab96 | [Foto](https://commons.wikimedia.org/wiki/File:Promenadenstrasse_16_8500_Frauenfeld_P1020299.jpg) · Lokolia · CC BY-SA 4.0 · 2017 |
| Klösterliweg 7 (Frauenfeld) | Ehemaliges Kapuzinerkloster Klösterli mit Kirche ([Q29882868](https://www.wikidata.org/wiki/Q29882868)) | kirche, Wand #e9e8e2 | [Foto](https://commons.wikimedia.org/wiki/File:Frauenfeld_Kapuzinerkl%C3%B6sterli.jpg) · Paebi · CC BY-SA 4.0 · 2017 |
| Zürcherstrasse 141 (Frauenfeld) | Ehemaliges Restaurant Central ([Q29882870](https://www.wikidata.org/wiki/Q29882870)) | putz, Wand #c9cdb8, Läden #2f4a3f | [Foto](https://commons.wikimedia.org/wiki/File:Z%C3%BCrcherstrasse_141_8500_Frauenfeld_P1020178.jpg) · Lokolia · CC BY-SA 4.0 · 2017 |
| Zürcherstrasse 134 (Frauenfeld) | Gasthaus Zum goldenen Kreuz / Bischofshüsli ([Q29882873](https://www.wikidata.org/wiki/Q29882873)) | putz, Wand #efefea, Läden #8a3a33 | [Foto](https://commons.wikimedia.org/wiki/File:Z%C3%BCrcherstrasse_134%E2%80%93136_8500_Frauenfeld_P1020310.jpg) · Lokolia · CC BY-SA 4.0 · 2017 |
| Rüegerholzstrasse 10 (Frauenfeld) | Haus An der Halde ([Q29882874](https://www.wikidata.org/wiki/Q29882874)) | putz, Wand #e9e8e2, Läden #a3463d | [Foto](https://commons.wikimedia.org/wiki/File:R%C3%BCegerholzstrasse_10_8500_Frauenfeld_P1020227.jpg) · Lokolia · CC BY-SA 4.0 · 2017 |
| Festhüttenstrasse 21 (Frauenfeld) | Holzhalle Festhütte ([Q29882880](https://www.wikidata.org/wiki/Q29882880)) | holz_dunkel, Wand #7a5a42 | [Foto](https://commons.wikimedia.org/wiki/File:Festh%C3%BCtte_8500_Frauenfeld_1020012.jpg) · Lokolia · CC BY-SA 4.0 · 2017 |
| Promenadenstrasse 14 (Frauenfeld) | Konviktturnhalle ([Q29882886](https://www.wikidata.org/wiki/Q29882886)) | holz_hell, Wand #d6bd72 | [Foto](https://commons.wikimedia.org/wiki/File:Promenadenstrasse_14_8500_Frauenfeld_P1020199.jpg) · Lokolia · CC BY-SA 4.0 · 2017 |
| Rheinstrasse 17 (Frauenfeld) | Thurgauer Kantonalbank ([Q29882913](https://www.wikidata.org/wiki/Q29882913)) | kalkstein, Wand #bfbcb2 | [Foto](https://commons.wikimedia.org/wiki/File:FrauenfeldTKB.JPG) · Pingelig · CC BY-SA 3.0 · 2012 |
| St. Gallerstrasse 30 (Frauenfeld) | Villa Friedau ([Q29882918](https://www.wikidata.org/wiki/Q29882918)) | putz, Wand #ebe8dd, Läden #3f6b5a | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Friedau_8500_Frauenfeld_1020055.jpg) · Lokolia · CC BY-SA 4.0 · 2017 |
| St. Gallerstrasse 25 (Frauenfeld) | Villa Froschheim ([Q29882920](https://www.wikidata.org/wiki/Q29882920)) | bemalt, Wand #d9d2bf | [Foto](https://commons.wikimedia.org/wiki/File:Frauenfeld_Froschheim.jpg) · Paebi · CC BY-SA 4.0 · 2017 |
| Rheinstrasse 23 (Frauenfeld) | Wohn- und Geschäftshaus Zur Glashalle ([Q29882927](https://www.wikidata.org/wiki/Q29882927)) | putz_glatt, Wand #e8e7e2, Sockel #b8b4a8 | [Foto](https://commons.wikimedia.org/wiki/File:Rheinstrasse_23_in_Frauenfeld.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2018 |
| Franzosenweg 10 (Frauenfeld) | Wohnhaus ([Q29882929](https://www.wikidata.org/wiki/Q29882929)) | modern, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Franzosenweg_10_8500_Frauenfeld_P1020229.jpg) · Lokolia · CC BY-SA 4.0 · 2017 |
| Zürcherstrasse 105 (Frauenfeld) | Wohnhaus ([Q29882931](https://www.wikidata.org/wiki/Q29882931)) | backstein, Wand #d1ad78, Läden #4a6a4a | [Foto](https://commons.wikimedia.org/wiki/File:Z%C3%BCrcherstrasse_105_8500Frauenfeld_P1020183.jpg) · Lokolia · CC BY-SA 4.0 · 2017 |
| Altweg 2 (Frauenfeld) | Wohnhaus ([Q29882937](https://www.wikidata.org/wiki/Q29882937)) | putz, Wand #ebe7da, Läden #2f3a35 | [Foto](https://commons.wikimedia.org/wiki/File:Altweg_2_8500_Frauenfeld_P1020187.jpg) · Lokolia · CC BY-SA 4.0 · 2017 |
| Zürcherstrasse 153 (Frauenfeld) | Wohnhaus Walzmühlekontor ([Q29882940](https://www.wikidata.org/wiki/Q29882940)) | putz, Wand #ebe6d6, Läden #8a4a3a | [Foto](https://commons.wikimedia.org/wiki/File:FrnfldRathausapotheke.JPG) · Pingelig · CC BY-SA 3.0 · 2012 |
| Altweg 23 (Frauenfeld) | Bahnwärterhaus ([Q134013954](https://www.wikidata.org/wiki/Q134013954)) | putz_glatt, Wand #ece5c6 | [Foto](https://commons.wikimedia.org/wiki/File:2023-Frauenfeld-Bahnwaerterhaus.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2023 |
| Oberwiesenstrasse 13 (Frauenfeld) | Wohn- und Geschäftshaus ([Q134078538](https://www.wikidata.org/wiki/Q134078538)) | putz, Wand #e1c78a, Läden #2f7a45 | [Foto](https://commons.wikimedia.org/wiki/File:2023-Frauenfeld-Wohn-und-Geschaeftshaus-Oberwiesenstrasse.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2023 |
| Schulstrasse 4 (Frauenfeld) | Zum Roten Haus ([Q134084545](https://www.wikidata.org/wiki/Q134084545)) | putz, Wand #ecebe6, Sockel #9a9890 | [Foto](https://commons.wikimedia.org/wiki/File:2023-Frauenfeld-zum-Roten-Haus.jpg) · Roland Zumbuehl · CC BY-SA 4.0 · 2023 |
| Oberkirchstrasse 55 (Frauenfeld) | Paritätische Kirche St. Laurenzen mit St. Anna Kapelle und Messmerhaus ([Q29525937](https://www.wikidata.org/wiki/Q29525937)) | kirche, Wand #efeeea | [Foto](https://commons.wikimedia.org/wiki/File:Parit%C3%A4tische_Kirche_St._Laurenzen_mit_St._Anna_Kapelle_061.jpg) · Snoopturtle · CC BY-SA 3.0 · 2011 |
| Oberkirchstrasse 2a (Frauenfeld) | Landsitz Guggenhürli ([Q29882888](https://www.wikidata.org/wiki/Q29882888)) | riegel, Wand #efefea, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:Oberkirchstrasse_2a_8500_Frauenfeld_P1020225.jpg) · Lokolia · CC BY-SA 4.0 · 2017 |
| Schulstrasse 1 (Frauenfeld) | Primarschulhaus Spanner ([Q29882894](https://www.wikidata.org/wiki/Q29882894)) | putz_glatt, Wand #e3b84e | [Foto](https://commons.wikimedia.org/wiki/File:Frauenfeld_Primarschulhaus_Spanner-2400.jpg) · JoachimKohler-HB · CC BY-SA 3.0 · 2013 |
| Ringstrasse 19 (Frauenfeld) | Villa Felsenau ([Q29882916](https://www.wikidata.org/wiki/Q29882916)) | putz_glatt, Wand #e3e2da | [Foto](https://commons.wikimedia.org/wiki/File:Ringstrasse_19_8500_Frauenfeld_P1020213.jpg) · Lokolia · CC BY-SA 4.0 · 2017 |
| Ringstrasse 16 (Frauenfeld) | Villa Sonnenberg ([Q29882921](https://www.wikidata.org/wiki/Q29882921)) | putz_glatt, Wand #e7d3cb | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Sonnenberg_8500_Frauenfeld_1020047.jpg) · Lokolia · CC BY-SA 4.0 · 2017 |
| Staubeggstrasse 20 (Frauenfeld) | Wohnhaus ([Q29882932](https://www.wikidata.org/wiki/Q29882932)) | putz, Wand #d7c6aa | [Foto](https://commons.wikimedia.org/wiki/File:Frauenfeld_Staubeggstr20.jpg) · JoachimKohler-HB · CC BY-SA 3.0 · 2013 |
| Oberkirchstrasse 50 (Frauenfeld) | Wohnhaus ([Q29882939](https://www.wikidata.org/wiki/Q29882939)) | putz, Wand #ece8db, Läden #2f8a45 | [Foto](https://commons.wikimedia.org/wiki/File:Oberkirchstrasse_50-52,_Frauenfeld,_Switzerland,_alternate_view.JPG) · Bgirardot · CC BY-SA 3.0 · 2013 |
| Busskirchstrasse 170 (Rapperswil) | Katholische Kirche St. Martin ([Q11722170](https://www.wikidata.org/wiki/Q11722170)) | kirche, Wand #efefea | [Foto](https://commons.wikimedia.org/wiki/File:Busskirch_-_St._Martin_2011-10-23_14-13-20.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Neue Jonastrasse 72 (Rapperswil) | Altes Zeughaus und Kunstzeughaus ([Q14541537](https://www.wikidata.org/wiki/Q14541537)) | putz, Wand #e0a273, Sockel #b9b5a8 | [Foto](https://commons.wikimedia.org/wiki/File:Altes_Zeughaus_Rapperswil_-_Neue_Jonastrasse_2013-03-22_15-17-03_(P7700).JPG) · Roland zh · CC BY-SA 3.0 · 2013 |
| Werkstrasse 15 (Rapperswil) | Villa Grünfels mit Ökonomiegebäuden ([Q14541555](https://www.wikidata.org/wiki/Q14541555)) | putz_glatt, Wand #ece6d2, Läden #4f6a50 | [Foto](https://commons.wikimedia.org/wiki/File:Jona_(SG)_IMG_7079.JPG) · Roland zh · CC BY-SA 3.0 · 2010 |
| Engelplatz 2 (Rapperswil) | Haus zum Alten Sternen ([Q14544693](https://www.wikidata.org/wiki/Q14544693)) | putz, Wand #d97a66, Läden #e6dfd0 | [Foto](https://commons.wikimedia.org/wiki/File:Engelplatz_(Rapperswil)_2011-04-01_18-01-32_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Herrenberg 40 (Rapperswil) | Breny-Haus und Breny-Turm ([Q14757758](https://www.wikidata.org/wiki/Q14757758)) | putz, Wand #efefea | [Foto](https://commons.wikimedia.org/wiki/File:Rapperswil_-_Stadtmuseum_-_Herrenberg_2012-11-01_14-22-04.JPG) · Roland zh · CC BY-SA 3.0 · 2012 |
| St. Gallerstrasse 40 (Rapperswil) | Gemeindehaus ([Q124811793](https://www.wikidata.org/wiki/Q124811793)) | buero, Wand #d6d5cf | [Foto](https://commons.wikimedia.org/wiki/File:Jona_(SG)_-_Rapperswil-Jona_Stadthaus_2010-10-26_13-15-44_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2010 |
| Herrenberg 44 (Rapperswil) | Bubikerhaus ([Q14541521](https://www.wikidata.org/wiki/Q14541521)) | putz, Wand #efeee9, Läden #8a3a33 | [Foto](https://commons.wikimedia.org/wiki/File:%27Bubikerhaus%27_und_Stadtmuseum_(Breny-Haus)_auf_dem_%27Herrenberg%27_in_Rapperswil_2012-11-01_14-25-07_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2012 |
| Curtiplatz 1 (Rapperswil) | Unteres Curtihaus mit Wandmalereien ([Q14544694](https://www.wikidata.org/wiki/Q14544694)) | bemalt, Wand #e1e0d9 | [Foto](https://commons.wikimedia.org/wiki/File:Curti-Haus_-_Rapperswil_Curti-Platz_2011-08-06_15-17-26_ShiftN2.jpg) · Roland zh · CC BY-SA 3.0 · 2010 |
| Hintergasse 32 (Rapperswil) | Haus Schlossberg ([Q14544695](https://www.wikidata.org/wiki/Q14544695)) | putz, Wand #efeeea, Läden #4f6f86 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Schlossberg_(Rapperswil)_2011-07-27_17-04-08_ShiftN2.jpg) · upload by Roland zh · CC BY-SA 3.0 · 2011 |
| Hintergasse 16 (Rapperswil) | Bleulerhaus ([Q14544938](https://www.wikidata.org/wiki/Q14544938)) | laube, Wand #dcdcd4 | [Foto](https://commons.wikimedia.org/wiki/File:Bleulerhaus_(Rapperswil)_2013-03-22_13-51-04_(P7700).JPG) · Roland zh · CC BY-SA 3.0 · 2013 |
| Hurdnerstrasse 135 (Rapperswil) | Kapelle unserer lieben Frau ([Q29881552](https://www.wikidata.org/wiki/Q29881552)) | kirche, Wand #f0efea | [Foto](https://commons.wikimedia.org/wiki/File:Hurden_-_Kapelle_zu_Ehren_der_heiligsten_Dreieinigkeit_2011-04-01_15-49-22_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Herrenberg 51 (Rapperswil) | Herrenberg 51 ([Q109581858](https://www.wikidata.org/wiki/Q109581858)) | riegel, Wand #efefea | [Foto](https://commons.wikimedia.org/wiki/File:Rapperswil_-_Herrenberg_-_Pfrundh%C3%A4user_2011-02-10_16-54-54_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Herrenberg 53 (Rapperswil) | Herrenberg 53 ([Q109581918](https://www.wikidata.org/wiki/Q109581918)) | riegel, Wand #efefea | [Foto](https://commons.wikimedia.org/wiki/File:Rapperswil_-_Herrenberg_-_Pfrundh%C3%A4user_2011-02-10_16-54-54_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Hurdnerstrasse 137 (Rapperswil) | Hotel Rössli ([Q122969836](https://www.wikidata.org/wiki/Q122969836)) | putz, Wand #ece6d0, Läden #2f3a35 | [Foto](https://commons.wikimedia.org/wiki/File:Hurden_2011-03-03_16-45-50_ShiftN_(cropped).jpg) · Roland zh · CC BY-SA 3.0 · 2011 |

## Livegang 31 (15.12.2026)

- Beide Live-Branches stehen auf d8bde04: 40 Fassaden aus Wikidata-Objekten in Chur, Zug und Baden.
- Geändert sind nur Stildaten (`stil/kantone/*.json`, `media/stil.json`). Kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` mit 3125 Wahrzeichen.
- Live-Test an der Mittleren Gasse in Baden:
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler;
  - Objektdateien mit Status 200;
  - 19 von 20 Luftbildern über den Hintergrundweg.
- Die Ortsanzeige nennt live den neuen Eintrag Mittlere Gasse 3.

## Fassaden aus Wikidata-Objekten, siebte Runde: Chur, Zug, Baden (15.12.2026)

Gleiches Verfahren wie in der sechsten Runde, mit Namensfilter vor dem Ansehen.

- **Suche:** Chur 54, Zug 79, Baden 77 Wikidata-Objekte; 109 Adressen amtlich bestätigt.
- **Zuordnung:** 70 Spielhäuser, davon 10 durch den Namensfilter ausgesondert.
- **Fotos angesehen:** 60. Weggelassen sind 20:
  - Fotos ohne Fassade: Güterwagen, Tafel, Skulptur mit Brunnen, Inschrift, Weinfässer, Friedhof;
  - Luftbilder und Fernsichten (Zuger Altstadt, Krematorium Chur, Konvikt Chur), verdeckte Häuser;
  - Innenhof eines modernen Baus, Fotos im Schatten oder Abendlicht, ein Foto mit Farbstich;
  - eine Kirche aus der Ferne und Häuser, bei denen unklar ist, welches gemeint ist.
- **Farben:** von Auge aus besonnten Teilen abgelesen, genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 40 neue Einträge in 3 Kantonsdateien: Baden 20, Zug 17, Chur 3.
  - Landesweit sind es jetzt 3125 Wahrzeichen auf Spielgebäuden.
  - Gegenüber dem vorherigen Stand: 40 neu, 0 geändert, 0 entfallen.
  - Kein neuer Eintrag hat dasselbe Rechteck wie ein anderer oder überlappt einen mehr als zu 80 %. Eine Teilüberlappung von 33 % gibt es zwischen Zeughausgasse 12 und dem gepflegten Eintrag Herrensitz Münz in Zug.
  - Unverändert 720 automatisch erkannte Kirchen.
  - Alle Kantonsdateien sind nur ergänzt.
- **Sichtprüfung** (lokal, vorher und nachher, Unter Altstadt in Zug und Mittlere Gasse in Baden): 0 Seitenfehler.
  - In Baden nennt die Ortsanzeige den neuen Eintrag Mittlere Gasse 3.
  - In der Zuger Altstadt ist das schmale Hildebrandhaus aus der Prüfhöhe nicht von seinen Nachbarn zu unterscheiden; die Ortsanzeige nennt dort das nahe Rathaus.

| Adresse | Wikidata-Objekt | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Rabengasse 6 (Chur) | Haus Pestalozza ([Q29784627](https://www.wikidata.org/wiki/Q29784627)) | bemalt, Wand #d8d7cf | [Foto](https://commons.wikimedia.org/wiki/File:Chur_Pestalozza_Rabengasse_6.jpg) · Paebi · CC BY-SA 4.0 · 2017 |
| Reichsgasse 25 (Chur) | Haus Planaterra ([Q1455488](https://www.wikidata.org/wiki/Q1455488)) | putz, Wand #efefea | [Foto](https://commons.wikimedia.org/wiki/File:Planaterra_Ecke.jpg) · Parpan05 · CC BY-SA 3.0 · 2010 |
| Masanserstrasse 40 (Chur) | Villa Zambail ([Q29784664](https://www.wikidata.org/wiki/Q29784664)) | putz_glatt, Wand #e6d48f, Läden #e6e6e0, Sockel #a9a59a | [Foto](https://commons.wikimedia.org/wiki/File:ChurMasanserStr40.jpg) · Global Fish · CC BY-SA 4.0 · 2025 |
| Gubelstrasse 22 (Zug) | Ehemaliges Verwaltungsgebäude der Landis & Gyr ([Q136290468](https://www.wikidata.org/wiki/Q136290468)) | buero, Wand #e3d8b6 | [Foto](https://commons.wikimedia.org/wiki/File:Zug_Siemens_5_(cropped).jpg) · Schulerst · CC BY-SA 3.0 · 2011 |
| Zählerweg 3 (Zug) | Ehemaliger Fabrikbau der Landis & Gyr ([Q136290747](https://www.wikidata.org/wiki/Q136290747)) | buero, Wand #e6dfc3 | [Foto](https://commons.wikimedia.org/wiki/File:Zug_Siemens_4.jpg) · Schulerst · CC BY-SA 3.0 · 2011 |
| St.-Oswalds-Gasse 21 (Zug) | Bibliothek Zug ([Q856475](https://www.wikidata.org/wiki/Q856475)) | putz, Wand #e7e3d4, Sockel #c3bfb3 | [Foto](https://commons.wikimedia.org/wiki/File:Zug_Oswaldsgasse_21.JPG) · Paebi · CC BY-SA 3.0 · 2014 |
| Hofstrasse 20 (Zug) | Athene ([Q29931446](https://www.wikidata.org/wiki/Q29931446)) | putz_glatt, Wand #e3dde3, Läden #45594f, Sockel #cbc6b6 | [Foto](https://commons.wikimedia.org/wiki/File:Zug_Hofstr_20.JPG) · Paebi · CC BY-SA 3.0 · 2014 |
| Kolinplatz 11 (Zug) | Gasthof Ochsen ([Q29931611](https://www.wikidata.org/wiki/Q29931611)) | putz, Wand #e8cec7 | [Foto](https://commons.wikimedia.org/wiki/File:Zug_Ochsen.JPG) · Paebi · CC BY-SA 3.0 · 2014 |
| St.-Oswalds-Gasse 15 (Zug) | Haus St. Petrus Claver-Sodalität ([Q29931698](https://www.wikidata.org/wiki/Q29931698)) | putz, Wand #e7dcb6, Läden #5e5a50, Sockel #c9c1a8 | [Foto](https://commons.wikimedia.org/wiki/File:Zug_Oswaldsgasse_15-17.JPG) · Paebi · CC BY-SA 3.0 · 2014 |
| Zeughausgasse 12 (Zug) | Herrensitz Münz mit Gloriettli ([Q29931727](https://www.wikidata.org/wiki/Q29931727)) | bemalt, Wand #e8e0c5, Läden #3d5a45 | [Foto](https://commons.wikimedia.org/wiki/File:Zug_Untere_M%C3%BCnz.JPG) · Paebi · CC BY-SA 3.0 · 2014 |
| Chamerstrasse 22 (Zug) | Platanenhof (um 1830) ([Q29932210](https://www.wikidata.org/wiki/Q29932210)) | putz_glatt, Wand #ecd2d0, Läden #d4d2cc, Sockel #c9c4b7 | [Foto](https://commons.wikimedia.org/wiki/File:Zug_Chamerstr_22.JPG) · Paebi · CC BY-SA 4.0 · 2015 |
| Chamerstrasse 33 (Zug) | St. Annen-Asyl ([Q29932271](https://www.wikidata.org/wiki/Q29932271)) | putz, Wand #ead98a, Läden #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Zug_Chamerstr_33.JPG) · Paebi · CC BY-SA 4.0 · 2015 |
| St.-Oswalds-Gasse 20 (Zug) | Stadtbauamt, St. Oswaldgasse (ehemalige Lateinschule, 1712) ([Q29932305](https://www.wikidata.org/wiki/Q29932305)) | putz, Wand #efeeea | [Foto](https://commons.wikimedia.org/wiki/File:Zug_Oswaldsgasse_20.JPG) · Paebi · CC BY-SA 3.0 · 2014 |
| Hofstrasse 13 (Zug) | Theilerhaus ([Q29932333](https://www.wikidata.org/wiki/Q29932333)) | backstein, Wand #d2bd94 | [Foto](https://commons.wikimedia.org/wiki/File:Theilerhaus,_Zug.jpg) · Elena Ternovaja · CC BY-SA 3.0 · 2023 |
| Artherstrasse 6 (Zug) | Villa Unterer Frauenstein ([Q29932391](https://www.wikidata.org/wiki/Q29932391)) | putz, Wand #efeee9, Läden #8e9296 | [Foto](https://commons.wikimedia.org/wiki/File:Zug_Artherstr_6_(cropped).JPG) · Paebi · CC BY-SA 4.0 · 2015 |
| Bahnhofstrasse 1 (Zug) | Zuger Kantonalbank ([Q29932431](https://www.wikidata.org/wiki/Q29932431)) | buero, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Zug_Kantonalbank.jpg) · Paebi · CC BY-SA 4.0 · 2016 |
| Neugasse 27 (Zug) | Lohri-Haus ([Q42107080](https://www.wikidata.org/wiki/Q42107080)) | putz_glatt, Wand #e9e4d6, Sockel #c3b9a1 | [Foto](https://commons.wikimedia.org/wiki/File:Lohri-Haus_in_Zug_ZG,_Schweiz_-_2016.jpg) · LohriPR · CC BY-SA 4.0 · 2016 |
| Unter Altstadt 6 (Zug) | Hildebrandhaus ([Q107477640](https://www.wikidata.org/wiki/Q107477640)) | altstadt, Wand #d6837a, Läden #2f6b4a | [Foto](https://commons.wikimedia.org/wiki/File:Zug_Unt_Altstadt_6.JPG) · Paebi · CC BY-SA 3.0 · 2014 |
| Oberwiler Kirchweg 4 (Zug) | Villa Hongkong ([Q120490800](https://www.wikidata.org/wiki/Q120490800)) | putz, Wand #efeeea | [Foto](https://commons.wikimedia.org/wiki/File:Zug_Oberwiler_Kirchweg_4.JPG) · Paebi · CC BY-SA 4.0 · 2015 |
| Ober Altstadt 20 (Zug) | Waschhaus zum Löchli ([Q136298559](https://www.wikidata.org/wiki/Q136298559)) | putz, Wand #efeee9, Läden #b9bcbc | [Foto](https://commons.wikimedia.org/wiki/File:Zug_Ob_Altstadt_20.JPG) · Paebi · CC BY-SA 3.0 · 2014 |
| Bäderstrasse 34 (Baden) | Hotel Ochsen ([Q29575475](https://www.wikidata.org/wiki/Q29575475)) | putz, Wand #a6ab9a, Läden #a9ae9f | [Foto](https://commons.wikimedia.org/wiki/File:Hotel_Ochsen.JPG) · Joeschti · CC BY-SA 3.0 · 2013 |
| Limmatpromenade 26 (Baden) | Inhalatorium mit Anbau ([Q29575479](https://www.wikidata.org/wiki/Q29575479)) | putz_glatt, Wand #d2d0c4 | [Foto](https://commons.wikimedia.org/wiki/File:Baden_Inhalatorium_20130707_2.jpg) · Harubaba · CC BY-SA 3.0 · 2013 |
| Hertensteinstrasse 42 (Baden) | Spital-Trotte ([Q29575974](https://www.wikidata.org/wiki/Q29575974)) | putz, Wand #efefea | [Foto](https://commons.wikimedia.org/wiki/File:Ennetbaden_01.jpg) · Badener · CC BY-SA 3.0 · 2013 |
| Weite Gasse 13 (Baden) | Bernerhaus ([Q824623](https://www.wikidata.org/wiki/Q824623)) | putz, Wand #efeeea | [Foto](https://commons.wikimedia.org/wiki/File:Bernerhaus_in_Baden_(2021).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2021 |
| Ländliweg 5 (Baden) | Villa Boveri ([Q15852895](https://www.wikidata.org/wiki/Q15852895)) | stein, Wand #d6d0bc | [Foto](https://commons.wikimedia.org/wiki/File:20120928_Villa-Boveri_03.jpg) · Hans Rudolf Baumann, Baden (Switzerland) · CC BY-SA 3.0 · 2012 |
| Mittlere Gasse 3 (Baden) | Restaurant «Paradies» ([Q19362294](https://www.wikidata.org/wiki/Q19362294)) | altstadt, Wand #d38e6c | [Foto](https://commons.wikimedia.org/wiki/File:20120921_Zunfthaus_Paradies_Baden-Schweiz.jpg) · Hans Rudolf Baumann, Baden (Switzerland) · CC BY-SA 3.0 · 2012 |
| Mellingerstrasse 19 (Baden) | Stadtbibliothek Baden ([Q25162956](https://www.wikidata.org/wiki/Q25162956)) | putz, Wand #e3cf91, Läden #2f5d3f, Sockel #c1b8a3 | [Foto](https://commons.wikimedia.org/wiki/File:Stadtbibliothek_Baden.jpg) · Dominik Golob · CC BY-SA 3.0 · 2013 |
| Weite Gasse 23 (Baden) | Gasthaus zur Rose ([Q29575447](https://www.wikidata.org/wiki/Q29575447)) | altstadt_laeden, Wand #efeeea, Sockel #d6b04a | [Foto](https://commons.wikimedia.org/wiki/File:Wirtschaft_zur_Rose_in_Baden_(2021).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2021 |
| Obere Gasse 29 (Baden) | Haus "Zum Schellen" ([Q29575506](https://www.wikidata.org/wiki/Q29575506)) | altstadt, Wand #e3b5a4, Läden #3a6b4a | [Foto](https://commons.wikimedia.org/wiki/File:Obere_Gasse_29_(Zum_Schellen)_in_Baden.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2021 |
| Ländliweg 3 (Baden) | Primarschulhaus Dorer und Füchslin ([Q29575511](https://www.wikidata.org/wiki/Q29575511)) | putz, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Primarschulhaus_Dorer_und_Fuechslin.jpg) · Cmdr Zod · CC BY-SA 3.0 · 2013 |
| Chlosterbrüel 1 (Baden) | Kosthäuser der ehemaligen Baumwollspinnerei ([Q29581378](https://www.wikidata.org/wiki/Q29581378)) | putz, Wand #e6cfa5, Läden #2f5d3f | [Foto](https://commons.wikimedia.org/wiki/File:Wettingen_Kosth%C3%A4user_Bahnhofstrasse_02.jpg) · Badener · CC BY-SA 3.0 · 2012 |
| St. Niklausstiege 2 (Baden) | Sankt Niklausstiege 2 ([Q116212809](https://www.wikidata.org/wiki/Q116212809)) | putz, Wand #c6a35c, Läden #6a3a2c | [Foto](https://commons.wikimedia.org/wiki/File:Baden_Niklausstiege_20130927_7.jpg) · Harubaba · CC BY-SA 3.0 · 2013 |
| Parkstrasse 17 (Baden) | Synagoge Baden ([Q14565142](https://www.wikidata.org/wiki/Q14565142)) | putz, Wand #d8b85c | [Foto](https://commons.wikimedia.org/wiki/File:20120923_Synagoge_4.jpg) · Hans Rudolf Baumann, Baden (Switzerland) · CC BY-SA 3.0 · 2012 |
| Haselstrasse 15 (Baden) | Regionalwerke Baden (Ehemalige Städtische Werke) ([Q19362293](https://www.wikidata.org/wiki/Q19362293)) | buero, Wand #d2d2cd | [Foto](https://commons.wikimedia.org/wiki/File:20120928_Regionalwerke-Baden_Hinterseite_3.jpg) · Hans Rudolf Baumann, Baden (Switzerland) · CC BY-SA 3.0 · 2012 |
| Im Roggebode 19 (Baden) | Elektromuseum ([Q25388543](https://www.wikidata.org/wiki/Q25388543)) | putz_glatt, Wand #e6e2d3 | [Foto](https://commons.wikimedia.org/wiki/File:Elektromuseum_der_Regionalwerke_AG_Baden.jpg) · Andreas Doessegger · CC BY-SA 3.0 · 2016 |
| Schmiedestrasse 1 (Baden) | Alte Schmiede ABB Fabrikareal ([Q29575381](https://www.wikidata.org/wiki/Q29575381)) | backstein, Wand #9e4c38, Sockel #d8d4c6 | [Foto](https://commons.wikimedia.org/wiki/File:Alte_Schmiede_Baden.jpg) · EpsilonEridani · CC BY-SA 4.0 · 2019 |
| Haselstrasse 16 (Baden) | Hochspannungslabor ([Q29575466](https://www.wikidata.org/wiki/Q29575466)) | kalkstein, Wand #d9d3c3 | [Foto](https://commons.wikimedia.org/wiki/File:Former_High_Voltage_Lab_Baden.jpg) · EpsilonEridani · CC BY-SA 4.0 · 2019 |
| Kronengasse 2 (Baden) | Hotel Krone ([Q29575473](https://www.wikidata.org/wiki/Q29575473)) | riegel, Wand #efefea | [Foto](https://commons.wikimedia.org/wiki/File:Baden_-_Kronengasse_-_Untere_Halde_2010-05-24_14-41-52_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2010 |
| Untere Halde 4 (Baden) | Zum Affenwagen ([Q29575601](https://www.wikidata.org/wiki/Q29575601)) | altstadt, Wand #9e4a45, Sockel #c9bea0 | [Foto](https://commons.wikimedia.org/wiki/File:2022-12-05_15-00-13-Bearbeitet.jpg) · Wekratz · CC BY-SA 4.0 · 2022 |
| Kronengasse 11 (Baden) | Zum Schwambet ([Q29575608](https://www.wikidata.org/wiki/Q29575608)) | altstadt, Wand #e3e2dc, Läden #4a3a30 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Schwambet_Baden.jpg) · Patrick Nouhailler's… · CC BY-SA 3.0 · 2016 |

## Livegang 30 (15.12.2026)

- Beide Live-Branches stehen auf 4238cad: 106 Fassaden aus Wikidata-Objekten in Winterthur.
- Geändert sind nur Stildaten (`stil/kantone/zh.json`, `media/stil.json`). Kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` mit 3085 Wahrzeichen.
- Live-Test an der Feldstrasse in Winterthur-Veltheim:
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler;
  - Objektdateien mit Status 200;
  - 17 von 18 Luftbildern über den Hintergrundweg.
- Das Restaurant Konkordia erscheint live orange.

## Fassaden aus Wikidata-Objekten, sechste Runde: Winterthur (15.12.2026)

Gleiches Verfahren wie in den ersten fünf Runden. Neu ist ein Vorfilter nach dem Wikidata-Namen: Objekte, die schon dem Namen nach kein Haus sind (Stolpersteine, Friedhöfe, Sammlungen, Archive, Brunnen, Denkmäler, Skulpturen, Gärten), werden vor dem Ansehen ausgesondert. Zudem überspringt das Eintragswerkzeug Adressen, die schon einen gleichnamigen Eintrag im Umkreis von 150 m haben.

- **Suche:** 426 Wikidata-Objekte, 249 mit freiem Bild, 213 Adressen amtlich bestätigt.
- **Zuordnung:** 172 Spielhäuser, davon 19 durch den Namensfilter ausgesondert.
- **Fotos angesehen:** 153. Weggelassen sind 41:
  - Luftbilder, Häuserzeilen, verdeckte Häuser und Gebäude, die das Spielhaus kaum treffen (Buswartehäuschen, Bunker, Wasserkraftanlagen);
  - Häuser aus zwei gleich starken Bauweisen (halb Riegel, halb Holz);
  - Fotos im Abendlicht, ein Wandbild statt der Fassade;
  - Fotos, bei denen unklar ist, welches von zwei Wikidata-Objekten gezeigt wird (Marktgasse 24 und Stadthausstrasse 61);
  - Obergasse 27 und 29: dasselbe Foto wie Marktgasse 7 (Haus zum Steineck), nur der erste Eintrag ist übernommen.
- **Nicht eingetragen oder zurückgenommen:**
  - Technikumstrasse 9, Steinberggasse 25 und Obergasse 11: Sie haben schon Einträge aus einer früheren Commons-Runde.
  - Hermann-Götz-Strasse 21 (Nebengebäude), Oberseenerstrasse 124 und Marktgasse 15: Sie liegen auf demselben Spielhaus wie ein anderer neuer Eintrag.
  - Leimeneggstrasse 45: Das Doppelhaus hat dasselbe Rechteck wie Nr. 43.
- **Farben:** von Auge aus besonnten Teilen abgelesen, genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 106 neue Einträge in der Zürcher Kantonsdatei.
  - Landesweit sind es jetzt 3085 Wahrzeichen auf Spielgebäuden.
  - Gegenüber dem vorherigen Stand: 106 neu, 0 geändert, 0 entfallen.
  - Kein neuer Eintrag hat dasselbe Rechteck wie ein anderer oder überlappt einen mehr als zu 80 %. Teilüberlappungen bis 50 % gibt es bei Doppel- und Nachbarhäusern (Bachtelstrasse, Oberseenerstrasse, Werdstrasse, Werkstrasse, Oberer Deutweg/Hörnlistrasse).
  - Unverändert 720 automatisch erkannte Kirchen.
  - Die Kantonsdatei ist nur ergänzt.
- **Sichtprüfung** (lokal, vorher und nachher, Feldstrasse und Neustadtgasse): 0 Seitenfehler.
  - Das Restaurant Konkordia an der Feldstrasse 2 erscheint jetzt orange, die Kirche Veltheim weiss.
  - An der Neustadtgasse nennt die Ortsanzeige den neuen Eintrag Nr. 11.

| Adresse | Wikidata-Objekt | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| St.-Georgen-Strasse 5 (Winterthur) | Haus zur Pflanzschule ([Q29933290](https://www.wikidata.org/wiki/Q29933290)) | putz, Wand #e6cbb6, Läden #8a8a7a | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zur_Pflanzschule,_Winterthur_IMG_1646.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2016 |
| Tösstalstrasse 19 (Winterthur) | Haus zur Platane (mit Wandmalerei) ([Q29933291](https://www.wikidata.org/wiki/Q29933291)) | putz_glatt, Wand #e9e8e3, Läden #93a395, Sockel #a9a8a2 | [Foto](https://commons.wikimedia.org/wiki/File:Winterthur,_T%C3%B6sstalstrasse_19.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2016 |
| Liebestrasse 3 (Winterthur) | Reformiertes Kirchgemeindehaus ([Q29933307](https://www.wikidata.org/wiki/Q29933307)) | putz, Wand #c2b392, Sockel #d8d2c4 | [Foto](https://commons.wikimedia.org/wiki/File:Kirchgemeinde-_und_Kongresshaus_Liebestrasse_in_Winterthur.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2015 |
| Römerstrasse 36 (Winterthur) | Villa Jung («Jungheim») ([Q29933481](https://www.wikidata.org/wiki/Q29933481)) | backstein, Wand #b45a43 | [Foto](https://commons.wikimedia.org/wiki/File:R%C3%B6merstrasse_36_in_Winterthur.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2017 |
| Museumstrasse 56 (Winterthur) | Villa Sulzberg ([Q29933487](https://www.wikidata.org/wiki/Q29933487)) | putz, Wand #efede7, Läden #5f6f7a | [Foto](https://commons.wikimedia.org/wiki/File:Villa_%22zum_Sulzberg%22,_Winterthur.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Museumstrasse 60 (Winterthur) | Villa Sträuli ([Q66741901](https://www.wikidata.org/wiki/Q66741901)) | putz, Wand #d7c7a2, Läden #4a6a50 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Str%C3%A4uli_in_Winterthur.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Neustadtgasse 18a (Winterthur) | Haus Neustadtgasse 18a ([Q73561598](https://www.wikidata.org/wiki/Q73561598)) | putz, Wand #e8e5dc, Läden #2f6b45 | [Foto](https://commons.wikimedia.org/wiki/File:Kleinstes_Haus_von_Winterthur.jpg) · Thomas Vogt from Paderborn, Deutschland · CC BY-SA 2.0 · 2018 |
| Römerstrasse 23 (Winterthur) | Villa Neue Rosenau ([Q123169933](https://www.wikidata.org/wiki/Q123169933)) | backstein, Wand #b85c43 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_%22Junge_Rosenau%22_-_Winterthur.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2021 |
| Hermann-Götz-Strasse 21 (Winterthur) | Villa Keller-Egg ([Q123309326](https://www.wikidata.org/wiki/Q123309326)) | putz_glatt, Wand #e2e3e0, Läden #2f4f5a, Sockel #bdbcb4 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Keller-Egg.jpg) · Fundriver · CC BY-SA 3.0 ch · 2020 |
| Trollstrasse 21 (Winterthur) | Ensemble Villa Bühler-Egg, Orangerie- und Ateliergebäude ([Q123309763](https://www.wikidata.org/wiki/Q123309763)) | backstein, Wand #d39a84, Sockel #bab8b0 | [Foto](https://commons.wikimedia.org/wiki/File:Winterthur,_Trollstrasse_21_-20151009-IMG_1117.JPG) · JoachimKohler-HB · CC BY-SA 4.0 · 2015 |
| Felsenhofstrasse 8 (Winterthur) | Kirche Veltheim ([Q29933469](https://www.wikidata.org/wiki/Q29933469)) | kirche, Wand #efefea | [Foto](https://commons.wikimedia.org/wiki/File:Kirchturm_Reformierte_Kirche_Veltheim.jpg) · Fundriver · CC BY-SA 3.0 ch · 2020 |
| Feldstrasse 2 (Winterthur) | Restaurant Konkordia ([Q98940056](https://www.wikidata.org/wiki/Q98940056)) | putz, Wand #e3922f, Läden #8f9693 | [Foto](https://commons.wikimedia.org/wiki/File:Restaurant_Konkordia.jpg) · Fundriver · CC BY-SA 3.0 ch · 2020 |
| Trottenstrasse 5 (Winterthur) | Burg-Haus ([Q98940072](https://www.wikidata.org/wiki/Q98940072)) | riegel_dunkel, Wand #efeee9 | [Foto](https://commons.wikimedia.org/wiki/File:Burg-Haus.jpg) · Fundriver · CC BY-SA 3.0 ch · 2020 |
| Breitestrasse 18 (Winterthur) | Seilerei Kislig ([Q108870453](https://www.wikidata.org/wiki/Q108870453)) | holz_hell, Wand #dfe1e0, Läden #a9454a | [Foto](https://commons.wikimedia.org/wiki/File:BreitestrVituduriIII.jpg) · Abderitestatos · CC BY 3.0 · 2012 |
| Sommerhaldenstrasse 2 (Winterthur) | Siedlung Sommerhalde ([Q116982929](https://www.wikidata.org/wiki/Q116982929)) | putz, Wand #edece7, Läden #4c4a44 | [Foto](https://commons.wikimedia.org/wiki/File:Siedlung_Rosenberg.jpg) · Fundriver · CC BY-SA 3.0 ch · 2020 |
| Rütihofstrasse 3 (Winterthur) | Chalet-Siedlung ([Q117029097](https://www.wikidata.org/wiki/Q117029097)) | holz_dunkel, Wand #6a3a2c, Läden #c8423f | [Foto](https://commons.wikimedia.org/wiki/File:Chalet-Siedlung,_Winterthur.jpg) · Rudolf H. Boettcher · CC BY-SA 4.0 · 2023 |
| Eidbergstrasse 30a (Winterthur) | Eidbergstrasse 30a ([Q123169957](https://www.wikidata.org/wiki/Q123169957)) | putz, Wand #efeee9, Läden #8e3f36 | [Foto](https://commons.wikimedia.org/wiki/File:Winterthur-Eidbergstrasse-30a-30b.jpg) · Seenpferd · CC BY-SA 4.0 · 2018 |
| Bachtelstrasse 92 (Winterthur) | Bachtelstrasse 92 ([Q123169990](https://www.wikidata.org/wiki/Q123169990)) | riegel, Wand #ece9df | [Foto](https://commons.wikimedia.org/wiki/File:Bauernhaus_Bachtelstrasse_90-96.jpg) · Fundriver · CC BY-SA 3.0 ch · 2020 |
| Oberseenerstrasse 126 (Winterthur) | Oberseenerstrasse 126 ([Q123170007](https://www.wikidata.org/wiki/Q123170007)) | putz, Wand #ebe9e1, Läden #3f7a55 | [Foto](https://commons.wikimedia.org/wiki/File:Oberseenerstrasse_124-126.JPG) · User:Fundriver · CC BY-SA 3.0 ch · 2017 |
| Oberseenerstrasse 114 (Winterthur) | Oberseenerstrasse 114 ([Q123170130](https://www.wikidata.org/wiki/Q123170130)) | riegel_dunkel, Wand #efeee9 | [Foto](https://commons.wikimedia.org/wiki/File:Oberseenerstrasse_114.JPG) · User:Fundriver · CC BY-SA 3.0 ch · 2017 |
| Eschenbergstrasse 1 (Winterthur) | Restaurant Eschenberg ([Q123309167](https://www.wikidata.org/wiki/Q123309167)) | holz_dunkel, Wand #7a5038 | [Foto](https://commons.wikimedia.org/wiki/File:Wirtschaft_Eschenberg.JPG) · Fundriver · CC BY-SA 3.0 ch · 2016 |
| Hochwachtstrasse 22 (Winterthur) | Ensemble Sonnenberg, Nebengebäude ([Q123309576](https://www.wikidata.org/wiki/Q123309576)) | backstein, Wand #c9a066, Läden #3d7a48 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Sonnenberg_-_Nebengeb%C3%A4ude.jpg) · Fundriver · CC BY-SA 3.0 ch · 2020 |
| Trottenstrasse 1 (Winterthur) | Bibliothek Veltheim ([Q132854104](https://www.wikidata.org/wiki/Q132854104)) | riegel, Wand #efeee9, Läden #b83a3c | [Foto](https://commons.wikimedia.org/wiki/File:Bibliothek-Veltheim-Winterthur.jpg) · Vatragora · CC BY-SA 4.0 · 2025 |
| Hegifeldstrasse 125 (Winterthur) | Schloss Hegi ([Q2241497](https://www.wikidata.org/wiki/Q2241497)) | putz, Wand #e2ddce, Läden #b5423a | [Foto](https://commons.wikimedia.org/wiki/File:Schloss_Hegi_Westseite2.JPG) · Adrian Michael · CC BY-SA 3.0 · 2012 |
| Oberseenerstrasse 113 (Winterthur) | Oberseenerstrasse 113 ([Q123169962](https://www.wikidata.org/wiki/Q123169962)) | riegel_dunkel, Wand #efeee9 | [Foto](https://commons.wikimedia.org/wiki/File:Oberseenerstrasse_111-113.JPG) · User:Fundriver · CC BY-SA 3.0 ch · 2017 |
| Oberseenerstrasse 111 (Winterthur) | Oberseenerstrasse 111 ([Q123170006](https://www.wikidata.org/wiki/Q123170006)) | riegel_dunkel, Wand #efeee9 | [Foto](https://commons.wikimedia.org/wiki/File:Oberseenerstrasse_111-113.JPG) · User:Fundriver · CC BY-SA 3.0 ch · 2017 |
| Steinackerweg 2 (Winterthur) | Freitaghaus ([Q123170255](https://www.wikidata.org/wiki/Q123170255)) | riegel, Wand #eeede8, Läden #2f5d3d | [Foto](https://commons.wikimedia.org/wiki/File:Freitaghaus.JPG) · User:Fundriver · CC BY-SA 3.0 ch · 2017 |
| Hegifeldstrasse 6 (Winterthur) | Mittlere Mühle, ehemaliges Lehrlingsheim Sulzer (Hegifeldstrasse 6) ([Q123170257](https://www.wikidata.org/wiki/Q123170257)) | putz, Wand #efefea, Läden #2f6b45 | [Foto](https://commons.wikimedia.org/wiki/File:Mittlere_M%C3%BChle_Hegi_-_Lehrlingsheim_Vorderseite.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Hegifeldstrasse 6a (Winterthur) | Mittlere Mühle, Ökonomiegebäude (Hegifeldstrasse 6a) ([Q123170295](https://www.wikidata.org/wiki/Q123170295)) | holz_hell, Wand #c99b5a, Läden #2f6b55 | [Foto](https://commons.wikimedia.org/wiki/File:Mittlere_M%C3%BChle_Hegi_-_%C3%96konomiegeb%C3%A4ude.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Werdstrasse 9 (Winterthur) | Werdstrasse 9 ([Q123170296](https://www.wikidata.org/wiki/Q123170296)) | putz, Wand #ecebe6, Läden #2f6b45 | [Foto](https://commons.wikimedia.org/wiki/File:Werdstrasse_9-13.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Werdstrasse 11 (Winterthur) | Werdstrasse 11 ([Q123170297](https://www.wikidata.org/wiki/Q123170297)) | putz, Wand #ecebe6, Läden #2f6b45 | [Foto](https://commons.wikimedia.org/wiki/File:Werdstrasse_9-13.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Frauenfelderstrasse 25 (Winterthur) | Bahnhof Oberwinterthur, Aufnahmegebäude ([Q123309362](https://www.wikidata.org/wiki/Q123309362)) | putz, Wand #e6d2a8, Läden #9a4a3c | [Foto](https://commons.wikimedia.org/wiki/File:Bahnhof_Oberwinterthur_-_Gleisseite.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Tösstalstrasse 266 (Winterthur) | Ref. Kirchenensemble Seen, Pfarrhaus ([Q123309363](https://www.wikidata.org/wiki/Q123309363)) | putz, Wand #e8d2bd, Läden #8e9c90 | [Foto](https://commons.wikimedia.org/wiki/File:Winterthur-Seen-Reformiertes-Pfarrhaus-2018.jpg) · Seenpferd · CC BY-SA 4.0 · 2018 |
| Mettlenstrasse 19 (Winterthur) | Transformatorenstation Mettlenstrasse 19.1 ([Q123309364](https://www.wikidata.org/wiki/Q123309364)) | backstein, Wand #d2be8a | [Foto](https://commons.wikimedia.org/wiki/File:Trafostation_Winterthur_Mettlenstrasse.JPG) · Fundriver · CC BY-SA 3.0 ch · 2018 |
| Rychenbergstrasse 110 (Winterthur) | Kantonsschule Rychenberg ([Q1728126](https://www.wikidata.org/wiki/Q1728126)) | modern, Wand #cfd2d0 | [Foto](https://commons.wikimedia.org/wiki/File:Winterthur_Kantonsschule_Rychenberg_Hauptgebaeude_nah.jpg) · Wintiknipser · CC BY-SA 4.0 · 2016 |
| Rychenbergstrasse 94 (Winterthur) | Villa Rychenberg ([Q29933304](https://www.wikidata.org/wiki/Q29933304)) | backstein, Wand #d9a66f, Sockel #c9c5b8 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Rychenberg,_Winterthur.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2018 |
| Rychenbergstrasse 135 (Winterthur) | Rychenbergtrotte mit Trottbaum ([Q29933309](https://www.wikidata.org/wiki/Q29933309)) | putz, Wand #e3cf8f, Läden #4f7a4a, Sockel #cbc6b6 | [Foto](https://commons.wikimedia.org/wiki/File:Rychenbergtrotte_Winterthur.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2018 |
| Hermannstrasse 4 (Winterthur) | Hermannstrasse 4 (Siedlung Mühlebrücke) ([Q123169930](https://www.wikidata.org/wiki/Q123169930)) | backstein, Wand #c7a271, Läden #3f8a45 | [Foto](https://commons.wikimedia.org/wiki/File:HermannstrVituduriI.jpg) · Abderitestatos · CC BY 3.0 · 2011 |
| Mühlebrückestrasse 17 (Winterthur) | Mühlebrückestrasse 17, Waschhaus (Arbeitersiedlung Geiselweid) ([Q123170279](https://www.wikidata.org/wiki/Q123170279)) | backstein, Wand #d3c196 | [Foto](https://commons.wikimedia.org/wiki/File:MuehlebrueckestrVituduriI.jpg) · Abderitestatos · CC BY 3.0 · 2011 |
| Römerstrasse 18 (Winterthur) | Villa Fehlmann ([Q123172004](https://www.wikidata.org/wiki/Q123172004)) | putz, Wand #e2e0d5, Läden #3a5a45 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Fehlmann,_R%C3%B6merstr._18,_Winterthur.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2015 |
| General-Guisan-Strasse 35 (Winterthur) | Haus zum Platanenhof ([Q123172009](https://www.wikidata.org/wiki/Q123172009)) | putz_glatt, Wand #d7dde3, Läden #3d4f63, Sockel #c9c3b4 | [Foto](https://commons.wikimedia.org/wiki/File:General-Guisan-Strasse_35-37_%22Platanenhof%22_in_Winterthur.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2021 |
| Rychenbergstrasse 120 (Winterthur) | Kantonsschule Rychenberg, Aula ([Q123309165](https://www.wikidata.org/wiki/Q123309165)) | modern, Wand #e4e4e1 | [Foto](https://commons.wikimedia.org/wiki/File:Winterthur_Kantonsschule_Rychenberg_Aula.jpg) · Wintiknipser · CC BY-SA 4.0 · 2016 |
| Römerstrasse 6 (Winterthur) | Ensemble Museum Lindengut, Ehem. Gärtnerhaus ([Q123309416](https://www.wikidata.org/wiki/Q123309416)) | putz, Wand #e7e4dc, Läden #d6d3c9 | [Foto](https://commons.wikimedia.org/wiki/File:G%C3%A4rtnerhaus_Lindengut_Winterthur.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2021 |
| Leesteig 3 (Winterthur) | Ensemble Villa Bühlhalde, Gerätehaus ([Q123309451](https://www.wikidata.org/wiki/Q123309451)) | riegel, Wand #e1c27e, Läden #7a4a35 | [Foto](https://commons.wikimedia.org/wiki/File:Ger%C3%A4tehaus_Villa_B%C3%BChlhalde_Winterthur.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2018 |
| Adlerstrasse 15 (Winterthur) | Ensemble Museum Lindengut, Ehem. Kutscherhaus ([Q123309676](https://www.wikidata.org/wiki/Q123309676)) | putz, Wand #e8e6e0, Läden #b3b8b0 | [Foto](https://commons.wikimedia.org/wiki/File:Lindengut,_Kutscherhaus_(2016).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2016 |
| Römerstrasse 38 (Winterthur) | Geschäftshaus Swica ([Q123309703](https://www.wikidata.org/wiki/Q123309703)) | buero, Wand #5a5856 | [Foto](https://commons.wikimedia.org/wiki/File:SWICA_-_R%C3%B6merstr._38_in_Winterthur.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2021 |
| Wülflingerstrasse 214 (Winterthur) | Schloss Wülflingen ([Q1296500](https://www.wikidata.org/wiki/Q1296500)) | putz, Wand #efefea, Läden #2f5d3f | [Foto](https://commons.wikimedia.org/wiki/File:Winterthur_-_Schloss_W%C3%BClflingen_mit_Waschhaus_und_Scheune,_W%C3%BClflingerstrasse_214_2011-09-11_14-59-50.JPG) · Roland zh · CC BY-SA 3.0 · 2011 |
| Wülflingerstrasse 181 (Winterthur) | Katholische Kirche St. Laurentius ([Q15848574](https://www.wikidata.org/wiki/Q15848574)) | kirche, Wand #a65a43 | [Foto](https://commons.wikimedia.org/wiki/File:Laurentius_Winterthur-W%C3%BClflingen_aussen.JPG) · Charly Bernasconi · CC BY-SA 3.0 · 2013 |
| Heiligbergstrasse 50 (Winterthur) | Villa Frohberg ([Q29933476](https://www.wikidata.org/wiki/Q29933476)) | sandstein, Wand #d8c8a2 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Frohberg,_Winterthur.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2017 |
| Oberdorfstrasse 50 (Winterthur) | Reformiertes Pfarrhaus Wülflingen ([Q123309643](https://www.wikidata.org/wiki/Q123309643)) | riegel, Wand #efefea, Läden #2f6b45 | [Foto](https://commons.wikimedia.org/wiki/File:Reformiertes_Pfarrhaus_W%C3%BClflingen_von_S%C3%BCdosten.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Zeughausstrasse 65 (Winterthur) | Mehrzweckanlage Teuchelweiher, Waaghäuschen ([Q123309220](https://www.wikidata.org/wiki/Q123309220)) | holz_dunkel, Wand #9a3a35 | [Foto](https://commons.wikimedia.org/wiki/File:Mehrzweckanlage_Teuchelweiher_-_Waagh%C3%A4uschen.jpg) · Fundriver · CC BY-SA 3.0 ch · 2020 |
| Obermühlestrasse 3 (Winterthur) | Ensemble Villa Flora, Ehem. Ökonomiegebäude ([Q123309588](https://www.wikidata.org/wiki/Q123309588)) | riegel, Wand #e8d9a8, Läden #9a3a3a | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Flora_Zufahrt_Oberm%C3%BChlestrasse.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Werkstrasse 1 (Winterthur) | Werkstrasse 1 ([Q123169946](https://www.wikidata.org/wiki/Q123169946)) | modern, Wand #efefea | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Geiselweidstrasse_37,_Werkstrasse_1-3_von_Sueden.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Leimeneggstrasse 43 (Winterthur) | Doppeleinfamilienhaus Haus 1 (Siedlung Leimenegg) ([Q123309251](https://www.wikidata.org/wiki/Q123309251)) | modern, Wand #e6e5df | [Foto](https://commons.wikimedia.org/wiki/File:Doppeleinfamilienhaus_Leimenegg.jpg) · Fundriver · CC BY-SA 3.0 ch · 2020 |
| Malzstrasse 3 (Winterthur) | Wohnhaus Malzstrasse 3 ([Q123309418](https://www.wikidata.org/wiki/Q123309418)) | backstein, Wand #cfb88a, Läden #b23a35 | [Foto](https://commons.wikimedia.org/wiki/File:Backsteinbauten_in_der_Malzstrasse_in_Winterthur.jpg) · Raphael Baumann · CC BY-SA 3.0 · 2013 |
| Römerstrasse 103 (Winterthur) | St. Marien ([Q15848602](https://www.wikidata.org/wiki/Q15848602)) | kirche, Wand #efeee8 | [Foto](https://commons.wikimedia.org/wiki/File:Marien_Winterthur-Oberwinterthur_R%C3%B6merstrasse.JPG) · Charly Bernasconi · CC BY-SA 3.0 · 2014 |
| Hohlandstrasse 5 (Winterthur) | Reformierte Kirche St. Arbogast ([Q29574292](https://www.wikidata.org/wiki/Q29574292)) | kirche, Wand #ebeae4 | [Foto](https://commons.wikimedia.org/wiki/File:Winterthur_-_Reformierte_Kirche_St._Arbogast,_Obere_Hohlgasse_2011-09-10_13-53-22_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Tösstalstrasse 276 (Winterthur) | Kirche Seen ([Q55415627](https://www.wikidata.org/wiki/Q55415627)) | kirche, Wand #f0efea | [Foto](https://commons.wikimedia.org/wiki/File:Winterthur-Seen-Reformierte-Kirche-2017-1.jpg) · Seenpferd · CC BY-SA 4.0 · 2017 |
| Hohlandstrasse 10 (Winterthur) | Pfarrhaus St. Arbogast Oberwinterthur ([Q109452060](https://www.wikidata.org/wiki/Q109452060)) | riegel, Wand #efeee9, Läden #4f6b3f | [Foto](https://commons.wikimedia.org/wiki/File:Winterthur_-_Oberwinterthur_-_Pfarrhaus_St._Arbogast_2011-09-10_13-47-46_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Rössligasse 7 (Winterthur) | Untervogthaus Seen ([Q114434161](https://www.wikidata.org/wiki/Q114434161)) | putz, Wand #e1ddd2, Läden #3f7a50 | [Foto](https://commons.wikimedia.org/wiki/File:Gasthof_R%C3%B6ssli_2.JPG) · User:Fundriver · CC BY-SA 3.0 ch · 2017 |
| Oberseenerstrasse 2 (Winterthur) | Oberseenerstrasse 2 ([Q123170008](https://www.wikidata.org/wiki/Q123170008)) | riegel, Wand #efeee9, Läden #4f7a4a | [Foto](https://commons.wikimedia.org/wiki/File:Oberseenerstrasse_2.JPG) · User:Fundriver · CC BY-SA 3.0 ch · 2017 |
| Werdstrasse 2 (Winterthur) | Werdstrasse 2-4 ([Q123170066](https://www.wikidata.org/wiki/Q123170066)) | holz_dunkel, Wand #7c7b76 | [Foto](https://commons.wikimedia.org/wiki/File:Werdstrasse_2-4.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Werdstrasse 10 (Winterthur) | Werdstrasse 10 ([Q123170088](https://www.wikidata.org/wiki/Q123170088)) | scheune, Wand #5e4a3a | [Foto](https://commons.wikimedia.org/wiki/File:Werdstrasse_10_(1).jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Tösstalstrasse 247 (Winterthur) | Doktorhaus ([Q123170153](https://www.wikidata.org/wiki/Q123170153)) | putz, Wand #d58a6c, Läden #4f6a4a | [Foto](https://commons.wikimedia.org/wiki/File:Doktorhaus_Seen.JPG) · User:Fundriver · CC BY-SA 3.0 ch · 2017 |
| Landvogt-Waser-Strasse 60 (Winterthur) | Chruslihaus ([Q123170196](https://www.wikidata.org/wiki/Q123170196)) | riegel_dunkel, Wand #efeee9, Läden #2f5d3f | [Foto](https://commons.wikimedia.org/wiki/File:Chruslihaus_R%C3%BCckseite.JPG) · User:Fundriver · CC BY-SA 3.0 ch · 2017 |
| St.-Georgen-Strasse 88 (Winterthur) | Schulhaus St. Georgen ([Q29933310](https://www.wikidata.org/wiki/Q29933310)) | backstein, Wand #c9805c, Sockel #9a9a92 | [Foto](https://commons.wikimedia.org/wiki/File:Schulhaus_St._Georgen,_Winterthur-2.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2015 |
| Oberer Graben 6 (Winterthur) | Kiwi Loge ([Q47354398](https://www.wikidata.org/wiki/Q47354398)) | putz_glatt, Wand #ddd3dc | [Foto](https://commons.wikimedia.org/wiki/File:Winterthur_-_Loge_am_Oberen_Graben_2014-02-24_14-10-07.jpg) · Roland zh · CC BY-SA 3.0 · 2014 |
| Badgasse 3 (Winterthur) | Baronenscheune ([Q105943318](https://www.wikidata.org/wiki/Q105943318)) | riegel, Wand #efefea | [Foto](https://commons.wikimedia.org/wiki/File:Krankenkasse_KBV_Hauptsitz.jpg) · Fundriver · CC BY-SA 2.5 ch · 2011 |
| Theaterstrasse 6 (Winterthur) | Theater Winterthur ([Q115462093](https://www.wikidata.org/wiki/Q115462093)) | modern, Wand #c3c7c9 | [Foto](https://commons.wikimedia.org/wiki/File:Winterthur_IMG_4546.JPG) · Roland zh · CC BY-SA 3.0 · 2010 |
| Oberer Graben 12 (Winterthur) | Haus zum Baumwollbaum ([Q123170230](https://www.wikidata.org/wiki/Q123170230)) | altstadt_laeden, Wand #e8d6d4, Läden #c9b5b8, Sockel #8f9196 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Baumwollbaum,_Winterthur.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2017 |
| Marktgasse 16 (Winterthur) | Haus Berna ([Q123171998](https://www.wikidata.org/wiki/Q123171998)) | sandstein, Wand #b9b2a3, Läden #8f9590 | [Foto](https://commons.wikimedia.org/wiki/File:B%C3%BCrgerhaus_%22Berna%22,_Winterthur.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2016 |
| Neustadtgasse 11 (Winterthur) | Haus zur Weinleiter ([Q123172002](https://www.wikidata.org/wiki/Q123172002)) | altstadt, Wand #c9483a, Läden #2f5f6a | [Foto](https://commons.wikimedia.org/wiki/File:Neustadtgasse_9_%26_11_in_Winterthur.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2016 |
| Marktgasse 7 (Winterthur) | Haus zum Steineck ([Q123309414](https://www.wikidata.org/wiki/Q123309414)) | altstadt_laeden, Wand #d98a78, Sockel #9a9a96 | [Foto](https://commons.wikimedia.org/wiki/File:Winterthur,_Obergasse_27.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2016 |
| Obergasse 16 (Winterthur) | Haus zur Reblaube ([Q123309415](https://www.wikidata.org/wiki/Q123309415)) | altstadt_laeden, Wand #e2aaa3, Läden #b8383a, Sockel #9a9a96 | [Foto](https://commons.wikimedia.org/wiki/File:Winterthur,_Obergasse_16.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2016 |
| Obertor 17 (Winterthur) | Haus zum Adler ([Q123309760](https://www.wikidata.org/wiki/Q123309760)) | putz, Wand #e0bf6a, Läden #efeee8, Sockel #bdb7a8 | [Foto](https://commons.wikimedia.org/wiki/File:Obertor_17,_%22Haus_zum_Adler%22.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2015 |
| Stationsstrasse 8 (Winterthur) | Ref. Kirchenensemble Töss, Pfarrhaus ([Q123309370](https://www.wikidata.org/wiki/Q123309370)) | putz, Wand #cfc9b4, Läden #3f5a50 | [Foto](https://commons.wikimedia.org/wiki/File:Reformiertes_Pfarrhaus_T%C3%B6ss_von_N.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Stationsstrasse 22 (Winterthur) | Bahnhof Winterthur Töss, Aufnahmegebäude ([Q123309550](https://www.wikidata.org/wiki/Q123309550)) | putz, Wand #eeede7, Sockel #9a9690 | [Foto](https://commons.wikimedia.org/wiki/File:Bahnhof_Winterthur-T%C3%B6ss_P1032984.JPG) · Lokolia · CC BY-SA 4.0 · 2019 |
| Stationsstrasse 19 (Winterthur) | Bahnhof Winterthur Töss, Güterschuppen, ehem. Stationsgebäude ([Q123309551](https://www.wikidata.org/wiki/Q123309551)) | holz_hell, Wand #b9b4a6 | [Foto](https://commons.wikimedia.org/wiki/File:T%C3%B6ss_G%C3%BCterschuppen.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Chilerain 6 (Winterthur) | Reformierte Kirche Brütten ([Q29932511](https://www.wikidata.org/wiki/Q29932511)) | kirche, Wand #d8d4c6 | [Foto](https://commons.wikimedia.org/wiki/File:Br%C3%BCtten_Kirche.jpg) · Paebi · CC BY-SA 3.0 · 2011 |
| Dättnauerstrasse 26 (Winterthur) | Ziegelei Dättnau (Dättnauerstrasse 26) ([Q123169939](https://www.wikidata.org/wiki/Q123169939)) | backstein, Wand #d0b075 | [Foto](https://commons.wikimedia.org/wiki/File:Geb%C3%A4ude_Ziegelei_Keller.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Neuburgstrasse 80 (Winterthur) | Schulhaus Neuburg ([Q123170123](https://www.wikidata.org/wiki/Q123170123)) | putz, Wand #d7d1b8, Läden #5a3a30 | [Foto](https://commons.wikimedia.org/wiki/File:Schulhaus_Neuburg.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Rumstalstrasse 16 (Winterthur) | Rumstalstrasse 16 (Siedlung "Weiertal") ([Q123170263](https://www.wikidata.org/wiki/Q123170263)) | putz, Wand #efefea, Läden #2f6b50 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Rumstalstrasse_16.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Wieshofstrasse 103 (Winterthur) | Fabrikantenwohnhaus Spinnerei Beugger ([Q123309366](https://www.wikidata.org/wiki/Q123309366)) | putz, Wand #ecebe4, Läden #3d4a55 | [Foto](https://commons.wikimedia.org/wiki/File:Wespim%C3%BChle_M%C3%BChlehof_1782.jpg) · Paebi · CC BY-SA 4.0 · 2018 |
| Wydenweg 13a (Winterthur) | Bahnhof Winterthur Wülflingen, Güterschuppen ([Q123309469](https://www.wikidata.org/wiki/Q123309469)) | holz_hell, Wand #a39a88 | [Foto](https://commons.wikimedia.org/wiki/File:Bahnhof-Winterthur-W%C3%BClflingen-G%C3%BCterschuppen.jpg) · Vatragora · CC BY-SA 4.0 · 2025 |
| Wieshofstrasse 105a (Winterthur) | Wespi-Mühle, Wohnhaus, ehem. Siloturm ([Q123309639](https://www.wikidata.org/wiki/Q123309639)) | modern, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Wespi-M%C3%BChle_ehemaliger_Siloturm.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Wartstrasse 31 (Winterthur) | St. Peter und Paul (Winterthur-Neuwiesen) ([Q15848679](https://www.wikidata.org/wiki/Q15848679)) | kirche, Wand #ebebe6 | [Foto](https://commons.wikimedia.org/wiki/File:St._Peter_und_Paul_in_Winterthur.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2018 |
| Zürcherstrasse 15 (Winterthur) | Fabrik Gebrüder Sulzer, Altbauten ([Q29933282](https://www.wikidata.org/wiki/Q29933282)) | riegel, Wand #e1d8b8 | [Foto](https://commons.wikimedia.org/wiki/File:Sulzerareal04.JPG) · Paebi · CC BY-SA 3.0 · 2010 |
| Neuwiesenstrasse 11 (Winterthur) | Villa Ninck ([Q29933484](https://www.wikidata.org/wiki/Q29933484)) | putz, Wand #b3ad9a, Läden #3d5a50, Sockel #a59f92 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Ninck.jpg) · Fundriver · CC BY-SA 3.0 ch · 2020 |
| Turbinenstrasse 2 (Winterthur) | Halle 87 ([Q73566592](https://www.wikidata.org/wiki/Q73566592)) | backstein, Wand #a6533e | [Foto](https://commons.wikimedia.org/wiki/File:Sulzerareal03.JPG) · Paebi · CC BY-SA 3.0 · 2010 |
| Anton-Graff-Strasse 6 (Winterthur) | Anton-Graff-Strasse 6 ([Q123170108](https://www.wikidata.org/wiki/Q123170108)) | riegel, Wand #efefea, Läden #2f6b55 | [Foto](https://commons.wikimedia.org/wiki/File:BruehlVituduriII.jpg) · Abderitestatos · CC BY 3.0 · 2011 |
| Marktgasse 53 (Winterthur) | Altes Stadthaus ([Q29933273](https://www.wikidata.org/wiki/Q29933273)) | sandstein, Wand #c9b99b | [Foto](https://commons.wikimedia.org/wiki/File:Altes_Stadthaus,_Marktgasse_53,_Winterthur_IMG_2479.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2016 |
| Turnerstrasse 1 (Winterthur) | Ehemaliges Geschäftshaus Volkart (SUVA) ([Q29933281](https://www.wikidata.org/wiki/Q29933281)) | stein, Wand #d1cbb8 | [Foto](https://commons.wikimedia.org/wiki/File:Volkart-Haus-20151008.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2015 |
| Neumarkt 4 (Winterthur) | Königshof ([Q29933298](https://www.wikidata.org/wiki/Q29933298)) | putz, Wand #e4e4df, Läden #7f9a8a | [Foto](https://commons.wikimedia.org/wiki/File:%22K%C3%B6nigshof%22,_Winterthur_Neumarkt_4.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2014 |
| Turmhaldenstrasse 10 (Winterthur) | Wohnhaus Corti ([Q109483024](https://www.wikidata.org/wiki/Q109483024)) | putz_glatt, Wand #c6c9c6 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Corti_2.jpg) · fundriver · CC BY-SA 3.0 ch · 2021 |
| Technikumstrasse 59 (Winterthur) | Wollenhof ([Q123170026](https://www.wikidata.org/wiki/Q123170026)) | putz, Wand #ecebe6, Läden #9a3438 | [Foto](https://commons.wikimedia.org/wiki/File:Wollenhof_von_Osten_2.jpg) · fundriver · CC BY-SA 4.0 · 2023 |
| Tösstalstrasse 185 (Winterthur) | Tösstalstrasse 185 ([Q123170284](https://www.wikidata.org/wiki/Q123170284)) | riegel, Wand #e9e6dd, Läden #2f6b45 | [Foto](https://commons.wikimedia.org/wiki/File:Toesstalstrasse_185.jpg) · fundriver · CC BY-SA 4.0 · 2023 |
| Untere Kirchgasse 3 (Winterthur) | Haus zu den drei Blumen ([Q123309590](https://www.wikidata.org/wiki/Q123309590)) | putz_glatt, Wand #d8d9d6 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zu_den_drei_Blumen.jpg) · fundriver · CC BY-SA 3.0 ch · 2021 |
| Weberstrasse 91 (Winterthur) | Hochhaus Weberstrasse ([Q67407359](https://www.wikidata.org/wiki/Q67407359)) | wohnblock, Wand #c9cbca | [Foto](https://commons.wikimedia.org/wiki/File:Hochhaus_Weberstrasse_von_S%C3%BCden.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Hörnlistrasse 16 (Winterthur) | Hörnlistrasse 16 ([Q123170248](https://www.wikidata.org/wiki/Q123170248)) | schindel, Wand #8f8a80, Läden #b8383a | [Foto](https://commons.wikimedia.org/wiki/File:H%C3%B6rnlistrasse_16.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Oberer Deutweg 41 (Winterthur) | Arbeiterwohnhaus Oberer Deutweg 41 ([Q123309157](https://www.wikidata.org/wiki/Q123309157)) | putz, Wand #ddd6c3, Läden #3f8a4a | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Arbeitersiedlung_Deutweg.jpg) · Fundriver · CC BY-SA 3.0 ch · 2020 |
| Hörnlistrasse 1 (Winterthur) | Arbeiterwohnhaus Hörnlistrasse 1 ([Q123309698](https://www.wikidata.org/wiki/Q123309698)) | putz, Wand #ddd6c3, Läden #3f8a4a | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Arbeitersiedlung_Deutweg_-_H%C3%B6rnlistrasse_1.jpg) · Fundriver · CC BY-SA 3.0 ch · 2020 |
| Marktgasse 13 (Winterthur) | Haus zur Sonne ([Q24206971](https://www.wikidata.org/wiki/Q24206971)) | altstadt_laeden, Wand #e9e8e3, Sockel #a9a59a | [Foto](https://commons.wikimedia.org/wiki/File:Winterthur_Marktgasse_15.jpg) · Wintiknipser · CC BY-SA 4.0 · 2016 |
| Technikumstrasse 26 (Winterthur) | Haus zum Hinteren Waldhorn (Sgraffiti 1493) ([Q29933288](https://www.wikidata.org/wiki/Q29933288)) | putz, Wand #ecebe4, Läden #2f7a45, Sockel #c9c8c2 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Hinteren_Waldhorn.jpg) · fundriver · CC BY-SA 3.0 ch · 2021 |
| Stadthausstrasse 10 (Winterthur) | Restaurant Akazie ([Q105943049](https://www.wikidata.org/wiki/Q105943049)) | putz_glatt, Wand #9fae9b, Läden #2f3f45 | [Foto](https://commons.wikimedia.org/wiki/File:Restaurant-Akazie-Winterthur.jpg) · Vatragora · CC BY-SA 4.0 · 2025 |
| Technikumstrasse 36 (Winterthur) | Wohnhaus zum oberen Steinberg ([Q123309318](https://www.wikidata.org/wiki/Q123309318)) | putz, Wand #d9c3b6, Läden #8a3a33 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_%22zum_oberen_Steinberg%22_(2016).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2016 |
| Zeughausstrasse 77 (Winterthur) | Zürcher Hochschule für Angewandte Wissenschaften, Ostgebäude mit Erweiterungsbau ([Q123309759](https://www.wikidata.org/wiki/Q123309759)) | buero, Wand #cbbbb0 | [Foto](https://commons.wikimedia.org/wiki/File:ZHAW-Technikum,_Osterweiterung.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2016 |

## Livegang 29 (15.12.2026)

- Beide Live-Branches stehen auf 8b7468c: 89 Fassaden aus Wikidata-Objekten in Zürich.
- Geändert sind nur Stildaten (`stil/kantone/zh.json`, `media/stil.json`). Kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` mit 2979 Wahrzeichen.
- Live-Test an der Rousseaustrasse in Zürich:
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler;
  - Objektdateien mit Status 200 (in Zürich liegen um diesen Punkt keine weiteren Objektdateien);
  - 17 von 18 Luftbildern über den Hintergrundweg.
- Das Schulhaus Letten erscheint live lachsrosa.

## Fassaden aus Wikidata-Objekten, fünfte Runde: Zürich (15.12.2026)

Gleiches Verfahren wie in den ersten vier Runden. Das Rechteck umfasst die Stadt Zürich und Teile der Nachbargemeinden (zum Beispiel Küsnacht, Schlieren, Stallikon, Regensdorf).

- **Suche:** 491 Wikidata-Objekte, 320 mit freiem Bild, 223 Adressen amtlich bestätigt.
- **Zuordnung:** 150 Spielhäuser.
- **Fotos angesehen:** 150. Weggelassen sind 61:
  - Fotos ohne Fassade: Stolpersteine, Innenräume, Ausstellungsstücke, Tafeln, Eingänge, Friedhöfe, ein Garten, ein Brunnen, eine Dachterrasse;
  - Luftbilder, Gleisanlagen, Strassenblicke und Bilder, auf denen unklar ist, welches Haus gemeint ist;
  - Fotos im Abendlicht (Grandhotel Bellevue, Universität Irchel) und ein Schwarzweissfoto;
  - Fassaden aus zwei gleich starken Farben (Synagoge Löwenstrasse) und kleine Bauten, die das Spielhaus kaum treffen.
- **Farben:** von Auge aus besonnten Teilen abgelesen, genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 89 neue Einträge in der Zürcher Kantonsdatei.
  - Landesweit sind es jetzt 2979 Wahrzeichen auf Spielgebäuden.
  - Gegenüber dem vorherigen Stand: 89 neu, 0 geändert, 0 entfallen.
  - Kein neuer Eintrag hat dasselbe Rechteck wie ein anderer oder überlappt einen mehr als zu 80 %. Teilüberlappungen bis 71 % gibt es bei Limmatquai 54 (Zunfthaus zur Haue), Bleicherweg 47 und Ausstellungsstrasse 44 (Museum für Gestaltung).
  - Elisabethenstrasse 15 kommt in Basel und in Zürich vor; die beiden Einträge liegen in verschiedenen Kantonsdateien und überlappen nichts.
  - Unverändert 720 automatisch erkannte Kirchen.
  - Die Kantonsdatei ist nur ergänzt.
- **Sichtprüfung** (lokal, vorher und nachher, Rousseaustrasse und Hirschengraben): 0 Seitenfehler.
  - Das Schulhaus Letten an der Rousseaustrasse 43 erscheint jetzt lachsrosa.
  - Am Hirschengraben nennt die Ortsanzeige den neuen Eintrag Nr. 42.

| Adresse | Wikidata-Objekt | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Napfgasse 4 (Zürich) | Conditorei Schober ([Q1124534](https://www.wikidata.org/wiki/Q1124534)) | altstadt_laeden, Wand #e6eaee, Läden #8fb4d4, Sockel #8c8b86 | [Foto](https://commons.wikimedia.org/wiki/File:Niederdorf_-_Caf%C3%A9_Schober_2011-07-20_19-24-58_ShiftN2.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Minervastrasse 14 (Zürich) | Kantonsschule Hottingen ([Q1728116](https://www.wikidata.org/wiki/Q1728116)) | putz_glatt, Wand #d9d4c7 | [Foto](https://commons.wikimedia.org/wiki/File:Kanti_Hottingen.jpg) · User:Parpan05 · CC BY-SA 3.0 · 2011 |
| Limmatquai 54 (Zürich) | Zunfthaus zur Safran ([Q9392138](https://www.wikidata.org/wiki/Q9392138)) | sandstein, Wand #b5b0a3 | [Foto](https://commons.wikimedia.org/wiki/File:Limmatquai_-_Zunfthaus_zur_Saffran_-_Rathaus_2015-01-10_14-54-20_(P7800).JPG) · Roland zh · CC BY-SA 3.0 · 2015 |
| Gemeindestrasse 27 (Zürich) | Psychologischer Club Zürich / C. G. Jung Institut, Bibliothek ([Q27490282](https://www.wikidata.org/wiki/Q27490282)) | sandstein, Wand #cfc2a0, Läden #8a9296 | [Foto](https://commons.wikimedia.org/wiki/File:Hottingen_Gemeindestr_27.JPG) · Paebi · CC BY-SA 3.0 · 2014 |
| Limmatquai 62 (Zürich) | Haus der Museumsgesellschaft ([Q29933579](https://www.wikidata.org/wiki/Q29933579)) | sandstein, Wand #c4bba9 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_der_Museumsgesellschaft.JPG) · Natalia Sverdlova · CC BY-SA 3.0 · 2013 |
| Zeltweg 62 (Zürich) | Haus Wethli ([Q29933581](https://www.wikidata.org/wiki/Q29933581)) | putz_glatt, Wand #e2dccb, Sockel #a8a399 | [Foto](https://commons.wikimedia.org/wiki/File:Hottingen_Zeltweg_62.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Hirschengraben 42 (Zürich) | Haus zum Krönli ([Q29933589](https://www.wikidata.org/wiki/Q29933589)) | putz, Wand #d9a294, Läden #2f6b45, Sockel #a9a8a2 | [Foto](https://commons.wikimedia.org/wiki/File:Z%C3%BCrich_Hirschengraben_42_%22Haus_zum_Kr%C3%B6nli%22_2.jpg) · JoachimKohler-HB · CC BY-SA 3.0 · 2013 |
| Kirchgasse 27 (Zürich) | Haus zur Engelburg ([Q29933599](https://www.wikidata.org/wiki/Q29933599)) | putz, Wand #d6c7a8, Läden #7f9a8a | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zur_Engelburg.JPG) · Natalia Sverdlova · CC BY-SA 3.0 · 2013 |
| Rämistrasse 32 (Zürich) | Pfauenkomplex ([Q80906377](https://www.wikidata.org/wiki/Q80906377)) | gruenderzeit, Wand #b7b3a7 | [Foto](https://commons.wikimedia.org/wiki/File:Z%C3%BCrich_Schauspielhaus_Pfauen.jpg) · Photo: Andreas Praefcke · CC BY 3.0 · 2010 |
| Chilegass 230 (Zürich) | Reformierte Kirche Stallikon ([Q29933127](https://www.wikidata.org/wiki/Q29933127)) | kirche, Wand #eceae4 | [Foto](https://commons.wikimedia.org/wiki/File:Stallikon_Kirche.JPG) · Paebi · CC BY-SA 3.0 · 2012 |
| Leimbachstrasse 64 (Zürich) | Maria-Hilf ([Q14912219](https://www.wikidata.org/wiki/Q14912219)) | kirche, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Maria_Hilf_2636.jpg) · Charly Bernasconi · CC BY-SA 3.0 · 2013 |
| Albisriederstrasse 391 (Zürich) | Alte Kirche Albisrieden ([Q15977650](https://www.wikidata.org/wiki/Q15977650)) | kirche, Wand #efeee9 | [Foto](https://commons.wikimedia.org/wiki/File:AlbisriedenKirche.jpg) · Paebi · CC BY-SA 3.0 · 2011 |
| Kalanderplatz 8 (Zürich) | Arena Cinemas ([Q35721927](https://www.wikidata.org/wiki/Q35721927)) | modern, Wand #8e9193 | [Foto](https://commons.wikimedia.org/wiki/File:5_Jahre_Sihlcity_2012-04-21_16-29-48_(P7000)_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2012 |
| Seestrasse 141 (Zürich) | Hotelfachschule Zürich ([Q15107475](https://www.wikidata.org/wiki/Q15107475)) | putz, Wand #ecebe7, Läden #8a9aa6 | [Foto](https://commons.wikimedia.org/wiki/File:Belvoirpark_-_Hotelfachschule_2011-08-13_18-59-26.JPG) · Roland zh · CC BY-SA 3.0 · 2011 |
| Höschgasse 3 (Zürich) | Museum Bellerive ([Q27490261](https://www.wikidata.org/wiki/Q27490261)) | kalkstein, Wand #d8c79b | [Foto](https://commons.wikimedia.org/wiki/File:Museum_Bellerive_-_Seefeldquai_2013-04-01_17-28-00_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2013 |
| Mythenquai 60 (Zürich) | Schweizerische Rückversicherungsanstalt (1913) ([Q29933649](https://www.wikidata.org/wiki/Q29933649)) | sandstein, Wand #bfb4a2 | [Foto](https://commons.wikimedia.org/wiki/File:Enge_-_Swiss_Re_-_Mythenquai_ShiftN2.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Höschgasse 8a (Zürich) | Atelier Hermann Haller ([Q27490203](https://www.wikidata.org/wiki/Q27490203)) | holz_hell, Wand #e2e3dd | [Foto](https://commons.wikimedia.org/wiki/File:Atelier_Hermann_Haller_2011-07-12_17-55-04.JPG) · Roland zh · CC BY-SA 3.0 · 2011 |
| Seefeldquai 17 (Zürich) | Johann Jacobs Museum ([Q27490245](https://www.wikidata.org/wiki/Q27490245)) | putz_glatt, Wand #dcdbd5 | [Foto](https://commons.wikimedia.org/wiki/File:Johann_Jacobs_Museum_Z%C3%BCrich.jpg) · Rudolf H. Boettcher · CC BY-SA 4.0 · 2018 |
| Bellerivestrasse 34 (Zürich) | Klinik Pyramide am See, Zürich ([Q142309321](https://www.wikidata.org/wiki/Q142309321)) | modern, Wand #8a5a3c | [Foto](https://commons.wikimedia.org/wiki/File:Z%C3%BCrich_-_Seefeld_-_Klinik_Pyramide_IMG_1792.jpg) · Roland zh · CC BY-SA 3.0 · 2010 |
| Promenadengasse 11 (Zürich) | Kantonsschule Hohe Promenade ([Q1379556](https://www.wikidata.org/wiki/Q1379556)) | putz_glatt, Wand #ddd3b5 | [Foto](https://commons.wikimedia.org/wiki/File:HoPro.jpg) · Adrian Michael · CC BY-SA 3.0 · 2010 |
| Schanzengasse 20 (Zürich) | Villa Falkenstein mit Oekonomiegebäude und Gartenanlage ([Q29933669](https://www.wikidata.org/wiki/Q29933669)) | backstein, Wand #c99f5c | [Foto](https://commons.wikimedia.org/wiki/File:Z%C3%BCrich_-_M%C3%BChlebach_-_Villa_Falkenstein_IMG_7343_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2010 |
| Zeltweg 34 (Zürich) | Villa Schöller ([Q29933673](https://www.wikidata.org/wiki/Q29933673)) | backstein, Wand #c46b56 | [Foto](https://commons.wikimedia.org/wiki/File:Fluntern_Zeltweg_34.JPG) · Paebi · CC BY-SA 3.0 · 2014 |
| Winkelwiese 4 (Zürich) | Villa Tobler ([Q23073407](https://www.wikidata.org/wiki/Q23073407)) | putz, Wand #d8c88f | [Foto](https://commons.wikimedia.org/wiki/File:Rathaus_-_Villa_Tobler_2011-10-06_13-59-36_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Rämistrasse 18 (Zürich) | Haus zum Garten ([Q29933582](https://www.wikidata.org/wiki/Q29933582)) | putz, Wand #e4e2d4, Läden #4f8a92 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Garten_R%C3%A4mistrasse_18_,_Z%C3%BCrich.JPG) · Ftoggenburger · CC BY-SA 3.0 · 2013 |
| Rämistrasse 33 (Zürich) | Wohn- und Geschäftshaus ([Q29933686](https://www.wikidata.org/wiki/Q29933686)) | gruenderzeit, Wand #b8ae9d | [Foto](https://commons.wikimedia.org/wiki/File:Gesch%C3%A4ftshaus_R%C3%A4mistrasse_33_,_Z%C3%BCrich.JPG) · Ftoggenburger · CC BY-SA 3.0 · 2013 |
| Rämistrasse 4 (Zürich) | Kronenhalle ([Q1789864](https://www.wikidata.org/wiki/Q1789864)) | putz, Wand #b4ac9a, Läden #4f6b4a | [Foto](https://commons.wikimedia.org/wiki/File:Z%C3%BCrich_Switzerland-Kronenhalle-Zurich-01.jpg) · CEphoto, Uwe Aranas · CC BY-SA 3.0 · 2016 |
| Fraumünsterstrasse 2 (Zürich) | Baublock am Stadthausquai ([Q29933522](https://www.wikidata.org/wiki/Q29933522)) | sandstein, Wand #c1b7a2 | [Foto](https://commons.wikimedia.org/wiki/File:Baublock_am_Stadthausquai.jpg) · Natalia Sverdlova · CC BY-SA 3.0 · 2013 |
| Pelikanplatz 5 (Zürich) | Haus zum grossen Pelikan ([Q29933586](https://www.wikidata.org/wiki/Q29933586)) | putz, Wand #dddcd6 | [Foto](https://commons.wikimedia.org/wiki/File:Grosse_Pelikan_Zuerich.jpg) · Athos75 · CC BY-SA 3.0 · 2013 |
| Utoquai 29 (Zürich) | Utoschloss ([Q29933666](https://www.wikidata.org/wiki/Q29933666)) | gruenderzeit, Wand #cbb9a4 | [Foto](https://commons.wikimedia.org/wiki/File:Utoschloss_Pfleghard_und_Haefeli_1898.jpg) · Port(u*o)s · CC BY-SA 3.0 · 2010 |
| Nüschelerstrasse 11 (Zürich) | Filmpodium der Stadt Zürich ([Q35722041](https://www.wikidata.org/wiki/Q35722041)) | buero, Wand #ddd5c3 | [Foto](https://commons.wikimedia.org/wiki/File:Studio.4_Zurich.jpg) · Athos75 · CC BY-SA 3.0 · 2013 |
| Bahnhofstrasse 66 (Zürich) | Ehemaliges Bally Capitol ([Q108046795](https://www.wikidata.org/wiki/Q108046795)) | buero, Wand #cfcabf | [Foto](https://commons.wikimedia.org/wiki/File:Kreis1_BallyCapitol.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Rösslirain 2 (Zürich) | Reformierte Kirche ([Q2137142](https://www.wikidata.org/wiki/Q2137142)) | kirche, Wand #efefe9 | [Foto](https://commons.wikimedia.org/wiki/File:Zollikon_ref._Kirche.jpg) · Adrian Michael · CC BY-SA 3.0 · 2015 |
| Zürichstrasse 21 (Zürich) | Villa Streiff ([Q29574115](https://www.wikidata.org/wiki/Q29574115)) | modern, Wand #2e3442 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Streiff_in_K%C3%BCsnacht,_2022.jpg) · Immoht · CC BY-SA 4.0 · 2024 |
| Hinter Zünen 8 (Zürich) | Wohnhaus «zum Hinderen Zünen« ([Q29933506](https://www.wikidata.org/wiki/Q29933506)) | putz, Wand #e6dcc0, Läden #3d3a35 | [Foto](https://commons.wikimedia.org/wiki/File:HZ_S%C3%BCdseite_Air.jpg) · Adrian Michael · CC BY-SA 4.0 · 2018 |
| Espenhofweg 58 (Zürich) | Schulhaus Letzi ([Q29933647](https://www.wikidata.org/wiki/Q29933647)) | backstein, Wand #8f4a3c | [Foto](https://commons.wikimedia.org/wiki/File:Albisrieden_Letzi.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Elisabethenstrasse 15 (Zürich) | Tramdepot Wiedikon ([Q29933664](https://www.wikidata.org/wiki/Q29933664)) | industrie, Wand #b3b4b0 | [Foto](https://commons.wikimedia.org/wiki/File:Wiedikon_Tramdepot.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Brunnenmoosstrasse 15 (Zürich) | Schulhaus Brunnenmoos ([Q56560314](https://www.wikidata.org/wiki/Q56560314)) | putz_glatt, Wand #e1d6b6 | [Foto](https://commons.wikimedia.org/wiki/File:2018-Kilchberg-ZH-Schulhaus-Brunnenmoos-Singsaal.jpg) · Schlatter · CC0 · 2018 |
| Seestrasse 201 (Zürich) | Muraltengut ([Q1953492](https://www.wikidata.org/wiki/Q1953492)) | putz, Wand #f0efea, Läden #2e3a33 | [Foto](https://commons.wikimedia.org/wiki/File:Muraltengut,_Seestrasse_201,_203_in_Z%C3%BCrich_2011-10-18_12-07-56_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Seestrasse 339 (Zürich) | Wohn- und Geschäftshaus Zürich-Wollishofen ([Q126942571](https://www.wikidata.org/wiki/Q126942571)) | buero, Wand #cfc6b3 | [Foto](https://commons.wikimedia.org/wiki/File:ZWOL033_Zuerich-Wollishofen_MaxVogt_20240628_211729.jpg) · Moritz Twente · CC BY-SA 4.0 · 2024 |
| Seebacherstrasse 3 (Zürich) | Maria Lourdes (Zürich-Seebach) ([Q14538510](https://www.wikidata.org/wiki/Q14538510)) | kirche, Wand #ecebe5 | [Foto](https://commons.wikimedia.org/wiki/File:Maria_Lourdes_Z%C3%BCrich_(aussen).JPG) · Charly Bernasconi · CC BY-SA 3.0 · 2013 |
| Hoffnigstrasse 1 (Zürich) | The Hall ([Q29015648](https://www.wikidata.org/wiki/Q29015648)) | modern, Wand #2a2b2d | [Foto](https://commons.wikimedia.org/wiki/File:D%C3%BCbendorf_Z%C3%BCrichstrasse_(cropped).jpg) · Albinfo · CC0 · 2017 |
| Am Itschnacherstich 1 (Zürich) | Sunnebüel ([Q29574109](https://www.wikidata.org/wiki/Q29574109)) | schindel, Wand #b06964, Läden #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:K%C3%BCsnacht_-_Eigenheim_Lux_Guyer_%C2%ABSunneb%C3%BCel%C2%BB,_Am_Itschnacherstich_1_2011-08-26_14-19-12_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2010 |
| Fällandenstrasse 1 (Zürich) | Reformierte Kirche Wil ([Q55415556](https://www.wikidata.org/wiki/Q55415556)) | kirche, Wand #e2e0d9 | [Foto](https://commons.wikimedia.org/wiki/File:Reformierte_Kirche_Wil,_D%C3%BCbendorf_02.jpg) · Michael D. Schmid · CC0 · 2016 |
| Bahnhaldenstrasse 17 (Zürich) | Aufnahmegebäude Zürich-Seebach ([Q127546806](https://www.wikidata.org/wiki/Q127546806)) | modern, Wand #e9e5d8, Sockel #8f9496 | [Foto](https://commons.wikimedia.org/wiki/File:ZSEB005_Zuerich-Seebach_MaxVogt_20240801_193619.jpg) · Moritz Twente · CC BY-SA 4.0 · 2024 |
| Unterwerkstrasse 35 (Zürich) | Frequenzumformerwerk Seebach ([Q128385242](https://www.wikidata.org/wiki/Q128385242)) | industrie, Wand #c5c6c2 | [Foto](https://commons.wikimedia.org/wiki/File:ZSEB908_Zuerich-Seebach_MaxVogt_20240802_171505.jpg) · Moritz Twente · CC BY-SA 4.0 · 2024 |
| Badenerstrasse 16 (Zürich) | Z-Haus (Zett-Haus) ([Q196870](https://www.wikidata.org/wiki/Q196870)) | buero, Wand #dccaa8 | [Foto](https://commons.wikimedia.org/wiki/File:Zett-Haus.JPG) · Albinfo · Public domain · 2010 |
| Bärengasse 20 (Zürich) | Museum Bärengasse ([Q1954411](https://www.wikidata.org/wiki/Q1954411)) | riegel, Wand #ddd5c2, Läden #b5463a | [Foto](https://commons.wikimedia.org/wiki/File:Museum-baerengasse-532.jpg) · Myriam Thyes · CC BY-SA 3.0 · 2013 |
| Kanzleistrasse 52 (Zürich) | Kino Xenix ([Q15136000](https://www.wikidata.org/wiki/Q15136000)) | holz_hell, Wand #f0efea | [Foto](https://commons.wikimedia.org/wiki/File:Baracke_Aussen.jpg) · Muvibuff · CC BY-SA 3.0 · 2012 |
| Lavaterstrasse 33 (Zürich) | Bibliothek der Israelitischen Cultusgemeinde Zürich ([Q27490207](https://www.wikidata.org/wiki/Q27490207)) | putz, Wand #cfc8b4 | [Foto](https://commons.wikimedia.org/wiki/File:Israelitische_Cultusgemeinde_Z%C3%BCrich_2011-08-09_18-17-42_ShiftN2.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Badenerstrasse 90 (Zürich) | Bezirksgebäude ([Q29933529](https://www.wikidata.org/wiki/Q29933529)) | putz_glatt, Wand #d6b562 | [Foto](https://commons.wikimedia.org/wiki/File:Aussersihl_Bezirksgeb%C3%A4ude.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Bleicherweg 18 (Zürich) | Bleicherhof ([Q29933531](https://www.wikidata.org/wiki/Q29933531)) | buero, Wand #dcd8cc | [Foto](https://commons.wikimedia.org/wiki/File:Bleicherhof_Zuerich_1940_Salvisberg.jpg) · Port(u*o)s · CC BY-SA 3.0 · 2014 |
| Bleicherweg 47 (Zürich) | sogenanntes Chachelihus (1904, Old Inn) ([Q29933654](https://www.wikidata.org/wiki/Q29933654)) | bemalt, Wand #e1dccb | [Foto](https://commons.wikimedia.org/wiki/File:Enge_Bleicherweg47.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Heuelstrasse 32 (Zürich) | Coninx-Museum ([Q1126071](https://www.wikidata.org/wiki/Q1126071)) | putz, Wand #ebe6d4, Läden #36493d | [Foto](https://commons.wikimedia.org/wiki/File:Coninx-Museum.jpg) · Adrian Michael · CC BY-SA 1.0 · 2011 |
| Hirschengraben 62 (Zürich) | Archiv für Zeitgeschichte ([Q27490201](https://www.wikidata.org/wiki/Q27490201)) | putz_glatt, Wand #dddcd6, Läden #2f3f35, Sockel #a3a29c | [Foto](https://commons.wikimedia.org/wiki/File:ETH_Z%C3%BCrich_-_Archiv_f%C3%BCr_Zeitgeschichte_-_Hirschengraben_2011-08-17_15-10-30_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Florhofgasse 11 (Zürich) | Haus zum hinteren Florhof ([Q29933587](https://www.wikidata.org/wiki/Q29933587)) | riegel, Wand #efeee9, Läden #2f7a4f | [Foto](https://commons.wikimedia.org/wiki/File:Z%C3%BCrich_Florhofgasse_11.jpg) · Paebi · CC BY-SA 4.0 · 2018 |
| Schönberggasse 15 (Zürich) | Haus zum oberen Berg ([Q29933596](https://www.wikidata.org/wiki/Q29933596)) | putz, Wand #ece4c3, Läden #2f6a4a | [Foto](https://commons.wikimedia.org/wiki/File:ETH_Z%C3%BCrich_-_Haus_zum_oberen_Sch%C3%B6nenberg_-_Thomas-Mann-Archiv_2011-08-14_19-38-02_ShiftN2.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Florhofgasse 6 (Zürich) | Konservatorium (1900) ([Q29933623](https://www.wikidata.org/wiki/Q29933623)) | gruenderzeit, Wand #c3c0b8 | [Foto](https://commons.wikimedia.org/wiki/File:Z%C3%BCrich_Konservatorium.jpg) · Paebi · CC BY-SA 4.0 · 2018 |
| Zürichbergstrasse 2 (Zürich) | Villa Sonnenbühl (ehemaliges Gerichtsmedizinisches Institut) ([Q29933674](https://www.wikidata.org/wiki/Q29933674)) | sandstein, Wand #c2b9a6 | [Foto](https://commons.wikimedia.org/wiki/File:Fluntern_Z%C3%BCrichbergstr_8.JPG) · Paebi · CC BY-SA 3.0 · 2014 |
| Ohmstrasse 11 (Zürich) | Warenhaus Jelmoli, Ohmstrasse ([Q29933679](https://www.wikidata.org/wiki/Q29933679)) | buero, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Warenhaus_Jelmoli_Oerlikon.jpg) · Hbar8057 · CC BY-SA 3.0 · 2013 |
| Margrit-Rainer-Strasse 6 (Zürich) | Schulhaus »Im Birch« ([Q121782605](https://www.wikidata.org/wiki/Q121782605)) | modern, Wand #d9dbd9 | [Foto](https://commons.wikimedia.org/wiki/File:Schulhaus_Im_Birch_2019.JPG) · Tschubby · CC BY-SA 3.0 · 2019 |
| Margrit-Rainer-Strasse 5 (Zürich) | Schulhaus »Im Birch« ([Q121782605](https://www.wikidata.org/wiki/Q121782605)) | modern, Wand #d9dbd9 | [Foto](https://commons.wikimedia.org/wiki/File:Schulhaus_Im_Birch_2019.JPG) · Tschubby · CC BY-SA 3.0 · 2019 |
| Dübendorfstrasse 158 (Zürich) | Schule Stettbach ([Q140385821](https://www.wikidata.org/wiki/Q140385821)) | modern, Wand #b3b2ac | [Foto](https://commons.wikimedia.org/wiki/File:Schulhaus-StettbachWest.jpg) · user:Port(u*o)s · CC BY-SA 4.0 · 2017 |
| Flurstrasse 89 (Zürich) | F+F Schule für Kunst und Design ([Q1386196](https://www.wikidata.org/wiki/Q1386196)) | putz_glatt, Wand #cfcfca | [Foto](https://commons.wikimedia.org/wiki/File:F%2BF_z%C3%BCrich.jpg) · Captaininler · CC0 · 2023 |
| Bullingerstrasse 4 (Zürich) | Bullingerkirche (Zürich-Hard) ([Q18616915](https://www.wikidata.org/wiki/Q18616915)) | kirche, Wand #ddd4bd | [Foto](https://commons.wikimedia.org/wiki/File:Hard_Bullingerkirche.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Bullingerstrasse 80 (Zürich) | Sporthalle Hardau ([Q29015378](https://www.wikidata.org/wiki/Q29015378)) | modern, Wand #a7acaf | [Foto](https://commons.wikimedia.org/wiki/File:Sporthalle_Hardau.jpg) · Albinfo · CC0 · 2017 |
| Herdernstrasse 59 (Zürich) | Schlachthofanlage ([Q29574400](https://www.wikidata.org/wiki/Q29574400)) | backstein, Wand #d4bf8c | [Foto](https://commons.wikimedia.org/wiki/File:Schlachthof_Z%C3%BCrich_2011-08-16_15-53-18_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Kurhausstrasse 65 (Zürich) | The Dolder Grand ([Q692578](https://www.wikidata.org/wiki/Q692578)) | hotel, Wand #efede7 | [Foto](https://commons.wikimedia.org/wiki/File:Dolder_Grand_Z%C3%BCrich_2019.jpg) · Whgler · CC BY-SA 4.0 · 2019 |
| Dolderstrasse 63 (Zürich) | Reformierte Kreuzkirche ([Q1788361](https://www.wikidata.org/wiki/Q1788361)) | kirche, Wand #e6e0cc | [Foto](https://commons.wikimedia.org/wiki/File:Kreuzkirche_-_Carmenstrasse_2011-08-19_15-45-18_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Sparrenbergstrasse 9 (Zürich) | Landhaus Sparrenberg mit Nebenbauten ([Q29933160](https://www.wikidata.org/wiki/Q29933160)) | putz, Wand #efefea, Läden #a8b8c3 | [Foto](https://commons.wikimedia.org/wiki/File:Unterengstringen_Sparrenbergstr9.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Dachslernstrasse 20 (Zürich) | Altstetten, Städelihaus mit Brunnen ([Q29933511](https://www.wikidata.org/wiki/Q29933511)) | riegel_dunkel, Wand #e5e0d4 | [Foto](https://commons.wikimedia.org/wiki/File:Altstetten_Ortsmuseum.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Winzerhalde 75 (Zürich) | Kraftwerk Höngg ([Q29933602](https://www.wikidata.org/wiki/Q29933602)) | industrie, Wand #d3b063 | [Foto](https://commons.wikimedia.org/wiki/File:AuHoengg-20121203ii.jpg) · Abderitestatos · CC BY 3.0 · 2012 |
| Römerhofplatz 5 (Zürich) | Römerhof (1899, Bankgebäude) ([Q29933642](https://www.wikidata.org/wiki/Q29933642)) | gruenderzeit, Wand #b9b8a8 | [Foto](https://commons.wikimedia.org/wiki/File:Dolderbahn_-_R%C3%B6merhof_2010-08-19_13-29-32_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2010 |
| Wagistrasse 15 (Zürich) | WAGI Museum Schlieren ([Q61968416](https://www.wikidata.org/wiki/Q61968416)) | industrie, Wand #3c3e40 | [Foto](https://commons.wikimedia.org/wiki/File:WAGI_Museum_Schlieren_Neuer_Standort_2021.png) · Patrick Bigler · CC0 · 2021 |
| Hermetschloostrasse 8 (Zürich) | Schnellguthalle ([Q127872526](https://www.wikidata.org/wiki/Q127872526)) | industrie, Wand #b5b3ad | [Foto](https://commons.wikimedia.org/wiki/File:ZAS068_Zuerich-Altstetten_MaxVogt_20240726_171427.jpg) · Moritz Twente · CC BY-SA 4.0 · 2024 |
| Kantstrasse 21 (Zürich) | Reformiertes Pfarrhaus Fluntern ([Q138736359](https://www.wikidata.org/wiki/Q138736359)) | putz, Wand #e8d3c8, Läden #a6aaa8 | [Foto](https://commons.wikimedia.org/wiki/File:Reformiertes_Pfarrhaus_Fluntern_2013-09-03_16-37-07.jpg) · Grosser Schlumpf · CC BY-SA 3.0 · 2013 |
| Schaffhauserstrasse 7 (Zürich) | Schweizerische Gemeinnützige Gesellschaft ([Q2256455](https://www.wikidata.org/wiki/Q2256455)) | putz_glatt, Wand #e9e6db, Sockel #a9a8a1 | [Foto](https://commons.wikimedia.org/wiki/File:Schweizerische_Gemeinn%C3%BCtzige_Gesellschaft_(SGG)_-_Schaffhauserstrasse_2011-08-17_14-49-08_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Nordstrasse 250 (Zürich) | Guthirt ([Q14537946](https://www.wikidata.org/wiki/Q14537946)) | kirche, Wand #c9c3b2 | [Foto](https://commons.wikimedia.org/wiki/File:Kirche_Guthirt_Z%C3%BCrich-Wipkingen,_aussen.JPG) · Charly Bernasconi · CC BY-SA 3.0 · 2013 |
| Ausstellungsstrasse 44 (Zürich) | Allgemeine Berufsschule Zürich ([Q21296958](https://www.wikidata.org/wiki/Q21296958)) | buero, Wand #d9d3c4 | [Foto](https://commons.wikimedia.org/wiki/File:Au60.jpg) · Allgemeine Berufsschule Zürich · CC BY-SA 4.0 · 2015 |
| Sihlquai 332 (Zürich) | Ehemalige Esslingersche Manufaktur (1812) ([Q29933553](https://www.wikidata.org/wiki/Q29933553)) | putz, Wand #ebebe6, Läden #3b6a52 | [Foto](https://commons.wikimedia.org/wiki/File:Kreis_5_Sihlquai_332.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Limmatstrasse 84 (Zürich) | Limmatschulhaus ([Q29933627](https://www.wikidata.org/wiki/Q29933627)) | putz_glatt, Wand #d8bf64 | [Foto](https://commons.wikimedia.org/wiki/File:Kreis5_Limmatschulhaus01.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Rousseaustrasse 43 (Zürich) | Schulhaus Letten ([Q29933646](https://www.wikidata.org/wiki/Q29933646)) | putz_glatt, Wand #d89584 | [Foto](https://commons.wikimedia.org/wiki/File:Z%C3%BCrich_SH_Letten_03.jpg) · Paebi · CC BY-SA 4.0 · 2017 |
| Imfeldsteig 2 (Zürich) | Lettenhof - Wohnhaus für alleinstehende Frauen ([Q118590784](https://www.wikidata.org/wiki/Q118590784)) | putz, Wand #d8c06e, Läden #8e9192 | [Foto](https://commons.wikimedia.org/wiki/File:Lux_Guyer_Lettenhof_Ost.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Wasserwerkstrasse 106 (Zürich) | Lettenhof - Wohnhaus für alleinstehende Frauen ([Q118590784](https://www.wikidata.org/wiki/Q118590784)) | putz, Wand #d8c06e, Läden #8e9192 | [Foto](https://commons.wikimedia.org/wiki/File:Lux_Guyer_Lettenhof_Ost.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Röntgenstrasse 17 (Zürich) | SVA Zürich ([Q18413306](https://www.wikidata.org/wiki/Q18413306)) | buero, Wand #e5e4df | [Foto](https://commons.wikimedia.org/wiki/File:Svazh_bild_haupteingang.jpg) · SVA Zürich · CC BY-SA 4.0 · 2022 |
| Watterstrasse 23 (Zürich) | Reformierte Kirche Regensdorf ([Q114648667](https://www.wikidata.org/wiki/Q114648667)) | kirche, Wand #efefea | [Foto](https://commons.wikimedia.org/wiki/File:Reformierte_Kirche_Regensdorf.jpg) · Bild-Sprache · CC BY-SA 4.0 · 2022 |
| Langstrasse 175 (Zürich) | Dienstgebäude Betriebsleitzentrale Langstrasse ([Q127690890](https://www.wikidata.org/wiki/Q127690890)) | buero, Wand #a9abab | [Foto](https://commons.wikimedia.org/wiki/File:ZVB019_Zuerich-Langstrasse_MaxVogt_20240721_193344.jpg) · Moritz Twente · CC BY-SA 4.0 · 2024 |
| Neugasse 151 (Zürich) | Depot G Wohnhochhaus ([Q127923164](https://www.wikidata.org/wiki/Q127923164)) | wohnblock, Wand #d2d2cd | [Foto](https://commons.wikimedia.org/wiki/File:Depot_G_Personalhaus.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Winterthurerstrasse 30 (Zürich) | Archiv für Medizingeschichte ([Q29574320](https://www.wikidata.org/wiki/Q29574320)) | buero, Wand #ebe6d6 | [Foto](https://commons.wikimedia.org/wiki/File:Universit%C3%A4t_Z%C3%BCrich_-_Medizinhistorisches_Institut_%26_Museum_-_Hirschengraben_2011-08-17_15-08-34_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Clausiusstrasse 59 (Zürich) | ETH RZ ([Q141687280](https://www.wikidata.org/wiki/Q141687280)) | modern, Wand #d9d8d2 | [Foto](https://commons.wikimedia.org/wiki/File:ETH-BIB-Z%C3%BCrich,_ETH_Z%C3%BCrich,_Clausiusstrasse_59-Ans_15279.tif) · Balz Murer · CC BY-SA 4.0 · 2012 |

## Livegang 28 (15.12.2026)

- Beide Live-Branches stehen auf 24bc05d: 57 Fassaden aus Wikidata-Objekten in Genf.
- Geändert sind nur Stildaten (`stil/kantone/ge.json`, `media/stil.json`). Kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` mit 2890 Wahrzeichen.
- Live-Test an der Route de Ferney in Genf:
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler;
  - Objektdateien mit Status 200;
  - 15 von 16 Luftbildern über den Hintergrundweg.
- Das Landhaus La Pastorale erscheint live rot.

## Fassaden aus Wikidata-Objekten, vierte Runde: Genf (15.12.2026)

Gleiches Verfahren wie in den ersten drei Runden. In Genf zeigen viele Wikidata-Bilder kein Haus, sondern Innenräume, Sammlungsstücke, Tafeln oder Denkmäler; deshalb ist der Anteil der eingetragenen Häuser hier tiefer.

- **Suche:** 412 Wikidata-Objekte, 278 mit freiem Bild, 184 Adressen amtlich bestätigt.
- **Zuordnung:** 126 Spielhäuser.
- **Fotos angesehen:** 126. Weggelassen sind 69:
  - Fotos ohne Fassade: Innenräume, Sammlungsstücke, eine Handschrift, eine Trophäe, Tafeln, Türen und Eingänge, Schaufenster, Skulpturen, Brunnen, Friedhöfe, Gewächshäuser, eine Demonstration;
  - Luftbilder, Häuserzeilen und Höfe, zu weit entfernte oder verdeckte Häuser;
  - Fotos im Abend- oder Dämmerlicht, mit Farbstich oder HDR-Look, Schwarzweissfotos;
  - Fassaden aus zwei gleich starken Farben (zum Beispiel Palais Wilson, Avenue Pictet-de-Rochemont 8, École de Saint-Jean), bunte Glas- oder Reklamefassaden;
  - Bilder, die sich nicht laden liessen.
- **Farben:** von Auge aus besonnten Teilen abgelesen, genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 57 neue Einträge in der Genfer Kantonsdatei.
  - Landesweit sind es jetzt 2890 Wahrzeichen auf Spielgebäuden.
  - Gegenüber dem vorherigen Stand: 57 neu, 0 geändert, 0 entfallen.
  - Kein neuer Eintrag hat dasselbe Rechteck wie ein anderer oder überlappt einen mehr als zu 80 %. Eine Teilüberlappung von 58 % gibt es zwischen Rue Jean-Daniel-Colladon 2 und dem Nachbareintrag Palais Eynard.
  - Unverändert 720 automatisch erkannte Kirchen.
  - Die Kantonsdatei ist nur ergänzt.
- **Sichtprüfung** (lokal, vorher und nachher, Route de Ferney und Chemin de la Bessonnette): 0 Seitenfehler.
  - Das Landhaus La Pastorale an der Route de Ferney 106 erscheint jetzt rot, La Bessonnette gelb.

| Adresse | Wikidata-Objekt | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Boulevard des Philosophes 6 (Genf) | Comédie de Genève ([Q2991544](https://www.wikidata.org/wiki/Q2991544)) | sandstein, Wand #c6bd93 | [Foto](https://commons.wikimedia.org/wiki/File:Comedie_de_Geneve_erd1.jpg) · User:Erdrokan · CC BY-SA 3.0 · 2011 |
| Rue de la Corraterie 2 (Genf) | Altes “Credit Lyonnais” ([Q16010421](https://www.wikidata.org/wiki/Q16010421)) | kalkstein, Wand #d6c6b1 | [Foto](https://commons.wikimedia.org/wiki/File:Geneve_ancien_Credit_Lyonnais_2011-08-12_08_05_12_PICT3762.JPG) · Romano1246 · CC BY-SA 3.0 · 2011 |
| Promenade du Pin 5 (Genf) | Kunst- und Archäologiebibliothek ([Q18031152](https://www.wikidata.org/wiki/Q18031152)) | gruenderzeit, Wand #e4decb | [Foto](https://commons.wikimedia.org/wiki/File:Biblioth%C3%A8que_d%E2%80%99art_et_d%E2%80%99arch%C3%A9ologie_02.JPG) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Rue des Granges 16 (Genf) | Gebäude Rue des Granges (ehemalige Kaserne) ([Q29479511](https://www.wikidata.org/wiki/Q29479511)) | sandstein, Wand #c9b39c | [Foto](https://commons.wikimedia.org/wiki/File:Geneve_Granges_16_-_2011-08-09_17_42_47_PICT3738.JPG) · Romano1246 · CC BY-SA 3.0 · 2011 |
| Rue Beauregard 2 (Genf) | Immeubles Rue Beauregard 2, 4, 6, 8 ([Q29479525](https://www.wikidata.org/wiki/Q29479525)) | sandstein, Wand #c8aa97, Läden #9fa5a6 | [Foto](https://commons.wikimedia.org/wiki/File:Geneve_Beauregard_2011-08-05_12_43_43_PICT0058.JPG) · Romano1246 · CC BY-SA 3.0 · 2011 |
| Rue de l'Athénée 2 (Genf) | Palais de l'Athénée ([Q29479566](https://www.wikidata.org/wiki/Q29479566)) | sandstein, Wand #b5ab98 | [Foto](https://commons.wikimedia.org/wiki/File:Geneve_Athenee_2011-08-05_13_00_55_PICT0091.JPG) · Romano1246 · CC BY-SA 3.0 · 2011 |
| Rue de Saint-Léger 20 (Genf) | chapelle des Pèlerins ([Q29700253](https://www.wikidata.org/wiki/Q29700253)) | sandstein, Wand #c7b48f, Läden #8a4a3a | [Foto](https://commons.wikimedia.org/wiki/File:Chapelle_des_P%C3%A8lerins_01.jpg) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Rue Jean-Daniel-Colladon 2 (Genf) | Haus Eynard ([Q29700992](https://www.wikidata.org/wiki/Q29700992)) | putz, Wand #dcdad3, Läden #8f9596 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_Eynard.jpg) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Grand-Rue 15 (Genf) | Haus Pictet ([Q29701107](https://www.wikidata.org/wiki/Q29701107)) | sandstein, Wand #c2b7a1 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_Pictet_01.jpg) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Route de Chêne 153 (Genf) | Reformierte Kirche Chêne-Bougeries ([Q11774553](https://www.wikidata.org/wiki/Q11774553)) | kirche, Wand #a19a8a | [Foto](https://commons.wikimedia.org/wiki/File:TempleCh%C3%AAneBougeries1.jpg) · MHM55 · CC BY-SA 3.0 · 2011 |
| Rue de Lausanne 128 (Genf) | Museum für Wissenschaftsgeschichte ([Q19824862](https://www.wikidata.org/wiki/Q19824862)) | putz_glatt, Wand #d8d3c3 | [Foto](https://commons.wikimedia.org/wiki/File:Mus%C3%A9e_d%E2%80%99histoire_et_sciences_01.JPG) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Chemin de la Bessonnette 8 (Genf) | La Bessonnette ([Q29699786](https://www.wikidata.org/wiki/Q29699786)) | putz, Wand #d5b05a, Läden #5e7d4e | [Foto](https://commons.wikimedia.org/wiki/File:La_Bessonnette_Ch%C3%AAne-Bougeries_Geneva_Switzerland.jpg) · PositiveSingularity · CC BY-SA 4.0 · 2019 |
| Route du Vallon 4 (Genf) | La Simonde ([Q29699802](https://www.wikidata.org/wiki/Q29699802)) | putz, Wand #ecebe6, Läden #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:La_Simonde_Ch%C3%AAne-Bougeries_Geneva_Switzerland.jpg) · PositiveSingularity · CC BY-SA 4.0 · 2019 |
| Route de Malagnou 245 (Genf) | Le Petit-Vallon ([Q29699814](https://www.wikidata.org/wiki/Q29699814)) | putz_glatt, Wand #e8e2d0 | [Foto](https://commons.wikimedia.org/wiki/File:Le_Petit-Vallon.jpg) · PositiveSingularity · CC BY-SA 4.0 · 2019 |
| Place du Manoir 4 (Genf) | Le Manoir ([Q29700029](https://www.wikidata.org/wiki/Q29700029)) | putz, Wand #ebebe6, Läden #2e5d3f | [Foto](https://commons.wikimedia.org/wiki/File:Le_Manoir,_Cologny,_Geneva,_Switzerland_-_20140614-02.JPG) · Jacklee · CC BY-SA 3.0 · 2014 |
| Rue des Vollandes 1 (Genf) | Wohngebäude ([Q29700725](https://www.wikidata.org/wiki/Q29700725)) | putz_glatt, Wand #e7c1ab | [Foto](https://commons.wikimedia.org/wiki/File:Immeuble,_Rue_des_Vollandes.jpg) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Place Pierre-Gautier 2 (Genf) | Kirche von Cologny ([Q55380845](https://www.wikidata.org/wiki/Q55380845)) | kirche, Wand #e9e8e3 | [Foto](https://commons.wikimedia.org/wiki/File:TempleDeCologny_RomanDeckert06022022.jpg) · RomanDeckert · CC BY-SA 4.0 · 2022 |
| Terrasse de Saint-Victor 2 (Genf) | Petit Palais / Musée d'art moderne ([Q18752218](https://www.wikidata.org/wiki/Q18752218)) | sandstein, Wand #b8b19e | [Foto](https://commons.wikimedia.org/wiki/File:Gen%C3%A8ve-Mus%C3%A9e_du_Petit_Palais_(2).jpg) · Ji-Elle · CC BY-SA 3.0 · 2013 |
| Clos-Belmont 12 (Genf) | Archiv des CVJM ([Q27481276](https://www.wikidata.org/wiki/Q27481276)) | putz, Wand #e6ddd2, Sockel #8d8a83 | [Foto](https://commons.wikimedia.org/wiki/File:Geneve_archives_YMCA_2011-08-23_11_38_30_PICT4058.JPG) · Romano1246 · CC BY-SA 3.0 · 2011 |
| Rue Pierre-Fatio 7 (Genf) | Immeubles ([Q29479544](https://www.wikidata.org/wiki/Q29479544)) | gruenderzeit, Wand #e8e3d9, Sockel #bdb4a2 | [Foto](https://commons.wikimedia.org/wiki/File:Geneve_Pierre_Fatio_2011-08-26_12_58_21_PICT4102.JPG) · Romano1246 · CC BY-SA 3.0 · 2011 |
| Rue de l'Hôtel-de-Ville 8 (Genf) | Haus Turrettini ([Q29479559](https://www.wikidata.org/wiki/Q29479559)) | sandstein, Wand #c5b393 | [Foto](https://commons.wikimedia.org/wiki/File:Geneve_maison_Turrettini_2011-09-09_12_52_26_PICT4523.JPG) · Romano1246 · CC BY-SA 3.0 · 2011 |
| Rue des Glacis-de-Rive 12 (Genf) | Ehemalige Fabrik Gay Frères ([Q29700189](https://www.wikidata.org/wiki/Q29700189)) | putz_glatt, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Ancienne_manufacture_Gay_Fr%C3%A8res.jpg) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Rue du Rhône 41 (Genf) | Gebäude Patek Philippe ([Q29700612](https://www.wikidata.org/wiki/Q29700612)) | kalkstein, Wand #e3e0d7 | [Foto](https://commons.wikimedia.org/wiki/File:Immeuble_Patek_%26_Philippe.jpg) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Rue de la Rôtisserie 10 (Genf) | Alhambra ([Q29700870](https://www.wikidata.org/wiki/Q29700870)) | kalkstein, Wand #d4c196 | [Foto](https://commons.wikimedia.org/wiki/File:Alhambra-Gen%C3%A8ve-01.jpg) · MHM55 · CC BY-SA 4.0 · 2020 |
| Place de la Taconnerie 10 (Genf) | Haus Cayla ([Q29700928](https://www.wikidata.org/wiki/Q29700928)) | sandstein, Wand #aba698 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_Cayla_02.jpg) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Rue des Délices 25 (Genf) | Institut und Museum Voltaire ([Q3152229](https://www.wikidata.org/wiki/Q3152229)) | putz, Wand #ebebe6, Sockel #c9bca0 | [Foto](https://commons.wikimedia.org/wiki/File:Institut_et_Mus%C3%A9e_Voltaire_02.JPG) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Avenue du Bouchet 16 (Genf) | Domäne Bouchet ([Q29700318](https://www.wikidata.org/wiki/Q29700318)) | putz, Wand #e6e3d6, Läden #9fb6c4 | [Foto](https://commons.wikimedia.org/wiki/File:Domaine_du_Bouchet_01.JPG) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Route de Malagnou 17 (Genf) | Altes Haus, Abteilung für kulturelle Angelegenheiten ([Q29700910](https://www.wikidata.org/wiki/Q29700910)) | putz, Wand #e2e0d8 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_ancienne,_D%C3%A9partement_des_affaires_culturelles_02.JPG) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Route de Frontenex 60 (Genf) | Villa des Vollandes ([Q29701396](https://www.wikidata.org/wiki/Q29701396)) | putz, Wand #e2dcd0, Läden #3f8b80 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_des_Vollandes_02.JPG) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Avenue de la Concorde 20 (Genf) | Villa La Concorde ([Q29701418](https://www.wikidata.org/wiki/Q29701418)) | putz, Wand #e1e3dc, Läden #6d7472 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_La_Concorde.JPG) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Esplanade Alice-Bailly 1 (Genf) | Nouvelle Comédie de Genève ([Q108736984](https://www.wikidata.org/wiki/Q108736984)) | modern, Wand #abafb1 | [Foto](https://commons.wikimedia.org/wiki/File:La_Com%C3%A9die_de_Gen%C3%A8ve_aux_Eaux-Vives.jpg) · Comm Comédie · CC BY-SA 4.0 · 2020 |
| Rue du Nant 35 (Genf) | École des Vollandes, ([Q121513143](https://www.wikidata.org/wiki/Q121513143)) | modern, Wand #a7a49d | [Foto](https://commons.wikimedia.org/wiki/File:Ecole_des_Vollandes-IMG_6428.JPG) · Rama · CC BY-SA 3.0 fr · 2023 |
| Route des Morillons 4 (Genf) | Bibliotheken der Internationalen Arbeitsorganisation ([Q27481084](https://www.wikidata.org/wiki/Q27481084)) | buero, Wand #a4a6a5 | [Foto](https://commons.wikimedia.org/wiki/File:Bibliothek_der_Internationalen_Arbeitsorganisation.JPG) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Rue de Moillebeau 72 (Genf) | Domäne Budé ([Q29700276](https://www.wikidata.org/wiki/Q29700276)) | putz, Wand #ccc5b1, Läden #a5ad8f | [Foto](https://commons.wikimedia.org/wiki/File:Domaine_de_Bud%C3%A9_01.JPG) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Route de Ferney 106 (Genf) | Domäne La Pastorale ([Q29700302](https://www.wikidata.org/wiki/Q29700302)) | putz, Wand #b9554a, Läden #2f4f3d | [Foto](https://commons.wikimedia.org/wiki/File:Domaine_de_La_Pastorale_02.jpg) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Place de l'Ile 1 (Genf) | Halles de l’Île ([Q29700552](https://www.wikidata.org/wiki/Q29700552)) | kalkstein, Wand #e9e6dc | [Foto](https://commons.wikimedia.org/wiki/File:Halles_de_l%E2%80%99%C3%8Ele_02.JPG) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Rue de Chantepoulet 25 (Genf) | Wohngebäude Roux ([Q29700629](https://www.wikidata.org/wiki/Q29700629)) | sandstein, Wand #cdc4ae | [Foto](https://commons.wikimedia.org/wiki/File:Immeuble_Roux.jpg) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Rue de Coutance 4 (Genf) | Wohngebäude des Häuserblocks Coutance-Rousseau-Etuves ([Q29700804](https://www.wikidata.org/wiki/Q29700804)) | putz_glatt, Wand #d8d6cd | [Foto](https://commons.wikimedia.org/wiki/File:Rue_de_Grenus_Gen%C3%A8ve.jpg) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Rue du Rhône 17 (Genf) | Haus Gallopin ([Q29701017](https://www.wikidata.org/wiki/Q29701017)) | gruenderzeit, Wand #ece2bb, Sockel #8e7f84 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_Gallopin.jpg) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Rue des Moulins 1 (Genf) | Usine Vacheron & Constantin ([Q29701375](https://www.wikidata.org/wiki/Q29701375)) | gruenderzeit, Wand #dbd0ae | [Foto](https://commons.wikimedia.org/wiki/File:Atelier_Vacheron_%26_Constantin_03.JPG) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Rue des Bains 34 (Genf) | Stiftung für zeitgenössische Kunst der Stadt Genf (FMAC) ([Q16636570](https://www.wikidata.org/wiki/Q16636570)) | industrie, Wand #bcb2a3 | [Foto](https://commons.wikimedia.org/wiki/File:Geneve_mamco_2011-09-24_11_31_48_PICT4888.JPG) · Romano1246 · CC BY-SA 3.0 · 2011 |
| Quai du Rhône 12 (Genf) | La Criée, Interdisziplinäre Forschungsgemeinschaft für Erziehung und Kindheit ([Q27481242](https://www.wikidata.org/wiki/Q27481242)) | putz_glatt, Wand #c4bcab, Sockel #9a9893 | [Foto](https://commons.wikimedia.org/wiki/File:La_Cri%C3%A9e_(Communaut%C3%A9_de_recherche_interdisciplinaire_sur_l%E2%80%99%C3%A9ducation_et_l%E2%80%99enfance).jpg) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Rue du Village-Suisse 5 (Genf) | École du Mail ([Q122097859](https://www.wikidata.org/wiki/Q122097859)) | putz_glatt, Wand #dbd1bc | [Foto](https://commons.wikimedia.org/wiki/File:%C3%89cole_du_Mail-01.jpg) · MHM55 · CC BY-SA 4.0 · 2020 |
| Rue Gabrielle-Perret-Gentil 4 (Genf) | Genfer Universitätskrankenhäuser ([Q3145370](https://www.wikidata.org/wiki/Q3145370)) | modern, Wand #c9cfca | [Foto](https://commons.wikimedia.org/wiki/File:Facade_du_B%C3%A2timent_Gustave_Julliard_des_HUG.jpg) · Franck.schneider · CC BY-SA 4.0 · 2018 |
| Avenue Dumas 21 (Genf) | Jüdische Bibliothek Genf "Gérard Nordmann" ([Q27481080](https://www.wikidata.org/wiki/Q27481080)) | modern, Wand #ebece9 | [Foto](https://commons.wikimedia.org/wiki/File:Biblioth%C3%A8que_juive_de_Gen%C3%A8ve_G%C3%A9rard_Nordmann.JPG) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Passage de la Tour 2 (Genf) | Genfer Ikonographie-Zentrum ([Q29479481](https://www.wikidata.org/wiki/Q29479481)) | modern, Wand #a8afa7 | [Foto](https://commons.wikimedia.org/wiki/File:Centre_d%27iconographie_genevoise.JPG) · Grototoro · CC BY-SA 3.0 · 2012 |
| Place de Sardaigne 2 (Genf) | Museum Carouge ([Q27479962](https://www.wikidata.org/wiki/Q27479962)) | putz, Wand #ebe5d6, Läden #2f7f86 | [Foto](https://commons.wikimedia.org/wiki/File:Mus%C3%A9e_de_Carouge.JPG) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Avenue Eugène-Lance 4 (Genf) | Dreifaltigkeitskirche (Lancy) ([Q29711148](https://www.wikidata.org/wiki/Q29711148)) | kirche, Wand #8e8a7f | [Foto](https://commons.wikimedia.org/wiki/File:Dreifaltigkeitskirche_in_Lancy.jpg) · Silin2005 · CC BY-SA 3.0 · 2013 |
| Place Duchene 16 (Genf) | salle du Conseil municipal ([Q29711279](https://www.wikidata.org/wiki/Q29711279)) | kirche, Wand #e0dac7 | [Foto](https://commons.wikimedia.org/wiki/File:Onex-SalleMunicipal.jpg) · MHM-com · CC BY-SA 3.0 · 2011 |
| Rue Gaudy-Le-Fort 17 (Genf) | chapelle d'Onex ([Q120752459](https://www.wikidata.org/wiki/Q120752459)) | kirche, Wand #f0efea | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Gaudy-Le-Fort_17-chapelle-a.jpg) · MHM55 · CC BY-SA 4.0 · 2026 |
| Chemin William-Lescaze 30 (Genf) | Domäne Cayla ([Q29700261](https://www.wikidata.org/wiki/Q29700261)) | kalkstein, Wand #d0cbbf, Läden #8e9693 | [Foto](https://commons.wikimedia.org/wiki/File:Domaine_Cayla.JPG) · Franck Schneider · CC BY-SA 3.0 · 2013 |
| Avenue d'Aïre 75 (Genf) | Domäne Masset ([Q29700334](https://www.wikidata.org/wiki/Q29700334)) | sandstein, Wand #bdb8aa, Läden #a9bcd0 | [Foto](https://commons.wikimedia.org/wiki/File:Campagne_Masset_-_Rassemblement_-_Fa%C3%A7ade_sud_maison.jpg) · Credits to Mourad Ben Abdallah / Wikimedia Commons · CC BY-SA 4.0 · 2025 |
| Boulevard Carl-Vogt 65 (Genf) | Ethnographisches Museum Genf ([Q1955752](https://www.wikidata.org/wiki/Q1955752)) | modern, Wand #e2e3e2 | [Foto](https://commons.wikimedia.org/wiki/File:Mus%C3%A9e_d%27ethnographie_de_Gen%C3%A8ve_(32665256617).jpg) · Torbjorn Toby Jorgensen · CC BY-SA 2.0 · 2019 |
| Rue des Vieux-Grenadiers 10 (Genf) | MAMCO / Museum für moderne und zeitgenössische Kunst ([Q3329535](https://www.wikidata.org/wiki/Q3329535)) | industrie, Wand #bcb2a3 | [Foto](https://commons.wikimedia.org/wiki/File:Geneve_mamco_2011-09-24_11_31_56_PICT4889.JPG) · Romano1246 · CC BY-SA 3.0 · 2011 |
| Avenue de Sainte-Clotilde 24 (Genf) | École de Cité-Jonction ([Q122159274](https://www.wikidata.org/wiki/Q122159274)) | backstein, Wand #a44b3b | [Foto](https://commons.wikimedia.org/wiki/File:%C3%89cole_de_Cit%C3%A9-Jonction-SteClo24-2.jpg) · MHM55 · CC BY-SA 4.0 · 2020 |
| Boulevard James-Fazy 23 (Genf) | Hotel Cornavin ([Q3145463](https://www.wikidata.org/wiki/Q3145463)) | hotel, Wand #d8ceb5 | [Foto](https://commons.wikimedia.org/wiki/File:H%C3%B4tel_Cornavin-20260403-01.jpg) · MHM55 · CC BY-SA 4.0 · 2026 |
| Rue de Montbrillant 94 (Genf) | Haut Commissariat des Nations Unies pour les réfugiés (UNHCR) ([Q16303470](https://www.wikidata.org/wiki/Q16303470)) | modern, Wand #ebedeb | [Foto](https://commons.wikimedia.org/wiki/File:Garage_des_Nations_02_11.jpg) · Хрюша · CC BY-SA 3.0 · 2011 |

## Livegang 27 (15.12.2026)

- Beide Live-Branches stehen auf 6712019: 87 Fassaden aus Wikidata-Objekten in Freiburg.
- Geändert sind nur Stildaten (`stil/kantone/fr.json`, `media/stil.json`). Kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` mit 2833 Wahrzeichen.
- Live-Test an der Route de la Fonderie in Freiburg:
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler;
  - Objektdateien mit Status 200;
  - 19 von 20 Luftbildern über den Hintergrundweg.
- Die Schokoladefabrik Villars erscheint live in rotem Backstein.

## Fassaden aus Wikidata-Objekten, dritte Runde: Freiburg (15.12.2026)

Gleiches Verfahren wie in den ersten beiden Runden. Freiburg hat besonders viele Wikidata-Objekte mit Adresse, vor allem Altstadthäuser aus Molassesandstein und Mietshäuser im Pérolles- und Gambach-Quartier.

- **Suche:** 260 Wikidata-Objekte, 223 mit freiem Bild, 198 Adressen amtlich bestätigt.
- **Zuordnung:** 116 Spielhäuser.
- **Fotos angesehen:** 116. Weggelassen sind:
  - Innenräume, ein Garten, drei Luftbilder;
  - verdeckte oder zu weit entfernte Häuser (neun), zwei Fotos mit dem Haus im Schatten, ein Dämmerungsfoto, ein efeubewachsenes Schloss;
  - Fotos mit verfälschten Farben (HDR-Look, Farbstich);
  - eine Häuserzeile von oben, Fotos mit zwei gleich wichtigen Häusern, eine halb rote, halb helle Fassade;
  - ein Bild, das sich nicht laden liess.
- **Nicht eingetragen oder zurückgenommen:**
  - Place du Petit-Saint-Jean 7 und Rue d'Or 5: Sie haben schon Einträge aus einer früheren Commons-Runde. Das Eintragswerkzeug überspringt jetzt gleichnamige Einträge im Umkreis von 150 m selbst.
  - Avenue du Midi 19: Sie liegt auf demselben Spielhaus wie Nr. 17.
- **Farben:** von Auge aus besonnten Teilen abgelesen, genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 87 neue Einträge in der Freiburger Kantonsdatei.
  - Landesweit sind es jetzt 2833 Wahrzeichen auf Spielgebäuden.
  - Gegenüber dem vorherigen Stand: 87 neu, 0 geändert, 0 entfallen.
  - Kein neuer Eintrag hat dasselbe Rechteck wie ein anderer oder überlappt einen mehr als zu 80 %. Teilüberlappungen bis 48 % gibt es bei Nachbarhäusern in der Rue Jean-Grimoux, der Rue de Lausanne, der Avenue du Midi und der Route de Villars.
  - Unverändert 720 automatisch erkannte Kirchen.
  - Die Kantonsdatei ist nur ergänzt.
- **Sichtprüfung** (lokal, vorher und nachher, Route de la Fonderie und Boulevard de Pérolles): 0 Seitenfehler.
  - Die Schokoladefabrik Villars an der Route de la Fonderie 2 erscheint jetzt in rotem Backstein statt in Grau.

| Adresse | Wikidata-Objekt | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Grand-Rue 68 (Freiburg) | Haus de Castella de Berlens, später Cercle de la Grande Société ([Q29479091](https://www.wikidata.org/wiki/Q29479091)) | sandstein, Wand #c3c2b3 | [Foto](https://commons.wikimedia.org/wiki/File:Grand_Society_Nov_2010.jpg) · WWHenderson20 · CC BY-SA 3.0 · 2010 |
| Place de l'Hôtel-de-Ville 1 (Freiburg) | Haus von Baron Alfred d’Alt ([Q29479131](https://www.wikidata.org/wiki/Q29479131)) | sandstein, Wand #a09a7c, Läden #e5e3dc | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Alt_Fribourg_Aug_2010.jpg) · WWHenderson20 · CC BY-SA 3.0 · 2010 |
| Rue Pierre-Aeby 3 (Freiburg) | Haus Tobie de Castella de Delley ([Q29479132](https://www.wikidata.org/wiki/Q29479132)) | sandstein, Wand #b9baa9 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_de_Castella_Apr_2011.JPG) · WWHenderson20 · CC BY-SA 3.0 · 2011 |
| Grand-Rue 55 (Freiburg) | Haus von François-Prosper de Castella de Villardin ([Q29479134](https://www.wikidata.org/wiki/Q29479134)) | sandstein, Wand #a7aa9b | [Foto](https://commons.wikimedia.org/wiki/File:De_Castella_House_Fribourg_Aug_2010.jpg) · WWHenderson20 · CC BY-SA 3.0 · 2010 |
| Grand-Rue 67 (Freiburg) | Haus von Pierre de Gottrau de Granges, genannt Les Tornalettes ([Q29479136](https://www.wikidata.org/wiki/Q29479136)) | sandstein, Wand #c9c4b2 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Grand-Rue_67_Maison_de_Gottrau_841.jpg) · GFreihalter · CC BY-SA 4.0 · 2024 |
| Grand-Rue 59 (Freiburg) | Haus von Jean-François d’Ammann de Macconens ([Q29479137](https://www.wikidata.org/wiki/Q29479137)) | sandstein, Wand #aeb3a6 | [Foto](https://commons.wikimedia.org/wiki/File:D%27Ammann_de_Macconens_House_Fribourg_Aug_2010.jpg) · WWHenderson20 · CC BY-SA 3.0 · 2010 |
| Grand-Rue 10 (Freiburg) | Haus de Gottrau, später de Buman ([Q29479141](https://www.wikidata.org/wiki/Q29479141)) | sandstein, Wand #b5b4a8 | [Foto](https://commons.wikimedia.org/wiki/File:House_de_Gottrau_puis_de_Buman_(Grand-Rue_10,_Fribourg).jpg) · WWHenderson20 · CC BY-SA 3.0 · 2010 |
| Ruelle des Maçons 1 (Freiburg) | Ehemaliges Zunfthaus Maurer ([Q29689901](https://www.wikidata.org/wiki/Q29689901)) | stein, Wand #b6b1a3 | [Foto](https://commons.wikimedia.org/wiki/File:Ancienne_abbaye_des_Ma%C3%A7ons_Fribourg_03.jpg) · Matutinho · CC BY-SA 4.0 · 2024 |
| Rue de Lausanne 2 (Freiburg) | Ehemaliges Gasthaus du Cheval Blanc ([Q29689979](https://www.wikidata.org/wiki/Q29689979)) | sandstein, Wand #cbc6ab | [Foto](https://commons.wikimedia.org/wiki/File:Ancienne_auberge_du_Cheval_Blanc_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Rue du Pont-Muré 16 (Freiburg) | Haus und Apotheke von Pierre Gendre, später Brasserie du Gothard ([Q29690239](https://www.wikidata.org/wiki/Q29690239)) | sandstein, Wand #c9c8bf | [Foto](https://commons.wikimedia.org/wiki/File:Rue_du_Pont-Mur%C3%A9_16_FR01.jpg) · Martin Thurnherr · CC BY-SA 4.0 · 2024 |
| Rue de Lausanne 12 (Freiburg) | Gotisches Haus ([Q29693178](https://www.wikidata.org/wiki/Q29693178)) | sandstein, Wand #bdbab0 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Rue_de_Lausanne_12_(cropped).jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Rue de Lausanne 16 (Freiburg) | Neugotisches Mietshaus Pasquier-Castella ([Q29693196](https://www.wikidata.org/wiki/Q29693196)) | sandstein, Wand #c6c1ae | [Foto](https://commons.wikimedia.org/wiki/File:Rue_de_Lausanne_16_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Grand-Rue 13 (Freiburg) | Ehemaliger katholischer Zirkel ([Q29693882](https://www.wikidata.org/wiki/Q29693882)) | sandstein, Wand #c5c4ba | [Foto](https://commons.wikimedia.org/wiki/File:Grand-Rue_13_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Grand-Rue 17 (Freiburg) | Maison (1740–50) ([Q29693928](https://www.wikidata.org/wiki/Q29693928)) | sandstein, Wand #c9c2a9 | [Foto](https://commons.wikimedia.org/wiki/File:Grand-Rue_17_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Stalden 20 (Freiburg) | Gotisches Handwerkerhaus ([Q29693957](https://www.wikidata.org/wiki/Q29693957)) | putz, Wand #e9e8e3 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Stalden_20_Gotisches_Handwerkerhaus.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Grand-Rue 6 (Freiburg) | Haus de Castella dann Cercle de l’Union ([Q29693989](https://www.wikidata.org/wiki/Q29693989)) | sandstein, Wand #bab9b1 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Grand-Rue_6_Haus_de_Castella_dann_Cercle_de_l_Union.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Grand-Rue 58 (Freiburg) | Haus von Diesbach-Steinbrugg, heute Schweizer Nähmaschinenmuseum, auch Wassmer-Museum genannt ([Q29694105](https://www.wikidata.org/wiki/Q29694105)) | sandstein, Wand #c9c1a6 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_de_Diesbach-Steinbrugg,_Fribourg.JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Rue Pierre-Aeby 16 (Freiburg) | Haus von Jean-Antoine de Reynold und später d'Affry. Wohnsitz von Louis d'Affry, 1. Landamann der Schweiz ([Q29694291](https://www.wikidata.org/wiki/Q29694291)) | putz_glatt, Wand #ebeae5, Sockel #9a9a94 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_Louis_d%27Affry_1860,18-19e,_Fribourg.jpg) · MaxalTh · CC BY-SA 4.0 · 2018 |
| Rue de Lausanne 90 (Freiburg) | Ursulinenkloster ([Q29479106](https://www.wikidata.org/wiki/Q29479106)) | putz, Wand #d2ccb4 | [Foto](https://commons.wikimedia.org/wiki/File:Convent_Ursulines_Apr_2011.jpg) · WWHenderson20 · CC BY-SA 3.0 · 2011 |
| Rue des Alpes 14 (Freiburg) | Haus Fégely-d'Estavayer, genannt Vicarino ([Q29479133](https://www.wikidata.org/wiki/Q29479133)) | sandstein, Wand #b5b3a1 | [Foto](https://commons.wikimedia.org/wiki/File:House_F%C3%A9gely_d-Estavayer_Jan_2011.jpg) · WWHenderson20 · CC BY-SA 3.0 · 2011 |
| Rue de la Neuveville 46 (Freiburg) | Haus Fégely, später Kaemmerling, ehemalige Gerberei Deillon ([Q29479146](https://www.wikidata.org/wiki/Q29479146)) | sandstein, Wand #ccc5b1 | [Foto](https://commons.wikimedia.org/wiki/File:Tannerie_Deillon.jpg) · Joellenoth · CC BY-SA 3.0 · 2011 |
| Rue de Lausanne 32 (Freiburg) | Ehemalige Auberge de la Couronne – Haus Fégely ([Q29689930](https://www.wikidata.org/wiki/Q29689930)) | sandstein, Wand #a7a28c | [Foto](https://commons.wikimedia.org/wiki/File:Maison_de_Fegely_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Rue des Alpes 6 (Freiburg) | Ehemalige Ursulinen-Haushaltsschule ([Q29690488](https://www.wikidata.org/wiki/Q29690488)) | putz_glatt, Wand #d0d0c3 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Rue_des_Alpes_6_Ehemalige_Ursulinen-Haushaltsschule.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Rue Jean-Grimoux 8 (Freiburg) | Immeuble de rapport ([Q29692872](https://www.wikidata.org/wiki/Q29692872)) | gruenderzeit, Wand #edede9, Sockel #8f9488 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Jean-Grimoux_8_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Rue Jean-Grimoux 10 (Freiburg) | Immeuble de rapport ([Q29692891](https://www.wikidata.org/wiki/Q29692891)) | gruenderzeit, Wand #ebeadf, Sockel #a6a59b | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Jean-Grimoux_10_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Rue Jean-Grimoux 12 (Freiburg) | Immeuble de rapport ([Q29692908](https://www.wikidata.org/wiki/Q29692908)) | gruenderzeit, Wand #eeeeea, Sockel #9a9480 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Jean-Grimoux_12_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Rue Jean-Grimoux 14 (Freiburg) | Immeuble de rapport ([Q29692926](https://www.wikidata.org/wiki/Q29692926)) | gruenderzeit, Wand #efefeb, Sockel #a19b83 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Jean-Grimoux_14_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Rue Jean-Grimoux 2 (Freiburg) | Mietshäuser Hogg & Duriaux, Cacciami, Wyss, Gougain, Wyss & Bessner, Pavoni & Demarchi ([Q29693041](https://www.wikidata.org/wiki/Q29693041)) | gruenderzeit, Wand #eeeeea, Sockel #c1b58f | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Jean-Grimoux_2_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Rue Jean-Grimoux 4 (Freiburg) | Immeuble de rapport ([Q29693055](https://www.wikidata.org/wiki/Q29693055)) | gruenderzeit, Wand #edede8, Sockel #a2a397 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Jean-Grimoux_4_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Rue Jean-Grimoux 6 (Freiburg) | Immeuble de rapport ([Q29693071](https://www.wikidata.org/wiki/Q29693071)) | gruenderzeit, Wand #eeeeea, Sockel #a3a498 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Jean-Grimoux_6_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Rue de Lausanne 61 (Freiburg) | Mietshaus ([Q29693211](https://www.wikidata.org/wiki/Q29693211)) | sandstein, Wand #aea891 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_de_Lausanne_61_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Rue de Lausanne 63 (Freiburg) | Spätgotisches Haus ([Q29693228](https://www.wikidata.org/wiki/Q29693228)) | putz, Wand #d9d8d1 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_de_Lausanne_63_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Rue de Lausanne 39 (Freiburg) | Haus Philippe-François de Gottrau de Pensier ([Q29693499](https://www.wikidata.org/wiki/Q29693499)) | sandstein, Wand #b8b7a5 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_de_Gottrau,_Fribourg.JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Rue de Lausanne 80 (Freiburg) | Haus Von der Weid de Seedorf ([Q29693515](https://www.wikidata.org/wiki/Q29693515)) | sandstein, Wand #c9c0a6 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_von_der_Weid_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Escaliers du Court-Chemin 11 (Freiburg) | Haus ([Q29693854](https://www.wikidata.org/wiki/Q29693854)) | sandstein, Wand #b2ae9e | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Escaliers_du_Court-Chemin_Nr11_1K4A8573.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Rue des Alpes 26 (Freiburg) | Haus von Henri-Ignace de Maillardoz ([Q29693974](https://www.wikidata.org/wiki/Q29693974)) | sandstein, Wand #a4a593 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Rue_des_Alpes_26_Haus_von_Henri-Ignace_de_Maillardoz.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Rue de Morat 11 (Freiburg) | Haus Ammann ([Q29694022](https://www.wikidata.org/wiki/Q29694022)) | sandstein, Wand #b5ab8e | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Ammann,_genannt_Villa_Chantal,_Murtengasse_11_-_Freiburg_03.jpg) · Martin Thurnherr · CC BY-SA 4.0 · 2024 |
| Rue des Alpes 2 (Freiburg) | Pensionat der Ursulininnen ([Q29694369](https://www.wikidata.org/wiki/Q29694369)) | putz_glatt, Wand #e6e1d0, Sockel #a49c82 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Rue_des_Alpes_2-front.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Route de la Fonderie 2 (Freiburg) | Fabrikgebäude Chocolat Villars mit Transformatorstation und Dampfmaschine ([Q3559066](https://www.wikidata.org/wiki/Q3559066)) | backstein, Wand #a9644b | [Foto](https://commons.wikimedia.org/wiki/File:Villars_Sep_2010.jpg) · WWHenderson20 · CC BY-SA 3.0 · 2010 |
| Boulevard de Pérolles 39 (Freiburg) | Mietshaus Sallin ([Q29479129](https://www.wikidata.org/wiki/Q29479129)) | backstein, Wand #b56f58 | [Foto](https://commons.wikimedia.org/wiki/File:Sallin_Apt_Building_Apr_2011.JPG) · WWHenderson20 · CC BY-SA 3.0 · 2011 |
| Avenue Jean-Paul Ii 16 (Freiburg) | Bauernhof des Landguts Chollet au Guintzet ([Q29479270](https://www.wikidata.org/wiki/Q29479270)) | putz, Wand #c7b99c | [Foto](https://commons.wikimedia.org/wiki/File:Farm_House_Chollot_au_Guintzet_May_2011.jpg) · WWHenderson20 · CC BY-SA 3.0 · 2011 |
| Boulevard de Pérolles 1 (Freiburg) | Hauptsitz der Freiburger Kantonalbank ([Q29690175](https://www.wikidata.org/wiki/Q29690175)) | buero, Wand #5f6a67 | [Foto](https://commons.wikimedia.org/wiki/File:Banque_cantonale_de_Fribourg.JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Route des Cliniques 17 (Freiburg) | Augenklinik ([Q29690356](https://www.wikidata.org/wiki/Q29690356)) | putz_glatt, Wand #e0cdac, Sockel #8f9a8a | [Foto](https://commons.wikimedia.org/wiki/File:Route_des_cliniques_17_Fribourg_01.jpg) · Martin Thurnherr · CC BY-SA 4.0 · 2024 |
| Avenue du Midi 3 (Freiburg) | Bodevin-Gebäude, Avenue du Midi 5 ([Q29690624](https://www.wikidata.org/wiki/Q29690624)) | gruenderzeit, Wand #ebe5d7 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Avenue_du_Midi_3-7_1K4A1715.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Avenue du Midi 7 (Freiburg) | Bodevin-Gebäude, Avenue du Midi 7 ([Q29690634](https://www.wikidata.org/wiki/Q29690634)) | gruenderzeit, Wand #ebe5d7 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Avenue_du_Midi_3-7_1K4A1718.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Avenue du Midi 17 (Freiburg) | Mietshaus des Unternehmers Hercule Hogg-Mons, Avenue du Midi 17 ([Q29693563](https://www.wikidata.org/wiki/Q29693563)) | gruenderzeit, Wand #efefeb, Sockel #9ea197 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Avenue_du_Midi_17_1K4A9445.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Route de Villars 9 (Freiburg) | Mietshaus 9 ([Q29693598](https://www.wikidata.org/wiki/Q29693598)) | gruenderzeit, Wand #ebece9, Sockel #a6aa9f | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Route_de_Villars_9_1K4A9609.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Route de Villars 5 (Freiburg) | Mietshaus 5 ([Q29693663](https://www.wikidata.org/wiki/Q29693663)) | gruenderzeit, Wand #eceeeb, Sockel #969b91 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Route_de_Villars_5_1K4A9619.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Route de Villars 11 (Freiburg) | Mietshaus 11 ([Q29693679](https://www.wikidata.org/wiki/Q29693679)) | gruenderzeit, Wand #edeeeb | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Route_de_Villars_11_1K4A9608.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Route de Villars 1 (Freiburg) | Café Beau-Site und Mietshäuser des Anwalts Alfred Blanc ([Q29693742](https://www.wikidata.org/wiki/Q29693742)) | gruenderzeit, Wand #e6e7e3 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Route_de_Villars_3-11_1K4A9605.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Chemin de Bethléem 22 (Freiburg) | Mietvilla von Léon Cacciami ([Q29694505](https://www.wikidata.org/wiki/Q29694505)) | modern, Wand #e6e5e0 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Chemin_de_Bethl%C3%A9em_22_1K4A9581.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Chemin du Musée 4 (Freiburg) | Hochschule für Wirtschaft Freiburg ([Q30594328](https://www.wikidata.org/wiki/Q30594328)) | buero, Wand #d7d8d6 | [Foto](https://commons.wikimedia.org/wiki/File:HEG_HSW_Fribourg.jpg) · Underscorer · CC BY-SA 4.0 · 2017 |
| Route de Villars 7 (Freiburg) | Mietshaus 7 ([Q126759433](https://www.wikidata.org/wiki/Q126759433)) | gruenderzeit, Wand #ecedeb, Sockel #a0a499 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Route_de_Villars_7_1K4A9617.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Rue de Morat 36 (Freiburg) | Pädagogische Hochschule Freiburg ([Q2120191](https://www.wikidata.org/wiki/Q2120191)) | putz_glatt, Wand #e5d9ab | [Foto](https://commons.wikimedia.org/wiki/File:P%C3%A4dagogische_Hochschule_Freiburg-Schweiz_Villa_Hauptfassade.jpg) · Martin Thurnherr · CC BY-SA 4.0 · 2010 |
| Derrière-les-Jardins 2 (Freiburg) | Schweizer Figurentheatermuseum ([Q3330808](https://www.wikidata.org/wiki/Q3330808)) | putz, Wand #e6dcb8, Läden #c0472c | [Foto](https://commons.wikimedia.org/wiki/File:Mus%C3%A9e_suisse_de_la_Marionnette_2016.jpg) · Quadrien · CC BY-SA 4.0 · 2016 |
| Rue de Morat 44 (Freiburg) | Schloss La Poya ([Q7236968](https://www.wikidata.org/wiki/Q7236968)) | sandstein, Wand #c6ae78, Sockel #a09d93 | [Foto](https://commons.wikimedia.org/wiki/File:Castle_de_la_Poya_Jan_2011.jpg) · WWHenderson20 · CC BY-SA 3.0 · 2011 |
| Rue d'Or 24 (Freiburg) | Auberge de la Cigogne ([Q29479076](https://www.wikidata.org/wiki/Q29479076)) | bemalt, Wand #dbd2bc | [Foto](https://commons.wikimedia.org/wiki/File:Auberge_de_la_Cigogne_Jun_2011.jpg) · WWHenderson20 · CC BY-SA 3.0 · 2011 |
| Rue de la Lenda 1 (Freiburg) | Haus Kuenlin, später Pfarrhaus der Pfarrei Saint-Maurice ([Q29479107](https://www.wikidata.org/wiki/Q29479107)) | sandstein, Wand #b6b8a9 | [Foto](https://commons.wikimedia.org/wiki/File:Cure_Rue_de_la_Lenda_1_Apr_2011.JPG) · WWHenderson20 · CC BY-SA 3.0 · 2011 |
| Rue de Zaehringen 13 (Freiburg) | Haus Velga, d’Englisberg, später Techtermann ([Q29479143](https://www.wikidata.org/wiki/Q29479143)) | sandstein, Wand #aeb1a3 | [Foto](https://commons.wikimedia.org/wiki/File:Techtermann_Nov_2010.jpg) · WWHenderson20 · CC BY-SA 3.0 · 2010 |
| Rue d'Or 13 (Freiburg) | Gotisches Haus ([Q29479147](https://www.wikidata.org/wiki/Q29479147)) | sandstein, Wand #cbc6b6 | [Foto](https://commons.wikimedia.org/wiki/File:House_Rue_d_Or_13_Apr_2011.jpg) · WWHenderson20 · CC BY-SA 3.0 · 2011 |
| Uebewil 103 (Freiburg) | Kapelle St. Jakobus, dann Heiligkreuz ([Q29689393](https://www.wikidata.org/wiki/Q29689393)) | kirche, Wand #ece9e2 | [Foto](https://commons.wikimedia.org/wiki/File:Kapelle_Uebewil_01_FR.JPG) · Martin Thurnherr · CC BY-SA 4.0 · 2020 |
| Rue des Forgerons 9 (Freiburg) | Ehemaliges Gasthaus de la Couronne ([Q29689914](https://www.wikidata.org/wiki/Q29689914)) | sandstein, Wand #b0aa96 | [Foto](https://commons.wikimedia.org/wiki/File:Auberge_Couronne_Fribourg_02.jpg) · Martin Thurnherr · CC BY-SA 4.0 · 2024 |
| Grand-Rue 37 (Freiburg) | Ehemaliges Gasthaus Weisses Kreuz ([Q29689962](https://www.wikidata.org/wiki/Q29689962)) | sandstein, Wand #b3b2a0 | [Foto](https://commons.wikimedia.org/wiki/File:Grand-Rue_37_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Rue des Forgerons 1 (Freiburg) | Gasthaus Engel ([Q29690089](https://www.wikidata.org/wiki/Q29690089)) | putz, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Rue_des_Forgerons_1_1K4A6367.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Grand-Rue 36 (Freiburg) | Haus und Café du Belvédère ([Q29690222](https://www.wikidata.org/wiki/Q29690222)) | putz, Wand #dad3c0 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Grand_Rue_36-top.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Route de Bourguillon 17 (Freiburg) | Kapelle Notre-Dame de Bourguillon ([Q29690272](https://www.wikidata.org/wiki/Q29690272)) | kirche, Wand #eceae4 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_-_%C3%89glise_Notre-Dame_de_Bourguillon_-_1.jpg) · This illustration was made by Peter Potrowl.
| Rue des Forgerons 19 (Freiburg) | Wachthaus am Berntor ([Q29690424](https://www.wikidata.org/wiki/Q29690424)) | putz, Wand #cfcbbd, Läden #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Rue_des_Forgerons_19_1K4A6287.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Route de Bourguillon 13 (Freiburg) | Pfarrhaus von Bourguillon ([Q29690441](https://www.wikidata.org/wiki/Q29690441)) | sandstein, Wand #bfb18b | [Foto](https://commons.wikimedia.org/wiki/File:Cure_de_Bourguillon.jpg) · MaxalTh · CC BY-SA 4.0 · 2018 |
| Avenue du Général-Guisan 53 (Freiburg) | Primarschule Jura ([Q29690537](https://www.wikidata.org/wiki/Q29690537)) | putz_glatt, Wand #e3d8b5 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Avenue_de_G%C3%A9n%C3%A9ral-Guisan_Nr53_1K4A9886.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Route de Bourguillon 15 (Freiburg) | Herberge Trois-Tours ([Q29690608](https://www.wikidata.org/wiki/Q29690608)) | putz, Wand #e8ebea, Läden #8fa3ad | [Foto](https://commons.wikimedia.org/wiki/File:H%C3%B4tel_des_Trois-Tours,_Bourguillon.jpg) · MaxalTh · CC BY-SA 4.0 · 2018 |
| Rue de Zaehringen 1 (Freiburg) | Privathaus von Simon-Nicolas von Lenzbourg ([Q29693342](https://www.wikidata.org/wiki/Q29693342)) | putz_glatt, Wand #e3dcc6, Sockel #c1b38e | [Foto](https://commons.wikimedia.org/wiki/File:Rue_de_Zaehringen_2_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Chemin des Kybourg 10a (Freiburg) | Mehrfamilienhaus ([Q29693774](https://www.wikidata.org/wiki/Q29693774)) | wohnblock, Wand #b2aea5 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Chemin_des_Kybourg_10A_1K4A9267.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Route des Vieux-Chênes 5 (Freiburg) | Gebäude Sicoop ([Q29693805](https://www.wikidata.org/wiki/Q29693805)) | wohnblock, Wand #ebebe9 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Route_des_Vieux-Ch%C3%AAnes_5-7_1K4A5352.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Grand-Rue 27 (Freiburg) | Haus von François-Philippe Von der Weid ([Q29693913](https://www.wikidata.org/wiki/Q29693913)) | sandstein, Wand #b3ad98 | [Foto](https://commons.wikimedia.org/wiki/File:Grand-Rue_27_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Grand-Rue 32 (Freiburg) | Haus Praroman ([Q29694190](https://www.wikidata.org/wiki/Q29694190)) | laube, Wand #dad6ca | [Foto](https://commons.wikimedia.org/wiki/File:Maison_de_Praroman_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Rue de la Palme 2 (Freiburg) | Schmiede La Balme genannt Maison Mooses ([Q29694235](https://www.wikidata.org/wiki/Q29694235)) | stein, Wand #c9c1b2 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Rue_de_la_Palme_2_1K4A6346.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Grand-Rue 51 (Freiburg) | Haus von Nicolas de Weck, heute Präfektur ([Q29694424](https://www.wikidata.org/wiki/Q29694424)) | sandstein, Wand #d1c8ad | [Foto](https://commons.wikimedia.org/wiki/File:Pr%C3%A9fecture_%C3%A0_Fribourg.JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Uebewil 111 (Freiburg) | Schloss Uebewil ([Q67772496](https://www.wikidata.org/wiki/Q67772496)) | putz, Wand #ece9e0 | [Foto](https://commons.wikimedia.org/wiki/File:Schloss_Uebewil_FR_04.JPG) · Martin Thurnherr · CC BY-SA 4.0 · 2020 |
| Grand-Rue 29 (Freiburg) | Haus de Gottrau de Billens ([Q116821398](https://www.wikidata.org/wiki/Q116821398)) | putz_glatt, Wand #d8d6ce | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Grand-Rue_29_Haus_de_Gottrau_de_Billens.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Avenue Jean-Gambach 24 (Freiburg) | Villa Mayer-Daguet, aktuell Hahnloser ([Q29479154](https://www.wikidata.org/wiki/Q29479154)) | putz, Wand #e7e1cd | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Meyer_Jan_2011.jpg) · WWHenderson20 · CC BY-SA 3.0 · 2011 |
| Rue de l'Hôpital 25 (Freiburg) | Café de la Chaumière du Nord ([Q29690206](https://www.wikidata.org/wiki/Q29690206)) | sandstein, Wand #b5ab8d | [Foto](https://commons.wikimedia.org/wiki/File:Caf%C3%A9_de_la_Chaumi%C3%A8re_du_Nord.JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Rue Hans-Fries 3 (Freiburg) | Immeuble de rapport ([Q29692856](https://www.wikidata.org/wiki/Q29692856)) | putz_glatt, Wand #ebebe8 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Hans-Fries_3_(Fribourg).JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Rue Jean-Grimoux 16 (Freiburg) | Immeuble de rapport ([Q29692943](https://www.wikidata.org/wiki/Q29692943)) | gruenderzeit, Wand #efefeb, Läden #b8643f, Sockel #9f9a88 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Jean-Grimoux_16_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Rue Hans-Fries 1 (Freiburg) | Mietshaus, Rue Hans-Fries 1 ([Q29693009](https://www.wikidata.org/wiki/Q29693009)) | modern, Wand #c7c5bd | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Hans-Fries_1_(Fribourg).JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Rue Jean-Grimoux 18 (Freiburg) | Immeuble de rapport ([Q29693087](https://www.wikidata.org/wiki/Q29693087)) | putz, Wand #efefeb, Läden #2f7a3c | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Jean-Grimoux_18_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Rue Jean-Grimoux 20 (Freiburg) | Immeuble de rapport ([Q29693103](https://www.wikidata.org/wiki/Q29693103)) | putz, Wand #edece7, Läden #2f8a7e | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Jean-Grimoux_20_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Boulevard de Pérolles 11 (Freiburg) | Mietshaus von Kurt Eggimann, Boulevard de Pérolles 11 ([Q29693437](https://www.wikidata.org/wiki/Q29693437)) | putz, Wand #d2a26c | [Foto](https://commons.wikimedia.org/wiki/File:Boulevard_de_P%C3%A9rolles_11,_Fribourg.JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |

## Livegang 26 (15.12.2026)

- Beide Live-Branches stehen auf ebdc1b2: 89 Fassaden aus Wikidata-Objekten in Luzern, Neuenburg, Lausanne und St. Gallen.
- Geändert sind nur Stildaten (`stil/kantone/*.json`, `media/stil.json`). Kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` mit 2746 Wahrzeichen.
- Live-Test an der Avenue Mon-Repos in Lausanne:
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler;
  - Objektdateien mit Status 200;
  - 20 von 21 Luftbildern über den Hintergrundweg.
- Haus Nr. 3 erscheint live rosa.

## Fassaden aus Wikidata-Objekten, zweite Runde: Luzern, Neuenburg, Lausanne, St. Gallen (15.12.2026)

Gleiches Verfahren wie in der ersten Runde (Wikidata-Objekte mit Adresse und freiem Commons-Bild, amtliche Adressprüfung, höchstens zwei GWR-Gebäude je Spielhaus, gepflegte Einträge gelten als belegt, 12-m-Kirchenregel). Die St. Galler Abfrage war im ersten Lauf an der Zeitgrenze abgebrochen und lief neu.

- **Suche:** 478 Wikidata-Objekte, 337 mit freiem Bild, 265 Adressen amtlich bestätigt.
- **Zuordnung:** 154 Spielhäuser (Luzern 29, Neuenburg 21, Lausanne 55, St. Gallen 49).
- **Fotos angesehen:** 154. Weggelassen sind:
  - Fotos ohne Fassade: Innenräume, Ausstellungsstücke, Schriftstücke, Wandteppich, Zeichnungen, Stolpersteine, Skulpturen, Brunnen, Friedhöfe, Gärten und Parks, Türen und Eingänge;
  - Luftbilder, Häuserzeilen, Strassenblicke und Fotos mit zwei gleich wichtigen Häusern;
  - verdeckte, zu weit entfernte oder im Schatten liegende Häuser, Nacht- und Dämmerungsfotos, ein Regenfoto, ein flaues Foto, ein Schwarzweissfoto;
  - mehrfarbige Fassaden ohne Hauptfarbe, unklare Zuordnung (Verkehrshaus Luzern, Raiffeisenplatz St. Gallen);
  - Hirschenplatz 12 und Weinmarkt 5 in Luzern, weil dort schon gepflegte Einträge liegen;
  - eine doppelte Adresse (Avenue DuPeyrou 7 in Neuenburg) und fünf Bilder, die sich nicht laden liessen.
- **Nach dem Eintragen zurückgenommen:** Pilatusstrasse 1 in Luzern. Das Spielhaus fällt fast ganz mit dem gepflegten Eintrag Hotel Monopol & Metropol zusammen.
- **Farben:** von Auge aus besonnten Teilen abgelesen, genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 89 neue Einträge in 4 Kantonsdateien: Lausanne 37, St. Gallen 29, Luzern 13, Neuenburg 10.
  - Landesweit sind es jetzt 2746 Wahrzeichen auf Spielgebäuden.
  - Gegenüber dem vorherigen Stand: 89 neu, 0 geändert, 0 entfallen.
  - Kein neuer Eintrag hat dasselbe Rechteck wie ein anderer oder überlappt einen mehr als zu 80 %. Teilüberlappungen bis 54 % gibt es bei Nachbarhäusern in der Luzerner Bahnhofstrasse, den St. Galler Hinterlauben und am Prieuré in Pully.
  - Unverändert 720 automatisch erkannte Kirchen.
  - Alle Kantonsdateien sind nur ergänzt.
- **Sichtprüfung** (lokal, vorher und nachher, Lausanne, St. Gallen, Neuenburg): 0 Seitenfehler.
  - Avenue Mon-Repos 3 in Lausanne erscheint jetzt rosa.
  - Die Handelsschule an der Rue des Beaux-Arts 30 in Neuenburg erscheint in gelbem Neuenburger Stein statt dunkelbraun.
  - An der Volksbadstrasse in St. Gallen nennt die Ortsanzeige den neuen Eintrag Nr. 4.

| Adresse | Wikidata-Objekt | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Frankenstrasse 7 (Luzern) | Gutenberg-Hof ([Q29785648](https://www.wikidata.org/wiki/Q29785648)) | sandstein, Wand #bcb09c | [Foto](https://commons.wikimedia.org/wiki/File:ZHB_Frankenstrasse.jpg) · ZHB Luzern · CC0 · 2021 |
| Steinhofstrasse 10 (Luzern) | Schloss Steinhof ([Q29785713](https://www.wikidata.org/wiki/Q29785713)) | putz, Wand #e8c4c3, Läden #8f9396 | [Foto](https://commons.wikimedia.org/wiki/File:Schloss_Steinhof.jpg) · Benedictus1107 · CC BY-SA 4.0 · 2016 |
| Emmenweidstrasse 90 (Luzern) | Von Moos Stahl AG, Historisches Archiv ([Q27480196](https://www.wikidata.org/wiki/Q27480196)) | putz_glatt, Wand #edeeea | [Foto](https://commons.wikimedia.org/wiki/File:Von_Moos_Archiv_IMG_4485.jpg) · WES1947 · CC BY-SA 3.0 · 2011 |
| Brandgässli 13 (Luzern) | Zunfthaus zu Schneidern ([Q29785746](https://www.wikidata.org/wiki/Q29785746)) | putz, Wand #ebe3c7, Läden #a6ac98 | [Foto](https://commons.wikimedia.org/wiki/File:Luzern_Brandg%C3%A4ssli_13.jpg) · Paebi · CC BY-SA 4.0 · 2019 |
| Bahnhofstrasse 12 (Luzern) | Mettenwyl-Haus ([Q121088593](https://www.wikidata.org/wiki/Q121088593)) | putz, Wand #edede9, Läden #b9bdba | [Foto](https://commons.wikimedia.org/wiki/File:Luzern_Bahnhofstrasse_12.jpg) · Paebi · CC BY-SA 4.0 · 2021 |
| Bahnhofstrasse 18 (Luzern) | Ehemaliges Jesuitengymnasium ([Q121163341](https://www.wikidata.org/wiki/Q121163341)) | sandstein, Wand #d3c5a2 | [Foto](https://commons.wikimedia.org/wiki/File:Bahnhofstrasse_18_Luzern_20230529_0515.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| Gerlisberg 4 (Luzern) | Kloster St. Anna ([Q1776067](https://www.wikidata.org/wiki/Q1776067)) | putz, Wand #ebe9e2, Läden #9aa592 | [Foto](https://commons.wikimedia.org/wiki/File:St._Anna-Frauenkloster_Gerlisberg_P8290204.JPG) · WES1947 · CC BY-SA 3.0 · 2013 |
| Schachenstrasse 22 (Luzern) | Landsitz Hünenberg ([Q29785539](https://www.wikidata.org/wiki/Q29785539)) | putz, Wand #e9e8e2, Läden #333333 | [Foto](https://commons.wikimedia.org/wiki/File:Huenenberg_ebikon_2013_12_27.jpg) · Gestumblindi · CC BY 3.0 · 2013 |
| Haldenstrasse 59 (Luzern) | Hotel Europa ([Q29785661](https://www.wikidata.org/wiki/Q29785661)) | hotel, Wand #e9dcae | [Foto](https://commons.wikimedia.org/wiki/File:Hotel_Europa_Haldenstrasse_P8290185.JPG) · WES1947 · CC BY-SA 3.0 · 2013 |
| Seeburgstrasse 59 (Luzern) | Hotel Seeburg mit Schiffstation ([Q29785715](https://www.wikidata.org/wiki/Q29785715)) | hotel, Wand #eeede8 | [Foto](https://commons.wikimedia.org/wiki/File:Hotel_Seeburg_mit_Schiffstation_P8290195.JPG) · WES1947 · CC BY-SA 3.0 · 2013 |
| Dreilindenstrasse 91 (Luzern) | Dreilindenpark ([Q1257952](https://www.wikidata.org/wiki/Q1257952)) | stein, Wand #b9b4a7 | [Foto](https://commons.wikimedia.org/wiki/File:Luzern_Dreilindenpark3.jpg) · Leiju · CC BY-SA 3.0 · 2011 |
| Utenberg 1 (Luzern) | Landsitz / Schlössli Utenberg mit Gartenanlage und Gartenpavillon ([Q29785682](https://www.wikidata.org/wiki/Q29785682)) | putz, Wand #e4b0a6, Läden #c9ccc6 | [Foto](https://commons.wikimedia.org/wiki/File:Landsitz_Schl%C3%B6ssli_Utenberg_P8290210_02.JPG) · WES1947 · CC BY-SA 3.0 · 2013 |
| Seeburgstrasse 58 (Luzern) | Schiffstation Hotel Seeburg ([Q121033977](https://www.wikidata.org/wiki/Q121033977)) | holz_dunkel, Wand #a5363a | [Foto](https://commons.wikimedia.org/wiki/File:Schiffstation_Seeburg_P8290189.JPG) · WES1947 · CC BY-SA 3.0 · 2013 |
| Rue de l'Observatoire 52 (Neuenburg) | Kantonales Observatorium Neuchâtel ([Q373174](https://www.wikidata.org/wiki/Q373174)) | kalkstein, Wand #d8c497 | [Foto](https://commons.wikimedia.org/wiki/File:Neuch%C3%A2tel,_observatoire_4.JPG) · Elleka · CC BY-SA 3.0 · 2011 |
| Avenue DuPeyrou 7 (Neuenburg) | Archives de la ville de Neuchâtel ([Q23783857](https://www.wikidata.org/wiki/Q23783857)) | putz_glatt, Wand #ebe3c5, Sockel #c9a868 | [Foto](https://commons.wikimedia.org/wiki/File:Galeries_de_l%27histoire_%C3%A0_Neuch%C3%A2tel.jpg) · Martouf · CC0 · 2011 |
| Faubourg de l'Hôpital 21 (Neuenburg) | Banque des Dépôts et de Gestion ([Q29786006](https://www.wikidata.org/wiki/Q29786006)) | kalkstein, Wand #d4b56f, Läden #2f5a3c | [Foto](https://commons.wikimedia.org/wiki/File:Banque_des_D%C3%A9p%C3%B4ts_et_de_Gestion.JPG) · Heddielise · CC BY-SA 3.0 · 2013 |
| Rue des Beaux-Arts 30 (Neuenburg) | Höhere Handelsschule ([Q29786012](https://www.wikidata.org/wiki/Q29786012)) | kalkstein, Wand #cfa95f | [Foto](https://commons.wikimedia.org/wiki/File:%C3%89cole_sup%C3%A9rieure_de_commerce.JPG) · Heddielise · CC BY-SA 3.0 · 2013 |
| Faubourg de l'Hôpital 68 (Neuenburg) | Petite Rochette du Faubourg ([Q29786028](https://www.wikidata.org/wiki/Q29786028)) | putz, Wand #e3d8b6, Läden #a8a89c, Sockel #cdb57c | [Foto](https://commons.wikimedia.org/wiki/File:Geb%C3%A4ude_der_kantonalen_Normalschule_(%C3%89cole_normale_cantonale).JPG) · Heddielise · CC BY-SA 3.0 · 2013 |
| Avenue du Mail 101 (Neuenburg) | Villa Lardy ([Q29786039](https://www.wikidata.org/wiki/Q29786039)) | putz, Wand #efede6, Läden #8f7d72 | [Foto](https://commons.wikimedia.org/wiki/File:Neuch%C3%A2tel,_Villa_Lardy.jpg) · Sinenomine · CC BY-SA 4.0 · 2013 |
| Rue des Terreaux 14 (Neuenburg) | Naturhistorisches Museum Neuenburg ([Q3330885](https://www.wikidata.org/wiki/Q3330885)) | kalkstein, Wand #d6b97e | [Foto](https://commons.wikimedia.org/wiki/File:Musee_dhistoire_naturelle-1.jpg) · Gab01 · CC BY-SA 3.0 · 2011 |
| Rue du Pommier 9 (Neuenburg) | Haus ([Q29523255](https://www.wikidata.org/wiki/Q29523255)) | kalkstein, Wand #d2a75c, Läden #8f969a | [Foto](https://commons.wikimedia.org/wiki/File:Maison_rue_du_Pommier_Neuch%C3%A2tel_a.jpg) · MarieCGyger · CC BY-SA 3.0 · 2011 |
| Rue du Pommier 1 (Neuenburg) | Gerichtsgebäude ([Q29786015](https://www.wikidata.org/wiki/Q29786015)) | kalkstein, Wand #c9ad77 | [Foto](https://commons.wikimedia.org/wiki/File:Justizgeb%C3%A4ude_(H%C3%B4tel_judiciaire).JPG) · Heddielise · CC BY-SA 3.0 · 2013 |
| Rue Guillaume-Farel 12 (Neuenburg) | Reformierte Kirche und Pfarrhaus von Serrières ([Q29786033](https://www.wikidata.org/wiki/Q29786033)) | kirche, Wand #e2dccf | [Foto](https://commons.wikimedia.org/wiki/File:Temple_de_Serri%C3%A8res,_Neuch%C3%A2tel.jpg) · Rudolf H. Boettcher · CC BY-SA 4.0 · 2023 |
| Chemin de l'Eglise 5 (Lausanne) | Reformierte Kirche Les Croisettes ([Q3585906](https://www.wikidata.org/wiki/Q3585906)) | kirche, Wand #ebe9e2 | [Foto](https://commons.wikimedia.org/wiki/File:Epalinges_-_%C3%A9glise_des_Croisettes.jpg) · Pymouss · CC BY-SA 3.0 · 2010 |
| Rue Cité-Derrière 16 (Lausanne) | Ehemaliges katholisches Pfarrhaus ([Q29890945](https://www.wikidata.org/wiki/Q29890945)) | putz, Wand #ddd5c4, Läden #2e7a56 | [Foto](https://commons.wikimedia.org/wiki/File:Cit%C3%A9-Derri%C3%A8re_16.JPG) · Lucas Girardet · CC BY-SA 3.0 · 2013 |
| Avenue de Beaumont 2 (Lausanne) | Schloss Béthusy ([Q29890992](https://www.wikidata.org/wiki/Q29890992)) | putz, Wand #d6d1b9, Läden #4f7d45 | [Foto](https://commons.wikimedia.org/wiki/File:Court_of_Arbitration_for_Sport_-_Lausanne_2.jpg) · Fanny Schertzer · CC BY 3.0 · 2012 |
| Chemin Guillaume-de-Pierrefleur 72 (Lausanne) | Landhaus du Désert mit Nebengebäuen ([Q29891034](https://www.wikidata.org/wiki/Q29891034)) | putz, Wand #e4dbca, Läden #3f7a49 | [Foto](https://commons.wikimedia.org/wiki/File:Campagne_du_D%C3%A9sert.JPG) · Gzzz · CC BY-SA 3.0 · 2013 |
| Rue Cité-Devant 11 (Lausanne) | Maison Gaulis ([Q29891052](https://www.wikidata.org/wiki/Q29891052)) | sandstein, Wand #aaa693 | [Foto](https://commons.wikimedia.org/wiki/File:Cit%C3%A9-Devant_11.JPG) · Lucas Girardet · CC BY-SA 3.0 · 2013 |
| Rue Dr-César-Roux 19 (Lausanne) | Universitäts-Poliklinik ([Q29891074](https://www.wikidata.org/wiki/Q29891074)) | sandstein, Wand #b5ad98 | [Foto](https://commons.wikimedia.org/wiki/File:Polyclinique_universitaire_Lausanne.JPG) · Lucas Girardet · CC BY-SA 3.0 · 2013 |
| Avenue du Prieuré 2a (Lausanne) | Prioratsgebäude ([Q29891445](https://www.wikidata.org/wiki/Q29891445)) | stein, Wand #9e9584, Läden #c0394a | [Foto](https://commons.wikimedia.org/wiki/File:Batiment_du_Prieure_Pully_2019_North-eastern_side.jpg) · ADnine · CC BY-SA 4.0 · 2019 |
| Avenue du Prieuré 2b (Lausanne) | Reformierte Kirche Saint-Maurice und Saint-Germain ([Q29891448](https://www.wikidata.org/wiki/Q29891448)) | kirche, Wand #f1f0ec | [Foto](https://commons.wikimedia.org/wiki/File:L%27Eglise_Pully_2019.jpg) · ADnine · CC BY-SA 4.0 · 2019 |
| Place de la Gare 17 (Lausanne) | Photo Elysée ([Q675261](https://www.wikidata.org/wiki/Q675261)) | modern, Wand #dcd9d1 | [Foto](https://commons.wikimedia.org/wiki/File:MUDAC_et_PHOTO_%C3%89LYS%C3%89E_inauguration_19_juin_2022.jpg) · Von.schweiz · CC BY-SA 4.0 · 2022 |
| Avenue de Cour 41 (Lausanne) | Verwaltungsgebäude der Vaudoise Versicherungen ([Q3149071](https://www.wikidata.org/wiki/Q3149071)) | buero, Wand #e6e6e1 | [Foto](https://commons.wikimedia.org/wiki/File:Immeuble-administratif-de-la-Vaudoise-assurances.jpg) · Lpalli · CC BY-SA 3.0 · 2011 |
| Avenue Louis-Ruchonnet 53 (Lausanne) | Clinique Cecil ([Q23783973](https://www.wikidata.org/wiki/Q23783973)) | hotel, Wand #e5d19b | [Foto](https://commons.wikimedia.org/wiki/File:Clinique_C%C3%A9cil_Lausanne.JPG) · Sissssou · CC BY-SA 3.0 · 2013 |
| Route de Cossonay 40 (Lausanne) | Archives communales de Prilly ([Q27487118](https://www.wikidata.org/wiki/Q27487118)) | putz, Wand #f0efeb, Läden #8e9599 | [Foto](https://commons.wikimedia.org/wiki/File:Archives_communales_Prilly_2.JPG) · Sissssou · CC BY-SA 3.0 · 2014 |
| Avenue d'Ouchy 70 (Lausanne) | Gebäude der Compagnie Lausanne–Ouchy: sechs Mehrfamilienhäuser ([Q29890954](https://www.wikidata.org/wiki/Q29890954)) | gruenderzeit, Wand #dac190 | [Foto](https://commons.wikimedia.org/wiki/File:Compagnie_Lausanne-Ouchy.JPG) · Paebi · CC BY-SA 4.0 · 2014 |
| Rue Mercerie 24 (Lausanne) | Altes Spital ([Q2845792](https://www.wikidata.org/wiki/Q2845792)) | sandstein, Wand #b4a892 | [Foto](https://commons.wikimedia.org/wiki/File:Ancien_hopital_de_Lausanne.jpg) · Ludovic Péron · CC BY-SA 3.0 · 2011 |
| Rue Cité-Devant 7 (Lausanne) | Ehemalige Akademie ([Q2845847](https://www.wikidata.org/wiki/Q2845847)) | sandstein, Wand #d3bd8c | [Foto](https://commons.wikimedia.org/wiki/File:Lausanne,_Ancienne_Acad%C3%A9mie.jpg) · Odrade123 · CC BY-SA 3.0 · 2011 |
| Rue du Maupas 47 (Lausanne) | Stadtarchiv Lausanne ([Q2860447](https://www.wikidata.org/wiki/Q2860447)) | putz_glatt, Wand #e9e9e5 | [Foto](https://commons.wikimedia.org/wiki/File:Archives_de_la_ville_de_Lausanne.JPG) · Sissssou · CC BY-SA 3.0 · 2011 |
| Rue de la Tour 41 (Lausanne) | Turm von Ale ([Q16010656](https://www.wikidata.org/wiki/Q16010656)) | stein, Wand #c4baa2 | [Foto](https://commons.wikimedia.org/wiki/File:Lausanne_tour_de_l%27Ale.JPG) · Ninetta · Public domain · 2011 |
| Avenue Alexandre-Vinet 30 (Lausanne) | Dokumentationszentrum und Archiv der Gesundheitshochschule La Source ([Q27483212](https://www.wikidata.org/wiki/Q27483212)) | modern, Wand #c8cbc9 | [Foto](https://commons.wikimedia.org/wiki/File:%C3%89cole_de_la_Source.JPG) · Sissssou · CC BY-SA 3.0 · 2013 |
| Chemin de la Vallombreuse 10 (Lausanne) | Maison de Chablière mit Landhaus und Rousseau-Pavillon ([Q29891036](https://www.wikidata.org/wiki/Q29891036)) | putz, Wand #b9b39c, Läden #7d9a62 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_de_la_Chabli%C3%A8re_Lausanne.JPG) · Sissssou · CC BY-SA 3.0 · 2013 |
| Avenue Mon-Repos 3 (Lausanne) | Maison de Villamont ([Q29891048](https://www.wikidata.org/wiki/Q29891048)) | putz, Wand #d9958a, Läden #2f8a8c | [Foto](https://commons.wikimedia.org/wiki/File:Maison_de_Villamont_(cropped).jpg) · Gzzz · CC BY-SA 3.0 · 2013 |
| Chemin Messidor 5 (Lausanne) | Ehemaliges Verwaltungsgebäude André & Cie. S.A. ([Q3149070](https://www.wikidata.org/wiki/Q3149070)) | modern, Wand #dedbd0 | [Foto](https://commons.wikimedia.org/wiki/File:Immeuble_administratif_Andr%C3%A9_%26_Cie_S.A.jpg) · Sissssou · CC BY-SA 3.0 · 2011 |
| Parc Mon-Repos 1 (Lausanne) | Domaine de Mon-Repos ([Q18003202](https://www.wikidata.org/wiki/Q18003202)) | putz_glatt, Wand #e0cd8c, Läden #7f8f6e | [Foto](https://commons.wikimedia.org/wiki/File:PMR20.jpg) · Schwizgebel · CC BY-SA 3.0 · 2010 |
| Rue de Bourg 1 (Lausanne) | Ehemaliges Payot-Gebäude ([Q29890937](https://www.wikidata.org/wiki/Q29890937)) | kalkstein, Wand #d5cab3 | [Foto](https://commons.wikimedia.org/wiki/File:B%C3%A2timent_Payot_Lausanne.JPG) · Lucas Girardet · CC BY-SA 3.0 · 2013 |
| Rue de la Paix 6 (Lausanne) | Schweizerische Nationalbank ([Q29890951](https://www.wikidata.org/wiki/Q29890951)) | kalkstein, Wand #e6e1d6 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_de_la_Paix,_Lausanne.JPG) · Lucas Girardet · CC BY-SA 3.0 · 2013 |
| Rue Mercerie 22b (Lausanne) | Ehemalige reformierte Kirche Saint-Étienne ([Q29891008](https://www.wikidata.org/wiki/Q29891008)) | kirche, Wand #eeede8 | [Foto](https://commons.wikimedia.org/wiki/File:Mercerie.JPG) · Lucas Girardet · CC BY-SA 3.0 · 2013 |
| Avenue Georgette 6 (Lausanne) | Wohnanlage Georgette mit mehreren Mietshäusern und Villen ([Q29891013](https://www.wikidata.org/wiki/Q29891013)) | putz_glatt, Wand #dccfaf, Sockel #8f8c80 | [Foto](https://commons.wikimedia.org/wiki/File:Il%C3%B4t_Beau-S%C3%A9jour_-_Georgette_-_Av._de_la_Gare.JPG) · Lucas Girardet · CC BY-SA 3.0 · 2013 |
| Place Saint-François 9 (Lausanne) | Gebäude mit Türmchen ([Q29891026](https://www.wikidata.org/wiki/Q29891026)) | kalkstein, Wand #bcb8ae | [Foto](https://commons.wikimedia.org/wiki/File:Saint-Fran%C3%A7ois_9_Lausanne.JPG) · Lucas Girardet · CC BY-SA 3.0 · 2013 |
| Place de la Cathédrale 6 (Lausanne) | Haus Gaudard ([Q29891050](https://www.wikidata.org/wiki/Q29891050)) | putz, Wand #ebe9e1, Läden #3e6b4a | [Foto](https://commons.wikimedia.org/wiki/File:Mudac.jpg) · Archipat · CC BY-SA 3.0 · 2011 |
| Chemin de Beau-Rivage 21 (Lausanne) | Hôtel Beau-Rivage Palace ([Q1660479](https://www.wikidata.org/wiki/Q1660479)) | hotel, Wand #e7dec6 | [Foto](https://commons.wikimedia.org/wiki/File:Hotel_beau_rivage_palace.jpg) · Panoramasuisse · CC BY-SA 3.0 · 2011 |
| Rue du Grand-Chêne 7 (Lausanne) | Lausanne Palace ([Q3219698](https://www.wikidata.org/wiki/Q3219698)) | hotel, Wand #d7cbb3 | [Foto](https://commons.wikimedia.org/wiki/File:Hotel_Lausanne_Palace_(cropped).jpg) · Silin2005 · CC BY-SA 3.0 · 2013 |
| Place Saint-François 14 (Lausanne) | Hauptsitz der Waadtländer Kantonalbank ([Q18019493](https://www.wikidata.org/wiki/Q18019493)) | sandstein, Wand #b2a993 | [Foto](https://commons.wikimedia.org/wiki/File:Banque_cantonale_vaudoise_St-Fran%C3%A7ois.jpg) · Gzzz · CC BY-SA 4.0 · 2020 |
| Chemin de Mornex 10 (Lausanne) | Historisches Archiv der Alpiq (ehemals Énergie Ouest Suisse) ([Q27483377](https://www.wikidata.org/wiki/Q27483377)) | putz, Wand #e1e3e0, Läden #2f5d45 | [Foto](https://commons.wikimedia.org/wiki/File:Archives_d%27%C3%89nergie_Ouest_Suisse_Lausanne.jpg) · Sissssou · CC BY-SA 3.0 · 2011 |
| Rue de Genève 17 (Lausanne) | Ehemaliges Zollhaus und Freilager ([Q29890932](https://www.wikidata.org/wiki/Q29890932)) | putz_glatt, Wand #e7dfc5 | [Foto](https://commons.wikimedia.org/wiki/File:Entrep%C3%B4t_de_Port_Franc.jpg) · Gameb · CC BY-SA 3.0 · 2013 |
| Place du Port 9 (Lausanne) | Hôtel d'Angleterre ([Q29891070](https://www.wikidata.org/wiki/Q29891070)) | hotel, Wand #e6e6e2, Läden #8b97a3 | [Foto](https://commons.wikimedia.org/wiki/File:Lausanne_-_Lake_Side_-_Vaud,_Switzerland_-_panoramio_(51).jpg) · Patrick Nouhailler's… · CC BY-SA 3.0 · 2012 |
| Rue du Château 4 (Lausanne) | Schloss mit Nebengebäude und Schloss Rôdeurs ([Q2969759](https://www.wikidata.org/wiki/Q2969759)) | putz, Wand #edece7 | [Foto](https://commons.wikimedia.org/wiki/File:Ch%C3%A2teau_des_R%C3%B4deurs_3.JPG) · Likasia · CC BY-SA 3.0 · 2013 |
| Place du Temple 5 (Lausanne) | Reformierte Kirche Saint-Martin ([Q3517574](https://www.wikidata.org/wiki/Q3517574)) | kirche, Wand #e9e8e3 | [Foto](https://commons.wikimedia.org/wiki/File:RoyLindmanLutry_007.jpg) · Own work by  Roy Lindman (The original uploader was Roylindman at English Wikipe · CC BY-SA 3.0 · 2011 |
| Rue de l'Avenir 21 (Lausanne) | Katholische Kirche Saint-François d’Assise mit Kapelle und Sakristei ([Q137982293](https://www.wikidata.org/wiki/Q137982293)) | kirche, Wand #96928a | [Foto](https://commons.wikimedia.org/wiki/File:%C3%89glise_catholique_Saint-Fran%C3%A7ois_d%E2%80%99Assise_c%C3%B4t%C3%A9_sud.jpg) · Nursangaion · CC BY-SA 4.0 · 2023 |
| Hintere Gstalden 853 (St. Gallen) | Bauernhaus ([Q29651298](https://www.wikidata.org/wiki/Q29651298)) | holz_hell, Wand #e7e8e4 | [Foto](https://commons.wikimedia.org/wiki/File:Bauernhaus_Hintere_Gstalden_853_Teufen_P1031358.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Burggraben 21 (St. Gallen) | Kantonsschule am Burggraben ([Q1728143](https://www.wikidata.org/wiki/Q1728143)) | putz_glatt, Wand #e8e1cb | [Foto](https://commons.wikimedia.org/wiki/File:Kantonsschule_am_Burggraben_Altbau.JPG) · PaterMcFly · CC BY-SA 3.0 · 2014 |
| Volksbadstrasse 4 (St. Gallen) | Volksbad ([Q1758807](https://www.wikidata.org/wiki/Q1758807)) | putz, Wand #e6b9a0, Sockel #a8a59d | [Foto](https://commons.wikimedia.org/wiki/File:Volksbad_Eingangsbereich.jpg) · EtschPat · CC BY-SA 4.0 · 2018 |
| St.Jakob-Strasse 37 (St. Gallen) | Brauerei Schützengarten ([Q2260033](https://www.wikidata.org/wiki/Q2260033)) | industrie, Wand #b8bbbc | [Foto](https://commons.wikimedia.org/wiki/File:Brauerei_Sch%C3%BCtzengarten,_St._Gallen_(4).jpg) · © 1971markus · CC BY-SA 4.0 · 2018 |
| Rorschacher Strasse 92 (St. Gallen) | Bürgerspital ([Q29786810](https://www.wikidata.org/wiki/Q29786810)) | putz_glatt, Wand #dcd3bf | [Foto](https://commons.wikimedia.org/wiki/File:B%C3%BCrgerspital_St._Gallen.jpg) · EtschPat · CC BY-SA 4.0 · 2020 |
| Kugelgasse 10 (St. Gallen) | Haus zum Schwan ([Q29786827](https://www.wikidata.org/wiki/Q29786827)) | altstadt, Wand #eeede9 | [Foto](https://commons.wikimedia.org/wiki/File:St_Gallen_Kugelgasse_10_Zum_Schwan_Erker_01.jpg) · Photo: Andreas Praefcke · CC BY 4.0 · 2014 |
| Museumstrasse 27 (St. Gallen) | Kirchhoferhaus ([Q29786848](https://www.wikidata.org/wiki/Q29786848)) | sandstein, Wand #c9bea6 | [Foto](https://commons.wikimedia.org/wiki/File:Kirchhoferhaus_1.jpg) · EtschPat · CC BY-SA 4.0 · 2020 |
| Jüchstrasse 25 (St. Gallen) | Jugendherberge St. Gallen ([Q57235657](https://www.wikidata.org/wiki/Q57235657)) | putz, Wand #d4d5d0 | [Foto](https://commons.wikimedia.org/wiki/File:St.Gallen_Jugendherberge_03.jpg) · Albinfo · CC0 · 2018 |
| Moosbruggstrasse 1 (St. Gallen) | Hotel am Spisentor ([Q57235918](https://www.wikidata.org/wiki/Q57235918)) | buero, Wand #e2e4e4 | [Foto](https://commons.wikimedia.org/wiki/File:St.Gallen_Spisertor_01.jpg) · albinfo · CC BY-SA 3.0 · 2018 |
| Burggraben 27 (St. Gallen) | Wohn- und Geschäftshaus zur Quelle ([Q135939089](https://www.wikidata.org/wiki/Q135939089)) | gruenderzeit, Wand #a9a390 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zur_Quelle.jpg) · Sarita98 · CC BY-SA 4.0 · 2018 |
| Berneggstrasse 2 (St. Gallen) | Hotel Einstein St. Gallen ([Q1630886](https://www.wikidata.org/wiki/Q1630886)) | hotel, Wand #ebeceb | [Foto](https://commons.wikimedia.org/wiki/File:St.Gallen_Einstein_02.jpg) · albinfo · CC BY-SA 3.0 · 2018 |
| Hinterlauben 6 (St. Gallen) | Haus ([Q29786821](https://www.wikidata.org/wiki/Q29786821)) | altstadt, Wand #e2e0d9 | [Foto](https://commons.wikimedia.org/wiki/File:Hinterlauben_6,_St._Gallen,_2.jpg) · EtschPat · CC BY-SA 4.0 · 2020 |
| Gallusstrasse 22 (St. Gallen) | Haus zum Greif ([Q29786824](https://www.wikidata.org/wiki/Q29786824)) | bemalt, Wand #efeeea | [Foto](https://commons.wikimedia.org/wiki/File:Gallusstrasse_22_St._Gallen_20230602_0041.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| Hinterlauben 10 (St. Gallen) | Haus zum Tiefen Keller ([Q29786829](https://www.wikidata.org/wiki/Q29786829)) | altstadt, Wand #d4ccbd, Läden #7d7c5f | [Foto](https://commons.wikimedia.org/wiki/File:Hinterlauben_10_von_Osten.jpg) · EtschPat · CC BY-SA 4.0 · 2020 |
| Hinterlauben 12 (St. Gallen) | Haus zur Hexenburg ([Q29786832](https://www.wikidata.org/wiki/Q29786832)) | altstadt, Wand #dddad1, Läden #3d5446 | [Foto](https://commons.wikimedia.org/wiki/File:Hinterlauben_12_Westfassade.jpg) · EtschPat · CC BY-SA 4.0 · 2020 |
| Marktgasse 18 (St. Gallen) | Haus zur Kleinen Engelburg ([Q29786834](https://www.wikidata.org/wiki/Q29786834)) | altstadt_laeden, Wand #edece8, Sockel #9a9a98 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zur_Kleinen_Engelburg.jpg) · Civvì · CC BY-SA 4.0 · 2018 |
| Gallusstrasse 14 (St. Gallen) | Stadthaus ([Q29786866](https://www.wikidata.org/wiki/Q29786866)) | putz, Wand #f1f0ed | [Foto](https://commons.wikimedia.org/wiki/File:Stadthaus_St._Gallen.jpg) · Mirjam Ermel-Groeneweg · CC BY-SA 3.0 · 2011 |
| Webergasse 8 (St. Gallen) | Zur grünen Tür ([Q29786885](https://www.wikidata.org/wiki/Q29786885)) | putz_glatt, Wand #d8c2c2, Sockel #a3a8a2 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zur_gr%C3%BCnen_T%C3%BCr_02.jpg) · Martin Thurnherr · CC BY-SA 4.0 · 2023 |
| Bohl 1 (St. Gallen) | Scala ([Q47361558](https://www.wikidata.org/wiki/Q47361558)) | putz, Wand #dbddda, Läden #8e989c | [Foto](https://commons.wikimedia.org/wiki/File:St.Gallen_Marktplatz_01_(cropped)_Scala.jpg) · albinfo · CC BY-SA 3.0 · 2018 |
| Webergasse 22 (St. Gallen) | Hotel Dom ([Q57236748](https://www.wikidata.org/wiki/Q57236748)) | modern, Wand #b9bcbe | [Foto](https://commons.wikimedia.org/wiki/File:St.Gallen_Hotel-Dom.jpg) · albinfo · CC BY-SA 3.0 · 2018 |
| Metzgergasse 5 (St. Gallen) | Goldenes Schäfli ([Q135984740](https://www.wikidata.org/wiki/Q135984740)) | altstadt, Wand #e2ded5 | [Foto](https://commons.wikimedia.org/wiki/File:Goldenes_Sch%C3%A4fli_St._Gallen_01.jpg) · Martin Thurnherr · CC BY-SA 4.0 · 2023 |
| Rorschacher Strasse 259 (St. Gallen) | Katholische Pfarrkirche St. Maria Neudorf ([Q29523990](https://www.wikidata.org/wiki/Q29523990)) | kirche, Wand #a19b8c | [Foto](https://commons.wikimedia.org/wiki/File:CA_KGS_10154_SG_MariaNeudorf.jpg) · Chris ALC · CC BY-SA 3.0 · 2011 |
| Tobel 974 (St. Gallen) | Bauernhaus ([Q29651270](https://www.wikidata.org/wiki/Q29651270)) | holz_dunkel, Wand #5e4231 | [Foto](https://commons.wikimedia.org/wiki/File:Bauernhaus_Tobel_974_Teufen.jpg) · ZivilschutzKGSAR · CC BY-SA 4.0 · 2023 |
| Greithstrasse 17 (St. Gallen) | Schlössli St. Fiden ([Q29786860](https://www.wikidata.org/wiki/Q29786860)) | putz, Wand #e5e3dd, Läden #8a3a33 | [Foto](https://commons.wikimedia.org/wiki/File:Schl%C3%B6ssli_St._Fiden.jpg) · EtschPat · CC BY-SA 4.0 · 2020 |
| Grossackerstrasse 7 (St. Gallen) | Bedahaus ([Q126391514](https://www.wikidata.org/wiki/Q126391514)) | putz, Wand #f0efeb, Läden #3e8f3e | [Foto](https://commons.wikimedia.org/wiki/File:Bedahaus,_St._Gallen.jpg) · Rudolf H. Boettcher · CC BY-SA 4.0 · 2023 |
| Schorenstrasse 31 (St. Gallen) | Eisenbahnersiedlung Schoren ([Q29786817](https://www.wikidata.org/wiki/Q29786817)) | putz, Wand #e2d4b2, Läden #3d5a3c | [Foto](https://commons.wikimedia.org/wiki/File:Schorenplatz_Schorenstrasse_43-45.jpg) · EtschPat · CC BY-SA 4.0 · 2020 |
| Höhenweg 33 (St. Gallen) | Villa Rosenhof ([Q29786870](https://www.wikidata.org/wiki/Q29786870)) | stein, Wand #a39f95 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Rosenhof_Nordfassade.jpg) · EtschPat · CC BY-SA 4.0 · 2020 |
| Davidstrasse 22 (St. Gallen) | Sorell Hotel City Weissenstein ([Q57237984](https://www.wikidata.org/wiki/Q57237984)) | modern, Wand #dddedb | [Foto](https://commons.wikimedia.org/wiki/File:St.Gallen_HotelWeissenstein.jpg) · Albinfo · CC0 · 2018 |
| Unterstrasse 11 (St. Gallen) | Ehemalige Stickereifabrik Reichenbach ([Q135911466](https://www.wikidata.org/wiki/Q135911466)) | putz_glatt, Wand #d8d5cc, Sockel #a8a59c | [Foto](https://commons.wikimedia.org/wiki/File:Nord_und_Westfassade.jpg) · EtschPat · CC BY-SA 4.0 · 2020 |

## Livegang 25 (15.12.2026)

- Beide Live-Branches stehen auf c85714e: 48 Fassaden aus Wikidata-Objekten in Montreux, Vevey, Lugano, Locarno, Bellinzona und Wil.
- Geändert sind nur Stildaten (`stil/kantone/*.json`, `media/stil.json`). Kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` mit 2657 Wahrzeichen.
- Live-Test am Bahnhof Lugano:
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler;
  - Objektdateien mit Status 200;
  - 21 von 22 Luftbildern über den Hintergrundweg.
- Der Bahnhof erscheint live rot.

## Fassaden aus Wikidata-Objekten mit Adresse und Commons-Bild (15.12.2026)

Für die Städte, die bisher kaum Treffer hatten, gibt es eine weitere freie Quelle: Wikidata-Objekte mit Strassenadresse (P6375) und Bild (P18). Die Abfrage läuft über ein Rechteck je Stadt. Danach gilt dasselbe Verfahren wie bisher:

- freie Lizenz, Aufnahme ab 2010, mindestens 800 px breit;
- amtliche Prüfung der Adresse, höchstens 250 m vom Wikidata-Punkt;
- Zuordnung zum Spielhaus mit höchstens zwei GWR-Gebäuden;
- bestehende und gepflegte Einträge gelten als belegt;
- 12-m-Kirchenregel.

Diese Runde umfasst die sechs Städte mit bisher keinen oder sehr wenigen Fassadeneinträgen: Montreux, Vevey, Lugano, Locarno, Bellinzona und Wil. Die übrigen 24 Städte folgen.

- **Suche:** 209 Wikidata-Objekte, 150 mit freiem Bild, 102 Adressen amtlich bestätigt.
- **Zuordnung:** 63 Spielhäuser.
- **Fotos angesehen:** 63. Weggelassen sind:
  - Innenräume: Museum der Winzerbruderschaft und Gemeindebibliothek (Vevey), naturhistorisches Museum (Lugano), Kantonsbibliothek (Bellinzona);
  - Fotos mit verfälschten Farben (HDR, entsättigt): Mehrfamilienhaus La Torre (Lugano), Notre-Dame (Vevey);
  - unklar, welches Gebäude gemeint ist: Schlachthof (Lugano);
  - nur Bogengang sichtbar: Palazzi della Galleria (Lugano);
  - mehrfarbige Fassade ohne Hauptfarbe: Mehrfamilienhaus Albairone (Lugano);
  - verdeckt oder zu weit weg: Casa Rotalinti (Bellinzona), Kantonsschule (Wil);
  - ein Bild liess sich nicht laden (Palazzo Albertolli, Lugano).
- **Nach dem Eintragen zurückgenommen:**
  - Marktgasse 73 und 86 in Wil: Sie lagen auf demselben Spielhaus wie die gepflegten Einträge Baronenhaus und Hof zu Wil.
  - Rue Louis-Meyer 1 in Vevey: Das Spielhaus liegt ganz im Rechteck des Château de l’Aile.
- **Farben:** von Auge aus besonnten Teilen abgelesen, genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 48 neue Einträge in 3 Kantonsdateien: Lugano 16, Vevey 13, Wil 7, Locarno 5, Montreux 4, Bellinzona 3.
  - Landesweit sind es jetzt 2657 Wahrzeichen auf Spielgebäuden.
  - Gegenüber dem vorherigen Stand: 48 neu, 0 geändert, 0 entfallen.
  - Kein neuer Eintrag hat dasselbe Rechteck wie ein anderer oder überlappt einen mehr als zu 80 %.
  - Unverändert 720 automatisch erkannte Kirchen.
  - Alle Kantonsdateien sind nur ergänzt.
- **Sichtprüfung** (lokal, vorher und nachher, Bahnhof Lugano und Via Borghese in Locarno): 0 Seitenfehler.
  - Der Bahnhof Lugano erscheint jetzt rot, wie auf dem Foto.
  - Via Borghese 14 in Locarno erscheint ockergelb.

| Adresse | Wikidata-Objekt | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Avenue de Chillon 72 (Montreux) | Ensemble ehemaliges Grand-Hôtel, Hôtel des Alpes ([Q3146221](https://www.wikidata.org/wiki/Q3146221)) | hotel, Wand #e8dcc3 | [Foto](https://commons.wikimedia.org/wiki/File:Grand-H%C3%B4tel_et_H%C3%B4tel_des_Alpes_2022_views.jpeg) · Albinfo · CC BY-SA 4.0 · 2022 |
| Avenue de Chillon 84 (Montreux) | Musée La Calèche ([Q3329998](https://www.wikidata.org/wiki/Q3329998)) | hotel, Wand #e4d9c6, Sockel #b9a49a | [Foto](https://commons.wikimedia.org/wiki/File:Grand-H%C3%B4tel_et_H%C3%B4tel_des_Alpes_2022_views_12_52_53_391000.jpeg) · Albinfo · CC BY-SA 4.0 · 2022 |
| Grand-Rue 83 (Montreux) | Villa Florentine ([Q12127041](https://www.wikidata.org/wiki/Q12127041)) | putz_glatt, Wand #ece6d8, Sockel #a59f96 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Florentine_et_ses_arcades,_c%C3%B4t%C3%A9_est.jpg) · Chrissyway · CC BY-SA 4.0 · 2019 |
| Route de Champ-Fleuri 3 (Montreux) | Hôtel du Righi vaudois ([Q29891164](https://www.wikidata.org/wiki/Q29891164)) | hotel, Wand #e6e0cf | [Foto](https://commons.wikimedia.org/wiki/File:H%C3%B4tel_Righi_de_Vaudois_-_Glion_01.jpg) · Llez · CC BY-SA 3.0 · 2024 |
| Avenue de la Gare 2 (Vevey) | Museum Jenisch ([Q2400378](https://www.wikidata.org/wiki/Q2400378)) | kalkstein, Wand #d9d3c5 | [Foto](https://commons.wikimedia.org/wiki/File:Musee_Jenisch.jpg) · Dirrival · CC BY-SA 3.0 · 2012 |
| Grande Place 1 (Vevey) | Château de l'Aile ([Q2971078](https://www.wikidata.org/wiki/Q2971078)) | putz_glatt, Wand #eeede8 | [Foto](https://commons.wikimedia.org/wiki/File:Vevey_-_Ch%C3%A2teau_de_l%27Aile_-_2022-06_-_07.jpg) · Jmh2o · CC BY-SA 4.0 · 2022 |
| Rue du Simplon 22 (Vevey) | Cour au Chantre ([Q3000926](https://www.wikidata.org/wiki/Q3000926)) | putz, Wand #d8c99e, Läden #a3ab95 | [Foto](https://commons.wikimedia.org/wiki/File:Vevey_-_Cour_au_chantre.jpg) · Jmh2o · CC BY-SA 3.0 · 2011 |
| Rue du Lac 2 (Vevey) | Rathaus, ehemaliges Spital, Saint-Jean-Turm und Springbrunnen ([Q3146208](https://www.wikidata.org/wiki/Q3146208)) | putz_glatt, Wand #e2ded2, Sockel #b0aca2 | [Foto](https://commons.wikimedia.org/wiki/File:Vevey_town_hall.JPG) · Sylenius · CC BY-SA 3.0 · 2016 |
| Rue des Communaux 12 (Vevey) | Orthodoxe Kirche ([Q3586061](https://www.wikidata.org/wiki/Q3586061)) | kirche, Wand #e9e2cf | [Foto](https://commons.wikimedia.org/wiki/File:Vevey_-_%C3%A9glise_orthodoxe_russe_-_04.jpg) · Jmh2o · CC BY-SA 4.0 · 2013 |
| Boulevard Saint-Martin 35 (Vevey) | Reformierte Kirche Saint-Martin ([Q3586121](https://www.wikidata.org/wiki/Q3586121)) | kirche, Wand #9d8b72 | [Foto](https://commons.wikimedia.org/wiki/File:%C3%89glise_Saint-Martin_de_Vevey.jpg) · Christian David · CC BY-SA 4.0 · 2025 |
| Rue du Collège 15 (Vevey) | Sainte-Claire Kirche ([Q19360189](https://www.wikidata.org/wiki/Q19360189)) | kirche, Wand #d3cdbf | [Foto](https://commons.wikimedia.org/wiki/File:%C3%89glise_Sainte-Claire_de_Vevey.jpg) · Chrissyway · CC BY-SA 4.0 · 2019 |
| Route de Blonay 8 (Vevey) | Englische Kirche ([Q19406922](https://www.wikidata.org/wiki/Q19406922)) | kirche, Wand #958e80 | [Foto](https://commons.wikimedia.org/wiki/File:Vevey,_All_Saints,_%C3%A9glise_anglicane.JPG) · Peb45 · CC BY-SA 4.0 · 2015 |
| Quai Perdonnet 25 (Vevey) | Ehemaliges Nestlé-Verwaltungsgebäude (Ernährungsmuseum) ([Q29891573](https://www.wikidata.org/wiki/Q29891573)) | kalkstein, Wand #d8cfb9 | [Foto](https://commons.wikimedia.org/wiki/File:Vevey-Alimentarium_(1).jpg) · Ji-Elle · CC BY-SA 3.0 · 2011 |
| Rue du Collège 30 (Vevey) | Kollegium ([Q29891583](https://www.wikidata.org/wiki/Q29891583)) | kalkstein, Wand #d2c6a6 | [Foto](https://commons.wikimedia.org/wiki/File:2012-04-28-Romandio_(Foto_Dietrich_Michael_Weidmann)_035.JPG) · Dietrich Michael Weidmann · CC BY-SA 3.0 · 2012 |
| Rue du Torrent 27 (Vevey) | Gymnasium Veveyse ([Q29891585](https://www.wikidata.org/wiki/Q29891585)) | stein, Wand #8a8378 | [Foto](https://commons.wikimedia.org/wiki/File:Vevey_-_Coll%C3%A8ge_de_la_Veveyse_-_04.jpg) · Jmh2o · CC BY-SA 4.0 · 2013 |
| Rue d'Italie 1 (Vevey) | Grand Hôtel du Lac ([Q56302667](https://www.wikidata.org/wiki/Q56302667)) | hotel, Wand #efece4 | [Foto](https://commons.wikimedia.org/wiki/File:Vevey_-_Grand_H%C3%B4tel_du_Lac_-_2022-06_-_03.jpg) · Jmh2o · CC BY-SA 4.0 · 2022 |
| Place de la Gare 3 (Vevey) | Bahnhofsgebäude ([Q138033983](https://www.wikidata.org/wiki/Q138033983)) | putz_glatt, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Vevey_-_gare_-_2019-11-24_-_01.jpg) · Jmh2o · CC BY-SA 4.0 · 2019 |
| Piazzale della Stazione 1 (Lugano) | Bahnhof Lugano ([Q174946](https://www.wikidata.org/wiki/Q174946)) | putz, Wand #b5432f | [Foto](https://commons.wikimedia.org/wiki/File:Bahnhof_Lugano_2017.jpg) · Hp.Baumeler · CC BY-SA 4.0 · 2017 |
| Via Giovan Battista Pioda 4 (Lugano) | Palazzi Il Cardo, La Piccionaia und Kino Corso ([Q29527329](https://www.wikidata.org/wiki/Q29527329)) | backstein, Wand #b5674b | [Foto](https://commons.wikimedia.org/wiki/File:Lugano_Cinema_Corso_01.jpg) · Francesco Piraneo G. · CC BY-SA 3.0 · 2012 |
| Via Pretorio 7 (Lugano) | Palazzo Riva (Via Pretorio) ([Q29527349](https://www.wikidata.org/wiki/Q29527349)) | altstadt_laeden, Wand #8f877a, Läden #9b3a2b | [Foto](https://commons.wikimedia.org/wiki/File:Palazzo_Riva_Via_Pretorio_-_Lugano_06.JPG) · Franck Arciuolo · CC BY-SA 3.0 · 2012 |
| Via Ferruccio Pelli 16 (Lugano) | Italienisches Konsulat (Gebäude) ([Q29884370](https://www.wikidata.org/wiki/Q29884370)) | backstein, Wand #a8704f, Sockel #8e8a84 | [Foto](https://commons.wikimedia.org/wiki/File:Consolato_d%27Italia,_via_Ginevra,_Ingresso.jpg) · D-Cam69 · CC BY-SA 3.0 · 2014 |
| Viale Carlo Cattaneo 5 (Lugano) | Ehemaliges Asilo Ciani ([Q29884375](https://www.wikidata.org/wiki/Q29884375)) | putz_glatt, Wand #e5dcd6 | [Foto](https://commons.wikimedia.org/wiki/File:%E2%97%8F_11971_Ex_Asilo_Ciani.JPG) · Domi-schnitz64 · CC BY-SA 3.0 · 2014 |
| Corso Enrico Pestalozzi 21 (Lugano) | Das Taubenhaus ([Q29884386](https://www.wikidata.org/wiki/Q29884386)) | stein, Wand #a69d8e | [Foto](https://commons.wikimedia.org/wiki/File:La_Piccionaia,_via_Pioda.jpg) · D-Cam69 · CC BY-SA 3.0 · 2014 |
| Corso Enrico Pestalozzi 21a (Lugano) | Palazzina Alhambra ([Q29884403](https://www.wikidata.org/wiki/Q29884403)) | laube, Wand #c9bca2 | [Foto](https://commons.wikimedia.org/wiki/File:Alhambra_(from_across_the_street).jpg) · D-Cam69 · CC BY-SA 3.0 · 2014 |
| Via della Posta 7 (Lugano) | Hauptpost ([Q29884411](https://www.wikidata.org/wiki/Q29884411)) | kalkstein, Wand #cfc7b8, Sockel #a49d92 | [Foto](https://commons.wikimedia.org/wiki/File:Posta_Centrale_Lugano.jpg) · D-Cam69 · CC BY-SA 3.0 · 2014 |
| Via Serafino Balestra 19 (Lugano) | OCST-Gebäude mit Hotel ([Q29884419](https://www.wikidata.org/wiki/Q29884419)) | putz, Wand #dcc58c, Läden #5e4632 | [Foto](https://commons.wikimedia.org/wiki/File:Stabile_OCST_e_Albergo_Ceresio,_Lato_Ovest.jpg) · D-Cam69 · CC BY-SA 3.0 · 2014 |
| Via Castausio 13 (Lugano) | Villa La Belgique ([Q29884425](https://www.wikidata.org/wiki/Q29884425)) | putz_glatt, Wand #d6cab0 | [Foto](https://commons.wikimedia.org/wiki/File:Lugano_-_villa_La_Belgique.jpg) · Domi-schnitz64 · CC BY-SA 3.0 · 2014 |
| Via Cortivallo 11 (Lugano) | Schweizerische Nationalphonothek ([Q2256277](https://www.wikidata.org/wiki/Q2256277)) | putz_glatt, Wand #e6d39b | [Foto](https://commons.wikimedia.org/wiki/File:Centro_San_Carlo_entrata.JPG) · Sonaglio · CC BY-SA 3.0 · 2011 |
| Via Guglielmo Canevascini 7 (Lugano) | Radiotelevisione svizzera di lingua italiana (RTSI), Dokumentation und Archiv ([Q27484991](https://www.wikidata.org/wiki/Q27484991)) | backstein, Wand #b5644a | [Foto](https://commons.wikimedia.org/wiki/File:Studi_RSI_Radio-Ovest2.JPG) · Sonaglio · CC BY-SA 3.0 · 2011 |
| Via Romeo Manzoni 8 (Lugano) | Mehrfamilienhaus Rotonda ([Q29884323](https://www.wikidata.org/wiki/Q29884323)) | putz, Wand #d6b169, Läden #6e9867 | [Foto](https://commons.wikimedia.org/wiki/File:Rotonda_005.jpg) · Rossi Claudio · CC BY-SA 3.0 · 2013 |
| Riva Antonio Caccia 7 (Lugano) | Hotel Splendide Royal ([Q29884382](https://www.wikidata.org/wiki/Q29884382)) | hotel, Wand #ece6da | [Foto](https://commons.wikimedia.org/wiki/File:%E2%97%8F_5551_Hotel_Splendide_Royale.JPG) · Domi-schnitz64 · CC BY-SA 3.0 · 2014 |
| Via Riviera 18 (Lugano) | Villa Helios ([Q29884423](https://www.wikidata.org/wiki/Q29884423)) | putz_glatt, Wand #ccc5b8 | [Foto](https://commons.wikimedia.org/wiki/File:Lugano_-_villa_Helios.jpg) · Domi-schnitz64 · CC BY-SA 3.0 · 2014 |
| Via Riviera 34 (Lugano) | Villa Livadia ([Q29884427](https://www.wikidata.org/wiki/Q29884427)) | putz, Wand #e2cba5 | [Foto](https://commons.wikimedia.org/wiki/File:Lugano_-_villa_Livadia.jpg) · Domi-schnitz64 · CC BY-SA 3.0 · 2014 |
| Via Borghese 14 (Locarno) | Haus Negromante ([Q3661234](https://www.wikidata.org/wiki/Q3661234)) | putz, Wand #d9ad5e, Läden #7a4e30 | [Foto](https://commons.wikimedia.org/wiki/File:Casa_negromante_03.jpg) · Kinag85 · CC BY-SA 4.0 · 2018 |
| Via Cappuccini 12 (Locarno) | Morettini Palast ([Q3890518](https://www.wikidata.org/wiki/Q3890518)) | putz_glatt, Wand #e3e1da, Sockel #b8b4ab | [Foto](https://commons.wikimedia.org/wiki/File:PalazzoMorettiniLocarno.jpg) · Tania81 · CC BY-SA 3.0 · 2011 |
| Via Bartolomeo Rusca 5 (Locarno) | Casorella ([Q29527244](https://www.wikidata.org/wiki/Q29527244)) | putz, Wand #ebe1dc | [Foto](https://commons.wikimedia.org/wiki/File:Locarno_Casorella_2011-07-12_12_29_01_PICT3371.JPG) · Romano1246 · CC BY-SA 3.0 · 2011 |
| Via delle Scuole 10 (Locarno) | Grundschule Saleggi ([Q29527266](https://www.wikidata.org/wiki/Q29527266)) | modern, Wand #f0efea, Sockel #b53a3c | [Foto](https://commons.wikimedia.org/wiki/File:Locarno_Saleggi_2011-07-12_15_23_09_PICT3393.JPG) · Romano1246 · CC BY-SA 3.0 · 2011 |
| Piazza Grande 5 (Locarno) | Gebäude der Società Elettrica Sopracenerina ([Q29884299](https://www.wikidata.org/wiki/Q29884299)) | putz_glatt, Wand #dccb93 | [Foto](https://commons.wikimedia.org/wiki/File:Palazzo_Sopracenerina_301217.jpg) · NAC · CC BY-SA 4.0 · 2017 |
| Viale Stazione 26 (Bellinzona) | Palast ([Q29884001](https://www.wikidata.org/wiki/Q29884001)) | stein, Wand #bab7af | [Foto](https://commons.wikimedia.org/wiki/File:Bellinzon_Viale_Stazione_28.JPG) · Paebi · CC BY-SA 3.0 · 2013 |
| Via Giovanni Jauch 1 (Bellinzona) | Raiffeisenbank Bellinzona ([Q29883895](https://www.wikidata.org/wiki/Q29883895)) | stein, Wand #a5a49f | [Foto](https://commons.wikimedia.org/wiki/File:Raiffeisen_Bellinzona.JPG) · Vale-B*Girl · CC BY-SA 3.0 · 2013 |
| Viale Stefano Franscini 7 (Bellinzona) | Ehemalige kantonale Handelsschule ([Q29883980](https://www.wikidata.org/wiki/Q29883980)) | putz_glatt, Wand #e6e2d6 | [Foto](https://commons.wikimedia.org/wiki/File:Tribunale_Penale_Federale_(Bellinzona).jpg) · Vale-B*Girl · CC BY-SA 3.0 · 2013 |
| Kapellstrasse 1 (Wil) | Wallfahrtskirche Maria-Hilf Dreibrunnen ([Q29524111](https://www.wikidata.org/wiki/Q29524111)) | kirche, Wand #efede7 | [Foto](https://commons.wikimedia.org/wiki/File:Pilgrima_preghejo_Maria_Dreibrunnen-Bronschhofen_297.JPG) · Dietrich Michael Weidmann · CC BY-SA 3.0 · 2010 |
| Weierstrasse 9 (Wil) | Altes Schützenhaus ([Q29786993](https://www.wikidata.org/wiki/Q29786993)) | putz, Wand #eeedea, Läden #3a3a3a | [Foto](https://commons.wikimedia.org/wiki/File:Altes_Sch%C3%BCtzenhaus_Wil_SG_P1030647.jpg) · Lokolia · CC BY-SA 4.0 · 2018 |
| Churfirstenstrasse 54 (Wil) | Ehemalige Traktorenfabrik Hürlimann ([Q29786995](https://www.wikidata.org/wiki/Q29786995)) | industrie, Wand #ecece8 | [Foto](https://commons.wikimedia.org/wiki/File:Ehemalige_Traktorenfabrik_H%C3%BCrlimann_SO.jpg) · 1-Byte · CC BY-SA 4.0 · 2018 |
| Toggenburgerstrasse 35 (Wil) | Herrensitz Rudenzburg (1774) ([Q29786998](https://www.wikidata.org/wiki/Q29786998)) | putz, Wand #e0ddd2, Läden #a9b4b8 | [Foto](https://commons.wikimedia.org/wiki/File:Herrensitz_Rudenzburg,_Wil_SG.jpg) · 1-Byte · CC BY-SA 4.0 · 2018 |
| Konstanzerstrasse 45 (Wil) | Kapuzinerkloster ([Q29787000](https://www.wikidata.org/wiki/Q29787000)) | putz, Wand #e8e6e0 | [Foto](https://commons.wikimedia.org/wiki/File:Kapuzinerkloster_West,_Wil.jpg) · 1-Byte · CC BY-SA 4.0 · 2018 |
| Marktgasse 88 (Wil) | Schnetztor ([Q29787007](https://www.wikidata.org/wiki/Q29787007)) | putz, Wand #efeee9 | [Foto](https://commons.wikimedia.org/wiki/File:Schnetztor_Wil_SG_Aussenseite.jpg) · 1-Byte · CC BY-SA 4.0 · 2018 |
| Bahnhofplatz 2 (Wil) | Aufnahmegebäude Wil SG ([Q128393443](https://www.wikidata.org/wiki/Q128393443)) | modern, Wand #d9dad6 | [Foto](https://commons.wikimedia.org/wiki/File:WIL008_Wil_MaxVogt_20240803_120509.jpg) · Moritz Twente · CC BY-SA 4.0 · 2024 |

## Livegang 24 (15.12.2026)

- Beide Live-Branches stehen auf 5fdb59e: 207 Fassaden aus Commons-Fotos mit Adresse in der Kategorie, 110 davon in Basel.
- Geändert sind nur Stildaten (`stil/kantone/*.json`, `media/stil.json`). Kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` mit 2609 Wahrzeichen.
- Live-Test an der Colmarerstrasse in Basel:
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler;
  - Objektdateien mit Status 200;
  - 19 von 20 Luftbildern über den Hintergrundweg.
- Haus Nr. 39 erscheint live blau.

## Fassaden aus Commons-Fotos mit Adresse in der Kategorie (15.12.2026)

Viele Commons-Fotos tragen die Hausnummer nicht im Dateinamen, sondern in einer Kategorie, zum Beispiel «Category:Bahnhofstrasse 7 (Baden AG)» oder «Category:Augustinergasse 7 (Basel)». Das neue Werkzeug liest bei allen Fotos der 30 bisher durchsuchten Städte die sichtbaren Kategorien und übernimmt die erste, die einer Adresse entspricht. Danach gilt dasselbe Verfahren wie bisher:

- amtliche Prüfung der Adresse;
- höchstens 60 m Abstand zum Aufnahmeort;
- Zuordnung zum Spielhaus mit höchstens zwei GWR-Gebäuden;
- bestehende und gepflegte Einträge gelten als belegt;
- 12-m-Kirchenregel.

Den Filter gegen Bildnummern braucht es hier nicht, weil eine Kategorie keine Bildnummer enthält.

- **Suche:**
  - Über 80 000 Commons-Dateien ohne Titeladresse durchgesehen.
  - Rund 1400 davon haben eine Adress-Kategorie, rund 400 Adressen sind amtlich bestätigt.
  - Am meisten bringt Basel: 651 Dateien mit Adress-Kategorie, 187 bestätigte Adressen.
- **Zuordnung:** 308 Spielhäuser.
- **Fotos angesehen:** 308. Weggelassen sind:
  - Fotos ohne Fassade: Brunnen, Türen, Tafeln, Innenräume, Wappen, Schilder, ein Kameramuseum;
  - Fotos unter den Lauben der Berner Marktgasse;
  - Häuserzeilen, Plätze, Strassenblicke und verdeckte Häuser;
  - eine Kirche (Spiegel), ein Baugerüst.
- **Nach dem Eintragen zurückgenommen:** St. Johanns-Vorstadt 35, Leuengasse 28, Leonhardskirchplatz 2 (Basel) und Rathausgässli 6 (Biel). Sie lagen auf demselben Spielhaus wie ein Nachbareintrag.
- **Farben:** von Auge aus besonnten Teilen abgelesen, genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 207 neue Einträge in 15 Kantonsdateien: Basel 110, Bern 15, Biel 14, Freiburg 13, Zug 10, Chur 7, Zürich 5, Luzern 4, Thun 4, La Chaux-de-Fonds 3, Lausanne 3, Solothurn 3, Winterthur 3, Baden 2, Genf 2, Neuenburg 2, Olten 2, St. Gallen 2, Aarau 1, Frauenfeld 1, Schaffhausen 1.
  - Landesweit sind es jetzt 2609 Wahrzeichen auf Spielgebäuden.
  - Gegenüber dem vorherigen Stand: 207 neu, 0 geändert, 0 entfallen.
  - Keine zwei Einträge auf demselben Spielhaus.
  - Unverändert 720 automatisch erkannte Kirchen.
  - Alle Kantonsdateien sind nur ergänzt.
- **Sichtprüfung** (lokal, vorher und nachher, Colmarerstrasse und Augustinergasse in Basel): 0 Seitenfehler.
  - Colmarerstrasse 39 erscheint jetzt blau, wie auf dem Foto.
  - In der Augustinergasse nennt die Ortsanzeige den neuen Eintrag Nr. 11.

| Adresse | GWR-Adressen des Spielhauses | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Aarenaustrasse 1 (Aarau) | Aarenaustrasse 1 | putz, Wand #e3cf6e, Läden #3a3a36 | [Foto](https://commons.wikimedia.org/wiki/File:Aarau_-_Restaurant_Sch%C3%BCtzenhaus_(2021).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2021 |
| Allmendstrasse 1 (Baden) | Allmendstrasse 1 | gruenderzeit, Wand #b7a45e | [Foto](https://commons.wikimedia.org/wiki/File:Schuetzenhaus_Baden.jpg) · Nelson Pérez · CC BY-SA 3.0 · 2013 |
| Badstrasse 11 (Baden) | Badstrasse 11 | putz, Wand #ddd5c2, Läden #4a3a30 | [Foto](https://commons.wikimedia.org/wiki/File:Oederlin-Trotte_an_der_Badstrasse_in_Ennetbaden_AG_(2021).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2021 |
| Aeschengraben 9 (Basel) | Aeschengraben 9 | buero, Wand #d6d7d6 | [Foto](https://commons.wikimedia.org/wiki/File:Aeschengraben9_20260930_183148.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Aeschenplatz 12a (Basel) | Aeschenplatz 12a | sandstein, Wand #bdb6a6 | [Foto](https://commons.wikimedia.org/wiki/File:Kelterborn-1908-Aeschenplatz-IMG_6564-1.jpg) · Oporinus · CC BY-SA 4.0 · 2022 |
| Aeschenvorstadt 13 (Basel) | Aeschenvorstadt 13 | sandstein, Wand #d3c6ab | [Foto](https://commons.wikimedia.org/wiki/File:Aeschenvorstadt13_20260414_194749.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Aeschenvorstadt 2 (Basel) | Aeschenvorstadt 2, Aeschenvorstadt 4, Elisabethenstrasse 3 | buero, Wand #5d6670 | [Foto](https://commons.wikimedia.org/wiki/File:BiderTanner_20260320_102433.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| St. Alban-Vorstadt 17 (Basel) | St. Alban-Vorstadt 17 | altstadt_laeden, Wand #a5675a, Läden #7c8a80 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_-_St._Alban-Vorstadt_(27352090270).jpg) · Fred Romero from Paris, France · CC BY 2.0 · 2015 |
| St. Alban-Vorstadt 34 (Basel) | St. Alban-Vorstadt 34 | altstadt_laeden, Wand #dcd6cb, Läden #9fa3a3, Sockel #c7a39a | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-10-06_Batch_Part_5_(82).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Augustinergasse 11 (Basel) | Augustinergasse 11 | altstadt_laeden, Wand #e9e9e7, Läden #8f9592, Sockel #9a9e9c | [Foto](https://commons.wikimedia.org/wiki/File:Augustinergasse11_20260213_130810.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Augustinergasse 15 (Basel) | Augustinergasse 15 | altstadt_laeden, Wand #ebebe8, Läden #9a9d9c | [Foto](https://commons.wikimedia.org/wiki/File:Augustinergasse15_20260213_130837.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Augustinergasse 5 (Basel) | Augustinergasse 5 | altstadt_laeden, Wand #e3d8c4, Läden #9a7a5a | [Foto](https://commons.wikimedia.org/wiki/File:Augustinergasse5_20260213_130741.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Augustinergasse 7 (Basel) | Augustinergasse 7 | altstadt_laeden, Wand #ecebe7, Läden #b8343a | [Foto](https://commons.wikimedia.org/wiki/File:Augustinergasse7_20260213_130723.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Augustinergasse 9 (Basel) | Augustinergasse 9 | altstadt_laeden, Wand #eae9e5, Läden #a9aca9 | [Foto](https://commons.wikimedia.org/wiki/File:Augustinergasse9_20260213_130757.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Baselstrasse 33 (Basel) | Baselstrasse 33 | buero, Wand #c9cbcc | [Foto](https://commons.wikimedia.org/wiki/File:Gymnasium_M%C3%BCnchenstein.jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| Baselstrasse 61 (Basel) | Baselstrasse 61, Baselstrasse 63 | putz, Wand #ebebe6, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:Iselin-Weber%E2%80%99sches_Landgut_mit_Garten.jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2018 |
| Bettingerstrasse 97 (Basel) | Bettingerstrasse 97 | riegel, Wand #ece9e2 | [Foto](https://commons.wikimedia.org/wiki/File:Landhaus_zum_Tsch%C3%A4ck_(1898,_Visscher_van_Gaasbeek).jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2018 |
| Blumenrain 23 (Basel) | Blumenrain 23 | putz_glatt, Wand #c9c2b2 | [Foto](https://commons.wikimedia.org/wiki/File:Blumenrain25_20240623_135710.jpg) · Zwantzig · CC BY-SA 4.0 · 2024 |
| Blumenrain 34 (Basel) | Blumenrain 34 | altstadt_laeden, Wand #e6e6e4, Läden #8e9592 | [Foto](https://commons.wikimedia.org/wiki/File:Immeuble_34_Blumenrain_-_B%C3%A2le_(CH-BS)_-_2026-10-01_-_1.jpg) · Chabe01 · CC BY-SA 4.0 · 2026 |
| Bläsiring 48 (Basel) | Bläsiring 48 | putz_glatt, Wand #c8535a | [Foto](https://commons.wikimedia.org/wiki/File:Blaesiring50_20260207_124442.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Breisacherstrasse 39 (Basel) | Breisacherstrasse 39 | gruenderzeit, Wand #8fc4cf | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-09-16_Batch_(134).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Breisacherstrasse 54 (Basel) | Breisacherstrasse 54 | backstein, Wand #c99a6e | [Foto](https://commons.wikimedia.org/wiki/File:Breisacherstr54_20260211_143651.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Bundesplatz 10 (Basel) | Bundesplatz 10 | gruenderzeit, Wand #e6e1d6 | [Foto](https://commons.wikimedia.org/wiki/File:La_maison_de_l%27oie_(Villa_Roseneck)_-_Das_spitze_G%C3%A4nsehaus_(Zum_Roseneck).jpg) · Valentin F.R. · CC0 · 2017 |
| Burgunderstrasse 13 (Basel) | Burgunderstrasse 13 | gruenderzeit, Wand #c99a76 | [Foto](https://commons.wikimedia.org/wiki/File:Burgunderstr13_20260301_140624.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Burgunderstrasse 36 (Basel) | Burgunderstrasse 36 | backstein, Wand #a2463a, Sockel #d9ccb0 | [Foto](https://commons.wikimedia.org/wiki/File:Burgunderstr36_20260301_140912.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Burgunderstrasse 38 (Basel) | Burgunderstrasse 38 | backstein, Wand #b05a42 | [Foto](https://commons.wikimedia.org/wiki/File:Burgunderstr38_20260301_140934.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Burgunderstrasse 40 (Basel) | Burgunderstrasse 40 | backstein, Wand #a8493c, Sockel #d4c7aa | [Foto](https://commons.wikimedia.org/wiki/File:Burgunderstr40_20260301_140954.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Bäumleingasse 1 (Basel) | Bäumleingasse 1, Bäumleingasse 3, Bäumleingasse 5, Bäumleingasse 7 | sandstein, Wand #cfcbbf | [Foto](https://commons.wikimedia.org/wiki/File:B%C3%A2le_-_panoramio_(25).jpg) · Patrick Nouhailler's… · CC BY-SA 3.0 · 2015 |
| Bäumleingasse 18 (Basel) | Bäumleingasse 18, Luftgässlein 2 | altstadt, Wand #ecebe7 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-09-28_Mattes_(240).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Bäumleingasse 2 (Basel) | Bäumleingasse 2, Freie Strasse 101 | gruenderzeit, Wand #c8b48c | [Foto](https://commons.wikimedia.org/wiki/File:Obere_Freie_Strasse_(Basel,_Schweiz),_August_2023.png) · TI1880 · CC BY-SA 4.0 · 2023 |
| Centralbahnstrasse 13 (Basel) | Centralbahnstrasse 13, Heumattstrasse 14 | gruenderzeit, Wand #e9e7e2 | [Foto](https://commons.wikimedia.org/wiki/File:Centralbahnstr13_20261020_101748.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Centralbahnstrasse 3 (Basel) | Centralbahnstrasse 3, Centralbahnstrasse 5, Elisabethenanlage 25 | gruenderzeit, Wand #ddd5c3 | [Foto](https://commons.wikimedia.org/wiki/File:Ehemaliges_Hotel_Univers,_Basel.jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2018 |
| Claraplatz 1 (Basel) | Claraplatz 1 | buero, Wand #d5d3cd | [Foto](https://commons.wikimedia.org/wiki/File:Claraplatz_20260327_172116_01.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Colmarerstrasse 39 (Basel) | Colmarerstrasse 39 | gruenderzeit, Wand #4a6ea0 | [Foto](https://commons.wikimedia.org/wiki/File:Colmarerstr_20260320_183922.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Colmarerstrasse 64 (Basel) | Colmarerstrasse 64 | modern, Wand #6fae8a | [Foto](https://commons.wikimedia.org/wiki/File:Buchner_Br%C3%BCndler,_Brutarchitekt.jpg) · Brutarchitekt · CC BY-SA 4.0 · 2022 |
| Dinkelbergstrasse 4 (Basel) | Dinkelbergstrasse 4 | putz_glatt, Wand #e8e6df | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Gsell.jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2018 |
| Dorfstrasse 14 (Basel) | Dorfstrasse 14 | putz_glatt, Wand #e3d3a8 | [Foto](https://commons.wikimedia.org/wiki/File:Dorfstr14_20260220_141920.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Dorfstrasse 28 (Basel) | Dorfstrasse 28 | putz, Wand #e9e8e3, Läden #7d8a8e | [Foto](https://commons.wikimedia.org/wiki/File:Dorfstr28_20261124_140953.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Dufourstrasse 9 (Basel) | Dufourstrasse 9 | buero, Wand #e3e1dc | [Foto](https://commons.wikimedia.org/wiki/File:Dufourstrasse11_20260322_123000.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Elisabethenstrasse 15 (Basel) | Elisabethenstrasse 15 | putz_glatt, Wand #d9cfbb | [Foto](https://commons.wikimedia.org/wiki/File:ElisabethenstrBirkhaeuser_20261015_101701.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Elsässerstrasse 265 (Basel) | Elsässerstrasse 265 | gruenderzeit, Wand #e3dcc4, Sockel #8f8f8a | [Foto](https://commons.wikimedia.org/wiki/File:B%C3%A2timent_265_Els%C3%A4sserstrasse_-_B%C3%A2le_(CH-BS)_-_2026-10-01_-_1.jpg) · Chabe01 · CC BY-SA 4.0 · 2026 |
| Elsässerstrasse 267 (Basel) | Elsässerstrasse 267 | gruenderzeit, Wand #e3dcc4 | [Foto](https://commons.wikimedia.org/wiki/File:B%C3%A2timent_265_Els%C3%A4sserstrasse_-_B%C3%A2le_(CH-BS)_-_2026-10-01_-_5.jpg) · Chabe01 · CC BY-SA 4.0 · 2026 |
| Elsässerstrasse 4 (Basel) | Elsässerstrasse 4 | gruenderzeit, Wand #c08a7a | [Foto](https://commons.wikimedia.org/wiki/File:Maison_Ma%C3%AEtre_Ancien_V%C3%A9t%C3%A9rinaire_Abattoir_-_B%C3%A2le_(CH-BS)_-_2026-10-01_-_3.jpg) · Chabe01 · CC BY-SA 4.0 · 2026 |
| Feldbergstrasse 47 (Basel) | Feldbergstrasse 47 | gruenderzeit, Wand #e3e2dc | [Foto](https://commons.wikimedia.org/wiki/File:Feldberg47_20260301_132123.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Feldbergstrasse 70 (Basel) | Feldbergstrasse 70 | gruenderzeit, Wand #8d8466 | [Foto](https://commons.wikimedia.org/wiki/File:GlobusFeldbergstr_20261104_162347.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Feldbergstrasse 84 (Basel) | Feldbergstrasse 84 | backstein, Wand #a8564a | [Foto](https://commons.wikimedia.org/wiki/File:Feldbergstr84_20261101_133029.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Feldbergstrasse 86 (Basel) | Feldbergstrasse 86 | gruenderzeit, Wand #a07d68 | [Foto](https://commons.wikimedia.org/wiki/File:FeldbergstrM%C3%B6rsbergerstr_20260617_101225.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Feldbergstrasse 88 (Basel) | Feldbergstrasse 88 | gruenderzeit, Wand #e3d5b8 | [Foto](https://commons.wikimedia.org/wiki/File:Feldbergstr88_20261101_132911.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Flachsländerstrasse 17 (Basel) | Flachsländerstrasse 17 | gruenderzeit, Wand #d79a6e | [Foto](https://commons.wikimedia.org/wiki/File:Flachsl17_20261009_124106.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Florastrasse 22 (Basel) | Florastrasse 22 | putz, Wand #ebebe7 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-09-16_Batch_(132).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Gartenstrasse 78 (Basel) | Gartenstrasse 78 | gruenderzeit, Wand #ddd3c2 | [Foto](https://commons.wikimedia.org/wiki/File:1861_Villa_Vischer-Iselin.JPG) · Domi-schnitz64 · CC BY-SA 3.0 · 2013 |
| Greifengasse 3 (Basel) | Greifengasse 3, Sägergässlein 4, Sägergässlein 6 | gruenderzeit, Wand #d6c7a3 | [Foto](https://commons.wikimedia.org/wiki/File:Tram_in_Basel.jpg) · Mattsjc · CC BY-SA 4.0 · 2022 |
| Grenzacherstrasse 106 (Basel) | Grenzacherstrasse 106 | putz, Wand #ebeae4, Läden #8fb3a0 | [Foto](https://commons.wikimedia.org/wiki/File:Landhaus_zum_Rosengarten_(um_1855,_C._Riggenbach).jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| Haltingerstrasse 31 (Basel) | Haltingerstrasse 31 | putz_glatt, Wand #c9b89a | [Foto](https://commons.wikimedia.org/wiki/File:Haltingerstr31_20260618_115444.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Hammerstrasse 80 (Basel) | Hammerstrasse 80 | gruenderzeit, Wand #d9cdb6 | [Foto](https://commons.wikimedia.org/wiki/File:Hammerstr80_20260317_183000.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Hardstrasse 1 (Basel) | Hardstrasse 1 | gruenderzeit, Wand #e1ddd2 | [Foto](https://commons.wikimedia.org/wiki/File:Neugotische_Villa_Hardstrasse_Basel.jpg) · Wm1bl · CC BY-SA 3.0 · 2012 |
| Hardstrasse 52 (Basel) | Hardstrasse 52 | sandstein, Wand #ddd2bc | [Foto](https://commons.wikimedia.org/wiki/File:Hardhof_20260405_123220.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Hebelstrasse 15 (Basel) | Hebelstrasse 15 | altstadt_laeden, Wand #d9ddd7, Läden #9ea6a3 | [Foto](https://commons.wikimedia.org/wiki/File:Brunschwilerhaus.jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2017 |
| Hochbergerstrasse 160 (Basel) | Hochbergerstrasse 160 | putz_glatt, Wand #e4e3df | [Foto](https://commons.wikimedia.org/wiki/File:Schifffahrtsamt_20261122_125007.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| St. Johanns-Vorstadt 19 (Basel) | St. Johanns-Vorstadt 19, St. Johanns-Vorstadt 21 | altstadt_laeden, Wand #d9ddda, Läden #8e9894 | [Foto](https://commons.wikimedia.org/wiki/File:Ackermannshof_20261101_134437.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| St. Johanns-Vorstadt 22 (Basel) | St. Johanns-Rheinweg 51, St. Johanns-Rheinweg 53, St. Johanns-Vorstadt 22 | putz_glatt, Wand #e6dfc6 | [Foto](https://commons.wikimedia.org/wiki/File:Holbeinhaus_(2).jpg) · Andreas Schwarzkopf · CC BY-SA 3.0 · 2013 |
| St. Johanns-Vorstadt 3 (Basel) | St. Johanns-Vorstadt 3 | altstadt_laeden, Wand #e7e5df, Läden #9fb0c0 | [Foto](https://commons.wikimedia.org/wiki/File:Immeuble_Reinacherhof_-_B%C3%A2le_(CH-BS)_-_2026-10-01_-_1.jpg) · Chabe01 · CC BY-SA 4.0 · 2026 |
| St. Johanns-Vorstadt 31 (Basel) | St. Johanns-Vorstadt 29, St. Johanns-Vorstadt 31 | altstadt_laeden, Wand #e2e2df, Läden #a4a8a8 | [Foto](https://commons.wikimedia.org/wiki/File:Kloesterli_20260303_113747.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| St. Johanns-Vorstadt 33 (Basel) | St. Johanns-Vorstadt 33 | altstadt_laeden, Wand #e2e2df, Läden #a4a8a8 | [Foto](https://commons.wikimedia.org/wiki/File:St._Antonier-Hof.jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2017 |
| St. Johanns-Vorstadt 46 (Basel) | St. Johanns-Rheinweg 77, St. Johanns-Vorstadt 46 | backstein, Wand #a35c48 | [Foto](https://commons.wikimedia.org/wiki/File:Immeuble_46_St_Johanns_Vorstadt_-_B%C3%A2le_(CH-BS)_-_2026-10-01_-_1.jpg) · Chabe01 · CC BY-SA 4.0 · 2026 |
| St. Johanns-Vorstadt 82 (Basel) | St. Johanns-Vorstadt 82 | putz_glatt, Wand #c9b98f | [Foto](https://commons.wikimedia.org/wiki/File:Johanniterhof_20261011_114622.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Klingentalgraben 35 (Basel) | Klingentalgraben 35 | gruenderzeit, Wand #d6c7a8 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-09-16_Batch_(127).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Klybeckstrasse 86 (Basel) | Klybeckstrasse 86 | gruenderzeit, Wand #4f6f98 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-09-16_Batch_(135).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Landskronstrasse 50 (Basel) | Landskronstrasse 50 | putz_glatt, Wand #e3e3e0 | [Foto](https://commons.wikimedia.org/wiki/File:Landskronstr50_20261106_162743.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Leimenstrasse 51 (Basel) | Leimenstrasse 51 | modern, Wand #e6e6e3 | [Foto](https://commons.wikimedia.org/wiki/File:Leimenstr51_20260301_140236.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Leonhardsgraben 2 (Basel) | Leonhardsgraben 2, Spalenvorstadt 1 | gruenderzeit, Wand #d6caa8 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-09-28_Mattes_(94).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Leuengasse 26 (Basel) | Leuengasse 26 | putz_glatt, Wand #b9b8af | [Foto](https://commons.wikimedia.org/wiki/File:Leuengasse26_20261102_150655.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Leuengasse 4 (Basel) | Leuengasse 4 | putz, Wand #e9cf4f, Läden #ecebe5 | [Foto](https://commons.wikimedia.org/wiki/File:Leuengasse4_20261102_150812.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Lindenberg 5 (Basel) | Lindenberg 5 | riegel_dunkel, Wand #ecebe5, Läden #2f6a52 | [Foto](https://commons.wikimedia.org/wiki/File:Lindenberg5_20261008_093608.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Maiengasse 1 (Basel) | Maiengasse 1, Maiengasse 3 | putz_glatt, Wand #e3e3e0 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-10-05_Batch_2_(52).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Malzgasse 16 (Basel) | Malzgasse 16 | gruenderzeit, Wand #e6e3dc, Sockel #c8a690 | [Foto](https://commons.wikimedia.org/wiki/File:Malzgasse16_20260324_110522.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Mooshaldenweg 5 (Basel) | Mooshaldenweg 5 | backstein, Wand #a35345 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_und_Atelier_Willi_Wenk_(1926,_Artaria_und_Schmidt).jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2018 |
| Münsterplatz 1 (Basel) | Münsterplatz 1 | altstadt_laeden, Wand #e6e7e5, Läden #a3a8a6 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-08_Mattes_1_(164).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Nadelberg 1 (Basel) | Nadelberg 1, Totengässlein 17 | altstadt, Wand #ebebe8 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-10-02_Mattes_(203).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Nadelberg 3 (Basel) | Nadelberg 3, Totengässlein 13, Totengässlein 15 | altstadt_laeden, Wand #ecebe7, Läden #8a9a8a | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-10-05_Batch_2_(70).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Neuhausstrasse 18 (Basel) | Neuhausstrasse 18 | putz, Wand #e6dfcf, Läden #5c9bd0 | [Foto](https://commons.wikimedia.org/wiki/File:Neuhausstr18_20261124_142522.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Ochsengasse 12 (Basel) | Ochsengasse 12, Teichgässlein 1 | putz_glatt, Wand #e7e3d6 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-08_Mattes_1_(46).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Petersgraben 11 (Basel) | Petersgraben 11 | gruenderzeit, Wand #e5d6a3 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-09-16_Batch_(73).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Petersgraben 23 (Basel) | Petersgraben 23 | gruenderzeit, Wand #9a5a45 | [Foto](https://commons.wikimedia.org/wiki/File:H%C3%B4tel_Rochat_-_Maison_de_la_Soci%C3%A9t%C3%A9_de_la_Croix-Bleue_-_H%C3%B4tel_Rochat_-_Blaukreuzhaus.jpg) · Valentin F.R. · CC0 · 2017 |
| Petersgraben 43 (Basel) | Petersgraben 43 | putz, Wand #ecebe7, Läden #a84d3a | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-10-02_Mattes_(178).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Petersgraben 51 (Basel) | Petersgraben 49, Petersgraben 51 | modern, Wand #9a6a5c | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-10-02_Mattes_(174).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Petersgraben 52 (Basel) | Petersgraben 52, Spalenvorstadt 2 | gruenderzeit, Wand #9b5c48 | [Foto](https://commons.wikimedia.org/wiki/File:Kunstmuseum_Basel_(53314275854).jpg) · Alexandre Prevot from Nancy, France · CC BY-SA 2.0 · 2020 |
| Petersgraben 9 (Basel) | Petersgraben 9 | altstadt_laeden, Wand #e2dfc8, Läden #7a9a72 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-09-16_Batch_(75).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Petersplatz 14 (Basel) | Petersplatz 14, Petersplatz 15 | gruenderzeit, Wand #e7e6e0 | [Foto](https://commons.wikimedia.org/wiki/File:Faeschsches_Fideikommisshaus.jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2017 |
| Rennweg 62 (Basel) | Rennweg 62, Rennweg 64 | putz_glatt, Wand #e3dfcc | [Foto](https://commons.wikimedia.org/wiki/File:1857_Villa_Barell.JPG) · Domi-schnitz64 · CC BY-SA 3.0 · 2013 |
| Reverenzgässlein 2 (Basel) | Reverenzgässlein 2 | altstadt_laeden, Wand #ecebe6, Läden #6a3a3a | [Foto](https://commons.wikimedia.org/wiki/File:Schnegg_20260324_105004.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Rheinsprung 21 (Basel) | Rheinsprung 21 | putz, Wand #e5cf88, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:Mathematisches_Institut,_Universit%C3%A4t_Basel.jpg) · Андрей Романенко · CC BY-SA 3.0 · 2012 |
| Salinenstrasse 15 (Basel) | Salinenstrasse 15 | putz, Wand #e4e1cd, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:Salinenstr15_20261026_141158.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Schaffhauserrheinweg 55 (Basel) | Schaffhauserrheinweg 55 | gruenderzeit, Wand #e6e1d2, Sockel #a65d48 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_(Moser).jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2017 |
| Schnitterweg 40 (Basel) | Schnitterweg 40 | modern, Wand #e8e8e5 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_(1934,_Senn).jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2018 |
| Schulgasse 11 (Basel) | Schulgasse 11 | gruenderzeit, Wand #d9d3c8 | [Foto](https://commons.wikimedia.org/wiki/File:Schulgasse11_20261124_141438.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Schulgasse 12 (Basel) | Schulgasse 12 | altstadt_laeden, Wand #e8e7e3, Läden #a6a9a8 | [Foto](https://commons.wikimedia.org/wiki/File:Schulgasse12_20261124_141223.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Schulgasse 13 (Basel) | Schulgasse 13 | gruenderzeit, Wand #d6d0c4 | [Foto](https://commons.wikimedia.org/wiki/File:Schulgasse13_20261124_141316.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Schulgasse 15 (Basel) | Schulgasse 15 | gruenderzeit, Wand #d0cbc0 | [Foto](https://commons.wikimedia.org/wiki/File:Schulgasse15_20261124_141300.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Schulgasse 8 (Basel) | Schulgasse 8 | gruenderzeit, Wand #d9845f | [Foto](https://commons.wikimedia.org/wiki/File:Schulgasse8_20261124_141204.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Schulgasse 9 (Basel) | Schulgasse 9 | gruenderzeit, Wand #e2e2df | [Foto](https://commons.wikimedia.org/wiki/File:Schulgasse9_20261124_141432.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Schwarzwaldallee 269 (Basel) | Schwarzwaldallee 269 | gruenderzeit, Wand #ebebe8 | [Foto](https://commons.wikimedia.org/wiki/File:Schwarzwaldallee269_20260317_123255.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Schützenmattstrasse 27 (Basel) | Schützengraben 23, Schützenmattstrasse 27 | buero, Wand #d3d0c6 | [Foto](https://commons.wikimedia.org/wiki/File:Schuetzenmattstr27_20260317_134805.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Schützenmattstrasse 35 (Basel) | Schützenmattstrasse 35 | putz, Wand #e6d8b3, Läden #2f6a45 | [Foto](https://commons.wikimedia.org/wiki/File:Basilisk_20260226_174007.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Schützenmattstrasse 49 (Basel) | Schützenmattstrasse 49 | gruenderzeit, Wand #c2b498 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnh%C3%A4user_Sch%C3%BCtzenmattstrasse_Basel.jpg) · Wm1bl · CC BY-SA 3.0 · 2012 |
| Spalenring 127 (Basel) | Austrasse 128, Spalenring 127 | buero, Wand #e3e1da | [Foto](https://commons.wikimedia.org/wiki/File:Dreistrassenhof_20260320_182759.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Spalenvorstadt 14 (Basel) | Spalenvorstadt 14 | altstadt, Wand #ecebe6, Sockel #b5352a | [Foto](https://commons.wikimedia.org/wiki/File:Mueshaus_20260330_175827.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Stiftsgasse 9 (Basel) | Petersgraben 33, Stiftsgasse 9 | buero, Wand #e3e1d8 | [Foto](https://commons.wikimedia.org/wiki/File:Petersgraben35_20260924_105158.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Therwilerstrasse 16 (Basel) | Therwilerstrasse 16, Therwilerstrasse 18 | riegel_dunkel, Wand #ece9e2 | [Foto](https://commons.wikimedia.org/wiki/File:Dorfmuseum_Bottmingen.jpg) · Wm1bl · CC BY-SA 3.0 · 2011 |
| Utengasse 36 (Basel) | Utengasse 36 | gruenderzeit, Wand #a6967b | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-09-16_Batch_(115).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Wenkenstrasse 39 (Basel) | Wenkenstrasse 39 | putz, Wand #ecebe6, Läden #2f6a52 | [Foto](https://commons.wikimedia.org/wiki/File:Mohrhalde_(1898,_La_Roche_und_Staehelin,_Ausstattung_Sandreuter).jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2018 |
| Wettsteinplatz 10 (Basel) | Wettsteinplatz 10 | gruenderzeit, Wand #e9e3d2 | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-10-06_Batch_Part_5_(119).JPG) · User:Mattes · CC BY 2.0 de · 2012 |
| Wiesenplatz 7 (Basel) | Gärtnerstrasse 106, Wiesenplatz 7 | backstein, Wand #c07a55 | [Foto](https://commons.wikimedia.org/wiki/File:Tramdepot_am_Wiesenplatz_(1907,_C._Leisinger).jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2017 |
| Bühlstrasse 26 (Bern) | Bühlstrasse 26 | backstein, Wand #c9b08a | [Foto](https://commons.wikimedia.org/wiki/File:Universit%C3%A4t_Bern_(Institut_f%C3%BCr_Medizingeschichte)_02.JPG) · Marianabeauty · CC BY-SA 3.0 · 2013 |
| Elfenauweg 90 (Bern) | Elfenauweg 90 | putz, Wand #ebebe6, Läden #3a5a4a | [Foto](https://commons.wikimedia.org/wiki/File:20240608_Elfenau-29.tif) · Chrisaliv · CC BY 4.0 · 2024 |
| Elfenauweg 91 (Bern) | Elfenauweg 91 | putz, Wand #e6e3d6, Läden #2f5a52 | [Foto](https://commons.wikimedia.org/wiki/File:20240608_Elfenau-3.tif) · Chrisaliv · CC BY 4.0 · 2024 |
| Elfenauweg 92 (Bern) | Elfenauweg 92 | putz, Wand #e5e3db | [Foto](https://commons.wikimedia.org/wiki/File:20240608_Elfenau-36.tif) · Chrisaliv · CC BY 4.0 · 2024 |
| Elfenauweg 94 (Bern) | Elfenauweg 94 | putz, Wand #ecebe6, Läden #a8303a | [Foto](https://commons.wikimedia.org/wiki/File:20240608_Elfenau-38.tif) · Chrisaliv · CC BY 4.0 · 2024 |
| Elfenstrasse 20 (Bern) | Elfenstrasse 20 | gruenderzeit, Wand #d1cdbf | [Foto](https://commons.wikimedia.org/wiki/File:Polnische_Botschaft_in_Bern,_Feb._2022.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Fabrikstrasse 6 (Bern) | Fabrikstrasse 6 | industrie, Wand #b8b5a8 | [Foto](https://commons.wikimedia.org/wiki/File:WeichenbauhalleFabrikstrasse6.jpg) · Rene.kernen · CC BY-SA 3.0 · 2014 |
| Hirschengraben 24 (Bern) | Hirschengraben 24, Maulbeerstrasse 3 | gruenderzeit, Wand #a8a084 | [Foto](https://commons.wikimedia.org/wiki/File:Hotel_National_in_Bern.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Marktgasse 28 (Bern) | Marktgasse 28 | laube, Wand #bcb59f | [Foto](https://commons.wikimedia.org/wiki/File:20170808_047_berne.jpg) · Jean Housen · CC BY-SA 4.0 · 2017 |
| Marktgasse 46 (Bern) | Marktgasse 40, Marktgasse 42, Marktgasse 44, Marktgasse 46 | laube, Wand #c9c2ab | [Foto](https://commons.wikimedia.org/wiki/File:20170808_059_berne.jpg) · Jean Housen · CC BY-SA 4.0 · 2017 |
| Sandrainstrasse 17j (Bern) | Sandrainstrasse 17j | industrie, Wand #d9d7cf | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Sandrainstrasse_17J.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2020 |
| Sandrainstrasse 3 (Bern) | Sandrainstrasse 3 | backstein, Wand #c49d76 | [Foto](https://commons.wikimedia.org/wiki/File:Lichtspiel_007.JPG) · Ginkgo2g · CC BY-SA 3.0 · 2012 |
| Sandrainstrasse 33e (Bern) | Sandrainstrasse 33e | scheune, Wand #5a4636 | [Foto](https://commons.wikimedia.org/wiki/File:Sandrainstrasse_33E.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2020 |
| Sandrainstrasse 3b (Bern) | Sandrainstrasse 3b | riegel_dunkel, Wand #cdb38a | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Sandrainstrasse_3B.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2020 |
| Waisenhausplatz 21 (Bern) | Waisenhausplatz 21 | gruenderzeit, Wand #a9a283 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_-_panoramio_(5).jpg) · Николай Максимович · CC BY 3.0 · 2011 |
| Faubourg du Jura / Juravorstadt 9 (Biel) | Faubourg du Jura 9 | altstadt_laeden, Wand #ecebe6, Läden #93a88c | [Foto](https://commons.wikimedia.org/wiki/File:Bieler_Volkshaus_1916.jpg) · Lantus · CC BY-SA 3.0 · 2015 |
| Obergässli / Ruelle du Haut 11 (Biel) | Ruelle du Haut 11 | altstadt_laeden, Wand #c3c4a8, Läden #9aa4a8 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Obergaessli_11.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Obergässli / Ruelle du Haut 13 (Biel) | Ruelle du Haut 13 | altstadt_laeden, Wand #e4a9a3, Läden #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Obergaessli_13.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Obergässli / Ruelle du Haut 5 (Biel) | Ruelle du Haut 5, Ruelle du Haut 7 | altstadt_laeden, Wand #c8ced1, Läden #2f6a8a | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Obergaessli_5.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Obergässli / Ruelle du Haut 7 (Biel) | Ruelle du Haut 7 | altstadt_laeden, Wand #d8cda6, Läden #c04040 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Obergaessli_7.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Rathausgässli / Ruelle de l'Hôtel-de-Ville 4 (Biel) | Ruelle de l'Hôtel-de-Ville 2, Ruelle de l'Hôtel-de-Ville 4 | altstadt_laeden, Wand #c0bfa3, Läden #3f6a5a | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Rathausgaessli_4.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Ruelle des Romains / Römergässli 6 (Biel) | Römergässli 6 | altstadt, Wand #c9c1a7 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Roemergaessli_6.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Silbergasse / Rue de l'Argent 6 (Biel) | Hans-Hugi-Strasse 14, Rue de Morat 34, Rue de l'Argent 6 | wohnblock, Wand #d4d4d0 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Hans-Hugi-Strasse_10_12.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2026 |
| Route de Soleure / Solothurnstrasse 2 (Biel) | Route de Soleure 2 | putz, Wand #e7e6e2 | [Foto](https://commons.wikimedia.org/wiki/File:Solothurnstrasse-Br%C3%BCcke_%C3%BCber_die_Sch%C3%BCss,_Biel_BE_20220731-jag9889.jpg) · Jag9889 · CC BY-SA 4.0 · 2022 |
| Spitalstrasse / Rue de l'Hôpital 20 (Biel) | Rue de l'Hôpital 20 | putz_glatt, Wand #e6d8a6 | [Foto](https://commons.wikimedia.org/wiki/File:2026_Architecture-Industrielle_Fabrique-Cadrans-Metalliques_Bienne_01.jpg) · Gilliane · CC BY 4.0 · 2026 |
| Rue de l'Union / Unionsgasse 13 (Biel) | Unionsgasse 13 | gruenderzeit, Wand #d6b884 | [Foto](https://commons.wikimedia.org/wiki/File:2026_Architecture-Industrielle_UnionHorlogere_Bienne_IMG_20260408_182835.jpg) · Gilliane · CC BY-SA 4.0 · 2026 |
| Untergässli / Ruelle du Bas 3 (Biel) | Ruelle du Bas 3 | altstadt_laeden, Wand #a7c4ad, Läden #7aa0a0 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Untergaessli_3.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Untergässli / Ruelle du Bas 5 (Biel) | Ruelle du Bas 5, Ruelle du Bas 7 | altstadt_laeden, Wand #e1d6b9, Läden #a83a3a | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Untergaessli_5.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Rue du Viaduc / Viaduktstrasse 3 (Biel) | Chemin Albert-Anker 4, Rue du Viaduc 3 | putz_glatt, Wand #dfe0e2 | [Foto](https://commons.wikimedia.org/wiki/File:2026_Architecture-Industrielle_Fabrique-Recta_Bienne_03.jpg) · Gilliane · CC BY 4.0 · 2026 |
| Bodmerstrasse 2 (Chur) | Bodmerstrasse 2 | putz, Wand #ecebe6, Läden #b0302c | [Foto](https://commons.wikimedia.org/wiki/File:ChurBodmerstr2.jpg) · Global Fish · CC BY-SA 4.0 · 2025 |
| Grabenstrasse 30 (Chur) | Grabenstrasse 30 | gruenderzeit, Wand #ddd6c3 | [Foto](https://commons.wikimedia.org/wiki/File:ChurGrabenstra%C3%9Fe30.jpg) · Global Fish · CC BY-SA 4.0 · 2025 |
| Grabenstrasse 35 (Chur) | Grabenstrasse 35 | putz_glatt, Wand #e1cf8a | [Foto](https://commons.wikimedia.org/wiki/File:ChurGrabenschulhaus.jpg) · Global Fish · CC BY-SA 4.0 · 2025 |
| Loëstrasse 1 (Chur) | Loëstrasse 1 | putz, Wand #ece9df, Läden #b0484a | [Foto](https://commons.wikimedia.org/wiki/File:ChurQuaderschulhausS%C3%BCdseite.jpg) · Global Fish · CC BY-SA 4.0 · 2025 |
| Masanserstrasse 35 (Chur) | Masanserstrasse 35 | putz, Wand #e6e2d0, Läden #4f8a5a | [Foto](https://commons.wikimedia.org/wiki/File:ChurMasanserStr35.jpg) · Global Fish · CC BY-SA 4.0 · 2025 |
| Masanserstrasse 45 (Chur) | Masanserstrasse 45 | putz, Wand #8f918d, Läden #7aa060 | [Foto](https://commons.wikimedia.org/wiki/File:ChurMasanserStr45.jpg) · Global Fish · CC BY-SA 4.0 · 2025 |
| Masanserstrasse 93 (Chur) | Masanserstrasse 93 | putz, Wand #ecebe7 | [Foto](https://commons.wikimedia.org/wiki/File:ChurMasanserStr93.jpg) · Global Fish · CC BY-SA 4.0 · 2025 |
| Zürcherstrasse 104 (Frauenfeld) | Zürcherstrasse 104 | putz, Wand #e2d39a, Läden #8a9a8a | [Foto](https://commons.wikimedia.org/wiki/File:Wirtschaft_zum_Ochsen_in_Frauenfeld.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Avenue du Général-Guisan 52 (Freiburg) | Avenue du Général-Guisan 52 | gruenderzeit, Wand #e1ded2 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Avenue_de_G%C3%A9n%C3%A9ral-Guisan_Nr52_1K4A9855.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Avenue du Moléson 6 (Freiburg) | Avenue du Moléson 6 | gruenderzeit, Wand #d9d6c8 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Avenue_du_Mol%C3%A9son_Nr6_1K4A9714.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Avenue du Moléson 8 (Freiburg) | Avenue du Moléson 8 | putz, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Avenue_du_Mol%C3%A9son_Nr8_1K4A9724.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Boulevard de Pérolles 9 (Freiburg) | Boulevard de Pérolles 9 | wohnblock, Wand #e2b580 | [Foto](https://commons.wikimedia.org/wiki/File:Immeuble_de_rapport_de_Kurt_Eggimann.JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Karrweg 12 (Freiburg) | Karrweg 12 | industrie, Wand #e6e5e0 | [Foto](https://commons.wikimedia.org/wiki/File:%C3%96lbergwerk.jpg) · Lantus · CC BY-SA 3.0 · 2013 |
| Rue Hans-Fries 5 (Freiburg) | Rue Hans-Fries 5 | gruenderzeit, Wand #e4d6b0, Sockel #8f7c66 | [Foto](https://commons.wikimedia.org/wiki/File:Immeuble_Fischer-Reydellet.JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Rue Jean-Grimoux 1 (Freiburg) | Rue Jean-Grimoux 1 | gruenderzeit, Wand #e5e2d8 | [Foto](https://commons.wikimedia.org/wiki/File:Caf%C3%A9_du_Marcello_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Rue de Romont 4 (Freiburg) | Rue de Romont 4 | sandstein, Wand #d6ccb0 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_Schroeter_(Fribourg).JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Rue de la Neuveville 12 (Freiburg) | Rue de la Neuveville 12 | sandstein, Wand #e6e3d9 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Rue_de_la_Neuveville_Nr12_K4A8506.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Rue de la Neuveville 3 (Freiburg) | Rue de la Neuveville 3 | sandstein, Wand #c9c3ae | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Rue_de_la_Neuveville_Nr3_1K4A8512.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Rue de la Neuveville 48 (Freiburg) | Rue de la Neuveville 48 | altstadt, Wand #e6e3da | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Rue_de_la_Neuveville_Nr46-48_1K4A8544.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Rue de la Neuveville 50 (Freiburg) | Rue de la Neuveville 50 | altstadt, Wand #e1dccd | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Rue_de_la_Neuveville_Nr50_1K4A8550.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Rue des Bouchers 2 (Freiburg) | Rue des Bouchers 2, Ruelle Pierre-Moehr 2a | altstadt, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Auberge_du_Cygne_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Promenade du Pin 1 (Genf) | Promenade du Pin 1, Promenade du Pin 3 | gruenderzeit, Wand #c6bf9c | [Foto](https://commons.wikimedia.org/wiki/File:Bourg-de-Four,_Gen%C3%A8ve,_Switzerland_-_panoramio_(4).jpg) · Björn S. · CC BY-SA 3.0 · 2012 |
| Quai du Seujet 32 (Genf) | Quai du Seujet 32 | wohnblock, Wand #8a908c | [Foto](https://commons.wikimedia.org/wiki/File:Quai_du_Seujet_@_Gen%C3%A8ve_(50529011593).jpg) · Guilhem Vellut from Annecy, France · CC BY 2.0 · 2020 |
| Rue de la Paix 27 (La Chaux-de-Fonds) | Rue de la Paix 27, Rue de la Paix 27.1 | romand, Wand #e9e7df | [Foto](https://commons.wikimedia.org/wiki/File:Geburtshaus_Blaise_Cendrars.jpg) · Spyridon · CC BY-SA 4.0 · 2021 |
| Rue de la Paix 29 (La Chaux-de-Fonds) | Rue de la Paix 29 | romand, Wand #e3c88a, Läden #3a6a5a | [Foto](https://commons.wikimedia.org/wiki/File:CdFPaix_20260627_191931.jpg) · Zwantzig · CC BY-SA 4.0 · 2026 |
| Rue de la Serre 52 (La Chaux-de-Fonds) | Rue de la Serre 52 | putz_glatt, Wand #e3e1da | [Foto](https://commons.wikimedia.org/wiki/File:La_Chaux_de_Fonds_-_Cin%C3%A9ma_La_Scala.jpg) · Hadi · CC BY-SA 4.0 · 2025 |
| Avenue de Tivoli 28 (Lausanne) | Avenue de Tivoli 28 | stein, Wand #7e7d78, Läden #c0303a | [Foto](https://commons.wikimedia.org/wiki/File:La_Blanche-Maison,_Lausanne_01.jpg) · Manuel Schmalstieg · CC BY-SA 4.0 · 2022 |
| Chemin de Chandolin 4 (Lausanne) | Chemin de Chandolin 4 | wohnblock, Wand #e8e8e5 | [Foto](https://commons.wikimedia.org/wiki/File:Maison_d%27habitation_Lausanne_1.jpg) · Sissssou · CC BY-SA 3.0 · 2011 |
| Quai d'Ouchy 1 (Lausanne) | Quai d'Ouchy 1 | putz, Wand #e3cdb0 | [Foto](https://commons.wikimedia.org/wiki/File:Lausanne_-_Lake_Side_-_Vaud,_Switzerland_-_panoramio_(61).jpg) · Patrick Nouhailler's… · CC BY-SA 3.0 · 2012 |
| Grabenstrasse 2 (Luzern) | Grabenstrasse 2 | putz, Wand #e3cfcf, Läden #a8acaa | [Foto](https://commons.wikimedia.org/wiki/File:Friedensrichteramt_des_Bezirksgerichts_Luzern.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Kasernenplatz 6 (Luzern) | Kasernenplatz 6 | putz, Wand #e8e7e2, Läden #8a9a8a | [Foto](https://commons.wikimedia.org/wiki/File:Natur_Museum_Luzern.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Obergrundstrasse 121 (Luzern) | Obergrundstrasse 121 | gruenderzeit, Wand #a9b9c6 | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Aurora_(Amtsgericht),_Kriens_LU_20250415-jag9889.jpg) · Jag9889 · CC BY-SA 4.0 · 2025 |
| Weinmarkt 20 (Luzern) | Weinmarkt 20 | bemalt, Wand #cfd6c4 | [Foto](https://commons.wikimedia.org/wiki/File:2017-05-04_Luzern_Weinmarkt.jpg) · Maksym Kozlenko · CC BY-SA 4.0 · 2017 |
| Place Pury 4 (Neuenburg) | Place Pury 4 | kalkstein, Wand #d8bf7e | [Foto](https://commons.wikimedia.org/wiki/File:Neuch%C3%A2tel,_Switzerland_-_panoramio_(167).jpg) · Patrick Nouhailler's… · CC BY-SA 3.0 · 2013 |
| Rue du Seyon 9 (Neuenburg) | Rue du Seyon 11, Rue du Seyon 9 | kalkstein, Wand #d6c18e | [Foto](https://commons.wikimedia.org/wiki/File:Restaurant-Brauerei_Cardinal.JPG) · Heddielise · CC BY-SA 3.0 · 2013 |
| Hauptgasse 18 (Olten) | Hauptgasse 18 | altstadt_laeden, Wand #e3cf8a, Läden #4a5a50 | [Foto](https://commons.wikimedia.org/wiki/File:20170712_Olten_0868_(36764890172).jpg) · Ray Swi-hymn from Sijhih-Taipei, Taiwan · CC BY-SA 2.0 · 2017 |
| Kirchgasse 10 (Olten) | Kirchgasse 10 | gruenderzeit, Wand #e1e2e0, Sockel #c8c7c0 | [Foto](https://commons.wikimedia.org/wiki/File:20180616_Olten_4395_(48392359971).jpg) · Ray Swi-hymn from Sijhih-Taipei, Taiwan · CC BY-SA 2.0 · 2018 |
| Rietstrasse 1 (Schaffhausen) | Rietstrasse 1 | altstadt, Wand #e8e3cf | [Foto](https://commons.wikimedia.org/wiki/File:Wirtschaft_Sch%C3%BCtzenhaus,_Schaffhausen.jpg) · JoachimKohlerBremen · CC BY-SA 4.0 · 2018 |
| Baselstrasse 6 (Solothurn) | Baselstrasse 6 | putz, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Benzigerhof_sojujo_Aug._09_2020.jpg) · Sojujo · CC BY-SA 4.0 · 2020 |
| Gurzelngasse 12 (Solothurn) | Gurzelngasse 12 | altstadt_laeden, Wand #e8c2b0, Läden #b03a3a | [Foto](https://commons.wikimedia.org/wiki/File:Kosciuszkohaus,Solothurn.jpg) · SneezyCerritus · CC BY-SA 4.0 · 2025 |
| Hauptgasse 47 (Solothurn) | Hauptgasse 47 | altstadt_laeden, Wand #e6b490, Läden #8a9298, Sockel #d9d4c6 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_von_Sury.jpg) · SneezyCerritus · CC BY-SA 4.0 · 2025 |
| Notkerstrasse 20 (St. Gallen) | Notkerstrasse 20 | gruenderzeit, Wand #c2b79c | [Foto](https://commons.wikimedia.org/wiki/File:Kantonsschule_am_Br%C3%BChl,_St._Gallen.jpg) · EtschPat · CC BY-SA 4.0 · 2017 |
| Zeughausgasse 2 (St. Gallen) | Zeughausgasse 2, Zeughausgasse 6 | altstadt_laeden, Wand #ecebe6, Läden #8a9a5a | [Foto](https://commons.wikimedia.org/wiki/File:Restaurant_Zeughaus_in_St._Gallen_(2026).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2026 |
| Freienhofgasse 23 (Thun) | Freienhofgasse 23 | laube, Wand #b5b8a8 | [Foto](https://commons.wikimedia.org/wiki/File:2013-03-16_13-44-01_Switzerland_Kanton_Bern_Thun_Thun.JPG) · Hansueli Krapf  This   file was uploaded  with Commonist. · CC BY-SA 3.0 · 2013 |
| Hofstettenstrasse 1 (Thun) | Hofstettenstrasse 1 | gruenderzeit, Wand #d8d2c2 | [Foto](https://commons.wikimedia.org/wiki/File:Thun,_Switzerland_-_panoramio_(21).jpg) · Foto Fitti · CC BY-SA 3.0 · 2013 |
| Hofstettenstrasse 20 (Thun) | Hofstettenstrasse 20 | putz, Wand #e6d9a8, Läden #3f6a52 | [Foto](https://commons.wikimedia.org/wiki/File:Bateau_%C3%A0_Vapeur_und_Aarequai_im_Herbst_2014.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2014 |
| Hofstettenstrasse 3 (Thun) | Hofstettenstrasse 3, Hofstettenstrasse 3a | putz, Wand #e3e3df, Läden #8a8e8c | [Foto](https://commons.wikimedia.org/wiki/File:Thun,_Switzerland_-_panoramio_(20).jpg) · Foto Fitti · CC BY-SA 3.0 · 2013 |
| Bachtelstrasse 74 (Winterthur) | Bachtelstrasse 74 | scheune, Wand #a39a82 | [Foto](https://commons.wikimedia.org/wiki/File:Holzschopf_Reformiertes_Pfarrhaus_Veltheim.jpg) · Fundriver · CC BY-SA 3.0 ch · 2020 |
| Römerstrasse 8 (Winterthur) | Römerstrasse 8 | putz, Wand #e5dfd3 | [Foto](https://commons.wikimedia.org/wiki/File:Museum_Lindengut_by_ArmAg_(1).jpg) · Armineaghayan · CC BY-SA 4.0 · 2024 |
| Technikumstrasse 9 (Winterthur) | Technikumstrasse 9 | buero, Wand #cfc2a8 | [Foto](https://commons.wikimedia.org/wiki/File:Technikum_Verbindungsgang.jpg) · Fundriver · CC BY-SA 3.0 ch · 2020 |
| Artherstrasse 33 (Zug) | Artherstrasse 33 | putz, Wand #ecebe6, Läden #3a3a36 | [Foto](https://commons.wikimedia.org/wiki/File:ZugArtherstrasse33-1.jpg) · TheRunnerUp · CC BY-SA 4.0 · 2017 |
| Dorfstrasse 2 (Zug) | Dorfstrasse 2 | altstadt_laeden, Wand #e3d684, Läden #3a4a40 | [Foto](https://commons.wikimedia.org/wiki/File:Zug_-_panoramio_(35).jpg) · Patrick Nouhailler's… · CC BY-SA 3.0 · 2014 |
| Grabenstrasse 18 (Zug) | Grabenstrasse 18, Grabenstrasse 18a | altstadt, Wand #ecebe7 | [Foto](https://commons.wikimedia.org/wiki/File:Anken-Waage_B%C3%BCrgerarchiv_Zug.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Hofstrasse 15 (Zug) | Hofstrasse 15 | buero, Wand #dcd3bd | [Foto](https://commons.wikimedia.org/wiki/File:Museum_f%C3%BCr_Urgeschichte,_Zug.jpg) · Elena Ternovaja · CC BY-SA 3.0 · 2023 |
| Hofstrasse 2 (Zug) | Hofstrasse 2 | putz, Wand #e3c56a, Läden #b8343a | [Foto](https://commons.wikimedia.org/wiki/File:ZugHofstrasse2-2_Frauenstein.jpg) · TheRunnerUp · CC BY-SA 4.0 · 2017 |
| Kirchenstrasse 15a (Zug) | Kirchenstrasse 15a | stein, Wand #cfc7b4 | [Foto](https://commons.wikimedia.org/wiki/File:Zug_-_panoramio_(195).jpg) · Patrick Nouhailler's… · CC BY-SA 3.0 · 2014 |
| Klosterstrasse 2 (Zug) | Klosterstrasse 2, Klosterstrasse 2b | putz, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Frauenkloster_Maria_Opferung,_Zug.jpg) · Elena Ternovaja · CC BY-SA 3.0 · 2023 |
| Kolinplatz 5 (Zug) | Kolinplatz 5, Kolinplatz 7 | altstadt_laeden, Wand #ecebe7, Läden #9aa8a8 | [Foto](https://commons.wikimedia.org/wiki/File:Kolinplatz_(5_-_9)_in_Zug.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Seestrasse 17 (Zug) | Seestrasse 17 | putz, Wand #e3a596, Läden #e8e8e2 | [Foto](https://commons.wikimedia.org/wiki/File:Zug_-_panoramio_(152).jpg) · Patrick Nouhailler's… · CC BY-SA 3.0 · 2014 |
| Zeughausgasse 16 (Zug) | Zeughausgasse 16 | bemalt, Wand #ece6d6, Läden #3f6a52 | [Foto](https://commons.wikimedia.org/wiki/File:%22Zur_oberen_M%C3%BCnz%22_in_Zug_(Stadt).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Bleicherweg 37 (Zürich) | Bleicherweg 37 | gruenderzeit, Wand #c8bba5 | [Foto](https://commons.wikimedia.org/wiki/File:Bleicherweg_-_panoramio.jpg) · Mister No · CC BY 3.0 · 2016 |
| Bleicherweg 45 (Zürich) | Bleicherweg 45 | gruenderzeit, Wand #e3dccd | [Foto](https://commons.wikimedia.org/wiki/File:Bleicherweg_-_panoramio_-_Mister_No.jpg) · Mister No · CC BY 3.0 · 2016 |
| Gloriastrasse 31 (Zürich) | Gloriastrasse 25, Gloriastrasse 31, Gloriastrasse 33 | gruenderzeit, Wand #e6e5df | [Foto](https://commons.wikimedia.org/wiki/File:Universit%C3%A4tsspital_Z%C3%BCrich_-_Dermatologie_-_Gloriastrasse_2011-08-10_09-28-06_ShiftN2.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Kasernenstrasse 29 (Zürich) | Kasernenstrasse 29 | gruenderzeit, Wand #c9b892 | [Foto](https://commons.wikimedia.org/wiki/File:Kaserne_Z%C3%BCrich_-_Kasernenstrasse_2011-08-12_14-58-56.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Sägegasse 27 (Zürich) | Sägegasse 27 | riegel, Wand #ecebe6, Läden #2f6a45 | [Foto](https://commons.wikimedia.org/wiki/File:TiefenauB.jpg) · Adrian Michael · CC BY-SA 3.0 · 2023 |

## Livegang 23 (14.12.2026)

- Beide Live-Branches stehen auf b4b2897. Neu sind 24 Fassaden aus Commons-Fotos:
  - La Chaux-de-Fonds 6, Olten 5, Yverdon 4, Sion 4, Frauenfeld 3, Locarno 2.
- Geändert sind nur Stildaten (`stil/kantone/*.json`, `media/stil.json`). Kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` mit 2402 Wahrzeichen.
- Live-Test an der Rue du Progrès in La Chaux-de-Fonds:
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler;
  - Objektdateien mit Status 200;
  - 19 von 20 Luftbildern über den Hintergrundweg.

## Fassaden aus Commons-Fotos in sechs kleineren Städten (14.12.2026)

Gleiches Verfahren wie für die neun Städte davor. Untersucht wurden zwölf Städte. In Baden, Rapperswil-Jona, Wil, Bellinzona, Vevey und Montreux tragen kaum Commons-Fotos eine Hausnummer im Titel, dort entstand kein Eintrag.

| Stadt | Commons-Dateien | Titel mit Adresse (frei, ab 2010) | amtlich bestätigt | Spielhäuser | brauchbar und eingetragen |
|---|---|---|---|---|---|
| La Chaux-de-Fonds | 362 | 20 | 15 | 10 | 6 |
| Olten | 1685 | 18 | 12 | 8 | 5 |
| Yverdon-les-Bains | 637 | 32 | 22 | 8 | 4 |
| Sion | 945 | 12 | 8 | 6 | 4 |
| Frauenfeld | 143 | 7 | 4 | 3 | 3 |
| Locarno | 861 | 10 | 6 | 4 | 2 |

- **Fotos weggelassen**, wenn sie keine Fassade zeigen oder das Haus nicht klar ist:
  - Türen und Portale, Baugerüste, Häuserzeilen;
  - ein Industrieblick und ein Torausschnitt;
  - in Olten ein stark nachbearbeitetes Foto, weil die Farben darauf nicht verlässlich sind.
- **Farben:** von Auge aus besonnten Teilen abgelesen, genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Einfügen:** Die Einträge sind als Text eingefügt, die Formatierung der Kantonsdateien bleibt erhalten. Es gibt nur Ergänzungen.
- **Ergebnis:**
  - 24 neue Einträge in `stil/kantone/{vd,ne,so,vs,ti,tg}.json`. Landesweit sind es jetzt 2402 Wahrzeichen auf Spielgebäuden.
  - Gegenüber dem vorherigen Stand: 24 neu, 0 geändert, 0 entfallen.
  - Keine zwei Einträge auf demselben Spielhaus.
  - Unverändert 720 automatisch erkannte Kirchen.
- **Sichtprüfung** (lokal, vorher und nachher, Rue du Progrès in La Chaux-de-Fonds): 0 Seitenfehler. Haus Nr. 57 erscheint jetzt ockerfarben.
- **Nachprüfung Solothurn** (live, Schmiedengasse 1 aus der Nähe): Die Ortsanzeige nennt das Haus, der Eintrag greift also im Spiel.

| Adresse | GWR-Adressen des Spielhauses | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Rue de la Promenade 11 (La Chaux-de-Fonds) | Rue de la Promenade 11 | romand, Wand #e1e2e2, Läden #8f9496 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_de_la_Promenade_11,_La_Chaux-de-Fonds.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2018 |
| Rue de la Promenade 13 (La Chaux-de-Fonds) | Rue de la Promenade 13 | romand, Wand #e2cdbd, Läden #7a4a3e, Sockel #b0aa9c | [Foto](https://commons.wikimedia.org/wiki/File:Rue_de_la_Promenade_13,_La_Chaux-de-Fonds.jpg) · JoachimKohlerBremen · CC BY-SA 4.0 · 2018 |
| Rue du Doubs 155 (La Chaux-de-Fonds) | Rue du Doubs 155 | romand, Wand #ecdba8, Läden #8a3a30 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_du_Doubs_155,_La_Chaux-de-Fonds_NE_(2018).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2018 |
| Rue du Parc 137 (La Chaux-de-Fonds) | Rue du Parc 137 | gruenderzeit, Wand #e3e5e6 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_du_Parc_137_in_La_Chaux-de-Fonds.jpg) · JoachimKohlerBremen · CC BY-SA 4.0 · 2018 |
| Rue du Progrès 35 (La Chaux-de-Fonds) | Rue du Progrès 35 | romand, Wand #e4dcc0, Läden #3a3a36 | [Foto](https://commons.wikimedia.org/wiki/File:La_Chaux_de_Fonds_-_Rue_du_Progr%C3%A8s_35.jpg) · Hadi · CC BY-SA 4.0 · 2025 |
| Rue du Progrès 57 (La Chaux-de-Fonds) | Rue du Progrès 57 | romand, Wand #e3a85c, Läden #8a4a2a | [Foto](https://commons.wikimedia.org/wiki/File:Rue_du_Progr%C3%A8s_57,_La_Chaux-de-Fonds_NE_(2018).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2018 |
| Hauptgasse 33 (Olten) | Hauptgasse 33 | gruenderzeit, Wand #c8d2b4 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Hauptgasse_33_Olten.jpg) · Fundriver · CC BY-SA 3.0 ch · 2022 |
| Kirchgasse 9 (Olten) | Kirchgasse 9 | altstadt_laeden, Wand #ebebe8, Läden #9a9ea0 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Kirchgasse_9.jpg) · Fundriver · CC BY-SA 3.0 ch · 2022 |
| Klosterplatz 7 (Olten) | Klosterplatz 7 | gruenderzeit, Wand #d8cfcb | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Klosterplatz_7.jpg) · Fundriver · CC BY-SA 3.0 ch · 2022 |
| Klosterplatz 9 (Olten) | Klosterplatz 9 | gruenderzeit, Wand #e6e4d2 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Klosterplatz_9.jpg) · Fundriver · CC BY-SA 3.0 ch · 2022 |
| Marktgasse 35 (Olten) | Marktgasse 35 | altstadt_laeden, Wand #ecebe6, Läden #b8412e | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Marktgasse_35_Olten.jpg) · Fundriver · CC BY-SA 3.0 ch · 2022 |
| Rue du Collège 10 (Yverdon) | Rue du Collège 10 | romand, Wand #e9e8e4 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_du_Coll%C3%A8ge_10,_8_ff._%C3%A0_Yverdon-les-Bains_VD_(2026).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2026 |
| Rue du Collège 12 (Yverdon) | Rue du Collège 12, Rue du Collège 14 | romand, Wand #d8cdb8, Läden #a33a45 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_du_Coll%C3%A8ge_12_%C3%A0_Yverdon-les-Bains_VD_(2026).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2026 |
| Rue du Lac 41 (Yverdon) | Rue du Lac 41 | romand, Wand #a9bccb | [Foto](https://commons.wikimedia.org/wiki/File:Hotel_Londres,_Rue_du_Lac_41,_Yverdon-les-Bains_(2026).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2026 |
| Rue du Lac 7 (Yverdon) | Rue du Lac 7, Rue du Lac 7.1 | romand, Wand #ebe3cf, Läden #e8e8e4 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_du_Lac_7_%C3%A0_Yverdon-les-Bains_(2026).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2026 |
| Avenue de Tourbillon 29 (Sion) | Avenue de Tourbillon 29 | putz, Wand #d97a74, Läden #e8e8e4 | [Foto](https://commons.wikimedia.org/wiki/File:Avenue_de_Tourbillon_29,_Sion.jpg) · Tiia Monto · CC BY-SA 3.0 · 2019 |
| Route de Vissigen 110 (Sion) | Route de Vissigen 110 | modern, Wand #e8e9e8 | [Foto](https://commons.wikimedia.org/wiki/File:Sion_-_Route_de_Vissigen_110.jpg) · Tiia Monto · CC BY-SA 3.0 · 2019 |
| Rue des Châteaux 39 (Sion) | Rue des Châteaux 39 | putz, Wand #c9bfb6, Läden #3a7a6a | [Foto](https://commons.wikimedia.org/wiki/File:Sion_-_Rue_des_Ch%C3%A2teaux_39.jpg) · Tiia Monto · CC BY-SA 3.0 · 2019 |
| Rue des Châteaux 41 (Sion) | Rue des Châteaux 41 | putz, Wand #ecebe7, Läden #b0302c | [Foto](https://commons.wikimedia.org/wiki/File:Sion_-_Rue_des_Ch%C3%A2teaux_41.jpg) · Tiia Monto · CC BY-SA 3.0 · 2019 |
| Rebstrasse 4 (Frauenfeld) | Rebstrasse 4 | backstein, Wand #c0603f | [Foto](https://commons.wikimedia.org/wiki/File:Rebstrasse_4_In_Frauenfeld.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Walzmühlestrasse 16 (Frauenfeld) | Walzmühlestrasse 16 | riegel, Wand #ece9e2, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:Walzm%C3%BChlestrasse_16_in_Frauenfeld.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Walzmühlestrasse 6 (Frauenfeld) | Walzmühlestrasse 6 | riegel, Wand #ece9e2, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:Walzm%C3%BChlestrasse_6_in_Frauenfeld.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |
| Via alla Ramogna 2 (Locarno) | Via alla Ramogna 2, Via alla Ramogna 4 | gruenderzeit, Wand #d3d3c8 | [Foto](https://commons.wikimedia.org/wiki/File:CHE_%E2%80%94_TI_%E2%80%94_Distretto_di_Locarno_%E2%80%94_Comune_di_Locarno_%E2%80%94_Via_alla_Ramogna_2_(Standseilbahn_Funicolare_Locarno_%E2%86%90%E2%86%92_Madonna_del_Sasso_%C2%B7_Talstation)_Mattes_2022-07-25.jpg) · User:Mattes · CC BY 3.0 de · 2022 |
| Via della Pace 6 (Locarno) | Via della Pace 6 | gruenderzeit, Wand #cfc0a2 | [Foto](https://commons.wikimedia.org/wiki/File:CHE_%E2%80%94_TI_%E2%80%94_Distretto_di_Locarno_%E2%80%94_Comune_di_Locarno_%E2%80%94_Via_della_pace_6_(Palazzo_del_Pretorio_%C2%B7_Aussenansicht)_Mattes_2022-07-25.jpg) · User:Mattes · CC BY 3.0 de · 2022 |

## Livegang 22 (14.12.2026)

- Beide Live-Branches stehen auf 899e318. Neu sind 144 Fassaden aus Commons-Fotos:
  - Freiburg 52, Biel 30, Thun 28, Solothurn 10;
  - Schaffhausen 7, Zug 7, Aarau 4, Lugano 3, Chur 2, Neuenburg 1.
- Geändert sind nur Stildaten (`stil/kantone/*.json`, `media/stil.json`). Kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` mit 2378 Wahrzeichen.
- Live-Test am Boulevard de Pérolles in Freiburg und an der Untergasse in Biel:
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler;
  - Objektdateien mit Status 200;
  - 24 von 25 Luftbildern über den Hintergrundweg.
- Die Bieler Altstadt zeigt die farbigen Häuser, zum Beispiel ein rotes Haus an der Untergasse.

## Bieler Fassaden aus Commons-Fotos mit zweisprachiger Adresse (14.12.2026)

Biel/Bienne führt die Strassen amtlich zweisprachig, zum Beispiel «Rue Centrale / Zentralstrasse 12». Die Commons-Titel nennen meist nur einen der beiden Namen. Die amtliche Prüfung vergleicht den Titel jetzt mit jedem Teil des zweisprachigen Namens. Dadurch steigt die Zahl der bestätigten Adressen von 1 auf 88.

- **Suche:**
  - 926 Commons-Dateien, 98 Titel mit Adresse, frei und ab 2010.
  - Die meisten Fotos stammen aus einer Serie der Altstadt (Cmdr Zod).
  - 88 Adressen amtlich bestätigt, davon 48 nach dem Filter.
- **Zuordnung:**
  - 38 Spielhäuser.
  - Weggefallen:
    - Mehrere Altstadthäuser an der Schmiedengasse und der Collègegasse: kein eindeutiger Adresspunkt.
    - Drei Blöcke mit je drei GWR-Gebäuden.
    - Untergasse 19: neben der Stadtkirche (12-m-Kirchenregel).
  - Gepflegte Einträge aus `stil/orte/biel.json` gelten als belegt.
- **Fotos angesehen:** 38, davon 32 brauchbar. Weggelassen sind:
  - ein Baugerüst, eine Tür und eine Grotte im Innenraum;
  - zwei Häuserzeilen, auf denen das Haus nicht klar ist (Diamantstrasse 6, Seevorstadt 32);
  - eine Doppelansicht (Mittelstrasse 11).
- **Nach dem Eintragen zurückgenommen:** Gerbergasse 45 und Untergasse 41. Sie lagen auf demselben Spielhaus wie Gerbergasse 43 bzw. Untergasse 39, das jeweils zwei schmale Häuser umfasst.
- **Farben:** von Auge aus besonnten Teilen abgelesen, genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 30 neue Einträge in `stil/kantone/be.json`. Landesweit sind es jetzt 2378 Wahrzeichen auf Spielgebäuden.
  - Keine zwei Einträge auf demselben Spielhaus.
  - Unverändert 720 automatisch erkannte Kirchen.

| Adresse | GWR-Adressen des Spielhauses | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Freiestrasse / Rue Franche 14 | Rue Franche 14 | gruenderzeit, Wand #dc955d, Sockel #a8a8a4 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Freiestrasse_14.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2025 |
| Rue des Tanneurs / Gerbergasse 33 | Rue Basse 52, Rue des Tanneurs 33 | altstadt, Wand #b8b597 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Gerbergasse_33.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Rue des Tanneurs / Gerbergasse 35 | Rue Basse 54, Rue des Tanneurs 35 | altstadt, Wand #cfcfcb | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Gerbergasse_35-37.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Rue des Tanneurs / Gerbergasse 41 | Rue Basse 60, Rue des Tanneurs 41 | altstadt, Wand #eaeae6 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Gerbergasse_41.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Rue des Tanneurs / Gerbergasse 43 | Rue Basse 62, Rue des Tanneurs 43, Rue des Tanneurs 45 | altstadt_laeden, Wand #e2cf8f, Läden #2f6a52 | [Foto](https://commons.wikimedia.org/wiki/File:Gerbergasse_43.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Rue des Tanneurs / Gerbergasse 47 | Rue des Tanneurs 47 | altstadt, Wand #d67b6b | [Foto](https://commons.wikimedia.org/wiki/File:Gerbergasse_47_Jurastrasse_2.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Faubourg du Jura / Juravorstadt 18 | Faubourg du Jura 18 | putz, Wand #a4645f, Läden #5a7a5a | [Foto](https://commons.wikimedia.org/wiki/File:Juravorstadt_18_20.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Kontrollstrasse / Rue du Contrôle 12 | Rue du Contrôle 12 | gruenderzeit, Wand #e2dbd3 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Kontrollstrasse_12_Alexander-Sch%C3%B6ni-Strasse_17.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2026 |
| Libellenweg / Chemin des Libellules 2 | Chemin des Libellules 2 | schindel, Wand #c8c8c3, Läden #3f6a52 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Libellenweg_2_4_6_8_10_12_14.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2025 |
| Madretschstrasse / Rue de Madretsch 108 | Rue de Madretsch 108, Rue de Madretsch 108a | wohnblock, Wand #d9dde0 | [Foto](https://commons.wikimedia.org/wiki/File:Madretschstrasse_108.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Rue du Milieu / Mittelstrasse 27 | Rue du Milieu 27, Rue du Milieu 27a | gruenderzeit, Wand #d6cba7 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Mittelstrasse_27.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Rue de Nidau / Nidaugasse 28 | Rue de Nidau 28, Rue de Nidau 34 | putz_glatt, Wand #c79f66 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Nidaugasse_28.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2025 |
| Obergässli / Ruelle du Haut 3 | Ruelle du Haut 3, Römergässli 2, Römergässli 4 | altstadt, Wand #c6bb97 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Oberg%C3%A4ssli_3_R%C3%B6merg%C3%A4ssli_2.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Rue des Pianos / Pianostrasse 30 | Rue des Pianos 30 | backstein, Wand #c0704e | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Pianostrasse_30.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2026 |
| Schmiedengasse / Rue des Maréchaux 11 | Rue des Maréchaux 11, Ruelle de l'Hôtel-de-Ville 2 | altstadt, Wand #c9a14f | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Rathausgaessli_2_Schmiedengasse_11.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Schmiedengasse / Rue des Maréchaux 12 | Rue des Maréchaux 12 | altstadt, Wand #c7cbcf | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Schmiedengasse_12.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Schmiedengasse / Rue des Maréchaux 13 | Rue des Maréchaux 13, Ruelle de l'Église 1 | altstadt, Wand #c06c4e | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Schmiedengasse_13.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Schmiedengasse / Rue des Maréchaux 16 | Rue des Maréchaux 14, Rue des Maréchaux 16 | altstadt, Wand #ecebe5 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Schmiedengasse_16.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Schmiedengasse / Rue des Maréchaux 6 | Rue des Maréchaux 6, Rue du Canal 5 | altstadt_laeden, Wand #e6dcb8, Läden #a8aeb0 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Schmiedengasse_6.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Schmiedengasse / Rue des Maréchaux 9 | Rue des Maréchaux 9, Ruelle de l'Hôtel-de-Ville 1 | altstadt_laeden, Wand #a3a382, Läden #3a5a48 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Rathausgaessli_1_Schmiedengasse_9.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Rue Basse / Untergasse 27 | Rue Basse 27, Rue Basse 29 | altstadt, Wand #e9e9e6 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Untergasse_27.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Rue Basse / Untergasse 29 | Rue Basse 29 | altstadt_laeden, Wand #dfa79a, Läden #b8bcbc | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Untergasse_29.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Rue Basse / Untergasse 33 | Rue Basse 33, Rue Basse 35 | altstadt_laeden, Wand #6f8a6a, Läden #7d8a5a | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Untergasse_33.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Rue Basse / Untergasse 35 | Rue Basse 35 | altstadt_laeden, Wand #e6dcb0, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Untergasse_35.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Rue Basse / Untergasse 37 | Rue Basse 37 | altstadt_laeden, Wand #b9746a, Läden #c8c8c4 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Untergasse_37.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Rue Basse / Untergasse 39 | Rue Basse 39, Rue Basse 41 | altstadt_laeden, Wand #e2be5e, Läden #9aa09a | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Untergasse_39.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Rue Basse / Untergasse 43 | Rue Basse 43 | altstadt_laeden, Wand #d9a35c, Läden #2f7a8a | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Untergasse_43.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Rue Basse / Untergasse 47 | Rue Basse 47 | altstadt_laeden, Wand #b9a376, Läden #2f5a52 | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Untergasse_47.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2025 |
| Rue du Viaduc / Viaduktstrasse 10 | Rue du Viaduc 10 | putz, Wand #ecebe5, Läden #5a6a4a | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Viaduktstrasse_10.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2025 |
| Rue Centrale / Zentralstrasse 46 | Rue Centrale 46 | gruenderzeit, Wand #b2b2ab | [Foto](https://commons.wikimedia.org/wiki/File:Biel_Zentralstrasse_46.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2026 |

## Fassaden aus Commons-Fotos in neun weiteren Städten (14.12.2026)

Gleiches Verfahren wie für Genf und Lausanne, mit der Titelsuche für deutsche, französische und italienische Adressen (Via, Piazza usw.). Gepflegte Ortsdateien und bestehende Einträge gelten als «schon belegt». Die 12-m-Kirchenregel gilt.

| Stadt | Commons-Dateien | Titel mit Adresse (frei, ab 2010) | amtlich bestätigt | nach Filter | Spielhäuser | brauchbar und eingetragen |
|---|---|---|---|---|---|---|
| Freiburg | 1870 | 345 | 111 | 63 | 60 | 52 |
| Thun | 918 | 206 | 78 | 34 | 29 | 28 |
| Solothurn | 914 | 69 | 46 | 32 | 15 | 10 |
| Schaffhausen | 536 | 19 | 14 | 14 | 13 | 7 |
| Zug | 1014 | 18 | 14 | 10 | 8 | 7 |
| Aarau | 153 | 12 | 9 | 8 | 6 | 4 |
| Lugano | 1092 | 21 | 11 | 9 | 5 | 3 |
| Chur | 674 | 23 | 19 | 6 | 3 | 2 |
| Neuenburg | 1382 | 8 | 3 | 1 | 1 | 1 |
| Biel | 926 | 98 | 1 | 0 | 0 | 0 |

- **Nicht eingetragen** (Auswahl der Gründe):
  - Kirchenregel: Église des Cordeliers in Freiburg; Stadtkirche Thun, Schlossberg 14, 16 und 17; Franziskaner- und Jesuitenkirche sowie die St.-Ursen-Kathedrale in Solothurn; St. Johann in Schaffhausen; Cattedrale di San Lorenzo, Santa Maria degli Angioli und Sant'Antonio Abate in Lugano.
  - Solothurn: Viele Altstadthäuser liegen als Block mit drei bis elf GWR-Gebäuden auf einem Spielhaus.
  - Schon belegt: Hofstettenstrasse 14 in Thun, Bahnhofstrasse 25 in Chur, Gotthardstrasse 31 und Kolinplatz 15 in Zug, Rathausgasse 1 in Aarau.
- **Fotos weggelassen**, wenn sie keine Fassade zeigen oder das Haus nicht klar ist:
  - Wirtshausschilder, Wappen, Türen, Erker- und Giebelausschnitte;
  - Häuserzeilen und Strassenansichten;
  - verdeckte Häuser und eine leere Parzelle;
  - in Aarau ein Schwarzweissfoto, weil die Farbe daraus nicht ablesbar ist.
- **Biel:** Die Titel nennen meist nur einen Strassennamen, das amtliche Verzeichnis beide Sprachen. Deshalb wurde hier nur eine Adresse bestätigt. Das ist im Abschnitt «Bieler Fassaden» behoben.
- **Farben:** von Auge aus besonnten Teilen abgelesen, genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 114 neue Einträge in `stil/kantone/{fr,be,so,sh,zg,ag,ti,gr,ne}.json`. Landesweit sind es jetzt 2348 Wahrzeichen auf Spielgebäuden.
  - Gegenüber dem vorherigen Stand: 114 neu, 0 geändert, 0 entfallen.
  - Keine zwei Einträge auf demselben Spielhaus.
  - Unverändert 720 automatisch erkannte Kirchen.
- **Sichtprüfung** (lokal, vorher und nachher, Pérolles, Thuner Altstadt, Solothurn): 0 Seitenfehler.
  - In Freiburg sind die Häuser am Boulevard de Pérolles jetzt weiss und orangebraun statt einheitlich beige.
  - In Thun ist Marktgasse 5 apricot.
  - In Solothurn ist vom gewählten Blickpunkt aus kaum ein Unterschied zu sehen.
  - Die Kantonsdateien sind nur ergänzt. In `so.json` sind die Einträge als Text eingefügt, damit die bestehende Formatierung erhalten bleibt.

| Adresse | GWR-Adressen des Spielhauses | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Avenue Jean-Gambach 9 | Avenue Jean-Gambach 9 | putz, Wand #e6e2d3 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Avenue_Jean-Gambach_9.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Avenue du Midi 25 | Avenue du Midi 25 | putz_glatt, Wand #e0bf7c | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Avenue_du_Midi_25-9_1K4A9451.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Avenue du Midi 29 | Avenue du Midi 29 | putz_glatt, Wand #eeede8 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Avenue_du_Midi_29_1K4A9455.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Avenue du Midi 33 | Avenue du Midi 33 | putz_glatt, Wand #e5d6b0 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Avenue_du_Midi_33_1K4A9463.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Avenue du Midi 35 | Avenue du Midi 35 | putz_glatt, Wand #e6d3a5 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Avenue_du_Midi_35_1K4A9469.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Avenue du Midi 4 | Avenue du Midi 4 | buero, Wand #c9cbcc | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Avenue_du_Midi_4_1K4A9459.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Boulevard de Pérolles 10 | Boulevard de Pérolles 10 | gruenderzeit, Wand #c1b7a1 | [Foto](https://commons.wikimedia.org/wiki/File:Boulevard_de_P%C3%A9rolles_10,_Fribourg.JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Boulevard de Pérolles 12 | Boulevard de Pérolles 12 | gruenderzeit, Wand #e0d9c8 | [Foto](https://commons.wikimedia.org/wiki/File:Boulevard_de_P%C3%A9rolles_12,_Fribourg.JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Boulevard de Pérolles 13 | Boulevard de Pérolles 13 | putz_glatt, Wand #c8946a | [Foto](https://commons.wikimedia.org/wiki/File:Boulevard_de_P%C3%A9rolles_13,_Fribourg.JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Boulevard de Pérolles 14 | Boulevard de Pérolles 14 | gruenderzeit, Wand #ddd6c4 | [Foto](https://commons.wikimedia.org/wiki/File:Boulevard_de_P%C3%A9rolles_14,_Fribourg.JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Boulevard de Pérolles 16 | Boulevard de Pérolles 16 | gruenderzeit, Wand #cfc6b4 | [Foto](https://commons.wikimedia.org/wiki/File:Boulevard_de_P%C3%A9rolles_16,_Fribourg.JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Boulevard de Pérolles 19 | Boulevard de Pérolles 19 | gruenderzeit, Wand #ecd8c8 | [Foto](https://commons.wikimedia.org/wiki/File:Boulevard_de_P%C3%A9rolles_19,_Fribourg.JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Boulevard de Pérolles 20 | Boulevard de Pérolles 20 | putz_glatt, Wand #ecebe7 | [Foto](https://commons.wikimedia.org/wiki/File:Boulevard_de_P%C3%A9rolles_20,_Fribourg.JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Boulevard de Pérolles 21 | Boulevard de Pérolles 21 | gruenderzeit, Wand #ead6b8 | [Foto](https://commons.wikimedia.org/wiki/File:Boulevard_de_P%C3%A9rolles_21,_Fribourg.JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Boulevard de Pérolles 22 | Boulevard de Pérolles 22 | putz_glatt, Wand #cfccc4 | [Foto](https://commons.wikimedia.org/wiki/File:Boulevard_de_P%C3%A9rolles_22,_Fribourg.JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Boulevard de Pérolles 24 | Boulevard de Pérolles 24 | putz_glatt, Wand #d2cfc8 | [Foto](https://commons.wikimedia.org/wiki/File:Boulevard_de_P%C3%A9rolles_24,_Fribourg.JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Boulevard de Pérolles 26 | Boulevard de Pérolles 26 | gruenderzeit, Wand #e3cf86 | [Foto](https://commons.wikimedia.org/wiki/File:Boulevard_de_P%C3%A9rolles_26,_Fribourg.JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Boulevard de Pérolles 28 | Boulevard de Pérolles 28 | backstein, Wand #a9584a | [Foto](https://commons.wikimedia.org/wiki/File:Boulevard_de_P%C3%A9rolles_28,_Fribourg.JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Boulevard de Pérolles 4 | Boulevard de Pérolles 4 | gruenderzeit, Wand #e6dcbd | [Foto](https://commons.wikimedia.org/wiki/File:Boulevard_de_P%C3%A9rolles_4,_Fribourg.JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Boulevard de Pérolles 6 | Boulevard de Pérolles 6 | gruenderzeit, Wand #d2c3a3 | [Foto](https://commons.wikimedia.org/wiki/File:Boulevard_de_P%C3%A9rolles_6,_Fribourg.JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Boulevard de Pérolles 8 | Boulevard de Pérolles 8 | gruenderzeit, Wand #bfb59f | [Foto](https://commons.wikimedia.org/wiki/File:Boulevard_de_P%C3%A9rolles_8,_Fribourg.JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Chemin des Kybourg 10 | Chemin des Kybourg 10 | modern, Wand #d9d8d4 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Chemin_des_Kybourg_10_1K4A9242.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Chemin du Windig 312 | Chemin du Windig 312 | putz, Wand #e7e2d2, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Chemin_du_Windig_312_1K4A5573.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Passage du Cardinal 9 | Passage du Cardinal 7, Passage du Cardinal 9 | industrie, Wand #c4a265 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Passage_du_Cardinal_9.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Place du Petit-Paradis 1 | Place du Petit-Paradis 1 | sandstein, Wand #b8b294 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Place_du_Petit-Paradis_1.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Place du Petit-Saint-Jean 7 | Place du Petit-Saint-Jean 7 | sandstein, Wand #b0a990 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Place_du_Petit-Sain-Jean_7.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Route de Berne 10 | Route de Berne 10 | gruenderzeit, Wand #e9e7e1 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Route_de_Berne_10_1K4A5207.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Route de Berne 10a | Route de Berne 10a | modern, Wand #a3a39f | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Route_de_Berne_10a_1K4A5195.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Route de Berne 10b | Route de Berne 10b | modern, Wand #8f8f8c | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Route_de_Berne_10b_1K4A5204.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Route de la Gruyère 10 | Route de la Gruyère 10 | wohnblock, Wand #a19e98 | [Foto](https://commons.wikimedia.org/wiki/File:Route_de_la_Gruy%C3%A8re_10.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Route des Arsenaux 20 | Route des Arsenaux 20 | modern, Wand #cfc8b8 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Route_des_Arsenaux_20-28_1K4A2675.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Rue Frédéric-Chaillet 7 | Rue Frédéric-Chaillet 7 | wohnblock, Wand #d8cba0 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Rue_Frederic_Chaillet_7.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Rue Georges-Jordil 5 | Rue Georges-Jordil 5 | putz_glatt, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Georges-Jordil_5_(Fribourg).JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Rue Hans-Geiler 1 | Rue Hans-Geiler 1 | putz_glatt, Wand #e6dcc5 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Hans-Geiler_1_(Fribourg).JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Rue Jean-Grimoux 22 | Rue Jean-Grimoux 22 | gruenderzeit, Wand #a8343a | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Jean-Grimoux_22_(Fribourg).JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Rue Jean-Grimoux 24 | Rue Jean-Grimoux 24 | gruenderzeit, Wand #e9e6dc | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Jean-Grimoux_24-26_(Fribourg).jpg) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Rue Jean-Grimoux 26 | Rue Jean-Grimoux 26 | gruenderzeit, Wand #e8e5dc | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Jean-Grimoux_26_(Fribourg).JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Rue Jean-Grimoux 28 | Rue Jean-Grimoux 28 | gruenderzeit, Wand #ebe9e2 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Jean-Grimoux_28_(Fribourg).JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Rue Louis-Chollet 7 | Rue Louis-Chollet 7 | putz, Wand #e7dfcc, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Louis-Chollet_7,_Fribourg.JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Rue Louis-Chollet 9 | Rue Louis-Chollet 9 | putz, Wand #e9e8e3, Läden #9aa09a, Sockel #8a7f6e | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Louis-Chollet_9_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Rue Marcello 2 | Rue Marcello 2 | putz, Wand #e2e2df, Läden #c3cdd6 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Marcello_2_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Rue Pierre-Aeby 12 | Rue Pierre-Aeby 12 | sandstein, Wand #b3ad92 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Rue_Pierre-Aeby_12.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Rue d'Or 5 | Rue d'Or 5 | altstadt, Wand #ebeae5, Sockel #a8a293 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Rue_d_Or_5_Haus_Techtermann_und_ehemaliger_Gasthof_zum_Hirschen.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Rue de Romont 5 | Rue de Romont 5 | sandstein, Wand #c8bea4 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_de_Romont_5_(Fribourg).JPG) · Christophe95 · CC BY-SA 3.0 · 2013 |
| Rue de Zaehringen 2 | Rue de Zaehringen 2 | altstadt, Wand #dcd4bc | [Foto](https://commons.wikimedia.org/wiki/File:Rue_de_Zaehringen_2_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Rue de l'Industrie 9 | Rue de l'Industrie 9 | modern, Wand #9fa1a3 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Rue_de_l%27Industrie_9_1K4A2703.jpg) · Bobo11 · CC BY-SA 4.0 · 2017 |
| Rue de la Grand-Fontaine 7 | Rue de la Grand-Fontaine 7 | sandstein, Wand #a9a596 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Rue_de_la_Grande-Fontaine_7.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Rue de la Samaritaine 18 | Rue de la Samaritaine 18 | altstadt, Wand #bcb5a5 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Rue_de_la_Samaritaine_18_Gotisches_Haus_des_Gerbers_Nicolas_Reyff.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Rue des Ecoles 11 | Rue des Ecoles 11 | gruenderzeit, Wand #c8b57e | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Rue_des_Ecoles_11.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Rue des Epouses 14 | Rue des Epouses 14 | sandstein, Wand #bdb59f | [Foto](https://commons.wikimedia.org/wiki/File:Rue_des_%C3%89pouses_14_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Rue des Epouses 6 | Rue des Epouses 6 | sandstein, Wand #b0ab98 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_des_%C3%89pouses_6_(Fribourg).JPG) · Christophe Badoux · CC BY-SA 3.0 · 2013 |
| Ruelle de Notre-Dame 2 | Ruelle de Notre-Dame 2 | sandstein, Wand #a8a284 | [Foto](https://commons.wikimedia.org/wiki/File:Fribourg_Ruelle_de_Notre-Dame_2.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Bahnhofstrasse 6 | Bahnhofstrasse 6 | gruenderzeit, Wand #aaac9f | [Foto](https://commons.wikimedia.org/wiki/File:Thun_Bahnhofstrasse_6.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2026 |
| Blümlimattweg 7 | Blümlimattweg 7 | putz, Wand #e3dcc2, Läden #5a8a5a | [Foto](https://commons.wikimedia.org/wiki/File:Thun_Bl%C3%BCmlimattweg_7.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2026 |
| Freienhofgasse 16 | Freienhofgasse 16 | altstadt, Wand #b8bcb1 | [Foto](https://commons.wikimedia.org/wiki/File:Thun_Freienhofgasse_16.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Freienhofgasse 18 | Freienhofgasse 18 | altstadt_laeden, Wand #ebeae5, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:Thun_Freienhofgasse_18.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2026 |
| Freienhofgasse 20 | Freienhofgasse 20 | altstadt, Wand #e9e7e0 | [Foto](https://commons.wikimedia.org/wiki/File:Freienhofgasse_20_(Haus_Rosengarten)_in_Thun_BE_(2014).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2014 |
| Freienhofgasse 5 | Freienhofgasse 5 | gruenderzeit, Wand #8f9291 | [Foto](https://commons.wikimedia.org/wiki/File:Thun_Freienhofgasse_5.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Gerberngasse 4 | Gerberngasse 4 | gruenderzeit, Wand #d2cfc2 | [Foto](https://commons.wikimedia.org/wiki/File:Thun_Gerberngasse_4_Front.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Gerberngasse 7 | Gerberngasse 7 | laube, Wand #c8ccc8 | [Foto](https://commons.wikimedia.org/wiki/File:Thun_Gerberngasse_7.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Gerberngasse 9 | Gerberngasse 9 | laube, Wand #d9cbbd | [Foto](https://commons.wikimedia.org/wiki/File:Thun_Gerberngasse_9.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Gewerbestrasse 4 | Gewerbestrasse 4 | putz, Wand #cfd0cc, Läden #8a8e8c | [Foto](https://commons.wikimedia.org/wiki/File:Gesch%C3%A4fts-_und_Lagerhaus_Gewerbestrasse_4_Thun.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Hofstettenstrasse 12 | Hofstettenstrasse 12 | putz, Wand #e3c6bb, Läden #3f6a52 | [Foto](https://commons.wikimedia.org/wiki/File:Thun_Hofstettenstrasse_12.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2025 |
| Hofstettenstrasse 33 | Hofstettenstrasse 33 | putz, Wand #e6dcb0, Läden #3a4a40 | [Foto](https://commons.wikimedia.org/wiki/File:Thun_Hofstettenstrasse_33.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2026 |
| Hofstettenstrasse 51a | Hofstettenstrasse 51a | putz, Wand #e2dccb, Läden #8a8a80 | [Foto](https://commons.wikimedia.org/wiki/File:Thun_Hofstettenstrasse_51a.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2025 |
| Kasernenstrasse 25 | Kasernenstrasse 25 | putz, Wand #c9b45a, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:Mehrfamilienhaus_mit_Laden_Kasernenstrasse_25_Thun.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Kasernenstrasse 45 | Kasernenstrasse 45 | putz, Wand #e6e4d8, Läden #2f6a45 | [Foto](https://commons.wikimedia.org/wiki/File:Restaurant_Milit%C3%A4rgarten_Kasernenstrasse_45_Thun.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Kasernenstrasse 47 | Kasernenstrasse 47 | holz_hell, Wand #d6d3c6 | [Foto](https://commons.wikimedia.org/wiki/File:Restaurant-K%C3%BCche_Kasernenstrasse_47_Thun.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Marktgasse 3 | Marktgasse 3 | altstadt, Wand #d7cba3 | [Foto](https://commons.wikimedia.org/wiki/File:Thun_Marktgasse_3.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Marktgasse 5 | Marktgasse 5 | altstadt_laeden, Wand #dfa97a, Läden #5a7a4a | [Foto](https://commons.wikimedia.org/wiki/File:Thun_Marktgasse_5.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Marktgasse 6 | Marktgasse 6 | altstadt_laeden, Wand #e2c47a, Läden #3a6a6a | [Foto](https://commons.wikimedia.org/wiki/File:Thun_Marktgasse_6.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Panoramastrasse 4 | Panoramastrasse 4 | putz, Wand #e4cf98, Läden #e8e8e2 | [Foto](https://commons.wikimedia.org/wiki/File:Panoramastrasse_4_in_Thun_(2014).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2014 |
| Rathausplatz 4 | Rathausplatz 4, Rathausplatz 5, Untere Hauptgasse 5 | altstadt_laeden, Wand #ebe9e3, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:Thun_Rathausplatz_4-Untere_Hauptgasse_5.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2026 |
| Rathausplatz 5 | Rathausplatz 5 | altstadt, Wand #ebeae5 | [Foto](https://commons.wikimedia.org/wiki/File:2024-Thun_Rathausplatz_5.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Scherzligweg 32 | Scherzligweg 32 | putz, Wand #d9c6b5, Läden #6e2a35 | [Foto](https://commons.wikimedia.org/wiki/File:Scherzligweg_32_in_Thun_BE_(2014).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2014 |
| Schlossberg 11 | Schlossberg 11 | putz, Wand #ebe9e2, Läden #2f4a3c | [Foto](https://commons.wikimedia.org/wiki/File:Thun_Schlossberg_11.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Schlossberg 20 | Schlossberg 20 | putz, Wand #ebeae6, Läden #3f6a52 | [Foto](https://commons.wikimedia.org/wiki/File:Thun_Schlossberg_20.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2026 |
| Schlossberg 3 | Schlossberg 3 | stein, Wand #a8a090 | [Foto](https://commons.wikimedia.org/wiki/File:Thun_Schlossberg_3.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2026 |
| Schlossberg 9 | Schlossberg 9 | putz, Wand #e6e2d3, Läden #3f6a52 | [Foto](https://commons.wikimedia.org/wiki/File:Thun_Schlossberg_9.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Stockhornstrasse 12 | Stockhornstrasse 12 | putz, Wand #e1dcb8, Läden #2f4a3c | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_mit_Laden_Stockhornstrasse_12_Thun.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Berntorstrasse 10 | Berntorstrasse 10 | altstadt_laeden, Wand #dcdcd8, Läden #9aa0a0 | [Foto](https://commons.wikimedia.org/wiki/File:Berntorstrasse_10_-_6_in_Solothurn_(2014).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2014 |
| Friedhofgasse 11 | Friedhofgasse 11 | altstadt_laeden, Wand #ecebe6, Läden #2f5a45, Sockel #b9b5aa | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Friedhofgasse_11_2.jpg) · SneezyCerritus · CC BY-SA 4.0 · 2025 |
| Friedhofplatz 18 | Friedhofplatz 18 | altstadt_laeden, Wand #e6e5e2, Läden #b8bcbc | [Foto](https://commons.wikimedia.org/wiki/File:Solothurn_Friedhofplatz_18.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2025 |
| Gurzelngasse 4 | Gurzelngasse 4 | altstadt, Wand #e2bcb2 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Gurzelngasse_4.jpg) · SneezyCerritus · CC BY-SA 4.0 · 2025 |
| Hauptgasse 29 | Hauptgasse 29, Hauptgasse 31 | altstadt_laeden, Wand #e7e3c3, Läden #2a4a3c | [Foto](https://commons.wikimedia.org/wiki/File:Solothurn_Hauptgasse_29.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2025 |
| Kreuzackerquai 2 | Kreuzackerquai 2 | putz, Wand #e4d8d1, Läden #b0302c | [Foto](https://commons.wikimedia.org/wiki/File:Solothurn_Kreuzackerquai_2.jpg) · Sojujo · CC BY-SA 4.0 · 2020 |
| Ritterquai 6 | Ritterquai 6 | altstadt_laeden, Wand #e4dbb4, Läden #3f5a40 | [Foto](https://commons.wikimedia.org/wiki/File:Solothurn_Ritterquai_6.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2025 |
| Schaalgasse 2 | Schaalgasse 2 | altstadt_laeden, Wand #c8bca8, Läden #c8cccc | [Foto](https://commons.wikimedia.org/wiki/File:Schaalgasse_2_in_Solothurn.jpg) · Krzysztof Golik · CC BY-SA 4.0 · 2020 |
| Schmiedengasse 1 | Schmiedengasse 1, Stalden 39 | altstadt_laeden, Wand #e2b5a6, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:Solothurn_Schmiedengasse_1.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2025 |
| Weberngasse 4 | Weberngasse 4 | altstadt_laeden, Wand #d3d6cc, Läden #3f5a40 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Weberngasse_4_,Solothurn.jpg) · SneezyCerritus · CC BY-SA 4.0 · 2025 |
| Herrenacker 11 | Herrenacker 11 | altstadt, Wand #ebeae5 | [Foto](https://commons.wikimedia.org/wiki/File:Schaffhausen_Herrenacker_11.jpg) · Ymblanter · CC BY-SA 4.0 · 2020 |
| Safrangasse 8 | Safrangasse 8 | altstadt, Wand #e2d7bf | [Foto](https://commons.wikimedia.org/wiki/File:Safrangasse_8,_Hauses_%22zur_Freudenfels%22_%26_Brunnen_am_Platz_in_Schaffhausen_(2021).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2021 |
| Vordergasse 26 | Vordergasse 26 | altstadt, Wand #ecebe7 | [Foto](https://commons.wikimedia.org/wiki/File:Schaffhausen_Vordergasse_26-28.jpg) · Ymblanter · CC BY-SA 4.0 · 2020 |
| Vordergasse 37 | Vordergasse 37 | altstadt, Wand #ebebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Schaffhausen_Vordergasse_37-39.jpg) · Ymblanter · CC BY-SA 4.0 · 2020 |
| Vordergasse 39 | Vordergasse 39 | altstadt, Wand #e9e9e5 | [Foto](https://commons.wikimedia.org/wiki/File:Schaffhausen_Vordergasse_39_2.jpg) · Ymblanter · CC BY-SA 4.0 · 2020 |
| Vordergasse 61 | Vordergasse 59, Vordergasse 61 | altstadt, Wand #ebeae6 | [Foto](https://commons.wikimedia.org/wiki/File:%22Zunfthaus_Schmiedstube%22,_Vordergasse_61_in_Schaffhausen_(2021).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2021 |
| Webergasse 2 | Webergasse 2 | altstadt, Wand #e5d19a | [Foto](https://commons.wikimedia.org/wiki/File:%22Geldmangel%22,_Webergasse_2_in_Schaffhausen_(2021).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2021 |
| Dorfstrasse 9 | Dorfstrasse 9 | riegel, Wand #efede6, Läden #1f7a8a | [Foto](https://commons.wikimedia.org/wiki/File:Dorfstrasse_9_in_Zug_(2022).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Fischmarkt 11 | Fischmarkt 11 | altstadt, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Fischmarkt_11_in_Zug_ZG_(2022).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Kolinplatz 4 | Kolinplatz 4 | gruenderzeit, Wand #e1e1dd | [Foto](https://commons.wikimedia.org/wiki/File:Zuger_Polizei,_Kolinplatz_4,_Zug.jpg) · Elena Ternovaja · CC BY-SA 3.0 · 2023 |
| Landsgemeindeplatz 4 | Landsgemeindeplatz 4 | altstadt_laeden, Wand #ece7b4, Läden #ecece8, Sockel #a8adb0 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Landsgemeindeplatz_4,_Zug.jpg) · Elena Ternovaja · CC BY-SA 3.0 · 2023 |
| Löberenstrasse 5 | Löberenstrasse 5 | putz, Wand #ecebe6, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:L%C3%B6berenstrasse_5_in_Zug_(2022).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Terrassenweg 1c | Rothusweg 11a, Rothusweg 11a.1, Terrassenweg 1a, Terrassenweg 1ab.1, Terrassenweg 1b, Terrassenweg 1c, Terrassenweg 1d, Terrassenweg 1d.1, Terrassenweg 1e, Terrassenweg 1e.1 | modern, Wand #8a8e8c | [Foto](https://commons.wikimedia.org/wiki/File:Terrassenhaus,_Terrassenweg_1c.jpg) · Elena Ternovaja · CC BY-SA 3.0 · 2023 |
| Zugerbergstrasse 2 | Zugerbergstrasse 2 | riegel, Wand #e8e6df, Läden #b0302c | [Foto](https://commons.wikimedia.org/wiki/File:Zugerbergstrasse_2_in_Zug_(2022).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Küttigerstrasse 24 | Küttigerstrasse 24 | putz, Wand #d9c78a, Läden #8a2f3a | [Foto](https://commons.wikimedia.org/wiki/File:Aarau_K%C3%BCttigerstrasse_24_Flohmarkt.jpg) · PantaRhei · CC BY-SA 4.0 · 2016 |
| Laurenzenvorstadt 107 | Laurenzenvorstadt 107 | putz, Wand #e8e8e4, Läden #9aa0a6 | [Foto](https://commons.wikimedia.org/wiki/File:Aarau_-_Laurenzenvorstadt_107_(%22S%C3%A4ulenhaus%22).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2021 |
| Metzgergasse 2 | Metzgergasse 2, Metzgergasse 2.1 | gruenderzeit, Wand #a8443e | [Foto](https://commons.wikimedia.org/wiki/File:Metzgergasse_2_in_Aarau_(2).jpg) · Krzysztof Golik · CC BY-SA 4.0 · 2020 |
| Stritengässli 23 | Stritengässli 23 | backstein, Wand #cdb07a | [Foto](https://commons.wikimedia.org/wiki/File:Striteng%C3%A4ssli_23_in_Aarau.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2021 |
| Via Nassa 17 | Via Nassa 17 | mediterran, Wand #e3c87a | [Foto](https://commons.wikimedia.org/wiki/File:Via_Nassa_17_in_Lugano.JPG) · Feel free to use my photos, but please mention me as the author and if you want  · CC BY-SA 3.0 at · 2012 |
| Via Nassa 31 | Via Nassa 31 | gruenderzeit, Wand #c8a483 | [Foto](https://commons.wikimedia.org/wiki/File:Via_Nassa_31_Lugano_1.JPG) · Feel free to use my photos, but please mention me as the author and if you want  · CC BY-SA 3.0 at · 2012 |
| Via Pessina 12 | Via Pessina 12 | mediterran, Wand #e7b83c, Läden #b9b5aa | [Foto](https://commons.wikimedia.org/wiki/File:Via_Pessina_12,_Lugano_1.JPG) · Feel free to use my photos, but please mention me as the author and if you want  · CC BY-SA 3.0 at · 2012 |
| Kurfirstenstrasse 18 | Kurfirstenstrasse 18 | wohnblock, Wand #e6e9ec | [Foto](https://commons.wikimedia.org/wiki/File:Kurfirstenstrasse_18.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Poststrasse 37 | Poststrasse 37 | altstadt_laeden, Wand #e9e8e3, Läden #8a8e8c | [Foto](https://commons.wikimedia.org/wiki/File:Chur_-_Poststrasse_37.jpg) · Tiia Monto · CC BY-SA 3.0 · 2020 |
| Rue Coulon 6 | Rue Coulon 6 | kalkstein, Wand #d9b871, Läden #9a3a3a | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Coulon_6_ff._%C3%A0_Neuch%C3%A2tel_(2016).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2016 |

## Livegang 21 (14.12.2026)

- Beide Live-Branches stehen auf 872be84:
  - 13 Genfer Fassaden aus Commons-Fotos;
  - 8 Lausanner Fassaden aus Commons-Fotos.
- Geändert sind nur Stildaten (`stil/kantone/ge.json`, `stil/kantone/vd.json`, `media/stil.json`). Kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` mit 2234 Wahrzeichen.
- Live-Test an der Avenue de France in Lausanne und am Bourg-de-Four in Genf:
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler;
  - Objektdateien mit Status 200;
  - 23 von 24 Luftbildern über den Hintergrundweg.
- Avenue de France 59 erscheint live rot.
- Nachprüfung der Genfer Altstadt mit höherer Kamera am Place du Bourg-de-Four (live): Das ockergelbe Haus Nr. 38 ist zu sehen.
  - Der erste Lauf meldete einmal einen Serverfehler 500; welche Datei betroffen war, ist abgeschnitten.
  - Die Wiederholung lief mit 0 Seitenfehlern und 0 HTTP-Fehlern.

## Genfer und Lausanner Fassaden aus Commons-Fotos mit französischer Adresse im Titel (14.12.2026)

Gleiches Verfahren wie für die Deutschschweizer Städte. Die Titelsuche erkennt jetzt auch französische Adressen, die Strasse vor oder nach der Nummer:

- Strassenarten: Rue, Avenue, Chemin, Boulevard, Place, Quai, Route, Promenade, Passage, Ruelle, Allée, Impasse, Cours und weitere.
- Beispiele: «Rue du Rhône 42», «12 rue de la Croix-d'Or».
- Kilometertafeln, Bildnummern wie «Panneau 2.20» und angehängte Ortsnamen werden verworfen.

Die amtliche Prüfung vergleicht den Strassennamen ohne Akzente und mit einer Ähnlichkeit von mindestens 85 %, zum Beispiel «Cathedrale» und «Cathédrale». Die Hausnummer muss genau passen, und der Adresspunkt darf höchstens 250 m vom Aufnahmeort liegen. Nachbargemeinden wie Carouge sind zugelassen.

- **Genf:**
  - 10 250 Commons-Dateien, 61 Titel mit Adresse, frei und ab 2010.
  - 35 Adressen amtlich bestätigt, davon 28 nach dem Filter.
  - Weggefallen:
    - Rue du Mont-Blanc 18: das Haus hat schon einen Eintrag.
    - Place de la Taconnerie 7 und Rue Ami-Lévrier 1: neben dem Auditoire de Calvin bzw. der Holy Trinity Church (12-m-Kirchenregel).
  - 25 Fotos angesehen, 13 brauchbar. Weggelassen sind:
    - Fotos ohne Fassade: eine Gedenktafel, ein Türdetail, ein Brunnen und eine verschneite Gasse.
    - Fotos ohne klares Haus: zwei Häuserzeilen, ein verdeckter Bau, ein Gerüst, ein Hof und ein Blick über einen Park.
    - Rue Jean-Calvin 15: die Zuordnung traf das Nachbarhaus Rue du Puits-Saint-Pierre 2.
- **Lausanne:**
  - 5489 Commons-Dateien, 43 Titel mit Adresse.
  - 19 Adressen amtlich bestätigt, davon 12 nach dem Filter.
  - Weggefallen: Chemin de Montétan 1 sowie Chemin du Boisy 34 und 36, weil jeweils drei GWR-Gebäude auf einem Spielhaus liegen.
  - 9 Fotos angesehen, 8 brauchbar. Weggelassen ist ein Türdetail.
- **Farben:** von Auge aus besonnten Teilen abgelesen, genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 13 neue Einträge in `stil/kantone/ge.json` und 8 in `stil/kantone/vd.json`. Landesweit sind es jetzt 2234 Wahrzeichen auf Spielgebäuden.
  - Gegenüber dem vorherigen Stand: 21 neu, 0 geändert, 0 entfallen.
  - Keine Überdeckung mit bestehenden Einträgen.
  - Unverändert 720 automatisch erkannte Kirchen.
- **Sichtprüfung** (lokal, vorher und nachher, Bourg-de-Four und Avenue de France): 0 Seitenfehler.
  - Avenue de France 59 in Lausanne erscheint jetzt rot.
  - In der engen Genfer Gasse stiess die Kamera an die Hauswände, diese Bilder sagen nichts aus.

| Adresse | GWR-Adressen des Spielhauses | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Boulevard Emile-Jaques-Dalcroze 11 | Boulevard Emile-Jaques-Dalcroze 11 | gruenderzeit, Wand #d2c5a9 | [Foto](https://commons.wikimedia.org/wiki/File:Boulevard_Emile-Jacques_Dalcroze_11_%C3%A0_Gen%C3%A8ve_(2026).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2026 |
| Chemin de la Pépinière 2 | Chemin de la Pépinière 2 | putz_glatt, Wand #cdc5b3 | [Foto](https://commons.wikimedia.org/wiki/File:Chemin_de_la_P%C3%A9pini%C3%A8re_2-01.jpg) · MHM55 · CC BY-SA 4.0 · 2022 |
| Cours des Bastions 2 | Cours des Bastions 2, Rue Imbert-Galloix 11 | gruenderzeit, Wand #d6c9ad | [Foto](https://commons.wikimedia.org/wiki/File:Cours_des_Bastions_2_%C3%A0_Gen%C3%A8ve_(2026).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2026 |
| Place du Bourg-de-Four 35 | Place du Bourg-de-Four 35 | altstadt_laeden, Wand #c8b9ae, Läden #9a4a35 | [Foto](https://commons.wikimedia.org/wiki/File:Place_du_Bourg-de-Four_35_%C3%A0_Gen%C3%A8ve_(2026).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2026 |
| Place du Bourg-de-Four 38 | Place du Bourg-de-Four 38, Place du Bourg-de-Four 38.1, Rue Julienne-Piachaud 1 | altstadt_laeden, Wand #d9a957, Läden #c8ccc8 | [Foto](https://commons.wikimedia.org/wiki/File:Place_du_Bourg-de-Four_38_%C3%A0_Gen%C3%A8ve_(2026).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2026 |
| Rue Chausse-Coq 11 | Place du Bourg-de-Four 23, Rue Chausse-Coq 11 | altstadt_laeden, Wand #918b81, Läden #2f6a5a | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Chausse-Coq_11_%26_13_%C3%A0_Gen%C3%A8ve_(2026).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2026 |
| Rue Chausse-Coq 9 | Place du Bourg-de-Four 25, Rue Chausse-Coq 9 | altstadt, Wand #b49a8b | [Foto](https://commons.wikimedia.org/wiki/File:Rue_Chausse-Coq_9_%C3%A0_Gen%C3%A8ve_(2026).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2026 |
| Rue Eugène-Marziano 25 | Rue Boissonnas 17, Rue Eugène-Marziano 25 | buero, Wand #a9b0b3 | [Foto](https://commons.wikimedia.org/wiki/File:Bat43-L_Rue_Eug%C3%A8ne-Marziano_25,_Acacias,_Gen%C3%A8ve-01.jpg) · MHM55 · CC BY-SA 4.0 · 2021 |
| Rue Sismondi 1 | Rue Sismondi 1, Rue des Pâquis 5 | gruenderzeit, Wand #e0ddd5 | [Foto](https://commons.wikimedia.org/wiki/File:Gen%C3%A8ve_-_Rue_Sismondi_1%E2%80%9315_-_Rue_des_P%C3%A2quis_5.jpg) · Hadi · CC BY-SA 4.0 · 2025 |
| Rue Saint-Victor 22 | Place du Temple 8, Rue Saint-Victor 22 | romand, Wand #e8e2d2, Läden #c8c8c0 | [Foto](https://commons.wikimedia.org/wiki/File:Carouge_Rue_St-Victor_22.jpg) · Hadi · CC0 · 2024 |
| Rue des Deux-Ponts 17 | Rue des Deux-Ponts 15, Rue des Deux-Ponts 17 | gruenderzeit, Wand #e3d09e | [Foto](https://commons.wikimedia.org/wiki/File:P1000821_1205_Geneve_17_rue_de_Deux-Ponts_gps_DxOPsp.jpg) · Wandersmaa · CC BY 3.0 · 2015 |
| Rue de Saint-Jean 17 | Rue de Saint-Jean 17 | gruenderzeit, Wand #9f9585 | [Foto](https://commons.wikimedia.org/wiki/File:Rue_de_Saint-Jean_17_et_suivantes.JPG) · Schnäggli · CC BY-SA 3.0 · 2014 |
| Rue de la Coulouvrenière 27 | Rue de la Coulouvrenière 27, Rue de la Coulouvrenière 27.1, Rue de la Coulouvrenière 29 | putz_glatt, Wand #ebeae4 | [Foto](https://commons.wikimedia.org/wiki/File:P1000815_1205_Geneve_27_rue_la_Coulouvreniere_gps_DxOPsp.jpg) · Wandersmaa · CC BY 3.0 · 2015 |
| Avenue Collonges 19 | Avenue Collonges 19 | putz, Wand #ecece8, Läden #6b4a3a | [Foto](https://commons.wikimedia.org/wiki/File:Lausanne,_Avenue_Collonges_19_(vue_sud).jpg) · Collectivedrawing · CC BY 4.0 · 2026 |
| Avenue Collonges 23 | Avenue Collonges 23, Avenue Collonges 25 | putz, Wand #e3c84e, Läden #e8e8e2 | [Foto](https://commons.wikimedia.org/wiki/File:Lausanne,_Avenue_Collonges_23_%26_25_(vue_est).jpg) · Collectivedrawing · CC BY 4.0 · 2026 |
| Avenue Saint-Paul 8 | Avenue Saint-Paul 8 | putz, Wand #a99a68, Läden #e8e6de | [Foto](https://commons.wikimedia.org/wiki/File:Lausanne,_Avenue_Saint-Paul_8_(vue_sud).jpg) · Collectivedrawing · CC BY 4.0 · 2026 |
| Avenue de France 59 | Avenue de France 59, Avenue de France 61 | putz, Wand #cf6e64, Läden #e8e8e2 | [Foto](https://commons.wikimedia.org/wiki/File:Lausanne,_Avenue_de_France_59_(fa%C3%A7ade_est).jpg) · Collectivedrawing · CC BY 4.0 · 2026 |
| Avenue de Morges 70 | Avenue de Morges 70 | putz_glatt, Wand #dec58e | [Foto](https://commons.wikimedia.org/wiki/File:Lausanne,_Avenue_de_Morges_70,_72_%26_72bis_(fa%C3%A7ade_sud-est).jpg) · Collectivedrawing · CC BY 4.0 · 2026 |
| Avenue de la Gare 12 | Avenue de la Gare 12 | gruenderzeit, Wand #c9b48c | [Foto](https://commons.wikimedia.org/wiki/File:Avenue_de_la_Gare_12_%C3%A0_Lausanne.jpg) · Christophe95 · CC BY-SA 4.0 · 2020 |
| Chemin des Mouettes 8 | Chemin des Mouettes 10, Chemin des Mouettes 8 | putz, Wand #e7c38f, Läden #c0302c | [Foto](https://commons.wikimedia.org/wiki/File:Lausanne,_Chemin_des_Mouettes_8_%26_10_(fa%C3%A7ade_sud).jpg) · Collectivedrawing · CC BY 4.0 · 2026 |
| Chemin du Cerisier 1 | Chemin du Cerisier 1 | putz_glatt, Wand #e3e1dc | [Foto](https://commons.wikimedia.org/wiki/File:Lausanne,_Chemin_du_Cerisier_1_(vue_est).jpg) · Collectivedrawing · CC BY 4.0 · 2026 |

## Livegang 20 (14.12.2026)

- Beide Live-Branches stehen auf 855eef7:
  - 60 Winterthurer Fassaden aus Commons-Fotos;
  - 2 St. Galler Fassaden aus Commons-Fotos.
- Geändert sind nur Stildaten (`stil/kantone/zh.json`, `stil/kantone/sg.json`, `media/stil.json`). Kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` mit 2213 Wahrzeichen.
- Live-Test an der Technikumstrasse und der Einfangstrasse in Winterthur:
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler;
  - Objektdateien mit Status 200;
  - 16 von 17 Luftbildern über den Hintergrundweg.
- Das Eckhaus Einfangstrasse 14 erscheint live orangerot.

## St. Galler Fassaden aus Commons-Fotos mit Adresse im Titel (14.12.2026)

Gleiches Verfahren wie für Winterthur.

- **Suche:**
  - 2009 Commons-Dateien mit Koordinaten im Stadtgebiet.
  - Nur 18 Titel mit Strasse und Hausnummer.
  - 9 Adressen amtlich bestätigt, davon 7 nach dem Filter.
- **Zuordnung:**
  - Klosterhof 3: kein Haus im Umkreis von 10 m.
  - Bankgasse 9: liegt neben der Stiftskirche (12-m-Kirchenregel).
- **Fotos angesehen:** 5, davon 2 brauchbar. Weggelassen sind:
  - Buchstrasse 35: Holzturm und Riegelhaus im Nebel.
  - Kräzernstrasse 27: nur ein Dachdetail.
  - Schmiedgasse 22: eine Häuserzeile, das Haus ist nicht klar.
- **Ergebnis:**
  - 2 neue Einträge in `stil/kantone/sg.json`: der Südostbahn-Bau am Bahnhofplatz 1a und das Haus «Zu den vier Winden» an der Gallusstrasse 24.
  - Landesweit sind es jetzt 2213 Wahrzeichen auf Spielgebäuden.
  - Gegenüber dem vorherigen Stand: 2 neu, 0 geändert, 0 entfallen.

| Adresse | GWR-Adressen des Spielhauses | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Bahnhofplatz 1a | Bahnhofplatz 1a | sandstein, Wand #c6b99d | [Foto](https://commons.wikimedia.org/wiki/File:Bahnhofplatz_1a_(S%C3%BCdostbahn)_in_St._Gallen_(2026).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2026 |
| Gallusstrasse 24 | Gallusstrasse 24 | riegel, Wand #e9e7e2 | [Foto](https://commons.wikimedia.org/wiki/File:Oriel_window_of_Haus_Zu_den_vier_Winden,_Gallusstrasse_24,_St._Gallen,_Switzerland_julesvernex2.jpg) · Jules Verne Times Two · CC BY-SA 4.0 · 2024 |

## Winterthurer Fassaden aus Commons-Fotos mit Adresse im Titel (14.12.2026)

Gleiches Verfahren wie für Bern und Luzern, angewendet auf die Stadt Winterthur. Die Zuordnung zählt jetzt auch die gepflegten Ortsdateien (`stil/orte/`) als «schon belegt».

- **Suche:**
  - 2498 Commons-Dateien mit Koordinaten im Stadtgebiet.
  - 379 Titel mit Strasse und Hausnummer, alle mit freier Lizenz und Aufnahme ab 2010. Die meisten stammen aus wenigen Fotoserien, vor allem von Roland zh, JoachimKohler-HB und Fundriver.
  - 111 von 133 Adressen amtlich bestätigt (GWR).
  - Nach dem Filter gegen Bildnummern und mit höchstens 60 m Abstand zum Aufnahmeort blieben 83.
- **Zuordnung:**
  - 79 eindeutige Spielhäuser mit höchstens zwei GWR-Gebäuden.
  - Weggefallen:
    - Marktgasse 20, Museumstrasse 52 und Stadthausstrasse 6: diese Häuser haben schon einen Eintrag.
    - Mettlenstrasse 3: drei GWR-Gebäude auf einem Spielhaus.
- **Fotos angesehen:** 79, davon 60 brauchbar. Weggelassen sind:
  - Fotos ohne Fassade: Holderplatz 4 (Platz von oben), Pflanzschulstrasse 36 (Park), Reitweg 7 (Kühlschränke), Rychenbergstrasse 164 (Strasse), Römerstrasse 17 (Eingangsdetail), Technoramastrasse 1 (Innenraum), Wieshofstrasse 132 (Hof aus der Ferne).
  - Häuserzeilen oder Gassenansichten, auf denen das Haus nicht klar ist: Holderplatz 2, Marktgasse 15, Museumstrasse 5, Paulstrasse 10, Schulgasse 3, Technikumstrasse 18.
  - Bauernhäuser mit Wohnteil und Holzscheune unter einem Dach, also ohne eine klare Wandfarbe: Hinterdorfstrasse 14, Oberdorfstrasse 42, Reismühleweg 36 und 75, Stockenerstrasse 45 und 48.
- **Farben:** von Auge aus besonnten Teilen abgelesen, genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 60 neue Einträge in `stil/kantone/zh.json`. Der Kanton Zürich hat jetzt 203 Wahrzeichen, landesweit sind es 2211 auf Spielgebäuden.
  - Gegenüber dem vorherigen Stand: 60 neu, 0 geändert, 0 entfallen.
  - Keine Überdeckung mit bestehenden Einträgen.
  - Unverändert 720 automatisch erkannte Kirchen.
- **Sichtprüfung** (lokal, vorher und nachher, Technikumstrasse und Einfangstrasse): 0 Seitenfehler. Technikumstrasse 10 erscheint hellblau, Einfangstrasse 14 orangerot.

| Adresse | GWR-Adressen des Spielhauses | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Ausserdorfstrasse 2 | Ausserdorfstrasse 2, Ausserdorfstrasse 2a | putz, Wand #e8e5dc, Läden #8a4a30 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Ausserdorfstrasse_2_und_2a.jpg) · Fundriver · CC BY-SA 3.0 ch · 2020 |
| Bachtelstrasse 56 | Bachtelstrasse 56 | putz_glatt, Wand #e9e8e3 | [Foto](https://commons.wikimedia.org/wiki/File:Bachtelstrasse_56_R%C3%BCckseite.jpg) · Fundriver · CC BY-SA 3.0 ch · 2020 |
| Bachtelstrasse 90 | Bachtelstrasse 90 | riegel, Wand #ede9df | [Foto](https://commons.wikimedia.org/wiki/File:Bauernhaus_Bachtelstrasse_90-96.jpg) · Fundriver · CC BY-SA 3.0 ch · 2020 |
| Badgasse 8 | Badgasse 8 | putz, Wand #eeeeea, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:Badgasse_8_in_Winterthur.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2017 |
| Bahnhofplatz 5 | Bahnhofplatz 5 | sandstein, Wand #bab4a4 | [Foto](https://commons.wikimedia.org/wiki/File:Hauptbahnhof_Winterthur,_Bahnhofplatz_5%E2%80%939_in_Winterthur_2011-09-08_14-43-04.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Bollstrasse 44 | Bollstrasse 44, Bollstrasse 44.1 | riegel, Wand #efede6 | [Foto](https://commons.wikimedia.org/wiki/File:Bollstrasse_44_46.JPG) · User:Fundriver · CC BY-SA 3.0 ch · 2017 |
| Büelrainstrasse 14 | Büelrainstrasse 14 | putz, Wand #e6e1cc, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:B%C3%BCelrainstrasse_14_in_Winterthur_(2018).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2018 |
| Büelrainstrasse 15 | Büelrainstrasse 15 | putz, Wand #ecebe5, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:B%C3%BCelrainstrasse_15_in_Winterthur.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2018 |
| Einfangstrasse 14 | Einfangstrasse 14 | putz, Wand #cf5a3c, Läden #3f6a52, Sockel #b9bcb3 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Einfangstrasse_14.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Feldstrasse 29 | Feldstrasse 29 | gruenderzeit, Wand #e2dbc0 | [Foto](https://commons.wikimedia.org/wiki/File:Mehrfamilienhaus_Feldstrasse_29.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Felsenhofstrasse 14 | Felsenhofstrasse 14, Felsenhofstrasse 16 | putz, Wand #ebe9e2, Läden #2f6a4a | [Foto](https://commons.wikimedia.org/wiki/File:H%C3%A4user_Felsenhofstrasse_14_und_16.jpg) · Fundriver · CC BY-SA 3.0 ch · 2020 |
| Geiselweidstrasse 37 | Geiselweidstrasse 37 | modern, Wand #ecebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Geiselweidstrasse_37,_Werkstrasse_1-3_von_Westen.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Grüzenstrasse 40 | Grüzenstrasse 40 | putz, Wand #e2e5e1, Läden #2f5a5a | [Foto](https://commons.wikimedia.org/wiki/File:Gr%C3%BCzenstrasse_40_-_28_(Hofseite)_in_Winterthur.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2021 |
| Grüzenstrasse 44 | Grüzenstrasse 44, Grüzenstrasse 46, Töpferstrasse 15, Töpferstrasse 17 | backstein, Wand #c8a67a | [Foto](https://commons.wikimedia.org/wiki/File:Fotomuseum,_Gr%C3%BCzenstrasse_44_in_Winterthur_2011-09-08_15-07-12.JPG) · Roland zh · CC BY-SA 3.0 · 2011 |
| Grüzenstrasse 45 | Grüzenstrasse 45 | backstein, Wand #cfb58a | [Foto](https://commons.wikimedia.org/wiki/File:Fotostiftung_Schweiz,_Gr%C3%BCzenstrasse_45_2011-09-08_15-07-24.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Hammerweg 15 | Hammerweg 15 | putz, Wand #ece6cf, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:Hammerweg_15_%26_17_in_Winterthur,_Ansicht_Trottenwiesenstrasse_(2020).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2020 |
| Hegifeldstrasse 2 | Hegifeldstrasse 2 | putz, Wand #ebe8e0, Läden #2f6a45 | [Foto](https://commons.wikimedia.org/wiki/File:Mittlere_M%C3%BChle_Hegi_-_Geb%C3%A4ude_Hegifeldstrasse_2.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Heinrichstrasse 1 | Heinrichstrasse 1 | backstein, Wand #b2593f | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Heinrichstrasse_1_R%C3%BCckseite.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Hohlandstrasse 11 | Hohlandstrasse 11 | putz, Wand #efede6, Läden #3a5a80 | [Foto](https://commons.wikimedia.org/wiki/File:Hohlandhaus,_Hohlandstrasse_11_in_Winterthur_2011-09-10_14-13-04.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Lindstrasse 10 | Lindstrasse 10 | sandstein, Wand #c3bba6 | [Foto](https://commons.wikimedia.org/wiki/File:Altes_Bezirksgeb%C3%A4ude,_Lindstrasse_10_in_Winterthur_2011-09-08_15-45-46_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Lindstrasse 8 | Lindstrasse 8 | gruenderzeit, Wand #cdb89c | [Foto](https://commons.wikimedia.org/wiki/File:Lindstrasse_8_in_Winterthur_(Villa_B%C3%BChler-Egg).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2015 |
| Marktgasse 22 | Marktgasse 22 | sandstein, Wand #b3ab98 | [Foto](https://commons.wikimedia.org/wiki/File:Winterthur_Marktgasse_22,_Haus_zur_Geduld.jpg) · JoachimKohler-HB · CC BY-SA 3.0 · 2014 |
| Marktgasse 49 | Marktgasse 49 | altstadt, Wand #dad9d2 | [Foto](https://commons.wikimedia.org/wiki/File:Marktgasse_49_(%22Hotel_Restaurant_Krone%22)_in_Winterthur_(2014).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2014 |
| Merkurstrasse 12 |  | putz_glatt, Wand #d9945e | [Foto](https://commons.wikimedia.org/wiki/File:Merkurstrasse_12,_8400_Winterthur,_Schweiz.jpg) · Mariusowitsch · CC0 · 2024 |
| Merkurstrasse 23 | Merkurstrasse 23 | gruenderzeit, Wand #e3cfa2 | [Foto](https://commons.wikimedia.org/wiki/File:Merkurstrasse_23_in_Winterthur_(Kaufm%C3%A4nnischer_Verein).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2014 |
| Mettlenstrasse 12 | Mettlenstrasse 12 | putz_glatt, Wand #ebeae4 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Mettlenstrasse_12.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Museumstrasse 7 | Museumstrasse 7 | putz, Wand #dcc796, Läden #2f5a6a | [Foto](https://commons.wikimedia.org/wiki/File:Museumstrasse_7_%26_9_in_Winterthur_im_Herbst_2016.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2016 |
| Museumstrasse 70 | Museumstrasse 70 | gruenderzeit, Wand #c98a7c | [Foto](https://commons.wikimedia.org/wiki/File:Museumstrasse_70_in_Winterthur_ZH_(2015).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2015 |
| Museumstrasse 9 | Museumstrasse 9 | putz, Wand #d6c08f, Läden #2f5a6a | [Foto](https://commons.wikimedia.org/wiki/File:Museumstrasse_9_in_Winterthur_im_Herbst_2016.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2016 |
| Neumarkt 1 | Neumarkt 1 | backstein, Wand #c98e66 | [Foto](https://commons.wikimedia.org/wiki/File:Neumarkt_1_in_Winterthur_(Sp%C3%A4ti).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2017 |
| Neumarkt 8 | Neumarkt 8, Spitalgasse 8 | putz, Wand #e0c584, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:Neumarkt_8.jpg) · Tiia Monto · CC BY-SA 3.0 · 2021 |
| Obergasse 11 | Obergasse 11 | altstadt_laeden, Wand #ecebe6, Läden #9a9c98 | [Foto](https://commons.wikimedia.org/wiki/File:Obergasse_11_in_Winterthur_(2014).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2014 |
| Obermühlestrasse 2 | Obermühlestrasse 2 | putz, Wand #e9e6da, Läden #2f5a45 | [Foto](https://commons.wikimedia.org/wiki/File:Oberm%C3%BChlestrasse_2_in_Winterthur_(2018).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2018 |
| Obermühlestrasse 5 | Obermühlestrasse 5 | buero, Wand #9a9c9c | [Foto](https://commons.wikimedia.org/wiki/File:Oberm%C3%BChlestrasse_5_Winterthur.jpg) · Captaininler · CC BY-SA 4.0 · 2025 |
| Palmstrasse 1 | Palmstrasse 1 | wohnblock, Wand #c8b3a2 | [Foto](https://commons.wikimedia.org/wiki/File:Wohnhaus_Palmstrasse_1.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Paulstrasse 8 | Paulstrasse 8 | gruenderzeit, Wand #e3e0d5 | [Foto](https://commons.wikimedia.org/wiki/File:Paulstrasse_8_in_Winterthur_(2014).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2014 |
| Pfarrgasse 2 | Pfarrgasse 2 | altstadt_laeden, Wand #e5dab5, Läden #2f6a6a | [Foto](https://commons.wikimedia.org/wiki/File:Pfarrgasse_2_in_Winterthur_(2021).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2021 |
| Reismühleweg 40 | Reismühleweg 40 | putz, Wand #e7e2c6, Läden #2a3a30 | [Foto](https://commons.wikimedia.org/wiki/File:Reism%C3%BChleweg_40.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Ruhtalstrasse 30 | Ruhtalstrasse 30 | backstein, Wand #b9603f | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Ruhtalstrasse_30.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Rychenbergstrasse 163 | Rychenbergstrasse 163 | holz_dunkel, Wand #5b412c | [Foto](https://commons.wikimedia.org/wiki/File:Rychenbergstrasse_163_in_Winterthur_(2018).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2018 |
| Rychenbergstrasse 235 | Rychenbergstrasse 235 | putz, Wand #ece6cf, Läden #b0302c | [Foto](https://commons.wikimedia.org/wiki/File:Rychenbergstrasse_235_in_Winterthur_(2020).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2020 |
| Rychenbergstrasse 238 | Rychenbergstrasse 238 | putz, Wand #dcdad5, Läden #1f8a8a | [Foto](https://commons.wikimedia.org/wiki/File:Rychenbergstrasse_238_in_Winterthur_(2020).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2020 |
| Stadthausstrasse 10b | Stadthausstrasse 10b | riegel, Wand #efece6 | [Foto](https://commons.wikimedia.org/wiki/File:Taverne_zum_Kreuz,_Stadthausstrasse_10b_in_Winterthur_(2016).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2016 |
| Stadthausstrasse 14 | Stadthausstrasse 14 | buero, Wand #9fa7a8 | [Foto](https://commons.wikimedia.org/wiki/File:Gesch%C3%A4ftshaus_Stadthausstrasse_14.jpg) · fundriver · CC BY-SA 4.0 · 2023 |
| Stadthausstrasse 39 | Stadthausstrasse 37, Stadthausstrasse 39 | gruenderzeit, Wand #e2e0d9 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zum_Warteck,_Stadthausstrasse_39_in_Winterthur_2011-09-08_16-11-10_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Stadthausstrasse 57 | Stadthausstrasse 57 | bemalt, Wand #cbc8c0 | [Foto](https://commons.wikimedia.org/wiki/File:Stadthausstrasse_57,_Rathaus_Winterthur_(2014).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2014 |
| Stadthausstrasse 59 | Stadthausstrasse 59 | altstadt, Wand #e3e5e3, Sockel #9aa3a6 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zur_Geduld,_Winterthur,_Stadthausstrasse_59.jpg) · JoachimKohler-HB · CC BY-SA 3.0 · 2015 |
| Stadthausstrasse 65 | Stadthausstrasse 63, Stadthausstrasse 65 | altstadt, Wand #e6dcc2 | [Foto](https://commons.wikimedia.org/wiki/File:Stadthausstrasse_65_-_71_in_Winterthur_(2014).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2014 |
| Steinberggasse 25 | Steinberggasse 25 | altstadt, Wand #e0d4aa | [Foto](https://commons.wikimedia.org/wiki/File:Steinberggasse_25_(Walliser_Kanne)_in_Winterthur_(2014).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2014 |
| Steinberggasse 41 | Steinberggasse 41 | altstadt, Wand #e6c7a8 | [Foto](https://commons.wikimedia.org/wiki/File:Steinberggasse_41,_Zum_Sonnenberg,_in_Winterthur_(2017).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2017 |
| Steinberggasse 54 | Steinberggasse 54 | putz_glatt, Wand #c9d1cb | [Foto](https://commons.wikimedia.org/wiki/File:Steinberggasse_54.jpg) · Tiia Monto · CC BY-SA 3.0 · 2021 |
| Strittackerstrasse 23 | Strittackerstrasse 23 | backstein, Wand #b5573a, Sockel #a8a9a6 | [Foto](https://commons.wikimedia.org/wiki/File:Strittackerstrasse_23.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Technikumstrasse 10 | Holderplatz 1, Technikumstrasse 10 | gruenderzeit, Wand #a8cdd6 | [Foto](https://commons.wikimedia.org/wiki/File:Technikumstrasse_10_%22Renegade_Bar%22_in_Winterthur_(2016).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2016 |
| Tösstalstrasse 14 | Tösstalstrasse 14 | altstadt_laeden, Wand #e9e9e6, Läden #9fb1b3 | [Foto](https://commons.wikimedia.org/wiki/File:T%C3%B6sstalstrasse_14_%26_12_iun_Winterthur.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2016 |
| Wartstrasse 15 | Wartstrasse 15 | gruenderzeit, Wand #e2e0e6 | [Foto](https://commons.wikimedia.org/wiki/File:Neuwiesenhof_-_Eingang_Wartstrasse_15.jpg) · fundriver · CC BY-SA 4.0 · 2023 |
| Wieshofstrasse 105 | Wieshofstrasse 105 | putz, Wand #ebeae5, Läden #9a9a8e | [Foto](https://commons.wikimedia.org/wiki/File:Wespi-M%C3%BChle,_Wieshofstrasse_105_in_Winterthur_2011-09-13_13-44-26_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Wingertlistrasse 19 | Wingertlistrasse 19 | wohnblock, Wand #d8cbb8 | [Foto](https://commons.wikimedia.org/wiki/File:Hochhaus_Wingertlistrasse_19.jpg) · fundriver · CC BY-SA 3.0 ch · 2022 |
| Zürcherstrasse 12 | Zürcherstrasse 12, Zürcherstrasse 12.1 | buero, Wand #cfc9bb | [Foto](https://commons.wikimedia.org/wiki/File:Historisches_Firmenarchiv_Sulzer,_Z%C3%BCrcherstrasse_12_in_Winterthur_2014-02-24_13-41-51.JPG) · Roland zh · CC BY-SA 3.0 · 2014 |
| Zürcherstrasse 41 | Zürcherstrasse 41 | backstein, Wand #d4c29a | [Foto](https://commons.wikimedia.org/wiki/File:Winterthur_-_Lokomotivfabrik_mit_Arbeitersiedlung,_Z%C3%BCrcherstrasse_41_2011-09-09_13-15-08.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Zürcherstrasse 46 | Zürcherstrasse 46 | buero, Wand #a9aaa8 | [Foto](https://commons.wikimedia.org/wiki/File:Z%C3%BCrcherstrasse_46.jpg) · Tiia Monto · CC BY-SA 3.0 · 2021 |

## Livegang 19 (14.12.2026)

- Beide Live-Branches stehen auf 3323ff3:
  - 99 Berner Fassaden aus Commons-Fotos;
  - 6 Luzerner Fassaden aus Commons-Fotos.
- Geändert sind nur Stildaten (`stil/kantone/be.json`, `stil/kantone/lu.json`, `media/stil.json`). Kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` mit 2151 Wahrzeichen.
- Live-Test an der Monbijoustrasse und der Marienstrasse in Bern sowie an der Stadthofstrasse in Luzern:
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler;
  - Objektdateien mit Status 200;
  - 25 von 26 Luftbildern über den Hintergrundweg.
- Das Eckhaus Monbijoustrasse 20 erscheint live als Stadthaus in hellem Rötlich.

## Luzerner Fassaden aus Commons-Fotos mit Adresse im Titel (14.12.2026)

Gleiches Verfahren wie für Bern, angewendet auf die Stadt Luzern.

- **Suche:**
  - 6341 Commons-Dateien mit Koordinaten im Stadtgebiet.
  - 57 Titel mit Strasse und Hausnummer, davon 52 mit freier Lizenz und Aufnahme ab 2010.
  - 23 Adressen amtlich bestätigt (GWR).
  - Nach dem Filter gegen Bildnummern und mit höchstens 60 m Abstand zum Aufnahmeort blieben 17.
- **Zuordnung:**
  - 17 Spielhäuser.
  - Franziskanerplatz 14 ist nicht eingetragen: das Haus liegt neben der Franziskanerkirche (12-m-Kirchenregel).
- **Fotos angesehen:** 16. Weggelassen sind:
  - Gassenansichten, auf denen das Haus nicht klar ist: Bahnhofstrasse 22 und 30, Brandgässli 5, Kapellgasse 28.
  - Hirschenplatz 1: zwei bemalte Häuser im Bild.
  - Zentralstrasse 28: nur ein Ausschnitt des Giebels.
- **Nach dem Eintragen zurückgenommen:**
  - Hirschenplatz 12 sowie Weinmarkt 3, 4 und 5 überdeckten gepflegte Einträge aus `stil/orte/luzern.json`: das Göldinhaus, das Hotel Metzgern und das Pfyffer-Bell-Haus.
  - Weinmarkt 3 und 4 lagen sogar auf demselben Spielhaus.
  - Die gepflegten Einträge bleiben unverändert.
  - Das Zuordnungswerkzeug zählt gepflegte Ortsdateien jetzt ebenfalls als «schon belegt».
  - Eine Gegenprüfung aller Einträge aus dieser und der Berner Runde fand sonst keine Überdeckung mit bestehenden Einträgen.
- **Farben:** von Auge aus besonnten Teilen abgelesen, genähert, Sicherheit «tief». Die Fotos werden nur verlinkt.
- **Ergebnis:**
  - 6 neue Einträge in `stil/kantone/lu.json`. Der Kanton Luzern hat dort jetzt 34 Wahrzeichen, landesweit sind es 2151 auf Spielgebäuden.
  - Gegenüber dem vorherigen Stand: 6 neu, 0 geändert, 0 entfallen.
  - Unverändert 720 automatisch erkannte Kirchen.

| Adresse | GWR-Adressen des Spielhauses | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Hirschenplatz 7 | Hirschenplatz 7 | bemalt, Wand #ddd6c6 | [Foto](https://commons.wikimedia.org/wiki/File:Lucerne_Hirschenplatz_7.jpg) · Ymblanter · CC BY-SA 4.0 · 2020 |
| Kasernenplatz 2 | Kasernenplatz 2 | riegel_dunkel, Wand #ece9e1 | [Foto](https://commons.wikimedia.org/wiki/File:Lucerne_Kasernenplatz_2.jpg) · Ymblanter · CC BY-SA 4.0 · 2020 |
| Stadthofstrasse 14 | Stadthofstrasse 14 | riegel, Wand #efece6, Läden #3f6a52 | [Foto](https://commons.wikimedia.org/wiki/File:Lucerne_Stadthofstrasse_14.jpg) · Ymblanter · CC BY-SA 4.0 · 2020 |
| Stiftstrasse 5 | Stiftstrasse 5 | riegel, Wand #efebe4, Läden #3f6a52 | [Foto](https://commons.wikimedia.org/wiki/File:Lucerne_Stiftstrasse_5.jpg) · Ymblanter · CC BY-SA 4.0 · 2020 |
| Stiftstrasse 8 | Stiftstrasse 8 | riegel, Wand #efebe4, Läden #3f6a52 | [Foto](https://commons.wikimedia.org/wiki/File:Lucerne_Stiftstrasse_8.jpg) · Ymblanter · CC BY-SA 4.0 · 2020 |
| Weinmarkt 8 | Weinmarkt 8 | altstadt_laeden, Wand #e9e8e2, Läden #6d7d6a, Sockel #8f9a88 | [Foto](https://commons.wikimedia.org/wiki/File:Weinmarkt_8_in_Luzern.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2019 |

## Berner Fassaden aus Commons-Fotos mit Adresse im Titel (14.12.2026)

Gleiches Verfahren wie für Zürich und Basel, angewendet auf Bern. Das Suchgebiet reicht bis Muri bei Bern.

- **Suche:**
  - 4797 Commons-Dateien mit Koordinaten im Gebiet.
  - 263 Titel mit Strasse und Hausnummer, davon 230 mit freier Lizenz und Aufnahme ab 2010.
  - 174 Adressen amtlich bestätigt (GWR).
  - Nach dem Filter gegen Bildnummern und mit höchstens 60 m Abstand zum Aufnahmeort blieben 125.
- **Zuordnung:**
  - 121 eindeutige Spielhäuser mit höchstens zwei GWR-Gebäuden.
  - Weggefallen:
    - Eigerstrasse 65 und Kasernenstrasse 33: kein Haus im Umkreis von 10 m.
    - Marktgasse 14: kein eindeutiger Adresspunkt.
    - Spitalgasse 44: das Haus hat schon einen Eintrag.
  - Hallwylstrasse 46 und 48 liegen auf demselben Spielhaus. Nur 48 ist verwendet.
  - Wegen der 12-m-Kirchenregel nicht eingetragen: Helvetiastrasse 23, Nägeligasse 1, Postgasse 64 und Zeughausgasse 9. Sie liegen neben automatisch erkannten Kirchen.
- **Fotos angesehen:** 117, davon 99 brauchbar. Weggelassen sind:
  - Fotos ohne Fassade: Tramhaltestelle Breitenrainplatz 32, Relief Kramgasse 36, Givebox Schwarztorstrasse 96, Verteilkasten Speichergasse 11, Radar auf dem Dach Ostermundigenstrasse 93, Baustelle Höheweg 6.
  - Verdeckte Häuser (Bäume, Zaun): Donnerbühlweg 33, Lombachweg 33, Monbijoustrasse 33.
  - Häuserzeilen, auf denen das Haus nicht klar ist: Eigerstrasse 44, Monbijoustrasse 22 und 24, Weststrasse 27.
  - Häuser ohne eine klare Wandfarbe: Muristrasse 39 (halb Holz, halb Putz) und Thunstrasse 73 (Glas).
  - Zweifelhafte Zuordnung:
    - Aarstrasse 96: das Spielhaus enthält auch den GWR-Punkt von Aarstrasse 98, die ein eigenes Haus hat.
    - Rathausplatz 1: das Spielhaus reicht bis an die Gerechtigkeitsgasse und die Postgasse.
- **Farben:** von Auge aus besonnten Teilen abgelesen, genähert, Sicherheit «tief». Die Fotos werden nur verlinkt, nicht kopiert. Die Dachfarbe bleibt beim Luftbild.
- **Ergebnis:**
  - 99 neue Einträge in `stil/kantone/be.json`. Der Kanton Bern hat jetzt 129 Wahrzeichen, landesweit sind es 2145 auf Spielgebäuden.
  - Gegenüber dem bisherigen `media/stil.json`: 99 neu, 0 geändert, 0 entfallen.
  - Unverändert 720 automatisch erkannte Kirchen.

| Adresse | GWR-Adressen des Spielhauses | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Aarstrasse 98 | Aarstrasse 98 | backstein, Wand #c27650 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Aarstrasse_98.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2020 |
| Alpenstrasse 26 | Alpenstrasse 26 | putz, Wand #ece3cc, Läden #4f6b5a | [Foto](https://commons.wikimedia.org/wiki/File:Alpenstrasse_26_in_Bern_(Auslandschweizer-Organisation).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Balmweg 11 | Balmweg 11 | gruenderzeit, Wand #e6dab6 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Balmweg_11.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2020 |
| Balmweg 21 | Balmweg 21 | gruenderzeit, Wand #dccb8e | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Balmweg_21-25.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2020 |
| Balmweg 22 | Balmweg 22 | putz, Wand #bf624d, Läden #e8e6e0 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Balmweg_22.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2020 |
| Blumensteinstrasse 17 | Blumensteinstrasse 17 | putz, Wand #a8a399, Läden #8a3a33 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Blumensteinstrasse_17_fr%C3%BCher_Waldheimstrasse_66_IMG_2770_geo_DxOPsp.jpg) · Wandersmaa · CC BY 3.0 · 2015 |
| Brückenstrasse 1 | Brückenstrasse 1 | putz, Wand #c9a865, Läden #7a4a2e, Sockel #bab39d | [Foto](https://commons.wikimedia.org/wiki/File:Br%C3%BCckenstrasse_1,_Wohnhaus_in_Bern.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Distelweg 11 | Distelweg 11 | backstein, Wand #d4b48e | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Distelweg_11_IMG_2761_geo_DxOPsp.jpg) · Wandersmaa · CC BY 3.0 · 2015 |
| Dählhölzliweg 3 | Dählhölzliweg 3, Justingerweg 4 | putz, Wand #e3d9c3, Läden #9c3b2f | [Foto](https://commons.wikimedia.org/wiki/File:Bern_D%C3%A4hlh%C3%B6lzliweg_3-9977.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2019 |
| Effingerstrasse 11 | Effingerstrasse 11 | backstein, Wand #a95a43 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Effingerstrasse_11.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Eigerplatz 1 | Eigerplatz 1 | backstein, Wand #b96c50 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Eigerplatz_1-3.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2020 |
| Eigerstrasse 38 | Eigerstrasse 38 | sandstein, Wand #b9b190 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Eigerstrasse_38.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2020 |
| Eigerstrasse 54 | Eigerstrasse 54 | putz_glatt, Wand #9f9384 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Eigerstrasse_54-56.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2020 |
| Erlachstrasse 23 | Erlachstrasse 23 | holz_dunkel, Wand #4d4944 | [Foto](https://commons.wikimedia.org/wiki/File:Erlachstrasse_23_Bern.jpg) · David Croll / Keimzelle · CC BY-SA 4.0 · 2016 |
| Erlenweg 18 | Erlenweg 18 | putz, Wand #e2dfd5, Läden #3f6a52 | [Foto](https://commons.wikimedia.org/wiki/File:Mehrfamilienhaus_Erlenweg_18_(Bern).jpg) · August Geyler · CC BY-SA 4.0 · 2022 |
| Erlenweg 20 | Erlenweg 20 | putz, Wand #e5e1d5, Läden #3f6a52 | [Foto](https://commons.wikimedia.org/wiki/File:Mehrfamilienhaus_Erlenweg_20_(Bern).jpg) · August Geyler · CC BY-SA 4.0 · 2022 |
| Falkenweg 9 | Falkenweg 9 | putz, Wand #ebe5d6, Läden #45607a | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Falkenweg_9_IMG_2734_geo_DxOPsp.jpg) · Wandersmaa · CC BY 3.0 · 2015 |
| Florastrasse 15 | Florastrasse 15, Florastrasse 17 | putz, Wand #dcae86, Läden #3f6a52 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Florastrasse_15-25_258ff.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2019 |
| Friedheimweg 17 | Friedheimweg 17 | gruenderzeit, Wand #d6c39c | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Friedheimweg_17.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Friedheimweg 19 | Friedheimweg 19 | putz, Wand #ebe9e2, Läden #7b8a7e | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Friedheimweg_19.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Gerberngasse 21a | Gerberngasse 21a | putz_glatt, Wand #dddcd8 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Gerberngasse_21a.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Gerberngasse 23 | Gerberngasse 23, Gerberngasse 27a | putz_glatt, Wand #bcb5a9 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Gerberngasse_23.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2026 |
| Gerberngasse 33 | Gerberngasse 33 | putz_glatt, Wand #e2d7af | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Gerberngasse_33-front.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2026 |
| Hallwylstrasse 24 | Hallwylstrasse 24 | gruenderzeit, Wand #e7e5de | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Hallwylstrasse_24-26_207ff.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2019 |
| Hallwylstrasse 48 | Hallwylstrasse 48 | gruenderzeit, Wand #d8c59b | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Hallwylstrasse_48.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2019 |
| Helvetiastrasse 50 | Helvetiastrasse 50 | putz, Wand #e4dbc5, Läden #7d3b33 | [Foto](https://commons.wikimedia.org/wiki/File:Helvetiastrasse_50_in_Bern_(2022).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Holzikofenweg 18 | Holzikofenweg 18 | putz, Wand #e6b17f, Läden #8a9a8a | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Holzikofenweg_18_Rosenweg_10-20.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2020 |
| Kalcheggweg 11 | Kalcheggweg 11 | putz, Wand #e0d5bc, Läden #b9b6a8 | [Foto](https://commons.wikimedia.org/wiki/File:Kalcheggweg_11_in_Bern.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Kirchenfeldstrasse 4 | Kirchenfeldstrasse 4 | putz, Wand #ebeae5, Läden #3f6a52 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Kirchenfeldstrasse_4%E2%80%9314.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Kirchenfeldstrasse 44 | Kirchenfeldstrasse 44 | putz, Wand #e0ae8e, Läden #2f4a3c | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Kirchenfeldstrasse_44.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Kramgasse 1 | Kramgasse 1 | laube, Wand #b5ad97 | [Foto](https://commons.wikimedia.org/wiki/File:Kramgasse_1_Bern_20230530_0005.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| Kramgasse 34 | Kramgasse 34 | laube, Wand #bcb5a2 | [Foto](https://commons.wikimedia.org/wiki/File:Kramgasse_34,_36_(Konservatorium_f%C3%BCr_Musik)_ff._in_Bern_(2014).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2014 |
| Luisenstrasse 6 | Luisenstrasse 6 | sandstein, Wand #c1b79c | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Luisenstrasse_6.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2019 |
| Marienstrasse 16 | Marienstrasse 16 | putz, Wand #e7e7e1 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Marienstrasse_16.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Marienstrasse 19 | Marienstrasse 19 | putz, Wand #e8dcbc, Läden #8b2f35 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Marienstrasse_19%E2%80%9323.JPG) · Hadi · CC BY-SA 4.0 · 2020 |
| Marienstrasse 22 |  | gruenderzeit, Wand #c3675a | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Marienstrasse_22%E2%80%9324.JPG) · Hadi · CC BY-SA 4.0 · 2020 |
| Marienstrasse 25 | Marienstrasse 25 | putz, Wand #ece6dc, Läden #9b2d3c | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Marienstrasse_25%E2%80%9327.JPG) · Hadi · CC BY-SA 4.0 · 2020 |
| Marienstrasse 26 | Marienstrasse 26 | backstein, Wand #c46f50 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Marienstrasse_26%E2%80%9328.JPG) · Hadi · CC BY-SA 4.0 · 2020 |
| Marienstrasse 29 | Marienstrasse 29 | putz, Wand #e2d8b3, Läden #5a6e45 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Marienstrasse_29%E2%80%9331.JPG) · Hadi · CC BY-SA 4.0 · 2020 |
| Marienstrasse 30 | Marienstrasse 30 | gruenderzeit, Wand #c1655e | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Marienstrasse_30%E2%80%9332.JPG) · Hadi · CC BY-SA 4.0 · 2020 |
| Marienstrasse 35 | Marienstrasse 35 | putz, Wand #e8e0c6, Läden #4a3a30 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Marienstrasse_35%E2%80%9337.JPG) · Hadi · CC BY-SA 4.0 · 2020 |
| Marktgasse 22 | Marktgasse 20, Marktgasse 22 | laube, Wand #b9b29c | [Foto](https://commons.wikimedia.org/wiki/File:Marktgasse_22_in_Bern.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Melchenbühlweg 136 | Melchenbühlweg 136 | riegel_dunkel, Wand #e6e0d3 | [Foto](https://commons.wikimedia.org/wiki/File:P%C3%A4chterhaus_Melchenb%C3%BChlweg_136_Murifeld.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Melchenbühlweg 137d | Melchenbühlweg 137d | scheune, Wand #6e5a46 | [Foto](https://commons.wikimedia.org/wiki/File:Scheune_Melchenb%C3%BChlweg_137d_Murifeld.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Merzenacker 2 | Merzenacker 2 | modern, Wand #a8aaa8 | [Foto](https://commons.wikimedia.org/wiki/File:Siedlung_Merzenacker_Merzenacker_2-96_Schosshalde.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Monbijoustrasse 125 | Monbijoustrasse 125 | putz, Wand #dedcd3, Läden #3f6a52 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Monbijoustrasse_125.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Monbijoustrasse 14 | Monbijoustrasse 14 | gruenderzeit, Wand #e1dbcc, Sockel #a9a38e | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Monbijoustrasse_14.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Monbijoustrasse 19 | Monbijoustrasse 19 | gruenderzeit, Wand #c8c1a9 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Monbijoustrasse_19.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Monbijoustrasse 20 | Monbijoustrasse 20 | gruenderzeit, Wand #d3a888 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Monbijoustrasse_20.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Monbijoustrasse 21 | Monbijoustrasse 21 | sandstein, Wand #b9b49d | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Monbijoustrasse_21.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Monbijoustrasse 25 | Monbijoustrasse 25 | gruenderzeit, Wand #c3b68f | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Monbijoustrasse_25.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Monbijoustrasse 27 | Monbijoustrasse 27 | gruenderzeit, Wand #c2b591 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Monbijoustrasse_27.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Monbijoustrasse 29 | Monbijoustrasse 29 | gruenderzeit, Wand #c6b996 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Monbijoustrasse_29-31.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2024 |
| Monbijoustrasse 95 | Monbijoustrasse 95 | gruenderzeit, Wand #e5e0d1 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Monbijoustrasse_95%E2%80%9397.JPG) · Hadi · CC BY-SA 4.0 · 2020 |
| Monbijoustrasse 99 | Monbijoustrasse 99 | gruenderzeit, Wand #ebebe6 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Monbijoustrasse_99.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Mottastrasse 2 | Mottastrasse 2 | gruenderzeit, Wand #d9d8d2, Sockel #85868a | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Mottastrasse_2-4.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2019 |
| Muristrasse 15 | Muristrasse 15 | gruenderzeit, Wand #e2d7b4 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Muristrasse_15.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2019 |
| Muristrasse 17 | Muristrasse 17 | putz, Wand #e2d8af, Läden #3f6a52 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Muristrasse_17.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2019 |
| Muristrasse 19 |  | gruenderzeit, Wand #dcd4be | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Muristrasse_19.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2019 |
| Muristrasse 28 | Muristrasse 28, Muristrasse 28c | sandstein, Wand #b8ae98 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Muristrasse_28.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2019 |
| Muristrasse 31 | Muristrasse 31 | gruenderzeit, Wand #e6dfbf | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Muristrasse_31.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2019 |
| Muristrasse 33 | Muristrasse 33 | gruenderzeit, Wand #eae5d5 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Muristrasse_33-35.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2019 |
| Muristrasse 5 | Muristrasse 5 | backstein, Wand #c4553a | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Muristrasse_5-7.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2019 |
| Mühlenplatz 5 | Mühlenplatz 5 | backstein, Wand #b8aa91 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_M%C3%BChlenplatz_5.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Niesenweg 1 | Niesenweg 1, Niesenweg 1b | wohnblock, Wand #a0a3a6 | [Foto](https://commons.wikimedia.org/wiki/File:Niesenweg_1.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Papiermühlestrasse 17v | Papiermühlestrasse 17v | sandstein, Wand #bdb393 | [Foto](https://commons.wikimedia.org/wiki/File:Kant_Zeughaus_Papierm%C3%BChlestrasse_17v_Bern.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Papiermühlestrasse 28 | Papiermühlestrasse 28 | putz, Wand #d39b55, Läden #3f6a52 | [Foto](https://commons.wikimedia.org/wiki/File:Schmiedegeb%C3%A4ude_Papierm%C3%BChlestrasse_28_Bern.jpg) · Urs Schönholzer · CC BY 4.0 · 2025 |
| Rosenbühlgasse 12 | Rosenbühlgasse 10, Rosenbühlgasse 12, Rosenbühlgasse 14, Rosenbühlgasse 16 | putz_glatt, Wand #bcae9a | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Rosenb%C3%BChlgasse_12_Freiburgstrasse_8.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2020 |
| Sandrainstrasse 17 | Sandrainstrasse 17 | sandstein, Wand #b9b29c, Läden #6b6e64 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Sandrainstrasse_17.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2020 |
| Schwabstrasse 78 | Schwabstrasse 78 | wohnblock, Wand #a9a69e | [Foto](https://commons.wikimedia.org/wiki/File:Schwabstrasse_78.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Seidenweg 7 | Seidenweg 7 | putz, Wand #d9c68f, Läden #2f6a6a | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Seidenweg_7.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2021 |
| Seidenweg 8 | Seidenweg 8 | putz, Wand #d6bfa8, Läden #3f6a52 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Seidenweg_8_fr%C3%BCher_4a_IMG_2779_geo_DxOPsp.jpg) · Wandersmaa · CC BY 3.0 · 2015 |
| Seminarstrasse 28 | Seminarstrasse 28 | gruenderzeit, Wand #d8cea5 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Seminarstrasse_28.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2019 |
| Seminarstrasse 30 | Seminarstrasse 30 | putz, Wand #ddd0a0, Läden #2f4a3c | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Seminarstrasse_30.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2019 |
| Sulgenbachstrasse 18 | Sulgenbachstrasse 18, Sulgenbachstrasse 18a | backstein, Wand #c8a573 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Sulgenbachstrasse_18.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2020 |
| Sulgenbachstrasse 9 | Sulgenbachstrasse 9 | putz, Wand #d5d4b2, Läden #3f6a52 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Sulgenbachstrasse_9.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2020 |
| Thunstrasse 14 | Thunstrasse 14 | gruenderzeit, Wand #e0d5cc | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Thunstrasse_14.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2019 |
| Thunstrasse 22 | Thunstrasse 22 | gruenderzeit, Wand #dcc49c | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Thunstrasse_22%E2%80%9324.JPG) · Hadi · CC BY-SA 4.0 · 2020 |
| Thunstrasse 30 | Thunstrasse 30 | gruenderzeit, Wand #e0b870 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Thunstrasse_30.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Thunstrasse 32 | Thunstrasse 32 | gruenderzeit, Wand #b9a27c | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Thunstrasse_32%E2%80%9336.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Thunstrasse 33 | Thunstrasse 33 | gruenderzeit, Wand #cdc6b3 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Thunstrasse_33-39.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Thunstrasse 42 | Thunstrasse 42, Thunstrasse 44 | putz, Wand #dfc07c, Läden #3a5a4a | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Thunstrasse_42%E2%80%9348.JPG) · Hadi · CC BY-SA 4.0 · 2020 |
| Thunstrasse 49 | Thunstrasse 49, Thunstrasse 51 | gruenderzeit, Wand #e6e5df | [Foto](https://commons.wikimedia.org/wiki/File:Thunstrasse_49%E2%80%9353.JPG) · Hadi · CC BY-SA 4.0 · 2020 |
| Thunstrasse 5 | Marienstrasse 6, Thunstrasse 5 | gruenderzeit, Wand #d4d0c4 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Thunstrasse_5.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Thunstrasse 6 | Thunstrasse 6 | backstein, Wand #cfae70, Sockel #8e8e8a | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Thunstrasse_6-8.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2019 |
| Thunstrasse 68 | Thunstrasse 68 | gruenderzeit, Wand #dcdad0 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Thunstrasse_68.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Thunstrasse 7 | Thunstrasse 7 | putz, Wand #e8e5db, Läden #d98e86 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Thunstrasse_7.jpg) · Hadi · CC BY-SA 4.0 · 2020 |
| Thunstrasse 86, Muri bei Bern | Thunstrasse 86 | putz, Wand #c7a49c, Läden #e8e6e0 | [Foto](https://commons.wikimedia.org/wiki/File:Bierihaus_Thunstrasse_86_Muri.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Thunstrasse 88, Muri bei Bern | Thunstrasse 88 | putz, Wand #c9aa7c, Läden #2f5a52 | [Foto](https://commons.wikimedia.org/wiki/File:Ehemaliges_Lehrerst%C3%B6ckli_Thunstrasse_88_Muri.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Thunstrasse 93, Muri bei Bern | Thunstrasse 93 | putz, Wand #d8ceb3, Läden #b9cfd9 | [Foto](https://commons.wikimedia.org/wiki/File:Pf%C3%B6rtnerhaus_Thunstrasse_93_Muri.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Thunstrasse 95, Muri bei Bern | Thunstrasse 95 | putz, Wand #dcd7c3, Läden #8aa0b0 | [Foto](https://commons.wikimedia.org/wiki/File:Schloss_Muri_Thunstrasse_95_Muri.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Thunstrasse 96, Muri bei Bern | Thunstrasse 96 | putz, Wand #e5dfbe, Läden #2f3a33 | [Foto](https://commons.wikimedia.org/wiki/File:Pfarrhaus_Thunstrasse_96_Muri.jpg) · Urs Schönholzer · CC BY 4.0 · 2024 |
| Turnweg 13 | Turnweg 13 | sandstein, Wand #a9a28a, Läden #3a4a40 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Turnweg_13-19.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2021 |
| Turnweg 3 | Turnweg 3 | holz_hell, Wand #cfc9ba | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Turnweg_3.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2021 |
| Waisenhausplatz 29 | Waisenhausplatz 29 | sandstein, Wand #aea686 | [Foto](https://commons.wikimedia.org/wiki/File:Hauptgeb%C3%A4ude_der_NMS_Bern,_Waisenhausplatz_29,_Bern.jpg) · M. Wäckerlin · CC BY-SA 3.0 · 2010 |
| Wasserwerkgasse 14 | Wasserwerkgasse 14 | backstein, Wand #c9a88b | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Wasserwerkgasse_14_Strassenseite.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2026 |
| Wasserwerkgasse 3 | Wasserwerkgasse 3 | putz_glatt, Wand #dad8d2 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Wasserwerkgasse_3.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2023 |
| Weissensteinstrasse 120 | Weissensteinstrasse 120 | gruenderzeit, Wand #e2d9a6 | [Foto](https://commons.wikimedia.org/wiki/File:Bern_Weissensteinstrasse_120.jpg) · Cmdr Zod · CC BY-SA 4.0 · 2020 |
| Weststrasse 19 | Weststrasse 19 | putz, Wand #e1a97d, Läden #b0303a | [Foto](https://commons.wikimedia.org/wiki/File:Weststrasse_19_in_Bern_(2022).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |

## Livegang 18 (14.12.2026)

- Beide Live-Branches auf c37d133: 33 Basler Fassaden aus Commons-Fotos. Nur Stildaten (`stil/kantone/bs.json`, `media/stil.json`), kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` (2046 Wahrzeichen).
- Live-Test (Rheinsprung, Heuberg, Rebgasse): 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler, Objektdateien 200; 22 Luftbilder über den Hintergrundweg.

## Basler Fassaden aus Commons-Fotos mit Adresse im Titel (14.12.2026)

Gleiches Verfahren wie für Zürich (Abschnitt «ganze Stadt»), angewendet auf Basel.

- **Suche:**
  - 7617 Commons-Dateien mit Koordinaten im Stadtgebiet.
  - 179 Titel mit Strasse und Hausnummer, freier Lizenz und Aufnahme ab 2010. Für Basel sind zusätzlich Strassennamen auf -vorstadt, -sprung, -gässlein usw. erfasst.
  - 74 Adressen amtlich bestätigt (GWR).
  - Nach dem Filter gegen Bildnummern und mit höchstens 60 m Abstand zum Aufnahmeort blieben 53.
- **Zuordnung:**
  - 49 eindeutige Spielhäuser.
  - Bestehende Einträge bleiben unverändert: Synagoge, Martinskirche, Theodorskirche, Blaues Haus.
- **Fotos angesehen:** 35 brauchbar. Weggelassen sind:
  - Velos, Ladesäule, Stolperstein, Briefkasten, Brunnen und Türdetails;
  - Strassenansichten, auf denen das Haus nicht klar ist (Klybeckstrasse 74, Petersplatz 20, Rheinsprung 8 und 21, Wettsteinplatz 6);
  - der Leonhardskirchen-Komplex (drei Adressen auf einem Spielhaus).
- **Nach dem Eintragen zurückgenommen:**
  - Steinenberg 4 und Theodorskirchplatz 7 lagen direkt neben der Barfüsserkirche und der Kartäuserkirche. Dort schaltet ein Eintrag die automatische Kirchenerkennung ab (12-m-Regel in `pipeline/stil.py`), deshalb sind beide wieder entfernt.
  - Feierabendstrasse 66 ist die Kirche Sacré-Cœur. Sie trägt jetzt den Kirchennamen mit der Farbe aus dem Foto (grauer Beton statt des allgemeinen Kirchenweiss).
- **Farben** von Auge aus besonnten Teilen, genähert, Sicherheit «tief». Fotos werden nur verlinkt, nicht kopiert.
- **Ergebnis:** 33 neue Einträge in `stil/kantone/bs.json`, Basel-Stadt jetzt 63 Wahrzeichen, landesweit 2046 auf Spielgebäuden. Gegenüber dem bisherigen `media/stil.json`: 32 neu, 1 geändert (Sacré-Cœur), keiner entfallen.

| Adresse | GWR-Adressen des Spielhauses | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Aeschenvorstadt 15 | Aeschenvorstadt 15 | altstadt_laeden, Wand #9da79d, Läden #7d8b80 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Zum_Raben_-_Aeschenvorstadt_15_Basel.jpg) · Stephane Olivier Vuille · CC BY-SA 3.0 · 2011 |
| Augustinergasse 13 | Augustinergasse 13 | altstadt_laeden, Wand #eeeeeb, Läden #7a4537 | [Foto](https://commons.wikimedia.org/wiki/File:Augustinergasse_13_in_Basel_(2023).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2023 |
| Centralbahnstrasse 7 | Centralbahnstrasse 7 | gruenderzeit, Wand #cdc1a6 | [Foto](https://commons.wikimedia.org/wiki/File:Centralbahnstrasse_7.jpg) · Boubloub · CC BY-SA 4.0 · 2023 |
| Paroisse du Sacré-Cœur (Feierabendstrasse 66) | Feierabendstrasse 66 | kirche, Wand #a8a8a1 | [Foto](https://commons.wikimedia.org/wiki/File:Feierabendstrasse_66,_Basel,_Switzerland_-_panoramio.jpg) · M.Strīķis · CC BY-SA 3.0 · 2011 |
| Gellertstrasse 25 | Gellertstrasse 25 | backstein, Wand #a4523f | [Foto](https://commons.wikimedia.org/wiki/File:Villa,_Gellertstrasse_25.jpg) · TI1880 · CC BY-SA 4.0 · 2019 |
| Gellertstrasse 27 | Gellertstrasse 27 | gruenderzeit, Wand #c8ccb5 | [Foto](https://commons.wikimedia.org/wiki/File:Villa,_Gellertstrasse_27.jpg) · TI1880 · CC BY-SA 4.0 · 2019 |
| Grenzacherstrasse 206 | Grenzacherstrasse 206 | gruenderzeit, Wand #ede8db | [Foto](https://commons.wikimedia.org/wiki/File:Solitude_(Grenzacherstrasse_206).jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| Grenzacherstrasse 30 | Grenzacherstrasse 30 | gruenderzeit, Wand #d4c7ae | [Foto](https://commons.wikimedia.org/wiki/File:Grenzacherstrasse_30%E2%80%9334.jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| Hardstrasse 36 | Hardstrasse 34, Hardstrasse 36 | backstein, Wand #a54a3a | [Foto](https://commons.wikimedia.org/wiki/File:H%C3%A4user_Sevogelplatz_(Hardstrasse_36).jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| Hechtliacker 44 | Hechtliacker 44 | wohnblock, Wand #cec5b2 | [Foto](https://commons.wikimedia.org/wiki/File:Hechtliacker_44.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Heuberg 28 | Heuberg 28, Leonhardsgraben 45 | altstadt_laeden, Wand #ebeae5, Läden #4c795a | [Foto](https://commons.wikimedia.org/wiki/File:Heuberg_28,_Basel,_Switzerland_-_panoramio.jpg) · M.Strīķis · CC BY-SA 3.0 · 2011 |
| Heuberg 33 | Heuberg 33 | altstadt_laeden, Wand #b8af9f, Läden #2f6b4c | [Foto](https://commons.wikimedia.org/wiki/File:Heuberg_33,_Leonhardsberg_15_Basel_20230531_0190.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| Heuberg 42 | Heuberg 42, Leonhardsgraben 59 | bemalt, Wand #c6b79b | [Foto](https://commons.wikimedia.org/wiki/File:Heuberg_42_Basel_20230531_0185.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| Heuberg 44 | Heuberg 44 | bemalt, Wand #c6b79b | [Foto](https://commons.wikimedia.org/wiki/File:Heuberg_44_Basel_20230531_0186.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| Kannenfeldplatz 19 | Kannenfeldplatz 19 | putz, Wand #e2b08e | [Foto](https://commons.wikimedia.org/wiki/File:Kannenfeldplatz_19,_Transformatorenhaus_Basel_20230531_0031.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| Lehenmattstrasse 280 | Lehenmattstrasse 280 | wohnblock, Wand #e8eae7 | [Foto](https://commons.wikimedia.org/wiki/File:Lehenmattstrasse_280-282.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Leonhardsberg 15 | Leonhardsberg 15 | altstadt_laeden, Wand #d2cec6, Läden #2f6b4c | [Foto](https://commons.wikimedia.org/wiki/File:Leonhardsberg_15,_Leonhardskirchplatz_2_Basel_20230531_0192.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| Lindenberg 12 | Lindenberg 12 | altstadt_laeden, Wand #efeeeb, Läden #60748a | [Foto](https://commons.wikimedia.org/wiki/File:Lindenberg_12.jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| Martinsgasse 2 | Martinsgasse 2, Martinsgasse 4 | altstadt, Wand #d8ccb5 | [Foto](https://commons.wikimedia.org/wiki/File:Basler_Staatsarchiv,_Martinsgasse_2_-_panoramio.jpg) · M.Strīķis · CC BY-SA 3.0 · 2011 |
| Münsterplatz 2 | Münsterplatz 2 | gruenderzeit, Wand #dbdbd3 | [Foto](https://commons.wikimedia.org/wiki/File:Fa%C3%A7ade_of_Haus_zur_St._Johanns-Kapelle,_M%C3%BCnsterplatz_2,_Basel,_Switzerland_julesvernex2.jpg) · Jules Verne Times Two · CC BY-SA 4.0 · 2024 |
| Petersplatz 12 | Petersplatz 12 | gruenderzeit, Wand #e8ebee | [Foto](https://commons.wikimedia.org/wiki/File:Villa_Petersplatz_12.jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2017 |
| Rebgasse 19 | Rebgasse 19 | altstadt_laeden, Wand #d5d3cb, Läden #7e996b | [Foto](https://commons.wikimedia.org/wiki/File:Haus_Speiser-Hauser_(Rebgasse_19).jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| Rebgasse 30 | Rebgasse 30, Rebgasse 32 | altstadt_laeden, Wand #cac2b4, Läden #5c7085 | [Foto](https://commons.wikimedia.org/wiki/File:Reformiertes_Pfarrhaus,_Rebgasse_30,_Basel.jpg) · Laloom (Tinu Egli) · CC BY-SA 4.0 · 2017 |
| Rebgasse 38 | Rebgasse 38 | altstadt_laeden, Wand #f0efeb, Läden #3d694a | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zur_alten_Trotte_(Rebgasse_38).jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| Rheinsprung 11 | Rheinsprung 11, Rheinsprung 9 | putz_glatt, Wand #e5dfcb | [Foto](https://commons.wikimedia.org/wiki/File:Rheinsprung_11_Basel_20230531_0009.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| Rheinsprung 12 | Martinskirchplatz 2, Martinskirchplatz 3, Rheinsprung 12 | riegel, Wand #ece4d4, Läden #6b8a5f | [Foto](https://commons.wikimedia.org/wiki/File:Rheinsprung_12_Basel_20230531_0018.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| Rheinsprung 14 | Rheinsprung 14 | altstadt_laeden, Wand #eeedea, Läden #5f8a5a | [Foto](https://commons.wikimedia.org/wiki/File:Rheinsprung_14_Basel_20230531_0010.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| Rheinsprung 7 | Rheinsprung 7 | altstadt_laeden, Wand #e7e6e2, Läden #4f7a4e | [Foto](https://commons.wikimedia.org/wiki/File:Rheinsprung_7_Basel_20230531_0019.jpg) · Tilman2007 · CC BY-SA 4.0 · 2023 |
| Schulgasse 16 | Schulgasse 16 | putz, Wand #d8cab2, Läden #b44f3b | [Foto](https://commons.wikimedia.org/wiki/File:Kleinh%C3%BCningen_Schulgasse_16.jpg) · Hadi · CC0 · 2022 |
| Schwarzwaldallee 171 | Riehenstrasse 183, Schwarzwaldallee 171 | gruenderzeit, Wand #e1d7be | [Foto](https://commons.wikimedia.org/wiki/File:Basel,_Schwarzwaldallee_171.jpg) · Keimzelle · CC BY-SA 4.0 · 2016 |
| Sevogelplatz 1 | Sevogelplatz 1 | gruenderzeit, Wand #cec5b2 | [Foto](https://commons.wikimedia.org/wiki/File:H%C3%A4user_Sevogelplatz_1_und_2.jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| Sevogelstrasse 49 | Sevogelstrasse 49 | gruenderzeit, Wand #d0c19f | [Foto](https://commons.wikimedia.org/wiki/File:Villa_am_Sevogelplatz,_Sevogelstrasse_49,_Basel,_Schweiz.jpg) · Laloom · CC BY-SA 4.0 · 2017 |
| Spalengraben 15 | Spalengraben 15 | putz_glatt, Wand #d1d0ca | [Foto](https://commons.wikimedia.org/wiki/File:Basel_2012-10-14_Spalengraben_15.jpg) · User:Mattes · CC BY-SA 2.0 · 2012 |


## Livegang 17 (14.12.2026)

- Beide Live-Branches auf 1162935: 46 weitere Zürcher Fassaden aus der ganzen Stadt. Nur Stildaten (`stil/kantone/zh.json`, `media/stil.json`), kein Spielcode, kein Upload auf R2.
- Die Live-Seite liefert die neue `media/stil.json` (2014 Wahrzeichen).
- Live-Test (Luegislandstrasse, Schwamendingenstrasse, Weinplatz): 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler, Objektdateien 200; 18 Luftbilder über den Hintergrundweg.

## Zürcher Fassaden aus Commons-Fotos mit Adresse im Titel, ganze Stadt (14.12.2026)

Fortsetzung der Altstadt-Runde für die ganze Stadt Zürich.

- **Suche:** 18 617 Commons-Dateien mit Koordinaten (Raster von Suchkreisen à 500 m über das Stadtgebiet).
  - 564 Titel mit Strasse und Hausnummer, freier Lizenz (CC BY, CC BY-SA, CC0, gemeinfrei) und Aufnahme ab 2010.
  - 183 davon stimmen genau mit einer amtlichen Adresse (GWR) im Umkreis von 250 m um den Aufnahmeort überein.
- **Strenger Filter gegen Bildnummern:** Viele Titel wie «Aehrenweg 1», «Aehrenweg 3» sind Bildnummern einer Strassenserie und zeigen einen Weg oder ein Schachspiel statt des Hauses. Verworfen wurde deshalb:
  - jede Serie desselben Urhebers mit kleinen Nummern auf derselben Strasse,
  - Nummern mit führender Null,
  - Adressen mehr als 60 m vom Aufnahmeort entfernt.
  - Es blieben 62.
- **Prüfung je Haus** wie in der Altstadt-Runde:
  - Das Spielhaus muss genau einem GWR-Gebäude entsprechen. Affolternstrasse 42 umfasst drei Gebäude und ist weggelassen.
  - Häuser mit einem bestehenden Eintrag bleiben (Zunfthaus zur Meisen).
- **Fotos angesehen:** 46 zeigen das Haus brauchbar. Weggelassen sind:
  - Brunnen und Reliefs: Bocklerstrasse 13, Gartenhofstrasse 1, Kronenstrasse 10, Naglerwiesenstrasse 2, Zollikerstrasse 137.
  - Innenräume und Bücherschränke: Badenerstrasse 171 und 549, Sädlenweg 8, Kirchenackerweg 19.
  - Detailbilder: Seestrasse 201, Hohlstrasse 489, Altstetterstrasse 109.
- **Farben** von Auge aus den besonnten Teilen, genähert, Sicherheit «tief». Bei Büro- und Wohnblock-Fassaden färbt die Wandfarbe die Foto-Textur.
  - Schwamendingenstrasse 10 ist weiss eingetragen: Die karminroten Fensterbänder des Hauses lassen sich mit den Fassadenarten nicht darstellen; ganz rot sah es falsch aus.
- **Fotos** werden nur angesehen und verlinkt, nicht kopiert.
- **Ergebnis:** 46 neue Einträge, Kanton Zürich jetzt 143 Wahrzeichen, landesweit 2014 auf Spielgebäuden.
- **Im Spiel (lokal, vorher/nachher):** Die Hochhäuser an der Luegislandstrasse sind blaugrau statt ocker. 0 Seitenfehler.

| Adresse | GWR-Adressen des Spielhauses | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|
| Albisriederstrasse 166 | Albisriederstrasse 166 | modern, Wand #dcd2be | [Foto](https://commons.wikimedia.org/wiki/File:Albisriederstrasse_166.JPG) · Tschubby · CC BY-SA 3.0 · 2025 |
| Apollostrasse 8 | Apollostrasse 8 | gruenderzeit, Wand #a89b85 | [Foto](https://commons.wikimedia.org/wiki/File:Apollostrasse_8_in_Z%C3%BCrich.jpg) · Balise42 · CC BY 4.0 · 2023 |
| Ausserdorfstrasse 19 | Ausserdorfstrasse 19 | riegel, Wand #f1efea, Läden #3b6b45 | [Foto](https://commons.wikimedia.org/wiki/File:Z%C3%BCrich_Ausserdorfstrasse_19-21.jpg) · Balise42 · CC BY 4.0 · 2024 |
| Badenerstrasse 575 | Badenerstrasse 575, Badenerstrasse 575a, Badenerstrasse 581 | modern, Wand #8c835f | [Foto](https://commons.wikimedia.org/wiki/File:Badenerstrasse_575-581_in_Z%C3%BCrich.jpg) · Balise42 · CC BY 4.0 · 2023 |
| Badenerstrasse 580 | Badenerstrasse 580 | modern, Wand #eceae5 | [Foto](https://commons.wikimedia.org/wiki/File:Badenerstrasse_580_in_Z%C3%BCrich.jpg) · Balise42 · CC BY 4.0 · 2023 |
| Badenerstrasse 75 | Badenerstrasse 75 | gruenderzeit, Wand #ead9ab | [Foto](https://commons.wikimedia.org/wiki/File:Badenerstrasse_75_in_Z%C3%BCrich.jpg) · Balise42 · CC BY 4.0 · 2025 |
| Binzmühlestrasse 14 | Allmannstrasse 5, Binzmühlestrasse 14 | buero, Wand #c8cbcd | [Foto](https://commons.wikimedia.org/wiki/File:Binzm%C3%BChlestrasse_14.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Eggbühlstrasse 25 | Eggbühlstrasse 25 | buero, Wand #d8dbde | [Foto](https://commons.wikimedia.org/wiki/File:Eggb%C3%BChlstrasse_25.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Fröhlichstrasse 28 | Fröhlichstrasse 28 | gruenderzeit, Wand #e6d6a4 | [Foto](https://commons.wikimedia.org/wiki/File:Fr%C3%B6hlichstrasse_28.jpg) · Tiia Monto · CC BY-SA 3.0 · 2020 |
| Genossenschaftsstrasse 13 | Genossenschaftsstrasse 13 | modern, Wand #b8b8b4 | [Foto](https://commons.wikimedia.org/wiki/File:Genossenschaftsstrasse_13.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Glaubtenstrasse 34 | Glaubtenstrasse 34 | modern, Wand #e3e4e4 | [Foto](https://commons.wikimedia.org/wiki/File:Glaubtenstrasse_34.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Gutstrasse 158 | Gutstrasse 158 | wohnblock, Wand #e8e8e4 | [Foto](https://commons.wikimedia.org/wiki/File:Gutstrasse_158_162.jpg) · Ralph Plennert · CC BY-SA 4.0 · 2024 |
| Hagenholzstrasse 94 | Hagenholzstrasse 94 | modern, Wand #a8aaaa | [Foto](https://commons.wikimedia.org/wiki/File:Hagenholzstrasse_94-102.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Hardstrasse 223 | Hardstrasse 221, Hardstrasse 223, Zahnradstrasse 11 | buero, Wand #d8d7d2 | [Foto](https://commons.wikimedia.org/wiki/File:Hardstrasse_223.jpg) · Tschubby · CC BY-SA 3.0 · 2021 |
| Heinrichstrasse 237 | Heinrichstrasse 235, Heinrichstrasse 237, Heinrichstrasse 239 | modern, Wand #d5a0a2 | [Foto](https://commons.wikimedia.org/wiki/File:Heinrichstrasse_237.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Herostrasse 12 | Herostrasse 12 | buero, Wand #575b5f | [Foto](https://commons.wikimedia.org/wiki/File:Herostrasse_12.jpg) · Ralph Plennert · CC BY-SA 4.0 · 2022 |
| Jungstrasse 9 | Jungstrasse 9 | putz_glatt, Wand #c8b38e | [Foto](https://commons.wikimedia.org/wiki/File:Jungstrasse_9_Z%C3%BCrich.jpeg) · Albinfo · CC BY-SA 4.0 · 2022 |
| Käferholzstrasse 194 | Käferholzstrasse 190, Käferholzstrasse 192, Käferholzstrasse 194, Käferholzstrasse 196, Käferholzstrasse 198 | putz_glatt, Wand #bead91 | [Foto](https://commons.wikimedia.org/wiki/File:K%C3%A4ferholzstrasse_194.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Käferholzstrasse 34 | Käferholzstrasse 34 | modern, Wand #6e5e6b | [Foto](https://commons.wikimedia.org/wiki/File:K%C3%A4ferholzstrasse_34-38.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Langwiesstrasse 30 | Langwiesstrasse 30 | putz_glatt, Wand #ebeae4 | [Foto](https://commons.wikimedia.org/wiki/File:Z%C3%BCrich-Oerlikon_Langwiesstrasse_30.JPG) · JoachimKohler-HB · CC BY-SA 3.0 · 2013 |
| Limmatstrasse 270 | Limmatstrasse 270 | backstein, Wand #9a4a3a | [Foto](https://commons.wikimedia.org/wiki/File:Escher_Wyss_-_Migros_Museum_f%C3%BCr_Gegenwartskunst_-_Limmatstrasse_270_(Umbau_L%C3%B6wenbr%C3%A4u_Areal).jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Luegislandstrasse 134 | Luegislandstrasse 134 | wohnblock, Wand #c6c9cb | [Foto](https://commons.wikimedia.org/wiki/File:Luegislandstrasse_134.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Luegislandstrasse 144 | Luegislandstrasse 144 | wohnblock, Wand #99a5b1 | [Foto](https://commons.wikimedia.org/wiki/File:Luegislandstrasse_144.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Luegislandstrasse 154 | Luegislandstrasse 154 | wohnblock, Wand #9aa7b5 | [Foto](https://commons.wikimedia.org/wiki/File:Luegislandstrasse_154.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Nansenstrasse 16 | Hofwiesenstrasse 370, Nansenstrasse 16 | buero, Wand #cec6b4 | [Foto](https://commons.wikimedia.org/wiki/File:Nansenstrasse_16.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Regensdorferstrasse 15a | Regensdorferstrasse 15a | schindel, Wand #c2c4c6 | [Foto](https://commons.wikimedia.org/wiki/File:Kindergarten_Regensdorferstrasse_15a.jpg) · Tschubby · CC BY-SA 3.0 · 2024 |
| Riedhofweg 4 | Riedhofweg 4 | modern, Wand #c7beac | [Foto](https://commons.wikimedia.org/wiki/File:Riedhofweg_4.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Schaffhauserstrasse 354 | Schaffhauserstrasse 354 | putz_glatt, Wand #ced1ce | [Foto](https://commons.wikimedia.org/wiki/File:Schaffhauserstrasse_354.jpg) · Tiia Monto · CC BY-SA 3.0 · 2020 |
| Schaffhauserstrasse 561 | Schaffhauserstrasse 561 | modern, Wand #a78f78 | [Foto](https://commons.wikimedia.org/wiki/File:Schaffhauserstrasse_561-565.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Schaffhauserstrasse 581 | Schaffhauserstrasse 581 | modern, Wand #ae8c6c | [Foto](https://commons.wikimedia.org/wiki/File:Schaffhauserstrasse_581-585.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Schmelzbergstrasse 4 | Schmelzbergstrasse 4 | buero, Wand #d7d7d1 | [Foto](https://commons.wikimedia.org/wiki/File:Schmelzbergstrasse_4.jpg) · Tschubby · CC BY-SA 3.0 · 2021 |
| Schmelzbergstrasse 6 | Schmelzbergstrasse 4a, Schmelzbergstrasse 6 | buero, Wand #d2d0c8 | [Foto](https://commons.wikimedia.org/wiki/File:Schmelzbergstrasse_6.jpg) · Tschubby · CC BY-SA 3.0 · 2021 |
| Schwamendingenstrasse 10 | Schaffhauserstrasse 330, Schaffhauserstrasse 336, Schwamendingenstrasse 10 | buero, Wand #e9e7e3 | [Foto](https://commons.wikimedia.org/wiki/File:Schwamendingenstrasse_10.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Schärenmoosstrasse 80 | Schärenmoosstrasse 80 | buero, Wand #8e7c73 | [Foto](https://commons.wikimedia.org/wiki/File:Sch%C3%A4renmoosstrasse_80.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Seestrasse 39 | Seestrasse 39 | gruenderzeit, Wand #e2d7b7 | [Foto](https://commons.wikimedia.org/wiki/File:Z%C3%BCrich_Seestrasse_39_-_41_2013-06-11_um_11-54-01.jpg) · Lukask · CC BY-SA 3.0 · 2013 |
| Selnaustrasse 16 | Selnaustrasse 16 | buero, Wand #c8cdd2 | [Foto](https://commons.wikimedia.org/wiki/File:Selnaustrasse_16.jpg) · Tiia Monto · CC BY-SA 3.0 · 2020 |
| Sihlstrasse 97 | Selnaustrasse 33, Sihlstrasse 97 | gruenderzeit, Wand #d6b266 | [Foto](https://commons.wikimedia.org/wiki/File:Sihlstrasse_97.jpg) · Tiia Monto · CC BY-SA 3.0 · 2020 |
| Sonneggstrasse 5 | Clausiusstrasse 26, Clausiusstrasse 28, Sonneggstrasse 5 | sandstein, Wand #a5a49b | [Foto](https://commons.wikimedia.org/wiki/File:Sonneggstrasse_5.jpg) · Tschubby · CC BY-SA 3.0 · 2021 |
| Stockerstrasse 25 | Dreikönigstrasse 31, Dreikönigstrasse 31a, Dreikönigstrasse 33, Gotthardstrasse 38, Gotthardstrasse 40, Stockerstrasse 23, Stockerstrasse 25, Tödistrasse 26 | buero, Wand #cecbc4 | [Foto](https://commons.wikimedia.org/wiki/File:Stockerstrasse_25_Z%C3%BCrich.jpeg) · Albinfo · CC BY-SA 4.0 · 2022 |
| Südstrasse 18 | Südstrasse 18 | putz, Wand #e0d598, Läden #5e7e49 | [Foto](https://commons.wikimedia.org/wiki/File:20200510_1743_Brunnen_S%C3%BCdstrasse_18,_Z%C3%BCrich.jpg) · Ralfhauser · CC BY-SA 4.0 · 2020 |
| Tannenstrasse 3 | Tannenstrasse 3 | buero, Wand #5f4c3e | [Foto](https://commons.wikimedia.org/wiki/File:Tannenstrasse_3.jpg) · Tiia Monto · CC BY-SA 3.0 · 2020 |
| Thurgauerstrasse 66 | Thurgauerstrasse 66 | buero, Wand #4c5b74 | [Foto](https://commons.wikimedia.org/wiki/File:Thurgauerstrasse_66.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Unterfeldstrasse 1 | Unterfeldstrasse 1 | wohnblock, Wand #c8b795 | [Foto](https://commons.wikimedia.org/wiki/File:Unterfeldstrasse_1.jpg) · Tschubby · CC BY-SA 3.0 · 2020 |
| Wehntalerstrasse 600 | Wehntalerstrasse 600 | modern, Wand #bcbebe | [Foto](https://commons.wikimedia.org/wiki/File:Wehntalerstrasse_600-608.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Wehntalerstrasse 620 | Wehntalerstrasse 620 | modern, Wand #d8d9d7 | [Foto](https://commons.wikimedia.org/wiki/File:Wehntalerstrasse_620-628.jpg) · Tschubby · CC BY-SA 3.0 · 2022 |
| Zwinglistrasse 32 | Zwinglistrasse 32 | gruenderzeit, Wand #daac9c | [Foto](https://commons.wikimedia.org/wiki/File:Zwinglistrasse_32_Z%C3%BCrich.jpeg) · Albinfo · CC BY-SA 4.0 · 2022 |

## Livegang 16 (14.12.2026)

- Beide Live-Branches auf 842ff24: Luftbilder im Hintergrund vorbereitet, Gebäude-Chunks in Schritten aufgebaut. Kein Upload auf R2 nötig.
- Live-Test (Fläcke, Zürich, Jura):
  - 0 Seitenfehler, 0 Konsolenfehler, 0 HTTP-Fehler, alle Objektdateien 200.
  - 16 von 17 geladenen Luftbildern kamen über den neuen Hintergrundweg; das eine übrige ist das Übersichtsbild, das wie bisher geladen wird.
  - Der Datenspeicher (R2) erlaubt die Abfrage per `fetch`.

## Weniger Ruckler beim Nachladen (14.12.2026)

Die langen Einzelbilder beim schnellen Fahren kamen vor allem von Arbeiten im Hauptthread, wenn neue Daten fertig wurden. Gemessen mit einem CPU-Profil und mit Zeitmessung je Aufruf, Flug 30 s mit 60 m/s, lokal.

- **Luftbilder** (`src/b_world.js`):
  - Problem: Ist ein neues Bild (bis 4096 px) geladen, wurde es bisher im Hauptthread dekodiert, für den Farbauszug verkleinert und ausgelesen; die Minikarte zeichnete direkt aus dem grossen Bild.
  - Lösung: Der Browser bereitet jetzt im Hintergrund drei Fassungen vor (`createImageBitmap`):
    - die Textur, gespiegelt und höchstens so gross wie die Grafik erlaubt,
    - eine Minikarte mit 1024 px,
    - den Farbauszug.
  - Das Bild für die Textur wird nach dem Hochladen freigegeben.
  - Kann ein Browser das Spiegeln oder Verkleinern nicht, gilt der bisherige Weg (wird beim Start geprüft).
- **Gebäude** (`src/c_zone.js`):
  - Problem: Ein Gebäudeblock (Chunk) wurde bisher in einem Stück gebaut.
  - Jetzt: ein Haus je Schritt, höchstens etwa 7 ms je Bild. Auch die Meshes entstehen in Schritten.
  - Die alten Meshes bleiben sichtbar, bis der neue Block fertig ist, dann wird auf einmal getauscht.
  - Kollisionswände werden je Block einheitlich eingetragen.
- **Messung Luftbilder** (CPU-Profil, Summe im Flug):

| | vorher Emmental | nachher Emmental | vorher Fläcke | nachher Fläcke |
|---|---|---|---|---|
| Bild fertigstellen (`imgReady`) | 213 ms | 31 ms | 190 ms | 12 ms |
| Bildpunkte auslesen | 211 ms | 14 ms | 391 ms | 51 ms |
| Minikarte | 65 ms | 31 ms | 113 ms | 31 ms |
| Farbe für Wiesen | 5 ms | 10 ms | 204 ms | 36 ms |

- **Messung einzelne Aufrufe** (längster Wert im Flug):

| | vorher | nachher |
|---|---|---|
| Fläcke: Gebäude je Bild | 33 ms | 11 ms |
| Fläcke: ganzer Nachlade-Schritt je Bild | 48 ms (22 Bilder über 16 ms) | 19 ms (2 Bilder über 16 ms) |
| Zürich: ganzer Nachlade-Schritt je Bild | 39 ms | 20 ms |

- Das Hochladen der Texturen auf die Grafikkarte bleibt im Hauptthread. Das lässt sich im Browser nicht verlagern.
- **Bildvergleich** vorher/nachher (Fläcke, Emmental, Zürich, Chappelhof, dazu Handy mit 2048-px-Texturen):
  - Luftbilder richtig herum, Dächer und Minikarte gleich.
  - Mittlere Abweichung 0,1 bis 0,9 Grauwerte (fahrende Autos, Tageszeit).
  - Nach dem schrittweisen Gebäudeaufbau sind alle Gebäude vorhanden (Fläcke, Zürich, Chappelhof; Abweichung 0,1 bis 1,2 Grauwerte).
- **Regression** (`pruefung_handy_lg16.json`, `pruefung_desktop_lg16.json`, `pruefung_desktop_lg16b.json`):
  - Handy: Wegpunkte 2 von 2, 0 Kollisionen, Achse 0,90 m, 9 von 9 Prüfwänden, keine doppelte Geometrie, 0 Seitenfehler.
  - Desktop, erster Lauf: 1 von 2 Wegpunkten. Ein Postauto aus dem Zufallsverkehr stand quer an der Fläcke und blockierte das Testauto (Bild der Fahrt); 0 Kollisionen, 9 von 9 Prüfwänden, keine doppelte Geometrie, 0 Seitenfehler.
  - Desktop, Wiederholung der Fahrt: Wegpunkte 2 von 2, 0 Kollisionen, Achse 1,68 m.

## Livegang 15 (14.12.2026)

- Beide Live-Branches auf cd8b795: ferne Bäume stärker ausgedünnt, 25 Zürcher Fassaden aus Commons-Fotos (Sicherheit «tief»), `media/stil.json` mit 1968 Wahrzeichen. Kein Upload auf R2 nötig.
- Die Live-Seite liefert den neuen Baumcode und die neue `media/stil.json`.
- Live-Test (Weinplatz, Spiegelgasse, Jura, Emmental): 0 Seitenfehler, 0 HTTP-Fehler, alle Objektdateien 200. Die Ortsanzeige am Weinplatz nennt «Hotel zum Storchen».

## Ferne Bäume stärker ausgedünnt (14.12.2026)

Rückmeldung vom echten Gerät: «Ruckelt im Wald». Gewählt wurde: Bäume in der Ferne stärker ausdünnen.

- **Neue Abstufung** (`src/c_zone.js`, `updTrees`/`trBuild`):
  - Desktop: voll bis 350 m (vorher 450), jeder zweite bis 700 m (900), dahinter jeder fünfte mit 1,55-fach breiteren Kronen (vorher jeder dritte, 1,3-fach), Bäume bis höchstens 1600 m (2000).
  - Handy: 220 / 450 / 900 m (vorher 300 / 600 / 1100).
  - Die Waldfläche in der Ferne zeigt weiterhin das Luftbild.
- **Messung** (`ort/test/wald_ab.js`, lokal, Software-Grafik): sichtbare Baum-Instanzen und Dreiecke im Standbild, Hauptprozessor-Zeit beim Flug mit 25 m/s.

| Ort | Gerät | Bäume vorher → nachher | Dreiecke vorher → nachher | Bildzeit Standbild (Median) |
|---|---|---|---|---|
| Jura | Desktop | 25 343 → 11 650 (−54 %) | 264 000 → 193 000 | 933 → 967 ms |
| Emmental | Desktop | 16 405 → 6 357 (−61 %) | 243 000 → 211 000 | 483 → 450 ms |
| Fläcke | Desktop | 5 858 → 2 213 (−62 %) | 547 000 → 533 000 | 550 → 567 ms |
| Jura | Handy | 9 113 → 4 997 (−45 %) | 113 000 → 93 000 | 400 → 317 ms (−21 %) |
| Emmental | Handy | 4 390 → 1 830 (−58 %) | 74 000 → 67 000 | 133 → 117 ms |
| Fläcke | Handy | 1 487 → 781 (−47 %) | 269 000 → 267 000 | 133 → 117 ms |

- Mit Software-Grafik dominiert auf dem Desktop das Zeichnen des Geländes; deshalb ändert sich dort die Bildzeit kaum, obwohl es halb so viele Bäume sind. Auf einer echten Grafikkarte zählen die gesparten, mit Alphatest gezeichneten Kronenflächen mehr.
- **Flug mit 25 m/s:** Hauptprozessor-Zeit je Bild Median 8–13 ms, unverändert. Einzelne lange Bilder (bis 230–270 ms im Emmental) kommen vom Nachladen und von der Kartenzeichnung, nicht von den Bäumen; sie treten vorher und nachher gleich auf (CPU-Profil).
- **Bildvergleich** Jura und Emmental: Der Nahbereich ist unverändert. Ferne Waldränder sind etwas lichter, der Wald wirkt weiterhin geschlossen.
- Eine Messung auf echter Grafik bleibt dem Gerät des Nutzers vorbehalten (`?fps`).
- **Regression** (`pruefung_handy_lg15.json`, `pruefung_desktop_lg15.json`):
  - Handy und Desktop: Wegpunkte 2 von 2, 0 Kollisionen, 9 von 9 Prüfwänden blockiert und davor frei (Figur 0,42 m davor), keine doppelte Geometrie, 0 Seitenfehler.
  - Grösste Abweichung von der Fahrbahnachse: Handy 1,39 m, Desktop 1,09 m.
  - An der Fläcke (im Ort, kaum Wald im Bild): Handy 212 000 Dreiecke, Desktop 415 000 Dreiecke, ähnlich wie bei Livegang 12.

## Zürcher Fassaden aus freien Commons-Strassenfotos (14.12.2026)

Auf Wunsch: freie Strassenfotos von Wikimedia Commons nutzen, Häuser nur grob zugeordnet und als unsicher markiert.

- **Suche:** 3668 Commons-Dateien mit Koordinaten im Umkreis der Altstadt (8 Suchkreise à 220 m). Nur freie Lizenzen (CC BY, CC BY-SA, CC0, gemeinfrei), Aufnahme ab 2010 (Blickrichtungs-Zuordnung ab 2012), Bild mindestens 800 px breit.
- **Zuordnung, drei Wege:**
  - Adresse im Dateititel (z. B. «Spiegelgasse 14»): Lage aus dem amtlichen Adressverzeichnis (GWR, geo.admin.ch-Adresssuche).
  - Hausname im Titel (z. B. «Haus zum Rech»): Lage aus dem OpenStreetMap-Hausnamen, mit der GWR-Adresse abgeglichen.
  - Sonst Aufnahmeort plus Blickrichtung aus der Commons-Vorlage: Mittelstrahl des Bildes bis zum ersten Spielhaus (5–45 m). 1108 Fotos haben eine Blickrichtung, 76 trafen ein Haus, aber die meisten zeigen Innenräume, Plakate, Ausstellungen oder Autofahrten; nur 4 waren brauchbar.
- **Prüfung je Haus:** Das Spielhaus muss genau ein GWR-Gebäude sein (geo.admin.ch, Gebäude- und Wohnungsregister). Ein GWR-Gebäude kann mehrere Hauseingänge haben, die dann alle die Farbe erhalten. Der Punkt im Eintrag ist so gewählt, dass `stil.py` genau dieses Haus trifft. Häuser mit KGS-Eintrag bleiben unverändert.
- **Farben:** von Auge aus den besonnten Teilen der Fotos abgelesen, genähert. Sicherheit «tief», weil Aufnahmejahr, Licht und Zuordnung unsicher sind.
- **Fotos** werden nur angesehen und verlinkt, nicht ins Repository kopiert und nicht als Textur verwendet. Vorschaubilder lagen nur in einem temporären Ordner.
- **Verworfen:**
  - Augustinergasse 15: im Spiel kein eigenes Haus, der Punkt trifft einen Block mit anderen Adressen.
  - Haus zum Loch: Treffer erst nach 48 m.
  - Haus zur Sul: Spielhaus 49 × 50 m, viel grösser als das Haus im Foto.
  - Fraumünster-Kreuzgang: Strahl trifft das Nachbarhaus.
  - Napfplatz: dasselbe GWR-Gebäude wie Napfgasse 1.
  - Kirchgasse 16/18 und Münstergasse 19/Napfgasse 1 zeigen zwei Häuser. Kirchgasse ist weggelassen; bei Münstergasse 19 und Napfgasse 1 ist links und rechts nur aus der Reihenfolge im Titel geschlossen.
  - Weggelassen, weil die Lage nicht belegt ist: Haus zum Brunnenturm, Zum Thor, Zum Zipfelhaus, Haus zum Roten Gatter, Haus zum Leoparden.
  - Weggelassen, weil das Bild nicht reicht: Nachtaufnahmen (Zunfthaus zur Waag, Augustinergasse 24) und Detailbilder (Storchengasse 19).
- **Ergebnis:** 25 neue Einträge in `stil/kantone/zh.json`. Der Kanton Zürich hat jetzt 97 Wahrzeichen, landesweit 1968 auf Spielgebäuden.
- **Im Spiel (lokal, vorher/nachher):**
  - Hotel zum Storchen jetzt blassrosa statt ocker.
  - Weinplatz 10 weiss mit schiefergrauen Läden.
  - Münstergasse 19 schiefergrau-grün.
  - 0 Seitenfehler.

| Eintrag | GWR-Adressen des Spielhauses | Lage aus | Fassade | Foto, Urheber, Lizenz, Jahr |
|---|---|---|---|---|
| Haus zur Glocke | Glockengasse 9 | Adresse (GWR) | gruenderzeit, Wand #eeebe3 | [Foto](https://commons.wikimedia.org/wiki/File:Haus_zur_Glocke,_Glockengasse_9_in_Z%C3%BCrich_(2013).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2013 |
| Karl der Grosse | Kirchgasse 14, Oberdorfstrasse 36 | Adresse (GWR) | putz_glatt, Wand #e8b894 | [Foto](https://commons.wikimedia.org/wiki/File:Kirchgasse_14.jpg) · Tiia Monto · CC BY-SA 3.0 · 2020 |
| Limmatquai 64–66 | Limmatquai 64, Limmatquai 66, Schneggengasse 8 | Adresse (GWR) | sandstein, Wand #b4ac9e | [Foto](https://commons.wikimedia.org/wiki/File:Z%C3%BCrich_Limmatquai_64-66.jpg) · JoachimKohler-HB · CC BY-SA 3.0 · 2013 |
| Münstergasse 15 (Bodega Española) | Münstergasse 13, Münstergasse 15 | Adresse (GWR) | altstadt, Wand #d58b76 | [Foto](https://commons.wikimedia.org/wiki/File:Bodega_Espaniola,_M%C3%BCnstergasse_15_in_Z%C3%BCrich.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Münstergasse 19 | Münstergasse 19 | Adresse (GWR) | altstadt, Wand #6f7e7d | [Foto](https://commons.wikimedia.org/wiki/File:M%C3%BCnstergasse_19_und_Napfgasse_1_in_Z%C3%BCrich.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Napfgasse 1 | Münstergasse 24, Napfgasse 1, Napfgasse 3, Napfgasse 5, Spiegelgasse 2 | Adresse (GWR) | altstadt_laeden, Wand #c3c4c2, Läden #6e8f80 | [Foto](https://commons.wikimedia.org/wiki/File:M%C3%BCnstergasse_19_und_Napfgasse_1_in_Z%C3%BCrich.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Zum Affen | Münsterhof 14, Münsterhof 15 | Adresse (GWR) | altstadt_laeden, Wand #ece0b2, Läden #8f9396 | [Foto](https://commons.wikimedia.org/wiki/File:M%C3%BCnsterhof_14_(Zum_Affen)_in_Z%C3%BCrich_(2022).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Napfgasse 6 | Napfgasse 6 | Adresse (GWR) | altstadt_laeden, Wand #eeede8, Läden #8fb1cc | [Foto](https://commons.wikimedia.org/wiki/File:Napfgasse_6,_4_%263_in_Z%C3%BCrich.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Theater am Neumarkt | Neumarkt 5 | Adresse (GWR) | altstadt, Wand #e8e8e4 | [Foto](https://commons.wikimedia.org/wiki/File:Neumarkt_5,_Theater_am_Neumarkt,_Z%C3%BCrich.jpeg) · Lantus · CC BY-SA 3.0 · 2015 |
| Haus zum Bracken | Oberdorfstrasse 17, Oberdorfstrasse 19 | Adresse (GWR) | altstadt, Wand #d6c5a3 | [Foto](https://commons.wikimedia.org/wiki/File:Katharina_von_Zimmern_-_Haus_zum_Bracken_-_Oberdorfstrasse_17_2014-10-29_11-43-44_(P7800).JPG) · Roland zh · CC BY-SA 3.0 · 2014 |
| Lavaterhaus | St. Peterhofstatt 6 | Adresse (GWR) | altstadt, Wand #dcdbd6 | [Foto](https://commons.wikimedia.org/wiki/File:Lavaterhaus_at_St._Peterhofstatt_6,_Z%C3%BCrich.jpg) · Armineaghayan · CC BY-SA 4.0 · 2023 |
| Zum Waldries | Spiegelgasse 11 | Adresse (GWR) | altstadt_laeden, Wand #e8e7e2, Läden #eeeeec | [Foto](https://commons.wikimedia.org/wiki/File:Spiegelgasse_11_(Haus_%22Zum_Waldries%22)_in_Z%C3%BCrich.jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Lenin-Haus | Spiegelgasse 14 | Adresse (GWR) | altstadt_laeden, Wand #d8d0c3, Läden #8fa0b8 | [Foto](https://commons.wikimedia.org/wiki/File:Spiegelgasse_14_in_Z%C3%BCrich_(Lenins_Wohnung).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Haus zum Wind | Stüssihofstatt 4 | Adresse (GWR) | altstadt_laeden, Wand #a8b2b9, Läden #cfd2cf | [Foto](https://commons.wikimedia.org/wiki/File:Z%C3%BCrich_St%C3%BCssihofstatt_4_Haus_zum_Wind.jpg) · JoachimKohler-HB · CC BY-SA 3.0 · 2013 |
| Haus zum Kindli | Pfalzgasse 1, Strehlgasse 24 | Adresse (GWR) | altstadt_laeden, Wand #dedcd6, Läden #2f5a42 | [Foto](https://commons.wikimedia.org/wiki/File:Z%C3%BCrich_-_Altstadt_-_Haus_zum_Kindl.jpg) · Haeferl · CC BY-SA 3.0 at · 2011 |
| Haus zum Rech | Neumarkt 4 | OSM-Hausname | altstadt, Wand #d8a383 | [Foto](https://commons.wikimedia.org/wiki/File:Z%C3%BCrich_-_Neumarkt_-_Haus_zum_Rech_IMG_7406.JPG) · Roland zh · CC BY-SA 3.0 · 2011 |
| Haus zur Kerze | Limmatquai 48 | OSM-Hausname | altstadt, Wand #d8d3d5 | [Foto](https://commons.wikimedia.org/wiki/File:Limmatquai_-_R%C3%BCdenplatz_-_Haus_zur_Kerze_2011-04-09_18-56-56.jpg) · Roland zh · CC BY-SA 3.0 · 2011 |
| Zunfthaus zur Haue | Limmatquai 52 | Adresse (GWR) | altstadt_laeden, Wand #f2f2ef, Läden #3d7cc0 | [Foto](https://commons.wikimedia.org/wiki/File:Z%C3%BCrich_-_Zunfthaus_zur_Haue_-_Rathaus_-_W%C3%BChre_2010-08-31_16-16-44.JPG) · Roland zh · CC BY-SA 3.0 · 2010 |
| Zunfthaus zum Grünen Glas | Obere Zäune 16, Untere Zäune 15 | OSM-Hausname | altstadt_laeden, Wand #e7e7e3, Läden #2d5751 | [Foto](https://commons.wikimedia.org/wiki/File:%22Zunfthaus_zum_Gr%C3%BCnen_Glas%22_in_Z%C3%BCrich_(2022).jpg) · JoachimKohler-HB · CC BY-SA 4.0 · 2022 |
| Hotel zum Storchen | Storchengasse 14, Storchengasse 16, Weinplatz 2 | Adresse (GWR) | altstadt, Wand #ead2cd | [Foto](https://commons.wikimedia.org/wiki/File:Hotel_zum_Storchen_-_panoramio.jpg) · Bohao Zhao · CC BY 3.0 · 2013 |
| Odeon | Limmatquai 2, Torgasse 2 | Adresse (GWR) | gruenderzeit, Wand #d0c09c | [Foto](https://commons.wikimedia.org/wiki/File:Apotheke-Caf%C3%A9_Odeon_2012-03-20_14-59-42_(P7000)_ShiftN.jpg) · Roland zh · CC BY-SA 3.0 · 2012 |
| Zentralbibliothek | Zähringerplatz 6 | Adresse (GWR) | sandstein, Wand #c9bfad | [Foto](https://commons.wikimedia.org/wiki/File:Zentralbibliothek_Z%C3%BCrich_in_2019.05.jpg) · CAPTAIN RAJU · CC BY-SA 4.0 · 2019 |
| Haus zum Sitkust | Trittligasse 2 | Adresse (GWR) | altstadt_laeden, Wand #e8e8e6, Läden #7d2230 | [Foto](https://commons.wikimedia.org/wiki/File:Hans_Waldmann_-_Haus_zum_Sitkust_-_Trittligasse_2013-09-07_12-16-48.JPG) · Roland zh · CC BY-SA 3.0 · 2013 |
| Ehemalige Elefanten-Apotheke | Krebsgasse 7, Marktgasse 8 | Blickrichtung | altstadt, Wand #8f8c85 | [Foto](https://commons.wikimedia.org/wiki/File:Ehemalige_Elefanten_Apotheke.jpg) · Captaininler · CC BY-SA 4.0 · 2023 |
| Weinplatz, weisses Eckhaus | Schipfe 1, Weinplatz 10 | Blickrichtung | altstadt_laeden, Wand #ecebe6, Läden #4d5864 | [Foto](https://commons.wikimedia.org/wiki/File:Weinplatz_2022.jpg) · Manuelarosi · CC BY-SA 4.0 · 2022 |

## Rechenzeit je Bild und Grenzen der Fotoquellen (14.12.2026)

**Hauptprozessor-Zeit je Bild** (`ort/test/cpu_bild.js`): Gemessen wird die Zeit der Spiel-Rückrufe je Bild (Spiellogik und Übergabe der Zeichenbefehle), ohne das Zeichnen selbst, das auf echten Geräten die Grafikkarte übernimmt. Desktop-Ansicht, lokal:

| Ort | Median | 95 % | Zeichenaufrufe | Dreiecke |
|---|---|---|---|---|
| Jura, dichter Wald | 13,9 ms | 64 ms | 171 | 258 000 |
| Emmental | 14,7 ms | 21,5 ms | 486 | 244 000 |
| Fläcke | 18,6 ms | Nachladen | 808 | 552 000 |
| Zürich, Brunngasse | 34,3 ms | 46,5 ms | 1144 | 1,15 Mio. |

- Im Wald begrenzt der Prozessor nicht: rund 14 ms je Bild, also etwa 70 Bilder/s auf diesem Prozessor. Die 1 bis 1,5 Bilder/s mit Software-Grafik kommen vom Zeichnen ohne Grafikkarte.
- Am schwersten ist die Zürcher Altstadt mit vielen Zeichenaufrufen.
- Eine Messung auf echter Grafik ist in dieser Umgebung nicht möglich. Dafür gibt es die Anzeige `?fps` im Spiel.

**Fotoquellen für Zürcher Fassaden:**
- Das KGS-Inventar ist mit 42 verwendbaren Bauten weitgehend ausgeschöpft: 142 Objekte im Stadtgebiet, 61 mit Foto, der Rest sind Archive, Parks, Sammlungen oder Innenaufnahmen.
- Wikimedia Commons: Dateititel mit Strasse und Hausnummer sind in Zürich selten, die Suchtreffer betreffen meist Basel oder deutsche Orte, oder die Zahl ist ein Datum. Zürcher Strassenfotos (zum Beispiel «Spiegelgasse Zürich 2022-09-24») zeigen ganze Gassen, ohne dass sich ein Haus sicher zuordnen lässt.
- Übrige Häuser behalten die belegte Farbpalette ihres Bereichs (Altstadt Zürich usw.). Eigene Fotos mit GPS und Blickrichtung wären die nächste Quelle.

## Zürcher Fassaden, zweite Runde: ganze Stadt (14.12.2026, Livegang 14)

- Alle 142 KGS-Objekte im Stadtgebiet abgefragt. 61 Gebäude haben ein Foto und noch keinen Eintrag, davon sind 30 ausgewählt. Archive, Sammlungen, Parks, Schiffe und Fundstellen zählen nicht.
- 26 übernommen, Farben aus den besonnten Teilen der KGS-Fotos (Sicherheit «mittel», genähert). Darunter:
  - Kirchen: Felix und Regula, Neumünster, Kreuzkirche.
  - Bauten: Krematorium Sihlfeld, Schlachthof, Museum für Gestaltung, Muraltengut, Sternwarte der ETH, Kaserne, Tramdepot Burgwies, Weisses Schloss, Doldertalhäuser, Schiffbauhalle, Freigut, Wehrlimühle.
  - Villen: Rieter, Wesendonck, Bleuler, Egli, Patumbah, Schönbühl.
- Nicht übernommen: Bahnhof Enge (schwarz-weisses Luftbild), Haus Konstruktiv (Innenaufnahme), Belvoirpark (nur der Weiher), Pavillon Le Corbusier (zu bunt für die Fassadenarten).
- Kanton Zürich jetzt 72 Wahrzeichen, landesweit 1943 auf Spielgebäuden.
- Die bisher nur automatisch als Kirche erkannte Kreuzkirche hat jetzt den genaueren Eintrag.
- Im Spiel (lokal): Villa Patumbah orange-brauner Backstein, Wehrlimühle roter Backstein mit Schlot, Weisses Schloss crèmefarbener Sandstein, Kaserne grau-brauner Sandstein.
- Livegang 14: beide Live-Branches auf 76da1b3. Die Live-Seite liefert die neue `media/stil.json`. Live-Test Zürich (Seefeld, Kaserne, Weinegg/Patumbah): 0 Seitenfehler, 0 HTTP-Fehler.

## Zürcher Fassaden aus dem KGS-Inventar und Wahrzeichen im ganzen Land (14.12.2026, Livegang 13)

- Die Bilder von Google Street View sind ausgeschlossen. Eine zulässige Quelle sind die Fotos des Kulturgüterschutz-Inventars (BABS, KGS, offene Bundesdaten).
- 16 weitere Zürcher Bauten mit Fassadenfarbe, Läden und Dach in `stil/kantone/zh.json` (jetzt 46 Wahrzeichen im Kanton):
  - Metropol, Amtshäuser/Urania, ehemalige Augenklinik, Haus zum Rechberg, Crédit Suisse am Paradeplatz, Alte Kantonsschule, Bahnhof Stadelhofen, Trülle, Haus zum Kiel, Sonnenhof, Kongresshaus, Leuenhof/St. Peterhof, Schulhaus Hirschengraben, Villa Wegmann, Jelmoli, Haus zum Brunnenhof.
  - Die Farben sind aus den besonnten Teilen der KGS-Fotos abgelesen (Sicherheit «mittel», genähert).
  - Eine automatische Messung aus Bildausschnitten war unbrauchbar: Schatten, Himmel im Ausschnitt.
  - Nicht übernommen: Stockargut (Foto schwarz-weiss) sowie Innen- und Detailaufnahmen.
- `media/stil.json` neu gebaut: 1919 statt 1727 Wahrzeichen liegen auf Spielgebäuden.
  - Seit dem Gebäudeausbau auf die ganze Schweiz liegen rund 190 bestehende Wahrzeichen im ganzen Land auf Gebäuden, live waren sie bisher ohne Wirkung.
  - 3 Einträge haben sich durch neu gebaute Gebäude minimal verschoben (Temple de la Fusterie, Villa Charlottenfels, Hôtel de Ville Lausanne), sie gelten weiter.
- Im Spiel (lokal): Die Anzeige nennt die neuen Zürcher Bauten, das rote Haus zum Brunnenhof steht in der Brunngasse.
- Livegang 13: beide Live-Branches auf febd1b3. Die Live-Seite liefert die neue `media/stil.json` mit 1919 Wahrzeichen. Live-Test Zürich (Hirschengraben, Brunngasse, Paradeplatz): 0 Seitenfehler, 0 HTTP-Fehler.

## Livegang 12 (14.12.2026)

- Nur Spielcode: beide Live-Branches auf 095cada (Bäume mittel/fern mit 2 Flächen).
- Prüfläufe vorher (`ort/test/pruefung_*_lg12.json`), Seitenfehler jeweils 0:

  | | Handy | Desktop |
  |---|---|---|
  | Fahrten | 2/2 | 2/2 |
  | Kollisionen | 0 | 0 |
  | Abweichung von der Achse | 1,29 m | 1,81 m |
  | Prüfwände | 9/9 | 9/9 |

- Live-Test (Payerne, Cudrefin, Vallée de Joux): 0 Seitenfehler, 0 HTTP-Fehler.

## Livegang 11 (14.12.2026)

- Daten: 684 Dateien, 929 MB in 237 s.
  - 170 Gebäudedateien, 194 Regionsdateien, 119 Baumdateien, 201 Bodenkacheln.
  - Öffentliche MD5-Prüfung: 684 von 684 gleich.
- Spielcode: beide Live-Branches auf 17143d7 (mittlere Abstufung der Bäume).
- Prüfläufe vorher (`ort/test/pruefung_*_lg11*.json`), Seitenfehler jeweils 0:

  | | Handy | Desktop |
  |---|---|---|
  | Fahrten | 2/2 | 2/2 |
  | Kollisionen | 0 | 0 |
  | Abweichung von der Achse | 2,42 m, Wiederholung 0,99 m | 1,41 m |
  | Prüfwände | 9/9 | 9/9 |

- Live-Test auf GitHub Pages (Payerne, Cudrefin, Vallée de Joux): 0 Seitenfehler, 0 HTTP-Fehler, echte Dachformen in Payerne und Cudrefin.

## Livegang 10 (13.12.2026)

- Daten: 1082 Dateien, 750 MB in 354 s.
  - 744 Baumdateien, 144 Regionsdateien, 67 Gebäudedateien, 81 Bodenkacheln, 45 Objektdateien, Index.
  - Öffentliche MD5-Prüfung: 1082 von 1082 gleich.
  - Datenspeicher danach rund 8,8 GB.
- Spielcode: beide Live-Branches auf a196617 (genaue Landesgrenze, dunkelgrüne Nadelbäume).
- Prüfläufe vorher (`ort/test/pruefung_*_lg10.json`), Seitenfehler jeweils 0:

  | | Handy | Desktop |
  |---|---|---|
  | Fahrten | 2/2 | 2/2 |
  | Kollisionen | 0 | 0 |
  | Abweichung von der Achse | 0,81 m | 1,57 m |
  | Prüfwände | 9/9 | 9/9 |

- Live-Test auf GitHub Pages: 0 Seitenfehler, 0 HTTP-Fehler.
  - Wilchingen (Klettgau) erreichbar und bebaut.
  - Vallée de Joux mit Fichtenwald.
  - Emmental mit Waldrändern aus Einzelbäumen.
  - Alle Objektdateien liefern 200.
- Noch offen: Ein Teil der Kacheln von swissBUILDINGS3D wird nur im neuesten Jahrgang geladen. Dieser deckt oft nur einen frisch beflogenen Streifen ab, etwa am Südufer des Neuenburgersees. Dort stehen dann nur OSM-Grundrisse ohne vermessenes Dach.

## Livegang 9 (13.12.2026)

- Hochgeladen: 1006 Bodenkacheln `lb/` (gefüllt, 3,15 GB) und 766 Objektdateien `o/`, 1757 Dateien in 760 s.
- Öffentliche MD5-Prüfung: 1772 von 1772 gleich.
- Spielcode unverändert.
- Live-Test auf GitHub Pages (Langnau, Lützelflüh mit Brunnen «Uli der Knecht», Ostermundigen): 0 Seitenfehler, 0 HTTP-Fehler. Alle angefragten Objektdateien liefern 200, auch in Regionen, die früher 404 lieferten.

## Tests (8.12.2026, `ort/test/pruefung.js`, Chromium mit Software-Grafik)

**Testfahrt** von der Luzernerstrasse bis zum Ende der Luzernerstrasse, dann die Fläcke hinauf bis zum Westende. Ergebnisse: `pruefung_*_fahrt.json`.

| | Desktop (Tastatur) | Handy, iPhone 13 (Touch-Joystick) |
|---|---|---|
| Wegpunkte erreicht | 2 von 2 | 2 von 2 |
| Strecke | 292 m | 290 m |
| grösste Abweichung von der Fahrbahnachse | 1,27 m | 0,82 m |
| Kollisionen | 0 | 0 |
| Seitenfehler | 0 | 0 |

**Gehprobe** an 9 geplanten Fassaden: Fläcke 18, Fläcke 12, Gärbigass 5, Badgass 22, Hirschenplatz 1, Stift 22, Bahnhofstrasse 10, Hauptstrasse 19 in Gunzwil und Dorf 10 in Schwarzenbach.

- Die Figur läuft frontal auf die Wand zu und bleibt jedes Mal 0,42 m davor stehen. Das gilt auf Desktop und Handy.
- Die Wand blockiert, der Raum davor ist frei.

**Doppelte Geometrie:**

- Jede Prüfwand trägt genau eine Wandfläche (2 Dreiecke).
- Das 0,5-m-Raster auf der Wandebene ist nirgends doppelt belegt.
- Fenster, Läden und Türen liegen 1 bis 4 cm vor der Wand.

**Zeichenaufwand** am Mittleren Fläckenbrunnen, Desktop:

| | Pilot 5f82f8f | Ausbau |
|---|---|---|
| Zeichenaufrufe | 567 | 526 bis 554 |
| Dreiecke | 340 000 | 387 000 bis 398 000 (+14 bis 17 %) |
| Texturen | 153 | 167 bis 176 |

**Bildrate:** Sie fehlt als Messwert. Gemessen wurde nur in Chromium mit Software-Grafik: Desktop 2,9 und Handy 11,8 Bilder pro Sekunde. Das sagt nichts über echte Geräte aus. Eine Messung auf echter Grafikkarte oder einem echten Handy fehlt.

### Tests mit Umgebung (8.12.2026)

**Prüfung** (`ort/test/pruefung.js`):

| | Desktop | Handy (Touch) |
|---|---|---|
| Wegpunkte erreicht | 2 von 2 | 2 von 2 |
| Kollisionen | 0 | 0 |
| grösste Abweichung von der Fahrbahnachse | 1,69 m | 0,8 m |
| Seitenfehler | 0 | 0 |

- **Gehprobe:** Die Figur bleibt an allen 9 Wänden 0,42 m davor stehen.
- **Doppelte Geometrie:** keine.

**Zeichenaufwand** (Dreiecke, ohne → mit Umgebung):

| Ort | Desktop | Handy |
|---|---|---|
| Fläcke | 382 000 → 463 000 (+21 %) | 201 000 → 233 000 (+16 %) |
| Wohnquartier Gunzwil | 327 000 → 423 000 (+29 %) | 191 000 → 254 000 (+33 %) |
| Neudorf | 286 000 → 411 000 (+44 %) | 137 000 → 238 000 (+74 %) |

- Die Zahl der Zeichenaufrufe bleibt etwa gleich.
- Auf dem Handy reichen Sträucher, Pools und Spielgeräte nur 260 m weit, auf dem Desktop 380 m.
- Die Bildrate auf echten Geräten ist weiterhin nicht gemessen.

### Tests mit gemessenen Grundrissen (9.12.2026)

**Prüfung** (`ort/test/pruefung.js`; die Prüfwände in `ort/test/waende.json` liegen jetzt auf der Grundrisswand):

| | Desktop | Handy (Touch) |
|---|---|---|
| Wegpunkte erreicht | 2 von 2 | 2 von 2 |
| Kollisionen | 0 | 0 |
| grösste Abweichung von der Fahrbahnachse | 4,78 m | 1,41 m |
| Seitenfehler | 0 | 0 |
| Dreiecke an der Fläcke (vorher → jetzt) | 463 000 → 492 000 (+6 %) | 236 000 → 252 000 (+7 %) |
| Bildrate Software-Grafik (vorher → jetzt) | 2,9 → 2,8 | 12,1 → 10,3 |

- **Gehprobe:** Die Figur bleibt an 8 Wänden 0,42 m davor stehen, an Fläcke 18 0,53 m. Jede Wand blockiert, und 1,2 m davor ist frei.
- **Doppelte Geometrie:** keine.
  - Bei Fläcke 18 lag zuerst ein Stirnbrett in der Wandebene, wo das Dach nicht vorsteht (18 Rasterzellen).
  - Das Brett sitzt jetzt 2 cm vor der Dachkante. Die Desktop-Prüfung danach (`NUR_WAENDE=1`) zeigt 0 doppelte Zellen.
- **Gefundene und behobene Fehler:**
  - Eine Achsenliste mit einem Eintrag wurde als Zahl gelesen. Das ergab Fenster mit ungültiger Lage (NaN).
  - Beim fernen Aufbau galten die Kollisionswände der Dachkante. Jetzt gilt in jeder Detailstufe der Grundriss.
- **Abweichung von der Fahrbahnachse:** 4,78 m auf dem Desktop bei 2,8 Bildern/s. Kollisionen gab es keine. Bei so wenigen Bildern pro Sekunde lenkt das Testprogramm grob nach.

### Tests mit Nebenbauten und Solarmodulen (9.12.2026)

| | Desktop | Handy (Touch) |
|---|---|---|
| Wegpunkte erreicht | 2 von 2 | 2 von 2 |
| Kollisionen | 0 | 0 |
| Prüfwände blockiert, davor frei | 9 von 9 | 9 von 9 |
| doppelte Geometrie | keine | keine |
| Seitenfehler | 0 | 0 |
| Dreiecke an der Fläcke | 470 000 | 252 000 |

- **Bildrate:** Die Testmaschine wurde vor diesem Lauf neu gestartet und ist langsamer: 1,5 Bilder/s auf dem Desktop, 6,4 auf dem Handy.
  - Gegenprobe auf derselben Maschine (`fpsab.js`, je 15 s, Kamera fest): Fläcke 1,40 (alt) zu 1,42 (neu), Chappelhof 1,83 zu 1,81 Bilder/s. Die Änderungen kosten also keine messbare Bildrate.
- **Gehprobe Desktop:** Bei 1,5 Bildern/s erreicht die Figur in 20 s nicht jede Wand. Sie steht 0,42 bis 0,91 m davor. Auf dem Handy steht sie überall bei 0,42 m.

### Tests nach Haustechnik, Glas, Ziegeln, Strassenmöblierung und Autos (9.12.2026)

| | Desktop | Handy (Touch) |
|---|---|---|
| Wegpunkte erreicht | 2 von 2 | 2 von 2 |
| Kollisionen | 0 | 0 |
| Prüfwände blockiert, davor frei | 9 von 9 | 9 von 9 (alle bei 0,42 m) |
| doppelte Geometrie | keine | keine |
| Seitenfehler | 0 | 0 |
| Dreiecke an der Fläcke | 482 000 | 265 000 (+5 %) |
| Bilder/s (Software-Grafik, langsame Testmaschine) | 1,5 | 6,6 |

**Darstellung ohne Daten, nur genähert:**
- Autos: Die Karosserie ist aus einer Seitenansicht extrudiert, mit gerundeten Kanten, Fensterband, Dach und B-Säule. Es gibt keine Modelle bestimmter Marken.
- Wandfuss: Ein 85 cm breiter, auslaufender Schatten auf dem Boden (Umgebungsverdeckung). Er liegt nicht vor Brandmauern und Stufenwänden.

### Tests nach Boden-Feinstruktur und gemessenen Kaminen (9.12.2026)

| | Desktop | Handy (Touch) |
|---|---|---|
| Wegpunkte erreicht | 2 von 2 | 2 von 2 |
| Kollisionen | 0 | 0 |
| grösste Abweichung von der Fahrbahnachse | 1,40 m | 0,89 m |
| Prüfwände blockiert, davor frei | 9 von 9 (Figur 0,42 bis 1,29 m davor) | 9 von 9 (alle bei 0,42 m) |
| doppelte Geometrie | keine | keine |
| Seitenfehler | 0 | 0 |
| Dreiecke an der Fläcke | 498 000 (+3 %) | 285 000 (+8 %) |
| Bilder/s (Software-Grafik, langsame Testmaschine) | 1,4 | 6,1 |

- **Abstand der Figur zur Wand:** Das Spiel rechnet höchstens 0,05 s je Bild. Bei 1,4 Bildern/s läuft es daher in Zeitlupe, und die Figur erreichte die Wand in den festen 20 s der Gehprobe nicht ganz (bis 1,29 m davor). Die Gehprobe läuft jetzt, bis die Figur steht. Wiederholung Desktop (`pruefung_desktop_waende.json`): an allen 9 Wänden 0,42 m, Wand blockiert, davor frei, keine doppelte Geometrie, 0 Seitenfehler. Auf dem Handy waren es schon vorher überall 0,42 m.
- **Bildvergleich vorher/nachher** (freie Kamera über Fläcke, Chappelhof, Neudorf): Die Kamine stehen an der gemessenen Stelle, oft zwei je Dach.
- **Nach der lagekorrigierten Dachtextur** (`pruefung_desktop_dach.json`, `pruefung_handy_dach.json`): Desktop und Handy je Wegpunkte 2 von 2, 0 Kollisionen, 9 von 9 Prüfwänden bei 0,42 m, keine doppelte Geometrie, 0 Seitenfehler. Grösste Abweichung von der Fahrbahnachse: Desktop 1,81 m (vorher 1,27 bis 1,48 m), Handy 0,95 m. Gegenprobe auf derselben Maschine, nur Testfahrt (`pruefung_desktop_ab_*.json`): Stand mit lagekorrigierter Dachtextur 2,27 m und 1,86 m, früherer Stand ohne Korrektur 1,83 m. Die Spitzen liegen je Lauf an anderer Stelle (Luzernerstrasse, Kurve der Fläcke). Die Abweichung streut also von Lauf zu Lauf; bei 1,5 Bildern/s lenkt die Testfahrt in groben Schritten. Eine Verschlechterung durch die Dachtextur zeigt sich nicht. Dreiecke: Desktop 498 000, Handy 281 000.
- **Nach der Modullage aus dem Luftbild** (Handy, `pruefung_handy_solar.json`): Wegpunkte 2 von 2, 0 Kollisionen, grösste Abweichung von der Fahrbahnachse 0,93 m, 9 von 9 Prüfwänden bei 0,42 m, keine doppelte Geometrie, 0 Seitenfehler, 288 000 Dreiecke, 6,6 Bilder/s.
- **Nach den Kaminen der übrigen Gemeinde** (Handy, `pruefung_handy_kamine.json`): Wegpunkte 2 von 2, 0 Kollisionen, grösste Abweichung von der Fahrbahnachse 0,99 m, 9 von 9 Prüfwänden bei 0,42 m, keine doppelte Geometrie, 0 Seitenfehler, 277 000 Dreiecke, 6,2 Bilder/s.

## Vorschau (lokal, ohne Deployment)

```
node pilot/test/vorschau.js            # Desktop, öffnet bei der Fläcke
node pilot/test/vorschau.js handy      # iPhone-Ansicht
node ort/test/pruefung.js desktop      # Fahrt, Gehprobe, doppelte Geometrie, Zeichenaufwand
node ort/test/pruefung.js handy        # dasselbe mit simuliertem Touch-Joystick
```
