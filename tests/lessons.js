// Checks the words of the Short Lessons. Run: node tests/lessons.js
// Every kind of question in every topic must be taught. Each example must be worded like the game's own, and every example and every try is
// solved again by the solver for the game's questions. Every sum in the text is worked out again.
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
const solve = (id, prompt, visual, answer, options = null, q = {}) => {
  const unit = visual?.unit && (visual.t === 'side' ? visual.unit : `sq ${visual.unit}`);
  for (const [words, f, kinds] of RULES) { const m = words.exec(prompt); if (!m || (kinds && !(visual && kinds.split(' ').includes(visual.t)))) continue; try { return [f(m, visual || {}, { unit, ...q, prompt, visual, answer, options })]; } catch (e) { bad.push(`${id}: solver stopped on "${prompt}": ${e.message}`); return null; } }
  bad.push(`${id}: no solver for "${prompt}"`); return null;
};
// The longest piece at the end (or start) of some words that can be worked out.
const tail = (s) => { const w = s.trim().split(' '); for (let i = 0; i < w.length; i++) try { const t = w.slice(i).join(' '), v = evaluate(bare(t)); if (/\d/.test(t)) return [t, v]; } catch {} };
const head = (s) => { const w = s.trim().split(' '); for (let i = w.length; i; i--) try { const t = w.slice(0, i).join(' ').replace(/[.,:]$/, ''), v = evaluate(bare(t)); if (/\d/.test(t)) return [t, v]; } catch {} };
const checkSums = (id, text) => {
  const parts = text.split(/(?<=[^\d]|\d)[.,:;] (?=\S)| = (?=\S)/), signs = [...text.matchAll(/(?<=[^\d]|\d)[.,:;] (?=\S)| = (?=\S)/g)].map((m) => m[0]);
  signs.forEach((sign, i) => { if (sign !== ' = ' || /[a-z]\s*$|\?/.test(parts[i]) && !/\d\s*[a-z]$/.test(parts[i])) return; const a = tail(parts[i]), b = head(parts[i + 1]); if (!a || !b || /[+−×÷(] $/.test(parts[i].slice(0, parts[i].lastIndexOf(a[0])))) return; sums++; if (!near(a[1], b[1])) bad.push(`${id}: false sum ${a[0]} = ${b[0]}`); });
};

// How the game words each kind of question, with the numbers and names left out. A lesson's example must be worded like one of them.
const bones = (s) => s.replace(/number is [IVXLCDM]+\?/, 'number is #?').replace(/−?\d[\d,.]*(?<![.,])/g, '#').replace(/\b(Frog|Bear|Fox|Owl|Mouse|Rabbit|Duck)\b/g, 'X').replace(/\b(apples|shells|stickers|marbles|buttons|beads|cards|acorns)\b/g, 'T');
let seed = 11; const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const asked = (t, skill, example) => { // true once the game asks a question worded like the example
  const want = bones(example);
  for (const make of t.levels.map((l) => l[skill]).filter(Boolean)) for (let i = 0; i < 60; i++) for (const q of Maths.makeRound({ questionCount: { easy: 25 }, year: 0, levels: [{ [skill]: make }] }, 0, { rand })) if (bones(q.prompt) === want) return true;
  return false;
};
let parts = 0, kinds = 0, examples = 0, turns = 0;

for (const id of topics) if (!ShortLessons.has(id)) bad.push(`${id}: no lesson`);
for (const id in LESSONS) {
  const L = LESSONS[id], t = Maths.YEARS.flatMap((y) => y.topics).find((x) => x.id === id);
  if (!t) { bad.push(`${id}: not a topic`); continue; }
  if (!L.title || !L.parts?.length || L.parts.length > 7) bad.push(`${id}: ${L.parts?.length} parts`);
  // Every kind of question the topic asks, at any level, is taught once.
  const need = new Set(t.levels.flatMap((l) => Object.keys(l))), got = L.parts.flatMap((p) => Object.keys(p[4]));
  for (const k of need) if (!got.includes(k)) bad.push(`${id}: “${k}” is not taught`);
  got.forEach((k, i) => { if (!need.has(k)) bad.push(`${id}: “${k}” is not a kind of question here`); if (got.indexOf(k) !== i) bad.push(`${id}: “${k}” is taught twice`); });
  for (const part of L.parts) {
    const [name, idea, pic, tip, eg] = part, at = `${id} / ${name}`; parts++;
    if (part.length !== 5 || !name || !idea || !tip) { bad.push(`${at}: a piece is missing`); continue; }
    const own = Object.values(eg).filter(Array.isArray), texts = [idea, tip, ...own.flatMap(([q, , s]) => [q, ...s])];
    for (const w of texts) if (w.length > 150) bad.push(`${at}: ${w.length} letters, the voice takes 150: ${w}`);
    for (const w of [L.title, name, ...texts]) if (/undefined|NaN|\d-\d| - |—|'/.test(w)) bad.push(`${at}: odd text: ${w}`);
    for (const w of [idea, tip, ...own.flatMap(([, , s]) => s)]) checkSums(at, w);
    for (const [skill, e] of Object.entries(eg)) {
      kinds++; const example = Array.isArray(e) ? e : eg[e];
      if (!Array.isArray(example)) { bad.push(`${at}: “${skill}” has no example`); continue; } if (!need.has(skill)) continue;
      const [q, v, steps] = example;
      if (!asked(t, skill, q)) bad.push(`${at}: the game never asks “${skill}” like this: ${q}`);
      if (Array.isArray(e)) {
        examples++; if (steps.length < 2 || steps.length > 5) bad.push(`${at}: ${steps.length} steps in “${skill}”`);
        // The example's answer must be in its last two steps.
        const tap = /^Tap /.test(q), order = /^Which (is the (biggest|smallest)\?|number is (even|odd|a|prime))/.test(q) || /^Which (fraction|angle|number|sum|sequence)/.test(q), shown = tap ? null : solve(at, q, v, '', order && v?.rows ? v.rows.flatMap((r) => r.split(', ')) : null);
        if (shown) { solved++; const end = steps.slice(-2).join(' '), all = [...end.matchAll(/\([^()]*\)\([^()]*\)|\(−?\d+, −?\d+\)|[-−]?\d[\d,]*(?:\.\d+)?π?(?: \d+\/\d+|\/\d+)?|x = \S+ or x = [−\d]+/g)].map((m) => m[0].replace(/[.,]$/, '')).concat([...end.matchAll(/\d+(?: : \d+)+|\d+ [÷×] \d+ = \d+/g)].map((m) => m[0]), end.split(/ is | be | are | so | makes | = |, |: /).map((w) => w.replace(/[.]$/, '').trim()), end.split(' ').map((w) => w.replace(/[.,]$/, '')), end.split(/(?<=[^\d ])\. |\. (?=[A-Z])/).flatMap((x) => x.replace(/\.$/, '').split(' ').map((_, i, w) => w.slice(i).join(' '))));
          if (typeof shown[0] === 'string' ? !end.includes(shown[0].replace(/^arrow:/, '')) : !all.some((a) => agrees(shown[0], a))) bad.push(`${at}: the example “${q}” should come to ${shown[0]}, but ends: ${end}`); }
      }
      // The one to try: its answer is right, it is one of the choices, and no other choice is.
      const y = ShortLessons.turn(id, skill), found = /^Tap the (?!coin|shape)/.test(y.prompt) && !/blue/.test(y.prompt) ? null : solve(`${at} try`, y.prompt, y.visual, y.answer, y.options, y); turns++;
      if (!y.explain || !y.hint || y.options.length < 2 || new Set(y.options).size !== y.options.length || !y.options.includes(y.answer)) bad.push(`${at}: the try for “${skill}” is not whole`);
      if (y.prompt === q && JSON.stringify(y.visual) === JSON.stringify(v)) bad.push(`${at}: the try for “${skill}” is the example`);
      if (found) { solved++; const right = y.options.filter((o) => agrees(found[0], o)); if (right.length !== 1 || right[0] !== y.answer) bad.push(`${at}: “${y.prompt}” has right choices ${right.join(' | ') || 'none'}, not ${y.answer}`); }
    }
    // Pictures: they must draw, and the grids and lines must be true.
    for (const p of [pic, ...own.map((e) => e[1])]) {
      if (!p) continue; let s = ''; try { s = ShortLessons.draw(p, (x) => String(x)); } catch (e) { bad.push(`${at}: picture ${p.t} stopped: ${e.message}`); }
      if (!s || /undefined|NaN|Infinity|d="MZ/.test(s)) bad.push(`${at}: picture ${p.t}`);
      if (p.t === 'box') p.side.forEach((a, i) => p.top.forEach((b, j) => { if (p.cells[i][j] !== '?' && (sums++, !same(`(${a}) × (${b})`, p.cells[i][j]))) bad.push(`${at}: grid ${a} × ${b} is not ${p.cells[i][j]}`); }));
      if (p.t === 'lines' && p.rows) p.rows.forEach((r) => { if (!/[a-z?%]/.test(r)) checkSums(at, r); });
      if (p.t === 'jump' && p.by.some((b) => b > 0) && p.by.some((b) => b < 0)) bad.push(`${at}: jumps both ways`);
      if (p.t === 'angles' && ![180, 360].includes(p.parts.reduce((a, b) => a + b))) bad.push(`${at}: angles`);
      if (p.t === 'tangles' && p.a + p.b + p.c !== 180 && p.c !== undefined) bad.push(`${at}: triangle angles`);
    }
  }
}
console.log(`${Object.keys(LESSONS).length} lessons for ${topics.length} topics: ${parts} parts, ${kinds} kinds of question, ${examples} examples, ${turns} to try. ${solved} questions solved again, ${sums} sums checked, ${bad.length} problems`);
bad.forEach((b) => console.log('  ' + b)); process.exit(bad.length ? 1 : 0);
