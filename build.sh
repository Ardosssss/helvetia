#!/bin/sh
# Baut das Spiel aus src/ zusammen.
#   ./build.sh            -> index.html (eigenstaendige Seite, z. B. fuer GitHub Pages)
#   ./build.sh artifact   -> dist/artifact.html (Fragment fuer ein Claude-Artifact)
cd "$(dirname "$0")"
MV=$(cat modelle/*.glb | sha1sum | cut -c1-10)   # Inhalts-Hash der Modelle für src/mensch.js MODELL_V
body() {
  cat src/head.html
  echo '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.min.js"></script>'
  echo '<script>'; echo '(() => {'
  cat src/a_core.js src/b_world.js src/putz.js src/schau.js src/stil.js src/dom.js src/kirche.js src/palast.js src/bloecke.js src/dach.js src/richten.js src/front.js src/c_zone.js src/asphalt.js src/strassen.js src/pilot.js src/ort.js src/umgebung.js src/bahn.js src/zuege.js src/ampeln.js src/schiffe.js src/leitung.js src/reben.js src/mauern.js src/moebel.js src/freizeit.js src/objekte.js src/mensch.js src/d_ent.js src/sitzende.js src/parken.js src/navigation.js src/ortsfotos.js src/klang.js src/wiese.js src/acker.js src/autobahn.js src/portale.js src/trog.js src/hang.js src/bogen.js src/kreisel.js src/ecken.js src/bruecke.js src/nutzbau.js src/nutzung.js src/silo.js src/baumort.js src/wege.js src/treppen.js src/durchgang.js src/baeume.js src/garten.js src/kuehe.js src/flieger.js src/voegel.js src/wasserfall.js src/fahnen.js src/wegweiser.js src/strassennamen.js src/flugzeuge.js src/flugplatz.js src/wild.js src/turmuhren.js src/bahnuhr.js src/sonnenuhr.js src/terrassen.js src/seilfahrt.js src/schwimmer.js src/fussball.js src/tennis.js src/himmel.js src/strand.js src/helikopter.js src/e_game.js | sed "s/@@MODELLE@@/$MV/"
  echo '})();'; echo '</script>'
}
if [ "$1" = "artifact" ]; then
  mkdir -p dist; body > dist/artifact.html; wc -c dist/artifact.html
else
  { printf '%s' '<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{color-scheme:dark;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)}*{box-sizing:border-box}body{margin:0;font:14px Arial,sans-serif}img{max-width:100%}[hidden]{display:none!important}</style></head><body>'
    body; printf '%s\n' '</body></html>'; } > index.html
  wc -c index.html
fi
