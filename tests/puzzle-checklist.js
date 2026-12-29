// Works through the 5-item brain puzzle checklist on the website, against a real local Supabase. Run it again before every release that touches the puzzles.
// Needs Playwright and "npx supabase start". Run: node tests/puzzle-checklist.js [folder for pictures]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), OUT = process.argv[2], DB = 'postgresql://postgres:postgres@127.0.0.1:55322/postgres', bin = process.env.SUPABASE_BIN;
const env = JSON.parse(execFileSync(bin || 'npx', [...(bin ? [] : ['supabase']), 'status', '-o', 'json'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })), psql = (...a) => execFileSync('psql', [DB, '-qtAX', '-v', 'ON_ERROR_STOP=1', ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(), sql = (q) => psql('-c', q), file = (f) => psql('-f', path.join(root, f));
process.env.NEXT_PUBLIC_SUPABASE_URL = env.API_URL; process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = env.PUBLISHABLE_KEY; vm.runInThisContext(fs.readFileSync(path.join(root, 'vendor/supabase.js'), 'utf8') + ';globalThis.supabase=supabase');
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' }, PASS = 'correct horse 9', run = Date.now().toString(36), made = [];

(async () => {
  const route = await import('../api/challenges/quick-match.ts');
  const server = http.createServer(async (q, r) => {
    const f = q.url.split('?')[0].replace(/^\/$/, '/index.html');
    if (f === '/api/challenges/quick-match') { let body = ''; for await (const c of q) body += c; const a = await route.POST(new Request('http://x' + f, { method: 'POST', headers: { authorization: q.headers.authorization || '' }, body })); return r.writeHead(a.status, { 'content-type': 'application/json' }).end(await a.text()); }
    if (f === '/config.js') return r.writeHead(200, { 'content-type': 'text/javascript' }).end(`window.MathsConfig=${JSON.stringify({ supabaseUrl: env.API_URL, supabaseKey: env.PUBLISHABLE_KEY })}`);
    fs.readFile(path.join(root, path.normalize(f)), (e, d) => (e ? r.writeHead(f === '/favicon.ico' ? 204 : 404).end() : r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/plain' }).end(d)));
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch();
  const family = async (name, viewport = { width: 430, height: 932 }) => {
    const email = `check-${name}-${run}@example.com`.toLowerCase(), { id: parent } = await (await fetch(`${env.API_URL}/auth/v1/admin/users`, { method: 'POST', headers: { apikey: env.SECRET_KEY, authorization: `Bearer ${env.SECRET_KEY}`, 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASS, email_confirm: true }) })).json(); made.push(parent);
    const id = sql(`insert into learner_profiles (parent_id, display_name, year_group, mascot_id) values ('${parent}', '${name}', 3, 'frog') returning id`), errors = [], page = await (await browser.newContext({ viewport, reducedMotion: 'reduce', deviceScaleFactor: 2 })).newPage(); page.setDefaultTimeout(8000); page.on('pageerror', (e) => errors.push(e.message));
    await page.exposeFunction('photo', async (n) => { if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, `${n}.png`), fullPage: true }); } });
    await page.addInitScript(() => { window.claude = { hot: { snapshot: (f) => { window.state = f; }, data: null } }; }); await page.addInitScript(fs.readFileSync(path.join(__dirname, 'puzzle-checklist.page.js'), 'utf8'));
    await page.goto(url); await page.locator('.invite [data-acc=up]').click(); await page.locator('#accounts [data-acc=in]').click(); await page.fill('[name=email]', email); await page.fill('[name=password]', PASS); await page.locator('[data-form=in] .btn').click(); await page.locator(':is(.planks,.hubbar) [data-hub=rewards]').waitFor();
    const ready = () => page.evaluate(() => { window.qa = makeChecklist({ picture: window.photo }); }); await ready();
    return { page, id, parent, email, ready, errors, qa: (f, a) => page.evaluate(`(async () => (${f})(window.qa, ${JSON.stringify(a ?? null)}))()`) };
  };
  const saved = (id) => +sql(`select total_stars from rider_profiles where id = '${id}'`), item = async (n, what, job) => { try { const more = await job(); console.log(`PASSED  ${n}. ${what}\n        ${more}`); } catch (e) { process.exitCode = 1; console.log(`FAILED  ${n}. ${what}\n        ${e.stack.split('\n').slice(0, 3).join(' ')}`); } };

  // Each item has a family of its own, so they can run at the same time.
  await Promise.all([
    item(1, 'Placement', async () => {
      const f = await family('One'), said = await f.qa((qa) => qa.placement());
      await f.qa((qa) => qa.until(() => !document.querySelector('#result .wait'), 'the save')); await f.page.waitForTimeout(300); if (await f.page.locator('#cheer[open]').count()) await f.page.locator('[data-rd=cheered]').click();
      await f.page.evaluate(() => { location.hash = '#/challenges'; }); await f.page.locator('[data-rd=level0]').click(); await f.page.locator('[data-rd=quick]').click(); await f.page.locator('[data-rd=start]').click(); await f.page.locator('#track').waitFor(); assert(await f.page.evaluate(() => !!state().race));
      assert.deepEqual(await f.qa((qa) => qa.play()), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); assert.equal(await f.page.locator('.brainsum').count(), 0); assert.deepEqual(f.errors, []); return `${said}. A race has 10 maths questions and no puzzles`;
    }),
    item(2, 'Accuracy isolation', async () => {
      const f = await family('Two'), said = await f.qa((qa) => qa.accuracy()); await f.page.locator('#result .xp b').waitFor();
      assert.equal(sql(`select string_agg(correct_count || '/' || total_questions, ' ' order by correct_count) from score_events where learner_id = '${f.id}'`), '0/10 10/10'); assert.equal(sql(`select best_percent from learner_progress where learner_id = '${f.id}' and topic_id = 'y3-money'`), '100');
      await f.page.waitForTimeout(400); if (await f.page.locator('#cheer[open]').count()) await f.page.locator('[data-rd=cheered]').click(); await f.page.locator('#app [data-topics]').last().click(); await f.page.locator('#app [data-home]').first().click(); await f.page.locator('.planks [data-grown]').click(); await f.page.locator('[data-acc=unlock],#grownaccount .mykids').first().waitFor(); if (await f.page.locator('[data-acc=unlock]').count()) { await f.page.locator('[data-acc=unlock]').click(); await f.page.fill('[data-form=gate] [name=password]', PASS); await f.page.locator('[data-form=gate] .btn').click(); } await f.page.locator('#grownaccount .mykids').waitFor(); await f.page.evaluate(() => photo('grown-ups'));
      await f.page.locator('#grown summary', { hasText: 'Brain puzzles' }).click(); const view = await f.page.locator('#grown').innerText(); assert.match(view, /never change the maths score/); assert.doesNotMatch(view, /\d+ ?%.*puzzle|\/ 2\b/); assert.deepEqual(f.errors, []); return `${said}. The database says 0/10 and 10/10 too. For Grown-Ups shows no accuracy figure at all, and says puzzles never change the maths score`;
    }),
    item(3, 'Smart Detour isolation', async () => { const f = await family('Three'), said = await f.qa((qa) => qa.detours()); assert.deepEqual(f.errors, []); return said; }),
    item(4, '100 stars a day', async () => {
      const f = await family('Four'), day = () => +sql(`select coalesce(sum((result ->> 'puzzle_stars')::int), 0) from private.rider_rounds where rider_id = '${f.id}'`), badges = [];
      for (let k = 1; k <= 7; k++) {
        // One puzzle in round 1, so the limit is reached in the middle of round 6.
        const round = await f.qa(async (qa, n) => { await qa.open(3, 'y3-money'); const seen = [], look = setInterval(() => { const b = qa.$('.puzzle .brainpill'); if (b && !seen.includes(b.innerText)) seen.push(b.innerText); }, 0), came = await qa.play({ solved: [true, n > 1], hold: { checkpoint: n === 7 ? 'after-100-break' : 'x', final: n === 7 ? 'after-100-final' : 'x' } }); clearInterval(look); await qa.until(() => qa.$('#brainstars') && !/…/.test(qa.$('#brainstars').textContent), 'the stars'); return { came, stars: qa.totals()[2], pills: seen }; }, k);
        assert.deepEqual(round.came, [1, 2, 3, 4, 5, 'checkpoint', 6, 7, 8, 9, 10, 'final']); badges.push(round); assert.equal(day(), [10, 30, 50, 70, 90, 100, 100][k - 1], `after round ${k}`); assert.equal(round.stars, ['+10', '+20', '+20', '+20', '+20', '+10', 'All earned today'][k - 1]);
      }
      const total = saved(f.id), shown = async () => (await f.page.locator('.hubpills').innerText()).replace(/\s+/g, ' '); await f.page.reload(); await f.page.locator(':is(.planks,.hubbar) [data-hub=rewards]').waitFor(); await f.page.evaluate(() => { location.hash = '#/rewards'; }); await f.page.waitForFunction((n) => document.querySelector('.hub')?.innerText.replace(/,/g, '').includes(String(n)), total); await f.page.evaluate(() => photo('stars-after-reload')); assert.equal(saved(f.id), total); const words = await shown(); assert(words.replace(/,/g, '').includes(String(total)), words);
      // After the limit, a new round still has its puzzles, Read puzzle, Skip and the reason, and promises no stars.
      await f.ready(); await f.page.evaluate(() => { location.hash = ''; }); await f.qa(async (qa) => { qa.$('#app [data-home]')?.click(); await qa.until(() => qa.$('[data-year]'), 'home'); await qa.open(3, 'y3-money'); let read = 0; const look = setInterval(() => { const b = qa.$('.puzzle [data-say]'); if (b) { read++; qa.must(!/Bonus Stars/.test(qa.$('.puzzle .brainpill').innerText), 'stars are still promised'); } }, 0); qa.same(await qa.play({ solved: [true, 'skip'], hold: { checkpoint: 'x', final: 'x' } }), qa.usual, 'the round after the limit'); clearInterval(look); qa.must(read, 'no Read puzzle'); }); await f.page.waitForFunction(() => !document.querySelector('#result .wait')); assert.equal(day(), 100);
      // The trophies can only be changed by the server.
      const db = supabase.createClient(env.API_URL, env.PUBLISHABLE_KEY, { auth: { persistSession: false } }); assert(!(await db.auth.signInWithPassword({ email: f.email, password: PASS })).error); for (const patch of [{ total_trophies: 999 }, { total_stars: 999 }]) { const { error } = await db.from('rider_profiles').update(patch).eq('id', f.id); assert(error, 'a signed-in family can change its own totals'); } assert.equal(sql(`select total_trophies from rider_profiles where id = '${f.id}'`), '0');
      const nine = execFileSync('bash', ['-c', `psql "${DB}" -X -v ON_ERROR_STOP=1 -f "${path.join(root, 'supabase/verify/competition_master.sql')}" 2>&1`], { encoding: 'utf8' }); assert.match(nine, /PASS \[Test 9\]/); assert.match(nine, /ALL 9 TESTS PASSED/); assert.deepEqual(f.errors, []); return `Stopped at exactly 100 in the middle of round 6. Rounds 7 and 8 still had both puzzles and gave no stars. After a reload the app and the database both say ${total}. Test 9 still blocks changing trophies`;
    }),
    item(5, 'Look and voice', async () => {
      const f = await family('Five'), sizes = [[320, 568], [360, 640], [390, 844], [430, 932], [820, 1180], [1280, 720], [1440, 900]]; await f.qa(async (qa) => { await qa.open(3, 'y3-money'); qa.toPuzzle(); }); let n = 0;
      for (const [width, height] of sizes) { await f.page.setViewportSize({ width, height }); n += parseInt(await f.qa((qa, at) => qa.looks(at), `${width}x${height}`), 10); }
      const heard = await f.page.evaluate(async () => { const got = []; speechSynthesis.speak = (u) => got.push([u.text, u.lang]); const words = await qa.voice(); return [got[0], Sound.words(words, 3)]; }); assert.deepEqual(heard[0], [heard[1], 'en-GB']); assert.deepEqual(f.errors, []); return `${n} puzzles of every kind and year at ${sizes.length} sizes, 320 wide to a laptop: one card, nothing overlaps, Skip is whole, gold square and mirror label present. Read puzzle sends the right words to the voice`;
    }),
  ]);
  // The off switch: the puzzles go, and everything else stays.
  await item('+', 'Off switch', async () => {
    const f = await family('Six'), remembered = (v) => f.page.waitForFunction((x) => localStorage.getItem('hopscotch-maths-puzzles') === x, v), plain = [1, 2, 3, 'detour', 4, 5, 6, 7, 8, 9, 10];
    try {
      file('supabase/switches/puzzles-off.sql'); file('supabase/migrations/010_brain_puzzles.sql'); file('supabase/migrations/015_admin_system.sql'); assert.equal(sql('select public.puzzles_on()'), 'f', 'running 010 again turned the puzzles on');
      // The app only comes back to the front. It is not opened again.
      await f.page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await remembered('false'); assert.deepEqual(await f.qa(async (qa) => { await qa.open(3, 'y3-money'); return qa.play({ miss: [2, 3], detour: 'finish' }); }), plain); assert.equal(await f.page.locator('.brainsum').count(), 0); await f.page.locator('#result .xp b').waitFor(); assert.equal(sql(`select correct_count from score_events where learner_id = '${f.id}'`), '8');
      // A device that has not heard yet still asks for stars, and gets none.
      const before = saved(f.id); await f.page.route('**/rpc/puzzles_on', (r) => r.abort()); await f.page.evaluate(() => localStorage.removeItem('hopscotch-maths-puzzles')); assert.deepEqual(await f.qa(async (qa) => { await qa.open(3, 'y3-money'); return qa.play(); }), [1, 2, 3, 4, 5, 'checkpoint', 6, 7, 8, 9, 10, 'final']); await f.page.locator('#result .xp b').waitFor(); assert.equal(await f.page.locator('#brainstars').innerText(), '+0'); assert(saved(f.id) - before <= 25); assert.equal(sql(`select count(*) from private.rider_rounds where rider_id = '${f.id}' and (result ->> 'puzzle_stars')::int > 0`), '0');
      await f.page.unroute('**/rpc/puzzles_on');
    } finally { file('supabase/switches/puzzles-on.sql'); }
    await f.page.reload(); await remembered('true'); await f.page.locator(':is(.planks,.hubbar) [data-hub=rewards]').waitFor(); await f.ready(); assert.deepEqual(await f.qa(async (qa) => { await qa.open(3, 'y3-money'); return qa.play(); }), [1, 2, 3, 4, 5, 'checkpoint', 6, 7, 8, 9, 10, 'final']);
    await f.page.addInitScript(() => { let c; Object.defineProperty(window, 'MathsConfig', { get: () => c, set: (v) => { c = { ...v, brainPuzzles: false }; } }); }); await f.page.reload(); await f.page.locator(':is(.planks,.hubbar) [data-hub=rewards]').waitFor(); await f.ready(); assert.deepEqual(await f.qa(async (qa) => { await qa.open(3, 'y3-money'); return qa.play(); }), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); assert.deepEqual(f.errors, []);
    return 'Off in the database: the open app stops the puzzles at the next round, the detour and the score go on, and no puzzle stars are given. Running 010 again leaves it off. On brings them back. The config.js flag works too';
  });
  for (const id of made) sql(`delete from auth.users where id = '${id}'`); await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
