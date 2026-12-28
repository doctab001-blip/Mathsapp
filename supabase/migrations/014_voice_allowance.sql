-- The monthly limit for the read-aloud voice (api/voice.py). Safe to run more than once. Run it after 013.
--
-- Vercel's free plan has 4 hours of processor time in any 30 days, shared with the race matching. The voice may use
-- 1 hour 45 minutes of it, and at most 20 minutes in one day. After that the app reads with the device's own voice.
-- It counts time only. It holds no words, and nothing about any child.
-- To stop the voice everywhere at once, run supabase/switches/voice-off.sql.
create table if not exists private.voice_days (
  day date primary key,
  used_ms bigint not null default 0 check (used_ms >= 0)
);
create table if not exists private.voice_limits (
  only_row boolean primary key default true check (only_row),
  month_ms bigint not null,
  day_ms bigint not null
);
insert into private.voice_limits (month_ms, day_ms) values (6300000, 1200000) on conflict do nothing;
alter table private.voice_days enable row level security;
alter table private.voice_limits enable row level security;
revoke all on private.voice_days, private.voice_limits from public, anon, authenticated;

-- Anyone may call this, like the voice itself. The worst a stranger can do is use up the allowance, and then the device reads.
create or replace function public.take_voice_time(p_cost integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'utc')::date;
  most private.voice_limits;
begin
  if p_cost is null or p_cost not between 1 and 60000 then return false; end if;
  -- One at a time, so that two readings cannot both take the last of the room.
  select * into most from private.voice_limits for update;
  if not found then return false; end if;
  delete from private.voice_days where day < today - 31;
  if (select coalesce(sum(used_ms), 0) from private.voice_days) + p_cost > most.month_ms then return false; end if;
  if (select coalesce(sum(used_ms), 0) from private.voice_days where day = today) + p_cost > most.day_ms then return false; end if;
  insert into private.voice_days as d (day, used_ms) values (today, p_cost) on conflict (day) do update set used_ms = d.used_ms + excluded.used_ms;
  return true;
end $$;
revoke all on function public.take_voice_time(integer) from public;
grant execute on function public.take_voice_time(integer) to anon, authenticated;
