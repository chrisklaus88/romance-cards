/* Romance Cards — vanilla JS single-page app */
'use strict';

/* ---------------- constants ---------------- */
const LANGS = ['es', 'it', 'fr', 'pt'];
const LANG_NAME = { es: 'Spanish', it: 'Italian', fr: 'French', pt: 'Portuguese' };
// Portuguese content is Brazilian, hence the Brazilian flag
const FLAG = { es: '\u{1F1EA}\u{1F1F8}', it: '\u{1F1EE}\u{1F1F9}', fr: '\u{1F1EB}\u{1F1F7}', pt: '\u{1F1E7}\u{1F1F7}' };
const TTS_CODE = { es: 'es-ES', it: 'it-IT', fr: 'fr-FR', pt: 'pt-BR', en: 'en-US' };
const CATS = ['phrases', 'nouns', 'verbs', 'adjectives', 'numbers', 'days_months', 'conjugation'];
const TOPICS = ['family', 'food', 'fruit', 'vegetables', 'drinks', 'work', 'clothing', 'colors', 'weather', 'animals', 'body', 'home', 'travel'];
const TOPIC_NAME = {
  family: 'Family', food: 'Food & meals', fruit: 'Fruit', vegetables: 'Vegetables', drinks: 'Drinks',
  work: 'Jobs & work', clothing: 'Clothing', colors: 'Colors', weather: 'Weather & seasons', animals: 'Animals',
  body: 'Body & health', home: 'House & home', travel: 'City & travel'
};
const CAT_NAME = {
  phrases: 'Phrases', nouns: 'Nouns', verbs: 'Verbs', adjectives: 'Adjectives',
  numbers: 'Numbers', days_months: 'Days & months', conjugation: 'Conjugation (be / have / go)'
};
const ACCENTS = {
  es: ['á', 'é', 'í', 'ó', 'ú', 'ñ', 'ü', '¿', '¡'],
  it: ['à', 'è', 'é', 'ì', 'ò', 'ù'],
  fr: ['à', 'â', 'ç', 'é', 'è', 'ê', 'ë', 'î', 'ï', 'ô', 'û', 'ù', 'ü', 'œ'],
  pt: ['á', 'â', 'ã', 'à', 'ç', 'é', 'ê', 'í', 'ó', 'ô', 'õ', 'ú']
};
const ARTICLES = {
  es: ['el', 'la', 'los', 'las'],
  it: ['il', 'lo', 'la', 'i', 'gli', 'le', "l'"],
  fr: ['le', 'la', 'les', "l'"],
  pt: ['o', 'a', 'os', 'as']
};

/* ---------------- grading (pure; also exported for tests) ---------------- */
function norm(s) {
  return String(s)
    .normalize('NFC')
    .toLowerCase()
    .replace(/[‘’ʼ`´]/g, "'")
    .replace(/[  ]/g, ' ')
    .replace(/[,;:…]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[¿¡\s]+/, '')
    .replace(/[\s.!?]+$/, '')
    .trim();
}
function stripAccents(s) {
  return s.replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC');
}
function splitArticle(s, lang) {
  for (const a of ARTICLES[lang] || []) {
    if (a.endsWith("'")) {
      if (s.startsWith(a) && s.length > a.length) return { art: a, core: s.slice(a.length).trim() };
    } else if (s.startsWith(a + ' ') && s.length > a.length + 1) {
      return { art: a, core: s.slice(a.length + 1) };
    }
  }
  return { art: null, core: s };
}
/**
 * Returns { result: 'correct' | 'accent' | 'gender' | 'wrong', expected }
 * expected = the answer string most relevant for feedback.
 */
function grade(input, answers, lang, isNoun) {
  const u = norm(input);
  const primary = answers[0];
  if (!u) return { result: 'wrong', expected: primary };
  const A = answers.map(a => ({ raw: a, n: norm(a) }));
  // 1. exact
  for (const a of A) if (a.n === u) return { result: 'correct', expected: a.raw };
  const us = splitArticle(u, lang);
  // 2. nouns: correct without article
  if (isNoun && us.art === null) {
    for (const a of A) { const as = splitArticle(a.n, lang); if (as.art && as.core === u) return { result: 'correct', expected: a.raw }; }
  }
  // 3. accent error (letters right, diacritics wrong)
  const uS = stripAccents(u);
  for (const a of A) if (stripAccents(a.n) === uS) return { result: 'accent', expected: a.raw };
  if (isNoun && us.art === null) {
    for (const a of A) {
      const as = splitArticle(a.n, lang);
      if (as.art && stripAccents(as.core) === uS) return { result: 'accent', expected: a.raw };
    }
  }
  // 4. wrong article
  if (isNoun && us.art !== null) {
    for (const a of A) {
      const as = splitArticle(a.n, lang);
      if (as.art && as.art !== us.art && stripAccents(as.core) === stripAccents(us.core)) return { result: 'gender', expected: a.raw };
    }
  }
  return { result: 'wrong', expected: primary };
}

/** Keeps only the note segments ("xx: …", split on " · ") relevant to the given languages. */
function noteFor(note, langs) {
  if (!note) return '';
  return note.split(' · ').filter(seg => {
    const m = seg.match(/^([a-z]{2}(?:-[A-Z]{2})?(?:\/[a-z]{2}(?:-[A-Z]{2})?)*):\s/);
    if (!m) return true;
    return m[1].split('/').some(code => langs.includes(code.slice(0, 2)));
  }).join(' · ');
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { norm, stripAccents, splitArticle, grade, noteFor };
}

/* ---------------- everything below runs in the browser only ---------------- */
if (typeof window !== 'undefined') (function () {

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------------- storage ---------------- */
function load(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage full / blocked */ }
}

const DEFAULT_SETTINGS = {
  langs: LANGS.slice(),
  cats: CATS.slice(),
  speakAnswer: false,
  practice: { lang: 'it', mode: 'mc', len: 20 },
  guideLang: 'it',
  set: { topic: 'all', type: 'all', level: 'all' },
  notif: { on: false, everyHours: 2, startHour: 8, endHour: 21, replace: true },
  pendingSync: false
};
const settings = Object.assign({}, DEFAULT_SETTINGS, load('rc.settings', {}));
settings.practice = Object.assign({}, DEFAULT_SETTINGS.practice, settings.practice);
settings.set = Object.assign({}, DEFAULT_SETTINGS.set, settings.set);
settings.notif = Object.assign({}, DEFAULT_SETTINGS.notif, settings.notif);
settings.langs = LANGS.filter(l => (settings.langs || []).includes(l));
if (!settings.langs.length) settings.langs = LANGS.slice();
settings.cats = CATS.filter(c => (settings.cats || []).includes(c));
if (!settings.cats.length) settings.cats = CATS.slice();
const saveSettings = () => save('rc.settings', settings);

let progress = load('rc.progress', {});
const saveProgress = () => save('rc.progress', progress);
const pkey = (id, lang) => id + '|' + lang;
const getP = (id, lang) => progress[pkey(id, lang)] || { n: 0, c: 0, b: 0, t: 0 };
function record(id, lang, ok) {
  const p = Object.assign({}, getP(id, lang));
  p.n++; if (ok) p.c++;
  p.b = ok ? Math.min(4, p.b + 1) : 0;
  p.t = Date.now();
  progress[pkey(id, lang)] = p;
  saveProgress();
}

/* ---------------- data ---------------- */
let WORDS = [];
let BY_ID = {};
const pool = () => WORDS.filter(w => settings.cats.includes(w.cat));
/* The practice set chosen in Practice / Review: a topic, a word type and/or a frequency level.
   With no topic or type chosen, the category checkboxes in Settings apply.
   `rank` is the English word's position in a frequency list; words without one
   (phrases, numbers, …) are basics and belong to every level. */
const LEVELS = [500, 1000, 2000, 5000];
function matchesSet(w, topic, type, level = 'all') {
  const typeOk = type !== 'all' ? w.cat === type : (topic !== 'all' || settings.cats.includes(w.cat));
  const levelOk = level === 'all' || w.rank == null || w.rank <= Number(level);
  return typeOk && levelOk && (topic === 'all' || (w.topics || []).includes(topic));
}
const setPool = () => WORDS.filter(w => matchesSet(w, settings.set.topic, settings.set.type, settings.set.level));
function setLabel() {
  const s = settings.set, parts = [];
  if (s.topic !== 'all') parts.push(TOPIC_NAME[s.topic]);
  if (s.type !== 'all') parts.push(CAT_NAME[s.type]);
  if (s.level !== 'all') parts.push('Top ' + Number(s.level).toLocaleString('en-US'));
  return parts.join(' · ');
}
/** Fills the topic, word-type and level <select>s (with word counts) and wires them to settings.set. */
function renderSetPickers(topicSel, typeSel, levelSel, onChange) {
  const s = settings.set;
  const fill = (sel, items, current, count) => {
    sel.textContent = '';
    for (const [val, label] of items) {
      const n = count(val);
      const o = el('option', '', label + ' (' + n + ')');
      o.value = val;
      if (!n && val !== current) o.disabled = true;
      sel.append(o);
    }
    sel.value = current;
  };
  fill(topicSel, [['all', 'All topics']].concat(TOPICS.map(t => [t, TOPIC_NAME[t]])), s.topic,
       t => WORDS.filter(w => matchesSet(w, t, s.type, s.level)).length);
  fill(typeSel, [['all', 'All types']].concat(CATS.map(c => [c, CAT_NAME[c]])), s.type,
       c => WORDS.filter(w => matchesSet(w, s.topic, c, s.level)).length);
  fill(levelSel, [['all', 'All words']].concat(LEVELS.map(n => [String(n), 'Most common ' + n.toLocaleString('en-US')])), String(s.level),
       v => WORDS.filter(w => matchesSet(w, s.topic, s.type, v)).length);
  topicSel.onchange = () => { s.topic = topicSel.value; saveSettings(); onChange(); };
  typeSel.onchange = () => { s.type = typeSel.value; saveSettings(); onChange(); };
  levelSel.onchange = () => { s.level = levelSel.value; saveSettings(); onChange(); };
}

/* ---------------- speech ---------------- */
let voices = [];
function refreshVoices() { try { voices = speechSynthesis.getVoices(); } catch (e) { voices = []; } }
if ('speechSynthesis' in window) { refreshVoices(); speechSynthesis.onvoiceschanged = refreshVoices; }
// Apple's novelty voices (listed first on iPhones) often stay silent when not downloaded; prefer the standard ones.
const NOVELTY_VOICE = /^(Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Albert|Fred|Junior|Kathy|Ralph)\b/i;
const PREFERRED_VOICE = { es: /^(Mónica|Monica|Paulina|Jorge|Juan|Marisol)\b/, it: /^(Alice|Federica|Luca|Paola)\b/, fr: /^(Thomas|Amélie|Amelie|Audrey|Aurélie|Marie)\b/, pt: /^(Luciana|Felipe|Fernanda)\b/ };
/** Best installed voice for a language, or null to let the system choose by u.lang. */
function pickVoice(lang) {
  const code = TTS_CODE[lang];
  const ok = voices.filter(v => v.lang && v.lang.toLowerCase().startsWith(lang) && !NOVELTY_VOICE.test(v.name));
  const exact = ok.filter(v => v.lang.replace('_', '-') === code);
  return exact.find(v => PREFERRED_VOICE[lang].test(v.name)) || exact.find(v => v.localService) || exact[0] ||
         ok.find(v => PREFERRED_VOICE[lang].test(v.name)) || ok[0] || null;
}
let currentUtterance = null; // keep a reference: WebKit can garbage-collect a queued utterance and drop it silently
/**
 * Speaks `text` in `lang`. `report(msg)` (optional) receives progress for the speech test in Settings.
 * If iOS doesn't start speaking within 1.5 s (a stuck engine, or a chosen voice that isn't installed),
 * it resets the engine and tries once more with the system's default voice for the language.
 */
function speak(text, lang, report = () => {}) {
  try {
    if (!('speechSynthesis' in window)) { report('This browser has no speech support.'); return; }
    const synth = window.speechSynthesis;
    if (!voices.length) refreshVoices(); // iOS often fills the list late
    const code = TTS_CODE[lang];
    const v = pickVoice(lang);
    let started = false;
    const say = (voice) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = code;
      if (voice) u.voice = voice;
      u.rate = 0.95;
      u.volume = 1;
      u.onstart = () => { started = true; report('Speaking with ' + (voice ? voice.name : 'the default ' + LANG_NAME[lang] + ' voice') + '…'); };
      u.onend = () => report('Finished. If you heard nothing, check silent mode and the volume.');
      u.onerror = (e) => { if (e.error !== 'interrupted' && e.error !== 'canceled') report('Speech error: ' + e.error); };
      currentUtterance = u;
      synth.speak(u);
    };
    // Safari's Audio Session API: "playback" audio isn't muted by the silent switch ("ambient" is)
    try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) {}
    // iOS Safari can silently drop an utterance queued right after cancel(), so only cancel when needed
    if (synth.speaking || synth.pending) synth.cancel();
    if (synth.paused) synth.resume();
    report(v ? 'Asking the device to speak (voice: ' + v.name + ')…' : 'No ' + LANG_NAME[lang] + ' voice listed; asking for the default…');
    say(v);
    setTimeout(() => {
      if (started) return;
      report('No response — resetting speech and trying the default voice…');
      synth.cancel();
      say(null);
      setTimeout(() => { if (!started) report('Still no response: the device did not start speaking.'); }, 2500);
    }, 1500);
  } catch (e) { report('Speech failed: ' + e.message); }
}
// Returning from the background can leave iOS's speech engine stuck "speaking"; reset it.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !('speechSynthesis' in window)) return;
  try { if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel(); refreshVoices(); } catch (e) {}
});
function speakBtn(text, lang) {
  const b = el('button', 'speak', '🔊');
  b.type = 'button';
  b.setAttribute('aria-label', 'Speak ' + LANG_NAME[lang]);
  b.addEventListener('click', (e) => { e.stopPropagation(); speak(text, lang); });
  return b;
}
const tag = (lang) => { const s = el('span', 'lang-label'); s.append(el('span', 'flag', FLAG[lang]), el('span', 'tag ' + lang, lang.toUpperCase())); return s; };

/* ---------------- router ---------------- */
let current = null;
function show(name) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === 's-' + name));
  current = name;
  window.scrollTo(0, 0);
}
function go(hash) { if (location.hash === '#' + hash) route(); else location.hash = hash; }
function route() {
  clearTimeout(quiz.timer);
  const h = location.hash.replace(/^#/, '');
  const [name, arg] = h.split('/');
  switch (name) {
    case 'review': startReview(arg ? decodeURIComponent(arg) : null); break;
    case 'practice': renderSetup(); show('practice'); break;
    case 'quiz': if (quiz.items) show('quiz'); else go('practice'); break;
    case 'results': if (quiz.items) show('results'); else go('home'); break;
    case 'settings': renderSettings(); show('settings'); break;
    case 'guide': renderGuide(); show('guide'); break;
    default: renderHome(); show('home');
  }
}
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-go]');
  if (t) { e.preventDefault(); go(t.dataset.go); }
});

/* ---------------- home ---------------- */
function renderHome() {
  const p = pool();
  const stats = $('home-stats');
  stats.textContent = '';
  for (const l of settings.langs) {
    const m = p.filter(w => getP(w.id, l).b >= 3).length;
    const s = el('span');
    s.append(tag(l), ' ' + m + ' / ' + p.length + ' mastered');
    stats.append(s);
  }
}

/* ---------------- review ---------------- */
const rv = { deck: [], i: 0, revealed: false };
function startReview(id) {
  renderSetPickers($('rv-topic'), $('rv-type'), $('rv-level'), () => startReview(null));
  let deck = shuffle(setPool());
  if (id && BY_ID[id]) {
    deck = [BY_ID[id]].concat(deck.filter(w => w.id !== id));
  }
  if (id && BY_ID[id] && !deck.length) deck = [BY_ID[id]];
  rv.deck = deck; rv.i = 0;
  renderCard(!!(id && BY_ID[id]));
  show('review');
}
function renderCard(revealed) {
  const w = rv.deck[rv.i];
  rv.revealed = revealed;
  $('rv-counter').textContent = rv.deck.length ? (rv.i + 1) + ' / ' + rv.deck.length : '';
  $('rv-prompt').textContent = w ? w.en : 'No cards in this set — pick another topic or word type.';
  const ans = $('rv-answers'); ans.textContent = '';
  const note = $('rv-note');
  $('rv-hint').classList.toggle('hidden', revealed || !w);
  note.classList.add('hidden');
  if (!w || !revealed) return;
  for (const l of settings.langs) {
    const row = el('div', 'ans-row');
    const words = el('div', 'words');
    words.append(el('div', 'main', w[l][0]));
    if (w[l].length > 1) words.append(el('div', 'alts', w[l].slice(1).join(' · ')));
    const dot = el('span', 'dot' + (getP(w.id, l).b >= 3 ? '' : ' off'));
    dot.title = getP(w.id, l).b >= 3 ? 'Mastered' : 'Not mastered yet';
    row.append(tag(l), words, dot, speakBtn(w[l][0], l));
    ans.append(row);
  }
  const nt = noteFor(w.note, settings.langs);
  if (nt) { note.textContent = nt; note.classList.remove('hidden'); }
}
function rvNext() { if (rv.i < rv.deck.length - 1) { rv.i++; renderCard(false); } else { rv.deck = shuffle(rv.deck); rv.i = 0; renderCard(false); } }
function rvBack() { if (rv.i > 0) { rv.i--; renderCard(false); } }
$('rv-card').addEventListener('click', () => { if (!rv.revealed) renderCard(true); });
$('rv-next').addEventListener('click', rvNext);
$('rv-back').addEventListener('click', rvBack);
(function swipe() {
  let x0 = null, y0 = null;
  const card = $('rv-card');
  card.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  card.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      e.preventDefault(); // suppress the tap-to-reveal click
      if (dx < 0) rvNext(); else rvBack();
    }
  });
})();

/* ---------------- practice setup ---------------- */
function segButtons(container, options, value, onPick) {
  container.textContent = '';
  for (const [val, label] of options) {
    const b = el('button', val === value ? 'on' : '', label);
    b.type = 'button';
    b.addEventListener('click', () => { onPick(val); });
    container.append(b);
  }
}
function renderSetup() {
  const pr = settings.practice;
  if (!settings.langs.includes(pr.lang)) pr.lang = settings.langs[0];
  segButtons($('ps-lang'), settings.langs.map(l => [l, FLAG[l] + ' ' + l.toUpperCase()]), pr.lang, v => { pr.lang = v; saveSettings(); renderSetup(); });
  segButtons($('ps-mode'), [['mc', 'Multiple choice'], ['type', 'Typing']], pr.mode, v => { pr.mode = v; saveSettings(); renderSetup(); });
  segButtons($('ps-len'), [[10, '10'], [20, '20'], [50, '50']], pr.len, v => { pr.len = v; saveSettings(); renderSetup(); });
  renderSetPickers($('ps-topic'), $('ps-type'), $('ps-level'), renderSetup);
  const n = setPool().length;
  $('ps-count').textContent = n ? n + ' words in this set' : 'No words in this set — pick another topic, word type or level.';
  $('ps-start').disabled = !n;
  // colour the language buttons
  [...$('ps-lang').children].forEach((b, i) => { if (b.classList.contains('on')) { b.style.background = `var(--${settings.langs[i]})`; b.style.borderColor = `var(--${settings.langs[i]})`; } });
}
$('ps-start').addEventListener('click', () => {
  const pr = settings.practice;
  startQuiz({ lang: pr.lang, mode: pr.mode, len: pr.len, fixed: null });
});

/* ---------------- quiz ---------------- */
const quiz = { items: null, timer: null };

function weightedPick(candidates, lang, exclude) {
  let list = candidates.filter(w => !exclude.has(w.id));
  if (!list.length) list = candidates;
  let total = 0;
  const weights = list.map(w => { const wt = 5 - getP(w.id, lang).b; total += wt; return wt; });
  let r = Math.random() * total;
  for (let i = 0; i < list.length; i++) { r -= weights[i]; if (r < 0) return list[i]; }
  return list[list.length - 1];
}

function startQuiz(opts) {
  const p = setPool();
  if (!opts.fixed && !p.length) { go('settings'); return; }
  Object.assign(quiz, {
    lang: opts.lang, mode: opts.mode, len: opts.fixed ? opts.fixed.length : opts.len,
    fixed: opts.fixed ? shuffle(opts.fixed) : null,
    items: [], used: new Set(), lastId: null, i: -1, score: 0, missed: [], answered: false
  });
  $('qz-tag').textContent = '';
  $('qz-tag').append(tag(quiz.lang));
  $('qz-mc').classList.toggle('hidden', quiz.mode !== 'mc');
  $('qz-type').classList.toggle('hidden', quiz.mode !== 'type');
  if (quiz.mode === 'type') buildAccentRow(quiz.lang);
  show('quiz'); // synchronously, so the input can take focus within the tap (iOS keyboard)
  if (location.hash !== '#quiz') location.hash = 'quiz';
  nextQuestion();
  if (quiz.mode === 'type') $('qz-input').focus();
}

function pickNext() {
  if (quiz.fixed) return quiz.fixed[quiz.i];
  const p = setPool();
  // avoid repeats within the session when possible; never the same item twice in a row
  let exclude = new Set(quiz.used);
  if (p.length - exclude.size <= 0) exclude = new Set();
  if (quiz.lastId) exclude.add(quiz.lastId);
  return weightedPick(p, quiz.lang, exclude);
}

function nextQuestion() {
  clearTimeout(quiz.timer);
  quiz.i++;
  if (quiz.i >= quiz.len) { showResults(); return; }
  const w = pickNext();
  quiz.cur = w; quiz.used.add(w.id); quiz.lastId = w.id; quiz.answered = false;
  $('qz-counter').textContent = (quiz.i + 1) + ' / ' + quiz.len;
  $('qz-progress').style.width = (quiz.i / quiz.len * 100) + '%';
  $('qz-prompt').textContent = w.en;
  $('qz-feedback').textContent = ''; $('qz-feedback').className = 'feedback';
  $('qz-hint').textContent = '';
  if (quiz.mode === 'mc') renderOptions(w); else resetTyping();
}

/* --- multiple choice --- */
function renderOptions(w) {
  const lang = quiz.lang;
  const correct = w[lang][0];
  const seen = new Set([correct.toLowerCase()]);
  const distract = [];
  const tryAdd = (list) => {
    for (const d of shuffle(list)) {
      if (distract.length >= 3) return;
      const t = d[lang][0];
      if (d.id === w.id || seen.has(t.toLowerCase())) continue;
      seen.add(t.toLowerCase()); distract.push(t);
    }
  };
  // prefer distractors of the same type from the same topic, then the same type
  const shared = (x) => (x.topics || []).some(t => (w.topics || []).includes(t));
  tryAdd(WORDS.filter(x => x.cat === w.cat && shared(x)));
  if (distract.length < 3) tryAdd(WORDS.filter(x => x.cat === w.cat));
  if (distract.length < 3) tryAdd(WORDS);
  const opts = shuffle([correct].concat(distract));
  const box = $('qz-mc'); box.textContent = '';
  for (const o of opts) {
    const b = el('button', 'opt', o);
    b.type = 'button';
    b.addEventListener('click', (e) => { e.stopPropagation(); answerMC(b, o === correct, correct); });
    box.append(b);
  }
}
function answerMC(btn, ok, correct) {
  if (quiz.answered) { nextQuestion(); return; }
  quiz.answered = true;
  const w = quiz.cur;
  record(w.id, quiz.lang, ok);
  [...$('qz-mc').children].forEach(b => { if (b.textContent === correct) b.classList.add('correct'); });
  if (ok) quiz.score++;
  else { btn.classList.add('wrong'); quiz.missed.push(w); }
  if (settings.speakAnswer) speak(correct, quiz.lang);
  const nt = noteFor(w.note, [quiz.lang]);
  if (nt && !ok) { $('qz-feedback').className = 'feedback wrong'; $('qz-feedback').textContent = nt; }
  $('qz-hint').textContent = 'Tap to continue';
  quiz.timer = setTimeout(nextQuestion, ok ? 600 : (nt ? 2200 : 1200));
}
$('s-quiz').addEventListener('click', (e) => {
  if (quiz.mode !== 'mc' || !quiz.answered) return;
  if (e.target.closest('[data-go]')) return;
  nextQuestion();
});

/* --- typing --- */
function buildAccentRow(lang) {
  const row = $('qz-accents'); row.textContent = '';
  for (const ch of ACCENTS[lang]) {
    const b = el('button', '', ch);
    b.type = 'button';
    // pointerdown + preventDefault keeps focus (and the iOS keyboard) in the input
    b.addEventListener('pointerdown', (e) => e.preventDefault());
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', (e) => { e.preventDefault(); insertAtCursor(ch); });
    row.append(b);
  }
}
function insertAtCursor(ch) {
  const inp = $('qz-input');
  if (quiz.answered) return;
  const s = inp.selectionStart ?? inp.value.length, e = inp.selectionEnd ?? inp.value.length;
  inp.value = inp.value.slice(0, s) + ch + inp.value.slice(e);
  inp.setSelectionRange(s + ch.length, s + ch.length);
  inp.focus();
}
function resetTyping() {
  const inp = $('qz-input');
  inp.value = ''; inp.className = 'type-input'; inp.readOnly = false;
  $('qz-check').textContent = 'Check';
  inp.focus();
}
function diffHTML(a, b, cls) {
  // highlight chars in a that differ from b (same length after accent strip)
  const A = [...a], B = [...b];
  const frag = document.createDocumentFragment();
  if (A.length !== B.length) { frag.append(a); return frag; }
  for (let i = 0; i < A.length; i++) {
    if (A[i].toLowerCase() !== B[i].toLowerCase()) frag.append(el('mark', cls, A[i]));
    else frag.append(A[i]);
  }
  return frag;
}
$('qz-form').addEventListener('submit', (e) => {
  e.preventDefault();
  if (quiz.answered) { nextQuestion(); return; }
  const inp = $('qz-input');
  if (!inp.value.trim()) { inp.focus(); return; }
  quiz.answered = true;
  const w = quiz.cur, lang = quiz.lang;
  const g = grade(inp.value, w[lang], lang, w.cat === 'nouns');
  const ok = g.result === 'correct';
  record(w.id, lang, ok);
  const fb = $('qz-feedback'); fb.textContent = '';
  inp.readOnly = false; // keep keyboard open on iOS
  if (ok) {
    quiz.score++;
    fb.className = 'feedback correct';
    fb.append('Correct');
    if (norm(g.expected) !== norm(inp.value)) fb.append(el('div', 'line', g.expected));
    inp.className = 'type-input correct';
  } else {
    quiz.missed.push(w);
    inp.className = 'type-input wrong';
    if (g.result === 'accent') {
      fb.className = 'feedback accent';
      fb.append('Accent: ');
      const you = el('div', 'line'); you.append('You: ', diffHTML(norm(inp.value), norm(g.expected), ''));
      const right = el('div', 'line'); right.append('Correct: ', diffHTML(g.expected, inp.value.trim(), 'ok'));
      // when lengths line up, compare normalized forms for both lines
      const nu = norm(inp.value), ne = norm(g.expected);
      if ([...nu].length === [...ne].length) { right.textContent = ''; right.append('Correct: ', diffHTML(ne, nu, 'ok')); }
      fb.append(you, right);
    } else if (g.result === 'gender') {
      fb.className = 'feedback wrong';
      fb.append('Wrong article — gender matters');
      fb.append(el('div', 'line', g.expected));
    } else {
      fb.className = 'feedback wrong';
      fb.append('Wrong');
      fb.append(el('div', 'line', g.expected));
    }
    const nt = noteFor(w.note, [lang]);
    if (nt) fb.append(el('div', 'line', nt));
  }
  if (settings.speakAnswer) speak(g.expected, lang);
  $('qz-check').textContent = 'Next';
  $('qz-hint').textContent = 'Press Return for the next word';
  inp.focus();
});
$('qz-input').addEventListener('beforeinput', (e) => { if (quiz.answered && e.inputType !== 'insertLineBreak') e.preventDefault(); });

/* --- results --- */
function showResults() {
  $('qz-progress').style.width = '100%';
  $('rs-score').textContent = quiz.score + ' / ' + quiz.len;
  $('rs-sub').textContent = [LANG_NAME[quiz.lang], quiz.mode === 'mc' ? 'Multiple choice' : 'Typing', quiz.fixed ? 'Missed items' : setLabel()].filter(Boolean).join(' · ');
  const ul = $('rs-missed'); ul.textContent = '';
  const uniq = [...new Map(quiz.missed.map(w => [w.id, w])).values()];
  quiz.missedUniq = uniq;
  for (const w of uniq) {
    const li = el('li'); li.append(el('span', '', w.en), el('span', '', w[quiz.lang][0])); ul.append(li);
  }
  $('rs-missed-btn').classList.toggle('hidden', !uniq.length);
  document.activeElement && document.activeElement.blur();
  location.hash = 'results';
}
$('rs-missed-btn').addEventListener('click', () => startQuiz({ lang: quiz.lang, mode: quiz.mode, fixed: quiz.missedUniq }));
$('rs-again').addEventListener('click', () => go('practice'));

/* ---------------- pronunciation guide ---------------- */
function renderGuide() {
  const data = window.RC_PRON || {};
  if (!settings.langs.includes(settings.guideLang)) settings.guideLang = settings.langs[0];
  const lang = settings.guideLang;
  segButtons($('gd-lang'), settings.langs.map(l => [l, FLAG[l] + ' ' + l.toUpperCase()]), lang, v => {
    settings.guideLang = v; saveSettings(); renderGuide(); window.scrollTo(0, 0);
  });
  [...$('gd-lang').children].forEach((b, i) => { if (b.classList.contains('on')) { b.style.background = `var(--${settings.langs[i]})`; b.style.borderColor = `var(--${settings.langs[i]})`; } });
  const d = data[lang];
  const body = $('gd-body'); body.textContent = '';
  if (!d) return;
  body.append(el('p', 'pr-intro', d.intro));
  const example = (word) => {
    const c = el('div', 'pr-ex');
    c.append(el('span', '', word), speakBtn(word, lang));
    return c;
  };
  const table = (title, rows, isAlphabet) => {
    body.append(el('div', 'section-title', title));
    const box = el('div', 'pr-table');
    for (const r of rows) {
      const row = el('div', 'pr-row');
      const key = el('div', 'pr-key');
      key.append(el('div', 'pr-letter', r[0]));
      if (isAlphabet) key.append(el('div', 'pr-name', r[1]));
      const sound = el('div', 'pr-sound', isAlphabet ? r[2] : r[1]);
      row.append(key, sound, example(isAlphabet ? r[3] : r[2]));
      box.append(row);
    }
    body.append(box);
  };
  table('Alphabet', d.alphabet, true);
  for (const g of d.groups) table(g.title, g.rows, false);
  body.append(el('div', 'section-title', 'Stress & accents'));
  const ul = el('ul', 'pr-tips');
  for (const t of d.tips) ul.append(el('li', '', t));
  body.append(ul);
}

/* ---------------- settings ---------------- */
function checkRow(label, checked, onChange, extra) {
  const row = el('div', 'row');
  const id = 'cb-' + Math.random().toString(36).slice(2);
  const lab = el('label'); lab.htmlFor = id;
  if (extra) lab.append(extra, ' ');
  lab.append(label);
  const cb = el('input'); cb.type = 'checkbox'; cb.id = id; cb.checked = checked;
  cb.addEventListener('change', () => onChange(cb));
  row.append(lab, cb);
  return row;
}
function renderSettings() {
  const L = $('st-langs'); L.textContent = '';
  for (const l of LANGS) {
    L.append(checkRow(LANG_NAME[l], settings.langs.includes(l), (cb) => {
      const next = cb.checked ? LANGS.filter(x => x === l || settings.langs.includes(x)) : settings.langs.filter(x => x !== l);
      if (!next.length) { cb.checked = true; return; }
      settings.langs = next; saveSettings(); queueSync();
    }, tag(l)));
  }
  const C = $('st-cats'); C.textContent = '';
  for (const c of CATS) {
    const n = WORDS.filter(w => w.cat === c).length;
    C.append(checkRow(CAT_NAME[c] + ' (' + n + ')', settings.cats.includes(c), (cb) => {
      const next = cb.checked ? CATS.filter(x => x === c || settings.cats.includes(x)) : settings.cats.filter(x => x !== c);
      if (!next.length) { cb.checked = true; return; }
      settings.cats = next; saveSettings(); queueSync();
    }));
  }
  $('st-speak').checked = settings.speakAnswer;
  renderNotif();
  $('st-reset-row').classList.remove('hidden');
  $('st-reset-confirm').classList.add('hidden');
}
$('st-speak').addEventListener('change', (e) => { settings.speakAnswer = e.target.checked; saveSettings(); });
// Speech test: one button per language, with a readout of what the device did.
for (const l of LANGS) {
  const b = el('button', 'btn', FLAG[l] + ' ' + l.toUpperCase());
  b.type = 'button';
  b.addEventListener('click', () => {
    if (!voices.length) refreshVoices();
    const n = voices.filter(v => v.lang && v.lang.toLowerCase().startsWith(l)).length;
    const log = [n + ' ' + LANG_NAME[l] + ' voice' + (n === 1 ? '' : 's') + ' found on this device (' + voices.length + ' in total).'];
    const out = $('st-tts-status');
    const show = () => { out.textContent = log.join('\n'); };
    show();
    speak({ es: 'Hola, ¿qué tal?', it: 'Ciao, come stai?', fr: 'Bonjour, ça va ?', pt: 'Oi, tudo bem?' }[l], l, (m) => { log.push(m); show(); });
  });
  $('st-tts').append(b);
}
$('st-reset').addEventListener('click', () => { $('st-reset-row').classList.add('hidden'); $('st-reset-confirm').classList.remove('hidden'); });
$('st-reset-no').addEventListener('click', () => { $('st-reset-row').classList.remove('hidden'); $('st-reset-confirm').classList.add('hidden'); });
$('st-reset-yes').addEventListener('click', () => {
  progress = {}; saveProgress();
  $('st-reset-confirm').classList.add('hidden'); $('st-reset-row').classList.remove('hidden');
  $('st-reset').textContent = 'Progress erased';
  setTimeout(() => { $('st-reset').textContent = 'Reset progress'; }, 1500);
});

/* ---------------- notifications ---------------- */
const CFG = window.RC_CONFIG || {};
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

function notifStatus(msg) { $('nt-status').textContent = msg || ''; }
function homeNotice(msg) { $('home-notice').textContent = msg || ''; }

(function fillHours() {
  for (const id of ['nt-start', 'nt-end']) {
    const s = $(id);
    for (let h = 0; h < 24; h++) { const o = el('option', '', String(h).padStart(2, '0') + ':00'); o.value = h; s.append(o); }
  }
})();

function renderNotif() {
  const info = $('nt-info'), ctr = $('nt-controls');
  info.classList.add('hidden'); ctr.classList.add('hidden');
  if (!CFG.WORKER_URL || !CFG.VAPID_PUBLIC_KEY) {
    info.textContent = 'Notifications are not configured yet (config.js).'; info.classList.remove('hidden'); return;
  }
  if (isIOS && !isStandalone()) {
    info.textContent = 'Open in Safari → Share → Add to Home Screen, then open from the icon to enable notifications.';
    info.classList.remove('hidden'); return;
  }
  if (!pushSupported()) {
    info.textContent = 'This browser does not support web push notifications' + (isIOS ? ' (needs iOS 16.4 or later).' : '.');
    info.classList.remove('hidden'); return;
  }
  ctr.classList.remove('hidden');
  const n = settings.notif;
  $('nt-on').checked = n.on;
  $('nt-detail').classList.toggle('hidden', !n.on);
  $('nt-every').value = n.everyHours;
  $('nt-start').value = n.startHour;
  $('nt-end').value = n.endHour;
  $('nt-replace').checked = n.replace;
  if (n.on && Notification.permission === 'denied') notifStatus('Notifications are blocked for this app in system settings.');
}

function settingsPayload() {
  let tz = 'UTC';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) {}
  const n = settings.notif;
  return { langs: settings.langs, cats: settings.cats, everyHours: n.everyHours, startHour: n.startHour, endHour: n.endHour, tz, replace: n.replace };
}
async function api(path, body) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 10000);
  try {
    const r = await fetch(CFG.WORKER_URL.replace(/\/$/, '') + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal
    });
    let data = null; try { data = await r.json(); } catch (e) {}
    return { ok: r.ok, status: r.status, data };
  } finally { clearTimeout(t); }
}
function b64uToBytes(s) {
  const pad = '='.repeat((4 - s.length % 4) % 4);
  const b = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(b, c => c.charCodeAt(0));
}
async function getReg() { return navigator.serviceWorker.ready; }
async function getSub(create) {
  const reg = await getReg();
  let sub = await reg.pushManager.getSubscription();
  if (!sub && create) {
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(CFG.VAPID_PUBLIC_KEY) });
  }
  return sub;
}

async function syncNow() {
  if (!settings.notif.on || !pushSupported() || !CFG.WORKER_URL) return;
  if (Notification.permission !== 'granted') {
    // permission was revoked in iOS Settings (or the app was reinstalled): nothing can be delivered
    const msg = 'Notifications are blocked for this app. Allow them in iPhone Settings → Notifications → Romance Cards.';
    if (current === 'settings') notifStatus(msg); else homeNotice(msg);
    return;
  }
  try {
    // re-creates the subscription if the browser dropped it
    const sub = await getSub(true);
    if (!sub) throw new Error('no subscription');
    const body = { subscription: sub.toJSON(), settings: settingsPayload() };
    let r = await api('/settings', body);
    if (r.status === 404) r = await api('/subscribe', body);
    if (!r.ok) throw new Error((r.data && r.data.error) || 'HTTP ' + r.status);
    settings.pendingSync = false; saveSettings();
    if (current === 'settings') notifStatus('Saved');
    homeNotice('');
  } catch (e) {
    settings.pendingSync = true; saveSettings();
    const msg = 'Couldn’t reach the notification server — will retry next time you open the app.';
    if (current === 'settings') notifStatus(msg); else homeNotice(msg);
  }
}
let syncTimer = null;
function queueSync() {
  if (!settings.notif.on) return;
  settings.pendingSync = true; saveSettings();
  clearTimeout(syncTimer);
  syncTimer = setTimeout(syncNow, 800);
}

$('nt-on').addEventListener('change', async (e) => {
  const cb = e.target;
  if (cb.checked) {
    notifStatus('Enabling…');
    try {
      // must be called directly from the tap for iOS
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') throw new Error(perm === 'denied' ? 'Permission denied — enable notifications for this app in system settings.' : 'Permission not granted.');
      const sub = await getSub(true);
      const r = await api('/subscribe', { subscription: sub.toJSON(), settings: settingsPayload() });
      if (!r.ok) throw new Error((r.data && r.data.error) || 'Server error ' + r.status);
      settings.notif.on = true; settings.pendingSync = false; saveSettings();
      notifStatus('Notifications on');
    } catch (err) {
      cb.checked = false; settings.notif.on = false; saveSettings();
      notifStatus(err.name === 'AbortError' || err instanceof TypeError ? 'Couldn’t reach the notification server. Try again.' : err.message);
    }
    $('nt-detail').classList.toggle('hidden', !settings.notif.on);
  } else {
    settings.notif.on = false; settings.pendingSync = false; saveSettings();
    $('nt-detail').classList.add('hidden');
    notifStatus('Notifications off');
    try {
      const sub = await getSub(false);
      if (sub) { api('/unsubscribe', { endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); }
    } catch (err) { /* ignore */ }
  }
});
function bindNotifField(id, key, parse) {
  $(id).addEventListener('change', (e) => {
    const n = settings.notif;
    n[key] = parse(e.target);
    if (n.endHour < n.startHour) { if (key === 'startHour') n.endHour = n.startHour; else n.startHour = n.endHour; }
    $('nt-start').value = n.startHour; $('nt-end').value = n.endHour;
    saveSettings(); notifStatus('Saving…'); queueSync();
  });
}
bindNotifField('nt-every', 'everyHours', t => parseInt(t.value, 10));
bindNotifField('nt-start', 'startHour', t => parseInt(t.value, 10));
bindNotifField('nt-end', 'endHour', t => parseInt(t.value, 10));
bindNotifField('nt-replace', 'replace', t => t.checked);
$('nt-test').addEventListener('click', async () => {
  notifStatus('Sending…');
  try {
    if (Notification.permission !== 'granted') throw new Error('Notifications are blocked for this app. Allow them in iPhone Settings → Notifications → Romance Cards, or turn the switch above off and on again.');
    const sub = await getSub(true);
    if (!sub) throw new Error('Could not create a subscription. Turn the switch above off and on again.');
    if (settings.pendingSync) await syncNow();
    const r = await api('/test', { endpoint: sub.endpoint });
    if (r.status === 404) { await api('/subscribe', { subscription: sub.toJSON(), settings: settingsPayload() }); const r2 = await api('/test', { endpoint: sub.endpoint }); if (!r2.ok) throw new Error('Server error ' + r2.status); }
    else if (!r.ok) throw new Error((r.data && r.data.error) || 'Server error ' + r.status);
    notifStatus('Test sent — it should arrive in a few seconds.');
  } catch (err) {
    notifStatus(err.name === 'AbortError' || err instanceof TypeError ? 'Couldn’t reach the notification server.' : err.message);
  }
});

/* ---------------- service worker ---------------- */
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').then(reg => { try { reg.update(); } catch (e) {} }).catch(() => {});
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data && e.data.type === 'open' && e.data.id) location.hash = 'review/' + encodeURIComponent(e.data.id);
  });
}

/* ---------------- boot ---------------- */
window.addEventListener('hashchange', route);
fetch('words.json').then(r => r.json()).then(data => {
  WORDS = data;
  BY_ID = Object.fromEntries(WORDS.map(w => [w.id, w]));
  route();
  // Re-register on every launch: the server drops a subscription when the push service reports it
  // expired, and /settings → 404 → /subscribe puts it back (with the current endpoint).
  if (settings.notif.on) setTimeout(syncNow, 1500);
}).catch(() => { $('home-notice').textContent = 'Could not load words.json'; show('home'); });

})();
