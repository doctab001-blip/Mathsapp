// Prints every text of the Short Lessons, and the most common question sentences (questions.json), as Emma says them, with the name of its recording. record.py uses it.
const path = require('path'), root = path.join(__dirname, '../..');
globalThis.window = globalThis;
globalThis.localStorage = { getItem: () => null };
const years = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((y) => `questions/year${y}`);
for (const file of ['sound', 'questions/core', ...years, 'questions/lessons-1-3', 'questions/lessons-4-6', 'questions/lessons-7-9', 'pictures', 'short-lessons']) require(path.join(root, file));
const names = {};
const add = (text) => {
  const name = path.basename(Sound.recording(text));
  if (names[name] && names[name] !== text) throw new Error(`Two texts share the name ${name}: "${text}" and "${names[name]}"`);
  names[name] = text;
};
// A topic's name starts with its year, such as y4-area. Years 1 and 2 say "take away" where the older years say "minus".
for (const id of Object.keys(LESSONS)) for (const piece of ShortLessons.pieces([id])) {
  add(Sound.words(piece, +id[1]));
}
require('./questions.json').forEach(add);
process.stdout.write(JSON.stringify(names));
