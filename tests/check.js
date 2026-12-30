// Checks the question makers. Run: node tests/check.js [rounds of each level] [year]
// Every question is solved again here from its words and picture alone. Then come the other
// rules: one right choice, no repeats, every sub-skill used, answers that can be typed.
require('../questions/core.js');
for (let y = 1; y <= 9; y++) require(`../questions/year${y}.js`);
const { evaluate, near } = require('./maths.js'), RULES = require('./solve.js');
const M = globalThis.Maths, ROUNDS = +process.argv[2] || 60, ONLY = +process.argv[3] || 0, bad = new Map(), counts = [];
let questions = 0;
const fail = (id, why, q) => { const k = `${id}: ${why}`; if (!bad.has(k)) bad.set(k, { n: 0, q }); bad.get(k).n++; };
const plain = (s) => String(s).replace(/ (cm|m|km)$/, '');
const agrees = (want, got) => {
  if (typeof want === 'function') { try { return !!want(got); } catch { return false; } }
  if (typeof want === 'string') return want === got;
  try { return near(want, evaluate(plain(got))); } catch { return false; }
};

for (const { year, topics } of M.YEARS) {
  if (ONLY && year !== ONLY) continue;
  if (topics.length !== 10) fail(`Year ${year}`, `${topics.length} topics`);
  for (const topic of topics) {
    counts.push([year, topic.name, ...[0, 1, 2].map((l) => M.countFor(topic, l)), topic.levels.reduce((n, l) => n + Object.keys(l).length, 0)]);
    topic.levels.forEach((skills, level) => {
      const id = `${topic.id} ${M.LEVELS[level]}`, names = Object.keys(skills), full = M.countFor(topic, level);
      if (year < 6 ? full !== 10 : full < 10 || full > 20) fail(id, `${full} questions`);
      for (let k = 0; k < ROUNDS; k++) {
        const length = ['full', 'quick', 'extended'][k % 3], round = M.makeRound(topic, level, { length }), used = {}, seen = new Set();
        const want = { quick: 10, full, extended: full + 5 }[length];
        if (round.length !== want) fail(id, `${round.length} of ${want} questions`);
        for (const q of round) {
          questions++;
          used[q.skill] = (used[q.skill] || 0) + 1;
          const say = (why) => fail(`${id} | ${q.skill}`, why, q), all = JSON.stringify([q.prompt, q.answer, q.options, q.hint, q.explain, q.unit || ''].filter((x) => x !== undefined));
          const key = q.prompt + JSON.stringify(q.visual || '') + (/^(Which|Tap)/.test(q.prompt) ? [...q.options || []].sort() : '');
          if (seen.has(key)) say('repeated in a round');
          seen.add(key);
          if (/NaN|undefined|Infinity|null|\+ −|− −|\b1x\b|e[+-]\d|\d\.\d{7}/.test(all)) say('broken text');
          if (!q.hint || !q.hint.length || !q.explain) say('no hint or explanation');
          if (/[^.?!]$/.test(q.prompt) && / /.test(q.prompt) && !/^(Tap|Round|Write|Rationalise|Simplify|Expand|Factorise|Work out|Increase|Decrease|Make|Solve|How|Which sign)|[=?]/.test(q.prompt)) say('prompt has no ending');
          let rule, hit;
          for (rule of RULES) if ((hit = rule[0].exec(q.prompt)) && (!rule[2] || (q.visual && rule[2].split(' ').includes(q.visual.t)))) break; else hit = null;
          if (!hit) { say('no solver'); continue; }
          let answer;
          try { answer = rule[1](hit, q.visual || {}, q); } catch (e) { say('solver stopped: ' + e.message); continue; }
          if (!agrees(answer, q.answer)) { say('WRONG ANSWER'); continue; }
          if (q.options) {
            if (!q.options.includes(q.answer)) say('answer is not a choice');
            if (new Set(q.options).size !== q.options.length) say('same choice twice');
            if (new Set(q.options.map((o) => (/^\([^()]+\)\([^()]+\)$/.test(o) ? o.split(/(?=\()/).sort().join('') : o))).size !== q.options.length) say('same brackets twice, in another order');
            if (q.options.filter((o) => agrees(answer, o)).length !== 1) say('two right choices');
            const v = q.options.map((o) => { if (/, /.test(o)) return NaN; try { return evaluate(plain(o)); } catch { return NaN; } });
            if (v.some((a, i) => v.some((b, j) => i < j && near(a, b)))) say('two equal choices');
            if (q.options.length < 2 || q.options.length > 6) say(`${q.options.length} choices`);
          } else {
            if (!/^−?\d+(\.\d{1,5})?$/.test(q.answer)) say('cannot be typed');
            if (q.answer.length > 9) say('answer too long');
            if (q.answer.includes('.') && !q.point) say('no point key');
            if (q.answer.includes('−') && !q.minus) say('no minus key');
            if (!M.isRight(q, q.answer) || M.isRight(q, q.answer + '1')) say('marking');
          }
          // Every "a × b = c" in the explanation must be true.
          for (const part of [].concat(q.explain, q.hint).join('. ').split(/, so |, and |, which |\. |, but /)) {
            const e = /^(?:Then |Total )?([^=a-zA-Z:]+) = ([^=a-zA-Z:]+?)(?:°|p)?\.?$/.exec(part);
            if (e) try { if (!near(evaluate(e[1]), evaluate(e[2]))) say(`false sum in help: ${part}`); } catch {}
          }
        }
        for (const n of names) if ((used[n] || 0) < Math.min(3, Math.floor(want / names.length))) fail(id, `too little of "${n}"`);
        if (year > 6 && length === 'full' && names.some((n) => used[n] < 2)) fail(id, 'a sub-skill is asked only once');
      }
    });
  }
}

console.log('Questions in each level (Full Mastery)\n');
console.log('Year  Topic                                 Easy  Medium  Hard  Sub-skills');
for (const [y, n, a, b, c, s] of counts) console.log(`${String(y).padEnd(6)}${n.padEnd(38)}${String(a).padStart(4)}${String(b).padStart(8)}${String(c).padStart(6)}${String(s).padStart(12)}`);
console.log(`\n${counts.length} topics. ${questions.toLocaleString('en-GB')} questions checked. ${bad.size} kinds of problem.`);
for (const [k, { n, q }] of bad) console.log(`- ${k} (${n})${q ? `\n    ${q.prompt} -> ${q.answer} ${q.options ? JSON.stringify(q.options) : ''} ${q.visual ? JSON.stringify(q.visual).slice(0, 200) : ''}` : ''}`);
process.exitCode = bad.size ? 1 : 0;
