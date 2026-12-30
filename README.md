# MathsRide
A maths practice game for Years 1 to 9, following England's national curriculum. Each year has 10 topics, and each topic has three levels: Easy, Medium and Hard. On the website and in the Android app, a grown-up makes a free account before a child can play. The iPhone and iPad app works without one. `config.js` has a switch for each. An account adds saving across devices, a leaderboard, streak Freezes and reminders.

Open `index.html` in a browser. There is no build step.

## Where things are
- `questions/year1.js` to `year9.js`: the topics, their sub-skills and how many questions each level has (`questionCount`). Questions are made fresh each round.
- `questions/core.js`: builds a round and marks answers.
- `pictures.js` and `icons.js`: the question pictures and the 90 topic pictures. `mascots/`: the buddies, and for each stage the buddy behind the topic cards (`-peek`).
- `game-board.js` and `game-board.css`: the home page, a wooden game board with planks down the side and three stage frames. Its pictures are in `board/` (sign, frames, planks) and `icons/3d/`, cut from the picture Tabassum chose. Below 1024px the planks are a row that scrolls sideways.
- `app.js` and `style.css`: the screens. `progress.js` keeps stars, streak and skill accuracy. `sound.js` plays sounds and reads questions aloud.
- `api/voice.py`: "Emma", the read-aloud voice. It is a free open voice (Kokoro, Apache 2.0), and runs inside Vercel's free plan. `api/_voice/get.sh` fetches it while the site is built. Migration 014 limits its processor time, and after that the device's own voice reads. To stop it everywhere, run `supabase/switches/voice-off.sql`.
- `api/_voice/record.py`: records the Short Lessons and the most common question sentences (`questions.json`, chosen by `questions.js`) in Emma's voice, so that they play at once and use no processor time. The recordings are in `voice/`. The phone apps fetch them from the website by name, so never remove a folder that a released app uses. Texts without a recording are read live by Emma.
- `accounts.js` and `accounts.css`: sign-in, children's profiles, leaderboard, streak calendar, notices and reminder settings. `cloud.js` talks to Supabase. `config.js` holds the project's public addresses. With an empty `supabaseUrl`, accounts are off.
- `hint-bulb.js`: the gold hint bulb on the question card and its drawings. `pit-stop.js`: the Pit Stop, which brings missed questions back a day later. `pit-stop.css`: the look of both. Their types are in `types/repair-garage.ts`.
- `smart-detour.js` and `smart-detour.css`: the Smart Detour, 3 easier questions offered after 2 misses in a row. `questions/detours.js` says which easier topic helps with each topic. The types are in `types/smart-detour.ts`.
- `logic-puzzles.js`: makes the brain puzzles that come halfway through a round and at the end. `logic-card.js` and `logic-card.css` draw them and the totals on the finish screen. They never count in the maths score. The types are in `types/logic-puzzles.ts`. To turn off the puzzles alone, on the website and in installed phone apps, run `supabase/switches/puzzles-off.sql` in the Supabase SQL Editor. `puzzles-on.sql` turns them back on. `brainPuzzles` in `config.js` does it for the website only.
- `mtc-generator.js`: picks the questions for the Times Tables Trainer and sorts facts into fast, slow and missed. `trainer.js` and `trainer.css` draw it (`#/trainer`). It never changes stars, XP or the maths score.
- `placement-check.js`: the Starting Check's questions and its suggestion. `starting-check.js` and `starting-check.css` draw it (`#/starting-check`). It suggests a year, and never changes the child's school year.
- `sats.js` and `sats.css`: SATs Prep for Year 6 (`#/sats`), with quick practice and three full papers. `questions/sats.js` makes its questions. They are our own, in the style of the Key Stage 2 tests, never copied from past papers. Marks and a paper in progress stay on the device.
- `parent-progress.js` and `parent-progress.css`: the parent progress page inside the Parent Centre (`#/parent-progress`). `outbox.js` keeps trainer runs, Starting Checks and detours until the server has them. The types are in `types/wave1.ts`, and the tables in migration 011.
- `daily-mix.js` and `daily-mix.css`: the Daily 10-Min Mix (`#/daily-mix`): 10 questions from shaky sub-skills, the Pit Stop and the times tables. It is saved as the topic `daily-mix` (migration 012), so it earns XP and keeps the streak, and never changes a real topic's stars.
- `quick-launch.js` and `quick-launch.css`: the Short Lesson badge on a topic.
- `short-lessons.js` and `short-lessons.css`: the Short Lesson for each topic, at `#/lesson/<topic id>`. A lesson has a few parts, and together they teach every kind of question the topic asks. The same parts explain a question in play: by themselves after two wrong tries, or from its “Show me how” button (not in races; before the first try it costs the same as a hint). `ShortLessons.pieces()` lists every fixed text, for recording a voice ahead. The words are in `questions/lessons-1-3.js`, `lessons-4-6.js` and `lessons-7-9.js`. A lesson gives no stars or XP and saves nothing.
- `supabase/`: the database (`migrations`), the hourly reminder function (`functions`) and email wording (`templates`). Setup steps: `docs/accounts-setup.md`.
- `vercel.json` and `.vercelignore`: the website, mathsride.com. It serves only the files listed in `.vercelignore`, so add new app files there too. The build moves them into a folder called `site`, so nothing in `api` can be downloaded.
- `sw.js`: shows reminders in the browser. `vendor/`: Supabase's own browser library.
- `demo/`: the app with a pretend server, for trying accounts without Supabase.
- `brand/`: the MathsRide logo with a clear background (`mathsride.webp`) and the browser tab picture.
- `fonts/`: Fredoka and Nunito, with their licences.

## Checks
For one year only, add it at the end: `node tests/check.js 60 4` or `node tests/screens.js 4`.

- `node tests/check.js` makes rounds for every topic, level and length, works out each answer again from the words and picture alone, and prints a table of question counts for all 90 topics.
- `node tests/screens.js` plays every topic and level in a browser at phone, tablet and laptop sizes and looks for layout faults. It needs Playwright.
- `node tests/cloud.js` checks the database rules, scoring, streaks, ranks and reminders, and `node tests/accounts.js` plays the account screens in a browser. Both need Docker and `npx supabase start`. Run them one after the other, because they share a database.
- `node tests/competition.js` checks races, leagues, rewards, team goals and `/api/challenges/quick-match`, with the same local Supabase. `supabase/verify/competition_master.sql` is a quick check that can also run in Supabase's SQL Editor, because it undoes itself. `npx -p typescript@5 tsc -p .` checks the types.
- `node tests/riders.js` plays the league, races, rewards and the grown-ups settings for them in a browser, with the same local Supabase. Add a folder at the end to save pictures.
- `node tests/garage.js` checks the Repair Garage and the XP taken off for hints, and `node tests/pit-stop.js` plays both in a browser, with the same local Supabase.
- `node tests/detour.js` checks the Smart Detour's rules and its topics, and `node tests/detour-play.js` plays it in a browser with accounts off. `node tests/detour-xp.js` checks its 10 XP, with the same local Supabase.
- `node --test tests/logic-puzzles.js` solves thousands of brain puzzles again and checks that only one option is right. GitHub runs it, with the type check, on every pull request (`.github/workflows/ci.yml`). `node tests/puzzle-stars.js` checks their Bonus Stars and plays them, with the same local Supabase.
- `node tests/puzzle-checklist.js` works through the 5-item puzzle checklist (placement, separate scores, Smart Detour, 100 stars a day, look and voice) and the off switch on the website, with the same local Supabase. `store/checklist-ios.sh` does it in the iPhone simulator with a pretend server. Run both before a release that touches the puzzles.
- `node --test tests/sats-questions.js` makes hundreds of SATs papers and works out each answer again. `node tests/sats.js` plays them in a browser. Neither needs Supabase.
- `node tests/fluency.js` checks the tables of migration 011. `node tests/trainer.js` plays the trainer, and `node tests/wave1-pages.js` plays the Starting Check and the parent progress page. All need the same local Supabase. `node --test tests/mtc-generator.js tests/placement-check.js tests/parent-progress.js` checks their sums, and GitHub runs that too.
- `node --test tests/daily-mix.js` checks what goes into a Daily Mix, and GitHub runs it too. `node tests/daily-mix-play.js` plays it and checks what is saved, with the same local Supabase. `node tests/home.js` checks the home page's buttons, with a pretend server.
- `node tests/lessons.js` checks that every kind of question in all 90 topics is taught by a Short Lesson, solves each example and each question to try again, and checks each sum in the words. When you add a kind of question to a topic, add it to the lesson too. `node tests/lesson-play.js` goes through every lesson and every explanation in a browser at six sizes, with accounts off. Add a folder at the end to save pictures.
- `node --test tests/voice.js` checks which voice reads aloud on the website and in the phone apps, with made-up lists of voices. GitHub runs it too. It also checks how maths is put into words, and that the device reads when Cori cannot.
- `node tests/admin.js` checks who may do what in the admin system, what is recorded, and what hiding a child does. `node tests/admin-pages.js` opens the console and the game in a browser and tries every action. `node tests/admin-safari.js` measures its layout in WebKit, Safari's engine (how to run it is at the top of the file). All need the local Supabase. The steps to check by hand are in `docs/admin-checklist.md`.
- `node tests/look-back.js` goes back to earlier questions in a round, a detour, a race and SATs quick practice, with accounts off, and changes missed answers. It checks that the score stays the same. Add a folder at the end to save pictures.
- `node tests/back.js` checks the browser's Back and Forward buttons on every kind of screen, with accounts off.
- `node tests/native-back.js` checks the Back button of the Android app, with the device’s own parts replaced by pretend ones.
- `node tests/hints.js` makes a hint for thousands of questions and checks that each is short and complete.
- `deno run -A --config supabase/functions/send-notifications/deno.json tests/notifications.ts` checks the reminder messages.
- After adding a topic or changing how many questions a level has, add a migration that updates `private.topic_rounds`. `tests/cloud.js` fails until they match.
