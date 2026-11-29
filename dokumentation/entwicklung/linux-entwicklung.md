# Linux-App entwickeln

Wie man die App benutzt und installiert, steht im
[Benutzerhandbuch](../benutzerhandbuch/linux-app.md). Hier geht es um den
Code, die Tests und den Paketbau.

## Aus dem Projektordner starten

```bash
./linux/install.sh        # prüft Voraussetzungen, legt Menüeintrag und Symbol in ~/.local/share an
./linux/run-app.sh        # startet die App und erneuert dabei den Menüeintrag
python3 linux/main.py     # oder direkt, von jedem Arbeitsverzeichnis aus
```

`install.sh` braucht kein `sudo` und ändert keine Cinnamon-Einstellung.
`./linux/install.sh --weg` nimmt den Eintrag zurück. Ein zweiter Start holt
das laufende Fenster nach vorn (Gtk.Application).

## Wo die Nutzerdaten liegen

Entschieden wird an einer Stelle, in `services/pfade.py`, und zwar aus der
Lage des Programms, nie aus dem Arbeitsverzeichnis:

* **Aus dem Projektordner** (der Ordner gehört dir, oder `linux/benutzer/`
  gibt es schon): Alles liegt in `linux/benutzer/`, also
  `einstellungen.json`, `linux.json`, `text.txt` und `fenster-gtk.json`. Der
  Ordner steht in `.gitignore`, der Schlüssel gelangt also nie ins Repo. Beim
  ersten Start wird aus den alten Orten (`~/.config/schreibhilfe`,
  `~/.local/share/schreibhilfe`) **kopiert**, nie gelöscht.
* **Installiert** (der Programmordner gehört root): getrennt nach XDG unter
  `~/.config/schreibhilfe` und `~/.local/share/schreibhilfe`. Gesetzte
  `XDG_CONFIG_HOME` und `XDG_DATA_HOME` gelten statt dieser Orte. Ins
  Installationsverzeichnis wird nie geschrieben.

Piper-Stimmen liegen unter `~/.local/share/schreibhilfe/piper` oder, beim
Start aus dem Projektordner, unter `linux/benutzer/piper`. Das Diktieren liegt
in beiden Fällen unter `~/.local/share/schreibhilfe/diktat`, damit es nie im
Repo landet.

## Aufbau

```text
linux/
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

Prüfregeln und KI-Anweisungen stehen auch in `online/js/app.js`. Wer sie hier
ändert, ändert sie dort mit, siehe [Projektaufbau](../README.md#vorsicht-regeln-und-ki-anweisungen-stehen-doppelt-da).

## Das Debian-Paket

```bash
sudo apt install build-essential dpkg-dev debhelper librsvg2-bin lintian
./linux/build-deb.sh                # baut nach linux/dist/, installiert nichts
./linux/build-deb.sh --pruefen      # zusätzlich dpkg-deb --info/--contents und lintian
```

`build-deb.sh` baut in einer Wegwerf-Kopie und lässt `linux/benutzer/`
(Schlüssel, Text) außen vor. Beim Bauen laufen die Tests der Dienste mit,
`DEB_BUILD_OPTIONS=nocheck` schaltet sie ab.

| Was | Wo |
|---|---|
| Programm, Wörterliste, Regeln, Symbol | `/opt/stevie-empire/schreibhilfe/` |
| Starter | `/opt/stevie-empire/schreibhilfe/bin/schreibhilfe` |
| Befehl im Terminal | `/usr/bin/schreibhilfe` (Link aus dem Paket) |
| Menüeintrag | `/usr/share/applications/stevie-schreibhilfe.desktop` |
| Symbol | `/usr/share/icons/hicolor/{scalable,16x16 … 512x512}/apps/stevie-schreibhilfe.*` |
| Handbuchseite | `packaging/schreibhilfe.1` |

Eine neue Fassung bekommt einen Eintrag oben in `debian/changelog`. Die
Versionsnummer in `packaging/schreibhilfe.1` zieht man von Hand mit.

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
