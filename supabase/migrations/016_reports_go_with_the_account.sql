-- The privacy policy says a question report goes when the account is deleted. Migration 015 kept the report without its link.
-- Now it goes with the account, and also with the child. Nothing else changes. It can run twice.
alter table public.question_reports drop constraint if exists question_reports_reported_by_fkey, drop constraint if exists question_reports_learner_id_fkey;
alter table public.question_reports
  add constraint question_reports_reported_by_fkey foreign key (reported_by) references auth.users (id) on delete cascade,
  add constraint question_reports_learner_id_fkey foreign key (learner_id) references public.learner_profiles (id) on delete cascade;
