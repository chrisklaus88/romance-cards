#!/usr/bin/env node
// Vocabulary pipeline: frequency list + Wiktionary translations -> candidate words -> drafted batch -> checks -> words.json.
//
//   node tools/vocab/vocab.mjs candidates [--count 260] [--out tools/vocab/batches/002.candidates.json]
//   node tools/vocab/vocab.mjs check tools/vocab/batches/002.json
//   node tools/vocab/vocab.mjs merge tools/vocab/batches/002.json
//   node tools/vocab/vocab.mjs ranks            # fill in `rank` for existing words that lack one
//
// Sources (both CC BY-SA 4.0): English frequency list from OpenSubtitles 2018 (github.com/hermitdave/FrequencyWords)
// and translation tables from English Wiktionary (en.wiktionary.org). Downloads are cached in tools/vocab/cache/.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const WORDS_FILE = path.join(ROOT, 'app/words.json');
const CACHE = path.join(HERE, 'cache');
const WIKT_CACHE = path.join(CACHE, 'wikt');
const FREQ_FILE = path.join(CACHE, 'en_50k.txt');
const FREQ_URL = 'https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/en/en_50k.txt';
const UA = 'romance-cards-vocab/1.0 (personal flashcard app; polite single-threaded fetches)';

export const LANGS = ['es', 'it', 'fr', 'pt'];
const CAT_FOR_POS = { Noun: 'nouns', Verb: 'verbs', Adjective: 'adjectives' };
const POS_FOR_CAT = { nouns: 'Noun', verbs: 'Verb', adjectives: 'Adjective' };
const ALL_POS = 'Noun|Verb|Adjective|Adverb|Pronoun|Preposition|Conjunction|Interjection|Determiner|Article|Particle|Numeral|Proper noun|Contraction|Phrase|Prefix|Suffix|Prepositional phrase|Proverb';
export const TOPICS = ['family', 'food', 'fruit', 'vegetables', 'drinks', 'work', 'clothing', 'colors', 'weather', 'animals', 'body', 'home', 'travel'];

/* ---------------- helpers ---------------- */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const readJSON = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const lc = (s) => s.toLocaleLowerCase();

/** "the house" / "to go (somewhere)" / "a lot" -> "house" / "go" / "lot" */
export function headword(en) {
  return lc(en).replace(/\(.*?\)/g, '').replace(/^(the|to|a|an) /, '').trim();
}

/** Strips a leading article: "l'acqua" -> "acqua", "la casa" -> "casa". */
export function stripArticle(s, lang) {
  const m = ARTICLE_RE[lang].exec(s);
  return m ? s.slice(m[0].length) : s;
}
const ARTICLE_RE = {
  es: /^(el|la|los|las) /i,
  it: /^((il|lo|la|i|gli|le) |l['’])/i,
  fr: /^((le|la|les) |l['’])/i,
  pt: /^(o|a|os|as) /i
};
/** Gender an article implies: 'm', 'f' or null (ambiguous, e.g. French/Italian l'). */
export function articleGender(s, lang) {
  const a = lc(s.split(/[ '’]/)[0]);
  const table = {
    es: { el: 'm', los: 'm', la: 'f', las: 'f' },
    it: { il: 'm', lo: 'm', i: 'm', gli: 'm', la: 'f', le: 'f' },
    fr: { le: 'm', la: 'f' },
    pt: { o: 'm', os: 'm', a: 'f', as: 'f' }
  }[lang];
  return table[a] || null;
}

/* ---------------- downloads ---------------- */
async function fetchText(url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await fetch(url, { headers: { 'User-Agent': UA } });
    if (r.status === 404) return null;
    if (r.ok) return r.text();
    await sleep(2000 * (attempt + 1));
  }
  throw new Error('fetch failed: ' + url);
}

async function frequencyList() {
  if (!fs.existsSync(FREQ_FILE)) {
    fs.mkdirSync(CACHE, { recursive: true });
    fs.writeFileSync(FREQ_FILE, await fetchText(FREQ_URL));
  }
  return fs.readFileSync(FREQ_FILE, 'utf8').split('\n').map((l) => l.split(' ')[0]).filter(Boolean);
}

/** Raw wikitext of a Wiktionary page (cached; '' if the page doesn't exist). */
export async function wikitext(title) {
  fs.mkdirSync(WIKT_CACHE, { recursive: true });
  const file = path.join(WIKT_CACHE, encodeURIComponent(title).replace(/%2F/g, '__') + '.txt');
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8');
  await sleep(150);
  const text = (await fetchText('https://en.wiktionary.org/w/index.php?action=raw&title=' + encodeURIComponent(title))) || '';
  fs.writeFileSync(file, text);
  return text;
}

/* ---------------- Wiktionary parsing ---------------- */
function englishSection(text) {
  const i = text.indexOf('\n==English==') >= 0 ? text.indexOf('\n==English==') : (text.startsWith('==English==') ? 0 : -1);
  if (i < 0) return '';
  const rest = text.slice(i + 1);
  const next = rest.slice(12).search(/\n==[^=]/);
  return next < 0 ? rest : rest.slice(0, next + 12);
}

/** Splits a section into POS blocks: [{pos, body}] in page order. */
function posBlocks(section) {
  const re = new RegExp('^(={3,5})(' + ALL_POS + ')(?: \\d+)?\\1\\s*$', 'gm');
  const heads = [...section.matchAll(re)];
  return heads.map((m, i) => {
    let body = section.slice(m.index + m[0].length, i + 1 < heads.length ? heads[i + 1].index : section.length);
    const ety = body.search(/^===\s*Etymology/m);
    if (ety >= 0) body = body.slice(0, ety);
    return { pos: m[2], body };
  });
}

const INFLECTION = /\{\{\s*(?:[a-z-]+ )?(?:[a-z-]+ )*of\s*\||\{\{(?:inflection|plural|en-past|en-ing form|en-third-person singular|en-simple past|past participle|present participle|alternative form|alternative spelling|obsolete form|misspelling|abbreviation|initialism|clipping|en-archaic|en-comparative|en-superlative) of/i;

function cleanDef(line) {
  return line.replace(/^#\s*/, '')
    .replace(/\{\{(?:lb|lbl|label)\|en\|([^}]*)\}\}/g, (_, x) => '(' + x.split('|').filter((p) => p !== '_' && !p.includes('=')).join(', ') + ')')
    .replace(/\{\{(?:gloss|gl)\|([^}]*)\}\}/g, '($1)')
    .replace(/\{\{(?:l|m)\|en\|([^|}]*)[^}]*\}\}/g, '$1')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/'''?/g, '')
    .replace(/\s+/g, ' ').trim();
}

/** Translation tables in a block of wikitext: [{gloss, es:[{w,g}], it, fr, pt}] */
export function parseTranslations(text) {
  const out = [];
  const parts = text.split(/\{\{trans-top(?:-see|-also)?\|/).slice(1);
  for (const p of parts) {
    const end = p.indexOf('{{trans-bottom}}');
    const block = end >= 0 ? p.slice(0, end) : p;
    const gloss = block.slice(0, block.indexOf('}}')).split('|').filter((x) => !x.includes('='))[0] || '';
    const sense = { gloss: cleanDef(gloss) };
    for (const l of LANGS) sense[l] = [];
    const re = /\{\{(?:t|t\+|tt|tt\+|t-check|t\+check)\|(es|it|fr|pt)\|([^|}]+)((?:\|[^}]*)?)\}\}/g;
    for (const m of block.matchAll(re)) {
      const params = m[3].split('|').filter(Boolean);
      const g = params.filter((x) => /^(m|f|n|c|m-p|f-p|m-s|f-s|mf|m-f|p|g=.*)$/.test(x)).map((x) => x.replace(/^g=/, ''));
      const w = m[2].replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').trim();
      if (w && !sense[m[1]].some((x) => x.w === w)) sense[m[1]].push({ w, g: g.join(',') || null });
    }
    if (LANGS.some((l) => sense[l].length)) out.push(sense);
  }
  return out;
}

/** Everything the drafting step needs about one English word, or null if it's not a usable noun/verb/adjective. */
export async function lookup(word) {
  const sec = englishSection(await wikitext(word));
  if (!sec) return null;
  const blocks = posBlocks(sec);
  if (!blocks.length) return null;
  const result = [];
  let subpage = null;
  for (const b of blocks) {
    if (!CAT_FOR_POS[b.pos]) continue;
    const defs = b.body.split('\n').filter((l) => /^#\s/.test(l));
    const lemmaDefs = defs.filter((l) => !INFLECTION.test(l));
    if (!lemmaDefs.length) continue; // only "plural of", "past tense of", ...
    let senses = parseTranslations(b.body);
    if (/\{\{see translation subpage/.test(b.body)) {
      if (subpage === null) subpage = englishSection(await wikitext(word + '/translations'));
      const own = posBlocks(subpage).filter((x) => x.pos === b.pos);
      senses = senses.concat(own.flatMap((x) => parseTranslations(x.body)));
    }
    senses = senses.filter((s) => LANGS.every((l) => s[l].length)).slice(0, 5);
    if (!senses.length) continue;
    for (const s of senses) for (const l of LANGS) s[l] = s[l].slice(0, 5);
    result.push({ pos: b.pos, cat: CAT_FOR_POS[b.pos], defs: lemmaDefs.slice(0, 4).map(cleanDef).filter(Boolean), senses });
  }
  // A word whose first listed part of speech is a pronoun, preposition, etc. is mostly a function word.
  if (!result.length || !CAT_FOR_POS[blocks[0].pos]) return null;
  return result;
}

/* ---------------- commands ---------------- */
function existingKeys(words) {
  return new Set(words.flatMap((w) => [w.id, headword(w.en)]));
}

async function cmdCandidates(args) {
  const count = Number(opt(args, '--count', 260));
  const words = readJSON(WORDS_FILE);
  const have = existingKeys(words);
  const haveRank = new Set(words.map((w) => w.rank).filter(Boolean)); // covered under another English form, e.g. wake -> "to wake up"
  const out = opt(args, '--out', path.join(HERE, 'batches', String(nextBatchNo()).padStart(3, '0') + '.candidates.json'));
  const skipFile = path.join(HERE, 'skipped.txt'); // words a reviewer rejected; never offered again
  const skipped = new Set(fs.existsSync(skipFile) ? fs.readFileSync(skipFile, 'utf8').split(/\s+/).filter(Boolean) : []);
  const freq = await frequencyList();
  const found = [];
  for (let i = 0; i < freq.length && found.length < count; i++) {
    const w = freq[i];
    if (!/^[a-z]{2,}$/.test(w) || have.has(w) || skipped.has(w) || haveRank.has(i + 1)) continue;
    const info = await lookup(w);
    if (info) {
      found.push({ word: w, rank: i + 1, pos: info });
      process.stderr.write(`\r${found.length}/${count} candidates (rank ${i + 1}: ${w})          `);
    }
  }
  process.stderr.write('\n');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(found, null, 1));
  console.log(`Wrote ${found.length} candidates to ${path.relative(ROOT, out)}`);
}

function nextBatchNo() {
  const dir = path.join(HERE, 'batches');
  const nums = fs.existsSync(dir) ? fs.readdirSync(dir).map((f) => parseInt(f, 10)).filter(Number.isInteger) : [];
  return nums.length ? Math.max(...nums) + (fs.existsSync(path.join(dir, String(Math.max(...nums)).padStart(3, '0') + '.json')) ? 1 : 0) : 1;
}

/** Validates drafted entries. Returns {errors, warnings} (arrays of strings). */
export async function checkEntries(entries, words, { wiktionary = true } = {}) {
  const errors = [], warnings = [];
  const ids = new Set(words.map((w) => w.id));
  const heads = new Map(words.map((w) => [headword(w.en) + '|' + w.cat, w.id]));
  const seen = new Set();
  for (const [i, e] of entries.entries()) {
    const at = `#${i + 1} ${e && e.id}`;
    const err = (m) => errors.push(`${at}: ${m}`), warn = (m) => warnings.push(`${at}: ${m}`);
    if (!e || typeof e.id !== 'string' || !/^[a-z0-9_]+$/.test(e.id)) { err('id must be snake_case'); continue; }
    if (ids.has(e.id) || seen.has(e.id)) err('duplicate id');
    seen.add(e.id);
    if (!POS_FOR_CAT[e.cat]) err('cat must be nouns, verbs or adjectives');
    if (typeof e.en !== 'string' || !e.en.trim()) err('missing en');
    if (heads.has(headword(e.en || '') + '|' + e.cat)) warn(`same English as existing "${heads.get(headword(e.en) + '|' + e.cat)}"`);
    if (e.rank != null && !(Number.isInteger(e.rank) && e.rank > 0)) err('rank must be a positive integer');
    if (e.topics != null && (!Array.isArray(e.topics) || !e.topics.length || e.topics.some((t) => !TOPICS.includes(t)))) err('topics must be a non-empty list of ' + TOPICS.join('/'));
    if (e.note != null && (typeof e.note !== 'string' || !e.note.trim())) err('note must be a non-empty string');
    const extra = Object.keys(e).filter((k) => !['id', 'cat', 'en', 'rank', 'topics', 'note', ...LANGS].includes(k));
    if (extra.length) err('unknown fields: ' + extra.join(', '));
    for (const l of LANGS) {
      const a = e[l];
      if (!Array.isArray(a) || !a.length || a.some((x) => typeof x !== 'string' || !x.trim() || x !== x.trim())) { err(`${l} must be a non-empty list of trimmed strings`); continue; }
      if (new Set(a).size !== a.length) err(`${l} has duplicates`);
      if (e.cat === 'nouns') {
        for (const x of a) if (!ARTICLE_RE[l].test(x)) err(`${l} "${x}" needs an article`);
      } else if (e.cat === 'adjectives' && a.some((x) => ARTICLE_RE[l].test(x) && x.includes(' '))) {
        warn(`${l} adjective looks like it has an article`);
      }
    }
    if (e.cat === 'verbs') {
      if (!/^to /.test(e.en || '')) err('verb en must start with "to "');
      const inf = { es: /(ar|er|ir|ír)(se)?$/, it: /(are|ere|ire|rre)$|(arsi|ersi|irsi|rsi)$/, fr: /(er|ir|re|oir)$/, pt: /(ar|er|ir|or|ôr)(-se)?$/ };
      for (const l of LANGS) if (Array.isArray(e[l]) && !inf[l].test(e[l][0].split(' ').pop())) warn(`${l} "${e[l][0]}" doesn't look like an infinitive`);
    }
    if (e.cat === 'nouns' && !/^the /.test(e.en || '')) warn('noun en usually starts with "the "');

    if (!wiktionary || !POS_FOR_CAT[e.cat] || errors.some((m) => m.startsWith(at))) continue;
    const info = await lookup(headword(e.en));
    const pos = info && info.filter((p) => p.pos === POS_FOR_CAT[e.cat]);
    if (!pos || !pos.length) { warn('no Wiktionary translations to compare against'); continue; }
    for (const l of LANGS) {
      const primary = e[l][0];
      const bare = lc(e.cat === 'nouns' ? stripArticle(primary, l) : primary);
      const hits = pos.flatMap((p) => p.senses.flatMap((s) => s[l])).filter((t) => lc(t.w) === bare || lc(t.w).replace(/^(se |s')/, '') === bare.replace(/^(se |s')/, ''));
      if (!hits.length) { warn(`${l} "${primary}" isn't among Wiktionary's translations`); continue; }
      if (e.cat === 'nouns') {
        const want = articleGender(primary, l);
        const genders = hits.map((t) => t.g || '').join(',');
        if (want && genders && !genders.split(/[,-]/).includes(want) && !/mf|m-f|by sense/.test(genders)) warn(`${l} "${primary}": article says ${want}, Wiktionary says ${genders}`);
      }
    }
  }
  return { errors, warnings };
}

async function cmdCheck(args, { quiet = false } = {}) {
  const file = args[0];
  if (!file) throw new Error('usage: check <batch.json>');
  const entries = readJSON(file);
  const { errors, warnings } = await checkEntries(entries, readJSON(WORDS_FILE));
  if (!quiet || errors.length) {
    for (const m of errors) console.log('ERROR   ' + m);
    for (const m of warnings) console.log('warning ' + m);
  }
  console.log(`${entries.length} entries: ${errors.length} errors, ${warnings.length} warnings`);
  return errors.length === 0;
}

async function cmdMerge(args) {
  if (!(await cmdCheck(args, { quiet: true }))) { process.exitCode = 1; console.log('Not merged: fix the errors first.'); return; }
  const words = readJSON(WORDS_FILE);
  const all = words.concat(readJSON(args[0]));
  writeWords(all);
  console.log(`Merged: ${words.length} -> ${all.length} words`);
}

async function cmdRanks() {
  const freq = await frequencyList();
  const rank = new Map(freq.map((w, i) => [w, i + 1]).reverse());
  const words = readJSON(WORDS_FILE);
  let n = 0;
  for (const w of words) {
    if (w.rank != null || !['nouns', 'verbs', 'adjectives'].includes(w.cat)) continue;
    const h = headword(w.en);
    if (/^[a-z]+$/.test(h) && rank.has(h)) { w.rank = rank.get(h); n++; }
  }
  writeWords(words);
  console.log(`Added a rank to ${n} existing words`);
}

/** One entry per line, keys in a fixed order, to keep diffs readable. */
function writeWords(words) {
  const order = ['id', 'cat', 'en', ...LANGS, 'note', 'topics', 'rank'];
  const lines = words.map((w) => JSON.stringify(Object.fromEntries(order.filter((k) => w[k] !== undefined).map((k) => [k, w[k]]))));
  fs.writeFileSync(WORDS_FILE, '[\n' + lines.join(',\n') + '\n]\n');
}

function opt(args, name, dflt) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : dflt;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, ...args] = process.argv.slice(2);
  const run = { candidates: cmdCandidates, check: cmdCheck, merge: cmdMerge, ranks: cmdRanks }[cmd];
  if (!run) { console.log('usage: vocab.mjs candidates|check|merge|ranks  (see the top of this file)'); process.exit(1); }
  run(args).then((ok) => { if (ok === false) process.exitCode = 1; }).catch((e) => { console.error(e.message); process.exit(1); });
}
