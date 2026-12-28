// Checks which questions the times tables trainer asks. Run: node --test tests/mtc-generator.js
const { test } = require('node:test'), assert = require('node:assert/strict'), M = require('../mtc-generator.js');
const keys = (qs) => qs.map((q) => M.canonicalPairKey(q.factorA, q.factorB)), t = (factor_a, factor_b, correct, response_ms, mode = 'mtc_calm') => ({ factor_a, factor_b, correct, response_ms, mode });

test('buildMtcRunQuestions(25) gives 25 questions, and never the same pair turned round', () => {
  for (let i = 0; i < 2000; i++) {
    const qs = M.buildMtcRunQuestions(25); assert.equal(qs.length, 25); assert.equal(new Set(keys(qs)).size, 25);
    qs.forEach((q, n) => { assert.equal(q.index, n); assert.equal(q.answer, q.factorA * q.factorB); for (const f of [q.factorA, q.factorB]) assert(Number.isInteger(f) && f >= 2 && f <= 12); });
    assert(qs.filter((q) => q.isWeightedHard).length >= 15);
  }
});
test('a sprint has 60 different questions ready', () => { for (let i = 0; i < 500; i++) assert.equal(new Set(keys(M.buildMtcRunQuestions(60))).size, 60); });
test('Weak Tables asks every weak fact, then fills up from the same tables', () => {
  for (let i = 0; i < 500; i++) {
    const got = keys(M.buildWeakQuestions(['7x8', '6x9'])); assert.equal(new Set(got).size, 10); assert(got.includes('7x8') && got.includes('6x9')); assert(got.every((k) => k.split('x').some((n) => [6, 7, 8, 9].includes(+n))));
  }
  const many = Array.from({ length: 11 }, (_, i) => `2x${i + 2}`); assert.deepEqual(keys(M.buildWeakQuestions(many)).sort(), many.slice(0, 10).sort()); assert.equal(M.buildWeakQuestions([]).length, 0);
});
test('each answer gets the right colour, also at the edges', () => {
  assert.deepEqual([t(6, 7, true, 2999), t(6, 7, true, 3000), t(6, 7, true, 6000), t(6, 7, true, 6001), t(6, 7, false, 1000), t(6, 7, false, 9000), t(6, 7, false, 6000, 'mtc_check')].map(M.factStatus), ['fast', 'slow', 'slow', 'timed_out', 'missed', 'missed', 'timed_out']);
});
test('at most 5 facts go to the Pit Stop: missed first, then the slowest', () => {
  const run = [t(2, 3, true, 1000), t(3, 4, true, 5000), t(4, 5, true, 7000), t(6, 6, true, 9000), t(7, 8, false, 2000), t(8, 7, false, 2500), t(9, 9, false, 6000, 'mtc_check'), t(12, 12, true, 8000), t(11, 12, true, 6500)];
  assert.deepEqual(M.repairsFrom(run).map((x) => x.key), ['9x9', '7x8', '6x6', '12x12', '4x5']); assert.deepEqual([M.summarizeMtcAttempts(run).total, M.summarizeMtcAttempts(run).correct], [9, 6]);
});
