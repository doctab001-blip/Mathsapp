// Checks races, leagues, rewards, team goals and parents' own rewards, and the quick-match address, against a real local Supabase.
// Run: npx supabase start, then: node tests/competition.js
const { execFileSync, execFile } = require('child_process'), fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), { randomUUID } = require('crypto');
const root = path.join(__dirname, '..'), DB = 'postgresql://postgres:postgres@127.0.0.1:55322/postgres';
const env = JSON.parse(execFileSync(process.env.SUPABASE_BIN || 'npx', [...(process.env.SUPABASE_BIN ? [] : ['supabase']), 'status', '-o', 'json'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
vm.runInThisContext(fs.readFileSync(path.join(root, 'vendor/supabase.js'), 'utf8') + ';globalThis.supabase=supabase');
const psql = (...a) => execFileSync('psql', [DB, '-qtAX', '-v', 'ON_ERROR_STOP=1', ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(), sql = (q) => psql('-c', q);
const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
const refused = async (p, what) => { const { data, error } = await p; assert(error || (Array.isArray(data) && !data.length), `${what} should be refused, got ${JSON.stringify(data)}`); };
const run = Date.now().toString(36), admin = supabase.createClient(env.API_URL, env.SECRET_KEY, { auth: { persistSession: false } }), made = [];
let done = 0; const test = async (name, f) => { await f(); done++; console.log('  ok  ' + name); };

const join = async (name) => {
  const email = `${name}-${run}@example.com`, password = 'correct horse 9', c = supabase.createClient(env.API_URL, env.PUBLISHABLE_KEY, { auth: { persistSession: false } });
  const { user } = ok(await admin.auth.admin.createUser({ email, password, email_confirm: true })); made.push(user.id);
  const { session } = ok(await c.auth.signInWithPassword({ email, password }));
  return Object.assign(c, { me: user.id, token: session.access_token });
};
const kid = async (c, name, year_group, on_leaderboard = true) => ok(await c.from('learner_profiles').insert({ parent_id: c.me, display_name: name, year_group, on_leaderboard }).select('*').single()).id;
const rider = async (c, id) => ok(await c.from('rider_profiles').select('*').eq('id', id).single());
const finish = (c, id, { level = 'medium', right = 10, total = 10, race = null, time = 60, round = randomUUID(), topic = 'y4-round' } = {}) => c.rpc('complete_quiz_and_award_rewards', { p_difficulty: level, p_correct_count: right, p_total_questions: total, p_challenge_id: race, p_time_sec: time, p_rider_id: id, p_round_id: round, p_topic_slug: topic });

(async () => {
  sql("update public.challenges set status = 'expired' where status = 'open'");
  const a = await join('ana'), b = await join('ben'), sam = await kid(a, 'Sam', 4), mia = await kid(b, 'Mia', 4), shy = await kid(b, 'Shy', 4, false);

  await test('a new child gets a rider with a made-up handle and the right buddy, and follows a change of year', async () => {
    const r = await rider(a, sam);
    assert.match(r.display_handle, /^[A-Z][a-z]+Fox\d{2,5}$/); assert.deepEqual([r.active_mascot, r.year_level, r.parent_id, r.equipped_title], ['felix_fox', 4, a.me, 'Rookie Rider']);
    const old = await kid(a, 'Old', 2); ok(await a.from('learner_profiles').update({ year_group: 8 }).eq('id', old)); assert.deepEqual([(await rider(a, old)).year_level, (await rider(a, old)).active_mascot], [8, 'ollie_owl']);
    ok(await a.from('learner_profiles').delete().eq('id', old)); assert.equal(sql(`select count(*) from public.rider_profiles where id = '${old}'`), '0');
  });
  await test('XP follows level, perfect bonus and the Easy limit of 150 a day', async () => {
    const one = ok(await finish(a, sam)); assert.deepEqual([one.earned_xp, one.earned_stars, one.new_total_stars, one.score.xp], [250, 15, 15, 150]);
    assert.equal(ok(await finish(a, sam, { level: 'hard', right: 9 })).earned_xp, 315);
    assert.equal(ok(await finish(a, sam, { level: 'easy', right: 9 })).earned_xp, 90); assert.equal(ok(await finish(a, sam, { level: 'easy' })).earned_xp, 60); assert.equal(ok(await finish(a, sam, { level: 'easy' })).earned_xp, 0);
    assert.equal((await rider(a, sam)).daily_easy_xp, 150);
  });
  await test('the streak multiplier is 1.1 at 3 days, 1.25 at 7 and 1.5 at 14', async () => {
    for (const [days, xp] of [[2, 220], [6, 250], [13, 300]]) {
      const k = await kid(a, 'Run' + days, 4, false); sql(`update public.learner_profiles set current_streak = ${days}, last_active_date = (now() at time zone 'UTC')::date - 1 where id = '${k}'`);
      const r = ok(await finish(a, k, { right: 10 })); assert.deepEqual([r.current_streak, r.earned_xp], [days + 1, Math.round(250 * xp / 200)]); ok(await a.from('learner_profiles').delete().eq('id', k));
    }
  });
  await test('sending a round twice counts once', async () => {
    const round = randomUUID(), one = ok(await finish(a, sam, { round })), two = ok(await finish(a, sam, { round }));
    assert.equal(two.repeat, true); assert.equal(two.earned_xp, one.earned_xp); assert.equal((await rider(a, sam)).total_stars, one.new_total_stars);
    await refused(finish(b, mia, { round }), 'another family’s round');
  });
  await test('one streak: a Freeze is used once, both profiles agree, and 5 days earns a shield', async () => {
    const k = await kid(a, 'Ice', 4, false), set = (days, back, freezes) => sql(`update public.learner_profiles set current_streak = ${days}, last_active_date = (now() at time zone 'UTC')::date - ${back}, streak_freezes = ${freezes} where id = '${k}'; update public.rider_profiles set last_xp_date = (now() at time zone 'UTC')::date - ${back} where id = '${k}'`);
    const both = async () => { const r = await rider(a, k), l = ok(await a.from('learner_profiles').select('current_streak,streak_freezes').eq('id', k).single()); assert.deepEqual([r.current_streak, r.streak_freezes], [l.current_streak, l.streak_freezes]); return [r.current_streak, r.streak_freezes]; };
    set(8, 2, 1); assert.equal(ok(await finish(a, k)).freeze_used, true); assert.deepEqual(await both(), [9, 0]);
    set(4, 1, 0); const r = ok(await finish(a, k)); assert.equal(r.freeze_used, false); assert.equal(r.score.streak_freezes, 1); assert.deepEqual(await both(), [5, 1]);
    ok(await finish(a, k)); assert.deepEqual(await both(), [5, 1]);
    set(9, 3, 2); ok(await finish(a, k)); assert.deepEqual(await both(), [1, 2]);
    ok(await a.from('learner_profiles').delete().eq('id', k));
  });
  await test('nobody can write stars, XP, shields, rewards or races, or play as another family’s child', async () => {
    for (const patch of [{ total_stars: 999 }, { total_trophies: 9 }, { streak_freezes: 2 }, { equipped_title: 'King' }, { display_handle: 'RealName' }]) await refused(a.from('rider_profiles').update(patch).eq('id', sam).select(), JSON.stringify(patch));
    await refused(a.from('weekly_league_entries').update({ weekly_xp: 9999 }).eq('rider_id', sam).select(), 'weekly XP');
    const reward = ok(await a.from('reward_catalog').select('*').eq('slug', 'golden_edition').single()); assert.equal(ok(await a.from('reward_catalog').select('*')).length, 7);
    await refused(a.from('rider_rewards').insert({ rider_id: sam, reward_id: reward.id }).select(), 'a reward'); await refused(a.rpc('equip_reward', { p_rider_id: sam, p_reward_id: reward.id }), 'a locked reward');
    await refused(a.from('challenges').select('*'), 'reading races directly'); await refused(a.from('challenges').update({ winner_id: sam }).eq('year_level', 4).select(), 'a win');
    await refused(finish(a, mia), 'another family’s child'); await refused(a.from('rider_profiles').select('*').eq('id', mia), 'another family’s rider');
    await refused(a.from('coop_goals').update({ current_questions: 5000 }).eq('year_level', 4).select(), 'a team goal'); await refused(a.from('rider_profiles').insert({ parent_id: a.me, display_handle: 'Extra1', year_level: 1, active_mascot: 'hop_frog' }).select(), 'a made-up rider');
    const guest = supabase.createClient(env.API_URL, env.PUBLISHABLE_KEY, { auth: { persistSession: false } });
    for (const t of ['rider_profiles', 'public_weekly_leaderboard', 'challenges', 'coop_goals', 'parent_custom_rewards']) await refused(guest.from(t).select('*'), `${t} for a visitor`);
    await refused(guest.rpc('quick_match_challenge', { p_rider_id: sam }), 'a race for a visitor');
  });
  await test('the league shows only the agreed columns, and hides a child who is not on the leaderboard', async () => {
    ok(await finish(b, mia)); ok(await finish(b, shy));
    const own = ok(await b.from('weekly_league_entries').select('*').eq('rider_id', mia).single()), shyHandle = (await rider(b, shy)).display_handle;
    const rows = ok(await a.from('public_weekly_leaderboard').select('*').eq('league_bucket_id', own.league_bucket_id));
    assert.deepEqual(Object.keys(rows[0]).sort(), ['active_mascot', 'display_handle', 'equipped_skin', 'equipped_title', 'is_bot', 'league_bucket_id', 'week_start', 'weekly_xp', 'year_level']);
    assert(rows.some((r) => r.display_handle !== shyHandle && !r.is_bot)); assert.equal(rows.filter((r) => r.is_bot).length, 3); assert.equal(new Date(rows[0].week_start).getUTCDay(), 1);
    assert.equal(ok(await a.from('public_weekly_leaderboard').select('*').eq('display_handle', shyHandle)).length, 0); assert.equal(ok(await b.from('public_weekly_leaderboard').select('*').eq('display_handle', shyHandle)).length, 1);
  });
  await test('45 children finishing at once fill buckets of at most 20, and the bots sit in one of them', async () => {
    const ids = Array.from({ length: 45 }, () => randomUUID());
    sql(ids.map((id, i) => `insert into public.rider_profiles (id, parent_id, display_handle, year_level, active_mascot) values ('${id}', '${id}', 'Load_${run}_${i}', 9, 'ollie_owl')`).join(';'));
    await Promise.all(ids.map((id) => new Promise((yes, no) => execFile('psql', [DB, '-qtAX', '-v', 'ON_ERROR_STOP=1', '-c', `select set_config('request.jwt.claim.sub', '${id}', false); select complete_quiz_and_award_rewards('hard', 7, 10)`], (e) => (e ? no(e) : yes())))));
    const sizes = sql("select count(*) filter (where not r.is_bot) || ':' || count(*) filter (where r.is_bot) from public.weekly_league_entries e join public.rider_profiles r on r.id = e.rider_id where e.year_level = 9 and e.league_bucket_id <> e.rider_id group by league_bucket_id order by 1 desc").split('\n');
    assert(sizes.every((s) => +s.split(':')[0] <= 20), sizes.join()); assert.equal(sizes.filter((s) => s.endsWith(':3')).length, 1, sizes.join());
    sql(`delete from public.rider_profiles where display_handle like 'Load_${run}_%'`);
  });

  // The address the app calls, run here with the local database behind it.
  process.env.NEXT_PUBLIC_SUPABASE_URL = env.API_URL; process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = env.PUBLISHABLE_KEY;
  const route = await import('../api/challenges/quick-match.ts'), call = async (token, body, origin) => { const r = await route.POST(new Request('http://x/api/challenges/quick-match', { method: 'POST', headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(origin ? { origin } : {}) }, body: typeof body === 'string' ? body : JSON.stringify(body) })); return { status: r.status, origin: r.headers.get('access-control-allow-origin'), ...(await r.json()) }; };
  const quick = async (c, id, more) => { const r = await call(c.token, { rider_id: id, ...more }); assert.equal(r.status, 200, JSON.stringify(r)); return r; };
  await test('quick match says no in the right way, and allows only our own site and apps', async () => {
    assert.equal((await call('', { rider_id: sam })).status, 401); assert.equal((await call('nonsense', { rider_id: sam })).status, 401); assert.equal((await call(a.token, { rider_id: mia })).status, 403);
    for (const bad of ['{', 'null', { rider_id: 'x' }, { rider_id: sam, difficulty: 'silly' }, { rider_id: sam, topic_slug: 'nope' }]) assert.equal((await call(a.token, bad)).status, 400, JSON.stringify(bad));
    assert.equal((await call('', {}, 'https://mathsride.com')).origin, 'https://mathsride.com'); assert.equal((await call('', {}, 'https://evil.example')).origin, null);
    const src = fs.readFileSync(path.join(root, 'api/challenges/quick-match.ts'), 'utf8'), config = fs.readFileSync(path.join(root, 'config.js'), 'utf8');
    for (const k of ['supabaseUrl', 'supabaseKey']) assert(src.includes(new RegExp(`${k}: '([^']+)'`).exec(config)[1]), `${k} differs from config.js`);
  });
  let first;
  await test('with nobody waiting, a bot is ready at once, and the same race comes back until it is played', async () => {
    first = await quick(a, sam, { topic_slug: 'y4-round', difficulty: 'medium' });
    assert.equal(first.is_bot_opponent, true); assert.match(first.challenge.rival.display_handle, /_Bot_Y4$/); assert(first.challenge.rival_score >= 0 && first.challenge.rival_score <= 10 && first.challenge.rival_time_sec >= 20);
    assert.equal((await quick(a, sam)).challenge.id, first.challenge.id);
    assert(!JSON.stringify(first).includes(sam));
  });
  await test('the wrong topic does not count, then the race is settled, and a win gives one trophy', async () => {
    sql(`update public.challenges set opponent_score = 6 where id = '${first.challenge.id}'`);
    assert.equal(ok(await finish(a, sam, { race: first.challenge.id, topic: 'y4-mult' })).challenge_result.outcome, 'not_counted');
    const r = ok(await finish(a, sam, { race: first.challenge.id, right: 9, time: 70 })).challenge_result; assert.deepEqual([r.outcome, r.status, r.my_score, r.rival_score], ['won', 'completed', 9, 6]);
    assert.equal(ok(await finish(a, sam, { race: first.challenge.id })).challenge_result.outcome, 'not_counted'); assert.equal((await rider(a, sam)).total_trophies, 1);
  });
  await test('the next real rider in that year races that run, with the same questions, and a child off the board does not', async () => {
    assert.equal((await quick(b, shy)).is_bot_opponent, true);
    const r = await quick(b, mia); assert.equal(r.is_bot_opponent, false); assert.equal(r.challenge.question_seed, first.challenge.question_seed); assert.equal(r.challenge.rival.display_handle, (await rider(a, sam)).display_handle); assert.equal(r.challenge.rival_score, 9); assert(!JSON.stringify(r).includes(sam));
    const end = ok(await finish(b, mia, { race: r.challenge.id, right: 9, time: 80 })).challenge_result; assert.equal(end.outcome, 'lost'); assert.equal((await rider(a, sam)).total_trophies, 2);
    ok(await b.rpc('send_challenge_reaction', { p_rider_id: mia, p_challenge_id: end.id, p_reaction_slug: 'good_race' })); await refused(b.rpc('send_challenge_reaction', { p_rider_id: mia, p_challenge_id: end.id, p_reaction_slug: 'my own words' }), 'free text'); await refused(b.rpc('send_challenge_reaction', { p_rider_id: shy, p_challenge_id: end.id, p_reaction_slug: 'rematch' }), 'a stranger’s sticker');
    assert.equal(ok(await a.rpc('my_challenges', { p_rider_id: sam })).find((x) => x.id === end.id).rival_reaction, 'good_race');
  });
  await test('two friends race with a room code, in either order, and a third cannot join', async () => {
    const room = ok(await a.rpc('create_challenge_room', { p_rider_id: sam, p_topic_slug: 'y4-round', p_difficulty: 'easy' })); assert.match(room.room_code, /^[A-Z0-9]{6}$/); assert.equal(room.rival, null);
    ok(await finish(a, sam, { race: room.id, level: 'easy', right: 8, time: 50 }));
    assert.equal(ok(await b.rpc('join_challenge_room', { p_rider_id: mia, p_room_code: ` ${room.room_code.toLowerCase()} ` })).question_seed, room.question_seed); await refused(b.rpc('join_challenge_room', { p_rider_id: shy, p_room_code: room.room_code }), 'a full room'); await refused(b.rpc('join_challenge_room', { p_rider_id: shy, p_room_code: 'AAAAAA' }), 'a wrong code');
    assert.equal(ok(await finish(b, mia, { race: room.id, level: 'easy', right: 8, time: 50 })).challenge_result.outcome, 'draw');
  });
  await test('crossing milestones unlocks rewards once, and they can be put on and taken off', async () => {
    const list = ok(await a.from('rider_rewards').select('reward_id, reward_catalog(slug, id)').eq('rider_id', sam)).map((r) => r.reward_catalog), goggles = list.find((r) => r.slug === 'racing_goggles'); assert(goggles);
    assert.equal(ok(await a.rpc('equip_reward', { p_rider_id: sam, p_reward_id: goggles.id })).equipped_skin, 'racing_goggles'); assert.equal(ok(await a.rpc('equip_reward', { p_rider_id: sam, p_reward_id: goggles.id })).equipped_skin, 'default');
    const r = ok(await finish(a, sam)); assert(!r.newly_unlocked_rewards.some((x) => x.slug === 'racing_goggles')); assert(r.next_reward_preview.current < r.next_reward_preview.target);
  });
  await test('a parent’s own reward is earned by stars, and only that parent can add, edit or redeem it', async () => {
    const now = (await rider(b, mia)).total_stars, add = (c, r, more = {}) => c.from('parent_custom_rewards').insert({ parent_id: c.me, rider_id: r, title: 'Movie Night', star_threshold: now + 10, ...more }).select('*').single();
    const w = ok(await add(b, mia)); await refused(add(a, mia), 'a reward for another family'); await refused(add(b, mia, { status: 'earned' }), 'a ready-earned reward');
    await refused(b.rpc('redeem_parent_reward', { p_reward_id: w.id }), 'redeeming too soon'); await refused(b.from('parent_custom_rewards').update({ status: 'redeemed' }).eq('id', w.id).select(), 'writing the status');
    ok(await b.from('parent_custom_rewards').update({ title: 'Film Night' }).eq('id', w.id).select('id').single());
    assert.deepEqual(ok(await finish(b, mia)).newly_earned_parent_rewards.map((x) => x.title), ['Film Night']); await refused(b.from('parent_custom_rewards').update({ title: 'Late' }).eq('id', w.id).select(), 'editing after it is earned');
    await refused(a.rpc('redeem_parent_reward', { p_reward_id: w.id }), 'another parent redeeming'); ok(await b.rpc('redeem_parent_reward', { p_reward_id: w.id })); assert.equal(ok(await b.from('parent_custom_rewards').select('status').eq('id', w.id).single()).status, 'redeemed');
  });
  await test('there is one XP number, and an older app keeps the old amounts', async () => {
    const k = await kid(a, 'One', 4, false), xp = async () => { const l = ok(await a.from('learner_profiles').select('total_xp, weekly_xp').eq('id', k).single()); return [l.total_xp, l.weekly_xp, +sql(`select coalesce(sum(xp_awarded), 0) from public.score_events where learner_id = '${k}'`)]; };
    const round = randomUUID(); ok(await finish(a, k, { round })); assert.deepEqual(await xp(), [250, 250, 250]); ok(await finish(a, k, { round })); assert.deepEqual(await xp(), [250, 250, 250]);
    for (let i = 0; i < 3; i++) ok(await finish(a, k, { level: 'easy' })); assert.deepEqual(await xp(), [400, 400, 400]);
    assert.throws(() => sql(`update public.score_events set xp_awarded = 9 where learner_id = '${k}'`), /cannot be changed/); assert.throws(() => sql(`set mathsride.correcting = 'on'; update public.score_events set correct_count = 1 where learner_id = '${k}'`), /cannot be changed/);
    const old = ok(await a.rpc('submit_quiz_score', { p_learner_id: k, p_round_id: randomUUID(), p_topic_id: 'y4-round', p_difficulty: 'medium', p_correct: 10, p_total: 10 })); const now = await xp(); assert.equal(now[0], 400 + old.xp); assert.equal(now[2], now[0]);
    ok(await a.from('learner_profiles').delete().eq('id', k));
  });
  await test('race news is for the child who raced first, only if a grown-up turned it on, and never goes out after 8 in the evening', async () => {
    const news = () => +sql(`select count(*) from public.notification_logs where parent_id = '${a.me}' and type = 'race_result'`), race = async () => { const room = ok(await a.rpc('create_challenge_room', { p_rider_id: sam, p_topic_slug: 'y4-round', p_difficulty: 'easy' })); ok(await finish(a, sam, { race: room.id, level: 'easy', right: 8 })); ok(await b.rpc('join_challenge_room', { p_rider_id: mia, p_room_code: room.room_code })); ok(await finish(b, mia, { race: room.id, level: 'easy', right: 7 })); };
    sql(`delete from public.notification_logs where parent_id = '${a.me}' and type = 'race_result'`); ok(await a.from('rider_profiles').update({ notifications_enabled: false }).eq('id', sam).select('id').single()); await race(); assert.equal(news(), 0);
    ok(await a.from('rider_profiles').update({ notifications_enabled: true }).eq('id', sam).select('id').single()); await race(); assert.equal(news(), 1); await race(); assert.equal(news(), 1);
    sql(`update public.parent_accounts set timezone = 'UTC', notification_prefs = notification_prefs || '{"quiet_hours_start":"18:00","quiet_hours_end":"08:00"}' where id = '${a.me}'; insert into public.push_subscriptions (parent_id, endpoint, p256dh, auth) values ('${a.me}', 'https://push.example/${run}', 'k', 'a')`);
    const at = (time) => +sql(`update public.notification_logs set sent_at = current_date + time '00:00' where parent_id = '${a.me}' and type = 'race_result'; select count(*) from private.claim_race_news(((current_date + time '${time}') at time zone 'UTC')) where devices::text like '%${run}%'`);
    assert.deepEqual([at('07:30'), at('18:30')], [0, 0], 'quiet hours'); sql(`update public.parent_accounts set notification_prefs = notification_prefs || '{"quiet_hours_start":"23:00","quiet_hours_end":"05:00"}' where id = '${a.me}'`);
    assert.deepEqual([at('06:30'), at('20:00'), at('22:00')], [0, 0, 0], 'evening and early morning'); assert.deepEqual([at('19:30'), at('19:40')], [1, 0], 'once');
    for (const c of [a, b]) await refused(c.rpc('claim_due_notifications', {}), 'reading the send list');
  });
  await test('team goals count questions, and a family goal finishes and goes when the account goes', async () => {
    const year = async () => ok(await a.from('coop_goals').select('*').eq('year_level', 4).single()).current_questions, before = await year();
    const v = ok(await b.from('coop_goals').insert({ scope: 'family_vault', parent_id: b.me, title: 'Our goal', target_questions: 20 }).select('*').single());
    await refused(b.from('coop_goals').insert({ scope: 'year_level', parent_id: null, title: 'x', target_questions: 1 }).select(), 'a goal for everyone'); assert.equal(ok(await a.from('coop_goals').select('*').eq('id', v.id)).length, 0);
    ok(await finish(b, mia, { right: 3 })); ok(await finish(b, shy)); assert.equal(await year(), before + 20); assert.equal(ok(await b.from('coop_goals').select('*').eq('id', v.id).single()).status, 'completed');
    ok(await b.rpc('delete_my_account')); assert.equal(sql(`select (select count(*) from public.coop_goals where id = '${v.id}') + (select count(*) from public.rider_profiles where id in ('${mia}', '${shy}'))`), '0');
  });
  await test('the migration can run again, and the verification script passes', async () => {
    const stars = (await rider(a, sam)).total_stars; psql('-1', '-f', path.join(root, 'supabase/migrations/005_mathsride_competition_master.sql')); assert.equal((await rider(a, sam)).total_stars, stars);
    sql(`delete from public.rider_profiles where id = '${sam}'`); psql('-1', '-f', path.join(root, 'supabase/migrations/005_mathsride_competition_master.sql')); assert.equal((await rider(a, sam)).year_level, 4);
    psql('-1', '-f', path.join(root, 'supabase/migrations/006_one_xp_and_race_news.sql')); assert.equal(sql("select count(*) from pg_proc where proname = 'claim_due_notifications'"), '2');
    // 005 and 006 put back their own versions of functions that 015 changes later.
    psql('-1', '-f', path.join(root, 'supabase/migrations/015_admin_system.sql'));
    psql('-f', path.join(root, 'supabase/verify/competition_master.sql'));
  });
  for (const id of made) await admin.auth.admin.deleteUser(id);
  console.log(`${done} checks passed`);
})().catch(async (e) => { console.error(e); for (const id of made) await admin.auth.admin.deleteUser(id).catch(() => {}); process.exit(1); });
