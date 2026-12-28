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
const RULES = [([a, b, c]) => [b - a, c - b], ([a, b, c]) => [b / a, c / b], ([a, b, c]) => [b - a, c / b], ([a, b, c]) => [b / a, c - b], ([a, b, c]) => [a + b - c, 0], ([a, b, c]) => [a * b - c, 0], ([a, b, c]) => [a * a + b - c, 0], ([a, b, c]) => [a + b * b - c, 0], ([a, b, c]) => [a - b - c, 0], ([a, b, c]) => [b - a - c, 0], ([a, b, c]) => [2 * a + b - c, 0], ([a, b, c]) => [a + 2 * b - c, 0], ([a, b, c]) => [2 * (a + b) - c, 0]];
const fair = (g) => { const rows = [g.slice(0, 3), g.slice(3, 6), g.slice(6)], columns = [0, 1, 2].map((i) => rows.map((r) => r[i])), d = g.slice(1).map((n, i) => n - g[i]); return [rows, columns].some((lines) => RULES.some((f) => { const v = lines.map(f); return all(v.map((x) => x[0])) && all(v.map((x) => x[1])); })) || (all(d.filter((_, i) => i % 2)) && all(d.filter((_, i) => i % 2 === 0))); };
const right = {
  matrix({ visual: v, options, answer }) {
    const at = v.cells.indexOf(null), fill = (n) => v.cells.map((x, i) => (i === at ? n : x));
    if (v.cols === 3) return options.filter((o) => fair(fill(+o)));
    const [a, b, c] = v.cells; assert(['dots', 'blocks'].includes(v.look) && options.length === 4); return options.filter((o) => c + +o === a + b);
  },
  // Tries every set of whole numbers that makes all the lines true.
  balance_scale({ visual: v, options }) {
    const icons = [...new Set(v.lines.flatMap((l) => l.left.map((x) => x[0])).filter((x) => typeof x === 'string'))], found = new Set(), values = {}, worth = (x) => (typeof x === 'number' ? x : values[x]);
    const value = (l) => l.left.reduce((n, [icon, k, sign], i) => { const one = worth(icon); return !i ? k * one : sign === '×' ? n * one : sign === '−' ? n - one : n + k * one; }, 0);
    const known = (l) => l.left.every(([icon]) => worth(icon)), search = (i) => { if (v.lines.some((l) => known(l) && value(l) !== l.right)) return; if (i === icons.length) return void found.add(String(values[v.ask])); for (let n = 1; n <= 60; n++) { values[icons[i]] = n; search(i + 1); } delete values[icons[i]]; };
    search(0); assert.equal(found.size, 1, JSON.stringify(v)); return options.filter((o) => found.has(o));
  },
  spatial_rotate({ visual: v, options, year, slot }) {
    const { turns, flips } = views(v.shape), start = v.mirror === 'flat' ? [flips[2]] : v.mirror ? [flips[0]] : [turns[0]], from = views(start[0]).turns, tiny = v.shape.length === 2;
    if (!tiny) assert.equal(new Set([...turns, ...flips]).size, 8, `${v.shape} is symmetrical`);
    assert(options.every((o) => [...turns, ...flips].includes(o.slice(5))));
    const good = v.turn ? [from[v.turn]] : v.mirror ? start : turns.slice(1); return options.filter((o) => good.includes(o.slice(5)));
  },
  odd_one_out({ prompt, options }) {
    const clue = prompt.replace(' Which one is the odd one out?', ''), look = LOOK[clue]; assert(look, prompt);
    const seen = options.map((o) => { const [, a, b] = o.split(':'); return look(a, b); }), counts = seen.map((x) => seen.filter((y) => y === x).length); assert.deepEqual([...counts].sort(), [1, 3, 3, 3], `${prompt} ${options}`); return options.filter((_, i) => counts[i] === 1);
  },
};
// The 4 turns of a shape, and the 4 turns of its mirror picture. The third flip is the one a mirror lying flat makes.
const views = (shape) => { const str = (g) => g.map((r) => r.join('')).join('|'), quarter = (g) => g[0].map((_, x) => g.map((r) => r[x]).reverse()), four = (g) => { const all = [g]; while (all.length < 4) all.push(quarter(all.at(-1))); return all.map(str); }, g = shape.split('|').map((r) => [...r]); return { turns: four(g), flips: four(g.map((r) => [...r].reverse())) }; };
// What a child sees after each clue in an odd one out.
const AXES = { isosceles: 1, kite: 1, arrowhead: 1, trapezium: 1, rectangle: 2, rhombus: 2, square: 4, hexagon: 6, octagon: 8, parallelogram: 0, scalene: 0 }, SPINS = ['parallelogram', 'square', 'hexagon', 'rhombus', 'rectangle', 'octagon'], digits = (a) => [...a].reduce((n, d) => n + +d, 0), size = (a) => { const all = a.split(','); assert.equal(new Set(all).size, all.length); return all.length; };
const LOOK = {
  'Count the corners.': (a) => +a, 'Count the dots.': size, 'Look at the blocks in twos.': (a) => a % 2, 'Look at the groups on each card.': (a) => new Set(a.split(',')).size === 1, 'Look for mirror lines.': (a) => AXES[a] > 0, 'Count the mirror lines.': (a) => AXES[a],
  'Look at how much is shaded.': (a) => { const [n, d] = a.split('/'); return n / d; }, 'Add up the digits of each number.': digits, 'Check two things: odd or even, and the digit total.': (a) => `${a % 2} ${digits(a)}`, 'Turn each shape halfway round. Does it look the same?': (a) => SPINS.includes(a),
  'Count the dots and the lines, then compare them.': (a, b) => { const lines = b.split(',').map((x) => x.split('-').map(Number)); assert(size(b) >= a - 1 && lines.every(([p, q]) => p !== q && p < a && q < a)); return Math.sign(lines.length - a) * (Math.abs(lines.length - a) === 1 ? 1 : 0) || lines.length - a; },
};
describe('Only one option is right', () => {
  for (const year of YEARS) test(`Year ${year}`, () => { for (const slot of SLOTS) for (let i = 0; i < 1500; i++) { const p = generateLogicPuzzle(year, slot); assertValidPuzzle(p); assert.deepEqual(right[p.domain](p), [p.answer], JSON.stringify(p)); assert.deepEqual(JSON.parse(JSON.stringify(p)), p); } });
});

// ---- Tabassum's rules for each age group ----
const many = (year, slot, domain, n = 1500) => Array.from({ length: n }, () => generateLogicPuzzle(year, slot)).filter((p) => p.domain === domain), each = (domain, check) => { for (const year of YEARS) for (const slot of SLOTS) { const list = many(year, slot, domain); assert(list.length > 100); list.forEach((p) => check(p, Math.floor((year - 1) / 3), slot === 'final')); } };
describe('Each puzzle fits its age group', () => {
  test('an odd one out is never a times table or a square number in disguise', () => each('odd_one_out', (p) => {
    assert.doesNotMatch(`${p.prompt} ${p.explanation}`, /times table|\btimes\b|multipl|×|square number|prime|divi/i);
    if (!p.options[0].startsWith('num:')) return;
    const other = +p.answer.slice(4), same = p.options.filter((o) => o !== p.answer).map((o) => +o.slice(4));
    for (let t = 3; t <= 12; t++) assert(!(same.every((n) => n % t === 0) && other % t), `${p.options} hides the ${t} times table`);
    assert(!same.every((n) => Number.isInteger(Math.sqrt(n))), `${p.options} hides square numbers`);
  }));
  test('every turned or flipped shape has one gold square to follow, and the mirror line is given', () => each('spatial_rotate', (p, stage, final) => {
    for (const s of [p.visual.shape, ...p.options.map((o) => o.slice(5))]) assert.equal(s.split('O').length, 2, s);
    const { turns } = views(p.visual.shape), wrong = p.options.filter((o) => o !== p.answer).map((o) => o.slice(5)), spun = wrong.filter((o) => turns.includes(o)).length, tiles = p.visual.shape.replace(/[.|]/g, '').length;
    if (stage === 0) assert(p.visual.mirror && !p.visual.turn && tiles <= 3); else assert(tiles >= 4);
    if (stage === 1) assert(!p.visual.mirror && (final ? p.visual.turn && spun === 1 : spun === 0));
    if (stage === 2) { assert.equal(spun, 2); assert(p.visual.turn && !!p.visual.mirror === final); }
    if (/mirror/.test(p.prompt)) assert(p.visual.mirror); if (/ turn /.test(p.prompt) || / turn\./.test(p.prompt)) assert(p.visual.turn);
  }));
  test('grids go from dots and blocks, to a rule each way, to rules in two parts', () => each('matrix', (p, stage) => { assert.equal(p.visual.look === 'numbers', stage > 0); assert.equal(p.visual.cells.length, stage ? 9 : 4); if (stage === 1) assert.match(p.prompt, /across and one rule going down/); }));
  test('scales have 1 shape, then 2, then up to 3, and the last puzzle is never easier', () => each('balance_scale', (p, stage, final) => { const shapes = new Set(p.visual.lines.flatMap((l) => l.left.map((x) => x[0])).filter((x) => typeof x === 'string')).size; assert.equal(shapes, stage === 2 && final ? 3 : Math.min(stage + 1, 2)); if (stage === 0) assert.equal(p.visual.lines[0].left.length, final ? 2 : 1); }));
  test('each explanation is one short sentence', () => { for (const d of EXPECTED_DOMAINS) each(d, (p) => { assert(p.explanation.trim()); assert.match(p.explanation, /^[^.!?]+\.$/); }); });
});
