import test from 'node:test';
import assert from 'node:assert/strict';
import { headword, stripArticle, articleGender, parseTranslations, checkEntries } from '../tools/vocab/vocab.mjs';

test('headword strips articles, "to" and parentheses', () => {
  assert.equal(headword('the house'), 'house');
  assert.equal(headword('to leave (go away)'), 'leave');
  assert.equal(headword('big'), 'big');
});

test('articles: stripping and gender', () => {
  assert.equal(stripArticle("l'acqua", 'it'), 'acqua');
  assert.equal(stripArticle('la casa', 'es'), 'casa');
  assert.equal(articleGender('o livro', 'pt'), 'm');
  assert.equal(articleGender('la maison', 'fr'), 'f');
  assert.equal(articleGender("l'eau", 'fr'), null);
  assert.equal(articleGender('lo zio', 'it'), 'm');
});

test('parseTranslations reads trans-top tables with genders', () => {
  const wt = `{{trans-top|human abode}}
* French: {{t+|fr|maison|f}}
* Italian: {{t+|it|casa|f}}
* Portuguese: {{t+|pt|casa|f}}, {{t|pt|lar|m}}
*: Brazilian Portuguese: {{tt|pt|moradia|f}}
* Spanish: {{t+|es|casa|f}}
{{trans-bottom}}
{{trans-top|something else}}
* German: {{t+|de|Haus|n}}
{{trans-bottom}}`;
  const s = parseTranslations(wt);
  assert.equal(s.length, 1);
  assert.equal(s[0].gloss, 'human abode');
  assert.deepEqual(s[0].pt.map((x) => x.w), ['casa', 'lar', 'moradia']);
  assert.equal(s[0].fr[0].g, 'f');
});

test('checkEntries catches format problems', async () => {
  const words = [{ id: 'house', cat: 'nouns', en: 'the house', es: ['la casa'], it: ['la casa'], fr: ['la maison'], pt: ['a casa'] }];
  const good = { id: 'door', cat: 'nouns', en: 'the door', es: ['la puerta'], it: ['la porta'], fr: ['la porte'], pt: ['a porta'], rank: 900 };
  assert.deepEqual((await checkEntries([good], words, { wiktionary: false })).errors, []);
  const bad = [
    { ...good, id: 'house' },                       // duplicate id
    { ...good, id: 'door2', es: ['puerta'] },       // noun without article
    { ...good, id: 'go', cat: 'verbs', en: 'go' },  // verb en without "to"
    { ...good, id: 'x', topics: ['space'] },        // unknown topic
    { ...good, id: 'y', foo: 1 }                    // unknown field
  ];
  const { errors } = await checkEntries(bad, words, { wiktionary: false });
  for (const what of ['duplicate id', 'needs an article', 'must start with "to "', 'topics', 'unknown fields']) {
    assert.ok(errors.some((e) => e.includes(what)), 'expected error: ' + what);
  }
});
