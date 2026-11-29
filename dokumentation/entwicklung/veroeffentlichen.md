# Ändern, bauen, veröffentlichen

## Was ein Push auslöst

Ein Push baut und prüft, veröffentlicht aber nicht jedes Mal:

* **GitHub Pages** zieht nach etwa einer Minute nach, sobald auf `main` etwas
  unter `online/` geändert wurde (`.github/workflows/seite.yml`).
* **Die APK** wird auf jedem Zweig gebaut und hängt dann als Artefakt am Lauf
  (`.github/workflows/android.yml`). **Ein Release entsteht nur aus einem
  Tag** wie `v1.0.2`. So gibt es immer genau eine neueste Fassung, und der
  Download-Link zeigt darauf.
* **Das Debian-Paket** baut `.github/workflows/linux-deb.yml` bei Änderungen
  unter `linux/` oder `online/daten/` und probiert Installieren, Starten und
  Entfernen aus. Veröffentlicht wird es nicht, es hängt als Artefakt am Lauf.

Der APK-Workflow prüft nach dem Bauen selbst nach, ob `assets/www` wirklich in
der APK steckt, und bricht sonst ab. Ein früherer Lauf war grün und lieferte
trotzdem eine leere APK. Die App wäre auf dem Handy weiß geblieben.

## Eine neue Fassung herausgeben

1. `versionCode` und `versionName` in `android/app/build.gradle` hochsetzen.
   Sie stehen dort fest und nicht nur in einer Umgebungsvariablen, denn
   F-Droid baut ohne die.
2. Einen Eintrag unter
   `fastlane/metadata/android/de-DE/changelogs/<versionCode>.txt` anlegen,
   dasselbe auf Englisch unter `en-US/`. Beide Läden zeigen ihn als „Was ist
   neu".
3. Tag setzen und pushen:

```bash
git tag -a v1.0.2 -m "was neu ist" && git push origin v1.0.2
```

GitHub baut dann von selbst und legt ein Release an, `/releases/latest/`
zeigt darauf. IzzyOnDroid holt sich die APK von dort, bei F-Droid sorgt
`UpdateCheckMode: Tags` dafür. Ein zweiter Antrag ist in beiden Fällen nie
wieder nötig.

## Den Zwischenspeicher im Browser erneuern

**Bei jeder Änderung an `online/index.html`, `online/css/` oder `online/js/`
gehört die Zahl in `online/sw.js` (`schreibhilfe-vN`) hoch.** Sonst liefert
der Service Worker installierten Browser-Fassungen weiter die alten Dateien
aus seinem Zwischenspeicher.

In der **Android-App** ist er abgeschaltet. Dort liegen die Dateien in der
APK, offline ist ohnehin alles da, und sein Zwischenspeicher würde sonst das
App-Update überleben. Eine Installation aus der Zeit davor meldet ihn beim
ersten Start selbst ab.

## Symbole neu erzeugen

Nur nötig, wenn sich `icon.svg` oder `icon-maskable.svg` ändert. Im Ordner
`online/`:

```bash
inkscape icon.svg -w 192 -h 192 -o icon-192.png && inkscape icon.svg -w 512 -h 512 -o icon-512.png && inkscape icon-maskable.svg -w 512 -h 512 -o icon-maskable-512.png
```

Danach die Zahl in `sw.js` hochsetzen, wie oben beschrieben.

## Am PC ausprobieren

Die Web-App im Browser:

```bash
cd online && python3 -m http.server 8321
```

Dann <http://localhost:8321> öffnen. Das `cd` muss sein. Die Seite liegt in
`online/`, vom Wurzelverzeichnis aus käme nur eine Ordnerliste.

Die Linux-App startet aus dem Projektordner mit `./linux/run-app.sh`, siehe
[Linux-App entwickeln](linux-entwicklung.md).

## Signaturschlüssel für die APK

Ohne festen Schlüssel bekommt jede APK eine andere Signatur. Android
verweigert dann das Drüber-Installieren, und man müsste jedes Mal
deinstallieren. Text und API-Schlüssel wären dabei weg.

Der Schlüssel liegt außerhalb des Repos unter `~/schreibhilfe-signatur/`. Neu
angelegt wird er einmalig so:

```bash
keytool -genkeypair -v -keystore schreibhilfe.jks -keyalg RSA -keysize 2048 \
        -validity 10000 -alias schreibhilfe
```

Dann in GitHub hinterlegen (*Settings → Secrets and variables → Actions*):

| Name | Inhalt |
|---|---|
| `SIGNIER_KEYSTORE_B64` | Ausgabe von `base64 -w0 schreibhilfe.jks` |
| `SIGNIER_KEYSTORE_PASSWORT` | das Passwort für die Datei |
| `SIGNIER_ALIAS` | `schreibhilfe` |
| `SIGNIER_ALIAS_PASSWORT` | das Passwort für den Alias |

**Die `.jks`-Datei gut sichern.** Geht sie verloren, lässt sich nie wieder ein
Update über eine bestehende Installation legen.

Solange die Secrets fehlen, baut GitHub eine Debug-APK. Die lässt sich
installieren und benutzen, nur Updates darüber gehen dann nicht.
