// Checks the words of the Short Lessons. Run: node tests/lessons.js
// Both questions in each lesson are solved again by the solver for the game's own questions, and every sum in the text is worked out again.
const path = require('path'), root = path.join(__dirname, '..');
global.window = global; global.Sound = { canRead: true };
for (const f of ['questions/core', ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((y) => `questions/year${y}`), 'questions/lessons-1-3', 'questions/lessons-4-6', 'questions/lessons-7-9', 'pictures', 'short-lessons']) require(path.join(root, f));
const { evaluate, near, same } = require('./maths.js'), RULES = require('./solve.js'), bad = [];
const topics = Maths.YEARS.flatMap((y) => y.topics.map((t) => t.id)); let solved = 0, sums = 0;
const bare = (s) => String(s).replace(/ sq (cm|m)$| (cm|ml|m)[²³]?$|[p°%]$|π cm³$/, '').replace(/^£/, '');
const agrees = (want, got) => {
  if (typeof want === 'function') { try { return !!want(got) || !!want(bare(got)); } catch { try { return !!want(bare(got)); } catch { return false; } } }
  if (typeof want === 'string') return want === got; try { return near(want, evaluate(bare(got))); } catch { return false; }
};
const solve = (id, prompt, visual, answer) => {
  const unit = visual?.unit && `sq ${visual.unit}`;
  for (const [words, f, kinds] of RULES) { const m = words.exec(prompt); if (!m || (kinds && !(visual && kinds.split(' ').includes(visual.t)))) continue; try { return [f(m, visual || {}, { prompt, visual, answer, unit, options: null })]; } catch (e) { bad.push(`${id}: solver stopped on "${prompt}": ${e.message}`); return null; } }
  bad.push(`${id}: no solver for "${prompt}"`); return null;
};
// The longest piece at the end (or start) of some words that can be worked out.
const tail = (s) => { const w = s.trim().split(' '); for (let i = 0; i < w.length; i++) try { const t = w.slice(i).join(' '), v = evaluate(bare(t)); if (/\d/.test(t)) return [t, v]; } catch {} };
const head = (s) => { const w = s.trim().split(' '); for (let i = w.length; i; i--) try { const t = w.slice(0, i).join(' ').replace(/[.,:]$/, ''), v = evaluate(bare(t)); if (/\d/.test(t)) return [t, v]; } catch {} };
const checkSums = (id, text) => {
  const parts = text.split(/(?<=[^\d]|\d)[.,:;] (?=\S)| = (?=\S)/), signs = [...text.matchAll(/(?<=[^\d]|\d)[.,:;] (?=\S)| = (?=\S)/g)].map((m) => m[0]);
  signs.forEach((sign, i) => { if (sign !== ' = ' || /[a-z]\s*$|\?/.test(parts[i]) && !/\d\s*[a-z]$/.test(parts[i])) return; const a = tail(parts[i]), b = head(parts[i + 1]); if (!a || !b) return; sums++; if (!near(a[1], b[1])) bad.push(`${id}: false sum ${a[0]} = ${b[0]}`); });
};

for (const id of topics) if (!ShortLessons.has(id)) bad.push(`${id}: no lesson`);
for (const id in LESSONS) {
  const L = LESSONS[id], [q, v, steps] = L.show, [q2, v2, options, why] = L.turn, words = [L.title, L.idea[0], q, ...steps, q2, ...options, why, L.tip];
  if (!topics.includes(id)) bad.push(`${id}: not a topic`);
  if (!L.title || !L.tip || !why || steps.length < 3 || steps.length > 5) bad.push(`${id}: a part is missing`);
  if (L.idea[0].split(' ').length > 45) bad.push(`${id}: the idea is ${L.idea[0].split(' ').length} words`);
  if (words.some((w) => /undefined|NaN|\d-\d| - |—|'/.test(w))) bad.push(`${id}: odd text`);
  // The question to try: just one choice is right.
  const want = solve(id, q2, v2, options[0]);
  if (want) { solved++; const right = options.filter((o) => agrees(want[0], o)); if (right.length !== 1 || right[0] !== options[0]) bad.push(`${id}: "${q2}" should be ${want[0]}, right choices: ${right.join(' | ') || 'none'}`); }
  if (new Set(options).size !== options.length || ShortLessons.choices(id).slice().sort().join() !== options.slice().sort().join()) bad.push(`${id}: choices`);
  // The example: its answer must be in the last two steps.
  const shown = solve(id, q, v, '');
  if (shown) { solved++; const end = steps.slice(-2).join(' '), all = [...end.matchAll(/\([^()]*\)\([^()]*\)|\(−?\d+, −?\d+\)|[-−]?\d[\d,]*(?:\.\d+)?π?(?: \d+\/\d+|\/\d+)?|x = \S+ or x = [−\d]+/g)].map((m) => m[0].replace(/[.,]$/, '')).concat(end.split(/ is | are | so | makes | = |, /).map((s) => s.replace(/\.$/, '')), ...[end.split(/ is |: |gives /).map((s) => s.replace(/\.$/, ''))], end.replace(/.*x is (\S+) or (\S+)\.$/, 'x = $1 or x = $2'), end);
    if (typeof shown[0] === 'string' ? !end.includes(shown[0]) : !all.some((a) => agrees(shown[0], a))) bad.push(`${id}: the example "${q}" should come to ${shown[0]}, but ends: ${end}`); }
  for (const w of [L.idea[0], ...steps, why, L.tip]) checkSums(id, w);
  // Pictures: they must draw, and the grids and lines must be true.
  for (const p of [L.idea[1], v, v2]) {
    if (!p) continue; let s = ''; try { s = ShortLessons.draw(p, (x) => String(x)); } catch (e) { bad.push(`${id}: picture ${p.t} stopped: ${e.message}`); }
    if (!s || /undefined|NaN|Infinity/.test(s)) bad.push(`${id}: picture ${p.t}`);
    if (p.t === 'box') p.side.forEach((a, i) => p.top.forEach((b, j) => { if (p.cells[i][j] !== '?' && (sums++, !same(`(${a}) × (${b})`, p.cells[i][j]))) bad.push(`${id}: grid ${a} × ${b} is not ${p.cells[i][j]}`); }));
    if (p.t === 'lines') p.rows.forEach((r) => { if (!/[a-z?%]/.test(r)) checkSums(id, r); });
    if (p.t === 'jump' && p.by.some((b) => b > 0) && p.by.some((b) => b < 0)) bad.push(`${id}: jumps both ways`);
    if (p.t === 'angles' && ![180, 360].includes(p.parts.reduce((a, b) => a + b))) bad.push(`${id}: angles`);
    if (p.t === 'tangles' && p.a + p.b + p.c !== 180) bad.push(`${id}: triangle angles`);
  }
}
console.log(`${Object.keys(LESSONS).length} lessons for ${topics.length} topics. ${solved} questions solved again, ${sums} sums checked, ${bad.length} problems`);
bad.forEach((b) => console.log('  ' + b)); process.exit(bad.length ? 1 : 0);
