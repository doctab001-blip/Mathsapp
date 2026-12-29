// Rules for the kinds of question added to complete England's curriculum. See solve.js.
module.exports = ({ N, sum, sorted, near, nums }) => {
  const to = (n, p) => Math.floor(n / p + 0.5 + 1e-9) * p;
  const figures = (n, k) => { const p = 10 ** (Math.floor(Math.log10(n) + 1e-12) + 1 - k); return to(n, p); };
  const doIt = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => a / b };
  // How many mm² or mm³ are in each unit.
  const SIZE = { 'mm²': 1, 'cm²': 100, 'm²': 1e6, 'km²': 1e12, 'mm³': 1, 'cm³': 1e3, 'm³': 1e9, litres: 1e6, ml: 1e3 };
  const LONG = { mm: 1, cm: 10, m: 1000, km: 1e6, g: 1, kg: 1000, ml: 1, litres: 1000, l: 1000, seconds: 1, minutes: 60, hours: 3600, days: 86400, weeks: 604800, months: 1, years: 12 };
  // Sides, right angles, lines of symmetry and diagonals, each on its own. par: pairs of parallel sides. eq: pairs of equal sides.
  const QUAD = { square: { par: 2, eq: 2, all: 1, right: 4, lines: 4, dEqual: 1, dCross: 1 }, rectangle: { par: 2, eq: 2, all: 0, right: 4, lines: 2, dEqual: 1, dCross: 0 }, rhombus: { par: 2, eq: 2, all: 1, right: 0, lines: 2, dEqual: 0, dCross: 1 }, parallelogram: { par: 2, eq: 2, all: 0, right: 0, lines: 0, dEqual: 0, dCross: 0 }, kite: { par: 0, eq: 2, all: 0, right: 0, lines: 1, dEqual: 0, dCross: 1 }, trapezium: { par: 1, eq: 0, all: 0, right: 0, lines: 0, dEqual: 0, dCross: 0 } };
  const HAS = { 'exactly 1 pair of parallel sides': (s) => s.par === 1, '2 pairs of equal sides but no parallel sides': (s) => s.eq === 2 && !s.par, '4 equal sides but no right angles': (s) => s.all && !s.right, 'equal diagonals that cross at right angles': (s) => s.dEqual && s.dCross, 'equal diagonals that do not cross at right angles': (s) => s.dEqual && !s.dCross, 'no lines of symmetry but 2 pairs of parallel sides': (s) => !s.lines && s.par === 2, 'exactly 1 line of symmetry': (s) => s.lines === 1 };
  const LIKE = { 'square numbers': (v) => v.every((x) => Number.isInteger(Math.sqrt(x))), 'cube numbers': (v) => v.every((x) => near(Math.cbrt(x) % 1, 0) || near(Math.cbrt(x) % 1, 1)), 'triangular numbers': (v) => v.every((x, i) => i < 2 || x - 2 * v[i - 1] + v[i - 2] === 1) && Number.isInteger(Math.sqrt(8 * v[0] + 1)), 'powers of 2': (v) => v.every((x, i) => Number.isInteger(Math.log2(x)) && (!i || x === 2 * v[i - 1])), 'Fibonacci numbers': (v) => v.every((x, i) => i < 2 || x === v[i - 1] + v[i - 2]) };
  const ENDS = { triangular: 3, pentagonal: 5, hexagonal: 6, octagonal: 8 };
  return [
    [/^Which list goes from (smallest to biggest|biggest to smallest)\?/, (m) => (o) => { const v = o.split(', ').map(N), s = sorted(v); return v.length > 2 && String(m[1][0] === 's' ? s : s.reverse()) === String(v); }],
    [/^Which coins make the same amount\?/, (m, v) => (o) => sum(nums(o)) === sum(v.v), 'coins'],
    [/^(\d+) (\w+) (\d+) (\w+) = \? \4$/, (m) => (m[1] * LONG[m[2]]) / LONG[m[4]] + +m[3]],
    [/^([\d.,]+) (\w+) = \? (\w+)$/, (m) => (N(m[1]) * LONG[m[2]]) / LONG[m[3]]],
    [/^([\d.,]+) ([mck]*m[²³]|litres|ml) = \? ([mck]*m[²³]|litres|ml)$/, (m) => (N(m[1]) * SIZE[m[2]]) / SIZE[m[3]]],
    [/^A jug holds (\d+) ml of water\. \w+ pours out (\d+) ml/, (m) => m[1] - m[2]],
    [/^A bag of rice weighs (\d+) g\. A bag of beans weighs (\d+) g/, (m) => +m[1] + +m[2]],
    [/^A rope is (\d+) m long\. \w+ cuts off (\d+) cm/, (m) => m[1] * 100 - m[2]],
    [/^Which word describes this line\?/, (m, v) => ({ 0: 'horizontal', 90: 'vertical' }[v.tilt % 180] || 'neither'), 'lines'],
    [/^Which word describes (.+)\?/, (m) => (/table|shelf|water|floor/.test(m[1]) ? 'horizontal' : /pole|side of a door|string|post/.test(m[1]) ? 'vertical' : '')],
    [/^Estimate (\S+) ([+−×÷]) (\S+)\. Round each number to the nearest ([\d,]+)\./, (m) => doIt[m[2]](to(N(m[1]), N(m[4])), to(N(m[3]), N(m[4])))],
    [/^Estimate (\S+) ([+−×÷]) (\S+)\. Round each number to 1 significant figure\./, (m) => doIt[m[2]](figures(N(m[1]), 1), figures(N(m[3]), 1))],
    [/^Round (\S+) to (\d) significant figures?$/, (m) => figures(N(m[1]), +m[2])],
    [/^(\S+) children go by minibus\. Each minibus holds (\d+)/, (m) => Math.ceil(N(m[1]) / m[2])],
    [/^What kind of numbers are (.+)\?/, (m) => { const v = m[1].split(', ').map(Number), fits = Object.keys(LIKE).filter((k) => LIKE[k](v)); if (fits.length !== 1) throw new Error(`fits ${fits}`); return fits[0]; }],
    [/^These are (\w+(?: \w+)*)\. What comes next\? (.+), \?$/, (m) => { const v = m[2].split(', ').map(Number); if (!LIKE[m[1]](v)) throw new Error('not ' + m[1]); for (let x = v[3] + 1; x < 2000; x++) if (LIKE[m[1]]([...v, x])) return x; }],
    [/^A map has a scale of 1 : (\S+)\. Two places are (\d+) cm apart/, (m) => (N(m[1]) * m[2]) / 100 / 1000],
    [/^On a plan, 1 cm stands for (\d+) m\. A wall is (?:(\S+) cm long on the plan|really (\S+) m long)/, (m) => (m[2] ? m[1] * m[2] : m[3] / m[1])],
    [/^What do these compass marks make\?/, (m, v) => ({ bisector: 'perpendicular bisector', angle: 'angle bisector', drop: 'perpendicular from a point', triangle: 'equilateral triangle' }[v.kind]), 'compass'],
    [/^Which quadrilateral has (.+)\?/, (m) => (o) => !!HAS[m[1]](QUAD[o])],
    [/^Which triangle has (.+)\?/, (m) => ({ 'exactly 2 equal angles': 'isosceles', '3 angles of 60°': 'equilateral', 'no equal sides': 'scalene' }[m[1]])],
    [/^.+ (\d+) times\. .+ (\d+) times\. Estimate the probability/, (m) => m[2] / m[1]],
    [/^(\d+) people chose a sport\. (\d+) chose/, (m) => (360 * m[2]) / m[1]],
    [/^Which number in (.+) is an outlier\?/, (m) => { const v = m[1].split(', ').map(Number), far = (x) => Math.min(...v.filter((y) => y !== x).map((y) => Math.abs(x - y))), out = v.filter((x) => far(x) > 10); if (out.length !== 1) throw new Error(`${out.length} outliers`); return out[0]; }],
    [/^What is the (area|circumference) of this circle, in terms of π/, (m, v) => { const r = v.give === 'radius' ? v.n : v.n / 2; return m[1] === 'area' ? r * r : 2 * r; }, 'circle'],
    [/^How many (faces|edges|vertices) does an? (\w+) (prism|pyramid) have/, (m) => { const n = ENDS[m[2]], [V, F] = m[3] === 'prism' ? [2 * n, n + 2] : [n + 1, n + 1]; return { faces: F, vertices: V, edges: V + F - 2 }[m[1]]; }],
    [/^Triangle A has sides of (.+)\. Triangle B has sides of (.+)\. What are they/, (m) => { const [a, b] = [m[1], m[2]].map((s) => sorted(nums(s))), k = b.map((x, i) => x / a[i]); return k.every((x) => x === 1) ? 'congruent' : k.every((x) => near(x, k[0])) ? 'similar but not congruent' : 'neither'; }],
    [/^Two rectangles are similar\. One is (\d+) cm by (\d+) cm\. The (short|long) side of the other is (\d+) cm/, (m) => (m[3] === 'short' ? (m[4] * m[2]) / m[1] : (m[4] * m[1]) / m[2])],
    // The two ends must round to the number, with the bottom one counted and the top one not.
    [/^A \w+ is (\S+) \w+, rounded to (.+)\. What is the error interval/, (m) => (o) => { const e = /^(\S+) ≤ x < (\S+)$/.exec(o), u = { '1 decimal place': 0.1, '2 decimal places': 0.01, 'the nearest whole number': 1, 'the nearest 10': 10 }[m[2]]; return !!e && near(N(e[1]), N(m[1]) - u / 2) && near(N(e[2]), N(m[1]) + u / 2); }],
    [/^£(\S+) earns (\d+)% simple interest a year\. How much interest is there after (\d+)/, (m) => (N(m[1]) * m[2] * m[3]) / 100],
    [/^A block has a mass of (\S+) g and a volume of (\d+) cm³/, (m) => m[1] / m[2]],
    [/^A block has a density of (\S+) g\/cm³ and a volume of (\d+) cm³/, (m) => m[1] * m[2]],
    [/^A block has a mass of (\S+) g and a density of (\S+) g\/cm³/, (m) => m[1] / m[2]],
    // Take the points two at a time: how many pairs go up, and how many go down?
    [/^What does this scatter graph show\?/, (m, v) => { let up = 0, all = 0; v.pts.forEach(([a, b], i) => v.pts.slice(i + 1).forEach(([c, d]) => { all++; up += Math.sign((c - a) * (d - b)); })); return up / all > 0.5 ? 'positive correlation' : up / all < -0.5 ? 'negative correlation' : 'no correlation'; }, 'scatter'],
    [/^Use the line of best fit\. What is the value on the y-axis when x is (\d+)/, (m, v) => v.line[0] * m[1] + v.line[1], 'scatter'],
  ];
};
