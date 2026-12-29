// Plays leagues, races, rewards and the parent's settings for them in a real browser against a real local Supabase.
// Needs Playwright and "npx supabase start". Run: node tests/riders.js [folder for pictures]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), OUT = process.argv[2], DB = 'postgresql://postgres:postgres@127.0.0.1:55322/postgres', bin = process.env.SUPABASE_BIN;
const env = JSON.parse(execFileSync(bin || 'npx', [...(bin ? [] : ['supabase']), 'status', '-o', 'json'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })), sql = (q) => execFileSync('psql', [DB, '-qtAX', '-v', 'ON_ERROR_STOP=1', '-c', q], { encoding: 'utf8' }).trim();
process.env.NEXT_PUBLIC_SUPABASE_URL = env.API_URL; process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = env.PUBLISHABLE_KEY;
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' }, SIZES = [[360, 640], [390, 844], [820, 1180], [1440, 900]], run = Date.now().toString(36), PASS = 'correct horse 9';

(async () => {
  const route = await import('../api/challenges/quick-match.ts');
  const server = http.createServer(async (q, r) => {
    const f = q.url.split('?')[0].replace(/^\/$/, '/index.html');
    if (f === '/api/challenges/quick-match') { let body = ''; for await (const c of q) body += c; const a = await route.POST(new Request('http://x' + f, { method: 'POST', headers: { authorization: q.headers.authorization || '' }, body })); return r.writeHead(a.status, { 'content-type': 'application/json' }).end(await a.text()); }
    if (f === '/config.js') return r.writeHead(200, { 'content-type': 'text/javascript' }).end(`window.MathsConfig=${JSON.stringify({ supabaseUrl: env.API_URL, supabaseKey: env.PUBLISHABLE_KEY })}`);
    fs.readFile(path.join(root, path.normalize(f)), (e, d) => (e ? r.writeHead(f === '/favicon.ico' ? 204 : 404).end() : r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/plain' }).end(d)));
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch(), errors = [], faults = [], step = (s) => console.log('  ok  ' + s);

  const family = async (name, year, board = true) => {
    const email = `${name}-${run}@example.com`.toLowerCase(), made = await (await fetch(`${env.API_URL}/auth/v1/admin/users`, { method: 'POST', headers: { apikey: env.SECRET_KEY, authorization: `Bearer ${env.SECRET_KEY}`, 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASS, email_confirm: true }) })).json();
    const id = sql(`insert into learner_profiles (parent_id, display_name, year_group, on_leaderboard, mascot_id) values ('${made.id}', '${name}', ${year}, ${board}, 'fox') returning id`);
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', deviceScaleFactor: 2 })).newPage(); page.setDefaultTimeout(8000);
    page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.addInitScript(() => { window.claude = { hot: { snapshot: (f) => { window.state = f; }, data: null } }; });
    await page.goto(url); await page.locator('.invite [data-acc=up]').click(); await page.locator('#accounts [data-acc=in]').click(); await page.fill('[name=email]', email); await page.fill('[name=password]', PASS); await page.locator('[data-form=in] .btn').click(); await page.locator(':is(.planks,.hubbar) [data-hub=rewards]').waitFor();
    return { page, id, parent: made.id, handle: sql(`select display_handle from rider_profiles where id = '${id}'`) };
  };
  const look = async (page, name) => {
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      for (const f of await page.evaluate(() => {
        const bad = [], dlg = [...document.querySelectorAll('dialog[open]')].pop(), area = dlg || document.getElementById('app');
        if (document.documentElement.scrollWidth > innerWidth) bad.push('sideways scroll'); if (dlg && dlg.scrollWidth > dlg.clientWidth + 1) bad.push('dialog scrolls sideways');
        for (const b of area.querySelectorAll('button:not(.check .link):not(.note .link),select,input:not([type=checkbox]):not([type=hidden])')) { if (!b.offsetParent) continue; const r = b.getBoundingClientRect(), n = (b.textContent || b.name).trim().slice(0, 24); if (r.height < 43.5 || r.width < 43.5) bad.push(`small "${n}" ${Math.round(r.width)}x${Math.round(r.height)}`); if (b.tagName === 'BUTTON' && b.scrollWidth > b.clientWidth + 1 && !b.matches('.bell')) bad.push(`cut off "${n}"`); if (!b.closest('.planks') && (r.left < -0.5 || r.right > innerWidth + 0.5)) bad.push(`off screen "${n}"`); }
        const m = area.textContent.match(/undefined|NaN|null|\[object/); if (m) bad.push(`stray text ${m[0]}`);
        return bad;
      })) faults.push(`${name} ${width}x${height}: ${f}`);
      if (OUT && (width === 390 || width === 1440)) { fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, `${name}-${width}.png`), fullPage: !(await page.locator('dialog[open]').count()) }); }
    }
    await page.setViewportSize({ width: 390, height: 844 });
  };
  // Answers the round on the screen, with a given number wrong.
  const play = (page, wrong = 0) => page.evaluate((w) => {
    const app = document.getElementById('app'), $ = (s) => app.querySelector(s), S = () => window.state();
    for (let i = 0, n = S().qs.length; i < n; i++) {
      const q = S().qs[i], put = (v) => { if (q.options) return app.querySelectorAll('.opts button')[q.options.indexOf(v)].click(); for (const c of String(v).replace('-', '−').replace(/,/g, '')) $(`[data-key="${c}"]`).click(); $('[data-key=go]').click(); };
      if (i < w) { const bad = q.options ? q.options.filter((o) => o !== q.answer) : ['98765', '98764']; put(bad[0]); if (!$('[data-next]')) put(bad[1] ?? q.answer); }
      if (!$('[data-next]')) put(q.answer);
      $('[data-next]').click(); while ($('.puzzle')) $('[data-brain=next]') ? $('[data-brain=next]').click() : $('[data-pick]').click();
    }
  }, wrong);
  const hub = async (page, name) => { await page.evaluate((n) => { location.hash = { board: '#/leaderboard', races: '#/challenges', rewards: '#/rewards' }[n]; }, name); await page.locator(`.hubtabs [data-hub=${name}][aria-pressed=true]`).waitFor(); await page.waitForFunction(() => !/Getting your/.test(document.getElementById('hub')?.textContent || 'Getting your')); };
  const text = (page, s) => page.locator(s).innerText(), closeCheer = async (page) => { if (await page.locator('#cheer[open]').count()) await page.locator('[data-rd=cheered]').click(); };
  const made = [];
  try {
    sql("update challenges set status = 'expired' where status = 'open'");
    const a = await family('Ana', 5), b = await family('Ben', 5), shy = await family('Cat', 5, false); made.push(a.parent, b.parent, shy.parent);
    // Three more riders fill the league a little.
    for (let i = 1; i <= 4; i++) sql(`insert into rider_profiles (id, parent_id, display_handle, year_level, active_mascot, equipped_skin, equipped_title) values (gen_random_uuid(), '${a.parent.slice(0, -1)}0', 'Zed${run}${i}', 5, 'felix_fox', '${['default', 'racing_goggles', 'golden_edition', 'lucky_rider_chest'][i - 1]}', '${i === 2 ? 'Fraction Flyer' : 'Rookie Rider'}')`);
    await look(a.page, 'home');

    await hub(a.page, 'board'); assert.match(await text(a.page, '#hub'), /Play a round to join/); await look(a.page, 'league-empty');
    assert.match(await text(a.page, '.hubpills'), /Streak Shields: 1\/2/); assert.match(await text(a.page, '#goal'), /\/ 5,000/); step('before the first round of the week, the league invites the child to play');

    // A bot race.
    await hub(a.page, 'races'); await look(a.page, 'races-empty'); await a.page.locator('[data-rd=level0]').click(); await a.page.locator('[data-rd=quick]').click(); await a.page.locator('.racemeet .botpill').waitFor(); await look(a.page, 'race-meet');
    const seed = sql(`select question_seed || ':' || topic_slug from challenges where challenger_id = '${a.id}'`); await a.page.locator('[data-rd=start]').click(); await a.page.locator('#track').waitFor(); assert.match(await text(a.page, '.against'), /Easy race with \w+/); assert.equal(await a.page.locator('#ghost').count(), 1); assert.equal(await a.page.locator('[data-swap]').count(), 0); await look(a.page, 'race-play');
    const asked = await a.page.evaluate(() => JSON.stringify(window.state().qs)); sql(`update challenges set opponent_score = 7 where challenger_id = '${a.id}'`);
    await play(a.page); await a.page.locator('#result .race.won').waitFor(); assert.equal(await text(a.page, '#result .xp b'), '+150 XP'); assert.match(await text(a.page, '.stars1'), /\+15/); assert.match(await text(a.page, '.ring'), /more .* to unlock/); await look(a.page, 'race-won');
    assert.equal(sql(`select total_xp || ',' || weekly_xp from learner_profiles where id = '${a.id}'`), '150,150'); step('a child races a bot at once, wins, and sees XP, stars and the ring to the next reward');
    await a.page.locator('.stickers [data-sticker=high_five]').first().click(); await a.page.locator('.stickers [data-sticker=high_five][aria-pressed=true]').first().waitFor();

    // The next real rider gets that run, with the same questions.
    await hub(b.page, 'races'); await b.page.locator('[data-rd=level0]').click(); await b.page.locator('[data-rd=quick]').click(); await b.page.locator('.racemeet').waitFor(); assert.equal(await b.page.locator('.racemeet .botpill').count(), 0); assert.match(await text(b.page, '.racemeet'), new RegExp(a.handle)); assert(!(await text(b.page, '.racemeet')).includes('Ana'));
    await b.page.locator('[data-rd=start]').click(); await b.page.locator('#track').waitFor(); assert.equal(sql(`select question_seed || ':' || topic_slug from challenges where opponent_id = '${b.id}'`), seed); assert.equal(await b.page.evaluate(() => JSON.stringify(window.state().qs)), asked);
    await play(b.page, 4); await b.page.locator('#result .race.lost').waitFor(); await b.page.locator('#result [data-sticker=whoa_fast]').click(); await b.page.locator('#result [data-sticker=whoa_fast][aria-pressed=true]').waitFor(); step('the next real rider in the year races that run, with the very same questions');
    await hub(a.page, 'races'); await a.page.getByText('says “Whoa, fast!”').waitFor(); await look(a.page, 'races'); assert.equal(sql(`select count(*) from notification_logs where learner_id = '${a.id}' and type = 'race_result'`), '1'); step('the sticker and the race news reach the first rider');

    await hub(shy.page, 'races'); await shy.page.locator('[data-rd=quick]').click(); await shy.page.locator('.racemeet .botpill').waitFor(); await shy.page.locator('.racemeet [data-acc=close]').first().click(); step('a child who is not on the leaderboard races a bot');
    // A room code.
    await a.page.locator('[data-rd=room]').click(); await a.page.locator('.code.big').waitFor(); const code = await text(a.page, '.code.big b'); await look(a.page, 'room'); await a.page.locator('.racemeet .row [data-acc=close]').click(); await a.page.locator('#hub .code', { hasText: code }).waitFor();
    await b.page.locator('[data-hub=races]').first().click(); await b.page.fill('#roomcode', 'ZZZZZZ'); await b.page.locator('[data-rdform=join] .btn').click(); await b.page.getByText('We could not find that code').waitFor(); await b.page.fill('#roomcode', code.toLowerCase()); await b.page.locator('[data-rdform=join] .btn').click(); await b.page.locator('[data-rd=start]').click(); await play(b.page, 1); await b.page.locator('#result .race').waitFor(); assert.match(await text(b.page, '#result .race'), /Waiting for your rival/); await closeCheer(b.page);
    await hub(a.page, 'rewards'); await hub(a.page, 'races'); await a.page.locator('#hub [data-rd=go]').first().click(); await a.page.locator('[data-rd=start]').click(); await play(a.page, 0); await a.page.locator('#result .race.won').waitFor(); await closeCheer(a.page); step('two friends race with a code');

    // The league.
    for (const [i, xp] of [[1, 900], [2, 700], [3, 420], [4, 90]]) sql(`insert into weekly_league_entries (rider_id, year_level, league_bucket_id, week_start, weekly_xp) select r.id, 5, e.league_bucket_id, e.week_start, ${xp} from rider_profiles r, weekly_league_entries e where r.display_handle = 'Zed${run}${i}' and e.rider_id = '${a.id}'`);
    await hub(a.page, 'board'); assert.equal(await a.page.locator('.podium li').count(), 3); assert(!/Turtle|Panda|Koala/.test(await text(a.page, '.podium'))); assert.equal(await a.page.locator('.rows .bot').count(), 3); assert.match(await text(a.page, '.myplace'), /XP to pass Zed/); assert.match(await text(a.page, '#weekleft'), /^(\d+ days?( \d+ hours?)?|\d+ hours?( \d+ minutes?)?|\d+ minutes?)$/); assert(!/Ana|Ben|Cat/.test(await text(a.page, '.hub'))); await look(a.page, 'league'); step('the league shows a podium of real riders, bots without a place, and the XP to pass the next rider');
    await hub(shy.page, 'board'); assert.match(await text(shy.page, '#hub'), /Only your family can see you/); await shy.page.locator('[data-rd=everyone]').click(); await shy.page.locator('#lbrows').waitFor(); await look(shy.page, 'everyone');

    // Rewards.
    sql(`update rider_profiles set total_stars = 292 where id = '${a.id}'`); await a.page.goto(url); await a.page.locator(':is(.planks,.hubbar) [data-hub=rewards]').waitFor();
    await a.page.locator('[data-year="5"]').click(); await a.page.locator('[data-topic="y5-place"]').click(); await a.page.locator('[data-level="1"]').click(); await play(a.page); await a.page.locator('#cheer[open]').waitFor(); assert.match(await text(a.page, '#cheer'), /Racing Goggles[\s\S]*Neon Space Track/); await look(a.page, 'unlocked');
    await a.page.locator('#cheer li', { hasText: 'Neon Space Track' }).locator('[data-rd=equip]').click(); await a.page.locator('#cheer li', { hasText: 'Neon Space Track' }).locator('[aria-pressed=true]').waitFor(); await a.page.locator('[data-rd=cheered]').click(); assert.equal(await a.page.locator('body.neon').count(), 1);
    await hub(a.page, 'rewards'); for (const n of ['Racing Goggles', 'Fraction Flyer', 'Starburst Celebration']) { await a.page.locator('.shelf li', { hasText: n }).locator('[data-rd=equip]').click(); await a.page.locator('.shelf li', { hasText: n }).locator('[aria-pressed=true]').waitFor(); } await look(a.page, 'rewards');
    assert.equal(sql(`select concat_ws(',', equipped_skin, equipped_title, equipped_track, equipped_confetti) from rider_profiles where id = '${a.id}'`), 'racing_goggles,Fraction Flyer,neon_space_track,starburst_celebration');
    await a.page.locator('[data-home]').click(); await a.page.locator('[data-year="5"]').click(); await a.page.locator('[data-topic="y5-place"]').click(); await a.page.locator('[data-level="0"]').click(); await look(a.page, 'neon'); step('rewards unlock with a celebration, and one tap puts them on');

    // The parent's side.
    const p = a.page; await p.goto(url); await p.locator(':is(.planks,.hubbar) [data-hub=rewards]').waitFor(); await p.locator('.planks [data-grown]').click(); if (await p.locator('[data-acc=unlock]').count()) { await p.locator('[data-acc=unlock]').click(); await p.fill('[data-form=gate] [name=password]', PASS); await p.locator('[data-form=gate] .btn').click(); }
    await p.locator('[data-rdform=reward]').waitFor(); const stars = +sql(`select total_stars from rider_profiles where id = '${a.id}'`);
    await p.fill('[name=title]', 'Movie <b>Night</b>'); await p.fill('[name=stars]', String(stars + 5)); await p.locator('[data-rdform=reward] .btn').click(); await p.locator('.ownlist', { hasText: 'Movie <b>Night</b>' }).waitFor(); assert.match(await text(p, '#riderset'), /managed and fulfilled by parents—not MathsRide/);
    await p.locator('[data-rdform=vault] [name=target]').fill('10'); await p.locator('[data-rdform=vault] .btn').click(); await p.getByText('So far: 0').waitFor(); await p.locator('[data-rdpref]').uncheck(); await p.waitForTimeout(300); assert.equal(sql(`select notifications_enabled from rider_profiles where id = '${a.id}'`), 'f'); await look(p, 'grown-ups');
    await p.locator('[data-rd=certificate][data-n="300"]').click(); await p.locator('.paper').waitFor(); await look(p, 'certificate'); assert.equal(await p.locator('[data-rd=print]').count(), 1); await p.locator('[data-rd=paperclose]').click(); await p.locator('[data-rd=certificate][data-n="1000"]').click(); assert.equal(await p.locator('[data-rd=print]').count(), 0); await p.locator('[data-rd=paperclose]').click(); await p.locator('#grownclose').click();
    await p.locator('[data-year="5"]').click(); await p.locator('[data-topic="y5-place"]').click(); await p.locator('[data-level="1"]').click(); await play(p); await p.locator('#cheer[open]').waitFor(); assert.match(await text(p, '#cheer'), /Movie <b>Night<\/b>/); await p.locator('[data-rd=cheered]').click();
    await hub(p, 'races'); await p.locator('[data-rd=goalfamily]').click(); await p.getByText('You did it together!').waitFor(); await hub(p, 'rewards'); await p.locator('#hub').getByText('You earned it! Tell your grown-up.').waitFor();
    await p.locator('.avatar').click(); await p.locator('[data-acc=unlock],[data-rd=redeem]').first().waitFor(); if (await p.locator('[data-acc=unlock]').count()) { await p.locator('[data-acc=unlock]').click(); if (await p.locator('[data-form=gate]').count()) { await p.fill('[data-form=gate] [name=password]', PASS); await p.locator('[data-form=gate] .btn').click(); } } await look(p, 'earned'); await p.locator('[data-rd=redeem]').click(); await p.locator('.ownlist em', { hasText: 'Redeemed' }).waitFor(); step('a parent adds a reward, the child earns it, and the parent marks it as redeemed');
    assert.deepEqual(errors.filter((e) => !/status of 40[04]/.test(e)), []);
    // With only iphoneRaces off, the iPhone app keeps the league and rewards and mentions races only for a reward already won on the website.
    const i = await a.page.context().newPage(); i.setDefaultTimeout(8000); await i.addInitScript(() => { let c; window.Capacitor = { getPlatform: () => 'ios' }; Object.defineProperty(window, 'MathsConfig', { get: () => c, set: (v) => { c = { ...v, iphoneRaces: false }; } }); });
    await i.goto(url); await i.locator(':is(.planks,.hubbar) [data-hub=rewards]').waitFor(); assert.equal(await i.locator(':is(.planks,.hubbar) [data-hub]').count(), 2); await i.goto(url + '#/challenges'); await i.reload(); await i.locator(':is(.planks,.hubbar) [data-hub=rewards]').waitFor(); assert.equal(await i.locator('.racepick').count(), 0);
    for (const n of ['board', 'rewards']) { await i.locator(`[data-hub=${n}]`).first().click(); await i.locator('#hub .goal,#hub .shelf').waitFor(); assert(!/\brac(e|es)\b/i.test((await text(i, '.hub')).replace(/Race Champion\s+Title · 3 races won/, '')), `races are mentioned on ${n}`); }
    await i.close(); step('with races off on iPhone, the league and rewards stay');
    // Hidden where the leaderboard is hidden.
    const q = await a.page.context().newPage(); q.setDefaultTimeout(8000); await q.addInitScript(() => { let c; window.Capacitor = { getPlatform: () => 'ios' }; Object.defineProperty(window, 'MathsConfig', { get: () => c, set: (v) => { c = { ...v, iphoneLeaderboard: false }; } }); });
    await q.goto(url); await q.locator(':is(.planks,.hubbar) [data-hub=rewards]').waitFor(); assert.equal(await q.locator(':is(.planks,.hubbar) [data-hub]').count(), 1); await q.goto(url + '#/challenges'); await q.reload(); await q.locator(':is(.planks,.hubbar) [data-hub=rewards]').waitFor(); step('with the leaderboard hidden on iPhone, only Rewards is left');
  } catch (e) { console.error(e.message.slice(0, 1200), errors); if (OUT) for (const [i, c] of browser.contexts().entries()) await c.pages()[0].screenshot({ path: path.join(OUT, `failed-${i}.png`) }).catch(() => {}); process.exitCode = 1; }
  sql(`delete from rider_profiles where display_handle like 'Zed${run}%'; delete from auth.users where email like '%-${run}@example.com'`);
  if (faults.length) { console.log(`${faults.length} layout faults`); [...new Set(faults)].forEach((f) => console.log('  ' + f)); process.exitCode = 1; } else console.log('0 layout faults');
  await browser.close(); server.close();
})();
