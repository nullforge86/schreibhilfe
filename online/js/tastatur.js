/* ============================================================
   Schreib | hilfe — die Tastatur

   Aufbau wie die gewohnte Android-Tastatur, nur stehen über den Tasten und
   hinter den vier Kästchen die Knöpfe der Schreibhilfe. Damit gehen Prüfen und KI in jeder App.

   Das Textfeld gehört der fremden App. Tastatur.kt reicht es durch:
     AndroidTastatur.tippe / loesche / enter / bewege / ersetzeDavor  schreiben
     AndroidTastatur.lies / ersetze                                   mit Antwort
   Antworten kommen immer später, nie als Rückgabewert: In der eigenen App
   teilen sich Tastatur und Schreibfeld einen Faden, und wer dort wartet,
   wartet auf sich selbst.

   Gelesen wird der ganze Text nur auf Knopfdruck. Für Wortvorschläge und den
   großen Satzanfang kommt nur das Stück vor dem Zeiger. In Passwortfeldern
   kommt gar nichts, und die Knöpfe sind aus.
   ============================================================ */

'use strict';

const T = window.AndroidTastatur;
const $t = (id) => document.getElementById(id);
const leiste = $t('t-leiste');
const zeile = $t('t-woerter');
const flaeche = $t('t-flaeche');
const auswahl = $t('t-auswahl');

/* ------------------------------------------------------------
   Zustand
   ------------------------------------------------------------ */
let feld = { geheim: false, aktion: 'zeile', art: 'text' };
let feldNr = 0;               // zählt Felder; alte Antworten werden daran erkannt
let seite = 'abc';
let umschalt = 0;             // 0 klein, 1 nächster Buchstabe groß, 2 fest
let lage = { davor: '', danach: '' };
let funde = null;             // Karten, die gerade angezeigt werden
let vonKi = false;            // stammen sie von der KI?
let zurueck = null;           // { vorher, nachher } der letzten Änderung
let beschaeftigt = false;
let liest = false;            // Vorlesen läuft
let autoLeer = false;         // das Leerzeichen hinter einem Vorschlag
let letzteLeertaste = 0;

/* ------------------------------------------------------------
   Anfragen mit Antwort
   ------------------------------------------------------------ */
const wartend = new Map();
let ruf = 0;
window.__tastaturAntwort = (nr, wert) => {
  const f = wartend.get(nr);
  wartend.delete(nr);
  if (f) f(wert);
};
const frage = (name, ...was) => new Promise((ja) => {
  const nr = ++ruf;
  wartend.set(nr, ja);
  setTimeout(() => window.__tastaturAntwort(nr, null), 4000);
  T[name](nr, ...was);
});

/* ------------------------------------------------------------
   Die Tasten
   ------------------------------------------------------------ */
const LANG = {
  q: '1', w: '2', e: '3éèêë€', r: '4', t: '5', z: '6', u: 'ü7úùû', i: '8íìî', o: 'ö9óòôø', p: '0',
  a: 'äàáâåæ', s: 'ß§$', c: 'ç', n: 'ñ', l: 'ł', '.': '?!:;-', ',': ';:', '-': '–—', '"': '„“»«',
  "'": '’‚‘', '€': '$£', '?': '¿', '!': '¡',
};
const HINWEIS = { u: '7 ü', o: '9 ö', a: 'ä', s: 'ß' };
const REIHEN = {
  abc:      ['qwertzuiop', 'asdfghjkl', 'yxcvbnm'],
  zeichen:  ['1234567890', '@#€_&-+()/', '*"\':;!?'],
  zeichen2: ['~`|•√π÷×§∆', '£¥$¢^°={}\\', '%©®™✓[]'],
};

function sinnbild(name) {
  return '<svg class="ic"><use href="#' + name + '"></use></svg>';
}

function taste(inhalt, was, klasse = '', name = '') {
  const k = document.createElement('button');
  k.type = 'button';
  k.className = 't-taste ' + klasse;
  k.dataset.was = was;
  if (name) k.setAttribute('aria-label', name);
  const s = document.createElement('span');
  if (inhalt.startsWith('<svg')) s.innerHTML = inhalt; else s.textContent = inhalt;
  k.appendChild(s);
  return k;
}

function buchstabe(z) {
  const gross = seite === 'abc' && umschalt > 0;
  const k = taste(gross ? z.toUpperCase() : z, 'z:' + z);
  const hinweis = seite === 'abc' ? HINWEIS[z] || (LANG[z] && /^\d/.test(LANG[z]) ? LANG[z][0] : '') : '';
  if (hinweis) {
    const h = document.createElement('small');
    h.textContent = hinweis;
    h.setAttribute('aria-hidden', 'true');
    k.appendChild(h);
  }
  return k;
}

const ENTER = {
  zeile: ['i-zeile', 'Neue Zeile'], senden: ['i-senden', 'Senden'], suchen: ['i-suche', 'Suchen'],
  weiter: ['i-senden', 'Weiter'], los: ['i-senden', 'Los'], fertig: ['i-check', 'Fertig'],
};

function tastenZeichnen() {
  flaeche.innerHTML = '';
  REIHEN[seite].forEach((zeichen, r) => {
    const reihe = document.createElement('div');
    reihe.className = 't-reihe';
    const alle = [...zeichen];
    if (r === 1 && alle.length === 9) reihe.append(rand());
    if (r === 2) {
      reihe.append(seite === 'abc'
        ? breit(taste(sinnbild('i-hoch'), 'umschalt',
          't-taste--sonder' + (umschalt === 2 ? ' t-taste--fest' : umschalt ? ' t-taste--an' : ''),
          umschalt === 2 ? 'Großschreiben ist fest' : 'Großschreiben'), 1.5)
        : breit(taste(seite === 'zeichen' ? '=\\<' : '?123', seite === 'zeichen' ? 'seite:zeichen2' : 'seite:zeichen',
          't-taste--sonder', 'Weitere Zeichen'), 1.5));
    }
    alle.forEach((z) => reihe.append(buchstabe(z)));
    if (r === 1 && alle.length === 9) reihe.append(rand());
    if (r === 2) reihe.append(breit(taste(sinnbild('i-weg'), 'loesche', 't-taste--sonder', 'Zeichen löschen'), 1.5));
    flaeche.append(reihe);
  });

  const unten = document.createElement('div');
  unten.className = 't-reihe';
  const [bild, name] = ENTER[feld.aktion] || ENTER.zeile;
  const leer = breit(taste('Deutsch', 'leer', 't-leer', 'Leerzeichen'), 4.2);
  const komma = feld.art === 'mail' ? '@' : feld.art === 'url' ? '/' : ',';
  unten.append(
    breit(taste(seite === 'abc' ? '?123' : 'ABC', seite === 'abc' ? 'seite:zeichen' : 'seite:abc',
      't-taste--sonder', seite === 'abc' ? 'Zahlen und Zeichen' : 'Buchstaben'), 1.5),
    taste(komma, 'z:' + komma, 't-taste--sonder'),
    taste(sinnbild('i-gesicht'), 'seite:emoji', '', 'Emoji'),
    leer,
    taste('.', 'z:.', 't-taste--sonder'),
    breit(taste(sinnbild(bild), 'enter', 't-taste--enter', name), 1.5));
  flaeche.append(unten);
}
function rand() { const r = document.createElement('i'); r.className = 't-rand'; return r; }
function breit(k, n) { k.style.flexGrow = n; return k; }

/* Nur die Beschriftung wechseln: Ein Neubau mitten im Tippen nähme dem zweiten
   Finger die Taste weg. */
function umschaltZeigen() {
  if (seite !== 'abc') return;
  for (const k of flaeche.querySelectorAll('[data-was^="z:"]')) {
    const z = k.dataset.was.slice(2);
    if (/[a-z]/.test(z)) k.firstChild.textContent = umschalt ? z.toUpperCase() : z;
  }
  const u = flaeche.querySelector('[data-was="umschalt"]');
  if (!u) return;
  u.classList.toggle('t-taste--an', umschalt === 1);
  u.classList.toggle('t-taste--fest', umschalt === 2);
  u.setAttribute('aria-label', umschalt === 2 ? 'Großschreiben ist fest' : 'Großschreiben');
}

/* „ß“.toUpperCase() ergibt „SS“ — das ist hier nicht gemeint. */
const gross = (z) => (z === 'ß' ? 'ẞ' : z.toUpperCase());

/* ------------------------------------------------------------
   Tippen
   ------------------------------------------------------------ */
function getippt() { zurueck = null; }

function schreibe(z) {
  getippt();
  /* Nach einem Vorschlag steht schon ein Leerzeichen da. Ein Satzzeichen gehört
     davor. */
  if (autoLeer && /^[.,;:!?)]$/.test(z)) T.ersetzeDavor(1, z + (z === ')' ? '' : ' '));
  else T.tippe(z);
  autoLeer = false;
  if (umschalt === 1) { umschalt = 0; umschaltZeigen(); }
}

function leertaste() {
  getippt();
  const jetzt = Date.now();
  /* Zweimal schnell: Punkt. Nur hinter einem Wort. */
  if (!feld.geheim && feld.art === 'text' && jetzt - letzteLeertaste < 500 && /[\p{L}\p{N}] $/u.test(lage.davor)) {
    T.ersetzeDavor(1, '. ');
    letzteLeertaste = 0;
  } else {
    T.tippe(' ');
    letzteLeertaste = jetzt;
  }
  autoLeer = false;
  if (seite !== 'abc') geheZu('abc');
}

let letztesUmschalt = 0;
function umschalten() {
  const jetzt = Date.now();
  umschalt = umschalt === 2 ? 0 : jetzt - letztesUmschalt < 350 ? 2 : umschalt ? 0 : 1;
  letztesUmschalt = jetzt;
  umschaltZeigen();
}

function fuehreAus(was) {
  if (was.startsWith('z:')) {
    const z = was.slice(2);
    schreibe(seite === 'abc' && umschalt ? gross(z) : z);
  } else if (was.startsWith('seite:')) geheZu(was.slice(6));
  else if (was === 'leer') leertaste();
  else if (was === 'enter') { getippt(); autoLeer = false; T.enter(); }
  else if (was === 'umschalt') umschalten();
}

/* Jeder Finger für sich. Kommt der zweite, bevor der erste oben ist, wird die
   erste Taste sofort geschrieben — sonst drehen sich beim schnellen Tippen
   Buchstaben um. */
const finger = new Map();

function fertig(id, schreiben) {
  const f = finger.get(id);
  if (!f) return;
  finger.delete(id);
  clearTimeout(f.uhr);
  clearInterval(f.takt);
  f.taste.classList.remove('gedrueckt');
  if (finger.size === 0 || f.zeigt) auswahl.hidden = true;
  if (!schreiben || f.erledigt) return;
  if (f.wahl) schreibe(f.wahl[f.stelle]);
  else fuehreAus(f.was);
}

flaeche.addEventListener('pointerdown', (e) => {
  const k = e.target.closest('.t-taste');
  if (!k) return;
  e.preventDefault();
  for (const [id, f] of [...finger]) if (f.was !== 'umschalt') fertig(id, true);
  const f = { taste: k, was: k.dataset.was, x: e.clientX, erledigt: false };
  finger.set(e.pointerId, f);
  k.classList.add('gedrueckt');
  T.summen();

  if (f.was === 'loesche') {
    f.erledigt = true;
    const weg = () => { getippt(); autoLeer = false; T.loesche(); };
    weg();
    f.uhr = setTimeout(() => { f.takt = setInterval(weg, 60); }, 400);
  } else if (f.was.startsWith('z:')) {
    const z = f.was.slice(2);
    const jetzt = seite === 'abc' && umschalt ? gross(z) : z;
    zeigeAuswahl(f, [jetzt], 0);
    const mehr = LANG[z];
    if (mehr) {
      f.uhr = setTimeout(() => {
        f.wahl = [...mehr].map((m) => (umschalt && seite === 'abc' ? gross(m) : m));
        f.stelle = 0;
        zeigeAuswahl(f, f.wahl, 0);
        T.summen();
      }, 350);
    }
  } else if (f.was === 'leer') {
    f.uhr = setTimeout(() => { f.schiebt = true; f.letzte = f.x; }, 300);
  }
});

/* Sonst schickt der Browser nach dem Loslassen noch einen Klick hinterher — und
   der träfe, was inzwischen an der Stelle steht: Aus dem Tipp auf „Emoji“ würde
   im selben Zug einer auf „ABC“. */
flaeche.addEventListener('touchstart', (e) => {
  if (e.target.closest('.t-taste')) e.preventDefault();
}, { passive: false });

flaeche.addEventListener('pointermove', (e) => {
  const f = finger.get(e.pointerId);
  if (!f) return;
  if (f.wahl) {
    const stelle = Math.max(0, Math.min(f.wahl.length - 1,
      Math.floor((e.clientX - f.links) / f.feldbreite)));
    /* Erst wenn der Finger wirklich wandert, sonst spränge die Wahl beim
       kleinsten Zittern vom ersten Zeichen weg. */
    if (Math.abs(e.clientX - f.x) > 12 && stelle !== f.stelle) {
      f.stelle = stelle;
      [...auswahl.children].forEach((s, i) => s.classList.toggle('gewaehlt', i === stelle));
    }
  } else if (f.was === 'leer') {
    /* Auf der Leertaste wischen bewegt den Zeiger. */
    if (!f.schiebt && Math.abs(e.clientX - f.x) > 24) { f.schiebt = true; f.letzte = e.clientX; }
    if (f.schiebt) {
      f.erledigt = true;
      const schritte = Math.trunc((e.clientX - f.letzte) / 14);
      if (schritte) { f.letzte += schritte * 14; T.bewege(schritte); }
    }
  }
});
flaeche.addEventListener('pointerup', (e) => fertig(e.pointerId, true));
flaeche.addEventListener('pointercancel', (e) => fertig(e.pointerId, false));
/* Ein Vorleseprogramm schickt keine Finger, sondern einen bloßen Klick. */
flaeche.addEventListener('click', (e) => {
  const k = e.target.closest('.t-taste');
  if (!k || e.detail !== 0) return;
  if (k.dataset.was === 'loesche') { getippt(); T.loesche(); } else fuehreAus(k.dataset.was);
});

function zeigeAuswahl(f, zeichen, stelle) {
  f.zeigt = true;
  auswahl.innerHTML = '';
  zeichen.forEach((z, i) => {
    const s = document.createElement('span');
    s.textContent = z;
    if (zeichen.length > 1 && i === stelle) s.className = 'gewaehlt';
    auswahl.append(s);
  });
  auswahl.hidden = false;
  const t = f.taste.getBoundingClientRect();
  const b = auswahl.offsetWidth;
  const links = Math.max(2, Math.min(innerWidth - b - 2,
    zeichen.length > 1 ? t.left : t.left + t.width / 2 - b / 2));
  auswahl.style.left = links + 'px';
  auswahl.style.top = Math.max(0, t.top - auswahl.offsetHeight - 2) + 'px';
  f.links = links;
  f.feldbreite = b / zeichen.length;
}

/* ------------------------------------------------------------
   Die beiden Zeilen über den Tasten
   ------------------------------------------------------------ */
let meldungUhr = null;
let meldung = null;

function melde(text, gut = false, bleibt = false) {
  clearTimeout(meldungUhr);
  meldung = text ? { text, gut } : null;
  if (text && !bleibt) meldungUhr = setTimeout(() => { meldung = null; leisteZeichnen(); }, 5000);
  leisteZeichnen();
}

function pille(text, tu, klasse = '') {
  const k = document.createElement('button');
  k.type = 'button';
  k.className = 't-pille ' + klasse;
  k.textContent = text;
  k.addEventListener('click', tu);
  return k;
}

/* Die obere Zeile: Meldung oder Wörter, sonst leer. */
function leisteZeichnen(woerter = null, was = '') {
  funktionenZeichnen();
  zeile.innerHTML = '';
  zeile.scrollLeft = 0;
  if (meldung) {
    const m = document.createElement('span');
    m.className = 't-meldung' + (meldung.gut ? ' gut' : '');
    m.setAttribute('role', 'status');
    m.textContent = meldung.text;
    zeile.append(m);
  } else if (feld.geheim) {
    zeile.append(spanne('t-was', 'Passwortfeld: Die Schreibhilfe liest hier nicht mit.'));
  } else if (woerter) {
    zeile.append(spanne('t-was', was),
      ...woerter.map((x, i) => pille(x.text, () => wortNehmen(x), i ? '' : 't-pille--erste')));
  }
}

/* Die Funktionen stehen fest über den Tasten, das Mikrofon rechts daneben.
   Neu gebaut wird nur, wenn sich etwas ändert: Sonst spränge die gewischte
   Leiste bei jedem Buchstaben an den Anfang zurück. */
/* Nur ein Sinnbild. Lange drücken zeigt oben den Namen und löst nichts aus. */
function funktion(bild, name, tu, klasse = '') {
  let uhr = null;
  let gezeigt = false;
  const k = pille('', () => {
    if (gezeigt) { gezeigt = false; return; }
    T.summen();
    tu();
  });
  k.className = 't-funktion ' + klasse;
  k.innerHTML = sinnbild(bild);
  k.setAttribute('aria-label', name);
  k.addEventListener('pointerdown', () => {
    gezeigt = false;
    uhr = setTimeout(() => { gezeigt = true; T.summen(); melde(name); }, 400);
  });
  for (const ende of ['pointerup', 'pointercancel', 'pointerleave']) {
    k.addEventListener(ende, () => clearTimeout(uhr));
  }
  return k;
}
let funktionenStand = '';
function funktionenZeichnen() {
  const ki = kiBereit();
  const stand = [feld.geheim, beschaeftigt, ki].join();
  if (stand === funktionenStand) return;
  funktionenStand = stand;
  leiste.innerHTML = '';
  if (feld.geheim) return;
  /* Ohne Schlüssel sind die KI-Knöpfe blass, sagen aber beim Antippen warum. */
  const mitKi = (tu) => () => (kiBereit() ? tu() : melde('Schlüssel fehlt. Er gehört in die Einstellungen.'));
  const blass = ki && !beschaeftigt ? '' : 't-pille--aus';
  const aus = beschaeftigt ? ' t-pille--aus' : '';
  leiste.append(
    funktion('i-check', 'Prüfen', pruefen, aus),
    funktion('i-ki', 'KI-Korrektur', mitKi(kiKorrigieren), blass),
    funktion('i-idee', 'Vorschläge', mitKi(kiVorschlagen), blass),
    funktion('i-welt', 'Übersetzen', mitKi(() => { if (!beschaeftigt) geheZu('sprachen'); }), blass),
    funktion('i-regler', 'Einstellungen', () => T.einstellungen()));
}

/* Wörter zum Wort vor dem Zeiger, nach denselben Regeln wie in der App. */
let wortUhr = null;
function wortAmZeiger() {
  if (feld.geheim || feld.art !== 'text' || /^[\p{L}\p{N}]/u.test(lage.danach)) return '';
  const m = lage.davor.match(/[A-Za-zÄÖÜäöüß0-9'’-]+$/);
  return m && m[0].length >= 3 ? m[0] : '';
}
function woerterAuffrischen() {
  clearTimeout(wortUhr);
  if (meldung) return;
  if (!wortAmZeiger()) { leisteZeichnen(); return; }
  wortUhr = setTimeout(() => {
    const wort = wortAmZeiger();
    if (!wort || meldung) return;
    const weiter = faengtAnMit(wort, 5);
    const liste = weiter.length ? weiter : vorschlaegeFuer(wort, 5);
    if (!liste.length) { leisteZeichnen(); return; }
    leisteZeichnen(liste.map((w) => ({ wort, text: mitSchreibweise(wort, w) })),
      weiter.length ? 'Weiter mit' : 'Meintest du');
  }, 150);
}
function wortNehmen({ wort, text }) {
  if (!lage.davor.endsWith(wort)) return;          // inzwischen weitergetippt
  T.summen();
  getippt();
  T.ersetzeDavor(wort.length, text + ' ');
  autoLeer = true;
}

/* ------------------------------------------------------------
   Flächen
   ------------------------------------------------------------ */
function geheZu(neu) {
  for (const id of [...finger.keys()]) fertig(id, false);
  auswahl.hidden = true;
  seite = neu;
  const offen = !REIHEN[neu];
  $t('t-kacheln').setAttribute('aria-pressed', String(offen && neu !== 'emoji'));
  $t('t-kacheln').querySelector('use').setAttribute('href', offen && neu !== 'emoji' ? '#i-close' : '#i-kacheln');
  $t('t-kacheln').setAttribute('aria-label', offen && neu !== 'emoji' ? 'Zurück zu den Buchstaben' : 'Schreibhilfe-Knöpfe');
  if (!offen) tastenZeichnen();
  else ({ knoepfe: knoepfeZeichnen, funde: fundeZeichnen, sprachen: sprachenZeichnen,
          fuerwen: fuerWenZeichnen, emoji: emojiZeichnen })[neu]();
}

function rollflaeche(klasse) {
  flaeche.innerHTML = '';
  const r = document.createElement('div');
  r.className = 't-rollt';
  const innen = document.createElement('div');
  innen.className = klasse;
  r.append(innen);
  flaeche.append(r);
  return innen;
}

function kachel(text, tu, { zusatz = '', klasse = '', aus = false, an = null } = {}) {
  const k = document.createElement('button');
  k.type = 'button';
  k.className = 't-kachel ' + klasse;
  k.textContent = text;
  k.disabled = aus;
  if (an !== null) k.setAttribute('aria-pressed', String(an));
  if (zusatz) { const s = document.createElement('small'); s.textContent = zusatz; k.append(s); }
  k.addEventListener('click', () => { T.summen(); tu(); });
  return k;
}

function fuss(...knoepfe) {
  const f = document.createElement('div');
  f.className = 't-fuss';
  f.append(...knoepfe);
  flaeche.append(f);
}

/* Hinter den vier Kästchen: alles, was nicht schon über den Tasten steht. */
function knoepfeZeichnen() {
  const r = rollflaeche('t-raster');
  const aus = beschaeftigt;
  r.append(
    kachel('Alles ändern', allesAendern, { klasse: 't-kachel--voll', aus }),
    kachel('Rückgängig', nimmZurueck, { aus: aus || !zurueck }),
    kachel('Für wen', () => geheZu('fuerwen'), { aus, zusatz: empfaengerLies() }),
    kachel(liest ? 'Anhalten' : 'Vorlesen', vorlesen, { aus: aus || !stimmeDa() }),
    kachel('Einfügen', () => { getippt(); T.einfuegen(); geheZu('abc'); }, { aus }),
    kachel('Text löschen', textLoeschen, { aus }),
    kachel('Andere Tastatur', () => T.andere()));
}

function fuerWenZeichnen() {
  const r = rollflaeche('t-raster');
  const jetzt = empfaengerLies();
  r.append(...Object.keys(EMPFAENGER).map((name) => kachel(name, () => {
    Speicher.schreib('empfaenger', name);
    geheZu('knoepfe');
  }, { an: name === jetzt })));
}

function sprachenZeichnen() {
  rollflaeche('t-raster').append(...SPRACHEN.map((s) => kachel(s, () => kiUebersetze(s))));
}

/* ------------------------------------------------------------
   Text holen und ändern
   ------------------------------------------------------------ */
async function holeText() {
  const nr = feldNr;
  const stand = await frage('lies');
  if (nr !== feldNr) return null;
  if (!stand) { melde('Diese App gibt den Text nicht heraus.'); return null; }
  if (!stand.text.trim()) { melde('Es steht noch kein Text da.'); return null; }
  return stand;
}

/* Nur das Stück austauschen, das sich unterscheidet: Der Rest behält in Mails
   seine Formatierung. */
function unterschied(alt, neu) {
  let von = 0;
  const kurz = Math.min(alt.length, neu.length);
  while (von < kurz && alt[von] === neu[von]) von++;
  let ende = 0;
  while (ende < kurz - von && alt[alt.length - 1 - ende] === neu[neu.length - 1 - ende]) ende++;
  // Ein Emoji besteht aus zwei Hälften. Nie dazwischen schneiden.
  if (von && /[\uD800-\uDBFF]/.test(alt[von - 1])) von--;
  if (ende && /[\uDC00-\uDFFF]/.test(alt[alt.length - ende])) ende--;
  return { von, bis: alt.length - ende, neu: neu.slice(von, neu.length - ende) };
}

async function setzeText(alt, neu, merken = true) {
  if (alt === neu) return true;
  const u = unterschied(alt, neu);
  const ok = await frage('ersetze', u.von, u.bis, alt.slice(u.von, u.bis), u.neu);
  if (!ok) { melde('Der Text hat sich inzwischen geändert.'); return false; }
  if (merken) zurueck = { vorher: alt, nachher: neu };
  return true;
}

async function nimmZurueck() {
  if (!zurueck || beschaeftigt) return;
  const z = zurueck;
  zurueck = null;
  if (await setzeText(z.nachher, z.vorher, false)) melde('Zurückgenommen.');
  geheZu('abc');
}

async function textLoeschen() {
  const stand = await holeText();
  if (!stand) return;
  if (await setzeText(stand.text, '')) melde('Text gelöscht.');
  geheZu('abc');
}

/* ------------------------------------------------------------
   Prüfen und Karten
   ------------------------------------------------------------ */
async function pruefen() {
  if (beschaeftigt) return;
  const stand = await holeText();
  if (!stand) return;
  vonKi = false;
  funde = findeProbleme(stand.text);
  if (feld.merken !== false) Gelernt.merkeGezeigt(funde);
  zeigeErgebnis(stand.ganz);
}

function zeigeErgebnis(ganz = true) {
  const teil = ganz ? '' : ' Geprüft ist nur der Teil, den die App herausgibt.';
  if (!funde.length) {
    melde((vonKi ? 'Fertig, alle Vorschläge sind durch.' : 'Nichts gefunden.') + teil, true);
    geheZu('abc');
    return;
  }
  melde((vonKi ? (funde.length === 1 ? '1 Vorschlag.' : funde.length + ' Vorschläge.')
               : zusammenfassung(funde)) + teil, false, true);
  geheZu('funde');
}

async function allesAendern() {
  if (beschaeftigt) return;
  const stand = await holeText();
  if (!stand) return;
  const e = korrigiereMitStellen(stand.text);
  if (!e.anzahl) { melde('Nichts zu ändern.', true); geheZu('abc'); return; }
  if (await setzeText(stand.text, e.text)) {
    melde(e.anzahl === 1 ? '1 Stelle verbessert' : e.anzahl + ' Stellen verbessert', true);
  }
  geheZu('abc');
}

async function uebernimm(fund) {
  const stand = await holeText();
  if (!stand) return;
  const t = stand.text;
  const von = vonKi ? t.indexOf(fund.alt) : fund.von;
  if (von < 0 || t.slice(von, von + fund.alt.length) !== fund.alt) {
    melde('Diese Stelle hat sich geändert.');
    if (!vonKi) pruefen();
    return;
  }
  const neu = t.slice(0, von) + fund.neu + t.slice(von + fund.alt.length);
  if (!await setzeText(t, neu)) return;
  if (feld.merken !== false) Gelernt.merkeAenderung(fund);
  /* Danach sitzen alle Stellen dahinter woanders: eigene Funde neu suchen, die
     der KI behalten, soweit sie noch dastehen. */
  funde = vonKi ? funde.filter((f) => f !== fund && neu.includes(f.alt)) : findeProbleme(neu);
  zeigeErgebnis(stand.ganz);
}

function spanne(klasse, text) {
  const s = document.createElement('span');
  s.className = klasse;
  s.textContent = text;
  return s;
}

function fundeZeichnen() {
  const r = rollflaeche('t-karten');
  for (const fund of funde || []) {
    const karte = document.createElement('div');
    karte.className = 'fund fund--' + fund.art;
    karte.append(spanne('fund__sorte', SORTEN[fund.art] || 'Sicher falsch'));
    const text = document.createElement('div');
    text.className = 'fund__text';
    if (fund.art === 'hinweis') {
      if (fund.stelle) text.append(spanne('fund__grund', '„' + kuerze(fund.stelle) + '“'));
    } else {
      const zeile = document.createElement('div');
      zeile.className = 'fund__wort';
      zeile.append(spanne(vonKi ? 'fund__satz--alt' : 'fund__falsch', fund.zeigeAlt || fund.alt),
        spanne('fund__pfeil', '→'), spanne('fund__richtig', fund.zeigeNeu || fund.neu));
      text.append(zeile);
    }
    text.append(spanne('fund__grund', fund.grund));
    karte.append(text);
    if (fund.art !== 'hinweis') {
      const k = document.createElement('button');
      k.type = 'button';
      k.className = 'btn btn--primary';
      k.textContent = vonKi ? 'Nehmen' : 'Ändern';
      k.setAttribute('aria-label', k.textContent + ': ' + kuerze(fund.alt) + ' zu ' + kuerze(fund.neu));
      k.addEventListener('click', () => { T.summen(); uebernimm(fund); });
      karte.append(k);
    }
    r.append(karte);
  }
  const zu = kachel('ABC', () => { melde(''); geheZu('abc'); });
  fuss(...(vonKi ? [zu] : [zu, kachel('Alles ändern', allesAendern)]));
}

/* ------------------------------------------------------------
   KI. Der Zettel „Worum geht's?“ bleibt draußen: Er gehört zum Text in der
   App, nicht zu dem hier.
   ------------------------------------------------------------ */
async function kiFrage(anweisung, laeuft, bauplan) {
  if (beschaeftigt || !kiBereit()) return null;
  const stand = await holeText();
  if (!stand) return null;
  if (!stand.ganz) { melde('Der Text ist zu lang für die Tastatur. Bitte in der App öffnen.'); return null; }
  const nr = feldNr;
  beschaeftigt = true;
  geheZu('abc');
  melde(laeuft, false, true);
  let a;
  try { a = await kiAnfrage(anweisung, stand.text.trim(), bauplan); }
  catch { a = { fehler: 'Die KI hat nicht geantwortet.' }; }
  beschaeftigt = false;
  if (a.cent !== null && a.cent !== undefined) merkeKosten(a.cent);
  if (nr !== feldNr) { melde(''); return null; }        // anderes Feld, andere App
  if (a.fehler) { melde(a.fehler); return null; }
  return { text: stand.text, ergebnis: a.ergebnis };
}

async function kiGanz(anweisung, laeuft, fertigText) {
  const a = await kiFrage(anweisung, laeuft);
  if (a && await setzeText(a.text, a.ergebnis)) melde(fertigText, true);
}
const kiKorrigieren = () => kiGanz(kiKorrektur(empfaengerLies(), ''),
  'Die KI liest deinen Text …', 'Fertig korrigiert.');
function kiUebersetze(sprache) {
  Speicher.schreib('sprache', sprache);
  kiGanz(kiUebersetzung(sprache), 'Die KI übersetzt …', 'Übersetzt nach ' + sprache + '.');
}
async function kiVorschlagen() {
  const a = await kiFrage(kiVorschlagAnweisung(empfaengerLies(), ''), 'Die KI liest deinen Text …', VORSCHLAG_BAUPLAN);
  if (!a) return;
  const roh = leseListe(a.ergebnis);
  if (!roh) { melde('Die Antwort war nicht zu lesen.'); return; }
  const liste = roh.filter((v) => v && typeof v.alt === 'string' && typeof v.neu === 'string'
      && v.alt && v.alt !== v.neu && a.text.includes(v.alt))
    .map((v) => ({ alt: v.alt, neu: v.neu, art: 'vorschlag', grund: String(v.grund || 'Leichter zu lesen.') }));
  if (!liste.length) { melde('Die KI hatte nichts zu verbessern.', true); return; }
  vonKi = true;
  funde = liste;
  zeigeErgebnis();
}

/* ------------------------------------------------------------
   Vorlesen
   ------------------------------------------------------------ */
const Stimme = window.AndroidStimme;
function stimmeDa() {
  try { return !!Stimme && JSON.parse(Stimme.stimmen() || '[]').length > 0; } catch { return false; }
}
async function vorlesen() {
  if (liest) { Stimme.anhalten(); return; }
  const stand = await holeText();
  if (!stand) return;
  liest = true;
  Stimme.sprich(stand.text, Speicher.lies('lesestimme', ''), Number(Speicher.lies('lesetempo', 0)) || 0);
  if (seite === 'knoepfe') knoepfeZeichnen();
}
addEventListener('vorlesen-fertig', () => { liest = false; if (seite === 'knoepfe') knoepfeZeichnen(); });
addEventListener('stimmen-da', () => { if (seite === 'knoepfe') knoepfeZeichnen(); });

/* ------------------------------------------------------------
   Emoji
   ------------------------------------------------------------ */
const EMOJI = [...new Intl.Segmenter('de').segment(
  '😀😃😄😁😅😂🤣😊🙂🙃😉😍🥰😘😗😋😛😜🤪🤗🤭🤫🤔😐😑🙄😏😌😴😷🤒🤕🤢🥵🥶😎🤓😕😟🙁😮😳🥺😢😭😱😰😓😩😤😡🤬😇🥳🤯'
  + '👍👎👌✌️🤞🤟🤙👋👏🙌🙏💪👉👈👆👇☝️✋🤝✍️👀🫶'
  + '❤️🧡💛💚💙💜🖤🤍💔💕💖💯💥💫⭐🌟✨🔥'
  + '🐶🐱🐭🐰🦊🐻🐼🐸🐵🐔🐦🦋🐝🌸🌹🌻🌲🍀☀️⛅☁️🌧️❄️🌈'
  + '🍎🍌🍓🍒🍕🍔🍟🍝🥗🍞🧀🍰🎂🍫🍦☕🍵🍺🍷🥂'
  + '⚽🏀🎮🎸🎵🎁🎉🎈🎄🏆🚗🚲🚌🚆✈️🏠🏥🏫📱💻📷📞✉️📅📌📎✏️📚💶🔑🔒⏰✅❌❗❓⚠️')].map((s) => s.segment);

function emojiZeichnen() {
  const r = rollflaeche('t-emoji');
  const zuletzt = Speicher.lies('emoji', []);
  for (const z of new Set([...zuletzt, ...EMOJI])) {
    const k = document.createElement('button');
    k.type = 'button';
    k.textContent = z;
    r.append(k);
  }
  r.addEventListener('click', (e) => {
    const k = e.target.closest('button');
    if (!k) return;
    T.summen();
    schreibe(k.textContent);
    if (feld.merken !== false && !feld.geheim) {
      Speicher.schreib('emoji', [k.textContent, ...Speicher.lies('emoji', []).filter((x) => x !== k.textContent)].slice(0, 16));
    }
  });
  fuss(kachel('ABC', () => geheZu('abc')), kachel('⌫', () => { getippt(); T.loesche(); }));
}

/* ------------------------------------------------------------
   Was von Android kommt
   ------------------------------------------------------------ */
addEventListener('feld', (e) => {
  feld = e.detail;
  /* Die App nebenan lernt mit, und ihr Gedächtnis kann neuer sein. */
  Gelernt._merker = null;
  const wahl = Speicher.lies('theme', 'auto');
  document.documentElement.dataset.theme =
    wahl === 'dark' || (wahl !== 'light' && feld.dunkel) ? 'dark' : 'light';
  $t('t-kacheln').disabled = feld.geheim;
  $t('t-mikro').disabled = feld.geheim;
  if (feld.neu) {
    feldNr++;
    funde = null;
    zurueck = null;
    umschalt = 0;
    autoLeer = false;
    lage = { davor: '', danach: '' };
    if (!beschaeftigt) melde('');
    geheZu(feld.art === 'zahl' ? 'zeichen' : 'abc');
  }
  leisteZeichnen();
});

addEventListener('zeiger', (e) => {
  lage = e.detail;
  /* Wer eben selbst umgeschaltet hat, behält recht gegen eine späte Meldung. */
  if (umschalt !== 2 && Date.now() - letztesUmschalt > 300) { umschalt = lage.gross ? 1 : 0; umschaltZeigen(); }
  woerterAuffrischen();
});

addEventListener('zugeklappt', () => {
  for (const id of [...finger.keys()]) fertig(id, false);
  if (liest) Stimme.anhalten();
});

$t('t-kacheln').addEventListener('click', () => {
  T.summen();
  if (REIHEN[seite] || seite === 'emoji') { if (!beschaeftigt) melde(''); geheZu('knoepfe'); }
  else { melde(''); geheZu(seite === 'sprachen' || seite === 'fuerwen' ? 'knoepfe' : 'abc'); }
});
$t('t-mikro').addEventListener('click', async () => {
  T.summen();
  if (!await frage('spracheingabe')) melde('Auf diesem Handy ist keine Spracheingabe eingeschaltet.');
});
document.addEventListener('contextmenu', (e) => e.preventDefault());

geheZu('abc');
leisteZeichnen();
