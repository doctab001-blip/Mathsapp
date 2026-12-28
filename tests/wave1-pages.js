// Plays the Starting Check and opens the parent progress page in a real browser against a real local Supabase.
// Needs Playwright and "npx supabase start". Run: node tests/wave1-pages.js [folder for pictures]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), OUT = process.argv[2], DB = 'postgresql://postgres:postgres@127.0.0.1:55322/postgres', bin = process.env.SUPABASE_BIN;
const env = JSON.parse(execFileSync(bin || 'npx', [...(bin ? [] : ['supabase']), 'status', '-o', 'json'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })), sql = (q) => execFileSync('psql', [DB, '-qtAX', '-v', 'ON_ERROR_STOP=1', '-c', q], { encoding: 'utf8' }).trim();
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' }, SIZES = [[360, 640], [390, 844], [820, 1180], [1440, 900]], PASS = 'correct horse 9', email = `pages-${Date.now().toString(36)}@example.com`;

(async () => {
  const server = http.createServer((q, r) => { const f = q.url.split('?')[0].replace(/^\/$/, '/index.html'); if (f === '/config.js') return r.writeHead(200, { 'content-type': 'text/javascript' }).end(`window.MathsConfig=${JSON.stringify({ supabaseUrl: env.API_URL, supabaseKey: env.PUBLISHABLE_KEY })}`); fs.readFile(path.join(root, path.normalize(f)), (e, d) => (e ? r.writeHead(f === '/favicon.ico' ? 204 : 404).end() : r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/plain' }).end(d))); });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch(), errors = [], faults = new Set(), step = (s) => console.log('  ok  ' + s);
  const { id: parent } = await (await fetch(`${env.API_URL}/auth/v1/admin/users`, { method: 'POST', headers: { apikey: env.SECRET_KEY, authorization: `Bearer ${env.SECRET_KEY}`, 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASS, email_confirm: true }) })).json();
  const child = (name, year) => sql(`insert into learner_profiles (parent_id, display_name, year_group, mascot_id) values ('${parent}', '${name}', ${year}, 'fox') returning id`), ana = child('Ana', 4), ben = child('Ben', 2);
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', deviceScaleFactor: 2 }), page = await context.newPage(); page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const look = async (name) => {
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      for (const f of await page.evaluate(() => {
        const bad = [], area = document.querySelector('dialog[open]') || document.getElementById('app'); if (document.documentElement.scrollWidth > innerWidth) bad.push('sideways scroll');
        for (const b of area.querySelectorAll('button')) { if (!b.offsetParent) continue; const r = b.getBoundingClientRect(), n = b.textContent.trim().slice(0, 24); if (r.height < 43.5 || r.width < 43.5) bad.push(`small "${n}"`); if (b.scrollWidth > b.clientWidth + 1 && !b.matches('.bell') && !b.querySelector('.ribbon')) bad.push(`cut off "${n}"`); if (r.left < -0.5 || r.right > innerWidth + 0.5) bad.push(`off screen "${n}"`); }
        const m = area.textContent.match(/undefined|NaN|null|\[object/); if (m) bad.push(`stray text ${m[0]}`); return bad;
      })) faults.add(`${name} ${width}x${height}: ${f}`);
      if (OUT && (width === 390 || width === 1440)) { fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, `${name}-${width}.png`), fullPage: true }); }
    }
    await page.setViewportSize({ width: 390, height: 844 });
  };
  const text = (s) => page.locator(s).innerText(), until = async (f, what) => { for (let i = 0; i < 80; i++) { if (await f()) return; await new Promise((r) => setTimeout(r, 100)); } assert.fail(what); }, to = (h) => page.evaluate((x) => { location.hash = x; }, h);
  // Answers what is on the screen: right up to Year real, and no() after that.
  const reply = (real, how) => page.evaluate(([r, h]) => { const words = (s) => s.replace(/\s/g, ''), app = document.getElementById('app'), opts = [...app.querySelectorAll('[data-sc=opt]')], shown = opts.map((b) => words(b.lastChild.textContent)).sort().join('|'), title = words(app.querySelector('#board h2').textContent);
    const q = PlacementCheck.QUESTIONS.find((x) => words(x.prompt) === title) || PlacementCheck.QUESTIONS.find((x) => x.options.map(words).sort().join('|') === shown); if (q.yearLevel > r && h === 'unsure') return app.querySelector('[data-sc=unsure]').click();
    opts.find((b) => (words(b.lastChild.textContent) === words(q.correctAnswer)) === (q.yearLevel <= r)).click(); }, [real, how]);
  const score = () => sql(`select l.total_xp, l.total_stars, l.year_group, r.total_stars, r.total_trophies, (select count(*) from score_events where learner_id = l.id) from learner_profiles l join rider_profiles r on r.id = l.id where l.id = '${ana}'`), checks = (cols, id = ana) => sql(`select ${cols} from placement_checks where rider_id = '${id}' order by completed_at`);
  try {
    // Without an account.
    await page.goto(url + '#/starting-check'); await page.locator('[data-sc=start]').waitFor(); await look('check-intro'); await page.locator('.sc [data-home]').click(); await page.locator('.bands').waitFor(); step('the Starting Check opens from its address, and can be skipped');
    await to('#/parent-progress'); await page.locator('#grown[open]').waitFor(); assert.equal(await page.locator('.pp').count(), 0); step('the progress page stays shut when nobody is signed in');
    await page.goto('about:blank'); await page.goto(url); await page.locator('.invite [data-acc=up]').click(); await page.locator('#accounts [data-acc=in]').click(); await page.fill('[name=email]', email); await page.fill('[name=password]', PASS); await page.locator('[data-form=in] .btn').click();
    await page.locator('.hubbar [data-hub=rewards], #accounts [data-kid], #accounts [data-acc=choose]').first().waitFor(); if (!(await page.locator('.hubbar [data-hub=rewards]').count())) await page.locator('#accounts button', { hasText: 'Ana' }).first().click(); await page.locator('.hubbar [data-hub=rewards]').waitFor(); if (await page.locator('#accounts[open]').count()) await page.locator('#accounts button', { hasText: 'Ana' }).first().click();
    const before = score();

    await to('#/starting-check'); await page.locator('[data-y="4"]').click(); assert.equal(await page.locator('[data-y="4"]').getAttribute('aria-pressed'), 'true'); await page.locator('[data-sc=start]').click(); await look('check-question'); let n = 0;
    while (await page.locator('[data-sc=unsure]').count()) { if (n === 2) { await page.goBack(); await page.locator('#ask[open]').waitFor(); await page.locator('#askno').click(); } await reply(5, 'unsure'); n++; assert(!/wrong|incorrect|score|fail|pass\b|IQ/i.test(await text('#app'))); }
    assert(n >= 8 && n <= 12, `${n} questions`); assert(!/wrong|score|fail|%|IQ/i.test(await page.locator('.sc').evaluate((e) => { const c = e.cloneNode(true); c.querySelectorAll('svg').forEach((x) => x.remove()); return c.textContent; })), 'a mark on the result'); /* some topic pictures have a % in them */ assert.equal(await page.locator('.starters button').count(), 3); await look('check-result');
    await until(() => checks('questions_asked') === String(n), 'the check was not saved'); const year = +checks('recommended_year'); assert(Math.abs(year - 5) <= 1); assert.equal(checks('accepted_year'), ''); assert.match(await text('.sc h1'), new RegExp(`Year ${year}`)); step('8 to 12 questions give a year, a track and 3 topics, with no marks, and are saved');
    await page.locator('[data-y="6"]').click(); await page.locator('[data-sc=accept]').click(); await until(() => checks('accepted_year') === '6', 'the chosen year was not saved'); assert.match(await text('#app h1'), /Year 6/); assert.equal(score(), before); step('another year can be chosen, that year opens, and no star, XP, trophy or school year moves');

    // Offline, with the keyboard. Both parts are sent later, in order and once.
    await page.locator('.top [data-home]').first().click(); await to('#/starting-check'); await page.locator('[data-sc=start]').click(); await context.setOffline(true); await page.keyboard.press('1'); while (await page.locator('[data-sc=unsure]').count()) await page.keyboard.press('5'); await page.locator('[data-sc=topic]').first().click(); await page.locator('[data-level]').first().waitFor(); assert.equal(+sql(`select count(*) from placement_checks where rider_id = '${ana}'`), 1);
    await context.setOffline(false); await page.evaluate(() => Outbox.flush()); await page.evaluate(() => Outbox.flush()); await until(() => sql(`select count(*), count(accepted_year) from placement_checks where rider_id = '${ana}'`) === '2|2', 'the offline check'); step('a check done offline is sent later, once');

    // A real detour in a real round: offered after two misses, then finished.
    await page.goto('about:blank'); await page.addInitScript(() => { window.claude = { hot: { snapshot: (f) => { window.state = f; }, data: null } }; }); await page.goto(url); await page.locator('.hubbar [data-hub=rewards]').waitFor(); await page.locator('[data-year="4"]').first().click(); await page.locator('[data-topic="y4-area"]').click(); await page.locator('[data-level="1"]').click();
    const play = (miss) => page.evaluate((w) => { const app = document.getElementById('app'), $ = (s) => app.querySelector(s), s = window.state(), q = s.qs[s.i], put = (v) => { if (q.options) return app.querySelectorAll('.opts button')[q.options.indexOf(v)].click(); for (const c of String(v).replace(/-/g, '−')) app.querySelector(`[data-key="${c}"]`)?.click(); app.querySelector('[data-key=go]')?.click(); }, bad = q.options ? q.options.filter((o) => o !== q.answer) : ['98765', '98764']; for (let k = 0; k < (w ? 2 : 0) && !$('[data-next]'); k++) put(bad[k]); if (!$('[data-next]')) put(q.answer); $('[data-next]').click(); while ($('.puzzle')) $('[data-brain=next], [data-brain]').click(); }, miss);
    await play(true); await play(true); await page.locator('#detour[open]').waitFor(); await until(() => sql(`select count(*) from detour_events where rider_id = '${ana}' and not completed`) === '1', 'the offer was not saved'); await page.waitForTimeout(700); await page.locator('[data-detour=go]').click(); for (let i = 0; i < 3; i++) await play(false); await page.locator('.detourdone').waitFor();
    await until(() => sql(`select topic_slug, completed from detour_events where rider_id = '${ana}'`) === 'y4-area|t', 'the finished detour was not saved'); step('a Smart Detour is noted when it is offered, and again when it is finished');

    // The progress page. The PIN or password comes first.
    const say = (id, topic, right, total) => sql(`insert into score_events (id, learner_id, year_group, topic_id, difficulty, correct_count, total_questions, xp_awarded, stars_awarded, completed_at) select gen_random_uuid(), '${id}', 4, '${topic}', 'easy', ${right}, ${total}, 0, 0, now()`);
    say(ana, 'y4-tables', 9, 10);
    say(ana, 'y4-frac', 5, 10); say(ana, 'y4-area', 8, 10); sql(`insert into fact_attempts (rider_id, factor_a, factor_b, correct, response_ms, mode) select '${ana}', a, b, not (a = 7 and b > 7), 1200 + a * b * 45, 'mtc_check' from generate_series(2, 12) a, generate_series(2, 12) b where a <= b and b <> 11`);
    sql(`insert into private.rider_rounds (round_id, rider_id, result) values (gen_random_uuid(), '${ana}', '{"puzzle_stars": 40}')`); say(ben, 'y2-tables', 3, 6);
    await page.goto('about:blank'); await page.goto(url + '#/parent-progress'); await page.locator('dialog[open] input[type=password], dialog[open] input[inputmode=numeric]').first().waitFor(); assert.equal(await page.locator('.pp').count(), 0); await page.locator('dialog[open] input[type=password]').first().fill(PASS); await page.keyboard.press('Enter');
    await page.locator('.ppnums').waitFor(); const seen = await text('.pp'); await look('progress'); assert.match(seen, /Ana’s progress/); assert.match(seen, /90%/); assert.match(seen, /50%/); assert.match(seen, /1 of 1/); assert.match(seen, /\+40/); assert.match(seen, /7 × 8/); assert.match(seen, /it suggested starting in Year/); step('the page asks for the password first, then shows strengths, needs work, times tables, detours and the last check');
    const playing = await page.evaluate(() => Outbox.kid().id); await page.locator(`[data-pp=kid][data-id="${ben}"]`).click(); await page.locator('.pp h2', { hasText: 'Just getting started' }).waitFor(); assert.match(await text('.pp'), /Ben has answered 6 questions/); assert(!/7 × 8/.test(await text('.pp'))); await look('progress-new'); assert.equal(await page.evaluate(() => Outbox.kid().id), playing); step('the other child shows their own page and a friendly start, and who is playing stays the same');
    await page.locator('.top [data-home]').click(); await to('#/grown-ups'); await page.locator('#grown [data-acc=progress]').click(); await page.locator('.ppnums').waitFor(); await page.locator('[data-pp=check]').click(); await page.locator('[data-sc=start]').waitFor(); step('For Grown-Ups has a button to the page, and the page has one to the Starting Check');
    assert.deepEqual(errors.filter((e) => !/ERR_INTERNET_DISCONNECTED/.test(e)), []);
  } catch (e) { console.error(e.message.slice(0, 1200), e.stack.match(/wave1-pages.js:\d+/)?.[0], errors); if (OUT) await page.screenshot({ path: path.join(OUT, 'failed2.png') }).catch(() => {}); process.exitCode = 1; }
  sql(`delete from auth.users where email = '${email}'`);
  if (faults.size) { console.log(`${faults.size} layout faults`); faults.forEach((f) => console.log('  ' + f)); process.exitCode = 1; } else console.log('0 layout faults');
  await browser.close(); server.close();
})();
