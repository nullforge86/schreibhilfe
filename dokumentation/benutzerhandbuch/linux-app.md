# Die Linux-App

Für Linux Mint und Ubuntu gibt es eine eigene GTK-3-Anwendung. Sie braucht
keinen Browser und keinen Webserver und prüft mit derselben Wörterliste und
denselben Regeln wie die App am Handy. Titelleiste und Rahmen zeichnet
Cinnamon mit deinem Theme, darunter liegen Menüleiste, Werkzeugleiste,
Schreibfeld, Fundkarten und Statuszeile.

## Voraussetzungen

Linux Mint 22.x bzw. Ubuntu 24.04 mit Python 3.12.

```bash
sudo apt install python3-gi gir1.2-gtk-3.0                  # Pflicht
sudo apt install gir1.2-gtksource-3.0 speech-dispatcher     # empfohlen: Strg+Z im Feld, Vorlesen
sudo apt install pulseaudio-utils python3-venv              # nur fürs Diktieren
```

## Installieren als Debian-Paket (empfohlen)

Im Projektordner:

```bash
sudo apt install build-essential dpkg-dev debhelper librsvg2-bin   # nur zum Bauen
./linux/build-deb.sh                                               # baut nach linux/dist/
sudo apt install ./linux/dist/stevie-schreibhilfe_*_all.deb
```

Danach startet die App über das Anwendungsmenü („Schreibhilfe" unter Büro)
oder mit `schreibhilfe` im Terminal. Ein zweiter Start holt das laufende
Fenster nach vorn. `man schreibhilfe` zeigt die Handbuchseite.

Das Paket ersetzt das ältere Paket `schreibhilfe` (1.0.2, unter
`/opt/schreibhilfe`), apt entfernt es beim Installieren.

**Entfernen:**

```bash
sudo apt remove stevie-schreibhilfe
```

Einstellungen, Texte und das eingerichtete Diktieren bleiben dabei erhalten,
auch bei `apt purge`. Wer den Platz zurückhaben will, löscht
`~/.config/schreibhilfe` und `~/.local/share/schreibhilfe` von Hand.

## Ohne Paket starten

```bash
./linux/install.sh        # prüft Voraussetzungen, legt Menüeintrag und Symbol an
./linux/run-app.sh        # startet die App
```

`install.sh` braucht kein `sudo`. `./linux/install.sh --weg` nimmt den
Menüeintrag wieder heraus, Texte und Einstellungen bleiben. Wer Paket und
`install.sh` beide benutzt hat, sieht zwei „Schreibhilfe" im Menü und sollte
den zweiten Eintrag so entfernen.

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
[Ollama-Modell](ollama.md) gewählt ist. Ohne KI-Knopf verlässt kein Wort den
Rechner.

## Diktieren

Am Handy diktiert die Tastatur. Am PC gibt es keine, die das kann, deshalb hat
die Linux-App einen eigenen Knopf.

Ein Klick auf das große Mikrofon unten rechts im Schreibfeld (oder Strg+D)
schaltet das Diktat ein, der Knopf wird rot. Dann einfach sprechen. Die Wörter
erscheinen schon beim Sprechen am Zeiger, noch ohne Satzzeichen und manchmal
ungenau. Nach jeder Sprechpause wird der Abschnitt sorgfältig nachgerechnet
und durch die saubere Fassung ersetzt. Ein zweiter Klick beendet das Diktat.

Dahinter arbeiten zwei Erkenner nebeneinander. **Vosk** ist leicht und liefert
jedes Wort sofort, dafür ungenau. **faster-whisper** ist genau, braucht aber
für jeden Abschnitt knapp zwei Sekunden und taugt deshalb nicht für die
Anzeige beim Sprechen. Fehlt das Vosk-Modell, erscheint der Text erst nach
jeder Pause.

Das Mikrofon kommt über `parecord` (aus `pulseaudio-utils`) oder ersatzweise
`arecord`. Der Ton läuft direkt in die Erkennung, wird nicht auf die Platte
geschrieben und verlässt den Rechner nicht.

**Einrichten.** Beim ersten Klick fragt die App, ob sie das Diktieren
einrichten darf. Sie legt dann unter `~/.local/share/schreibhilfe/diktat`
einen eigenen Python-Ordner an und lädt einmalig rund 650 MB. Danach braucht
das Diktieren kein Internet mehr. Von Hand geht es im Projektordner so:

```bash
./linux/diktat-einrichten.sh                  # Whisper-Modell „small", der Mittelweg
./linux/diktat-einrichten.sh --modell base    # kleiner und ungenauer
./linux/diktat-einrichten.sh --modell medium  # größer und besser
```

Wer ein anderes Modell als `small` eingerichtet hat, sagt es der App über die
Umgebungsvariable `SCHREIBHILFE_DIKTAT_MODELL`, zum Beispiel
`SCHREIBHILFE_DIKTAT_MODELL=medium schreibhilfe`.

## Vom Handy oder Browser herüberwechseln

Die Linux-App fängt mit leerem Gedächtnis an, also ohne die Wörter, die die
App am Handy gelernt hat. Abhilfe: Am Handy oder im Browser unter Zahnrad,
*Gedächtnis* auf **Sichern** tippen. Das legt einen Sicherungs-Text in die
Zwischenablage. Diesen Text auf den PC bringen, etwa per Mail an dich selbst,
in die Zwischenablage kopieren und in der Linux-App unter Einstellungen,
*Gedächtnis* auf **Einspielen** klicken. Der Sicherungs-Text enthält keinen
API-Schlüssel.

## Wo die Daten liegen

| Was | Wo |
|---|---|
| Einstellungen, Schlüssel, Gedächtnis | `~/.config/schreibhilfe/einstellungen.json` (nur für dich lesbar) |
| Schrift, Hell/Dunkel, Stimme | `~/.config/schreibhilfe/linux.json` |
| Text im Feld, Fenstergröße | `~/.local/share/schreibhilfe/` |
| Piper-Stimmen | `~/.local/share/schreibhilfe/piper/` |
| Diktieren | `~/.local/share/schreibhilfe/diktat/` |
| Programm (nur lesen) | `/opt/stevie-empire/schreibhilfe/` |

Startet man die App aus dem Projektordner statt aus dem Paket, liegen
Einstellungen und Text in `linux/benutzer/`. Näheres unter
[Linux-App entwickeln](../entwicklung/linux-entwicklung.md).

## Wenn etwas nicht geht

| Meldung oder Verhalten | Abhilfe |
|---|---|
| „Schreibhilfe braucht GTK 3 für Python" | `sudo apt install python3-gi gir1.2-gtk-3.0` |
| `python3 linux/main.py` scheitert an GTK, obwohl es installiert ist | Ein aktives venv ohne PyGObject. `deactivate` oder `/usr/bin/python3` nehmen. Der Paket-Starter nutzt immer `/usr/bin/python3`. |
| Zwei „Schreibhilfe" im Menü | `./linux/install.sh --weg` entfernt den Eintrag aus dem Projektordner |
| Kein Mikrofon-Knopf | Es fehlt ein Aufnahmeprogramm: `sudo apt install pulseaudio-utils` |
| Einrichten des Diktierens scheitert | `sudo apt install python3-venv`, dann `./linux/diktat-einrichten.sh` im Terminal starten und die Meldung lesen |
| Text erscheint erst nach der Pause | Das Vosk-Modell fehlt. `./linux/diktat-einrichten.sh` noch einmal laufen lassen. |
| Vorlesen grau | `sudo apt install speech-dispatcher` oder Piper mit `./stimme-holen.sh` |
| KI-Knöpfe grau | Schlüssel oder Ollama-Modell in den Einstellungen eintragen |
| `build-deb.sh`: „Es fehlt: …" | `sudo apt install build-essential dpkg-dev debhelper librsvg2-bin python3` |

Die Ausgaben der App sieht man, wenn man `schreibhilfe` im Terminal startet.

Weiter: [Datenschutz](datenschutz.md)
