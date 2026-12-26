# Stepping Stone Maths
A maths practice game for Years 1 to 9, following England's national curriculum. Each year has 10 topics, and each topic has three levels: Easy, Medium and Hard. There is no sign-up, and progress is kept only in the browser.

Open `index.html` in a browser. There is no build step.

## Where things are
- `questions/year1.js` to `year9.js`: the topics, their sub-skills and how many questions each level has (`questionCount`). Questions are made fresh each round.
- `questions/core.js`: builds a round and marks answers.
- `pictures.js` and `icons.js`: the question pictures, the frog and the topic icons.
- `app.js` and `style.css`: the screens. `progress.js` keeps stars, streak and skill accuracy. `sound.js` plays sounds and reads questions aloud.
- `fonts/`: Fredoka and Nunito, with their licences.

## Checks
For one year only, add it at the end: `node tests/check.js 60 4` or `node tests/screens.js 4`.

- `node tests/check.js` makes rounds for every topic, level and length, works out each answer again from the words and picture alone, and prints a table of question counts for all 90 topics.
- `node tests/screens.js` plays every topic and level in a browser at phone, tablet and laptop sizes and looks for layout faults. It needs Playwright.
