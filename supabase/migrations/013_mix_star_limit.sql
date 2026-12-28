-- Room for the Daily Mix in a child's topic stars. Safe to run more than once. Run it after 012.
--
-- 002 allows 810 stars: 90 topics, 3 levels, 3 stars. A Daily Mix is saved like a topic, with 3 levels of its own, so it can add 9 more.
-- Without this, the mix of a child who has every star would be refused.
alter table public.learner_profiles
  drop constraint if exists learner_profiles_total_stars_check,
  add constraint learner_profiles_total_stars_check check (total_stars between 0 and 819);
