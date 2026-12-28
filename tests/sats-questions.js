// Makes hundreds of SATs papers and works out every answer again, from the words and the picture alone. Run: node --test tests/sats-questions.js
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
require('../questions/core.js'); for (let y = 1; y <= 9; y++) require(`../questions/year${y}.js`); require('../questions/sats.js');
const S = globalThis.SatsQuestions, M = globalThis.Maths, ROUNDS = 400, near = (a, b) => Math.abs(a - b) < 1e-6;
const seeded = (n) => () => { n = (n * 1103515245 + 12345) % 2147483648; return n / 2147483648; };

// ---- A small calculator for sums as they are printed ----
const evaluate = (text) => {
  let s = text.replace(/,/g, '').replace(/−/g, '-').replace(/(\d+(?:\.\d+)?)% of/g, '($1/100)*').replace(/ of /g, ' * ').replace(/²/g, '**2');
  s = s.replace(/(\d+) (\d+)\/(\d+)/g, '($1+$2/$3)').replace(/(?<![\d/(+])(\d+)\/(\d+)(?!\))/g, '($1/$2)').replace(/×/g, '*').replace(/÷/g, '/');
  assert.match(s, /^[\d\s.+\-*/()]+$/, text); return Function(`return ${s}`)();
};
const solveSum = (p) => {
  const [l, r] = p.split(' = '); if (r === '?') return evaluate(l);
  // One gap: try the two ends of a straight line.
  const f = (x) => evaluate(l.replace('?', x)) - evaluate(r.replace('?', x)), a = f(1), b = f(2); return 1 - a / (b - a);
};

// ---- Each reasoning question, solved in another way than the maker. n is every number in the words ----
const WORD = Object.fromEntries('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ').map((w, i) => [w, i]).concat('twenty thirty forty fifty sixty seventy eighty ninety'.split(' ').map((w, i) => [w, (i + 2) * 10])));
const fromWords = (t) => { let all = 0, now = 0; for (const w of t.replace(/[,.]/g, '').split(/[ -]/)) { if (w === 'hundred') now *= 100; else if (w === 'thousand') { all += now * 1000; now = 0; } else if (w !== 'and') { assert.ok(w in WORD, w); now += WORD[w]; } } return all + now; };
const roman = (t) => { const v = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }; return [...t].reduce((n, c, i) => n + (v[c] < (v[t[i + 1]] || 0) ? -v[c] : v[c]), 0); };
const search = (ok, hi = 5000) => { const all = []; for (let i = 0; i <= hi; i++) if (ok(i)) all.push(i); assert.equal(all.length, 1, `answers: ${all}`); return all[0]; };
const val = (s) => M.value(s), prime = (x) => { for (let i = 2; i * i <= x; i++) if (x % i === 0) return false; return x > 1; }, mins = (t) => t.split(':').reduce((h, m) => +h * 60 + +m), point = (s) => s.replace(/−/g, '-').match(/-?\d+/g).map(Number);
const only = (q, ok) => { const all = q.options.filter(ok); assert.equal(all.length, 1, `${q.prompt} ${all}`); return all[0]; };
const bars = (q) => q.visual.rows.map((x) => x.v), share = (q, i) => q.visual.rows[i].n / q.visual.rows[i].d;
const P2 = [
  (n, q) => fromWords(q.prompt.split(': ')[1]), (n, q) => roman(q.prompt.match(/stone is ([IVXLCDM]+)/)[1]), (n, q) => { const to = /ten thousand/.test(q.prompt) ? 1e4 : 1e5; return Math.floor((n[0] + to / 2) / to) * to; },
  (n, q) => q.options.filter((a) => q.options.some((b) => a !== b && near(+a + +b, 10))),
  (n, q) => { const [x, y] = q.visual.pts[0], inX = /x-axis/.test(q.prompt); return only(q, (o) => { const [a, b] = point(o); return inX ? a === x && b === -y : a === -x && b === y; }); },
  (n) => n[3] - n[0] * n[1] - n[2], (n, q) => { const t = q.visual.rows.map((x) => +x[1].replace('−', '-').replace('°C', '')).sort((a, b) => a - b); return t[3] - t[0]; },
  (n, q) => { const v = bars(q); return v[0] + v[1] - v[2] - v[3]; }, (n) => { let i = 1; while (i % n[0] || i % n[1]) i++; return i; },
  (n) => n[0] * (1 - n[1] / n[2] - n[3] / n[4]), (n, q) => only(q, (o) => { const v = o.split(', ').map(val); return v[0] < v[1] && v[1] < v[2]; }), (n) => search((x) => 2 * x + n[0] === 180),
  (n) => (n[1] * n[2]) / n[0], (n) => n[0] + n[1] * n[2], (n, q) => { const { W, H, cw, ch } = q.visual; let a = 0; for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (x < W - cw || y >= ch) a++; return a; },
  (n) => n[0] * (1 - n[1] / 100 - n[2] / n[3]), (n) => n[0] * n[1] - n[2], (n, q) => only(q, (o) => /smaller parts/.test(o)), (n) => search((x) => (x + n[2] + n[3] + n[4]) / n[0] === n[1]),
  (n) => search((b) => { const a = n[2] - b; return a > 0 && 2 * a + b === n[1]; }), (n) => search((h) => h * n[1] * n[2] === n[0]),
  (n) => { const [each, off, pack, cost, k] = n; return Math.abs(k * each * (1 - off / 100) - (k / pack) * cost); },
];
const P3 = [
  (n) => { const s = String(n[1]), i = s.indexOf(n[0]); assert.equal(s.split(n[0]).length, 2); return n[0] * 10 ** (s.length - 1 - i); },
  (n, q) => { const [, at, h, m] = q.prompt.match(/at (\d+:\d+)\. It lasts (\d) hours? and (\d+)/); return only(q, (o) => mins(o) === mins(at) + h * 60 + +m); }, (n) => n[2] + 2 * (n[2] - n[1]),
  (n, q) => q.options.filter((o) => prime(+o)), (n, q) => { const [a, b, c] = q.prompt.match(/\d+/g).map(Number); return search((x) => x * b === a * c); }, (n) => { let left = n[0] - n[1], k = 0; while (left > 0) { left -= n[2]; k++; } return k; },
  (n, q) => { const f = { g: 1000, ml: 1000, cm: 100 }; const m = q.prompt.match(/How many (\w+) are/); return m ? n[0] * (m[1] === 'm' ? 1000 : f[m[1]]) : n[0] / (/ m in /.test(q.prompt) ? 1000 : f[q.prompt.match(/ (\w+) in /)[1]]); },
  (n, q) => Math.max(...q.visual.vals) - Math.min(...q.visual.vals), (n) => search((x) => x * n[0] - n[1] === n[2]), (n, q) => [...q.options].sort((a, b) => Math.abs(val(a) - 0.5) - Math.abs(val(b) - 0.5))[0],
  (n) => { const k = search((x) => x * n[1] - x * n[0] === n[2]); return k * (n[0] + n[1]); }, (n, q) => { const k = /twice/.test(q.prompt) ? 2 : n[0]; return search((x) => x + k * x === 180); }, (n) => n[0] * (1 - n[1] / n[2]) * (1 - n[3] / n[4]),
  (n, q) => (/no right angles/.test(q.prompt) ? 'rhombus' : /exactly one pair/.test(q.prompt) ? 'trapezium' : 'rectangle'), (n) => search((h) => (h * n[2]) / 2 === n[0] * n[1]), (n) => (n[1] / n[0]) * n[2],
  (n, q) => only(q, (o) => o === `n − ${n[0] * n[1]}`), (n, q) => n[0] * (share(q, 0) - share(q, 3)), (n) => (n[0] * 100) % Math.round(n[1] * 100),
  (n) => { let k = 1, s = n[1]; while (s < n[6]) { s += n[3] - n[1]; k++; } assert.equal(s, n[6]); return k; },
  (n, q) => { const [x, y] = q.visual.pts[0], m = q.prompt.match(/moves (\d+) (left|right) and (\d+) (up|down)/); return only(q, (o) => { const [a, b] = point(o); return a === x + (m[2] === 'left' ? -m[1] : +m[1]) && b === y + (m[4] === 'down' ? -m[3] : +m[3]); }); },
  (n) => (n[0] * n[1] * n[2]) / n[4] / n[5],
];
const numbers = (p) => (p.replace(/,(?=\d{3})/g, '').replace(/(^|[ (])−(?=\d)/g, '$1-').match(/(?<![\d])-?\d+(?:\.\d+)?/g) || []).map(Number);
const topics = new Set(M.YEARS.flatMap((y) => y.topics.map((t) => t.id)));

const check = (id, i, q) => {
  const where = `${id} question ${i + 1}: ${q.prompt} -> ${q.answer}`, got = id === 'p1' ? solveSum(q.prompt) : (id === 'p2' ? P2 : P3)[i](numbers(q.prompt), q);
  if (q.pair) assert.deepEqual([...got].sort(), [...q.pair].sort(), where); else if (typeof got === 'string') assert.equal(q.answer, got, where); else assert.ok(near(got, val(q.answer)), `${where}, not ${got}`);
  assert.ok(S.isRight(q, q.pair || q.answer) && !S.isRight(q, '') && !S.isRight(q, undefined), where); assert.ok(topics.has(q.topic), where); assert.ok(S.AREAS.includes(q.area), where);
  assert.ok(q.hint && q.explain, where); assert.doesNotMatch(JSON.stringify(q), /undefined|NaN|null|\d\.\d{5}|\["?\]/, where);
  if (q.options) { assert.equal(new Set(q.options).size, q.options.length, where); assert.ok(q.options.length >= 3, where); assert.ok((q.pair || [q.answer]).every((a) => q.options.includes(a)), where); }
  else { assert.ok(/^−?\d+(\.\d+)?$/.test(q.answer) && q.answer.length <= 9 && (val(q.answer) > 0 || (id === 'p3' && i === 2)), where); }
  if (q.frac) { const [n, d] = q.answer.match(/(\d+)\/(\d+)$/).slice(1).map(Number); assert.ok(n < d && M.make.gcd(n, d) === 1 && d < 1000, where); }
  // Every short sum in the help must be true.
  for (const part of [].concat(q.explain, q.hint).join('. ').split(/, so |, and |, which |, but | and (?=\d)|\. /)) { const e = /^(?:Then |The parts make )?([\d,.\s+−×÷/]+[+−×÷][\d,.\s+−×÷/]+) = ([−\d,./ ]+?)(?: (?:cm|g|ml)[²³]?| in each part|°)?\.?$/.exec(part); if (e) assert.ok(near(evaluate(e[1]), evaluate(e[2])), `${where}. False sum: ${part}`); }
};

test('the papers have the right marks and mix', () => {
  assert.deepEqual(Object.values(S.PAPERS).map((p) => [p.slots.length, p.marks, p.minutes]), [[36, 40, 30], [22, 35, 40], [22, 35, 40]]);
  const marks = Object.values(S.PAPERS).flatMap((p) => p.slots).filter((s) => s[1] === S.AREAS[4] || s[1] === S.AREAS[5]).reduce((n, s) => n + s[0], 0); assert.ok(marks >= 17 && marks <= 27, `${marks} marks`);
});
for (const id of ['p1', 'p2', 'p3']) test(`${id}: every answer is right`, () => { const seen = new Set(); for (let k = 0; k < ROUNDS; k++) S.paper(id, seeded(k * 7919 + 1)).forEach((q, i) => { check(id, i, q); seen.add(i + q.prompt + JSON.stringify(q.visual || '')); }); assert.ok(seen.size > ROUNDS * S.PAPERS[id].slots.length * 0.3, `only ${seen.size} different questions`); });
test('quick practice has ten different questions', () => { for (let k = 0; k < 200; k++) for (const id of ['p1', 'reason']) { const qs = S.quick(id, seeded(k + 1)); assert.equal(qs.length, 10); assert.equal(new Set(qs.map((q) => q.prompt)).size, 10); } });
test('fractions of the same size are both right', () => { const q = { answer: '2 1/2', frac: true, options: [] }; for (const a of ['2 1/2', '5/2', '2 2/4']) assert.ok(S.isRight(q, a), a); for (const a of ['2', '1/2', '2 1/3', '']) assert.ok(!S.isRight(q, a), a); });
