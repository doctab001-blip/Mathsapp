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
// 'frac:2/4:pie' a picture with 2 of 4 parts shaded, 'shape:kite' a named shape, 'num:17' a number card, 'pairs:7' blocks in twos,
// 'groups:2,2,3' blocks in groups and 'net:4:0-1,1-2' dots joined by lines.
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

  // Each kind has three stages: Years 1 to 3, 4 to 6 and 7 to 9. final is true for the puzzle at the end of a round, which is always the harder one.
  const stage = (year) => Math.floor((year - 1) / 3);

  // ---- 1. Pattern grids ----
  // Whether a full 3 by 3 grid follows a rule a child could fairly see: along its rows, down its columns or from start to finish.
  const follows = (g) => {
    const lines = (at) => [0, 1, 2].map((i) => [0, 1, 2].map((j) => g[at(i, j)])), same = (l, f) => l.every((x) => Math.abs(f(x) - f(l[0])) < 1e-9);
    const rule = (l) => { const first = [([a, b]) => b - a, ([a, b]) => b / a], then = [([, b, c]) => c - b, ([, b, c]) => c / b]; return (first.some((f) => same(l, f)) && then.some((f) => same(l, f))) || [([a, b, c]) => c - a - b, ([a, b, c]) => c - a * b, ([a, b, c]) => c - a * a - b, ([a, b, c]) => c - a - b * b, ([a, b, c]) => c + a - b, ([a, b, c]) => c + b - a, ([a, b, c]) => c - 2 * a - b, ([a, b, c]) => c - a - 2 * b, ([a, b, c]) => c - 2 * (a + b)].some((f) => same(l, f)); };
    const step = g.slice(1).map((n, i) => n - g[i]);
    return rule(lines((i, j) => i * 3 + j)) || rule(lines((i, j) => j * 3 + i)) || step.every((n, i) => i < 2 || n === step[i - 2]);
  };
  const gridOf = (r, prompt, g, at, near, explanation) => {
    const fill = (n) => g.map((x, i) => (i === at ? n : x));
    return { prompt, visual: { t: 'matrix', cols: 3, look: 'numbers', cells: fill(null) }, options: numbers(r, g[at], near, (n) => follows(fill(n))), answer: String(g[at]), explanation };
  };
  const matrix = (r, year, final) => {
    // Years 1 to 3: the total stays the same, however it is split.
    if (year < 4) {
      const look = r.pick(['dots', 'blocks']), top = [6, 8, 11][year - 1] + (final ? 1 : 0), total = r.int(top - 2, top), a = r.int(1, total - 1), c = r.pick(range(1, total - 1).filter((n) => n !== a && 2 * n !== total && n !== total - a)) ?? a, answer = total - c;
      return { prompt: `Both rows have the same number of ${look} altogether. How many are missing?`, visual: { t: 'matrix', cols: 2, look, colour: r.pick(['teal', 'coral', 'lilac']), cells: [a, total - a, c, null] }, options: numbers(r, answer, [total, total - a, c]), answer: String(answer), explanation: `The top row has ${total}, and ${total} − ${c} = ${answer}.` };
    }
    // Years 4 to 6: one rule across and another rule down.
    if (year < 7) {
      const times = final && year > 4, [p, q] = times ? r.some([2, 3], 2) : r.some(range(2, year + (final ? 6 : 1)), 2), s = r.int(1, times ? year - 2 : year * 3), g = range(0, 8).map((i) => { const x = i % 3, y = Math.floor(i / 3); return times ? s * p ** x * q ** y : s + p * x + q * y; }), at = r.pick(final ? [0, 4, 6] : [8, 5]), up = times ? (n) => n * q : (n) => n + q;
      return gridOf(r, 'There is one rule going across and one rule going down. Which number is missing?', g, at, [up(g[at]), g[at] + p, g[at] - q, g[at] + p + q], times ? `Going across is × ${p}, and going down is × ${q}.` : `Going across adds ${p}, and going down adds ${q}.`);
    }
    // Years 7 to 9: rules with two parts.
    const kind = r.pick(final ? (year === 7 ? ['border', 'double'] : ['border', 'double', 'square']) : ['alternate', 'area']), top = year + (final ? 2 : 0), rows = (f) => [0, 1, 2].flatMap(() => { const a = r.int(2, top), b = r.int(2, 9); return [a, b, f(a, b)]; });
    if (kind === 'alternate') { const [p, q] = r.some(range(1, year), 2), s = r.int(1, 12), at = r.pick([4, 5, 7, 8]), g = range(0, 8).map((i) => s + Math.ceil(i / 2) * p + Math.floor(i / 2) * q); return gridOf(r, 'Read the grid like a book. The steps take turns. Which number is missing?', g, at, [g[at - 1] + p, g[at - 1] + q, g[at] + 3, g[at] - 3].filter((n) => n !== g[at]), `The steps take turns: add ${p}, then add ${q}.`); }
    const [f, why] = { area: [(a, b) => a * b, (a, b, c) => `Length times width gives the area: ${a} × ${b} = ${c}.`], border: [(a, b) => 2 * (a + b), (a, b, c) => `Add the first two, then double: ${a} + ${b} = ${a + b}, doubled is ${c}.`], double: [(a, b) => 2 * a + b, (a, b, c) => `Double the first, then add the second: ${2 * a} + ${b} = ${c}.`], square: [(a, b) => a * a + b, (a, b, c) => `Square the first, then add the second: ${a}² + ${b} = ${c}.`] }[kind];
    const g = rows(f), [a, b, c] = g.slice(6);
    return gridOf(r, kind === 'area' ? 'Each row is a rectangle: length, width, area. Which number is missing?' : 'Each row uses its first two numbers to make the third. Which number is missing?', g, 8, [a + b, a * b, c + 10, c - b, c + a], why(a, b, c));
  };

  // ---- 2. Shapes that stand for numbers ----
  // Each line has shapes on the left with their signs, such as [['star', 2, '+'], ['circle', 1, '+']], and a number on the right. A number in place of a shape is a weight.
  const ICONS = ['star', 'triangle', 'circle', 'square'], line = (left, right) => ({ left, right });
  const balance_scale = (r, year, final) => {
    const [a, b, c] = r.some(ICONS, 3), top = [4, 5, 6, 8, 10, 12, 10, 12, 15][year - 1], x = r.int(final ? 2 : 1, top), y = r.int(2, top), z = r.int(2, top), done = (lines, ask, answer, near, explanation) => ({ prompt: year < 4 ? `The scales balance. How much is one ${ask}?` : `Every ${ask} is the same number. What is one ${ask} worth?`, visual: { t: 'balance', scales: year < 4, lines, ask }, options: numbers(r, answer, near), answer: String(answer), explanation });
    // Years 1 to 3: one shape. At the end there is a weight next to it.
    if (year < 4) {
      const k = year === 3 ? 3 : 2, n = final && year === 1 ? 1 : final ? 2 : k, w = final ? r.int(1, year + 3) : 0, t = n * x + w;
      if (n === 1) return done([line([[a, 1, '+'], [w, 1, '+']], t)], a, x, [t, w, t + w], `Take away the weight: ${t} − ${w} = ${x}.`);
      return done([line([[a, n, '+'], ...(w ? [[w, 1, '+']] : [])], t)], a, x, [t, t - w, t - n], w ? `Take away ${w}, then two ${a}s make ${2 * x}, so one is ${x}.` : `${n === 2 ? 'Two' : 'Three'} equal ${a}s make ${t}, so one is ${x}.`);
    }
    // Years 4 to 6: find one shape, then use it to find the other.
    if (year < 7) return final ? done([line([[a, 3, '+']], 3 * x), line([[a, 1, '+'], [b, 2, '+']], x + 2 * y)], b, y, [2 * y, x, x + y], `One ${a} is ${x}, then ${x + 2 * y} − ${x} = ${2 * y}, and half is ${y}.`) : done([line([[a, 2, '+']], 2 * x), line([[a, 1, '+'], [b, 1, '+']], x + y)], b, y, [x, x + y, y + 2 * x], `One ${a} is ${x}, so the ${b} is ${x + y} − ${x} = ${y}.`);
    // Years 7 to 9: two shapes at once, then three.
    if (!final) return done([line([[a, 1, '+'], [b, 1, '+']], x + y + y), line([[a, 1, '+'], [b, 1, '−']], x)], b, y, [x, x + y, 2 * y, x + 2 * y], `The totals differ by ${2 * y}, which is two ${b}s, so one is ${y}.`);
    const why = `The ${a} is ${x} and the ${b} is ${y}, so the ${c} is ${z}.`, k = r.int(3, 4);
    return r.flip() ? done([line([[a, k, '+']], k * x), line([[a, 1, '×'], [b, 1, '×']], x * y), line([[b, 1, '+'], [c, 1, '+']], y + z)], c, z, [x, y, y + z, x * y], why) : done([line([[a, k, '+']], k * x), line([[a, 1, '+'], [b, 1, '+']], x + y), line([[b, 1, '+'], [c, 2, '+']], y + 2 * z)], c, z, [x, y, 2 * z, y + z], why);
  };

  // ---- 3. Turned or flipped ----
  // O is the gold square to follow. Apart from the 2-square shape, each one looks different in all 8 ways of turning and flipping it.
  const SHAPES = [['X.|XO', 'XX|.O'], ['X.|X.|XO', 'XX|XX|O.', 'O.|XX|X.|X.', '.XX|OX.|.X.', 'X.|X.|XX|.O'], ['XO.|XX.|..X', 'OXX|X..|XX.', '.XO|XX.|.X.', 'X.O|XXX|.X.', 'XX.|.XO|.X.']];
  const turn = (s) => { const g = s.split('|'); return range(0, g[0].length - 1).map((x) => g.map((row) => row[x]).reverse().join('')).join('|'); };
  const turned = (s, n) => (n ? turned(turn(s), n - 1) : s), flipped = (s) => s.split('|').map((row) => [...row].reverse().join('')).join('|'), upended = (s) => s.split('|').reverse().join('|');
  const TURNS = { 1: 'a quarter turn clockwise', 2: 'a half turn', 3: 'a quarter turn anticlockwise' };
  const spatial_rotate = (r, year, final) => {
    const made = (prompt, visual, answer, wrong, explanation) => ({ prompt, visual: { t: 'spatial', mirror: null, turn: null, ...visual }, options: r.shuffle([answer, ...wrong]).map((g) => `grid:${g}`), answer: `grid:${answer}`, explanation });
    // Years 1 to 3: a flip of 2 squares side by side, or of 3 squares. At the end the mirror can also lie flat.
    if (year < 4) {
      const mirror = final && r.flip() ? 'flat' : 'upright', flip = mirror === 'flat' ? upended : flipped, tiny = !final && year < 3, s = tiny ? r.pick(['XO', 'OX']) : turned(r.pick(SHAPES[0]), r.int(0, 3)), answer = flip(s);
      return made('The dashed line is a mirror. Which picture is in the mirror?', { shape: s, mirror }, answer, range(0, 3).flatMap((n) => [turned(s, n), turned(flipped(s), n)]).filter((g, i, all) => g !== answer && all.indexOf(g) === i && (tiny || [s, flipped(s), upended(s), turned(s, 2)].includes(g))), mirror === 'flat' ? 'This mirror swaps top and bottom, so follow the gold square.' : 'This mirror swaps left and right, so follow the gold square.');
    }
    const s = turned(r.pick(SHAPES[stage(year)]), r.int(0, 3)), back = flipped(s);
    // Years 4 to 6: turned or flipped? At the end the turn is named, and another turn is one of the traps.
    if (year < 7) {
      const n = r.pick(final ? [1, 2, 3] : [1, 2]), flips = r.some(range(0, 3).map((k) => turned(back, k)), final ? 2 : 3);
      return final ? made(`Give this shape ${TURNS[n]}. Which picture do you get?`, { shape: s, turn: n }, turned(s, n), [turned(s, r.pick([1, 2, 3].filter((k) => k !== n))), ...flips], 'Turning never flips a shape, so follow the gold square round.') : made('Which picture is this shape turned round, but not flipped over?', { shape: s }, turned(s, n), flips, 'This one only turned, and the other three were flipped over.');
    }
    // Years 7 to 9: the traps are always 2 pictures that were only turned and 1 that was also flipped.
    const n = r.pick(final ? [1, 3] : [1, 2, 3]), answer = turned(final ? back : s, n), spun = r.some(range(final ? 0 : 1, 3).map((k) => turned(s, k)).filter((g) => g !== answer), 2), flip = r.pick(range(0, 3).map((k) => turned(back, k)).filter((g) => g !== answer));
    return final ? made(`Flip this shape in the mirror. Then give it ${TURNS[n]}. Which picture do you get?`, { shape: s, mirror: 'upright', turn: n }, answer, [...spun, flip], 'Flip first, then turn, and follow the gold square through both steps.') : made(`Give this shape ${TURNS[n]}. Which picture do you get?`, { shape: s, turn: n }, answer, [...spun, flip], 'Turning never flips a shape, so follow the gold square round.');
  };

  // ---- 4. Odd one out ----
  // Every rule is about how the thing is built, never a times table. The prompt always says what to look at, so only one picture can be the odd one.
  const WORDS = { 3: 'three', 4: 'four', 5: 'five', 6: 'six' }, SHADED = { 'one half': ['1/2', '2/4', '3/6', '4/8'], 'one third': ['1/3', '2/6', '3/9'], 'one quarter': ['1/4', '2/8', '3/12'], 'three quarters': ['3/4', '6/8', '9/12'] };
  const odd = (r, clue, same, other, explanation) => ({ prompt: `${clue} Which one is the odd one out?`, visual: null, options: r.shuffle([...same, other]), answer: other, explanation });
  const digits = (n) => [...String(n)].reduce((t, d) => t + +d, 0), COMPARE = { '-1': 'one line fewer than dots', 0: 'as many lines as dots', 1: 'one line more than dots' };
  // Dots in a ring joined by lines. The lines always hold together as one piece.
  const net = (r, dots, lines) => { const way = r.shuffle(range(0, dots - 1)), key = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`), used = new Set(way.slice(1).map((d, i) => key(way[i], d))); while (used.size < lines) { const [a, b] = r.some(way, 2); used.add(key(a, b)); } return `net:${dots}:${[...used].sort().join()}`; };
  // Numbers that would also fit a times table or the square numbers are dealt again, so the digits are the only way to see it.
  const disguised = (same, other) => range(3, 12).some((t) => same.every((n) => n % t === 0) && other % t) || same.every((n) => Number.isInteger(Math.sqrt(n)));
  const cards = (r, clue, most, all, other, why) => { let same, o; do { const sum = r.pick([5, 7, 8, 10, 11]); same = r.some(range(12, most).filter((n) => all(n, sum)), 3); o = r.pick(range(12, most).filter((n) => other(n, sum))); } while (disguised(same, o)); return odd(r, clue, same.map((n) => `num:${n}`), `num:${o}`, why(o, digits(same[0]))); };
  const ODD = {
    corners(r, year) { const [n, m] = r.some(range(3, year < 2 ? 5 : 6), 2), size = r.shuffle([30, 36, 41, 46]), tilt = r.shuffle([0, 10, 21, 33]), make = (k, i) => `poly:${k}:${tilt[i]}:${size[i]}`; return odd(r, 'Count the corners.', [0, 1, 2].map((i) => make(n, i)), make(m, 3), `Three shapes have ${WORDS[n]} corners, and this one has ${WORDS[m]}.`); },
    dots(r) { const n = r.int(3, 6), m = n + r.pick([1, -1]), seen = new Set(); while (seen.size < 3) seen.add(`dots:${r.some(range(0, 8), n).sort().join()}`); return odd(r, 'Count the dots.', [...seen], `dots:${r.some(range(0, 8), m).sort().join()}`, `Three cards have ${n} dots, and this one has ${m}.`); },
    pairs(r) { const e = r.int(0, 1), of = (k) => range(3, 10).filter((n) => n % 2 === k), o = r.pick(of(1 - e)); return odd(r, 'Look at the blocks in twos.', r.some(of(e), 3).map((n) => `pairs:${n}`), `pairs:${o}`, e ? 'Here every block has a partner, but the others leave one alone.' : 'Here one block has no partner, but the others all pair up.'); },
    groups(r) { const g = r.pick(['2,3', '2,2,3', '3,4', '3,3,2', '2,4', '3,2,2']); return odd(r, 'Look at the groups on each card.', r.some(['2,2', '2,2,2', '3,3', '3,3,3', '4,4', '1,1,1'], 3).map((x) => `groups:${x}`), `groups:${g}`, 'These groups are not equal, but the other cards have equal groups.'); },
    mirror(r) { return odd(r, 'Look for mirror lines.', r.some(['isosceles', 'square', 'kite', 'hexagon', 'arrowhead', 'rectangle'], 3).map((s) => `shape:${s}`), `shape:${r.pick(['parallelogram', 'scalene'])}`, 'You cannot fold this one into two matching halves.'); },
    shaded(r) { const [a, b] = r.some(Object.keys(SHADED), 2), how = r.pick(['pie', 'bar']); return odd(r, 'Look at how much is shaded.', r.some(SHADED[a], 3).map((f) => `frac:${f}:${how}`), `frac:${r.pick(SHADED[b])}:${how}`, `Three pictures show ${a}, and this one shows ${b}.`); },
    digits: (r) => cards(r, 'Add up the digits of each number.', 99, (n, s) => digits(n) === s, (n, s) => Math.abs(digits(n) - s) === 1, (o, s) => `Three have digits that add to ${s}, and this one makes ${digits(o)}.`),
    twoChecks: (r, year) => { const last = r.flip(), good = (n, s) => n % 2 === 0 && digits(n) === s; return cards(r, 'Check two things: odd or even, and the digit total.', year < 7 ? 99 : 500, good, (n, s) => (last ? n % 2 === 1 && digits(n) === s : n % 2 === 0 && Math.abs(digits(n) - s) <= 2 && digits(n) !== s), (o, s) => (last ? `All digits add to ${s}, but only ${o} is odd.` : `All are even, but the digits of ${o} do not add to ${s}.`)); },
    axes(r) { const [o, n] = r.pick([['rectangle', '2'], ['rhombus', '2'], ['square', '4'], ['parallelogram', 'no']]); return odd(r, 'Count the mirror lines.', r.some(['isosceles', 'kite', 'arrowhead', 'trapezium'], 3).map((s) => `shape:${s}`), `shape:${o}`, `Three shapes have 1 mirror line, and this one has ${n}${n === 'no' ? 'ne' : ''}.`); },
    spin(r) { return odd(r, 'Turn each shape halfway round. Does it look the same?', r.some(['parallelogram', 'square', 'hexagon', 'rhombus', 'rectangle', 'octagon'], 3).map((s) => `shape:${s}`), `shape:${r.pick(['kite', 'isosceles', 'trapezium', 'arrowhead'])}`, 'Halfway round, this one looks different, but the others look the same.'); },
    nets(r) { const [d, e] = r.some([-1, 0, 1], 2), size = r.shuffle([4, 5, 6]), v = r.pick([4, 5, 6]); return odd(r, 'Count the dots and the lines, then compare them.', size.map((n) => net(r, n, n + d)), net(r, v, v + e), `Three have ${COMPARE[d]}, but this has ${COMPARE[e]}.`); },
  };
  const ODD_KINDS = [[['corners', 'dots'], ['pairs', 'groups']], [['mirror', 'shaded'], ['digits', 'twoChecks']], [['mirror', 'axes', 'twoChecks'], ['spin', 'nets', 'axes']]];
  const odd_one_out = (r, year, final) => ODD[r.pick(ODD_KINDS[stage(year)][final ? 1 : 0])](r, year);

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
