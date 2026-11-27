import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const readJson = async file => JSON.parse(await readFile(file, "utf8"));
const index = await readJson(path.join(root, "grammar", "index.json"));
const stepFile = await readJson(path.join(root, "grammar", "learning-steps.json"));
const buildFile = await readJson(path.join(root, "grammar", "example-builds.json"));
const errors = [];
const warnings = [];
const fail = (topic, message) => errors.push(`${topic}: ${message}`);
const warn = (topic, message) => warnings.push(`${topic}: ${message}`);
const topicIds = new Set();
if (stepFile.schema_version !== "lessico-grammar-steps-v1" || !stepFile.topics)
  fail("learning-steps.json", "invalid learning step format");
if (buildFile.schema_version !== "lessico-grammar-builds-v1" || !buildFile.examples)
  fail("example-builds.json", "invalid example build format");
const checkedBuilds = new Set();

// "Kelime" or "Doğru cevap" names the field instead of saying what to do;
// the learner then has to open the English to find the task.
const LABELS = new Set(["cevap", "doğru cevap", "doğru kelime", "doğru soru", "kelime", "soru", "cümle",
  "yeni cümle", "risposta", "risposta corretta", "parola", "domanda", "frase", "nuova frase"]);
function isLabel(text) {
  const value = String(text || "").trim().replace(/[.!:]+$/u, "").toLowerCase();
  return !!value && (!/\s/u.test(value) || LABELS.has(value));
}

function idsIn(value, ids = []) {
  if (Array.isArray(value)) value.forEach(item => idsIn(item, ids));
  else if (value && typeof value === "object") {
    if (typeof value.id === "string") ids.push(value.id);
    Object.values(value).forEach(item => idsIn(item, ids));
  }
  return ids;
}

for (const entry of index.topics || []) {
  const label = entry.id || "(missing topic ID)";
  if (!entry.id || topicIds.has(entry.id)) fail(label, "duplicate or missing index topic ID");
  topicIds.add(entry.id);
  let lesson;
  try { lesson = await readJson(path.join(root, "grammar", entry.file)); }
  catch (error) { fail(label, `cannot read ${entry.file}: ${error.message}`); continue; }

  if (!entry.reading || !Object.keys(entry.reading).length)
    warn(label, "has no reading rule in index.json, so no reading text links to it");
  if (lesson.schema_version !== "lessico-grammar-v1") fail(label, "wrong lesson schema");
  if (lesson.status !== "ready") fail(label, "lesson is not ready");
  if (lesson.topic?.id !== entry.id) fail(label, "index/lesson ID mismatch");
  if (lesson.language !== entry.language) fail(label, "index/lesson language mismatch");
  if (lesson.topic?.sequence !== entry.sequence) fail(label, "index/lesson sequence mismatch");
  if ((lesson.exercises || []).length !== entry.exercise_count) fail(label, "exercise count mismatch");
  if ((lesson.exercises || []).filter(item => item.scored).length !== entry.scored_exercise_count)
    fail(label, "scored exercise count mismatch");
  for (const audit of ["vocabulary_audit", "level_audit", "quality_audit"])
    if (lesson[audit]?.status !== "pass") fail(label, `${audit} is not pass`);

  const allIds = idsIn(lesson);
  if (new Set(allIds).size !== allIds.length) fail(label, "duplicate nested IDs");
  const skills = new Set((lesson.skills || []).map(item => item.id));
  const examples = new Set((lesson.examples || []).map(item => item.id));
  for (const rule of lesson.lesson?.rule_blocks || [])
    for (const id of rule.example_ids || []) if (!examples.has(id)) fail(label, `${rule.id} references missing example ${id}`);

  for (const table of lesson.lesson?.form_tables || []) {
    if (!(table.rows || []).every(row => Array.isArray(row) && row.length === (table.columns || []).length))
      fail(label, `${table.id} has a table row width mismatch`);
    for (const column of table.speak_columns || [])
      if (!Number.isInteger(column) || column < 0 || column >= table.columns.length)
        fail(label, `${table.id} has invalid speak column ${column}`);
  }

  for (const context of lesson.contexts || []) {
    if (!(context.lines || []).length) fail(label, `${context.id} has no lines`);
    for (const line of context.lines || [])
      if (!String(line.target || "").trim() || !String(line.translation_en || "").trim())
        fail(label, `${context.id} has an incomplete bilingual line`);
  }
  for (const example of lesson.examples || [])
    if (!String(example.target || "").trim() || !String(example.translation_en || "").trim())
      fail(label, `${example.id} has incomplete bilingual content`);

  for (const exercise of lesson.exercises || []) {
    const id = exercise.id || `${label}.exercise-without-id`;
    if (!(exercise.skill_ids || []).length || !(exercise.skill_ids || []).every(skill => skills.has(skill)))
      fail(label, `${id} has missing or unresolved skill IDs`);
    if (!Array.isArray(exercise.hint_steps) || exercise.hint_steps.filter(Boolean).length < 2)
      fail(label, `${id} needs two progressive hints`);
    if (!exercise.instruction_target && !exercise.instruction_en) fail(label, `${id} has no instruction`);
    if (isLabel(exercise.instruction_target))
      fail(label, `${id} instruction_target "${exercise.instruction_target}" is a label, not an instruction`);
    if (exercise.type === "multiple_choice") {
      const correct = (exercise.options || []).filter(option => option.correct);
      if (correct.length !== 1 || !exercise.scored) fail(label, `${id} has an invalid choice answer key`);
    } else if (exercise.scoring_mode === "self_check") {
      if (exercise.scored) fail(label, `${id} self-check must not be automatically scored`);
      if (!(exercise.rubric?.criteria_en || []).length) fail(label, `${id} has no self-check criteria`);
    } else if (exercise.scored && !(exercise.accepted_answers || []).length) {
      fail(label, `${id} has no accepted answer`);
    }
    if (lesson.language === "tr" && exercise.normalization && exercise.normalization.locale !== "tr-TR")
      fail(label, `${id} must use the tr-TR answer locale`);
    if (exercise.scored && exercise.type !== "multiple_choice" && !exercise.answer_placeholder_en)
      warn(label, `${id} uses the generic answer placeholder`);
  }

  const steps = lesson.learning_steps || stepFile.topics?.[entry.id] || [];
  if (steps.length < 2) fail(label, "needs at least two guided steps");
  const exercises = new Map((lesson.exercises || []).map(exercise => [exercise.id, exercise]));
  const examplesById = new Map((lesson.examples || []).map(example => [example.id, example]));
  const guided = new Set();
  for (const step of steps) {
    if (!step.title_en?.trim() || !step.explanation_en?.trim())
      fail(label, "a guided step needs a title and explanation");
    if (!step.example_ids?.length || new Set(step.example_ids).size !== step.example_ids.length ||
        !step.example_ids.every(id => examples.has(id)))
      fail(label, `"${step.title_en}" needs one or more distinct example IDs`);
    for (const id of step.example_ids || []) {
      if (checkedBuilds.has(id)) continue;
      checkedBuilds.add(id);
      const frames = examplesById.get(id)?.build_steps || buildFile.examples?.[id];
      const nonempty = value => typeof value === "string" && !!value.trim();
      if (!Array.isArray(frames) || frames.length < 2 || !frames.every(frame =>
        nonempty(frame?.label_en) && Array.isArray(frame.parts) && frame.parts.length &&
        frame.parts.every(nonempty)))
        fail(label, `${id} needs at least two captioned example build frames`);
    }
    if (!step.exercise_ids?.length) fail(label, `"${step.title_en}" needs practice questions`);
    for (const id of step.exercise_ids || []) {
      if (!exercises.get(id)?.scored || guided.has(id))
        fail(label, `"${step.title_en}" has invalid or repeated scored practice question ${id}`);
      guided.add(id);
    }
  }
  const final = (lesson.exercises || []).filter(exercise => !guided.has(exercise.id));
  if (final.filter(exercise => exercise.scored).length < 5)
    fail(label, "needs at least five scored questions reserved for the final");
  if (final.filter(exercise => exercise.scoring_mode === "self_check").length <
      (lesson.mastery?.minimum_unaided_production_items || 0))
    fail(label, "does not reserve enough writing questions for the existing mastery target");
}
for (const id of Object.keys(stepFile.topics || {}))
  if (!topicIds.has(id)) fail(id, "guided steps have no indexed topic");

for (const language of ["it", "tr"]) {
  const sequences = (index.topics || []).filter(topic => topic.language === language)
    .map(topic => topic.sequence).sort((a, b) => a - b);
  for (let i = 1; i < sequences.length; i++)
    if (sequences[i] === sequences[i - 1]) fail(language, `duplicate sequence ${sequences[i]}`);
  if (language === "it" && sequences.some((value, i) => i && value > sequences[i - 1] + 1))
    warn(language, `course currently has a sequence gap: ${sequences.join(", ")}`);
}

const report = {
  status: errors.length ? "fail" : "pass",
  topics: (index.topics || []).length,
  languages: Object.fromEntries(["it", "tr"].map(language => [language,
    (index.topics || []).filter(topic => topic.language === language).length])),
  errors,
  warnings,
};
console.log(JSON.stringify(report, null, 2));
if (errors.length) process.exitCode = 1;
