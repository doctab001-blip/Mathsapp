// Copies the app into a folder with the pretend server in place of config.js. Run: node demo/make-demo.js <new folder>
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), out = process.argv[2];
if (!out || fs.existsSync(out)) throw new Error('Give the name of a folder that does not exist yet.');
fs.mkdirSync(out, { recursive: true });
for (const f of ['index.html', 'style.css', 'accounts.css', 'app.js', 'accounts.js', 'riders.js', 'riders.css', 'hint-bulb.js', 'pit-stop.js', 'pit-stop.css', 'smart-detour.js', 'smart-detour.css', 'logic-puzzles.js', 'logic-card.js', 'logic-card.css', 'quick-launch.js', 'quick-launch.css', 'short-lessons.js', 'short-lessons.css', 'mtc-generator.js', 'trainer.js', 'trainer.css', 'outbox.js', 'placement-check.js', 'starting-check.js', 'starting-check.css', 'sats.js', 'sats.css', 'parent-progress.js', 'parent-progress.css', 'daily-mix.js', 'daily-mix.css', 'live-settings.js', 'live-settings.css', 'report-question.js', 'game-board.js', 'game-board.css', 'board', 'cloud.js', 'progress.js', 'sound.js', 'pictures.js', 'icons.js', 'questions', 'fonts', 'mascots', 'brand', 'icons', 'manifest.webmanifest']) fs.cpSync(path.join(root, f), path.join(out, f), { recursive: true });
// The demo keeps its stars apart from the real game's.
fs.writeFileSync(path.join(out, 'config.js'), fs.readFileSync(path.join(__dirname, 'demo-cloud.js'), 'utf8'));
for (const f of ['progress.js', 'accounts.js']) fs.writeFileSync(path.join(out, f), fs.readFileSync(path.join(out, f), 'utf8').replace(/'hopscotch-/g, "'demo-hopscotch-"));
fs.writeFileSync(path.join(out, 'index.html'), fs.readFileSync(path.join(out, 'index.html'), 'utf8').replace('<title>MathsRide</title>', '<title>MathsRide: accounts demo</title>'));
