/* ============================================================
   Schreib | hilfe — App-Logik
   Läuft komplett im Handy-Browser. Ohne Internet funktioniert
   alles außer dem KI-Knopf.
   ============================================================ */

'use strict';

/* Beim Aufräumen sind Schaltflächen weggefallen, deren Verdrahtung weiter
   unten noch steht. Fehlt ein Element, liefert $ einen stillen Platzhalter
   statt null — sonst risse eine einzige entfernte Schaltfläche die ganze
   Datei mit. In der Konsole steht, welche es war. */
function platzhalter(id) {
  console.warn('Element fehlt (Verdrahtung läuft ins Leere):', id);
  // Ein echtes, nur nicht eingehängtes Element: es versteht hidden,
  // addEventListener, textContent und alles Übrige von sich aus. Ein Proxy
  // wäre hier falsch — DOM-Eigenschaften wie „hidden" sind Zugriffsmethoden
  // und stolpern über einen fremden Empfänger („Illegal invocation").
  return document.createElement('span');
}

const $ = (id) => document.getElementById(id) || platzhalter(id);

const el = {
  text:          $('text'),
  spiegel:       $('spiegel'),
  zaehler:       $('zaehler'),
  btnLeeren:     $('btn-leeren'),
  btnPruefen:    $('btn-pruefen'),
  btnAlles:      $('btn-alles'),
  btnZurueck:    $('btn-zurueck'),
  btnZurueckgeben: $('btn-zurueckgeben'),
  btnEinfuegen:  $('btn-einfuegen'),
  status:        $('status'),
  funde:         $('funde'),
  empfaenger:    $('empfaenger'),
  zettel:        $('zettel'),
  kiHinweis:     $('ki-hinweis'),
  ergebnis:      $('ergebnis'),
  btnTeilen:     $('btn-teilen'),
  btnKopieren:   $('btn-kopieren'),
  dlg:           $('dlg-settings'),
  dlgSprachen:   $('dlg-sprachen'),
  sprachen:      $('sprachen'),
  btnSprachenZu: $('btn-sprachen-zu'),
  dlgMehr:       $('dlg-mehr'),
  btnMehr:       $('btn-mehr'),
  btnMehrZu:     $('btn-mehr-zu'),
  btnKorrigieren: $('btn-korrigieren'),
  btnUebersetzen: $('btn-uebersetzen'),
  btnFormulieren: $('btn-formulieren'),
  btnSettings:   $('btn-settings'),
  btnSettingsZu: $('btn-settings-zu'),
  apiKey:        $('api-key'),
  modell:        $('modell'),
  modellLokal:   $('modell-lokal'),
  modellHinweis: $('modell-hinweis'),
  btnSpeichern:  $('btn-speichern'),
  btnSchluesselWeg: $('btn-schluessel-weg'),
  schriftstand:  $('schriftstand'),
  btnKleiner:    $('btn-kleiner'),
  btnGroesser:   $('btn-groesser'),
  btnTheme:      $('btn-theme'),
  themeSymbol:   $('theme-symbol'),
  feldSystemfarben: $('feld-systemfarben'),
  systemfarben:  $('systemfarben'),
  wortmarker:    $('wortmarker'),
  schluesselStand: $('schluessel-stand'),
  kostenStand:   $('kosten-stand'),
  fassung:       $('fassung'),
  btnKostenWeg:  $('btn-kosten-weg'),
  gelerntStand:  $('gelernt-stand'),
  btnGelerntWeg: $('btn-gelernt-weg'),
  btnSichern:    $('btn-sichern'),
  btnEinspielen: $('btn-einspielen'),
  btnSchluesselZeigen:   $('btn-schluessel-zeigen'),
  btnSchluesselKopieren: $('btn-schluessel-kopieren'),
  wortZeigen:    $('wort-zeigen'),
  vorschlaege:   $('vorschlaege'),
  btnVorlesen:   $('btn-vorlesen'),
  wortVorlesen:  $('wort-vorlesen'),
  wortLeeren:    $('wort-leeren'),
  gruppeVorlesen: $('gruppe-vorlesen'),
  lesestimme:    $('lesestimme'),
  stimmeHinweis: $('stimme-hinweis'),
  lesetempo:     $('lesetempo'),
  lesetempoStand: $('lesetempo-stand'),
  btnStimmeProbe: $('btn-stimme-probe'),
};

/* ------------------------------------------------------------
   Speicher — bleibt auf diesem Gerät
   ------------------------------------------------------------ */
/** Stellen der letzten Korrektur; beim nächsten Tippen erlischt das Grün.
    Steht bewusst weit oben: markiereWort() läuft schon beim Start und fragt
    danach — eine Deklaration weiter unten wäre zu spät und bräche die Datei ab. */
let gruenStellen = null;

/** Der Stand von vor der letzten Änderung, und ob der Mülleimer ihn zurückholt.
    Stehen aus demselben Grund hier oben wie gruenStellen: zeigeEimerAls() läuft
    schon beim Start mit — weiter unten deklariert, bräche die Datei ab. */
let vorherigerText = null;
let zurueckImEimer = false;

/** Der Zettel „Worum geht’s?“ gehört zum Text: „Löschen“ räumt ihn mit weg,
    und der Rückholpfeil bringt ihn mit zurück. Sonst schriebe der Zettel zum
    weggeworfenen Brief beim nächsten weiter mit. */
let vorherigerZettel = null;

/** Ob der eigene Server sprechen kann, und ob er es gerade tut.
    Aus demselben Grund hier oben wie die beiden darüber: zeigeEimerAls() läuft
    schon beim Start mit und fragt über vorlesenZeigen() danach — weiter unten
    deklariert, bräche die Datei ab. */
let serverSpricht = false;
let serverLaeuft = false;
/** Die aufgenommenen Stimmen, die der eigene Server anbietet. */
let serverStimmen = [];

/** Der dritte Weg zur Stimme: die App am Handy.

    Eine Android-WebView kennt speechSynthesis, hat aber keine einzige Stimme
    dahinter — getVoices() bleibt dort für immer leer. kannVorlesen() sagt
    darum nein, und das ganze Vorlesen blendet sich aus. In der App sah es
    deshalb aus, als fehlte die Neuerung, während sie in der APK längst
    drinlag. Android selbst kann sprechen; Vorleser.kt reicht es herüber. */
const Stimmbruecke = typeof window.AndroidStimme !== 'undefined' ? window.AndroidStimme : null;
let brueckeStimmen = [];
let brueckeLaeuft = false;

/** Rechnet gerade die KI? Das sperrt Knöpfe und wird schon beim Start gefragt —
    deshalb hier oben. */
let beschaeftigt = false;

/* Kleines Icon-Element bauen (für Meldungen, die im Code entstehen) */
function icon(name, klasse = 'ic') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', klasse);
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', '#' + name);
  svg.appendChild(use);
  return svg;
}

/* ============================================================
   1. Darstellung: Hell/Dunkel und Schriftgröße
   ============================================================ */

/* Drei Stellungen statt zwei: „auto“ richtet sich nach dem Handy — auch nach
   einem Neustart. Vorher war die einmal getroffene Wahl für immer festgenagelt. */
const THEMEN = ['auto', 'light', 'dark'];
const THEMA_TEXT = {
  auto:  ['i-auto', 'Farben: wie das Handy'],
  light: ['i-sun',  'Farben: immer hell'],
  dark:  ['i-moon', 'Farben: immer dunkel'],
};
const systemMag = matchMedia('(prefers-color-scheme: dark)');

function themaLies() {
  const w = Speicher.lies('theme', 'auto');
  return THEMEN.includes(w) ? w : 'auto';
}

function themaAnwenden() {
  const wahl = themaLies();
  const dunkel = wahl === 'dark' || (wahl === 'auto' && systemMag.matches);
  document.documentElement.dataset.theme = dunkel ? 'dark' : 'light';

  const [symbol, beschriftung] = THEMA_TEXT[wahl];
  el.themeSymbol.setAttribute('href', '#' + symbol);
  el.btnTheme.title = beschriftung;
  el.btnTheme.setAttribute('aria-label', beschriftung + ' – zum Umschalten tippen');

  meldeLeisten(dunkel);
}

/* Die Systemleisten oben und unten gehören zur App, liegen aber außerhalb der
   Web-Seite. Ohne diese Meldung bliebe eine dunkle App mit hellen Leisten
   stehen, sobald die Wahl in der App vom System abweicht. */
function meldeLeisten(dunkel) {
  const stil = getComputedStyle(document.documentElement);
  const oben  = stil.getPropertyValue('--paper-raised').trim() || '#F4F5F7';
  const unten = stil.getPropertyValue('--paper').trim()        || '#F4F5F7';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', oben);
  if (typeof window.AndroidBridge?.leisten === 'function') {
    try { window.AndroidBridge.leisten(dunkel, oben, unten); } catch {}
  }
}

el.btnTheme.addEventListener('click', () => {
  Speicher.schreib('theme', THEMEN[(THEMEN.indexOf(themaLies()) + 1) % THEMEN.length]);
  themaAnwenden();
});

// Nur in der Stellung „auto“ auf einen Wechsel am Handy reagieren.
systemMag.addEventListener('change', () => { if (themaLies() === 'auto') themaAnwenden(); });

/* ------------------------------------------------------------
   Systemfarben (Material You). Die Palette reicht die Android-App
   als window.SystemFarben herein; im Browser gibt es sie nicht.
   Die Bedeutungsfarben (grün/gelb/rot) bleiben unangetastet — ein
   gefundener Fehler muss erkennbar bleiben, egal welches
   Hintergrundbild eingestellt ist.
   ------------------------------------------------------------ */
const FARB_ZUORDNUNG = {
  petrol:'--petrol', petrolDeep:'--petrol-deep', paper:'--paper',
  paperRaised:'--paper-raised', surface:'--surface', ink:'--ink',
  inkSoft:'--ink-soft', line:'--line',
};

function alsRegel(auswahl, satz) {
  const zeilen = Object.entries(FARB_ZUORDNUNG)
    .filter(([k]) => satz[k])
    .map(([k, v]) => v + ':' + satz[k]);
  return auswahl + '{' + zeilen.join(';') + '}';
}

function systemfarbenAnwenden() {
  const palette = window.SystemFarben;
  el.feldSystemfarben.hidden = !palette;
  const an = !!palette && Speicher.lies('systemfarben', true);
  el.systemfarben.checked = an;

  let stil = document.getElementById('systemfarben-stil');
  if (an) {
    if (!stil) {
      stil = document.createElement('style');
      stil.id = 'systemfarben-stil';
      document.head.appendChild(stil);
    }
    stil.textContent =
      alsRegel(':root[data-systemfarben][data-theme="light"]', palette.hell) +
      alsRegel(':root[data-systemfarben][data-theme="dark"]',  palette.dunkel);
    document.documentElement.dataset.systemfarben = 'an';
  } else {
    stil?.remove();
    delete document.documentElement.dataset.systemfarben;
  }
  meldeLeisten(document.documentElement.dataset.theme === 'dark');
}

el.systemfarben.addEventListener('change', () => {
  Speicher.schreib('systemfarben', el.systemfarben.checked);
  systemfarbenAnwenden();
});
// Die Palette trifft erst ein, wenn die Seite fertig geladen ist.
window.addEventListener('systemfarben', systemfarbenAnwenden);

themaAnwenden();
systemfarbenAnwenden();

/* ------------------------------------------------------------
   Hier stand eine Messung, die der Knopfleiste bei Platznot die Wörter hinter
   den Sinnbildern wegnahm. Sie gehörte zu der Zeit, als die Knöpfe in EINER
   Reihe nebeneinander standen und die Reihe umbrechen konnte.

   Seit jeder Knopf seine eigene Zeile über die volle Breite hat, gibt es nichts
   mehr zu messen und nichts wegzunehmen. Mit ihr sind die Klassen
   .leiste--eng und .leiste--sehr-eng verschwunden.
   ------------------------------------------------------------ */

let schriftgroesse = Speicher.lies('schrift', 1.05);
function setzeSchrift(wert) {
  schriftgroesse = Math.min(1.75, Math.max(0.9, Math.round(wert * 100) / 100));
  document.documentElement.style.setProperty('--schrift', schriftgroesse + 'rem');
  Speicher.schreib('schrift', schriftgroesse);
  /* In Zahlen daneben: Am Rand der Skala passiert sonst gar nichts mehr, und
     man drückt weiter, ohne zu verstehen, warum. */
  const anteil = Math.round(schriftgroesse / 1.05 * 100);
  el.schriftstand.textContent = 'Schriftgröße: ' + anteil + ' %'
    + (schriftgroesse >= 1.75 ? ' — größer geht nicht'
     : schriftgroesse <= 0.9  ? ' — kleiner geht nicht' : '');
  // Andere Schriftgröße heißt anderer Zeilenfall — der Streifen muss mit.
  if (el.spiegel) markiereWort();
}
setzeSchrift(schriftgroesse);
el.btnGroesser.addEventListener('click', () => setzeSchrift(schriftgroesse + 0.1));
el.btnKleiner .addEventListener('click', () => setzeSchrift(schriftgroesse - 0.1));

/* ============================================================
   2. Schreibfeld: automatisch sichern, Wörter zählen
   ============================================================ */

el.text.value = Speicher.lies('text', '');

function textGeaendert() {
  Speicher.schreib('text', el.text.value);
  const woerter = el.text.value.trim() ? el.text.value.trim().split(/\s+/).length : 0;
  // Bei leerem Text bleibt der Zähler leer — dann sieht man ihn gar nicht.
  el.zaehler.textContent = woerter === 0 ? '' : woerter === 1 ? '1 Wort' : woerter + ' Wörter';
  // Auch wenn die App den Text selbst setzt (Löschen, Ändern, KI), muss der
  // Zwilling dahinter wieder stimmen.
  markiereWort();
  // Leeres Feld, nichts zu löschen: dann steht dort auch kein Eimer.
  zeigeEimerAls();
  zeigeEinfuegen();
  aktualisiereKnoepfe();
}

/* Ohne Text gibt es nichts zu prüfen, zu teilen oder vorzulesen, und solange
   die KI rechnet, darf nichts dazwischenkommen. Die Knöpfe werden dann grau,
   bleiben aber an ihrem Platz. */
function aktualisiereKnoepfe() {
  const leer = !el.text.value.trim();
  for (const k of [el.btnPruefen, el.btnAlles, el.btnTeilen, el.btnKopieren,
                   el.btnZurueckgeben, el.btnUebersetzen]) {
    k.disabled = leer || beschaeftigt;
  }
  const pfeil = zurueckImEimer && vorherigerText !== null;
  el.btnLeeren.disabled = beschaeftigt || (!el.text.value && !pfeil);
  el.btnZurueck.disabled = beschaeftigt;
  el.btnEinfuegen.disabled = beschaeftigt;
  el.btnVorlesen.disabled = !spricht() && (leer || beschaeftigt);
}
/* Nur echtes Tippen löst „input“ aus. Setzt die App den Text selbst (Löschen,
   Ändern, KI), bleibt das Ereignis aus — der Pfeil überlebt also genau die
   Änderung, die er zurücknehmen soll. */
el.text.addEventListener('input', () => {
  // Reicht Android neuen Text herein, läge die grüne Ansicht sonst noch darüber.
  verbergeErgebnis();
  textGeaendert();
  vergissZurueck();
});
textGeaendert();

/* ------------------------------------------------------------
   Das Wort hervorheben, an dem gerade geschrieben wird.

   Ein <textarea> lässt sich innen nicht einfärben — es kennt nur eine Farbe
   für den ganzen Text. Deshalb liegt dahinter der Zwilling: derselbe Text,
   durchsichtig geschrieben, und nur um das eine Wort ein <mark>. Zu sehen ist
   davon einzig der farbige Streifen; die Buchstaben darüber sind weiterhin die
   des Feldes. Das ist der Punkt: Tastatur, Markieren, Diktieren und die roten
   Ringel bleiben unberührt, weil am Feld selbst nichts geändert wird.
   ------------------------------------------------------------ */
const WORT_ZEICHEN = /[A-Za-zÄÖÜäöüß0-9'’-]/;

function hervorhebenAn() {
  return Speicher.lies('wortmarker', true);
}

/* Vom Schreibzeiger aus nach beiden Seiten bis zum ersten Nicht-Buchstaben.
   Steht der Zeiger zwischen zwei Leerzeichen, gibt es nichts hervorzuheben. */
function wortGrenzen(text, stelle) {
  let von = stelle, bis = stelle;
  while (von > 0   && WORT_ZEICHEN.test(text[von - 1])) von--;
  while (bis < text.length && WORT_ZEICHEN.test(text[bis])) bis++;
  return von === bis ? null : { von, bis };
}

const alsHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function markiereWort() {
  const zeigerImFeld = document.activeElement === el.text
                    && el.text.selectionStart === el.text.selectionEnd;
  const grenzen = hervorhebenAn() && zeigerImFeld
    ? wortGrenzen(el.text.value, el.text.selectionStart)
    : null;

  if (!grenzen) { el.spiegel.textContent = ''; return; }

  const t = el.text.value;
  // Die letzte Zeile bräuchte sonst keinen Platz — der Streifen stünde zu hoch.
  el.spiegel.innerHTML = alsHtml(t.slice(0, grenzen.von))
    + '<mark>' + alsHtml(t.slice(grenzen.von, grenzen.bis)) + '</mark>'
    + alsHtml(t.slice(grenzen.bis)) + '\n';

  // Ein Rollbalken nimmt Breite weg. Der Zwilling hat keinen und müsste sonst
  // anders umbrechen als das Feld — dann sitzt der Streifen unter dem Wort.
  el.spiegel.style.width = el.text.clientWidth + 'px';
  el.spiegel.scrollTop = el.text.scrollTop;
}

/* „selectionchange“ deckt alles ab, was den Zeiger bewegt: tippen, antippen,
   Pfeiltasten, Vorschlag der Tastatur. */
document.addEventListener('selectionchange', markiereWort);
el.text.addEventListener('scroll', () => { el.spiegel.scrollTop = el.text.scrollTop; });
el.text.addEventListener('focus', markiereWort);
el.text.addEventListener('blur', markiereWort);
addEventListener('resize', markiereWort);

/* ------------------------------------------------------------
   Die Vorschlagsleiste unter dem Feld

   Zwei Hilfen, eine Leiste. Steht das Wort unter dem Zeiger nicht im
   Wörterbuch, stehen hier Verbesserungen; steht es dort, stehen hier
   Fortsetzungen. Beides ist dasselbe Angebot — „nimm dieses Wort" —, und
   zwei getrennte Kästen dafür wären am Handy einer zu viel.

   Sie erscheint von selbst. Am Rechner gibt es die rechte Maustaste, am
   Handy nichts Vergleichbares: Was man erst suchen muss, findet niemand,
   der ohnehin mit dem Schreiben kämpft.

   Angezeigt wird erst, wenn der Zeiger am Wortende steht. Mitten im Wort
   wäre jeder Vorschlag ein Eingriff in etwas, das gerade entsteht.
   ------------------------------------------------------------ */

/* Das Suchen läuft durch 355.322 Wörter. Beim Tippen jedes Zeichens wäre das
   am Handy zu spüren — also erst, wenn die Finger kurz stillhalten. */
let vorschlagUhr = null;

function vorschlagslage() {
  if (document.activeElement !== el.text) return null;
  if (el.text.selectionStart !== el.text.selectionEnd) return null;

  const text = el.text.value;
  const bis = el.text.selectionStart;
  // Nur am Wortende. Steht der Zeiger mitten im Wort, wird nichts angeboten.
  if (bis < text.length && WORT_ZEICHEN.test(text[bis])) return null;

  let von = bis;
  while (von > 0 && WORT_ZEICHEN.test(text[von - 1])) von--;
  const wort = text.slice(von, bis);
  if (wort.length < 3) return null;
  return { von, bis, wort };
}

function vorschlaegeVerbergen() {
  el.vorschlaege.hidden = true;
  el.vorschlaege.innerHTML = '';
}

/** Ein Vorschlag wird genommen: das Wort im Feld ersetzen, Zeiger dahinter. */
function vorschlagNehmen(lage, wort) {
  const neu = mitSchreibweise(lage.wort, wort);

  el.text.focus();
  /* setRangeText statt value neu zu setzen: Nur so bleibt der Rückgängig-
     Stapel des Browsers heil, und die Tastatur klappt nicht weg. */
  el.text.setRangeText(neu, lage.von, lage.bis, 'end');
  vorschlaegeVerbergen();
  textGeaendert();
  vergissZurueck();
}

function vorschlaegeZeichnen() {
  const lage = vorschlagslage();
  if (!lage) { vorschlaegeVerbergen(); return; }

  /* Was zuerst? Erst stand hier „steht es im Woerterbuch, dann fortsetzen,
     sonst verbessern". Das war verkehrt herum: Ein Wort im Entstehen steht
     fast nie im Woerterbuch — „wid" nicht, „unt" nicht —, und so kam auf
     „wid" die Verbesserung „wird" statt der Fortsetzung „Widerspruch".

     Richtig ist die andere Reihenfolge: Gibt es Woerter, die so anfangen,
     ist das Getippte ein Anfang und wird fortgesetzt. Gibt es keine, ist es
     zu Ende getippt und offenbar falsch — dann wird verbessert. */
  const weiter = faengtAnMit(lage.wort, 5);
  const unbekannt = !weiter.length;
  const woerter = unbekannt ? vorschlaegeFuer(lage.wort, 5) : weiter;

  if (!woerter.length) { vorschlaegeVerbergen(); return; }

  el.vorschlaege.innerHTML = '';

  const marke = document.createElement('span');
  marke.className = 'vorschlaege__was';
  marke.textContent = unbekannt ? 'Meintest du' : 'Weiter mit';
  el.vorschlaege.appendChild(marke);

  for (const wort of woerter) {
    const knopf = document.createElement('button');
    knopf.type = 'button';
    knopf.className = 'vorschlaege__wort';
    knopf.textContent = mitSchreibweise(lage.wort, wort);
    /* Den Fokus im Feld lassen: Sonst springt die Tastatur zu, und beim
       Zurückspringen steht der Zeiger nicht mehr, wo er stand. */
    knopf.addEventListener('mousedown', (e) => e.preventDefault());
    knopf.addEventListener('click', () => vorschlagNehmen(lage, wort));
    el.vorschlaege.appendChild(knopf);
  }

  el.vorschlaege.hidden = false;
}

function vorschlaegeAuffrischen() {
  clearTimeout(vorschlagUhr);
  /* Sofort weg, sobald der Zeiger die Lage verlässt — ein stehengebliebener
     Vorschlag zum vorigen Wort ist schlimmer als gar keiner. */
  if (!vorschlagslage()) { vorschlaegeVerbergen(); return; }
  vorschlagUhr = setTimeout(vorschlaegeZeichnen, 180);
}

document.addEventListener('selectionchange', vorschlaegeAuffrischen);
el.text.addEventListener('input', vorschlaegeAuffrischen);
el.text.addEventListener('blur', () => {
  /* Ein Klick auf einen Vorschlag nimmt dem Feld kurz den Fokus. Deshalb
     nicht sofort verbergen — sonst wäre der Knopf weg, ehe er wirkt. */
  setTimeout(() => { if (document.activeElement !== el.text) vorschlaegeVerbergen(); }, 150);
});

/* ------------------------------------------------------------
   Vorlesen

   Über einen Fehler liest das Auge hinweg; das Ohr stolpert darüber. Das
   ist keine zweite Prüfung, sondern die einzige, die Sätze findet, für die
   es keine Regel gibt — schief gebaute, doppelt gesagte, zu lange.

   Der Browser bringt die Stimmen selbst mit: am Handy die des Systems, am
   Rechner die von speech-dispatcher. Nichts wird geladen, nichts geht ins
   Netz — der Text bleibt auf dem Gerät.
   ------------------------------------------------------------ */
/* Als Funktion, nicht als Konstante: zeigeEimerAls() läuft schon beim Start
   und fragt danach. Eine Konstante wäre zu diesem Zeitpunkt noch nicht
   angelegt und risse die ganze Datei mit — dieselbe Falle, in die weiter
   oben schon gruenStellen und vorherigerText gelaufen sind. */
/* Zwei Wege zur Stimme. Im Browser und in der Android-App spricht
   speechSynthesis; WebKitGTK — das Fenster am Linux-Rechner — kennt das gar
   nicht. Dort fragt die App stattdessen ihren eigenen Server, der den
   Sprachdienst des Arbeitsplatzes anwirft. Für den Menschen davor ist es
   derselbe Knopf. */
(async () => {
  if ('speechSynthesis' in window) return;   // dann braucht es den Server nicht
  try {
    const antwort = await fetch('kann-vorlesen');
    if (!antwort.ok) return;
    const daten = await antwort.json();
    serverSpricht = !!daten.ja;
    serverStimmen = daten.gut || [];
  } catch (e) { /* Im Browser gibt es diese Adresse nicht — dann eben nicht. */ }
  vorlesenZeigen();
  stimmenZeigen();
})();

function kannVorlesen() {
  /* Die Brücke zuerst: Wo sie steht, ist sie der einzige Weg, der wirklich
     spricht — speechSynthesis läge daneben und meldete null Stimmen. */
  if (Stimmbruecke) return brueckeStimmen.length > 0;
  if (!('speechSynthesis' in window)
      || typeof SpeechSynthesisUtterance !== 'function') return serverSpricht;
  /* Die Schnittstelle allein genügt nicht. Manche Browser bringen sie mit,
     ohne dass eine einzige Stimme dahintersteht — dann läge hier ein Knopf,
     der beim Antippen nichts tut. Ein toter Knopf ist schlimmer als keiner,
     besonders für jemanden, der ohnehin unsicher ist, ob er etwas falsch
     gemacht hat. Also erst zeigen, wenn wirklich jemand sprechen kann. */
  try { return speechSynthesis.getVoices().length > 0; }
  catch (e) { return false; }
}

function deutscheStimme() {
  /* Nur für den Browser-Weg. Über die Brücke wählt Android die Stimme selbst. */
  if (Stimmbruecke) return null;
  if (!kannVorlesen()) return null;
  const stimmen = speechSynthesis.getVoices();
  return stimmen.find((s) => s.lang === 'de-DE')
      || stimmen.find((s) => s.lang && s.lang.startsWith('de'))
      || null;
}

/** Spricht gerade jemand? Drei Wege, eine Antwort. */
function spricht() {
  if (Stimmbruecke) return brueckeLaeuft;
  if (serverSpricht) return serverLaeuft;
  return 'speechSynthesis' in window && speechSynthesis.speaking;
}

function vorlesenZeigen() {
  const laeuft = kannVorlesen() && spricht();
  el.wortVorlesen.textContent = laeuft ? 'Anhalten' : 'Vorlesen';
  el.btnVorlesen.querySelector('use')?.setAttribute(
    'href', laeuft ? '#i-close' : '#i-laut');
  el.btnVorlesen.hidden = !kannVorlesen();
  aktualisiereKnoepfe();
}

/* ------------------------------------------------------------
   Die Wahl der Stimme

   Sie hat bis hierher gefehlt, und man merkt es erst, wenn die Stimme nicht
   gefällt: Dann gibt es nichts zu tun außer sie zu ertragen. Eine Stimme, der
   man eine halbe Stunde zuhört, ist keine Kleinigkeit.
   ------------------------------------------------------------ */

/** Die Stimmen dieses Geräts — aufgenommene zuerst, dann die des Browsers. */
function stimmenListe() {
  /* Drüben heißt der technische Name „kennung" — hier wie bei den
     Server-Stimmen „wert", damit stimmenZeigen() nur eine Form kennt. */
  if (Stimmbruecke) return brueckeStimmen.map((s) => ({ wert: s.kennung, name: s.name }));
  if (serverStimmen.length) {
    return serverStimmen.map((s) => ({ wert: s.kennung, name: s.name }));
  }
  if (!('speechSynthesis' in window)) return [];
  return speechSynthesis.getVoices()
    .filter((s) => s.lang && s.lang.indexOf('de') === 0)
    .map((s) => ({ wert: s.voiceURI, name: s.name }));
}

function tempoWort(wert) {
  const t = Number(wert) || 0;
  if (t <= -40) return 'sehr langsam';
  if (t < 0) return 'langsam';
  if (t === 0) return 'normal';
  if (t < 40) return 'schnell';
  return 'sehr schnell';
}

function stimmenZeigen() {
  const stimmen = stimmenListe();
  /* Bei einer einzigen Stimme wäre eine Auswahl eine Wahl zwischen ihr und
     ihr. Das Tempo lohnt trotzdem — deshalb bleibt die Gruppe stehen, nur die
     Zeile mit der Stimme verschwindet. */
  el.gruppeVorlesen.hidden = !kannVorlesen();
  el.lesestimme.closest('.field').hidden = stimmen.length < 2;

  const gemerkt = Speicher.lies('lesestimme', '');
  el.lesestimme.innerHTML = '';
  for (const s of stimmen) {
    const o = document.createElement('option');
    o.value = s.wert;
    o.textContent = s.name;
    if (s.wert === gemerkt) o.selected = true;
    el.lesestimme.appendChild(o);
  }

  el.stimmeHinweis.textContent = serverStimmen.length
    ? 'Aufgenommene Stimmen — sie klingen nicht nach Maschine.'
    : 'Die Stimmen kommen von diesem Gerät.';

  el.lesetempo.value = String(Speicher.lies('lesetempo', 0));
  el.lesetempoStand.textContent = tempoWort(el.lesetempo.value);
}

el.lesestimme.addEventListener('change', () => {
  Speicher.schreib('lesestimme', el.lesestimme.value);
});
el.lesetempo.addEventListener('input', () => {
  Speicher.schreib('lesetempo', parseInt(el.lesetempo.value, 10) || 0);
  el.lesetempoStand.textContent = tempoWort(el.lesetempo.value);
});
el.btnStimmeProbe.addEventListener('click', () => {
  vorlesenText('Guten Tag. So klingt diese Stimme, wenn sie Ihnen Ihren Brief vorliest.');
});

function vorlesen() {
  vorlesenText(el.text.value.trim());
}

function vorlesenText(was) {
  if (!kannVorlesen()) return;

  if (Stimmbruecke) {
    if (brueckeLaeuft) { Stimmbruecke.anhalten(); return; }
    if (!was) return;
    brueckeLaeuft = true;
    vorlesenZeigen();
    /* Satzweise zerlegt drüben Vorleser.kt, und von dort kommt auch die
       Meldung, wenn der letzte Satz gesprochen ist. */
    Stimmbruecke.sprich(
      was,
      Speicher.lies('lesestimme', ''),
      Number(Speicher.lies('lesetempo', 0)) || 0,
    );
    return;
  }

  if (serverSpricht) {
    if (serverLaeuft) {
      serverLaeuft = false;
      fetch('vorlesen-stopp').catch(() => {});
      vorlesenZeigen();
      return;
    }
    if (!was) return;
    serverLaeuft = true;
    vorlesenZeigen();
    /* Der Server antwortet erst, wenn er zu Ende gesprochen hat. Danach heißt
       der Knopf wieder „Vorlesen". */
    fetch('vorlesen', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: was,
        stimme: Speicher.lies('lesestimme', ''),
        tempo: Speicher.lies('lesetempo', 0),
      }),
    }).catch(() => {}).finally(() => { serverLaeuft = false; vorlesenZeigen(); });
    return;
  }

  if (speechSynthesis.speaking) { speechSynthesis.cancel(); vorlesenZeigen(); return; }
  if (!was) return;

  /* Das Tempo geht hier von −60 bis 60; „rate" von 0,1 bis 10, wobei 1 das
     Gewohnte ist. Etwas unter 1 als Ausgangspunkt: Wer mithört, um Fehler zu
     hören, braucht die Zeit. */
  const tempo = Number(Speicher.lies('lesetempo', 0)) || 0;
  const rate = Math.max(0.4, Math.min(2, 0.95 + tempo / 100));
  const gewaehlt = Speicher.lies('lesestimme', '');
  const stimme = speechSynthesis.getVoices().find((s) => s.voiceURI === gewaehlt)
    || deutscheStimme();

  /* Satzweise statt am Stück: Manche Stimmen brechen lange Texte ab, und
     wer mithören will, braucht die Pausen ohnehin. */
  const saetze = was.split(/(?<=[.!?:;])\s+|\n+/).filter((s) => s.trim());
  for (const satz of saetze) {
    const spruch = new SpeechSynthesisUtterance(satz);
    if (stimme) spruch.voice = stimme;
    spruch.lang = 'de-DE';
    spruch.rate = rate;
    speechSynthesis.speak(spruch);
  }
  /* Wenn die letzte Stimme fertig ist, heißt der Knopf wieder „Vorlesen". */
  const wacht = setInterval(() => {
    if (!speechSynthesis.speaking) { clearInterval(wacht); vorlesenZeigen(); }
  }, 400);
  vorlesenZeigen();
}

/* Der Klick gilt für beide Wege — er stand vorher in der Bedingung darunter
   und wurde damit ausgerechnet im Linux-Fenster nie vergeben, wo es
   speechSynthesis nicht gibt. Der Knopf war dort sichtbar und tot. */
el.btnVorlesen.addEventListener('click', vorlesen);

if (Stimmbruecke) {
  /* Die Stimmen stehen beim Start noch nicht bereit: Android richtet
     TextToSpeech erst ein und meldet sich danach. Dasselbe Muster wie
     „voiceschanged" im Browser — ohne diesen zweiten Blick bliebe die
     Gruppe für immer aus, weil beim ersten Fragen noch keine Stimme da war. */
  const stimmenHolen = () => {
    try { brueckeStimmen = JSON.parse(Stimmbruecke.stimmen() || '[]'); }
    catch (e) { brueckeStimmen = []; }
    vorlesenZeigen();
    stimmenZeigen();
  };
  stimmenHolen();
  addEventListener('stimmen-da', stimmenHolen);
  /* Kommt, wenn der letzte Satz gesprochen ist oder jemand angehalten hat. */
  addEventListener('vorlesen-fertig', () => { brueckeLaeuft = false; vorlesenZeigen(); });
  addEventListener('pagehide', () => Stimmbruecke.anhalten());
}

if ('speechSynthesis' in window) {
  /* Die Stimmen stehen beim ersten Aufruf fast nie schon bereit — der
     Browser lädt sie nach und meldet sich dann. Ohne diese Zeile bliebe der
     Knopf für immer weg, weil beim Start noch keine Stimme da war. */
  speechSynthesis.getVoices();
  speechSynthesis.addEventListener?.('voiceschanged', () => {
    vorlesenZeigen();
    stimmenZeigen();
  });
  /* Beim Verlassen der Seite hört die Stimme sonst nicht auf. */
  addEventListener('pagehide', () => speechSynthesis.cancel());
} else {
  addEventListener('pagehide', () => {
    if (serverLaeuft) fetch('vorlesen-stopp').catch(() => {});
  });
}
vorlesenZeigen();

/* Kein „Wirklich löschen?“-Fenster: In der Android-App gibt es kein
   window.confirm — es liefert wortlos false, und der Knopf täte dann gar
   nichts. Der Text ist auch so nicht weg, ein zweites Tippen holt ihn zurück.

   Genau dafür wechselt der Knopf sein Bild: Nach dem Löschen zeigt er einen
   Rückholpfeil und tut auch das. Zwei Bedeutungen auf einem Knopf sind sonst
   heikel — hier nicht, weil man sie sieht. Sobald wieder getippt wird, steht
   dort wieder der Mülleimer. */
el.btnLeeren.addEventListener('click', () => {
  verbergeErgebnis();
  if (zurueckImEimer && vorherigerText !== null) { holeZurueck(); return; }
  if (!el.text.value) return;
  merkeFuerZurueck(el.text.value, true);
  el.text.value = '';
  Speicher.loesch('zettel');
  el.zettel.value = '';
  kiVorschlaege = null;
  textGeaendert();
  el.funde.innerHTML = '';
  melde('Text gelöscht. Der Pfeil oben rechts holt ihn zurück.');
});

/* ------------------------------------------------------------
   Zurückholen — an zwei Stellen, aber nie an beiden gleichzeitig.

   Nach dem Löschen liegt es auf dem Mülleimer selbst: Der Daumen ist schon
   dort, und der Knopf zeigt dann einen Rückholpfeil statt des Eimers.

   Nach einer Korrektur (KI oder „Ändern“) geht das nicht — dort wäre der
   Mülleimer weiterhin der Löschknopf, und wer löschen will, holte
   versehentlich den alten Text zurück. Dafür steht „Rückgängig" als eigener
   Knopf daneben. Er ist auch der wichtigere Fall: Einen gelöschten Text tippt
   man neu, die eigene Formulierung von vor der KI-Korrektur nicht.
   ------------------------------------------------------------ */
function merkeFuerZurueck(t, aufDemEimer = false) {
  vorherigerText = t;
  /* Nur beim Löschen — eine KI-Korrektur rührt den Zettel nicht an, und ihn
     beim „Zurückholen“ danach zu überschreiben wäre falsch. */
  vorherigerZettel = aufDemEimer ? Speicher.lies('zettel', '') : null;
  zurueckImEimer = aufDemEimer;
  el.btnZurueck.hidden = aufDemEimer;   // entweder der Eimer oder der Knopf
  zeigeEimerAls();
}

/* Das Bild im Knopf muss sagen, was das Tippen tut: Eimer oder Rückholpfeil. */
function zeigeEimerAls() {
  const pfeil = zurueckImEimer && vorherigerText !== null;
  el.btnLeeren.querySelector('use')?.setAttribute('href', pfeil ? '#i-undo' : '#i-trash');
  el.btnLeeren.classList.toggle('btn--gefahr', !pfeil);
  const was = pfeil ? 'Text zurückholen' : 'Text löschen';
  el.wortLeeren.textContent = pfeil ? 'Zurückholen' : 'Löschen';
  el.btnLeeren.title = was;
  el.btnLeeren.setAttribute('aria-label', was);
  vorlesenZeigen();
}

/** Die eine Meldezeile. Grün nur, wenn etwas geklappt hat. */
function melde(text, gut = false) {
  el.status.textContent = text;
  el.status.classList.toggle('status--gut', gut);
}

function holeZurueck() {
  /* Die grüne Ansicht liegt über dem Schreibfeld und zeigt den Stand von
     vorhin. Bleibt sie stehen, ändert sich für das Auge nichts — der Knopf
     wirkt tot, obwohl er gearbeitet hat. */
  verbergeErgebnis();
  if (vorherigerText === null) return;
  el.text.value = vorherigerText;
  vorherigerText = null;
  if (vorherigerZettel) {
    Speicher.schreib('zettel', vorherigerZettel);
    el.zettel.value = vorherigerZettel;
  }
  kiVorschlaege = null;
  vorherigerZettel = null;
  zurueckImEimer = false;
  el.btnZurueck.hidden = true;
  zeigeEimerAls();
  el.funde.innerHTML = '';
  el.status.textContent = '';
  textGeaendert();
}

/* Sobald wieder getippt wird, ist der gemerkte Stand überholt: Er stammt von
   vor der Änderung, und ihn jetzt zurückzuholen würde das Neugeschriebene
   wegwerfen. Also verschwindet der Pfeil wieder — und mit ihm der Knopf, der
   die Leiste auf zwei Zeilen auseinandergezogen hat. Vorher blieb sie
   auseinandergeklappt, bis die App neu gestartet wurde. */
function vergissZurueck() {
  if (vorherigerText === null) return;
  vorherigerText = null;
  vorherigerZettel = null;
  zurueckImEimer = false;
  el.btnZurueck.hidden = true;
  zeigeEimerAls();
  el.status.textContent = '';
}
el.btnZurueck.addEventListener('click', holeZurueck);

function zeigeGruen() {
  const t = el.text.value;
  let html = '';
  let letzte = 0;
  for (const stelle of gruenStellen) {
    html += alsHtml(t.slice(letzte, stelle.von))
          + '<span class="neu">' + alsHtml(t.slice(stelle.von, stelle.bis)) + '</span>';
    letzte = stelle.bis;
  }
  html += alsHtml(t.slice(letzte));
  el.ergebnis.innerHTML = html;
  el.ergebnis.hidden = false;
  el.ergebnis.scrollTop = 0;
}

/** Zurück ins Schreibfeld — sobald man weiterschreiben will. */
function verbergeErgebnis() {
  if (el.ergebnis.hidden) return;
  el.ergebnis.hidden = true;
  gruenStellen = null;
}

/* Woher die angezeigte Liste stammt: aus der eigenen Prüfung (null) oder von
   der KI. Beim Übernehmen eines Vorschlags muss die App wissen, was danach
   neu zu zeichnen ist — die eigenen Regeln laufen einfach noch einmal, die
   Vorschläge der KI dagegen müssen ihre Stellen neu suchen. */
let kiVorschlaege = null;


function zeigeFunde() {
  kiVorschlaege = null;
  el.funde.innerHTML = '';
  melde('');
  const text = el.text.value;

  if (!text.trim()) { el.status.textContent = 'Es steht noch kein Text da.'; return; }

  const funde = findeProbleme(text);

  if (funde.length === 0) {
    el.status.textContent = 'Nichts gefunden.';
  } else {
    zeichneFunde(funde);
    el.status.textContent = zusammenfassung(funde);
    Gelernt.merkeGezeigt(funde);
  }

  // Androids Prüfer antwortet erst später und reicht dann nach, was hier fehlt.
  ergaenzeDurchAndroid(text, funde);
}

/* ------------------------------------------------------------
   Nachschlag von Androids Rechtschreibprüfung.

   Der eigene Teil sucht Wörter, die EINEN Buchstaben daneben liegen. Wer zwei
   danebenhaut — „vileicht", „Halloch" —, fällt durch. Genau dort hilft Gboards
   Prüfer, und nur dort: Am Testtext gemessen fand er 7 von 24 Stellen, alle
   davon kannte der eigene Teil auch, zwei davon schlechter. Kommas, Groß- und
   Kleinschreibung, seit/seid, doppelte Wörter kennt er gar nicht.

   Deshalb bekommt er das letzte Wort nicht, sondern das übriggebliebene: Er
   wird nur dort gehört, wo sonst nichts steht.

   Er antwortet über eine Brücke in den Android-Teil, also erst später. Die
   eigenen Kästen stehen da längst; seine werden dazwischengeschoben. Hat sich
   der Text inzwischen geändert, wandert die Antwort in den Papierkorb.
   ------------------------------------------------------------ */
async function ergaenzeDurchAndroid(text, eigene) {
  if (typeof window.systemPruefung !== 'function') return;   // am PC im Browser

  const antwort = await window.systemPruefung(text);
  if (antwort.fehler || !antwort.funde || !antwort.funde.length) return;

  // Steht der Text noch so da? Ist die KI-Liste dazwischengekommen?
  if (el.text.value !== text || kiVorschlaege) return;

  const ueberlappt = (a, b) => a.von < b.bis && b.von < a.bis;
  // Hinweise zum Satzbau spannen über einen ganzen Satz — die zählen hier
  // nicht als besetzt, sonst bliebe kein Platz mehr übrig.
  const besetzt = eigene.filter((f) => f.art !== 'hinweis');

  const dazu = [];
  for (const stelle of antwort.funde) {
    const vorschlag = stelle.vorschlaege[0];
    if (!vorschlag || vorschlag === stelle.wort) continue;
    /* Steht das Wort in unserer eigenen Liste, ist es richtig geschrieben.
       Was Android dann noch vorschlägt, ist keine Rechtschreibkorrektur mehr,
       sondern eine Vermutung über den Satzbau — „großartiges" → „großartiger"
       in einem völlig richtigen Satz. Grammatik nach Gefühl macht diese App
       bewusst nicht. */
    if (WOERTERBUCH_GROSS && WOERTERBUCH_GROSS.has(stelle.wort.toLowerCase())) continue;
    /* Und wenn der Vorschlag mit dem Wort nichts gemein hat, kennt Android das
       Wort einfach nicht: Produktnamen, Fachwörter, Nachnamen. Dann ist
       Schweigen die richtige Antwort. */
    if (!istKorrektur(stelle.wort, vorschlag)) continue;
    // Wörter auf der Ruhe-Liste sind so gewollt — auch Android schweigt dazu.
    if (Gelernt.inRuhe(stelle.wort) && !Gelernt.wort(stelle.wort)) continue;
    if (besetzt.some((f) => ueberlappt(f, stelle))) continue;
    if (dazu.some((f) => ueberlappt(f, stelle))) continue;
    const fund = machFund(stelle.von, stelle.bis, stelle.wort, vorschlag,
                          'Vorschlag von Androids Rechtschreibprüfung', 'tipp', false);
    // Auch dieser Kasten stellt ein einzelnes Wort richtig — also lernbar.
    fund.wortEbene = true;
    dazu.push(fund);
  }
  if (!dazu.length) return;

  const hinweise = eigene.filter((f) => f.art === 'hinweis');
  const alle = besetzt.concat(dazu).sort((a, b) => a.von - b.von).concat(hinweise);

  zeichneFunde(alle);
  el.status.textContent = zusammenfassung(alle);

  /* Nur die nachgereichten zählen — die eigenen hat zeigeFunde() schon gezählt.
     Ohne diese Zeile bliebe ausgerechnet der häufigste Fall ungezählt: Ein
     Nachname steht in keinem Wörterbuch, also meldet ihn Androids Prüfer, und
     nur er. Die Ruhe-Liste hätte ihn nie erreicht. */
  Gelernt.merkeGezeigt(dazu);
}

/* Eine Änderung übernehmen. Danach stimmen alle Stellen dahinter nicht mehr —
   deshalb wird die Liste jedes Mal neu aufgebaut. */
function uebernimm(fund) {
  const jetzt = el.text.value;
  // Sicherheitsprüfung: Steht an dieser Stelle noch dasselbe?
  if (jetzt.slice(fund.von, fund.bis) !== fund.alt) {
    kiVorschlaege ? zeigeKiVorschlaege() : zeigeFunde();
    return;
  }
  /* Die einzige Stelle, an der zweifelsfrei feststeht, was dieser Mensch
     wollte. Deshalb wird hier gelernt — und nirgends sonst. */
  Gelernt.merkeAenderung(fund);

  merkeFuerZurueck(jetzt);
  el.text.value = jetzt.slice(0, fund.von) + fund.neu + jetzt.slice(fund.bis);
  textGeaendert();

  /* Was übernommen wurde, leuchtet im Text grün. Frühere grüne Stellen hinter
     dieser Änderung verschieben sich um den Längenunterschied — sonst säße die
     Farbe nach der zweiten Änderung neben dem Wort. */
  const versatz = fund.neu.length - fund.alt.length;
  gruenStellen = (gruenStellen || [])
    .map((st) => (st.von >= fund.bis ? { von: st.von + versatz, bis: st.bis + versatz } : st))
    .concat([{ von: fund.von, bis: fund.von + fund.neu.length }])
    .sort((a, b) => a.von - b.von);
  zeigeGruen();

  if (kiVorschlaege) {
    kiVorschlaege = kiVorschlaege.filter((v) => v !== fund);
    zeigeKiVorschlaege();
  } else {
    zeigeFunde();
  }
}

function zeichneFunde(funde) {
  el.funde.innerHTML = '';
  for (const fund of funde) {
    const karte = document.createElement('div');
    karte.className = 'fund fund--' + fund.art;

    const sorte = document.createElement('span');
    sorte.className = 'fund__sorte';
    // Ohne eigene Sorte ist es einer der eindeutigen Fälle: „wir hat", der
    // kleine Satzanfang, das doppelte Wort.
    sorte.textContent = SORTEN[fund.art] || 'Sicher falsch';
    karte.appendChild(sorte);

    const beschreibung = document.createElement('div');
    beschreibung.className = 'fund__text';

    if (fund.art === 'hinweis') {
      // Nichts zu ersetzen: statt „falsch → richtig“ steht hier der Satz selbst.
      if (fund.stelle) {
        const stelle = document.createElement('div');
        stelle.className = 'fund__stelle';
        stelle.textContent = '„' + kuerze(fund.stelle) + '“';
        beschreibung.appendChild(stelle);
      }
    } else if (fund.art === 'vorschlag') {
      /* Ganze Sätze: untereinander statt nebeneinander, sonst passt nichts
         auf den Bildschirm. Durchgestrichen wäre hier falsch — der alte Satz
         ist nicht verkehrt, nur schwerer zu lesen. */
      const vorher = document.createElement('div');
      vorher.className = 'fund__satz fund__satz--alt';
      vorher.textContent = fund.alt;
      const nachher = document.createElement('div');
      nachher.className = 'fund__satz fund__satz--neu';
      nachher.textContent = fund.neu;
      beschreibung.append(vorher, nachher);
    } else {
      const zeile = document.createElement('div');
      zeile.className = 'fund__wort';
      const alt = document.createElement('span'); alt.className = 'fund__falsch';  alt.textContent = fund.zeigeAlt;
      const pfeil = document.createElement('span'); pfeil.className = 'fund__pfeil'; pfeil.textContent = '→';
      const neu = document.createElement('span'); neu.className = 'fund__richtig'; neu.textContent = fund.zeigeNeu;
      zeile.append(alt, pfeil, neu);
      beschreibung.appendChild(zeile);
    }

    const grund = document.createElement('small');
    grund.className = 'fund__grund';
    grund.textContent = fund.grund;
    beschreibung.appendChild(grund);
    karte.appendChild(beschreibung);

    if (fund.art !== 'hinweis') {
      const knopf = document.createElement('button');
      knopf.className = 'btn btn--primary btn--small';
      knopf.append(icon('i-check'), document.createTextNode(fund.art === 'vorschlag' ? ' Nehmen' : ' Ändern'));
      knopf.addEventListener('click', () => uebernimm(fund));
      karte.appendChild(knopf);
    }

    el.funde.appendChild(karte);
  }
}

/* Die Vorschläge der KI suchen ihre Stellen im Text selbst: Nach jeder
   übernommenen Änderung sitzen die übrigen woanders. Was sich nicht mehr
   wörtlich findet — weil der Satz inzwischen von Hand geändert wurde —,
   fällt still weg. */
function zeigeKiVorschlaege() {
  const text = el.text.value;
  const liste = [];
  for (const vorschlag of kiVorschlaege || []) {
    const von = text.indexOf(vorschlag.alt);
    if (von === -1) continue;
    liste.push(Object.assign(vorschlag, { von, bis: von + vorschlag.alt.length }));
  }
  kiVorschlaege = liste;

  if (liste.length === 0) {
    el.funde.innerHTML = '';
    el.status.textContent = 'Fertig — alle Vorschläge sind durch.';
    return;
  }
  zeichneFunde(ohneUeberschneidung(liste));
  el.status.textContent = liste.length === 1
    ? '1 Vorschlag. „Nehmen“ setzt ihn ein.'
    : liste.length + ' Vorschläge. Jeden einzeln mit „Nehmen“ einsetzen.';
}

/* „Alles ändern“: alles Eindeutige auf einmal anwenden, die Stellen leuchten
   grün. Hinweise zum Satzbau lassen sich nicht anwenden — die stehen als
   Karten darunter, ohne Knopf. */
function allesAendern() {
  const text = el.text.value;
  if (!text.trim()) { melde('Es steht noch nichts da.'); return; }
  kiVorschlaege = null;

  const ergebnis = korrigiereMitStellen(text);
  const hinweise = findeProbleme(ergebnis.text).filter((f) => f.art === 'hinweis');

  if (ergebnis.anzahl > 0) {
    merkeFuerZurueck(text);
    el.text.value = ergebnis.text;
    textGeaendert();
    gruenStellen = ergebnis.stellen;
    zeigeGruen();
  }

  zeichneFunde(hinweise);
  melde(ergebnis.anzahl === 0
    ? (hinweise.length ? 'Nichts zu ändern.' : 'Alles in Ordnung.')
    : (ergebnis.anzahl === 1 ? '1 Stelle verbessert' : ergebnis.anzahl + ' Stellen verbessert'),
  ergebnis.anzahl > 0);
}
el.btnAlles.addEventListener('click', allesAendern);

/* Mit offener Tastatur ist der Fuß niedriger (style.css). Nähme schon das
   Antippen dem Feld den Fokus, klappte er auf, der Knopf rutschte unter dem
   Finger weg, und der Klick ginge ins Leere. Deshalb bleibt der Fokus erst im
   Feld; danach machen die Wege, die ein Ergebnis zeigen, die Tastatur zu. */
document.addEventListener('mousedown', (e) => {
  if (document.activeElement === el.text && e.target.closest('button')) e.preventDefault();
});
for (const knopf of [el.btnPruefen, el.btnAlles, el.btnKorrigieren, el.btnFormulieren]) {
  knopf.addEventListener('click', () => el.text.blur());
}

/* „Prüfen“ zeigt jeden Fund als Karte: Man sieht, WAS geändert würde und
   WARUM, und entscheidet Stück für Stück. */
el.btnPruefen.addEventListener('click', zeigeFunde);

/* Ein Tipp auf das Ergebnis heißt: weiterschreiben. */
el.ergebnis.addEventListener('click', () => {
  verbergeErgebnis();
  melde('');
  el.text.focus();
});

/* ============================================================
   4. KI — die Bedienung. Anweisungen und Anfrage stehen in ki.js.
   ============================================================ */

/* Beide Felder stehen fest im Fuß, wie in der Linux-App. Gespeichert wird beim
   Ändern; einen eigenen Knopf dafür braucht es nicht. */
for (const name of Object.keys(EMPFAENGER)) el.empfaenger.add(new Option(name, name));
el.empfaenger.value = empfaengerLies();
el.empfaenger.addEventListener('change', () => Speicher.schreib('empfaenger', el.empfaenger.value));

el.zettel.maxLength = ZETTEL_GRENZE;
el.zettel.value = zettelLies();
el.zettel.addEventListener('input', () => Speicher.schreib('zettel', el.zettel.value));
el.zettel.addEventListener('keydown', (e) => { if (e.key === 'Enter') el.zettel.blur(); });

function zeigeKosten() {
  const { anzahl, cent } = Speicher.lies('kosten', { anzahl: 0, cent: 0 });
  el.kostenStand.textContent = anzahl === 0
    ? 'Noch nichts verbraucht.'
    : 'Bisher: ' + anzahl + (anzahl === 1 ? ' Anfrage · ' : ' Anfragen · ') + alsGeld(cent) + ' (US)';
  el.btnKostenWeg.hidden = anzahl === 0;
}

/* Die KI-Knöpfe stehen immer da, auch ohne Schlüssel: grau, und die Zeile
   darunter sagt, was fehlt oder wohin der Text geht. */
function zeigeKiStand() {
  const bereit = kiBereit();
  el.btnKorrigieren.disabled = !bereit || beschaeftigt;
  el.btnFormulieren.disabled = !bereit || beschaeftigt;
  el.kiHinweis.textContent = !bereit
    ? 'KI-Korrektur und Vorschläge brauchen einen Schlüssel (Zahnrad oben).'
    : istLokal(modellJetzt())
      ? 'KI: bleibt auf diesem Gerät (Ollama).'
      : 'KI: braucht Internet, der Text geht an Anthropic.';
}

/* Solange die KI rechnet, ruht auch das Feld: Ihre Antwort ersetzt den ganzen
   Text, und was man inzwischen tippte, wäre weg. */
function setzeBeschaeftigt(an) {
  beschaeftigt = an;
  el.text.readOnly = an;
  aktualisiereKnoepfe();
  zeigeKiStand();
}

/* Der gemeinsame Ablauf: Text holen, Knopf sperren, Ergebnis einsetzen. */
async function kiLauf(anweisung, laeuft, fertig) {
  const text = el.text.value.trim();
  if (!text) { melde('Es steht noch kein Text da.'); return; }

  verbergeErgebnis();
  el.funde.innerHTML = '';
  kiVorschlaege = null;
  setzeBeschaeftigt(true);
  melde(laeuft);
  let antwort;
  try { antwort = await kiAnfrage(anweisung, text); }
  finally { setzeBeschaeftigt(false); }
  const { ergebnis, fehler, cent } = antwort;

  if (fehler) { el.status.textContent = fehler; return; }

  merkeFuerZurueck(el.text.value);
  el.text.value = ergebnis;
  textGeaendert();
  el.funde.innerHTML = '';
  if (cent !== null && cent !== undefined) { merkeKosten(cent); zeigeKosten(); }
  el.status.textContent = fertig
    + (cent !== null && cent !== undefined ? ' · ' + alsGeld(cent) : '');
}

/* ------------------------------------------------------------
   Übersetzen: ⋮ → Übersetzen → Sprache antippen. Die Sprache anzutippen genügt,
   wie im Menü der Linux-App; einen zweiten Knopf zum Loslegen gibt es nicht.
   ------------------------------------------------------------ */
for (const sprache of SPRACHEN) {
  const knopf = document.createElement('button');
  knopf.type = 'button';
  knopf.textContent = sprache;
  knopf.addEventListener('click', () => { el.dlgSprachen.close(); uebersetze(sprache); });
  el.sprachen.appendChild(knopf);
}
el.btnUebersetzen.addEventListener('click', () => {
  if (!kiBereit()) {
    melde('Übersetzen braucht einen Schlüssel (Zahnrad oben).');
    return;
  }
  el.dlgSprachen.showModal();
});
el.btnSprachenZu.addEventListener('click', () => el.dlgSprachen.close());

el.btnKorrigieren.addEventListener('click', () => {
  const empfaenger = empfaengerLies();
  const zettel = zettelLies();
  kiLauf(kiKorrektur(empfaenger, zettel),
    'Die KI liest deinen Text … einen Moment.',
    /* Wofür korrigiert wurde, steht in der Meldung — sonst wirkt die Wahl
       unsichtbar, und wer sie gestern getroffen hat, wundert sich heute über
       das Ergebnis. */
    'Fertig korrigiert'
      + (EMPFAENGER[empfaenger]?.melde ? ' · ' + EMPFAENGER[empfaenger].melde : '')
      + (zettel ? ' · nach deinem Zettel' : '')
      + '. Nicht einverstanden? „Rückgängig“ oben.');
});

/* Der dritte Weg: Vorschläge statt fertiger Text. */
el.btnFormulieren.addEventListener('click', async () => {
  const text = el.text.value.trim();
  if (!text) { melde('Es steht noch kein Text da.'); return; }

  verbergeErgebnis();
  el.funde.innerHTML = '';
  kiVorschlaege = null;
  setzeBeschaeftigt(true);
  melde('Die KI liest deinen Text … einen Moment.');

  const anweisung = kiVorschlagAnweisung(empfaengerLies(), zettelLies());
  let antwort;
  try { antwort = await kiAnfrage(anweisung, text, VORSCHLAG_BAUPLAN); }
  finally { setzeBeschaeftigt(false); }
  const { ergebnis, fehler, cent } = antwort;
  if (fehler) { el.status.textContent = fehler; return; }
  if (cent !== null && cent !== undefined) { merkeKosten(cent); zeigeKosten(); }

  const roh = leseListe(ergebnis);
  if (roh === null) { el.status.textContent = 'Die Antwort war nicht zu lesen. Bitte noch einmal versuchen.'; return; }

  /* Nur was zeichengenau im Text steht, lässt sich auch sicher ersetzen. */
  const jetzt = el.text.value;
  kiVorschlaege = roh
    .filter((v) => v && typeof v.alt === 'string' && typeof v.neu === 'string'
                && v.alt !== v.neu && jetzt.includes(v.alt))
    .map((v) => ({ alt: v.alt, neu: v.neu, art: 'vorschlag',
                   grund: String(v.grund || 'Leichter zu lesen.') }));

  if (kiVorschlaege.length === 0) {
    kiVorschlaege = null;
    el.status.textContent = 'Die KI hatte nichts zu verbessern.'
      + (cent !== null && cent !== undefined ? ' · ' + alsGeld(cent) : '');
    return;
  }
  zeigeKiVorschlaege();
  el.status.textContent += (cent !== null && cent !== undefined ? ' · ' + alsGeld(cent) : '');
});

function uebersetze(sprache) {
  Speicher.schreib('sprache', sprache);
  kiLauf(kiUebersetzung(sprache),
    'Die KI übersetzt … einen Moment.',
    'Übersetzt nach ' + sprache + '. Das Original holt „Rückgängig“ oben wieder.');
}

/* ============================================================
   5. Weiterleiten in andere Apps
   ============================================================ */

function holeText() {
  const text = el.text.value.trim();
  if (!text) { el.status.textContent = 'Es steht noch kein Text da.'; return null; }
  el.status.textContent = '';
  return text;
}

/* Läuft die Seite in der Android-App, gibt es weder „navigator.share“ noch eine
   zuverlässige Zwischenablage — die WebView kennt beides nicht. Dann macht die
   App selbst das System-Teilen-Menü auf bzw. legt den Text in die Zwischenablage.
   „Teilen“ deckt WhatsApp, SMS und E-Mail mit ab: das sind genau die Einträge
   im Menü, das Android aufmacht. Im normalen Browser bleiben die Web-Wege. */
const bruecke = window.AndroidBridge;
const kannBrueckeTeilen   = typeof bruecke?.teilen   === 'function';
const kannBrueckeKopieren = typeof bruecke?.kopieren === 'function';
const kannTeilen = kannBrueckeTeilen || typeof navigator.share === 'function';

/* Am PC gibt es kein Teilen-Menü. Der Knopf kopiert dort — und schreibt das
   jetzt auch drauf, statt es erst beim Drücken zu verraten. Dieselbe App,
   dieselbe Stelle, nur ehrlich beschriftet. */
if (!kannTeilen) {
  const sinnbild = el.btnTeilen.querySelector('use');
  if (sinnbild) sinnbild.setAttribute('href', '#i-copy');
  el.btnTeilen.title = 'Kopieren';
  el.btnTeilen.setAttribute('aria-label', 'Kopieren');
}

el.btnTeilen.addEventListener('click', async () => {
  const text = holeText(); if (!text) return;

  if (kannBrueckeTeilen) { bruecke.teilen(text); return; }

  if (navigator.share) {
    try { await navigator.share({ text }); return; }
    catch (fehler) { if (fehler.name === 'AbortError') return; }
  }
  // Kein Teilen möglich — dafür heißt der Knopf oben schon „Kopieren“.
  kopiere(text, 'Text kopiert. Jetzt in WhatsApp, Mail oder Word einfügen.');
});

/* ------------------------------------------------------------
   Zurück an die App, aus der der Text kam.

   Kam er aus dem Markier-Menü (WhatsApp, Facebook, Mail — irgendein Feld, in
   dem man Text markieren kann), nimmt diese App ihn auch wieder entgegen: Der
   verbesserte Text ersetzt dort die Markierung, und die Schreibhilfe schließt
   sich. Kein Kopieren, kein Teilen, kein Suchen der richtigen Stelle.

   Die Android-Hülle meldet, ob dieser Rückweg offensteht — beim Teilen gibt es
   ihn nicht, und manche Apps geben den Text ausdrücklich nur zum Lesen heraus.
   ------------------------------------------------------------ */
function zeigeRueckgabe() {
  el.btnZurueckgeben.hidden = !window.KannZurueckgeben;
}
addEventListener('rueckgabe', zeigeRueckgabe);
zeigeRueckgabe();

/* ------------------------------------------------------------
   Der Weg über die Zwischenablage.

   „Schreibhilfe“ steht nicht in jedem Markier-Menü — manche Apps bieten fremde
   Einträge gar nicht an, und Xiaomi schiebt sie hinter das ⋮. „Kopieren“
   dagegen gibt es überall und immer ganz vorn. Also: kopieren, Schreibhilfe
   öffnen, hier einfügen.

   Der Knopf steht immer da, solange die App auf dem Handy läuft. Zuerst zeigte
   er sich nur bei leerem Feld — das war ein Fehlgriff: Die App hebt den letzten
   Text auf, das Feld ist beim Öffnen also fast nie leer, und der Knopf blieb
   unsichtbar. Steht schon Text da, wird er ersetzt und „Rückgängig“ bringt ihn
   wieder. Gelesen wird nur auf Knopfdruck, nie von allein.
   ------------------------------------------------------------ */
/* Nicht über „bruecke“: Diese Konstante entsteht weiter unten in der Datei,
   und der erste Aufruf kommt schon beim Start — dann gäbe es einen Fehler,
   und alles dahinter liefe nicht mehr. window.AndroidBridge ist immer sicher
   zu fragen. */
function zeigeEinfuegen() {
  el.btnEinfuegen.hidden =
    typeof window.AndroidBridge?.frageZwischenablage !== 'function';
}

el.btnEinfuegen.addEventListener('click', () => window.AndroidBridge.frageZwischenablage());

addEventListener('zwischenablage', (ereignis) => {
  const text = String(ereignis.detail || '').trim();
  if (!text) { el.status.textContent = 'In der Zwischenablage steht kein Text.'; return; }
  if (text === el.text.value) { el.status.textContent = 'Das steht schon da.'; return; }

  const stand = el.text.value;
  verbergeErgebnis();
  if (stand.trim()) merkeFuerZurueck(stand);   // der alte Text bleibt erreichbar
  el.text.value = text;
  textGeaendert();
  zeigeFunde();          // gleich prüfen, wie beim Weg über das Markier-Menü
  if (stand.trim()) {
    el.status.textContent += ' Den alten Text holt „Rückgängig“.';
  }
});

el.btnZurueckgeben.addEventListener('click', () => {
  const text = holeText(); if (!text) return;
  if (typeof bruecke?.zurueckgeben === 'function') bruecke.zurueckgeben(text);
});


/* ------------------------------------------------------------
   Das Menü hinter den drei Punkten: was man selten braucht. Nach dem Antippen
   schließt es sich von selbst, auch beim Tipp daneben.
   ------------------------------------------------------------ */
el.btnMehr.addEventListener('click', () => el.dlgMehr.showModal());
for (const blatt of [el.dlgMehr, el.dlgSprachen]) {
  blatt.addEventListener('click', (e) => { if (e.target === blatt) blatt.close(); });
}
/* Vor den eigentlichen Knöpfen (capture): „Übersetzen“ öffnet gleich das
   nächste Blatt, und das alte soll dann schon weg sein. */
el.dlgMehr.addEventListener('click', (e) => {
  if (e.target.closest('button')) el.dlgMehr.close();
}, true);

el.btnKopieren.addEventListener('click', () => {
  const text = holeText(); if (!text) return;
  kopiere(text, 'Text kopiert.');
});

/* „ziel“ ist die Zeile, in der die Rückmeldung erscheint. Voreingestellt ist
   die Statuszeile im Schreibbildschirm — wer aus den Einstellungen heraus
   kopiert, sieht die dortige Zeile, weil der Schreibbildschirm gerade
   abgetreten ist. */
async function kopiere(text, meldung, ziel = el.status) {
  if (kannBrueckeKopieren) {
    bruecke.kopieren(text);
    ziel.textContent = meldung;
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    ziel.textContent = meldung;
  } catch {
    ziel.textContent = ueberHilfsfeld(text)
      ? meldung
      : 'Kopieren hat nicht geklappt. Bitte von Hand markieren und kopieren.';
  }
}

/* Der alte Weg, wenn die Zwischenablage sich sperrt.

   Vorher wurde dafür das Schreibfeld markiert und kopiert. Das ging gut,
   solange nur der eigene Brief kopiert wurde — beim Sicherungs-Text wäre
   dabei der Brief in der Zwischenablage gelandet statt des Gedächtnisses.
   Deshalb ein eigenes, unsichtbares Feld: Es trägt genau den Text, um den es
   geht, und verschwindet sofort wieder. */
function ueberHilfsfeld(text) {
  const feld = document.createElement('textarea');
  feld.value = text;
  feld.setAttribute('readonly', '');
  feld.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
  document.body.appendChild(feld);
  feld.select();
  let geklappt = false;
  try { geklappt = document.execCommand('copy'); } catch {}
  feld.remove();
  return geklappt;
}

/* ============================================================
   6. Einstellungen
   ============================================================ */

/* Was liegt gespeichert? Genug, um es wiederzuerkennen, nicht genug, um es
   abzuschreiben. Ein Schlüssel von Anthropic fängt mit „sk-ant-“ an und ist
   rund hundert Zeichen lang — passt das nicht, steht es hier. */
/* ------------------------------------------------------------
   Den Schlüssel kurz sichtbar machen.

   Wer ihn auf ein zweites Gerät bringen will, muss ihn sehen oder kopieren
   können — abtippen kann man 100 Zeichen aus lauter Punkten nicht.

   Sichtbar bleibt er nur eine halbe Minute und verbirgt sich dann von selbst;
   ebenso beim Verlassen der Einstellungen. Ein Feld, das offen stehen bleibt,
   vergisst man genau dann, wenn man das Handy weiterreicht.
   ------------------------------------------------------------ */
const SCHLUESSEL_SICHTBAR_MS = 30000;
let schluesselWecker = null;

function verbergeSchluessel() {
  clearTimeout(schluesselWecker);
  schluesselWecker = null;
  el.apiKey.type = 'password';
  el.wortZeigen.textContent = 'Anzeigen';
}

function zeigeSchluessel() {
  if (!el.apiKey.value) {
    el.schluesselStand.textContent = 'Es ist kein Schlüssel gespeichert.';
    return;
  }
  el.apiKey.type = 'text';
  el.wortZeigen.textContent = 'Verbergen';
  clearTimeout(schluesselWecker);
  schluesselWecker = setTimeout(verbergeSchluessel, SCHLUESSEL_SICHTBAR_MS);
}

el.btnSchluesselZeigen.addEventListener('click', () => {
  if (el.apiKey.type === 'password') zeigeSchluessel(); else verbergeSchluessel();
});

el.btnSchluesselKopieren.addEventListener('click', () => {
  const schluessel = el.apiKey.value.trim();
  if (!schluessel) {
    el.schluesselStand.textContent = 'Es ist kein Schlüssel gespeichert.';
    return;
  }
  kopiere(schluessel,
          'Schlüssel kopiert. Auf dem anderen Gerät einfügen — und die '
          + 'Zwischenablage danach mit etwas anderem überschreiben.',
          el.schluesselStand);
});

function zeigeSchluesselStand() {
  const schluessel = Speicher.lies('apiKey', '');
  if (!schluessel) {
    el.schluesselStand.textContent = 'Kein Schlüssel gespeichert — deshalb sind die KI-Knöpfe grau.';
    return;
  }
  const kurz = schluessel.slice(0, 11) + '…' + schluessel.slice(-4);
  const laenge = schluessel.length + ' Zeichen';
  el.schluesselStand.textContent = schluessel.startsWith('sk-ant-')
    ? 'Gespeichert: ' + kurz + ' · ' + laenge
    : 'Gespeichert: ' + kurz + ' · ' + laenge
      + ' — beginnt nicht mit „sk-ant-“. Das sieht nicht nach einem Anthropic-Schlüssel aus.';
}

/* ------------------------------------------------------------
   Die Einstellungen als eigener Bildschirm.

   Vorher lagen sie als <dialog> über der App: ein Fenster in einem Fenster,
   zu schließen über ein Kreuz oben rechts — genau dort, wo der Daumen beim
   einhändigen Halten nicht hinkommt. Jetzt tritt der Schreibbildschirm ab,
   solange sie offen sind, und der Weg zurück ist der gewohnte.
   ------------------------------------------------------------ */
function oeffneEinstellungen() {
  el.dlg.hidden = false;
  document.body.classList.add('seite-offen');
  const form = el.dlg.querySelector('.form');
  if (form) form.scrollTop = 0;
}

function schliesseEinstellungen() {
  // Ein sichtbarer Schlüssel darf nicht offen zurückbleiben.
  verbergeSchluessel();
  el.dlg.hidden = true;
  document.body.classList.remove('seite-offen');
}

/* Die Android-Zurück-Taste fragt hier zuerst nach (siehe MainActivity): Ist
   dieser Bildschirm offen, gehört sie ihm — und nicht dem Beenden der App. */
window.zurueckTaste = () => {
  const blatt = document.querySelector('dialog[open]');
  if (blatt) { blatt.close(); return true; }
  if (!document.body.classList.contains('seite-offen')) return false;
  schliesseEinstellungen();
  return true;
};

/* ------------------------------------------------------------
   Was auf diesem Rechner liegt, weiß nur der Rechner.

   Deshalb steht in der HTML-Datei nur die leere Gruppe, und die Einträge
   kommen beim Öffnen des Zahnrads vom Dienst. Eine fest eingebaute Liste wäre
   in dem Moment falsch, in dem jemand ein Modell holt oder löscht.
   ------------------------------------------------------------ */
async function trageLokaleModelleNach() {
  const gewaehlt = modellJetzt();
  el.modellLokal.innerHTML = '';

  let namen = [];
  try {
    namen = await ollamaModelle();
  } catch {
    namen = [];
  }

  /* Steht die Wahl auf einem Modell, das gerade nicht zu erreichen ist, muss
     es trotzdem in der Liste stehen — sonst springt die Auswahl beim bloßen
     Nachsehen still auf etwas anderes. */
  const eigener = istLokal(gewaehlt) ? lokalerName(gewaehlt) : '';
  if (eigener && !namen.includes(eigener)) namen.unshift(eigener);

  for (const name of namen) {
    const eintrag = document.createElement('option');
    eintrag.value = OLLAMA_MARKE + name;
    eintrag.textContent = name;
    el.modellLokal.appendChild(eintrag);
  }

  /* Eine leere Gruppe einfach auszublenden war ein Fehler: Wer weiß, dass es
     die Wahl gibt, sucht sie dann und findet nichts — und hält es für einen
     Fehler im Programm. Also bleibt die Gruppe stehen und sagt, woran es
     liegt. Der Eintrag ist gesperrt, er ist ja keine Wahl. */
  if (namen.length === 0) {
    const leer = document.createElement('option');
    leer.disabled = true;
    leer.textContent = ollamaAusNetzGesperrt()
      ? 'von dieser Adresse aus gesperrt — siehe Hinweis unten'
      : 'nichts gefunden — läuft Ollama?';
    el.modellLokal.appendChild(leer);
  }
  el.modellLokal.hidden = false;
  el.modellLokal.label = namen.length
    ? 'Auf diesem Rechner — kostenlos, ohne Internet'
    : 'Auf diesem Rechner — gerade nicht erreichbar';

  el.modell.value = gewaehlt;
  zeigeModellHinweis(namen.length === 0);
}

/* Chrome lässt eine Seite aus dem Internet nicht an einen Dienst auf dem
   eigenen Rechner heran — eine Seite von „localhost" dagegen schon. Firefox
   kennt die Sperre nicht. Woran es liegt, kann die Seite nicht messen; sie
   kann nur sagen, wo sie selbst herkommt. */
function ollamaAusNetzGesperrt() {
  return location.protocol === 'https:' && location.hostname !== 'localhost';
}

/* Ein Satz unter der Liste, der sagt, was die Wahl bedeutet — Preis und
   Wartezeit sind der ganze Unterschied. */
function zeigeModellHinweis(nichtsGefunden) {
  if (nichtsGefunden && ollamaAusNetzGesperrt()) {
    el.modellHinweis.textContent =
      'Diese App läuft aus dem Netz, und Chrome lässt Netz-Seiten nicht an '
      + 'Dienste auf dem eigenen Rechner heran. Die Modelle von diesem Rechner '
      + 'stehen deshalb nur zur Wahl, wenn die App vom eigenen Rechner geladen '
      + 'wird — oder in Firefox, der diese Sperre nicht kennt. In der Linux-App '
      + 'geht es immer.';
    return;
  }
  if (nichtsGefunden) {
    el.modellHinweis.textContent =
      'Auf diesem Rechner wurde kein Modell gefunden. Läuft Ollama? '
      + 'Im Terminal: ollama serve';
    return;
  }
  el.modellHinweis.textContent = istLokal(el.modell.value)
    ? 'Läuft auf diesem Rechner: kostenlos, ohne Internet, der Text bleibt hier. Dauert länger und korrigiert gröber als Claude.'
    : 'Läuft im Netz: braucht Schlüssel und Guthaben, dafür genauer und in Sekunden fertig.';
}

el.modell.addEventListener('change', () => zeigeModellHinweis(false));

/* Die Schreibhilfe-Tastatur (nur Android). Beim Zurückkommen aus Androids
   Fenstern neu nachsehen, sonst stünde hier noch der alte Stand. */
function zeigeTastaturStand() {
  const b = window.AndroidBridge;
  if (typeof b?.tastaturStand !== 'function') return;
  const stand = b.tastaturStand();
  document.getElementById('gruppe-tastatur').hidden = false;
  document.getElementById('tastatur-stand').textContent = {
    aus: 'Noch ausgeschaltet. Android warnt beim Einschalten, wie bei jeder fremden Tastatur.',
    an: 'Eingeschaltet. Jetzt noch auswählen.',
    gewaehlt: 'Wird gerade benutzt.',
  }[stand];
  document.getElementById('btn-tastatur').textContent =
    { aus: 'Einschalten', an: 'Auswählen', gewaehlt: 'Wechseln' }[stand];
}
document.getElementById('btn-tastatur').addEventListener('click', () => window.AndroidBridge.tastaturEinrichten());
/* Welche Tastatur offen ist, sagt Android der Seite nicht. Aber jede geht mit
   einer Größenänderung oder einem Antippen des Feldes einher: dann nachsehen. */
function merkeTastatur() {
  document.documentElement.classList.toggle('eigene-tastatur',
    window.AndroidBridge?.tastaturStand?.() === 'gewaehlt');
}
merkeTastatur();
window.addEventListener('resize', merkeTastatur);
el.text.addEventListener('focus', merkeTastatur);

window.addEventListener('focus', zeigeTastaturStand);
document.addEventListener('visibilitychange', zeigeTastaturStand);

el.btnSettings.addEventListener('click', () => {
  zeigeTastaturStand();
  el.apiKey.value = Speicher.lies('apiKey', '');
  zeigeSchluesselStand();
  el.modell.value = modellJetzt();
  trageLokaleModelleNach();
  el.wortmarker.checked = hervorhebenAn();
  zeigeKosten();
  zeigeGelernt();
  /* Im Browser gibt es keine Fassung — dort steht immer das Neueste. */
  el.fassung.textContent = typeof window.AndroidBridge?.fassung === 'function'
    ? 'Schreibhilfe ' + window.AndroidBridge.fassung()
    : '';
  oeffneEinstellungen();
});

/* Wirkt sofort — man sieht ja beim Zumachen gleich, ob es einem gefällt. */
el.wortmarker.addEventListener('change', () => {
  Speicher.schreib('wortmarker', el.wortmarker.checked);
  markiereWort();
});
el.btnSettingsZu.addEventListener("click", schliesseEinstellungen);

el.btnSpeichern.addEventListener('click', () => {
  const schluessel = el.apiKey.value.trim();
  if (schluessel) Speicher.schreib('apiKey', schluessel);
  else Speicher.loesch('apiKey');
  Speicher.schreib('modell', el.modell.value);
  zeigeSchluesselStand();
  zeigeKiStand();
  schliesseEinstellungen();
});

el.btnKostenWeg.addEventListener('click', () => {
  Speicher.loesch('kosten');
  zeigeKosten();
});

/* ------------------------------------------------------------
   Was die App über den Menschen gelernt hat — in einem Satz.
   ------------------------------------------------------------ */
function zeigeGelernt() {
  const { woerter, inRuhe } = Gelernt.stand();
  const teile = [];
  if (woerter) teile.push(woerter === 1 ? '1 eigene Schreibweise' : woerter + ' eigene Schreibweisen');
  if (inRuhe)  teile.push(inRuhe  === 1 ? '1 Wort in Ruhe gelassen' : inRuhe + ' Wörter in Ruhe gelassen');

  el.gelerntStand.textContent = teile.length
    ? teile.join(' · ')
    : 'Noch nichts gelernt. Jedes „Ändern“ bringt der App etwas bei.';
  el.btnGelerntWeg.hidden = teile.length === 0;
}

el.btnGelerntWeg.addEventListener('click', () => {
  Gelernt.leeren();
  zeigeGelernt();
});

/* ------------------------------------------------------------
   Der Sicherungs-Text — die Brücke zwischen Handy und PC.

   Beide Geräte lernen für sich; was hier gelernt wird, bleibt hier. „Sichern“
   legt alles Gelernte als Text in die Zwischenablage, „Einspielen“ nimmt ihn
   auf dem anderen Gerät wieder auf. Der Weg dazwischen ist deiner: eine
   Nachricht an dich selbst, eine Notiz, eine Mail.

   Zwei Dinge bleiben bewusst draußen:
     · Der API-Schlüssel. Ein Schlüssel gehört nicht in einen Text, den man
       durch die Gegend schickt — auf dem zweiten Gerät ist er in einer Minute
       neu eingetragen.
     · Der Zähler „gezeigt“. Er zählt Prüfungen auf DIESEM Gerät; auf einem
       anderen ergäbe er keinen Sinn.

   Eingespielt wird ZUSAMMENGEFÜHRT, nicht ersetzt: Was auf diesem Gerät schon
   gelernt war, bleibt. Sonst würde die Reise vom Handy zum PC das Gelernte des
   PCs auslöschen.
   ------------------------------------------------------------ */
const SICHERUNG_FASSUNG = 1;
/* „tonfall" steht noch mit drin, damit eine Sicherung von vor August 2026
   nicht ins Leere läuft: empfaengerLies() liest den alten Wert mit, solange
   kein neuer dasteht. Der Zettel „Worum geht’s?" gehört bewusst NICHT hierher
   — er gilt für einen Text, nicht für ein Gerät. */
const SICHERBAR = ['empfaenger', 'tonfall', 'modell', 'sprache', 'wortmarker'];
const SICHERUNG_GRENZE = 2000;              // so viele Wörter höchstens
const GELERNTES_WORT = /^[a-zäöüß-]{1,40}$/;

function sicherungBauen() {
  const g = Gelernt.lies();
  const einstellungen = {};
  for (const name of SICHERBAR) {
    const wert = Speicher.lies(name, undefined);
    if (wert !== undefined) einstellungen[name] = wert;
  }
  return JSON.stringify({
    schreibhilfe: SICHERUNG_FASSUNG,
    woerter: g.woerter,
    inRuhe: g.inRuhe,
    einstellungen,
  });
}

/* Alles hier Ankommende ist ungeprüft — es kann aus jeder Quelle stammen und
   landet dauerhaft im Speicher. Deshalb wird jeder Eintrag einzeln geprüft
   und alles Unpassende stillschweigend übergangen. */
function sicherungEinspielen(roh) {
  let daten;
  try { daten = JSON.parse(String(roh).trim()); }
  catch { return { fehler: 'Das war kein Sicherungs-Text.' }; }

  if (!daten || daten.schreibhilfe !== SICHERUNG_FASSUNG) {
    return { fehler: 'Das ist kein Sicherungs-Text der Schreibhilfe.' };
  }

  const g = Gelernt.lies();
  let neueWoerter = 0, neueRuhe = 0;

  for (const [falsch, richtig] of Object.entries(daten.woerter || {})) {
    if (Object.keys(g.woerter).length >= SICHERUNG_GRENZE) break;
    if (!GELERNTES_WORT.test(falsch)) continue;
    if (typeof richtig !== 'string' || !richtig.trim() || richtig.length > 60) continue;
    if (g.woerter[falsch] !== richtig) neueWoerter++;
    g.woerter[falsch] = richtig;
  }

  for (const wort of Object.keys(daten.inRuhe || {})) {
    if (Object.keys(g.inRuhe).length >= SICHERUNG_GRENZE) break;
    if (!GELERNTES_WORT.test(wort)) continue;
    if (!g.inRuhe[wort]) neueRuhe++;
    g.inRuhe[wort] = true;
  }

  Gelernt.schreib(g);

  for (const [name, wert] of Object.entries(daten.einstellungen || {})) {
    if (SICHERBAR.includes(name)) Speicher.schreib(name, wert);
  }

  return { neueWoerter, neueRuhe };
}

el.btnSichern.addEventListener('click', () => {
  const { woerter, inRuhe } = Gelernt.stand();
  if (!woerter && !inRuhe) {
    el.gelerntStand.textContent = 'Noch nichts gelernt — es gibt nichts zu sichern.';
    return;
  }
  kopiere(sicherungBauen(),
          'Gedächtnis kopiert. Auf dem anderen Gerät „Einspielen“ drücken.',
          el.gelerntStand);
});

el.btnEinspielen.addEventListener('click', () => {
  const roh = window.prompt('Sicherungs-Text vom anderen Gerät hier einfügen:');
  if (roh === null || !roh.trim()) return;

  const ergebnis = sicherungEinspielen(roh);
  if (ergebnis.fehler) { el.gelerntStand.textContent = ergebnis.fehler; return; }

  // Die Einstellungen können sich geändert haben — die Felder nachziehen.
  el.modell.value = Speicher.lies('modell', 'claude-opus-5');
  el.empfaenger.value = empfaengerLies();
  zeigeKiStand();
  el.wortmarker.checked = hervorhebenAn();
  markiereWort();
  zeigeGelernt();

  el.gelerntStand.textContent = 'Eingespielt: ' +
    ergebnis.neueWoerter + ' Schreibweisen, ' + ergebnis.neueRuhe + ' Wörter in Ruhe. ' +
    'Was hier schon stand, blieb erhalten.';
});

el.btnSchluesselWeg.addEventListener('click', () => {
  Speicher.loesch('apiKey');
  el.apiKey.value = '';
  zeigeSchluesselStand();
  zeigeKiStand();
  schliesseEinstellungen();
});

zeigeKiStand();

/* ============================================================
   7. Offline-Betrieb
   ============================================================ */

/* Im Browser hält der Service Worker die App auch ohne Internet bereit.

   In der Android-App richtet er nur Schaden an. Die Dateien liegen dort schon
   in der APK — offline ist ohnehin alles da. Sein Zwischenspeicher überlebt
   aber das App-Update: Beim ersten Start nach der Installation liefert er
   weiter die alte Fassung, und die Neuerungen sieht man erst beim zweiten Mal.
   Genau das ist passiert. Also in der App: abmelden, aufräumen, einmal neu
   laden. Danach kommen die Dateien direkt aus der APK und sind immer aktuell.

   Die App lädt über https (appassets.androidplatform.net) und nicht über
   file:// — deshalb greift der Service Worker dort überhaupt. */
/* „In der App" heißt: Die Dateien liegen schon auf dem Gerät, es gibt nichts
   zwischenzuspeichern. Am Handy verrät das die Android-Brücke, am PC die
   Kennung, die linux/schreibhilfe.py an den Browserausweis hängt. Beide Male
   gilt dasselbe: Der Dienstarbeiter muss weg, sonst überlebt sein
   Zwischenspeicher jedes Update und zeigt hartnäckig Gestriges. */
const inDerApp = typeof window.AndroidBridge !== 'undefined'
              || / Schreibhilfe\//.test(navigator.userAgent);

async function zwischenspeicherAufraeumen() {
  try {
    const kamAusDemSpeicher = !!navigator.serviceWorker.controller;
    const angemeldet = await navigator.serviceWorker.getRegistrations();
    await Promise.all(angemeldet.map((r) => r.unregister()));
    if (window.caches) {
      const namen = await caches.keys();
      await Promise.all(namen.map((n) => caches.delete(n)));
    }
    /* Diese Seite stammt noch aus dem alten Zwischenspeicher. Einmal neu
       laden, damit die Fassung aus der APK erscheint — höchstens einmal je
       Start, sonst drehte sich die App im Kreis. Der Text geht dabei nicht
       verloren, er liegt im Speicher des Geräts. */
    if (kamAusDemSpeicher && !sessionStorage.getItem('sh.aufgeraeumt')) {
      sessionStorage.setItem('sh.aufgeraeumt', '1');
      location.reload();
    }
  } catch { /* Dann bleibt es beim zweiten Start — schlimmer wird es nicht. */ }
}



/* ------------------------------------------------------------
   Bau-Nummer in der Kopfzeile.

   Es hat einen ganzen Abend gekostet, weil niemand am Bildschirmfoto
   erkennen konnte, welcher Stand darauf zu sehen ist — die App sah nach
   jedem Update gleich aus, weil ein Zwischenspeicher die alten Dateien
   auslieferte. Steht die Nummer oben, ist diese Frage mit einem Blick
   beantwortet.
   ------------------------------------------------------------ */
(() => {
  // Steht im Zahnrad, nicht in der Kopfzeile: Die Kopfzeile gehört dem
  // Schreiben, nicht der Technik.
  const feld = document.getElementById('fassung');
  if (!feld) return;
  let nummer = '';
  try { nummer = window.AndroidBridge?.fassung?.() || ''; } catch {}
  feld.textContent = nummer ? 'Fassung ' + nummer : '';
})();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  if (inDerApp) {
    zwischenspeicherAufraeumen();
  } else {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => { /* App läuft auch ohne */ });
    });
  }
}
