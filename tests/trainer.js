// Plays the Times Tables Trainer in a real browser against a real local Supabase. The page's clock is a pretend one, so it takes seconds.
// Needs Playwright and "npx supabase start". Run: node tests/trainer.js [folder for pictures]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), OUT = process.argv[2], DB = 'postgresql://postgres:postgres@127.0.0.1:55322/postgres', bin = process.env.SUPABASE_BIN;
const env = JSON.parse(execFileSync(bin || 'npx', [...(bin ? [] : ['supabase']), 'status', '-o', 'json'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })), sql = (q) => execFileSync('psql', [DB, '-qtAX', '-v', 'ON_ERROR_STOP=1', '-c', q], { encoding: 'utf8' }).trim();
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' }, SIZES = [[360, 640], [390, 844], [820, 1180], [1440, 900]], PASS = 'correct horse 9', email = `tables-${Date.now().toString(36)}@example.com`;

(async () => {
  const server = http.createServer((q, r) => { const f = q.url.split('?')[0].replace(/^\/$/, '/index.html'); if (f === '/config.js') return r.writeHead(200, { 'content-type': 'text/javascript' }).end(`window.MathsConfig=${JSON.stringify({ supabaseUrl: env.API_URL, supabaseKey: env.PUBLISHABLE_KEY })}`); fs.readFile(path.join(root, path.normalize(f)), (e, d) => (e ? r.writeHead(f === '/favicon.ico' ? 204 : 404).end() : r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/plain' }).end(d))); });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch(), errors = [], faults = new Set(), step = (s) => console.log('  ok  ' + s);
  const { id: parent } = await (await fetch(`${env.API_URL}/auth/v1/admin/users`, { method: 'POST', headers: { apikey: env.SECRET_KEY, authorization: `Bearer ${env.SECRET_KEY}`, 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASS, email_confirm: true }) })).json();
  const id = sql(`insert into learner_profiles (parent_id, display_name, year_group, mascot_id) values ('${parent}', 'Ana', 4, 'fox') returning id`), context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', deviceScaleFactor: 2 }), page = await context.newPage(); page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript(() => { window.claude = { hot: { snapshot: (f) => { window.state = f; }, data: null } }; });
  const look = async (name) => {
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      for (const f of await page.evaluate(() => {
        const bad = [], area = document.getElementById('app'); if (document.documentElement.scrollWidth > innerWidth) bad.push('sideways scroll');
        for (const b of area.querySelectorAll('button')) { if (!b.offsetParent) continue; const r = b.getBoundingClientRect(), n = b.textContent.trim().slice(0, 24); if (r.height < 43.5 || r.width < 43.5) bad.push(`small "${n}"`); if (b.scrollWidth > b.clientWidth + 1 && !b.matches('.bell') && !b.querySelector('.ribbon')) bad.push(`cut off "${n}"`); if (!b.closest('.planks') && (r.left < -0.5 || r.right > innerWidth + 0.5)) bad.push(`off screen "${n}"`); }
        const m = area.textContent.match(/undefined|NaN|null|\[object/); if (m) bad.push(`stray text ${m[0]}`); return bad;
      })) faults.add(`${name} ${width}x${height}: ${f}`);
      if (OUT && (width === 390 || width === 1440)) { fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, `${name}-${width}.png`) }); }
    }
    await page.setViewportSize({ width: 390, height: 844 });
  };
  const text = (s) => page.locator(s).innerText(), until = async (f, what) => { for (let i = 0; i < 80; i++) { if (await f()) return; await new Promise((r) => setTimeout(r, 100)); } assert.fail(what); };
  const rows = (where = 'true') => +sql(`select count(*) from fact_attempts where rider_id = '${id}' and ${where}`), wait = (ms) => page.clock.runFor(ms), type = (v) => page.evaluate((n) => { for (const c of String(n)) document.querySelector(`[data-k="${c}"]`).click(); }, v), enter = () => page.locator('[data-k=go]').click();
  const sum = async () => (await text('#ttboard h2')).split(' = ')[0].split(' × ').map(Number), times = async () => (await sum()).reduce((a, b) => a * b), start = (mode) => page.locator(`[data-tt=start][data-mode=${mode}]`).click();
  const score = () => sql(`select l.total_xp, l.total_stars, l.current_streak, l.skills, r.total_stars, r.total_trophies, r.streak_freezes, (select count(*) from score_events where learner_id = l.id) from learner_profiles l join rider_profiles r on r.id = l.id where l.id = '${id}'`);
  let calls = 0; page.on('request', (r) => { if (/record_mtc_run_attempts/.test(r.url()) && r.method() === 'POST') calls++; });
  const signIn = async () => { await page.goto(url); await page.locator('.invite [data-acc=up]').click(); await page.locator('#accounts [data-acc=in]').click(); await page.fill('[name=email]', email); await page.fill('[name=password]', PASS); await page.locator('[data-form=in] .btn').click(); await page.locator(':is(.planks,.hubbar) [data-hub=rewards]').waitFor(); };
  try {
    await page.clock.install({ time: Date.now() }); await signIn(); const freeze = async () => page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000)); await freeze(); const before = score(); await look('home');
    await page.locator('[data-year="4"]').first().click(); await page.locator('.ttopen').click(); await page.locator('.ttmodes').waitFor(); assert.equal(await page.evaluate(() => location.hash), '#/trainer'); assert(await page.locator('[data-mode=weak_tables]').isDisabled()); await look('menu'); step('the button on the Year 4 page opens the trainer, and Weak Tables waits for a first run');

    // A whole check. 1 to 18 fast, 19 to 21 slow, 22 wrong, 23 no answer, 24 the right answer typed but not entered, 25 nearly out of time.
    await start('mtc_check'); assert.match(await text('#ttboard h2'), /Get ready/); await wait(3100); const asked = [];
    for (let i = 1; i <= 25; i++) {
      assert.equal(await text('#ttcount'), `Question ${i} of 25`); const n = await times(); asked.push((await sum()).sort((a, b) => a - b).join('x'));
      if (i === 3) await look('check'); if (i <= 18) { await wait(1000); await type(n); await enter(); } else if (i <= 21) { await wait(4000); await type(n); await enter(); } else if (i === 22) { await type(n + 1); await enter(); assert.match(await text('.ttsay'), new RegExp(`= ${n}`)); await look('rest'); } else if (i === 23) await wait(6100); else if (i === 24) { await type(n); await wait(6100); } else { await wait(5000); await type(n); await enter(); }
      if (i < 25) { assert(await page.locator('[data-k=go]').isDisabled()); await wait(3100); }
    }
    await page.locator('.heat').waitFor(); assert.equal(new Set(asked).size, 25); assert.match(await text('.ttend h1 + p'), /23 of 25 right, and 18 in under 3 seconds/); await look('results');
    await until(() => rows() === 25, 'the run was not saved'); assert.equal(calls, 1); assert.deepEqual([rows("mode = 'mtc_check'"), rows('correct'), rows('not correct and response_ms = 6000'), rows('response_ms < 3000 and correct')], [25, 23, 1, 18]); step('a Year 4 Check asks 25 different facts with 6 seconds each, and saves them in one call');
    await until(() => sql(`select count(*) from repair_garage_items where rider_id = '${id}'`) === '2', 'two facts for the Pit Stop'); assert.match(await text('.ttend'), /Pit Stop tomorrow/); assert.equal(score(), before); step('the two missed facts go to the Pit Stop, and no score, star, trophy or streak moves');

    await page.locator('[data-tt=start][data-mode=weak_tables]').click(); const weak = []; for (let i = 0; i < 10; i++) { weak.push((await sum()).sort((a, b) => a - b).join('x')); await wait(8000); await type(await times()); await enter(); assert.match(await text('.ttsay'), /Yes!/); if (!i) await look('told'); await page.locator('[data-tt=next]').click(); }
    assert(asked.slice(18).every((k) => weak.includes(k)), 'the weak facts were not asked'); await until(() => rows("mode = 'mtc_calm'") === 10, 'weak run'); step('Weak Tables asks the slow and missed facts, with no clock');
    assert.equal(sql(`select count(*) <= 5 from repair_garage_items where rider_id = '${id}' and status = 'pending'`), 't');

    // Turning off the clock half way: the same run goes on, and each answer keeps its own kind.
    await page.locator('[data-tt=menu]').click(); await start('mtc_check'); await wait(3100); for (let i = 0; i < 2; i++) { await wait(500); await type(await times()); await enter(); await wait(3100); }
    await page.locator('[data-tt=calm]').click(); await wait(20000); assert.equal(await text('#ttcount'), 'Question 3 of 25'); assert.equal(await page.locator('.ttclock').count(), 0); await look('calm');
    for (let i = 2; i < 25; i++) { await type(await times()); await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); } await page.locator('.heat').waitFor(); await until(() => rows("mode = 'mtc_calm'") === 33 && rows("mode = 'mtc_check'") === 27, 'both parts'); step('“Turn off the clock” changes a check into calm practice, also from the keyboard');

    // A sprint while offline, longer than one call may be. The first answer from the server gets lost on the way back.
    await page.locator('[data-tt=menu]').click(); await context.setOffline(true); await start('sprint'); await wait(3100); for (let i = 0; i < 30; i++) { await wait(1500); await type(await times()); await enter(); } assert.equal(await text('#ttcount'), '30 right'); await look('sprint'); await wait(15500); await page.locator('.heat').waitFor();
    await page.locator('#ttsaved', { hasText: 'offline' }).waitFor(); assert.equal(rows("mode = 'sprint'"), 0); let lost = 0; await page.route('**/rpc/record_mtc_run_attempts', async (r) => { if (r.request().method() === 'POST' && !lost++) { await r.fetch(); return r.abort(); } return r.continue(); });
    await context.setOffline(false); await until(() => lost > 0, 'sent'); await page.evaluate(() => Outbox.flush()); await page.evaluate(() => Outbox.flush()); await until(() => rows("mode = 'sprint'") === 30, 'the sprint was not saved'); assert(lost >= 3); assert.equal(rows("mode = 'sprint'"), 30); await page.unroute('**/rpc/record_mtc_run_attempts'); step('a 60 second sprint played offline is sent later, in two parts, and counts once even when an answer gets lost');

    // The home page's quick buttons use these two addresses.
    await page.locator('[data-tt=menu]').click(); await page.evaluate(() => { location.hash = '#/trainer/check?calm=1'; }); await page.locator('#ttcount').waitFor(); assert.equal(await page.locator('.ttclock').count(), 0); assert.equal(await page.evaluate(() => location.hash), '#/trainer');
    await page.evaluate(() => { location.hash = '#/trainer/check?calm=0'; }); await page.locator('#askyes').click(); await until(async () => /Get ready/.test(await text('#ttboard')), 'Get ready'); step('the addresses for a check and for calm practice start them');
    await page.locator('.top [data-home]').click(); if (await page.locator('#ask[open]').count()) await page.locator('#askyes').click(); await page.locator('.bands').waitFor(); await page.evaluate(() => { location.hash = '#/trainer'; }); await page.locator('.ttmodes').waitFor();

    // Leaving, and the clock behind a dialog.
    await start('mtc_check'); await wait(3100); await page.goBack(); await page.locator('#ask[open]').waitFor(); await wait(20000); await page.locator('#askno').click(); assert.equal(await text('#ttcount'), 'Question 1 of 25'); await wait(500); assert.equal(await text('#ttcount'), 'Question 1 of 25'); step('the back button asks first, and the clock stands still meanwhile');
    await page.locator('.top [data-home]').click(); await page.locator('#askyes').click(); await page.locator('.bands').waitFor(); assert.equal(score(), before);
    await page.clock.resume(); await page.evaluate(() => localStorage.clear()); await signIn(); await page.evaluate(() => { location.hash = '#/trainer'; }); await page.locator('[data-mode=weak_tables]:not(:disabled)').waitFor(); step('another device gets the weak facts from the account');
    assert.deepEqual(errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|ERR_FAILED/.test(e)), []);
  } catch (e) { console.error(e.message.slice(0, 1200), errors); if (OUT) await page.screenshot({ path: path.join(OUT, 'failed.png') }).catch(() => {}); process.exitCode = 1; }
  sql(`delete from auth.users where email = '${email}'`);
  if (faults.size) { console.log(`${faults.size} layout faults`); faults.forEach((f) => console.log('  ' + f)); process.exitCode = 1; } else console.log('0 layout faults');
  await browser.close(); server.close();
})();
