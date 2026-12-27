// Checks the Repair Garage and the hint nudge against a real local Supabase.
// Run: npx supabase start, then: node tests/garage.js
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), { randomUUID } = require('crypto');
const root = path.join(__dirname, '..'), DB = 'postgresql://postgres:postgres@127.0.0.1:55322/postgres';
const env = JSON.parse(execFileSync(process.env.SUPABASE_BIN || 'npx', [...(process.env.SUPABASE_BIN ? [] : ['supabase']), 'status', '-o', 'json'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
vm.runInThisContext(fs.readFileSync(path.join(root, 'vendor/supabase.js'), 'utf8') + ';globalThis.supabase=supabase');
const sql = (q) => execFileSync('psql', [DB, '-qtAX', '-v', 'ON_ERROR_STOP=1', '-c', q], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
const refused = async (p, what) => { const { data, error } = await p; assert(error || (Array.isArray(data) && !data.length), `${what} should be refused, got ${JSON.stringify(data)}`); };
const run = Date.now().toString(36), admin = supabase.createClient(env.API_URL, env.SECRET_KEY, { auth: { persistSession: false } }), made = [];
let done = 0; const test = async (name, f) => { await f(); done++; console.log('  ok  ' + name); };

const join = async (name) => {
  const email = `${name}-${run}@example.com`, password = 'correct horse 9', c = supabase.createClient(env.API_URL, env.PUBLISHABLE_KEY, { auth: { persistSession: false } });
  const { user } = ok(await admin.auth.admin.createUser({ email, password, email_confirm: true })); made.push(user.id);
  ok(await c.auth.signInWithPassword({ email, password })); return Object.assign(c, { me: user.id });
};
const kid = async (c, name, year_group) => ok(await c.from('learner_profiles').insert({ parent_id: c.me, display_name: name, year_group }).select('*').single()).id;
const ask = (n, more = {}) => ({ prompt: `${n} + 1 = ?`, answer: String(n + 1), hint: 'Count on.', explain: `${n} + 1 = ${n + 1}`, skill: 'Adding', ...more });
const miss = (c, id, n, topic = 'y4-tables', more) => c.rpc('save_missed_question', { p_rider_id: id, p_topic_slug: topic, p_difficulty: 'easy', p_question: ask(n, more) });
const garage = async (c, id) => ok(await c.rpc('my_garage', { p_rider_id: id }));
const fix = async (c, id, item, right = true) => ok(await c.rpc('answer_repair_item', { p_rider_id: id, p_item_id: item, p_correct: right }));
const allDue = (id) => sql(`update repair_garage_items set next_review_at = now() - interval '1 minute' where rider_id = '${id}'`), nextDay = (id) => sql(`update private.pit_stop_days set day = day - 1 where rider_id = '${id}'`), stars = (id) => +sql(`select total_stars from rider_profiles where id = '${id}'`);
const quiz = (id, hints, { level = 'medium', right = 10, total = 10, round = randomUUID() } = {}) => ({ p_hints_used: hints, p_difficulty: level, p_correct_count: right, p_total_questions: total, p_time_sec: 60, p_rider_id: id, p_round_id: round, p_topic_slug: 'y4-round' });

(async () => {
  const a = await join('ana'), b = await join('ben'), sam = await kid(a, 'Sam', 5), mia = await kid(b, 'Mia', 4);

  await test('a missed question is saved whole, for the topic’s own year, and is due in a day', async () => {
    const id = ok(await miss(a, sam, 1)), g = await garage(a, sam), row = g.items[0];
    assert.equal(g.items.length, 1); assert.deepEqual([row.id, row.year_level, row.topic_slug, row.difficulty, row.miss_count], [id, 4, 'y4-tables', 'easy', 1]); assert.deepEqual(row.question_payload, ask(1));
    assert(Math.abs(new Date(row.next_review_at) - Date.now() - 864e5) < 60000); assert.equal(g.bonus_ready, true);
  });
  await test('missing the same question again counts up and does not add a second one, even with its answers shuffled', async () => {
    ok(await miss(a, sam, 1, 'y4-tables', { options: ['2', '3'] })); ok(await miss(a, sam, 1, 'y4-tables', { options: ['3', '2'] }));
    const { items } = await garage(a, sam); assert.deepEqual(items.map((x) => x.miss_count), [3]);
  });
  await test('no more than 5 wait. The least missed goes first, then the oldest', async () => {
    for (const n of [2, 3, 4, 5, 6]) ok(await miss(a, sam, n));
    assert.deepEqual((await garage(a, sam)).items.map((x) => parseInt(x.question_payload.prompt)).sort(), [1, 3, 4, 5, 6]);
    ok(await a.from('repair_garage_items').insert([7, 8, 9].map((n) => ({ rider_id: sam, year_level: 4, topic_slug: 'y4-tables', difficulty: 'easy', question_payload: ask(n) }))));
    assert.equal(sql(`select count(*) from repair_garage_items where rider_id = '${sam}' and status = 'pending'`), '5');
    await Promise.all([21, 22, 23, 24, 25, 26, 27, 28].map((n) => miss(a, sam, n).then(ok))); assert.equal((await garage(a, sam)).items.length, 5); assert.equal(Math.max(...(await garage(a, sam)).items.map((x) => x.miss_count)), 3);
  });
  await test('a family can read, add and change only its own rows', async () => {
    const item = (await garage(a, sam)).items[0].id;
    assert.equal(ok(await a.from('repair_garage_items').select('id')).length, 5); assert.equal(ok(await b.from('repair_garage_items').select('id')).length, 0);
    ok(await a.from('repair_garage_items').update({ miss_count: 4 }).eq('id', item).select('id').single());
    await refused(b.from('repair_garage_items').update({ status: 'fixed' }).eq('id', item).select('id'), 'changing another family’s row');
    await refused(b.from('repair_garage_items').insert({ rider_id: sam, year_level: 4, topic_slug: 'y4-tables', difficulty: 'easy', question_payload: ask(50) }), 'adding to another child');
    await refused(a.from('repair_garage_items').update({ rider_id: mia }).eq('id', item).select('id'), 'moving a row'); await refused(a.from('repair_garage_items').delete().eq('id', item).select('id'), 'deleting');
    for (const p of [miss(b, sam, 1), b.rpc('my_garage', { p_rider_id: sam }), b.rpc('answer_repair_item', { p_rider_id: sam, p_item_id: item, p_correct: true }), b.rpc('answer_repair_item', { p_rider_id: mia, p_item_id: item, p_correct: true })]) { const r = await p; assert(r.error || r.data.counted === false); }
    const anon = supabase.createClient(env.API_URL, env.PUBLISHABLE_KEY, { auth: { persistSession: false } }); await refused(anon.from('repair_garage_items').select('id'), 'reading signed out'); await refused(anon.rpc('my_garage', { p_rider_id: sam }), 'the function signed out');
  });
  await test('a made-up topic, an empty question and a huge one are refused', async () => {
    await refused(miss(a, sam, 1, 'y4-nothing'), 'topic'); await refused(a.rpc('save_missed_question', { p_rider_id: sam, p_topic_slug: 'y4-tables', p_difficulty: 'easy', p_question: {} }), 'empty'); await refused(miss(a, sam, 1, 'y4-tables', { hint: 'x'.repeat(7000), prompt: 'new' }), 'huge');
  });
  await test('a question that is not due yet changes nothing', async () => {
    const r = await fix(a, sam, (await garage(a, sam)).items[0].id); assert.deepEqual([r.counted, r.bonus_stars], [false, 0]); assert.equal((await garage(a, sam)).items.length, 5);
  });
  await test('two fixed questions give 15 stars, once a day, and sending an answer twice gives nothing more', async () => {
    allDue(sam); const { items } = await garage(a, sam), was = stars(sam);
    assert.equal((await fix(a, sam, items[0].id)).bonus_stars, 0); const r = await fix(a, sam, items[1].id); assert.deepEqual([r.bonus_stars, r.new_total_stars, r.status], [15, was + 15, 'fixed']);
    assert.equal((await fix(a, sam, items[1].id)).counted, false); assert.equal((await fix(a, sam, items[2].id)).bonus_stars, 0); assert.equal(stars(sam), was + 15);
    const g = await garage(a, sam); assert.deepEqual([g.items.length, g.bonus_ready, g.fixed_today], [2, false, 3]);
  });
  await test('a wrong answer counts up and brings the question back in 2 days', async () => {
    const item = (await garage(a, sam)).items[0], r = await fix(a, sam, item.id, false); assert.equal(r.status, 'pending'); assert(Math.abs(new Date(r.next_review_at) - Date.now() - 2 * 864e5) < 60000);
    assert.equal((await garage(a, sam)).items.find((x) => x.id === item.id).miss_count, item.miss_count + 1);
  });
  await test('one question on its own is enough for the bonus, but a wrong answer on its own is not', async () => {
    ok(await miss(b, mia, 1)); allDue(mia); const [x] = (await garage(b, mia)).items; assert.equal((await fix(b, mia, x.id, false)).bonus_stars, 0); allDue(mia); assert.equal((await fix(b, mia, x.id)).bonus_stars, 15);
  });
  await test('the bonus unlocks rewards and gives the shield for 100 stars, like a finished round does', async () => {
    nextDay(mia); sql(`update rider_profiles set total_stars = 90, streak_freezes = 1 where id = '${mia}'; update learner_profiles set streak_freezes = 1 where id = '${mia}'`); ok(await b.from('parent_custom_rewards').insert({ parent_id: b.me, rider_id: mia, title: 'Movie Night', star_threshold: 100 }));
    ok(await miss(b, mia, 2)); allDue(mia); const r = await fix(b, mia, (await garage(b, mia)).items[0].id);
    assert.equal(r.new_total_stars, 105); assert.deepEqual(r.newly_unlocked_rewards.map((x) => x.slug), ['racing_goggles']); assert.deepEqual(r.newly_earned_parent_rewards.map((x) => x.title), ['Movie Night']);
    assert.equal(sql(`select r.streak_freezes || ',' || l.streak_freezes from rider_profiles r join learner_profiles l on l.id = r.id where r.id = '${mia}'`), '2,2');
  });

  const xpOf = (id) => sql(`select l.total_xp || ',' || l.weekly_xp || ',' || e.weekly_xp || ',' || (select sum(xp_awarded) from score_events where learner_id = l.id) from learner_profiles l join weekly_league_entries e on e.rider_id = l.id where l.id = '${id}'`);
  await test('a hint takes 2 XP off everywhere, and leaves the stars alone', async () => {
    const lee = await kid(a, 'Lee', 4), round = randomUUID(), r = ok(await a.rpc('complete_quiz_with_hints', quiz(lee, 3, { round })));
    assert.deepEqual([r.earned_xp, r.hint_xp, r.earned_stars], [244, 6, 15]); assert.equal(xpOf(lee), '244,244,244,244');
    const again = ok(await a.rpc('complete_quiz_with_hints', quiz(lee, 3, { round }))); assert.deepEqual([again.repeat, again.earned_xp], [true, 244]); assert.equal(xpOf(lee), '244,244,244,244');
    const { p_hints_used, ...plain } = quiz(lee, 0); assert.equal(ok(await a.rpc('complete_quiz_and_award_rewards', plain)).earned_xp, 250); assert.equal(xpOf(lee), '494,494,494,494');
    await assert.rejects(async () => sql(`update score_events set xp_awarded = 1 where learner_id = '${lee}'`), /cannot be changed/);
  });
  await test('XP never goes below zero, and odd hint counts do no harm', async () => {
    const kit = await kid(a, 'Kit', 4); let r = ok(await a.rpc('complete_quiz_with_hints', quiz(kit, 10, { level: 'easy', right: 0 }))); assert.equal(r.earned_xp, 0); assert.equal(xpOf(kit), '0,0,0,0');
    r = ok(await a.rpc('complete_quiz_with_hints', quiz(kit, 99, { level: 'easy', right: 1 }))); assert.equal(r.earned_xp, 0); r = ok(await a.rpc('complete_quiz_with_hints', quiz(kit, -5, { right: 1 }))); assert.equal(r.earned_xp, 20); assert.equal(xpOf(kit), '20,20,20,20');
    await refused(b.rpc('complete_quiz_with_hints', quiz(kit, 1)), 'another family’s child');
  });
  await test('removing a child removes the garage', async () => { ok(await a.from('learner_profiles').delete().eq('id', sam)); assert.equal(sql(`select count(*) from repair_garage_items where rider_id = '${sam}'`), '0'); });
  console.log(`${done} tests passed`);
})().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => { for (const id of made) sql(`delete from auth.users where id = '${id}'`); });
