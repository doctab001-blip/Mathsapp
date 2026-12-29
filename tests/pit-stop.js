// Plays the hint bulb and the Pit Stop in a real browser against a real local Supabase.
// Needs Playwright and "npx supabase start". Run: node tests/pit-stop.js [folder for pictures]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), OUT = process.argv[2], DB = 'postgresql://postgres:postgres@127.0.0.1:55322/postgres', bin = process.env.SUPABASE_BIN;
const env = JSON.parse(execFileSync(bin || 'npx', [...(bin ? [] : ['supabase']), 'status', '-o', 'json'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })), sql = (q) => execFileSync('psql', [DB, '-qtAX', '-v', 'ON_ERROR_STOP=1', '-c', q], { encoding: 'utf8' }).trim();
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' }, SIZES = [[360, 640], [390, 844], [820, 1180], [1440, 900]], PASS = 'correct horse 9', email = `pit-${Date.now().toString(36)}@example.com`;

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
  // Answers one question. wrong is how many wrong tries come first.
  const reply = (wrong = 0) => page.evaluate((w) => {
    const app = document.getElementById('app'), $ = (s) => app.querySelector(s), s = window.state(), q = s.qs[s.i], put = (v) => { if (q.options) return app.querySelectorAll('.opts button')[q.options.indexOf(v)].click(); for (const c of String(v).replace(/,/g, '')) $(`[data-key="${c}"]`).click(); $('[data-key=go]').click(); };
    const bad = q.options ? q.options.filter((o) => o !== q.answer) : ['98765', '98764']; for (let k = 0; k < w && !$('[data-next]'); k++) put(bad[k]); if (!$('[data-next]')) put(q.answer); $('[data-next]').click(); while ($('.puzzle')) $('[data-brain=next]') ? $('[data-brain=next]').click() : $('[data-pick]').click();
  }, wrong);
  const start = async (topic, level) => { await page.locator('[data-year="4"]').click(); await page.locator(`[data-topic="${topic}"]`).click(); await page.locator(`[data-level="${level}"]`).click(); await page.locator('#track').waitFor(); };
  const text = (s) => page.locator(s).innerText(), rows = () => +sql(`select count(*) from repair_garage_items where rider_id = '${id}' and status = 'pending'`), until = async (f, what) => { for (let i = 0; i < 60; i++) { if (await f()) return; await page.waitForTimeout(100); } assert.fail(what); };
  const allDue = () => sql(`update repair_garage_items set next_review_at = now() - interval '1 minute' where rider_id = '${id}'`);
  try {
    await page.goto(url); await page.locator('.invite [data-acc=up]').click(); await page.locator('#accounts [data-acc=in]').click(); await page.fill('[name=email]', email); await page.fill('[name=password]', PASS); await page.locator('[data-form=in] .btn').click(); await page.locator(':is(.planks,.hubbar) [data-hub=rewards]').waitFor();
    assert.equal(await page.locator('[data-pit]').count(), 0); step('with nothing to fix, there is no banner');

    // The bulb, on two of ten questions. Opening the same one again costs nothing more.
    await start('y4-area', 1); assert.equal(await page.locator('[data-hint]').getAttribute('aria-expanded'), 'false'); await look('question');
    await page.locator('[data-hint]').click(); await page.locator('#hint svg').waitFor(); assert.match(await text('#hint'), /2 XP/); await look('hint'); await page.locator('[data-hint]').click(); assert.equal(await page.locator('#hint').count(), 0); await page.locator('[data-hint]').click();
    await reply(); assert.equal(await page.locator('#hint').count(), 0); await page.locator('[data-hint]').click(); for (let i = 0; i < 9; i++) await reply();
    await page.locator('#result .xp b').waitFor(); assert.equal(await text('#result .xp b'), '+246 XP'); assert.match(await text('#result'), /4 XP less for using hints/); assert.match(await text('.stars1'), /\+15/); assert.equal(await page.locator('.got .star').count(), 3);
    assert.equal(sql(`select total_xp || ',' || weekly_xp from learner_profiles where id = '${id}'`), '246,246'); step('the bulb opens and closes, takes 2 XP for each question, and leaves the stars');
    if (await page.locator('#cheer[open]').count()) await page.locator('[data-rd=cheered]').click();

    // Seven misses: only 5 wait.
    await page.locator('.end [data-topics]').click(); await page.locator('[data-topic="y4-tables"]').click(); await page.locator('[data-level="0"]').click(); await page.locator('#track').waitFor();
    for (let i = 0; i < 10; i++) await reply(i < 4 ? 2 : i < 7 ? 1 : 0); await until(() => rows() === 5, 'five rows'); await page.locator('#result .xp b').waitFor(); assert.match(await text('#result .xp b'), /30 XP/);
    await page.goto(url); await page.locator(':is(.planks,.hubbar) [data-hub=rewards]').waitFor(); await page.waitForTimeout(400); assert.equal(await page.locator('[data-pit]').count(), 0); step('missed questions are saved quietly, 5 at most, and do not come back the same day');

    // A day later.
    allDue(); await page.goto(url); await page.locator('[data-pit]').waitFor(); assert.match(await text('[data-pit]'), /Pit Stop Ready!\s*Fix 2 tricky questions for \+15 Bonus Stars/); await look('banner-home');
    await page.locator('[data-year="4"]').click(); await page.locator('[data-pit]').waitFor(); await look('banner-topics');
    const was = +sql(`select total_stars from rider_profiles where id = '${id}'`), xp = sql(`select total_xp from learner_profiles where id = '${id}'`); await page.locator('[data-pit]').click(); await page.locator('#track').waitFor(); assert.equal(await page.evaluate(() => window.state().qs.length), 5); assert.match(await text('.against'), /Fix-It/); await page.locator('[data-hint]').click(); assert(!/XP/.test(await text('#hint'))); await look('fix-it');
    for (const w of [0, 0, 1, 0, 2]) await reply(w); await page.locator('#pitresult .stars1').waitFor(); assert.match(await text('#pitresult'), /You fixed 3 of 5\. The other 2 come back in 2 days\.[\s\S]*\+15/); await look('fixed');
    assert.equal(+sql(`select total_stars from rider_profiles where id = '${id}'`), was + 15); assert.equal(sql(`select total_xp from learner_profiles where id = '${id}'`), xp); assert.equal(rows(), 2); assert.equal(sql(`select min(miss_count) || ',' || bool_and(next_review_at > now() + interval '47 hours') from repair_garage_items where rider_id = '${id}' and status = 'pending'`), '2,true');
    if (await page.locator('#cheer[open]').count()) await page.locator('[data-rd=cheered]').click();
    await page.locator('.end [data-home]').click(); assert.equal(await page.locator('[data-pit]').count(), 0); step('the Fix-It round fixes, brings wrong ones back in 2 days, and gives 15 stars');

    // The same day again: no second bonus is promised.
    allDue(); await page.goto(url); await page.locator('[data-pit]').waitFor(); assert(!/Bonus/.test(await text('[data-pit]')));
    // Its own address, and an answer given while offline.
    await page.goto('about:blank'); await page.goto(url + '#/pit-stop'); await page.locator('.against', { hasText: 'Fix-It' }).waitFor(); await context.setOffline(true); await reply(); await reply(); await page.locator('#pitresult', { hasText: 'offline' }).waitFor(); await context.setOffline(false); await until(() => rows() === 0, 'sent once back online'); step('#/pit-stop opens it, and answers given offline are sent later');

    // A database without migration 007: rounds still work, even with a hint.
    await page.route('**/rpc/*', (r) => (/my_garage|save_missed|answer_repair|with_(hints|puzzles)/.test(r.request().url()) ? r.fulfill({ status: 404, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"code":"PGRST202","message":"not found"}' }) : r.continue()));
    await page.goto('about:blank'); await page.goto(url); await page.locator(':is(.planks,.hubbar) [data-hub=rewards]').waitFor(); await start('y4-round', 1); await page.locator('[data-hint]').click(); for (let i = 0; i < 10; i++) await reply(i < 1 ? 2 : 0); await page.locator('#result .xp b').waitFor(); assert.equal(await text('#result .xp b'), '+180 XP'); step('before the database is updated, a round still counts as it always did');
    assert.deepEqual(errors.filter((e) => !/status of 404|ERR_INTERNET_DISCONNECTED/.test(e)), []);
  } catch (e) { console.error(e.message.slice(0, 1200), errors); if (OUT) await page.screenshot({ path: path.join(OUT, 'failed.png') }).catch(() => {}); process.exitCode = 1; }
  sql(`delete from auth.users where email = '${email}'`);
  if (faults.size) { console.log(`${faults.size} layout faults`); faults.forEach((f) => console.log('  ' + f)); process.exitCode = 1; } else console.log('0 layout faults');
  await browser.close(); server.close();
})();
