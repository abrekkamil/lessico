import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const readJson = async file => JSON.parse(await readFile(file, "utf8"));
const WORD_RE = /[\p{L}\p{M}\p{N}]+(?:[’'\-][\p{L}\p{M}\p{N}]+)*/gu;
const localeFor = language => language === "tr" ? "tr-TR" : "it-IT";
const fold = (value, language) => String(value || "")
  .normalize("NFC")
  .replace(/[’‘ʼ]/gu, "'")
  .toLocaleLowerCase(localeFor(language));
const words = value => [...String(value || "").matchAll(WORD_RE)].map(match => match[0]);
function sentencePieces(value) {
  const source = String(value || "");
  const matches = [...source.matchAll(WORD_RE)];
  return matches.map((match, index) => {
    let end = match.index + match[0].length;
    // po', fa', di': the apostrophe at the end belongs to the word
    const cut = /^(?:po|fa|va|da|di|sta)$/iu.test(match[0]) && /^['’](?=[\s,;:.!?]|$)/u.test(source.slice(end)) ? source[end] : "";
    end += cut.length;
    const next = index + 1 < matches.length ? matches[index + 1].index : source.length;
    const internal = /^\s*([,;:])/u.exec(source.slice(end, next));
    return match[0] + cut + (internal ? internal[1] : "");
  });
}
const barePiece = value => String(value || "").replace(/[,;:]+$/u, "");

/* Duolingo-style extra tiles. Each one is a form that cannot fit the English
   clue: another person of the same verb, another case of the same noun, a
   question particle with the wrong vowel, an article or possessive of the
   wrong gender or number. The other second person is never offered, since
   an English “you” does not say singular or plural. */
const PERSON_ORDER = ["1sg", "3sg", "1pl", "3pl", "2sg", "2pl"];
function paradigmDistractors(paradigm, formKey, surface, language, explicitThey) {
  const person = /\.(\d(?:sg|pl))\./u.exec(formKey)?.[1];
  if (!person) return [];
  // With "onlar" as the subject, either third-person verb ending can fit.
  // A different answer should test the learner's grammar, not that choice.
  const others = PERSON_ORDER.filter(key => key !== person &&
    !(person[0] === "2" && key[0] === "2") && !(explicitThey && person[0] === "3" && key[0] === "3"));
  return others.map(key => paradigm.get(formKey.replace(`.${person}.`, `.${key}.`)))
    .filter(value => value && fold(value, language) !== fold(surface, language)).slice(0, 2);
}
const YOR_ENDINGS = ["um", "", "uz", "lar", "sun", "sunuz"];
function yorDistractors(word, explicitThey) {
  const match = /^(.*yor)(um|sun|uz|sunuz|lar)?$/u.exec(word);
  if (!match) return [];
  const ending = match[2] || "";
  const second = ending === "sun" || ending === "sunuz";
  const third = ending === "" || ending === "lar";
  return YOR_ENDINGS.filter(other => other !== ending && !(second && (other === "sun" || other === "sunuz")) &&
      !(explicitThey && third && (other === "" || other === "lar")))
    .slice(0, 2).map(other => match[1] + other);
}
const PARTICLES = ["mı", "mi", "mu", "mü"];
// possessives first: in a sentence with both, the possessive is the point
const FAMILIES = [
  ...["mi", "tu", "su", "nostr", "vostr"].map(stem => stem === "mi" ? ["mio", "mia", "miei", "mie"]
    : stem.length === 2 ? [`${stem}o`, `${stem}a`, `${stem}oi`, `${stem}e`]
    : [`${stem}o`, `${stem}a`, `${stem}i`, `${stem}e`]),
  ["il", "lo", "la"], ["i", "gli", "le"], ["un", "uno", "una"]];
// Italian traps that are always wrong: “in” before a city or “a” before a
// country (“no” for “non” is handled first, where the sentence is built).
function italianDistractors(bare, frames) {
  const low = bare.map(piece => fold(piece, "it"));
  for (let i = 0; i < low.length - 1; i++) {
    if (!/^\p{Lu}/u.test(bare[i + 1])) continue;
    if (low[i] === "a") return ["in"];
    if (low[i] === "in") return ["a"];
  }
  // the word the example's animation starts from (libro for libri)
  for (const frame of frames || []) {
    const parts = frame.parts || [];
    if (parts.length < 2 || parts.some(part => /\s/u.test(part))) continue;
    const joined = fold(parts.join(""), "it");
    if (!low.includes(joined)) continue;
    const base = (frames.find(other => (other.parts || []).length === 1 && !/\s/u.test(other.parts[0]))?.parts[0]);
    if (base && !low.some(piece => piece.includes(fold(base, "it")))) return [base];
  }
  return [];
}

// Turkish case endings, from a noun and the form its animation builds.
const BACK = /[aıou]/u, VOWEL = /[aeıioöuü]/u;
const lastVowel = word => [...word].reverse().find(char => VOWEL.test(char)) || "e";
const harmony4 = word => ({ a: "ı", ı: "ı", o: "u", u: "u", e: "i", i: "i", ö: "ü", ü: "ü" })[lastVowel(word)];
const SOFT = { p: "b", ç: "c", t: "d", k: "ğ" };
function caseOf(suffix) {
  if (/^(da|de|ta|te)$/u.test(suffix)) return "locative";
  if (/^(dan|den|tan|ten)$/u.test(suffix)) return "ablative";
  if (/^y?[ae]$/u.test(suffix)) return "dative";
  if (/^y?[ıiuü]$/u.test(suffix)) return "accusative";
  return "";
}
// The four case forms of a noun. `soft` is the stem used before a vowel
// ending, or null when the example does not show whether the noun softens
// (park → parka but kitap → kitaba); those forms are then left out.
function caseForms(base, soft, name) {
  const back = BACK.test(lastVowel(base));
  const vowelEnd = VOWEL.test(base.slice(-1));
  const hard = /[pçtksşhf]$/u.test(base);
  const vowelStem = name ? base : soft;
  const join = suffix => name ? `${base}'${suffix}`
    : /^[aeıioöuü]/u.test(suffix) ? (vowelStem === null ? null : vowelStem + suffix) : base + suffix;
  return {
    locative: join((hard ? "t" : "d") + (back ? "a" : "e")),
    ablative: join((hard ? "t" : "d") + (back ? "an" : "en")),
    dative: join((vowelEnd ? "y" : "") + (back ? "a" : "e")),
    accusative: join((vowelEnd ? "y" : "") + harmony4(base)),
  };
}
const PRONOUNS_TR = new Set(["ben", "sen", "o", "biz", "siz", "onlar", "bu", "şu"]);
const GENITIVE = /^(benim|senin|onun|bizim|sizin|onların)$|'(n?[ıiuü]n)$/u;
// The noun a Turkish example builds and the case form it ends with, read
// from the example's animation: [ev] → [ev + den] → [evden] … Pronouns
// (bana, not bene) and possessed nouns (onun evi) are left alone.
function turkishCaseSlot(frames, pieces) {
  if (pieces.some(piece => GENITIVE.test(fold(barePiece(piece), "tr")))) return null;
  for (const frame of frames || []) {
    const parts = frame.parts || [];
    if (parts.length < 2 || parts.some(part => /\s/u.test(part))) continue;
    const joined = parts.join("");
    const index = pieces.findIndex(piece => fold(barePiece(piece), "tr") === fold(joined, "tr"));
    if (index < 0) continue;
    const surface = barePiece(pieces[index]);
    const lowSurface = fold(surface, "tr");
    const softOf = word => SOFT[word.slice(-1)] ? word.slice(0, -1) + SOFT[word.slice(-1)] : word;
    // the dictionary form: the first single word the animation shows that
    // the case form is built on, before or after softening (kitap → kitabı)
    const single = frames.map(other => other.parts || [])
      .find(other => other.length === 1 && !/\s/u.test(other[0]) &&
        (lowSurface.startsWith(fold(other[0], "tr")) || lowSurface.startsWith(softOf(fold(other[0], "tr")))))?.[0];
    const base = (single || parts[0]).replace(/'$/u, "");
    const name = surface.includes("'");
    const lowBase = fold(base, "tr");
    if (PRONOUNS_TR.has(lowBase)) return null;
    const softened = !lowSurface.startsWith(lowBase) && lowSurface.startsWith(softOf(lowBase));
    const stem = softened ? softOf(lowBase) : lowSurface.startsWith(lowBase) ? lowBase : "";
    if (!stem) continue;
    const suffix = lowSurface.slice(stem.length).replace(/^'/u, "");
    const kind = caseOf(suffix);
    if (!kind) continue;
    // before a vowel ending the noun softens if this form shows it, keeps
    // its consonant if this form shows that, and is unknown otherwise
    const soft = softened ? softOf(lowBase)
      : !SOFT[lowBase.slice(-1)] || /^[aeıioöuü]/u.test(suffix) ? lowBase : null;
    const forms = caseForms(name ? base : lowBase, name ? base : soft, name);
    if (fold(forms[kind] || "", "tr") !== lowSurface) continue;    // only forms the rules rebuild exactly
    return { index, base, surface, kind, forms };
  }
  return null;
}
// Turkish question tiles: the place and who/what words, and for -yor
// questions the classic mistake of putting the person on the verb.
const WHERE = ["nerede", "nereye", "nereden"], WHO = ["kim", "ne"];
function turkishQuestionDistractors(bare) {
  const low = bare.map(piece => fold(piece, "tr"));
  const where = low.find(piece => WHERE.includes(piece));
  if (where) return WHERE.filter(other => other !== where);
  const who = low.find(piece => WHO.includes(piece));
  if (who && !low.includes("hangi")) return WHO.filter(other => other !== who);
  for (let i = 1; i < low.length; i++) {
    const particle = /^m([ıiuü])(y\1m|s\1n|y\1z|s\1n\1z)?$/u.exec(low[i]);
    if (!particle) continue;
    const verb = low[i - 1];
    if (verb.endsWith("yor") || verb.endsWith("yorlar")) {
      const person = { yum: "um", sun: "sun", yuz: "uz", sunuz: "sunuz" }[(particle[2] || "").replace(/u/gu, "u")];
      if (person) return [verb + person, "mu"];
      return PARTICLES.filter(other => other !== low[i]).slice(0, 2);
    }
    return ["ı", "i", "u", "ü"].filter(vowel => vowel !== particle[1]).slice(0, 2)
      .map(vowel => low[i].replace(/[ıiuü]/gu, vowel));
  }
  return [];
}

// Extra tiles for “Put in order”, focus word first.
function extraTiles(language, bare, form, caseSlot, frames, paradigms) {
  const taken = new Set(bare.map(piece => fold(piece, language)));
  for (const answer of form?.accepted_answers || []) taken.add(fold(answer, language));
  const explicitThey = language === "tr" && taken.has("onlar");
  let distractors = [];
  if (form?.verb_id)
    distractors = paradigmDistractors(
      paradigms.get(form.verb_id) || new Map(), form.form_key, form.surface, language, explicitThey);
  if (!distractors.length && language === "tr") distractors = turkishQuestionDistractors(bare);
  if (!distractors.length && caseSlot)
    distractors = ["dative", "locative", "ablative", "accusative"].filter(kind => kind !== caseSlot.kind)
      .map(kind => caseSlot.forms[kind]).filter(Boolean).slice(0, 2);
  if (!distractors.length && language === "tr")
    for (const piece of bare) {
      const found = yorDistractors(fold(piece, "tr"), explicitThey);
      if (found.length) { distractors = found; break; }
    }
  if (!distractors.length && language === "it" && bare.some(word => fold(word, "it") === "non") &&
      !bare.some(word => fold(word, "it") === "no"))
    distractors = ["no"];
  if (!distractors.length && language === "it")
    for (const family of FAMILIES) {
      const piece = bare.find(word => family.includes(fold(word, "it")));
      if (piece) { distractors = family.filter(other => other !== fold(piece, "it")).slice(0, 2); break; }
    }
  if (!distractors.length && language === "it") distractors = italianDistractors(bare, frames);
  return [...new Set(distractors.map(value => isName(value, language) ? value : fold(value, language)))]
    .filter(value => !taken.has(fold(value, language))).slice(0, 2);
}
// Other natural orders: a time word may also lead the sentence (Turkish:
// swap it with the subject; Italian: move it from the end to the front).
function otherOrders(language, bare) {
  const orders = [];
  const low = bare.map(piece => fold(piece, language));
  if (language === "tr" && low.length > 2 && TIME.tr.includes(low[1]) &&
      (SUBJECTS.tr.includes(low[0]) || isName(bare[0], "tr")))
    orders.push([1, 0, ...low.slice(2).map((_, i) => i + 2)]);
  if (language === "it" && low.length > 2 && TIME.it.includes(low.at(-1)))
    orders.push([low.length - 1, ...low.slice(0, -1).map((_, i) => i)]);
  return orders;
}

// Read the reviewed sentence against the final tiles, including multiword
// tiles such as “ci sono”. Each original tile must be used exactly once.
function reviewedOrder(item, alternative) {
  const keyWords = value => words(fold(value, item.language));
  const tokens = keyWords(alternative);
  const tiles = item.pieces.map(keyWords);
  const remaining = new Set(tiles.keys());
  const order = [];
  for (let offset = 0; offset < tokens.length;) {
    const index = [...remaining].find(i =>
      tiles[i].every((word, j) => tokens[offset + j] === word));
    if (index === undefined) break;
    remaining.delete(index);
    order.push(index);
    offset += tiles[index].length;
  }
  if (remaining.size || tiles.flat().length !== tokens.length || !alternative.endsWith(item.terminal))
    throw new Error(`Alternative must use the same tiles and punctuation in ${item.id}: ${alternative}`);
  return order;
}
/* What a sentence asks for under its topic: a word to type (a verb form, an
   article, a plural, a case form) or to choose (macchina or macchino, c’è or
   ci sono, var or yok), or only the order itself. A focus of two words
   (ci sono) becomes one piece. */
function resolveFocus(item, spec) {
  if (!spec) return null;
  if (spec.kind === "order") return { kind: "order" };
  if (!["type", "choose"].includes(spec.kind) || !spec.piece || !spec.base || !spec.cue_en)
    throw new Error(`Incomplete focus in ${item.id}`);
  const language = item.language, want = fold(spec.piece, language);
  const words = spec.piece.trim().split(/\s+/u).length;
  if (words > 1) {
    for (let i = 0; i + words <= item.pieces.length; i++) {
      const joined = item.pieces.slice(i, i + words).map(barePiece).join(" ");
      if (fold(joined, language) !== want) continue;
      const tail = (item.pieces[i + words - 1].match(/[,;:]$/u) || [""])[0];
      item.pieces.splice(i, words, joined + tail);
      if (item.form && item.form.piece_index >= i + words) item.form.piece_index -= words - 1;
      else if (item.form && item.form.piece_index >= i) delete item.form;
      // the other orders count tiles, so work them out again for the joined tiles
      const orders = otherOrders(language, item.pieces.map(barePiece));
      delete item.orders;
      if (orders.length) item.orders = orders;
      break;
    }
  }
  // extra tiles chosen by hand: words that can never be right in this sentence
  if (spec.tiles) {
    const taken = new Set(item.pieces.map(piece => fold(barePiece(piece), language)));
    if (!spec.tiles.length || spec.tiles.length > 2 || spec.tiles.some(tile => taken.has(fold(tile, language))))
      throw new Error(`Bad extra tiles in ${item.id}`);
    item.distractors = [...spec.tiles];
  }
  const at = Number.isInteger(spec.index) ? spec.index
    : item.pieces.findIndex(piece => fold(barePiece(piece), language) === want);
  if (at < 0 || fold(barePiece(item.pieces[at] || ""), language) !== want)
    throw new Error(`Focus “${spec.piece}” is not a piece of ${item.id}`);
  const surface = barePiece(item.pieces[at]);
  const answers = spec.answers?.length ? spec.answers : [surface];
  const focus = { kind: spec.kind, piece_index: at, surface, answers, base: spec.base, cue_en: spec.cue_en };
  if (spec.kind === "choose") {
    const options = [...new Set(spec.options || [])];
    if (options.length < 2 || !options.some(option => answers.some(answer => fold(option, language) === fold(answer, language))))
      throw new Error(`The choices of ${item.id} do not include its answer`);
    focus.options = options;
  }
  return focus;
}
// A verb form or a Turkish case form found in a lesson example is a focus too.
function focusFromForm(form) {
  return { kind: "type", piece_index: form.piece_index, surface: form.surface, answers: form.accepted_answers,
    base: form.lemma, cue_en: form.verb_id ? `the right form of ${form.lemma}` : `${form.lemma} with the right ending`,
    form_key: form.form_key };
}

const index = await readJson(path.join(root, "grammar", "index.json"));
const buildFile = await readJson(path.join(root, "grammar", "example-builds.json"));
// What each sentence asks for under its topic, and sentences written to bring
// every topic to ten: grammar/sentence-focus.json, kept by hand.
const focusFile = await readJson(path.join(root, "grammar", "sentence-focus.json"));
if (focusFile.schema_version !== "lessico-sentence-focus-v1") throw new Error("Unknown sentence-focus.json format");
const MIN_PER_TOPIC = 10;
const items = [];
const seen = new Set();

// Proper names keep their capital letter on a tile; any other first word is
// shown in lower case, so the capital does not give away where to start.
const names = { it: new Set(), tr: new Set() };
for (const entry of (index.topics || []).filter(topic => topic.status === "ready")) {
  const lesson = await readJson(path.join(root, "grammar", entry.file));
  for (const name of lesson.vocabulary_audit?.proper_names || []) names[entry.language]?.add(fold(name, entry.language));
  // a capital word in mid-sentence is a name; one after . ! ? or a quote
  // mark starts a sentence and says nothing
  for (const example of lesson.examples || [])
    for (const match of String(example.target || "").matchAll(WORD_RE)) {
      const before = String(example.target).slice(0, match.index).trimEnd();
      if (before && !/[.!?«“"—]$/u.test(before) && /^\p{Lu}/u.test(match[0]))
        names[entry.language]?.add(fold(match[0].split(/['’]/u)[0], entry.language));
    }
}
// Turkish writes an apostrophe only after a name (Ankara'da); in Italian it
// marks elision (l'amica), so there only the list of names counts.
const isName = (piece, language) => {
  const bare = barePiece(piece);
  return /^\p{Lu}/u.test(bare) &&
    ((language === "tr" && /['’]/u.test(bare)) || names[language].has(fold(bare.split(/['’]/u)[0], language)));
};
const TIME = { it: ["domani", "oggi", "stasera", "adesso", "ora"],
               tr: ["bugün", "şimdi", "dün", "yarın", "akşam", "sabah"] };
const SUBJECTS = { it: ["io", "tu", "lui", "lei", "noi", "voi", "loro"],
                   tr: ["ben", "sen", "o", "biz", "siz", "onlar"] };

for (const entry of (index.topics || []).filter(topic => topic.status === "ready")) {
  const lesson = await readJson(path.join(root, "grammar", entry.file));
  const verbForms = new Map();
  const paradigms = new Map();
  for (const verb of lesson.verb_application?.verbs || []) {
    const paradigm = new Map();
    for (const declared of verb.forms || []) {
      if (!verb.id || !verb.lemma || !declared.form_key || !declared.surface) continue;
      verbForms.set(`${verb.id}\u0000${declared.form_key}`, {
        lemma: verb.lemma,
        surface: declared.surface,
        accepted_alternatives: (declared.accepted_alternatives || []).filter(Boolean),
      });
      paradigm.set(declared.form_key, declared.surface);
    }
    paradigms.set(verb.id, paradigm);
  }
  for (const example of lesson.examples || []) {
    const target = String(example.target || "").trim();
    const meaning = String(example.translation_en || "").trim();
    const pieces = sentencePieces(target);
    const withoutTerminal = target.replace(/[.!?…]["'»”)]*$/u, "");
    // Sentence building needs one short, complete clause. Transformation rows
    // such as “kitap → kitaplar” remain in their grammar lesson instead.
    if (!target || !meaning || pieces.length < 2 || pieces.length > 11 ||
        !/[.!?…]["'»”)]*$/u.test(target) || /[→|_«»]/u.test(target) ||
        /[.!?]/u.test(withoutTerminal)) continue;

    const key = `${entry.language}\u0000${fold(target, entry.language)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const language = entry.language;

    let form = null;
    const verbIds = Array.isArray(example.verb_ids) ? example.verb_ids.filter(Boolean) : [];
    const formKeys = Array.isArray(example.form_keys) ? example.form_keys.filter(Boolean) : [];
    const declared = verbIds.length === 1 && formKeys.length === 1
      ? verbForms.get(`${verbIds[0]}\u0000${formKeys[0]}`) : null;
    const surfaceWords = words(declared?.surface);
    if (declared && surfaceWords.length === 1) {
      const matches = pieces.flatMap((piece, pieceIndex) =>
        fold(barePiece(piece), entry.language) === fold(declared.surface, entry.language)
          ? [pieceIndex] : []);
      if (matches.length === 1) {
        form = {
          piece_index: matches[0],
          lemma: declared.lemma,
          surface: barePiece(pieces[matches[0]]),
          accepted_answers: [declared.surface, ...declared.accepted_alternatives],
          verb_id: verbIds[0],
          form_key: formKeys[0],
        };
      }
    }

    // Turkish nouns: the case form the example's animation builds can be
    // typed from its base word (ev → evden), like a verb form.
    const frames = example.build_steps || buildFile.examples?.[example.id];
    const caseSlot = language === "tr" ? turkishCaseSlot(frames, pieces) : null;
    if (!form && caseSlot) {
      form = {
        piece_index: caseSlot.index,
        lemma: caseSlot.base,
        surface: caseSlot.surface,
        accepted_answers: [caseSlot.surface],
        verb_id: "",
        form_key: `case.${caseSlot.kind}`,
      };
    }

    const bare = pieces.map(barePiece);
    const distractors = extraTiles(language, bare, form, caseSlot, frames, paradigms);
    const orders = otherOrders(language, bare);

    const item = {
      id: example.id || `${entry.id}.sentence.${items.length + 1}`,
      language: entry.language,
      cefr: entry.cefr,
      topic_id: entry.id,
      topic_title_target: entry.title_target,
      topic_title_en: entry.title_en,
      target,
      meaning_en: meaning,
      pieces,
      terminal: (target.match(/[.!?…]["'»”)]*$/u) || [""])[0],
      note_en: String(example.note_en || "").trim(),
      first_is_name: isName(pieces[0], language),
      ...(form ? { form } : {}),
      ...(distractors.length ? { distractors } : {}),
      ...(orders.length ? { orders } : {}),
    };
    const focus = resolveFocus(item, focusFile.focus?.[item.id]) || (item.form ? focusFromForm(item.form) : null);
    if (focus) item.focus = focus;
    items.push(item);
  }
}

// the sentences written for the focus file, each under its own topic
const topicsById = new Map((index.topics || []).map(topic => [topic.id, topic]));
for (const extra of focusFile.items || []) {
  const entry = topicsById.get(extra.topic_id);
  if (!entry || entry.status !== "ready") throw new Error(`Unknown topic for ${extra.id}`);
  const language = entry.language, target = String(extra.target || "").trim();
  const pieces = sentencePieces(target);
  if (!extra.id || !target || !extra.meaning_en || pieces.length < 2 || pieces.length > 11 ||
      !/[.!?…]["'»”)]*$/u.test(target))
    throw new Error(`Bad sentence ${extra.id}`);
  const bare = pieces.map(barePiece);
  const distractors = extraTiles(language, bare, null, null, null, new Map());
  const orders = otherOrders(language, bare);
  const item = {
    id: extra.id, language, cefr: entry.cefr, topic_id: entry.id,
    topic_title_target: entry.title_target, topic_title_en: entry.title_en,
    target, meaning_en: String(extra.meaning_en).trim(), pieces,
    terminal: (target.match(/[.!?…]["'»”)]*$/u) || [""])[0],
    note_en: String(extra.note_en || "").trim(),
    first_is_name: isName(pieces[0], language),
    ...(distractors.length ? { distractors } : {}),
    ...(orders.length ? { orders } : {}),
  };
  const focus = resolveFocus(item, extra.focus);
  if (focus) item.focus = focus;
  items.push(item);
}
const ids = new Map();
for (const item of items) {
  if (!item.id || ids.has(item.id)) throw new Error(`Missing or duplicate sentence ID: ${item.id}`);
  ids.set(item.id, item);
}
for (const id of Object.keys(focusFile.focus || {}))
  if (!ids.has(id)) throw new Error(`The focus file names a missing sentence: ${id}`);
for (const [id, alternatives] of Object.entries(focusFile.alternative_orders || {})) {
  const item = ids.get(id);
  if (!item) throw new Error(`Unknown sentence for alternative word order: ${id}`);
  for (const alternative of alternatives) {
    const order = reviewedOrder(item, alternative);
    if (order.every((index, position) => index === position) ||
        item.orders?.some(existing => existing.every((index, position) => index === order[position]))) continue;
    (item.orders ||= []).push(order);
  }
}

for (const item of items) {
  if (!/^(it|tr)$/u.test(item.language)) throw new Error(`Unsupported language in ${item.id}`);
  if (item.pieces.length < 2 || item.pieces.length > 11)
    throw new Error(`Bad piece count in ${item.id}`);
  if (item.form) {
    if (fold(barePiece(item.pieces[item.form.piece_index]), item.language) !==
        fold(item.form.surface, item.language))
      throw new Error(`Form slot does not resolve in ${item.id}`);
    if (!item.form.lemma || !item.form.form_key || (!item.form.verb_id && !item.form.form_key.startsWith("case.")))
      throw new Error(`Incomplete form metadata in ${item.id}`);
  }
  for (const order of item.orders || [])
    if (order.length !== item.pieces.length || new Set(order).size !== order.length ||
        order.some(index => !Number.isInteger(index) || index < 0 || index >= item.pieces.length))
      throw new Error(`Bad alternative order in ${item.id}`);
  if (item.focus && item.focus.kind !== "order" &&
      fold(barePiece(item.pieces[item.focus.piece_index] || ""), item.language) !== fold(item.focus.surface, item.language))
    throw new Error(`Focus does not resolve in ${item.id}`);
}
const thin = [], unfocused = [];
for (const entry of (index.topics || []).filter(topic => topic.status === "ready")) {
  const mine = items.filter(item => item.topic_id === entry.id);
  if (mine.length < MIN_PER_TOPIC) thin.push(`${entry.id} (${mine.length})`);
  const loose = mine.filter(item => !item.focus).map(item => item.id);
  if (loose.length) unfocused.push(...loose);
}
if (thin.length) throw new Error(`Topics with fewer than ${MIN_PER_TOPIC} sentences: ${thin.join(", ")}`);
if (unfocused.length) throw new Error(`Sentences with no focus: ${unfocused.join(", ")}`);

items.sort((a, b) => a.language.localeCompare(b.language) ||
  a.topic_id.localeCompare(b.topic_id) || a.id.localeCompare(b.id));
const output = {
  schema_version: "lessico-sentence-practice-v1",
  content_version: index.content_version,
  generated_from: "Reviewed grammar examples",
  items,
};
await writeFile(path.join(root, "grammar", "sentence-practice.json"),
  `${JSON.stringify(output, null, 2)}\n`, "utf8");

const totals = Object.fromEntries(["it", "tr"].map(language => [language, {
  order: items.filter(item => item.language === language).length,
  form: items.filter(item => item.language === language && item.form).length,
  focus: items.filter(item => item.language === language && item.focus && item.focus.kind !== "order").length,
  extra_tiles: items.filter(item => item.language === language && item.distractors).length,
  other_orders: items.filter(item => item.language === language && item.orders).length,
}]));
if (!totals.it.order || !totals.tr.order || !totals.it.form)
  throw new Error(`Sentence practice coverage is incomplete: ${JSON.stringify(totals)}`);
console.log(JSON.stringify({ status: "prepared", total: items.length, ...totals }, null, 2));
