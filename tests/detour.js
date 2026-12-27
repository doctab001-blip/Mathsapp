// Checks the Smart Detour's rules, and that every topic leads to a real easier one. Run: node tests/detour.js [rounds of each topic]
const path = require('path'), assert = require('assert'), root = path.join(__dirname, '..'), ROUNDS = +process.argv[2] || 50;
global.window = global;
for (const f of ['questions/core', ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((y) => `questions/year${y}`), 'questions/detours', 'pictures', 'smart-detour']) require(path.join(root, f));
const topics = Maths.YEARS.flatMap((y) => y.topics), ids = topics.map((t) => t.id), D = SmartDetour;

// The topics
assert.deepEqual(Object.keys(SkillDependencies).sort(), [...ids].sort());
for (const [id, { prereq, detour_prompt, skills }] of Object.entries(SkillDependencies)) {
  const t = topics.find((x) => x.id === prereq); assert(t, `${id} leads to ${prereq}, which does not exist`);
  assert(+prereq[1] <= +id[1], `${id} leads to a later year`); assert(detour_prompt.length <= 90 && /[.!?]$/.test(detour_prompt), `${id}: ${detour_prompt}`);
  for (const s of skills || []) assert(t.levels[0][s], `${id}: "${s}" is not an Easy skill of ${prereq}`);
  // Following the links always ends at y1-count.
  let at = id, n = 0; while (at !== 'y1-count') { at = SkillDependencies[at].prereq; assert(++n < 20, `${id} goes round in a circle`); }
  for (let i = 0; i < ROUNDS; i++) { const q = D.questions(id); assert.equal(q.length, 3, id); assert(q.every((x) => x.topic === prereq && x.answer && x.explain && (!skills || skills.includes(x.skill)))); assert.equal(JSON.stringify(JSON.parse(JSON.stringify(q))), JSON.stringify(q)); }
}

// The rules. The clock is a number that the test chooses.
const d = D.fresh('y4-frac');
assert.equal(D.registerMainAnswer(d, true, 0), false); assert.equal(D.registerMainAnswer(d, false, 0), false); assert.equal(D.registerMainAnswer(d, true, 0), false);
assert.throws(() => D.startDetour(d)); assert.equal(D.registerMainAnswer(d, true, 1000), true); assert.equal(d.state, 'detour_prompt'); assert.throws(() => D.registerMainAnswer(d, true, 1000));
D.startDetour(d); assert.equal(d.state, 'detour_active'); assert.deepEqual([1, 2, 3].map(() => D.registerDetourAnswer(d)), ['detour_active', 'detour_active', 'detour_complete']); assert.equal(d.completed, true);
assert.equal(D.resumeMainQuiz(d, 61000), 60000); assert.deepEqual([d.state, d.pausedAt], ['main', 0]);
for (let i = 0; i < 9; i++) assert.equal(D.registerMainAnswer(d, true, 0), false);
const s = D.fresh('y9-trig'); D.registerMainAnswer(s, true, 0); D.registerMainAnswer(s, true, 500); assert.equal(D.skipDetour(s, 2500), 2000); assert.deepEqual([s.state, s.completed], ['main', false]); assert.equal(D.registerMainAnswer(s, true, 0), false);
console.log(`${ids.length} topics lead to a real easier topic, and the rules hold`);
