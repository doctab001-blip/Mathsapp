-- Turns the brain puzzles back on after puzzles-off.sql. Paste it in the Supabase SQL Editor and run it.
create or replace function public.puzzles_on() returns boolean language sql stable set search_path = '' as 'select true';
