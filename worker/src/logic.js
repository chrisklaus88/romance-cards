// Pure helpers (no I/O) so they can be unit-tested with `node --test`.

export const LANGS = ['es', 'it', 'fr', 'pt'];
// Portuguese content is Brazilian, hence the Brazilian flag
export const FLAG = { es: '\u{1F1EA}\u{1F1F8}', it: '\u{1F1EE}\u{1F1F9}', fr: '\u{1F1EB}\u{1F1F7}', pt: '\u{1F1E7}\u{1F1F7}' };
export const CATS = ['phrases', 'nouns', 'verbs', 'adjectives', 'numbers', 'days_months', 'conjugation'];

/** Local hour (0–23) in an IANA time zone. Falls back to UTC for an unknown zone. */
export function localHour(tz, date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', hourCycle: 'h23' }).formatToParts(date);
    return parseInt(parts.find((p) => p.type === 'hour').value, 10) % 24;
  } catch (e) {
    return date.getUTCHours();
  }
}

/** Is a notification due at `date` for these settings? */
export function isDue(s, date = new Date()) {
  const h = localHour(s.tz, date);
  if (s.startHour <= s.endHour) {
    if (h < s.startHour || h > s.endHour) return false;
    return (h - s.startHour) % s.everyHours === 0;
  }
  // overnight window (e.g. 22 → 2)
  if (h < s.startHour && h > s.endHour) return false;
  return ((h - s.startHour + 24) % 24) % s.everyHours === 0;
}

function validTz(tz) {
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch (e) { return false; }
}
const int = (v, min, max, dflt) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : dflt;
};

/** Validates and normalises a settings object from the client. */
export function sanitizeSettings(raw = {}) {
  const langs = LANGS.filter((l) => Array.isArray(raw.langs) && raw.langs.includes(l));
  const cats = CATS.filter((c) => Array.isArray(raw.cats) && raw.cats.includes(c));
  return {
    langs: langs.length ? langs : LANGS.slice(),
    cats: cats.length ? cats : CATS.slice(),
    everyHours: int(raw.everyHours, 1, 4, 2),
    startHour: int(raw.startHour, 0, 23, 8),
    endHour: int(raw.endHour, 0, 23, 21),
    tz: typeof raw.tz === 'string' && raw.tz.length < 64 && validTz(raw.tz) ? raw.tz : 'UTC',
    replace: raw.replace !== false
  };
}

/** Validates a PushSubscription JSON. Returns a clean copy or null. */
export function sanitizeSubscription(sub) {
  if (!sub || typeof sub.endpoint !== 'string' || !sub.keys) return null;
  let u;
  try { u = new URL(sub.endpoint); } catch (e) { return null; }
  if (u.protocol !== 'https:' || sub.endpoint.length > 1024) return null;
  const { p256dh, auth } = sub.keys;
  const b64u = /^[A-Za-z0-9_-]+={0,2}$/;
  if (typeof p256dh !== 'string' || typeof auth !== 'string' || !b64u.test(p256dh) || !b64u.test(auth)) return null;
  if (p256dh.length < 80 || p256dh.length > 100 || auth.length < 16 || auth.length > 32) return null;
  return { endpoint: sub.endpoint, keys: { p256dh, auth } };
}

export function shuffle(arr, rand = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/**
 * Pops the next word id from entry.queue (refilling with a fresh shuffle when empty),
 * skipping ids no longer in the selected categories. Mutates entry.queue. Returns the word.
 */
export function nextWord(entry, words) {
  const allowed = words.filter((w) => entry.settings.cats.includes(w.cat));
  if (!allowed.length) return null;
  const byId = new Map(allowed.map((w) => [w.id, w]));
  let queue = Array.isArray(entry.queue) ? entry.queue : [];
  for (let attempt = 0; attempt < 2; attempt++) {
    while (queue.length) {
      const id = queue.shift();
      if (byId.has(id)) { entry.queue = queue; return byId.get(id); }
    }
    queue = shuffle(allowed.map((w) => w.id));
    // don't start a fresh cycle with the word just shown
    if (queue.length > 1 && queue[0] === entry.lastId) queue.push(queue.shift());
  }
  entry.queue = queue;
  return null;
}

/** Notification payload for a word. */
export function buildMessage(word, settings) {
  const body = settings.langs.map((l) => `${FLAG[l]} ${word[l][0]}`).join(' · ');
  return { title: word.en, body, id: word.id, replace: settings.replace };
}

export async function sha256Hex(text) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
