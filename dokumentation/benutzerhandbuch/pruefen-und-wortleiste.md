# Prüfen und Wortleiste

## Was die App macht und was Android schon macht

Die App baut **nicht** nach, was das Handy schon kann. Sie ergänzt nur, was
fehlt:

| Aufgabe | Wer macht das |
|---|---|
| Diktieren (sprechen statt tippen) | **Deine Tastatur**: Mikrofon-Taste auf Gboard. Am PC hat die [Linux-App](linux-app.md#diktieren) einen eigenen Knopf. |
| Wortvorschläge, Textbausteine | **Deine Tastatur**: Wörterbuch und Textersetzung |
| Einzelne Tippfehler rot unterringeln | **Deine Tastatur**: antippen, Vorschlag wählen |
| Teilen an WhatsApp, Facebook, Kontakte | **Android**: das System-Teilen-Menü |
| Ausgewählten Text vorlesen | **Android**: „Vorlesen" bzw. Auswahl vorlesen |
| Hell/Dunkel, Schriftgröße, Farbpalette | **Android**: die App übernimmt sie |
| das/dass, seit/seid, wider/wieder | ➜ **diese App** |
| „größer wie" → „größer als" | ➜ **diese App** |
| „wir hat" → „wir haben" | ➜ **diese App** |
| Komma vor „weil", „dass", „wenn", „aber" | ➜ **diese App** |
| Doppelte Wörter, Abstände, Satzanfänge | ➜ **diese App** |
| Zu lange Sätze, fehlender Punkt am Ende | ➜ **diese App** |
| Zeigen, an welchem Wort man gerade schreibt | ➜ **diese App** |
| „kwalität" → Qualität, „fileicht" → vielleicht | ➜ **diese App** |
| Ein angefangenes Wort zu Ende schreiben | ➜ **diese App** |
| Den eigenen Text im Feld anhören | ➜ **diese App** |
| Ganzen Text auf einmal korrigieren lassen | ➜ **diese App** (KI-Korrektur) |
| In eine andere Sprache übersetzen | ➜ **diese App** (⋮ → Übersetzen) |
| Sätze verständlicher formulieren | ➜ **diese App** (Vorschläge) |
| Sagen, für wen der Text ist und worum es geht | ➜ **diese App** (Felder unten) |
| Text aufbewahren und weiterreichen | ➜ **diese App** |

## Prüfen

Der Knopf **„Prüfen"** sucht ausdrücklich nur nach Fehlern, die ein
Rechtschreibprüfer nicht finden *kann*, weil beide Schreibweisen für sich
genommen richtige Wörter sind. Jeder Fund wird einzeln angezeigt. Nichts
ändert sich von allein, und **„Rückgängig"** holt jede Änderung zurück.

Wem das zu viele Schritte sind: **„Alles ändern"** über dem Feld wendet alles
auf einmal an, und die geänderten Stellen leuchten grün. Auch das nimmt
„Rückgängig" zurück.

Es gibt drei Sorten von Funden. Welche es ist, steht als Wort oben auf der
Karte. Eine Farbe allein müsste man erst lernen.

* **„Sicher falsch".** „Wir hat" wird zu „Wir haben", der Satzanfang wird
  großgeschrieben, das doppelte Wort fliegt raus.
* **„Kommt drauf an".** Das fehlende Komma vor „weil", „dass" statt „das", der
  Punkt am Ende. Lies die Stelle noch einmal, bevor du änderst.
* **„Zum Nachdenken".** Ein Hinweis zum Satzbau, kein Fehler: ein Satz mit
  30 Wörtern, eine Kette aus lauter „und", eine Klammer ohne Gegenstück. Hier
  gibt es nichts zu ersetzen und deshalb auch keinen Knopf. Das entscheidest
  du selbst.

Lieber eine Lücke als ein falscher Alarm. Regeln, die auch richtige Sätze
anmeckern würden, sind bewusst nicht drin. „Das Buch, das ich gelesen habe"
bleibt deshalb in Ruhe, „seit ihr Vater krank ist" ebenso.

Wer ohnehin unsicher ist, den bringt ein falscher Alarm weiter vom Weg ab als
eine übersehene Stelle. Die App kann deshalb nicht versprechen, dass ein Text
am Ende fehlerfrei ist. Bei wichtigen Briefen bleibt eine zweite Person, die
gegenliest, die beste Prüfung.

## Der Streifen beim Schreiben

Beim Schreiben liegt ein farbiger Streifen hinter dem Wort, an dem du gerade
bist. So geht die Stelle nicht verloren, wenn der Blick kurz abschweift.
Abschalten lässt er sich im Zahnrad. Der Streifen liegt *hinter* dem Text,
nicht darin. Die Tastatur unterringelt weiterhin, und Markieren und Diktieren
merken nichts davon.

## Die Wortleiste

Unter dem Feld steht eine Leiste mit Wörtern, mal zum Fortsetzen, mal zum
Verbessern. Welches von beidem, ergibt sich von selbst. Gibt es Wörter, die so
anfangen wie das Getippte, ist es ein Anfang und wird fortgesetzt (*„Weiter
mit"*). Gibt es keine, ist das Wort fertig getippt und offenbar falsch. Dann
stehen dort Verbesserungen (*„Meintest du"*). Gesucht wird in denselben
355.321 Wörtern, mit denen die App auch zusammengetippte Wörter trennt.

Das wirkt wie ein Widerspruch zur Tabelle oben, nach der nichts nachgebaut
wird, was die Tastatur schon kann. Es sind aber zwei verschiedene Dinge:

* Die Tastatur rät das **nächste** Wort aus dem, was üblich ist. Die Leiste
  hier vervollständigt das Wort, das **gerade dasteht**. Bei „wid" also
  *Widerspruch*, nicht *wird*.
* Und sie sucht nach dem **Klang**, nicht nach Buchstaben. Wer Legasthenie
  hat, vertippt sich selten um einen Buchstaben. Er schreibt, wie er hört. Von
  „kwalität" zu „Qualität" sind es drei Änderungen, für jede Tippfehlersuche
  ist das zu weit. Nach dem Klang ist es dasselbe Wort. Dahinter steckt die
  Kölner Phonetik von 1969, die fürs Deutsche gemacht ist.

Die Leiste füttert **nur die Vorschläge, nicht die Prüfung**. Der Klang findet
mehr, aber auch mehr daneben. Als Angebot ist das richtig, als gemeldeter Fund
wäre es falsch. Für den Knopf *Prüfen* gilt „lieber eine Lücke als ein
falscher Alarm" unverändert.

Weiter: [Vorlesen und Stimmen](vorlesen.md)
