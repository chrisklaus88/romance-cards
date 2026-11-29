import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isDue, localHour, sanitizeSettings, nextWord, buildMessage } from '../src/logic.js';
const words = JSON.parse(readFileSync(new URL('../../app/words.json', import.meta.url)));

const base = { everyHours: 2, startHour: 8, endHour: 21, tz: 'America/New_York' };
// 2026-11-29 is EST (UTC-5)
const at = (utcHour) => new Date(Date.UTC(2026, 10, 29, utcHour, 0, 0));

test('localHour converts time zones', () => {
  assert.equal(localHour('America/New_York', at(13)), 8);
  assert.equal(localHour('Europe/Rome', at(13)), 14);
  assert.equal(localHour('Not/AZone', at(13)), 13);
});
test('respects active hours and frequency', () => {
  const due = [];
  for (let h = 0; h < 24; h++) if (isDue(base, at(h))) due.push(localHour(base.tz, at(h)));
  assert.deepEqual(due.sort((a, b) => a - b), [8, 10, 12, 14, 16, 18, 20]);
});
test('every hour, every 3 hours, inclusive end', () => {
  const hours = (s) => { const d = []; for (let h = 0; h < 24; h++) if (isDue(s, at(h))) d.push(localHour(s.tz, at(h))); return d.sort((a, b) => a - b); };
  assert.deepEqual(hours({ ...base, everyHours: 1, startHour: 9, endHour: 12 }), [9, 10, 11, 12]);
  assert.deepEqual(hours({ ...base, everyHours: 3, startHour: 8, endHour: 20 }), [8, 11, 14, 17, 20]);
  assert.deepEqual(hours({ ...base, everyHours: 2, startHour: 22, endHour: 2 }), [0, 2, 22]);
});
test('sanitizeSettings fills defaults and rejects junk', () => {
  const s = sanitizeSettings({ langs: ['it', 'xx'], cats: [], everyHours: 9, tz: 'Mars/Base', startHour: '7' });
  assert.deepEqual(s.langs, ['it']);
  assert.equal(s.cats.length, 7);
  assert.equal(s.everyHours, 2);
  assert.equal(s.tz, 'UTC');
  assert.equal(s.startHour, 7);
});
test('nextWord cycles through the category without repeats', () => {
  const entry = { settings: sanitizeSettings({ cats: ['numbers'] }), queue: [] };
  const n = words.filter((w) => w.cat === 'numbers').length;
  const seen = new Set();
  for (let i = 0; i < n; i++) { const w = nextWord(entry, words); assert.equal(w.cat, 'numbers'); seen.add(w.id); entry.lastId = w.id; }
  assert.equal(seen.size, n);
  const again = nextWord(entry, words); // refills
  assert.equal(again.cat, 'numbers');
});
test('nextWord skips ids outside the selected categories', () => {
  const entry = { settings: sanitizeSettings({ cats: ['verbs'] }), queue: ['one', 'book', 'to_go'] };
  assert.equal(nextWord(entry, words).id, 'to_go');
});
test('message body', () => {
  const w = words.find((x) => x.id === 'thank_you');
  const m = buildMessage(w, sanitizeSettings({ langs: ['es', 'it', 'fr', 'pt'] }));
  assert.equal(m.title, 'thank you');
  assert.equal(m.body, '🇪🇸 gracias · 🇮🇹 grazie · 🇫🇷 merci · 🇧🇷 obrigado');
});
