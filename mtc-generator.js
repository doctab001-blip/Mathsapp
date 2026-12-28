// Picks the questions for the times tables trainer. No page code in here, so tests/mtc-generator.js can test it alone.
// Tabassum's builder, written as plain JavaScript. trainer.js asks the questions. The types are in types/wave1.ts.
(function (root) {
  const HARD_TABLES = [6, 7, 8, 9, 12], ALL_FACTORS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], FAST = 3000, LIMIT = 6000;
  // 6 × 7 and 7 × 6 have the same key, with the smaller number first.
  const canonicalPairKey = (a, b) => (a <= b ? `${a}x${b}` : `${b}x${a}`);
  const isHard = (a, b) => HARD_TABLES.includes(a) || HARD_TABLES.includes(b);
  const shuffle = (items, rand) => { const arr = [...items]; for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  const asQuestions = (pairs) => pairs.map(({ a, b }, index) => ({ index, factorA: a, factorB: b, answer: a * b, isWeightedHard: isHard(a, b) }));

  // 25 questions for a Year 4 check: 6 × 7 and 7 × 6 never both come, and 15 are from the 6, 7, 8, 9 and 12 times tables before the rest are picked from all.
  const buildMtcRunQuestions = (count = 25, rand = Math.random) => {
    const used = new Set(), pairs = [], pick = (list) => list[Math.floor(rand() * list.length)], hardTarget = Math.min(count, 15); let guards = 0;
    const add = (a, b) => { const key = canonicalPairKey(a, b); if (!used.has(key)) { used.add(key); pairs.push({ a, b }); } };
    while (pairs.length < hardTarget && guards++ < 500) add(pick(HARD_TABLES), pick(ALL_FACTORS));
    while (pairs.length < count && guards++ < 1500) add(pick(ALL_FACTORS), pick(ALL_FACTORS));
    return asQuestions(shuffle(pairs, rand));
  };

  // Up to 10 questions on weak facts, the weakest first. If there are fewer, facts from the same tables fill the gaps.
  const buildWeakQuestions = (weakKeys, count = 10, rand = Math.random) => {
    const keys = [...new Set(weakKeys)].slice(0, count), tables = keys.flatMap((k) => k.split('x').map(Number)), near = [];
    for (const t of new Set(tables)) for (const n of ALL_FACTORS) near.push(canonicalPairKey(t, n));
    const all = [...keys, ...shuffle([...new Set(near)].filter((k) => !keys.includes(k)), rand).slice(0, count - keys.length)];
    return asQuestions(shuffle(all.map((k) => { const [a, b] = k.split('x').map(Number); return rand() < 0.5 ? { a, b } : { a: b, b: a }; }), rand));
  };

  // How a fact went. fast: under 3 seconds. slow: up to 6. timed_out: over 6, or the clock ran out. missed: a wrong answer.
  const factStatus = (t) => (!t.correct ? (t.mode === 'mtc_check' && t.response_ms >= LIMIT ? 'timed_out' : 'missed') : t.response_ms < FAST ? 'fast' : t.response_ms <= LIMIT ? 'slow' : 'timed_out');

  const summarizeMtcAttempts = (attempts) => ({
    total: attempts.length, correct: attempts.filter((t) => t.correct).length,
    slowOrMissed: attempts.filter((t) => !t.correct || t.response_ms > LIMIT).map((t) => ({ key: canonicalPairKey(t.factor_a, t.factor_b), factorA: t.factor_a, factorB: t.factor_b, responseMs: t.response_ms, correct: t.correct })),
  });
  // The facts to send to the Pit Stop: missed ones first, then the slowest, 5 at most.
  const repairsFrom = (attempts) => summarizeMtcAttempts(attempts).slowOrMissed.sort((x, y) => x.correct - y.correct || y.responseMs - x.responseMs).filter((x, i, all) => all.findIndex((y) => y.key === x.key) === i).slice(0, 5);

  const api = { ALL_FACTORS, HARD_TABLES, LIMIT, canonicalPairKey, buildMtcRunQuestions, buildWeakQuestions, factStatus, summarizeMtcAttempts, repairsFrom };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MtcGenerator = api;
})(this);
