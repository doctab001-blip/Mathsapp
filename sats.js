// SATs Prep: Year 6 practice in the style of the Key Stage 2 maths tests for England. app.js shows it at #/sats.
// The questions come from questions/sats.js. A full paper works like a test: no help, any order, marks at the end. Quick practice says how each answer went.
// It gives no stars or XP and never counts in a topic's score. Marks and a paper in progress stay on this device, apart for each child.
(function () {
  const P = Pictures, UI = P.ui, Q = SatsQuestions, KEY = 'hopscotch-maths-sats', TO_GARAGE = 5;
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };
  const svg = (d) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const CLOCK = svg('<circle cx="12" cy="13" r="8.500" fill="#fff" stroke="#0B7A75" stroke-width="2.200"/><path d="M12 8.500V13l3 2M9.500 2.500h5" fill="none" stroke="#1D3461" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>');
  const LOOK = { p1: ['#EAF3FD', '#AFCFF2'], p2: ['#FFF1E8', '#F6C6A6'], p3: ['#FFF6DE', '#F3D183'] };
  const QUICK = { p1: 'Arithmetic', reason: 'Reasoning' };

  let ui = null, run = null, result = null, timer = 0, last = 0;
  const $ = (s) => document.getElementById('app').querySelector(s), many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, who = () => Outbox.kid()?.id || 'guest';
  const mine = () => read()[who()] || {}, keep = (id, change) => { const all = read(); all[id] = { ...all[id], ...change }; write(all); };
  const safe = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const topic = (id) => { for (const y of Maths.YEARS) for (const t of y.topics) if (t.id === id) return { ...t, year: y.year }; };

  // ---- The clock stands still while the page is hidden or a dialog is open. A long gap means the device was asleep ----
  const time = () => { const t = Date.now(), gone = t - last; last = t; if (run && !run.quick && !document.hidden && !document.querySelector('dialog[open]') && gone < 2500) run.spent += gone; };
  const limit = () => Q.PAPERS[run.id].minutes * 60000;
  const tick = () => { if (!run) return; const was = Math.floor(run.spent / 5000), early = run.spent < limit(); time(); showTime(); if (Math.floor(run.spent / 5000) !== was) save(); if (early && run.spent >= limit() && run.clock) { Sound.play('hop'); $('#satsay').textContent = 'Time is up. In the real test you would stop here. You can finish now or carry on.'; } };
  const showTime = () => { const el = $('#satsleft'); if (!el) return; const s = Math.max(0, Math.ceil((limit() - run.spent) / 1000)); el.textContent = s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'Time is up'; };
  // A paper is kept after every answer, so a child can stop and come back. Quick practice is short, so it is not.
  const save = () => { if (run && !run.quick) { const { owner, ...rest } = run; keep(owner, { run: rest }); } };

  // ---- Playing ----
  const top = (sel = 'h1') => { scrollTo(0, 0); $(sel)?.focus({ preventScroll: true }); };
  const begin = (r) => { result = null; run = r; last = Date.now(); clearInterval(timer); if (!r.quick) timer = setInterval(tick, 500); ui.render(); top('#board h2'); Sound.play('hop'); };
  const start = (id) => { if (Accounts.stopsPlay('sats', () => start(id))) return; const qs = Q.paper(id); begin({ id, owner: who(), qs, i: 0, given: qs.map(() => null), spent: 0, clock: true, map: false }); save(); };
  const quick = (id) => { if (Accounts.stopsPlay('sats', () => quick(id))) return; const qs = Q.quick(id); begin({ id, quick: true, owner: who(), qs, i: 0, at: 0, given: qs.map(() => null), told: false, hint: false }); };
  const resume = () => { const r = mine().run; if (r && !Accounts.stopsPlay('sats', resume)) begin({ ...r, owner: who(), map: false }); };
  const stop = () => { if (run) { time(); save(); } clearInterval(timer); run = null; result = null; };

  // What the child has given so far: text for a typed number, [whole, top, bottom] for a fraction, a list for "tap two".
  const boxes = (g) => (Array.isArray(g) ? g : ['', '', '']);
  const asText = (q, g) => { if (g === null) return ''; if (!q.frac) return g; const [w, t, b] = boxes(g); return t && b && +b ? `${w ? `${w} ` : ''}${t}/${b}` : !t && !b ? w : ''; };
  const blank = (q, g) => (q.pair ? !g?.length : q.frac ? !boxes(g).some(Boolean) : !/\d|[a-z]/i.test(g || ''));
  // Half an answer: one box of a fraction, or one of two taps.
  const unfinished = (q, g) => !blank(q, g) && (q.pair ? g.length < 2 : !asText(q, g));
  const right = (q, g) => Q.isRight(q, q.pair ? g || [] : asText(q, g));
  const set = (g) => { run.given[run.i] = g; save(); };

  // Quick practice marks each answer at once, and the first answer makes the marks. run.at is the question in play, and run.kept is how it was left.
  // A wrong one can be answered again for practice. run.was keeps the first answers of those.
  const go = (i) => {
    if (run.quick && run.i === run.at) run.kept = { told: run.told, hint: run.hint };
    if (run.quick && run.i < run.at && !run.told) run.given[run.i] = run.was[run.i];
    run.i = i; run.map = false; run.box = 1; run.told = run.hint = false;
    if (run.quick) { if (i < run.at) run.told = true; else if (i === run.at) Object.assign(run, run.kept); else run.at = i; }
    ui.render(); top('#board h2');
  };
  const again = () => { run.was ||= {}; run.was[run.i] ??= run.given[run.i]; run.given[run.i] = null; run.told = run.hint = false; run.box = 1; ui.render(); top('#board h2'); };
  const next = () => {
    const q = run.qs[run.i], g = run.given[run.i];
    if (!run.quick) { if (run.i < run.qs.length - 1) return go(run.i + 1); run.map = true; ui.render(); return top(); }
    if (run.told) return run.i < run.qs.length - 1 ? go(run.i + 1) : finish();
    if (blank(q, g) || unfinished(q, g)) { $('#satsay').textContent = q.pair ? 'Tap two answers.' : q.frac && !blank(q, g) ? 'Fill in the top and the bottom.' : 'Put in your answer first.'; return; }
    run.told = true; const ok = right(q, g); draw(); Sound.play(ok ? 'right' : 'miss'); $('[data-sp=next]').focus({ preventScroll: true }); $('.fb').scrollIntoView({ block: 'nearest' });
  };
  const finish = () => {
    if (!run.quick) time(); clearInterval(timer);
    const { id, qs, spent, owner } = run, given = run.given.map((g, i) => run.was?.[i] ?? g), ok = qs.map((q, i) => right(q, given[i])), got = qs.reduce((n, q, i) => n + (ok[i] ? q.marks : 0), 0), of = qs.reduce((n, q) => n + q.marks, 0);
    result = { id, quick: run.quick, qs, given, ok, got, of, over: !run.quick && run.clock && spent > limit(), before: run.quick ? undefined : read()[owner]?.best?.[id] };
    if (!run.quick) keep(owner, { run: null, best: { ...read()[owner]?.best, [id]: Math.max(got, result.before || 0) } });
    run = null;
    // The first few misses come back in the Pit Stop, so one hard paper does not fill it. A blank says nothing about what went wrong.
    if (who() === owner) qs.filter((q, i) => !ok[i] && !q.pair && !blank(q, given[i])).slice(0, TO_GARAGE).forEach(({ marks, area, frac, topic: t, ...q }) => PitStop.missed({ ...q, skill: 'SATs Prep' }, t, 1));
    ui.render(); top(); Sound.play('finish'); if (got) ui.confetti(60);
  };

  // ---- The menu ----
  const menu = () => {
    const m = mine(), r = m.run, best = m.best || {};
    return `<div class="title tttitle">${ui.buddy('cheer small')}<div><h1 tabindex="-1">SATs Prep</h1><p>Year 6 maths, in the style of the real tests.</p></div></div>
      ${r ? `<section class="card satsgo"><div><h2>Carry on with ${Q.PAPERS[r.id].name}</h2><p>You are on question ${r.i + 1} of ${r.qs.length}. Starting a new paper replaces this one.</p></div><button class="btn coral" data-sp="resume">Carry on ${UI.next}</button></section>` : ''}
      <section class="satsquick"><h2>Quick practice</h2><p>10 questions, no clock. See how you did after each one.</p><div class="row">${Object.entries(QUICK).map(([k, n]) => `<button class="btn teal" data-sp="quick" data-id="${k}" aria-label="Quick practice: ${n}">${n} ${UI.next}</button>`).join('')}</div></section>
      <section class="satspapers"><h2>Full papers</h2><p>Like the real test: no calculator and no help until the end. Get a pencil and paper for your working. You can stop and come back.</p><div>${Object.entries(Q.PAPERS).map(([k, p]) => `<article class="card" style="--t:${LOOK[k][0]};--b:${LOOK[k][1]}"><h3>${p.name}<small>${p.title}</small></h3><ul><li>${p.slots.length} questions</li><li>${p.marks} marks</li><li>${p.minutes} minutes</li></ul>${k in best ? `<p class="best">${P.star()} Your best: <b>${best[k]} of ${p.marks}</b></p>` : ''}<button class="btn teal" data-sp="start" data-id="${k}" aria-label="Start ${p.name}, ${p.title}">Start ${UI.next}</button></article>`).join('')}</div></section>
      <p class="satsnote"><b>For grown-ups:</b> MathsRide wrote these questions. They follow the layout of the 2026 Key Stage 2 maths tests in England, and are new each time. They are not official papers, and the people who make the tests have not checked or approved them.</p>`;
  };

  // ---- A question ----
  const answerBox = (q, g, done) => {
    if (q.options && !q.frac) {
      const words = q.options.some((o) => /[a-z]{3}/.test(o)), long = q.options.some((o) => o.length > 13 || /\w{9}/.test(o)), picked = (o) => (q.pair ? (g || []).includes(o) : g === o), good = (o) => (q.pair ? q.pair.includes(o) : q.answer === o);
      return `<div class="opts ${words || long ? 'words' : ''} ${long ? 'one' : ''}">${q.options.map((o, i) => { const c = done ? (good(o) ? 'yes' : picked(o) ? 'no' : '') : picked(o) ? 'picked' : ''; return `<button data-sp="opt" data-i="${i}" class="${c}" aria-pressed="${picked(o)}" ${done ? 'disabled' : ''}><span class="n">${c === 'yes' ? UI.tick : c === 'no' ? UI.cross : i + 1}</span><span>${ui.maths(o)}</span></button>`; }).join('')}</div>`;
    }
    const state = done ? (right(q, g) ? 'yes' : 'tried') : '';
    if (q.frac) {
      const b = boxes(g), box = (i, name) => `<button data-sp="box" data-i="${i}" aria-label="${name}: ${b[i] || 'empty'}" aria-pressed="${!done && run.box === i}" ${done ? 'disabled' : ''}>${b[i]}</button>`;
      return `<div class="fracbox ${state}" role="group" aria-label="Your answer">${box(0, 'Whole number')}<span>${box(1, 'Top')}<i></i>${box(2, 'Bottom')}</span></div>${done ? '' : `<p class="fractip">Tap a box to fill it. Leave the big box empty if there is no whole number.</p>${pad(q)}`}`;
    }
    return `<div class="entry ${state}">${q.pre ? `<span>${q.pre}</span>` : ''}<output id="satsentry" aria-label="Your answer">${g || ''}</output>${q.unit ? `<span>${ui.maths(q.unit)}</span>` : ''}</div>${done ? '' : pad(q)}`;
  };
  const pad = (q) => { const extra = q.frac ? [] : [['.', 'point'], ['−', 'minus']]; return `<div class="pad" style="--g:${4 - extra.length}">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => `<button data-sp="key" data-k="${n}">${n}</button>`).join('')}${extra.map(([k, n]) => `<button class="sym" data-sp="key" data-k="${k}" aria-label="${n}">${k}</button>`).join('')}<button class="del" data-sp="key" data-k="del" aria-label="Delete">${UI.del}</button><button class="go" data-sp="next">${run.quick ? 'Check' : run.i < run.qs.length - 1 ? 'Next' : 'Finish'}</button></div>`; };
  const shown = (q) => (q.pair ? q.pair.join(' and ') : `${q.pre || ''}${/^−?\d{4,}$/.test(q.answer) ? Maths.make.comma(+q.answer.replace('−', '-')) : q.answer}${q.unit ? `${q.unit === '°' || q.unit === '°C' ? '' : ' '}${q.unit}` : ''}`);
  const picture = (q) => (q.visual ? `<div class="vis ${['coords', 'graph', 'bars'].includes(q.visual.t) ? 'tall' : ''}">${P.draw(q.visual)}</div>` : '');
  const board = () => {
    const q = run.qs[run.i], g = run.given[run.i], n = q.prompt.length, ok = run.told && right(q, g), redo = run.quick && run.i < run.at && !run.told;
    const back = run.quick ? '' : `<button class="btn quiet" data-sp="back" ${run.i ? '' : 'disabled'}>Back</button>`, typed = !q.options || q.frac;
    Sound.ready(run.qs.slice(run.i).map((x) => x.prompt), 6);
    return `<div class="stage"><section class="board" id="board">${redo ? '<p class="lookback">Fix it for practice. Your marks stay the same.</p>' : ''}<div class="tools">${run.quick && run.i ? `<button class="chip look" data-sp="back">${UI.back}<span>Previous</span></button>` : ''}${redo ? `<button class="chip look" data-sp="go" data-i="${run.at}"><span>Back to question ${run.at + 1}</span></button>` : ''}${Sound.canRead ? `<button class="chip read" data-sp="say">${UI.sound} Read question</button>` : ''}${run.quick && !run.told ? `<button class="chip" data-sp="hint" aria-expanded="${run.hint}">${UI.bulb} Hint</button>` : ''}</div>
      <h2 tabindex="-1" class="${n > 34 ? 'long' : n > 18 ? 'mid' : ''}">${ui.maths(q.prompt)}</h2>${picture(q)}${run.hint && !run.told ? `<ol class="steps">${[].concat(q.hint).map((h) => `<li><span>${ui.maths(h)}</span></li>`).join('')}</ol>` : ''}${answerBox(q, g, run.told)}<p id="satsay" class="ttsay" role="status"></p></section>
      ${run.told ? `<div class="say"><div class="fb"><span class="face ${ok ? '' : 'buddyface'}">${ok ? UI.tick : ui.face()}</span><div><strong>${ok ? 'That’s right!' : `The answer is ${ui.maths(shown(q))}`}</strong><p>${ui.maths(q.explain)}</p></div><div class="lookgo">${run.quick && run.i < run.at && !ok ? '<button class="btn teal" data-sp="again">Change my answer</button>' : ''}<button class="btn coral" data-sp="next">${run.i < run.qs.length - 1 ? 'Next question' : 'See my marks'} ${UI.next}</button></div></div></div>` : ''}</div>
      ${run.told || (typed && run.quick) ? '' : `<div class="row satsnav">${back}${typed ? '' : `<button class="btn teal" data-sp="next">${run.quick ? 'Check' : run.i < run.qs.length - 1 ? 'Next' : 'Finish'} ${UI.next}</button>`}</div>`}`;
  };
  const playing = () => {
    const q = run.qs[run.i], name = run.quick ? `Quick practice: ${QUICK[run.id]}` : `${Q.PAPERS[run.id].name}: ${Q.PAPERS[run.id].title}`;
    return `<h1 class="ttname">${name}</h1><div class="ttinfo"><span class="count">Question ${run.i + 1} of ${run.qs.length}</span><span class="marks">${many(q.marks, 'mark')}</span>
      ${run.quick ? '' : `<button class="chip" data-sp="clock" aria-pressed="${run.clock}">${CLOCK}${run.clock ? '<b id="satsleft" role="timer"></b><span class="sr">left. Hide the clock</span>' : '<span>Show clock</span>'}</button><button class="chip" data-sp="map">All questions</button>`}</div><div id="satsstage">${board()}</div>`;
  };
  // Every question at a glance, to jump to one or to finish.
  const map = () => {
    const left = run.qs.filter((q, i) => blank(q, run.given[i])).length, half = run.qs.filter((q, i) => unfinished(q, run.given[i])).length;
    return `<div class="end satsmap"><h1 tabindex="-1">${Q.PAPERS[run.id].name}</h1><p>${left ? `${many(left, 'question')} still ${left === 1 ? 'has' : 'have'} no answer.` : half ? 'Every question has something in it.' : 'You have answered every question. Well done!'}${half ? ` ${half === 1 ? 'One is' : `${half} are`} only half filled in.` : ''} Tap a number to look at it again.</p>
      <div class="satsgrid">${run.qs.map((q, i) => { const s = blank(q, run.given[i]) ? 'todo' : unfinished(q, run.given[i]) ? 'half' : 'full'; return `<button data-sp="go" data-i="${i}" class="${s}" aria-label="Question ${i + 1}, ${{ todo: 'no answer', half: 'half filled in', full: 'answered' }[s]}">${i + 1}</button>`; }).join('')}</div>
      <div class="row"><button class="btn quiet" data-sp="go" data-i="${run.i}">Back to question ${run.i + 1}</button><button class="btn coral" data-sp="finish">Finish and see my marks</button></div></div>`;
  };
  const draw = () => { $('#satsstage').innerHTML = board(); };

  // ---- The marks ----
  const done = () => {
    const { id, qs, given, ok, got, of, before } = result, by = {}, weak = {};
    qs.forEach((q, i) => { const a = (by[q.area] ||= [0, 0]); a[1] += q.marks; if (ok[i]) a[0] += q.marks; else weak[q.topic] = (weak[q.topic] || 0) + q.marks; });
    const wrong = qs.map((q, i) => i).filter((i) => !ok[i]), next = Object.entries(weak).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => topic(t)), share = got / of;
    const gave = (q, g) => (blank(q, g) ? 'No answer' : q.pair ? g.join(' and ') : q.frac ? asText(q, g) || 'Half filled in' : safe(g));
    return `<div class="end satsend">${ui.buddy('big')}<h1 tabindex="-1">${share >= 0.9 ? 'Brilliant work!' : share >= 0.6 ? 'Great work!' : 'Good practice!'}</h1><p class="satsgot"><b>${got}</b> of ${of} marks</p><p>${result.quick ? `Quick practice: ${QUICK[id]}` : `${Q.PAPERS[id].name}: ${Q.PAPERS[id].title}`}${before !== undefined && got > before ? `. That beats your best, ${before}!` : ''}</p>${result.over ? '<p>You took a bit longer than the test allows. That gets quicker with practice.</p>' : ''}
      <section class="card sum"><h2>Your marks</h2><ul class="skills">${Q.AREAS.filter((a) => by[a]).map((a) => `<li><span>${a}</span><em class="${by[a][0] / by[a][1] >= 0.8 ? 'good' : ''}">${by[a][0]} of ${by[a][1]}</em></li>`).join('')}</ul></section>
      ${next.length ? `<section class="card sum"><h2>Practise these next</h2><div class="starters">${next.map((t) => `<button class="card" data-sp="topic" data-id="${t.id}">${P.icon(t.id)}<span><b>${ui.maths(t.name)}</b><small>Year ${t.year}</small></span>${UI.next}</button>`).join('')}</div></section>` : ''}
      ${wrong.length ? `<section class="card sum satswrong"><h2>Look at these again</h2>${wrong.map((i) => { const q = qs[i]; return `<details><summary><span class="n">${i + 1}</span><span>${ui.maths(q.prompt)}</span></summary>${picture(q)}<p>You: <b>${ui.maths(gave(q, given[i]))}</b></p><p>Answer: <b class="good">${ui.maths(shown(q))}</b></p><p>${ui.maths(q.explain)}</p></details>`; }).join('')}</section>` : ''}
      ${qs.some((q) => q.marks > 1) ? '<p class="satsnote">Some real test questions also give a mark for good working. We can only check the answer, so a real score could be a little higher.</p>' : ''}
      <div class="row"><button class="btn teal" data-sp="menu">SATs Prep ${UI.next}</button><button class="btn quiet" data-home>Home</button></div></div>`;
  };

  // ---- Buttons and keys ----
  const press = (k) => {
    const q = run.qs[run.i]; if (run.told || (q.options && !q.frac)) return; let v = q.frac ? [...boxes(run.given[run.i])] : run.given[run.i] || ''; const b = run.box ?? 1;
    const type = (t, max, extra) => (k === 'del' ? t.slice(0, -1) : /\d/.test(k) ? (t.length < max ? t + k : t) : extra && k === '.' && !t.includes('.') ? t + k : extra && k === '−' ? (t.startsWith('−') ? t.slice(1) : '−' + t) : t);
    if (q.frac) v[b] = type(v[b], 4, false); else v = type(v, 9, true);
    set(v); $('#satsay').textContent = '';
    if (q.frac) { const el = $(`[data-sp=box][data-i="${b}"]`); el.textContent = v[b]; el.setAttribute('aria-label', `${['Whole number', 'Top', 'Bottom'][b]}: ${v[b] || 'empty'}`); } else $('#satsentry').textContent = v;
  };
  const pickBox = (i) => { run.box = i; $('.fracbox').querySelectorAll('button').forEach((el, j) => el.setAttribute('aria-pressed', j === i)); };
  const pick = (i) => { const q = run.qs[run.i], o = q.options[i]; if (run.told || o === undefined) return; const g = run.given[run.i]; set(q.pair ? ((g || []).includes(o) ? g.filter((x) => x !== o) : [...(g || []), o].slice(-2)) : o); draw(); $(`[data-sp=opt][data-i="${i}"]`).focus({ preventScroll: true }); };
  const act = {
    start: (d) => start(d.id), quick: (d) => quick(d.id), resume, next, again, finish, key: (d) => press(d.k), box: (d) => pickBox(+d.i), opt: (d) => pick(+d.i), go: (d) => go(+d.i), back: () => go(run.i - 1),
    map: () => { run.map = true; ui.render(); top(); }, clock: () => { run.clock = !run.clock; save(); ui.render(); $('[data-sp=clock]').focus({ preventScroll: true }); }, hint: () => { run.hint = !run.hint; draw(); $('[data-sp=hint]').focus({ preventScroll: true }); },
    say: () => Sound.read(run.qs[run.i].prompt, 6), topic: (d) => { const t = topic(d.id); ui.openTopic(t.year, t.id); }, menu: () => { stop(); ui.render(); top(); },
  };
  const click = (b, byHand) => { const d = b.dataset; if (!d.sp) return false; if (byHand && d.k) b.blur(); act[d.sp](d); return true; };
  const key = (e) => {
    if (!run || run.map) return; const q = run.qs[run.i], taps = q.options && !q.frac;
    if (taps && /^[1-4]$/.test(e.key)) pick(e.key - 1); else if (/^[\d.]$/.test(e.key)) press(e.key); else if (e.key === '-') press('−'); else if (e.key === '/' && q.frac) { e.preventDefault(); pickBox(2); }
    else if (e.key === 'Backspace') { e.preventDefault(); press('del'); } else if (e.key === 'Enter' && !e.target.closest('button')) { e.preventDefault(); next(); }
  };

  window.SatsPrep = { click, key, stop, get running() { return !!run?.quick && run.given.some((g) => g !== null); }, screen: () => `<div class="wrap tt sats">${run ? (run.map ? map() : playing()) : result ? done() : menu()}</div>`, fill: () => { if (run && !run.map) showTime(); }, ui: (x) => { ui = x; },
    // Forgets one child, or everyone. clear() forgets whoever is playing now.
    forget: (id) => { const all = read(); if (id) delete all[id]; write(id ? all : {}); }, clear: () => { run = null; result = null; clearInterval(timer); const all = read(); delete all[who()]; write(all); } };
})();
