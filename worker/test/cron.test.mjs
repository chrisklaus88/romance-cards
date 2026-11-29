import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runCron } from '../src/cron.js';
const words = JSON.parse(readFileSync(new URL('../../app/words.json', import.meta.url)));

function memKV(init) {
  const m = new Map(Object.entries(init).map(([k, v]) => [k, JSON.stringify(v)]));
  return {
    m, writes: 0,
    async list({ prefix }) { return { keys: [...m.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })) }; },
    async get(k) { return m.has(k) ? JSON.parse(m.get(k)) : null; },
    async put(k, v) { this.writes++; m.set(k, v); },
    async delete(k) { m.delete(k); }
  };
}
const entry = (tz, extra = {}) => ({
  subscription: { endpoint: 'https://push.example/' + tz, keys: {} },
  settings: { langs: ['it'], cats: ['numbers'], everyHours: 2, startHour: 8, endHour: 21, tz, replace: true },
  queue: [], lastSent: 0, ...extra
});
// 2026-11-29 13:00 UTC = 08:00 New York, 14:00 Rome, 05:00 Los Angeles
const now = new Date(Date.UTC(2026, 10, 29, 13));

test('sends only to due subscriptions; one KV write per send', async () => {
  const kv = memKV({ 'sub:ny': entry('America/New_York'), 'sub:rome': entry('Europe/Rome'), 'sub:la': entry('America/Los_Angeles') });
  const sent = [];
  const r = await runCron({ SUBS: kv }, now, words, async (e, w) => { sent.push([e.settings.tz, w.cat]); return new Response(null, { status: 201 }); });
  assert.deepEqual(sent.map((s) => s[0]).sort(), ['America/New_York', 'Europe/Rome']);
  assert.ok(sent.every((s) => s[1] === 'numbers'));
  assert.equal(kv.writes, 2);
  assert.equal(r.length, 2);
  assert.equal(JSON.parse(kv.m.get('sub:ny')).lastSent, now.getTime());
});
test('does not resend within the same hour', async () => {
  const kv = memKV({ 'sub:ny': entry('America/New_York', { lastSent: now.getTime() - 5 * 60e3 }) });
  let calls = 0;
  await runCron({ SUBS: kv }, now, words, async () => { calls++; return new Response(null, { status: 201 }); });
  assert.equal(calls, 0);
  assert.equal(kv.writes, 0);
});
test('removes expired subscriptions on 404 / 410', async () => {
  const kv = memKV({ 'sub:a': entry('America/New_York'), 'sub:b': entry('Europe/Rome'), 'sub:c': entry('Europe/Paris') });
  const codes = { 'America/New_York': 410, 'Europe/Rome': 404, 'Europe/Paris': 500 };
  await runCron({ SUBS: kv }, now, words, async (e) => new Response(null, { status: codes[e.settings.tz] }));
  assert.deepEqual([...kv.m.keys()], ['sub:c']); // 500 is kept (transient)
  assert.equal(kv.writes, 0);
});
