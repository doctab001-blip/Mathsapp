// Checks the Starting Check's questions and its suggestion. Run: node --test tests/placement-check.js
const test = require('node:test'), assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm'), C = require('../placement-check.js');
const YEARS = [1, 2, 3, 4, 5, 6, 7, 8, 9], rand = (seed) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
// Plays one check. how gives the answer for a question.
const play = (from, how, r = Math.random) => { const choices = [], asked = new Set(); let level = from; while (!C.isDone(choices)) { const q = C.pickNextPlacementQuestion(level, asked, r); assert(!asked.has(q.id)); asked.add(q.id); const status = how(q, r); choices.push({ q, status }); level = C.nextLevel(level, status); } return { choices, ...C.computePlacementResult(choices) }; };

test('every question has 4 different options, a right answer and a topic that is in the app', () => {
  const box = { window: {} }; box.globalThis = box; vm.createContext(box); const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  const topics = [...html.matchAll(/src="(questions\/year\d[^"]*)"/g)].map((m) => fs.readFileSync(path.join(__dirname, '..', m[1]), 'utf8')).join('\n');
  assert.equal(C.QUESTIONS.length, 36); assert.equal(new Set(C.QUESTIONS.map((q) => q.id)).size, 36);
  for (const q of C.QUESTIONS) { assert.equal(new Set(q.options).size, 4, q.id); assert(q.options.includes(q.correctAnswer)); assert(topics.includes(`'${q.topicSlug}'`), `no topic ${q.topicSlug}`); assert(q.topicSlug.startsWith(`y${q.yearLevel}-`)); }
  for (const y of YEARS) assert.equal(C.QUESTIONS.filter((q) => q.yearLevel === y).length, 4);
});
test('every check has 8 to 12 questions, whatever is answered', () => {
  for (const y of YEARS) for (let s = 1; s < 40; s++) { const { choices } = play(y, (q, r) => ['correct', 'incorrect', 'unsure'][Math.floor(r() * 3)], rand(s * 7)); assert(choices.length >= 8 && choices.length <= 12); }
});
test('a child is sent to within a year of what they know, wherever they begin', () => {
  let far = 0, n = 0; const off = [];
  for (const real of YEARS) for (const from of [real, Math.max(1, real - 2), Math.min(9, real + 2)]) for (const no of ['incorrect', 'unsure']) for (let s = 1; s < 15; s++) { const { recommendedYear } = play(from, (q) => (q.yearLevel <= real ? 'correct' : no), rand(s * 31 + real)); n++; if (Math.abs(recommendedYear - real) > 1) { far++; off.push([real, from, no, recommendedYear].join()); } }
  assert.equal(far, 0, `${far} of ${n}: ${[...new Set(off)]}`);
});
test('“Unsure” never gives a lower year than a wrong answer', () => {
  for (const real of YEARS) for (let s = 1; s < 15; s++) { const at = (no) => play(real, (q) => (q.yearLevel <= real ? 'correct' : no), rand(s)).recommendedYear; assert(at('unsure') >= at('incorrect')); }
  assert.equal(C.nextLevel(4, 'unsure'), 3.5); assert.equal(C.nextLevel(4, 'incorrect'), 3);
});
test('the ends: all right is Year 9, nothing known is Year 1', () => { assert.equal(play(7, () => 'correct').recommendedYear, 9); for (const no of ['incorrect', 'unsure']) assert.equal(play(2, () => no).recommendedYear, 1); });
test('the tracks and 3 starter topics fit the suggested year', () => {
  assert.deepEqual(YEARS.map(C.trackFor), ['foundation', 'foundation', 'foundation', 'explorer', 'explorer', 'explorer', 'mastery', 'mastery', 'mastery']);
  for (const real of YEARS) { const r = play(real, (q) => (q.yearLevel < real ? 'correct' : 'unsure')); assert.equal(new Set(r.starterSlugs).size, 3); for (const s of r.starterSlugs) assert([0, 1].includes(r.recommendedYear - +s[1]), `${s} for Year ${r.recommendedYear}`); assert(r.weakSlugs.length <= 4 && r.scorePct >= 0 && r.scorePct <= 100); }
});
