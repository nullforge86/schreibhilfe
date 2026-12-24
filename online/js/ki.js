/* ============================================================
   KI: Anweisungen, Anfrage und Antwort lesen — ohne Oberfläche.
   App und Tastatur benutzen dieselbe Datei.
   ============================================================ */

'use strict';

/* ============================================================
   4. KI-Korrektur — braucht Internet und einen API-Schlüssel
   ============================================================ */

/* ------------------------------------------------------------
   Für wen der Text ist.

   Ein Widerspruch ans Jobcenter und eine Nachricht an den Nachbarn brauchen
   nicht dasselbe — und was daraus wird, hängt weniger am Ton als am
   Empfänger: Wer den Text liest, entscheidet über Anrede, Länge, Aufbau und
   darüber, was man sich sparen kann.

   Das stand bis hierher als „Tonfall“ im Zahnrad. Dort sah es niemand: Wer es
   vor Wochen eingestellt hatte, wunderte sich später über das Ergebnis.
   Jetzt steht es im Fuß, direkt über dem Knopf, der es benutzt.

   „egal“ bleibt die Voreinstellung. Ein ungefragt umgestellter Ton ist keine
   Korrektur mehr, sondern eine Umschreibung.
   ------------------------------------------------------------ */
const EMPFAENGER = {
  'egal': {
    melde: '',
    anweisung:
      'Lass den Tonfall genau so, wie er im Text steht: Förmliches bleibt ' +
      'förmlich, Lockeres bleibt locker. Ändere die Wortwahl nur da, wo sie ' +
      'falsch ist.',
  },
  'Amt': {
    melde: 'fürs Amt',
    anweisung:
      'Der Text geht an eine Behörde — Amt, Jobcenter, Krankenkasse, ' +
      'Versicherung, Gericht. Halte den Tonfall durchgehend förmlich und ' +
      'höflich: Siezen, vollständige Sätze, keine Umgangssprache, keine ' +
      'Abkürzungen mitten im Satz. Sachlich bleiben auch dort, wo der Text ' +
      'ärgerlich klingt — der Vorwurf darf inhaltlich stehen bleiben, aber im ' +
      'ruhigen Ton. Stehen Anrede, Betreff oder ein Aktenzeichen schon da, ' +
      'bring sie in die übliche Form; fehlen sie, erfinde sie nicht.',
  },
  'Arbeit': {
    melde: 'für die Arbeit',
    anweisung:
      'Der Text geht an jemanden aus dem Beruf — Chefin, Kollege, Kundschaft. ' +
      'Höflich und knapp: keine Ausschmückung, keine Floskelketten, aber auch ' +
      'nicht schroff. Ob geduzt oder gesiezt wird, entscheidet der Text — ' +
      'dreh das nicht um.',
  },
  'Freunde': {
    melde: 'für Freunde',
    anweisung:
      'Der Text geht an jemanden, den man kennt — Familie, Freundin, Nachbar. ' +
      'Duzen, freundlich und zugewandt, kurze Sätze, ruhig so, wie man redet. ' +
      'Nicht flapsig und nicht anbiedernd. Emojis, Ausrufezeichen und Anreden ' +
      'wie „Hey“ bleiben stehen.',
  },
  'Forum': {
    melde: 'fürs Forum',
    anweisung:
      'Der Text wird öffentlich gelesen — Forum, Kommentar, Bewertung, ' +
      'soziales Netz. Er muss auch für Fremde verständlich sein, die die ' +
      'Vorgeschichte nicht kennen: klare Sätze, Absätze statt eines Blocks. ' +
      'Geduzt wird, wie es dort üblich ist. Nicht belehrend — eine deutliche ' +
      'Meinung darf deutlich bleiben, aber ohne Beleidigung.',
  },
  'Bewerbung': {
    melde: 'für die Bewerbung',
    anweisung:
      'Der Text ist eine Bewerbung oder gehört dazu. Siezen, förmlich, aber ' +
      'nicht steif. Selbstbewusst ohne Angeberei: klare Aussagesätze statt ' +
      '„ich würde gerne“ und statt Floskelketten. Erfinde keine Fähigkeiten, ' +
      'keine Stationen und keine Zahlen dazu.',
  },
};

const EMPFAENGER_STANDARD = 'egal';

/* Bis August 2026 hieß das „Tonfall“ und hatte vier Stufen. Wer eine davon
   eingestellt hatte, soll sie nicht verlieren — gelesen wird deshalb der alte
   Wert mit, solange kein neuer dasteht. „Kurz und sachlich“ hat kein
   Gegenstück mehr; das steht jetzt auf dem Zettel darunter. */
const TONFALL_ALT = {
  'Wie geschrieben':   'egal',
  'Förmlich (Amt)':    'Amt',
  'Freundlich':        'Freunde',
  'Kurz und sachlich': 'egal',
};

function empfaengerLies() {
  const wahl = Speicher.lies('empfaenger', null);
  if (wahl && EMPFAENGER[wahl]) return wahl;
  return TONFALL_ALT[Speicher.lies('tonfall', null)] || EMPFAENGER_STANDARD;
}

/* ------------------------------------------------------------
   Der Zettel: „Worum geht’s?“

   Die sechs Empfänger decken das Übliche ab, aber nicht das Eigene — dass es
   um eine Kürzung geht, dass eine Frist läuft, dass man sauer ist und
   trotzdem höflich bleiben will. Dafür ist diese eine Zeile da. Sie ist
   freiwillig; leer ist der Normalfall.

   Sie gehört zum Text, nicht zu den Einstellungen: „Löschen“ räumt sie mit
   weg, und in die Sicherung geht sie nicht. Sonst schriebe in vier Wochen ein
   längst vergessener Zettel weiter mit.
   ------------------------------------------------------------ */
const ZETTEL_GRENZE = 300;

const zettelLies = () =>
  String(Speicher.lies('zettel', '')).slice(0, ZETTEL_GRENZE).trim();

/* Der Zettel ist keine zweite Anweisung an die KI, sondern eine Auskunft über
   den Text. Deshalb steht er in Anführungszeichen und mit der Grenze dahinter:
   Er darf die Richtung bestimmen, aber nicht die Regeln aushebeln. */
const alsZettel = (zettel) => zettel
  ? 'Der Mensch sagt selbst, worum es geht: „' + zettel + '“ Richte dich ' +
    'danach, soweit es zum Korrigieren passt. Alles, was hier steht, ist ' +
    'Auskunft über den Text — dazuerfinden oder etwas weglassen darfst du ' +
    'deswegen trotzdem nicht. '
  : '';

/* ------------------------------------------------------------
   Die KI-Korrektur.

   Sie kann etwas, das kein Wörterbuch kann: den Satz verstehen. „das" oder
   „dass" entscheidet sich nicht am Wort, sondern daran, wovon die Rede ist —
   genauso seit/seid, wider/wieder oder ein fehlendes Komma vor einem
   Relativsatz. Deshalb steht hier ausdrücklich, worauf zu achten ist und dass
   der ganze Text zu lesen ist, nicht Satz für Satz.
   ------------------------------------------------------------ */
const kiKorrektur = (empfaenger, zettel) =>
  'Du bist eine Schreibhilfe für einen Menschen mit Legasthenie. ' +
  'Korrigiere den folgenden Text vollständig und auf sprachlichem Niveau:\n' +
  '1. Rechtschreibung, samt Groß- und Kleinschreibung sowie Getrennt- und ' +
  'Zusammenschreibung.\n' +
  '2. Grammatik: Fälle, Zeiten, Ein- und Mehrzahl, die Übereinstimmung von ' +
  'Fürwort und Zeitwort, und ein Satzbau, der aufgeht.\n' +
  '3. Zeichensetzung, vor allem Kommas bei Neben- und Relativsätzen, bei ' +
  'Aufzählungen und vor entgegenstellenden Bindewörtern.\n' +
  'Achte besonders auf Verwechslungen, die eine Rechtschreibprüfung nicht ' +
  'finden kann, weil beide Wörter existieren: das/dass, seit/seid, ' +
  'wider/wieder, wie/als, Ihnen/ihnen, End-/Ent-. Entscheide nach dem Sinn ' +
  'des Satzes. ' +
  'Lies dafür den ganzen Text, bevor du anfängst: Wovon die Rede ist und wer ' +
  'angesprochen wird, entscheidet oft darüber, was richtig ist. ' +
  (EMPFAENGER[empfaenger] || EMPFAENGER[EMPFAENGER_STANDARD]).anweisung + ' ' +
  alsZettel(zettel) +
  /* Was die App über diesen Menschen gelernt hat. Die KI erinnert sich nicht
     von selbst — sie bekommt die Erinnerung bei jeder Anfrage frisch mit. */
  Gelernt.steckbrief() + ' ' +
  'Ändere nichts am Inhalt, erfinde nichts dazu und lasse nichts weg. ' +
  'Absätze und Zeilenumbrüche bleiben, wie sie sind. ' +
  'Der Text kann in jeder Sprache stehen; antworte in der Sprache des Textes. ' +
  'Antworte ausschließlich mit dem korrigierten Text: keine Erklärung, keine ' +
  'Anführungszeichen, keine Vorrede.';

/* Übersetzen ist dieselbe Anfrage mit einer anderen Anweisung. */
const kiUebersetzung = (sprache) =>
  'Übersetze den folgenden Text nach ' + sprache + '. ' +
  'Behalte Tonfall und Anrede bei: Ein Brief bleibt ein Brief, eine Nachricht ' +
  'an einen Freund bleibt locker. Übersetze sinngemäß und natürlich, nicht Wort ' +
  'für Wort. Ist der Text schon auf ' + sprache + ', gib ihn unverändert zurück. ' +
  'Antworte ausschließlich mit der Übersetzung: keine Erklärung, keine ' +
  'Anführungszeichen, keine Vorrede.';

/* Umformulieren ist etwas anderes als Korrigieren: Hier darf sich die Wortwahl
   ändern. Deshalb kommt es nicht als fertiger Text zurück, sondern als Liste
   einzelner Sätze — jeder mit Begründung, jeder einzeln anzunehmen oder
   liegenzulassen. Der Text gehört dem Menschen, nicht der Maschine. */
const kiVorschlagAnweisung = (empfaenger, zettel) =>
  'Du bist eine Schreibhilfe für einen Menschen mit Legasthenie. Suche im ' +
  'folgenden Text die Sätze, die schwer zu lesen oder umständlich ' +
  'sind, und schlage für jeden eine klarere Fassung vor. ' +
  'Regeln: Ändere nichts am Inhalt und erfinde nichts dazu. ' +
  /* Auch hier zählt, für wen der Text ist: „Klarer“ heißt beim Amt etwas
     anderes als bei einer Nachricht an den Nachbarn. Die Wahl steht im
     Werkzeug-Kasten gleich neben diesem Knopf. */
  (EMPFAENGER[empfaenger] || EMPFAENGER[EMPFAENGER_STANDARD]).anweisung + ' ' +
  alsZettel(zettel) +
  'Benutze einfache, gebräuchliche Wörter und kurze Sätze. ' +
  /* Nach dem Übersetzen steht im Feld kein Deutsch mehr. Stand hier „deutscher
     Text", antwortete die KI auf einen englischen Satz mit einer Erklärung
     statt mit der Liste — und die Vorschläge kamen gar nicht erst an. */
  'Der Text kann in jeder Sprache stehen. "neu" bleibt in der Sprache des ' +
  'Textes, "grund" schreibst du immer auf Deutsch. ' +
  'Nimm höchstens sechs Sätze, nur die, bei denen es wirklich hilft; ist der ' +
  'Text schon gut, nimm weniger oder keinen. ' +
  '"alt" ist der Satz zeichengenau aus dem Text — nicht kürzen, nicht ' +
  'glätten, nichts hinzufügen; er muss sich Zeichen für Zeichen im Text ' +
  'wiederfinden. "neu" ist die klarere Fassung, "grund" sagt in höchstens ' +
  'acht Wörtern, warum das leichter ist. ' +
  'Gibt es nichts zu verbessern, bleibt die Liste leer.';

/* Der Bauplan der Antwort. Er wird als JSON-Schema mitgeschickt, und die
   Antwort MUSS ihm entsprechen — kein Fließtext, keine Vorrede, kein
   Code-Zaun, keine fehlenden Felder. Was früher als Bitte in der Anweisung
   stand, ist damit eine Zusage der Schnittstelle. */
const VORSCHLAG_BAUPLAN = {
  type: 'object',
  properties: {
    vorschlaege: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          alt:   { type: 'string' },
          neu:   { type: 'string' },
          grund: { type: 'string' },
        },
        required: ['alt', 'neu', 'grund'],
        additionalProperties: false,
      },
    },
  },
  required: ['vorschlaege'],
  additionalProperties: false,
};

/* Die Sprachen, die im KI-Fenster zur Wahl stehen. Deutsch steht mit drin —
   für den umgekehrten Weg, wenn ein fremdsprachiger Text im Feld liegt. */
const SPRACHEN = [
  'Englisch', 'Deutsch', 'Türkisch', 'Russisch', 'Ukrainisch', 'Polnisch',
  'Rumänisch', 'Arabisch', 'Französisch', 'Spanisch', 'Italienisch',
  'Griechisch', 'Niederländisch', 'Portugiesisch',
];

/* ------------------------------------------------------------
   Was die letzte Anfrage gekostet hat.

   Die Antwort sagt, wie viele Token hinein- und hinausgegangen sind. Mal dem
   Preis des Modells ergibt das den Betrag — auf den Bruchteil eines Cents
   genau, nicht geschätzt. Gerechnet wird in US-Cent, so rechnet Anthropic ab.
   ------------------------------------------------------------ */
const PREISE = {                       // Dollar je Million Token
  'claude-opus-5':    { hinein: 5, heraus: 25 },
  'claude-sonnet-5':  { hinein: 3, heraus: 15 },
  'claude-haiku-4-5': { hinein: 1, heraus: 5  },
};

function centFuer(modell, verbrauch) {
  if (!verbrauch) return null;
  const name = Object.keys(PREISE).find((k) => String(modell || '').startsWith(k));
  if (!name) return null;
  const preis = PREISE[name];
  const dollar = (verbrauch.input_tokens  || 0) / 1e6 * preis.hinein
               + (verbrauch.output_tokens || 0) / 1e6 * preis.heraus;
  return dollar * 100;
}

/* Kleine Beträge brauchen Nachkommastellen, große nicht. */
function alsGeld(cent) {
  if (cent >= 100) return (cent / 100).toFixed(2).replace('.', ',') + ' $';
  if (cent >= 1)   return cent.toFixed(1).replace('.', ',') + ' Cent';
  return cent.toFixed(2).replace('.', ',') + ' Cent';
}

/* Der Zähler bleibt auf dem Gerät und lässt sich jederzeit zurücksetzen. */
function merkeKosten(cent) {
  const bisher = Speicher.lies('kosten', { anzahl: 0, cent: 0 });
  Speicher.schreib('kosten', { anzahl: bisher.anzahl + 1, cent: bisher.cent + cent });
}


/* ------------------------------------------------------------
   Ein Modell, eine Liste.

   Die Wahl „woher?" gibt es bewusst nicht als eigene Frage: Wer „Opus 5"
   wählt, hat damit schon gesagt, dass es ins Netz geht — und wer „qwen3:8b"
   wählt, dass es hierbleibt. Zwei Fragen wären eine zu viel. Am Namen hängt
   deshalb alles: Was mit „ollama:" anfängt, liegt auf diesem Rechner.
   ------------------------------------------------------------ */
const OLLAMA_ADRESSE = 'http://localhost:11434';
const OLLAMA_MARKE = 'ollama:';

/* Ohne Grafikkarte rechnet ein 8-Milliarden-Modell an einem Brief mehrere
   Minuten. Die 90 Sekunden, die fürs Netz reichen, wären hier ein Abbruch
   mitten in der Arbeit. */
const OLLAMA_GEDULD = 600000;

function modellJetzt() {
  return Speicher.lies('modell', 'claude-opus-5');
}

function istLokal(modell) {
  return String(modell || '').startsWith(OLLAMA_MARKE);
}

/* „ollama:qwen3:8b" → „qwen3:8b". Der Doppelpunkt gehört zum Modellnamen
   dazu, deshalb wird nur die Marke vorne abgeschnitten, nicht gesplittet. */
function lokalerName(modell) {
  return String(modell || '').slice(OLLAMA_MARKE.length);
}

/* Ein lokales Modell braucht keinen Schlüssel. */
function kiBereit() {
  return istLokal(modellJetzt()) || !!Speicher.lies('apiKey', '');
}

/* ------------------------------------------------------------
   Eine Anfrage, drei Anwendungen.
   Korrigieren, Übersetzen und Vorschläge unterscheiden sich nur in der
   Anweisung — alles andere (Abbruch nach 90 s, Fehlermeldungen, Nachdenken)
   ist dasselbe.
   ------------------------------------------------------------ */
async function kiAnfrage(anweisung, text, bauplan) {
  return istLokal(modellJetzt())
    ? ollamaAnfrage(anweisung, text, bauplan)
    : claudeAnfrage(anweisung, text, bauplan);
}

async function claudeAnfrage(anweisung, text, bauplan) {
  const schluessel = Speicher.lies('apiKey', '');
  const modell = Speicher.lies('modell', 'claude-opus-5');

  const anfrage = {
    model: modell,
    /* Reichlich Platz: Das Nachdenken zählt gegen dieselbe Grenze wie die
       Antwort. Mit den früheren 4000 hätte ein langer Brief abgeschnitten
       zurückkommen können. Bezahlt wird, was wirklich verbraucht wird — eine
       hohe Grenze kostet für sich genommen nichts. */
    max_tokens: 16000,
    system: anweisung,
    messages: [{ role: 'user', content: text }],
  };

  const ausgabe = {};

  if (modell !== 'claude-haiku-4-5') {
    // „effort“ gibt es nur bei den neueren Modellen – Haiku würde damit einen Fehler werfen.
    ausgabe.effort = 'low';
    /* Nachdenken bleibt AN. Abgeschaltet schreibt Opus 5 gelegentlich seine
       internen <thinking>-Klammern mit in die Antwort — und die landet hier
       ungefiltert im Textfeld des Menschen. Nachdenken kostet ein paar
       Sekunden und macht die Korrektur obendrein besser: „das“ oder „dass“
       entscheidet sich am Sinn des Satzes, nicht am Wort. */
    anfrage.thinking = { type: 'adaptive' };
  }

  /* „bauplan“ ist ein JSON-Schema. Damit ist die Antwort keine Prosa mehr,
     sondern zwingend eine Struktur in genau dieser Form — die KI KANN gar
     nicht mit „Der Text ist bereits gut verständlich.“ antworten.

     Vorher stand hier ein anderer Weg: der KI die erste Klammer in den Mund
     legen (eine angefangene Assistenten-Nachricht). Den lehnen Opus 5 und
     Sonnet 5 rundheraus ab — Fehler 400. Der Bauplan leistet dasselbe und ist
     der von diesen Modellen vorgesehene Weg. */
  if (bauplan) ausgabe.format = { type: 'json_schema', schema: bauplan };

  if (Object.keys(ausgabe).length) anfrage.output_config = ausgabe;

  // Ohne Abbruch wartet „fetch“ notfalls ewig – etwa wenn das Handy mitten in
  // der Anfrage das Netz verliert. Dann bliebe der Knopf für immer grau.
  const abbruch = new AbortController();
  const wecker = setTimeout(() => abbruch.abort(), 90000);

  try {
    const antwort = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': schluessel,
        'anthropic-version': '2023-06-01',
        // Erlaubt den Aufruf direkt aus dem Browser heraus
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify(anfrage),
      signal: abbruch.signal,
    });

    if (!antwort.ok) {
      const texte = {
        401: 'Der Schlüssel wird abgelehnt. Er wird nur bei der Erstellung einmal angezeigt — hast du ihn vollständig kopiert? Sonst auf console.anthropic.com einen neuen anlegen.',
        400: 'Die Anfrage wurde abgelehnt.',
        429: 'Zu viele Anfragen. Bitte kurz warten und noch einmal versuchen.',
      };
      let zusatz = '';
      try { zusatz = (await antwort.json())?.error?.message || ''; } catch {}
      // Kein Guthaben mehr: Das steht als englischer Fließtext in der Antwort,
      // und niemand soll raten müssen, was „credit balance is too low“ heißt.
      if (/credit balance/i.test(zusatz)) {
        throw new Error('Das Guthaben ist aufgebraucht. Im Zahnrad steht ein Verweis zum Aufladen.');
      }
      throw new Error((texte[antwort.status] || 'Fehler ' + antwort.status) + (zusatz ? ' (' + zusatz + ')' : ''));
    }

    const daten = await antwort.json();
    if (daten.stop_reason === 'refusal') return { fehler: 'Die KI wollte diesen Text nicht bearbeiten.' };

    const ergebnis = (daten.content || [])
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('')
      .trim();

    const cent = centFuer(daten.model || modell, daten.usage);
    return ergebnis ? { ergebnis, cent } : { fehler: 'Es kam keine Antwort zurück.' };

  } catch (fehler) {
    // Reihenfolge wichtig: „navigator.onLine“ meldet auf Android auch dann noch
    // „online“, wenn die Verbindung längst hängt. Der Abbruch ist das sichere Zeichen.
    if (fehler.name === 'AbortError') return { fehler: 'Die KI hat zu lange gebraucht. Bitte noch einmal versuchen.' };
    if (!navigator.onLine)            return { fehler: 'Kein Internet. Die KI braucht eine Verbindung.' };
    return { fehler: 'Es hat nicht geklappt: ' + fehler.message };
  } finally {
    clearTimeout(wecker);
  }
}

/* ------------------------------------------------------------
   Dieselbe Anfrage, nur an den eigenen Rechner.

   Ollama ist kein Programm mit Fenster, sondern ein Dienst im Hintergrund:
   Er läuft mit dem Rechner an und wartet auf Port 11434. Kein Schlüssel,
   keine Kosten, kein Internet — der Text verlässt das Gerät nicht. Bezahlt
   wird in Wartezeit: Ohne Grafikkarte rechnet ein 8-Milliarden-Modell an
   einem Brief mehrere Minuten, wo Claude Sekunden braucht.
   ------------------------------------------------------------ */
async function ollamaAnfrage(anweisung, text, bauplan) {
  const modell  = lokalerName(modellJetzt());
  const adresse = OLLAMA_ADRESSE;
  if (!modell) return { fehler: 'Es ist noch kein Modell gewählt. Im Zahnrad nachholen.' };

  const anfrage = {
    model: modell,
    /* Stückweise ankommen lassen bringt hier nichts: Die App setzt den Text
       ohnehin erst am Stück ein. */
    stream: false,
    /* Die Anweisung steht als „system“, genau wie bei Claude — sonst
       korrigierte der PC nach anderen Regeln als das Handy. */
    messages: [
      { role: 'system', content: anweisung },
      { role: 'user',   content: text },
    ],
    /* Wenig Fantasie: Korrigieren ist kein Dichten. Ohne diese Zeile schreiben
       die kleinen Modelle gern ganze Sätze um, nach denen niemand gefragt hat. */
    options: { temperature: 0.2 },
    /* Denkmodelle wie qwen3 grübeln sonst minutenlang vor sich hin, bevor das
       erste Wort kommt — auf einem Rechner ohne Grafikkarte ist das der
       Unterschied zwischen Warten und Aufgeben. Modelle, die gar nicht denken
       können, lehnen die Zeile mit Fehler 400 ab; dann fragen wir gleich noch
       einmal ohne sie. */
    think: false,
  };
  /* „bauplan“ ist dasselbe JSON-Schema wie bei Claude. Ollama kennt es unter
     dem Namen „format“ und hält sich daran. */
  if (bauplan) anfrage.format = bauplan;

  const abbruch = new AbortController();
  const wecker = setTimeout(() => abbruch.abort(), OLLAMA_GEDULD);

  const schicke = () => fetch(adresse + '/api/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(anfrage),
    signal: abbruch.signal,
  });

  try {
    let antwort = await schicke();

    if (antwort.status === 400) {
      const grund = await antwort.text().catch(() => '');
      if (/think/i.test(grund)) {
        delete anfrage.think;
        antwort = await schicke();
      } else {
        throw new Error('Ollama hat die Anfrage abgelehnt' + (grund ? ' (' + grund + ')' : '') + '.');
      }
    }

    if (!antwort.ok) {
      let grund = '';
      try { grund = (await antwort.json())?.error || ''; } catch {}
      if (antwort.status === 404) {
        throw new Error('Das Modell „' + modell + '“ liegt nicht auf diesem Rechner. '
          + 'Im Zahnrad ein anderes wählen — oder es im Terminal holen: ollama pull ' + modell);
      }
      throw new Error('Ollama meldet Fehler ' + antwort.status + (grund ? ' (' + grund + ')' : ''));
    }

    const daten = await antwort.json();
    const ergebnis = ohneGruebeln(daten?.message?.content || '').trim();
    /* Kein Preis, kein Zähler: Der eigene Rechner schickt keine Rechnung.
       Ohne „cent“ zeigt der gemeinsame Ablauf gar keinen Betrag an. */
    return ergebnis ? { ergebnis } : { fehler: 'Es kam keine Antwort zurück.' };

  } catch (fehler) {
    if (fehler.name === 'AbortError') {
      return { fehler: 'Der eigene Rechner hat zu lange gebraucht. Ein kleineres Modell '
        + 'im Zahnrad geht deutlich schneller.' };
    }
    /* Ein blockierter Aufruf kommt im Browser nicht als Fehlernummer zurück,
       sondern gar nicht: „fetch“ wirft dann einen TypeError. Ob der Dienst
       aus ist oder ob er dieser Seite bloß nicht antworten darf, sieht von
       hier aus gleich aus — deshalb nennt die Meldung beide Ursachen. */
    if (fehler instanceof TypeError) {
      return { fehler: 'Ollama ist unter ' + adresse + ' nicht zu erreichen. '
        + 'Läuft der Dienst — und darf diese Seite ihn fragen?' };
    }
    return { fehler: 'Es hat nicht geklappt: ' + fehler.message };
  } finally {
    clearTimeout(wecker);
  }
}

/* Denkmodelle schreiben ihr Grübeln in <think>-Klammern mit. Ollama trennt es
   sauber ab, sobald es vom Denken weiß — nur eben nicht bei jedem Modell und
   nicht in jeder Fassung. Was durchrutscht, hat im Brief eines Menschen
   nichts zu suchen. */
function ohneGruebeln(roh) {
  const ohne = String(roh).replace(/<think>[\s\S]*?<\/think>/gi, '');
  /* Eine Klammer, die nur zugeht: Alles davor war Grübeln. */
  return ohne.includes('</think>') ? ohne.slice(ohne.lastIndexOf('</think>') + 8) : ohne;
}

/* Welche Modelle liegen auf dem Rechner? Die Liste kommt vom Dienst selbst —
   eine fest eingebaute wäre schon falsch, sobald jemand ein Modell holt. */
async function ollamaModelle() {
  const antwort = await fetch(OLLAMA_ADRESSE + '/api/tags', { headers: { accept: 'application/json' } });
  if (!antwort.ok) throw new Error('Fehler ' + antwort.status);
  const daten = await antwort.json();
  return sortiereModelle((daten?.models || []).map((m) => m.name).filter(Boolean));
}

/* Alphabetisch allein wäre hier schädlich: „codellama" stünde ganz oben und
   damit als Vorauswahl da — ein Modell für Programmcode, das an einem Brief
   ans Amt nichts Gutes tut. Also sinken die Code-Modelle nach unten, der Rest
   bleibt alphabetisch. */
function sortiereModelle(namen) {
  const fuerCode = (name) => /cod(e|er)/i.test(name);
  return namen.sort((a, b) => (fuerCode(a) - fuerCode(b)) || a.localeCompare(b));
}

/* Die Antwort folgt dem Bauplan: ein Objekt mit dem Feld „vorschlaege“.
   Der zweite und dritte Anlauf sind Notausgänge — falls doch einmal ein Modell
   ohne Bauplan antwortet oder die Antwort in einen Code-Zaun packt. */
function leseListe(antwort) {
  const daten = alsJson(antwort);
  if (!daten) return null;
  if (Array.isArray(daten.vorschlaege)) return daten.vorschlaege;
  if (Array.isArray(daten)) return daten;        // nackte Liste
  return null;
}

/* Erst geradeheraus lesen; klappt das nicht, das Stück zwischen der ersten
   öffnenden und der letzten schließenden Klammer herausschneiden. */
function alsJson(antwort) {
  const roh = String(antwort).trim();
  try { return JSON.parse(roh); } catch {}

  for (const [auf, zu] of [['{', '}'], ['[', ']']]) {
    const von = roh.indexOf(auf);
    const bis = roh.lastIndexOf(zu);
    if (von === -1 || bis <= von) continue;
    try { return JSON.parse(roh.slice(von, bis + 1)); } catch {}
  }
  return null;
}
