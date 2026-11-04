# -*- coding: utf-8 -*-
"""Der Fuß der Schreibhilfe — nach dem Vorbild der Schreibhilfe-Seite in Lunivo:

    Für wen [egal ▾]  Worum geht’s? [ … ]
    [ Prüfen ]  [ KI-Korrektur ]  [ Vorschläge ]

Alles liegt offen da, nichts klappt auf. „Prüfen“ gehört dem Fenster; es setzt
sich vorn in die Reihe (`reihe`), damit die drei Knöpfe gleich breit sind."""

import gi

gi.require_version("Gtk", "3.0")
from gi.repository import GObject, Gtk   # noqa: E402

from services import ki   # noqa: E402


class KiKasten(Gtk.Box):
    __gsignals__ = {
        "korrigieren": (GObject.SignalFlags.RUN_LAST, None, ()),
        "vorschlaege": (GObject.SignalFlags.RUN_LAST, None, ()),
        "empfaenger-gewaehlt": (GObject.SignalFlags.RUN_LAST, None, (str,)),
    }

    def __init__(self):
        super().__init__(orientation=Gtk.Orientation.VERTICAL, spacing=4)

        # Zeile 1: Für wen? — ein Tipp (Anrede, Siezen/Duzen, Länge). Worum geht’s?
        # gehört zum Text, nicht zum Rechner: wird nie gespeichert.
        kontext = Gtk.Box(spacing=8)
        wer_titel = Gtk.Label.new_with_mnemonic("_Für wen")
        self.empfaenger = Gtk.ComboBoxText()
        self._namen = list(ki.EMPFAENGER)
        for name in self._namen:
            self.empfaenger.append_text(name)
        self.empfaenger.set_active(0)
        self.empfaenger.connect("changed", self._empfaenger_geaendert)
        self.empfaenger.get_accessible().set_name("Für wen ist der Text")
        wer_titel.set_mnemonic_widget(self.empfaenger)
        zettel_titel = Gtk.Label.new_with_mnemonic("_Worum geht’s?")
        self.zettel = Gtk.Entry()
        self.zettel.set_max_length(ki.ZETTEL_GRENZE)
        self.zettel.set_placeholder_text("freiwillig, z. B. Widerspruch — kurz und höflich")
        self.zettel.get_accessible().set_name("Worum geht’s? (freiwillig)")
        self.zettel.set_tooltip_text("Esc: zurück in den Text")
        zettel_titel.set_mnemonic_widget(self.zettel)
        kontext.pack_start(wer_titel, False, False, 0)
        kontext.pack_start(self.empfaenger, False, False, 0)
        kontext.pack_start(zettel_titel, False, False, 0)
        kontext.pack_start(self.zettel, True, True, 0)
        self.pack_start(kontext, False, False, 0)

        # Zeile 2: die drei festen Wege, gleich breit.
        self.reihe = Gtk.Box(spacing=8, homogeneous=True)
        self.b_korrektur = Gtk.Button.new_with_mnemonic("_KI-Korrektur")
        self.b_korrektur.set_tooltip_text("Die KI verbessert den ganzen Text (Strg+K)")
        self.b_vorschlaege = Gtk.Button.new_with_mnemonic("_Vorschläge")
        self.b_vorschlaege.set_tooltip_text("Die KI schlägt Änderungen vor, du entscheidest (Strg+Umschalt+K)")
        for b, n in ((self.b_korrektur, "KI-Korrektur"), (self.b_vorschlaege, "Vorschläge")):
            b.get_accessible().set_name(n)
            self.reihe.pack_start(b, True, True, 0)
        self.b_korrektur.connect("clicked", lambda *_: self.emit("korrigieren"))
        self.b_vorschlaege.connect("clicked", lambda *_: self.emit("vorschlaege"))
        self.pack_start(self.reihe, False, False, 0)

        self.hinweis = Gtk.Label(xalign=0)
        self.hinweis.set_line_wrap(True)
        self.hinweis.get_style_context().add_class("dim-label")
        self.pack_start(self.hinweis, False, False, 0)
        self._sperre = False

    # Schnellnavigation
    def fokus_wer(self):
        self.empfaenger.grab_focus()

    def fokus_zettel(self):
        self.zettel.grab_focus()

    def aktion(self, name):
        """Löst einen KI-Weg aus — nur wenn er gerade erlaubt ist."""
        knopf = self.b_korrektur if name == "korrigieren" else self.b_vorschlaege
        if knopf.get_sensitive():
            self.emit(name)

    def _empfaenger_geaendert(self, box):
        if not self._sperre and box.get_active() >= 0:
            self.emit("empfaenger-gewaehlt", self._namen[box.get_active()])

    def lade(self, werte):
        """Stellt den Fuß auf die gespeicherten Werte und sagt, ob die KI geht."""
        self._sperre = True
        name = werte["empfaenger"] if werte["empfaenger"] in self._namen else "egal"
        self.empfaenger.set_active(self._namen.index(name))
        self._sperre = False
        bereit = ki.ki_bereit(werte)
        for w in (self.b_korrektur, self.b_vorschlaege):
            w.set_sensitive(bereit)
        if not bereit:
            self.hinweis.set_text("KI-Korrektur und Vorschläge brauchen einen API-Schlüssel (oder Ollama) — unter Einstellungen.")
        elif ki.ist_lokal(werte["modell"]):
            self.hinweis.set_text("KI: bleibt auf diesem Rechner (Ollama).")
        else:
            self.hinweis.set_text("KI: braucht Internet, der Text geht an Anthropic.")

    def sperre(self, an):
        for w in (self.b_korrektur, self.b_vorschlaege):
            w.set_sensitive(not an)
