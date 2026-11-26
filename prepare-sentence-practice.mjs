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
    const end = match.index + match[0].length;
    const next = index + 1 < matches.length ? matches[index + 1].index : source.length;
    const internal = /^\s*([,;:])/u.exec(source.slice(end, next));
    return match[0] + (internal ? internal[1] : "");
  });
}
const barePiece = value => String(value || "").replace(/[,;:]+$/u, "");

const index = await readJson(path.join(root, "grammar", "index.json"));
const items = [];
const seen = new Set();

for (const entry of (index.topics || []).filter(topic => topic.status === "ready")) {
  const lesson = await readJson(path.join(root, "grammar", entry.file));
  const verbForms = new Map();
  for (const verb of lesson.verb_application?.verbs || []) {
    for (const declared of verb.forms || []) {
      if (!verb.id || !verb.lemma || !declared.form_key || !declared.surface) continue;
      verbForms.set(`${verb.id}\u0000${declared.form_key}`, {
        lemma: verb.lemma,
        surface: declared.surface,
        accepted_alternatives: (declared.accepted_alternatives || []).filter(Boolean),
      });
    }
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

    const key = `${entry.language}\u0000${fold(target, entry.language)}\u0000${fold(meaning, "en")}`;
    if (seen.has(key)) continue;
    seen.add(key);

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

    items.push({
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
      ...(form ? { form } : {}),
    });
  }
}

const ids = new Set();
for (const item of items) {
  if (!item.id || ids.has(item.id)) throw new Error(`Missing or duplicate sentence ID: ${item.id}`);
  ids.add(item.id);
  if (!/^(it|tr)$/u.test(item.language)) throw new Error(`Unsupported language in ${item.id}`);
  if (item.pieces.length < 2 || item.pieces.length > 11)
    throw new Error(`Bad piece count in ${item.id}`);
  if (item.form) {
    if (fold(barePiece(item.pieces[item.form.piece_index]), item.language) !==
        fold(item.form.surface, item.language))
      throw new Error(`Form slot does not resolve in ${item.id}`);
    if (!item.form.lemma || !item.form.form_key || !item.form.verb_id)
      throw new Error(`Incomplete form metadata in ${item.id}`);
  }
}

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
}]));
if (!totals.it.order || !totals.tr.order || !totals.it.form)
  throw new Error(`Sentence practice coverage is incomplete: ${JSON.stringify(totals)}`);
console.log(JSON.stringify({ status: "prepared", total: items.length, ...totals }, null, 2));
