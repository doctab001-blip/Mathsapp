// Year 2, ages 6 to 7
{
  const { tap, num, sum, sequence, compare, biggest, story, twoStep, table, fractionOf, blue, equal, clock, timeWords, chart, count3D } = Maths.make;
  const blocks = (a, b) => (r) => { const n = r.int(a, b), h = Math.floor(n / 100), t = Math.floor(n / 10) % 10, o = n % 10; return num('What number is this?', n, { visual: { t: 'blocks', n }, hint: [h ? 'The big square is 100. Each stick is 10.' : 'Each stick is 10.', 'Count the tens, then the ones.'], explain: `${h ? `${h} hundred, ` : ''}${t} tens and ${o} ones make ${n}.`, wrong: [h * 100 + o * 10 + t, n + 10, n - 10] }); };
  const tensIn = (r) => { const n = r.int(21, 99), t = Math.floor(n / 10), o = n % 10, w = r.pick(['tens', 'ones']); return t === o ? null : num(`How many ${w} are in ${n}?`, w === 'tens' ? t : o, { hint: 'The first digit is the tens. The second is the ones.', explain: `${n} is ${t} tens and ${o} ones.`, wrong: [w === 'tens' ? o : t, n] }); };
  const made = (r) => { const t = r.int(2, 9), o = r.int(1, 9), extra = r.flip() ? 10 : 0; return t === o ? null : num(`Which number has ${t} tens and ${o + extra} ones?`, t * 10 + o + extra, { hint: extra ? [`${t} tens is ${t * 10}.`, `Then add ${o + extra}.`] : `${t} tens is ${t * 10}.`, explain: `${t * 10} + ${o + extra} = ${t * 10 + o + extra}`, wrong: [o * 10 + t, t * 10 + o] }); };
  const part = (a, b) => (r) => { const n = r.int(a, b), t = r.pick([Math.floor(n / 10), Math.floor(n / 10) - 1]) * 10; return n % 10 ? num(`${n} = ${t} + ?`, n - t, { hint: `What do you add to ${t} to reach ${n}?`, explain: `${t} + ${n - t} = ${n}`, wrong: [n % 10, n - t + 10] }) : null; };
  const tenMore = (r) => { const n = r.int(15, 88), up = r.flip(); return num(`What is 10 ${up ? 'more' : 'less'} than ${n}?`, up ? n + 10 : n - 10, { hint: 'Only the tens digit changes.', explain: `10 ${up ? 'more' : 'less'} than ${n} is ${up ? n + 10 : n - 10}.`, wrong: [up ? n + 1 : n - 1, up ? n - 10 : n + 10] }); };

  const near = (a, op, b, more = {}) => { const t = Math.floor(b / 10) * 10, o = b % 10, mid = op === '+' ? a + t : a - t, c = op === '+' ? a + b : a - b; return sum(a, op, b, 'end', { hint: t && o ? [`First ${op} ${t}.`, `Then ${op} ${o}.`] : op === '+' ? `Start at ${a}. Count on.` : `Start at ${a}. Count back.`, explain: t && o ? `${a} ${op} ${t} = ${mid}. Then ${mid} ${op} ${o} = ${c}.` : `${a} ${op} ${b} = ${c}`, wrong: [c + 10, c - 10], ...more }); };
  const ones = (r) => { const op = r.pick(['+', '−']), b = r.pick([r.int(2, 9), r.int(1, 3) * 10]); return near(r.int(op === '+' ? 21 : 41, op === '+' ? 65 : 98), op, b); };
  const twos = (r) => { const op = r.pick(['+', '−']); return near(op === '+' ? r.int(23, 58) : r.int(53, 98), op, r.int(12, 39)); };
  const three = (r) => { const [a, b, c] = [r.int(3, 9), r.int(3, 9), r.int(3, 9)]; return num(`${a} + ${b} + ${c} = ?`, a + b + c, { hint: ['Look for two that make 10.', 'Then add the last one.'], explain: `${a} + ${b} = ${a + b}. Then ${a + b} + ${c} = ${a + b + c}.` }); };
  const T = [2, 5, 10];
  const odd = (r) => { const want = r.pick(['odd', 'even']), ok = (n) => (n % 2 ? 'odd' : 'even') === want, a = r.that(11, 60, ok); return tap(r, `Which number is ${want}?`, a, Array.from({ length: 8 }, () => r.that(11, 60, (n) => !ok(n))), { key: String(a), hint: 'Even numbers end in 0, 2, 4, 6 or 8.', explain: `${a} ends in ${a % 10}, so it is ${want}.` }); };
  const swap = (r) => { const a = r.pick(T), b = r.that(3, 12, (n) => n !== a); return num(`${a} × ${b} = ${b} × ?`, a, { hint: 'You can swap the numbers and get the same answer.', explain: `${a} × ${b} = ${a * b} and ${b} × ${a} = ${a * b}.` }); };
  const share = (r) => { const b = r.pick([2, 5]), k = r.int(2, b === 5 ? 5 : 8); return num(`${b * k} ÷ ${b} = ?`, k, { visual: { t: 'share', n: b * k, by: b }, hint: `Share ${b * k} into ${b} equal rows. How many in each row?`, explain: `${b * k} shared into ${b} rows is ${k} in each.`, wrong: [b, k + 2] }); };

  const missingHalf = (r) => { const d = r.pick([2, 3, 4]), k = r.int(3, 10), w = { 2: 'Half', 3: 'A third', 4: 'A quarter' }[d]; return num(`${w} of a number is ${k}. What is the number?`, k * d, { hint: `The number is ${d} lots of ${k}.`, explain: `${k} × ${d} = ${k * d}` }); };
  const later = (steps) => (r) => { const h = r.int(1, 12), m = r.int(0, 11) * 5, k = r.pick(steps), up = r.flip(), t = (h * 60 + m + (up ? k : -k) + 1440) % 720, H = Math.floor(t / 60) || 12, ans = timeWords(H, t % 60); return tap(r, `What time ${up ? 'will it be in' : 'was it'} ${k} minutes${up ? '' : ' ago'}?`, ans, [timeWords((H % 12) + 1, t % 60), timeWords(H, (t % 60 + 5) % 60), timeWords(H, (t % 60 + 50) % 60), timeWords(h, m)], { visual: { t: 'clock', h, m }, hint: [`It is ${timeWords(h, m)} now.`, `Count ${up ? 'on' : 'back'} ${k} minutes in 5s.`], explain: `${timeWords(h, m)} becomes ${ans}.` }); };
  const facts = (list) => (r) => { const [a, b, n] = r.pick(list), k = r.int(1, 3); return num(`How many ${b} are in ${k} ${k === 1 ? a : a + 's'}?`, n * k, { hint: `1 ${a} is ${n} ${b}.`, explain: `${k} × ${n} = ${n * k}` }); };

  const purse = (from, a, b, max) => (r) => { const v = Array.from({ length: r.int(a, b) }, () => r.pick(from)).sort((x, y) => y - x), t = v.reduce((x, y) => x + y); return t > max ? null : num('How much money?', t, { visual: { t: 'coins', v }, unit: 'p', hint: ['Start with the biggest coin.', 'Then add the others.'], explain: `${v.join(' + ')} = ${t}, so it is ${t}p.`, wrong: [t + 10, t - 5, t + 5] }); };
  const change = (from) => (r) => { const h = r.pick(from), c = r.int(2, h / 5 - 1) * 5 - (h > 50 ? r.int(0, 4) : 0); return num(`You pay with ${h === 100 ? '£1' : h + 'p'} for a toy that costs ${c}p. How much change?`, h - c, { unit: 'p', hint: [h === 100 ? '£1 is 100p.' : `Start with ${h}p.`, `Take away ${c}p.`], explain: `${h} − ${c} = ${h - c}, so the change is ${h - c}p.`, wrong: [h - c + 10, h - c - 10] }); };
  const both = (r) => { const a = r.int(12, 45), b = r.int(12, 45); return num(`A pen costs ${a}p and a card costs ${b}p. How much altogether?`, a + b, { unit: 'p', hint: ['Add the tens.', 'Then add the ones.'], explain: `${a} + ${b} = ${a + b}, so ${a + b}p.`, wrong: [a + b + 10, a + b - 10] }); };
  const pounds = (r) => { const v = r.shuffle([500, 1000, 2000, 100, 200, 200]).slice(0, r.int(2, 4)).sort((a, b) => b - a), t = v.reduce((a, b) => a + b) / 100; return num('How many pounds?', t, { visual: { t: 'coins', v }, pre: '£', hint: 'Start with the biggest note.', explain: `${v.map((x) => x / 100).join(' + ')} = ${t}, so £${t}.` }); };

  const SIDES = { triangle: 3, square: 4, rectangle: 4, pentagon: 5, hexagon: 6, octagon: 8 };
  const sides = (r) => { const s = r.pick(Object.keys(SIDES)), w = r.pick(['sides', 'corners']); return num(`How many ${w} does a ${s} have?`.replace('a octagon', 'an octagon'), SIDES[s], { visual: { t: 'shape', name: s }, hint: `Touch each ${w.slice(0, -1)} as you count.`, explain: `It has ${SIDES[s]} ${w}.` }); };
  const RIDDLES = [['I have 6 square faces.', 'cube'], ['I have 3 sides.', 'triangle'], ['I have 6 sides.', 'hexagon'], ['I have 5 sides.', 'pentagon'], ['I have no corners. I roll any way.', 'sphere'], ['I have 2 round faces and I can roll.', 'cylinder'], ['I have 1 round face and a point.', 'cone'], ['I have 8 sides.', 'octagon'], ['I have 1 square face and 4 triangle faces.', 'pyramid'], ['I have 4 equal sides and 4 square corners.', 'square']];
  const riddle = (r) => { const [say, s] = r.pick(RIDDLES), is3 = ['cube', 'sphere', 'cylinder', 'cone', 'pyramid'].includes(s); return tap(r, `${say} What am I?`, s, (is3 ? ['cube', 'sphere', 'cylinder', 'cone', 'pyramid'] : ['triangle', 'hexagon', 'pentagon', 'octagon', 'square', 'circle']).filter((x) => x !== s), { pictures: true, hint: 'Check each picture against the clue.', explain: `It is the ${s}.` }); };
  const FOLD = { square: 'vh', rectangle: 'vh', isosceles: 'v', hexagon: 'vh', pentagon: 'v', heart: 'v', kite: 'v', arrowhead: 'h', parallelogram: '' };
  const fold = (r) => { const s = r.pick(Object.keys(FOLD)), line = r.pick(['v', 'h']), yes = FOLD[s].includes(line); return tap(r, 'Do both sides of the dashed line match?', yes ? 'yes' : 'no', ['yes', 'no'], { visual: { t: 'poly', name: s, line }, hint: 'Imagine folding the shape along the line.', explain: yes ? 'Both sides match, so it is a line of symmetry.' : 'The two sides do not match.' }); };

  const UNITS = [['the length of a pencil', 'cm'], ['the length of a playground', 'm'], ['how heavy a grape is', 'g'], ['how heavy a dog is', 'kg'], ['the water in a spoon', 'ml'], ['the water in a bath', 'l'], ['how hot it is outside', '°C'], ['the length of a shoe', 'cm'], ['how tall a tree is', 'm'], ['how heavy a letter is', 'g'], ['the water in a bucket', 'l'], ['how heavy a sofa is', 'kg']];
  const KIND = { cm: 'length', m: 'length', g: 'weight', kg: 'weight', ml: 'water', l: 'water', '°C': 'heat' };
  const unit = (r) => { const [what, u] = r.pick(UNITS); return tap(r, `Which unit is best for ${what}?`, u, Object.keys(KIND).filter((x) => KIND[x] !== KIND[u]).concat({ cm: 'm', m: 'cm', g: 'kg', kg: 'g', ml: 'l', l: 'ml', '°C': [] }[u]), { hint: 'cm and m are for length. g and kg are for weight. ml and l are for liquids.', explain: `${u} is best for ${what}.` }); };
  const ruler = (r) => { const n = r.int(3, 14); return num('How long is the pencil?', n, { visual: { t: 'ruler', len: n }, unit: 'cm', hint: 'Look at where the pencil ends.', explain: `It ends at ${n}, so it is ${n} cm long.` }); };
  const jug = (step) => (r) => { const v = r.int(1, 10) * step; return num('How much water is in the jug?', v, { visual: { t: 'jug', max: 10 * step, step, v }, unit: 'ml', hint: `Each line is ${step} ml.`, explain: `The water is at ${v} ml.`, wrong: [v + step, v - step] }); };
  const thermo = (step) => (r) => { const v = r.int(1, step === 1 ? 29 : 14) * (step === 1 ? 1 : 2); return num('What is the temperature?', v, { visual: { t: 'thermo', v }, unit: '°C', hint: ['Find the top of the red line.', 'Each small line is 1 degree.'], explain: `The red line reaches ${v}°C.`, wrong: [v + 5, v - 1, v + 1] }); };
  const dial = (r) => { const v = r.int(1, 9) * 100 + r.pick([0, 50]); return num('How heavy is it?', v, { visual: { t: 'dial', max: 1000, v }, unit: 'g', hint: ['Read the number just before the hand.', 'Halfway between two numbers is 50 more.'], explain: `The hand is at ${v} g.`, wrong: [v + 100, v + 50, v - 50] }); };
  const units = (r) => { const u = r.pick(['cm', 'g', 'ml', 'kg', 'm']), a = r.int(21, 98), b = r.flip() ? Math.floor(a / 10) + (a % 10) * 10 : r.int(21, 98); return b < 10 ? null : compare(a, b, (n) => `${n} ${u}`); };
  const measured = (r) => { const u = r.pick([['ribbon', 'cm', 'long'], ['bag', 'kg', 'heavy'], ['wall', 'm', 'long']]), a = r.int(24, 60), b = r.int(12, 35), up = r.flip() || a - b < 5; return num(`A blue ${u[0]} is ${a} ${u[1]}. A red ${u[0]} is ${b} ${u[1]} ${up ? 'more' : 'less'}. What is the red one?`, up ? a + b : a - b, { unit: u[1], hint: up ? 'More means add.' : 'Less means take away.', explain: `${a} ${up ? '+' : '−'} ${b} = ${up ? a + b : a - b}` }); };

  const howMany = (r) => { const [a, b, c] = r.some(['pentagon', 'triangle', 'square', 'hexagon', 'octagon'], 3), n = [r.int(2, 5), r.int(1, 4), r.int(1, 4)]; return num(`How many ${a}s?`, n[0], { visual: { t: 'mix', items: r.shuffle([a, b, c].flatMap((s, i) => Array(n[i]).fill(s))) }, hint: `Count the sides to find each ${a}.`, explain: `There are ${n[0]} ${a}s.` }); };

  Maths.addYear(2, '6 to 7', [
    { id: 'y2-place', name: 'Place value', sub: 'Hundreds, tens and ones', levels: [
      { 'Read the blocks': blocks(21, 79), 'Tens and ones': tensIn, 'Count in 2s, 5s and 10s': (r) => { const s = r.pick([2, 5, 10]); return sequence(s * r.int(0, 8), s); } },
      { 'Split a number': part(21, 99), '10 more and 10 less': tenMore, 'Compare numbers': (r) => compare(r.int(21, 99), r.int(21, 99)), 'Count in 3s': (r) => sequence(3 * r.int(0, 8), 3) },
      { 'Read the blocks': blocks(101, 199), 'Build a number': made, 'Split a number': part(41, 199), 'Count back': (r) => sequence(r.int(52, 99), -r.pick([10, 5, 3])) }] },
    { id: 'y2-addsub', name: 'Add and take away', sub: 'Two-digit numbers', levels: [
      { 'Add ones or tens': ones },
      { 'Two-digit sums': twos, 'Number stories': (r) => { const op = r.pick(['+', '−']); return story(r, op, op === '+' ? r.int(23, 58) : r.int(43, 90), r.int(12, 35)); } },
      { 'Missing numbers': (r) => { const op = r.pick(['+', '−']); return sum(op === '+' ? r.int(23, 58) : r.int(63, 98), op, r.int(14, 39), r.pick(['mid', 'start'])); }, 'Add three numbers': three, 'Two-step stories': (r) => { const a = r.int(20, 45), b = r.int(12, 30); return twoStep(r, 'gives', a, b, r.int(8, 25)); } }] },
    { id: 'y2-tables', name: '2, 5 and 10 times tables', sub: 'Count in equal rows', levels: [
      { 'Times tables with rows': (r) => { const t = r.pick(T), k = r.int(1, 8); return table(r, t, k, 'end', { visual: { t: 'array', rows: k, cols: t }, help: undefined }); } },
      { 'Times tables': (r) => table(r, r.pick(T), r.int(4, 12)), 'Odd and even': odd, 'Times stories': (r) => story(r, '×', r.int(3, 10), r.pick(T)) },
      { 'Missing numbers': (r) => table(r, r.pick(T), r.int(3, 12), 'gap'), 'Swap the numbers': swap, 'Two-step stories': (r) => { const b = r.pick(T), a = r.int(3, 9); return twoStep(r, 'bags', a, b, r.int(2, 5)); } }] },
    { id: 'y2-div', name: 'Dividing and sharing', sub: 'Share into equal groups', levels: [
      { 'Share into rows': share, 'Sharing stories': (r) => { const b = r.pick(T), k = r.int(2, 5); return story(r, '÷', b * k, b, { help: { t: 'array', rows: b, cols: k } }); } },
      { 'Divide by 2, 5 and 10': (r) => table(r, r.pick(T), r.int(3, 12), 'divide'), 'Sharing stories': (r) => { const b = r.pick(T); return story(r, '÷', b * r.int(2, 10), b); } },
      { 'Missing numbers': (r) => table(r, r.pick(T), r.int(3, 12), 'gapDivide'), 'Two-step stories': (r) => { const c = r.pick(T), k = r.int(3, 8), a = r.int(2, c * k - 2); return twoStep(r, 'joins', a, c * k - a, c); } }] },
    { id: 'y2-frac', name: 'Fractions', sub: 'Halves, thirds and quarters', levels: [
      { 'Name the fraction': (r) => blue(r, ...r.pick([[1, 2], [1, 3], [1, 4], [2, 4], [3, 4], [2, 3]])), 'Fraction of a group': (r) => { const d = r.pick([2, 3, 4]), k = r.int(1, 4); return { ...fractionOf(r, 1, d, k), visual: { t: 'count', n: d * k, item: 'apple' } }; } },
      { 'Fraction of a group': (r) => { const d = r.pick([2, 3, 4]), k = r.int(2, 6), q = fractionOf(r, 1, d, k); return { ...q, visual: { t: 'count', n: d * k, item: 'ball' } }; }, 'Fraction of a number': (r) => fractionOf(r, 1, r.pick([2, 3, 4]), r.int(4, 10)) },
      { 'Fraction of a number': (r) => fractionOf(r, ...r.pick([[3, 4], [2, 3], [2, 4]]), r.int(2, 8)), 'Find the whole': missingHalf, 'Equal fractions': (r) => equal(r, 1, 2, r.pick([2, 3, 4, 5]), { visual: { t: 'fraction', n: 1, d: 2, shape: 'bar' }, help: undefined }) }] },
    { id: 'y2-time', name: 'Telling the time', sub: 'To five minutes', levels: [
      { 'O’clock and half past': (r) => clock(r, [0, 30]), 'Quarter past and quarter to': (r) => clock(r, [15, 45]) },
      { 'Five-minute times': (r) => clock(r, [5, 10, 20, 25, 35, 40, 50, 55]), 'Time facts': facts([['hour', 'minutes', 60], ['day', 'hours', 24], ['week', 'days', 7]]) },
      { 'Minutes later and earlier': later([5, 10, 15, 20, 30]) }] },
    { id: 'y2-money', name: 'Money and change', sub: 'Pounds and pence', levels: [
      { 'Add coins': purse([1, 2, 5, 10, 20], 2, 4, 60) },
      { 'Add coins': purse([5, 10, 20, 50], 3, 5, 150), 'Find the change': change([20, 50]), 'Add pounds': pounds },
      { 'Find the change': change([100]), 'Add prices': both }] },
    { id: 'y2-shape', name: 'Shapes and symmetry', sub: 'Sides, faces and folds', levels: [
      { 'Sides and corners': sides, 'Sort shapes': howMany },
      { 'Faces, edges and corners': (r) => count3D(r), Symmetry: fold },
      { 'Shape riddles': riddle, 'Faces, edges and corners': (r) => count3D(r, ['cube', 'cuboid', 'pyramid', 'triangular prism']), Symmetry: fold }] },
    { id: 'y2-measure', name: 'Units and measuring', sub: 'cm, m, g, kg, ml, l', levels: [
      { 'Choose the unit': unit, 'Use a ruler': ruler },
      { 'Read a jug': jug(100), 'Read a thermometer': thermo(1), 'Compare measures': units },
      { 'Read a scale': dial, 'Measuring stories': measured, 'Read a jug': jug(50) }] },
    { id: 'y2-data', name: 'Pictograms and tallies', sub: 'Read simple charts', levels: [
      { 'Read a chart': (r) => chart(r, r.pick(['tally', 'picto']), 'read', 1, 9), 'Most and fewest': (r) => chart(r, r.pick(['tally', 'picto']), 'most', 1, 9) },
      { 'Read a pictogram': (r) => chart(r, 'picto', 'read', 2, 7), 'How many more': (r) => chart(r, r.pick(['tally', 'picto']), 'more', 1, 9), 'Add from a table': (r) => chart(r, 'table', 'total', 1, 12) },
      { 'How many more': (r) => chart(r, 'picto', 'more', r.pick([2, 10]), 7, true), 'Add from a pictogram': (r) => chart(r, 'picto', 'total', r.pick([2, 10]), 7, true), 'Count a tally': (r) => chart(r, 'tally', 'all', 1, 9) }] },
  ]);
}
