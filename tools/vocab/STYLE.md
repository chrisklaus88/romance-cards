# How to draft vocabulary entries

These rules are for whoever turns a `NNN.candidates.json` file into a `NNN.json` batch (in practice Claude, with an independent reviewer afterwards). `vocab.mjs check` enforces the mechanical parts.

## Input

Each candidate is an English word from a frequency list (`rank` = its position; lower is more common) with Wiktionary's translation tables for each sense: `{ word, rank, pos: [{ pos, cat, defs, senses: [{ gloss, es, it, fr, pt }] }] }`. Each translation is `{ w, g }` where `g` is the gender Wiktionary gives (`m`, `f`, `m-p`, …).

## Which words to keep

Keep a word if a learner would use it in everyday conversation. **Skip**:

- names, brands, slang, interjections or fillers (*okay*, *yeah*, *gonna*), swear words
- words already covered by an existing entry with the same meaning
- words whose everyday meaning needs a sentence to make sense (*get*, *set*, *put* in most uses) – unless one clear core meaning exists
- words where the four translations would mostly be idioms rather than words

List skipped words in `tools/vocab/skipped.txt` (one per line) so they are not offered again.

## One entry per word

Pick the **most common everyday meaning** and part of speech. Make a second entry only when two meanings are both very common *and* translate differently (e.g. *light* the noun and *light* the adjective). Clarify an ambiguous English prompt with a short parenthesis: `"the bat (animal)"`, `"right (correct)"`, `"to leave (go away)"`.

## Fields

| field | rule |
|---|---|
| `id` | snake_case. Nouns and adjectives: the word (`house`, `big`). Verbs: `to_` + word (`to_know`). Add a suffix if taken (`light_adj`). |
| `cat` | `nouns`, `verbs` or `adjectives` |
| `en` | nouns `"the house"`, verbs `"to go"`, adjectives `"big"` |
| `es` `it` `fr` `pt` | List of accepted answers; **the first is the one shown**. |
| `note` | Optional, English, short. Segments separated by ` · `, each starting with the language(s) it is about: `"fr: la tomate is feminine · es/pt: …"`. Use it for gender differences between languages, false friends, register, or a regional difference. |
| `topics` | Optional, only from: family, food, fruit, vegetables, drinks, work, clothing, colors, weather, animals, body, home, travel. Only when the word clearly belongs. |
| `rank` | Copy from the candidate. |

## Translations

- **First answer = the most common everyday word**, normally one of Wiktionary's translations for that sense. Using a word that isn't in Wiktionary's list is fine when you're sure; `check` will flag it for a second look.
- **Alternatives** are other words a native speaker would accept for the *same* meaning. At most 3. No rare, archaic or regional-only words.
- **Portuguese is Brazilian.** Put a European Portuguese difference in the note (`pt-PT: …`).
- **Spanish** should be understood everywhere; note a Spain/Latin America split (`es: … in Spain`).
- **Nouns**: every answer includes the definite article, singular form (unless the word is only plural, e.g. *people* → `la gente`). Get the elisions right: it `l'acqua`, `lo zio`, `lo studente`; fr `l'eau`, `l'homme` (but `le héros`); es `el agua` (feminine, note it).
- **Adjectives**: masculine singular.
- **Verbs**: infinitive; reflexive where that's the normal form (es `levantarse`, it `alzarsi`, fr `se lever`, pt `levantar-se`).
- Accents and spelling must be exact. Use straight apostrophes (`'`).
