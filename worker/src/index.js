// Romance Cards notification Worker.
// Stores push subscriptions in KV and sends a vocabulary word on an hourly cron.

import words from '../../app/words.json';
import { sendPush } from './webpush.js';
import { isDue, sanitizeSettings, sanitizeSubscription, nextWord, buildMessage, sha256Hex } from './logic.js';

const MAX_SUBSCRIPTIONS = 10;
const PREFIX = 'sub:';

function corsHeaders(env, req) {
  const origin = req.headers.get('Origin') || '';
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const h = { 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
  if (allowed.includes(origin)) h['Access-Control-Allow-Origin'] = origin;
  return h;
}
function json(data, status, cors) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...cors } });
}
const vapid = (env) => ({ publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY, subject: env.VAPID_SUBJECT });
const keyFor = async (endpoint) => PREFIX + (await sha256Hex(endpoint));

async function deliver(env, entry, word) {
  const msg = buildMessage(word, entry.settings);
  const res = await sendPush(entry.subscription, JSON.stringify(msg), vapid(env), { ttl: 3600, urgency: 'normal' });
  return res;
}

async function handleRequest(req, env) {
  const cors = corsHeaders(env, req);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  const url = new URL(req.url);
  if (req.method === 'GET' && url.pathname === '/') return json({ ok: true, service: 'romance-cards-push' }, 200, cors);
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405, cors);
  if (!cors['Access-Control-Allow-Origin']) return json({ error: 'origin not allowed' }, 403, cors);

  let body;
  try { body = await req.json(); } catch (e) { return json({ error: 'invalid JSON' }, 400, cors); }

  switch (url.pathname) {
    case '/subscribe':
    case '/settings': {
      const subscription = sanitizeSubscription(body.subscription);
      if (!subscription) return json({ error: 'invalid subscription' }, 400, cors);
      const settings = sanitizeSettings(body.settings);
      const key = await keyFor(subscription.endpoint);
      const existing = await env.SUBS.get(key, 'json');
      if (!existing) {
        if (url.pathname === '/settings') return json({ error: 'not found' }, 404, cors);
        const list = await env.SUBS.list({ prefix: PREFIX, limit: MAX_SUBSCRIPTIONS + 1 });
        if (list.keys.length >= MAX_SUBSCRIPTIONS) return json({ error: 'subscription limit reached' }, 429, cors);
      }
      const catsChanged = existing && existing.settings.cats.join() !== settings.cats.join();
      const entry = {
        subscription, settings,
        queue: existing && !catsChanged ? existing.queue : [],
        lastId: existing ? existing.lastId : null,
        lastSent: existing ? existing.lastSent : 0,
        created: existing ? existing.created : Date.now()
      };
      await env.SUBS.put(key, JSON.stringify(entry));
      return json({ ok: true }, 200, cors);
    }
    case '/unsubscribe': {
      if (typeof body.endpoint !== 'string') return json({ error: 'missing endpoint' }, 400, cors);
      await env.SUBS.delete(await keyFor(body.endpoint));
      return json({ ok: true }, 200, cors);
    }
    case '/test': {
      if (typeof body.endpoint !== 'string') return json({ error: 'missing endpoint' }, 400, cors);
      const key = await keyFor(body.endpoint);
      const entry = await env.SUBS.get(key, 'json');
      if (!entry) return json({ error: 'not found' }, 404, cors);
      const word = nextWord(entry, words);
      if (!word) return json({ error: 'no words in selected categories' }, 400, cors);
      const res = await deliver(env, entry, word);
      if (res.status === 404 || res.status === 410) {
        await env.SUBS.delete(key);
        return json({ error: 'subscription expired' }, 410, cors);
      }
      if (!res.ok) return json({ error: 'push service error ' + res.status, detail: (await res.text()).slice(0, 300) }, 502, cors);
      entry.lastId = word.id;
      await env.SUBS.put(key, JSON.stringify(entry));
      return json({ ok: true, word: word.id }, 200, cors);
    }
    default:
      return json({ error: 'not found' }, 404, cors);
  }
}

async function runCron(env, now = new Date()) {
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
      const res = await deliver(env, entry, word);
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

export default {
  async fetch(req, env) {
    try {
      return await handleRequest(req, env);
    } catch (e) {
      return json({ error: 'internal error' }, 500, corsHeaders(env, req));
    }
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runCron(env, new Date(event.scheduledTime)));
  }
};
