/* Builds it.html, the app with its menus, hints and messages in Italian,
   from index.html and app-it.json:

     node --expose-internals prepare-italian.mjs          writes the page
     node --expose-internals prepare-italian.mjs --check  says whether it is up to date
     node --expose-internals prepare-italian.mjs --missing  lists the texts without an Italian one

   index.html stays the only source. app-it.json holds each English text as it
   stands in the code, with {0}, {1}… where a value goes, and its Italian. In
   the Italian, {0} puts the same value back, and {0|parola|parole} picks the
   first form when the value is 1. A text made of pieces joined with + is one
   entry. What is not in the file stays as it is: words and sentences of the
   languages that are learnt, names, and rules. The parser is the one inside
   Node, which is what the flag is for. */
import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const acorn = createRequire(import.meta.url)("internal/deps/acorn/acorn/dist/acorn");
const html = await readFile(path.join(root, "index.html"), "utf8");
const words = JSON.parse(await readFile(path.join(root, "app-it.json"), "utf8"));
const from = html.lastIndexOf("\n<script>\n") + "\n<script>\n".length, to = html.lastIndexOf("</script>");
const src = html.slice(from, to);
const tree = acorn.parse(src, { ecmaVersion: "latest", sourceType: "script", allowAwaitOutsideFunction: true });

const isText = n => n.type === "Literal" && typeof n.value === "string";
const textual = n => isText(n) || n.type === "TemplateLiteral" ||
  (n.type === "BinaryExpression" && n.operator === "+" && (textual(n.left) || textual(n.right)));
/* A text with its values: { text: "… {0} …", values: [nodes] }. */
function unit(n, out = { text: "", values: [] }) {
  if (isText(n)) out.text += n.value;
  else if (n.type === "TemplateLiteral") n.quasis.forEach((quasi, i) => {
    out.text += quasi.value.cooked;
    if (i < n.expressions.length) { out.text += `{${out.values.length}}`; out.values.push(n.expressions[i]); }
  });
  else if (textual(n)) { unit(n.left, out); unit(n.right, out); }
  else { out.text += `{${out.values.length}}`; out.values.push(n); }
  return out;
}
/* Places where a text is a name for the code and never shown. */
const CODE_CALLS = new Set(("icon icobox getElementById querySelector querySelectorAll closest matches idbGet idbSet idbDel createElement " +
  "addEventListener removeEventListener getAttribute removeAttribute hasAttribute RegExp fetch contains toggle has startsWith endsWith includes " +
  "split indexOf test getPropertyValue setProperty localeCompare padStart normalize getItem setItem studying logStudy coachFirst").split(" "));
function isCode(parent, node) {
  if (!parent) return false;
  if (parent.type === "SwitchCase" || parent.type === "MemberExpression") return true;
  if (parent.type === "BinaryExpression") return true;             // a comparison: joined texts are one unit
  if (parent.type === "Property" && parent.key === node) return true;
  if (parent.type !== "CallExpression" && parent.type !== "NewExpression") return false;
  const name = parent.callee.name || parent.callee.property?.name || "", at = parent.arguments.indexOf(node);
  if (at < 0) return false;
  if (CODE_CALLS.has(name)) return true;
  if (name === "el") return at < 2;
  if (name === "button") return at === 1;
  if (name === "setAttribute") return at === 0 || !/^(aria-label|title|placeholder)$/.test(parent.arguments[0].value);
  return false;
}
const isNoun = (parent, node) => parent?.type === "CallExpression" && /^(howMany|count)$/.test(parent.callee.name || "") && parent.arguments.indexOf(node) > 0;
const NOT_TEXT = /^(var\(--[\w-]+\)|#[0-9a-f]{3,8}|https?:\S*|[a-z]+\/[\w.-]+(\?\S*)?|\.\/\S*)$/;
const edits = [], seen = new Map(), used = new Set();
const children = n => Object.values(n).flatMap(v => Array.isArray(v) ? v : [v]).filter(v => v && typeof v.type === "string");
function walk(node, parent, where) {
  const inside = node.type === "FunctionDeclaration" ? node.id.name : node.type === "VariableDeclarator" && !where ? node.id.name || "?" : where;
  if (!textual(node)) { for (const child of children(node)) walk(child, node, inside); return; }
  const { text, values } = unit(node), code = isCode(parent, node);
  if (!code) {
    // the same text can differ: in one function ("summary: Check"), or as the noun after a number ("n: line")
    const key = [isNoun(parent, node) && `n: ${text}`, `${inside}: ${text}`, text].find(key => key && Object.hasOwn(words, key));
    if (key) {
      used.add(key);
      if (words[key] !== null) return replace(node, words[key], values, inside);
    } else if (/[A-Za-z]{2}/.test(text) && !NOT_TEXT.test(text) && !seen.has(text)) seen.set(text, { where: inside, line: src.slice(0, node.start).split("\n").length });
  }
  for (const value of values) walk(value, { type: "value" }, inside);
}
const literal = text => text.replace(/[`\\]/g, "\\$&").replace(/\$\{/g, "\\${");
/* The Italian as code: values are translated on their own and put back. */
function replace(node, italian, values, inside) {
  const made = new Proxy([], { get: (_, n) => {
    const value = values[n], before = edits.length;
    walk(value, { type: "value" }, inside);
    return applied(src.slice(value.start, value.end), edits.splice(before), value.start);
  } });
  let code = "";
  for (const part of italian.split(/(\{\d+(?:\|[^{}|]*\|[^{}|]*)?\})/)) {
    const hole = /^\{(\d+)(?:\|([^|]*)\|([^|]*))?\}$/.exec(part);
    if (!hole) { code += literal(part); continue; }
    if (+hole[1] >= values.length) throw new Error(`No value {${hole[1]}} in: ${italian}`);
    code += hole[2] === undefined ? `\${${made[+hole[1]]}}` : `\${(${made[+hole[1]]}) == 1 ? ${JSON.stringify(hole[2])} : ${JSON.stringify(hole[3])}}`;
  }
  edits.push({ start: node.start, end: node.end, code: "`" + code + "`" });
}
function applied(text, list, offset) {
  for (const edit of list.sort((a, b) => b.start - a.start))
    text = text.slice(0, edit.start - offset) + edit.code + text.slice(edit.end - offset);
  return text;
}
for (const node of tree.body) walk(node, null, "");
const made = applied(src, edits, 0);
acorn.parse(made, { ecmaVersion: "latest", sourceType: "script", allowAwaitOutsideFunction: true });
/* Lessico runs on iOS 15 and newer: no newer JavaScript than 2021, and no
   pattern that looks back, which stops the whole page before iOS 16.4. */
acorn.parse(src, { ecmaVersion: 2021, sourceType: "script" });
const back = /\(\?<[=!]/.exec(html);
if (back) throw new Error(`A pattern that looks back, on line ${html.slice(0, back.index).split("\n").length} of index.html: iPhones before iOS 16.4 cannot open the page with it. See splitAfter and atAfter.`);

let page = html.slice(0, from) + made + html.slice(to);
const swap = (a, b) => { if (page.split(a).length !== 2) throw new Error(`Not found once: ${a}`); page = page.replace(a, () => b); };
swap('<html lang="en">', '<html lang="it">\n<!-- made by prepare-italian.mjs from index.html: change that page, not this one -->');
swap('if (localStorage.getItem("lessico-app") === "it" && !/\\/it\\.html$/.test(location.pathname)) location.replace("it.html");',
  'const app = localStorage.getItem("lessico-app"); if (app === "en") location.replace("./"); else if (!app) localStorage.setItem("lessico-app", "it");');
swap('href="manifest.webmanifest"', 'href="manifest-it.webmanifest"');
swap('This browser is too old for Lessico. Update it (on an iPhone: Settings, General, Software Update) or open Lessico on another device.',
  'Questo browser è troppo vecchio per Lessico. Aggiornalo (su iPhone: Impostazioni, Generali, Aggiornamento software) o apri Lessico su un altro dispositivo.');
swap('const APP_LANG = "en";', 'const APP_LANG = "it";');
swap('aria-label="End the session"', 'aria-label="Chiudi la sessione"');
swap('class="hidden" aria-label="What do I do here?"', 'class="hidden" aria-label="Che cosa faccio qui?"');

const unused = Object.keys(words).filter(key => !used.has(key) && !key.startsWith("//"));
const mode = process.argv[2] || "";
if (mode === "--missing") {
  for (const [text, { where, line }] of seen) console.log(JSON.stringify({ text, where, line }));
} else if (mode === "--check") {
  const old = await readFile(path.join(root, "it.html"), "utf8").catch(() => "");
  console.log(old === page ? "it.html is up to date." : "it.html is NOT up to date: run prepare-italian.mjs.");
  if (unused.length) console.log(`${unused.length} entries of app-it.json are no longer in the code:\n` + unused.join("\n"));
  process.exitCode = old === page && !unused.length ? 0 : 1;
} else {
  await writeFile(path.join(root, "it.html"), page);
  console.log(`it.html written: ${used.size} texts in Italian, ${unused.length} entries not used.`);
  if (unused.length) console.log(unused.slice(0, 40).join("\n"));
}
