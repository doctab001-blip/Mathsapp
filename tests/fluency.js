// Checks fact_attempts, placement_checks and record_mtc_run_attempts() against a real local Supabase.
// Run: npx supabase start, then: node tests/fluency.js
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const root = path.join(__dirname, '..'), DB = 'postgresql://postgres:postgres@127.0.0.1:55322/postgres';
const env = JSON.parse(execFileSync(process.env.SUPABASE_BIN || 'npx', [...(process.env.SUPABASE_BIN ? [] : ['supabase']), 'status', '-o', 'json'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
vm.runInThisContext(fs.readFileSync(path.join(root, 'vendor/supabase.js'), 'utf8') + ';globalThis.supabase=supabase');
const psql = (...a) => execFileSync('psql', [DB, '-qtAX', '-v', 'ON_ERROR_STOP=1', ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(), sql = (q) => psql('-c', q);
const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
const fails = async (p, why) => { const { data, error } = await p; assert(error, `should be refused, got ${JSON.stringify(data)}`); assert.match(error.message, why); };
const run = Date.now().toString(36), client = (key) => supabase.createClient(env.API_URL, key, { auth: { persistSession: false } }), admin = client(env.SECRET_KEY), made = [];
let done = 0; const test = async (name, f) => { await f(); done++; console.log('  ok  ' + name); };

const join = async (name) => {
  const email = `${name}-${run}@example.com`, password = 'correct horse 9', c = client(env.PUBLISHABLE_KEY);
  const { user } = ok(await admin.auth.admin.createUser({ email, password, email_confirm: true })); made.push(user.id);
  ok(await c.auth.signInWithPassword({ email, password })); return Object.assign(c, { me: user.id });
};
const kid = async (c, name, year_group) => ok(await c.from('learner_profiles').insert({ parent_id: c.me, display_name: name, year_group }).select('*').single()).id;
const fact = (more = {}) => ({ factor_a: 6, factor_b: 7, correct: true, response_ms: 2100, ...more });
const save = (c, id, attempts, mode = 'mtc_check') => c.rpc('record_mtc_run_attempts', { p_rider_id: id, p_mode: mode, p_attempts: attempts });
const count = (id) => +sql(`select count(*) from fact_attempts where rider_id = '${id}'`);

(async () => {
  const a = await join('ana'), b = await join('ben'), out = client(env.PUBLISHABLE_KEY), sam = await kid(a, 'Sam', 4), lee = await kid(a, 'Lee', 5), mia = await kid(b, 'Mia', 4);
  const profile = () => sql(`select total_trophies, total_stars, streak_freezes, (select coalesce(sum(weekly_xp), 0) from weekly_league_entries where rider_id = r.id) from rider_profiles r where id = '${sam}'`), before = profile();

  await test('a run of 25 is saved whole, in each of the three modes', async () => {
    assert.deepEqual(ok(await save(a, sam, Array.from({ length: 25 }, (_, i) => fact({ factor_a: 2 + (i % 11) })))), { inserted_count: 25 });
    for (const mode of ['sprint', 'mtc_calm']) assert.equal(ok(await save(a, sam, [fact()], mode)).inserted_count, 1);
    assert.equal(ok(await save(a, sam, [])).inserted_count, 0); assert.equal(count(sam), 27);
  });
  await test('times are rounded and kept within limits', async () => {
    ok(await save(a, lee, [-5, 1234.6, 9e12].map((response_ms) => fact({ response_ms }))));
    assert.equal(sql(`select string_agg(response_ms::text, ',' order by response_ms) from fact_attempts where rider_id = '${lee}'`), '0,1235,600000');
  });
  await test('a bad run is refused and nothing of it is kept', async () => {
    const was = count(sam);
    await fails(save(a, sam, Array(26).fill(fact())), /at most 25/); await fails(save(a, sam, { factor_a: 6 }), /at most 25/); await fails(save(a, sam, null), /at most 25/);
    for (const mode of ['quiz', 'nonsense', null]) await fails(save(a, sam, [fact()], mode), /Invalid MTC mode/);
    for (const bad of [{ factor_a: 1 }, { factor_b: 13 }]) await fails(save(a, sam, [fact(), fact(bad)]), /check constraint/);
    await fails(save(a, sam, [fact(), { factor_b: 7, correct: true, response_ms: 10 }]), /null value/); assert.equal(count(sam), was);
  });
  await test('nobody can save for another family’s child, for a bot, or without signing in', async () => {
    await fails(save(b, sam, [fact()]), /Forbidden/); await fails(save(a, sql('select id from rider_profiles where is_bot limit 1'), [fact()]), /Forbidden/); await fails(save(out, sam, [fact()]), /permission denied/);
  });
  sql(`insert into placement_checks (rider_id, recommended_year, score_pct, weak_slugs) values ('${sam}', 3, 62.5, '{y3-tables}'), ('${mia}', 4, 80, '{}')`); ok(await save(b, mia, [fact()]));
  await test('a parent reads their own children, each apart, and nobody else’s', async () => {
    for (const table of ['fact_attempts', 'placement_checks']) {
      const mine = new Set(ok(await a.from(table).select('rider_id')).map((x) => x.rider_id)); assert(mine.has(sam) && !mine.has(mia));
      assert.deepEqual([...new Set(ok(await b.from(table).select('rider_id')).map((x) => x.rider_id))], [mia]); await fails(out.from(table).select('id'), /permission denied/);
    }
    assert.equal(ok(await a.from('fact_attempts').select('id').eq('rider_id', lee)).length, 3);
  });
  await test('the app cannot write to either table directly', async () => {
    const row = { fact_attempts: { rider_id: sam, ...fact(), mode: 'quiz' }, placement_checks: { rider_id: sam, recommended_year: 9, score_pct: 100 } }, edit = { fact_attempts: { correct: true }, placement_checks: { score_pct: 1 } };
    for (const table of Object.keys(row)) {
      await fails(a.from(table).insert(row[table]), /permission denied/); await fails(a.from(table).update(edit[table]).eq('rider_id', sam), /permission denied/); await fails(a.from(table).delete().eq('rider_id', sam), /permission denied/);
    }
  });
  await test('the tables refuse impossible values', async () => {
    const place = (year, pct, slugs) => () => sql(`insert into placement_checks (rider_id, recommended_year, score_pct, weak_slugs) values ('${sam}', ${year}, ${pct}, ${slugs})`);
    for (const f of [place(0, 50, "'{}'"), place(10, 50, "'{}'"), place(4, 101, "'{}'"), place(4, 50, "'{a,null}'"), place(4, 50, "array_fill('a'::text, array[13])")]) assert.throws(f, /check constraint/);
  });
  await test('the row rules look the parent up once, and the parent’s rows come through the index', async () => {
    const plan = sql(`begin; set local enable_seqscan = off; set local role authenticated; select set_config('request.jwt.claims', '{"sub":"${a.me}"}', true); explain select * from fact_attempts where rider_id = '${sam}' order by created_at desc; rollback`);
    assert.match(plan, /InitPlan/); assert.match(plan, /fact_attempts_rider/);
  });
  await test('stars, trophies, shields and XP did not move', async () => assert.equal(profile(), before));
  await test('running the migration again changes nothing', async () => {
    const was = count(sam); psql('-1', '-f', path.join(root, 'supabase/migrations/011_wave1_fluency_diagnostics.sql')); assert.equal(count(sam), was); assert.equal(sql("select count(*) from pg_policies where tablename in ('fact_attempts', 'placement_checks')"), '2');
  });
  await test('removing a child removes their rows, and leaves a brother’s or sister’s', async () => {
    ok(await a.from('learner_profiles').delete().eq('id', sam)); assert.equal(count(sam), 0); assert.equal(sql(`select count(*) from placement_checks where rider_id = '${sam}'`), '0'); assert.equal(count(lee), 3);
  });
  console.log(`${done} tests passed`);
})().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => { for (const id of made) sql(`delete from auth.users where id = '${id}'`); });
