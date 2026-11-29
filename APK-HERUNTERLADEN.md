# 📱 Schreibhilfe aufs Handy laden

## ⬇️ Direkt herunterladen (immer die neueste Fassung)

**➡️ [schreibhilfe.apk herunterladen](https://github.com/nullforge86/schreibhilfe/releases/latest/download/schreibhilfe.apk)**

Der Link zeigt immer auf die neueste Fassung und bleibt derselbe, auch wenn
eine neue erscheint. Am besten im Handy-Browser als **Lesezeichen** speichern.

*(Falls der Link mal klemmt: [alle Fassungen ansehen](https://github.com/nullforge86/schreibhilfe/releases/latest), dann unter „Assets" auf `schreibhilfe.apk` tippen.)*

## 📲 Installieren in 3 Schritten

1. Den Link oben **im Handy-Browser** öffnen. `schreibhilfe.apk` wird
   heruntergeladen.
2. Die Datei **öffnen**, über die Benachrichtigung oder in „Downloads".
3. Wenn Android fragt: **„Aus dieser Quelle installieren" erlauben**, dann
   **Installieren**.

Passiert beim Antippen nichts, fehlt die Freigabe. Sie steht unter
**Einstellungen → Apps → Spezieller App-Zugriff → Unbekannte Apps
installieren**. Dort den Browser bzw. die Dateien-App erlauben.

## ✍️ So sparst du dir den Umweg

Du musst die App **nicht** erst öffnen und dort schreiben. Schreib wie immer in
WhatsApp, Facebook oder der Mail-App und lass dann prüfen:

1. Text **markieren**
2. Im Markier-Menü auf **Schreibhilfe** tippen (bei vielen Handys hinter
   dem ⋮)
3. Der Text steht sofort da und ist schon geprüft
4. Korrigieren, dann **Zurückgeben**. Der verbesserte Text ersetzt die
   Markierung, und du bist wieder in der App, aus der er kam.

Fehlt „Schreibhilfe" im Markier-Menü, helfen die Kachel in den
Schnelleinstellungen oder der Weg über die Zwischenablage. Beides steht in der
[README](README.md#wenn-schreibhilfe-im-markier-menü-fehlt).

## ⚠️ Beim Aktualisieren

- **Nicht vorher deinstallieren.** Die neue APK einfach **über die alte drüber
  installieren**. Dann bleiben dein gespeicherter Text und dein API-Schlüssel
  erhalten.
- Liegt im Ordner „Downloads" noch die alte Datei? Dann die alte
  `schreibhilfe.apk` dort löschen, damit du sicher die neue erwischst.

## 🔑 Einmalig: Signaturschlüssel anlegen

Dieser Teil ist nur für den, der die App baut.

Ohne festen Schlüssel bekommt jede APK eine andere Signatur. Android
verweigert dann das Drüber-Installieren, und man müsste jedes Mal
deinstallieren. Text und API-Schlüssel wären dabei weg.

Einmal am PC anlegen:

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

**Die `.jks`-Datei gut aufheben.** Geht sie verloren, lässt sich nie wieder ein
Update über die bestehende Installation legen.

Solange die Schlüssel fehlen, baut GitHub eine Debug-APK. Die lässt sich
installieren und benutzen, nur Updates darüber gehen dann nicht.

Eine neue Fassung erscheint unter dem Download-Link erst, wenn ein Tag wie
`v1.0.2` gesetzt wird. Ein normaler Push baut nur zur Probe. Der Ablauf steht
in [fdroid/EINREICHEN.md](fdroid/EINREICHEN.md#bei-jeder-neuen-fassung).

## Ohne Installation: im Browser

Es geht auch ganz ohne APK: <https://nullforge86.github.io/schreibhilfe/>
