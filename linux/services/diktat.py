# -*- coding: utf-8 -*-
"""Diktieren: Mikrofon an, sprechen, der Text erscheint — offline.

Das Mikrofon (parecord oder arecord) läuft als roher Tonstrom direkt in ein
Hilfsprogramm (diktat_lauf.py, faster-whisper). Das meldet etwa jede Sekunde
einen Zwischenstand und nach jeder Sprechpause den fertigen Abschnitt. Der
Text wächst also beim Sprechen Wort für Wort. Nichts verlässt
den Rechner, und nichts wird auf die Platte geschrieben.

Die Erkennung liegt wie Piper außerhalb des Projekts
(~/.local/share/schreibhilfe/diktat); diktat-einrichten.sh legt sie an.
"""

import json
import os
import shutil
import signal
import subprocess
import sys
import threading
from pathlib import Path

from . import pfade

ORT = pfade.DIKTAT_ORT
VENV_PYTHON = ORT / "venv" / "bin" / "python"
MODELLE = ORT / "modelle"
LAUF = Path(__file__).resolve().parent / "diktat_lauf.py"
EINRICHTEN = [pfade.HIER / "diktat-einrichten.sh", pfade.HIER / "bin" / "diktat-einrichten.sh"]

# „small" ist auf Deutsch der Mittelweg. Per Umgebung überschreibbar.
MODELL = os.environ.get("SCHREIBHILFE_DIKTAT_MODELL", "small")
SPRACHE = "de"

LAEUFT = {"mikro": None, "erkenner": None}


def mikro_befehl(programme=shutil.which):
    """Der Befehl, der das Mikrofon als rohen Ton auf stdout schreibt — oder None."""
    # Kleiner Puffer ist entscheidend: Ohne --latency-msec sammelt parecord
    # ~2 s Ton und liefert ihn erst dann auf einen Schlag — der Text stockte,
    # statt beim Sprechen zu wachsen. Mit 40 ms kommt alle 40 ms ein Stück.
    if programme("parecord"):
        return ["parecord", "--raw", "--rate=16000", "--channels=1", "--format=s16le",
                "--latency-msec=40"]
    if programme("arecord"):
        return ["arecord", "-q", "-f", "S16_LE", "-r", "16000", "-c", "1", "-t", "raw",
                "--buffer-time=200000", "--period-time=50000"]
    return None


def _python():
    """Der Python-Aufruf, der faster-whisper kennt: erst der eigene venv, dann
    das System-Python. None, wenn keiner es hat."""
    if VENV_PYTHON.is_file() and os.access(VENV_PYTHON, os.X_OK):
        return str(VENV_PYTHON)
    try:
        import importlib.util
        if importlib.util.find_spec("faster_whisper"):
            return sys.executable
    except (ImportError, ValueError):
        pass
    return None


def eingerichtet():
    """Ist die Spracherkennung da?"""
    return _python() is not None


def hat_mikro_programm():
    return mikro_befehl() is not None


def einrichtungsskript():
    for pfad in EINRICHTEN:
        if pfad.is_file():
            return str(pfad)
    return None


def laeuft():
    p = LAEUFT["mikro"]
    return bool(p and p.poll() is None)


def starten(bei_text, bei_fehler, bei_ende):
    """Mikrofon an. Die drei Rückrufe kommen aus einem Hintergrundfaden:
    bei_text(str, fest, nr) für jeden Zwischenstand (fest=False, wird ersetzt)
    und jeden fertigen Abschnitt (fest=True) mit der Nummer des Sprechabschnitts, bei_fehler(str), bei_ende() wenn
    alles fertig ist. Gibt None zurück — oder einen Fehlertext."""
    if laeuft():
        return None
    befehl, python = mikro_befehl(), _python()
    if not befehl:
        return "Es gibt kein Aufnahmeprogramm: sudo apt install pulseaudio-utils"
    if not python:
        return "Diktieren ist noch nicht eingerichtet."
    try:
        erkenner = subprocess.Popen(
            [python, str(LAUF), str(MODELLE), MODELL, SPRACHE],
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            start_new_session=True)
        mikro = subprocess.Popen(befehl, stdin=subprocess.DEVNULL, stdout=erkenner.stdin,
                                 stderr=subprocess.DEVNULL, start_new_session=True)
    except OSError as fehler:
        return "Diktieren ließ sich nicht starten: %s" % fehler
    # Sonst bekäme der Erkenner kein Ende, wenn das Mikrofon schließt.
    erkenner.stdin.close()
    LAEUFT["mikro"], LAEUFT["erkenner"] = mikro, erkenner

    def zuhoeren():
        gemeldet = False
        for zeile in erkenner.stdout:
            try:
                nachricht = json.loads(zeile)
            except ValueError:
                continue
            nr = nachricht.get("nr", 0)
            if "text" in nachricht:
                bei_text(nachricht["text"], True, nr)
            elif nachricht.get("vorlaeufig"):
                bei_text(nachricht["vorlaeufig"], False, nr)
            elif nachricht.get("fehler"):
                gemeldet = True
                bei_fehler(nachricht["fehler"])
        erkenner.wait()
        if mikro.poll() is None:            # Erkenner ist gestorben: Mikro nicht weiterlaufen lassen
            _anhalten(mikro)
        if erkenner.returncode not in (0, None) and not gemeldet and LAEUFT["erkenner"] is erkenner:
            bei_fehler("Die Spracherkennung ist abgebrochen.")
        if LAEUFT["erkenner"] is erkenner:
            LAEUFT["mikro"] = LAEUFT["erkenner"] = None
        bei_ende()
    threading.Thread(target=zuhoeren, daemon=True, name="diktat").start()
    return None


def _anhalten(prozess):
    if prozess and prozess.poll() is None:
        try:
            prozess.send_signal(signal.SIGTERM)
            prozess.wait(timeout=3)
        except (OSError, subprocess.SubprocessError):
            prozess.kill()


def beenden():
    """Mikrofon aus. Der Erkenner schreibt den letzten Abschnitt noch auf und
    meldet dann bei_ende()."""
    _anhalten(LAEUFT["mikro"])


def abbrechen():
    """Alles sofort beenden (Fenster schließt)."""
    _anhalten(LAEUFT["mikro"])
    _anhalten(LAEUFT["erkenner"])
    LAEUFT["mikro"] = LAEUFT["erkenner"] = None
