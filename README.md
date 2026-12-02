# Romance Cards

Rapid-fire vocabulary flashcards for **Spanish, Italian, French and Portuguese** (English prompts), as an offline-capable PWA, plus a Cloudflare Worker that sends a word as a push notification every few hours.

- **App:** https://chrisklaus88.github.io/romance-cards/
- **Notification Worker:** https://romance-cards-push.romance-cards-push.workers.dev

```
app/        the PWA (static files, deployed to GitHub Pages)
  words.json   single source of truth for vocabulary (also bundled into the Worker)
  pronunciation.js  data for the Pronunciation guide (alphabet, combinations, endings, tips)
  config.js    Worker URL + VAPID *public* key
  sw.js        offline cache + push handling
worker/     Cloudflare Worker (subscriptions in KV, hourly cron, Web Push)
tests/      app grading tests          (node --test tests/)
worker/test Worker logic + crypto tests (cd worker && npm test)
tools/      icon generator, local static server, vocab/ word pipeline
```

## Run locally

```bash
node tools/serve.mjs          # http://localhost:8765/
node --test tests/            # typing-mode grading tests
cd worker && npm install && npm test
```

`http://localhost:8765` is an allowed CORS origin in the Worker, so notifications can be tested from a local copy in desktop Chrome or Safari.

## Add or edit words

Edit `app/words.json`. Each entry:

```json
{ "id": "thank_you", "cat": "phrases", "en": "thank you",
  "es": ["gracias"], "it": ["grazie"], "fr": ["merci"], "pt": ["obrigado", "obrigada"],
  "note": "pt: obrigado (said by a man) / obrigada (said by a woman)" }
```

- `id` must be unique (used in `#review/<id>` links from notifications).
- `cat` is one of `phrases, nouns, verbs, adjectives, numbers, days_months, conjugation`.
- `topics` (optional) lists subject topics: `family, food, fruit, vegetables, drinks, work, clothing, colors, weather, animals, body, home, travel`. A word can be in several. To add a new topic, also add it to `TOPICS` / `TOPIC_NAME` in `app/app.js`.
- The first item of each language array is the displayed answer; the rest are accepted alternates.
- Nouns include the definite article; typing mode accepts the noun with or without it, and flags a wrong article.
- `note` segments are separated by ` · `. A segment starting with a language prefix (`it:`, `es/pt:`, `pt-PT:`) is only shown when that language is in use.
- Portuguese is Brazilian; note big European differences with `pt-PT:`.
- `rank` (optional) is the English word's position in a frequency list. Practice and Review can be limited to the most common 500 / 1,000 / 2,000 / 5,000 words; entries without a rank (phrases, numbers, …) count as basics and are always included.

Then redeploy **both** the app and the Worker (the Worker bundles the same file).

## Grow the vocabulary in batches

`tools/vocab/` builds new entries from two open sources:

- an English **word-frequency list** from OpenSubtitles 2018 ([hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords)) – decides *which* words come next
- **English Wiktionary** translation tables ([en.wiktionary.org](https://en.wiktionary.org)) – supplies translations and genders to draft from and check against

```bash
node tools/vocab/vocab.mjs candidates --count 260   # next most common nouns/verbs/adjectives not yet in the app
#   -> tools/vocab/batches/NNN.candidates.json (downloads are cached in tools/vocab/cache/)
# Draft NNN.json from the candidates following tools/vocab/STYLE.md (Claude does this, then a separate reviewer checks it)
node tools/vocab/vocab.mjs check tools/vocab/batches/NNN.json   # format errors + disagreements with Wiktionary
node tools/vocab/vocab.mjs merge tools/vocab/batches/NNN.json   # appends to app/words.json (refuses if check has errors)
```

Then redeploy the app and the Worker. Rejected words go in `tools/vocab/skipped.txt` so they aren't offered again.

### Licence and credits

Word data derived from Wiktionary and the FrequencyWords list is shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); `app/words.json` is therefore available under the same licence. Thanks to the Wiktionary contributors and Hermit Dave.

## Redeploy

**App:** commit and push to `main`. The GitHub Actions workflow (`.github/workflows/pages.yml`) publishes `app/` to Pages and stamps the service-worker cache version with the commit hash, so installed apps pick up the update on their next launch (sometimes the launch after that).

```bash
git add -A && git commit -m "Update words" && git push
```

**Worker:**

```bash
cd worker
npx wrangler deploy
```

Useful extras:

```bash
npx wrangler tail                       # live logs (cron runs log one JSON line each)
npx wrangler kv key list --binding SUBS --remote   # stored subscriptions (max 10)
npx wrangler dev --test-scheduled       # local; then curl "http://localhost:8787/__scheduled?cron=0+*+*+*+*"
```

## Notifications: how it works

1. In the home-screen app, Settings → Notifications → on asks for permission, subscribes with the VAPID public key, and POSTs the subscription and settings to the Worker (`/subscribe`).
2. Changes to languages, categories or notification settings re-POST to `/settings` (debounced). If that fails, the app retries on the next launch.
3. The Worker's cron runs hourly at minute 0 (UTC). For each subscription it computes the local hour in the stored time zone and sends when `startHour ≤ hour ≤ endHour` and `(hour − startHour) % everyHours == 0`.
4. Words come from a shuffled queue stored with each subscription, so they don't repeat until all words in the chosen categories have been shown.
5. Push services answering 404/410 (expired subscription) cause the entry to be deleted.

Endpoints (`POST`, JSON, CORS limited to `ALLOWED_ORIGINS` in `worker/wrangler.toml`): `/subscribe`, `/settings`, `/unsubscribe`, `/test`.

## Regenerate VAPID keys

Regenerating invalidates all existing subscriptions, so everyone has to turn notifications off and on again.

```bash
cd worker
node scripts/vapid-keys.mjs
```

1. Put `VAPID_PUBLIC_KEY` in **both** `app/config.js` and `worker/wrangler.toml` (`[vars]`).
2. Store the private key as a secret (paste it when prompted). **Never commit it.**
   ```bash
   npx wrangler secret put VAPID_PRIVATE_KEY
   ```
3. The contact address is also a secret:
   ```bash
   npx wrangler secret put VAPID_SUBJECT     # e.g. mailto:you@example.com
   ```
4. `npx wrangler deploy`, then push the app.

For local `wrangler dev`, the same values go in `worker/.dev.vars` (git-ignored).

## iPhone setup

1. Open the app URL in **Safari**.
2. Share → **Add to Home Screen** → Add.
3. Open the app **from the home-screen icon**.
4. Settings → Notifications → turn on → **Allow**.
5. Tap **Send test notification**, lock the phone or close the app, and confirm it arrives.

Requires iOS 16.4 or later for notifications.
