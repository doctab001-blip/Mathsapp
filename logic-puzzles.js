// Makes the brain puzzles that come halfway through a round and at the end. No page code in here, so tests/logic-puzzles.js can test it alone.
// logic-card.js draws them. The types are in types/logic-puzzles.ts.
//
// A puzzle has 4 different options, and one answer that is one of them. It is tagged type 'logic' and is never one of the round's questions,
// so it cannot change the maths score, the topic's stars, the Smart Detour or the Pit Stop.
//   matrix          a grid of dots or numbers with one missing
//   balance_scale   shapes that stand for numbers
//   spatial_rotate  a shape that was turned, or seen in a mirror
//   odd_one_out     four pictures, and one breaks the rule
// Options are short codes: '12' is a number, 'grid:X.|XX' a shape on squares, 'poly:5:20:40' a shape with 5 sides, 'dots:0,4' dots on a 3 by 3 grid,
// 'frac:2/4:pie' a picture with 2 of 4 parts shaded, 'shape:kite:10' a named shape and 'num:17' a number card.
(function (root) {
  const DOMAINS = ['matrix', 'balance_scale', 'spatial_rotate', 'odd_one_out'];
  const helper = (rand) => {
    const int = (a, b) => a + Math.floor(rand() * (b - a + 1)), shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    return { int, shuffle, pick: (list) => list[int(0, list.length - 1)], some: (list, n) => shuffle(list).slice(0, n), flip: () => rand() < 0.5 };
  };
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  // Four whole numbers above zero: the answer and 3 near misses. Numbers in avoid would also be a fair answer, so they are left out.
  const numbers = (r, answer, near, avoid = () => false) => {
    const wrong = [...new Set([...r.shuffle(near), ...r.shuffle([1, -1, 2, -2]).map((n) => answer + n), ...range(3, 30).map((n) => answer + n)])].filter((n) => Number.isInteger(n) && n > 0 && n !== answer && !avoid(n));
    return r.shuffle([answer, ...wrong.slice(0, 3)]).map(String);
  };

  // ---- 1. Pattern grids ----
  // Whether a full 3 by 3 grid follows a simple rule along its rows, down its columns or from start to finish.
  const follows = (g) => {
    const lines = (at) => [0, 1, 2].map((i) => [0, 1, 2].map((j) => g[at(i, j)])), same = (l, f) => l.every((x) => Math.abs(f(x) - f(l[0])) < 1e-9);
    const rule = (l) => { const first = [([a, b]) => b - a, ([a, b]) => b / a], then = [([, b, c]) => c - b, ([, b, c]) => c / b]; return (first.some((f) => same(l, f)) && then.some((f) => same(l, f))) || [([a, b, c]) => c - a - b, ([a, b, c]) => c - a * b, ([a, b, c]) => c - a * a - b, ([a, b, c]) => c - a - b * b, ([a, b, c]) => c + a - b, ([a, b, c]) => c + b - a].some((f) => same(l, f)); };
    const step = g.slice(1).map((n, i) => n - g[i]);
    return rule(lines((i, j) => i * 3 + j)) || rule(lines((i, j) => j * 3 + i)) || step.every((n, i) => i < 2 || n === step[i - 2]);
  };
  const small = (r, year) => {
    const top = [4, 10, 20][year - 1], d = r.int(1, [3, 5, 10][year - 1]), a = r.int(1, top); let down = r.int(1, [2, 5, 10][year - 1]); if (down === d) down++;
    const b = a + down, answer = b + d, times = (b * (a + d)) / a, look = year === 1 ? 'dots' : 'numbers';
    return { prompt: year === 1 ? 'Both rows add the same number of dots. How many go in the empty box?' : 'Both rows add the same amount. Which number is missing?', visual: { t: 'matrix', cols: 2, look, colour: r.pick(['teal', 'coral', 'lilac']), cells: [a, a + d, b, null] },
      options: numbers(r, answer, [answer - d, answer + d, b, a + d + down * 2], (n) => n === times), answer: String(answer), explanation: `Each row adds ${d}, so ${b} + ${d} = ${answer}.` };
  };
  const big = (r, year, final) => {
    const kind = r.pick(year < 7 ? ['add', 'times'] : year === 7 ? ['sum', 'alternate'] : year === 8 ? ['sum', 'alternate', 'product'] : ['alternate', 'product', 'square']), more = year + (final ? 1 : 0);
    let g, prompt = 'Every row follows the same rule. Which number is missing?', spots = final ? [6, 7, 8] : [8], why;
    if (kind === 'add') { const d = r.int(2, more * 3 - 4), s = r.some(range(1, more * 6), 3); g = s.flatMap((n) => [n, n + d, n + 2 * d]); why = () => `Each row adds ${d} every time.`; }
    if (kind === 'times') { const k = r.int(2, more > 5 ? 4 : 3), s = r.some(range(1, more + 2), 3); g = s.flatMap((n) => [n, n * k, n * k * k]); why = () => `Each row multiplies by ${k} every time.`; }
    if (kind === 'sum') { g = [0, 1, 2].flatMap(() => { const a = r.int(3, more * 5), b = r.int(3, more * 5); return [a, b, a + b]; }); why = () => `In each row, the first two add up: ${g[6]} + ${g[7]} = ${g[8]}.`; }
    if (kind === 'product') { g = [0, 1, 2].flatMap(() => { const a = r.int(2, more + 1), b = r.int(2, 9); return [a, b, a * b]; }); why = () => `In each row, the first two multiply: ${g[6]} × ${g[7]} = ${g[8]}.`; }
    if (kind === 'square') { g = [0, 1, 2].flatMap(() => { const a = r.int(2, 9), b = r.int(1, 9); return [a, b, a * a + b]; }); spots = [8]; why = () => `Square the first, then add the second: ${g[6]}² + ${g[7]} = ${g[8]}.`; }
    if (kind === 'alternate') { const [p, q] = r.some(range(1, more), 2), s = r.int(1, 12); g = range(0, 8).map((i) => s + Math.ceil(i / 2) * p + Math.floor(i / 2) * q); prompt = 'Read the grid like a book. The steps take turns. Which number is missing?'; spots = [4, 5, 7, 8]; why = () => `The steps take turns: add ${p}, then add ${q}.`; }
    const at = r.pick(spots), answer = g[at], fill = (n) => g.map((x, i) => (i === at ? n : x));
    return { prompt, visual: { t: 'matrix', cols: 3, look: 'numbers', cells: fill(null) }, options: numbers(r, answer, [answer + 10, answer - 10, answer + 3, answer - 3, g[at - 1], answer + g[at - 1] - g[at - 2]], (n) => follows(fill(n))), answer: String(answer), explanation: why() };
  };
  const matrix = (r, year, final) => (year < 4 ? small(r, year) : big(r, year, final));

  // ---- 2. Shapes that stand for numbers ----
  // Each line has shapes on the left with their signs, such as [['star', 2, '+'], ['circle', 1, '+']], and a number on the right. It can be worked out line by line.
  const ICONS = ['star', 'triangle', 'circle', 'square'], line = (left, right) => ({ left, right });
  const balance_scale = (r, year, final) => {
    const [a, b, c] = r.some(ICONS, 3), top = [5, 8, 10, 10, 12, 15, 12, 15, 20][year - 1], x = r.int(1, top), y = r.int(1, top) + (final ? 1 : 0), z = r.int(2, top), done = (lines, ask, answer, near, explanation) => ({ prompt: `Every ${ask} is the same number. What is one ${ask} worth?`, visual: { t: 'balance', scales: year < 4, lines, ask }, options: numbers(r, answer, near), answer: String(answer), explanation });
    if (year < 4) return done([line([[a, 2, '+']], 2 * x), line([[a, 1, '+'], [b, 1, '+']], x + y)], b, y, [x, x + y, y + x + x], `Two ${a}s make ${2 * x}, so one is ${x}. ${x + y} − ${x} = ${y}.`);
    const k = r.int(3, 4), kind = r.pick(year < 7 ? ['two', ...(year > 4 ? ['chain'] : [])] : ['chain', 'differ', 'product']);
    if (kind === 'two') return done([line([[a, 3, '+']], 3 * x), line([[a, 1, '+'], [b, 2, '+']], x + 2 * y)], b, y, [2 * y, x, x + y], `One ${a} is ${x}. ${x + 2 * y} − ${x} = ${2 * y}, and half is ${y}.`);
    if (kind === 'chain') { const n = year < 7 ? 1 : 2; return done([line([[a, year < 7 ? 2 : k, '+']], (year < 7 ? 2 : k) * x), line([[a, 1, '+'], [b, 1, '+']], x + y), line([[b, 1, '+'], [c, n, '+']], y + n * z)], c, z, [x, y, n * z, y + z], `The ${a} is ${x} and the ${b} is ${y}, so the ${c} is ${z}.`); }
    if (kind === 'product') return done([line([[a, k, '+']], k * x), line([[a, 1, '×'], [b, 1, '×']], x * y), line([[b, 1, '+'], [c, 1, '+']], y + z)], c, z, [x, y, y + z, x * y], `The ${a} is ${x} and the ${b} is ${y}, so the ${c} is ${z}.`);
    return done([line([[a, 1, '+'], [b, 1, '+']], x + y + y), line([[a, 1, '+'], [b, 1, '−']], x)], b, y, [x, x + y, 2 * y, x + 2 * y], `The totals differ by ${2 * y}. That is two ${b}s, so one is ${y}.`);
  };

  // ---- 3. Turned or flipped ----
  // Each shape looks different in all 8 ways of turning and flipping it. O is a gold square.
  const SHAPES = [['X.|X.|XX', 'XX|XX|X.', 'X.|XX|X.|X.'], ['.XX|XX.|.X.', 'X.|X.|XX|.X', 'X.|XX|X.|X.', 'XXX|X..|XX.'], ['XO.|XX.|..X', 'OXX|X..|XX.', '.XO|XX.|.X.', 'X.O|XXX|.X.', 'XX.|.XO|.X.']];
  const turn = (s) => { const g = s.split('|'); return range(0, g[0].length - 1).map((x) => g.map((row) => row[x]).reverse().join('')).join('|'); };
  const turned = (s, n) => (n ? turned(turn(s), n - 1) : s), flipped = (s) => s.split('|').map((row) => [...row].reverse().join('')).join('|');
  const spatial_rotate = (r, year) => {
    const s = turned(r.pick(SHAPES[year < 4 ? 0 : year < 7 ? 1 : 2]), r.int(0, 3)), back = flipped(s), mirror = year < 3 || r.flip(), answer = mirror ? back : turned(s, year < 6 ? r.pick([1, 3]) : r.int(1, 3));
    const wrong = mirror ? (year < 3 ? [s, turned(s, 2), turned(back, 2)] : r.some([s, turned(s, 1), turned(s, 2), turned(s, 3), turned(back, 2)], 3)) : r.some([0, 1, 2, 3].map((n) => turned(back, n)), 3);
    return { prompt: mirror ? 'The dashed line is a mirror. Which picture is in the mirror?' : 'Which picture is this shape turned around, but not flipped over?', visual: { t: 'spatial', shape: s, mirror }, options: r.shuffle([answer, ...wrong]).map((g) => `grid:${g}`), answer: `grid:${answer}`,
      explanation: mirror ? 'A mirror swaps left and right. Up and down stay the same.' : 'This one only turned. The other three are flipped, like in a mirror.' };
  };

  // ---- 4. Odd one out ----
  // The prompt always says what to look at, so only one picture can be the odd one.
  const WORDS = { 3: 'three', 4: 'four', 5: 'five', 6: 'six' }, SHADED = { 'one half': ['1/2', '2/4', '3/6', '4/8'], 'one third': ['1/3', '2/6', '3/9'], 'one quarter': ['1/4', '2/8', '3/12'], 'three quarters': ['3/4', '6/8', '9/12'] };
  const odd = (r, clue, same, other, explanation) => ({ prompt: `${clue} Which one is the odd one out?`, visual: null, options: r.shuffle([...same, other]), answer: other, explanation });
  const ODD = {
    sides(r) { const [n, m] = r.some([3, 4, 5, 6], 2), size = r.shuffle([30, 36, 41, 46]), tilt = r.shuffle([0, 10, 21, 33]), make = (k, i) => `poly:${k}:${tilt[i]}:${size[i]}`; return odd(r, 'Count the sides.', [0, 1, 2].map((i) => make(n, i)), make(m, 3), `Three shapes have ${WORDS[n]} sides. This one has ${WORDS[m]}.`); },
    dots(r) { const n = r.int(3, 6), m = n + r.pick([1, -1]), seen = new Set(); while (seen.size < 3) seen.add(`dots:${r.some(range(0, 8), n).sort().join()}`); return odd(r, 'Count the dots.', [...seen], `dots:${r.some(range(0, 8), m).sort().join()}`, `Three cards have ${n} dots. This one has ${m}.`); },
    even(r, year) { const e = r.flip() ? 0 : 1, pool = range(1, year * 15), of = (k) => pool.filter((n) => n % 2 === k), o = r.pick(of(1 - e)); return odd(r, `Look for ${e ? 'odd' : 'even'} numbers.`, r.some(of(e), 3).map((n) => `num:${n}`), `num:${o}`, `Three numbers are ${e ? 'odd' : 'even'}. But ${o} is ${e ? 'even' : 'odd'}.`); },
    shaded(r) { const [a, b] = r.some(Object.keys(SHADED), 2), how = r.pick(['pie', 'bar']); return odd(r, 'Look at how much is shaded.', r.some(SHADED[a], 3).map((f) => `frac:${f}:${how}`), `frac:${r.pick(SHADED[b])}:${how}`, `Three pictures show ${a}. This one shows ${b}.`); },
    table(r, year) { const t = r.int(3, year + 3), o = t * r.int(3, 11) + r.int(1, t - 1); return odd(r, `Think about the ${t} times table.`, r.some(range(2, 12), 3).map((n) => `num:${n * t}`), `num:${o}`, `${o} is not in the ${t} times table. The others are.`); },
    mirror(r) { return odd(r, 'Look for mirror lines.', r.some(['isosceles', 'square', 'kite', 'hexagon', 'arrowhead', 'rectangle'], 3).map((s) => `shape:${s}:0`), `shape:${r.pick(['parallelogram', 'scalene'])}:0`, 'You cannot fold this one into two matching halves.'); },
    prime(r) { const o = r.pick([15, 21, 25, 27, 33, 35, 39, 49, 51, 57]), k = range(2, 9).find((n) => o % n === 0); return odd(r, 'Think about prime numbers.', r.some([7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53], 3).map((n) => `num:${n}`), `num:${o}`, `${o} is not prime, because ${k} × ${o / k} = ${o}.`); },
    square(r) { const n = r.int(3, 11), o = n * n + r.int(1, 2 * n); return odd(r, 'Think about square numbers.', r.some(range(2, 12), 3).map((k) => `num:${k * k}`), `num:${o}`, `${o} is not a square number. It is between ${n}² and ${n + 1}².`); },
    spin(r) { return odd(r, 'Turn each shape halfway round. Does it look the same?', r.some(['parallelogram', 'square', 'hexagon', 'rhombus', 'rectangle', 'octagon'], 3).map((s) => `shape:${s}:0`), `shape:${r.pick(['kite', 'isosceles', 'trapezium', 'arrowhead'])}:0`, 'Halfway round, this one looks different. The others look the same.'); },
  };
  const odd_one_out = (r, year) => ODD[r.pick([['sides', 'dots'], ['sides', 'dots', 'even'], ['sides', 'even'], ['shaded', 'table'], ['shaded', 'table', 'mirror'], ['shaded', 'table', 'mirror'], ['prime', 'square', 'mirror'], ['prime', 'square', 'spin'], ['prime', 'square', 'spin']][year - 1])](r, year);

  const MAKE = { matrix, balance_scale, spatial_rotate, odd_one_out };
  let last = '';
  // slot is 'checkpoint' (halfway) or 'final' (the end, a little harder). A year outside 1 to 9 uses the nearest one. The same kind never comes twice in a row.
  const generateLogicPuzzle = (yearLevel, slot, rand = Math.random) => {
    const r = helper(rand), year = Math.min(9, Math.max(1, Math.round(yearLevel) || 1)), domain = r.pick(DOMAINS.filter((d) => d !== last)); last = domain;
    return { type: 'logic', domain, slot: slot === 'final' ? 'final' : 'checkpoint', year, ...MAKE[domain](r, year, slot === 'final') };
  };

  const api = { DOMAINS, generateLogicPuzzle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LogicPuzzles = api;
})(this);
