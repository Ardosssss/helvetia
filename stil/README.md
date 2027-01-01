# Ortsbild: wie die Häuser in jedem Ort aussehen

Die Gebäudeformen (Grundriss, Höhe, Dach) kommen aus den Messdaten von swisstopo, die Gebäudeart und die Stockwerke
aus dem Gebäuderegister. **Wie die Wände aussehen** – Farbe, Fensterläden, Material, Fassadenart – steht in diesem Ordner.
Jede Datei beschreibt einen Kanton (`kantone/`) oder einen Ort (`orte/`). Das Spiel sucht für jedes Haus das genauste
passende Profil:

1. **Wahrzeichen**: ein bestimmtes Gebäude (Koordinate liegt auf dem Gebäude) – zum Beispiel die Stiftskirche Beromünster.
   Kirchen und Kapellen ohne eigenes Wahrzeichen werden automatisch erkannt (`stil/auto/kirchen.json`) und weiss als Kirche gezeichnet
2. **Bereich** in einer Ortsdatei (Kreis um eine Koordinate) – zum Beispiel die Altstadt von Biel
3. **Bereich** in einer Kantonsdatei – zum Beispiel das Berner Oberland (gilt nur innerhalb des eigenen Kantons, auch wenn der Kreis über die Grenze reicht)
4. **Kanton** – alle übrigen Häuser im Kanton
5. sonst die Grundeinstellung des Spiels

Ergänzen: Datei kopieren (`vorlage.json`), ausfüllen, dann `python3 pipeline/stil.py` (prüft alles und schreibt
`media/stil.json`), danach `python3 pipeline/palaeste.py` (ergänzt die weiteren Gebäudeteile von Burgen und Prunkbauten), `./build.sh`, einchecken. Unbekannte Werte meldet `stil.py` mit Zeilenangabe.

## Aufbau einer Datei

```json
{
  "id": "beromuenster",                 // eindeutig, klein, ohne Umlaute
  "name": "Beromünster",
  "kanton": "LU",                       // Kantonskürzel
  "profil": { ... },                    // nur in Kantonsdateien: gilt für den ganzen Kanton
  "bereiche": [                         // Kreise mit eigenem Aussehen (kleinster Kreis gewinnt)
    { "id": "beromuenster_flecken", "name": "Flecken Beromünster",
      "mitte": [47.2061, 8.1921], "radius": 350,     // Breite, Länge (WGS84), Radius in Metern
      ... Profilfelder ... }
  ],
  "wahrzeichen": [ ... ],               // einzelne Gebäude
  "quellen": ["https://..."]            // woher die Angaben stammen
}
```

### Profilfelder (für `profil` und jeden Bereich)

| Feld | Inhalt |
|---|---|
| `wand` | Liste von Wandfarben als `#rrggbb`, häufigste zuerst (4–10 Farben): vordere Farben kommen im Spiel öfter vor. Bei Holz/Stein-Fassaden die Grundfarbe des Materials |
| `laeden` | Farben der Fensterläden (1–4), z. B. `#4f6b4a` grün, `#7a8a96` grau-blau, `#8b2e24` rot |
| `dach` | Dachfarben aus der Ferne (3–6), z. B. Ziegelrot `#8a4a35`, Eternit-Grau `#7d8286` |
| `fassaden` | welche Fassadenart je Gebäudeart verwendet wird (siehe unten); fehlende Einträge erben vom umfassenden Profil. Statt eines Werts geht auch eine Liste, z. B. `"holzhaus": ["holz_hell", "holz_hell", "putz"]`: dann wählt das Spiel je Haus eine davon (doppelt genannt = doppelt so häufig) |
| `merkmale` | kurze Stichworte zum Ortsbild (für Menschen, das Spiel liest sie nicht) |
| `holz`, `stein` | (freiwillig) eigene Farben für Holz- bzw. Steinfassaden. Ohne diese Listen sortiert `stil.py` die `wand`-Farben selbst: dunkle Brauntöne gelten als Holz, gedeckte mittlere Töne als Stein **und** Verputz, alles andere als Verputz |

`fassaden` hat diese Schlüssel (die Gebäudeart kommt aus dem Gebäuderegister):

| Schlüssel | Gebäude |
|---|---|
| `altes_wohnhaus` | Wohnhaus vor 1960 |
| `altstadt` | Altstadthaus, historisches Gebäude, Kirche (ohne eigenes Wahrzeichen) |
| `holzhaus` | Holzhaus, Bauernhaus, Chalet |
| `modernes_haus` | Wohnhaus ab etwa 1996 |
| `wohnblock` | Mehrfamilienhaus 1960–1995 |
| `buero` | Büro, Geschäft, Schule, Spital |
| `industrie` | Industrie, Lager, Garage |
| `scheune` | Scheune, Stall, Landwirtschaft |

### Fassadenarten (Werte für `fassaden` und `wahrzeichen[].fassade`)

| Wert | Aussehen |
|---|---|
| `putz` | verputztes Wohnhaus mit hölzernen Fensterläden |
| `putz_glatt` | verputzt, ohne Läden, einfache Fenster (städtisch, 1920–1970) |
| `altstadt` | schmales Altstadthaus, viele Fenster mit Steingewänden, farbiger Verputz, Laden im Erdgeschoss |
| `altstadt_laeden` | wie `altstadt` (Laden im Erdgeschoss, Fenster mit Steingewänden), zusätzlich mit Fensterläden in der Farbe `laeden` – für Häuserzeilen wie den Fläcke Beromünster |
| `bemalt` | Altstadthaus mit Fassadenmalerei, Ornamentbändern und Erkern (Luzern, Schaffhausen, Stein am Rhein) |
| `laube` | Laubengänge (Arkaden) im Erdgeschoss, darüber Sandstein oder Verputz (Bern, Thun, Burgdorf, Freiburg, Murten) |
| `sandstein` | Sandstein-Quader, grau-grün bis gelblich (Bern, Freiburg) |
| `kalkstein` | heller oder gelber Kalkstein in Quadern (Neuenburg «pierre jaune», Solothurn weiss, Jura) |
| `riegel` | Riegelbau/Fachwerk: weisser Verputz, rote oder braune Balken (Zürich, Thurgau, Schaffhausen, Aargau) |
| `chalet` | Chalet: gemauerter Sockel, Obergeschosse aus Holz mit Zierfriesen und Laube (Berner Oberland, Waadtländer Alpen) |
| `holz_hell` | helles Holz, Bauernhaus des Mittellands (Emmental, Luzerner Landschaft) |
| `holz_dunkel` | dunkles, sonnenverbranntes Lärchenholz (Wallis, Bergdörfer) |
| `schindel` | Holzschindeln, oft farbig gestrichen, Fensterreihen (Appenzell, Toggenburg, Entlebuch) |
| `engadin` | dicke weisse Mauern, kleine trichterförmige Fenster, Sgraffito-Verzierungen (Engadin, Graubünden) |
| `stein` | Bruchstein/Natursteinmauer (Tessiner Rustico, Walliser Steinhaus); bei Wahrzeichen ohne `laeden` ohne Fensterläden |
| `burg` | Bruchsteinmauer mit wenigen Scharten und kleinen Fenstern, ohne Läden (Burgen, Wehrtürme, Stadtmauern, Steinkirchen); gesetzt mit `pipeline/burgen.py` |
| `mediterran` | farbiger Verputz (Ocker, Rosa, Gelb) mit grünen Läden und Loggien (Tessin) |
| `romand` | heller beiger Verputz, graue oder weisse Läden, Steingewände (Westschweiz) |
| `gruenderzeit` | Stadthaus um 1900, 4–6 Geschosse, Stuck, Gesimse, Balkone (Zürich, Basel, Genf, Bern) |
| `hotel` | Grandhotel der Belle Époque: hell, viele Fenster, Balkone, Mittelrisalit (Interlaken, Luzern, Montreux) |
| `kirche` | Kirche: glatter Verputz, hohe Rundbogenfenster |
| `dom` | steinerne Kirche, gotisch oder neugotisch: Quader, Strebepfeiler, hohe Spitzbogenfenster mit Masswerk, Portal an der Westfront (`src/dom.js`); gesetzt mit `pipeline/steinkirchen.py` |
| `dom_rund` | steinerne Kirche, romanisch, barock oder neuromanisch: Quader, Lisenen, Rundbogenfenster, Portal (`src/dom.js`) |
| `palast` | Prunkbau aus Haustein (Neurenaissance, Klassizismus, Barock, Neubarock: Parlament, Hochschule, Museum, Theater, Gericht, Hauptpost, Bahnhof): Erdgeschoss aus Bossenquadern mit Bogenfenstern, hohe Geschosse mit Giebel- und Bogenfenstern, Pilaster, Kranzgesims, Portale (`src/palast.js`); gesetzt mit `pipeline/palaeste.py` |
| `burg_kranz`, `burg_ziegel` | wie `burg`, mit Gusserkerkranz unter dem Dach (Chillon); `burg_ziegel` aus Backstein (Vufflens) |
| `wohnblock` | Wohnblock 1960–1990 (Foto-Textur) |
| `buero` | Büro- und Geschäftshaus (Foto-Textur) |
| `industrie` | Industrie und Lager (Foto-Textur) |
| `modern` | modernes Haus: glatter heller Verputz, grosse Fenster ohne Läden |
| `scheune` | Holzscheune mit Tenntor |
| `backstein` | Backstein/Klinker mit hellen Fugen und Stürzen aus hochkant gestellten Steinen (Industriebauten, Bauten der 1920er/30er, «Rotes Biel»); Farbe aus `wand` des Wahrzeichens, sonst Ziegelrot |
| `riegel_dunkel` | wie `riegel`, aber mit schwarzbraunen Balken (Thurgau, Teile von Zürich und St. Gallen) |
| `schindel_holz` | wie `schindel`, aber naturbraune, verwitterte Holzschindeln (Farbe aus `holz`; Glarus, Toggenburg, Entlebuch) |
| `fabrik` | historische Fabrik-, Kraftwerks- oder Werkhalle: verputzt, grosse Stichbogenfenster mit Eisensprossen, Tor im Erdgeschoss |

### Wahrzeichen

```json
{ "name": "Stiftskirche St. Michael", "lat": 47.20592, "lon": 8.19018,   // Punkt AUF dem Gebäude
  "kgs": 3637,                          // Nummer im Kulturgüterinventar, falls vorhanden
  "fassade": "kirche", "wand": "#f1eee7", "laeden": null, "dach": "#7a4a3a",
  "sockel": null,                       // freiwillig: eigene Farbe des Erdgeschosses, z. B. "#b0afaa" für einen grauen Ladensockel
  "notiz": "weiss verputzt, Turm mit rotem Spitzhelm",
  "foto": "https://commons.wikimedia.org/wiki/File:...",   // Referenzbild
  "sicherheit": "hoch" }               // hoch | mittel | tief: wie sicher die Angaben sind
```

Die Koordinate muss auf dem Dach des gemeinten Gebäudes liegen. `stil.py` sucht im Umkreis von 25 m das passende
Gebäude und meldet Wahrzeichen, die auf keinem Gebäude liegen.

Liegt die Koordinate am Hausrand (amtliche Adresse, Eingang), kann das kleinste umschliessende Rechteck zum Nachbarhaus gehören.
Dann hilft das freiwillige Feld `"haus": [lat, lon]` mit einem Punkt sicher im richtigen Haus, z. B. dem GWR-Gebäudepunkt, und
`"haus_quelle"` als Beleg. `stil.py` nimmt dafür das kleinste Spielhaus, dessen Grundriss (konvexe Hülle) den Punkt enthält.

Was die Felder im Spiel bewirken:

- `wand` färbt die Obergeschosse und – ohne `sockel` – auch das Erdgeschoss. `sockel` gibt dem Erdgeschoss (die untersten gut 3 m)
  eine eigene Farbe; Schaufenster und Türen behalten ihre Farbe. Aus grosser Entfernung zeigt das Spiel nur die Wandfarbe.
- `laeden` ist nur bei Fassadenarten mit Fensterläden sichtbar: `putz`, `altstadt_laeden`, `riegel`, `riegel_dunkel`, `chalet`,
  `holz_hell`, `stein`, `kalkstein`, `mediterran`, `romand`. Die Farbe wird auf eine von 13 festen Ladenfarben gerundet.
- `dach` wirkt nur bei Gebäuden ohne gemessene Dachfarbe und ohne Luftbild – in den Orten also praktisch nie: dort zeigen
  die Dächer das echte Luftbild. Ein Gebäude hat genau eine Dachfarbe; Turm und Schiff einer Kirche lassen sich nicht getrennt färben.
- `"fassade": null` (mit `name`) trägt nur den Namen in die Ortsanzeige ein; das Aussehen bleibt beim Ortsprofil. Das ist für Gebäude
  gedacht, deren Adresse belegt ist, deren Aussehen aber nicht (z. B. Lindengarage Gunzwil). Nicht auf oder direkt neben Kirchen
  verwenden: im Umkreis von 12 m um ein Wahrzeichen entfällt die automatische Kirchenerkennung.

## Kleinobjekte: Brunnen, Skulpturen, Kreuze, Steine (`stil/objekte/*.json`)

Brunnen, Trinkbrunnen, Skulpturen, Statuen, Denkmäler, Gedenksteine, Findlinge, Wegkreuze, Bildstöcke, Grenz- und Meilensteine,
Gipfelkreuze, Fahnenmasten, Uhren, Obelisken, Säulen, Stelen und Wasserräder kommen zuerst aus OpenStreetMap
(`python3 pipeline/objekte.py`, Ergebnis `o/{ix}_{iz}.json` je Detailregion). Im Spiel wird jedes Objekt aus einfachen
Körpern gebaut. Brunnen plätschern, und benannte Objekte erscheinen in der Ortsanzeige.

Was in OpenStreetMap fehlt oder ungenau ist, wird in `stil/objekte/<gebiet>.json` gepflegt:

```json
{ "objekte": [
  { "typ": "brunnen", "name": "Scholbrunnen", "lat": 47.206201, "lon": 8.190903, "osm": "n2870556762",
    "form": "trog_achteck", "material": "stein", "farbe": "#b9ad96", "farbe2": "#5e5136", "hoehe": 2.4, "laenge": 3.2, "breite": 1.4,
    "richtung": 30, "figur": "statue", "lage_genau": true,
    "quellen": ["https://…"], "sicherheit": "mittel" } ] }
```

- Zuordnung: über `osm` (Kennung wie `n123`, `w456`) oder, wenn diese fehlt, über die Lage (gleicher Typ im Umkreis von 6 m).
  Ohne Treffer wird das Objekt neu hinzugefügt. `lage_genau: true` verschiebt ein OSM-Objekt auf die gepflegte Koordinate.
- `typ`: brunnen, trinkbrunnen, skulptur, statue, denkmal, gedenkstein, gedenktafel (nur Name, kein Körper), wegkreuz, bildstock,
  grenzstein, meilenstein, findling, kreuz, fahnenmast, uhr, obelisk, saeule, stele, wasserrad, kirche (nur Glockenstandort).
- `form` (Brunnen): `trog_rechteck` (Standard), `trog_achteck`, `trog_rund`, `schale`, `stein_block`, `trinkbrunnen`, `modern`.
- `figur` (Brunnen mit Figur auf dem Stock, Statue): beliebiger Text; bei Statuen ergibt `buste` eine Büste statt einer stehenden Figur.
- Masse in Metern: `hoehe` (Brunnenstock oder Gesamthöhe), `laenge`/`breite` (Trog). `richtung` in Grad, sonst nach der nächsten Strasse.
- `farbe` ist die Hauptfarbe (Stein, Holz, Metall), `farbe2` die Figur (Brunnen, Säule) bzw. der Sockel (Statue); ohne Farbe gilt `material`.
- Figurenbrunnen (achteckig/rund): `farbe_stock` färbt die Säule (z. B. weinrot), `farbe_kapitell` Kapitell und Ringe (Vergoldung),
  `stufe` (Höhe in m) legt eine flache Plattform unter das Becken (`farbe_stufe`), `farbe_kopf` den Kopf der Figur.
  Farben, die nur nach übereinstimmender Beschreibung genähert sind, tragen `"naeherung": true`.
- Kirchen (`typ: kirche`) haben keinen Körper; mit `glocken` (Anzahl) und `schlagton` (Hz der grössten Glocke) lässt sich
  das Geläut für die Geräusche festlegen. Ohne Angabe richtet es sich nach Grösse und Art des Gebäudes.
- Wie bei den Fassaden gilt: nur belegte Angaben eintragen und die Fundstelle in `quellen` nennen.

Zusätzlich übernimmt `objekte.py` die Wegbegleiter des Bundesinventars der historischen Verkehrswege (IVS, ASTRA, Inventarkarte 2016;
Geodaten des Bundes, frei nutzbar mit Quellenangabe) aus `data/ivs_wegbegleiter_ch.json`: Wegkreuze, Bildstöcke, Distanz- und
Grenzsteine. Ihre Lage ist nur auf einige Meter genau; das Spiel stellt sie deshalb an den Rand des nächsten Wegs. Liegt ein
OSM-Objekt derselben Art näher als 35 m, gilt OSM; ein gepflegter Eintrag in `stil/objekte` ersetzt die IVS-Lage.
Rechercheergebnisse werden mit `python3 pipeline/recherche_objekte.py <gebiet> <orte> [--teilen=…]` zu `stil/objekte/<gebiet>.json`
zusammengeführt (Doppelte zusammengefasst, OSM-Abgleich, nicht mehr vorhandene Objekte weggelassen).

## Geräusche

Die Klanglandschaft (`src/klang.js`) wird vollständig im Browser erzeugt, ohne Tondateien. Was zu hören ist, folgt dem Ort:
- Höhe über Meer: Alpen mit Wind, Alpendohlen, Murmeltieren und Kuhglocken.
- Echte Bäume: Wald mit Buchfink, Zaunkönig, Specht und nachts dem Waldkauz.
- Gebäudedichte: Dorf und Stadt mit Spatzen, Amseln, Hausrotschwanz und Mauerseglern.
- Wasser: Wellen am See, Fluss, Bach, Frösche.
- Autobahnen und die Autos des Spielverkehrs.
- Brunnen aus `o/`.
- Kirchen aus `o/` und den Wahrzeichen: Stundenschlag zur vollen Spielstunde, Läuten um 6, 11 und 19 Uhr.
- Tageszeit: Morgenchor, Heuschrecken am Tag, Grillen am Abend.

Die Taste TON schaltet alles ab.

## Werkzeuge

| Befehl | Zweck |
|---|---|
| `python3 pipeline/stil.py` | alle Dateien prüfen, Wahrzeichen auf Spielgebäude setzen, `media/stil.json` schreiben. Zeigt, was sich gegenüber dem bisherigen Ergebnis ändert. Fehlen die Gebäudedaten (Ordner `r/`), so dass Wahrzeichen wegfielen, wird nichts überschrieben |
| `python3 pipeline/stil.py --probe` | dasselbe als Probelauf: nur vergleichen, nichts schreiben |
| `python3 pipeline/ref.py gebaeude <lat> <lon>` | welches Spielgebäude liegt an einer Koordinate (Grösse, Höhe, Art) |
| `python3 pipeline/ref.py pruefe <datei>` | eine einzelne Datei prüfen |
| `python3 pipeline/ref.py kgs <Gemeinde>` | Kulturgüter des Bundes mit Koordinaten (Kandidaten für Wahrzeichen) |
| `python3 pipeline/ref.py bild "File:…"` / `geo` / `nahe` / `wiki` / `seite` | freie Referenzfotos und Texte laden (gedrosselt, nach den Regeln von Wikimedia) |
| `python3 pipeline/kantone.py` | Kantonsraster `media/kantone.png` aus swissBOUNDARIES3D |
| `python3 pipeline/kirchen.py` | Kirchen und Kapellen aus OpenStreetMap erkennen → `stil/auto/kirchen.json`: sie bekommen automatisch die Fassade `kirche` (weiss), ausser ein Wahrzeichen sagt etwas anderes |
| `python3 pipeline/osm_farben.py` | Fassadenfarben aus OpenStreetMap (`building:colour`, bei Holz/Riegel/Backstein/Stein auch `building:material`; Gebäude nur mit einem dieser Materialien bekommen nur die Fassadenart) → `stil/auto/osm_farben.json`: unterste Stufe, nur wo kein Wahrzeichen und keine Kirche ist; gedeckte Farben, ohne Namen in der Ortsanzeige. Farben genähert, Sicherheit «tief» |

Im Spiel zeigt die Ortsanzeige oben links den Namen eines erkannten Wahrzeichens, wenn man davor steht.

## Quellen und Rechte

Nur Angaben (Farben, Materialien, Fassadenart) werden übernommen, keine fremden Bilder als Textur. Referenzfotos stammen
aus Wikimedia Commons (freie Lizenzen), dem Kulturgüterinventar des Bundes (BABS) sowie den Webseiten von Gemeinden und
Tourismus; die Fundstellen stehen in `quellen` und `foto`. Fotos aus Google Maps/Street View werden nicht verwendet.
