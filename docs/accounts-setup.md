# Setting up accounts, the leaderboard and reminders

Until these steps are done, `config.js` is empty and the game works as before, with no sign-up. Parts 1 to 3 turn on accounts, the leaderboard and streaks. Part 4 adds reminders and the emails that privacy rules need, so finish it before real families sign up. Part 5 checks that it all works.

You need [Node.js](https://nodejs.org), a copy of this repository, a web address for the game, and free accounts at [Supabase](https://supabase.com) and [Resend](https://resend.com) (for email).

**Never put a secret key on GitHub.** This repository is public. Secrets go only in `.env` (which Git ignores) and in Supabase.

## 1. Create the database

1. In Supabase, choose **New project**. Pick a region near your families, for example London for the UK. The region cannot be changed later.
2. In a terminal, in this folder:

   ```
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase db push
   ```

   The project ref is the code in the project's web address. `db push` runs the files in `supabase/migrations`. There is no 001, because the app had no database before. Do not run `supabase config push`: `config.jsonc` holds settings for local testing.

## 2. Turn on sign-in

In the Supabase dashboard, under **Authentication**:

1. **Sign In / Providers, Email:** keep it on, keep **Confirm email** on, and set the shortest password to 8. The email code for a forgotten password can have 6 to 10 digits.
2. **URL Configuration:** set the Site URL to the game's address, and add the same address to Redirect URLs.
3. **SMTP settings:** connect Resend. Supabase's own email service sends only to your own team, [2 messages an hour](https://supabase.com/docs/guides/auth/auth-smtp), so real parents would get nothing. Resend needs a web domain you own.
4. **Email templates:** for **Confirm signup**, paste in `supabase/templates/confirm.html`. Its link finishes a sign-up. For **Magic link**, paste in `supabase/templates/code.html`. The app uses that code only for a forgotten password.

Keep **Confirm email** on. The app lets children play before the parent opens the link, but sends nothing about them until then.

## 3. Connect the app

1. Copy `.env.example` to `.env`.
2. From **Project Settings, API Keys**, fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Use the **publishable** key (or the older anon key), never the secret one.
3. Run `node supabase/make-config.js`. It writes `config.js` and stops if you paste a secret key by mistake.
4. Put the app on your website and create an account to try it. `config.js` is meant to be public, so you can put it on GitHub.

## 4. Reminders

1. Make the push keys: `npx web-push generate-vapid-keys`. Put the public key in `.env` twice (`NEXT_PUBLIC_VAPID_PUBLIC_KEY` and `VAPID_PUBLIC_KEY`) and the private key in `VAPID_PRIVATE_KEY`. Keep these for good: new keys cancel every device's notifications.
2. Fill in the rest of `.env` if you want to run the function on your own computer. The live project does not need it.
3. Send the function to Supabase, then update the app:

   ```
   npx supabase functions deploy send-notifications --no-verify-jwt
   node supabase/make-config.js
   ```

   `--no-verify-jwt` is right here: the function checks `REMINDER_SECRET` itself.
4. In Supabase, open **SQL Editor** and run this once, with your own values. The function reads them from the Vault, and the hourly job uses the first two:

   ```sql
   select vault.create_secret('https://YOUR_PROJECT_REF.supabase.co', 'project_url');
   select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'reminder_secret');
   select vault.create_secret('https://YOUR-SITE', 'site_url');
   select vault.create_secret('MathsRide <hello@YOUR-SITE>', 'email_from');
   select vault.create_secret('THE RESEND KEY', 'resend_api_key');
   select vault.create_secret('mailto:YOUR SUPPORT EMAIL', 'vapid_subject');
   select vault.create_secret('THE PUBLIC PUSH KEY', 'vapid_public_key');
   select vault.create_secret('THE PRIVATE PUSH KEY', 'vapid_private_key');
   ```

   A secret set on the function itself, with the same name in capitals, wins over the Vault.

The same job sends each new parent a record of their consent, and warns parents before an unused account is deleted. So `resend_api_key` and `email_from` must be filled in before real families sign up.

The migration already set up the hourly job (`0 * * * *`). It does nothing until `project_url` and `reminder_secret` exist.

**Good to know**

- Reminders are off until a parent ticks them in the Parent Centre.
- Each parent turns on browser notifications in the Parent Centre. Until then, reminders come by email.
- On an iPhone or iPad, web notifications work only after the parent adds the website to the Home Screen.
- The App Store and Google Play versions cannot receive web push. Parents who use those get email. Real app notifications there need extra work.
- Accounts unused for 12 months are deleted at night, at least 30 days after the warning email. If the warning could not be sent, nothing is deleted.
- If a parent emails to ask for deletion, check that the request comes from the account's own address. Then delete the user in Supabase under **Authentication, Users**. Everything about the family goes with it.
- Reminders stop by themselves after a child has been away for two weeks.

## 5. Check that it works

Run these in the SQL Editor.

**Weekly reset, without changing anything.** `rollback` undoes it:

```sql
begin;
update learner_profiles set week_start = week_start - 7;  -- pretend it is next week
select private.reset_weekly_xp() as children_reset;
select display_name, weekly_xp, total_xp from learner_profiles limit 10;  -- weekly 0, total unchanged
rollback;
```

The reset is safe at any time, because it touches only scores from an earlier week. The board is also right if the job is late, since it checks the week itself.

**What reminders would go out at a given moment, without sending any:**

```sql
begin;
select type, title, body, email from claim_due_notifications('2027-01-10 13:00+00');
rollback;
```

**Send whatever is due now:** `select private.call_send_notifications();` and a few seconds later `select status_code, content from net._http_response order by id desc limit 1;`

**See the timed jobs:** `select jobname, schedule, active from cron.job;`

**Take a child off the board, for example for made-up scores:** use Leaderboard in the admin console (below).

## The admin console

It is at `mathsride.com/admin`. It is for the website only, and is not in the phone apps.

1. Run `supabase/migrations/015_admin_system.sql` in the SQL Editor, before the new site goes live.
   Then run `supabase/migrations/016_reports_go_with_the_account.sql` the same way.
2. Make a normal MathsRide account with the email you want to use, and open the link in the email. Use a long password that you use nowhere else.
3. Open `supabase/switches/first-admin.sql`, put that email in, and run it in the SQL Editor. Do not save the email in this repository. This is also the way back in if every super admin is locked out.
4. Sign in at `mathsride.com/admin`. Add other people under Team and settings. They need a MathsRide account first.

Where the rules are: every admin function starts with `private.admin_guard(roles)`, and no admin table can be written to from a browser. Each change and its line in the audit log are saved together or not at all. The pages in `admin/` only show what the database allows, and the types are in `types/admin.ts`.

## How scoring is protected, and its limit

XP, stars and streaks change only inside `submit_quiz_score`. The browser cannot write them. The function accepts only real topics and round lengths, counts each round once, and gives no XP past 600 questions in an hour.

The questions are made and marked in the browser, so the server still has to believe how many answers were right. Someone who knows how could send made-up perfect rounds, within those limits. To close that gap, the server would have to mark each answer. Look at this before offering prizes.
