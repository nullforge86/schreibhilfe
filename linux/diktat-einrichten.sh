#!/usr/bin/env bash
#
# diktat-einrichten.sh — richtet das Diktieren der Schreibhilfe ein.
#
# Legt einen eigenen Python-Ordner an (venv), installiert faster-whisper und
# lädt EINMAL das Sprachmodell. Danach arbeitet das Diktieren ganz ohne
# Internet. Braucht kein sudo; schreibt nur nach
#   ~/.local/share/schreibhilfe/diktat   (bzw. $XDG_DATA_HOME/schreibhilfe/diktat)
# Größe: etwa 600 MB (small) — das Modell mit „--modell base" ist kleiner und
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
"$ORT/venv/bin/pip" install --quiet --upgrade pip faster-whisper

echo "Lade das Sprachmodell „$MODELL“ (einmalig) …"
"$ORT/venv/bin/python" - "$ORT/modelle" "$MODELL" <<'PY'
import sys
from faster_whisper import WhisperModel
WhisperModel(sys.argv[2], device="cpu", compute_type="int8", download_root=sys.argv[1])
print("Fertig.")
PY
echo "Diktieren ist eingerichtet. Modell: $MODELL"
[ "$MODELL" = "small" ] || echo "Dann vor dem Start setzen: export SCHREIBHILFE_DIKTAT_MODELL=$MODELL"
