// A pretend server for trying accounts and the leaderboard without Supabase. Everything lives in this page
// and is gone after a reload. The real rules are in supabase/migrations. Make the demo with: node demo/make-demo.js
(function () {
  const iso = (back = 0) => { const d = new Date(); d.setDate(d.getDate() - back); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const mascot = (y) => (y <= 3 ? 'frog' : y <= 6 ? 'fox' : 'owl'), copy = (x) => JSON.parse(JSON.stringify(x)), id = () => crypto.randomUUID();
  const word = (s, n) => s.split(' ')[n % s.split(' ').length]; let made = 0; const fun = () => { made++; return `${word('Speedy Sunny Brave Jolly Clever Gentle Lucky Bouncy Bright Merry Swift', made)} ${word('Panda Otter Koala Tiger Penguin Dolphin Turtle Rabbit Badger Puffin Seal Llama Gecko', made * 2)}`; };
  const child = (display_name, year_group, more = {}) => ({ id: id(), public_id: id(), display_name, board_name: fun(), year_group, mascot_id: mascot(year_group), on_leaderboard: false, total_xp: 0, weekly_xp: 0, total_stars: 0, current_streak: 0, longest_streak: 0, streak_freezes: 1, last_active_date: null, skills: {}, imported_at: null, ...more });
  const sam = child('Sam', 4, { on_leaderboard: true, total_xp: 1240, weekly_xp: 310, total_stars: 11, current_streak: 8, longest_streak: 8, last_active_date: iso(2) }), lily = child('Lily', 7, { on_leaderboard: true, total_xp: 900, weekly_xp: 450, total_stars: 5, current_streak: 3, longest_streak: 6, last_active_date: iso(1) });
  const rivals = Array.from({ length: 24 }, (_, i) => child('x', i < 13 ? 4 : i < 18 ? 7 : 1 + (i % 9), { on_leaderboard: true, weekly_xp: 180 + ((i * 7) % 24) * 55, total_xp: 900 + ((i * 11) % 24) * 310, current_streak: (i * 5) % 13, total_stars: 9 + i }));
  let user = null, tell = () => {}, kids = [sam, lily], account = { timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', notification_prefs: { daily_reminder: false, streak_save: false, weekly_summary: false, quiet_hours_start: '21:00', quiet_hours_end: '07:00', preferred_hour: 16 } };
  const stars = { [sam.id]: { 'y4-round|easy': 3, 'y4-round|medium': 2, 'y4-tables|easy': 3 }, [lily.id]: { 'y7-int|easy': 3, 'y7-int|medium': 2 } }, days = { [sam.id]: [2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ day: iso(n), kind: 'played' })), [lily.id]: [1, 2, 3].map((n) => ({ day: iso(n), kind: 'played' })) };
  let notices = [{ id: id(), type: 'routine_nudge', title: 'Maths time for Lily', body: 'Quick warm-up? Ollie’s got your next mastery challenge ready.', sent_at: new Date(Date.now() - 864e5).toISOString(), opened_at: null }];
  const enter = async (email) => { user = { id: 'demo', email: email || 'parent@example.com' }; setTimeout(() => tell(user)); }, find = (k) => kids.find((x) => x.id === k), leave = async () => { user = null; setTimeout(() => tell(null)); };

  window.MathsConfig = { cloud: async () => ({
    watch(f) { tell = f; enter(); }, signUp: async (e) => { enter(e); return true; }, resendLink: async () => {}, signIn: enter, sendCode: async () => {}, checkCode: enter, savePassword: async () => {}, signOut: leave,
    async deleteAccount() { kids = []; notices = []; await leave(); },
    seen: async () => {}, account: async () => copy(account), saveAccount: async (p) => copy(Object.assign(account, p)), kids: async () => copy(kids),
    async addKid(k) { const x = child(k.display_name, k.year_group, { on_leaderboard: k.on_leaderboard }); kids.push(x); return copy(x); },
    async saveKid(k, p) { const x = Object.assign(find(k), p); x.mascot_id = mascot(x.year_group); return copy(x); }, newBoardName: async (k) => (find(k).board_name = fun()), async removeKid(k) { kids = kids.filter((x) => x.id !== k); },
    progress: async (k) => Object.entries(stars[k] || {}).map(([t, n]) => ({ topic_id: t.split('|')[0], difficulty: t.split('|')[1], stars: n, best_percent: [0, 40, 70, 95][n] })),
    async importGuest(k, g) { const x = find(k), s = (stars[k] ||= {}); for (const t in g.stars) g.stars[t].forEach((n, l) => { if (n) s[`${t}|${Maths.LEVELS[l]}`] = n; }); x.imported_at = 1; if (g.days) { x.current_streak = x.longest_streak = g.days; x.last_active_date = g.last; days[k] = Array.from({ length: g.days }, (_, i) => ({ day: iso(i), kind: 'played' })); } },
    async submit(r) {
      const k = find(r.kid), gap = [0, 1, 2].find((n) => iso(n) === k.last_active_date), was = k.current_streak, d = (days[k.id] ||= []); let used = false, earned = false;
      if (gap !== 0) { used = gap === 2 && k.streak_freezes > 0; k.current_streak = gap === 1 || used ? was + 1 : 1; if (used) { k.streak_freezes--; d.push({ day: iso(1), kind: 'frozen' }); } if (k.current_streak % 7 === 0 && k.streak_freezes < 2) { k.streak_freezes++; earned = true; } d.push({ day: iso(), kind: 'played' }); }
      k.last_active_date = iso(); k.longest_streak = Math.max(k.longest_streak, k.current_streak);
      const bonus = k.current_streak >= 3 ? 20 : 0, xp = r.right * { easy: 10, medium: 15, hard: 25 }[r.level] + bonus, key = `${r.topic}|${r.level}`, s = (stars[k.id] ||= {}), n = Maths.starsFor(r.right, r.total), more = Math.max(0, n - (s[key] || 0)); s[key] = Math.max(n, s[key] || 0); k.total_xp += xp; k.weekly_xp += xp; k.total_stars += more;
      const notice = used ? `${{ frog: 'Hop', fox: 'Felix', owl: 'Ollie' }[k.mascot_id]} saved your ${was}-day streak with a Freeze!` : null; if (notice) notices.unshift({ id: id(), title: `${k.display_name} · Streak saved`, body: notice, sent_at: new Date().toISOString(), opened_at: null });
      return { xp, bonus, new_stars: more, current_streak: k.current_streak, streak_freezes: k.streak_freezes, freeze_used: used, freeze_earned: earned, notice, total_xp: k.total_xp, weekly_xp: k.weekly_xp };
    },
    days: async (k) => copy(days[k] || []),
    async board({ year, week, mine }) {
      const xp = week ? 'weekly_xp' : 'total_xp', all = [...rivals, ...kids.filter((k) => k.on_leaderboard)].filter((k) => k[xp] > 0 && (!year || k.year_group === year)).sort((a, b) => b[xp] - a[xp]);
      const rows = all.map((k) => ({ id: k.public_id, name: k.board_name, year: k.year_group, mascot: k.mascot_id, streak: k.current_streak, xp: k[xp], place: 1 + all.filter((o) => o[xp] > k[xp]).length })), me = rows.find((r) => r.id === mine) || null;
      return { rows: rows.slice(0, 50), me, above: me && rows.filter((r) => r.xp > me.xp).pop() };
    },
    notices: async () => copy(notices), async markOpened(ids) { notices.forEach((n) => { if (ids.includes(n.id)) n.opened_at = 1; }); }, savePush: async () => {}, removePush: async () => {},
  }) };
  addEventListener('DOMContentLoaded', () => { const b = document.createElement('p'); b.textContent = 'Demo with made-up children. Nothing is saved or emailed.'; b.style.cssText = 'margin:0;padding:7px 14px;background:#1D3461;color:#fff;text-align:center;font:700 14px Nunito,sans-serif'; document.body.prepend(b); });
})();
