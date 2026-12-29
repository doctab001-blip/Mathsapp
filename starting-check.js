// The Starting Check: 8 to 12 questions that find a good year to start with. app.js shows it at #/starting-check.
// It is not a test. Nothing is marked right or wrong on the screen, "I’m not sure" is always there, and it can be skipped. It gives no stars or XP.
(function () {
  const P = Pictures, UI = P.ui, C = PlacementCheck, YEARS = [1, 2, 3, 4, 5, 6, 7, 8, 9], $ = (s) => document.getElementById('app').querySelector(s);
  // A finished check is sent first, then the year that was chosen. Its id joins the two.
  const box = Outbox.make('hopscotch-maths-placement', (cloud, j) => (j.row ? cloud.savePlacement({ id: j.id, rider_id: j.kid, ...j.row }) : cloud.choosePlacement(j.check, j.year)));
  let ui = null, from = null, run = null, result = null;
  const topic = (id) => { for (const y of Maths.YEARS) for (const t of y.topics) if (t.id === id) return { ...t, year: y.year }; };

  const start = () => { const year = from || ui.year(); if (Accounts.stopsPlay('check', start)) return; result = null; run = { level: year, choices: [], asked: new Set(), q: null }; ask(); };
  const ask = () => { run.q = C.pickNextPlacementQuestion(run.level, run.asked); run.asked.add(run.q.id); ui.render(); scrollTo(0, 0); $('#board h2').focus({ preventScroll: true }); };
  const answer = (given) => {
    if (!run) return; const q = run.q, status = given === null ? 'unsure' : given === q.correctAnswer ? 'correct' : 'incorrect';
    run.choices.push({ q, status }); run.level = C.nextLevel(run.level, status); Sound.play('hop');
    if (!C.isDone(run.choices)) return ask();
    const r = C.computePlacementResult(run.choices); run = null; result = { ...r, id: crypto.randomUUID(), year: r.recommendedYear };
    box.add([{ id: result.id, row: { recommended_year: r.recommendedYear, questions_asked: r.questionsAsked, unsure_count: r.unsureCount, score_pct: r.scorePct, weak_slugs: r.weakSlugs } }]).catch(() => {});
    ui.render(); scrollTo(0, 0); $('h1').focus({ preventScroll: true }); Sound.play('finish'); ui.confetti(60);
  };
  // The child's school year in the account stays as it is, because leagues go by it. This only opens the chosen year.
  const accept = (then) => { const { id, year } = result; box.add([{ check: id, year }]).catch(() => {}); then(year); };

  const years = (now, label) => `<div class="yearpick" role="group" aria-label="${label}">${YEARS.map((y) => `<button data-sc="year" data-y="${y}" aria-pressed="${y === now}">${y}</button>`).join('')}</div>`;
  const intro = () => `<div class="end sc">${ui.buddy(from || ui.year(), 'big')}<h1 tabindex="-1">Starting Check</h1><p>Answer ${C.MIN} to ${C.MAX} short questions, and we will suggest a good place to start.</p><p>It is not a test. If you don’t know one, choose “I’m not sure”. That helps us too.</p>
    <section class="card sum"><h2>Which school year are you in?</h2>${years(from || ui.year(), 'School year')}</section><div class="row"><button class="btn teal" data-sc="start">Start ${UI.next}</button><button class="btn quiet" data-home>Skip for now</button></div></div>`;
  const question = () => {
    const { q, choices } = run, n = choices.length, long = q.options.some((o) => o.length > 13);
    Sound.ready([q.prompt], 9);
    return `<h1 class="ttname">Starting Check</h1><div class="ttinfo"><span class="count">Question ${n + 1}</span><span class="ttclock" aria-hidden="true"><i style="--p:${(n / C.MAX) * 100}%"></i></span></div>
      <div class="stage"><section class="board" id="board">${Sound.canRead ? `<div class="tools"><button class="chip read" data-sc="say">${UI.sound} Read question</button></div>` : ''}<h2 tabindex="-1" class="${q.prompt.length > 34 ? 'long' : 'mid'}">${ui.maths(q.prompt)}</h2>
      <div class="opts ${long ? 'words one' : ''}">${q.options.map((o, i) => `<button data-sc="opt" data-i="${i}"><span class="n">${i + 1}</span><span>${ui.maths(o)}</span></button>`).join('')}</div><button class="btn quiet unsure" data-sc="unsure">I’m not sure</button></section></div>`;
  };
  const done = () => {
    const r = result, t = C.TRACKS[r.track];
    return `<div class="end sc">${ui.buddy(r.year, 'big')}<h1 tabindex="-1">Year ${r.recommendedYear} looks like a good start</h1><p><b>${t.name} track</b> (${t.years}), with ${ui.buddyName(r.recommendedYear)}.</p><p>${r.unsureCount ? 'Saying “I’m not sure” helped us find the right place.' : 'Great warm-up!'} You can change this any time.</p>
      <section class="card sum"><h2>Good topics to begin with</h2><div class="starters">${r.starterSlugs.map(topic).filter((x) => !x.off).map((x) => `<button class="card" data-sc="topic" data-id="${x.id}">${P.icon(x.id)}<span><b>${ui.maths(x.name)}</b><small>Year ${x.year}</small></span>${UI.next}</button>`).join('')}</div></section>
      <section class="card sum"><h2>Or pick another year</h2>${years(r.year, 'Year to start with')}</section>
      <div class="row"><button class="btn teal" data-sc="accept">Start in Year ${r.year} ${UI.next}</button><button class="btn quiet" data-sc="again">Do it again</button></div></div>`;
  };

  const click = (b) => {
    const d = b.dataset; if (!d.sc) return false;
    if (d.sc === 'start') start(); else if (d.sc === 'opt') answer(run.q.options[d.i]); else if (d.sc === 'unsure') answer(null); else if (d.sc === 'say') Sound.read(run.q.prompt, 9);
    else if (d.sc === 'year') { if (result) result.year = +d.y; else from = +d.y; const y = scrollY; ui.render(); scrollTo(0, y); $(`[data-y="${d.y}"]`).focus({ preventScroll: true }); }
    else if (d.sc === 'accept') accept(ui.openYear); else if (d.sc === 'topic') { const x = topic(d.id); accept(() => ui.openTopic(x.year, x.id)); } else if (d.sc === 'again') { stop(); ui.render(); scrollTo(0, 0); $('h1').focus({ preventScroll: true }); }
    return true;
  };
  const stop = () => { run = null; result = null; from = null; };
  window.StartingCheck = { click, stop, ui: (x) => { ui = x; }, get running() { return !!run?.choices.length; }, screen: () => `<div class="wrap tt">${run ? question() : result ? done() : intro()}</div>`,
    key: (e) => { if (!run) return; if (/^[1-4]$/.test(e.key)) answer(run.q.options[e.key - 1]); else if (e.key === '5') answer(null); } };
})();
