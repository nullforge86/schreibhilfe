# Projektaufbau

Die Schreibhilfe erreicht die Leute auf drei Wegen: als Webseite, als
Android-App und als Linux-App. Webseite und Android-App sind dieselbe Web-App,
die Linux-App ist eigenständig in Python geschrieben.

## Ordner

```text
online/                       die Web-App, einzige Quelle für Netz-Seite und APK
  index.html                  Aufbau der Seite
  css/style.css               Gestaltung (Papier-Optik, hell und dunkel)
  js/grundlage.js             Speicher und Gedächtnis
  js/pruefung.js              Prüfen, Klangsuche, Wortvorhersage
  js/ki.js                    KI: Anweisungen, Anfrage, Kosten
  js/app.js                   die Oberfläche der App
  tastatur.html, js/tastatur.js, css/tastatur.css
                              die Android-Tastatur, benutzt dieselben drei
                              Dateien (grundlage, pruefung, ki)
  js/systempruefer.js         Brücke zur Rechtschreibprüfung von Android
  daten/regeln.js             der Wortschatz der Prüfung, die EINE Quelle
  daten/woerter.txt           355.321 deutsche Wörter: trennen zusammen-
                              getippte Wörter, tragen Klangsuche und
                              Wortvorhersage
  sw.js                       Offline-Betrieb im Browser (in der App abgeschaltet)
  manifest.webmanifest        Name und Symbole für den Startbildschirm
  icon.svg, icon-maskable.svg Symbol-Quellen, icon-*.png daraus erzeugt

android/                      der Kotlin-Rahmen um die Web-App, daraus wird die APK
linux/                        die Linux-App (GTK 3, Python), siehe entwicklung/linux-entwicklung.md
  daten/                      Kopie von online/daten/
stimme-holen.sh               holt Piper und deutsche Stimmen (außerhalb des Repos)
fastlane/                     Beschreibungen und Bilder für die App-Läden
fdroid/                       Bauanleitung für F-Droid
entwurf/                      der Layout-Entwurf als HTML, wird nicht ausgeliefert
dokumentation/                diese Doku
.github/workflows/            baut APK, Debian-Paket und die Netz-Seite
```

## online/ und android/

`online/` ist die **einzige Quelle** für die Netz-Seite und die APK. Nichts
davon liegt doppelt.

Nur dieser Ordner wird im Netz veröffentlicht, unter
<https://nullforge86.github.io/schreibhilfe/>. Dafür sorgt
`.github/workflows/seite.yml`. Was hier nicht drinliegt, gibt es im Netz
nicht. Deshalb wohnt auch `daten/` mit hier drin.

Der Android-Build kopiert `online/` beim Bauen nach
`android/app/src/main/assets/www/`. Dieser Ordner steht in `.gitignore` und
darf nicht von Hand gepflegt werden. Welche Dateien mitkommen, steht als Liste
in `android/app/build.gradle` unter `copyWebApp`. **Eine neue Datei außerhalb
von `css/`, `js/` und `daten/` muss dort eingetragen werden, sonst fehlt sie
in der APK.** Das Kopieren hängt an jedem `merge…Assets` und läuft von selbst
mit, `./gradlew clean` löscht `assets/www` wieder.

In der Android-App wird über den `WebViewAssetLoader` unter
`https://appassets.androidplatform.net` geladen statt über `file://`. Nur so
gelten `localStorage` und die KI-Anfrage als sicherer Ursprung.

## linux/

Die Linux-App benutzt die Web-App **nicht**. Sie hat ihre eigene Oberfläche
und ihre eigene Prüfung in Python. Kein Browser, kein Server. Aufbau, Tests
und Paketbau stehen in [Linux-App entwickeln](entwicklung/linux-entwicklung.md).

## Vorsicht: Regeln und KI-Anweisungen stehen doppelt da

Es gibt zwei Prüfer: den in JavaScript (`online/js/app.js`) für Browser und
Handy, und den in Python (`linux/services/pruefung.py`) für den PC. Beide
sollen genau dasselbe finden. Was das heißt, hängt davon ab, was man ändert.

**Der Wortschatz** (Wörterbuch, Wortgruppen, Nebensatzwörter, Zeitwortformen)
steht einmal in `online/daten/regeln.js`. JavaScript liest die Datei über ein
`<script>`-Element, Python schneidet den Rumpf heraus und gibt ihn an
`json.loads`. Die Linux-App trägt eine Kopie in `linux/daten/`, damit das
Debian-Paket ohne `online/` auskommt. Wer ein Wort hinzufügt, ändert
`online/daten/regeln.js` und kopiert danach:

    cp online/daten/regeln.js online/daten/woerter.txt linux/daten/

Vergisst man das, schlägt `test_daten_gleich_wie_online` in
`linux/tests/test_dienste.py` an, und mit ihm der Bau auf GitHub.

Wie nötig die eine Quelle war, hat sich gezeigt, als früher zwei Abschriften
verglichen wurden. `FOLGT_NEBENSATZ` stand in Python mit dreizehn Wörtern mehr
da als in JavaScript, seit dem Tag, an dem die Übersetzung angelegt wurde.
Über 7183 Prüfsätze gemessen waren das 1644 Sätze, in denen die beiden
Fassungen etwas anderes fanden. Der damalige Vergleich mit 56 Sätzen lief die
ganze Zeit grün durch, weil keiner davon diese Wörter benutzte.

**Die Regeln selbst** stehen zweimal da, als JavaScript in `app.js` und als
Python in `linux/services/pruefung.py`. Sie bestehen aus Code und lassen sich
nicht als Daten hinschreiben. Dasselbe gilt für die **KI-Anweisungen** und die
sechs Empfänger bei „Für wen?": einmal in `app.js`, einmal in
`linux/services/ki.py`. Ein verlorenes Leerzeichen klebt zwei Sätze zusammen,
ein geändertes Wort lässt den PC anders korrigieren als das Handy. Beides
sieht man einer Anweisung nicht an.

**Wer eine Regel oder eine Anweisung ändert, muss sie an BEIDEN Stellen
ändern.** Einen automatischen Vergleich zwischen JavaScript und Python gibt es
zurzeit nicht. Die Werkzeuge dafür lagen in der früheren
LibreOffice-Erweiterung und sind mit ihr verschwunden. Die Tests in
`linux/tests/` prüfen nur die Python-Seite für sich. Also nach jeder Änderung
denselben Satz in beiden Fassungen ausprobieren und für die Python-Seite einen
Satz in die Tests legen, der die Regel auch trifft.

## Zwei Wege zur KI, eine Anweisung

Die drei KI-Knöpfe fragen wahlweise Anthropic übers Netz oder **Ollama** auf
dem eigenen Rechner. Was gefragt wird, ist in beiden Fällen dasselbe. Die
Weiche sitzt tief, in `frage_ki` (Python) und `kiAnfrage` (JavaScript), erst
hinter dem Bauen der Anweisung. Wer eine Anweisung ändert, ändert damit beide
Wege.

Was sich unterscheidet, steht in der jeweiligen Funktion:

    frage_claude / claudeAnfrage    Schlüssel, output_config, Kostenzähler
    frage_ollama / ollamaAnfrage    kein Schlüssel, „format", kein Preis

Drei Eigenheiten von Ollama, die im Code begründet stehen:

* **„think": false.** Denkmodelle grübeln sonst minutenlang. Gemessen: drei
  Minuten mit, neunzehn Sekunden ohne, gleiches Ergebnis.
* **Code-Modelle sinken in der Liste nach unten.** Alphabetisch stünde
  `codellama` ganz oben und wäre damit vorausgewählt.
* **Die Modellliste kommt vom Dienst**, nie aus dem Code. Sonst wäre sie
  falsch, sobald jemand ein Modell holt oder löscht.

Es gibt **keine** zweite Einstellung „Woher kommt die KI?". Alles hängt am
Modellnamen: Was mit `ollama:` anfängt, läuft auf dem Rechner. Eine eigene
Frage wäre eine Frage zu viel, und zwei Einstellungen, die sich widersprechen
können, sind eine Fehlerquelle mehr.

## Auf dem PC, außerhalb des Repos

    ~/.config/schreibhilfe/einstellungen.json
        Schlüssel, Empfänger, Gedächtnis, Kostenzähler (Rechte 600).
        „modell" trägt seit September 2026 auch lokale Modelle:
        „ollama:qwen3:8b" heißt „läuft auf diesem Rechner".
        Der Zettel „Worum geht's?" steht NICHT darin. Er gehört zum Text.

    ~/.config/schreibhilfe/linux.json
        Schrift, Hell/Dunkel, Stimme der Linux-App

    ~/.local/share/schreibhilfe/
        Text im Feld, Fenstergröße, Piper-Stimmen (piper/),
        Diktieren (diktat/)

    ~/schreibhilfe-signatur/
        der Signaturschlüssel für die APK, siehe entwicklung/veroeffentlichen.md

Startet man die Linux-App aus dem Projektordner, liegen Einstellungen und Text
stattdessen in `linux/benutzer/`, das von git ausgenommen ist.

## Weiter

- [Ändern, bauen, veröffentlichen](entwicklung/veroeffentlichen.md)
- [Linux-App entwickeln](entwicklung/linux-entwicklung.md)
- [In einen freien App-Laden bringen](entwicklung/app-laeden.md)
