-- Makes the first super admin of mathsride.com/admin. Run it once, in Supabase's SQL Editor, after migration 015.
-- 1. Make a normal MathsRide account with a strong password, and open the link in the email.
-- 2. Put that email between the quotes below, and run this. Do not save the email in GitHub: the repository is public.
-- It stops with a clear message if the account is not there yet. Running it for someone who is an admin already makes them an active super admin again,
-- so it is also the way back in if every super admin is locked out.
do $$
declare
  the_email constant text := 'PUT-THE-EMAIL-HERE';
  who uuid;
begin
  select id into who from auth.users where lower(email) = lower(btrim(the_email)) and email_confirmed_at is not null;
  if who is null then raise exception 'There is no MathsRide account with a confirmed email "%". Make one first, and open the link in the email.', the_email; end if;
  insert into public.admin_users (user_id, role) values (who, 'super_admin') on conflict (user_id) do update set role = 'super_admin', is_active = true, updated_at = now();
  perform private.audit('admin_added', 'admin_users', who::text, null, '{"role": "super_admin", "is_active": true}', 'First super admin, from the SQL Editor');
end $$;
