// Runs inside the app and works through the 5-item brain puzzle checklist by pressing the real buttons. tests/puzzle-checklist.js uses it on the
// website, and store/make-checklist.js puts it in a test copy of the phone app. A child must be signed in. It is never part of the real app.
// picture(name) is called when a screen is worth a photo. Give back a promise to hold the screen still.
window.makeChecklist = ({ picture = async () => {}, say = () => {} } = {}) => {
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], S = () => window.state(), nap = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const must = (ok, what) => { if (!ok) throw new Error(what); }, same = (a, b, what) => must(JSON.stringify(a) === JSON.stringify(b), `${what}: ${JSON.stringify(a)}, not ${JSON.stringify(b)}`);
  const until = async (test, what) => { for (let i = 0; i < 160; i++) { const got = test(); if (got) return got; await nap(50); } throw new Error(`Still waiting for ${what}`); };
  const tap = async (s) => (await until(() => $(s), s)).click(), spoken = [], read = Sound.read;
  Sound.read = (text, year) => { spoken.push(text); return read(text, year); };

  const solve = (q, right) => {
    const put = (v) => { if (q.options) return $$('#app .opts button')[q.options.indexOf(v)].click(); for (const c of String(v).replace('-', '−').replace(/,/g, '')) $(`[data-key="${c}"]`).click(); $('[data-key=go]').click(); };
    if (!right) { const bad = q.options ? q.options.filter((o) => o !== q.answer) : ['98765', '98764']; put(bad[0]); if (!$('[data-next]')) put(bad[1]); } else put(q.answer);
  };
  const open = async (year, topic, length = 'full') => {
    await until(() => !$('#result .wait'), 'the last round to be saved'); await nap(250); if ($('#cheer[open]')) $('[data-rd=cheered]').click();
    if (!$('[data-year]')) { if (!$('#app [data-home]')) await tap('#app [data-topics]'); await tap('#app [data-home]'); }
    await tap(`[data-year="${year}"]`); await tap(`[data-topic="${topic}"]`); await until(() => $('[data-level]'), 'the levels'); if ($(`[data-length=${length}]`)) $(`[data-length=${length}]`).click(); await tap('[data-level="0"]'); await until(() => $('#track'), 'the round');
  };
  // Plays the round on the screen to the end and gives back what came, in order: maths question numbers, 'checkpoint', 'final' and 'detour'.
  //   miss      questions to get wrong, counted from 1       solved  whether to get each puzzle right, or 'skip'
  //   detour    'finish' or 'skip'                           hold    a photo name for each kind of screen
  const play = async ({ miss = [], solved = [true, true], detour = 'skip', hold = {} } = {}) => {
    const all = JSON.stringify(S().qs), n = S().qs.length, came = []; let puzzles = 0;
    while (S().view === 'play') {
      if ($('#detour[open]')) {
        came.push('detour'); const at = { i: S().i, prompt: S().qs[S().i].prompt, marks: [...S().marks] }; if (hold.detour) await picture(hold.detour);
        if (detour === 'finish') { $('[data-detour=go]').click(); for (let k = 0; k < 3; k++) { must(!$('.puzzle'), 'a puzzle inside the detour'); solve(S().qs[S().i], true); $('[data-next]').click(); } await tap('[data-detour=back]'); } else $('[data-detour=skip]').click();
        same({ i: S().i, prompt: S().qs[S().i].prompt, marks: S().marks }, at, 'the round after the detour'); must($('#board h2').textContent.length > 0 && !$('#detour[open]'), 'the question is not back'); continue;
      }
      if ($('.puzzle')) {
        const { puzzle } = S().brain, want = solved[puzzles++], before = { marks: [...S().marks], misses: S().detour.misses, i: S().i }; came.push(puzzle.slot);
        same([$$('.puzzle').length, $$('#app .board').length, $$('[data-pick]').length, $$('[data-next],[data-key],[data-opt]').length], [1, 1, 4, 0], 'one card at a time'); same(!!$('.skip'), puzzle.slot === 'final', 'Skip'); if (hold[puzzle.slot]) await picture(hold[puzzle.slot]);
        if (want === 'skip') { if (puzzle.slot === 'final') { $('.skip').click(); continue; } }
        $$('[data-pick]')[puzzle.options.findIndex((o) => (o === puzzle.answer) === (want === true))].click(); same($('.aha p').textContent, puzzle.explanation, 'the reason'); if (hold.aha && puzzle.slot === 'checkpoint') await picture(hold.aha);
        same({ marks: S().marks, misses: S().detour.misses, i: S().i }, before, 'the maths after a puzzle'); $('[data-brain=next]').click(); continue;
      }
      const q = S().qs[S().i]; came.push(S().i + 1); solve(q, !miss.includes(S().i + 1)); $('[data-next]').click(); await nap(0);
    }
    same(JSON.stringify(S().qs), all, 'the questions'); same(came.filter((x) => typeof x === 'number'), Array.from({ length: n }, (_, i) => i + 1), 'every maths question'); return came;
  };
  // Answers the maths up to the next puzzle.
  const toPuzzle = () => { while (!$('.puzzle')) { solve(S().qs[S().i], true); $('[data-next]').click(); } };
  const totals = () => $$('.brainsum dd').map((x) => x.textContent), usual = [1, 2, 3, 4, 5, 'checkpoint', 6, 7, 8, 9, 10, 'final'];

  // 1. The puzzles come after questions 5 and 10, as extras.
  const placement = async () => {
    await open(3, 'y3-tables'); same(S().qs.length, 10, 'Year 3 questions'); same(await play({ hold: { checkpoint: 'year3-break', aha: 'year3-aha', final: 'year3-final' } }), usual, 'Year 3 with Hop');
    await open(8, 'y8-equations', 'quick'); same(S().qs.length, 10, 'Year 8 questions'); same(await play({ hold: { checkpoint: 'year8-break', final: 'year8-final' } }), usual, 'Year 8 with Ollie');
    return 'Year 3 with Hop and Year 8 with Ollie: break after question 5, bonus after question 10, all 10 maths questions kept';
  };
  // 2. Puzzles and maths never change each other's score.
  const accuracy = async () => {
    const skills = () => Object.values(Progress.skills['y3-money'] || {}).reduce(([a, b], [r, n]) => [a + r, b + n], [0, 0]);
    await open(3, 'y3-money'); await play({ miss: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], solved: [true, true] }); await picture('maths-0-puzzles-2'); same(totals().slice(0, 2), ['0 / 10', '2 / 2'], 'no maths, both puzzles'); same([Progress.best('y3-money', 0), skills()], [0, [0, 10]], 'mastery after no maths');
    await open(3, 'y3-money'); await play({ solved: [false, false] }); await picture('maths-10-puzzles-0'); same(totals().slice(0, 2), ['10 / 10', '0 / 2'], 'all maths, no puzzles'); same([Progress.best('y3-money', 0), skills()], [100, [10, 20]], 'mastery after all maths');
    return '10 right with both puzzles wrong gives 100%. 0 right with both puzzles right gives 0%. Puzzles are not in the mastery figures';
  };
  // 3. Two misses start the detour. A puzzle never does.
  const detours = async () => {
    await open(3, 'y3-money'); same(await play({ miss: [2, 3], detour: 'finish', hold: { detour: 'detour' } }), [1, 2, 3, 'detour', 4, 5, 'checkpoint', 6, 7, 8, 9, 10, 'final'], 'a finished detour');
    await open(3, 'y3-money'); same(await play({ miss: [2, 3], detour: 'skip' }), [1, 2, 3, 'detour', 4, 5, 'checkpoint', 6, 7, 8, 9, 10, 'final'], 'a skipped detour');
    await open(3, 'y3-money'); same(await play({ miss: [5], solved: [false, false] }), usual, 'one miss and a missed puzzle');
    await open(3, 'y3-money'); same(await play({ miss: [5, 6], solved: [true, 'skip'] }), [1, 2, 3, 4, 5, 'checkpoint', 6, 'detour', 7, 8, 9, 10, 'final'], 'misses on both sides of a puzzle');
    return 'Finishing and skipping the detour both go back to the same question. A missed puzzle never starts one or counts as a miss';
  };
  // 5. Every kind of puzzle for every age, on the screen as it is now. The first puzzle of the round must be showing.
  const looks = async (name) => {
    const { brain, year } = S(), held = brain.puzzle, board = $('#app .board'); let seen = 0;
    const box = (el) => el.getBoundingClientRect(), hit = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
    for (const y of [1, 2, 3, 4, 5, 6, 7, 8, 9]) for (const slot of ['checkpoint', 'final']) for (const domain of LogicPuzzles.DOMAINS) for (let k = 0; k < 3; k++) {
      let p; do p = LogicPuzzles.generateLogicPuzzle(y, slot); while (p.domain !== domain);
      brain.puzzle = p; board.innerHTML = Brain.card(brain, 100); const at = `${name} Year ${y} ${slot} ${domain}`, buttons = $$('[data-pick]'), others = [...buttons, $('.puzzle h2'), $('.puzzle .brainpill'), $('.puzzle [data-say]'), $('.puzzle .vis'), $('.skip')].filter(Boolean);
      must(document.documentElement.scrollWidth <= innerWidth, `${at}: the page goes sideways`); others.forEach((a, i) => { const r = box(a); must(r.left >= 0 && r.right <= innerWidth && r.width > 0, `${at}: off the screen`); others.slice(i + 1).forEach((b) => must(!hit(r, box(b)), `${at}: ${a.className || a.tagName} covers ${b.className || b.tagName}`)); });
      for (const b of buttons) { const r = box(b), v = box(b.lastElementChild), pics = b.closest('.pics'); must(r.height >= 43.5 && r.width >= 43.5, `${at}: small button`); must(v.left >= r.left && v.right <= r.right && v.top >= r.top && v.bottom <= r.bottom, `${at}: an option does not fit`); if (!pics) must(!hit(box(b.querySelector('.n')), v), `${at}: the number covers the option`); }
      const skip = $('.skip'); same(!!skip, slot === 'final', `${at}: Skip`); if (skip) { skip.scrollIntoView({ block: 'center' }); const r = box(skip); must(r.height >= 43.5 && r.top >= 0 && r.bottom <= innerHeight && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === skip, `${at}: Skip is cut off or covered`); }
      if (p.visual?.t === 'spatial') { const html = $('.puzzle .vis').innerHTML; must(html.includes('#FFC53D') && buttons.every((b) => b.innerHTML.includes('#FFC53D')), `${at}: no gold square`); must(html.includes('mirror line') === !!p.visual.mirror, `${at}: mirror label`); must(/(quarter|half) turn/.test(html) === !!p.visual.turn, `${at}: turn label`); }
      seen++;
    }
    brain.puzzle = held; board.innerHTML = Brain.card(brain, 100); S().year = year; return `${seen} puzzles`;
  };
  // Presses Read puzzle and checks that the words of the puzzle go to the voice.
  const voice = async () => { const was = spoken.length, { prompt } = S().brain.puzzle; $('.puzzle [data-say]').click(); await nap(50); same(spoken.slice(was), [prompt], 'the voice'); return prompt; };

  return { $, $$, S, nap, must, same, until, tap, open, play, toPuzzle, totals, usual, placement, accuracy, detours, looks, voice, picture, say };
};
