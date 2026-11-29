# Vorlesen und Stimmen

**„Vorlesen"** liest den Text im Feld vor. Android kann Ausgewähltes vorlesen,
aber nicht das, was gerade im Schreibfeld entsteht, und am PC gibt es das
überhaupt nicht.

Über einen Fehler liest das Auge hinweg, das Ohr stolpert darüber. Damit
findet man auch schiefe Sätze, für die es keine Regel gibt.

Wer spricht, hängt vom Gerät ab:

* **Am Handy und im Browser** spricht der Browser selbst mit den Stimmen des
  Geräts. Sie stehen im Zahnrad unter *Vorlesen* zur Wahl.
* **In der Linux-App** spricht der Sprachdienst des Rechners, oder Piper, wenn
  es eingerichtet ist (siehe unten).

Kann niemand sprechen, steht der Knopf gar nicht erst da. Ein toter Knopf ist
schlimmer als keiner.

## Eine bessere Stimme für den PC

Am Handy klingt das Vorlesen gut, denn Android bringt eine aufgenommene Stimme
mit. **Am PC nicht.** Dort spricht espeak-ng, ein Formantsynthesizer, der
Laute zusammenrechnet, statt sie aus Aufnahmen zu setzen. Er *kann* nicht
menschlich klingen. Das liegt an der Bauart und nicht an einer Einstellung,
seine hundert „Stimmen" ändern nur die Klangfarbe.

Ein Aufruf im Projektordner holt deshalb eine richtige:

```bash
./stimme-holen.sh
```

Das lädt [Piper](https://github.com/rhasspy/piper) und die deutsche Stimme
„Thorsten" nach `~/.local/share/schreibhilfe/piper`. Das sind 90 MB, es läuft
offline, kostet nichts und braucht kein `sudo`. Weder das System noch das Repo
werden angefasst. Die Linux-App nimmt die Stimme beim nächsten Start von
selbst. Ist sie nicht da, bleibt es bei espeak.

Es gibt sieben deutsche Stimmen, männliche und weibliche:

```bash
./stimme-holen.sh --liste          # zeigen, was es gibt
./stimme-holen.sh kerstin ramona   # weitere dazu
./stimme-holen.sh --alle           # alle sieben (~450 MB)
```

Nach jedem Laden kommt eine Hörprobe. Ausgewählt wird die Stimme in den
Einstellungen unter **Vorlesen**, dort steht auch das Tempo. Zum Entfernen
genügt es, die `.onnx`-Datei zu löschen.

Weiter: [KI: Korrigieren, Formulieren, Übersetzen](ki.md)
