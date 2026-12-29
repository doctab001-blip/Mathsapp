// Chooses the question sentences worth recording: the ones children meet most often. The questions are made at random, so this plays many
// rounds of every topic and counts. Run it again only when the questions change a lot, because every new choice needs new recordings:
// node api/_voice/questions.js [how many] writes questions.json
const path = require('path'), fs = require('fs'), root = path.join(__dirname, '../..'), MOST = +process.argv[2] || 10500, ROUNDS = 300;
globalThis.window = globalThis; globalThis.Progress = {};
for (const file of ['sound', 'questions/core', ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((y) => `questions/year${y}`)]) require(path.join(root, file));
const seen = new Map();
for (const { year, topics } of Maths.YEARS) for (const topic of topics) for (const level of [0, 1, 2]) for (let n = 0; n < ROUNDS; n++) {
  for (const q of Maths.makeRound(topic, level, { length: 'full' })) for (const s of Sound.sentences(Sound.words(q.prompt, year))) seen.set(s, (seen.get(s) || 0) + 1);
}
const top = [...seen].sort((a, b) => b[1] - a[1]).slice(0, MOST);
console.log(seen.size, 'sentences seen,', top.length, 'kept, the rarest seen', top.at(-1)[1], 'times');
fs.writeFileSync(path.join(__dirname, 'questions.json'), JSON.stringify(top.map(([s]) => s).sort(), null, 0).replace(/","/g, '",\n"') + '\n');
