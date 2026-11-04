"""Hilfsprogramm: Sprache vom Mikrofon laufend in Text verwandeln.

Aufruf:  python diktat_lauf.py <modellordner> <modellname> [sprache]

Liest rohen Ton (16 kHz, 16 Bit, mono) von stdin und schreibt JSON-Zeilen.
Jeder Sprechabschnitt (zwischen zwei Pausen) hat eine laufende Nummer "nr":
  {"vorlaeufig": "…", "nr": 3}  Echtzeit-Erkennung (Vosk): Wort für Wort, noch
                                ungenau, ohne Satzzeichen — wird ersetzt
  {"text": "…", "nr": 3}        nach der Pause die sorgfältige Fassung
                                (faster-whisper) — endgültig; leer = verwerfen
  {"bereit": true}  ·  {"fehler": "…"}
Whisper rechnet immer ein 30-Sekunden-Fenster und braucht dafür knapp 2 s; für
flüssigen Text beim Sprechen taugt es nicht. Vosk ist leicht und liefert jedes
Wort sofort. Fehlt das Vosk-Modell, gibt es nur die endgültigen Abschnitte.

Läuft als eigener Prozess, nie im Fenster. Es wird NIE aus dem Netz geladen —
das Holen der Modelle erledigt ausdrücklich diktat-einrichten.sh.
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
VORLAUF = 10                 # 0,3 s davor mitnehmen, damit kein Wortanfang fehlt
VOSK_MODELL = "vosk-model-small-de-0.15"


def _pegel(rahmen):
    werte = array.array("h")
    werte.frombytes(rahmen)
    if not werte:
        return 0.0
    return math.sqrt(sum(w * w for w in werte) / len(werte))


class Zerschneider:
    """Zerschneidet einen Tonstrom an Sprechpausen.

    push(block) und ende() liefern Ereignisse: ("fertig", bytes) für einen
    Abschnitt mit Sprache, ("verworfen", None) für Geräusch ohne Sprache.
    Einfache Pegelerkennung mit mitlaufendem Grundrauschen: leise Räume und
    laute Lüfter brauchen keine Einstellung."""

    def __init__(self):
        self.rest = b""
        self.grund = 200.0
        self.vor = collections.deque(maxlen=VORLAUF)
        self.im = False                   # läuft gerade ein Abschnitt?
        self._neu()

    def _neu(self):
        self.abschnitt, self.stille, self.sprache = [], 0, 0

    def push(self, block):
        self.rest += block
        while len(self.rest) >= RAHMEN * 2:
            rahmen, self.rest = self.rest[:RAHMEN * 2], self.rest[RAHMEN * 2:]
            p = _pegel(rahmen)
            laut = p > max(250.0, self.grund * 3)
            if not laut:
                self.grund += (p - self.grund) * (0.5 if p < self.grund else 0.02)
            if not self.im:
                if laut:
                    self.im = True
                    self.abschnitt, self.stille, self.sprache = list(self.vor) + [rahmen], 0, 1
                else:
                    self.vor.append(rahmen)
                continue
            self.abschnitt.append(rahmen)
            if laut:
                self.stille, self.sprache = 0, self.sprache + 1
            else:
                self.stille += 1
            if self.stille >= STILLE_RAHMEN or len(self.abschnitt) >= MAX_RAHMEN:
                yield self._schliessen()

    def _schliessen(self):
        ereignis = (("fertig", b"".join(self.abschnitt)) if self.sprache >= MIN_SPRACH_RAHMEN
                    else ("verworfen", None))
        self.im = False
        self.vor.clear()
        self._neu()
        return ereignis

    def ende(self):
        if self.im:
            yield self._schliessen()


def segmente(bloecke):
    """Alle Ereignisse eines Tonstroms (für Tests und einfache Aufrufe)."""
    z = Zerschneider()
    for block in bloecke:
        yield from z.push(block)
    yield from z.ende()


_SCHREIBSPERRE = threading.Lock()


def _melde(**inhalt):
    with _SCHREIBSPERRE:
        sys.stdout.write(json.dumps(inhalt, ensure_ascii=False) + "\n")
        sys.stdout.flush()


def main(argv):
    if len(argv) < 3:
        _melde(fehler="Aufruf: diktat_lauf.py MODELLORDNER MODELLNAME [SPRACHE]")
        return 2
    ordner, name = argv[1:3]
    sprache = argv[3] if len(argv) > 3 else "de"

    # Der Ton wird sofort gelesen, auch während die Modelle laden —
    # sonst ginge der Anfang des Gesprochenen verloren.
    warteschlange = queue.Queue()

    def lesen():
        while True:
            block = os.read(0, 4096)
            warteschlange.put(block)
            if not block:
                return
    threading.Thread(target=lesen, daemon=True).start()

    try:
        import numpy
        from faster_whisper import WhisperModel
    except ImportError:
        _melde(fehler="faster-whisper ist nicht eingerichtet.")
        return 3
    try:
        modell = WhisperModel(name, device="cpu", compute_type="int8", cpu_threads=4,
                              download_root=ordner, local_files_only=True)
    except Exception as fehler:                               # noqa: BLE001
        _melde(fehler="Das Sprachmodell fehlt oder ist unlesbar (%s)." % fehler)
        return 4

    # Echtzeit-Erkennung, falls eingerichtet; sonst nur die endgültigen Abschnitte.
    echtzeit = None
    vosk_ordner = os.path.join(os.path.dirname(os.path.abspath(ordner)), VOSK_MODELL)
    if os.path.isdir(vosk_ordner):
        try:
            import vosk
            vosk.SetLogLevel(-1)
            echtzeit = vosk.KaldiRecognizer(vosk.Model(vosk_ordner), RATE)
        except Exception:                                     # noqa: BLE001
            echtzeit = None

    # Whisper arbeitet in eigenem Faden: Während es einen Abschnitt sorgfältig
    # erkennt, läuft die Echtzeit-Erkennung des nächsten ungestört weiter.
    auftraege = queue.Queue()

    def sorgfaeltig():
        while True:
            auftrag = auftraege.get()
            if auftrag is None:
                return
            nr, ton = auftrag
            text = ""
            if ton:
                audio = numpy.frombuffer(ton, dtype=numpy.int16).astype(numpy.float32) / 32768.0
                stuecke, _info = modell.transcribe(audio, language=sprache, beam_size=5,
                                                   condition_on_previous_text=False)
                text = " ".join(s.text.strip() for s in stuecke if s.no_speech_prob < 0.6).strip()
            _melde(text=text, nr=nr)      # leer: die vorläufige Anzeige wieder entfernen
    arbeiter = threading.Thread(target=sorgfaeltig, daemon=True)
    arbeiter.start()
    _melde(bereit=True)

    zerschneider, nr, zuletzt = Zerschneider(), 1, ""

    def abschnitt_zu(ereignis):
        nonlocal nr, zuletzt
        art, ton = ereignis
        auftraege.put((nr, ton if art == "fertig" else None))
        nr += 1
        zuletzt = ""
        if echtzeit:
            echtzeit.Reset()

    while True:
        block = warteschlange.get()
        if not block:
            break
        if echtzeit:
            echtzeit.AcceptWaveform(block)
        for ereignis in zerschneider.push(block):
            abschnitt_zu(ereignis)
        if echtzeit and zerschneider.im:
            teil = json.loads(echtzeit.PartialResult()).get("partial", "").strip()
            if teil and teil != zuletzt:
                zuletzt = teil
                _melde(vorlaeufig=teil, nr=nr)
    for ereignis in zerschneider.ende():
        abschnitt_zu(ereignis)
    auftraege.put(None)
    arbeiter.join()
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
