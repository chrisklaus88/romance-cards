import { isDue, nextWord } from './logic.js';

const PREFIX = 'sub:';

// Hourly cron: send a word to every subscription that is due. `deliver(entry, word)` returns a fetch Response.
export async function runCron(env, now, words, deliver) {
  const list = await env.SUBS.list({ prefix: PREFIX });
  const results = [];
  for (const k of list.keys) {
    const entry = await env.SUBS.get(k.name, 'json');
    if (!entry) continue;
    if (!isDue(entry.settings, now)) continue;
    if (now.getTime() - (entry.lastSent || 0) < 50 * 60 * 1000) continue; // already sent this hour
    const word = nextWord(entry, words);
    if (!word) continue;
    try {
      const res = await deliver(entry, word);
      if (res.status === 404 || res.status === 410) {
        await env.SUBS.delete(k.name);
        results.push({ key: k.name, removed: res.status });
        continue;
      }
      if (!res.ok) { results.push({ key: k.name, error: res.status }); continue; }
      entry.lastId = word.id;
      entry.lastSent = now.getTime();
      await env.SUBS.put(k.name, JSON.stringify(entry)); // the one KV write per send
      results.push({ key: k.name, sent: word.id });
    } catch (e) {
      results.push({ key: k.name, error: String(e) });
    }
  }
  console.log(JSON.stringify({ cron: now.toISOString(), subscriptions: list.keys.length, results }));
  return results;
}
