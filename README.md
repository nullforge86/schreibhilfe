# Schreib | hilfe

Eine Schreibhilfe fürs Handy und für den PC. Sie sucht die Fehler, die ein
normaler Rechtschreibprüfer nicht finden kann, weil beide Schreibweisen
richtige Wörter sind: das und dass, seit und seid, wider und wieder. Jeder
Fund steht als eigene Karte mit Erklärung da, und nichts ändert sich von
allein.

Kein App Store, kein Konto, keine Anmeldung. Ohne den KI-Knopf verlässt kein
Wort das Gerät.

<table>
<tr>
<td width="33%"><img src="fastlane/metadata/android/de-DE/images/phoneScreenshots/1-pruefen.png" alt="Ein Widerspruchsbrief, darunter zwei Fundkarten: glaube das wird zu glaube, dass; Wir hat zu Wir haben."></td>
<td width="33%"><img src="fastlane/metadata/android/de-DE/images/phoneScreenshots/2-vorschlag.png" alt="Beim Tippen von wid stehen unter dem Feld die Woerter widerspruch, wider, widme zur Wahl."></td>
<td width="33%"><img src="fastlane/metadata/android/de-DE/images/phoneScreenshots/3-klang.png" alt="kwalitaet getippt, darunter steht als erster Vorschlag Qualitaet."></td>
</tr>
<tr>
<td><b>Pr&uuml;fen.</b> Jeder Fund als eigene Karte, mit Erkl&auml;rung. Nichts &auml;ndert sich von allein.</td>
<td><b>Weiter mit.</b> Ab drei Buchstaben stehen passende W&ouml;rter da. Wiedererkennen ist leichter als Erinnern.</td>
<td><b>Meintest du.</b> Gesucht wird nach dem Klang: &bdquo;kwalit&auml;t&ldquo; findet Qualit&auml;t.</td>
</tr>
</table>

## Herunterladen

**Handy (Android):**
**[schreibhilfe.apk herunterladen](https://github.com/nullforge86/schreibhilfe/releases/latest/download/schreibhilfe.apk)**.
Den Link im Handy-Browser öffnen, die Datei antippen und installieren. Der
Link zeigt immer auf die neueste Fassung. Schritt für Schritt steht es in der
[Installationsanleitung fürs Handy](dokumentation/benutzerhandbuch/handy-installieren.md).

**Browser, ohne Installation:** <https://nullforge86.github.io/schreibhilfe/>

**PC (Linux Mint, Ubuntu):** eine eigene Anwendung, ohne Browser.

```bash
git clone https://github.com/nullforge86/schreibhilfe.git
cd schreibhilfe
./linux/build-deb.sh
sudo apt install ./linux/dist/stevie-schreibhilfe_*_all.deb
```

Danach startet sie über das Anwendungsmenü oder mit `schreibhilfe` im
Terminal. Welche Pakete zum Bauen nötig sind und wie es ohne Paket geht,
steht in der [Anleitung zur Linux-App](dokumentation/benutzerhandbuch/linux-app.md).

## Was die Schreibhilfe kann

- **Prüfen** findet Verwechslungen wie das/dass, „wir hat", „größer wie",
  fehlende Kommas vor weil, dass, wenn und aber, doppelte Wörter und zu lange
  Sätze. Lieber eine Lücke als ein falscher Alarm: Was auch richtige Sätze
  anmeckern würde, bleibt draußen.
- **Wortleiste** unter dem Feld. Sie schreibt angefangene Wörter zu Ende und
  sucht nach dem Klang. So wird aus „fileicht" vielleicht.
- **Vorlesen** des eigenen Textes, weil das Ohr über Fehler stolpert, die das
  Auge überliest.
- **Aus jeder App heraus:** Text in WhatsApp markieren, prüfen und verbessert
  zurückgeben.
- **KI auf Wunsch:** den ganzen Text korrigieren, verständlicher formulieren
  oder übersetzen. Mit eigenem Schlüssel bei Anthropic oder am PC kostenlos
  über Ollama.
- **Diktieren** in der Linux-App, offline auf dem eigenen Rechner.

Was das Handy schon selbst kann, baut die App nicht nach. Diktieren,
Wortvorschläge der Tastatur, Teilen, Hell/Dunkel und Schriftgröße kommen von
Android.

## Offline und online

**Ohne Konto und ohne Internet:** Schreiben, Prüfen, Wortleiste, Vorlesen,
Speichern, in der Linux-App auch Diktieren.

**Nur nach eigener Einrichtung:**

| Funktion | Voraussetzung | Internet |
|---|---|---|
| KI über Claude | eigener API-Schlüssel bei Anthropic, Guthaben | ja, der Text geht an Anthropic |
| KI über Ollama (PC) | Ollama mit einem Modell | nur zum Laden des Modells |
| Bessere Stimme am PC | `./stimme-holen.sh` | nur zum Laden |
| Diktieren (Linux-App) | einmalige Einrichtung beim ersten Klick | nur zum Laden |

## Datenschutz

Der Text bleibt auf dem Gerät. Er geht nur dann hinaus, wenn du den KI-Knopf
drückst und Claude gewählt hast. Einzelheiten stehen unter
[Datenschutz](dokumentation/benutzerhandbuch/datenschutz.md).

## Hilfe und Dokumentation

**Benutzerhandbuch**

- [Aufs Handy installieren](dokumentation/benutzerhandbuch/handy-installieren.md)
- [Aus WhatsApp und anderen Apps heraus prüfen](dokumentation/benutzerhandbuch/aus-anderen-apps.md)
- [Die Schreibhilfe-Tastatur (Android)](dokumentation/benutzerhandbuch/tastatur.md)
- [Prüfen und Wortleiste](dokumentation/benutzerhandbuch/pruefen-und-wortleiste.md)
- [Vorlesen und Stimmen](dokumentation/benutzerhandbuch/vorlesen.md)
- [KI: Korrigieren, Formulieren, Übersetzen](dokumentation/benutzerhandbuch/ki.md)
- [KI vom eigenen Rechner (Ollama)](dokumentation/benutzerhandbuch/ollama.md)
- [Aussehen: Hell/Dunkel, Schrift, Farben](dokumentation/benutzerhandbuch/aussehen.md)
- [Die Linux-App](dokumentation/benutzerhandbuch/linux-app.md)
- [Datenschutz](dokumentation/benutzerhandbuch/datenschutz.md)

**Entwicklung**

- [Projektaufbau: was liegt wo](dokumentation/README.md)
- [Ändern, bauen, veröffentlichen](dokumentation/entwicklung/veroeffentlichen.md)
- [Linux-App entwickeln](dokumentation/entwicklung/linux-entwicklung.md)
- [In einen freien App-Laden bringen](dokumentation/entwicklung/app-laeden.md)

## Lizenz

Die Schreibhilfe steht unter der [MIT-Lizenz](LICENSE).
