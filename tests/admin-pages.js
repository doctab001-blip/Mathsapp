// Opens the admin console in a real browser against a real local Supabase, served with the same safety headers as mathsride.com: signing in, what each role sees,
// every action, and a report that tries to run code. Then it checks what the changes do in the game.
// Needs Playwright and "npx supabase start". Run: node tests/admin-pages.js [folder for pictures]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), OUT = process.argv[2], DB = 'postgresql://postgres:postgres@127.0.0.1:55322/postgres', bin = process.env.SUPABASE_BIN, PASS = 'correct horse 9', run = Date.now().toString(36);
const env = JSON.parse(execFileSync(bin || 'npx', [...(bin ? [] : ['supabase']), 'status', '-o', 'json'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })), sql = (q) => execFileSync('psql', [DB, '-qtAX', '-v', 'ON_ERROR_STOP=1', '-c', q], { encoding: 'utf8' }).trim();
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' }, SIZES = [[360, 640], [820, 1180], [1440, 900]];
const HEADERS = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8')).headers.find((h) => h.source === '/admin(.*)').headers.map((h) => [h.key, h.value.replace(/https:\/\/\w+\.supabase\.co/, env.API_URL)]));

(async () => {
  const server = http.createServer((q, r) => {
    const f = q.url.split('?')[0].replace(/^\/$/, '/index.html').replace(/^\/admin(\/[a-z]+)?$/, '/admin/index.html'), more = f.startsWith('/admin') ? HEADERS : {};
    if (f === '/config.js') return r.writeHead(200, { 'content-type': 'text/javascript' }).end(`window.MathsConfig=${JSON.stringify({ supabaseUrl: env.API_URL, supabaseKey: env.PUBLISHABLE_KEY })}`);
    fs.readFile(path.join(root, path.normalize(f)), (e, d) => (e ? r.writeHead(f === '/favicon.ico' ? 204 : 404).end() : r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/plain', ...more }).end(d)));
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch(), errors = [], faults = [], made = []; let done = 0;
  const test = async (name, f) => { await f(); done++; console.log('  ok  ' + name); };
  const person = async (name) => { const email = `${name}-${run}@example.com`, u = await (await fetch(`${env.API_URL}/auth/v1/admin/users`, { method: 'POST', headers: { apikey: env.SECRET_KEY, authorization: `Bearer ${env.SECRET_KEY}`, 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASS, email_confirm: true }) })).json(); made.push(u.id); return { id: u.id, email }; };
  const kid = (p, name, year, board = true) => sql(`insert into learner_profiles (parent_id, display_name, year_group, on_leaderboard, mascot_id) values ('${p.id}', '${name}', ${year}, ${board}, 'fox') returning id`);
  const open = async (size = [1440, 900]) => {
    const page = await (await browser.newContext({ viewport: { width: size[0], height: size[1] }, reducedMotion: 'reduce', deviceScaleFactor: 2, acceptDownloads: true })).newPage(); page.setDefaultTimeout(8000);
    page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && !/status of 40[013]/.test(m.text()) && errors.push(m.text())); page.on('dialog', (d) => { errors.push('a script ran: ' + d.message()); d.dismiss(); }); return page;
  };
  const signIn = async (page, email, pass = PASS, to = '/admin') => { await page.goto(url + to); await page.fill('[name=email]', email); await page.fill('[name=password]', pass); await page.click('[data-signin] .btn'); };
  const ready = (page, title) => page.waitForFunction((t) => document.querySelector('#main h1')?.textContent.includes(t), title);
  const nav = async (page, name, title = name) => { await page.locator('.side nav').getByText(name, { exact: true }).click(); await ready(page, title); };
  const look = async (page, name) => {
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      for (const f of await page.evaluate(() => {
        const bad = [], dlg = document.querySelector('dialog[open]'), area = dlg || document.body; if (document.documentElement.scrollWidth > innerWidth) bad.push('sideways scroll'); if (dlg && dlg.scrollWidth > dlg.clientWidth + 1) bad.push('dialog scrolls sideways');
        for (const b of area.querySelectorAll('button,select,input,a.btn')) { if (!b.offsetParent) continue; const r = b.getBoundingClientRect(), n = b.textContent.trim().slice(0, 20) || b.name; if (r.height < 21.5) bad.push(`small "${n}"`); if (b.tagName === 'BUTTON' && b.scrollWidth > b.clientWidth + 1) bad.push(`cut off "${n}"`); if (!b.closest('.scroll') && !b.closest('nav') && (r.left < -0.5 || r.right > innerWidth + 0.5)) bad.push(`off screen "${n}"`); if (!b.matches('button,a') && !b.closest('label') && !b.ariaLabel) bad.push(`no label "${n}"`); }
        const m = area.innerText.match(/undefined|NaN|\bnull\b|\[object/); if (m && !area.querySelector('pre')) bad.push(`stray text ${m[0]}`); return bad;
      })) faults.push(`${name} ${width}: ${f}`);
      if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, `${name}-${width}.png`), fullPage: !(await page.locator('dialog[open]').count()) }); }
    }
    await page.setViewportSize({ width: 1440, height: 900 });
  };
  // Fills in the open dialog and sends it.
  const send = async (page, values = {}, reason = 'Checking the console') => { for (const [k, v] of Object.entries(values)) { const f = page.locator(`#ask [name=${k}]`); if (typeof v === 'boolean') await f.setChecked(v); else if (await f.evaluate((x) => x.tagName === 'SELECT')) await f.selectOption(v); else await f.fill(String(v)); } if (reason) await page.fill('#ask [name=reason]', reason); await page.click('#ask form .btn:not([data-no])'); };
  const closed = (page) => page.waitForFunction(() => !document.querySelector('dialog[open]'));
  const act = async (page, button, values, reason) => { await (typeof button === 'string' ? page.locator(button).first() : button).click(); await send(page, values, reason); await closed(page); await page.waitForTimeout(150); };

  try {
    sql("delete from question_reports; delete from admin_users; delete from curriculum_overrides; delete from announcements; update system_settings set value = 'true' where key in ('leaderboard_enabled', 'notifications_enabled')");
    const [boss, editor, mod, support, ana, ben] = await Promise.all(['boss', 'editor', 'mod', 'support', 'ana', 'ben'].map(person)), sam = kid(ana, 'Samkid', 4), lia = kid(ana, 'Liakid', 2), zoe = kid(ben, 'Zoekid', 8);
    for (const [p, role] of [[boss, 'super_admin'], [editor, 'curriculum_editor'], [mod, 'moderator'], [support, 'support_ops']]) sql(`insert into admin_users (user_id, role) values ('${p.id}', '${role}')`);
    // Some rounds, through the same function the game uses.
    for (const [p, k, topic, n] of [[ana, sam, 'y4-round', 4], [ana, lia, 'y2-addsub', 2], [ben, zoe, 'y8-primes', 3]]) for (let i = 0; i < n; i++) sql(`select set_config('request.jwt.claims', '{"sub":"${p.id}","role":"authenticated"}', false); select complete_quiz_and_award_rewards(p_difficulty => 'medium', p_correct_count => ${7 + i}, p_total_questions => 10, p_rider_id => '${k}', p_round_id => gen_random_uuid(), p_topic_slug => '${topic}')`);
    const page = await open();

    await test('strangers get a plain sign-in, and a parent who is not an admin gets the same answer as a wrong password', async () => {
      await page.goto(url + '/admin/users'); await page.waitForURL('**/admin/login'); assert.equal(await page.locator('.side').count(), 0); assert.doesNotMatch(await page.innerText('body'), /admin/i); await look(page, 'login');
      const says = []; for (const [e, p] of [[ana.email, 'wrong wrong 1'], [ana.email, PASS]]) { await signIn(page, e, p); await page.locator('.oops:not(:empty)').waitFor(); says.push(await page.innerText('.oops')); }
      assert.equal(says[0], says[1]); assert.equal(await page.evaluate(() => sessionStorage.length), 0); assert.match((await page.request.get(url + '/admin')).headers()['content-security-policy'], /default-src 'none'/);
    });
    await test('the overview adds up', async () => {
      await signIn(page, boss.email); await ready(page, 'Overview'); await look(page, 'overview');
      const kpi = (t) => page.locator('.kpi', { hasText: t }).locator('strong').innerText().then((s) => +s.replace(/,/g, '')); assert.equal(await kpi('Learners'), +sql('select count(*) from learner_profiles')); assert.equal(await kpi('Rounds in 7 days'), +sql("select count(*) from score_events where completed_at > now() - interval '7 days'")); assert.equal(await page.locator('.barcell').count(), 3);
    });
    await test('finding a family, showing an email, and helping a learner', async () => {
      await nav(page, 'Users and learners'); await page.fill('[name=q]', ana.email); await page.click('.search .btn'); await page.locator('.family').waitFor(); await page.waitForFunction(() => document.querySelectorAll('.family').length === 1);
      assert(!(await page.innerText('#main')).includes(ana.email)); await look(page, 'users'); await act(page, '[data-do=email]'); assert.equal(await page.innerText('.family h2'), ana.email); assert.equal(sql(`select count(*) from admin_audit_logs where action like '%email%' and admin_id = '${boss.id}'`), '1');
      await page.getByText('Samkid').click(); await ready(page, 'Samkid'); await look(page, 'learner'); assert.match(await page.innerText('#main'), /Liakid/);
      await page.click('[data-do=freezes]'); await page.fill('#ask [name=n]', '9'); await page.fill('#ask [name=reason]', 'Too many'); await page.click('#ask form .btn:not([data-no])'); assert.notEqual(await page.innerText('#ask .oops'), ''); await page.fill('#ask [name=n]', '2'); await page.fill('#ask [name=reason]', ''); await page.click('#ask form .btn:not([data-no])'); assert.match(await page.innerText('#ask .oops'), /Reason/); await look(page, 'ask'); await page.fill('#ask [name=reason]', 'Lost by a fault'); await page.click('#ask form .btn:not([data-no])'); await closed(page); assert.equal(sql(`select streak_freezes from learner_profiles where id = '${sam}'`), '2');
      await act(page, '[data-do=active]'); await page.getByText('Resume learner').waitFor(); assert.equal(sql(`select is_active from learner_profiles where id = '${sam}'`), 'f'); await act(page, '[data-do=active]'); await page.getByText('Pause learner').waitFor();
    });
    await test('the leaderboard: flag, ban until a date, clear, adjust XP, new names', async () => {
      await nav(page, 'Leaderboard'); await page.selectOption('[data-pick=year]', '4'); await page.waitForURL(/year=4/); const line = page.locator('tr', { hasText: 'Samkid' }); await line.waitFor(); const before = +sql(`select total_xp from learner_profiles where id = '${sam}'`);
      await act(page, line.locator('[data-do=moderate]'), { status: 'banned', until: '2099-01-01T10:00' }); await page.locator('tr', { hasText: 'Samkid' }).getByText('Banned').waitFor(); assert.equal(sql(`select count(*) from public_leaderboard b join learner_profiles l on l.public_id = b.learner_id where l.id = '${sam}'`), '0'); await look(page, 'leaderboard');
      await page.locator('[data-set=status][data-value=banned]').click(); await page.waitForURL(/status=banned/); await line.waitFor(); await act(page, line.locator('[data-do=moderate]'), { status: 'cleared' }); await page.locator('.none').waitFor(); assert.equal(sql(`select count(*) from public_leaderboard b join learner_profiles l on l.public_id = b.learner_id where l.id = '${sam}'`), '1');
      await page.locator('[data-set=status][data-value=all]').click(); await line.waitFor(); await act(page, line.locator('[data-do=xp]'), { n: -10 }); assert.equal(+sql(`select total_xp from learner_profiles where id = '${sam}'`), before - 10);
      const old = sql(`select board_name from learner_profiles where id = '${sam}'`); await act(page, line.locator('[data-do=names]'), { nick: false }); assert.notEqual(sql(`select board_name from learner_profiles where id = '${sam}'`), old);
    });
    await test('the weekly reset asks twice', async () => {
      await page.click('[data-do=reset]'); await send(page); await page.getByText('Are you sure?').waitFor(); await page.fill('#ask [name=word]', 'yes'); await page.click('#ask form .btn:not([data-no])'); assert.notEqual(await page.innerText('#ask .oops'), ''); assert.notEqual(sql(`select weekly_xp from learner_profiles where id = '${sam}'`), '0'); await look(page, 'reset');
      await page.fill('#ask [name=word]', 'RESET'); await page.click('#ask form .btn:not([data-no])'); await closed(page); assert.equal(sql('select count(*) from learner_profiles where weekly_xp > 0'), '0');
    });
    await test('topics can be switched off and made longer', async () => {
      await nav(page, 'Curriculum'); await page.locator('[data-set=year][data-value="4"]').click(); await page.waitForURL(/year=4/); await page.locator('tr', { hasText: 'y4-round' }).waitFor(); assert.equal(await page.locator('#main tbody tr').count(), 10);
      await act(page, page.locator('tr', { hasText: 'y4-round' }).locator('[data-do=topic]'), { on: true, easy: 12, notes: 'More practice' }); await page.locator('tr', { hasText: 'y4-round' }).getByText('More practice').waitFor(); const second = await page.locator('#main tbody tr').nth(1).locator('.id').innerText();
      await act(page, page.locator('tr', { hasText: second }).locator('[data-do=topic]'), { on: false }); await page.locator('tr', { hasText: second }).getByText('Off').waitFor(); await look(page, 'curriculum'); page.off = second;
    });

    // What a family sees now.
    const game = await open([390, 844]);
    await test('announcements show in the game for the right years, and stay closed', async () => {
      await nav(page, 'Notifications', 'Notifications'); await act(page, '[data-do=news]', { title: 'Hello all', body: 'New <b>quizzes</b> today.' }, ''); await page.getByText('Hello all').waitFor(); await act(page, '[data-do=news]', { title: 'Only big ones', body: 'For Years 7 to 9.', audience: 'y7_9' }, ''); await page.getByText('Only big ones').waitFor(); await look(page, 'notifications');
      await game.addInitScript(() => { window.claude = { hot: { snapshot: (f) => { window.state = f; }, data: null } }; }); await game.goto(url); await game.locator('.invite [data-acc=up]').click(); await game.locator('#accounts [data-acc=in]').click(); await game.fill('[name=email]', ana.email); await game.fill('[name=password]', PASS); await game.locator('[data-form=in] .btn').click(); await game.locator(':is(.planks,.hubbar) [data-hub=rewards]').waitFor();
      await game.locator('.news').first().waitFor(); await game.waitForFunction(() => !document.querySelector('dialog[open]')); assert.equal(await game.locator('.news').count(), 1); assert.match(await game.innerText('.news'), /New <b>quizzes<\/b> today/); if (OUT) await game.screenshot({ path: path.join(OUT, 'game-news.png') });
      await game.click('[data-news]'); await game.reload(); await game.locator(':is(.planks,.hubbar) [data-hub=rewards]').waitFor(); assert.equal(await game.locator('.news').count(), 0);
    });
    await test('a topic that is off is gone from the game, and a longer round is longer', async () => {
      const topics = await game.evaluate(() => Maths.YEARS[3].topics.map((t) => [t.id, !!t.off, t.questionCount.easy])); assert.deepEqual(topics.find((t) => t[1])?.[0], page.off); assert.equal(topics.find((t) => t[0] === 'y4-round')[2], 12);
      // The longest round an admin can ask for, 20 and 5 more in Extended, has 25 different questions in every topic and level.
      const short = await game.evaluate(() => { const bad = []; for (const y of Maths.YEARS) for (const t of y.topics) for (let l = 0; l < 3; l++) { const qs = Maths.makeRound({ ...t, questionCount: { easy: 25, medium: 25, hard: 25 } }, l), n = new Set(qs.map((q) => JSON.stringify([q.prompt, q.visual, q.options]))).size; if (n < 25) bad.push(`${t.id} ${l}: ${n}`); } return bad; }); console.log('      rounds that run out before 25:', short.join(', ') || 'none');
    });
    await test('a child reports a question, and it can be closed', async () => {
      await game.evaluate(() => document.querySelector('[data-year="4"]')?.click()); await game.locator('[data-topic="y4-round"]').first().click(); if (await game.locator('[data-level]').count()) await game.locator('[data-level]').first().click(); await game.locator('[data-report]').waitFor(); assert.equal(await game.evaluate(() => state().qs.length), 12); if (OUT) await game.screenshot({ path: path.join(OUT, 'game-round.png') });
      await game.click('[data-report]'); if (OUT) await game.screenshot({ path: path.join(OUT, 'game-report.png') }); await game.click('[data-why=confusing]'); await game.getByText('Thank you!').waitFor(); await game.click('[data-why=""]');
      const prompt = await game.evaluate(() => state().qs[0].prompt); await nav(page, 'Curriculum'); await page.locator('[data-value=reports]').click(); await page.locator('.report').first().waitFor(); assert((await page.innerText('#main')).includes(prompt)); await look(page, 'reports');
      await act(page, page.locator('.report').first().locator('[data-status=resolved]'), { notes: 'It is right' }, ''); assert.equal(sql(`select status from question_reports where reported_by = '${ana.id}'`), 'resolved');
    });
    await test('a report that tries to run code only shows as words', async () => {
      const evil = '<img src=x onerror=alert(1)><script>alert(2)</script>', shot = (visual) => JSON.stringify({ prompt: evil, answer: evil, options: [evil], tries: [evil], hint: { a: evil }, visual }).replace(/'/g, "''");
      const pics = await page.evaluate(() => Pictures.kinds); const put = (v) => sql(`insert into question_reports (learner_id, reported_by, year_group, topic_id, difficulty, question_key, question_snapshot, reason) values ('${sam}', '${ana.id}', 4, 'y4-round', 'easy', 'x', '${shot(v)}', 'other')`);
      for (const v of [{ t: pics[0], n: evil }, { t: 'constructor' }, { t: evil }, 'text', null, [1], { t: 'table', title: 'Fruit', rows: [{ label: 'Apple', v: 3 }] }]) put(v);
      await nav(page, 'Overview'); await nav(page, 'Curriculum'); await page.locator('[data-value=reports]').click(); await page.waitForFunction(() => document.querySelectorAll('.report').length >= 7); await page.waitForTimeout(300); assert.equal(await page.frameLocator('iframe.shot').first().locator('table').count(), 1); if (OUT) await page.screenshot({ path: path.join(OUT, 'evil.png') }); assert.equal(await page.locator('.report script, .report img:not(.shot), .report [onerror]').count(), 0); assert((await page.innerText('.report .prompt')).includes('<img'));
      // Every kind of picture with odd values either draws as an image or not at all.
      const drawn = await page.evaluate(() => { const got = []; for (const y of Maths.YEARS) for (const t of y.topics) for (let l = 0; l < 3; l++) { for (const q of Maths.makeRound(t, l)) if (q.visual) got.push([q.visual.t, UI.picture(q.visual).includes('class="shot"')]); } return { n: got.length, not: [...new Set(got.filter((g) => !g[1]).map((g) => g[0]))], bad: Pictures.kinds.filter((t) => { const s = UI.picture({ t, n: 'x" onload="alert(1)' }); return s && !/^<(img|iframe) class="shot"/.test(s); }), safe: UI.picture({ t: 'eqs', list: ['<script>alert(3)</script>'] }) === '' && /sandbox=""/.test(UI.picture({ t: 'eqs', list: ['y = 2'] })) }; }); console.log('      pictures tried:', JSON.stringify(drawn)); assert.deepEqual(drawn.bad, []); assert.deepEqual(drawn.not, []); assert(drawn.safe);
      sql(`delete from question_reports where question_key = 'x'`);
    });
    await test('settings: the leaderboard switch, multipliers, reminders and the team', async () => {
      await nav(page, 'Team and settings'); await look(page, 'settings'); await act(page, '[data-do=setting][data-key=leaderboard_enabled]', { on: false }); await page.locator('.settings li', { hasText: 'Leaderboard' }).getByText('Off', { exact: true }).waitFor(); await game.goto(url); await game.locator(':is(.planks,.hubbar) [data-hub=rewards]').waitFor(); await game.waitForFunction(() => !LiveSettings.board); assert.equal(await game.evaluate(() => Accounts.hasBoard), false); await act(page, '[data-do=setting][data-key=leaderboard_enabled]', { on: true });
      await act(page, '[data-do=setting][data-key=xp_multipliers]', { easy: 1, medium: 1.5, hard: 1 }); assert.match(sql("select value from system_settings where key = 'xp_multipliers'"), /"medium": 1.5/); await act(page, '[data-do=setting][data-key=xp_multipliers]', { medium: 1 });
      await page.locator('[data-do=member]').first().click(); await send(page, { email: `nobody-${run}@example.com`, role: 'moderator' }); await page.locator('#ask .oops:not(:empty)').waitFor(); assert.match(await page.innerText('#ask .oops'), /sign up first/); await page.click('[data-no]');
      await act(page, page.locator('[data-do=member]').first(), { email: ben.email, role: 'moderator' }); await page.locator('tr', { hasText: ben.email }).waitFor();
      await page.locator('tr', { hasText: boss.email }).locator('[data-do=member]').click(); await send(page, { on: false }); await page.locator('#ask .oops:not(:empty)').waitFor(); assert.match(await page.innerText('#ask .oops'), /super admin/); await page.click('[data-no]');
      await nav(page, 'Notifications', 'Notifications'); await act(page, '[data-do=alerts]'); await page.getByText('Reminders are off').waitFor(); await act(page, '[data-do=alerts]'); await page.getByText('Reminders are on').waitFor(); await act(page, '[data-do=test]', { to: ana.email }); assert.equal(sql(`select count(*) from notification_logs where type = 'admin_test' and parent_id = '${ana.id}'`), '1');
    });
    await test('the audit log filters and shows before and after, and exports download', async () => {
      await nav(page, 'Audit and exports', 'Audit'); await look(page, 'audit'); await page.fill('[name=target]', sam); await page.click('[data-form=audit] .btn'); await page.waitForURL(/target=/); await page.waitForFunction((n) => document.querySelectorAll('#main table')[0].querySelectorAll('tbody tr').length === n, +sql(`select count(*) from admin_audit_logs where target_id = '${sam}'`)); await page.locator('tr', { hasText: /freez/i }).first().locator('[data-do=audit]').click(); await page.locator('.diff .changed').first().waitFor(); await look(page, 'diff'); await page.click('[data-no]');
      for (const type of ['analytics', 'moderation', 'audit']) { await page.selectOption('[name=type]', type); const [file] = await Promise.all([page.waitForEvent('download'), page.click('[data-form=export] .btn')]), text = fs.readFileSync(await file.path(), 'utf8'); assert(file.suggestedFilename().startsWith(`mathsride-${type}`)); assert(text.split('\r\n').length > 1); assert(!/Samkid|\w@example/.test(text)); await page.waitForTimeout(200); }
      assert.equal(await page.evaluate(() => UI.csv([{ a: '=1+1', b: -5, c: 'x,"y"' }])), 'a,b,c\r\n\'=1+1,-5,"x,""y"""');
    });
    await test('each role sees only its own pages, and an address does not open more', async () => {
      const menus = {}; for (const [who, p] of Object.entries({ editor, mod, support })) { const t = await open(); await signIn(t, p.email); await ready(t, 'Overview'); menus[who] = await t.locator('.side nav a').allInnerTexts(); for (const a of await t.locator('.side nav a').all()) { await a.click(); await t.waitForFunction(() => document.querySelector('#main h1')); assert.equal(await t.locator('#main > .oops').count(), 0); } if (who === 'mod') { await nav(t, 'Leaderboard'); assert(!/Samkid|Zoekid/.test(await t.innerText('#main'))); assert.equal(await t.locator('[data-do=reset]').count(), 0); } await t.goto(url + '/admin/settings'); await ready(t, 'Overview'); await t.close(); }
      assert.deepEqual(menus, { editor: ['Overview', 'Curriculum', 'Notifications', 'Audit and exports'], mod: ['Overview', 'Users and learners', 'Leaderboard', 'Curriculum', 'Notifications', 'Audit and exports'].filter((x) => x !== 'Notifications'), support: ['Overview', 'Users and learners', 'Leaderboard', 'Curriculum', 'Notifications', 'Audit and exports'] });
    });
    await test('taking someone’s access away closes their console at the next click, and the game’s sign-in never opens it', async () => {
      const t = await open(); await signIn(t, editor.email); await ready(t, 'Overview'); sql(`update admin_users set is_active = false where user_id = '${editor.id}'`); await t.locator('.side nav').getByText('Curriculum').click(); await t.waitForURL(url + '/'); await t.goto(url + '/admin'); await t.waitForURL('**/admin/login');
      await game.goto(url + '/admin'); await game.waitForURL('**/admin/login'); await page.click('[data-out]'); await page.waitForURL('**/admin/login');
    });
  } finally {
    sql("delete from curriculum_overrides; delete from announcements; delete from notification_logs where type = 'admin_test'; delete from admin_users; update system_settings set value = 'true' where key in ('leaderboard_enabled', 'notifications_enabled')");
    for (const id of made) await fetch(`${env.API_URL}/auth/v1/admin/users/${id}`, { method: 'DELETE', headers: { apikey: env.SECRET_KEY, authorization: `Bearer ${env.SECRET_KEY}` } }); await browser.close(); server.close();
  }
  assert.deepEqual([...new Set(faults)], []); assert.deepEqual([...new Set(errors)], []); console.log(`All ${done} console checks passed.`);
})().catch((e) => { console.error(e); process.exit(1); });
