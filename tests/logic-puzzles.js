// Checks the brain puzzles. The first four tests are Tabassum's, written for this app's plain JavaScript. The rest solve each puzzle again from
// what the child sees, and check that only one of the four options is right. Run: node --test tests/logic-puzzles.js
const { describe, test } = require('node:test'), assert = require('node:assert/strict'), { generateLogicPuzzle } = require('../logic-puzzles.js');
const YEARS = [1, 2, 3, 4, 5, 6, 7, 8, 9], SLOTS = ['checkpoint', 'final'], EXPECTED_DOMAINS = ['matrix', 'balance_scale', 'spatial_rotate', 'odd_one_out'], SAMPLES_PER_COMBO = 25;

const parsePositiveWholeNumber = (value) => {
  if (typeof value === 'number') return Number.isInteger(value) && value > 0 ? value : null;
  if (typeof value !== 'string' || !/^\d+$/.test(value.trim())) return null;
  const n = Number(value.trim()); return Number.isSafeInteger(n) && n > 0 ? n : null;
};
const assertValidPuzzle = (puzzle) => {
  // 1. Exactly 4 different options, and the answer is one of them
  assert(Array.isArray(puzzle.options)); assert.equal(puzzle.options.length, 4);
  const options = puzzle.options.map((o) => (typeof o === 'string' ? o.trim() : JSON.stringify(o))); assert.equal(new Set(options).size, 4);
  assert(options.includes(typeof puzzle.answer === 'string' ? puzzle.answer.trim() : JSON.stringify(puzzle.answer)));
  // 2. A real explanation, of 15 words at most
  const explanation = (puzzle.explanation ?? '').trim();
  assert(explanation.length >= 8); assert.doesNotMatch(explanation.toLowerCase(), /todo|placeholder|undefined|null|nan/); assert(explanation.split(/\s+/).filter((w) => /[\wé]/.test(w)).length <= 15, explanation);
  // 3. Whole numbers above zero for grids and scales
  if (puzzle.domain === 'balance_scale' || puzzle.domain === 'matrix') for (const o of [puzzle.answer, ...puzzle.options]) assert.notEqual(parsePositiveWholeNumber(o), null, `${o}`);
  assert.equal(puzzle.type, 'logic');
};

describe('MathsRide logic puzzle generator (Years 1-9)', () => {
  for (const year of YEARS) test(`Year ${year} generates 4 unique options, valid explanations, and positive whole numbers`, () => {
    for (const slot of SLOTS) for (let i = 0; i < SAMPLES_PER_COMBO; i++) assertValidPuzzle(generateLogicPuzzle(year, slot));
  });
  test('covers all 4 cognitive puzzle domains across sampled runs', () => {
    const seen = new Set(); for (const year of YEARS) for (const slot of SLOTS) for (let i = 0; i < 40; i++) seen.add(generateLogicPuzzle(year, slot).domain);
    for (const domain of EXPECTED_DOMAINS) assert(seen.has(domain), domain);
  });
  for (const year of YEARS) test(`Year ${year} avoids identical consecutive prompts across repeated runs`, () => {
    let same = 0, before = '';
    for (let i = 0; i < 30; i++) { const p = generateLogicPuzzle(year, 'checkpoint'), now = `${p.domain}::${(p.prompt ?? '').trim()}`; if (i > 0 && now === before) same++; before = now; }
    assert(same <= 1, `${same} the same`);
  });
  for (const bad of [0, -1, -99, 10, 12, 99, Number.NaN]) test(`handles invalid year bound ${bad} safely without crashing`, () => {
    assert.doesNotThrow(() => generateLogicPuzzle(bad, 'checkpoint'));
    const puzzle = generateLogicPuzzle(bad, 'final'); assertValidPuzzle(puzzle); assert(EXPECTED_DOMAINS.includes(puzzle.domain));
  });
});

// ---- Only one right answer ----
const close = (a, b) => Math.abs(a - b) < 1e-9, all = (list) => list.every((x) => close(x, list[0]));
// The rules a child could fairly see in three rows of three. Each gives numbers that must be the same for every row.
const RULES = [([a, b, c]) => [b - a, c - b], ([a, b, c]) => [b / a, c / b], ([a, b, c]) => [b - a, c / b], ([a, b, c]) => [b / a, c - b], ([a, b, c]) => [a + b - c, 0], ([a, b, c]) => [a * b - c, 0], ([a, b, c]) => [a * a + b - c, 0], ([a, b, c]) => [a + b * b - c, 0], ([a, b, c]) => [a - b - c, 0], ([a, b, c]) => [b - a - c, 0]];
const fair = (g) => { const rows = [g.slice(0, 3), g.slice(3, 6), g.slice(6)], columns = [0, 1, 2].map((i) => rows.map((r) => r[i])), d = g.slice(1).map((n, i) => n - g[i]); return [rows, columns].some((lines) => RULES.some((f) => { const v = lines.map(f); return all(v.map((x) => x[0])) && all(v.map((x) => x[1])); })) || (all(d.filter((_, i) => i % 2)) && all(d.filter((_, i) => i % 2 === 0))); };
const right = {
  matrix({ visual: v, options, answer }) {
    const at = v.cells.indexOf(null), fill = (n) => v.cells.map((x, i) => (i === at ? n : x));
    if (v.cols === 3) return options.filter((o) => fair(fill(+o)));
    const [a, b, c] = v.cells; assert(!options.includes(String((c * b) / a)) || +answer === (c * b) / a, 'multiplying is not offered'); return options.filter((o) => +o - c === b - a);
  },
  // Tries every set of whole numbers that makes all the lines true.
  balance_scale({ visual: v, options }) {
    const icons = [...new Set(v.lines.flatMap((l) => l.left.map((x) => x[0])))], found = new Set(), values = {};
    const value = (l) => l.left.reduce((n, [icon, k, sign], i) => (!i ? k * values[icon] : sign === '×' ? n * values[icon] : sign === '−' ? n - values[icon] : n + k * values[icon]), 0);
    const known = (l) => l.left.every(([icon]) => values[icon]), search = (i) => { if (v.lines.some((l) => known(l) && value(l) !== l.right)) return; if (i === icons.length) return void found.add(String(values[v.ask])); for (let n = 1; n <= 60; n++) { values[icons[i]] = n; search(i + 1); } delete values[icons[i]]; };
    search(0); assert.equal(found.size, 1, JSON.stringify(v)); return options.filter((o) => found.has(o));
  },
  spatial_rotate({ visual: v, options }) {
    const grid = (s) => s.split('|').map((r) => [...r]), str = (g) => g.map((r) => r.join('')).join('|'), quarter = (g) => g[0].map((_, x) => g.map((r) => r[x]).reverse()), mirrored = (g) => g.map((r) => [...r].reverse());
    const g = grid(v.shape), turns = [g, quarter(g), quarter(quarter(g)), quarter(quarter(quarter(g)))], eight = [...turns, ...turns.map(mirrored)].map(str); assert.equal(new Set(eight).size, 8, `${v.shape} is symmetrical`);
    const good = v.mirror ? [str(mirrored(g))] : turns.slice(1).map(str); assert(options.every((o) => eight.includes(o.slice(5)))); if (!v.mirror) assert(!options.includes(`grid:${v.shape}`)); return options.filter((o) => good.includes(o.slice(5)));
  },
  odd_one_out({ prompt, options }) {
    const times = +(/the (\d+) times/.exec(prompt) || [])[1], prime = (n) => n > 1 && ![2, 3, 5, 7].some((k) => n % k === 0 && n !== k), folds = ['isosceles', 'square', 'kite', 'hexagon', 'arrowhead', 'rectangle'], spins = ['parallelogram', 'square', 'hexagon', 'rhombus', 'rectangle', 'octagon'];
    const look = (o) => { const [kind, a] = o.split(':'); if (kind === 'poly') return +a; if (kind === 'dots') { const d = a.split(','); assert.equal(new Set(d).size, d.length); return d.length; } if (kind === 'frac') { const [n, d] = a.split('/'); return n / d; } if (kind === 'shape') return (/mirror/.test(prompt) ? folds : spins).includes(a); if (times) return a % times === 0; if (/prime/.test(prompt)) return prime(+a); if (/square num/.test(prompt)) return Number.isInteger(Math.sqrt(a)); return a % 2; };
    const seen = options.map(look), counts = seen.map((x) => seen.filter((y) => y === x).length); assert.deepEqual([...counts].sort(), [1, 3, 3, 3], `${prompt} ${options}`); return options.filter((_, i) => counts[i] === 1);
  },
};
describe('Only one option is right', () => {
  for (const year of YEARS) test(`Year ${year}`, () => { for (const slot of SLOTS) for (let i = 0; i < 1500; i++) { const p = generateLogicPuzzle(year, slot); assertValidPuzzle(p); assert.deepEqual(right[p.domain](p), [p.answer], JSON.stringify(p)); assert.deepEqual(JSON.parse(JSON.stringify(p)), p); } });
});
