#!/usr/bin/env bash
#
# diktat-einrichten.sh — richtet das Diktieren der Schreibhilfe ein.
#
# Legt einen eigenen Python-Ordner an (venv), installiert faster-whisper (die
# sorgfältige Erkennung) und vosk (die Echtzeit-Anzeige beim Sprechen) und lädt
# EINMAL die Sprachmodelle. Danach arbeitet das Diktieren ganz ohne
# Internet. Braucht kein sudo; schreibt nur nach
#   ~/.local/share/schreibhilfe/diktat   (bzw. $XDG_DATA_HOME/schreibhilfe/diktat)
# Größe: etwa 650 MB (small + Echtzeit-Modell) — das Modell mit „--modell base" ist kleiner und
# ungenauer, „--modell medium" größer und besser.
set -euo pipefail

MODELL="small"
if [ "${1:-}" = "--modell" ] && [ -n "${2:-}" ]; then MODELL="$2"; fi

ORT="${XDG_DATA_HOME:-$HOME/.local/share}/schreibhilfe/diktat"
mkdir -p "$ORT"

if ! command -v parecord >/dev/null && ! command -v pw-record >/dev/null && ! command -v arecord >/dev/null; then
  echo "Hinweis: kein Aufnahmeprogramm gefunden — sudo apt install pulseaudio-utils" >&2
fi

python3 -m venv "$ORT/venv" || { echo "python3-venv fehlt: sudo apt install python3-venv" >&2; exit 1; }
"$ORT/venv/bin/pip" install --quiet --upgrade pip faster-whisper vosk

echo "Lade das Sprachmodell „$MODELL“ (einmalig) …"
"$ORT/venv/bin/python" - "$ORT/modelle" "$MODELL" <<'PY'
import sys
from faster_whisper import WhisperModel
WhisperModel(sys.argv[2], device="cpu", compute_type="int8", download_root=sys.argv[1])
print("Fertig.")
PY
VOSK="vosk-model-small-de-0.15"
if [ ! -d "$ORT/$VOSK" ]; then
  echo "Lade das Echtzeit-Modell „$VOSK“ (einmalig, ~45 MB) …"
  "$ORT/venv/bin/python" - "$ORT" "$VOSK" <<'PY'
import sys, urllib.request, zipfile, os
ort, name = sys.argv[1:3]
ziel = os.path.join(ort, name + ".zip")
urllib.request.urlretrieve("https://alphacephei.com/vosk/models/%s.zip" % name, ziel)
with zipfile.ZipFile(ziel) as z:
    z.extractall(ort)
os.unlink(ziel)
print("Fertig.")
PY
fi
echo "Diktieren ist eingerichtet. Modell: $MODELL"
[ "$MODELL" = "small" ] || echo "Dann vor dem Start setzen: export SCHREIBHILFE_DIKTAT_MODELL=$MODELL"
