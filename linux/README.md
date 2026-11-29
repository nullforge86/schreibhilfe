# Schreibhilfe für Linux

Die Linux-Fassung der Schreibhilfe: eine eigene GTK-3-Anwendung in Python,
ohne Browser und ohne Webserver. Sie prüft mit derselben Wörterliste und
denselben Regeln wie die App am Handy.

Installieren als Debian-Paket, im Projektordner:

```bash
sudo apt install python3-gi gir1.2-gtk-3.0 build-essential dpkg-dev debhelper librsvg2-bin
./linux/build-deb.sh
sudo apt install ./linux/dist/stevie-schreibhilfe_*_all.deb
```

Danach startet sie über das Anwendungsmenü oder mit `schreibhilfe` im
Terminal. `man schreibhilfe` zeigt die Handbuchseite.

Die ausführliche Doku liegt im Ordner `dokumentation/` des Projekts, auch
online unter <https://github.com/nullforge86/schreibhilfe>:

- [Die Linux-App: Installieren, Bedienung, Diktieren, Fehler](../dokumentation/benutzerhandbuch/linux-app.md)
- [Linux-App entwickeln: Aufbau, Tests, Paketbau](../dokumentation/entwicklung/linux-entwicklung.md)
