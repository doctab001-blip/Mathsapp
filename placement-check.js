// The Starting Check's questions and its suggestion. No page code in here, so tests/placement-check.js can test it alone.
// Tabassum's engine, written as plain JavaScript and joined to the app's own topics. starting-check.js draws it. The types are in types/wave1.ts.
(function (root) {
  const MIN = 8, MAX = 12, RECENT = 6;
  // [topic, question, the answer first, three wrong ones]
  const BANK = {
    1: [['y1-count', 'What is 1 ten and 4 ones?', '14', '41', '10', '5'], ['y1-add', '9 + 6 = ?', '15', '13', '14', '16'], ['y1-take', '13 − 5 = ?', '8', '6', '7', '9'], ['y1-groups', 'There are 3 groups of 2. How many altogether?', '6', '5', '8', '9']],
    2: [['y2-place', 'What is the 7 worth in 74?', '70', '7', '4', '74'], ['y2-addsub', '52 − 19 = ?', '33', '43', '37', '23'], ['y2-tables', '5 × 7 = ?', '35', '30', '40', '45'], ['y2-frac', 'What is half of 18?', '9', '8', '10', '12']],
    3: [['y3-tables', '6 × 4 = ?', '24', '10', '20', '28'], ['y3-frac', 'What is 1/4 of 12?', '3', '2', '4', '6'], ['y3-addsub', '348 + 125 = ?', '473', '463', '483', '573'], ['y3-time', 'How many minutes are in 2 hours?', '120', '60', '100', '200']],
    4: [['y4-tables', '8 × 7 = ?', '56', '54', '63', '64'], ['y4-dec', 'What is 3/10 as a decimal?', '0.3', '3.0', '0.03', '1.3'], ['y4-round', 'Round 3,472 to the nearest 100.', '3,500', '3,000', '3,400', '3,470'], ['y4-mult', '36 × 4 = ?', '144', '124', '134', '164']],
    5: [['y5-frac', '2/3 is the same as how many twelfths?', '8', '4', '6', '9'], ['y5-area', 'A rectangle is 7 cm by 4 cm. What is its perimeter?', '22 cm', '11 cm', '28 cm', '14 cm'], ['y5-special', 'Which of these is a prime number?', '17', '9', '15', '21'], ['y5-percent', 'What is 0.25 as a percentage?', '25%', '2.5%', '5%', '40%']],
    6: [['y6-dec', 'What is 15% of 200?', '30', '15', '25', '35'], ['y6-ratio', 'Share £24 in the ratio 1 : 3. What is the smaller share?', '£6', '£8', '£12', '£18'], ['y6-order', '5 + 3 × 4 = ?', '17', '23', '32', '60'], ['y6-algebra', 'n + 7 = 15. What is n?', '8', '7', '9', '22']],
    7: [['y7-algebra', 'If x = 5, what is 3x − 4?', '11', '15', '19', '21'], ['y7-int', '−6 + 10 = ?', '4', '−16', '−4', '16'], ['y7-equations', '4x + 3 = 23. What is x?', '5', '4', '6', '8'], ['y7-stats', 'What is the mean of 4, 7 and 10?', '7', '6', '8', '21']],
    8: [['y8-indices', 'What is 2³ × 2⁴?', '2⁷', '2¹²', '4⁷', '6⁷'], ['y8-percent', '£80 goes up by 25%. What is it now?', '£100', '£95', '£105', '£120'], ['y8-brackets', 'Expand 3(x + 4).', '3x + 12', '3x + 4', 'x + 12', '3x + 7'], ['y8-equations', '5x − 2 = 3x + 8. What is x?', '5', '3', '6', '10']],
    9: [['y9-quad', 'Expand (x + 3)(x − 2). Which number is on its own at the end?', '−6', '−5', '1', '6'], ['y9-surds', 'What is 4.5 × 10³ as an ordinary number?', '4,500', '450', '45,000', '450,000'], ['y9-trig', 'A right-angled triangle has short sides of 6 cm and 8 cm. How long is the longest side?', '10 cm', '7 cm', '12 cm', '14 cm'], ['y9-simul', 'x + y = 10 and x − y = 4. What is x?', '7', '3', '6', '14']],
  };
  const QUESTIONS = Object.entries(BANK).flatMap(([y, list]) => list.map(([topicSlug, prompt, correctAnswer, ...wrong]) => ({ id: topicSlug, yearLevel: +y, topicSlug, prompt, correctAnswer, options: [correctAnswer, ...wrong] })));
  const clampYear = (y) => (Number.isFinite(y) ? Math.max(1, Math.min(9, Math.round(y))) : 3);
  const shuffle = (items, rand) => { const a = [...items]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const TRACKS = { foundation: { name: 'Foundation', years: 'Years 1–3' }, explorer: { name: 'Explorer', years: 'Years 4–6' }, mastery: { name: 'Mastery', years: 'Years 7–9' } };
  const trackFor = (year) => { const y = clampYear(year); return y <= 3 ? 'foundation' : y <= 6 ? 'explorer' : 'mastery'; };

  // level moves up 1 after a right answer, down 1 after a wrong one and down a half after "Unsure", so two of those go down a year.
  const nextLevel = (level, status) => Math.max(1, Math.min(9, level + ({ correct: 1, incorrect: -1, unsure: -0.5 }[status] || 0)));
  const pickNextPlacementQuestion = (level, askedIds, rand = Math.random) => {
    const aim = clampYear(level);
    for (const yr of [aim, aim - 1, aim + 1, aim - 2, aim + 2, 1, 2, 3, 4, 5, 6, 7, 8, 9]) {
      const pool = QUESTIONS.filter((q) => q.yearLevel === yr && !askedIds.has(q.id));
      if (pool.length) { const q = pool[Math.floor(rand() * pool.length)]; return { ...q, options: shuffle(q.options, rand), aim }; }
    }
    return null;
  };

  // Each answer points to a year: a right one to the year it was aimed at, "Unsure" to 1 year below the question and a wrong one to 2 below.
  // Only the last 6 count, because the first few are still finding the right place.
  const yearFrom = (choices) => { const some = choices.slice(-RECENT); return clampYear(some.reduce((n, { q, status }) => n + (status === 'correct' ? Math.max(q.yearLevel, q.aim) : Math.max(1, q.yearLevel - (status === 'unsure' ? 1 : 2))), 0) / Math.max(1, some.length)); };
  // 8 questions, and up to 12 while the suggestion still moves.
  const isDone = (choices) => { const n = choices.length; if (n < MIN || n >= MAX) return n >= MAX; const at = [n, n - 1, n - 2].map((k) => yearFrom(choices.slice(0, k))); return at[0] === at[1] && at[1] === at[2]; };

  const computePlacementResult = (choices) => {
    const recommendedYear = yearFrom(choices), unsureCount = choices.filter((c) => c.status === 'unsure').length, right = choices.filter((c) => c.status === 'correct').length;
    // The nearest to the suggested year come first.
    const near = (list) => list.sort((a, b) => Math.abs(a.yearLevel - recommendedYear) - Math.abs(b.yearLevel - recommendedYear)), missed = near(choices.filter((c) => c.status !== 'correct').map((c) => c.q));
    // 3 topics to start with: the ones to work on from this year or the year before, then others from this year.
    const known = new Set(choices.filter((c) => c.status === 'correct').map((c) => c.q.id)), rest = QUESTIONS.filter((q) => q.yearLevel === recommendedYear).sort((a, b) => known.has(a.id) - known.has(b.id));
    const starters = [...new Set([...missed.filter((q) => q.yearLevel <= recommendedYear && q.yearLevel >= recommendedYear - 1), ...rest].map((q) => q.topicSlug))].slice(0, 3);
    return { track: trackFor(recommendedYear), recommendedYear, questionsAsked: choices.length, unsureCount, scorePct: Math.round((right / Math.max(1, choices.length)) * 10000) / 100, weakSlugs: missed.map((q) => q.topicSlug).slice(0, 4), starterSlugs: starters };
  };

  const api = { MIN, MAX, QUESTIONS, TRACKS, clampYear, trackFor, nextLevel, pickNextPlacementQuestion, isDone, computePlacementResult };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PlacementCheck = api;
})(this);
