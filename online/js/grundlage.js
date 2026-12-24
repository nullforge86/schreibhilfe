/* ============================================================
   Grundlage: Speicher und Gedächtnis.

   Wird von der App (index.html) und der Tastatur (tastatur.html) geladen,
   zusammen mit pruefung.js und ki.js. Hier steht nichts, was eine
   Oberfläche anfasst — die gehört nach app.js oder tastatur.js.
   ============================================================ */

'use strict';

/* Der Wortschatz kommt aus daten/regeln.js und wird von index.html VOR dieser
   Datei geladen. Fehlt er, stünde hier sonst ein nacktes „REGELDATEN is not
   defined“ in der Konsole und die Seite bliebe stumm — beim Zwischenspeicher
   des Service Workers ist genau das der Fall, den man am schwersten erkennt.
   Deshalb ein Satz, der sagt, was zu tun ist. */
if (typeof REGELDATEN === 'undefined') {
  const meldung = 'Die Schreibhilfe konnte den Wortschatz (daten/regeln.js) '
                + 'nicht laden. Meist hilft: Seite neu laden. Bleibt es dabei, '
                + 'im Browser die Daten dieser Seite löschen.';
  console.error(meldung);
  document.addEventListener('DOMContentLoaded', () => {
    document.body.textContent = meldung;
  });
  throw new Error('daten/regeln.js fehlt');
}

const Speicher = {
  lies(schluessel, ersatz) {
    try {
      const wert = localStorage.getItem('sh.' + schluessel);
      return wert === null ? ersatz : JSON.parse(wert);
    } catch { return ersatz; }
  },
  schreib(schluessel, wert) {
    try { localStorage.setItem('sh.' + schluessel, JSON.stringify(wert)); } catch {}
  },
  loesch(schluessel) {
    try { localStorage.removeItem('sh.' + schluessel); } catch {}
  },
};

/* ============================================================
   1b. Das Gedächtnis

   Die KI selbst lernt nichts: Jede Anfrage fängt bei null an. Merken kann
   sich nur diese App — und das ist hier der bessere Ort. Was hier steht,
   bleibt auf dem Gerät, kostet nichts und wirkt auch ohne Internet.

   Gesammelt wird an genau einer Stelle: beim Antippen von „Ändern“. Dort ist
   zweifelsfrei bekannt, was der Mensch wollte.

   Drei Dinge entstehen daraus:
     woerter  – „Halloch → Hallo“. Beim nächsten Mal steht der Kasten sofort
                da, ohne KI und ohne Internet.
     inRuhe   – Wörter, deren Kasten immer wieder weggeklickt wurde. Nach dem
                fünften Mal hört die App auf, sie anzumeckern: der Nachname,
                ein Wort aus der Gegend, ein Fachbegriff.
     gezeigt  – der Zähler, aus dem „inRuhe“ hervorgeht.
   ============================================================ */
const LERN_SCHWELLE = 5;    // so oft darf ein Kasten ungenutzt erscheinen

const Gelernt = {
  /* Gelesen wird bei jedem geprüften Wort. Ohne diesen Zwischenspeicher liefe
     bei einem langen Brief für jedes einzelne Wort ein JSON.parse — das würde
     man beim Tippen merken. */
  _merker: null,

  lies() {
    if (this._merker) return this._merker;
    const g = Speicher.lies('gelernt', null);
    this._merker = {
      woerter: (g && g.woerter) || {},
      inRuhe:  (g && g.inRuhe)  || {},
      gezeigt: (g && g.gezeigt) || {},
    };
    return this._merker;
  },

  schreib(g) { this._merker = g; Speicher.schreib('gelernt', g); },

  /* Ein Fund taugt nur dann zum Lernen, wenn er sich auf das WORT bezieht und
     nicht auf die Stelle. Ein fehlendes Komma oder ein großer Satzanfang gilt
     nur genau dort, wo er gefunden wurde — als Regel für immer wäre er Unfug. */
  wortEbene(fund) {
    return !!fund && fund.wortEbene === true
        && typeof fund.alt === 'string' && typeof fund.neu === 'string'
        && /^[A-Za-zÄÖÜäöüß-]+$/.test(fund.alt)
        && fund.neu.trim() === fund.neu && fund.neu !== '';
  },

  /* ------------------------------------------------------------
     Beim Antippen von „Ändern“.

     Gelernt wird nur, was der Mensch selbst NICHT richtig geschrieben hat:
     Steht „alt“ so im deutschen Wörterbuch, hängt die Korrektur am Satz und
     nicht am Wort. „wir“ → „wird“ mag hier stimmen und wäre drei Sätze später
     falsch. Solche Fälle bleiben Sache der KI.
     ------------------------------------------------------------ */
  merkeAenderung(fund) {
    if (!this.wortEbene(fund)) return;
    const wort = fund.alt.toLowerCase();
    if (WOERTERBUCH_GROSS && WOERTERBUCH_GROSS.has(wort)) return;
    /* Was mit dem Wort nichts zu tun hat, war nie eine Korrektur — und darf
       schon gar nicht für immer gelten. Ein einziges Antippen von „Ändern"
       reichte sonst, um „Zahnriemenspanner-Kettenrolle → Unannehmlichkeiten"
       dauerhaft ins Gedächtnis zu schreiben. */
    if (!istKorrektur(wort, fund.neu)) return;

    const g = this.lies();
    g.woerter[wort] = fund.neu;
    delete g.gezeigt[wort];      // angenommen ist das Gegenteil von ignoriert
    delete g.inRuhe[wort];
    this.schreib(g);
  },

  /* Beim Anzeigen der Kästen. Wer denselben Kasten wieder und wieder stehen
     lässt, sagt damit: Das Wort ist richtig so. */
  merkeGezeigt(funde) {
    const g = this.lies();
    let geaendert = false;
    for (const fund of funde) {
      if (!this.wortEbene(fund)) continue;
      const wort = fund.alt.toLowerCase();
      if (g.woerter[wort] || g.inRuhe[wort]) continue;
      g.gezeigt[wort] = (g.gezeigt[wort] || 0) + 1;
      if (g.gezeigt[wort] >= LERN_SCHWELLE) {
        g.inRuhe[wort] = true;
        delete g.gezeigt[wort];
      }
      geaendert = true;
    }
    if (geaendert) this.schreib(g);
  },

  /** Die eigene Schreibweise für ein Wort — oder nichts. */
  wort(wort) {
    const w = String(wort).toLowerCase();
    const gemerkt = this.lies().woerter[w];
    if (!gemerkt) return null;
    /* Aus der Zeit, als jeder Vorschlag lernbar war, können unsinnige Paare
       im Gedächtnis liegen. Sie hier still zu übergehen räumt sie auf, ohne
       dass jemand das ganze Gedächtnis leeren muss. */
    if (!istKorrektur(w, gemerkt)) { this.vergissWort(w); return null; }
    return gemerkt;
  },

  /** Ein einzelnes Paar wieder vergessen. */
  vergissWort(wort) {
    const g = this.lies();
    if (!(wort in g.woerter)) return;
    delete g.woerter[wort];
    this.schreib(g);
  },

  /** Soll dieses Wort in Ruhe gelassen werden? */
  inRuhe(wort) {
    return !!this.lies().inRuhe[String(wort).toLowerCase()];
  },

  /* ------------------------------------------------------------
     Der Steckbrief für die KI.

     Die KI erinnert sich nicht — sie bekommt die Erinnerung bei jeder Anfrage
     frisch mitgeliefert. Von außen fühlt es sich gleich an. Genannt werden nur
     die Wörter, die dieser Mensch wirklich oft falsch schreibt; eine lange
     Liste würde die eigentliche Anweisung verwässern.
     ------------------------------------------------------------ */
  steckbrief() {
    const g = this.lies();
    const teile = [];

    const paare = Object.entries(g.woerter).slice(-12);
    if (paare.length) {
      teile.push('Dieser Mensch schreibt erfahrungsgemäß diese Wörter falsch — ' +
        'achte besonders darauf: ' +
        paare.map(([falsch, richtig]) => falsch + ' statt ' + richtig).join(', ') + '.');
    }

    const ruhe = Object.keys(g.inRuhe).slice(0, 12);
    if (ruhe.length) {
      teile.push('Diese Wörter sind so gewollt und bleiben unangetastet: ' +
        ruhe.join(', ') + '.');
    }

    return teile.length ? ' ' + teile.join(' ') : '';
  },

  /** Was steht drin — für die Einstellungen. */
  stand() {
    const g = this.lies();
    return { woerter: Object.keys(g.woerter).length, inRuhe: Object.keys(g.inRuhe).length };
  },

  leeren() { this._merker = null; Speicher.loesch('gelernt'); },
};
