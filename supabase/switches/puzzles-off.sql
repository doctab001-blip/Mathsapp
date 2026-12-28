-- Turns the brain puzzles off everywhere: the website, and every installed phone app that has them. Paste it in the Supabase SQL Editor and run it.
-- Rounds go back to maths questions only, and no more puzzle stars are given. Stars already earned stay.
-- Nothing else changes: no table, row or security rule is touched, and races, ghosts, the Smart Detour and the Pit Stop go on as before.
-- Each device sees it the next time the app is opened, or comes back to the front, with internet. A round being played is not interrupted.
create or replace function public.puzzles_on() returns boolean language sql stable set search_path = '' as 'select false';
