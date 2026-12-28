// Checks the sums on the parent progress page. Run: node --test tests/parent-progress.js
const test = require('node:test'), assert = require('assert'), { summarize } = require('../parent-progress.js');
const round = (topic_id, correct_count, total_questions = 10) => ({ topic_id, correct_count, total_questions }), fact = (factor_a, factor_b, correct, response_ms) => ({ factor_a, factor_b, correct, response_ms }), none = { rounds: [], facts: [], detours: [], placement: null, puzzleStars: 0 };

test('nothing played yet', () => { const s = summarize(none); assert.equal(s.low_sample, true); assert.deepEqual([s.strengths, s.needs_work, s.facts, s.detours.offered, s.latest_placement], [[], [], [], 0, null]); });
test('80% is a strength, under 75% needs work, and between them is neither', () => {
  const s = summarize({ ...none, rounds: [round('a', 8), round('b', 7), round('c', 15, 20), round('d', 9), round('d', 10), round('e', 0, 4)] });
  assert.deepEqual(s.strengths.map((t) => [t.topic_slug, t.math_accuracy]), [['d', 95], ['a', 80]]); assert.deepEqual(s.needs_work.map((t) => t.topic_slug), ['b']); assert.equal(s.total_questions, 64);
});
test('at most 4 of each, and under 10 questions is a low sample', () => { assert.equal(summarize({ ...none, rounds: 'abcdef'.split('').map((t) => round(t, 9)) }).strengths.length, 4); assert.equal(summarize({ ...none, rounds: [round('a', 9, 9)] }).low_sample, true); assert.equal(summarize({ ...none, rounds: [round('a', 9)] }).low_sample, false); });
test('puzzle stars change nothing in the maths', () => { const rounds = [round('a', 5)], a = summarize({ ...none, rounds }), b = summarize({ ...none, rounds, puzzleStars: 90 }); assert.deepEqual({ ...a, puzzle_stars_7d: 0 }, { ...b, puzzle_stars_7d: 0 }); assert.equal(b.puzzle_stars_7d, 90); });
test('a Daily Mix counts in the total, and is never shown as a topic', () => { const s = summarize({ ...none, rounds: [round('daily-mix', 3), round('a', 9)] }); assert.equal(s.total_questions, 20); assert.deepEqual([s.strengths.map((t) => t.topic_slug), s.needs_work], [['a'], []]); });
test('6 × 7 and 7 × 6 are one fact, and missed facts come before slow ones', () => {
  const s = summarize({ ...none, facts: [fact(6, 7, true, 3000), fact(7, 6, true, 4000), fact(8, 9, true, 5000), fact(3, 4, false, 2000), fact(3, 4, true, 2000)] });
  assert.deepEqual(s.facts.map((c) => [c.low, c.high, c.attempts, c.status]), [[6, 7, 2, 'fast'], [8, 9, 1, 'slow'], [3, 4, 2, 'needs_work']]); assert.deepEqual(s.weak_facts.map((c) => c.low), [3, 8]);
});
test('detours', () => assert.deepEqual(summarize({ ...none, detours: [{ prereq_slug: 'x', completed: true }, { prereq_slug: 'y', completed: false }, { prereq_slug: 'x', completed: false }] }).detours, { offered: 3, completed: 1, recent_prereq_slugs: ['x', 'y'] }));
