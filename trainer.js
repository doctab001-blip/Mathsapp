// The Times Tables Trainer: Year 4 Check, Calm Practice, 60s Sprint and Weak Tables. app.js shows it at #/trainer.
// The questions come from mtc-generator.js, and the database (supabase/migrations/011) keeps each answer and its time.
// It gives no stars, XP or trophies and never counts in a topic's score. Facts to practise again go to the Pit Stop, which has its own bonus.
(function () {
  const P = Pictures, UI = P.ui, M = MtcGenerator, FACTS = 'hopscotch-maths-facts';
  const REST = 3000, SPRINT = 60000, BATCH = 25;
  const read = (k, none) => { try { return JSON.parse(localStorage.getItem(k)) || none; } catch { return none; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const svg = (d) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const CLOCK = svg('<circle cx="12" cy="13" r="8.500" fill="#fff" stroke="#0B7A75" stroke-width="2.200"/><path d="M12 8.500V13l3 2M9.500 2.500h5" fill="none" stroke="#1D3461" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>');
  const LEAF = svg('<path d="M4 20C3 9 10 4 21 4c0 11-5 17-14 15" fill="#A9DFC2" stroke="#1E8A5F" stroke-width="1.800" stroke-linejoin="round"/><path d="M4 21c2-6 6-9 11-11" fill="none" stroke="#1E8A5F" stroke-width="1.800" stroke-linecap="round"/>');
  const TIMES = '<span class="ttx" aria-hidden="true">×</span>';
  const MODES = {
    mtc_check: { name: 'Year 4 Check', ico: CLOCK, note: '25 questions, like the real check. You get 6 seconds for each, then a 3 second rest.', tint: '#EAF3FD', edge: '#AFCFF2' },
    mtc_calm: { name: 'Calm Practice', ico: LEAF, note: '25 questions and no clock. Take all the time you like.', tint: '#E8F7EE', edge: '#A9DFC2' },
    sprint: { name: '60s Sprint', ico: UI.rocket, note: 'How many can you do in one minute?', tint: '#FFF1E8', edge: '#F6C6A6' },
    weak_tables: { name: 'Weak Tables', ico: UI.star, note: '', tint: '#FFF6DE', edge: '#F3D183' },
  };
  // Each kind has its own sign as well as its own colour.
  const STATUS = { fast: ['Under 3 seconds', '★'], slow: ['3 to 6 seconds', '✓'], timed_out: ['Over 6 seconds', '…'], missed: ['Practise again', '✕'] };

  let ui = null, run = null, result = null, timer = 0, clock = 0, last = 0;
  const { kid, cloud } = Outbox, who = () => kid()?.id || 'guest', $ = (s) => document.getElementById('app').querySelector(s), many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  // The clock stands still while the page is hidden or a dialog is open. A long gap means the device was asleep.
  const time = () => { const t = Date.now(), gone = t - last; last = t; if (!document.hidden && !document.querySelector('dialog[open]') && gone < 1500) clock += gone; return clock; };

  // ---- How each fact went last time, kept for each child on this device ----
  const facts = () => read(FACTS, {})[who()] || {};
  const learn = (id, rows) => { const all = read(FACTS, {}), mine = (all[id] ||= {}); for (const r of rows) { const k = M.canonicalPairKey(r.factor_a, r.factor_b); if (!mine[k] || mine[k].at < r.at) mine[k] = { s: M.factStatus(r), at: r.at }; } write(FACTS, all); };
  const weak = () => { const order = ['missed', 'timed_out', 'slow'], f = facts(); return Object.keys(f).filter((k) => order.includes(f[k].s)).sort((x, y) => order.indexOf(f[x].s) - order.indexOf(f[y].s) || f[y].at - f[x].at); };
  // Brings in what the child did on other devices. Without it, the trainer still works from this one.
  const load = async () => {
    const k = kid(); if (!k || !cloud()?.facts) return;
    try { learn(k.id, (await cloud().facts(k.id)).map((r) => ({ ...r, at: Date.parse(r.created_at) }))); if (!run && !result) ui.render(); } catch (e) { console.warn('No times tables yet', e.message); }
  };

  // ---- Saving. Each run's id makes sure it counts once, even if it is sent twice ----
  const box = Outbox.make('hopscotch-maths-tables', (c, j) => c.saveMtcRunBatch({ rider_id: j.kid, mode: j.mode, attempts: j.attempts, run_id: j.id }));
  // A Year 4 Check is one call. A long sprint, or a run that changed to calm half way, is sent in parts.
  const save = (attempts) => {
    const jobs = [];
    for (const mode of ['sprint', 'mtc_check', 'mtc_calm']) { const some = attempts.filter((t) => t.mode === mode).map(({ mode: _, ...t }) => t); for (let i = 0; i < some.length; i += BATCH) jobs.push({ mode, attempts: some.slice(i, i + BATCH) }); }
    return box.add(jobs);
  };

  // One fact as an ordinary question, for the Pit Stop and the Daily Mix.
  const fact = (a, b) => ({ prompt: `${a} × ${b} = ?`, answer: String(a * b), hint: `${a} rows of ${b}.`, help: { t: 'array', rows: a, cols: b }, explain: `${a} × ${b} = ${a * b}`, skill: 'Times tables' });
  // A fact answered in the Daily Mix, which has no clock. A right answer that took over a minute says nothing about speed, so it is left out.
  const note = ([a, b], right, ms) => { if (right && ms > 60000) return; const t = { factor_a: a, factor_b: b, correct: right, response_ms: ms, mode: 'mtc_calm' }; learn(who(), [{ ...t, at: Date.now() }]); save([t]).catch(() => {}); };

  // ---- Playing ----
  const question = () => run.qs[run.i], text = (q) => `${q.factorA} × ${q.factorB}`;
  const start = (mode) => {
    if (Accounts.stopsPlay('trainer', () => start(mode))) return;
    const qs = mode === 'weak_tables' ? M.buildWeakQuestions(weak()) : M.buildMtcRunQuestions(mode === 'sprint' ? 60 : 25); if (!qs.length) return;
    // Weak Tables has no clock, so its answers are saved as calm ones.
    result = null; last = Date.now(); clock = 0; run = { kind: mode, mode: mode === 'weak_tables' ? 'mtc_calm' : mode, qs, i: 0, phase: mode === 'mtc_check' || mode === 'sprint' ? 'rest' : 'ask', entry: '', at: 0, began: 0, told: null, attempts: [] };
    clearInterval(timer); timer = setInterval(tick, 100); ui.render(); scrollTo(0, 0); $('h1').focus({ preventScroll: true }); Sound.play('hop');
  };
  const stop = () => { clearInterval(timer); run = null; result = null; };
  const ask = () => { run.phase = 'ask'; run.entry = ''; run.at = time(); if (run.kind === 'sprint' && !run.began) run.began = run.at; draw(); };
  const next = () => { if (run.i >= run.qs.length - 1) return finish(); run.i++; ask(); };

  const submit = (late) => {
    if (run.phase !== 'ask' || (!late && !run.entry)) return;
    const q = question(), spent = Math.round(time() - run.at), right = +run.entry === q.answer && run.entry !== '';
    // When the time is up, what the child has typed by then is marked.
    run.attempts.push({ factor_a: q.factorA, factor_b: q.factorB, correct: right, response_ms: late ? M.LIMIT : run.mode === 'mtc_check' ? Math.min(spent, M.LIMIT) : spent, mode: run.mode });
    run.told = { right, late: late && !right, text: `${text(q)} = ${q.answer}` }; Sound.play(right ? 'right' : 'miss');
    if (run.mode === 'sprint') return next();
    if (run.mode === 'mtc_check') { if (run.i >= run.qs.length - 1) return finish(); run.i++; run.phase = 'rest'; run.at = time(); } else run.phase = 'told';
    draw(); $('[data-tt=next]')?.focus({ preventScroll: true });
  };
  const goCalm = () => { run.mode = 'mtc_calm'; run.kind = 'mtc_calm'; if (run.phase === 'rest') run.told = null; ask(); };

  const tick = () => {
    if (!run) return; const t = time(), spent = t - run.at;
    if (run.phase === 'rest' && spent >= REST) return ask();
    if (run.phase === 'ask' && run.mode === 'mtc_check' && spent >= M.LIMIT) return submit(true);
    if (run.mode === 'sprint' && run.began && t - run.began >= SPRINT) return finish();
    showTime(t);
  };
  const showTime = (t) => {
    const bar = $('#ttbar'); if (!bar) return;
    const sprint = run.mode === 'sprint', total = run.phase === 'rest' ? REST : sprint ? SPRINT : M.LIMIT, left = Math.max(0, total - (t - (sprint && run.began ? run.began : run.at)));
    bar.style.setProperty('--p', `${(left / total) * 100}%`); $('#ttleft').textContent = `${Math.ceil(left / 1000)}s`;
  };

  const finish = () => {
    clearInterval(timer); const attempts = run.attempts, repairs = M.repairsFrom(attempts), at = Date.now();
    if (!attempts.length) { stop(); return ui.render(); }
    learn(who(), attempts.map((t) => ({ ...t, at }))); const mine = (result = { kind: run.kind, attempts, repairs, saved: null, garage: !!(kid() && cloud()?.saveMiss) }); run = null;
    for (const r of repairs) PitStop.missed(fact(r.factorA, r.factorB), 'y4-tables', 0);
    ui.render(); scrollTo(0, 0); $('h1').focus({ preventScroll: true }); Sound.play('finish'); ui.confetti(60);
    save(attempts).catch(() => false).then((ok) => { mine.saved = ok; if (result === mine && $('#ttsaved')) $('#ttsaved').textContent = savedText(); });
  };

  // ---- Screens ----
  const banner = () => `<div class="accbar"><button class="pitstop ttopen" data-hub="trainer">${TIMES}<span><b>Times Tables Trainer</b> Get quick at 2 to 12.</span>${UI.next}</button></div>`;
  const menu = () => {
    const n = weak().length;
    return `<div class="title tttitle">${ui.buddy('cheer small')}<div><h1 tabindex="-1">Times Tables Trainer</h1><p>Pick how you want to practise.</p></div></div>
      <div class="ttmodes">${Object.entries(MODES).map(([k, m]) => { const none = k === 'weak_tables' && !n; return `<section class="card" style="--t:${m.tint};--b:${m.edge}"><header>${m.ico}<h2>${m.name}</h2></header><p>${k !== 'weak_tables' ? m.note : none ? 'Play another one first. Then your tricky facts wait here.' : `Up to 10 questions on your ${n === 1 ? 'tricky fact' : `${n} tricky facts`}, with no clock.`}</p><button class="btn ${k === 'weak_tables' ? 'coral' : 'teal'}" data-tt="start" data-mode="${k}" ${none ? 'disabled' : ''} aria-label="Start ${m.name}">Start ${UI.next}</button></section>`; }).join('')}</div>`;
  };
  const board = () => {
    const q = question(), rest = run.phase === 'rest', told = run.phase === 'told', t = run.told, off = run.phase !== 'ask' ? 'disabled' : '';
    const say = !t ? '' : `<span class="${t.right ? 'good' : ''}">${t.right ? UI.tick : ''}${t.right ? 'Yes!' : t.late ? 'Time’s up.' : 'Not quite.'} <strong>${t.text}</strong></span>`;
    return `<h2>${rest ? (t ? 'Next one coming…' : 'Get ready…') : `${text(q)} = ${told ? q.answer : '?'}`}</h2><div class="entry ${told && t.right ? 'yes' : told ? 'tried' : ''}"><output id="ttentry" aria-label="Your answer">${rest ? ' ' : run.entry}</output></div>
      <p class="ttsay" role="status">${told || rest || run.mode === 'sprint' ? say : ''}</p>${told ? `<button class="btn coral" data-tt="next">${run.i < run.qs.length - 1 ? 'Next question' : 'See my results'} ${UI.next}</button>`
      : `<div class="pad" style="--g:4">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => `<button data-tt="key" data-k="${n}" ${off}>${n}</button>`).join('')}<button class="del" data-tt="key" data-k="del" aria-label="Delete" ${off}>${UI.del}</button><button class="go" data-tt="key" data-k="go" ${off}>Enter</button></div>`}`;
  };
  const playing = () => `<h1 class="ttname" tabindex="-1">${MODES[run.kind].name}</h1><div class="ttinfo"><span class="count" id="ttcount"></span>${run.mode === 'mtc_calm' ? '' : '<span class="ttclock" aria-hidden="true"><i id="ttbar"></i><b id="ttleft"></b></span>'}${run.kind === 'mtc_check' ? `<button class="chip" data-tt="calm">${LEAF}<span>Turn off the clock</span></button>` : ''}</div><div class="stage"><section class="board" id="ttboard"></section></div>`;
  const draw = () => {
    if (!$('#ttboard') || (run.mode === 'mtc_calm' && $('#ttbar'))) return ui.render();
    $('#ttboard').innerHTML = board(); $('#ttcount').textContent = run.mode === 'sprint' ? `${run.attempts.filter((t) => t.correct).length} right` : `Question ${run.i + 1} of ${run.qs.length}`; showTime(clock);
  };

  const heatmap = (attempts) => {
    const by = {}; for (const t of attempts) by[M.canonicalPairKey(t.factor_a, t.factor_b)] = M.factStatus(t);
    const cell = (a, b) => { const s = by[M.canonicalPairKey(a, b)]; return s ? `<td class="${s}"><span class="sr">${a} times ${b}: ${STATUS[s][0]}</span><span aria-hidden="true">${STATUS[s][1]}</span></td>` : '<td></td>'; };
    return `<table class="heat"><caption class="sr">How each fact went in this run</caption><tr><th aria-hidden="true">×</th>${M.ALL_FACTORS.map((b) => `<th scope="col">${b}</th>`).join('')}</tr>${M.ALL_FACTORS.map((a) => `<tr><th scope="row">${a}</th>${M.ALL_FACTORS.map((b) => cell(a, b)).join('')}</tr>`).join('')}</table>
      <ul class="heatkey" aria-hidden="true">${Object.entries(STATUS).map(([k, [name, sign]]) => `<li><i class="${k}">${sign}</i>${name}</li>`).join('')}</ul>`;
  };
  const savedText = () => (kid() && result.saved === false ? 'You are offline. We will save this when you are back online.' : '');
  const done = () => {
    const { correct, total } = M.summarizeMtcAttempts(result.attempts), quick = result.attempts.filter((t) => M.factStatus(t) === 'fast').length, r = result.repairs;
    return `<div class="end ttend">${ui.buddy('big')}<h1 tabindex="-1">${correct === total ? 'Every one right!' : 'Good practice!'}</h1><p>${correct} of ${total} right${quick ? `, and ${quick} in under 3 seconds` : ''}.</p>
      <section class="card sum"><h2>Your tables this time</h2>${heatmap(result.attempts)}</section>
      ${r.length ? `<section class="card sum"><h2>Practise these next</h2><ul class="ttfix">${r.map((x) => `<li>${x.factorA} × ${x.factorB} = <b>${x.factorA * x.factorB}</b></li>`).join('')}</ul>${result.garage ? `<p>${r.length === 1 ? 'It comes' : 'They come'} back in your Pit Stop tomorrow.</p>` : ''}</section>` : ''}
      <p id="ttsaved" role="status">${savedText()}</p>
      <div class="row">${weak().length ? `<button class="btn coral" data-tt="start" data-mode="weak_tables">Weak Tables ${UI.next}</button>` : ''}<button class="btn ${weak().length ? 'quiet' : 'teal'}" data-tt="start" data-mode="${result.kind}">Play again</button><button class="btn quiet" data-tt="menu">All modes</button></div></div>`;
  };

  // ---- Buttons and keys ----
  const press = (k) => { if (run?.phase !== 'ask') return; if (k === 'go') return submit(); run.entry = k === 'del' ? run.entry.slice(0, -1) : run.entry.length < 3 ? run.entry + k : run.entry; $('#ttentry').textContent = run.entry; };
  const click = (b, byHand) => {
    const d = b.dataset; if (!d.tt) return false; if (byHand && d.k) b.blur();
    if (d.tt === 'key') press(d.k); else if (d.tt === 'start') start(d.mode); else if (d.tt === 'next' && run?.phase === 'told') next(); else if (d.tt === 'calm') goCalm(); else if (d.tt === 'menu') { stop(); ui.render(); scrollTo(0, 0); $('h1').focus({ preventScroll: true }); }
    return true;
  };
  const key = (e) => { if (!run) return; if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') { e.preventDefault(); press('del'); } else if (e.key === 'Enter' && !e.target.closest('button')) { e.preventDefault(); if (run.phase === 'told') next(); else press('go'); } };

  window.Trainer = { weak, fact, note, banner, start, click, key, load, stop, get running() { return !!run && (run.attempts.length > 0 || run.phase !== 'rest'); },
    screen: () => `<div class="wrap tt">${run ? playing() : result ? done() : menu()}</div>`, fill: () => { if (run) draw(); },
    // app.js gives the drawing parts.
    ui: (x) => { ui = x; },
    // Forgets one child, or everyone. clear() forgets how the facts went for whoever is playing now.
    forget: (id) => { const f = read(FACTS, {}); if (id) delete f[id]; write(FACTS, id ? f : {}); },
    clear: () => { const f = read(FACTS, {}); delete f[who()]; write(FACTS, f); } };
})();
