# -*- coding: utf-8 -*-
"""Hilfsprogramm: Sprache vom Mikrofon laufend in Text verwandeln.

Aufruf:  python diktat_lauf.py <modellordner> <modellname> [sprache]

Liest rohen Ton (16 kHz, 16 Bit, mono) von stdin und schreibt JSON-Zeilen:
  {"vorlaeufig": "…"}  der Text bis jetzt, etwa jede Sekunde, noch ersetzbar
  {"text": "…"}        der Abschnitt ist zu Ende (Sprechpause), endgültig
  {"bereit": true}  ·  {"fehler": "…"}
So erscheinen die Wörter schon beim Sprechen; nach der Pause wird der Text
noch einmal sorgfältiger erkannt. Bei EOF wird der letzte Abschnitt fertig erkannt.

Läuft als eigener Prozess, nie im Fenster: Das Modell braucht Speicher, und die
Bibliothek soll in einem eigenen Python-Ordner (venv) leben dürfen. Es wird
NIE aus dem Netz geladen (local_files_only) — das Holen des Modells erledigt
ausdrücklich diktat-einrichten.sh.
"""

import array
import collections
import json
import math
import os
import queue
import sys
import threading

RATE = 16000
RAHMEN = 480                 # 30 ms
STILLE_RAHMEN = 23           # ~0,7 s Pause beendet einen Abschnitt
MAX_RAHMEN = 660             # spätestens nach ~20 s
MIN_SPRACH_RAHMEN = 8        # kürzer als ~0,25 s ist Klicken oder Husten
ZWISCHEN_RAHMEN = 20        # alle ~0,6 s ein Zwischenstand
VORLAUF = 10                 # 0,3 s davor mitnehmen, damit kein Wortanfang fehlt


def _pegel(rahmen):
    werte = array.array("h")
    werte.frombytes(rahmen)
    if not werte:
        return 0.0
    return math.sqrt(sum(w * w for w in werte) / len(werte))


def segmente(bloecke):
    """Zerschneidet einen Tonstrom in gesprochene Abschnitte.

    Liefert ("zwischen", bytes) alle ~0,6 s während gesprochen wird und
    ("fertig", bytes), wenn der Abschnitt endet.

    Einfache Pegelerkennung mit mitlaufendem Grundrauschen: leise Räume und
    laute Lüfter brauchen keine Einstellung."""
    rest = b""
    grund = 200.0
    vor = collections.deque(maxlen=VORLAUF)
    abschnitt, im, stille, sprache = [], False, 0, 0
    for block in bloecke:
        rest += block
        while len(rest) >= RAHMEN * 2:
            rahmen, rest = rest[:RAHMEN * 2], rest[RAHMEN * 2:]
            p = _pegel(rahmen)
            laut = p > max(250.0, grund * 3)
            if not laut:
                grund += (p - grund) * (0.5 if p < grund else 0.02)
            if not im:
                if laut:
                    im, abschnitt, stille, sprache = True, list(vor) + [rahmen], 0, 1
                else:
                    vor.append(rahmen)
                continue
            abschnitt.append(rahmen)
            stille, sprache = (0, sprache + 1) if laut else (stille + 1, sprache)
            if stille >= STILLE_RAHMEN or len(abschnitt) >= MAX_RAHMEN:
                if sprache >= MIN_SPRACH_RAHMEN:
                    yield "fertig", b"".join(abschnitt)
                im, abschnitt = False, []
                vor.clear()
            elif sprache >= MIN_SPRACH_RAHMEN and len(abschnitt) % ZWISCHEN_RAHMEN == 0:
                yield "zwischen", b"".join(abschnitt)
    if im and sprache >= MIN_SPRACH_RAHMEN:
        yield "fertig", b"".join(abschnitt)


def _melde(**inhalt):
    sys.stdout.write(json.dumps(inhalt, ensure_ascii=False) + "\n")
    sys.stdout.flush()


def main(argv):
    if len(argv) < 3:
        _melde(fehler="Aufruf: diktat_lauf.py MODELLORDNER MODELLNAME [SPRACHE]")
        return 2
    ordner, name = argv[1:3]
    sprache = argv[3] if len(argv) > 3 else "de"

    # Der Ton wird sofort gelesen, auch während das Modell noch lädt —
    # sonst ginge der Anfang des Gesprochenen verloren.
    warteschlange = queue.Queue()

    def lesen():
        while True:
            block = os.read(0, 4096)
            warteschlange.put(block)
            if not block:
                return
    threading.Thread(target=lesen, daemon=True).start()

    def strom():
        while True:
            block = warteschlange.get()
            if not block:
                return
            yield block

    try:
        import numpy
        from faster_whisper import WhisperModel
    except ImportError:
        _melde(fehler="faster-whisper ist nicht eingerichtet.")
        return 3
    try:
        modell = WhisperModel(name, device="cpu", compute_type="int8",
                              download_root=ordner, local_files_only=True)
    except Exception as fehler:                               # noqa: BLE001
        _melde(fehler="Das Sprachmodell fehlt oder ist unlesbar (%s)." % fehler)
        return 4
    _melde(bereit=True)

    for art, ton in segmente(strom()):
        # Ein Zwischenstand, der schon überholt ist (während der letzten
        # Erkennung kam mehr Ton), wird übersprungen — sonst hinkt der Text hinterher.
        if art == "zwischen" and not warteschlange.empty():
            continue
        audio = numpy.frombuffer(ton, dtype=numpy.int16).astype(numpy.float32) / 32768.0
        stuecke, _info = modell.transcribe(audio, language=sprache,
                                           beam_size=5 if art == "fertig" else 1,
                                           condition_on_previous_text=False)
        text = " ".join(s.text.strip() for s in stuecke if s.no_speech_prob < 0.6).strip()
        if art == "fertig":
            _melde(text=text)          # auch leer: ersetzt den Zwischenstand durch nichts
        elif text:
            _melde(vorlaeufig=text)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
