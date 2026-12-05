# Ansichten Beromünster / Gunzwil / Neudorf (Stand: 5. Dezember 2026)

Dieses Dokument trennt gesichtete Referenzen von offenen Ansichten. Die Links sind Referenzen zum Nachmodellieren; keine Fotos werden als Spiel-Assets übernommen.

| Ort | Adresse | Was fehlt | Heutiger Eintrag |
|---|---|---|---|
| Beromünster | Fläcke 5/7, 9, 11 | Aktuelles, eindeutig adressierbares Foto für Nr. 5–11. Fischer 13 und LUKB 15 sind umgesetzt (siehe unten). | wand #cfc6b0 / #e0c873 / #dcdad4, alle «tief» |
| Gunzwil | Hauptstrasse 1–19 (ehemaliges Kreuz, Mühle), Hauptstrasse 100 (Lindengarage), Dorfstrasse 3–40 | jedes Strassenfoto | Kreuz: putz #f2efe7, grüne Läden (angenommen, unverändert); Lindengarage: nur Name |
| Neudorf | Restaurant Flüüger (Flugplatz) | Aussenfoto | modern #e4e0d6 (angenommen) |
| Neudorf | Kirche St. Agatha | Rote Turmhaube ist im Spiel nicht getrennt darstellbar (siehe unten) | Turm und Schiff weiss, Dach aus dem Luftbild; `dach` #70564f ohne Wirkung |

Referenzen zum manuellen Ansehen: beromuenster.ch/de/unternehmensverzeichnis, conditorei-fischer.ch/beromuenster, flüger.ch (xn--flger-lvaa.ch), michelnews.ch (Kirchturm), fotodok.swiss (nur historisch).

## Betriebe mit geprüfter Adresse (Quelle: Gemeindeverzeichnis beromuenster.ch/de/unternehmensverzeichnis), Aussenbild noch nicht gesehen
| Ort | Betrieb | Adresse | Stand |
|---|---|---|---|
| Beromünster | Conditorei Fischer | Fläcke 13 | In Strassenfoto anhand der Beschriftung identifiziert: ziegelrote obere Fassade, graublaue Läden, graues Erdgeschoss. Aufnahmedatum offen. |
| Beromünster | FläckeKafi Rosengarten | Fläcke 3 | Farbe im Spiel belegt (Commons 2020-06-02) |
| Beromünster | Hotel Hirschen | Hirschenplatz 1 | Farbe im Spiel belegt (Commons 2011) |
| Beromünster | Fläcke-Chäsi GmbH | Aargauerstrasse 4 (nicht am Fläcke) | kein Aussenbild |
| Gunzwil | Restaurant Chommle | Chommle 1 | Historische Ansicht gesichtet; heutige Farbe nicht belegt. |
| Gunzwil | Lindengarage / KOBE Carrosserie / Galliker Bedachungen / Meyer Ofenbau | Hauptstr. 100 / 4 / 5, Dorfstr. 46 | Nr. 100 laut [Lindengarage](https://lindengarage.ch/impressum.php), nicht 10. Aussenansicht offen. |
| Gunzwil | Ehemaliges Restaurant Kreuz / Mühle | Hauptstr. 19 / 17 | Historischer Name Kreuz belegt, heutige Beschriftung und beide Fassaden offen. |
| Neudorf | Restaurant Flüüger | Moos 3 | kein Aussenbild |
| Neudorf | Frey Bäckerei | Luzernerstrasse 24 | kein Aussenbild |
| Neudorf | Landgasthof Gormund | Gormund 2 | kein Aussenbild |
| Neudorf | Amrein Schreinerei / Garage Erni / Volg | Luzernerstr. 33 / 54, Weierweg 2 | kein Aussenbild |

Die vorige Claude-Sitzung konnte externe Bildseiten nicht laden. Der Abgleich unten hält deshalb die Bildbeobachtungen direkt als Text fest.

## Gesichtet und direkt umsetzbar

- **Beromünster, Fläcke 13 und 15:** Das [Strassenfoto vom Brunnen](https://gemeinde-schweiz.ch/kanton-luzern/beromuenster/) zeigt Fischer (Schriftzug) mit ziegelroter Fassade, graublauen Läden und grauem Sockel. Links im Bild stehen hellere Fassaden; ihnen hier keine Hausnummer zuweisen. Rechts im Bild ist die LUKB erkennbar: gedämpft grünlich/blaugrauer Oberbau, dunkelgrüne bis blaugrüne Läden und graues Erdgeschoss. Die [LUKB bestätigt Fläcke 15](https://www.lukb.ch/ueber-uns/kontakt/standorte/beromuenster). In `stil/orte/beromuenster.json` ist Nr. 15 noch hellgrau-weiss. Als ersten sichtbaren Test den Oberbau und die Läden angleichen, den grauen Sockel getrennt halten, wenn der bestehende Renderer das kann. Foto-Aufnahmedatum unbekannt; keine exakten Farbcodes aus dem Foto behaupten.
- **Gunzwil, ehemaliges Kreuz:** [Älterer Restaurantführer](https://www.o-io.ch/wp-content/uploads/RestaurantsBerom%C3%BCnsterGunzwil.pdf) bestätigt Hauptstrasse 19. Die [Gemeindemitteilung zur Umnutzung des Erdgeschosses](https://www.beromuenster.ch/de/Beromuenster-aktuell/Archiv/2022/04-Beromuenster-aktuell-August-2022.pdf#page=2) und das [Unterkunftsangebot von 2025](https://good-bed.ch/files/Preisliste20252.pdf#page=17) rechtfertigen den historischen Namen, nicht ein aktives Restaurant oder ein heutiges Schild. Mühle Nr. 17: [Pfarrblatt März 2022](https://de.readkong.com/page/pfarreiblatt-03-2022-1-marz-bis-31-marz-pastoralraum-2909098). Keine Farbänderung an beiden Gebäuden.
- **Gunzwil, Chommle 1:** Die [Ansichtskarte](https://www.ricardo.ch/de/a/restaurant-chommle-gunzwil-1282058870/) zeigt eine auffällige steile Dachfläche mit rotbraunen Ziegeln und darin sitzenden Fenstern, eine gelbe Giebelfront und einen niedrigen Terrassenanbau. Die Karte ist undatiert. Das auf der [Betreiberseite](https://www.chommle.ch/) verlinkte Biker-Treff-Bild ist ein Veranstaltungsplakat, kein Fassadenfoto. Es bestätigt die Farben nicht. Die markante Form erst mit neuerer Aussenaufnahme für den heutigen Stand übernehmen.
- **Neudorf, St. Agatha:** Auf dem [Foto nach der Renovation, 1. Dezember 2025](https://michelnews.ch/news/der-kirchturm-erstrahlt-im-neuen-glanz) sind der weisse Turm, graue Eckquader, das grosse Zifferblatt und die rote Turmhaube klar zu erkennen. Das lange Kirchenschiff hat dagegen ein braunes Ziegeldach. Die aktuelle Stilauflösung bietet eine Dachfarbe pro Wahrzeichen. Nicht das ganze Kirchendach rot färben. Vor einer Änderung prüfen, ob Turm und Kirchenschiff getrennt gerendert werden.
- **Neudorf, Flüüger und Gormund:** Die [Terrassenansicht des Flüüger](https://corestaurant.ch/de/Switzerland/restaurant/restaurant-flueueger-neudorf-3641) hilft bei der Lage an der Piste, nicht bei der Fassadenfarbe. Eine [Aussenansicht des Gormund](https://www.krimi.ch/locations/gormund) stützt die helle Fassade mit Ziegeldächern; zunächst keine Änderung nötig.

## Umgesetzt und getestet (5. Dezember 2026, Branch `claude/darstellung-bero-gunzwil`)

Kein Merge, kein Deployment, kein Upload. Die Live-Seite ist unverändert.

- **Fläcke 13, Conditorei Fischer:** ziegelrote Obergeschosse (Wert #b0583e unverändert), graublaue Fensterläden (#6f8796), graues Erdgeschoss (#b0afaa), Sicherheit «mittel».
- **Fläcke 15, LUKB:** gedämpft grünlich-blaugrauer Oberbau (#9db0ac), dunkelgrüne Läden (#3f5a3a), graues Erdgeschoss (#b0afaa), Sicherheit «mittel». Der Punkt liegt neu bei 47.206277 / 8.191957: gleiches Gebäude, aber 1.95 m statt 1.0 m Abstand zum Rechteck von Nr. 13.
- Alle Farbwerte sind **Näherungen nach der Bildbeschreibung**, nicht aus dem Foto gemessen. So steht es auch in den `notiz`-Feldern.
- **Renderer:** Die bisherige Fassadenart `altstadt` zeichnet keine Fensterläden und kein andersfarbiges Erdgeschoss. Neu gibt es die Fassadenart `altstadt_laeden` (wie `altstadt`, mit Läden) und das freiwillige Wahrzeichen-Feld `sockel` (Farbe des Erdgeschosses). Beides ist in `stil/README.md` beschrieben.
- **Gebäudezuordnung:** Gebäuderegister (Eingang und Gebäudepunkt), OSM-Umriss mit Hausnummer und Geschosszahl bestätigen: der Eintrag Fischer trifft das Haus Fläcke 13, der Eintrag LUKB das Haus Fläcke 15. Kein anderes Wahrzeichen und keine automatisch erkannte Kirche belegt diese Gebäude.
- **Gunzwil:** «Restaurant Kreuz Gunzwil» heisst neu «Ehemaliges Restaurant Kreuz (Hauptstrasse 19)», die Mühle «Mühle Gunzwil (Hauptstrasse 17)». Beide Punkte liegen laut Gebäuderegister («Restaurant Kreuz», «Mühle») auf dem richtigen Gebäude. Farben und Fassaden unverändert, kein Schriftzug. Die Lindengarage (Hauptstrasse 100, Gebäuderegister «Linden Garage») ist neu als Eintrag **nur mit Namen** (`"fassade": null`): der Name erscheint in der Ortsanzeige, das Aussehen bleibt wie bisher.
- **St. Agatha:** keine Farbänderung, nur die Notiz ergänzt (Grund siehe unten).

### Tests

- **Spieltest vom Brunnen** (lokale Daten, `?data=lokal`, gleiche Kamera vorher und nachher): Standort x −2519.6 / z −44081.2 (47.206414, 8.191978; 1.5 m neben dem OSM-Brunnen vor der Trennwand 13|15), Blickrichtung 0.2149 rad, `__g.cam(0.2149, -0.1, 1.5)`, Spielzeit 13.2 Uhr. Ergebnis: Fischer zeigt Läden und graues Erdgeschoss, die LUKB den neuen Oberbau mit Läden. Geänderte Bildpunkte liegen nur auf diesen zwei Fassaden; die Nachbarn Nr. 11 (links) und Nr. 17 (rechts, gelb) sind unverändert. Ein zweiter Blick schräg von Osten entlang der Häuserzeile zeigt dasselbe.
- **Technischer Vergleich** (Spielseite geladen, Stilberechnung für alle Wahrzeichen × 8 Gebäudearten): neuer Code mit alten Daten ergibt in 13 552 von 13 552 Fällen dasselbe wie vorher, ebenso 2883 Punkte ohne Wahrzeichen. Alle 112 bisherigen Fassadenkacheln sind pixelgleich. Mit den neuen Daten ändern sich nur Fischer und LUKB.
- **Stildaten:** `media/stil.json` hat 1695 statt 1694 Wahrzeichen: 1 neu (Lindengarage), 4 geändert (Fischer, LUKB, Kreuz und Mühle nur im Namen), 0 entfallen. Kantone und Bereiche sind unverändert.
- **Gunzwil im Spiel:** Die Ortsanzeige zeigt «Mühle Gunzwil (Hauptstrasse 17)» und «Lindengarage (Hauptstrasse 100)»; das Aussehen der Gebäude ist unverändert.
- **Schutz vor Datenverlust:** `pipeline/stil.py` vergleicht neu mit dem bisherigen Ergebnis und überschreibt `media/stil.json` nicht, wenn Wahrzeichen nur deshalb wegfielen, weil die Gebäudedaten (Ordner `r/`) fehlen. Geprüft in einer Kopie ohne Gebäudedaten: Abbruch, Datei unverändert. `python3 pipeline/stil.py --probe` zeigt die Änderungen, ohne zu schreiben.

## Geprüft und bewusst nicht geändert

- **St. Agatha, rote Turmhaube:** Turm und Schiff sind im Spiel **ein einziges Gebäude** (36.0 × 16.5 m, 28 m hoch; der Turm ist der 6.9 × 6.8 m grosse Teil am Westende). Ein Gebäude hat genau eine Dachfarbe, und in den Orten zeigen die Dächer ohnehin das Luftbild. Das Feld `dach` hat deshalb keine Wirkung. Heute: Wände und Turm weiss, Schiffsdach braun aus dem Luftbild, die Haube ein Gemisch aus dem Luftbild. Eine rote Haube bräuchte eine Renderer-Erweiterung (Farbe nur für Dachflächen oberhalb einer Höhe, hier rund 21 m). Das ist machbar, aber ein Eingriff in die Darstellung aller Gebäude und deshalb nicht Teil dieses Durchgangs. `dach` bleibt braun, nicht rot.
- **Kreuz und Mühle Gunzwil:** Fassadenfarbe und Läden bleiben die bisherigen Annahmen («tief»). Ohne Aussenfoto keine Änderung.
- **Fläcke 5/7, 9, 11:** unverändert «tief».

## Offen

- **Weitere Häuser am Fläcke mit belegten Läden:** 13 Einträge haben die Fassadenart `altstadt` und eine Ladenfarbe, die deshalb nicht gezeichnet wird. Mit Sicherheit «hoch»: Restaurant Sonne (Fläcke 20, weinrot), Hotel Ochsen (18, dunkelgrün), FläckeKafi (3, dunkelrot), Haus zum Dolder (17, grau). «mittel»: Fläcke 22, 16, 12/14, 2, 24/26. «tief»: Geburtshaus Stauffer, Fläcke 5/7, 9, 11. Umstellen auf `altstadt_laeden` ist je Eintrag ein Feld; noch nicht gemacht, weil dieser Durchgang nur Nr. 13 und 15 testen sollte.
- **Notizen «im Spiel ein Gebäude»** bei «Fläcke 5/7» und «Fläcke 12/14» stimmen seit dem Zerlegen der Häuserblöcke nicht mehr: gefärbt wird nur Nr. 5 bzw. Nr. 14; Nr. 7 und Nr. 12 sind eigene Gebäude ohne Eintrag. Farben für Nr. 7 und 12 sind nicht belegt.
- **LUKB:** Die niedrigen Anbauten im Hof gehören zum selben Spielgebäude und werden mitgefärbt; von der Strasse aus sind sie nicht sichtbar.
- **Aufnahmedatum** des Strassenfotos vom Brunnen und genaue Farbtöne von Fischer und LUKB.
- **Aussenfotos:** Fläcke 5–11, Gunzwil Hauptstrasse 17/19/100 und Dorfstrasse, Chommle (heutiger Zustand), Flüüger, Bäckerei Frey.
- Zwei der vier Analyse-Läufe dieses Durchgangs (Gunzwil, St. Agatha) brachen am Nutzungslimit ab. Die Gunzwiler Adressen und die Geometrie von St. Agatha wurden danach direkt aus Gebäuderegister und Spieldaten geprüft.
