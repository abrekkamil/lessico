import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const readJson = async file => JSON.parse(await readFile(file, "utf8"));
const clone = value => JSON.parse(JSON.stringify(value));
const published = await readJson(path.join(root, "grammar", "index.json"));
const publishedTopics = new Map(published.topics.map(topic => [topic.id, topic]));

function speakableColumn(header) {
  const value = String(header || "");
  if (/english|meaning|gender|\bperson\b|\bgroup\b|purpose|\bjob\b|\bwhy\b|\bwhen\b|asks|signal|initial|beginning|^number$|^(?:final|last).*vowel|vowel choice|remove|stem$/i.test(value))
    return false;
  return /italian|turkish|example|form|phrase|sentence|article|preposition|infinitive|singular|plural|affirmative|negative|question|pronoun|noun|demonstrative|adjective|uppercase|lowercase|letters?|checked|practice|parlare|sentire|potere|volere|dovere|essere|avere|^ben|^sen|^o$/i.test(value);
}

function progressiveHints(exercise, title) {
  const hints = Array.isArray(exercise.hint_steps) ? exercise.hint_steps.filter(Boolean) : [];
  if (hints.length >= 2) return hints;
  const answer = String((exercise.accepted_answers || [])[0] || "").trim();
  const rubric = exercise.rubric?.criteria_en || exercise.rubric?.criteria || [];
  const first = rubric[0] ||
    `Look at the subject, number and spelling, then apply the ${String(title || "lesson").toLowerCase()} rule.`;
  let second = `Return to the examples and copy the same pattern with the words in this question.`;
  if (answer) {
    const words = answer.split(/\s+/u);
    const firstCharacter = Array.from(words[0])[0];
    second = words.length === 1
      ? `The answer starts with “${firstCharacter}” and has ${Array.from(answer).length} letters.`
      : `The answer has ${words.length} words and starts with “${firstCharacter}”.`;
  } else if (rubric[1]) second = rubric[1];
  return [...hints, first, second].slice(0, 2);
}

function answerPlaceholder(exercise) {
  if (exercise.answer_placeholder_en) return exercise.answer_placeholder_en;
  return ({
    fill_gap: "Type the missing word or phrase",
    conjugate: "Type the verb form",
    transform: "Type the complete answer",
    error_correction: "Type the corrected form",
    reorder: "Type the complete sentence",
    translate_to_target: "Type your translation",
  })[exercise.type] || "Type your answer";
}

function modelAnswerTarget(exercise) {
  const explicit = exercise.model_answer_target || exercise.rubric?.example_response ||
    exercise.rubric?.model_answer;
  if (explicit) return explicit;
  const explanation = String(exercise.explanation_en || "");
  const match = /^(?:a natural answer is|for example,|reference(?: forms| answers)?|possible models include|possible self-check(?: models)?|models only)\s*:?\s*(.+)$/iu.exec(explanation);
  if (!match) return "";
  return match[1].replace(/\s+(?:Other|Any|A correct|This)\b.*$/u, "").trim();
}

function prepare(source) {
  const data = clone(source);
  delete data.audit;
  if (data.content_version === "1.0.0") data.content_version = "1.0.1";
  data.topic.estimated_minutes = Math.max(15, Number(data.topic.estimated_minutes) || 0);
  for (const table of data.lesson?.form_tables || []) {
    if (!Array.isArray(table.speak_columns))
      table.speak_columns = (table.columns || []).flatMap((header, index) =>
        speakableColumn(header) ? [index] : []);
  }
  for (const exercise of data.exercises || []) {
    if (exercise.rubric?.criteria && !exercise.rubric.criteria_en) {
      exercise.rubric.criteria_en = exercise.rubric.criteria;
      delete exercise.rubric.criteria;
    }
    const model = modelAnswerTarget(exercise);
    if (model) exercise.model_answer_target = model;
    if (exercise.type === "multiple_choice") {
      exercise.options = (exercise.options || []).map((option, index) => ({
        ...option,
        id: `${exercise.id}.option.${String(index + 1).padStart(2, "0")}`,
      }));
      const correct = exercise.options.find(option => option.correct);
      if (correct && !(exercise.accepted_answers || []).length)
        exercise.accepted_answers = [correct.text];
    }
    exercise.hint_steps = progressiveHints(exercise, data.topic.title_en);
    if (exercise.scored && exercise.type !== "multiple_choice")
      exercise.answer_placeholder_en = answerPlaceholder(exercise);
  }
  return data;
}

// Compares lessons regardless of key order.
const canonical = value => JSON.stringify(value, (key, item) =>
  item && typeof item === "object" && !Array.isArray(item)
    ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
    : item);
function compareVersions(a, b) {
  const parts = version => String(version || "0").split(".").map(part => Number.parseInt(part, 10) || 0);
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < Math.max(x.length, y.length); i++)
    if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
}

const replace = process.argv.includes("--replace");
const lessonsById = new Map();
for (const entry of publishedTopics.values()) {
  const lesson = await readJson(path.join(root, "grammar", entry.file));
  lessonsById.set(entry.id, lesson);
}
const selected = new Map();
const stale = [];
for (const file of process.argv.slice(2).filter(arg => arg !== "--replace")) {
  const source = await readJson(path.resolve(file));
  const id = source.topic?.id;
  if (!id || !/^(it|tr)\.[\w.]+$/u.test(id) || !id.startsWith(source.language + ".") ||
      source.schema_version !== "lessico-grammar-v1" || source.status !== "ready" || selected.has(id))
    throw new Error(`Invalid, unready or duplicate lesson: ${file}`);
  // Keep the reviewed steps attached to an existing lesson unless the
  // replacement supplies its own. The production validator checks the IDs.
  const prepared = prepare(source);
  const existing = lessonsById.get(id);
  if (!prepared.learning_steps && existing?.learning_steps)
    prepared.learning_steps = existing.learning_steps;
  // A draft that changes a published lesson must carry a newer version, so
  // an old draft can never silently undo fixes made after it was written.
  if (existing && canonical(prepared) !== canonical(existing) &&
      compareVersions(prepared.content_version, existing.content_version) <= 0)
    stale.push(`  ${id}: draft ${prepared.content_version}, published ${existing.content_version} (${file})`);
  selected.set(id, prepared);
  lessonsById.set(id, prepared);
}
if (stale.length && !replace)
  throw new Error([
    "These drafts differ from the published lessons but are not newer:",
    ...stale,
    "Make the fix in the draft and raise its content_version above the published one,",
    "or add --replace to overwrite the published lesson with the draft on purpose.",
  ].join("\n"));
const lessons = [...lessonsById.values()];
lessons.sort((a, b) => a.language.localeCompare(b.language) || a.topic.sequence - b.topic.sequence);

const index = {
  ...published,
  content_version: selected.size ? new Date().toISOString().slice(0, 10) : published.content_version,
  topics: [],
};
for (const lesson of lessons) {
  const file = `${lesson.topic.id}.json`;
  const published = publishedTopics.get(lesson.topic.id);
  if (selected.has(lesson.topic.id))
    await writeFile(path.join(root, "grammar", lesson.language, file),
      `${JSON.stringify(lesson, null, 2)}\n`, "utf8");
  index.topics.push({
    id: lesson.topic.id,
    language: lesson.language,
    cefr: lesson.topic.cefr,
    sequence: lesson.topic.sequence,
    module_id: lesson.topic.module_id,
    title_target: lesson.topic.title_target,
    title_en: lesson.topic.title_en,
    estimated_minutes: lesson.topic.estimated_minutes,
    prerequisite_ids: lesson.topic.prerequisite_ids || [],
    status: lesson.status,
    exercise_count: (lesson.exercises || []).length,
    scored_exercise_count: (lesson.exercises || []).filter(exercise => exercise.scored).length,
    file: `${lesson.language}/${file}`,
    ...(published?.reading ? { reading: published.reading } : {}),
  });
}
await writeFile(path.join(root, "grammar", "index.json"), `${JSON.stringify(index, null, 2)}\n`, "utf8");

// Sentence practice is derived from the reviewed examples, so regenerating
// grammar can never leave its ordering and verb-form games out of date.
await import("./prepare-sentence-practice.mjs");

const totals = Object.fromEntries(["it", "tr"].map(language => [language,
  index.topics.filter(topic => topic.language === language).length]));
console.log(JSON.stringify({ status: "prepared", total: lessons.length, ...totals }, null, 2));
