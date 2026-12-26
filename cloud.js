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

      progress: async (id) => ok(await db.from('learner_progress').select('topic_id,difficulty,stars,best_percent').eq('learner_id', id)),
      // Gives back true once the stars are in.
      importGuest: async (id, g) => ok(await db.rpc('import_progress', { p_learner_id: id, p_stars: g.stars, p_best: g.best, p_streak: g.days, p_last: g.last || null })),
      submit: async (r) => ok(await db.rpc('submit_quiz_score', { p_round_id: r.round, p_learner_id: r.kid, p_topic_id: r.topic, p_difficulty: r.level, p_correct: r.right, p_total: r.total })),
      days: async (id, from) => ok(await db.from('streak_days').select('day,kind').eq('learner_id', id).gte('day', from)),

      // The top 50, this child's own row, and the closest score above it.
      async board({ year, week, mine }) {
        const xp = week ? 'weekly_xp' : 'total_xp', place = `${week ? 'weekly' : 'total'}_${year ? 'year_' : ''}rank`, from = () => { const q = db.from('public_leaderboard').select('*').gt(xp, 0); return year ? q.eq('year_group', year) : q; };
        const [rows, own] = await Promise.all([from().order(place).order('display_name').limit(50), mine ? from().eq('learner_id', mine).maybeSingle() : { data: null }]), tidy = (r) => r && { id: r.learner_id, name: r.display_name, year: r.year_group, mascot: r.mascot_id, streak: r.current_streak, xp: r[xp], place: r[place] };
        const self = ok(own), above = self && ok(await from().gt(xp, self[xp]).order(xp).limit(1))[0];
        return { rows: ok(rows).map(tidy), me: tidy(self), above: tidy(above) };
      },

      notices: async () => ok(await db.from('notification_logs').select('id,type,title,body,sent_at,opened_at').order('sent_at', { ascending: false }).limit(30)),
      markOpened: async (ids) => { ok(await db.from('notification_logs').update({ opened_at: new Date().toISOString() }).in('id', ids).is('opened_at', null)); },
      savePush: async (s) => { ok(await db.rpc('save_push_subscription', { p_endpoint: s.endpoint, p_p256dh: s.keys.p256dh, p_auth: s.keys.auth })); },
      removePush: async (endpoint) => { ok(await db.from('push_subscriptions').delete().eq('endpoint', endpoint)); },
    };
  };
})();
