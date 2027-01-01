/* Builds grammar/conjugation.json, the verbs and forms of Conjugation
   practice, for Italian and Turkish:

     node prepare-conjugation.mjs          writes the file
     node prepare-conjugation.mjs --check  says whether it is up to date

   Every form is made by rule here, with the irregular ones listed, and then
   compared with every form the grammar lessons teach (their
   verb_application): a verb and form found in both must agree. */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const readJson = async file => JSON.parse(await readFile(path.join(root, "grammar", file), "utf8"));
const PERSONS = ["1sg", "2sg", "3sg", "1pl", "2pl", "3pl"];

/* ------------------------------------------------------------- Italian */
const IT_PRESENT = {
  essere: "sono sei è siamo siete sono", avere: "ho hai ha abbiamo avete hanno",
  andare: "vado vai va andiamo andate vanno", fare: "faccio fai fa facciamo fate fanno",
  dare: "do dai dà diamo date danno", stare: "sto stai sta stiamo state stanno",
  dire: "dico dici dice diciamo dite dicono", bere: "bevo bevi beve beviamo bevete bevono",
  venire: "vengo vieni viene veniamo venite vengono", uscire: "esco esci esce usciamo uscite escono",
  potere: "posso puoi può possiamo potete possono", volere: "voglio vuoi vuole vogliamo volete vogliono",
  dovere: "devo devi deve dobbiamo dovete devono", sapere: "so sai sa sappiamo sapete sanno",
  sedere: "siedo siedi siede sediamo sedete siedono", rimanere: "rimango rimani rimane rimaniamo rimanete rimangono",
};
const IT_ISC = ["capire", "finire", "preferire", "pulire"];
const IT_PARTICIPLE = {
  essere: "stato", fare: "fatto", dire: "detto", bere: "bevuto", venire: "venuto", aprire: "aperto",
  prendere: "preso", leggere: "letto", scrivere: "scritto", vedere: "visto", perdere: "perso", vivere: "vissuto",
  conoscere: "conosciuto", mettere: "messo", chiudere: "chiuso", chiedere: "chiesto", rispondere: "risposto",
  rimanere: "rimasto",
};
const IT_FUTURE_STEM = {
  essere: "sar", avere: "avr", andare: "andr", fare: "far", dare: "dar", stare: "star", dire: "dir", bere: "berr",
  venire: "verr", potere: "potr", volere: "vorr", dovere: "dovr", sapere: "sapr", vedere: "vedr", vivere: "vivr",
  rimanere: "rimarr", sedere: "sieder",
};
const IT_LONG_STEM = { fare: "face", dire: "dice", bere: "beve" };       // facevo, dicendo
// tu, Lei, voi; "|" between two right forms
const IT_IMPERATIVE = {
  andare: "vai|va' vada andate", fare: "fai|fa' faccia fate", dare: "dai|da' dia date", stare: "stai|sta' stia state",
  dire: "di' dica dite", venire: "vieni venga venite", uscire: "esci esca uscite", bere: "bevi beva bevete",
};
// che io, tu, lui (one form) · che noi · che voi · che loro
const IT_SUBJUNCTIVE = {
  essere: "sia siamo siate siano", avere: "abbia abbiamo abbiate abbiano", andare: "vada andiamo andiate vadano",
  fare: "faccia facciamo facciate facciano", dare: "dia diamo diate diano", stare: "stia stiamo stiate stiano",
  dire: "dica diciamo diciate dicano", bere: "beva beviamo beviate bevano", venire: "venga veniamo veniate vengano",
  uscire: "esca usciamo usciate escano", potere: "possa possiamo possiate possano", volere: "voglia vogliamo vogliate vogliano",
  dovere: "debba dobbiamo dobbiate debbano", sapere: "sappia sappiamo sappiate sappiano",
  rimanere: "rimanga rimaniamo rimaniate rimangano", sedere: "sieda sediamo sediate siedano",
};
const IT_DOUBLE_S = { essere: "fo", stare: "ste", dare: "de" };          // fossi, stessi, dessi
// io in the passato remoto; lui and loro share its stem: feci, fece, fecero, but facesti, facemmo, faceste
const IT_REMOTE = {
  fare: "feci", dire: "dissi", bere: "bevvi", avere: "ebbi", dare: "diedi", stare: "stetti", venire: "venni", volere: "volli",
  sapere: "seppi", vedere: "vidi", leggere: "lessi", scrivere: "scrissi", prendere: "presi", mettere: "misi", chiudere: "chiusi",
  rispondere: "risposi", perdere: "persi", rimanere: "rimasi",
};
const IT_REFLEXIVE = ["mi", "ti", "si", "ci", "vi", "si"];
const IT_ESSERE = new Set(["andare", "venire", "arrivare", "partire", "tornare", "uscire", "diventare", "essere",
  "stare", "rimanere"]);
const itReflexive = lemma => lemma.endsWith("rsi");
const itBase = lemma => itReflexive(lemma) ? lemma.replace(/rsi$/u, "re") : lemma;
function itPresent(lemma) {
  const v = itBase(lemma);
  if (IT_PRESENT[v]) return IT_PRESENT[v].split(" ");
  const kind = v.slice(-3), s = v.slice(0, -3);
  if (kind === "are") {
    const hard = /[cg]$/u.test(s) ? s + "h" : s, soft = s.endsWith("i") ? s.slice(0, -1) : hard;
    return [s + "o", soft + "i", s + "a", soft + "iamo", s + "ate", s + "ano"];
  }
  if (kind === "ere") return ["o", "i", "e", "iamo", "ete", "ono"].map(end => s + end);
  const x = IT_ISC.includes(v) ? s + "isc" : s;
  return [x + "o", x + "i", x + "e", s + "iamo", s + "ite", x + "ono"];
}
function itParticiple(lemma) {
  const v = itBase(lemma);
  return IT_PARTICIPLE[v] || v.slice(0, -3) + { are: "ato", ere: "uto", ire: "ito" }[v.slice(-3)];
}
function itFutureStem(lemma) {
  const v = itBase(lemma);
  if (IT_FUTURE_STEM[v]) return IT_FUTURE_STEM[v];
  if (!v.endsWith("are")) return v.slice(0, -1);
  let s = v.slice(0, -3);
  if (/[cg]$/u.test(s)) s += "h"; else if (/[cg]i$/u.test(s)) s = s.slice(0, -1);
  return s + "er";
}
const itGerund = lemma => {
  const v = itBase(lemma);
  return IT_LONG_STEM[v] ? IT_LONG_STEM[v] + "ndo" : v.slice(0, -3) + (v.endsWith("are") ? "ando" : "endo");
};
// avere or essere with the participle: ho parlato, avevo parlato, ero andato
function itCompound(lemma, tense) {
  const part = itParticiple(lemma), v = itBase(lemma);
  if (!itReflexive(lemma) && !IT_ESSERE.has(v)) return itForms("avere", tense).map(form => `${form} ${part}`);
  // with essere the ending goes with who: andato, or andata for a woman
  return itForms("essere", tense).map((form, i) => ["o", "a", "i", "e"].slice(i < 3 ? 0 : 2, i < 3 ? 2 : 4)
    .map(end => `${itReflexive(lemma) ? IT_REFLEXIVE[i] + " " : ""}${form} ${part.slice(0, -1)}${end}`).join("|"));
}
function itForms(lemma, tense) {
  const v = itBase(lemma), own = (form, i) => itReflexive(lemma) ? `${IT_REFLEXIVE[i]} ${form}` : form;
  if (tense === "present") return itPresent(lemma).map(own);
  if (tense === "imperfect") {
    if (v === "essere") return "ero eri era eravamo eravate erano".split(" ");
    const s = IT_LONG_STEM[v] || v.slice(0, -2);
    return ["vo", "vi", "va", "vamo", "vate", "vano"].map(end => s + end).map(own);
  }
  if (tense === "future") return ["ò", "ai", "à", "emo", "ete", "anno"].map(end => itFutureStem(lemma) + end).map(own);
  if (tense === "conditional")
    return ["ei", "esti", "ebbe", "emmo", "este", "ebbero"].map(end => itFutureStem(lemma) + end).map(own);
  if (tense === "progressive") return itPresent("stare").map(form => `${form} ${itGerund(lemma)}`).map(own);
  if (tense === "was") return itForms("stare", "imperfect").map(form => `${form} ${itGerund(lemma)}`).map(own);
  if (tense === "past") return itCompound(lemma, "present");
  if (tense === "had") return itCompound(lemma, "imperfect");
  if (tense === "wouldhave") return itCompound(lemma, "conditional");
  if (tense === "subp") return itCompound(lemma, "sub");
  if (tense === "subpq") return itCompound(lemma, "subi");
  if (tense === "remote") {
    if (v === "essere") return "fui fosti fu fummo foste furono".split(" ");
    const s = v.slice(0, -3), front = (form, i) => form.split("|").map(one => own(one, i)).join("|");
    if (IT_REMOTE[v]) {
      const io = IT_REMOTE[v], long = { dare: "de", stare: "ste" }[v] || IT_LONG_STEM[v] || v.slice(0, -2), short = io.slice(0, -1);
      return [io, long + "sti", short + "e", long + "mmo", long + "ste", short + "ero"].map(front);
    }
    if (v.endsWith("are")) return ["ai", "asti", "ò", "ammo", "aste", "arono"].map(end => s + end).map(front);
    if (v.endsWith("ire")) return ["ii", "isti", "ì", "immo", "iste", "irono"].map(end => s + end).map(front);
    // vendei and vendetti are both right; of dovere and sedersi people use the long one
    const two = (a, b) => (/^(?:dov|sed)$/u.test(s) ? [b, a] : [a, b]).map(end => s + end).join("|");
    return [two("ei", "etti"), s + "esti", two("é", "ette"), s + "emmo", s + "este", two("erono", "ettero")].map(front);
  }
  if (tense === "sub") {
    const p = itPresent(lemma), are = v.endsWith("are"), one = are ? p[1] : p[0].slice(0, -1) + "a";
    const [io, noi, voi, loro] = IT_SUBJUNCTIVE[v]?.split(" ") || [one, p[3], p[3].replace(/mo$/u, "te"), one + "no"];
    return [io, io, io, noi, voi, loro].map(own);
  }
  if (tense === "subi") {
    const s = IT_DOUBLE_S[v] || IT_LONG_STEM[v] || v.slice(0, -2);
    return ["ssi", "ssi", "sse", "ssimo", "ste", "ssero"].map(end => s + end).map(own);
  }
  if (tense === "imperative") {
    const p = itPresent(lemma);
    if (IT_IMPERATIVE[v]) { const [tu, lei, voi] = IT_IMPERATIVE[v].split(" "); return ["", tu, lei, p[3], voi, ""]; }
    return ["", v.endsWith("are") ? p[2] : p[1], v.endsWith("are") ? p[1] : p[0].slice(0, -1) + "a", p[3], p[4], ""];
  }
  throw new Error(tense);
}

/* ------------------------------------------------------------- Turkish */
const VOWELS = "aıoueiöü";
const lastVowel = text => [...text].filter(c => VOWELS.includes(c)).at(-1);
const wide = text => "aıou".includes(lastVowel(text)) ? "a" : "e";                                  // -A-
const narrow = text => ({ a: "ı", "ı": "ı", o: "u", u: "u", e: "i", i: "i", "ö": "ü", "ü": "ü" })[lastVowel(text)];   // -I-
const endsInVowel = text => VOWELS.includes(text.at(-1));
const TR_SOFT = { git: "gid", et: "ed", seyret: "seyred" };              // before a vowel: gidiyor, ediyor
// one-syllable stems whose aorist takes -Ir; the others take -Ar
const TR_NARROW_AORIST = new Set(["al", "bil", "bul", "dur", "gel", "gör", "kal", "ol", "öl", "san", "var", "ver", "vur"]);
const syllables = text => [...text].filter(c => VOWELS.includes(c)).length;
function trForms(lemma, tense, kind) {
  const head = lemma.includes(" ") ? lemma.slice(0, lemma.lastIndexOf(" ") + 1) : "";
  const stem = lemma.slice(head.length).replace(/m[ae]k$/u, ""), soft = TR_SOFT[stem] || stem;
  const persons = (base, ends) => ends.map(end => base + end);
  const no = stem + "m" + wide(stem);                                    // gitme-, okuma-
  const ySoft = stem === "ye" ? "yi" : stem === "de" ? "di" : soft;      // gid-, yi-
  const joined = ySoft + (endsInVowel(ySoft) ? "y" : "");                // gid-, yiy-, okuy-
  const ask = (forms, persons) => forms.map((form, i) => `${form} m${narrow(form)}${persons ? persons(form)[i] : ""}`);
  // gidiyor muydum: the question word takes the past and the person
  const askPast = (one, many) => ["m", "n", "", "k", "z"].map((end, i) => { const v = narrow(one); return `${one} m${v}yd${v}${i === 4 ? `n${v}z` : end}`; })
    .concat(`${many} m${narrow(many)}yd${narrow(many)}`);
  const copula = form => { const v = narrow(form); return [`y${v}m`, `s${v}n`, "", `y${v}z`, `s${v}n${v}z`, ""]; };
  let out;
  if (tense === "present") {
    const yes = stem === "ye" ? "yiyor" : stem === "de" ? "diyor"
      : endsInVowel(stem) ? stem.slice(0, -1) + narrow(stem.slice(0, -1)) + "yor" : soft + narrow(soft) + "yor";
    const base = kind === "negative" ? stem + "m" + narrow(stem) + "yor" : yes;
    out = kind === "question" ? ask([base, base, base, base, base, base + "lar"], copula)
      : persons(base, ["um", "sun", "", "uz", "sunuz", "lar"]);
  } else if (tense === "past") {
    const base = kind === "negative" ? no + "d" + narrow(no)
      : stem + ("çfhkpsşt".includes(stem.at(-1)) ? "t" : "d") + narrow(stem);
    const forms = persons(base, ["m", "n", "", "k", `n${narrow(base)}z`, `l${wide(base)}r`]);
    out = kind === "question" ? ask(forms) : forms;
  } else if (tense === "future") {
    const from = kind === "negative" ? no : stem === "ye" ? "yi" : stem === "de" ? "di" : soft;
    const A = wide(from), I = narrow(A), base = from + (endsInVowel(from) ? "y" : "") + A + "c" + A;
    out = kind === "question" ? ask([..."12345"].map(() => base + "k").concat(base + `kl${A}r`), copula)
      : [`${base}ğ${I}m`, `${base}ks${I}n`, `${base}k`, `${base}ğ${I}z`, `${base}ks${I}n${I}z`, `${base}kl${A}r`];
  } else if (tense === "aorist") {
    const base = endsInVowel(stem) ? stem + "r"
      : syllables(stem) === 1 && !TR_NARROW_AORIST.has(stem) ? soft + wide(stem) + "r" : soft + narrow(soft) + "r";
    const I = narrow(base), A = wide(base);
    if (kind === "negative") {
      const a = wide(stem), i = narrow(a);
      out = [`${stem}m${a}m`, `${stem}m${a}zs${i}n`, `${stem}m${a}z`, `${stem}m${a}y${i}z`, `${stem}m${a}zs${i}n${i}z`, `${stem}m${a}zl${a}r`];
    } else if (kind === "question") out = ask([base, base, base, base, base, `${base}l${A}r`], copula);
    else out = [`${base}${I}m`, `${base}s${I}n`, base, `${base}${I}z`, `${base}s${I}n${I}z`, `${base}l${A}r`];
  } else if (tense === "heard") {
    const from = kind === "negative" ? no : stem, base = `${from}m${narrow(from)}ş`, I = narrow(base);
    out = [`${base}${I}m`, `${base}s${I}n`, base, `${base}${I}z`, `${base}s${I}n${I}z`, `${base}l${wide(base)}r`];
  } else if (tense === "was") {
    // on the present: gidiyor + du + m; with onlar -lar comes before -dı
    const base = trForms(stem + "mek", "present", kind === "negative" ? kind : "")[2];
    out = kind === "question" ? askPast(base, base + "lar") : [...persons(`${base}du`, ["m", "n", "", "k", "nuz"]), `${base}lardı`];
  } else if (tense === "had") {
    const base = trForms(stem + "mek", "heard", kind)[2], I = narrow(base);
    out = [...persons(`${base}t${I}`, ["m", "n", "", "k", `n${I}z`]), `${base}l${wide(base)}rd${narrow(wide(base))}`];
  } else if (tense === "would") {
    // on the aorist: gider + di + m, gitmez + di + m
    const base = trForms(stem + "mek", "aorist", kind === "negative" ? kind : "")[2], I = narrow(base), many = `${base}l${wide(base)}r`;
    out = kind === "question" ? askPast(base, many) : [...persons(`${base}d${I}`, ["m", "n", "", "k", `n${I}z`]), `${many}d${narrow(many)}`];
  } else if (tense === "planned") {
    // on the future: gidecek + ti + m; with onlar -ler comes before -di
    const base = trForms(stem + "mek", "future", kind)[2], I = narrow(base), A = wide(base);
    out = [...persons(`${base}t${I}`, ["m", "n", "", "k", `n${I}z`]), `${base}l${A}rd${I}|${base}t${I}l${A}r`];
  } else if (tense === "shouldhave") {
    const base = trForms(stem + "mek", "must", kind)[2], I = narrow(base), A = wide(base);
    out = [...persons(`${base}yd${I}`, ["m", "n", "", "k", `n${I}z`]), `${base}l${A}rd${I}|${base}yd${I}l${A}r`];
  } else if (tense === "ifhad") {
    const from = kind === "negative" ? no : stem, a = wide(from), i = narrow(a), base = `${from}s${a}`;
    out = [...persons(`${base}yd${i}`, ["m", "n", "", "k", `n${i}z`]), `${base}l${a}rd${i}|${base}yd${i}l${a}r`];
  } else if (tense === "can") {
    // gidebilir, yiyebilir; the negative is short: gidemem, yiyemem
    const a = wide(ySoft), i = narrow(a), base = joined + a;
    if (kind === "negative") out = [`${base}m${a}m`, `${base}m${a}zs${i}n`, `${base}m${a}z`, `${base}m${a}y${i}z`, `${base}m${a}zs${i}n${i}z`, `${base}m${a}zl${a}r`];
    else if (kind === "question") out = ask([..."12345"].map(() => base + "bilir").concat(base + "bilirler"), copula);
    else out = ["im", "sin", "", "iz", "siniz", "ler"].map(end => `${base}bilir${end}`);
  } else if (tense === "must") {
    const from = kind === "negative" ? no : stem, a = wide(from), i = narrow(a), base = `${from}m${a}l${i}`;
    out = kind === "question" ? ask([base, base, base, base, base, `${base}l${a}r`], copula)
      : [`${base}y${i}m`, `${base}s${i}n`, base, `${base}y${i}z`, `${base}s${i}n${i}z`, `${base}l${a}r`];
  } else if (tense === "if") {
    // on the aorist: gider + se + m, gitmez + se + m; with onlar -ler comes before -se
    const base = trForms(stem + "mek", "aorist", kind)[2], a = wide(base), i = narrow(a);
    out = [`${base}s${a}m`, `${base}s${a}n`, `${base}s${a}`, `${base}s${a}k`, `${base}s${a}n${i}z`, `${base}l${a}rs${a}`];
  } else if (tense === "command") {
    const from = kind === "negative" ? no : stem, base = kind === "negative" ? no + "y" : joined, i = narrow(kind === "negative" ? no : ySoft);
    out = ["", from, "", "", `${base}${i}n|${base}${i}n${i}z`, ""];
  } else if (tense === "let") {
    const base = kind === "negative" ? no + "y" : joined, a = wide(base), i = narrow(a);
    const forms = [`${base}${a}y${i}m`, `${base}${a}l${i}m`].map(form => kind === "question" ? `${form} m${i}` : form);
    out = [forms[0], "", "", forms[1], "", ""];
  } else throw new Error(tense);
  return out.map(form => form && form.split("|").map(part => head + part).join("|"));
}

/* The verbs: [lemma, English "to" phrase, what goes with it, that in English,
   group, tenses it is not asked in (in Turkish with their negatives and
   questions)]. The English is given as
   base/3rd person/past/-ing, and "be" conjugates itself. A verb English
   does not put in -ing (know, want) is marked ~; these also go without a
   time word ("every day I want" says nothing). */
const IT_VERBS = [
  ["parlare", "speak/speaks/spoke/speaking", "con Anna", "with Anna", "are"],
  ["lavorare", "work/works/worked/working", "in centro", "in the centre", "are"],
  ["abitare", "live/lives/lived/living", "a Roma", "in Rome", "are", "progressive imperative", "~"],
  ["ascoltare", "listen/listens/listened/listening", "la radio", "to the radio", "are"],
  ["mangiare", "eat/eats/ate/eating", "una mela", "an apple", "are"],
  ["studiare", "study/studies/studied/studying", "in biblioteca", "at the library", "are"],
  ["giocare", "play/plays/played/playing", "a calcio", "football", "are"],
  ["aspettare", "wait/waits/waited/waiting", "l'autobus", "for the bus", "are"],
  ["comprare", "buy/buys/bought/buying", "il pane", "bread", "are"],
  ["cercare", "look/looks/looked/looking", "le chiavi", "for the keys", "are"],
  ["pagare", "pay/pays/paid/paying", "il conto", "the bill", "are"],
  ["arrivare", "arrive/arrives/arrived/arriving", "in ritardo", "late", "are", "progressive imperative conditional"],
  ["tornare", "come back/comes back/came back/coming back", "a casa", "home", "are"],
  ["prendere", "take/takes/took/taking", "il treno", "the train", "ere"],
  ["leggere", "read/reads/read/reading", "il giornale", "the newspaper", "ere"],
  ["scrivere", "write/writes/wrote/writing", "una lettera", "a letter", "ere"],
  ["vedere", "see/sees/saw/seeing", "gli amici", "friends", "ere", "progressive imperative"],
  ["vendere", "sell/sells/sold/selling", "la frutta", "fruit", "ere"],
  ["chiudere", "close/closes/closed/closing", "la finestra", "the window", "ere"],
  ["rispondere", "answer/answers/answered/answering", "al telefono", "the phone", "ere"],
  ["mettere", "put/puts/put/putting", "i libri sul tavolo", "the books on the table", "ere"],
  ["perdere", "miss/misses/missed/missing", "il treno", "the train", "ere", "imperative conditional"],
  ["dormire", "sleep/sleeps/slept/sleeping", "bene", "well", "ire"],
  ["aprire", "open/opens/opened/opening", "la porta", "the door", "ire"],
  ["partire", "leave/leaves/left/leaving", "presto", "early", "ire", "progressive"],
  ["sentire", "hear/hears/heard/hearing", "un rumore", "a noise", "ire", "progressive imperative", "~"],
  ["capire", "understand/understands/understood/understanding", "la domanda", "the question", "isc", "progressive imperative", "~"],
  ["finire", "finish/finishes/finished/finishing", "il lavoro", "the work", "isc"],
  ["preferire", "prefer/prefers/preferred/preferring", "il tè", "tea", "isc", "progressive imperative", "~"],
  ["pulire", "clean/cleans/cleaned/cleaning", "la cucina", "the kitchen", "isc"],
  ["essere", "be", "a casa", "at home", "irregular", "progressive imperative"],
  ["avere", "have/has/had/having", "molto lavoro", "a lot of work", "irregular", "progressive imperative", "~"],
  ["andare", "go/goes/went/going", "al mercato", "to the market", "irregular"],
  ["venire", "come/comes/came/coming", "alla festa", "to the party", "irregular"],
  ["uscire", "go out/goes out/went out/going out", "con gli amici", "with friends", "irregular"],
  ["stare", "stay/stays/stayed/staying", "a letto", "in bed", "irregular", "progressive"],
  ["fare", "have/has/had/having", "colazione", "breakfast", "irregular"],
  ["dire", "tell/tells/told/telling", "la verità", "the truth", "irregular"],
  ["dare", "give/gives/gave/giving", "un regalo a Marco", "Marco a present", "irregular"],
  ["bere", "drink/drinks/drank/drinking", "un caffè", "a coffee", "irregular"],
  ["sapere", "know/knows/knew/knowing", "la risposta", "the answer", "irregular", "past progressive imperative", "~"],
  ["potere", "be able to", "cucinare", "cook", "modal", "progressive imperative"],
  ["volere", "want/wants/wanted/wanting", "dormire", "to sleep", "modal", "progressive imperative", "~"],
  ["dovere", "have/has/had/having", "lavorare", "to work", "modal", "progressive imperative", "~"],
  ["alzarsi", "get up/gets up/got up/getting up", "presto", "early", "reflexive", "progressive imperative"],
  ["svegliarsi", "wake up/wakes up/woke up/waking up", "tardi", "late", "reflexive", "progressive imperative"],
  ["vestirsi", "get dressed/gets dressed/got dressed/getting dressed", "in fretta", "in a hurry", "reflexive", "progressive imperative"],
  ["divertirsi", "have fun/has fun/had fun/having fun", "al mare", "at the seaside", "reflexive", "progressive imperative"],
  ["riposarsi", "rest/rests/rested/resting", "sul divano", "on the sofa", "reflexive", "progressive imperative"],
  ["sedersi", "sit/sits/sat/sitting", "in prima fila", "in the front row", "reflexive", "progressive imperative"],
];
const TR_VERBS = [
  ["gitmek", "go/goes/went/going", "okula", "to school", "consonant"],
  ["gelmek", "come/comes/came/coming", "eve", "home", "consonant"],
  ["yapmak", "make/makes/made/making", "kahve", "coffee", "consonant"],
  ["içmek", "drink/drinks/drank/drinking", "çay", "tea", "consonant"],
  ["yazmak", "write/writes/wrote/writing", "mektup", "a letter", "consonant"],
  ["konuşmak", "speak/speaks/spoke/speaking", "Türkçe", "Turkish", "consonant"],
  ["çalışmak", "work/works/worked/working", "ofiste", "at the office", "consonant"],
  ["oturmak", "sit/sits/sat/sitting", "parkta", "in the park", "consonant"],
  ["kalkmak", "get up/gets up/got up/getting up", "erken", "early", "consonant", "was"],
  ["almak", "buy/buys/bought/buying", "ekmek", "bread", "consonant"],
  ["vermek", "give/gives/gave/giving", "kediye yemek", "the cat some food", "consonant"],
  ["açmak", "open/opens/opened/opening", "kapıyı", "the door", "consonant"],
  ["kapatmak", "close/closes/closed/closing", "pencereyi", "the window", "consonant"],
  ["görmek", "see/sees/saw/seeing", "denizi", "the sea", "consonant", "was"],
  ["bilmek", "know/knows/knew/knowing", "cevabı", "the answer", "consonant", "past past-negative past-question can let command had planned", "~"],
  ["sevmek", "like/likes/liked/liking", "filmi", "the film", "consonant", "can must let command had planned shouldhave", "~"],
  ["öğrenmek", "learn/learns/learned/learning", "İtalyanca", "Italian", "consonant"],
  ["dönmek", "return/returns/returned/returning", "eve", "home", "consonant"],
  ["yüzmek", "swim/swims/swam/swimming", "denizde", "in the sea", "consonant"],
  ["koşmak", "run/runs/ran/running", "sahilde", "on the beach", "consonant"],
  ["gülmek", "laugh/laughs/laughed/laughing", "çok", "a lot", "consonant"],
  ["bakmak", "look/looks/looked/looking", "fotoğrafa", "at the photo", "consonant"],
  ["kalmak", "stay/stays/stayed/staying", "otelde", "at the hotel", "consonant"],
  ["çıkmak", "go out/goes out/went out/going out", "dışarı", "", "consonant"],
  ["kullanmak", "use/uses/used/using", "telefon", "a phone", "consonant"],
  ["pişirmek", "cook/cooks/cooked/cooking", "yemek", "food", "consonant"],
  ["bulmak", "find/finds/found/finding", "anahtarı", "the key", "consonant", "was"],
  ["yardım etmek", "help/helps/helped/helping", "anneme", "my mother", "consonant"],
  ["okumak", "read/reads/read/reading", "kitap", "a book", "vowel"],
  ["dinlemek", "listen/listens/listened/listening", "müzik", "to music", "vowel"],
  ["izlemek", "watch/watches/watched/watching", "film", "a film", "vowel"],
  ["beklemek", "wait/waits/waited/waiting", "otobüsü", "for the bus", "vowel"],
  ["başlamak", "start/starts/started/starting", "derse", "the lesson", "vowel"],
  ["söylemek", "sing/sings/sang/singing", "şarkı", "a song", "vowel"],
  ["yürümek", "walk/walks/walked/walking", "parkta", "in the park", "vowel"],
  ["uyumak", "sleep/sleeps/slept/sleeping", "evde", "at home", "vowel"],
  ["oynamak", "play/plays/played/playing", "futbol", "football", "vowel"],
  ["hazırlamak", "prepare/prepares/prepared/preparing", "kahvaltı", "breakfast", "vowel"],
  ["istemek", "want/wants/wanted/wanting", "su", "water", "vowel", "can must let command had planned shouldhave", "~"],
  ["yemek", "eat/eats/ate/eating", "elma", "an apple", "vowel"],
];

// what a verb means on its own, where its sentence says it differently
const GLOSS = {
  fare: "to do, to make", dire: "to say, to tell", dovere: "to have to, must", potere: "to be able to, can",
  perdere: "to lose, to miss", cercare: "to look for", aspettare: "to wait for", ascoltare: "to listen to",
  sentire: "to hear, to feel", partire: "to leave, to depart", stare: "to stay, to be", tornare: "to come back, to return",
  yapmak: "to do, to make", almak: "to take, to buy", "söylemek": "to say, to tell; with şarkı: to sing",
  bakmak: "to look at", beklemek: "to wait for", dinlemek: "to listen to", "çıkmak": "to go out", "dönmek": "to return, to turn",
};
// the rule for one verb, where the tense's own rule is not the whole story
const itEnds = { future: "-ò, -ai, -à, -emo, -ete, -anno", conditional: "-ei, -esti, -ebbe, -emmo, -este, -ebbero" };
function itTip(lemma, group, tense) {
  const v = itBase(lemma), front = itReflexive(lemma) ? "mi, ti, si, ci, vi, si in front, then: " : "";
  if (tense === "present") return {
    are: /[cg]are$/u.test(v) ? "The endings are -o, -i, -a, -iamo, -ate, -ano. An h before i keeps the hard sound: cerchi, cerchiamo; paghi, paghiamo."
      : v.endsWith("iare") ? "The endings are -o, -i, -a, -iamo, -ate, -ano, with one i only: mangi, mangiamo; studi, studiamo."
      : "-are verbs: -o, -i, -a, -iamo, -ate, -ano. Parlo, parli, parla, parliamo, parlate, parlano.",
    ere: "-ere verbs: -o, -i, -e, -iamo, -ete, -ono. Prendo, prendi, prende, prendiamo, prendete, prendono.",
    ire: "-ire verbs: -o, -i, -e, -iamo, -ite, -ono. Dormo, dormi, dorme, dormiamo, dormite, dormono.",
    isc: "-isc- goes in before the ending, but not with noi and voi: capisco, capisci, capisce, capiamo, capite, capiscono.",
    irregular: "An irregular verb: its forms are its own, best learned together as a table.",
    modal: "An irregular verb, with a second verb after it as it is in the dictionary: posso uscire, voglio dormire, devo lavorare.",
    reflexive: v === "sedere" ? "mi, ti, si, ci, vi, si in front. The e turns to ie, but not with noi and voi: si siede, ci sediamo."
      : "mi, ti, si, ci, vi, si in front, then the usual endings: mi alzo, ti alzi, si alza, ci alziamo, vi alzate, si alzano.",
  }[group];
  // avrei parlato, sia partito, se avessi perso: the first word in its tense, and the participle
  const more = { wouldhave: ["avrei, avresti, avrebbe, avremmo, avreste, avrebbero", "sarei, saresti, sarebbe, saremmo, sareste, sarebbero", "mi sarei alzato"],
    subp: ["abbia, abbia, abbia, abbiamo, abbiate, abbiano", "sia, sia, sia, siamo, siate, siano", "che io mi sia alzato"],
    subpq: ["avessi, avessi, avesse, avessimo, aveste, avessero", "fossi, fossi, fosse, fossimo, foste, fossero", "se mi fossi alzato"] }[tense];
  if (more) {
    const own = IT_PARTICIPLE[v] ? `The participle of ${lemma} is its own: ${itParticiple(lemma)}.` : "";
    return front ? `mi, ti, si, ci, vi, si + ${more[1]} + participle: ${more[2]}, or alzata for a woman.`
      : IT_ESSERE.has(v) ? `With ${more[1]}. The end goes with who: andato, andata, andati, andate. ${own}`.trim()
      : `With ${more[0]}. ${own || "-are gives -ato, -ere gives -uto, -ire gives -ito: parlato, venduto, dormito."}`;
  }
  if (tense === "remote") {
    const forms = itForms(lemma, "remote");
    return v === "essere" ? "essere has its own forms: fui, fosti, fu, fummo, foste, furono."
      : IT_REMOTE[v] ? `Only io, lui and loro have the short stem: ${forms[0]}, ${forms[2]}, ${forms[5]}. The others: ${forms[1]}, ${forms[3]}, ${forms[4]}.`
      : v.endsWith("ere") ? `${front}-ei, -esti, -é, -emmo, -este, -erono. For io, lui and loro -etti, -ette, -ettero are right too.`
      : front ? `${front}${forms[0].split(" ")[1]}, ${forms.slice(1).map(form => form.split(" ")[1]).join(", ")}.` : "";
  }
  if (tense === "past" || tense === "had") {
    const part = itParticiple(lemma), own = IT_PARTICIPLE[v] ? `The participle of ${lemma} is its own: ${part}.` : "";
    if (tense === "had") return front ? "mi, ti, si, ci, vi, si + ero, eri, era, eravamo, eravate, erano + participle: mi ero alzato, or alzata for a woman."
      : IT_ESSERE.has(v) ? `With ero, eri, era, eravamo, eravate, erano. The end goes with who: andato, andata, andati, andate. ${own}`.trim()
      : `With avevo, avevi, aveva, avevamo, avevate, avevano. ${own || "-are gives -ato, -ere gives -uto, -ire gives -ito: parlato, venduto, dormito."}`;
    if (front) return "mi, ti, si, ci, vi, si + sono, sei, è, siamo, siete, sono + participle: mi sono alzato, or alzata for a woman.";
    return IT_ESSERE.has(v) ? `With sono, sei, è, siamo, siete, sono. The end goes with who: andato, andata, andati, andate. ${own}`.trim()
      : `With ho, hai, ha, abbiamo, avete, hanno. ${own || "-are gives -ato, -ere gives -uto, -ire gives -ito: parlato, venduto, dormito."}`;
  }
  if (tense === "imperfect") return v === "essere" ? "essere has its own forms: ero, eri, era, eravamo, eravate, erano."
    : IT_LONG_STEM[v] ? `The stem is ${IT_LONG_STEM[v]}-, then -vo, -vi, -va, -vamo, -vate, -vano.` : front ? front + "take off -re, add -vo, -vi, -va, -vamo, -vate, -vano: mi alzavo." : "";
  if (itEnds[tense]) return IT_FUTURE_STEM[v] ? `${front}The stem of ${lemma} is ${itFutureStem(lemma)}-, then ${itEnds[tense]}.`
    : /[cg]are$/u.test(v) ? `An h keeps the hard sound: the stem is ${itFutureStem(lemma)}-, then ${itEnds[tense]}.`
    : /[cg]iare$/u.test(v) ? `The i goes: the stem is ${itFutureStem(lemma)}-, then ${itEnds[tense]}.`
    : front ? `${front}the stem ${itFutureStem(lemma)}- and ${itEnds[tense]}.` : "";
  if (tense === "imperative") return IT_IMPERATIVE[v] ? `${lemma} has commands of its own for tu and Lei. noi and voi are as in the present.` : "";
  if (tense === "sub") {
    const forms = itForms(lemma, "sub"), io = itPresent(lemma)[0];
    return /^(?:essere|avere|dare|stare|sapere)$/u.test(v) ? `${lemma} has its own forms: ${forms[0]}, ${forms[3]}, ${forms[4]}, ${forms[5]}.`
      : IT_SUBJUNCTIVE[v] ? `${front}start from ${io}: ${forms[0]}, ${forms[5]}. noi and voi: ${forms[3]}, ${forms[4]}.`.replace(/^s/u, "S")
      : /[cg]are$/u.test(v) ? `An h before i keeps the hard sound: ${forms[0]}, ${forms[3]}, ${forms[4]}, ${forms[5]}.`
      : group === "isc" ? `-isc- goes in, but not with noi and voi: ${forms[0]}, ${forms[3]}, ${forms[4]}, ${forms[5]}.`
      : front ? `${front}${forms[0]}, ${forms[3]}, ${forms[4]}, ${forms[5]}.` : "";
  }
  if (tense === "subi") return IT_DOUBLE_S[v] ? `${lemma} has a stem of its own, ${IT_DOUBLE_S[v]}-: ${itForms(lemma, "subi").filter((form, i) => i !== 1).join(", ")}.`
    : IT_LONG_STEM[v] ? `The stem is ${IT_LONG_STEM[v]}-, as in the imperfect: ${itForms(lemma, "subi")[0]}.` : front ? `${front}take off -re, add -ssi, -ssi, -sse, -ssimo, -ste, -ssero: mi alzassi.` : "";
  return IT_LONG_STEM[v] && tense === "was" ? `stare in the imperfect + ${itGerund(lemma)}, on the old long stem ${IT_LONG_STEM[v]}-.`
    : IT_LONG_STEM[v] ? `stare in the present + ${itGerund(lemma)}, on the old long stem ${IT_LONG_STEM[v]}-.` : "";
}
function trTip(lemma, group, tense) {
  const stem = lemma.split(" ").at(-1).replace(/m[ae]k$/u, "");
  if (tense === "present") return TR_SOFT[stem] ? `The t turns to d before a vowel: ${stem}- → ${TR_SOFT[stem]}iyor. Then the person: -um, -sun, –, -uz, -sunuz, -lar.`
    : group === "vowel" && /[ae]$/u.test(stem) ? "The last a or e of the stem goes, and ı, i, u or ü comes: bekle- → bekliyor, oyna- → oynuyor. Then the person: -um, -sun, –, -uz, -sunuz, -lar."
    : group === "vowel" ? "The stem ends in a vowel already, so only -yor comes: oku- → okuyor. Then the person: -um, -sun, –, -uz, -sunuz, -lar." : "";
  if (tense === "aorist") return TR_SOFT[stem] ? `The t turns to d: ${stem}- → ${TR_SOFT[stem]}er. Then the person: -im, -sin, –, -iz, -siniz, -ler.`
    : TR_NARROW_AORIST.has(stem) ? "One of the short verbs that take -ır, -ir, -ur, -ür: alır, bilir, bulur, görür, kalır, verir." : "";
  if (tense === "future") return TR_SOFT[stem] ? `The t turns to d: ${stem}- → ${TR_SOFT[stem]}ecek. Before i the k turns to ğ: -eceğim, -eceğiz.`
    : stem === "ye" ? "ye- turns to yi-: yiyecek. Before i the k turns to ğ: yiyeceğim, yiyeceğiz."
    : group === "vowel" ? "After a vowel -yacak or -yecek, and the stem stays whole: bekle- → bekleyecek, oku- → okuyacak. Before ı or i the k turns to ğ: bekleyeceğim." : "";
  const own = kind => trForms(lemma, tense, kind || "");
  if (tense === "can" && (TR_SOFT[stem] || group === "vowel")) return `${TR_SOFT[stem] ? "The t turns to d" : stem === "ye" ? "ye- turns to yi-" : "After a vowel a y comes in"}: ${own()[0]}; “can't” is ${own("negative")[0]}.`;
  if (tense === "if") return `Its aorist is ${trForms(lemma, "aorist", "")[2]}: add -se or -sa, then -m, -n, –, -k, -niz: ${own()[0]}, ${own()[1]}.`;
  if (tense === "command" && (TR_SOFT[stem] || group === "vowel")) return `For sen only the stem: ${own()[1]}. For siz ${TR_SOFT[stem] ? "the t turns to d" : stem === "ye" ? "ye- turns to yi-" : "a y comes in after the vowel"}: ${own()[4].split("|")[0]}.`;
  if (tense === "let" && (TR_SOFT[stem] || group === "vowel")) return `${TR_SOFT[stem] ? "The t turns to d" : stem === "ye" ? "ye- turns to yi-" : "After a vowel a y comes in"}: ${own()[3]}, “let's …”; ${own()[0]}, “let me …”.`;
  return "";
}

const LANGUAGES = {
  it: {
    persons: [["io", "I"], ["tu", "you"], ["lui / lei", "he / she"], ["noi", "we"], ["voi", "you all"], ["loro", "they"]],
    groups: [["are", "-are verbs"], ["ere", "-ere verbs"], ["ire", "-ire verbs"], ["isc", "-isc- verbs"],
      ["irregular", "Irregular verbs"], ["modal", "potere, volere, dovere"], ["reflexive", "Reflexive verbs"]],
    // what each present lesson teaches; the other tenses have a lesson each
    lessons: { "it.a1.present.are": ["present", "are"], "it.a1.present.ere": ["present", "ere"], "it.a1.present.ire": ["present", "ire"],
      "it.a1.present.isc": ["present", "isc"], "it.a1.essere.forms": ["present", "essere"], "it.a1.avere.forms_uses": ["present", "avere"],
      "it.a1.modals.infinitive": ["present", "modal"], "it.a1.present.irregular_motion": ["present", "andare,venire,uscire,stare"],
      "it.a1.present.irregular_common": ["present", "fare,dire,dare,sapere,bere"], "it.a2.reflexives.present": ["present", "reflexive"],
      "it.a2.past.avere_regular": ["past", "parlare,lavorare,abitare,ascoltare,mangiare,studiare,giocare,aspettare,comprare,cercare,pagare,vendere,dormire,sentire,isc,avere,sapere,modal"],
      "it.a2.past.essere": ["past", "andare,venire,uscire,arrivare,tornare,partire,stare,essere"],
      "it.a2.past.irregular_participles": ["past", "fare,dire,bere,prendere,leggere,scrivere,vedere,aprire,chiudere,rispondere,mettere,perdere"],
      "it.a2.past.reflexives": ["past", "reflexive"], "it.a2.imperfetto.forms": ["imperfect", ""], "it.a2.future.forms_uses": ["future", ""],
      "it.a2.conditional.polite": ["conditional", ""], "it.a2.imperative.basic": ["imperative", ""],
      "it.a2.progressive.stare_gerund": ["progressive", ""],
      "it.b1.trapassato": ["had", ""], "it.b1.gerund.stavo_per": ["was", ""],
      "it.b1.subjunctive.present_forms": ["sub", ""], "it.b1.subjunctive.imperfect": ["subi", ""],
      "it.b2.passato_remoto.regular": ["remote", "are,ire,isc,vendere,andare,uscire,potere,dovere,reflexive"],
      "it.b2.passato_remoto.irregular": ["remote", "essere,avere,fare,dire,dare,stare,bere,venire,volere,prendere,leggere,scrivere,vedere,mettere,chiudere,rispondere,perdere"],
      "it.b2.conditional.past": ["wouldhave", ""], "it.b2.subjunctive.past": ["subp", ""],
      "it.b2.subjunctive.sequence": ["subi,subpq", ""], "it.b2.conditionals.past_mixed": ["subpq,wouldhave", ""] },
    tenses: [
      { id: "present", name: "Present", target: "presente", en: "present", tip: "One ending for each person: parlo, parli, parla, parliamo, parlate, parlano." },
      { id: "past", name: "Past", target: "passato prossimo", en: "past", when: ["Ieri", "Yesterday"],
        tip: "avere or essere in the present, then the participle: ho parlato, sono andato. After essere its ending goes with who: andato, andata, andati, andate." },
      { id: "imperfect", name: "Imperfect", target: "imperfetto", en: "used", when: ["Ogni giorno", "Every day"],
        tip: "Take off -re and add -vo, -vi, -va, -vamo, -vate, -vano: parlavo, leggevo, dormivo." },
      { id: "future", name: "Future", target: "futuro", en: "will", when: ["Domani", "Tomorrow"],
        tip: "Take off the last -e and add -ò, -ai, -à, -emo, -ete, -anno. In -are verbs the a turns to e: parlerò." },
      { id: "conditional", name: "Would", target: "condizionale", en: "would", when: ["Con più tempo", "With more time"],
        tip: "The stem of the future with -ei, -esti, -ebbe, -emmo, -este, -ebbero: parlerei, vorrei." },
      { id: "imperative", name: "Commands", target: "imperativo", en: "command",
        people: [null, ["tu", "you"], ["Lei", "you, formal"], ["noi", "let's"], ["voi", "you all"], null],
        tip: "tu: parla!, prendi!, dormi! With Lei the vowel swaps: parli!, prenda!, dorma! noi and voi are as in the present." },
      { id: "progressive", name: "Right now", target: "stare + gerundio", en: "ing", when: ["Adesso", "Now"],
        tip: "stare in the present, then -ando for -are verbs and -endo for the others: sto parlando, sto leggendo." },
      { id: "was", name: "Was doing", target: "stavo + gerundio", en: "was", when: ["Alle otto", "At eight"],
        tip: "stare in the imperfect, then -ando for -are verbs and -endo for the others: stavo parlando, stavo leggendo." },
      { id: "had", name: "Had done", target: "trapassato prossimo", en: "had", when: ["Prima", "Before that"],
        tip: "avere or essere in the imperfect, then the participle: avevo parlato, ero andato. After essere its ending goes with who: andato, andata, andati, andate." },
      // one form for io, tu and lui, so the sentence says who
      { id: "sub", name: "Subjunctive", target: "congiuntivo", en: "present", when: ["È possibile che", "It's possible that"],
        lead: ["io", "tu", "lui", "noi", "voi", "loro"].map(who => `È possibile che ${who}`),
        tip: "-are verbs take -i, -i, -i, -iamo, -iate, -ino; the others take -a, -a, -a, -iamo, -iate, -ano: parli, legga, dorma." },
      { id: "subi", name: "If I did", target: "congiuntivo imperfetto", en: "ifdid",
        lead: ["io", "tu", "lui", "noi", "voi", "loro"].map(who => `Se ${who}`),
        tip: "Take parlavo, leggevo, dormivo and put -ssi, -ssi, -sse, -ssimo, -ste, -ssero in place of -vo: parlassi, leggessi, dormissi." },
      { id: "remote", name: "Past of books", target: "passato remoto", en: "past", when: ["Tanti anni fa", "Many years ago"],
        tip: "-are: -ai, -asti, -ò, -ammo, -aste, -arono. -ire: -ii, -isti, -ì, -immo, -iste, -irono. Parlai, parlò, parlarono; dormii, dormì, dormirono." },
      { id: "wouldhave", name: "Would have done", target: "condizionale passato", en: "wouldhave", when: ["Con più tempo", "With more time"],
        tip: "avere or essere in the conditional, then the participle: avrei parlato, sarei andato. After essere its ending goes with who: andato, andata, andati, andate." },
      { id: "subp", name: "Subjunctive, over", target: "congiuntivo passato", en: "past", when: ["È possibile che", "It's possible that"],
        lead: ["io", "tu", "lui", "noi", "voi", "loro"].map(who => `È possibile che ${who}`),
        tip: "avere or essere in the subjunctive, then the participle: abbia parlato, sia andato. After essere its ending goes with who: andato, andata, andati, andate." },
      { id: "subpq", name: "If I had done", target: "congiuntivo trapassato", en: "ifhad",
        lead: ["io", "tu", "lui", "noi", "voi", "loro"].map(who => `Se ${who}`),
        tip: "avessi or fossi, then the participle: avessi parlato, fossi andato. After essere its ending goes with who: andato, andata, andati, andate." },
    ],
  },
  tr: {
    persons: [["ben", "I"], ["sen", "you"], ["o", "he / she"], ["biz", "we"], ["siz", "you all"], ["onlar", "they"]],
    groups: [["consonant", "Stem ends in a consonant"], ["vowel", "Stem ends in a vowel"]],
    lessons: { "tr.a1.present_continuous.stem": ["present", "", "3sg"], "tr.a1.present_continuous.persons": ["present", ""],
      "tr.a1.present_continuous.negative": ["present-negative", ""], "tr.a1.present_continuous.question": ["present-question", ""],
      "tr.a1.past.di_affirmative": ["past", ""], "tr.a1.past.di_negative_question": ["past-negative,past-question", ""],
      "tr.a2.aorist.affirmative": ["aorist", ""], "tr.a2.aorist.negative_question": ["aorist-negative,aorist-question", ""],
      "tr.a2.future.affirmative": ["future", ""], "tr.a2.future.negative_question": ["future-negative,future-question", ""],
      "tr.a2.imperative.requests": ["command,command-negative", ""], "tr.a2.optative.suggestions": ["let,let-negative,let-question", ""],
      "tr.a2.ability": ["can,can-negative,can-question", ""], "tr.a2.necessity": ["must,must-negative,must-question", ""],
      "tr.a2.evidential.mis": ["heard,heard-negative", ""], "tr.a2.condition.se_real": ["if,if-negative", ""],
      "tr.b1.compound.iyordu": ["was,was-negative,was-question", ""], "tr.b1.compound.misti": ["had,had-negative", ""],
      "tr.b1.condition.hypothetical": ["would,would-negative,would-question,ifhad,ifhad-negative", ""],
      "tr.b2.modality_evidentiality": ["planned,planned-negative,shouldhave,shouldhave-negative", ""] },
    // the kinds a tense can be asked in, as they are chosen on the page
    kinds: [["", "yes", "geliyor"], ["negative", "not", "gelmiyor"], ["question", "question", "geliyor mu?"]],
    tenses: [
      { id: "present", name: "Now", target: ["-iyor", "-miyor", "-iyor mu?"], en: "ing", when: ["Bugün", "Today"],
        tip: "Stem + -ıyor, -iyor, -uyor or -üyor, then the person: -um, -sun, –, -uz, -sunuz, -lar." },
      { id: "past", name: "Past", target: ["-di", "-medi", "-di mi?"], en: "past", when: ["Dün", "Yesterday"],
        tip: "Stem + -dı, -di, -du or -dü (-tı, -ti, -tu, -tü after ç f h k p s ş t), then the person: -m, -n, –, -k, -nız, -lar." },
      { id: "aorist", name: "Habits", target: ["-er, -ir", "-mez", "-er mi?"], en: "present", when: ["Her gün", "Every day"],
        tip: "-r after a vowel (okur), -ar or -er after most short stems (içer), -ır, -ir, -ur, -ür after longer ones (çalışır). Then the person: -im, -sin, –, -iz, -siniz, -ler." },
      { id: "future", name: "Future", target: ["-ecek", "-meyecek", "-ecek mi?"], en: "will", when: ["Yarın", "Tomorrow"],
        tip: "Stem + -acak or -ecek (-yacak, -yecek after a vowel), then the person. Before ı or i the k turns to ğ: geleceğim, geleceğiz." },
      { id: "command", name: "Commands", target: ["gel, gelin", "gelme"], en: "command", people: [null, ["sen", "you, a friend"], null, null, ["siz", "you all, polite you"], null],
        tip: "For sen only the stem: gel! For siz add -ın, -in, -un or -ün: gelin!" },
      { id: "let", name: "Let's, let me", target: ["-elim, -eyim", "-meyelim", "-elim mi?"], en: "let", people: [["ben", "let me"], null, null, ["biz", "let's"], null, null],
        tip: "Let's: stem + -elim or -alım. Let me: stem + -eyim or -ayım: gelelim, geleyim; yapalım, yapayım." },
      { id: "can", name: "Can", target: ["-ebilir", "-emez", "-ebilir mi?"], en: "can", when: ["Yarın", "Tomorrow"],
        tip: "Stem + -ebilir or -abilir, then the person: -im, -sin, –, -iz, -siniz, -ler: gelebilirim, yapabilirsin." },
      { id: "must", name: "Should", target: ["-meli", "-memeli", "-meli mi?"], en: "should", when: ["Yarın", "Tomorrow"],
        tip: "Stem + -meli or -malı, then the person: -yim, -sin, –, -yiz, -siniz, -ler: gelmeliyim, yapmalısın." },
      { id: "heard", name: "I hear, I see", target: ["-miş", "-memiş"], en: "heard",
        tip: "Stem + -mış, -miş, -muş or -müş, then the person: -im, -sin, –, -iz, -siniz, -ler: gelmişim, almışsın." },
      { id: "was", name: "Was doing", target: ["-iyordu", "-miyordu", "-iyor muydu?"], en: "was", when: ["Dün bu saatte", "At this time yesterday"],
        tip: "The present (gidiyor) + -du, then -m, -n, –, -k, -nuz: gidiyordum, gidiyordun. With onlar: gidiyorlardı." },
      { id: "had", name: "Had done", target: ["-mişti", "-memişti"], en: "had", when: ["Ondan önce", "Before that"],
        tip: "Stem + -mış, -miş, -muş or -müş + the past -tı, -ti, -tu, -tü: gitmiştim, almıştın. With onlar: gitmişlerdi." },
      { id: "if", name: "If", target: ["-irse", "-mezse"], en: "if",
        tip: "The aorist (gelir) + -se or -sa, then -m, -n, –, -k, -niz: gelirsem, gelirsen. With onlar: gelirlerse." },
      { id: "would", name: "Would", target: ["-irdi", "-mezdi", "-ir miydi?"], en: "would", when: ["Mümkün olsa", "If it were possible"],
        tip: "The aorist (gider) + -di or -dı, then -m, -n, –, -k, -niz: giderdim, alırdın. With onlar: giderlerdi." },
      { id: "ifhad", name: "If … had", target: ["-seydi", "-meseydi"], en: "ifhad",
        tip: "Stem + -seydi or -saydı, then -m, -n, –, -k, -niz: gitseydim, alsaydın. With onlar: gitselerdi." },
      { id: "planned", name: "Was going to", target: ["-ecekti", "-meyecekti"], en: "planned", when: ["Dün", "Yesterday"],
        tip: "The future (gidecek) + -ti or -tı, then -m, -n, –, -k, -niz: gidecektim, alacaktın. The k stays. With onlar: gideceklerdi." },
      { id: "shouldhave", name: "Should have", target: ["-meliydi", "-memeliydi"], en: "shouldhave", when: ["Dün", "Yesterday"],
        tip: "Stem + -meli or -malı + -ydi or -ydı, then -m, -n, –, -k, -niz: gitmeliydim, almalıydın. With onlar: gitmelilerdi." },
    ].flatMap(tense => ["", "negative", "question"].slice(0, tense.target.length).map(kind => kind ? { ...tense, id: `${tense.id}-${kind}`, of: tense.id, kind,
      ...(tense.id === "let" && kind === "question" ? { people: [["ben", "shall I"], null, null, ["biz", "shall we"], null, null] } : {}),
      name: `${tense.name}, ${kind}`, target: tense.target[kind === "negative" ? 1 : 2], tip: kind === "question"
        ? tense.id === "past" ? "The past form, then mı, mi, mu or mü as a word of its own: gittin mi?"
          : tense.id === "let" ? "The same form, then mi or mı as a word of its own: gidelim mi?, yapayım mı?"
          : tense.id === "was" || tense.id === "would" ? "mı, mi, mu or mü takes the past and the person: gidiyor muydum?, gider miydin? With onlar, -lar or -ler stays on the verb."
          : "The question word mı, mi, mu, mü comes after the verb and carries the person: gidiyor musun? With onlar, -lar stays on the verb."
        : { command: "Stem + -ma or -me; for siz add -yın or -yin: gelme!, gelmeyin!", let: "Stem + -ma or -me, then -yalım or -yelim: gelmeyelim, yapmayalım. For ben: gelmeyeyim.",
            can: "Stem + -e or -a, then -mem, -mezsin, -mez, -meyiz: gelemem, gelemezsin; yapamam, yapamazsın.",
            must: "Stem + -ma or -me, then -malı or -meli: gelmemeliyim, yapmamalısın.", heard: "Stem + -ma or -me, then -mış or -miş: gelmemişim, almamış.",
            was: "Stem + -mı, -mi, -mu or -mü + yordu, then the person: gitmiyordum, okumuyordun.",
            had: "Stem + -ma or -me, then -mıştı or -mişti and the person: gitmemiştim, almamıştın.",
            would: "The negative aorist (gitmez) + -di or -dı, then the person: gitmezdim, almazdın. The z is there with every person.",
            planned: "The future with “not” (gitmeyecek) + -ti or -tı, then the person: gitmeyecektim, almayacaktın.",
            shouldhave: "Stem + -ma or -me, then -malıydı or -meliydi and the person: gitmemeliydim, almamalıydın.",
            ifhad: "Stem + -ma or -me, then -saydı or -seydi and the person: gitmeseydim, almasaydın.",
            if: "The negative aorist (gelmez) + -se or -sa: gelmezsem, yapmazsan. The z is there with every person.",
            present: "Stem + -mı, -mi, -mu or -mü + yor: gitmiyorum, okumuyor.", past: "Stem + -ma or -me + the past: gitmedim, okumadı.",
            aorist: "Stem + -mam/-mem, -mazsın/-mezsin, -maz/-mez, -mayız/-meyiz: içmem, içmezsin, içmez.",
            future: "Stem + -mayacak or -meyecek + the person: gitmeyeceğim." }[tense.id] } : { ...tense, target: tense.target[0] })),
  },
};

// had gone: the English form where it isn't the one of the past (went)
const HAD = { go: "gone", come: "come", drink: "drunk", write: "written", speak: "spoken", give: "given", see: "seen", know: "known",
  take: "taken", be: "been", "be able to": "been able to", "come back": "come back", "wake up": "woken up",
  swim: "swum", run: "run", "go out": "gone out", sing: "sung", eat: "eaten" };
function build() {
  const languages = {};
  for (const [language, set] of Object.entries(LANGUAGES)) {
    const verbs = (language === "it" ? IT_VERBS : TR_VERBS).map(([lemma, en, rest, restEn, group, not = "", state = ""]) => {
      const skip = new Set(not.split(" "));
      if (language === "it" && skip.has("progressive")) skip.add("was");
      if (language === "it" && skip.has("past")) ["had", "remote", "wouldhave", "subp", "subpq"].forEach(id => skip.add(id));
      if (language === "it" && skip.has("conditional")) skip.add("wouldhave");
      const forms = {}, tips = {};
      for (const tense of set.tenses) {
        if (skip.has(tense.id) || skip.has(tense.of)) continue;
        forms[tense.id] = language === "it" ? itForms(lemma, tense.id) : trForms(lemma, tense.of || tense.id, tense.kind || "");
        const tip = tense.kind ? "" : (language === "it" ? itTip : trTip)(lemma, group, tense.id);
        if (tip) tips[tense.id] = tip;
      }
      const had = HAD[en.split("/")[0]];
      return { lemma, gloss: GLOSS[lemma] || "to " + en.split("/")[0], en: en.split("/"), ...(had ? { had } : {}), rest, rest_en: restEn, group, ...(state ? { state: true } : {}), forms, tips };
    });
    languages[language] = { ...set, persons: set.persons.map(([target, english], i) => ({ key: PERSONS[i], target, en: english })), verbs };
  }
  return { schema_version: "lessico-conjugation-v1", languages };
}

// every form a lesson teaches for one of these verbs has to be made here too
const LESSON_TENSE = {
  it: { "indicative.present": "present", "indicative.passato_prossimo": "past", "indicative.imperfect": "imperfect",
    "indicative.future": "future", "conditional.present": "conditional", "imperative.present": "imperative",
    "indicative.present_progressive": "progressive", "indicative.past_progressive": "was",
    "indicative.trapassato_prossimo": "had", "subjunctive.present": "sub", "subjunctive.imperfect": "subi",
    "indicative.passato_remoto": "remote", "conditional.past": "wouldhave", "subjunctive.past": "subp", "subjunctive.trapassato": "subpq" },
  tr: { "indicative.present_continuous": "present", "indicative.past_definite": "past", "indicative.aorist": "aorist",
    "indicative.future": "future", "imperative.present": "command", "optative.present": "let", "potential.aorist": "can",
    "necessitative.present": "must", "indicative.evidential_past": "heard", "conditional.aorist": "if",
    "indicative.past_continuous": "was", "indicative.past_perfect": "had", "indicative.past_habitual": "would", "conditional.past_hypothetical": "ifhad",
    "indicative.future_in_past": "planned", "necessitative.past": "shouldhave" },
};
async function compare(data) {
  const index = await readJson("index.json"), problems = [];
  let same = 0;
  for (const entry of index.topics.filter(topic => topic.status === "ready")) {
    const topic = await readJson(entry.file);
    for (const verb of topic.verb_application?.verbs || []) for (const form of verb.forms || []) {
      const match = /^(.+)\.([123](?:sg|pl))\.(\w+)$/u.exec(form.form_key || "");
      const tense = match && LESSON_TENSE[entry.language]?.[match[1]];
      if (!tense || (entry.language === "it" && match[3] !== "affirmative")) continue;
      const id = match[3] === "affirmative" ? tense : `${tense}-${match[3]}`;
      const mine = data.languages[entry.language].verbs.find(v => v.lemma === verb.lemma)?.forms[id];
      if (!mine) continue;
      const right = mine[PERSONS.indexOf(match[2])].split("|"), taught = form.surface.toLocaleLowerCase(entry.language);
      if (right.includes(taught)) same++;
      else problems.push(`${entry.id}: ${verb.lemma} ${form.form_key}: the lesson has ${form.surface}, this makes ${right.join(" or ")}`);
    }
  }
  for (const [language, set] of Object.entries(data.languages)) {
    for (const [lesson, [tenses, which]] of Object.entries(set.lessons)) {
      if (!index.topics.some(topic => topic.id === lesson)) problems.push(`no lesson ${lesson}`);
      for (const id of tenses.split(",")) if (!set.tenses.some(tense => tense.id === id)) problems.push(`${lesson}: no tense ${id}`);
      for (const name of which.split(",").filter(Boolean))
        if (!set.verbs.some(verb => verb.lemma === name || verb.group === name)) problems.push(`${lesson}: no verb ${name}`);
    }
    if (new Set(set.verbs.map(verb => verb.lemma)).size !== set.verbs.length) problems.push(`${language}: a verb twice`);
  }
  return { same, problems };
}

const data = build();
const { same, problems } = await compare(data);
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
const text = JSON.stringify(data) + "\n", file = path.join(root, "grammar", "conjugation.json");
const count = Object.entries(data.languages).map(([language, set]) => `${language}: ${set.verbs.length} verbs, ` +
  `${set.verbs.reduce((n, verb) => n + Object.values(verb.forms).flat().filter(Boolean).length, 0)} forms`).join("; ");
if (process.argv.includes("--check")) {
  const now = await readFile(file, "utf8").catch(() => "");
  if (now !== text) { console.error("grammar/conjugation.json is out of date: run node prepare-conjugation.mjs"); process.exit(1); }
  console.log(`conjugation.json is up to date (${count}; ${same} forms agree with the lessons)`);
} else {
  await writeFile(file, text);
  console.log(`${count}; ${same} forms agree with the lessons; ${Math.round(text.length / 1024)} KB`);
}
