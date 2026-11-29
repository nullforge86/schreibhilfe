# Schreibhilfe für Linux Mint (Cinnamon)

Eine eigenständige GTK-3-Anwendung in Python. **Kein Browser, kein WebKit,
kein Webserver.** Titelleiste und Rahmen zeichnet Cinnamon selbst (Muffin mit
deinem Theme). Darunter liegen Menüleiste, Werkzeugleiste, Schreibfeld,
Fundkarten und Statuszeile.

## Voraussetzungen

Linux Mint 22.x bzw. Ubuntu 24.04 mit Python 3.12.

```bash
sudo apt install python3-gi gir1.2-gtk-3.0                  # Pflicht
sudo apt install gir1.2-gtksource-3.0 speech-dispatcher     # empfohlen: Strg+Z im Feld, Vorlesen
sudo apt install pulseaudio-utils python3-venv              # nur fürs Diktieren
```

## Als Debian-Paket installieren (empfohlen)

```bash
sudo apt install build-essential dpkg-dev debhelper librsvg2-bin lintian   # nur zum Bauen
./linux/build-deb.sh                          # baut nach linux/dist/, installiert nichts
./linux/build-deb.sh --pruefen                # zusätzlich dpkg-deb --info/--contents und lintian
sudo apt install ./linux/dist/stevie-schreibhilfe_*_all.deb
```

`build-deb.sh` baut in einer Wegwerf-Kopie und lässt `linux/benutzer/`
(Schlüssel, Text) außen vor. Beim Bauen laufen die Tests der Dienste mit,
`DEB_BUILD_OPTIONS=nocheck` schaltet sie ab.

| Was | Wo |
|---|---|
| Programm, Wörterliste, Regeln, Symbol (nur lesen) | `/opt/stevie-empire/schreibhilfe/` |
| Starter | `/opt/stevie-empire/schreibhilfe/bin/schreibhilfe` |
| Befehl im Terminal | `schreibhilfe` (`/usr/bin/schreibhilfe`, Link aus dem Paket) |
| Menüeintrag | `/usr/share/applications/stevie-schreibhilfe.desktop` („Schreibhilfe“, Büro) |
| Symbol | `/usr/share/icons/hicolor/{scalable,16x16 … 512x512}/apps/stevie-schreibhilfe.*` |
| Handbuchseite | `man schreibhilfe` |
| Einstellungen, Schlüssel, Gedächtnis | `~/.config/schreibhilfe/einstellungen.json` (Rechte 600) |
| Schrift, Hell/Dunkel, Stimme | `~/.config/schreibhilfe/linux.json` |
| Text im Feld, Fenstergröße, Piper-Stimmen | `~/.local/share/schreibhilfe/` |
| Diktieren (Erkennung und Sprachmodelle) | `~/.local/share/schreibhilfe/diktat/` |

Sind `XDG_CONFIG_HOME` oder `XDG_DATA_HOME` gesetzt, gelten sie statt
`~/.config` und `~/.local/share`. Installiert schreibt die App nie nach
`/opt`.

Das Paket ersetzt das ältere Paket `schreibhilfe` (1.0.2, unter
`/opt/schreibhilfe`), apt entfernt es beim Installieren. Wer zusätzlich
`install.sh` benutzt hat, nimmt diesen Eintrag mit `./linux/install.sh --weg`
zurück. Sonst stehen zwei „Schreibhilfe“ im Menü.

Entfernen:

```bash
sudo apt remove stevie-schreibhilfe   # Programm, Link, Menüeintrag, Symbol
```

Einstellungen, Texte und das eingerichtete Diktieren in
`~/.config/schreibhilfe` und `~/.local/share/schreibhilfe` bleiben erhalten,
auch bei `apt purge`. Wer den Platz zurückhaben will, löscht diese Ordner von
Hand.

## Ohne Paket aus dem Projektordner starten (Entwicklung)

```bash
./linux/install.sh        # prüft Voraussetzungen, legt Menüeintrag und Symbol in ~/.local/share an
./linux/run-app.sh        # startet die App und erneuert dabei den Menüeintrag
python3 linux/main.py     # oder direkt, von jedem Arbeitsverzeichnis aus
```

`install.sh` braucht kein `sudo` und ändert keine Cinnamon-Einstellung.
Entfernen geht mit `./linux/install.sh --weg`, Texte und Einstellungen
bleiben. Ein zweiter Start holt das laufende Fenster nach vorn
(Gtk.Application).

## Bedienung

| | |
|---|---|
| **Prüfen** (Strg+Eingabe) | jeder Fund als Karte mit Grund, **Ändern** setzt ihn ein |
| **Alles ändern** (Strg+Umschalt+Eingabe) | alles Eindeutige auf einmal, die Stellen leuchten grün |
| **Rückgängig / Löschen / Zurückholen** | wie in der Handy-App |
| Wortleiste unter dem Feld | *Weiter mit* (ab 3 Buchstaben) und *Meintest du* (nach dem Klang) |
| **KI-Werkzeuge** | Für wen? · Worum geht's? · KI-Korrektur · Vorschläge · Übersetzen |
| Werkzeugleiste | Einfügen (und gleich prüfen), Kopieren, Vorlesen |
| **Diktieren** (Mikrofon unten rechts im Feld, Strg+D) | siehe unten |
| Menü Datei | Text aus Datei öffnen, als Datei speichern |
| **Einstellungen** (Strg+,) | ersetzen im selben Fenster die Schreibansicht, Esc führt zurück |

Die KI-Knöpfe bleiben grau, bis ein API-Schlüssel hinterlegt **oder** ein
Ollama-Modell gewählt ist. Ohne KI-Knopf verlässt kein Wort den Rechner.

## Diktieren

Ein Klick auf das große Mikrofon unten rechts im Schreibfeld (oder Strg+D)
schaltet das Diktat ein, der Knopf wird rot. Dann einfach sprechen. Die Wörter
erscheinen schon beim Sprechen am Zeiger, noch ohne Satzzeichen und manchmal
ungenau. Nach jeder Sprechpause wird der Abschnitt sorgfältig nachgerechnet
und durch die saubere Fassung ersetzt. Ein zweiter Klick beendet das Diktat.

Dahinter arbeiten zwei Erkenner nebeneinander. **Vosk** ist leicht und liefert
jedes Wort sofort, dafür ungenau. **faster-whisper** ist genau, rechnet aber
für jeden Abschnitt knapp zwei Sekunden und taugt deshalb nicht für die
Anzeige beim Sprechen. Fehlt das Vosk-Modell, erscheint der Text erst nach
jeder Pause.

Das Mikrofon kommt über `parecord` (aus `pulseaudio-utils`) oder ersatzweise
`arecord`. Der Ton läuft direkt in die Erkennung, wird nicht auf die Platte
geschrieben und verlässt den Rechner nicht.

**Einrichten.** Beim ersten Klick fragt die App, ob sie das Diktieren
einrichten darf. Sie legt dann unter `~/.local/share/schreibhilfe/diktat`
einen eigenen Python-Ordner (venv) an und lädt einmalig rund 650 MB. Danach
braucht das Diktieren kein Internet mehr. Von Hand geht es so:

```bash
./linux/diktat-einrichten.sh                  # Whisper-Modell „small“, der Mittelweg
./linux/diktat-einrichten.sh --modell base    # kleiner und ungenauer
./linux/diktat-einrichten.sh --modell medium  # größer und besser
```

Wer ein anderes Modell als `small` eingerichtet hat, sagt es der App über die
Umgebungsvariable `SCHREIBHILFE_DIKTAT_MODELL`, zum Beispiel
`SCHREIBHILFE_DIKTAT_MODELL=medium schreibhilfe`.

## Wo die Nutzerdaten liegen

Entschieden wird an einer Stelle, in `services/pfade.py`, und zwar aus der
Lage des Programms, nie aus dem Arbeitsverzeichnis:

* **Aus dem Projektordner** (der Ordner gehört dir, oder `linux/benutzer/`
  gibt es schon): Alles liegt in `linux/benutzer/`, also
  `einstellungen.json`, `linux.json`, `text.txt` und `fenster-gtk.json`. Der
  Ordner steht in `.gitignore`, der Schlüssel gelangt also nie ins Repo. Beim
  ersten Start wird aus den alten Orten (`~/.config/schreibhilfe`,
  `~/.local/share/schreibhilfe`) **kopiert**, nie gelöscht.
* **Installiert** (der Programmordner gehört root): getrennt nach XDG, siehe
  Tabelle oben.

Piper-Stimmen (`./stimme-holen.sh`, etwa 90 MB) liegen unter
`~/.local/share/schreibhilfe/piper` oder, beim Start aus dem Projektordner,
unter `linux/benutzer/piper`. Das Diktieren liegt in beiden Fällen unter
`~/.local/share/schreibhilfe/diktat`, damit es nie im Repo landet.

## Aufbau

```
main.py                     Einstiegspunkt (prüft GTK, startet application)
application.py              Gtk.Application: Kennung, Programmname, CSS, Symbol
window.py                   Hauptfenster: Stapel aus Schreib- und Einstellungsansicht,
                            Diktier-Knopf
ui/editor.py                Schreibfeld (GtkSourceView): Wortstreifen, grüne Stellen, Strg+Z
ui/funde.py                 Fundkarten
ui/ki_kasten.py             Für wen? / Zettel / KI-Knöpfe
ui/einstellungen.py         Einstellungsansicht
services/pfade.py           alle Pfade: Programm, Daten, Nutzerdaten (pathlib, XDG)
services/pruefung.py        die Prüfung, Python-Übersetzung der Regeln aus online/js/app.js
services/klang.py           Kölner Phonetik, Wortvorschläge
services/ki.py              Anweisungen, Claude, Ollama, Kosten
services/einstellungen.py   Einstellungen, Gedächtnis, Sicherungs-Text
services/vorlesen.py        Piper oder spd-say
services/diktat.py          Mikrofon und Erkenner starten und stoppen
services/diktat_lauf.py     eigener Prozess: Ton rein, Text raus (Vosk und faster-whisper)
daten/                      Wörterliste und Regeln, Kopie von online/daten/
resources/                  Symbol, CSS
tests/                      Tests
benutzer/                   Einstellungen und Text beim Start aus dem Ordner (nicht im Repo)

run-app.sh                  Start aus dem Projektordner
install.sh                  Menüeintrag im Benutzerordner (ohne Paket)
diktat-einrichten.sh        richtet das Diktieren ein
build-deb.sh                baut das Debian-Paket
debian/                     Paketbeschreibung (debhelper)
packaging/                  Starter, Desktop-Datei, Handbuchseite fürs Paket
```

Die Oberfläche rechnet nie selbst. KI und Vorlesen laufen in
Hintergrundfäden, die Spracherkennung sogar in einem eigenen Prozess.

## Tests

```bash
python3 -m unittest discover -s linux/tests -t linux            # Dienste, ohne Fenster
SCHREIBHILFE_GUI_TEST=1 python3 -m unittest discover -s linux/tests -t linux   # mit Fenster
```

Die Tests lenken `linux/benutzer` in einen Wegwerf-Ordner um. Der GUI-Test
öffnet kurz ein echtes Fenster auf dem aktuellen Bildschirm.

Ohne sichtbares Fenster (`sudo apt install xvfb`):

```bash
SCHREIBHILFE_GUI_TEST=1 GDK_BACKEND=x11 xvfb-run -a python3 -m unittest discover -s linux/tests -t linux
```

Skripte und Paket prüfen (`sudo apt install shellcheck desktop-file-utils lintian`):

```bash
shellcheck linux/build-deb.sh linux/run-app.sh linux/diktat-einrichten.sh linux/packaging/schreibhilfe
desktop-file-validate linux/packaging/stevie-schreibhilfe.desktop
./linux/build-deb.sh --pruefen
```

Dasselbe läuft auf GitHub in `.github/workflows/linux-deb.yml`, dort
zusätzlich Installieren, Starten und Entfernen des Pakets.

## Fehlerdiagnose

| Meldung oder Verhalten | Abhilfe |
|---|---|
| „Schreibhilfe braucht GTK 3 für Python“ | `sudo apt install python3-gi gir1.2-gtk-3.0` |
| `python3 linux/main.py` scheitert an GTK, obwohl es installiert ist | Ein aktives venv ohne PyGObject. `deactivate` oder `/usr/bin/python3` nehmen. Der Paket-Starter nutzt immer `/usr/bin/python3`. |
| Zwei „Schreibhilfe“ im Menü | `./linux/install.sh --weg` entfernt den Eintrag aus dem Projektordner |
| Kein Mikrofon-Knopf | Es fehlt ein Aufnahmeprogramm: `sudo apt install pulseaudio-utils` |
| Einrichten des Diktierens scheitert | `sudo apt install python3-venv`, dann `./linux/diktat-einrichten.sh` im Terminal starten und die Meldung lesen |
| Text erscheint erst nach der Pause | Das Vosk-Modell fehlt. `./linux/diktat-einrichten.sh` noch einmal laufen lassen, es holt nur, was fehlt. |
| Vorlesen grau | `sudo apt install speech-dispatcher` oder Piper mit `./stimme-holen.sh` |
| KI-Knöpfe grau | Schlüssel oder Ollama-Modell in den Einstellungen eintragen |
| `build-deb.sh`: „Es fehlt: …“ | `sudo apt install build-essential dpkg-dev debhelper librsvg2-bin python3` |

Die Ausgaben der App sieht man, wenn man `schreibhilfe` im Terminal startet.

## Bekannte Einschränkungen

* `/opt` ist nach Debian-Policy lokaler Software vorbehalten. Das Paket ist
  für die eigene Installation gedacht, nicht fürs Debian-Archiv. lintian
  meldet das (`dir-or-file-in-opt`) und ist dafür per Override still.
* Getestet auf Ubuntu 24.04 (Container mit Xvfb). Auf Linux Mint 22.3 selbst
  noch nicht, unter Wayland ebenfalls nicht (Cinnamon läuft unter X11).

## Herkunft

Die erste Linux-Fassung war ein GTK-Rahmen um `WebKit2.WebView`, der einen
lokalen Server startete und `online/index.html` lud, also die Web-App im
Fenster. Sie ist entfernt, `run-app.sh` startet jetzt `main.py`. Die Prüfung
in `services/pruefung.py` stammt aus der früheren LibreOffice-Erweiterung,
die es im Repo nicht mehr gibt.
