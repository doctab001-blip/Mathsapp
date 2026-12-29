// Copies the game into www/, the folder that goes inside the store apps, and adds the app-only scripts.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), out = path.join(root, 'www');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
for (const f of ['style.css', 'app.js', 'progress.js', 'sound.js', 'pictures.js', 'icons.js', 'config.js', 'cloud.js', 'accounts.js', 'accounts.css', 'riders.js', 'riders.css', 'hint-bulb.js', 'pit-stop.js', 'pit-stop.css', 'smart-detour.js', 'smart-detour.css', 'logic-puzzles.js', 'logic-card.js', 'logic-card.css', 'quick-launch.js', 'quick-launch.css', 'short-lessons.js', 'short-lessons.css', 'mtc-generator.js', 'trainer.js', 'trainer.css', 'outbox.js', 'placement-check.js', 'starting-check.js', 'starting-check.css', 'sats.js', 'sats.css', 'parent-progress.js', 'parent-progress.css', 'daily-mix.js', 'daily-mix.css', 'live-settings.js', 'live-settings.css', 'report-question.js', 'game-board.js', 'game-board.css', 'board', 'manifest.webmanifest', 'icons', 'vendor', 'questions', 'fonts', 'mascots', 'brand']) fs.cpSync(path.join(root, f), path.join(out, f), { recursive: true });
fs.copyFileSync(path.join(__dirname, 'native.js'), path.join(out, 'native.js'));
fs.copyFileSync(path.join(root, 'node_modules/@capacitor/core/dist/capacitor.js'), path.join(out, 'capacitor.js'));
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), add = (page, mark, extra) => { if (page.split(mark).length !== 2) throw new Error(`index.html should have one ${mark}`); return page.replace(mark, extra); };
fs.writeFileSync(path.join(out, 'index.html'), add(add(html, '<script src="questions/core.js"></script>', '<script src="capacitor.js"></script>\n<script src="questions/core.js"></script>'), '<script src="app.js"></script>', '<script src="native.js"></script>\n<script src="app.js"></script>'));

// The privacy policy web page has the same words as the one inside the app.
const policy = /<div id="policycloud"[^>]*>([\s\S]*?)<\/div>/.exec(html)[1];
fs.writeFileSync(path.join(__dirname, 'privacy.html'), `<!DOCTYPE html>\n<html lang="en-GB"><head><meta charset="utf-8"><title>Privacy policy</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:18px/1.6 system-ui,sans-serif;max-width:42rem;margin:2rem auto;padding:0 1rem;color:#1D3461}</style></head><body>\n<h1>MathsRide: privacy policy</h1>${policy}</body></html>\n`);
