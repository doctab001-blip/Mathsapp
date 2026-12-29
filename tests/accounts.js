// Plays the whole account journey in a real browser against a real local Supabase:
// guest play, sign-up, stars moving in, scoring, going offline, two children, leaderboard, calendar, settings, deletion.
// Needs Playwright and "npx supabase start". Run: node tests/accounts.js [folder for pictures]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), OUT = process.argv[2], MAIL = 'http://127.0.0.1:55324', DB = 'postgresql://postgres:postgres@127.0.0.1:55322/postgres';
const bin = process.env.SUPABASE_BIN, env = JSON.parse(execFileSync(bin || 'npx', [...(bin ? [] : ['supabase']), 'status', '-o', 'json'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
const sql = (q) => execFileSync('psql', [DB, '-qtAX', '-v', 'ON_ERROR_STOP=1', '-c', q], { encoding: 'utf8' }).trim();
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => { const f = q.url.split('?')[0].replace(/^\/$/, '/index.html'); if (f === '/config.js') return r.writeHead(200, { 'content-type': 'text/javascript' }).end(`window.MathsConfig=${JSON.stringify({ supabaseUrl: env.API_URL, supabaseKey: env.PUBLISHABLE_KEY, vapidPublicKey: 'BNgL8nZQ2vJ3m1o9XH8XkqZ3V1rX0p8S0f7wM2p6cVJ8b0Q4x1Yk9Zt5uE6oR7sT8iU9wA0dF1gH2jK3lL4zX5c' })}`); fs.readFile(path.join(root, path.normalize(f)), (e, d) => (e ? r.writeHead(f === '/favicon.ico' ? 204 : 404).end() : r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/plain' }).end(d))); });
const link = async (to, after = 0) => { for (let i = 0; i < 80; i++) { const { messages } = await (await fetch(`${MAIL}/api/v1/search?query=to:${to}`)).json(); if (messages.length > after) return /href="([^"]*verify[^"]*)"/.exec((await (await fetch(`${MAIL}/api/v1/message/${messages[0].ID}`)).json()).HTML)[1].replace(/&amp;/g, '&'); await new Promise((r) => setTimeout(r, 100)); } throw new Error('no email came'); };
const SIZES = [[360, 640], [390, 844], [820, 1180], [1440, 900]], run = Date.now().toString(36), parent = `parent-${run}@example.com`;
const code = async (to, after = 0) => { for (let i = 0; i < 80; i++) { const { messages } = await (await fetch(`${MAIL}/api/v1/search?query=to:${to}`)).json(); if (messages.length > after) return /\b\d{8}\b/.exec((await (await fetch(`${MAIL}/api/v1/message/${messages[0].ID}`)).json()).Text)[0]; await new Promise((r) => setTimeout(r, 100)); } throw new Error('no email came'); };

(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch(), context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce', timezoneId: 'Asia/Riyadh' }), page = await context.newPage(), errors = [], faults = [];
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && !/ERR_INTERNET_DISCONNECTED/.test(m.text()) && errors.push(m.text()));
  await page.addInitScript(() => { window.claude = { hot: { snapshot: (f) => { window.state = f; }, data: null } }; });
  // Sets a PIN with the password, the first time something serious is asked for. It is asked again after five minutes or a reload.
  const PASS = 'correct horse 9', grownUp = async (p = page, pass = PASS) => { await p.locator('[data-form=gate]').waitFor(); await p.fill('[data-form=gate] [name=password]', pass); await p.fill('[data-form=gate] [name=pin]', '2580'); await p.locator('[data-form=gate] .btn').click(); };
  const step = (s) => console.log('  ok  ' + s), text = (s) => page.locator(s).innerText();
  // Looks for layout faults at every size, and takes a picture if asked.
  const look = async (name) => {
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      for (const f of await page.evaluate(() => {
        const bad = [], dlg = [...document.querySelectorAll('dialog[open]')].pop(), area = dlg || document.getElementById('app');
        if (document.documentElement.scrollWidth > innerWidth) bad.push('sideways scroll'); if (dlg && dlg.scrollWidth > dlg.clientWidth + 1) bad.push('dialog scrolls sideways');
        for (const b of area.querySelectorAll('button:not(.check .link),select,input:not([type=checkbox])')) { if (!b.offsetParent) continue; const r = b.getBoundingClientRect(), n = (b.textContent || b.name).trim().slice(0, 24); if (r.height < 43.5 || r.width < 43.5) bad.push(`small "${n}" ${Math.round(r.width)}x${Math.round(r.height)}`); if (b.tagName === 'BUTTON' && b.scrollWidth > b.clientWidth + 1 && !b.matches('.bell')) bad.push(`cut off "${n}"`); if (!b.closest('.planks') && (r.left < -0.5 || r.right > innerWidth + 0.5)) bad.push(`off screen "${n}"`); }
        const m = area.textContent.match(/undefined|NaN|null|\[object/); if (m) bad.push(`stray text ${m[0]}`);
        return bad;
      })) faults.push(`${name} ${width}x${height}: ${f}`);
      if (OUT && (width === 390 || width === 1440)) { fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, `${name}-${width}.png`) }); }
    }
    await page.setViewportSize({ width: 390, height: 844 });
  };
  // Plays one round with a given number wrong.
  const round = async (year, topic, level, wrong = 0) => {
    await page.evaluate(([y, t, l, w]) => {
      const app = document.getElementById('app'), $ = (s) => app.querySelector(s), S = () => window.state();
      while ($('[data-topics]') || $('[data-home]')) ($('[data-topics]') || $('[data-home]')).click();
      $(`[data-year="${y}"]`).click(); $(`[data-topic="${t}"]`).click(); $(`[data-level="${l}"]`).click();
      const n = S().qs.length;
      for (let i = 0; i < n; i++) {
        const q = S().qs[i], put = (v) => { if (q.options) return app.querySelectorAll('.opts button')[q.options.indexOf(v)].click(); for (const c of String(v).replace('-', '−').replace(/,/g, '')) $(`[data-key="${c}"]`).click(); $('[data-key=go]').click(); };
        if (i < w) { const bad = q.options ? q.options.filter((o) => o !== q.answer) : ['98765', '98764']; put(bad[0]); if (!$('[data-next]')) put(bad[1] ?? q.answer); }
        if (!$('[data-next]')) put(q.answer);
        $('[data-next]').click(); while ($('.puzzle')) $('[data-brain=next]') ? $('[data-brain=next]').click() : $('[data-pick]').click();
      }
    }, [year, topic, level, wrong]);
  };
  try {
    sql(`delete from auth.users where email like '%@board.test'`);
    // Pretend rivals for the board.
    sql(`insert into auth.users (id, email, aud, role) select gen_random_uuid(), 'r' || n || '@board.test', 'authenticated', 'authenticated' from generate_series(1, 24) n;
      insert into learner_profiles (parent_id, display_name, year_group, on_leaderboard, mascot_id) select id, 'Hidden', case when row_number() over () <= 14 then 4 else 1 + (row_number() over () % 9) end, true, 'fox' from auth.users where email like '%@board.test';
      update learner_profiles p set year_group = case when x.n > 10 then 4 else 1 + x.n % 9 end, weekly_xp = x.n * 45 + 120, total_xp = x.n * 210 + 300, current_streak = x.n % 12, last_active_date = current_date from (select id, row_number() over (order by created_at, id) n from learner_profiles where parent_id in (select id from auth.users where email like '%@board.test')) x where x.id = p.id`);

    await page.goto(url); await page.locator('.invite').waitFor(); await look('guest-home');
    await page.goto(url + '#/privacy'); await page.locator('#policycloud').waitFor(); assert.equal(await page.locator('#policy').isVisible(), false); await page.locator('#privacyclose').click(); step('the privacy link in emails opens the policy');
    await round(4, 'y4-round', 0); assert.equal(await page.locator('#result .invite').count(), 1); await look('guest-finish'); step('a guest can play and sees the invitation');
    await page.locator('#result [data-acc=up]').click(); await look('sign-up');
    await page.fill('[name=email]', parent); await page.fill('[name=password]', 'correct horse 9'); await page.check('[name=adult]'); await page.locator('[data-form=up] .btn').click();
    await page.locator('[data-acc=playnow]').waitFor(); await look('signed-up'); await page.locator('[data-acc=playnow]').click(); await page.locator('#accounts').waitFor({ state: 'hidden' });
    assert.equal(sql(`select count(*) from learner_profiles where parent_id = (select id from auth.users where email = '${parent}')`), '0'); await page.evaluate(() => { document.querySelector('#app [data-topics]').click(); document.querySelector('#app [data-home]').click(); }); await page.locator('.invite [data-acc=pending]').waitFor(); await look('home-before-link'); await page.locator('.invite [data-acc=pending]').click(); await look('finish-sign-up');
    await page.locator('[data-acc=tapped]').click(); await page.getByText('tap the link in our email first').waitFor(); await page.waitForTimeout(1500); /* the server wants a second between two emails */ await page.locator('[data-acc=resend]').click(); await page.getByText('Sent. It can take').waitFor().catch(async () => { throw new Error(await page.locator('.oops').innerText()); });
    // The parent opens the email on another device, then comes back here.
    const phone = await browser.newContext(), mail = await phone.newPage(); await mail.goto(await link(parent, 1)).catch(() => {}); await phone.close();
    await page.locator('[data-acc=tapped]').click(); await page.locator('[data-form=kid]').waitFor(); step('a parent signs up with email and password, and the link in the email finishes it');
    assert.equal(await page.isChecked('[name=board]'), false); assert.equal(await page.isChecked('[name=bring]'), true); await look('first-child');
    await page.fill('[name=name]', 'Sam Smith'); await page.locator('[data-form=kid] .btn').click(); await page.getByText('Please use one short first name').waitFor();
    await page.fill('[name=name]', 'Sam'); await page.selectOption('[name=year]', '4'); await page.check('[name=board]'); await page.locator('[data-form=kid] .btn').click();
    await page.locator('#accounts').waitFor({ state: 'hidden' });
    const kid = () => JSON.parse(sql(`select row_to_json(l) from learner_profiles l where display_name = 'Sam' and parent_id = (select id from auth.users where email = '${parent}')`));
    for (let i = 0; i < 40 && !kid().imported_at; i++) await page.waitForTimeout(100);
    assert.equal(kid().total_stars, 3); assert.equal(kid().total_xp, 0); assert.equal(kid().current_streak, 1); assert(Object.keys(kid().skills).length); assert.equal(sql(`select timezone from parent_accounts where email = '${parent}'`), 'Asia/Riyadh'); step('stars, streak and skills earned as a guest move into the account');

    await round(4, 'y4-round', 1, 2); await page.locator('#result .xp b').waitFor(); assert.equal(await text('#result .xp b'), '+160 XP'); await look('finish'); step('a round earns XP from the server');
    await page.reload(); await page.locator('.who').waitFor(); assert.equal(await text('.plank.stony'), '5 STARS'); await look('home'); step('stars are still there after a reload');
    await context.setOffline(true); await round(4, 'y4-round', 2); await page.getByText('We will add your XP').waitFor(); await context.setOffline(false); await page.locator('#result .xp b').waitFor(); step('a round played offline is sent when the connection returns');

    await page.evaluate(() => { document.querySelector('#app .end [data-topics]').click(); document.querySelector('#app [data-home]').click(); });
    await page.locator('[data-hub=board]').click(); await page.locator('[data-rd=everyone]').click(); await page.locator('.lb .podium').waitFor(); assert(page.url().endsWith('#/leaderboard')); assert((await text('.pinned')).includes('behind #')); assert((await text('.pinned')).includes(kid().board_name)); assert(!/Hidden|Sam/.test(await text('.lb')), 'a nickname shows on the board'); await page.waitForTimeout(200); await look('board-year');
    await page.locator('[data-acc=lball]').click(); await page.locator('.rows .nm small').first().waitFor(); await look('board-all'); await page.locator('[data-acc=lbever]').click(); await page.waitForTimeout(300); await look('board-ever');
    await page.goBack(); await page.locator('.bands').waitFor(); await page.goto(url + '#/leaderboard'); await page.locator('.podium').waitFor(); await page.locator('[data-home]').click(); step('the leaderboard shows the podium, the rows and how far to the next place');

    sql(`update learner_profiles set current_streak = 8, longest_streak = 8, last_active_date = (now() at time zone 'Asia/Riyadh')::date - 2 where id = '${kid().id}'; delete from streak_days where learner_id = '${kid().id}'; insert into streak_days select '${kid().id}', (now() at time zone 'Asia/Riyadh')::date - n, 'played' from generate_series(2, 9) n`);
    await page.reload(); await page.locator('.who').waitFor(); await round(4, 'y4-round', 0); await page.getByText('Felix saved your 8-day streak with a Streak Shield!').waitFor(); await page.locator('#cheer[open]').waitFor(); await look('unlocked'); await page.locator('[data-rd=cheered]').click(); await look('freeze');
    await page.evaluate(() => { document.querySelector('#app .end [data-topics]').click(); }); await page.locator('#app [data-acc=streak]').click(); await page.locator('.cal .frozen').waitFor(); assert.equal(await page.locator('.cal .frozen').count(), 1); assert((await text('#acctitle')).startsWith('9 days')); await look('calendar'); await page.locator('[data-acc=calweek]').click(); assert.equal(await page.locator('.cal li:not(.hd)').count(), 7); await page.locator('[data-acc=close]').click(); step('a missed day uses a Streak Shield and shows as a snowflake');
    await page.locator('.bell em').waitFor(); await page.locator('.bell').click(); await page.locator('.notices .new').waitFor(); await look('notices'); await page.locator('[data-acc=close]').click(); assert.equal(await page.locator('.bell em').count(), 0); step('the bell shows the notice once');

    await page.locator('.who').click(); await page.locator('#accounts [data-acc=edit]').click(); await page.locator('#boardname').waitFor(); const was = await text('#boardname'); await look('edit-child'); await page.locator('[data-acc=rename]').click(); await page.waitForFunction((w) => document.getElementById('boardname').textContent !== w, was); assert.equal(kid().board_name, await text('#boardname')); await page.locator('[data-acc=close]').click(); step('a parent can pick another made-up name');
    await page.locator('.who').click(); await page.locator('[data-acc=add]').click(); await page.fill('[name=name]', 'Lily'); await page.selectOption('[name=year]', '7'); await page.locator('[data-form=kid] .btn').click(); await page.locator('.who', { hasText: 'Lily' }).waitFor();
    assert.equal(await page.evaluate(() => Maths.YEARS.reduce((n, y) => n + Progress.yearStars(y), 0)), 0); await page.locator('.who').click(); await look('switcher'); await page.locator('.kids button', { hasText: 'Sam' }).click(); await page.locator('.who', { hasText: 'Sam' }).waitFor(); assert(await page.evaluate(() => Maths.YEARS.reduce((n, y) => n + Progress.yearStars(y), 0)) > 0); step('two children keep separate stars, and one tap switches');

    await page.locator('[data-home]').click(); await page.reload(); await page.locator('.who').waitFor(); await page.locator('.planks [data-grown]').click(); await page.locator('[data-pref=daily_reminder]').waitFor(); assert.equal(await page.locator('[data-pref]:checked').count(), 0); await look('settings'); assert.equal(await page.locator('#accounts[open]').count(), 0); assert.equal(await page.evaluate(() => localStorage.getItem('hopscotch-maths-pin')), null); step('the parent settings open at once, and reminders start off');
    await page.locator('[data-pref=streak_save]').check(); await page.locator('[data-pref=weekly_summary]').check(); await page.selectOption('[data-pref=preferred_hour]', '22'); await page.getByText('inside quiet time').waitFor();
    assert.deepEqual(JSON.parse(sql(`select notification_prefs from parent_accounts where email = '${parent}'`)), { daily_reminder: false, streak_save: true, weekly_summary: true, preferred_hour: 22, quiet_hours_start: '21:00', quiet_hours_end: '07:00' }); step('reminder settings are saved');

    await page.locator('[data-acc=password]').click(); await look('gate'); await grownUp(page, 'not the password'); await page.getByText('do not match').waitFor(); await grownUp(); await page.locator('[data-form=password]').waitFor(); await page.fill('[name=password]', PASS); await page.locator('[data-form=password] .btn').click(); await page.getByText('already your password').waitFor(); await look('new-password'); await page.fill('[name=password]', 'better horse 10'); await page.locator('[data-form=password] .btn').click(); await page.getByText('Password changed').waitFor(); await page.locator('.row [data-acc=close]').click(); step('a parent can change the password');
    await page.reload(); await page.locator('.who').waitFor(); await page.locator('.planks [data-grown]').click(); await page.locator('.mykids [data-acc=edit]').last().click(); await page.locator('[data-acc=remove]').click(); await page.locator('[data-acc=remove]').click(); for (let i = 0; i < 5; i++) { await page.fill('[data-form=pin] [name=pin]', '000' + i); if (!i) await look('pin'); await page.locator('[data-form=pin] .btn').click(); await page.waitForFunction((n) => document.querySelector('#accounts .oops').textContent && (n === 4 || document.querySelector('[data-form=pin] [name=pin]').value === ''), i); } await page.getByText('Too many wrong tries').waitFor(); step('five wrong PINs bring the password back'); assert.equal(sql(`select count(*) from learner_profiles where parent_id = (select id from auth.users where email = '${parent}')`), '2'); await grownUp(page, 'better horse 10'); await page.locator('#accounts').waitFor({ state: 'hidden' }); assert.equal(sql(`select string_agg(display_name, ',') from learner_profiles where parent_id = (select id from auth.users where email = '${parent}')`), 'Sam'); step('removing a child asks for the PIN'); await page.locator('.planks [data-grown]').click();
    await page.locator('[data-acc=signout]').click(); await page.locator('.invite').waitFor(); assert.equal(await page.evaluate(() => Maths.YEARS.reduce((n, y) => n + Progress.yearStars(y), 0)), 0); await round(2, 'y2-tables', 0); await page.evaluate(() => { document.querySelector('#app .end [data-topics]').click(); document.querySelector('#app [data-home]').click(); }); await page.locator('.invite [data-acc=up]').click(); await page.locator('#accounts [data-acc=in]').click(); await page.fill('[name=email]', parent); await page.fill('[name=password]', 'wrong password'); await page.locator('[data-form=in] .btn').click(); await page.getByText('do not match').waitFor();
    await page.locator('[data-acc=forgot]').click(); await look('forgot'); await page.locator('[data-form=sendcode] .btn').click(); await page.locator('[data-form=reset]').waitFor(); await look('reset'); await page.fill('[name=code]', '00000000'); await page.fill('[name=password]', 'better horse 11'); await page.locator('[data-form=reset] .btn').click(); await page.getByText('That code is wrong or too old').waitFor(); await page.fill('[name=code]', await code(parent, 2)); await page.locator('[data-form=reset] .btn').click(); await page.locator('.who').waitFor(); await page.getByText('3 stars were earned here').waitFor(); await look('later-stars'); const had = kid().total_stars; await page.locator('[data-acc=bring]', { hasText: 'Sam' }).click(); await page.locator('#accounts').waitFor({ state: 'hidden' }); assert.equal(kid().total_stars, had + 3); step('stars earned while signed out can be added later'); step('a forgotten password is replaced with a code from the email');
    const other = await browser.newPage({ viewport: { width: 390, height: 844 } }); await other.goto(url); await other.locator('.invite [data-acc=up]').click(); await other.locator('#accounts [data-acc=in]').click(); await other.fill('[name=email]', parent); await other.fill('[name=password]', 'better horse 11'); await other.locator('[data-form=in] .btn').click(); await other.locator('.who').waitFor(); await other.waitForFunction(() => Maths.YEARS.reduce((n, y) => n + Progress.yearStars(y), 0) > 0); await other.close(); step('the stars appear on a second device');

    // With iphoneLeaderboard set to false, the iPhone app never mentions the leaderboard, and saving a child leaves their choice alone. Android is not changed.
    for (const phone of ['ios', 'android']) {
      const p = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage(), shown = phone !== 'ios', before = sql(`select string_agg(on_leaderboard::text, ',' order by k.id) from learner_profiles k join auth.users u on u.id = k.parent_id where u.email = '${parent}'`); p.setDefaultTimeout(8000);
      assert(before.includes('true'));
      await p.addInitScript((name) => { let c; window.Capacitor = { getPlatform: () => name }; Object.defineProperty(window, 'MathsConfig', { get: () => c, set: (v) => { c = { ...v, iphoneLeaderboard: false }; } }); }, phone);
      const says = async (where) => assert.equal(/leaderboard|\bleagues?\b|\braces\b/i.test(await p.locator('body').innerText()), shown, `${phone}: ${where}`);
      await p.goto(url); await p.locator('.invite').waitFor(); await says('home'); await p.locator('.planks [data-grown]').click(); await p.locator('#grownaccount [data-acc=in]').waitFor(); await says('grown-ups'); await p.locator('#grownclose').click();
      await p.locator('.invite [data-acc=up]').click(); await says('sign-up'); await p.locator('#accounts [data-acc=in]').click(); await p.fill('[name=email]', parent); await p.fill('[name=password]', 'better horse 11'); await p.locator('[data-form=in] .btn').click(); await p.locator('.who').waitFor(); await says('signed in');
      await p.locator('.planks [data-grown]').click(); await p.locator('.mykids').waitFor(); await says('settings'); await p.locator('.mykids [data-acc=edit]').first().click(); await p.locator('[data-form=kid]').waitFor(); await says('edit a child'); assert.equal(await p.locator('[data-acc=rename]').count(), shown ? 1 : 0);
      await p.locator('[data-form=kid] .btn').click(); await p.locator('[data-form=kid]').waitFor({ state: 'hidden' }); assert.equal(sql(`select string_agg(on_leaderboard::text, ',' order by k.id) from learner_profiles k join auth.users u on u.id = k.parent_id where u.email = '${parent}'`), before);
      await p.goto(url + '#/leaderboard'); await p.reload(); await p.locator('.who, [data-rd=everyone]').first().waitFor(); assert.equal(await p.locator('[data-rd=everyone]').count(), shown ? 1 : 0, `${phone}: opening the address`); await p.close();
    }
    step('the leaderboard can be hidden in the iPhone app only');

    // Sign-up before a quiz: each kind of app follows its own switch, and nobody is asked while accounts are off.
    for (const [name, off, asks] of [['web', false, true], ['android', false, true], ['ios', false, false], ['web', true, false]]) {
      const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })).newPage(); p.setDefaultTimeout(8000);
      await p.addInitScript(([n, none]) => { let c; if (n !== 'web') window.Capacitor = { getPlatform: () => n }; Object.defineProperty(window, 'MathsConfig', { get: () => c, set: (v) => { c = { ...(none ? {} : v), webSignUpFirst: true, androidSignUpFirst: true, iphoneSignUpFirst: false }; } }); }, [name, off]);
      await p.goto(url); await p.locator('[data-year="1"]').click(); await p.locator('[data-topic="y1-add"]').click(); await p.locator('[data-level="0"]').click();
      if (asks) { await p.getByText('Ask a grown-up to sign up').waitFor(); assert.equal(await p.locator('#track').count(), 0); } else { await p.locator('#track').waitFor(); assert.equal(await p.locator('dialog[open]').count(), 0); }
      if (asks && name === 'web') {
        await p.locator('#accounts .row [data-acc=in]').click(); await p.fill('[name=email]', parent); await p.fill('[name=password]', 'better horse 11'); await p.locator('[data-form=in] .btn').click(); await p.locator('#accounts').waitFor({ state: 'hidden' });
        await p.locator('#track').waitFor(); await p.reload(); await p.locator('[data-year="1"]').click(); await p.locator('[data-topic="y1-add"]').click(); await p.locator('[data-level="0"]').click(); await p.locator('#track').waitFor();
      }
      if (name === 'ios') {
        // Typing in a dialog must not answer the question behind it.
        await p.locator('#app [data-acc=streak]').click(); await p.locator('#accounts [data-acc=up]').click(); await p.locator('[name=email]').click(); await p.keyboard.type('mum123'); await p.keyboard.press('Backspace');
        assert.equal(await p.inputValue('[name=email]'), 'mum12'); assert.equal(await p.locator('.opts .no,.opts .yes,[data-next]').count(), 0); assert.equal(await p.evaluate(() => document.getElementById('entry')?.textContent || ''), '');
      }
      await p.close();
    }
    { const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })).newPage(), second = `second-${run}@example.com`; p.setDefaultTimeout(8000);
      await p.addInitScript(() => { let c; Object.defineProperty(window, 'MathsConfig', { get: () => c, set: (v) => { c = { ...v, webSignUpFirst: true }; } }); });
      await p.goto(url); await p.locator('[data-year="1"]').click(); await p.locator('[data-topic="y1-add"]').click(); await p.locator('[data-level="1"]').click(); await p.locator('#accounts [data-acc=up]').click();
      await p.fill('[name=email]', second); await p.fill('[name=password]', PASS); await p.check('[name=adult]'); await p.locator('[data-form=up] .btn').click(); await p.locator('[data-acc=playnow]').click(); await p.locator('#track').waitFor();
      await p.reload(); await p.locator('[data-year="1"]').click(); await p.locator('[data-topic="y1-add"]').click(); await p.locator('[data-level="1"]').click(); await p.locator('#track').waitFor();
      // The link opens in the same browser.
      const q = await p.context().newPage(); await q.goto((await link(second)).replace(/redirect_to=[^&]*/, `redirect_to=${encodeURIComponent(url)}`)); console.log('   landed on', q.url().slice(0, 40)); if (q.url().startsWith(url)) { await q.locator('[data-form=kid]').waitFor(); await q.fill('[name=name]', 'Mia'); await q.locator('[data-form=kid] .btn').click(); await q.locator('.who', { hasText: 'Mia' }).waitFor(); await p.locator('[data-home],[data-topics]').first().waitFor(); }
      await p.context().close(); sql(`delete from auth.users where email = '${second}'`); step('after signing up the quiz starts at once, and the link can wait'); }
    // What the child picked on a page with a round of its own starts by itself after signing in, too. Closing the box forgets it.
    for (const [page2, tap, seen] of [['#/trainer', '[data-tt=start]', '#ttcount'], ['#/starting-check', '[data-sc=start]', '.unsure'], ['#/sats', '[data-sp=quick]', '#board h2'], ['#/daily-mix', '[data-mix=start]', '#track']]) {
      const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })).newPage(); p.setDefaultTimeout(8000);
      await p.addInitScript(() => { let c; Object.defineProperty(window, 'MathsConfig', { get: () => c, set: (v) => { c = { ...v, webSignUpFirst: true }; } }); });
      await p.goto(url + page2); await p.locator(tap).first().click(); await p.locator('#accounts .row [data-acc=in]').click(); assert.equal(await p.locator(seen).count(), 0);
      await p.fill('[name=email]', parent); await p.fill('[name=password]', 'better horse 11'); await p.locator('[data-form=in] .btn').click(); await p.locator(seen).first().waitFor(); assert.equal(await p.locator('dialog[open]').count(), 0); await p.context().close();
    }
    step('the trainer, the Starting Check, SATs Prep and the Daily Mix start by themselves after signing in');
    step('a quiz waits for sign-up on the web and Android, not on iPhone or with accounts off'); step('typing in a dialog leaves the question alone');


    await page.reload(); await page.locator('.who').waitFor(); await page.locator('.planks [data-grown]').click(); await page.locator('[data-acc=setpin]', { hasText: 'Set a PIN' }).click(); await grownUp(page, 'better horse 11'); await page.getByText('PIN saved').waitFor(); await page.reload(); await page.locator('.who').waitFor(); await page.locator('.planks [data-grown]').click(); await page.locator('[data-acc=setpin]', { hasText: 'Change PIN' }).waitFor(); await page.locator('[data-acc=goodbye]').click(); await page.fill('[data-form=pin] [name=pin]', '2580'); await page.locator('[data-form=pin] .btn').click(); await page.fill('[name=word]', 'DELETE'); await look('delete'); await page.locator('[data-form=delete] .btn').click(); await page.locator('.invite').waitFor(); assert.equal(sql(`select count(*) from auth.users where email = '${parent}'`), '0'); step('a parent can delete everything');
    // The browser itself logs each refused request, so the wrong code and password we typed show up here.
    const real = errors.filter((e) => !/status of 4(0[03]|22)/.test(e)); assert.deepEqual(real, []);
  } catch (e) { if (OUT) await page.screenshot({ path: path.join(OUT, 'failed.png') }); console.error(e.message.slice(0, 900), errors); process.exitCode = 1; }
  sql(`delete from auth.users where email like '%@board.test' or email = '${parent}'`);
  if (faults.length) { console.log(`${faults.length} layout faults`); [...new Set(faults)].forEach((f) => console.log('  ' + f)); process.exitCode = 1; } else console.log('0 layout faults');
  await browser.close(); server.close();
})();
