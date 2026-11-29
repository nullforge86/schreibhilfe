# KI vom eigenen Rechner (Ollama)

Am PC geht die KI auch ohne Schlüssel, ohne Guthaben und ohne Internet.
**Ollama** ist ein Dienst, der Sprachmodelle auf dem eigenen Rechner laufen
lässt. Ist er installiert, stehen seine Modelle **in derselben Liste wie
Claude**, in den Einstellungen unter *KI-Modell*:

    Beste Qualität · Opus 5
    Mittelweg · Sonnet 5
    Günstig & schnell · Haiku 4.5
    qwen3:8b · auf diesem Rechner
    llama3.1:8b · auf diesem Rechner

Eine zweite Frage „Woher kommt die KI?" gibt es bewusst nicht. Wer *Opus 5*
wählt, hat damit schon gesagt, dass es ins Netz geht. Die Anweisungen sind in
beiden Fällen dieselben, nur der Empfänger wechselt.

Ollama hat kein Fenster. Es startet im Hintergrund mit dem Rechner und wartet
auf `localhost:11434`. Sichtbar wird es nur, wenn ein Programm es fragt.

## Claude oder Ollama?

Der Unterschied in einem Satz: **Claude ist genauer, Ollama ist umsonst.**

| | Claude im Netz | Ollama auf dem Rechner |
|---|---|---|
| Kosten | Guthaben, rund 0,24 Cent je Brief | nichts |
| Internet | nötig | nicht nötig |
| Der Text geht | an Anthropic | nirgendwohin |
| Wartezeit | Sekunden | ohne Grafikkarte Minuten |
| Qualität | deutlich besser | brauchbar, aber gröber |

Die kleinen Modelle korrigieren Rechtschreibung und Grammatik ordentlich,
formulieren aber manchmal um, wo nichts falsch war. Aus „Ihr Schreiben" wird
dann „Ihre Schrift". Bei den **Vorschlägen** trifft es sie härter. Die App
kann einen Vorschlag nur einsetzen, wenn der alte Satz zeichengenau im Text
steht, und kleine Modelle schreiben ihn beim Zitieren gern um. Dann bleibt die
Liste leer. Fürs Korrigieren und Übersetzen taugt der lokale Weg, für
Vorschläge ist Claude die bessere Wahl.

## Einrichten

1. Ollama einmalig installieren und ein Modell holen:

       curl -fsSL https://ollama.com/install.sh | sh
       ollama pull qwen3:8b

2. In den Einstellungen unter *KI-Modell* eines der Modelle mit dem Zusatz
   *auf diesem Rechner* wählen. Die Liste kommt vom Dienst selbst, also steht
   drin, was installiert ist. Modelle für Programmcode stehen bewusst unten,
   für Briefe taugen sie nicht.

**Denkmodelle.** Modelle wie qwen3 grübeln, bevor sie antworten. Auf einem
Rechner ohne Grafikkarte entscheidet das zwischen Warten und Aufgeben.
Gemessen: **drei Minuten mit Grübeln, neunzehn Sekunden ohne**, bei praktisch
gleichem Ergebnis. Die Schreibhilfe schaltet es deshalb ab.

## Im Browser

Die Browser-Fassung aus dem Netz kommt nicht an Ollama heran. Ollama antwortet
nur Seiten, die es kennt, und ab Werk sind das nur die von `localhost`. Die
Seite auf `nullforge86.github.io` wird abgewiesen (Fehler 403). Es gibt zwei
Auswege: die Web-App am PC selbst ausliefern (`python3 -m http.server 8321` im
Ordner `online/`, dann <http://localhost:8321>) oder Ollama die GitHub-Adresse
erlauben.

Die Linux-App betrifft das nicht. Sie ist keine Webseite und fragt Ollama
direkt.

## Die Einstellung

Die Wahl steht als `modell` in den Einstellungen, mit dem Zusatz `ollama:`
davor. Spielt man eine Sicherung vom Handy ein, wird sie überschrieben. Das
ist gewollt, denn ein Handy hat kein Ollama.

Weiter: [Aussehen: Hell/Dunkel, Schrift, Farben](aussehen.md)
