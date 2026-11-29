# Was liegt wo

Ein Projekt, drei Wege zum Benutzer, und jeder hat seinen eigenen Ordner:

    online/       Handy-Browser und PC-Browser (das, was im Netz steht)
    android/      der Rahmen um die Web-App, daraus wird die APK
    linux/        eigenständige App für den PC, ohne Browser
    fastlane/     Beschreibungen und Bilder für die App-Läden
    fdroid/       Bauanleitung und Antrag für F-Droid und IzzyOnDroid
    entwurf/      der Layout-Entwurf als HTML, wird nicht ausgeliefert
    .github/      die Abläufe, die APK, Debian-Paket und Netz-Seite bauen

## online/: die Web-App

Handy-App und Browser benutzen dieselben Dateien. Nichts davon liegt doppelt.

    online/index.html            die Oberfläche
    online/css/style.css         das Aussehen
    online/js/app.js             die ganze Arbeit: Prüfer, KI, Gedächtnis, Kosten
    online/js/systempruefer.js   Brücke zum Rechtschreibprüfer von Android
    online/sw.js                 damit die Seite ohne Internet startet
    online/manifest.webmanifest  Name und Symbole der App
    online/daten/woerter.txt     die deutsche Wörterliste, die EINE Quelle
    online/daten/regeln.js       der Wortschatz der Prüfung, die EINE Quelle

Dieser Ordner, und nur dieser, wird im Netz veröffentlicht, unter
<https://nullforge86.github.io/schreibhilfe/>. Dafür sorgt
`.github/workflows/seite.yml`. Was hier nicht drinliegt, gibt es im Netz
nicht. Deshalb wohnt auch `daten/` mit hier drin.

## android/: nur die APK

    android/              der Kotlin-Rahmen um die Web-App

Die Web-App wird beim Bauen aus `online/` nach
`android/app/src/main/assets/www/` kopiert. Dieser Ordner ist von git
ausgenommen, im Projekt liegt die App kein zweites Mal.

## linux/: die PC-App

    linux/                   GTK-3-App in Python, eigene README
    linux/daten/             Kopie von online/daten/
    linux/build-deb.sh       baut das Debian-Paket stevie-schreibhilfe
    linux/debian/            Paketbeschreibung für debhelper
    linux/run-app.sh         startet die App aus dem Ordner, schreibt den Menüeintrag neu
    linux/diktat-einrichten.sh   richtet das Diktieren ein (außerhalb des Repos)

Kein Browser, kein Server. Die Linux-App benutzt die Web-App nicht, sie hat
ihre eigene Oberfläche und ihre eigene Prüfung in Python.

## Vorsicht: Regeln und KI-Anweisungen stehen doppelt da

Es gibt zwei Prüfer: den in JavaScript (`online/js/app.js`) für Browser und
Handy, und den in Python (`linux/services/pruefung.py`) für den PC. Beide
sollen genau dasselbe finden. Was das heißt, hängt davon ab, was man ändert.

**Der Wortschatz** (Wörterbuch, Wortgruppen, Nebensatzwörter, Zeitwortformen)
steht einmal in `online/daten/regeln.js`. JavaScript liest die Datei über ein
`<script>`-Element, Python schneidet den Rumpf heraus und gibt ihn an
`json.loads`. Die Linux-App trägt eine Kopie in `linux/daten/`, damit das
Debian-Paket ohne `online/` auskommt. Wer ein Wort hinzufügt, ändert
`online/daten/regeln.js` und kopiert die Datei danach:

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

## Auf dem PC, außerhalb dieses Ordners

    ~/.config/schreibhilfe/einstellungen.json
        Schlüssel, Empfänger, Gedächtnis, Kostenzähler (nur du: Rechte 600).
        „modell" trägt seit September 2026 auch lokale Modelle:
        „ollama:qwen3:8b" heißt „läuft auf diesem Rechner".
        Der Zettel „Worum geht's?" steht NICHT darin. Er gehört zum Text.

    ~/.config/schreibhilfe/linux.json
        Schrift, Hell/Dunkel, Stimme der Linux-App

    ~/.local/share/schreibhilfe/
        Text im Feld, Fenstergröße, Piper-Stimmen (piper/),
        Diktieren (diktat/)

Startet man die Linux-App aus dem Projektordner, liegen Einstellungen und
Text stattdessen in `linux/benutzer/`, das von git ausgenommen ist. Einzelheiten
stehen in [linux/README.md](linux/README.md).

Sicherungen des Gedächtnisses landen dort, wo man sie im Datei-Fenster
hinlegt.
