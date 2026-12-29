// How to solve each kind of question from its words and picture. Each rule is
// [words to match, solver, picture types]. A solver returns the right number or text,
// or a test that is true only for the right choice.
const { evaluate: ev, same, near } = require('./maths.js');
const N = (s) => ev(s), sum = (a) => a.reduce((p, q) => p + q, 0), sorted = (a) => [...a].sort((p, q) => p - q);
const gcd = (a, b) => (b ? gcd(b, a % b) : a), lcm = (a, b) => (a * b) / gcd(a, b);
const isPrime = (n) => n > 1 && Array.from({ length: n }, (_, i) => i + 1).filter((d) => n % d === 0).length === 2;
const nums = (s) => (s.match(/−?\d[\d,]*(?:\.\d+)?/g) || []).map(N);
const pt = (s) => /^\((.+), (.+)\)$/.exec(s).slice(1).map(N), isPt = (x, y) => (o) => { const [a, b] = pt(o); return near(a, x) && near(b, y); };
const factor = { half: 2, third: 3, quarter: 4, fifth: 5 };
const mins = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
// Clock words to minutes, on a 12 hour clock.
const spoken = (s) => { let m; const H = (h) => (h % 12) * 60; if ((m = /^(\d+) o’clock$/.exec(s))) return H(+m[1]); if ((m = /^half past (\d+)$/.exec(s))) return H(+m[1]) + 30; if ((m = /^(quarter|\d+) past (\d+)$/.exec(s))) return H(+m[2]) + (m[1] === 'quarter' ? 15 : +m[1]); if ((m = /^(quarter|\d+) to (\d+)$/.exec(s))) return (H(+m[2]) - (m[1] === 'quarter' ? 15 : +m[1]) + 720) % 720; return NaN; };
const pence = (s) => (/p$/.test(s) ? +s.slice(0, -1) : Math.round(N(s) * 100));
const row = (v, name) => v.rows.find((x) => x.label === name).v;
const roman = (s) => { const w = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }; return [...s].reduce((t, c, i, a) => t + (w[a[i + 1]] > w[c] ? -w[c] : w[c]), 0); };
const SIDES = { circle: 0, triangle: 3, square: 4, rectangle: 4, pentagon: 5, hexagon: 6, heptagon: 7, octagon: 8, nonagon: 9, decagon: 10 };
const SOLID = { cube: { faces: 6, edges: 12, corners: 8 }, cuboid: { faces: 6, edges: 12, corners: 8 }, pyramid: { faces: 5, edges: 8, corners: 5 }, 'triangular prism': { faces: 5, edges: 9, corners: 6 } };
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const next = (list, x, d) => list[(list.indexOf(x) + d + list.length) % list.length];
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const UNIT = { mm: 0.1, cm: 1, m: 100, km: 100000, g: 1, kg: 1000, ml: 1, l: 1000, seconds: 1, second: 1, minutes: 60, minute: 60, hours: 3600, hour: 3600, days: 86400, day: 86400, weeks: 604800, week: 604800, months: 1, month: 1, years: 12, year: 12 };
const SHAPES = { 'have 3 sides': 'triangle', 'have 5 sides': 'pentagon', 'have 6 sides': 'hexagon', 'have 8 sides': 'octagon', 'have no corners. I roll any way': 'sphere', 'have 2 round faces and I can roll': 'cylinder', 'have 1 round face and a point': 'cone', 'have 1 square face and 4 triangle faces': 'pyramid', 'have 4 equal sides and 4 square corners': 'square' };
const BEST = { pencil: 'cm', shoe: 'cm', playground: 'm', tree: 'm', grape: 'g', letter: 'g', dog: 'kg', sofa: 'kg', spoon: 'ml', bath: 'l', bucket: 'l', outside: '°C' };
const round = (n, to) => Math.floor(n / to + 0.5 + 1e-9) * to;
// Solve "left = right" for one letter: these are all straight lines in that letter.
const solve = (text, x = 'x') => { const [l, r] = text.split(' = '), f = (v) => ev(l, { [x]: v }) - ev(r, { [x]: v }), a = f(0), b = f(1); return -a / (b - a); };
const sat = (text, v) => { const [, l, s, r] = /^(.+) ([<>≤≥]) (.+)$/.exec(text), [a, b] = [ev(l, { x: v }), ev(r, { x: v })]; return { '<': a < b - 1e-9, '>': a > b + 1e-9, '≤': a <= b + 1e-9, '≥': a >= b - 1e-9 }[s]; };
const sameRange = (a) => (b) => Array.from({ length: 401 }, (_, i) => -50 + i / 4).every((v) => sat(a, v) === sat(b, v)) && true;
const DIGIT = (n, d) => { const s = String(n), i = s.indexOf(String(d)); return d * 10 ** (s.length - 1 - i); };
const nth = (s) => (n) => ev(s, { n });
const pair = (list) => { const at = (e, x, y) => { const [l, r] = e.split(' = '); return ev(l, { x, y }) - ev(r, { x, y }); }, [[c1, a1, b1], [c2, a2, b2]] = list.map((e) => { const c = at(e, 0, 0); return [-c, at(e, 1, 0) - c, at(e, 0, 1) - c]; }), d = a1 * b2 - a2 * b1; return { x: (c1 * b2 - c2 * b1) / d, y: (a1 * c2 - a2 * c1) / d }; };
const roots = (l) => { const f = (x) => ev(l, { x }), c = f(0), a = (f(1) + f(-1)) / 2 - c, b = f(1) - a - c, d = Math.sqrt(b * b - 4 * a * c); return sorted([(-b - d) / (2 * a), (-b + d) / (2 * a)]); };
const twoRoots = ([a, b]) => (o) => { const m = /^x = (.+) or x = (.+)$/.exec(o); if (!m) return false; const [p, q] = sorted([N(m[1]), N(m[2])]); return near(p, a) && near(q, b); };
const turned = { 'reflected in the x-axis': (x, y) => [x, -y], 'reflected in the y-axis': (x, y) => [-x, y], 'rotated 180° about (0, 0)': (x, y) => [-x, -y], 'rotated 90° clockwise about (0, 0)': (x, y) => [y, -x], 'rotated 90° anticlockwise about (0, 0)': (x, y) => [-y, x], 'reflected in the line y = x': (x, y) => [y, x] };
const deg = Math.PI / 180;
// Freq tables: [value, how many]
const spread = (rows) => rows.flatMap(([x, f]) => Array(f).fill(x)), mid = (s) => { const v = sorted(s), n = v.length; return n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2; };
const probs = (v) => ({ a: v.a.map(N), b: v.b.map(N), c: (v.b2 || v.b).map(N) });
const right = (v) => { // the missing side or angle of a right-angled triangle
  const g = (k) => (typeof v[k] === 'number' ? v[k] : null), [a, b, c] = [g('a'), g('b'), g('c')], A = /°$/.test(v.ang || '') ? parseInt(v.ang, 10) * deg : null;
  if (A === null) return { a: a ?? Math.sqrt(c * c - b * b), b: b ?? Math.sqrt(c * c - a * a), c: c ?? Math.hypot(a, b) };
  const C = c ?? (a !== null ? a / Math.sin(A) : b / Math.cos(A)); return { a: C * Math.sin(A), b: C * Math.cos(A), c: C };
};
const asked = (v) => ['a', 'b', 'c'].find((k) => v[k] === 'x');

// The area of a shape on unit squares, counted square by square.
const squares = (v, part) => { let n = 0; for (let y = 0; y < v.h; y++) for (let x = 0; x < v.w; x++) { const inB = x >= v.w - (v.cw || 0); if (!(inB && y < (v.ch || 0)) && (!part || inB === (part === 'B'))) n++; } return n; };
const holds = (e) => { const [l, r] = e.split(' = '); return near(ev(l), ev(r)); };
// The four × and ÷ facts for three numbers, however they are ordered.
const familyOf = (trio) => { const [a, b, n] = sorted(nums(trio)); if (a * b !== n) throw new Error('not a family'); return [`${a} × ${b} = ${n}`, `${b} × ${a} = ${n}`, `${n} ÷ ${a} = ${b}`, `${n} ÷ ${b} = ${a}`]; };

module.exports = [
  ...require('./solve-more.js')({ N, sum, sorted, near, nums }),
  // ---- Year 4: three factors, dividing and split shapes ----
  [/^True or false\? (.+)$/, (m) => (holds(m[1]) ? 'true' : 'false')],
  [/^(\(.+|\d+ × \(.+) = (.*\?.*)$/, (m) => { if (m[2] === '?') return ev(m[1]); for (let n = 0; n < 100; n++) if (near(ev(m[1]), ev(m[2].replace('?', n)))) return n; }],
  [/needs (\d+) bags with (\d+) (\w+) in each\. \w+ already has (\d+) \3\. How many more|^(\d+) friends need (\d+) (\w+) each\. They already have (\d+) \7\. How many more/, (m) => (m[1] || m[5]) * (m[2] || m[6]) - (m[4] || m[8])],
  [/is filling (\d+) crates\. Each crate has (\d+) boxes, and each box needs (\d+) (\w+)\. \w+ already has (\d+) \4\. How many more/, (m) => m[1] * m[2] * m[3] - m[5]],
  [/^(\d+) counters are in (\d+) equal rows\. \1 ÷ \2 = \?/, (m, v) => { if (v.rows !== +m[2] || v.rows * v.cols !== +m[1]) throw new Error('picture does not match'); return v.cols; }, 'dots'],
  [/^Which division matches this picture/, (m, v) => (o) => { const [n, d, k] = nums(o); return n === v.rows * v.cols && holds(o) && (d === v.rows || d === v.cols); }, 'dots'],
  [/^Which 4 facts can you build with (.+)\?/, (m) => (o) => { const f = familyOf(m[1]), given = o.replace(/\u00a0/g, ' ').split(', '); return given.length === 4 && f.every((x) => given.includes(x)); }],
  [/^Which fact finishes the family for (.+)\?/, (m, v) => familyOf(m[1]).find((f) => !v.list.includes(f)), 'eqs'],
  [/^Finish the fact family for (.+)\./, (m, v) => { const f = familyOf(m[1]), gap = v.list.find((x) => x.includes('?')), whole = f.find((x) => !v.list.includes(x)); return whole.split(' ')[gap.split(' ').indexOf('?')]; }, 'eqs'],
  [/^What is the area of this rectangle\?/, (m, v, q) => { if (q.unit !== `sq ${v.unit}`) throw new Error('unit'); return squares(v); }, 'units'],
  [/^Which is the right area for this rectangle/, (m, v) => `${squares(v)} sq ${v.unit}`, 'units'],
  [/^(\w+) says the area is (\d+) (.+)\. What did \1 get wrong/, (m, v) => { const n = +m[2] === squares(v), u = m[3] === `sq ${v.unit}`; if (!n && !u) throw new Error('two mistakes'); return n && u ? 'nothing' : n ? 'the unit' : 'the number'; }, 'units'],
  [/^The area is (\d+) sq (\w+)\. How long is the missing side/, (m, v, q) => { if (v.area !== +m[1] || v.unit !== m[2] || q.unit !== m[2]) throw new Error('picture does not match'); return v.area / v.known; }, 'side'],
  [/has an area of (\d+) sq (\w+)\. It is (\d+) \2 (?:wide|long)\. What is its (?:width|length)/, (m, v, q) => { if (q.unit !== m[2]) throw new Error('unit'); return m[1] / m[3]; }],
  [/^What is the area of Rectangle ([AB])\?/, (m, v) => squares(v, m[1]), 'units'],
  [/^(?:Add Rectangles A and B|Split this shape into two)/, (m, v, q) => { if (q.unit !== `sq ${v.unit}`) throw new Error('unit'); return squares(v); }, 'units'],
  [/^Which sum gives the area of this shape/, (m, v) => (o) => near(ev(o), squares(v)), 'units'],
  // ---- Pictures of numbers, Years 1 and 2 ----
  [/^How many(\?| altogether\?)/, (m, v) => (v.t === 'plates' ? v.g * v.n : v.n), 'count blocks plates'],
  [/^How many groups\?/, (m, v) => v.g, 'plates'],
  [/^What number is this\?/, (m, v) => v.n, 'blocks'],
  [/^What is (\S+) (more|less) than (\S+)\?/, (m) => N(m[3]) + (m[2] === 'more' ? 1 : -1) * N(m[1])],
  [/^Which number is between (\d+) and (\d+)\?/, (m) => (o) => +o > +m[1] && +o < +m[2]],
  [/^Which number comes just (before|after) (\d+)\?/, (m) => +m[2] + (m[1] === 'after' ? 1 : -1)],
  [/^Which number is ([a-z]+)\?/, (m) => ({ prime: (o) => isPrime(+o), odd: (o) => o % 2 === 1, even: (o) => o % 2 === 0, square: (o) => Number.isInteger(Math.sqrt(o)) }[m[1]] || WORDS.indexOf(m[1]))],
  [/^Which is the (biggest|smallest)\?/, (m, v, q) => { const all = q.options.map(N); return m[1] === 'biggest' ? Math.max(...all) : Math.min(...all); }],
  [/^What is double (\d+)\?/, (m) => 2 * m[1]],
  [/^Double a number is (\d+)/, (m) => m[1] / 2],
  [/^(?:Half|A (half|third|quarter|fifth)) of a number is (\d+)/, (m) => (factor[m[1]] || 2) * m[2]],
  [/^There are (\d+) buns\. \w+ eats (half|a quarter|a third|(\d+)\/(\d+)) of them\. How many are left/, (m) => m[1] * (1 - (m[3] ? m[3] / m[4] : m[2] === 'half' ? 1 / 2 : m[2] === 'a quarter' ? 1 / 4 : 1 / 3))],
  [/^Tap the one that is (?:one|a) (half|quarter|third) blue/, (m) => (o) => { const p = o.split(':'); return p[0] === 'part' && near(N(p[1]), 1 / factor[m[1]]); }],
  [/^(Which shape|Tap the one that) is (\S+) blue/, (m) => (o) => near(N(o.split(':')[1]), N(m[2]))],
  [/^How much is blue\?/, (m, v) => v.n / v.d, 'fraction pies'],
  [/^Tap the shape with (\d+) (?:sides|corners)/, (m) => (o) => SIDES[o] === +m[1]],
  [/^Tap the (?!coin|one|shape)(\w[\w ]*)$/, (m) => m[1]],
  [/^How many (\w+?)s\?$/, (m, v) => v.items.filter((x) => x === m[1]).length, 'mix'],
  [/^How many (sides|corners)\?/, (m, v) => SIDES[v.name], 'shape'],
  [/^How many (?:sides|corners) does an? (\w+) have/, (m) => SIDES[m[1]]],
  [/^How many (faces|edges|corners) does this (.+) have/, (m) => SOLID[m[2]][m[1]]],
  [/^What is this shape\?/, (m, v) => v.name, 'shape'],
  [/^What comes next\?/, (m, v) => { const a = v.items; for (let p = 1; p < a.length; p++) if (a.every((x, i) => i < p || x === a[i - p])) return a[a.length - p]; }, 'pattern'],
  // ---- Measuring ----
  [/^Which jug has the (most|least) water/, (m, v) => 'ABC'[v.v.indexOf(m[1] === 'most' ? Math.max(...v.v) : Math.min(...v.v))]],
  [/^Which is (heavier|lighter)\?/, (m, v) => ((v.tilt > 0) === (m[1] === 'heavier') ? v.b : v.a), 'balance'],
  [/^How many cubes balance/, (m, v) => v.n],
  [/^Which is the (longest|shortest)\?/, (m, v) => { const l = v.list.map((x) => x.len); return v.list[l.indexOf(m[1] === 'longest' ? Math.max(...l) : Math.min(...l))].label; }],
  [/^How many cubes longer is (\w) than (\w)/, (m, v) => { const L = (k) => v.list.find((x) => x.label === k).len; return L(m[1]) - L(m[2]); }],
  [/^How long is the pencil/, (m, v) => v.len],
  [/^How (?:many|much).*(?:water|jug|weigh|heavy)|^What (?:is the temperature|does the scale|is the mass)/, (m, v) => v.v, 'jug dial thermo'],
  [/^A ribbon is (\d+) cm long\. (\d+) cm is cut off/, (m) => m[1] - m[2]],
  [/^A ribbon is (\d+) cm long\. Another is (\d+) cm longer/, (m) => +m[1] + +m[2]],
  // ---- Time ----
  [/^What time is it\?/, (m, v) => (o) => spoken(o) === (v.h % 12) * 60 + v.m, 'clock'],
  [/^What time (will it be in|was it) (\d+) (minute|hour)s?/, (m, v) => (o) => spoken(o) === ((v.h % 12) * 60 + v.m + (m[1] === 'was it' ? -1 : 1) * m[2] * (m[3] === 'hour' ? 60 : 1) + 720) % 720, 'clock'],
  [/^What day comes (before|after) (\w+)/, (m) => next(DAYS, m[2], m[1] === 'after' ? 1 : -1)],
  [/^What month comes (before|after) (\w+)/, (m) => next(MONTHS, m[2], m[1] === 'after' ? 1 : -1)],
  [/^How many (\w+) are in (\d+) (?!right|tens)(\w+)\?/, (m) => (m[2] * UNIT[m[3]]) / UNIT[m[1]]],
  [/^([\d.,]+) (\w+) = \? (\w+)$/, (m) => (N(m[1]) * UNIT[m[2]]) / UNIT[m[3]]],
  // ---- Money ----
  [/^How much is this (coin|note)/, (m, v) => (o) => pence(o) === v.v[0]],
  [/^Tap the coin that is worth more/, (m, v, q) => { const all = q.options.map((o) => +o.split(':')[1]); return (o) => +o.split(':')[1] === Math.max(...all); }],
  [/^How much money/, (m, v, q) => sum(v.v) / (q.pre ? 100 : 1), 'coins'],
  [/^How many pounds/, (m, v) => sum(v.v) / 100, 'coins'],
  [/^You have (\S+?)\. A \w+ costs (\S+)\. How much is left/, (m, v, q) => (pence(m[1]) - pence(m[2])) / (q.pre ? 100 : 1)],
  [/^You pay with (\S+) for a \w+ that costs (\S+)\. How much change/, (m, v, q) => (pence(m[1]) - pence(m[2])) / (q.pre ? 100 : 1)],
  [/^A \w+ costs (\S+) and a \w+ costs (\S+)\. How much altogether/, (m, v, q) => (pence(m[1]) + pence(m[2])) / (q.pre ? 100 : 1)],
  // ---- Position ----
  [/^What is (?:just )?to the (left|right) of the (\w+)/, (m, v) => v.items[v.items.indexOf(m[2]) + (m[1] === 'right' ? 1 : -1)], 'row nine'],
  [/^What is between the (\w+) and the (\w+)/, (m, v) => v.items[(v.items.indexOf(m[1]) + v.items.indexOf(m[2])) / 2], 'row'],
  [/^What is just (above|below) the (\w+)/, (m, v) => v.items[v.items.indexOf(m[2]) + (m[1] === 'below' ? 1 : -1) * (v.t === 'nine' ? 3 : 1)], 'stack nine'],
  [/^Counting from the (left|right), which is (\w+)/, (m, v) => { const i = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'].indexOf(m[2]); return m[1] === 'left' ? v.items[i] : v.items[v.items.length - 1 - i]; }],
  [/^Frog hops (\d+) (left|right) and (\d+) (up|down)/, (m, v) => v.items.find((i) => i.x === v.x + (m[2] === 'right' ? 1 : -1) * m[1] && i.y === v.y + (m[4] === 'up' ? 1 : -1) * m[3]).name, 'field'],
  [/^The arrow makes a (half|quarter|three-quarter|whole) turn( clockwise| anticlockwise)?/, (m, v) => { const d = ['up', 'right', 'down', 'left'], k = { quarter: 1, half: 2, 'three-quarter': 3, whole: 4 }[m[1]] * (m[2] === ' anticlockwise' ? -1 : 1); return 'arrow:' + d[(d.indexOf(v.dir) + k + 8) % 4]; }],
  // ---- Place value ----
  [/^How many (ones|tens|hundreds) are in ([\d,]+)/, (m) => Math.floor(N(m[2]) / { ones: 1, tens: 10, hundreds: 100 }[m[1]]) % 10],
  [/^Which sign goes in the gap\? (.+) \? (.+)$/, (m) => { const [a, b] = [m[1], m[2]].map((s) => { const [, n, u] = /^(.*?) ?(cm|mm|km|kg|ml|m|g|l)?$/.exec(s); return N(n) * (u ? UNIT[u] : 1); }); return near(a, b) ? '=' : a > b ? '>' : '<'; }],
  [/^Which number has (.+)\?/, (m) => sum(m[1].split(/, | and /).map((p) => { const [n, w] = p.split(' '); return n * { one: 1, ten: 10, hundred: 100, thousand: 1000 }[w.replace(/s$/, '')]; }))],
  [/^What is the (\d) worth in ([\d,.]+)\?/, (m) => { const n = m[2].replace(/,/g, ''), i = n.indexOf(m[1]), p = n.includes('.') ? n.indexOf('.') : n.length; return m[1] * 10 ** (i < p ? p - 1 - i : p - i); }],
  [/^What number is ([IVXLCDM]+)\?/, (m) => roman(m[1])],
  [/^Round (\S+) to (?:the nearest )?(whole number|tenth|hundredth|\d+ decimal places?|1 decimal place|[\d,]+)$/, (m) => round(N(m[1]), { 'whole number': 1, tenth: 0.1, hundredth: 0.01, '1 decimal place': 0.1, '2 decimal places': 0.01, '3 decimal places': 0.001 }[m[2]] || N(m[2]))],
  [/^What is the (biggest|smallest) whole number that rounds to ([\d,]+) \(nearest ([\d,]+)\)/, (m) => N(m[2]) + (m[1] === 'biggest' ? N(m[3]) / 2 - 1 : -N(m[3]) / 2)],
  [/^((?:−?[\d,.]+, ){4})\?$/, (m) => { const a = m[1].split(', ').slice(0, -1).map(N); if (!near(a[1] - a[0], a[3] - a[2])) throw new Error('uneven'); return a[3] + a[1] - a[0]; }],
  [/^((?:−?[\d./]+, ){3})\?$/, (m) => { const a = m[1].split(', ').slice(0, -1).map(N); return a[2] + a[2] - a[1]; }],
  [/^((?:−?[\d,.]+, ){4})\? Each number is multiplied/, (m) => { const a = m[1].split(', ').slice(0, -1).map(N); return (a[3] * a[3]) / a[2]; }],
  // ---- Stories ----
  [/has (\S+) (\w+)\. \w+ has (\S+) \2\. How many altogether|^There are (\S+) \w+ in a box\. \w+ puts in (\S+) more/, (m) => N(m[1] || m[4]) + N(m[3] || m[5])],
  [/has (\S+) \w+ and gives away (\S+)\. How many are left|has (\S+) \w+\. \w+ has (\S+) \w+\. How many more/, (m) => N(m[1] || m[3]) - N(m[2] || m[4])],
  [/^There are (\S+) bags with (\S+) \w+ in each\. How many altogether|fills (\S+) boxes with (\S+) \w+ in each\. How many altogether/, (m) => N(m[1] || m[3]) * N(m[2] || m[4])],
  [/^(\S+) \w+ are (?:shared equally between (\S+) friends|packed in bags of (\S+)\.)/, (m) => N(m[1]) / N(m[2] || m[3])],
  [/has (\S+) bags with (\S+) \w+ in each\. (\S+) \w+ get lost/, (m) => N(m[1]) * N(m[2]) - N(m[3])],
  [/has (\S+) \w+ and finds (\S+) more\. Then \w+ gives away (\S+)\./, (m) => N(m[1]) + N(m[2]) - N(m[3])],
  [/puts (\S+) red \w+ and (\S+) blue \w+ together\. They are shared equally between (\S+) friends/, (m) => (N(m[1]) + N(m[2])) / N(m[3])],
  [/^What is the remainder when (\S+) is divided by (\d+)/, (m) => N(m[1]) % m[2]],
  [/^(\S+) eggs go in boxes of (\d+)\. How many full/, (m) => Math.floor(N(m[1]) / m[2])],
  [/^(\S+) children go by \w+\. Each \w+ holds (\d+)/, (m) => Math.ceil(N(m[1]) / m[2])],
  // ---- Fractions, factors, percentages ----
  [/^What is (\d+)\/(\d+) of (\S+?)\?/, (m) => (m[1] * N(m[3])) / m[2]],
  [/^What is ([\d.]+)% of (\S+?)\?/, (m) => (m[1] * N(m[2])) / 100],
  [/^Write (\S+(?: \d+\/\d+)?) as a mixed number/, (m) => N(m[1])],
  [/^Write (.+?) as (?:a decimal|a percentage|an improper fraction|a fraction)/, (m, v, q) => (o) => near(N(o), N(m[1]) * (/percentage/.test(q.prompt) && !/%/.test(o) ? 100 : 1)) && (!/simplest/.test(q.prompt) || gcd(...o.split('/').map(Number)) === 1)],
  [/^(\d+) and what other number make a factor pair of (\d+)/, (m) => m[2] / m[1]],
  [/^Which number is a factor of (\d+)/, (m) => (o) => m[1] % o === 0],
  [/^Which number is a multiple of (\d+)/, (m) => (o) => o % m[1] === 0],
  [/^What is the highest common factor of (\d+) and (\d+)/, (m) => gcd(+m[1], +m[2])],
  [/^What is the lowest common multiple of (\d+) and (\d+)/, (m) => lcm(+m[1], +m[2])],
  [/costs £(\S+)\. It has (\d+)% off/, (m) => N(m[1]) * (1 - m[2] / 100)],
  // ---- Shapes and space ----
  [/^What is the area\?/, (m, v) => ({ grid: () => v.w * v.h - v.cw * v.ch, rect: () => v.w * v.h, ell: () => v.W * v.H - v.cw * v.ch, slant: () => v.b * v.h * (v.kind === 'triangle' ? 0.5 : 1), trap: () => ((v.a + v.b) * v.h) / 2 }[v.t]())],
  [/^What is the perimeter\?/, (m, v) => ({ grid: () => 2 * (v.w + v.h), rect: () => 2 * (v.w + v.h), ell: () => 2 * (v.W + v.H), triangle: () => v.a + v.b + v.c }[v.t]())],
  [/^A rectangle has a perimeter of (\d+) cm\. One side is (\d+) cm/, (m) => m[1] / 2 - m[2]],
  [/^A square has a perimeter of (\d+)/, (m) => m[1] / 4],
  [/^A square has an area of (\d+) cm²\. What is its perimeter/, (m) => 4 * Math.sqrt(m[1])],
  [/^A rectangle has an area of (\d+) cm²\. One side is (\d+) cm\. (How long|What is its perimeter)/, (m) => (m[3] === 'How long' ? m[1] / m[2] : 2 * (m[1] / m[2] + +m[2]))],
  [/^What kind of angle is this/, (m, v) => (v.deg < 90 ? 'acute' : v.deg === 90 ? 'right angle' : v.deg < 180 ? 'obtuse' : 'reflex')],
  [/^Which angle is (acute|obtuse|reflex)/, (m) => (o) => { const d = parseInt(o, 10); return { acute: d < 90, obtuse: d > 90 && d < 180, reflex: d > 180 }[m[1]]; }],
  [/^(Is the dashed line a line of symmetry|Do both sides of the dashed line match)/, (m, v) => ((v.line === 'v' ? ['equilateral', 'isosceles', 'square', 'rectangle', 'rhombus', 'trapezium', 'kite', 'heart', 'pentagon', 'hexagon', 'circle'] : v.line === 'h' ? ['square', 'rectangle', 'rhombus', 'hexagon', 'circle', 'arrowhead'] : ['square', 'circle']).includes(v.name) ? 'yes' : 'no'), 'poly'],
  [/^How many lines of symmetry/, (m, v) => ({ equilateral: 3, isosceles: 1, scalene: 0, 'right-angled': 0, square: 4, rectangle: 2, rhombus: 2, parallelogram: 0, trapezium: 1, kite: 1, heart: 1, arrowhead: 1, pentagon: 5, hexagon: 6, octagon: 8 }[v.name])],
  [/^What kind of (shape|triangle) is this/, (m, v) => v.name],
  [/^I (have|am) (.+)\. What am I\?/, (m) => ({ 'have 4 equal sides but no right angles': 'rhombus', 'have 2 pairs of parallel sides, no right angles and 2 different side lengths': 'parallelogram', 'have 4 right angles and 4 equal sides': 'square', 'have 2 pairs of equal sides, next to each other, and no parallel sides': 'kite', 'am a triangle with 3 different sides and no right angle': 'scalene', 'am a triangle with 3 equal sides': 'equilateral', 'am a triangle with just 2 equal sides': 'isosceles', 'have just 1 pair of parallel sides': 'trapezium', 'have 6 square faces': 'cube', ...SHAPES }[`${m[1]} ${m[2]}`])],
  [/^What is the missing angle\?/, (m, v) => ({ angles: () => (v.parts.length === 2 || sum(v.parts) === 180 ? 180 : 360) - sum(v.parts.slice(0, -1)), tangles: () => 180 - v.a - v.b, qangles: () => 360 - v.a - v.b - v.c }[v.t]())],
  [/^How many degrees is this angle/, (m, v) => v.deg, 'protractor angle'],
  [/^How many degrees are in (\d+) right angle/, (m) => 90 * m[1]],
  [/^This is a regular polygon\. What is its perimeter/, (m, v) => SIDES[v.name] * parseInt(v.side, 10)],
  [/^Which solid does this net/, (m, v) => v.name, 'net'],
  [/^How many cubes make this block|^What is the volume\?/, (m, v) => ({ cuboid: () => v.w * v.h * v.d, prism: () => (v.b * v.h * v.l) / 2 }[v.t]()), 'cuboid prism'],
  // ---- Coordinates ----
  [/^Where is point A\?/, (m, v) => isPt(...v.pts[0]), 'coords'],
  [/^Which point is at (\(.+\))/, (m, v) => { const [x, y] = pt(m[1]); return v.pts.find((p) => p[0] === x && p[1] === y)[2]; }, 'coords'],
  [/^Point A moves (\d+) (left|right) and (\d+) (up|down)/, (m, v) => isPt(v.pts[0][0] + (m[2] === 'right' ? 1 : -1) * m[1], v.pts[0][1] + (m[4] === 'up' ? 1 : -1) * m[3])],
  [/corners of a rectangle\. Where is the last/, (m, v) => { const [a, b, c] = v.pts; return isPt(a[0] + c[0] - b[0], a[1] + c[1] - b[1]); }],
  [/^Point A is reflected in the (dashed line|x-axis|y-axis)/, (m, v) => { const [x, y] = v.pts[0]; return m[1] === 'x-axis' ? isPt(x, -y) : isPt(m[1] === 'y-axis' ? -x : 2 * v.mirror - x, y); }],
  // ---- Charts ----
  [/^How many for (\w+)\?/, (m, v) => row(v, m[1])],
  [/^How many more for (\w+) than (\w+)/, (m, v) => row(v, m[1]) - row(v, m[2])],
  [/^How many for (\w+) and (\w+) altogether/, (m, v) => row(v, m[1]) + row(v, m[2])],
  [/^How many altogether\?/, (m, v) => sum(v.rows.map((x) => x.v)), 'tally picto bars table'],
  [/^Which has the (most|fewest)/, (m, v) => { const a = v.rows.map((x) => x.v); return v.rows[a.indexOf(m[1] === 'most' ? Math.max(...a) : Math.min(...a))].label; }],
  [/^What was the temperature at (.+)\?/, (m, v) => v.vals[v.labels.indexOf(m[1])]],
  [/^When was it hottest/, (m, v) => v.labels[v.vals.indexOf(Math.max(...v.vals))]],
  [/^How much did the temperature (rise|fall) from (.+) to (.+)\?/, (m, v) => (v.vals[v.labels.indexOf(m[3])] - v.vals[v.labels.indexOf(m[2])]) * (m[1] === 'rise' ? 1 : -1)],
  [/^When does Bus (\d) get to (.+)\?/, (m, v) => v.rows.find((x) => x[0] === m[2])[m[1]]],
  [/^How many minutes does Bus (\d) take from (.+) to (.+)\?/, (m, v) => { const T = (s) => mins(v.rows.find((x) => x[0] === s)[m[1]]); return T(m[3]) - T(m[2]); }],
  [/^You must be at (.+) by (\S+)\. What is the latest you can leave (.+)\?/, (m, v) => { const at = v.rows.find((x) => x[0] === m[1]), go = v.rows.find((x) => x[0] === m[3]); return go[[3, 2, 1].find((i) => mins(at[i]) <= mins(m[2]))]; }],
  [/^It is (\S+)°C\. The temperature (rises|falls) by (\d+)/, (m) => N(m[1]) + (m[2] === 'rises' ? 1 : -1) * m[3]],
  [/^You pay with £(\d+) for something that costs £(\d+)\. How many pence/, (m) => (m[1] - m[2]) * 100],
  [/^What is (\d+:\d+) (am|pm) on a 24-hour clock/, (m) => { const t = (mins(m[1]) % 720) + (m[2] === 'pm' ? 720 : 0); return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; }],
  [/starts at (\S+) and ends at (\S+)\. How many minutes/, (m) => mins(m[2]) - mins(m[1])],
  [/^How many right angles are in a (three-quarter|quarter|half|whole) turn/, (m) => ({ quarter: 1, half: 2, 'three-quarter': 3, whole: 4 }[m[1]])],
  [/^A long rope is (\d+) m\. It is (\d+) times as long/, (m) => m[1] / m[2]],
  [/^8 km is about 5 miles\. About how many (km|miles) (?:is|are) (\d+)/, (m) => (m[1] === 'km' ? m[2] * 1.6 : m[2] / 1.6)],
  [/^A triangle has an area of (\d+) cm²\. Its base is (\d+)/, (m) => (2 * m[1]) / m[2]],
  [/^Which unit is best for (.+)\?/, (m) => BEST[Object.keys(BEST).find((k) => m[1].includes(k))]],
  [/^How heavy is it/, (m, v) => v.v, 'dial'],
  [/^A blue (\w+) is (\d+) \w+\. A red \1 is (\d+) \w+ (more|less)/, (m) => +m[2] + (m[4] === 'more' ? 1 : -1) * m[3]],
  [/^(?:About w|W)hat number is the arrow pointing to/, (m, v) => v.low + ((v.high - v.low) * v.at) / v.parts, 'nline'],
  [/^A bush is (\d+) cm tall\. A tree is (\d+) times/, (m) => m[1] * m[2]],
  [/^All the sides are the same\. What is the perimeter/, (m, v) => SIDES[v.name] * parseInt(v.side, 10)],
  [/^A rectangle has a perimeter of (\d+) cm\. Its long side is (\d+)/, (m) => m[1] / 2 - m[2]],
  [/^How many days are in (\w+)\?/, (m) => new Date(2025, MONTHS.indexOf(m[1]) + 1, 0).getDate()],
  [/^What is (\d+:\d+) on a 12-hour clock/, (m) => { const t = mins(m[1]), h = Math.floor(t / 60); return `${h % 12 || 12}:${m[1].slice(-2)} ${h < 12 ? 'am' : 'pm'}`; }],
  [/^A \w+ starts at (\S+) and lasts (\d+) minutes\. When does it end/, (m) => (o) => mins(o) === mins(m[1]) + +m[2]],
  [/^How many pence is £(\d+) and (\d+)p/, (m) => m[1] * 100 + +m[2]],
  [/^A \w+ costs (\d+)p and a \w+ costs (\d+)p\. How many pence/, (m) => +m[1] + +m[2]],
  [/^You pay with £(\d+) for something that costs (?:£(\d+) and )?(\d+)p\. How many pence/, (m) => m[1] * 100 - (m[2] || 0) * 100 - m[3]],
  [/^£(\d+) and (\d+)p \+ £(\d+) and (\d+)p = \?/, (m) => (o) => { const [, a, b] = /^£(\d+)(?: and (\d+)p)?$/.exec(o); return a * 100 + +(b || 0) === (+m[1] + +m[3]) * 100 + +m[2] + +m[4]; }],
  [/^Stamps cost (\d+)p each\. You buy (\d+) and pay with £(\d+)/, (m) => m[3] * 100 - m[1] * m[2]],
  [/^Is this angle smaller than, bigger/, (m, v) => (v.deg < 90 ? 'smaller' : v.deg > 90 ? 'bigger' : 'the same')],
  [/^The arrow turns (\d) right angles? (clockwise|anticlockwise)/, (m, v) => { const d = ['up', 'right', 'down', 'left']; return 'arrow:' + d[(d.indexOf(v.dir) + (m[2] === 'clockwise' ? +m[1] : 8 - m[1])) % 4]; }],
  [/^What are these lines/, (m, v) => v.kind],
  [/^How many right angles are in (\d+) (three-quarter|quarter|half|whole) turns?/, (m) => m[1] * { quarter: 1, half: 2, 'three-quarter': 3, whole: 4 }[m[2]]],
  [/^The minute hand moves from (\d+) to (\d+)/, (m) => ((+m[2] - m[1] + 12) % 12 || 12) / 3],
  [/^What is the difference between (\S+) and (\S+)\?/, (m) => Math.abs(N(m[1]) - N(m[2]))],
  [/^(\S+) people go by coach\. Each coach holds (\d+)/, (m) => Math.ceil(N(m[1]) / m[2])],
  [/^Write (\d+) ÷ (\d+) as a mixed/, (m) => m[1] / m[2]],
  [/^Write (\d+\/\d+) in its simplest form/, (m) => (o) => near(N(o), N(m[1])) && gcd(...o.split('/').map(Number)) === 1],
  [/costs £(\d+)\. The price goes (up|down) by (\d+)%/, (m) => m[1] * (1 + (m[2] === 'up' ? 1 : -1) * m[3] / 100)],
  [/^What percentage of (\d+) is (\d+)/, (m) => (m[2] / m[1]) * 100],
  [/^(.+ = [^=]+)\. What is n\?/, (m) => solve(m[1], 'n')],
  [/^If n = (\d+), what is (.+)\?/, (m) => ev(m[2], { n: +m[1] })],
  [/^Which means “(.+)”/, (m) => { const s = m[1], k = nums(s); const a = /^(\d+) times n, then (\d+) (more|less)$/.exec(s); if (a) return (o) => same(o, `${a[1]}n ${a[3] === 'more' ? '+' : '−'} ${a[2]}`); throw new Error(s + k); }],
  [/^The rule is (.+), so it goes .+ What is number (\d+)/, (m) => ev(m[1], { n: +m[2] })],
  [/^x \+ y = (\d+) and x − y = (\d+)\. What is ([xy])/, (m) => (+m[1] + (m[3] === 'x' ? 1 : -1) * m[2]) / 2],
  [/^On a map, 1 cm stands for (\d+) km\. .+ are (\d+) (cm|km) apart/, (m) => (m[3] === 'cm' ? m[1] * m[2] : m[2] / m[1])],
  [/^For every (\d+) (\w+) beads? there are (\d+) (\w+) beads?\. There are (\d+) (\w+) beads?/, (m) => (m[6] === m[2] ? (m[5] / m[1]) * m[3] : (m[5] / m[3]) * m[1])],
  [/^A recipe for (\d+) people uses (\d+) g of flour\. How much flour for (\d+)/, (m) => (m[2] / m[1]) * m[3]],
  [/^A photo is (\d+) cm by (\d+) cm\. .+ side is now (\d+) cm/, (m) => (m[2] * m[3]) / m[1]],
  [/^5 miles is about 8 km\. About how many (km|miles) is (\d+)/, (m) => (m[1] === 'km' ? m[2] * 1.6 : m[2] / 1.6)],
  [/^Share (\d+) \w+ in the ratio (\d+) : (\d+)\. How many are in the (smaller|bigger|larger) share/, (m) => ((m[4] === 'smaller' ? Math.min(m[2], m[3]) : Math.max(m[2], m[3])) * m[1]) / (+m[2] + +m[3])],
  [/^A box holds (\d+) cm³\. It is (\d+) cm long and (\d+) cm wide/, (m) => m[1] / m[2] / m[3]],
  [/^What is the (radius|diameter) of this circle/, (m, v) => (v.give === m[1] ? v.n : m[1] === 'radius' ? v.n / 2 : 2 * v.n)],
  [/^What do we call the (.+)\?/, (m) => (/across|through/.test(m[1]) ? 'diameter' : /around|round/.test(m[1]) ? 'circumference' : /middle of a circle to its edge/.test(m[1]) ? 'radius' : '')],
  [/^How many degrees is each angle in a regular (\w+)/, (m) => ((SIDES[m[1]] - 2) * 180) / SIDES[m[1]]],
  [/^What is the circumference\? Use 3\.14/, (m, v) => 3.14 * v.n * (v.give === 'radius' ? 2 : 1)],
  [/^(\d+) children chose a favourite pet\. How many chose (\w+)/, (m, v) => { const x = v.rows.find((q) => q.label.toLowerCase() === m[2]); return (m[1] * x.n) / x.d; }, 'piechart'],
  [/^1 (\w+) is about ([\d.]+) (\w+)\. About how many (\w+) are ([\d.]+) /, (m) => (m[4] === m[3] ? m[2] * m[5] : m[5] / m[2])],
  ...require('./solve-later.js')({ ev, N, sum, sorted, same, near, gcd, lcm, isPrime, nums, pt, isPt, solve, sat, sameRange, nth, pair, roots, twoRoots, turned, spread, mid, probs, right, asked, deg }),
  // ---- Any written sum with one gap ----
  [/^([^=]*\?[^=]*) = ([^=?]+)$|^([^=?]+) = ([^=]*\?[^=]*)$/, (m) => { const [l, r] = m[1] ? [m[1], m[2]] : [m[3], m[4]]; return (o) => { const put = (s) => ev(s.replace('?', /^[\d,.]+$/.test(o) ? o : `(${o})`)); return near(put(l), put(r)); }; }],
];
