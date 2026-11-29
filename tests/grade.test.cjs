const test = require('node:test');
const assert = require('node:assert');
const { grade } = require('../app/app.js');
const words = require('../app/words.json');
const W = Object.fromEntries(words.map(w => [w.id, w]));
const g = (id, lang, input) => grade(input, W[id][lang], lang, W[id].cat === 'nouns').result;

test('exact and alternates', () => {
  assert.equal(g('thank_you', 'pt', 'obrigada'), 'correct');
  assert.equal(g('thank_you', 'es', '  Gracias. '), 'correct');
  assert.equal(g('how_are_you', 'es', 'cómo estás'), 'correct');
  assert.equal(g('how_are_you', 'fr', 'comment ça va?'), 'correct');
  assert.equal(g('the_check_please', 'it', 'il conto per favore'), 'correct');
  assert.equal(g('i_am', 'es', 'yo soy'), 'correct');
  assert.equal(g('please', 'fr', 's’il vous plaît'), 'correct'); // iOS curly apostrophe
});
test('accents required', () => {
  assert.equal(g('how_are_you', 'es', 'como estas'), 'accent');
  assert.equal(g('coffee', 'it', 'il caffe'), 'accent');
  assert.equal(g('sister', 'fr', 'la soeur'), 'accent');
  assert.equal(g('cheers', 'pt', 'saude'), 'accent');
});
test('noun articles', () => {
  assert.equal(g('book', 'it', 'libro'), 'correct');
  assert.equal(g('house', 'fr', 'maison'), 'correct');
  assert.equal(g('water', 'fr', 'eau'), 'correct');
  assert.equal(g('house', 'fr', 'le maison'), 'gender');
  assert.equal(g('milk', 'es', 'el leche'), 'gender');
  assert.equal(g('coffee', 'it', 'caffe'), 'accent');
  assert.equal(g('bedroom', 'es', 'la habitación'), 'correct');
});
test('wrong', () => {
  assert.equal(g('book', 'fr', 'le libre'), 'wrong');
  assert.equal(g('yes', 'it', ''), 'wrong');
});
