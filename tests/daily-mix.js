// Checks which questions go into a Daily 10-Min Mix. Run: node --test tests/daily-mix.js
const { test } = require('node:test'), assert = require('node:assert/strict'), path = require('path'), root = path.join(__dirname, '..');
global.window = global;
for (const f of ['questions/core', ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((y) => `questions/year${y}`)]) require(path.join(root, f));
const Mix = require('../daily-mix.js');
const nothing = { skill: () => [0, 0], stars: () => [0, 0, 0], best: () => undefined }, fact = (a, b) => ({ prompt: `${a} × ${b} = ?`, answer: String(a * b), skill: 'Times tables' });
const pit = (n) => Array.from({ length: n }, (_, i) => ({ prompt: `Missed ${i}`, answer: '1', item: `i${i}`, topic: 'y4-area', year: 4, level: 1 })), count = (qs, from) => qs.filter((q) => q.from === from).length, build = (more) => Mix.build({ year: 4, progress: nothing, fact, ...more });
const shaky = (id, name, right, asked) => ({ ...nothing, skill: (t, k) => (t === id && k === name ? [right, asked] : [0, 0]) });

test('every year gives 10 different questions, with 1 or 2 facts and at most 3 from the Pit Stop', () => {
  for (let year = 1; year <= 9; year++) for (let due = 0; due <= 5; due++) for (let i = 0; i < 40; i++) {
    const qs = build({ year, pit: pit(due) }), n = Mix.share(year, due); assert.equal(qs.length, 10); assert.equal(new Set(qs.map((q) => q.prompt + JSON.stringify(q.visual || ''))).size, 10);
    assert.deepEqual([count(qs, 'pit'), count(qs, 'fact'), count(qs, 'topic')], [n.pit, n.facts, n.topics]); assert(n.facts >= 1 && n.facts <= 2 && n.pit <= 3);
    for (const q of qs) assert(q.prompt && q.answer && q.topic && [0, 1, 2].includes(q.level));
  }
});
test('no topic gives more than 2 questions, and none comes twice in a row', () => {
  for (let i = 0; i < 200; i++) { const all = build({ year: 1 + (i % 9) }), n = {}; for (const q of all) if (q.from === 'topic') n[q.topic] = (n[q.topic] || 0) + 1; assert(Math.max(...Object.values(n)) <= 2); all.forEach((q, k) => assert(!k || q.topic !== all[k - 1].topic)); }
});
test('a sub-skill under 80% comes first, from this year or the two before', () => {
  const t = Maths.YEARS[3].topics.find((x) => x.id === 'y4-frac'), name = Object.keys(t.levels[0])[0], has = (right, asked, year = 4) => build({ year, progress: shaky('y4-frac', name, right, asked) }).some((q) => q.weak && q.topic === 'y4-frac' && q.skill === name);
  for (let i = 0; i < 30; i++) { assert(has(3, 10)); assert(!has(8, 10), '80% is not shaky'); assert(!has(0, 2), '2 answers are too few'); assert(has(3, 10, 6)); assert(!has(3, 10, 7), 'too far back'); assert(!has(3, 10, 3), 'a later year'); }
});
test('a shaky sub-skill comes at the hardest level the child has played', () => {
  const inAll = (x) => Object.keys(x.levels[0]).find((k) => k in x.levels[1] && k in x.levels[2]), t = Maths.YEARS.flatMap((y) => y.topics).find(inAll);
  const level = (played) => Mix.wanted(t.year || +t.id[1], { ...shaky(t.id, inAll(t), 1, 5), best: (id, l) => (id === t.id && l <= played ? 50 : undefined) }, Math.random).find((w) => w.weak).level;
  assert.deepEqual([-1, 0, 1, 2].map(level), [0, 0, 1, 2]);
});
test('after the shaky ones, topics already started come before new ones, at the next level', () => { const p = { ...nothing, stars: (id) => (id === 'y4-dec' ? [3, 1, 0] : [0, 0, 0]) }, first = Mix.wanted(4, p, Math.random)[0]; assert.deepEqual([first.t.id, first.level], ['y4-dec', 1]); });
test('tricky facts from the trainer come first, but only from tables the year has met', () => {
  const facts = (year, weak) => build({ year, weak }).filter((q) => q.pair).map((q) => [...q.pair].sort((a, b) => a - b).join('x'));
  for (let i = 0; i < 50; i++) { assert.deepEqual(facts(4, ['7x8', '6x9', '3x4']).sort(), ['6x9', '7x8']); assert(!facts(2, ['7x8']).includes('7x8')); assert(facts(2, []).every((k) => k.split('x').some((x) => [2, 5, 10].includes(+x)))); }
});
test('Year 1 gets a number bond in place of a times table', () => { const qs = build({ year: 1, weak: ['7x8'] }); assert(!qs.some((q) => q.pair)); assert.equal(qs.find((q) => q.from === 'fact').topic, 'y1-add'); });
test('the round’s level is the one most questions had, and the easier of two equals', () => { const of = (...l) => Mix.levelOf(l.map((level) => ({ level }))); assert.deepEqual([of(0, 1, 1), of(2, 2, 0, 0), of(2)], [1, 0, 2]); });
