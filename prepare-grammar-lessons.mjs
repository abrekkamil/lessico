import { readFile, readdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const readJson = async file => JSON.parse(await readFile(file, "utf8"));
const clone = value => JSON.parse(JSON.stringify(value));
let publishedTopics = new Map();
try {
  let published;
  try { published = await readJson(path.join(root, "grammar", "index.json")); }
  catch (_) {
    published = JSON.parse(execFileSync("git", ["show", "origin/main:grammar/index.json"],
      { cwd: root, encoding: "utf8" }));
  }
  publishedTopics = new Map((published.topics || []).map(topic => [topic.id, topic]));
} catch (_) {}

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

const lessons = [];
const firstItalian = await readJson(path.join(root, "grammar", "it", "it.a1.nouns.gender.json"));
lessons.push(prepare(firstItalian));

for (const language of ["it", "tr"]) {
  const drafts = path.join(root, "grammar", language, "Drafts");
  for (const file of (await readdir(drafts)).filter(name => name.endsWith(".json")).sort()) {
    const source = await readJson(path.join(drafts, file));
    if (source.language !== language || source.status !== "ready") continue;
    if (source.topic?.id === firstItalian.topic.id) continue;
    lessons.push(prepare(source));
  }
}

const seen = new Set();
for (const lesson of lessons) {
  if (!lesson.topic?.id || seen.has(lesson.topic.id))
    throw new Error(`Missing or duplicate topic ID: ${lesson.topic?.id || "(missing)"}`);
  seen.add(lesson.topic.id);
}
lessons.sort((a, b) => a.language.localeCompare(b.language) || a.topic.sequence - b.topic.sequence);

const index = {
  schema_version: "lessico-grammar-index-v1",
  content_version: "2026-11-23",
  topics: [],
};
for (const lesson of lessons) {
  const file = `${lesson.topic.id}.json`;
  const published = publishedTopics.get(lesson.topic.id);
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
