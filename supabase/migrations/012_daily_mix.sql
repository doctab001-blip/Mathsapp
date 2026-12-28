-- The Daily 10-Min Mix. It adds three rows and changes nothing that is already there. Safe to run more than once. Run it after 011.
--
-- A mix has questions from several topics, so it is saved under a name of its own, 'daily-mix', and never counts in a real topic's score.
-- With these rows, the functions of 002 to 010 take it like any other round of 10: XP, the streak, the league, team goals and puzzle stars.
-- The app sends the level most of its questions had, so an easy mix earns easy XP, within the same daily limit.
--
-- Year 0 keeps it out of races, because race_topic() picks from the topics of one real year.
insert into private.topic_rounds (topic_id, year_group, difficulty, question_count)
values ('daily-mix', 0, 'easy', 10), ('daily-mix', 0, 'medium', 10), ('daily-mix', 0, 'hard', 10)
on conflict (topic_id, difficulty) do update set year_group = excluded.year_group, question_count = excluded.question_count;
