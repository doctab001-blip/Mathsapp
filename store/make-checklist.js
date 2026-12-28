// Turns www/ into a test copy of the phone app that works through the brain puzzle checklist by itself. It uses the demo's pretend server, so no real
// family is touched. Never send this copy to a store. Run: npm run www && node store/make-checklist.js && npx cap copy ios
// "npm run www" makes the real app again. store/checklist-ios.sh runs it in the iPhone simulator.
const fs = require('fs'), path = require('path'), www = path.join(__dirname, '..', 'www'), read = (...p) => fs.readFileSync(path.join(...p), 'utf8');

// Runs in the page after app.js. The results go to the log, and to the screen at the end.
const check = async () => {
  const log = (s) => console.log(`CHECKLIST ${s}`), list = [], nap = (ms) => new Promise((ok) => setTimeout(ok, ms));
  addEventListener('error', (e) => log(`FAILED page error: ${e.message}`));
  try {
    const qa = makeChecklist({ picture: async (name) => { await nap(500); log(`PHOTO ${name}`); await nap(4500); } }), S = qa.S;
    const item = async (n, what, job) => { let line; try { line = `PASSED ${n}. ${what}: ${await job()}`; } catch (e) { line = `FAILED ${n}. ${what}: ${e.message}`; } list.push(line); log(line); };
    log(`START ${window.Capacitor?.getPlatform?.()} ${innerWidth}x${innerHeight}`);
    await qa.until(() => document.querySelector('[data-year]') && Accounts.earning, 'the pretend family');
    await item(1, 'Placement', async () => `${await qa.placement()}. ${Accounts.hasRaces ? 'Races are on here' : 'Races are off in this app'}`);
    await item(2, 'Accuracy isolation', qa.accuracy);
    await item(3, 'Smart Detour isolation', qa.detours);
    await item(5, 'Look and voice', async () => {
      await qa.open(3, 'y3-money'); qa.toPuzzle();
      const seen = await qa.looks('here'), words = await qa.voice(), t0 = Date.now(); let voice = 'this is not a phone, so its voice was not tried';
      if (window.Capacitor?.isNativePlatform?.()) {
        const Voice = capacitorExports.registerPlugin('TextToSpeech'); await nap(300); await Voice.stop().catch(() => {});
        await Promise.race([Voice.speak({ text: Sound.words(words, 3), lang: 'en-GB', rate: 0.9, category: 'playback' }), nap(40000).then(() => { throw new Error('the voice never finished'); })]);
        voice = `the phone's own voice spoke the puzzle for ${((Date.now() - t0) / 1000).toFixed(1)} seconds without an error`;
      }
      const { brain } = S(), held = brain.puzzle, draw = () => { qa.$('#app .board').innerHTML = Brain.card(brain, 100); };
      for (const [year, domain, name] of [[2, 'spatial_rotate', 'mirror-year2'], [5, 'spatial_rotate', 'turn-year5'], [8, 'spatial_rotate', 'flip-turn-year8'], [8, 'odd_one_out', 'odd-year8']]) { do brain.puzzle = LogicPuzzles.generateLogicPuzzle(year, 'final'); while (brain.puzzle.domain !== domain); draw(); await qa.picture(name); }
      brain.puzzle = held; draw(); qa.$('[data-pick]').click(); qa.$('[data-brain=next]').click(); qa.toPuzzle(); qa.$('.skip').click();
      return `${seen} on this screen, and ${voice}`;
    });
    await item(4, '100 stars a day', async () => {
      const got = [], want = ['+20', '+20', '+20', '+20', '+20', 'All earned today', 'All earned today']; newDay();
      for (let k = 0; k < 7; k++) { await qa.open(3, 'y3-money'); qa.same(await qa.play({ solved: [true, k === 6 ? 'skip' : true], hold: k === 6 ? { checkpoint: 'after-100' } : {} }), qa.usual, 'the round'); await qa.until(() => !/…/.test(qa.totals()[2]), 'the stars'); got.push(qa.totals()[2]); }
      await qa.picture('all-earned'); qa.same(got, want, 'stars');
      return `with a pretend server, not Supabase: ${got.join(', ')}. Every round still had both puzzles`;
    });
  } catch (e) { log(`FAILED ${e.message}`); }
  log('END');
  document.body.insertAdjacentHTML('beforeend', `<div style="position:fixed;inset:0;overflow:auto;z-index:9999;padding:70px 20px;background:#fff;font:16px/1.4 sans-serif">${list.map((x) => `<p>${x}</p>`).join('')}</div>`);
};

// The pretend server, with the day's limit for puzzle stars as migration 010 keeps it, and the switches of the real config.js.
const pretend = () => {
  const { cloud } = window.MathsConfig;
  window.MathsConfig = { ...window.realSwitches, supabaseUrl: '', supabaseKey: '', cloud: async () => {
    const c = await cloud(); let had = 0; window.newDay = () => { had = 0; localStorage.removeItem('hopscotch-maths-brain'); };
    return { ...c, async submit(r) { const got = await c.submit(r), stars = Math.min(10 * Math.min(r.puzzles || 0, 2), 100 - had); had += stars; return { ...got, more: { score: got, earned_xp: got.xp, puzzle_stars: stars, puzzle_stars_left: 100 - had, earned_stars: 0, newly_unlocked_rewards: [], newly_earned_parent_rewards: [], next_reward_preview: null } }; } };
  } };
};

const page = read(www, 'index.html'), first = '<script src="questions/core.js"></script>', last = '<script src="app.js"></script>';
if (page.split(first).length !== 2 || page.split(last).length !== 2 || page.includes('checklist.js')) throw new Error('Run "npm run www" first.');
fs.writeFileSync(path.join(www, 'config.js'), `${read(www, 'config.js')}\nwindow.realSwitches = window.MathsConfig;\n${read(__dirname, '..', 'demo', 'demo-cloud.js')}\n(${pretend})();\n`);
fs.copyFileSync(path.join(__dirname, '..', 'tests', 'puzzle-checklist.page.js'), path.join(www, 'checklist.page.js'));
fs.writeFileSync(path.join(www, 'checklist.js'), `(${check})();\n`);
fs.writeFileSync(path.join(www, 'index.html'), page.replace(first, `<script>window.claude = { hot: { snapshot: (f) => { window.state = f; }, data: null } };</script>\n${first}`).replace(last, `${last}\n<script src="checklist.page.js"></script>\n<script src="checklist.js"></script>`));
console.log('www/ is now the checklist copy. Never send it to a store.');
