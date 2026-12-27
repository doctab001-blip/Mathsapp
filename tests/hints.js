// Makes the hint bulb's hint for every topic and level. Run: node tests/hints.js [rounds of each level]
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), ROUNDS = +process.argv[2] || 20, bad = new Map(), kinds = {};
global.window = global;
for (const f of ['questions/core', ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((y) => `questions/year${y}`), 'pictures', 'hint-bulb']) require(path.join(root, f));
let made = 0; const note = (id, what, q) => { if (!bad.has(`${id}: ${what}`)) bad.set(`${id}: ${what}`, q.prompt); };
for (const y of Maths.YEARS) for (const t of y.topics) for (let l = 0; l < 3; l++) for (let i = 0; i < ROUNDS; i++) for (const q of Maths.makeRound(t, l)) {
  const id = `${t.id} ${q.skill}`; let h; made++;
  try { h = HintBulb.make(q, t.id); } catch (e) { note(id, e.message, q); continue; }
  kinds[h.kind] = (kinds[h.kind] || 0) + 1;
  if (!h.clue || h.clue.split(/\s+/).length > 15) note(id, `clue is empty or too long: ${h.clue}`, q);
  if (/undefined|NaN|null|Infinity/.test(h.picture + h.clue)) note(id, 'stray text', q);
  if (h.kind !== 'clue' && !h.picture.includes('<svg')) note(id, 'no picture', q);
  // The line of words may repeat a number from the question or its own hint, but never bring in the answer.
  const numbers = (s) => String(s).match(/−?\d[\d,.]*\d|\d/g) || [], known = numbers([q.prompt, q.hint].flat().join(' '));
  if (!['2', '90', '100', '180', '360'].includes(q.answer) && numbers(h.clue).includes(q.answer) && !known.includes(q.answer)) note(id, `the clue says the answer: ${h.clue}`, q);
  // A saved question must come back from the database just as it was.
  if (JSON.stringify(JSON.parse(JSON.stringify(q))) !== JSON.stringify(q) || JSON.stringify(q).length > 5000) note(id, 'cannot be saved', q);
}
console.log(`${made} hints made`, kinds, `${bad.size} problems`);
for (const [k, q] of [...bad].slice(0, 30)) console.log('  ', k, '|', q);
process.exit(bad.size ? 1 : 0);
