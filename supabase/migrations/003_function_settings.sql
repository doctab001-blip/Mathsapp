-- Lets the reminder function read its settings from the Vault, so nobody has to copy them into a second place.
-- Only the function's own secret key may call this. Names not on the list are never returned.
create function public.function_settings() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(upper(name), decrypted_secret), '{}'::jsonb) from vault.decrypted_secrets
  where name in ('reminder_secret', 'vapid_public_key', 'vapid_private_key', 'vapid_subject', 'site_url', 'resend_api_key', 'email_from');
$$;
revoke all on function public.function_settings() from public, anon, authenticated;
grant execute on function public.function_settings() to service_role;
