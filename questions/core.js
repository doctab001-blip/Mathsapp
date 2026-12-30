// Shared helpers for the question makers. No page code in here, so questions can be tested on their own.
//
// A maker takes r (a random helper) and returns a question:
//   prompt   what the child reads            answer   the right answer, as text
//   hint     one step, or a list of steps    explain  shown after two misses
//   visual   a drawing (see pictures.js)     help     a drawing shown only with the hint
//   options  answers to tap. Without them the child types a number, or taps one in Years 1 and 2.
//   wrong    likely mistakes, used first when tap answers are made
//   pre, unit, point, minus   "£" before, "cm" after, and whether the number pad needs "." or "−"
(function (root) {
  const helper = (rand) => {
    const r = {
      int: (a, b) => a + Math.floor(rand() * (b - a + 1)),
      pick: (list) => list[Math.floor(rand() * list.length)],
      flip: () => rand() < 0.5,
      shuffle(list) {
        const a = [...list];
        for (let i = a.length - 1; i > 0; i--) { const j = r.int(0, i); [a[i], a[j]] = [a[j], a[i]]; }
        return a;
      },
      some: (list, n) => r.shuffle(list).slice(0, n),
      // A whole number in a range that passes a test.
      that(a, b, ok) { let n, i = 0; do n = r.int(a, b); while (!ok(n) && ++i < 5000); return n; },
    };
    return r;
  };

  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const lcm = (a, b) => (a * b) / gcd(a, b);
  const tidy = (n) => String(+n.toFixed(4)).replace('-', '−');
  const comma = (n) => tidy(n).replace(/^(−?\d+)/, (w) => w.replace(/\B(?=(\d{3})+(?!\d))/g, ','));
  const simple = (n, d) => { const g = gcd(n, d); return d / g === 1 ? String(n / g) : `${n / g}/${d / g}`; };
  // 7/3 as "2 1/3"
  const mixed = (n, d) => { const w = Math.floor(n / d), x = n % d; return !x ? String(w) : w ? `${w} ${simple(x, d)}` : simple(x, d); };
  const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
  const money = (p) => (p < 100 ? `${p}p` : p % 100 ? `£${(p / 100).toFixed(2)}` : `£${p / 100}`);

  // The size of an answer, so 1/2 and 2/4, or 0.5 and 0.50, never appear as two choices.
  const value = (s) => {
    const t = String(s).replace(/,/g, '').replace('−', '-');
    let m;
    if ((m = /^(\d+) (\d+)\/(\d+)$/.exec(t))) return +m[1] + m[2] / m[3];
    if ((m = /^(\d+)\/(\d+)$/.exec(t))) return m[1] / m[2];
    if ((m = /^(-?[\d.]+)%$/.exec(t))) return m[1] / 100;
    if ((m = /^(\d*)√(\d+)$/.exec(t))) return (m[1] || 1) * Math.sqrt(m[2]);
    return t !== '' && !isNaN(t) ? Number(t) : String(s);
  };
  const same = (a, b) => a === b || Math.abs(a - b) < 1e-9;
  // (x + 9)(x + 10) and (x + 10)(x + 9) are one answer.
  const oneOrder = (s) => (/^\([^()]+\)\([^()]+\)$/.test(s) ? s.split(/(?=\()/).sort().join('') : s);
  const choices = (r, answer, wrong, count = 4) => {
    const out = [String(answer)];
    for (const w of wrong.map(String)) {
      if (out.length === count) break;
      if (!out.some((o) => same(value(oneOrder(o)), value(oneOrder(w))))) out.push(w);
    }
    return r.shuffle(out);
  };
  // A question answered by tapping one of these choices.
  const tap = (r, prompt, answer, wrong, more = {}, count = 4) => ({ prompt, answer: String(answer), options: choices(r, answer, more.keep ? wrong : r.shuffle(wrong), count), ...more });
  // A question answered with a number.
  const num = (prompt, answer, more = {}) => ({ prompt, answer: tidy(answer), ...more });

  // ---- Makers used by several years ----
  const apply = (a, op, b) => ({ '+': a + b, '−': a - b, '×': a * b, '÷': a / b })[op];
  const undo = { '+': '−', '−': '+', '×': '÷', '÷': '×' };
  // How to add or take away b one part at a time: "46 + 30 = 76. Then 76 + 5 = 81." Nothing for short sums, or for ones with more than 4 parts.
  const inSteps = (a, op, b) => {
    const parts = [...String(b)].map((d, i, all) => d * 10 ** (all.length - 1 - i)).filter(Boolean);
    if (!'+−'.includes(op) || b % 1 || a % 1 || a < 10 || parts.length < 2 || parts.length > 4) return '';
    let now = a; return `${parts.map((p) => `${comma(now)} ${op} ${comma(p)} = ${comma(now = apply(now, op, p))}`).join('. Then ')}.`;
  };
  // a op b = c, with the gap at the end, in the middle or at the start.
  const sum = (a, op, b, gap = 'end', more = {}) => {
    const c = apply(a, op, b), [A, B, C] = [a, b, c].map(comma), full = `${A} ${op} ${B} = ${C}`;
    if (gap === 'end') return num(`${A} ${op} ${B} = ?`, c, { explain: inSteps(a, op, b) || full, ...more });
    if (gap === 'start') return num(`? ${op} ${B} = ${C}`, a, { hint: [`Work backwards from ${C}.`, `${C} ${undo[op]} ${B}`], explain: `${C} ${undo[op]} ${B} = ${A}`, ...more });
    const back = op === '+' ? `${C} − ${A}` : op === '×' ? `${C} ÷ ${A}` : `${A} ${op} ${C}`;
    return num(`${A} ${op} ? = ${C}`, b, { hint: [`Think: ${A} ${op} something makes ${C}.`, `Try ${back}.`], explain: full, ...more });
  };
  const sequence = (start, step, more = {}) => {
    const s = [0, 1, 2, 3].map((i) => start + i * step), next = start + 4 * step, size = Math.abs(step);
    return num(`${s.map(comma).join(', ')}, ?`, next, { hint: [`Look at how much it ${step > 0 ? 'goes up' : 'goes down'} each time.`, `Now ${step > 0 ? 'add' : 'take away'} ${comma(size)}.`],
      explain: `It ${step > 0 ? 'goes up' : 'goes down'} by ${comma(size)} each time, so the next number is ${comma(next)}.`, wrong: [next + step, next + 1, next - 1], ...more });
  };
  const compare = (a, b, show = comma) => ({ prompt: `Which sign goes in the gap? ${show(a)} ? ${show(b)}`, answer: a > b ? '>' : a < b ? '<' : '=', options: ['<', '=', '>'],
    hint: ['The wide end of the sign faces the bigger one.', 'Compare the biggest digits first.'], explain: `${show(a)} is ${a > b ? 'bigger than' : a < b ? 'smaller than' : 'the same as'} ${show(b)}.` });
  const biggest = (r, list, show = comma) => {
    const big = r.flip(), pickOne = big ? Math.max(...list) : Math.min(...list);
    return { prompt: `Which is the ${big ? 'biggest' : 'smallest'}?`, key: list.join(), answer: show(pickOne), options: r.shuffle(list.map(show)), hint: 'Compare the digits from the left.', explain: `${show(pickOne)} is the ${big ? 'biggest' : 'smallest'}.` };
  };
  // Which list is in order? The wrong lists are the same numbers in another order.
  const arrange = (r, list, show = comma) => {
    const up = r.flip(), s = [...list].sort((a, b) => (up ? a - b : b - a)), put = (a) => a.map(show).join(', '), swapped = (i, j) => { const a = [...s]; [a[i], a[j]] = [a[j], a[i]]; return a; }, n = s.length;
    return tap(r, `Which list goes from ${up ? 'smallest to biggest' : 'biggest to smallest'}?`, put(s), [[...s].reverse(), swapped(0, 1), swapped(n - 2, n - 1), swapped(0, n - 1), swapped(0, n - 2)].map(put).filter((x, i, a) => a.indexOf(x) === i),
      { key: up + put(s), hint: [`Find the ${up ? 'smallest' : 'biggest'} number first.`, 'Then find the next one, and the next.'], explain: `The order is ${put(s)}.` });
  };
  // Estimate a sum: round both numbers, then work it out.
  const estimate = (a, op, b, to, more = {}) => {
    const [A, B] = [a, b].map((n) => Math.round(n / to) * to), c = apply(a, op, b), C = apply(A, op, B);
    return num(`Estimate ${comma(a)} ${op} ${comma(b)}. Round each number to the nearest ${comma(to)}.`, C, { hint: [`${comma(a)} is close to ${comma(A)}.`, `${comma(b)} is close to ${comma(B)}.`], explain: `${comma(A)} ${op} ${comma(B)} = ${comma(C)}`, wrong: [c, C + to, C - to], ...more });
  };
  const ROMAN = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  const roman = (n) => ROMAN.reduce((s, [v, c]) => { while (n >= v) { s += c; n -= v; } return s; }, '');
  // "XL is 40 and IX is 9. Together that is 49."
  const romanWhy = (n) => {
    const s = String(n), parts = [...s].map((d, i) => d * 10 ** (s.length - 1 - i)).filter(Boolean).map((p) => `${roman(p)} is ${comma(p)}`);
    return parts.length === 1 ? `${parts[0]}.` : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}. Together that is ${comma(n)}.`;
  };
  const romanQ = (r, n) => num(`What number is ${roman(n)}?`, n, { hint: ['I is 1, V is 5, X is 10, L is 50, C is 100, D is 500 and M is 1,000.', 'A smaller letter in front means take away. IX is 9.'], explain: romanWhy(n) });
  const roundTo = (n, to, more = {}) => {
    const low = Math.floor(n / to + 1e-9) * to, high = low + to, half = Math.abs(n - low - to / 2) < 1e-9, ans = n - low >= to / 2 - 1e-9 ? high : low;
    const name = { 1: 'whole number', 0.1: 'tenth' }[to] || comma(to);
    return num(`Round ${comma(n)} to the nearest ${name}`, ans, { point: to < 1, hint: `Is it closer to ${comma(low)} or ${comma(high)}?`, help: { t: 'near', low, high, n },
      explain: half ? `${comma(n)} is exactly halfway, so we round up to ${comma(ans)}.` : `${comma(n)} is closer to ${comma(ans)}.` });
  };
  const digitWorth = (r, n) => {
    const s = String(n), i = r.that(0, s.length - 1, (k) => s[k] !== '0' && s.split(s[k]).length === 2), power = s.length - 1 - i;
    if (s.split(s[i]).length !== 2 || s[i] === '0') return null;
    const v = +s[i] * 10 ** power, place = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands', 'millions'][power];
    return tap(r, `What is the ${s[i]} worth in ${comma(n)}?`, comma(v), [v * 10, power ? v / 10 : v * 100, v * 100, power > 1 ? v / 100 : v * 1000].map(comma), { hint: 'Count the places from the right: ones, tens, hundreds.', explain: `The ${s[i]} is in the ${place} place, so it is worth ${comma(v)}.` });
  };

  const THINGS = ['apples', 'shells', 'stickers', 'marbles', 'buttons', 'beads', 'cards', 'acorns'];
  const WHO = ['Frog', 'Bear', 'Fox', 'Owl', 'Mouse', 'Rabbit', 'Duck'];
  const story = (r, op, a, b, more = {}) => {
    const t = r.pick(THINGS), [x, y] = r.some(WHO, 2), c = apply(a, op, b), [A, B] = [comma(a), comma(b)];
    const text = r.pick({
      '+': [`${x} has ${A} ${t}. ${y} has ${B} ${t}. How many altogether?`, `There are ${A} ${t} in a box. ${x} puts in ${B} more. How many now?`],
      '−': [`${x} has ${A} ${t} and gives away ${B}. How many are left?`, `${x} has ${A} ${t}. ${y} has ${B} ${t}. How many more does ${x} have?`],
      '×': [`There are ${A} bags with ${B} ${t} in each. How many altogether?`, `${x} fills ${A} boxes with ${B} ${t} in each. How many altogether?`],
      '÷': [`${A} ${t} are shared equally between ${B} friends. How many each?`, `${A} ${t} are packed in bags of ${B}. How many bags?`],
    }[op]);
    const tip = { '+': 'Put the two amounts together. Add.', '−': 'Find what is left, or the difference. Take away.', '×': 'Equal groups. Multiply.', '÷': 'Split into equal groups. Divide.' }[op];
    return num(text, c, { hint: [tip, `${A} ${op} ${B}`], explain: `${A} ${op} ${B} = ${comma(c)}`, ...more });
  };
  // Two steps: "bags" is a × b − c, "gives" is a + b − c, "joins" is (a + b) ÷ c.
  const twoStep = (r, kind, a, b, c, more = {}) => {
    const t = r.pick(THINGS), x = r.pick(WHO), [A, B, C] = [a, b, c].map(comma);
    const [text, first, mid, sign, end] = {
      bags: [`${x} has ${A} bags with ${B} ${t} in each. ${C} ${t} get lost. How many are left?`, `${A} × ${B}`, a * b, '−', a * b - c],
      gives: [`${x} has ${A} ${t} and finds ${B} more. Then ${x} gives away ${C}. How many are left?`, `${A} + ${B}`, a + b, '−', a + b - c],
      joins: [`${x} puts ${A} red ${t} and ${B} blue ${t} together. They are shared equally between ${C} friends. How many each?`, `${A} + ${B}`, a + b, '÷', (a + b) / c],
    }[kind];
    return num(text, end, { hint: [`First work out ${first}.`, `Then ${sign} ${C}.`], explain: `${first} = ${comma(mid)}. Then ${comma(mid)} ${sign} ${C} = ${comma(end)}.`, wrong: [mid, mid + c], ...more });
  };
  const table = (r, t, k, how = 'end', more = {}) => {
    const p = t * k;
    if (how === 'divide') return num(`${p} ÷ ${t} = ?`, k, { hint: `How many ${t}s make ${p}?`, explain: `${k} × ${t} = ${p}, so ${p} ÷ ${t} = ${k}.`, wrong: [k + 1, k - 1, k + 2], ...more });
    if (how === 'gap') return r.flip() ? sum(k, '×', t, 'start', more) : sum(t, '×', k, 'mid', more);
    if (how === 'gapDivide') return r.flip() ? sum(p, '÷', t, 'start', { hint: [`Work backwards.`, `${k} × ${t}`], ...more }) : sum(p, '÷', t, 'mid', { hint: `How many ${k}s make ${p}?`, ...more });
    return num(`${k} × ${t} = ?`, p, { hint: `${k} rows of ${t}.`, help: { t: 'array', rows: k, cols: t }, explain: `${k} × ${t} = ${p}`, wrong: [p + t, p - t, p + 1], ...more });
  };

  const fractionOf = (r, n, d, k, more = {}) => num(`What is ${n}/${d} of ${d * k}?`, n * k, { hint: n === 1 ? `Share ${d * k} into ${d} equal groups.` : [`Find 1/${d} first: ${d * k} ÷ ${d}.`, `Then multiply by ${n}.`],
    explain: n === 1 ? `${d * k} ÷ ${d} = ${k}` : `1/${d} of ${d * k} is ${k}. Then ${n} × ${k} = ${n * k}.`, wrong: [k, d * k - n * k, n * k + 1], ...more });
  const blue = (r, n, d, more = {}) => tap(r, 'How much is blue?', `${n}/${d}`, ['1/2', '1/3', '1/4', '3/4', '2/3', '2/5', '3/5', '4/5', '1/5'].filter((f) => value(f) !== n / d), { visual: { t: 'fraction', n, d, shape: r.pick(['bar', 'pie']) },
    hint: ['Count all the parts.', 'Then count the blue parts.'], explain: `${n} of the ${d} equal parts ${n === 1 ? 'is' : 'are'} blue. That is ${n}/${d}.`, ...more });
  // n/d = ?/m  or  n/d = x/?
  const equal = (r, n, d, k, more = {}) => r.flip()
    ? num(`${n}/${d} = ?/${d * k}`, n * k, { hint: `${d} was multiplied by ${k}. Do the same to the top.`, help: { t: 'same', n, d, k }, explain: `${n} × ${k} = ${n * k}, so ${n}/${d} = ${n * k}/${d * k}.`, ...more })
    : num(`${n}/${d} = ${n * k}/?`, d * k, { hint: `${n} was multiplied by ${k}. Do the same to the bottom.`, help: { t: 'same', n, d, k }, explain: `${d} × ${k} = ${d * k}, so ${n}/${d} = ${n * k}/${d * k}.`, ...more });
  // a/b ± c/d
  const fractionSum = (r, a, b, op, c, d, more = {}) => {
    const m = lcm(b, d), x = (a * m) / b, y = (c * m) / d, t = op === '+' ? x + y : x - y, ans = t > m ? mixed(t, m) : more.plain ? `${t}/${m}` : simple(t, m), f = (n, q) => (n > q ? mixed(n, q) : simple(n, q));
    const wrong = [op === '+' ? f(a + c, b + d) : f(Math.abs(a - c) || 1, b), f(t + 1, m), t > 1 ? f(t - 1, m) : f(t + 2, m), f(t, m + 1), f(t + 2, m)];
    // From Year 7, `exam` puts the exam words next to the simple ones.
    const { plain, exam, ...rest } = more;
    return tap(r, `${a}/${b} ${op} ${c}/${d} = ?`, ans, wrong, { keep: true, hint: b === d ? `The bottoms match, so just ${op === '+' ? 'add' : 'take away'} the tops.` : [exam ? `Make both denominators (bottom numbers) ${m}.` : `Make both bottom numbers ${m}.`, `${x}/${m} ${op} ${y}/${m}`],
      explain: `${b === d ? '' : `${x}/${m} ${op} ${y}/${m} = ${t}/${m}. `}${b === d ? `${a} ${op} ${c} = ${t}, so it is ${t}/${m}${ans === `${t}/${m}` ? '' : `, which is ${ans}`}.` : ans === `${t}/${m}` ? '' : `That is ${ans}.`}`.trim(), ...rest });
  };

  const timeWords = (h, m) => {
    const next = (h % 12) + 1;
    if (m === 0) return `${h} o’clock`;
    if (m === 15) return `quarter past ${h}`;
    if (m === 30) return `half past ${h}`;
    if (m === 45) return `quarter to ${next}`;
    return m < 30 ? `${m} past ${h}` : `${60 - m} to ${next}`;
  };
  const clockWhy = (h, m) => `The long hand points to ${m / 5 || 12}. The short hand ${m ? `is between ${h} and ${(h % 12) + 1}` : `points to ${h}`}. So it is ${timeWords(h, m)}.`;
  const clock = (r, minutes, more = {}) => {
    const h = r.int(1, 12), m = r.pick(minutes), next = (h % 12) + 1, prev = ((h + 10) % 12) + 1, ans = timeWords(h, m);
    return tap(r, 'What time is it?', ans, [timeWords(next, m), timeWords(prev, m), timeWords(h, (60 - m) % 60), timeWords(h, (m + 30) % 60)], { visual: { t: 'clock', h, m },
      hint: ['The short red hand shows the hour.', 'The long blue hand shows the minutes.'], explain: clockWhy(h, m), ...more });
  };
  // Minutes since midnight as 09:05
  const digital = (t) => `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;

  // ---- Charts ----
  const SETS = [['Favourite fruit', ['Apple', 'Pear', 'Plum', 'Grape']], ['Pets', ['Cat', 'Dog', 'Fish', 'Bird']], ['Trees in the park', ['Oak', 'Ash', 'Elm', 'Fir']], ['Ice creams sold', ['Mint', 'Lemon', 'Cherry', 'Fudge']]];
  // kind: tally, picto, bars or table. ask: read, more, total, all, most
  const chart = (r, kind, ask, step, max, half = false, more = {}) => {
    const [title, names] = r.pick(SETS), vals = [];
    while (vals.length < 4) { const v = r.int(1, max) * step - (half && step % 2 === 0 && r.flip() ? step / 2 : 0); if (!vals.includes(v)) vals.push(v); }
    const rows = names.map((label, i) => ({ label, v: vals[i] })), visual = { t: kind, title, rows, step, max: max * step };
    const [a, b] = r.shuffle(rows).slice(0, 2).sort((p, q) => q.v - p.v), key = title + ask + (ask === 'read' ? a.label : ['more', 'total'].includes(ask) ? a.label + b.label : '') + vals;
    const look = kind === 'picto' && step > 1 ? `Each circle stands for ${step}.` : kind === 'bars' ? 'Read across from the top of the bar.' : kind === 'tally' ? 'Each bundle is 5.' : 'Find the right row.';
    const base = { visual, key, wrong: [a.v, b.v, a.v + step], ...more };
    if (ask === 'read') return num(`How many for ${a.label}?`, a.v, { ...base, hint: look, explain: `${a.label} shows ${a.v}.`, wrong: [a.v + step, a.v - step, b.v] });
    if (ask === 'more') return num(`How many more for ${a.label} than ${b.label}?`, a.v - b.v, { ...base, hint: [look, `Find ${a.label} and ${b.label}. Take away.`], explain: `${a.v} − ${b.v} = ${a.v - b.v}` });
    if (ask === 'total') return num(`How many for ${a.label} and ${b.label} altogether?`, a.v + b.v, { ...base, hint: [look, `Find ${a.label} and ${b.label}. Add.`], explain: `${a.v} + ${b.v} = ${a.v + b.v}` });
    if (ask === 'all') return num('How many altogether?', vals.reduce((p, q) => p + q), { ...base, hint: [look, 'Add all four.'], explain: `${vals.join(' + ')} = ${comma(vals.reduce((p, q) => p + q))}`, wrong: [vals.reduce((p, q) => p + q) - vals[3]] });
    const big = r.flip(), row = rows.find((x) => x.v === (big ? Math.max(...vals) : Math.min(...vals)));
    return tap(r, `Which has the ${big ? 'most' : 'fewest'}?`, row.label, names, { ...base, hint: `Look for the ${big ? 'biggest' : 'smallest'} amount.`, explain: `${row.label} has the ${big ? 'most' : 'fewest'}, with ${row.v}.` });
  };
  const graph = (r, ask, step, more = {}) => {
    const hours = ['9 am', '10 am', '11 am', '12 noon', '1 pm', '2 pm'];
    let v; do v = hours.map(() => r.int(1, 9) * step); while (new Set(v).size < 5);
    const visual = { t: 'graph', title: 'Temperature (°C)', labels: hours, vals: v, step, max: 10 * step }, i = r.int(0, 5), key = ask + i + v, base = { visual, key, unit: '°C', ...more };
    if (ask === 'read') return num(`What was the temperature at ${hours[i]}?`, v[i], { ...base, hint: ['Find the time along the bottom.', 'Go up to the dot, then across.'], explain: `At ${hours[i]} the dot is at ${v[i]}°C.` });
    if (ask === 'when') { const top = Math.max(...v), at = v.indexOf(top); if (v.lastIndexOf(top) !== at) return null; return tap(r, 'When was it hottest?', hours[at], hours, { visual, key, hint: 'Find the highest dot.', explain: `The highest dot is at ${hours[at]}.` }); }
    let j = r.that(0, 5, (k) => v[k] !== v[i]); const [p, q] = [Math.min(i, j), Math.max(i, j)], rise = v[q] > v[p];
    return num(`How much did the temperature ${rise ? 'rise' : 'fall'} from ${hours[p]} to ${hours[q]}?`, Math.abs(v[q] - v[p]), { ...base, hint: ['Read both dots.', 'Then take away.'], explain: `${Math.max(v[p], v[q])} − ${Math.min(v[p], v[q])} = ${Math.abs(v[q] - v[p])}°C` });
  };

  const timetable = (r, ask) => {
    const stops = ['Hill Road', 'Park Lane', 'Mill Bridge', 'Station'], start = r.int(8 * 12, 17 * 12) * 5, legs = [r.int(1, 5) * 5 + 1, r.int(2, 6) * 3, r.int(2, 9) * 2];
    const buses = [0, 35, 80].map((g) => { let t = start + g; return [t, ...legs.map((x) => (t += x))]; }), visual = { t: 'grid2', head: ['Stop', 'Bus 1', 'Bus 2', 'Bus 3'], rows: stops.map((s, i) => [s, ...buses.map((b) => digital(b[i]))]) };
    const b = r.int(0, 2), i = r.int(0, 2), j = r.int(i + 1, 3), T = buses[b];
    if (ask === 'when') return tap(r, `When does Bus ${b + 1} get to ${stops[j]}?`, digital(T[j]), [...buses.map((x) => digital(x[j])), digital(T[i])].filter((x) => x !== digital(T[j])), { visual, hint: ['Find the row for the stop.', 'Then go across to the bus.'], explain: `Bus ${b + 1} gets to ${stops[j]} at ${digital(T[j])}.` });
    if (ask === 'catch') { const by = buses[1][j] + r.int(1, 9); return by >= buses[2][j] ? null : tap(r, `You must be at ${stops[j]} by ${digital(by)}. What is the latest you can leave ${stops[0]}?`, digital(buses[1][0]), [digital(buses[0][0]), digital(buses[2][0]), digital(buses[1][1])], { visual, hint: [`Look along the ${stops[j]} row for the last time before ${digital(by)}.`, `Then go up to ${stops[0]}.`], explain: `Bus 2 gets there at ${digital(buses[1][j])}. It leaves ${stops[0]} at ${digital(buses[1][0])}.` }); }
    return num(`How many minutes does Bus ${b + 1} take from ${stops[i]} to ${stops[j]}?`, T[j] - T[i], { visual, hint: ['Find both times.', 'Count on from the first to the second.'], explain: `From ${digital(T[i])} to ${digital(T[j])} is ${T[j] - T[i]} minutes.` });
  };

  // ---- Shapes and space ----
  const SOLID = { cube: [6, 12, 8], cuboid: [6, 12, 8], pyramid: [5, 8, 5], 'triangular prism': [5, 9, 6] };
  const count3D = (r, names = ['cube', 'cuboid', 'pyramid']) => {
    const s = r.pick(names), i = r.int(0, 2), w = ['faces', 'edges', 'corners'][i], [f, e, c] = SOLID[s];
    return num(`How many ${w} does this ${s} have?`, SOLID[s][i], { visual: { t: 'shape', name: s }, hint: ['Faces are flat. Edges are where faces meet. Corners are the points.', 'Some are hidden at the back.'], explain: `A ${s === 'pyramid' ? 'pyramid with a square base' : s} has ${f} faces, ${e} edges and ${c} corners.`, wrong: SOLID[s] });
  };
  const net = (r) => { const all = { cube: '6 squares', cuboid: '6 rectangles', pyramid: 'a square and 4 triangles', 'triangular prism': '2 triangles and 3 rectangles', cylinder: '2 circles and a rectangle' }, s = r.pick(Object.keys(all)); return tap(r, 'Which solid does this net fold into?', s, Object.keys(all).filter((x) => x !== s), { visual: { t: 'net', name: s }, hint: 'Look at the shapes in the net. They are the faces.', explain: `It has ${all[s]}, so it makes a ${s}.` }); };
  const protractor = (r) => { const deg = r.that(3, 33, (n) => n !== 18) * 5; return num('How many degrees is this angle?', deg, { visual: { t: 'protractor', deg }, unit: '°', hint: ['Start from 0 on the right.', 'Read where the red line crosses the scale.'], explain: `The red line is at ${deg}°.` }); };
  const rect = (r, w, h, ask, more = {}) => ask === 'area'
    ? num('What is the area?', w * h, { visual: { t: 'rect', w, h }, unit: 'cm²', hint: 'Area = length × width.', explain: `${w} × ${h} = ${w * h} cm²`, wrong: [2 * (w + h)], ...more })
    : num('What is the perimeter?', 2 * (w + h), { visual: { t: 'rect', w, h }, unit: 'cm', hint: ['Perimeter is all the way round.', 'Add the 4 sides.'], explain: `${w} + ${h} + ${w} + ${h} = ${2 * (w + h)} cm`, wrong: [w * h, w + h], ...more });
  // An L shape. All six sides can be labelled, or two can be left for the child to work out.
  const ell = (r, ask, all, size = 12, more = {}) => {
    const W = r.int(6, size), H = r.int(6, size), cw = r.int(2, W - 3), ch = r.int(2, H - 3), visual = { t: 'ell', W, H, cw, ch, all };
    if (ask === 'area') return num('What is the area?', W * H - cw * ch, { visual, unit: 'cm²', hint: ['Cut it into two rectangles.', 'Find each area, then add.'], explain: `${W - cw} × ${H} = ${(W - cw) * H} and ${cw} × ${H - ch} = ${cw * (H - ch)}. Together that is ${W * H - cw * ch} cm².`, ...more });
    return num('What is the perimeter?', 2 * (W + H), { visual, unit: 'cm', hint: all ? ['Start at one corner.', 'Add all 6 sides.'] : ['Work out the 2 missing sides first.', 'Then add all 6 sides.'], explain: `${W} + ${H} + ${W - cw} + ${ch} + ${cw} + ${H - ch} = ${2 * (W + H)} cm`, ...more });
  };
  const anglesQ = (r, total, count, more = {}) => {
    let parts;
    do { parts = Array.from({ length: count - 1 }, () => r.int(7, 30) * 5); parts.push(total - parts.reduce((a, b) => a + b, 0)); } while (parts[count - 1] < 35 || parts[count - 1] > 170);
    return num('What is the missing angle?', parts[count - 1], { visual: { t: 'angles', parts }, unit: '°', hint: [`Angles ${total === 180 ? 'on a straight line' : 'around a point'} add up to ${total}°.`, 'Take away the ones you know.'], explain: `${total} − ${parts.slice(0, -1).join(' − ')} = ${parts[count - 1]}°`, ...more });
  };
  const angleKind = (r, reflex, more = {}) => {
    const deg = r.pick([90, r.int(3, 16) * 5, r.int(20, 34) * 5, ...(reflex ? [r.int(40, 66) * 5] : [])]), name = deg < 90 ? 'acute' : deg === 90 ? 'right angle' : deg < 180 ? 'obtuse' : 'reflex';
    return tap(r, 'What kind of angle is this?', name, ['acute', 'right angle', 'obtuse', ...(reflex ? ['reflex'] : [])], { visual: { t: 'angle', deg, tilt: r.int(0, 11) * 30 }, hint: 'A right angle is a square corner. Is this one smaller or bigger?', explain: { acute: 'It is smaller than a right angle, so it is acute.', 'right angle': 'It is a square corner, so it is a right angle.', obtuse: 'It is bigger than a right angle but less than a straight line, so it is obtuse.', reflex: 'It is bigger than a straight line, so it is reflex.' }[name], ...more });
  };
  const at = (x, y) => `(${x}, ${y})`.replace(/-/g, '−');
  const plot = (r, quad, ask, more = {}) => {
    const lo = quad === 4 ? -5 : 0, P = () => [r.int(lo, quad === 4 ? 5 : 8), r.int(lo, quad === 4 ? 5 : 8)], [x, y] = P(), inside = (n) => n >= lo && n <= (quad === 4 ? 5 : 8);
    if (x === y) return null;
    const visual = (pts, extra) => ({ t: 'coords', quad, pts, ...extra }), wrong = (p, q) => [at(q, p), at(p + 1, q), at(p, q + 1), at(p - 1, q), ...(quad === 4 ? [at(-p, q), at(p, -q)] : [])];
    if (ask === 'read') return tap(r, 'Where is point A?', at(x, y), wrong(x, y), { visual: visual([[x, y, 'A']]), keep: true, hint: ['Go along first. That is the first number.', 'Then go up or down.'], explain: `Along ${tidy(x)}, then ${y < 0 ? 'down' : 'up'} ${Math.abs(y)}. A is at ${at(x, y)}.`, ...more });
    if (ask === 'find') { const pts = [[x, y], [y, x], P(), P()]; if (new Set(pts.map(String)).size < 4) return null; const s = r.shuffle(pts), i = s.findIndex(([p, q]) => p === x && q === y); return tap(r, `Which point is at ${at(x, y)}?`, 'ABCD'[i], [...'ABCD'], { visual: visual(s.map(([p, q], k) => [p, q, 'ABCD'[k]])), hint: ['Go along first.', 'Then go up or down.'], explain: `${'ABCD'[i]} is at ${at(x, y)}.`, ...more }); }
    if (ask === 'move') { const dx = r.that(-4, 4, (n) => n && inside(x + n)), dy = r.that(-4, 4, (n) => n && inside(y + n)); return tap(r, `Point A moves ${Math.abs(dx)} ${dx < 0 ? 'left' : 'right'} and ${Math.abs(dy)} ${dy < 0 ? 'down' : 'up'}. Where is it now?`, at(x + dx, y + dy), [at(x - dx, y - dy), at(x + dy, y + dx), at(x + dx, y - dy), at(x - dx, y + dy), at(x, y)], { visual: visual([[x, y, 'A']]), hint: [`Start at ${at(x, y)}.`, 'Left and right change the first number. Up and down change the second.'], explain: `${tidy(x)} becomes ${tidy(x + dx)} and ${tidy(y)} becomes ${tidy(y + dy)}, so A is at ${at(x + dx, y + dy)}.`, ...more }); }
    if (ask === 'corner') { const w = r.int(2, 5), h = r.int(2, 5); if (!inside(x + w) || !inside(y + h) || w === h) return null; return tap(r, 'A, B and C are corners of a rectangle. Where is the last corner?', at(x, y + h), [at(x + w, y + h), at(y + h, x), at(x, y + w), at(x + 1, y + h), at(x, y)].filter((s) => s !== at(x + w, y + h) || true), { visual: visual([[x, y, 'A'], [x + w, y, 'B'], [x + w, y + h, 'C']]), keep: true, hint: ['It is straight above A.', 'It is level with C.'], explain: `It is above A and level with C, at ${at(x, y + h)}.`, ...more }); }
    // mirror in an axis (four quadrants) or in the dashed line (one quadrant)
    if (quad === 4) { if (!x || !y) return null; const up = r.flip(); return tap(r, `Point A is reflected in the ${up ? 'x' : 'y'}-axis. Where does it land?`, up ? at(x, -y) : at(-x, y), [up ? at(-x, y) : at(x, -y), at(-x, -y), at(y, x), at(x, y)], { visual: visual([[x, y, 'A']]), hint: [`The ${up ? 'x-axis goes across' : 'y-axis goes up and down'}. It is the mirror.`, 'The point lands the same distance on the other side.'], explain: `The ${up ? 'second' : 'first'} number changes sign, so it lands at ${up ? at(x, -y) : at(-x, y)}.`, ...more }); }
    if (x === 4) return null;
    return tap(r, 'Point A is reflected in the dashed line. Where does it land?', at(8 - x, y), [at(x, 8 - y), at(y, x), at(4, y), at(8 - x, 8 - y), at(8 - x, y + 1)], { visual: visual([[x, y, 'A']], { mirror: 4 }), hint: ['Count the squares from A to the dashed line.', 'Go the same number past it.'], explain: `A is ${Math.abs(4 - x)} from the line, so it lands ${Math.abs(4 - x)} past it at ${at(8 - x, y)}.`, ...more });
  };

  // ---- Writing algebra ----
  // Powers are written x², x³ or x^{4}, and the page shows them raised.
  const pow = (base, n) => (n === 1 ? String(base) : n === 2 ? `${base}²` : n === 3 ? `${base}³` : `${base}^{${tidy(n)}}`);
  // terms([3, 'x'], [-2, '']) is "3x − 2"
  const terms = (...list) => {
    const used = list.filter(([c]) => c);
    return used.length ? used.map(([c, v], i) => { const n = Math.abs(c), body = v && n === 1 ? v : tidy(n) + v; return i ? ` ${c < 0 ? '−' : '+'} ${body}` : (c < 0 ? '−' : '') + body; }).join('') : '0';
  };
  const lin = (a, b, v = 'x') => terms([a, v], [b, '']);
  const quad = (a, b, c, v = 'x') => terms([a, v + '²'], [b, v], [c, '']);
  // A negative number in brackets, for the middle of a sum.
  const neg = (n) => (n < 0 ? `(${tidy(n)})` : tidy(n));
  const nonzero = (r, a, b) => r.that(a, b, (n) => n !== 0);

  const YEARS = [];
  const LEVELS = ['easy', 'medium', 'hard'];
  // Quick is always 10. Full mastery is the topic's own count. Extended adds 5.
  const LENGTHS = { quick: () => 10, full: (n) => n, extended: (n) => n + 5 };
  const countFor = (topic, level, length = 'full') => LENGTHS[length](topic.questionCount[LEVELS[level]]);
  // In Years 1 and 2 children mostly tap. 0 means they type.
  const TAPS = { 1: [3, 4, 4], 2: [4, 4, 0] };

  // "1 tens" is written "1 ten".
  const oneOf = (text) => (typeof text === 'string' ? text.replace(/(?<![\d.,/])\b1 (hundred|ten|one|tenth|hundredth|thousandth|row|jump|part|place)s\b/g, '1 $1') : text);

  // One round of different questions. It takes turns through the level's sub-skills, so none is left out.
  // choose is for the Short Lessons: every question gets this many choices, whatever the year.
  const makeRound = (topic, level, { length = 'full', rand = Math.random, choose = 0 } = {}) => {
    const r = helper(rand), seen = new Set(), skills = r.shuffle(Object.entries(topic.levels[level])), taps = choose || (TAPS[topic.year] || [0, 0, 0])[level], round = [], total = countFor(topic, level, length);
    for (let tries = 0, stuck = 0; round.length < total && tries < 20000; tries++, stuck++) {
      const [skill, make] = skills[(round.length + Math.floor(stuck / 300)) % skills.length], q = make(r);
      if (!q) continue;
      for (const k of ['prompt', 'hint', 'explain']) q[k] = Array.isArray(q[k]) ? q[k].map(oneOf) : oneOf(q[k]);
      const key = q.prompt + (q.key || JSON.stringify(q.visual || ''));
      if (seen.has(key)) continue;
      seen.add(key);
      stuck = 0;
      if (!q.options && taps) {
        // A step the size of the last digit that counts, so 3.4 gets 3.5 and 2,400 gets 2,500. 0 is too easy to rule out.
        const n = value(q.answer), k = !choose ? 1 : n % 1 ? 10 ** -String(n).split('.')[1].length : Math.abs(n) > 500 && n % 100 === 0 ? 100 : Math.abs(n) > 50 && n % 10 === 0 ? 10 : 1, ok = (x) => (choose && n > 4 ? x > 0 : x >= 0 || (choose && n < 0));
        const near = r.shuffle([n + k, n - k, n + 2 * k, n - 2 * k, n + 10 * k]).concat(n + 3 * k, n + 4 * k).filter(ok).map((x) => (choose ? tidy(x) : x));
        q.options = choices(r, q.answer, [...r.shuffle((q.wrong || []).filter((x) => ok(x)).map((x) => (choose ? tidy(x) : x))).slice(0, 2), ...near], taps);
      }
      // Older children always see "." and "−", so the keys give nothing away.
      if (!q.options && topic.year > 6) q.point = q.minus = true;
      delete q.wrong; delete q.key; delete q.keep;
      round.push({ ...q, skill });
    }
    return round;
  };
  // "0.50" and "0.5" are the same answer.
  const isRight = (q, given) => (q.options ? given === q.answer : /\d/.test(given) && Math.abs(value(given) - value(q.answer)) < 1e-9);
  // Stars for a finished round, from the share right first time.
  const starsFor = (first, total) => (first / total >= 0.9 ? 3 : first / total >= 0.6 ? 2 : 1);
  // Each topic has levels: [easy, medium, hard], and each level is { 'sub-skill name': maker }.
  const addYear = (year, ages, topics) => YEARS.push({ year, ages, topics: topics.map((t) => ({ questionCount: { easy: 10, medium: 10, hard: 10 }, ...t, year })) });

  root.Maths = { YEARS, LEVELS, LENGTHS, countFor, makeRound, isRight, starsFor, addYear, value,
    make: { gcd, lcm, tidy, comma, simple, mixed, plural, money, choices, tap, num, sum, sequence, compare, biggest, arrange, estimate, roman, romanQ, roundTo, digitWorth, story, twoStep, table, fractionOf, blue, equal, fractionSum, timeWords, clock, clockWhy, digital, chart, graph, timetable, count3D, net, protractor, rect, ell, anglesQ, angleKind, at, plot, pow, terms, lin, quad, neg, nonzero, THINGS, WHO } };
})(typeof window !== 'undefined' ? window : globalThis);
