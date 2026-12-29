// Checks the admin system (migration 015) against a real local Supabase: who is refused, what each role may do, the record, and what hiding a child does.
// Needs psql and "npx supabase start". Run: node tests/admin.js
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), { randomUUID } = require('crypto');
const root = path.join(__dirname, '..'), DB = 'postgresql://postgres:postgres@127.0.0.1:55322/postgres', bin = process.env.SUPABASE_BIN;
const env = JSON.parse(execFileSync(bin || 'npx', [...(bin ? [] : ['supabase']), 'status', '-o', 'json'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
vm.runInThisContext(fs.readFileSync(path.join(root, 'vendor/supabase.js'), 'utf8') + ';globalThis.supabase=supabase');
const sql = (q) => execFileSync('psql', [DB, '-qtAX', '-v', 'ON_ERROR_STOP=1', '-c', q], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(), sqlFails = (q, what) => { try { sql(q); } catch (e) { return assert.match(e.stderr, what); } assert.fail('should fail: ' + q); };
const client = () => supabase.createClient(env.API_URL, env.PUBLISHABLE_KEY, { auth: { persistSession: false } }), run = Date.now().toString(36), PASS = 'correct horse 9', guest = client();
const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
// An error with the right code, never an empty answer that only looks like a refusal.
const denied = async (p, what, code = '42501') => { const { data, error } = await p; assert(error, `${what} should be refused, got ${JSON.stringify(data)}`); if (code) assert.equal(error.code, code, `${what}: ${error.message}`); };
const says = async (p, message) => { const { data, error } = await p; assert.equal(error?.message, message, JSON.stringify(data)); };
const empty = async (p, what) => { const { data, error } = await p; assert(error || data.length === 0, `${what} should show nothing, got ${JSON.stringify(data)}`); };
let done = 0; const test = async (name, f) => { await f(); done++; console.log('  ok  ' + name); };

const join = async (name) => {
  const c = client(), email = `${name}-${run}@example.com`, made = await (await fetch(`${env.API_URL}/auth/v1/admin/users`, { method: 'POST', headers: { apikey: env.SECRET_KEY, authorization: `Bearer ${env.SECRET_KEY}`, 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASS, email_confirm: true }) })).json();
  ok(await c.auth.signInWithPassword({ email, password: PASS })); return Object.assign(c, { me: made.id, email });
};
const kid = async (c, display_name, year_group, on_leaderboard = true) => ok(await c.from('learner_profiles').insert({ parent_id: c.me, display_name, year_group, on_leaderboard }).select('*').single());
const row = async (c, id) => ok(await c.from('learner_profiles').select('*').eq('id', id).single());
const play = (c, id, { topic = 'y4-round', level = 'medium', right = 10, total = 10 } = {}) => c.rpc('complete_quiz_and_award_rewards', { p_difficulty: level, p_correct_count: right, p_total_questions: total, p_rider_id: id, p_round_id: randomUUID(), p_topic_slug: topic });
const onBoard = async (k) => ok(await guest.from('public_leaderboard').select('learner_id').eq('learner_id', k.public_id)).length === 1;
const TABLES = ['admin_users', 'admin_audit_logs', 'curriculum_overrides', 'question_reports', 'leaderboard_moderation', 'announcements', 'system_settings', 'admin_export_jobs'], SECRET = TABLES.filter((t) => !['curriculum_overrides', 'announcements'].includes(t));

(async () => {
  sql(`delete from admin_users; delete from curriculum_overrides; delete from announcements`);
  const [boss, editor, mod, support, ana, ben] = await Promise.all(['boss', 'editor', 'mod', 'support', 'ana', 'ben'].map(join)), staff = { boss, editor, mod, support };
  const sam = await kid(ana, 'Sam', 4), zoe = await kid(ben, 'Zoe', 4), why = 'Testing this action';
  const CALLS = {
    admin_overview: {}, admin_search_users: {}, admin_reveal_email: { p_parent_id: ana.me, p_reason: why }, admin_learner: { p_learner_id: sam.id }, admin_set_learner_active: { p_learner_id: sam.id, p_active: true, p_reason: why }, admin_set_streak_freezes: { p_learner_id: sam.id, p_freezes: 1, p_reason: why },
    admin_leaderboard: {}, admin_moderate_learner: { p_learner_id: sam.id, p_status: 'cleared', p_reason: why }, admin_reset_display_name: { p_learner_id: sam.id, p_reason: why }, admin_adjust_learner_xp: { p_learner_id: sam.id, p_xp_delta: 1, p_reason: why }, admin_trigger_weekly_reset: { p_reason: why },
    admin_curriculum: { p_year: 4 }, admin_save_topic: { p_year: 4, p_topic_id: 'y4-round', p_enabled: true, p_easy: null, p_medium: null, p_hard: null, p_notes: null, p_reason: why }, admin_reports: {}, admin_update_report: { p_report_id: randomUUID(), p_status: 'resolved' },
    admin_announcements: {}, admin_save_announcement: { p_id: null, p_title: 'Hello', p_body: 'A test', p_audience: 'all', p_starts_at: null, p_ends_at: null, p_active: false }, admin_delete_announcement: { p_id: randomUUID(), p_reason: why }, admin_notifications: {}, admin_send_test_notification: { p_target: ana.email, p_reason: why },
    admin_audit: {}, admin_export: { p_type: 'analytics', p_from: '2026-01-01', p_to: '2027-01-01' }, admin_exports: {}, admin_team: {}, admin_save_member: { p_email: ben.email, p_role: 'moderator', p_active: false, p_reason: why }, admin_settings: {}, admin_save_setting: { p_key: 'streak_freeze_cap', p_value: 2, p_reason: why },
  };
  // Who may call what. Anything not listed is for every admin.
  const S = 'boss', MAY = { admin_search_users: [S, 'support', 'mod'], admin_reveal_email: [S, 'support'], admin_learner: [S, 'support', 'mod'], admin_set_learner_active: [S, 'support'], admin_set_streak_freezes: [S, 'support'], admin_leaderboard: [S, 'mod', 'support'], admin_moderate_learner: [S, 'mod'], admin_reset_display_name: [S, 'mod'], admin_adjust_learner_xp: [S, 'mod'], admin_trigger_weekly_reset: [S],
    admin_save_topic: [S, 'editor'], admin_reports: [S, 'editor', 'support'], admin_update_report: [S, 'editor', 'support'], admin_save_announcement: [S, 'editor'], admin_delete_announcement: [S, 'editor'], admin_notifications: [S, 'support'], admin_send_test_notification: [S, 'support'], admin_export: [S, 'support'], admin_exports: [S, 'support'], admin_team: [S], admin_save_member: [S], admin_save_setting: [S] };

  await test('every admin function is in this test', async () => assert.deepEqual(sql(`select proname from pg_proc where pronamespace = 'public'::regnamespace and proname like 'admin\\_%' order by 1`).split('\n').filter((f) => f !== 'admin_me'), Object.keys(CALLS).sort()));
  await test('parents and guests cannot read or write any admin table', async () => {
    for (const t of SECRET) { await empty(ana.from(t).select('*'), `a parent reading ${t}`); await denied(guest.from(t).select('*'), `a guest reading ${t}`); }
    for (const c of [ana, guest]) for (const t of TABLES) {
      await denied(c.from(t).insert({ [{ admin_users: 'user_id', system_settings: 'key', admin_audit_logs: 'action' }[t] || 'id']: { system_settings: 'x', admin_audit_logs: 'x' }[t] || c.me || randomUUID() }), `inserting into ${t}`);
      await denied(c.from(t).update({ [{ admin_users: 'role', system_settings: 'value', admin_audit_logs: 'reason', admin_export_jobs: 'status', announcements: 'title', curriculum_overrides: 'notes' }[t] || 'reason']: 'super_admin' }).not('created_at', 'is', null), `updating ${t}`, null);
      await denied(c.from(t).delete().neq(t === 'admin_users' ? 'user_id' : t === 'system_settings' ? 'key' : 'id', t === 'system_settings' ? 'x' : t === 'admin_audit_logs' ? 0 : randomUUID()), `deleting from ${t}`);
    }
  });
  await test('a parent and a guest are refused by every admin function, and are told nothing', async () => {
    for (const [f, args] of Object.entries(CALLS)) { await denied(ana.rpc(f, args), `a parent calling ${f}`); await denied(guest.rpc(f, args), `a guest calling ${f}`); }
    assert.equal(ok(await ana.rpc('admin_me')), null); assert.equal(ok(await ana.rpc('is_admin')), false); assert.equal(ok(await ana.rpc('is_admin', { required_roles: ['super_admin'] })), false);
    assert.equal(+sql('select count(*) from admin_audit_logs where admin_id = ' + `'${ana.me}'`), 0);
  });

  await test('the first super admin comes from the SQL Editor, and adds the others', async () => {
    const file = fs.readFileSync(path.join(root, 'supabase/switches/first-admin.sql'), 'utf8'); sqlFails(file, /no MathsRide account/); sql(file.replace('PUT-THE-EMAIL-HERE', boss.email));
    assert.equal(ok(await boss.rpc('admin_me')).role, 'super_admin');
    for (const [c, role] of [[editor, 'curriculum_editor'], [mod, 'moderator'], [support, 'support_ops']]) { ok(await boss.rpc('admin_save_member', { p_email: c.email.toUpperCase(), p_role: role, p_active: true, p_reason: why })); assert.equal(ok(await c.rpc('admin_me')).role, role); }
    await says(boss.rpc('admin_save_member', { p_email: 'nobody@example.com', p_role: 'moderator', p_active: true, p_reason: why }), 'no_account');
    assert.equal(ok(await boss.rpc('admin_team')).length, 4);
  });
  await test('each role can call its own functions and no others', async () => {
    for (const [f, args] of Object.entries(CALLS)) for (const [who, c] of Object.entries(staff)) {
      const { error } = await c.rpc(f, args); if ((MAY[f] || Object.keys(staff)).includes(who)) assert(error?.code !== '42501', `${who} may call ${f}, got ${error?.message}`); else assert.equal(error?.code, '42501', `${who} may not call ${f}`);
    }
  });
  await test('admins cannot write to the tables directly either, so nothing misses the record', async () => {
    for (const t of TABLES.filter((x) => x !== 'question_reports')) await denied(boss.from(t).insert({ [t === 'system_settings' ? 'key' : t === 'admin_users' ? 'user_id' : t === 'admin_audit_logs' ? 'action' : 'id']: t === 'system_settings' || t === 'admin_audit_logs' ? 'x' : randomUUID() }), `an admin inserting into ${t}`);
    await denied(boss.from('admin_audit_logs').delete().gt('id', 0), 'an admin deleting the record'); await denied(boss.from('question_reports').update({ status: 'resolved' }).eq('status', 'open'), 'an admin changing a report directly');
    assert(ok(await boss.from('admin_audit_logs').select('*')).length > 0); assert(ok(await boss.from('admin_users').select('*')).length === 5);
  });
  await test('an admin who is also a parent still sees only their own children in the game', async () => {
    const own = await kid(boss, 'Mine', 2); assert.deepEqual(ok(await boss.from('learner_profiles').select('id')).map((k) => k.id), [own.id]); await empty(boss.from('parent_accounts').select('*').neq('id', boss.me), 'other parents');
  });
  await test('the record cannot be changed, not even by the owner of the database', async () => {
    sqlFails(`update admin_audit_logs set reason = 'x'`, /cannot be changed/); sqlFails('delete from admin_audit_logs', /cannot be changed/); sqlFails('truncate admin_audit_logs', /cannot be changed/);
    const rows = ok(await editor.rpc('admin_audit', { p_action: 'admin_added' })).rows, r = rows.find((x) => x.target_id === mod.me); assert.deepEqual([r.after_state, r.reason], [{ role: 'moderator', is_active: true }, why]); assert(r.ip); assert(!JSON.stringify(rows).includes(boss.email));
  });
  await test('a turned-off admin is out at once, and the last super admin cannot go', async () => {
    ok(await boss.rpc('admin_save_member', { p_email: mod.email, p_role: 'moderator', p_active: false, p_reason: why })); await denied(mod.rpc('admin_overview'), 'a turned-off admin'); assert.equal(ok(await mod.rpc('admin_me')), null); await empty(mod.from('admin_users').select('*'), 'a turned-off admin');
    ok(await boss.rpc('admin_save_member', { p_email: mod.email, p_role: 'moderator', p_active: true, p_reason: why }));
    for (const x of [{ p_role: 'moderator', p_active: true }, { p_role: 'super_admin', p_active: false }]) await says(boss.rpc('admin_save_member', { p_email: boss.email, p_reason: why, ...x }), 'last_super_admin');
  });

  await test('hiding a child takes them off both boards, and it ends by itself', async () => {
    ok(await play(ana, sam.id)); ok(await play(ben, zoe.id)); assert(await onBoard(sam) && await onBoard(zoe));
    const handle = sql(`select display_handle from rider_profiles where id = '${sam.id}'`), league = async (c) => ok(await c.from('public_weekly_leaderboard').select('display_handle').eq('display_handle', handle)).length;
    assert.equal(await league(ben), 1); await says(mod.rpc('admin_moderate_learner', { p_learner_id: sam.id, p_status: 'hidden', p_reason: ' ' }), 'reason_needed');
    ok(await mod.rpc('admin_moderate_learner', { p_learner_id: sam.id, p_status: 'flagged', p_reason: why })); assert(await onBoard(sam), 'a flag only marks');
    assert.equal(ok(await boss.rpc('admin_overview')).flagged, 1);
    ok(await mod.rpc('admin_moderate_learner', { p_learner_id: sam.id, p_status: 'hidden', p_reason: why, p_expires_at: new Date(Date.now() + 3600e3).toISOString() }));
    assert(!await onBoard(sam) && await onBoard(zoe)); assert.equal(await league(ben), 0); assert.equal(await league(ana), 1, 'the family still sees their own child'); assert.equal(sql(`select private.rider_is_public('${sam.id}')`), 'f');
    assert.equal(ok(await mod.rpc('admin_leaderboard', { p_status: 'hidden', p_year: 4 })).length, 1); assert.equal(ok(await mod.rpc('admin_leaderboard', { p_status: 'hidden', p_year: 5 })).length, 0);
    sql(`update leaderboard_moderation set expires_at = now() - interval '1 second' where learner_id = '${sam.id}' and status = 'hidden'`); assert(await onBoard(sam), 'back after the end'); assert.equal(await league(ben), 1);
    ok(await mod.rpc('admin_moderate_learner', { p_learner_id: sam.id, p_status: 'banned', p_reason: why })); assert(!await onBoard(sam)); ok(await mod.rpc('admin_moderate_learner', { p_learner_id: sam.id, p_status: 'cleared', p_reason: why })); assert(await onBoard(sam));
    assert.equal(+sql(`select count(*) from leaderboard_moderation where learner_id = '${sam.id}' and (expires_at is null or expires_at > now())`), 1);
    sql(`update learner_profiles set board_blocked = true where id = '${sam.id}'`); ok(await mod.rpc('admin_moderate_learner', { p_learner_id: sam.id, p_status: 'cleared', p_reason: why })); assert(await onBoard(sam), 'clearing undoes the older block');
  });
  await test('XP changes everywhere at once, never below 0, and is recorded', async () => {
    const before = await row(ana, sam.id), n = +sql('select count(*) from score_events'), league = () => +sql(`select weekly_xp from weekly_league_entries where rider_id = '${sam.id}'`), was = league();
    const got = ok(await mod.rpc('admin_adjust_learner_xp', { p_learner_id: sam.id, p_xp_delta: -50, p_reason: why })); assert.deepEqual([got.total_xp, got.weekly_xp, league()], [before.total_xp - 50, before.weekly_xp - 50, was - 50]);
    const line = ok(await mod.rpc('admin_audit', { p_action: 'xp_adjusted', p_target: sam.id })).rows[0]; assert.deepEqual([line.before_state.total_xp, line.after_state.total_xp, line.after_state.delta], [before.total_xp, got.total_xp, -50]);
    assert.equal(ok(await mod.rpc('admin_adjust_learner_xp', { p_learner_id: sam.id, p_xp_delta: -99999, p_reason: why })).total_xp, 0); assert.equal(+sql('select count(*) from score_events'), n);
    const lines = () => +sql('select count(*) from admin_audit_logs'), had = lines(); for (const x of [{ p_xp_delta: 0 }, { p_xp_delta: 1e6 }, { p_xp_delta: 5, p_reason: '' }, { p_xp_delta: 5, p_learner_id: randomUUID() }]) assert((await mod.rpc('admin_adjust_learner_xp', { p_learner_id: sam.id, p_reason: why, ...x })).error); assert.equal(lines(), had, 'nothing recorded when nothing happened');
  });
  await test('the weekly reset keeps a copy, and leaves all-time XP alone', async () => {
    ok(await play(ben, zoe.id)); const was = await row(ben, zoe.id); assert(was.weekly_xp > 0);
    const { run_id, learners_reset } = ok(await boss.rpc('admin_trigger_weekly_reset', { p_reason: why })), now = await row(ben, zoe.id); assert(learners_reset >= 1); assert.deepEqual([now.weekly_xp, now.total_xp, now.total_stars], [0, was.total_xp, was.total_stars]);
    assert.equal(+sql(`select weekly_xp from private.weekly_xp_snapshots where run_id = '${run_id}' and learner_id = '${zoe.id}'`), was.weekly_xp); assert.equal(+sql(`select weekly_xp from weekly_league_entries where rider_id = '${zoe.id}'`), 0);
    ok(await play(ben, zoe.id)); assert((await row(ben, zoe.id)).weekly_xp > 0);
  });
  await test('a paused child can play but earns no XP and is off the board', async () => {
    await play(ana, sam.id); const was = await row(ana, sam.id); ok(await support.rpc('admin_set_learner_active', { p_learner_id: sam.id, p_active: false, p_reason: why }));
    assert(!await onBoard(sam)); const got = ok(await play(ana, sam.id)); assert.deepEqual([got.earned_xp, got.score.resting], [0, true]); assert.equal((await row(ana, sam.id)).total_xp, was.total_xp);
    await denied(ana.from('learner_profiles').update({ is_active: true }).eq('id', sam.id), 'a parent undoing it');
    ok(await support.rpc('admin_set_learner_active', { p_learner_id: sam.id, p_active: true, p_reason: why })); assert(ok(await play(ana, sam.id)).earned_xp > 0);
  });
  await test('new names: strangers see the new one, and the record has no nickname', async () => {
    const got = ok(await mod.rpc('admin_reset_display_name', { p_learner_id: sam.id, p_reason: why, p_nickname_too: true })), k = await row(ana, sam.id); assert.deepEqual([k.board_name, k.display_name], [got.board_name, 'Rider']); assert.notEqual(got.board_name, sam.board_name);
    assert(!JSON.stringify(ok(await mod.rpc('admin_audit', { p_action: 'name_reset' })).rows).includes('Sam')); await ana.from('learner_profiles').update({ display_name: 'Sam' }).eq('id', sam.id);
  });
  await test('moderators see no nickname, support searches by the whole email, and only the record opens an address', async () => {
    const find = async (c, q) => ok(await c.rpc('admin_search_users', { p_query: q })); assert.equal((await find(support, 'Sam')).rows.find((r) => r.id === ana.me).learners[0].nickname, 'Sam');
    assert.equal((await find(mod, ana.me)).rows[0].learners[0].nickname, null); assert.equal(ok(await mod.rpc('admin_learner', { p_learner_id: sam.id })).nickname, null);
    assert.equal((await find(support, `ana-${run}`)).total, 0); assert.equal((await find(support, ana.email)).total, 1); assert.equal((await find(boss, `ana-${run}`)).total, 1); assert.equal((await find(mod, ana.email)).total, 0);
    for (const c of [boss, support, mod]) assert(!JSON.stringify(await find(c, '')).includes(ana.email));
    assert.equal(ok(await support.rpc('admin_reveal_email', { p_parent_id: ana.me, p_reason: why })), ana.email); assert.equal(ok(await boss.rpc('admin_audit', { p_action: 'email_revealed', p_target: ana.me })).rows.length > 0, true);
    assert.equal(ok(await support.rpc('admin_learner', { p_learner_id: sam.id })).rounds.length > 0, true);
  });

  await test('the Freeze cap and the XP multipliers work, and bad values are refused', async () => {
    const set = (p_key, p_value) => boss.rpc('admin_save_setting', { p_key, p_value, p_reason: why });
    for (const [k, v] of [['streak_freeze_cap', 6], ['streak_freeze_cap', '2'], ['xp_multipliers', { easy: 1 }], ['xp_multipliers', { easy: 1, medium: 1, hard: 9 }], ['xp_multipliers', { easy: 1, medium: 1, hard: 'x' }], ['leaderboard_enabled', 'no'], ['made_up', true]]) await says(set(k, v), 'bad_value');
    await says(support.rpc('admin_set_streak_freezes', { p_learner_id: sam.id, p_freezes: 3, p_reason: why }), 'bad_value'); ok(await set('streak_freeze_cap', 3)); ok(await support.rpc('admin_set_streak_freezes', { p_learner_id: sam.id, p_freezes: 3, p_reason: why }));
    assert.equal(sql(`select l.streak_freezes || '/' || r.streak_freezes from learner_profiles l join rider_profiles r using (id) where id = '${sam.id}'`), '3/3'); ok(await set('streak_freeze_cap', 2)); assert.equal(sql('select private.add_freeze(3) || private.add_freeze(1)::text || private.add_freeze(2)'), '322');
    const base = ok(await play(ben, zoe.id)).earned_xp; ok(await set('xp_multipliers', { easy: 1, medium: 2, hard: 1 })); assert.equal(ok(await play(ben, zoe.id)).earned_xp, base * 2); ok(await set('xp_multipliers', { easy: 1, medium: 1, hard: 1 })); assert.equal(ok(await play(ben, zoe.id)).earned_xp, base);
  });
  await test('turning the leaderboard off empties it for strangers', async () => {
    const set = (v) => boss.rpc('admin_save_setting', { p_key: 'leaderboard_enabled', p_value: v, p_reason: why }); ok(await set(false)); assert.equal(ok(await guest.from('public_leaderboard').select('*')).length, 0); assert.equal(ok(await guest.rpc('live_settings')).leaderboard_enabled, false);
    assert(ok(await ana.from('public_weekly_leaderboard').select('*')).length >= 1, 'own child'); ok(await set(true)); assert(await onBoard(zoe));
  });
  await test('topics: new round lengths count, old ones still do, and a year keeps one topic', async () => {
    const save = (p_topic_id, more = {}) => editor.rpc('admin_save_topic', { p_year: 4, p_topic_id, p_enabled: true, p_easy: null, p_medium: null, p_hard: null, p_notes: null, p_reason: why, ...more });
    assert((await play(ana, sam.id, { total: 13 })).error); ok(await save('y4-round', { p_medium: 13, p_notes: 'Secret note' })); for (const total of [13, 18, 10, 15]) ok(await play(ana, sam.id, { total })); assert((await play(ana, sam.id, { total: 19 })).error); assert((await play(ana, sam.id, { total: 13, level: 'hard' })).error);
    assert((await save('y4-round', { p_easy: 9 })).error); assert((await save('y4-round', { p_easy: 21 })).error); await says(save('y5-frac'), 'bad_topic');
    assert.deepEqual(ok(await guest.from('curriculum_overrides').select('topic_id,medium_count')), [{ topic_id: 'y4-round', medium_count: 13 }]); await denied(guest.from('curriculum_overrides').select('notes'), 'a guest reading the notes');
    const all = ok(await editor.rpc('admin_curriculum', { p_year: 4 })).map((t) => t.topic_id); assert.equal(all.length, 10); for (const t of all.slice(1)) ok(await save(t, { p_enabled: false })); await says(save(all[0], { p_enabled: false }), 'last_topic');
    assert.equal(sql(`select string_agg(distinct private.race_topic(null, 4), ',') from generate_series(1, 40)`), all[0]);
  });
  await test('a parent can report a question for their own child only, and admins work through the list', async () => {
    const report = { learner_id: sam.id, year_group: 4, topic_id: 'y4-round', difficulty: 'easy', question_key: 'y4-round:easy:Tens', question_snapshot: { prompt: 'Round 47 to the nearest 10', answer: '50' }, reason: 'confusing' }, send = (c, more) => c.from('question_reports').insert({ ...report, ...more });
    ok(await send(ana)); await denied(send(ben), 'a report about another family’s child'); await denied(send(guest, { learner_id: null }), 'a guest'); await denied(send(ana, { status: 'resolved' }), 'choosing the status'); await denied(send(ana, { reported_by: ben.me }), 'pretending to be someone else');
    for (const more of [{ topic_id: 'nope' }, { year_group: 5 }, { reason: 'My name is Sam' }, { question_snapshot: { prompt: 'x'.repeat(9000) } }, { question_snapshot: { prompt: { a: 1 } } }]) assert((await send(ana, more)).error, JSON.stringify(more).slice(0, 60)); await empty(ana.from('question_reports').select('*'), 'a parent reading reports');
    const { rows } = ok(await editor.rpc('admin_reports')), r = rows.find((x) => x.question_key === report.question_key); assert(r && !('learner_id' in r) && !('reported_by' in r));
    ok(await editor.rpc('admin_update_report', { p_report_id: r.id, p_status: 'resolved', p_notes: 'Fixed the words' })); assert.equal(sql(`select status || resolved_by from question_reports where id = '${r.id}'`), `resolved${editor.me}`); assert((await editor.rpc('admin_update_report', { p_report_id: r.id, p_status: 'nonsense' })).error);
    for (let i = 0; i < 19; i++) ok(await send(ana)); await says(send(ana), 'too_many_reports');
  });
  await test('children see only announcements that are on now', async () => {
    const say = (title, more = {}) => editor.rpc('admin_save_announcement', { p_id: null, p_title: title, p_body: 'Words', p_audience: 'all', p_starts_at: null, p_ends_at: null, p_active: true, ...more }), at = (h) => new Date(Date.now() + h * 3600e3).toISOString();
    const id = ok(await say('Now', { p_audience: 'y4_6' })); ok(await say('Later', { p_starts_at: at(1) })); ok(await say('Over', { p_starts_at: at(-2), p_ends_at: at(-1) })); ok(await say('Off', { p_active: false })); assert((await say('Backwards', { p_starts_at: at(2), p_ends_at: at(1) })).error);
    for (const c of [guest, ana]) assert.deepEqual(ok(await c.from('announcements').select('title,audience')), [{ title: 'Now', audience: 'y4_6' }]); await denied(guest.from('announcements').select('created_by'), 'who wrote it');
    ok(await editor.rpc('admin_delete_announcement', { p_id: id, p_reason: why })); assert.equal(ok(await guest.from('announcements').select('title')).length, 0);
  });
  await test('the notification switch stops every reminder, and a test message arrives once a day', async () => {
    const at = '2027-01-10 13:00+00', due = () => +sql(`begin; update parent_accounts set notification_prefs = notification_prefs || '{"daily_reminder": true, "preferred_hour": 13}' where id = '${ben.me}'; update learner_profiles set last_active_date = '2027-01-08' where id = '${zoe.id}'; select count(*) from claim_due_notifications('${at}'); rollback`), set = (v) => boss.rpc('admin_save_setting', { p_key: 'notifications_enabled', p_value: v, p_reason: why });
    assert.equal(due(), 1); ok(await set(false)); assert.equal(due(), 0); ok(await set(true)); assert.equal(due(), 1);
    ok(await support.rpc('admin_send_test_notification', { p_target: ben.email, p_reason: why })); await says(support.rpc('admin_send_test_notification', { p_target: ben.email, p_reason: why }), 'already_today'); await says(support.rpc('admin_send_test_notification', { p_target: 'no@example.com', p_reason: why }), 'not_found');
    assert(ok(await ben.from('notification_logs').select('type')).some((n) => n.type === 'admin_test')); const stats = ok(await support.rpc('admin_notifications')); assert(stats.recent.length && !JSON.stringify(stats).includes(ben.email));
  });
  await test('exports have no email or nickname, hide small groups, and each one is listed', async () => {
    for (const p_type of ['analytics', 'moderation', 'audit']) {
      const { job_id, rows } = ok(await support.rpc('admin_export', { p_type, p_from: '2026-01-01', p_to: '2099-01-01' })), text = JSON.stringify(rows); assert(rows.length > 0, p_type); for (const s of ['Sam', 'Zoe', ana.email, boss.email]) assert(!text.includes(s), `${p_type} has ${s}`);
      if (p_type === 'analytics') assert(rows.every((r) => r.children === 'under 5' || +r.children >= 5)); assert.equal(sql(`select status || row_count from admin_export_jobs where id = '${job_id}'`), `completed${rows.length}`);
    }
    assert(ok(await support.rpc('admin_exports')).length >= 3);
  });
  await test('deleting a family works, and the record stays', async () => {
    const n = sql('select count(*) from admin_audit_logs'), theirs = +sql(`select count(*) from question_reports where reported_by = '${ana.me}'`), all = +sql('select count(*) from question_reports'); assert(theirs > 0); ok(await ana.rpc('delete_my_account')); assert.equal(+sql('select count(*) from question_reports'), all - theirs, 'the reports stay after the account is gone'); assert.equal(sql(`select count(*) from learner_profiles where id = '${sam.id}'`), '0'); assert.equal(sql(`select count(*) from question_reports where reported_by = '${ana.me}' or learner_id = '${sam.id}'`), '0'); assert.equal(sql('select count(*) from admin_audit_logs'), n);
    ok(await boss.rpc('admin_overview')); ok(await boss.rpc('admin_audit'));
    ok(await mod.rpc('delete_my_account')); assert.equal(ok(await boss.rpc('admin_team')).some((a) => a.id === mod.me), false);
  });
  sql("delete from curriculum_overrides; delete from announcements; delete from notification_logs where type = 'admin_test'");
  console.log(`All ${done} admin checks passed.`);
})().catch((e) => { console.error(e); process.exit(1); });
