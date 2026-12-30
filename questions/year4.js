// Year 4, ages 8 to 9
{
  const { tidy, comma, simple, mixed, tap, num, sum, sequence, compare, biggest, romanQ, roundTo, digitWorth, story, twoStep, table, fractionOf, equal, fractionSum, digital, graph, rect, ell, angleKind, plot, gcd, timetable, THINGS, WHO, chart, estimate } = Maths.make;
  const more = (r) => { const s = r.pick([100, 1000]), n = r.int(1112, 8889), up = r.flip(); return num(`What is ${comma(s)} ${up ? 'more' : 'less'} than ${comma(n)}?`, up ? n + s : n - s, { hint: `Change the ${s === 100 ? 'hundreds' : 'thousands'}.`, explain: `${comma(n)} ${up ? '+' : '−'} ${comma(s)} = ${comma(up ? n + s : n - s)}` }); };
  const round = (list) => (r) => { const to = r.pick(list), n = r.that(to === 1000 ? 1100 : to === 100 ? 120 : 12, to === 10 ? 998 : 9890, (x) => x % to); return roundTo(n, to); };
  const smallest = (r) => { const to = r.pick([10, 100]), n = r.int(to === 10 ? 12 : 2, 98) * to; return r.flip() ? num(`What is the smallest whole number that rounds to ${comma(n)} (nearest ${to})?`, n - to / 2, { hint: ['Halfway rounds up.', `Go back half of ${to}.`], explain: `${comma(n - to / 2)} is halfway, and halfway rounds up to ${comma(n)}.` }) : num(`What is the biggest whole number that rounds to ${comma(n)} (nearest ${to})?`, n + to / 2 - 1, { hint: ['Halfway rounds up to the next one.', 'So stop just before halfway.'], explain: `${comma(n + to / 2)} would round up, so ${comma(n + to / 2 - 1)} is the biggest.` }); };
  const below = (r) => { const start = r.int(3, 12), s = r.pick([2, 3, 5]); return start - 3 * s < 0 || start - 4 * s >= 0 ? null : sequence(start, -s, { minus: true, hint: ['Keep counting back past 0.', 'Below 0 the numbers are −1, −2, −3.'] }); };

  const col = (a, op, b, gap = 'end') => sum(a, op, b, gap, gap === 'end' ? { visual: { t: 'column', a, op, b }, hint: ['Line up the digits.', op === '+' ? 'Start with the ones. Carry if you reach 10.' : 'Start with the ones. Exchange if you need more.'] } : {});
  const big = (lo, hi) => (r) => { const op = r.pick(['+', '−']), a = r.int(lo, hi), b = r.int(Math.floor(lo / 2), op === '−' ? a - 50 : hi); return a + b > 9999 ? null : col(a, op, b); };

  const factors = (n) => Array.from({ length: n }, (_, i) => i + 1).filter((x) => n % x === 0);
  const pair = (r) => { const n = r.pick([12, 18, 20, 24, 28, 30, 32, 36, 40, 42, 48]), f = r.pick(factors(n).filter((x) => x > 1 && x < n)); return num(`${f} and what other number make a factor pair of ${n}?`, n / f, { hint: `What times ${f} makes ${n}?`, explain: `${f} × ${n / f} = ${n}` }); };
  const triple = (r) => { const [a, b, c] = [r.int(2, 6), r.int(2, 9), r.pick([2, 5, 10])]; return num(`${a} × ${b} × ${c} = ?`, a * b * c, { hint: ['You can multiply in any order.', `Try ${a} × ${c} first.`], explain: `${a} × ${c} = ${a * c}. Then ${a * c} × ${b} = ${a * b * c}.` }); };

  const byOne = (lo, hi) => (r) => { const a = r.that(lo, hi, (n) => n % 10), d = r.int(3, 9), p = [Math.floor(a / 100) * 100, Math.floor((a % 100) / 10) * 10, a % 10].filter(Boolean); return sum(a, '×', d, 'end', { visual: { t: 'column', a, op: '×', b: d }, hint: [`Split ${a} into ${p.join(' and ')}.`, `Multiply each part by ${d}. Then add.`], explain: `${p.map((x) => `${x} × ${d} = ${comma(x * d)}`).join('. ')}. Together that is ${comma(a * d)}.` }); };
  const shortDiv = (lo, hi) => (r) => { const k = r.int(lo, hi), d = r.int(3, 9); return sum(k * d, '÷', d, 'end', { visual: { t: 'bus', n: k * d, d }, hint: ['Divide one digit at a time, from the left.', 'Carry what is left to the next digit.'], explain: `${k} × ${d} = ${comma(k * d)}, so ${comma(k * d)} ÷ ${d} = ${k}.` }); };
  const remainder = (r) => { const d = r.int(3, 9), k = r.int(5, 14), m = r.int(1, d - 1), n = d * k + m; return num(`What is the remainder when ${n} is divided by ${d}?`, m, { hint: [`Find the biggest ${d} times table number below ${n}.`, 'How many are left over?'], explain: `${k} × ${d} = ${k * d}, and ${n} − ${k * d} = ${m} left over.` }); };
  const buses = (r) => { const d = r.int(4, 9), k = r.int(5, 14), m = r.int(1, d - 1), n = d * k + m, up = r.flip(); return num(up ? `${n} children go by car. Each car holds ${d}. How many cars are needed?` : `${n} eggs go in boxes of ${d}. How many full boxes are there?`, up ? k + 1 : k, { hint: [`${n} ÷ ${d} leaves a remainder.`, up ? 'The children left over need a car too.' : 'Only count full boxes.'], explain: `${n} ÷ ${d} = ${k} with ${m} left over, so ${up ? `${k + 1} cars are needed` : `there are ${k} full boxes`}.` }); };
  const TIME = [['hour', 'minutes', 60, 9], ['minute', 'seconds', 60, 9], ['week', 'days', 7, 12], ['year', 'months', 12, 9], ['day', 'hours', 24, 5]];
  const time = (r) => { const [a, b, n, max] = r.pick(TIME), k = r.int(2, max); return r.flip() ? num(`${k} ${a}s = ? ${b}`, k * n, { hint: `1 ${a} is ${n} ${b}.`, explain: `${k} × ${n} = ${k * n}` }) : num(`${k * n} ${b} = ? ${a}s`, k, { hint: `1 ${a} is ${n} ${b}.`, explain: `${k * n} ÷ ${n} = ${k}` }); };

  const pies = (r) => { const d = r.pick([2, 3, 4, 5, 6]), n = r.that(d + 1, d * 3 - 1, (x) => x % d && gcd(x, d) === 1); return n % d === 0 || gcd(n, d) > 1 ? null : tap(r, 'How much is blue?', mixed(n, d), [mixed(n + d, d), mixed(n + 1, d), `${n % d}/${d}`, `${n}/${d * Math.ceil(n / d)}`, mixed(n + 2, d)].filter((s) => s.includes('/')), { visual: { t: 'pies', n, d }, hint: ['Count the whole ones.', 'Then look at the part.'], explain: `${Math.floor(n / d)} whole and ${n % d}/${d} is ${mixed(n, d)}.` }); };
  const toMixed = (r) => { const d = r.int(2, 8), n = r.that(d + 1, d * 4, (x) => gcd(x, d) === 1), m = mixed(n, d), w = Math.floor(n / d); return r.flip() ? tap(r, `Write ${n}/${d} as a mixed number`, m, [`${w + 1} ${n % d}/${d}`, `${w} ${n % d}/${d + 1}`, `${n % d} ${w}/${d}`, `${w - 1 || w + 2} ${n % d}/${d}`], { hint: [`How many ${d}s fit in ${n}?`, 'What is left goes on top.'], explain: `${n} ÷ ${d} = ${w} with ${n % d} left over, so it is ${m}.` }) : num(`${m} = ?/${d}`, n, { hint: [`${w} whole ${w === 1 ? 'one is' : 'ones are'} ${w * d}/${d}.`, `Add the ${n % d}.`], explain: `${w} × ${d} + ${n % d} = ${n}` }); };
  const over = (r) => { const d = r.pick([5, 6, 7, 8, 9]), op = r.pick(['+', '−']), a = r.int(op === '+' ? 2 : d + 1, op === '+' ? d - 1 : 2 * d - 1), b = r.int(op === '+' ? d - a + 1 : 2, d - 1); return b < 1 || (op === '−' && a - b < 1) ? null : fractionSum(r, a, d, op, b, d); };
  const fromWhole = (r) => { const d = r.pick([3, 4, 5, 6, 8, 10]), w = r.int(1, 4), n = r.that(1, d - 1, (x) => gcd(x, d) === 1), t = w * d - n; return tap(r, `${w} − ${n}/${d} = ?`, mixed(t, d), [mixed(t + 1, d), mixed(t + d, d), `${w} ${n}/${d}`, t > 1 ? mixed(t - 1, d) : mixed(t + 2, d), mixed(t + 2, d)].filter((s) => s.includes('/')), { hint: [`Change ${w} into ${w * d}/${d}.`, 'Then take away the tops.'], explain: `${w * d}/${d} − ${n}/${d} = ${t}/${d}${t > d ? `, which is ${mixed(t, d)}` : simple(t, d) === `${t}/${d}` ? '' : `, which is ${simple(t, d)}`}.` }); };

  const asDecimal = (list) => (r) => { const [n, d] = r.pick(list(r)); return num(`Write ${n}/${d} as a decimal`, n / d, { point: true, hint: d === 10 ? 'The first place after the point is tenths.' : d === 100 ? 'The second place after the point is hundredths.' : ['Turn it into hundredths first.', `${d} × ${100 / d} = 100`], explain: d < 10 ? `${n}/${d} = ${(n * 100) / d}/100 = ${tidy(n / d)}` : `${n}/${d} = ${tidy(n / d)}` }); };
  const shift = (list) => (r) => { const by = r.pick(list), n = r.int(3, 99); return num(`${n} ÷ ${by} = ?`, n / by, { point: true, hint: `Each digit moves ${by === 10 ? '1 place' : '2 places'} to the right.`, explain: `${n} ÷ ${by} = ${tidy(n / by)}` }); };
  const tenthsLine = (r) => { const low = r.int(0, 8), k = r.that(1, 9, (n) => n !== 5); return num('What number is the arrow pointing to?', low + k / 10, { visual: { t: 'nline', low, high: low + 1, parts: 10, at: k }, point: true, hint: ['There are 10 jumps between the whole numbers.', 'Each jump is 0.1.'], explain: `${low} and ${k} tenths is ${low}.${k}.` }); };
  const bigger = (r) => { const w = r.int(0, 9), t = r.some([1, 2, 3, 4, 5, 6, 7, 8, 9], 3); return biggest(r, [w + t[0] / 10, w + (t[0] - 1) / 10 + t[1] / 100, w + t[1] / 10 + t[2] / 100, w + t[2] / 10 + t[0] / 100].map((x) => +x.toFixed(2)).filter((x, i, a) => a.indexOf(x) === i)); };
  const pounds = (r) => { const op = r.pick(['+', '−']), a = r.int(20, 95) * 10 + r.pick([0, 5]), b = r.int(11, 19) * 10 + r.pick([0, 5]), c = op === '+' ? a + b : a - b, f = (p) => `£${(p / 100).toFixed(2)}`; return c <= 0 ? null : num(`${f(a)} ${op} ${f(b)} = ?`, c / 100, { pre: '£', point: true, hint: ['Line up the points.', 'Start from the right.'], explain: `${f(a)} ${op} ${f(b)} = ${f(c)}` }); };

  const grid = (cut) => (r) => { const w = r.int(3, 8), h = r.int(3, 6), cw = cut ? r.int(1, w - 2) : 0, ch = cut ? r.int(1, h - 1) : 0, a = w * h - cw * ch; return num('What is the area?', a, { visual: { t: 'grid', w, h, cw, ch }, unit: 'squares', hint: cut ? 'Count one row at a time.' : ['How many in one row?', 'How many rows?'], explain: cut ? `A full ${w} by ${h} block is ${w * h}. Take away the ${cw * ch} missing: ${a}.` : `${h} rows of ${w} is ${a}.` }); };
  const missingSide = (r) => { const w = r.int(5, 20), h = r.int(3, 15), sq = r.int(0, 3) === 0; return sq ? num(`A square has a perimeter of ${4 * w} cm. How long is one side?`, w, { unit: 'cm', hint: 'All 4 sides are the same.', explain: `${4 * w} ÷ 4 = ${w}` }) : num(`A rectangle has a perimeter of ${2 * (w + h)} cm. One side is ${w} cm. How long is the side next to it?`, h, { unit: 'cm', hint: [`Two sides are ${w} cm. Take them away.`, 'Halve what is left.'], explain: `${2 * (w + h)} − ${2 * w} = ${2 * h}. Then ${2 * h} ÷ 2 = ${h}.` }); };

  // Names that are also true of a shape are never offered as wrong answers. A square is also a rectangle.
  const ALSO = { square: ['rectangle', 'rhombus', 'parallelogram', 'kite'], rectangle: ['parallelogram'], rhombus: ['parallelogram', 'kite'], equilateral: ['isosceles'], 'right-angled': ['scalene'] };
  const TRI = ['equilateral', 'isosceles', 'scalene', 'right-angled'], QUAD = ['square', 'rectangle', 'rhombus', 'parallelogram', 'trapezium', 'kite'];
  const TELL = { equilateral: 'All 3 sides are the same.', isosceles: 'Just 2 sides are the same.', scalene: 'All 3 sides are different.', 'right-angled': 'It has a square corner.', square: '4 equal sides and 4 right angles.', rectangle: '4 right angles, with 2 long and 2 short sides.', rhombus: '4 equal sides, but no right angles.', parallelogram: '2 pairs of parallel sides, and no right angles.', trapezium: 'Just 1 pair of parallel sides.', kite: '2 pairs of equal sides that are next to each other.' };
  const name = (list) => (r) => { const s = r.pick(list), wrong = list.filter((x) => x !== s && !(ALSO[s] || []).includes(x)); return tap(r, `What kind of ${list === TRI ? 'triangle' : 'shape'} is this?`, s, [...wrong, ...(list === TRI ? [] : ['hexagon', 'triangle'])], { visual: { t: 'poly', name: s, turn: r.int(0, 7) * 45 }, hint: ['Little marks show sides that are equal.', TELL[s]], explain: `${TELL[s]} It is ${/^[aei]/.test(s) ? 'an' : 'a'} ${s}${list === TRI ? ' triangle' : ''}.` }); };
  const order = (r) => { const v = r.some(Array.from({ length: 33 }, (_, i) => (i + 2) * 5), 4), what = r.pick([['acute', (d) => d < 90], ['obtuse', (d) => d > 90]]), ok = v.filter(what[1]); return ok.length !== 1 || v.includes(90) ? null : tap(r, `Which angle is ${what[0]}?`, `${ok[0]}°`, v.filter((x) => x !== ok[0]).map((x) => `${x}°`), { hint: 'A right angle is 90°. Acute is smaller. Obtuse is bigger.', key: String(ok[0]), explain: `${ok[0]}° is ${what[0] === 'acute' ? 'smaller' : 'bigger'} than 90°, so it is ${what[0]}.` }); };
  const RIDDLES = [['I have 4 equal sides but no right angles.', 'rhombus'], ['I have just 1 pair of parallel sides.', 'trapezium'], ['I am a triangle with 3 equal sides.', 'equilateral'], ['I am a triangle with 3 different sides and no right angle.', 'scalene'], ['I have 4 right angles and 4 equal sides.', 'square'], ['I am a triangle with just 2 equal sides.', 'isosceles'], ['I have 2 pairs of equal sides, next to each other, and no parallel sides.', 'kite'], ['I have 2 pairs of parallel sides, no right angles and 2 different side lengths.', 'parallelogram']];
  const riddle = (r) => { const [say, s] = r.pick(RIDDLES), list = TRI.includes(s) ? ['equilateral', 'isosceles', 'scalene'] : QUAD; return tap(r, `${say} What am I?`, s, list.filter((x) => x !== s), { hint: 'Draw it and check each clue.', explain: `It is the ${s}. ${TELL[s]}` }); };

  const LINES = { square: 4, rectangle: 2, equilateral: 3, isosceles: 1, pentagon: 5, hexagon: 6, kite: 1, rhombus: 2, parallelogram: 0, trapezium: 1, heart: 1, octagon: 8 };
  const lines = (list) => (r) => { const s = r.pick(list); return num('How many lines of symmetry?', LINES[s], { visual: { t: 'poly', name: s, turn: r.int(0, 3) * 90 }, hint: 'How many ways can you fold it so both halves match?', explain: LINES[s] ? `It can fold to match in ${LINES[s]} ${LINES[s] === 1 ? 'way' : 'ways'}.` : 'It never folds to match, so it has none.' }); };
  const FOLD = { square: 'vhd', rectangle: 'vh', isosceles: 'v', hexagon: 'vh', pentagon: 'v', heart: 'v', kite: 'v', arrowhead: 'h', parallelogram: '', rhombus: 'vh' };
  const fold = (r) => { const s = r.pick(Object.keys(FOLD)), line = r.pick(s === 'square' || s === 'rectangle' ? ['v', 'h', 'd'] : ['v', 'h']), yes = FOLD[s].includes(line); return tap(r, 'Is the dashed line a line of symmetry?', yes ? 'yes' : 'no', ['yes', 'no'], { visual: { t: 'poly', name: s, line }, hint: 'Imagine folding along the line. Do both sides match?', explain: yes ? 'Both sides match, so yes.' : 'The two sides do not land on each other, so no.' }); };

  const LOW = (r) => r.int(2, 9);
  const grow = (list) => (r) => { const by = r.pick(list), n = r.that(11, 995, (x) => x % 10) / r.pick([10, 100]); return num(`${tidy(n)} × ${by} = ?`, n * by, { point: true, hint: `Each digit moves ${by === 10 ? '1 place' : '2 places'} to the left.`, explain: `${tidy(n)} × ${by} = ${comma(n * by)}` }); };

  // ---- Three factors, and how many more are needed ----
  const first = (a, b, c) => `(${a} × ${b}) × ${c}`, last = (a, b, c) => `${a} × (${b} × ${c})`;
  const group = (max, zero) => (r) => {
    const f = [r.int(2, max), r.int(2, 5), r.int(2, max)]; if (zero && r.int(0, 3) === 0) f[r.int(0, 2)] = 0;
    const [a, b, c] = f, left = r.flip(), t = a * b * c, inside = left ? a * b : b * c, other = left ? c : a;
    return num(`${(left ? first : last)(a, b, c)} = ?`, t, { hint: ['Work out the brackets first.', t ? `Then multiply ${left ? `by ${other}` : `${other} by what you got`}.` : 'Anything times 0 is 0.'], explain: `${left ? `${a} × ${b}` : `${b} × ${c}`} = ${inside}. Then ${left ? `${inside} × ${other}` : `${other} × ${inside}`} = ${t}.` });
  };
  const regroup = (r) => { const [a, b, c] = r.some([2, 3, 4, 5, 6, 7, 8, 9], 3), left = r.flip(); return num(left ? `(${a} × ${b}) × ${c} = ${a} × (? × ${c})` : `${a} × (${b} × ${c}) = (${a} × ?) × ${c}`, b, { hint: ['Moving the brackets does not change the answer.', 'Which number is missing on the right?'], explain: `Both sides multiply ${a}, ${b} and ${c}, so the missing number is ${b}.` }); };
  const truth = (max) => (r) => {
    const [a, b, c] = [r.int(2, max), r.int(2, 5), r.int(2, max)], f = r.shuffle([a, b, c]);
    if (r.flip()) { const i = r.int(0, 2); f[i] += f[i] > 2 && r.flip() ? -1 : 1; }
    const L = r.pick([first, last])(a, b, c), R = r.pick([first, last])(...f), p = a * b * c, q = f[0] * f[1] * f[2];
    return L === R ? null : tap(r, `True or false? ${L} = ${R}`, p === q ? 'true' : 'false', ['true', 'false'], { hint: ['You can multiply in any order and move the brackets.', 'Are the same three numbers on both sides?'], explain: `The left side makes ${p} and the right side makes ${q}, so it is ${p === q ? 'true' : 'false'}.` });
  };
  const needed = (deep) => (r) => {
    const t = r.pick(THINGS), x = r.pick(WHO), a = r.int(deep ? 2 : 3, deep ? 5 : 8), d = deep ? r.int(2, 5) : 1, b = r.int(4, 9), p = a * d * b, c = r.int(5, p - 4), sumText = deep ? `${a} × ${d} × ${b}` : `${a} × ${b}`;
    const text = deep ? `${x} is filling ${a} crates. Each crate has ${d} boxes, and each box needs ${b} ${t}. ${x} already has ${c} ${t}. How many more are needed?`
      : r.pick([`${x} needs ${a} bags with ${b} ${t} in each. ${x} already has ${c} ${t}. How many more are needed?`, `${a} friends need ${b} ${t} each. They already have ${c} ${t}. How many more are needed?`]);
    return num(text, p - c, { hint: [`First find how many are needed in all: ${sumText}.`, `Then take away the ${c} there already.`], explain: `${sumText} = ${p}. Then ${p} − ${c} = ${p - c}.` });
  };

  // ---- Ways to divide ----
  const dots = (r) => {
    const g = r.int(3, 8), k = r.int(3, 9), n = g * k;
    if (g !== k && r.int(0, 2) === 0) return tap(r, 'Which division matches this picture?', `${n} ÷ ${g} = ${k}`, [`${n + g} ÷ ${g} = ${k + 1}`, `${n - k} ÷ ${g - 1} = ${k}`, `${n + k} ÷ ${g + 1} = ${k}`, `${n - g} ÷ ${g} = ${k - 1}`], { visual: { t: 'dots', rows: g, cols: k }, hint: ['Count the rows. That is the number you divide by.', 'Count how many are in one row.'], explain: `There are ${g} rows of ${k}, so ${n} ÷ ${g} = ${k}.` });
    return num(`${n} counters are in ${g} equal rows. ${n} ÷ ${g} = ?`, k, { visual: { t: 'dots', rows: g, cols: k, ask: true }, hint: ['Count how many are in one row.', `${g} rows of what makes ${n}?`], explain: `${g} × ${k} = ${n}, so ${n} ÷ ${g} = ${k}.` });
  };
  const family = (whole) => (r) => {
    const a = r.int(2, 9), b = r.int(3, 9), n = a * b;
    if (a === b) return null;
    const facts = [[a, '×', b, n], [b, '×', a, n], [n, '÷', a, b], [n, '÷', b, a]], say = ([p, op, q, t]) => `${p} ${op} ${q} = ${t}`, trio = r.shuffle([a, b, n]).join(', '), all = facts.map(say), base = { hint: ['A family has 2 times facts and 2 divide facts.', `Divide facts start with the biggest number, ${n}.`], explain: `The four facts are ${all.join(', ')}.` };
    // Spaces inside a fact are kept together, so a line never breaks in the middle of one.
    const set = (list) => list.map((f) => f.replace(/ /g, '\u00a0')).join(', ');
    if (whole) return tap(r, `Which 4 facts can you build with ${trio}?`, set(all), [[...all.slice(0, 3), `${b} ÷ ${n} = ${a}`], [all[0], all[1], `${a} ÷ ${n} = ${b}`, all[3]], [all[0], `${n} × ${a} = ${b}`, all[2], all[3]], [`${a} + ${b} = ${n}`, all[1], all[2], all[3]]].map(set), base);
    const i = r.int(0, 3), pos = r.pick([0, 2, 3]);
    if (r.flip()) return tap(r, `Which fact finishes the family for ${trio}?`, all[i], i < 2 ? [`${a} + ${b} = ${n}`, `${n} × ${a} = ${b}`, `${n} × ${b} = ${a}`] : [`${a} ÷ ${n} = ${b}`, `${b} ÷ ${n} = ${a}`, `${n} − ${a} = ${b}`], { visual: { t: 'eqs', list: all.map((f, k) => (k === i ? '?' : f)) }, ...base });
    const gap = [...facts[i]]; gap[pos] = '?';
    return num(`Finish the fact family for ${trio}.`, facts[i][pos], { visual: { t: 'eqs', list: all.map((f, k) => (k === i ? say(gap) : f)) }, ...base });
  };
  const missingDivisor = (list) => (r) => { const d = r.pick(list), k = r.int(3, 12); return sum(d * k, '÷', d, 'mid', { hint: [`How many ${k}s make ${d * k}?`, `Try ${d * k} ÷ ${k}.`], explain: `${d} × ${k} = ${d * k}, so ${d * k} ÷ ${d} = ${k}.` }); };
  const zeroOne = (gaps) => (r) => {
    const n = r.int(2, 60), kind = r.int(0, 2), rule = [`Dividing by 1 changes nothing.`, `0 shared between any number is 0 each.`, `A number divided by itself is 1.`][kind], [p, q, t] = [[n, 1, n], [0, n, 0], [n, n, 1]][kind], mid = gaps && r.flip();
    const hint = [`Think of ${p} counters shared into ${q === 1 ? '1 group' : `${q} groups`}.`, 'How many are in each group?'];
    if (mid && kind === 1) return num(`? ÷ ${n} = 0`, 0, { hint: [`Share something between ${n}, and each gets nothing.`, 'How many were there to share?'], explain: `0 ÷ ${n} = 0. ${rule}` });
    if (mid) return num(`${n} ÷ ? = ${t}`, q, { hint: kind ? [`Each group gets just 1.`, `How many groups does ${n} make?`] : ['The number did not change.', 'How many groups were there?'], explain: `${n} ÷ ${q} = ${t}. ${rule}` });
    return num(`${p} ÷ ${q} = ?`, t, { hint, explain: `${p} ÷ ${q} = ${t}. ${rule}` });
  };
  const compareDivide = (r) => {
    const one = () => { const d = r.pick([2, 5, 10, 6, 7, 8, 9]), k = r.int(2, 9); return r.pick([[d * k, d, k], [d * k, d, k], [d * k, d, k], [k, 1, k], [0, d, 0], [d, d, 1]]); }, x = one(), y = r.int(0, 2) ? one() : [x[2] * 4, 4, x[2]];
    if (x[0] === y[0] && x[1] === y[1]) return null;
    const [A, B] = [x, y].map(([p, q]) => `${p} ÷ ${q}`), sign = x[2] > y[2] ? '>' : x[2] < y[2] ? '<' : '=';
    return { prompt: `Which sign goes in the gap? ${A} ? ${B}`, answer: sign, options: ['<', '=', '>'], hint: ['Work out both sides first.', 'The wide end of the sign faces the bigger answer.'], explain: `${A} = ${x[2]} and ${B} = ${y[2]}, so ${x[2]} is ${{ '>': 'bigger than', '<': 'smaller than', '=': 'the same as' }[sign]} ${y[2]}.` };
  };

  // ---- Area with units, and L shapes split in two ----
  const UNITS = ['m', 'cm', 'ft', 'in'], LONG = { m: 'metres', cm: 'centimetres', ft: 'feet', in: 'inches' };
  const areaUnits = (r) => { const w = r.int(3, 9), h = r.int(2, 6), u = r.pick(UNITS); return num('What is the area of this rectangle?', w * h, { visual: { t: 'units', w, h, unit: u }, unit: `sq ${u}`, hint: [`Each square is 1 ${u} by 1 ${u}. That is 1 sq ${u}.`, `Count the squares, or work out ${w} × ${h}.`], explain: `${w} × ${h} = ${w * h}, so the area is ${w * h} sq ${u}.` }); };
  const unitCheck = (r) => {
    const w = r.int(3, 9), h = r.int(2, 6), u = r.pick(UNITS), a = w * h, p = 2 * (w + h), visual = { t: 'units', w, h, unit: u }, x = r.pick(WHO);
    if (a === p) return null;
    const hint = [`Area counts squares, so its unit is sq ${u}.`, `Work out ${w} × ${h}.`], explain = `${w} × ${h} = ${a}, and area is measured in squares, so it is ${a} sq ${u}.`;
    if (r.flip()) return tap(r, 'Which is the right area for this rectangle?', `${a} sq ${u}`, [`${a} ${u}`, `${p} sq ${u}`, `${a} sq ${r.pick(UNITS.filter((k) => k !== u))}`], { visual, hint, explain });
    const kind = r.int(0, 2), said = [`${a} ${u}`, `${p} sq ${u}`, `${a} sq ${u}`][kind];
    return tap(r, `${x} says the area is ${said}. What did ${x} get wrong?`, ['the unit', 'the number', 'nothing'][kind], ['the unit', 'the number', 'nothing'], { visual, hint, explain: `${explain} ${[`${x} wrote ${LONG[u]}, not square ${LONG[u]}.`, `${x} added the sides instead.`, `${x} is right.`][kind]}` });
  };
  const sideFromArea = (words) => (r) => {
    const w = r.int(words ? 6 : 3, 12), h = r.int(3, words ? 12 : 9), u = r.pick(words ? ['m', 'ft', 'cm', 'in'] : UNITS), a = w * h, more = { unit: u, hint: [`${h} times what makes ${a}?`, `Try ${a} ÷ ${h}.`], explain: `${a} ÷ ${h} = ${w}, so the side is ${w} ${u}.` };
    if (words && r.flip()) { const long = w >= h; return num(`${{ m: 'A garden', ft: 'A rug', cm: 'A card', in: 'A photo' }[u]} has an area of ${a} sq ${u}. It is ${h} ${u} ${long ? 'wide' : 'long'}. What is its ${long ? 'length' : 'width'}?`, w, more); }
    return num(`The area is ${a} sq ${u}. How long is the missing side?`, w, { visual: { t: 'side', area: a, known: h, unit: u }, ...more });
  };
  const splitL = (shown) => (r) => {
    const w = r.int(4, shown ? 7 : 9), h = r.int(4, shown ? 6 : 7), cw = r.int(2, w - 2), ch = r.int(1, h - 2), u = r.pick(UNITS), wa = w - cw, hb = h - ch, A = wa * h, B = cw * hb, unit = `sq ${u}`, visual = { t: 'units', w, h, cw, ch, unit: u, ...(shown && { split: true }) }, help = shown ? {} : { help: { ...visual, split: true } };
    const full = `Rectangle A is ${wa} × ${h} = ${A}. Rectangle B is ${cw} × ${hb} = ${B}. Together, ${A} + ${B} = ${A + B} sq ${u}.`, hint = [`Rectangle A is ${wa} ${u} by ${h} ${u}.`, `Rectangle B is ${cw} ${u} by ${hb} ${u}.`, 'Find each area, then add.'];
    if (shown && r.int(0, 2) === 0) { const a = r.flip(); return num(`What is the area of Rectangle ${a ? 'A' : 'B'}?`, a ? A : B, { visual, unit, hint: [`Rectangle ${a ? 'A' : 'B'} is the ${a ? 'blue' : 'yellow'} part.`, `It is ${a ? wa : cw} ${u} by ${a ? h : hb} ${u}.`], explain: `${a ? wa : cw} × ${a ? h : hb} = ${a ? A : B}` }); }
    if (shown) return num('Add Rectangles A and B. What is the total area?', A + B, { visual, unit, hint, explain: full });
    if (r.flip()) {
      const seen = new Set([A + B]), wrong = [[wa, h, cw, h], [wa, h, w, hb], [w, h, cw, hb], [wa, ch, cw, hb], [wa, h, cw, ch]].filter(([p, q, s, t]) => { const v = p * q + s * t; return p && q && t && !seen.has(v) && seen.add(v); }).map(([p, q, s, t]) => `(${p} × ${q}) + (${s} × ${t})`);
      return wrong.length < 3 ? null : tap(r, 'Which sum gives the area of this shape?', `(${wa} × ${h}) + (${cw} × ${hb})`, wrong, { visual, ...help, hint: ['Cut the shape into two rectangles, A and B.', 'Find the width and height of each one.'], explain: full });
    }
    return num('Split this shape into two rectangles. What is its area?', A + B, { visual, ...help, unit, hint, explain: full });
  };

  // Bar charts, 24-hour time, estimating and changing units
  const barChart = (ask) => (r) => chart(r, 'bars', ask, r.pick([2, 5, 10, 20]), 9, true);
  const clock24 = (r) => { const h = r.int(1, 11), M = String(r.int(0, 59)).padStart(2, '0'), pm = r.int(0, 3) > 0, t = `${String(h + (pm ? 12 : 0)).padStart(2, '0')}:${M}`, two = (n) => String(n).padStart(2, '0'); return r.flip() ? tap(r, `What is ${h}:${M} ${pm ? 'pm' : 'am'} on a 24-hour clock?`, t, [`${two(h + (pm ? 0 : 12))}:${M}`, `${two(h + 10)}:${M}`, `${two(h + 11)}:${M}`], { hint: 'After 12 noon, add 12 to the hour.', explain: pm ? `${h} + 12 = ${h + 12}, so it is ${t}.` : `Morning times stay the same: ${t}.` }) : tap(r, `What is ${t} on a 12-hour clock?`, `${h}:${M} ${pm ? 'pm' : 'am'}`, [`${h}:${M} ${pm ? 'am' : 'pm'}`, `${(h % 11) + 1}:${M} ${pm ? 'pm' : 'am'}`, `${((h + 1) % 11) + 1}:${M} pm`], { hint: 'If the hour is more than 12, take away 12.', explain: pm ? `${h + 12} − 12 = ${h}, so it is ${h}:${M} pm.` : `It is before noon, so ${h}:${M} am.` }); };
  const guess = (r) => { const to = r.pick([100, 1000]), op = r.pick(['+', '−']), a = to === 100 ? r.int(420, 980) : r.int(4200, 8900), b = to === 100 ? r.int(110, 390) : r.int(1100, 3900); return a % to && b % to ? estimate(a, op, b, to) : null; };
  const downUnits = (r) => { const [a, b, f] = r.pick([['km', 'm', 1000], ['m', 'cm', 100], ['cm', 'mm', 10], ['kg', 'g', 1000], ['litres', 'ml', 1000]]), n = r.flip() ? r.int(3, 12) : r.int(11, 95) / 10; return num(`${tidy(n)} ${a} = ? ${b}`, n * f, { point: true, hint: [`1 ${a.replace('litres', 'litre')} is ${comma(f)} ${b}.`, `Multiply by ${comma(f)}.`], explain: `${tidy(n)} × ${comma(f)} = ${comma(n * f)}` }); };

  Maths.addYear(4, '8 to 9', [
    { id: 'y4-round', name: 'Place value and rounding', sub: 'To 10,000, Roman, negative', levels: [
      { 'What a digit is worth': (r) => digitWorth(r, r.int(1112, 9876)), Rounding: round([10, 100]), '100 or 1,000 more and less': more },
      { Rounding: round([100, 1000]), 'Compare numbers': (r) => compare(r.int(1112, 9876), r.int(1112, 9876)), 'Count in steps': (r) => { const s = r.pick([6, 7, 9, 25, 1000]); return sequence(s * r.int(1, s === 1000 ? 5 : 8), s); }, 'Roman numerals': (r) => romanQ(r, r.int(4, 39)) },
      { 'Below zero': below, 'Roman numerals': (r) => romanQ(r, r.int(40, 100)), 'Rounding puzzles': smallest, 'Order numbers': (r) => { const d = r.some([1, 2, 3, 4, 5, 6, 7, 8, 9], 3), n = (a, b, c) => a * 1000 + b * 100 + c * 10; return biggest(r, [n(...d), n(d[0], d[2], d[1]), n(d[0], d[1], 0), n(d[1], d[0], d[2])]); } }] },
    { id: 'y4-addsub', name: 'Column add and subtract', sub: 'Up to four digits', levels: [
      { 'Three-digit columns': big(210, 890) },
      { Estimate: guess, 'Four-digit columns': big(1200, 6800), 'Number stories': (r) => { const op = r.pick(['+', '−']), a = r.int(1500, 4900); return story(r, op, a, r.int(320, 1400)); } },
      { Estimate: guess, 'Missing numbers': (r) => { const op = r.pick(['+', '−']), a = r.int(3200, 6800); return sum(a, op, r.int(450, 2900), r.pick(['mid', 'start'])); }, 'Two-step stories': (r) => twoStep(r, 'gives', r.int(1200, 3800), r.int(450, 1900), r.int(350, 1100)), 'Subtract across zeros': (r) => { const a = r.int(5, 9) * 1000; return col(a, '−', r.int(1234, a - 300)); } }] },
    { id: 'y4-tables', name: 'Times tables to 12 × 12', sub: 'All of them', levels: [
      { 'Times tables': (r) => table(r, r.int(3, 9), r.int(2, 9)), 'Group three numbers': group(4, false) },
      { 'Times tables': (r) => table(r, r.pick([6, 7, 9, 11, 12]), r.int(3, 12)), 'Divide with tables': (r) => table(r, r.pick([6, 7, 8, 9, 11, 12]), r.int(3, 12), 'divide'), 'Group three numbers': group(9, true), 'True or false': truth(6), 'How many more are needed': needed(false) },
      { 'Missing numbers': (r) => table(r, r.pick([6, 7, 8, 9, 12]), r.int(6, 12), r.pick(['gap', 'gapDivide'])), 'Multiply three numbers': triple, 'Move the brackets': regroup, 'True or false': truth(9), 'How many more are needed': needed(true), 'Factor pairs': pair, 'Two-step stories': (r) => { const c = r.pick([6, 7, 8, 9]), k = r.int(4, 11), a = r.int(5, c * k - 5); return twoStep(r, 'joins', a, c * k - a, c); } }] },
    { id: 'y4-mult', name: 'Multiply and divide', sub: 'With remainders', levels: [
      { 'Short multiplication': byOne(13, 48), 'Short division': shortDiv(11, 24), 'Divide with dot rows': dots, 'Divide by 2, 5, 10, 6 and 7': (r) => table(r, r.pick([2, 5, 10, 6, 7]), r.int(2, 10), 'divide'), 'Divide with 0 and 1': zeroOne(false) },
      { 'Short multiplication': byOne(112, 348), Remainders: remainder, 'Short division': shortDiv(24, 98), 'Units of time': time, 'Fact families': family(false), 'Missing divisors': missingDivisor([2, 5, 10, 6, 7]), 'Divide with 0 and 1': zeroOne(true) },
      { 'Remainder stories': buses, 'Short multiplication': byOne(348, 896), 'Two-step stories': (r) => twoStep(r, 'bags', r.int(112, 248), r.int(3, 8), r.int(35, 160)), 'Short division': shortDiv(112, 148), 'Fact families': family(true), 'Missing divisors': missingDivisor([6, 7, 8, 9]), 'Compare divisions': compareDivide }] },
    { id: 'y4-frac', name: 'Fractions', sub: 'Equal, improper and mixed', levels: [
      { 'Mixed numbers in pictures': pies, 'Equal fractions': (r) => equal(r, ...r.pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5]]), r.int(2, 5)) },
      { 'Improper and mixed': toMixed, 'Add and subtract': over, 'Fraction of a number': (r) => { const d = r.pick([3, 4, 5, 6, 7, 8]); return fractionOf(r, r.int(2, d - 1), d, r.int(3, 9)); } },
      { 'Subtract from a whole': fromWhole, 'Fraction of a number': (r) => { const d = r.pick([5, 6, 7, 8, 9]); return fractionOf(r, r.int(2, d - 1), d, r.int(8, 15)); }, 'Equal fractions': (r) => { const d = r.pick([5, 7, 8, 9]); return equal(r, r.that(2, d - 1, (n) => gcd(n, d) === 1), d, r.int(4, 9)); } }] },
    { id: 'y4-dec', name: 'Decimals', sub: 'Tenths and hundredths', levels: [
      { 'Tenths as decimals': asDecimal((r) => [[r.int(1, 9), 10]]), 'Read a number line': tenthsLine, 'Divide by 10': shift([10]) },
      { 'Change units': downUnits, 'Fractions as decimals': asDecimal((r) => [[r.int(1, 99), 100], [1, 4], [1, 2], [3, 4]]), 'Divide by 10 and 100': shift([10, 100]), 'Multiply by 10 and 100': grow([10, 100]), 'Compare decimals': bigger, 'Round decimals': (r) => roundTo(r.that(11, 99, (n) => n % 10) / 10, 1) },
      { 'Change units': downUnits, 'Pounds and pence': pounds, 'Multiply by 10 and 100': grow([10, 100]), 'Divide by 100': shift([100]), 'Compare decimals': bigger, 'Missing numbers': (r) => sum(r.int(12, 78) / 10, '+', r.int(12, 59) / 10, 'mid', { point: true }) }] },
    { id: 'y4-area', name: 'Area and perimeter', sub: 'Inside and around', levels: [
      { 'Count squares': grid(false), 'Area with units': areaUnits, Perimeter: (r) => rect(r, r.int(5, 14), r.int(2, 9), 'perimeter') },
      { 'Area of L shapes': grid(true), 'Perimeter of L shapes': (r) => ell(r, 'perimeter', true), 'Check the unit': unitCheck, 'Missing width or length': sideFromArea(false), 'Add Rectangle A and B': splitL(true) },
      { 'Missing sides': missingSide, 'Perimeter of L shapes': (r) => ell(r, 'perimeter', false), 'Missing width or length': sideFromArea(true), 'Split an L shape': splitL(false) }] },
    { id: 'y4-angles', name: 'Angles and shapes', sub: 'Triangles, quadrilaterals, symmetry', levels: [
      { 'Acute, right and obtuse': (r) => angleKind(r, false), 'Lines of symmetry': fold },
      { Triangles: name(TRI), Quadrilaterals: name(QUAD), 'Acute, right and obtuse': (r) => angleKind(r, false), 'Lines of symmetry': lines(Object.keys(LINES)) },
      { 'Order angles': order, 'Shape riddles': riddle, Quadrilaterals: name(QUAD), 'Lines of symmetry': lines(['parallelogram', 'rhombus', 'octagon', 'hexagon', 'pentagon', 'equilateral']) }] },
    { id: 'y4-coords', name: 'Coordinates', sub: 'Along, up and sliding', levels: [
      { 'Find a point': (r) => plot(r, 1, 'find'), 'Read a point': (r) => plot(r, 1, 'read') },
      { 'Mirror line': (r) => plot(r, 1, 'mirror'), 'Read a point': (r) => plot(r, 1, 'read'), Translations: (r) => plot(r, 1, 'move') },
      { 'Mirror line': (r) => plot(r, 1, 'mirror'), 'Finish the shape': (r) => plot(r, 1, 'corner'), Translations: (r) => plot(r, 1, 'move') }] },
    { id: 'y4-sym', name: 'Charts, graphs, timetables', sub: 'Read changes and times', levels: [
      { 'Read a bar chart': barChart('read'), 'Read a line graph': (r) => graph(r, 'read', 1), 'Read a timetable': (r) => timetable(r, 'when') },
      { 'Compare bars': barChart('more'), '24-hour clock': clock24, 'Read a line graph': (r) => graph(r, 'read', 2), 'Highest point': (r) => graph(r, 'when', 1), 'Read a timetable': (r) => timetable(r, 'when') },
      { 'Compare bars': barChart('more'), '24-hour clock': clock24, 'Changes on a graph': (r) => graph(r, 'change', r.pick([2, 5])), 'Journey times': (r) => timetable(r, 'long') }] },
  ]);
}
