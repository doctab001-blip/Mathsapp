# Checking the admin system

`node tests/admin.js` and `node tests/admin-pages.js` do all of this against a local Supabase. To check the live site by hand, use a parent account that is not an admin, and your own.

## Strangers and parents are refused

- [ ] `mathsride.com/admin` shows only a plain sign-in. A parent who is not an admin gets “That email and password do not match.”
- [ ] In the SQL Editor, as a parent, each of these fails or gives no rows:
  ```sql
  begin; set local role authenticated; select set_config('request.jwt.claims', '{"sub":"A PARENT ID","role":"authenticated"}', true);
  select count(*) from admin_users;       -- 0
  select count(*) from admin_audit_logs;  -- 0
  select public.is_admin();               -- false
  select admin_overview();                -- not_allowed
  rollback;
  ```

## Each role does only its job

- [ ] A moderator sees no nicknames, and has no Team and settings page or weekly reset.
- [ ] A curriculum editor has no Users or Leaderboard page.
- [ ] As a moderator, `select admin_trigger_weekly_reset('Testing');` gives `not_allowed`. So does `select admin_adjust_learner_xp('A LEARNER ID', 10, 'Testing');` as support.
- [ ] The last active super admin cannot be turned off.

## The leaderboard

- [ ] Hide a child with an end time a few minutes away. They leave the public board and the league at once, and come back by themselves.
- [ ] Clear, flag and ban each add a line to the child's page and to the audit log, with the reason.
- [ ] An XP change shows in all-time XP, this week's XP and the league, and never goes below 0.

## The game

- [ ] Report a question from a round. It shows under Curriculum, Reported questions.
- [ ] An announcement for Years 7 to 9 does not show for a child in Year 4.
- [ ] A topic that is off is gone from its year, the Daily Mix and the Smart Detour. Turn it on again, and its stars are still there.

## The record

- [ ] Nothing can be changed: `delete from admin_audit_logs;` fails, also in the SQL Editor.
- [ ] Each CSV download is listed under Exports.
