// Checks the 10 XP for a Smart Detour against a real local Supabase, in the database and on the finish screen.
// Needs Playwright and "npx supabase start". Run: node tests/detour-xp.js [folder for pictures]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), { execFileSync } = require('child_process'), { randomUUID } = require('crypto');
const root = path.join(__dirname, '..'), OUT = process.argv[2], DB = 'postgresql://postgres:postgres@127.0.0.1:55322/postgres', bin = process.env.SUPABASE_BIN;
const env = JSON.parse(execFileSync(bin || 'npx', [...(bin ? [] : ['supabase']), 'status', '-o', 'json'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })), sql = (q) => execFileSync('psql', [DB, '-qtAX', '-v', 'ON_ERROR_STOP=1', '-c', q], { encoding: 'utf8' }).trim();
vm.runInThisContext(fs.readFileSync(path.join(root, 'vendor/supabase.js'), 'utf8') + ';globalThis.supabase=supabase');
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' }, PASS = 'correct horse 9', email = `detour-${Date.now().toString(36)}@example.com`, step = (s) => console.log('  ok  ' + s);

(async () => {
  const { id: parent } = await (await fetch(`${env.API_URL}/auth/v1/admin/users`, { method: 'POST', headers: { apikey: env.SECRET_KEY, authorization: `Bearer ${env.SECRET_KEY}`, 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASS, email_confirm: true }) })).json();
  const db = supabase.createClient(env.API_URL, env.PUBLISHABLE_KEY, { auth: { persistSession: false } }), kid = (name) => sql(`insert into learner_profiles (parent_id, display_name, year_group, mascot_id) values ('${parent}', '${name}', 4, 'fox') returning id`);
  const xpOf = (id) => sql(`select l.total_xp || ',' || l.weekly_xp || ',' || e.weekly_xp || ',' || (select sum(xp_awarded) from score_events where learner_id = l.id) from learner_profiles l join weekly_league_entries e on e.rider_id = l.id where l.id = '${id}'`);
  const quiz = (id, right, more = {}) => ({ p_hints_used: 0, p_difficulty: 'medium', p_correct_count: right, p_total_questions: 10, p_time_sec: 60, p_rider_id: id, p_round_id: randomUUID(), p_topic_slug: 'y4-round', ...more }), call = async (args, who = db) => { const { data, error } = await who.rpc('complete_quiz_with_detour', args); if (error) throw new Error(error.message); return data; };
  const server = http.createServer((q, r) => { const f = q.url.split('?')[0].replace(/^\/$/, '/index.html'); if (f === '/config.js') return r.writeHead(200, { 'content-type': 'text/javascript' }).end(`window.MathsConfig=${JSON.stringify({ supabaseUrl: env.API_URL, supabaseKey: env.PUBLISHABLE_KEY })}`); fs.readFile(path.join(root, path.normalize(f)), (e, d) => (e ? r.writeHead(f === '/favicon.ico' ? 204 : 404).end() : r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/plain' }).end(d))); });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); const browser = await chromium.launch();
  try {
    assert(!(await db.auth.signInWithPassword({ email, password: PASS })).error);
    const a = kid('Ana'), one = quiz(a, 8); let r = await call(one); assert.deepEqual([r.earned_xp, r.detour_xp, r.earned_stars], [170, 10, 8]); assert.equal(xpOf(a), '170,170,170,170');
    r = await call(one); assert.deepEqual([r.repeat, r.earned_xp], [true, 170]); assert.equal(xpOf(a), '170,170,170,170'); step('a detour adds 10 XP everywhere, once, and no stars');
    r = await call(quiz(a, 9)); assert.deepEqual([r.earned_xp, r.detour_xp], [180, undefined]); step('a round with fewer than 2 misses gets nothing extra');
    r = await call(quiz(a, 5, { p_hints_used: 3 })); assert.deepEqual([r.earned_xp, r.hint_xp, r.detour_xp], [104, 6, 10]); assert.equal(xpOf(a), '454,454,454,454'); step('hints still take 2 XP each');
    r = await call(quiz(a, 0, { p_challenge_id: randomUUID() })); assert.equal(r.detour_xp, undefined); step('a race gets nothing extra');
    await assert.rejects(call(quiz(randomUUID(), 5))); await assert.rejects(call(quiz(a, 5), supabase.createClient(env.API_URL, env.PUBLISHABLE_KEY, { auth: { persistSession: false } }))); step('another child, or nobody signed in, is refused');

    sql(`delete from learner_profiles where id = '${a}'`); const b = kid('Ben'), page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', deviceScaleFactor: 2 }), errors = []; page.setDefaultTimeout(8000); page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => { window.claude = { hot: { snapshot: (f) => { window.state = f; }, data: null } }; });
    const reply = (wrong = 0) => page.evaluate((w) => {
      const app = document.getElementById('app'), $ = (s) => app.querySelector(s), s = window.state(), q = s.qs[s.i], put = (v) => { if (q.options) return app.querySelectorAll('.opts button')[q.options.indexOf(v)].click(); for (const c of String(v).replace(/,/g, '')) $(`[data-key="${c}"]`).click(); $('[data-key=go]').click(); };
      const bad = q.options ? q.options.filter((o) => o !== q.answer) : ['98765', '98764']; for (let k = 0; k < w && !$('[data-next]'); k++) put(bad[k]); if (!$('[data-next]')) put(q.answer); $('[data-next]').click(); while ($('.puzzle')) $('[data-brain=next]') ? $('[data-brain=next]').click() : $('[data-pick]').click();
    }, wrong), shot = async (n) => { if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, `${n}.png`) }); } };
    const play = async () => { await page.locator('[data-topic="y4-area"]').click(); await page.locator('[data-level="1"]').click(); await page.locator('#track').waitFor(); await reply(2); await reply(2); await page.locator('[data-detour=go]').click(); };
    await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.locator('.invite [data-acc=up]').click(); await page.locator('#accounts [data-acc=in]').click(); await page.fill('[name=email]', email); await page.fill('[name=password]', PASS); await page.locator('[data-form=in] .btn').click(); await page.locator(':is(.planks,.hubbar) [data-hub=rewards]').waitFor(); await page.locator('[data-year="4"]').click();
    await play(); await page.locator('[data-hint]').click(); assert(!/XP/.test(await page.locator('#hint').innerText())); await reply(2); await reply(); await reply(); assert.match(await page.locator('.boost').innerText(), /\+10 XP Confidence Boost/); await shot('xp-boost'); await page.locator('[data-detour=back]').click();
    for (let i = 0; i < 8; i++) await reply(); await page.locator('#result .xp b').waitFor(); assert.equal(await page.locator('#result .xp b').innerText(), '+170 XP'); assert.match(await page.locator('#result').innerText(), /includes 10 for your detour/); await shot('xp-finish'); assert.equal(xpOf(b), '170,170,170,170');
    // Only the two missed questions of the round wait for the Pit Stop, not the detour's.
    assert.equal(sql(`select string_agg(distinct topic_slug, ',') || count(*) from repair_garage_items where rider_id = '${b}'`), 'y4-area2'); step('the game shows and saves the 10 XP, hints are free in a detour, and its misses do not go to the Pit Stop');
    await page.route(/rpc\/complete_quiz_with_(detour|puzzles)/, (x) => x.fulfill({ status: 404, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"code":"PGRST202","message":"not found"}' }));
    if (await page.locator('#cheer[open]').count()) await page.locator('[data-rd=cheered]').click();
    await page.locator('.end [data-topics]').click(); await play(); for (let i = 0; i < 3; i++) await reply(); await page.locator('[data-detour=back]').click(); for (let i = 0; i < 8; i++) await reply(); await page.locator('#result .xp b').waitFor(); assert.equal(await page.locator('#result .xp b').innerText(), '+160 XP'); step('before the database is updated, the round still counts');
    assert.deepEqual(errors, []);
  } catch (e) { console.error(e); process.exitCode = 1; }
  sql(`delete from auth.users where email = '${email}'`); await browser.close(); server.close();
})();
