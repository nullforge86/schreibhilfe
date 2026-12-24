# KI: Korrigieren, Formulieren, Übersetzen

Die KI ist freiwillig. Alles andere funktioniert auch ohne sie. Solange kein
Schlüssel hinterlegt ist, bleiben die Knöpfe **KI-Korrektur** und
**Vorschläge** grau. Am PC geht es
auch ganz ohne Schlüssel, mit einem Modell auf dem eigenen Rechner, siehe
[Ollama](ollama.md).

## Einschalten

1. Schlüssel holen auf <https://platform.claude.com/settings/keys>
2. In der App oben rechts aufs Zahnrad tippen, Schlüssel einfügen, *Speichern*

Im Zahnrad stehen beide Adressen als Verweis, *Schlüssel erstellen* und
*Guthaben aufladen*. Sie öffnen den Browser, abtippen muss man also nichts.

Der Schlüssel bleibt **nur auf diesem Gerät** und geht beim Korrigieren an
niemanden außer Anthropic.

## Was die KI kann

* **KI-Korrektur**: Rechtschreibung und Grammatik. Den ganzen Text auf einmal korrigieren.
* **Vorschläge**: verständlicher formulieren. Die KI sucht die Sätze, die schwer zu lesen
  sind, und schlägt für jeden eine klarere Fassung vor. Die Vorschläge stehen
  einzeln in derselben Liste wie die Funde von „Prüfen": alter Satz, neuer
  Satz, ein kurzer Grund. Jeden übernimmst du einzeln, oder eben nicht.
* **Übersetzen** in eine von vierzehn Sprachen. Am Handy oben rechts auf ⋮,
  dann *Übersetzen* und die Sprache antippen. Deutsch steht mit in der
  Liste, für den umgekehrten Weg: fremdsprachigen Text ins Feld, Deutsch
  wählen, fertig.

Korrigieren und Übersetzen ersetzen den Text im Feld, **„Rückgängig"**
bringt das Original zurück. Dabei geht der Text an die Schnittstelle von
Anthropic. Ohne diese Knöpfe verlässt nichts das Gerät.

## „Für wen?" und der Zettel

Ein Widerspruch ans Jobcenter und eine Nachricht an den Nachbarn brauchen
nicht dasselbe. Direkt über den Knöpfen stehen deshalb zwei Felder:

* **Für wen?** Zur Wahl stehen `egal`, `Amt`, `Arbeit`, `Freunde`, `Forum` und
  `Bewerbung`. Jedes Wort bringt mehr mit als einen Ton: Anrede, Siezen oder
  Duzen, Länge, ob Absätze nötig sind. **Amt** bleibt auch dort sachlich, wo
  der Text ärgerlich klingt. Der Vorwurf bleibt inhaltlich stehen, nur im
  ruhigen Ton. **Voreingestellt ist `egal`.** Dann korrigiert die KI, ohne
  umzuschreiben.
* **Worum geht's?** Eine freiwillige Zeile zum Selberschreiben für alles, was
  in kein Wort passt, etwa *„Widerspruch gegen die Kürzung, kurz und
  höflich"*. Am Handy geht dafür auch das Mikrofon der Tastatur.

Beides wirkt auf **KI-Korrektur** und **Vorschläge**. Beim Übersetzen zählt
nur die Sprache. Was gewählt war, steht hinterher in der Meldung („Fertig
korrigiert · fürs Amt"). Eine Wahl, die man nicht sieht, wirkt sonst wie eine
Laune der Maschine.

Die Wahl bei „Für wen?" bleibt stehen, bis man sie ändert. Der Zettel dagegen
gehört zum Text: **„Löschen" räumt ihn mit weg**, und der Rückholpfeil bringt
ihn mit zurück. Sonst schriebe der Zettel vom weggeworfenen Brief beim
nächsten mit.

Der Sicherungs-Text trägt die Wahl bei „Für wen?" zwischen Handy und PC hin
und her. Den Zettel bewusst nicht.

> Bis August 2026 stand der **Tonfall** im Zahnrad, wo ihn niemand sah. Wer
> ihn eingestellt hatte, behält seine Wahl: *Förmlich (Amt)* wurde zu **Amt**,
> *Freundlich* zu **Freunde**. *Kurz und sachlich* hat kein eigenes Wort mehr,
> das schreibt man jetzt auf den Zettel.

## Was es kostet

Abgerechnet wird je eine Million „Token". Eine normale E-Mail hat ein paar
hundert.

| Modell | hinein | heraus |
|---|---|---|
| Opus 5 (beste Qualität) | 5 $ | 25 $ |
| Sonnet 5 (Mittelweg) | 3 $ | 15 $ |
| Haiku 4.5 (günstig, schnell) | 1 $ | 5 $ |

Für Briefe und Nachrichten reicht **Haiku 4.5** völlig. Ein Brief von 300
Wörtern kostet dort **rund 0,24 Cent**. Mit fünf Dollar Guthaben sind das
etwa zweitausend Briefe.

Die App rechnet selbst mit. Nach jeder Anfrage steht der Betrag hinter der
Meldung, und im Zahnrad steht, was bisher zusammengekommen ist. Der Zähler
läuft nur auf dem Gerät und lässt sich zurücksetzen.

Das Guthaben wird **im Voraus** bezahlt. Solange „Automatisches Neuladen" aus
ist, kann nichts über den geladenen Betrag hinaus anfallen. Ein
Claude-Pro-Abo hilft hier übrigens **nicht**. Es gilt für die Claude-App,
nicht für den Zugang über die Schnittstelle.

Weiter: [KI vom eigenen Rechner (Ollama)](ollama.md)
