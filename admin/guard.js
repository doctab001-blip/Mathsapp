// Signing in to the console, and what each role may see. The types are in types/admin.ts.
//
// This file only decides what to draw. The real guard is private.admin_guard() in migration 015: the database asks it on every
// single call, so changing anything here in a browser opens nothing.
(function () {
  const { supabaseUrl, supabaseKey } = window.MathsConfig, IDLE = 30 * 60 * 1000;
  // A sign-in of its own, in this tab only. The game's sign-in on the same device never opens the console, and closing the tab ends it.
  const db = supabase.createClient(supabaseUrl, supabaseKey, { auth: { storage: window.sessionStorage, storageKey: 'mathsride-console', detectSessionInUrl: false } });
  let me = null, last = Date.now();

  const ROLES = { super_admin: 'Super admin', curriculum_editor: 'Curriculum editor', moderator: 'Moderator', support_ops: 'Support' };
  const is = (...roles) => !!me && roles.includes(me.role);
  const can = {
    get viewUsers() { return is('super_admin', 'support_ops', 'moderator'); }, get manageUsers() { return is('super_admin', 'support_ops'); },
    get canModerateLeaderboard() { return is('super_admin', 'moderator'); }, get viewLeaderboard() { return is('super_admin', 'moderator', 'support_ops'); },
    get canManageCurriculum() { return is('super_admin', 'curriculum_editor'); }, get handleReports() { return is('super_admin', 'curriculum_editor', 'support_ops'); },
    get viewNotifications() { return is('super_admin', 'support_ops'); }, get canViewExports() { return is('super_admin', 'support_ops'); }, get canManageAdmins() { return is('super_admin'); },
  };

  const WORDS = {
    reason_needed: 'Please write a reason of at least 3 letters.', bad_value: 'That value is not allowed.', not_found: 'We could not find that. It may have been removed.', already_today: 'This account already had a test message today.',
    last_topic: 'A year needs at least one topic, so the last one stays on.', bad_topic: 'That topic does not belong to this year.', last_super_admin: 'There must always be one active super admin. Add another one first.',
    no_account: 'There is no MathsRide account with that email. They need to sign up first and open the link in the email.', not_allowed: 'Your role does not allow this.',
  };
  const explain = (e) => WORDS[e.message] || (/fetch|network|load failed/i.test(e.message) ? 'We could not connect. Please check the internet and try again.' : /check constraint/.test(e.message) ? 'One of those values is not allowed.' : 'Something went wrong. Please try again.');

  const leave = async (to = '/admin/login') => { me = null; await db.auth.signOut({ scope: 'local' }).catch(() => {}); location.replace(to); };
  const load = async () => { const { data, error } = await db.rpc('admin_me'); if (error) throw error; return (me = data); };

  // Every read and change goes through here. Someone whose access was taken away lands on the game's home page, without a word about why.
  const call = async (name, args = {}) => {
    const { data, error } = await db.rpc(name, args);
    if (!error) return data;
    if (error.code === '42501' || /jwt/i.test(error.message)) { const still = await load().catch(() => null); if (!still) { await leave('/'); return new Promise(() => {}); } }
    throw error;
  };

  // The same answer for a wrong password and for a parent who is not an admin.
  const signIn = async (email, password) => {
    const { error } = await db.auth.signInWithPassword({ email, password });
    if (error && /fetch|network|load failed/i.test(error.message)) throw error;
    if (error || !(await load())) { me = null; await db.auth.signOut({ scope: 'local' }).catch(() => {}); throw new Error('no'); }
    db.rpc('seen').then(() => {}); // Keeps the account from being deleted as unused.
    last = Date.now();
  };
  // Who is signed in, or null. The page asks this before it draws anything.
  const check = async () => { const { data } = await db.auth.getSession(); if (!data.session) return null; if (!me && !(await load())) await leave('/'); return me; };

  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { last = Date.now(); }, { passive: true });
  setInterval(() => { if (me && Date.now() - last > IDLE) leave(); }, 15000);

  window.Guard = { ROLES, can, call, signIn, check, leave, explain, get me() { return me; } };
})();
