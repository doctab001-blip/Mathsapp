// Checks accounts, scoring, streaks, the leaderboard and reminders against a real local Supabase.
// Needs Docker, psql and the Supabase command line tool. Run: npx supabase start, then: node tests/cloud.js
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), { randomUUID } = require('crypto');
const root = path.join(__dirname, '..'), URL_ = process.env.TEST_URL || 'http://127.0.0.1:55321', MAIL = 'http://127.0.0.1:55324', DB = 'postgresql://postgres:postgres@127.0.0.1:55322/postgres';
const env = JSON.parse(execFileSync(process.env.SUPABASE_BIN || 'npx', [...(process.env.SUPABASE_BIN ? [] : ['supabase']), 'status', '-o', 'json'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
vm.runInThisContext(fs.readFileSync(path.join(root, 'vendor/supabase.js'), 'utf8') + ';globalThis.supabase=supabase');
globalThis.window = globalThis;
require('../questions/core.js'); for (let y = 1; y <= 9; y++) require(`../questions/year${y}.js`);

const sql = (q) => execFileSync('psql', [DB, '-qtAX', '-v', 'ON_ERROR_STOP=1', '-c', q], { encoding: 'utf8' }).trim();
const client = (key = env.PUBLISHABLE_KEY) => supabase.createClient(URL_, key, { auth: { persistSession: false } });
const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
const refused = async (p, what) => { const { data, error, count } = await p; assert(error || (Array.isArray(data) && data.length === 0), `${what} should be refused, got ${JSON.stringify(data ?? count)}`); };
const run = Date.now().toString(36), users = [];
let done = 0; const test = async (name, f) => { await f(); done++; console.log('  ok  ' + name); };

const join = async (name, timezone = 'UTC') => {
  const c = client(), email = `${name}-${run}@example.com`;
  ok(await c.auth.signUp({ email, password: 'correct horse 9', options: { data: { timezone, guardian: true } } })); users.push(email);
  let code; for (let i = 0; i < 40 && !code; i++) { const { messages } = await (await fetch(`${MAIL}/api/v1/search?query=to:${email}`)).json(); if (messages.length) code = /token=([^&"]+)/.exec((await (await fetch(`${MAIL}/api/v1/message/${messages[0].ID}`)).json()).HTML)[1]; else await new Promise((r) => setTimeout(r, 100)); }
  ok(await c.auth.verifyOtp({ token_hash: code, type: 'signup' }));
  return Object.assign(c, { me: ok(await c.auth.getUser()).user.id, email });
};
const kid = async (c, display_name, year_group, on_leaderboard = true) => ok(await c.from('learner_profiles').insert({ parent_id: c.me, display_name, year_group, on_leaderboard }).select('*').single());
const row = async (c, id) => ok(await c.from('learner_profiles').select('*').eq('id', id).single());
const play = (c, id, { topic = 'y4-round', level = 'easy', right = 10, total = 10, round = randomUUID() } = {}) => c.rpc('submit_quiz_score', { p_round_id: round, p_learner_id: id, p_topic_id: topic, p_difficulty: level, p_correct: right, p_total: total });
const today = (zone = 'UTC', back = 0) => sql(`select (now() at time zone '${zone}')::date - ${back}`);

(async () => {
  const a = await join('ana', 'Asia/Riyadh'), b = await join('ben');
  let sam;

  await test('opening the link in the sign-up email makes the parent account with the right time zone', async () => {
    const acc = ok(await a.from('parent_accounts').select('*'));
    assert.equal(acc.length, 1); assert.equal(acc[0].email, a.email); assert.equal(acc[0].timezone, 'Asia/Riyadh'); assert.equal(acc[0].notification_prefs.preferred_hour, 16); assert.deepEqual(['daily_reminder', 'streak_save', 'weekly_summary'].map((k) => acc[0].notification_prefs[k]), [false, false, false]); ok(await a.from('parent_accounts').update({ notification_prefs: { ...acc[0].notification_prefs, daily_reminder: true, streak_save: true, weekly_summary: true } }).eq('id', a.me));
  });
  await test('children get the buddy for their stage and start off the leaderboard', async () => {
    sam = ok(await a.from('learner_profiles').insert({ parent_id: a.me, display_name: 'Sam', year_group: 4 }).select('*').single());
    assert.deepEqual([sam.mascot_id, sam.on_leaderboard, sam.streak_freezes, sam.total_xp], ['fox', false, 1, 0]);
    assert.equal(ok(await b.from('public_leaderboard').select('*').eq('learner_id', sam.public_id)).length, 0);
    ok(await a.from('learner_profiles').update({ on_leaderboard: true }).eq('id', sam.id));
  });
  await test('full names, emails, phone numbers and links are refused as nicknames', async () => {
    for (const n of ['Sam Smith', 'o@x.com', 'sam.com', '0501234567', '', 'x'.repeat(17), '<b>']) await refused(a.from('learner_profiles').insert({ parent_id: a.me, display_name: n, year_group: 4 }).select(), `nickname "${n}"`);
    ok(await a.from('learner_profiles').delete().eq('id', (await kid(a, 'عمر', 2, false)).id));
  });
  await test('a parent cannot write XP, stars, streaks, scores or notices', async () => {
    for (const col of ['total_xp', 'weekly_xp', 'total_stars', 'current_streak', 'longest_streak', 'streak_freezes', 'last_active_date', 'week_start', 'board_blocked', 'public_id', 'mascot_id', 'board_name', 'parent_id', 'imported_at'])
      await refused(a.from('learner_profiles').update({ [col]: { last_active_date: today(), week_start: today(), board_blocked: true, public_id: randomUUID(), mascot_id: 'owl', board_name: 'Real Name', parent_id: b.me, imported_at: null }[col] ?? 2 }).eq('id', sam.id).select(), `update ${col}`);
    await refused(a.from('learner_profiles').insert({ parent_id: a.me, display_name: 'Cheat', year_group: 1, total_xp: 9999 }).select(), 'insert with XP');
    await refused(a.from('score_events').insert({ id: randomUUID(), learner_id: sam.id, year_group: 4, topic_id: 'y4-round', difficulty: 'easy', correct_count: 1, total_questions: 1, xp_awarded: 999, stars_awarded: 1 }).select(), 'insert score');
    await refused(a.from('notification_logs').insert({ parent_id: a.me, type: 'streak_save', channel: 'in_app', title: 'x', body: 'x', local_day: today() }).select(), 'insert notice');
    await refused(a.from('parent_accounts').update({ email: 'victim@example.com' }).eq('id', a.me).select(), 'change the reminder email');
    await refused(a.from('learner_progress').insert({ learner_id: sam.id, topic_id: 'y4-round', difficulty: 'easy', stars: 3 }).select(), 'insert stars');
    await refused(a.rpc('claim_due_notifications'), 'reminder job');
  });
  await test('XP is 10, 15 and 25 a right answer, and stars count only improvements', async () => {
    let r = ok(await play(a, sam.id, { right: 6 })); assert.deepEqual([r.xp, r.new_stars, r.current_streak], [60, 2, 1]);
    r = ok(await play(a, sam.id, { right: 10 })); assert.deepEqual([r.xp, r.new_stars, r.current_streak], [100, 1, 1]);
    r = ok(await play(a, sam.id, { right: 2 })); assert.deepEqual([r.xp, r.new_stars], [20, 0]);
    r = ok(await play(a, sam.id, { level: 'medium' })); assert.equal(r.xp, 150);
    r = ok(await play(a, sam.id, { level: 'hard', right: 15, total: 15 })); assert.equal(r.xp, 375);
    const k = await row(a, sam.id); assert.deepEqual([k.total_xp, k.weekly_xp, k.total_stars, k.last_active_date], [705, 705, 9, today('Asia/Riyadh')]);
    assert.equal(ok(await a.from('score_events').select('*').eq('learner_id', sam.id)).length, 5);
  });
  await test('a parent can ask for another made-up name, only for their own child, and names never repeat', async () => {
    const got = ok(await a.rpc('change_board_name', { p_learner_id: sam.id })); assert.notEqual(got, sam.board_name); assert.equal((await row(a, sam.id)).board_name, got); sam.board_name = got; assert.equal(ok(await client().from('public_leaderboard').select('display_name').eq('learner_id', sam.public_id).single()).display_name, got);
    await refused(b.rpc('change_board_name', { p_learner_id: sam.id }), 'renaming another child'); await refused(client().rpc('change_board_name', { p_learner_id: sam.id }), 'a guest renaming');
    assert(!/p\.display_name/.test(sql(`select pg_get_viewdef('public_leaderboard')`)));
    // 3,200 children is more than the 1,600 plain names, so some must get a number.
    assert.match(sql(`begin; insert into auth.users (id, email, aud, role) select gen_random_uuid(), 'n' || g || '@board.test', 'authenticated', 'authenticated' from generate_series(1, 400) g; insert into learner_profiles (parent_id, display_name, year_group, mascot_id) select id, 'x', 1, 'frog' from auth.users, generate_series(1, 8) where email like 'n%@board.test'; select 'unique=' || (count(*) = count(distinct board_name) and count(*) >= 3200) from learner_profiles; rollback`), /unique=true/);
  });
  await test('the same round sent twice counts once', async () => {
    const k = await kid(b, 'Twice', 1), round = randomUUID(), args = { topic: 'y1-count', round };
    const both = await Promise.all([play(b, k.id, args), play(b, k.id, args), play(b, k.id, args)]); both.forEach(ok);
    assert.equal(both.filter((r) => !r.data.repeat).length, 1); assert.equal((await row(b, k.id)).total_xp, 100);
    const rounds = await Promise.all(Array.from({ length: 5 }, () => play(b, k.id, { topic: 'y1-count' }))); rounds.forEach(ok); assert.equal((await row(b, k.id)).total_xp, 600);
  });
  await test('impossible rounds and other families’ children are refused', async () => {
    for (const x of [{ right: 11 }, { right: -1 }, { right: 500, total: 500 }, { right: 9, total: 9 }, { topic: 'nope' }, { level: 'expert' }, { right: null }, { total: null }]) await refused(play(a, sam.id, x), JSON.stringify(x));
    await refused(play(b, sam.id), 'another family’s child');
    await refused(play(client(), sam.id), 'a guest');
    await refused(b.rpc('import_progress', { p_learner_id: sam.id, p_stars: {}, p_best: {}, p_streak: 0, p_last: today() }), 'import into another family');
  });
  await test('more than 600 questions in an hour earn no XP', async () => {
    const k = await kid(b, 'Speedy', 9, false);
    for (let i = 0; i < 26; i++) ok(await play(b, k.id, { topic: 'y9-surds', level: 'hard', right: 23, total: 23 }));
    const r = ok(await play(b, k.id, { topic: 'y9-surds', level: 'hard', right: 23, total: 23 })); assert.equal(r.xp, 0); assert(r.resting);
  });
  await test('one family cannot see another, and guests see only the board', async () => {
    for (const t of ['learner_profiles', 'score_events', 'learner_progress', 'streak_days', 'notification_logs', 'parent_accounts', 'push_subscriptions']) {
      const col = { parent_accounts: 'id', notification_logs: 'parent_id', learner_profiles: 'parent_id', push_subscriptions: 'parent_id' }[t], q = b.from(t).select('*');
      await refused(col ? q.eq(col, a.me) : q.eq('learner_id', sam.id), `reading ${t}`); await refused(client().from(t).select('*'), `guest reading ${t}`);
    }
    await refused(b.from('learner_profiles').update({ display_name: 'Hacked' }).eq('id', sam.id).select(), 'renaming'); await refused(b.from('learner_profiles').delete().eq('id', sam.id).select(), 'deleting');
    const seen = ok(await client().from('public_leaderboard').select('*').eq('learner_id', sam.public_id)); assert.equal(seen.length, 1);
    assert.deepEqual(Object.keys(seen[0]).sort(), ['current_streak', 'display_name', 'learner_id', 'mascot_id', 'total_rank', 'total_stars', 'total_xp', 'total_year_rank', 'weekly_rank', 'weekly_xp', 'weekly_year_rank', 'year_group']);
    assert.equal(seen[0].display_name, sam.board_name); assert(/^[A-Z][a-z]+ [A-Z][a-z]+( \d+)?$/.test(sam.board_name)); assert(!/"Sam"/.test(JSON.stringify(seen)));
    await refused(client().from('public_leaderboard').select('*').eq('display_name', 'Sam'), 'finding a nickname on the board');
    assert(!JSON.stringify(seen).includes(sam.id) && !JSON.stringify(seen).includes(a.me));
  });

  // Moves a child's last day back, then plays one round.
  const after = async (back, streak, freezes, total = 0) => { const k = await kid(b, 'Streaky', 2, false); sql(`update learner_profiles set last_active_date = ${back === null ? 'null' : `'${today('UTC', back)}'`}, current_streak = ${streak}, longest_streak = ${streak}, streak_freezes = ${freezes} where id = '${k.id}'`); const r = ok(await play(b, k.id, { topic: 'y2-place' })); const days = ok(await b.from('streak_days').select('*').eq('learner_id', k.id).order('day')); const now = await row(b, k.id), notes = ok(await b.from('notification_logs').select('*').eq('learner_id', k.id)); ok(await b.from('learner_profiles').delete().eq('id', k.id)); return { r, days, now, notes }; };
  await test('a streak grows the next day, and stays put on the same day', async () => {
    let x = await after(1, 4, 0); assert.equal(x.r.current_streak, 5); assert.equal(x.r.bonus, 20); assert.equal(x.r.xp, 120);
    x = await after(0, 4, 0); assert.equal(x.r.current_streak, 4);
    x = await after(1, 1, 0); assert.deepEqual([x.r.current_streak, x.r.bonus], [2, 0]);
  });
  await test('one missed day uses a freeze and leaves a notice', async () => {
    const x = await after(2, 5, 1); assert.deepEqual([x.r.current_streak, x.r.streak_freezes, x.r.freeze_used], [6, 0, true]);
    assert.equal(x.r.notice, 'Hop saved your 5-day streak with a Freeze!'); assert.deepEqual(x.days.map((d) => d.kind), ['frozen', 'played']); assert.equal(x.notes[0].type, 'streak_freeze_used');
  });
  await test('a missed day with no freeze, or a longer gap, starts again at 1', async () => {
    let x = await after(2, 5, 0); assert.equal(x.r.current_streak, 1); assert.equal(x.now.longest_streak, 5);
    x = await after(3, 5, 2); assert.deepEqual([x.r.current_streak, x.r.streak_freezes], [1, 2]);
  });
  await test('every seventh day earns a freeze, up to two', async () => {
    let x = await after(1, 6, 1); assert.deepEqual([x.r.current_streak, x.r.streak_freezes, x.r.freeze_earned], [7, 2, true]);
    x = await after(1, 13, 2); assert.deepEqual([x.r.current_streak, x.r.streak_freezes, x.r.freeze_earned], [14, 2, false]);
    x = await after(0, 7, 1); assert.equal(x.r.streak_freezes, 1);
  });
  await test('the day changes at midnight in the family’s own time zone', async () => {
    for (const zone of ['Pacific/Kiritimati', 'Pacific/Pago_Pago', 'Asia/Kolkata']) { ok(await b.from('parent_accounts').update({ timezone: zone }).eq('id', b.me)); const k = await kid(b, 'Zone', 3, false); ok(await play(b, k.id, { topic: 'y3-place' })); assert.equal((await row(b, k.id)).last_active_date, today(zone)); }
    ok(await b.from('parent_accounts').update({ timezone: 'Mars/Base' }).eq('id', b.me)); assert.equal(ok(await b.from('parent_accounts').select('timezone').single()).timezone, 'UTC');
  });
  await test('guest stars move into the account, later ones too, with no XP, and the streak only once', async () => {
    const k = await kid(b, 'Guest', 5, false), args = { p_learner_id: k.id, p_stars: { 'y5-place': [3, 0, 1], fake: [3, 3, 3], 'y4-round': [9, 'x', 2] }, p_best: { 'y5-place': [95, null, 40] }, p_streak: 4, p_last: today('UTC', 1) };
    assert.equal(ok(await b.rpc('import_progress', args)), true); let n = await row(b, k.id); assert.deepEqual([n.total_stars, n.total_xp, n.current_streak], [6, 0, 4]);
    assert.equal(ok(await b.rpc('import_progress', { ...args, p_stars: { 'y5-place': [1, 2, 0] }, p_streak: 9 })), true); n = await row(b, k.id); assert.deepEqual([n.total_stars, n.total_xp, n.current_streak], [8, 0, 4]);
    assert.equal(ok(await play(b, k.id, { topic: 'y5-place' })).current_streak, 5); assert.equal(ok(await b.from('streak_days').select('*').eq('learner_id', k.id)).length, 5);
  });
  await test('ranks are right, ties share a place, and last week’s XP does not count', async () => {
    ok(await b.from('learner_profiles').delete().eq('parent_id', b.me)); const ids = {}; for (const [n, xp, year] of [['Aa', 900, 8], ['Bb', 700, 8], ['Cc', 700, 8], ['Dd', 100, 8]]) { ids[n] = await kid(b, n + run.slice(-3), year); sql(`update learner_profiles set weekly_xp = ${xp}, total_xp = ${xp} where id = '${ids[n].id}'`); }
    const who = Object.fromEntries(Object.entries(ids).map(([n, k]) => [k.public_id, n])), rank = async () => Object.fromEntries(ok(await client().from('public_leaderboard').select('*').in('learner_id', Object.values(ids).map((k) => k.public_id))).map((r) => [who[r.learner_id], r]));
    let r = await rank(); assert(r.Bb.weekly_year_rank === r.Cc.weekly_year_rank && r.Aa.weekly_year_rank < r.Bb.weekly_year_rank && r.Dd.weekly_year_rank === r.Bb.weekly_year_rank + 2);
    sql(`update learner_profiles set week_start = week_start - 7 where id = '${ids.Aa.id}'`); r = await rank(); assert.equal(r.Aa.weekly_xp, 0); assert.equal(r.Aa.total_xp, 900);
    sql(`update learner_profiles set board_blocked = true where id = '${ids.Bb.id}'`); assert(!(await rank()).Bb);
  });
  await test('the weekly reset clears only rows from an earlier week', async () => {
    const before = sql(`select sum(weekly_xp) from learner_profiles where week_start = private.week_of(now())`);
    sql('select private.reset_weekly_xp()'); assert.equal(sql(`select sum(weekly_xp) from learner_profiles`), before); assert.equal(sql('select private.reset_weekly_xp()'), '0');
    assert.equal(sql(`select string_agg(jobname || ' ' || schedule, ', ' order by jobname) from cron.job where jobname like 'maths-%'`), 'maths-hourly-reminders 0 * * * *, maths-tidy-races 45 3 * * *, maths-unused-accounts 30 3 * * *, maths-weekly-goals 0 0 * * 1, maths-weekly-reset 0 0 * * 1');
  });

  // Reminders, at made-up moments. 2030-01-06 is a Sunday. Each check is undone afterwards.
  const claim = (setup, ...times) => { const out = sql(`begin; delete from notification_logs; ${setup}; ${times.map((t) => `select coalesce(json_agg(c)::text, '[]') from claim_due_notifications('${t}') c where email = '${a.email}'`).join(';')}; rollback;`).split('\n').filter(Boolean).map((l) => JSON.parse(l)); return times.length === 1 ? out[0] : out; };
  const state = (last, streak, freezes = 0, more = '') => `update learner_profiles set last_active_date = '${last}', current_streak = ${streak}, streak_freezes = ${freezes} where id = '${sam.id}'; ${more}`;
  await test('the daily nudge goes at 16:00 in Riyadh, only if the child has not played', async () => {
    let n = claim(state('2030-01-02', 1), '2030-01-03T13:00Z'); assert.deepEqual([n.length, n[0]?.type, n[0]?.title], [1, 'routine_nudge', 'Maths time for Sam']); assert.equal(n[0].email, a.email);
    assert.equal(claim(state('2030-01-02', 1), '2030-01-03T12:00Z').length, 0); assert.equal(claim(state('2030-01-03', 1), '2030-01-03T13:00Z').length, 0);
  });
  await test('the streak alert goes two hours before quiet time, only for streaks of 2 or more', async () => {
    let n = claim(state('2030-01-02', 5), '2030-01-03T16:00Z'); assert.deepEqual([n[0]?.type, n[0]?.title], ['streak_save', 'Sam’s 5-day streak']);
    assert.equal(claim(state('2030-01-02', 1), '2030-01-03T16:00Z').length, 0); assert.equal(claim(state('2030-01-01', 5), '2030-01-03T16:00Z').length, 0); assert.equal(claim(state('2030-01-01', 5, 1), '2030-01-03T16:00Z').length, 1);
  });
  await test('running twice sends nothing twice, and a child gets at most two a day', async () => {
    const [x, y, z, w] = claim(state('2030-01-02', 5), '2030-01-03T13:00Z', '2030-01-03T13:05Z', '2030-01-03T16:00Z', '2030-01-03T16:30Z'); assert.deepEqual([x.length, y.length, z.length, w.length], [1, 0, 1, 0]);
    const two = `insert into notification_logs (parent_id, learner_id, type, channel, title, body, local_day) select '${a.me}', '${sam.id}', t, 'in_app', 'x', 'x', '2030-01-03' from unnest(array['streak_freeze_used', 'leaderboard_rank']) t`;
    assert.equal(claim(state('2030-01-02', 5, 0, two), '2030-01-03T13:00Z').length, 0);
  });
  await test('switches and quiet hours are obeyed, and reminders stop after two weeks away', async () => {
    const prefs = (o) => `update parent_accounts set notification_prefs = notification_prefs || '${JSON.stringify(o)}' where id = '${a.me}'`;
    assert.equal(claim(state('2030-01-02', 1, 0, prefs({ daily_reminder: false })), '2030-01-03T13:00Z').length, 0);
    assert.equal(claim(state('2030-01-02', 1, 0, prefs({ quiet_hours_start: '15:00' })), '2030-01-03T13:00Z').length, 0);
    assert.equal(claim(state('2030-01-02', 1, 0, prefs({ preferred_hour: 9 })), '2030-01-03T06:00Z').length, 1);
    assert.equal(claim(state('2029-12-01', 1), '2030-01-03T13:00Z').length, 0);
    await refused(a.from('parent_accounts').update({ notification_prefs: { daily_reminder: 'yes' } }).eq('id', a.me).select(), 'broken settings');
  });
  await test('the weekly summary goes on Sunday at 18:00 with rounds, accuracy, streak and place', async () => {
    const week = `insert into score_events select gen_random_uuid(), '${sam.id}', 4, 'y4-round', 'easy', 8, 10, 80, 0, '2030-01-04T10:00Z' from generate_series(1, 3)`;
    let n = claim(state('2030-01-06', 3, 0, week), '2030-01-06T15:00Z').filter((x) => x.type === 'weekly_parent_digest'); assert.equal(n.length, 1);
    assert.deepEqual(n[0].digest[0], { name: 'Sam', year: 4, rounds: 3, accuracy: 80, xp: 240, rank: 1, streak: 3 }); assert.equal(claim(state('2030-01-06', 3, 0, week), '2030-01-05T15:00Z').length, 0);
    n = claim(state('2030-01-06', 3, 0, `${week}; update parent_accounts set timezone = 'America/Los_Angeles' where id = '${a.me}'`), '2030-01-07T02:00Z').filter((x) => x.type === 'weekly_parent_digest'); assert.equal(n[0].digest[0].rounds, 3);
  });
  await test('consent is recorded, and its email is due until it is marked as sent', async () => {
    const due = () => sql(`select kind from account_emails_due() where id = '${a.me}'`); assert.equal(sql(`select consent_at is not null from parent_accounts where id = '${a.me}'`), 't'); assert.equal(due(), 'consent');
    await refused(a.rpc('account_emails_due'), 'reading the email list'); await refused(a.rpc('account_email_sent', { p_id: a.me, p_kind: 'closing' }), 'marking an email');
    await refused(a.from('parent_accounts').update({ last_seen_at: '2099-01-01' }).eq('id', a.me).select(), 'changing last seen'); sql(`select account_email_sent('${a.me}', 'consent')`); assert.equal(due(), '');
  });
  await test('an account goes after 12 unused months, but only 30 days after a warning', async () => {
    const left = (seen, warned, mid = '') => sql(`begin; update parent_accounts set last_seen_at = now() - interval '${seen}', closing_email_at = ${warned ? `now() - interval '${warned}'` : 'null'} where id = '${a.me}'; ${mid}; do $$ begin perform private.delete_unused_accounts(); end $$; select count(*) from learner_profiles where id = '${sam.id}'; rollback`);
    assert.equal(left('13 months', '31 days'), '0'); assert.equal(left('13 months', null), '1'); assert.equal(left('13 months', '29 days'), '1'); assert.equal(left('11 months 20 days', '31 days'), '1');
    const due = (seen) => sql(`begin; update parent_accounts set last_seen_at = now() - interval '${seen}' where id = '${a.me}'; select kind || (closes_on > current_date + 29) from account_emails_due() where id = '${a.me}'; rollback`); assert.equal(due('11 months 2 days'), 'closingtrue'); assert.equal(due('10 months'), '');
    sql(`update parent_accounts set last_seen_at = now() - interval '13 months', closing_email_at = now() - interval '29 days' where id = '${a.me}'`); ok(await a.rpc('seen')); assert.equal(sql(`select last_seen_at > now() - interval '1 minute' and closing_email_at is null from parent_accounts where id = '${a.me}'`), 't');
  });
  await test('unconfirmed email addresses never get reminders', async () => { assert.equal(claim(state('2030-01-02', 1, 0, `update auth.users set email_confirmed_at = null where id = '${a.me}'`), '2030-01-03T13:00Z').length, 0); });

  await test('the list of topics and round lengths matches the question files', async () => {
    const want = Maths.YEARS.flatMap((y) => y.topics.flatMap((t) => Maths.LEVELS.map((l) => `${t.id}|${y.year}|${l}|${t.questionCount[l]}`))).concat(Maths.LEVELS.map((l) => `daily-mix|0|${l}|10`)).sort();
    assert.deepEqual(sql('select topic_id, year_group, difficulty, question_count from private.topic_rounds').split('\n').sort(), want);
    assert.deepEqual(['quick', 'full', 'extended'].map((k) => Maths.LENGTHS[k](17)), [10, 17, 22]);
  });
  await test('deleting the account removes the parent and every trace of the children', async () => {
    ok(await a.rpc('save_push_subscription', { p_endpoint: 'https://example.com/' + run, p_p256dh: 'x', p_auth: 'y' })); ok(await a.rpc('delete_my_account'));
    assert.equal(sql(`select (select count(*) from auth.users where id = '${a.me}') + (select count(*) from parent_accounts where id = '${a.me}') + (select count(*) from learner_profiles where parent_id = '${a.me}') + (select count(*) from score_events where learner_id = '${sam.id}') + (select count(*) from streak_days where learner_id = '${sam.id}') + (select count(*) from learner_progress where learner_id = '${sam.id}') + (select count(*) from notification_logs where parent_id = '${a.me}') + (select count(*) from push_subscriptions where parent_id = '${a.me}')`), '0');
  });
  sql(`delete from auth.users where email in (${users.map((u) => `'${u}'`)})`);
  console.log(`${done} checks passed`);
})().catch((e) => { console.error(e.stack.split('\n').slice(0, 6).join('\n')); try { sql(`delete from auth.users where email like '%-${run}@example.com'`); } catch {} process.exit(1); });
