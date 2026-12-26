// Independent check: re-solves each question from what the CHILD sees (prompt text and picture), never from the maker.
const { YEARS, makeRound, isRight } = require('../questions.js');
let s = 7; const rand = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
const F = (x) => { const m = /^(\d+)\/(\d+)$/.exec(x); return m ? m[1] / m[2] : Number(x); };
const calc = (t) => { t = t.replace(/,/g, '').replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/').replace(/(\d+)²/g, '($1**2)').replace(/(\d+)³/g, '($1**3)').replace(/(\d+\/\d+)(?=\s|$)/g, '($1)'); if (!/^[\d\s.+*/()-]+$/.test(t)) throw Error('cannot read ' + t); return eval(t); };
const divs = (n) => { let c = 0; for (let i = 1; i <= n; i++) if (n % i === 0) c++; return c; };
const pol = { circle:'circle', triangle:'triangle' };
function solve(q) {
  const p = q.prompt, v = q.visual; let m;
  if (p === 'How many?') return v.n;
  if (m = /^Tap the (\w+)$/.exec(p)) return m[1];
  if (p === 'What time is it?') { const w = q.answer; let h, mi, k; const W = { quarter: 15, half: 30 };
    if (k = /^(\d+) o/.exec(w)) [h, mi] = [+k[1], 0]; else { k = /^(\w+) (past|to) (\d+)$/.exec(w); mi = W[k[1]] || +k[1]; h = +k[3]; if (k[2] === 'to') { mi = 60 - mi; h = h === 1 ? 12 : h - 1; } }
    return h === v.h && mi === v.m ? w : 'BAD'; }
  if (p === 'How much is blue?') return v.n / v.d;
  if (p === 'What is the perimeter?') return v.t === 'rect' ? v.w + v.h + v.w + v.h : (v.a + v.b > v.c && v.a + v.c > v.b && v.b + v.c > v.a) ? v.a + v.b + v.c : NaN;
  if (p === 'What is the area?') { let c = 0; for (let y = 0; y < v.h; y++) for (let x = 0; x < v.w; x++) if (!(x >= v.w - v.cw && y < v.ch)) c++; return c; }
  if (p === 'What is the missing angle?') { const k = v.parts.slice(0, -1).reduce((a, b) => a + b); return (v.parts.length === 2 ? 180 : 360) - k; }
  if (p === 'Which is bigger?') return Math.max(...q.options.map(Number));
  if (p === 'Which number is prime?') { const a = q.options.filter((o) => divs(+o) === 2); return a.length === 1 ? +a[0] : NaN; }
  if (m = /^Which number is a factor of (\d+)/.exec(p)) { const a = q.options.filter((o) => m[1] % o === 0); return a.length === 1 ? +a[0] : NaN; }
  if (m = /^Round ([\d,]+) to the nearest ([\d,]+)$/.exec(p)) { const [n, t] = [m[1], m[2]].map((x) => +x.replace(/,/g, '')); return Math.round(n / t) * t; }
  if (m = /^Write (\S+) as a decimal/.exec(p)) return m[1].endsWith('%') ? parseInt(m[1]) / 100 : F(m[1]);
  if (m = /^Write (\S+) as a percentage/.exec(p)) return F(m[1]) * 100;
  if (m = /^What is (\S+) of (\d+)\?$/.exec(p)) return (m[1].endsWith('%') ? parseInt(m[1]) / 100 : F(m[1])) * m[2];
  if (m = /^(\d+) \+ \? = (\d+)$/.exec(p)) return m[2] - m[1];
  if (m = /^(.+), \? What comes next/.exec(p)) { const a = m[1].split(', ').map(Number); if (a[1]-a[0] !== a[3]-a[2]) return NaN; return 2 * a[3] - a[2]; }
  if (m = /^If n = (\d+), what is (\d+)n \+ (\d+)\?/.exec(p)) return m[1] * m[2] + +m[3];
  if (m = /^(\d+)n (.) (\d+) = (\d+)\. What is n/.exec(p)) { for (let n = 0; n < 500; n++) if (m[1] * n + (m[2] === '+' ? 1 : -1) * m[3] === +m[4]) return n; }
  if (m = /^For every (\d+) red beads? there are (\d+) blue beads\. There are (\d+)/.exec(p)) return m[2] * m[3] / m[1];
  if (m = /^A recipe for (\d+) people uses (\d+) g of flour\. How much flour for (\d+)/.exec(p)) return m[2] / m[1] * m[3];
  if (m = /^Share (\d+) stickers in the ratio (\d+) : (\d+)/.exec(p)) return m[1] * Math.max(m[2], m[3]) / (+m[2] + +m[3]);
  if (m = /^(.+) = \?$/.exec(p)) return calc(m[1]);
  throw Error('no solver for: ' + p);
}
let n = 0, bad = 0, eqs = 0; const fail = (t, q, why) => { if (bad++ < 25) console.log('FAIL', t.id, why, JSON.stringify(q)); };
for (const y of YEARS) for (const t of y.topics) for (let k = 0; k < 1000; k++) {
  const qs = makeRound(t, rand), keys = new Set(qs.map((q) => q.key || q.prompt + JSON.stringify(q.visual)));
  if (keys.size !== 8) fail(t, [...keys], 'repeat in round');
  for (const q of qs) { n++;
    const got = solve(q), same = typeof got === 'string' ? got === q.answer : Math.abs(got - F(q.answer)) < 1e-9;
    if (!same) fail(t, q, 'solver says ' + got);
    if (!isRight(q, q.answer)) fail(t, q, 'app rejects right answer');
    if (F(q.answer) <= 0) fail(t, q, 'not positive');
    if (q.options) { const val = q.options.map((o) => isNaN(F(o)) ? o : F(o));
      const want = q.prompt === 'Which is bigger?' ? 2 : y.year === 1 ? 3 : 4;
      if (q.options.length !== want) fail(t, q, 'option count');
      if (new Set(val).size !== val.length) fail(t, q, 'equal options');
      if (q.options.filter((o) => isRight(q, o)).length !== 1) fail(t, q, 'not one right option');
      if (q.pictures && ((q.options.includes('square') && q.options.includes('rectangle')) || (q.options.includes('cube') && q.options.includes('cuboid')))) fail(t, q, 'ambiguous shapes');
    } else { if (!/^\d+(\.\d+)?$/.test(q.answer) || q.answer.length > 8) fail(t, q, 'cannot type'); if (/\./.test(q.answer) && !q.point) fail(t, q, 'needs point key'); }
    if (q.visual?.t === 'groups' && (() => { const k = q.prompt.match(/\d+/g).map(Number); return q.visual.a !== k[0] || (q.visual.empty ? q.visual.a + q.visual.b !== k[1] : q.visual.b !== k[1]); })()) fail(t, q, 'picture mismatch');
    if (q.visual?.t === 'cross' && q.prompt !== `${q.visual.n} − ${q.visual.x} = ?`) fail(t, q, 'picture mismatch');
    if (y.year === 1 && !q.pictures && +q.answer > 20) fail(t, q, 'over 20');
    if (y.year === 2 && +q.answer > 120) fail(t, q, 'too big');
    if (t.id === 'y3-addsub' && +q.answer > 999) fail(t, q, 'too big');
    for (const e of (q.explain + ' ').matchAll(/([\d(][\d\s.,+−×÷/()]*?) = ([\d.,/]+)/g)) { let l, r; try { l = calc(e[1].replace(/^.*\. /, '')); r = F(e[2].replace(/[.,]$/, '').replace(/,/g, '')); } catch { continue; } eqs++; if (Math.abs(l - r) > 1e-9) fail(t, q, 'explanation wrong: ' + e[0]); }
  } }
console.log(`${n} questions, ${eqs} explanation sums, ${bad} failures`);
for (const y of YEARS) for (const t of y.topics) console.log(t.id, '|', makeRound(t, rand).filter((_, i) => i % 3 === 1).map((q) => `${q.prompt} → ${q.answer} [${q.explain}]`).join(' | '));
process.exit(bad ? 1 : 0);
