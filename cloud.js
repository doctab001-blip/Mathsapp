// Talks to Supabase for accounts.js. Every call returns plain data or throws an Error.
// XP, stars and streaks are worked out in the database (supabase/migrations), never here.
(function () {
  const load = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('offline')); document.head.append(s); });
  const ok = ({ data, error }) => { if (error) throw Object.assign(new Error(error.message), { code: error.code || '', status: error.status }); return data; };

  window.makeCloud = async ({ supabaseUrl, supabaseKey }) => {
    await load('vendor/supabase.js');
    const db = supabase.createClient(supabaseUrl, supabaseKey), home = () => location.href.replace(/[?#].*/, ''), me = async () => (await db.auth.getSession()).data.session?.user;
    return {
      // Calls back now and after each sign-in or sign-out, with { id, email } or null.
      watch: (tell) => db.auth.onAuthStateChange((event, session) => { if (event !== 'TOKEN_REFRESHED') setTimeout(() => tell(session && { id: session.user.id, email: session.user.email })); }),
      // Gives back true if the parent is signed in at once, false if they must open the link in the email first.
      async signUp(email, password, timezone) {
        const { user, session } = ok(await db.auth.signUp({ email, password, options: { data: { timezone, guardian: true }, emailRedirectTo: home() } }));
        // Supabase does not say outright that the address is taken. It returns a user with no identities.
        if (user && user.identities && !user.identities.length) throw new Error('already registered');
        return !!session;
      },
      // Sends the link that finishes a sign-up again.
      resendLink: async (email) => { ok(await db.auth.resend({ type: 'signup', email, options: { emailRedirectTo: home() } })); },
      signIn: async (email, password) => { ok(await db.auth.signInWithPassword({ email, password })); },
      // Only for a forgotten password.
      sendCode: async (email) => { ok(await db.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: home() } })); },
      checkCode: async (email, token) => { ok(await db.auth.verifyOtp({ email, token, type: 'email' })); },
      // Signs out the parent's other devices too, in case someone else knew the old password.
      savePassword: async (password) => { ok(await db.auth.updateUser({ password })); await db.auth.signOut({ scope: 'others' }).catch(() => {}); },
      signOut: async () => { await db.auth.signOut({ scope: 'local' }); },
      deleteAccount: async () => { ok(await db.rpc('delete_my_account')); await db.auth.signOut({ scope: 'local' }); },

      // Tells the server the family still uses the account, so it is not deleted as unused.
      seen: async () => { ok(await db.rpc('seen')); },
      account: async () => ok(await db.from('parent_accounts').select('timezone,notification_prefs').single()),
      saveAccount: async (patch) => ok(await db.from('parent_accounts').update(patch).eq('id', (await me()).id).select('timezone,notification_prefs').single()),
      kids: async () => ok(await db.from('learner_profiles').select('*').order('created_at')),
      addKid: async (kid) => ok(await db.from('learner_profiles').insert({ ...kid, parent_id: (await me()).id }).select('*').single()),
      saveKid: async (id, patch) => ok(await db.from('learner_profiles').update(patch).eq('id', id).select('*').single()),
      newBoardName: async (id) => ok(await db.rpc('change_board_name', { p_learner_id: id })),
      removeKid: async (id) => { ok(await db.from('learner_profiles').delete().eq('id', id)); },

      // The off switch for the brain puzzles (supabase/switches). It needs no sign-in and sends nothing about the child.
      puzzlesOn: async () => ok(await db.rpc('puzzles_on')),
      // What an admin changed (live-settings.js, migration 015). It needs no sign-in either.
      async liveSettings() {
        const [set, topics, news] = await Promise.all([db.rpc('live_settings'), db.from('curriculum_overrides').select('topic_id,is_enabled,easy_count,medium_count,hard_count').order('topic_id'), db.from('announcements').select('id,title,body,audience,starts_at,ends_at').order('starts_at', { ascending: false }).limit(20)]);
        return { board: ok(set).leaderboard_enabled, freezes: set.data.streak_freeze_cap, topics: ok(topics), news: ok(news) };
      },
      reportQuestion: async (row) => { ok(await db.from('question_reports').insert(row)); },
      progress: async (id) => ok(await db.from('learner_progress').select('topic_id,difficulty,stars,best_percent').eq('learner_id', id)),
      // Gives back true once the stars are in.
      importGuest: async (id, g) => ok(await db.rpc('import_progress', { p_learner_id: id, p_stars: g.stars, p_best: g.best, p_streak: g.days, p_last: g.last || null })),
      // Gives back XP and the streak, and in more: stars for rewards, the race, new rewards and the next one.
      async submit(r) {
        const quiz = { p_difficulty: r.level, p_correct_count: r.right, p_total_questions: r.total, p_challenge_id: r.race || null, p_time_sec: r.seconds || null, p_rider_id: r.kid, p_round_id: r.round, p_topic_slug: r.topic };
        // A database that does not have a function yet (migration 010, then 009, then 007) says PGRST202. Then the round is saved the next simplest way.
        const missing = () => !got || got.error?.code === 'PGRST202'; let got = null;
        if (r.puzzles) got = await db.rpc('complete_quiz_with_puzzles', { p_puzzles_solved: r.puzzles, p_detour: !!r.detour, p_hints_used: r.hints || 0, ...quiz });
        if (r.detour && missing()) got = await db.rpc('complete_quiz_with_detour', { p_hints_used: r.hints || 0, ...quiz });
        if (r.hints && missing()) got = await db.rpc('complete_quiz_with_hints', { p_hints_used: r.hints, ...quiz });
        if (missing()) got = await db.rpc('complete_quiz_and_award_rewards', quiz);
        const more = ok(got);
        const extra = more.earned_xp - more.score.xp;
        return { ...more.score, xp: more.earned_xp, bonus: 0, total_xp: more.score.total_xp + extra, weekly_xp: more.score.weekly_xp + extra, more };
      },
      days: async (id, from) => ok(await db.from('streak_days').select('day,kind').eq('learner_id', id).gte('day', from)),

      // The top 50, this child's own row, and the closest score above it.
      async board({ year, week, mine }) {
        const xp = week ? 'weekly_xp' : 'total_xp', place = `${week ? 'weekly' : 'total'}_${year ? 'year_' : ''}rank`, from = () => { const q = db.from('public_leaderboard').select('*').gt(xp, 0); return year ? q.eq('year_group', year) : q; };
        const [rows, own] = await Promise.all([from().order(place).order('display_name').limit(50), mine ? from().eq('learner_id', mine).maybeSingle() : { data: null }]), tidy = (r) => r && { id: r.learner_id, name: r.display_name, year: r.year_group, mascot: r.mascot_id, streak: r.current_streak, xp: r[xp], place: r[place] };
        const self = ok(own), above = self && ok(await from().gt(xp, self[xp]).order(xp).limit(1))[0];
        return { rows: ok(rows).map(tidy), me: tidy(self), above: tidy(above) };
      },

      // ---- Leagues, races and rewards (riders.js). A child's rider has the same id as the child. ----
      rider: async (id) => ok(await db.from('rider_profiles').select('*').eq('id', id).single()),
      saveRider: async (id, patch) => ok(await db.from('rider_profiles').update(patch).eq('id', id).select('*').single()),
      // This week's bucket, or no rows if the child has not played this week.
      async league(id, week) {
        const own = ok(await db.from('weekly_league_entries').select('league_bucket_id,weekly_xp').eq('rider_id', id).eq('week_start', week).maybeSingle());
        return own ? ok(await db.from('public_weekly_leaderboard').select('*').eq('week_start', week).eq('league_bucket_id', own.league_bucket_id).order('weekly_xp', { ascending: false }).order('display_handle')) : [];
      },
      async goals(year, week) {
        const [all, own] = await Promise.all([db.from('coop_goals').select('*').eq('scope', 'year_level').eq('year_level', year).eq('week_start', week).maybeSingle(), db.from('coop_goals').select('*').eq('scope', 'family_vault').order('status').order('week_start', { ascending: false }).limit(1).maybeSingle()]);
        return { year: ok(all), family: ok(own) };
      },
      // This one goes through our own website. The iPhone and Android apps load their pages from the device, so they need the full address.
      async quickMatch(id, difficulty) {
        const { session } = (await db.auth.getSession()).data, base = window.Capacitor?.isNativePlatform?.() ? 'https://mathsride.com' : '';
        const r = await fetch(`${base}/api/challenges/quick-match`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${session?.access_token}` }, body: JSON.stringify({ rider_id: id, difficulty }) }), body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(body.error || 'unavailable');
        return body.challenge;
      },
      makeRoom: async (id, difficulty) => ok(await db.rpc('create_challenge_room', { p_rider_id: id, p_difficulty: difficulty })),
      joinRoom: async (id, code) => ok(await db.rpc('join_challenge_room', { p_rider_id: id, p_room_code: code })),
      races: async (id) => ok(await db.rpc('my_challenges', { p_rider_id: id })),
      react: async (id, race, sticker) => { ok(await db.rpc('send_challenge_reaction', { p_rider_id: id, p_challenge_id: race, p_reaction_slug: sticker })); },
      async rewards(id) {
        const [all, won, own] = await Promise.all([db.from('reward_catalog').select('*').order('threshold'), db.from('rider_rewards').select('reward_id').eq('rider_id', id), db.from('parent_custom_rewards').select('*').eq('rider_id', id).order('star_threshold')]);
        const has = new Set(ok(won).map((r) => r.reward_id));
        return { catalog: ok(all).map((r) => ({ ...r, won: has.has(r.id) })), own: ok(own) };
      },
      // ---- The Repair Garage (pit-stop.js) ----
      garage: async (id) => ok(await db.rpc('my_garage', { p_rider_id: id })),
      saveMiss: async (id, topic, level, question) => ok(await db.rpc('save_missed_question', { p_rider_id: id, p_topic_slug: topic, p_difficulty: level, p_question: question })),
      fixItem: async (id, item, right) => ok(await db.rpc('answer_repair_item', { p_rider_id: id, p_item_id: item, p_correct: right })),
      // ---- Times tables (trainer.js) ----
      // One finished run, 25 answers at most. The run's id makes sure it counts once, even if it is sent twice.
      saveMtcRunBatch: async ({ rider_id, mode, attempts, run_id }) => ok(await db.rpc('record_mtc_run_attempts', { p_rider_id: rider_id, p_mode: mode, p_attempts: attempts, p_run_id: run_id })),
      facts: async (id) => ok(await db.from('fact_attempts').select('factor_a,factor_b,correct,response_ms,mode,created_at').eq('rider_id', id).order('created_at', { ascending: false }).limit(500)),
      // ---- Starting Check (starting-check.js), Smart Detours (smart-detour.js) and the parent progress page (parent-progress.js) ----
      savePlacement: async (row) => { ok(await db.from('placement_checks').insert(row)); },
      choosePlacement: async (id, year) => { ok(await db.from('placement_checks').update({ accepted_year: year }).eq('id', id)); },
      detourOffered: async (row) => { ok(await db.from('detour_events').insert(row)); },
      detourDone: async (id) => { ok(await db.from('detour_events').update({ completed: true }).eq('id', id)); },
      async progressPage(id, since, week) {
        const [rounds, facts, placement, detours, stars] = await Promise.all([
          db.from('score_events').select('topic_id,correct_count,total_questions').eq('learner_id', id).gte('completed_at', since).order('completed_at', { ascending: false }).limit(1000),
          db.from('fact_attempts').select('factor_a,factor_b,correct,response_ms').eq('rider_id', id).gte('created_at', since).order('created_at', { ascending: false }).limit(1000),
          db.from('placement_checks').select('recommended_year,accepted_year,completed_at').eq('rider_id', id).order('completed_at', { ascending: false }).limit(1).maybeSingle(),
          db.from('detour_events').select('prereq_slug,completed').eq('rider_id', id).gte('created_at', since).order('created_at', { ascending: false }).limit(1000),
          db.rpc('puzzle_stars_since', { p_rider_id: id, p_since: week })]);
        return { rounds: ok(rounds), facts: ok(facts), placement: ok(placement), detours: ok(detours), puzzleStars: ok(stars) };
      },
      equip: async (id, reward) => ok(await db.rpc('equip_reward', { p_rider_id: id, p_reward_id: reward })),
      addReward: async (id, title, stars) => { ok(await db.from('parent_custom_rewards').insert({ parent_id: (await me()).id, rider_id: id, title, star_threshold: stars })); },
      removeReward: async (id) => { ok(await db.from('parent_custom_rewards').delete().eq('id', id)); },
      redeem: async (id) => { ok(await db.rpc('redeem_parent_reward', { p_reward_id: id })); },
      addVault: async (target) => { ok(await db.from('coop_goals').insert({ scope: 'family_vault', parent_id: (await me()).id, title: `Our family: answer ${target} questions together!`, target_questions: target, reward_slug: 'family_star' })); },
      removeVault: async (id) => { ok(await db.from('coop_goals').delete().eq('id', id)); },

      notices: async () => ok(await db.from('notification_logs').select('id,type,title,body,sent_at,opened_at').order('sent_at', { ascending: false }).limit(30)),
      markOpened: async (ids) => { ok(await db.from('notification_logs').update({ opened_at: new Date().toISOString() }).in('id', ids).is('opened_at', null)); },
      savePush: async (s) => { ok(await db.rpc('save_push_subscription', { p_endpoint: s.endpoint, p_p256dh: s.keys.p256dh, p_auth: s.keys.auth })); },
      removePush: async (endpoint) => { ok(await db.from('push_subscriptions').delete().eq('endpoint', endpoint)); },
    };
  };
})();
