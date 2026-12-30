// The parent progress page inside the Parent Centre. accounts.js checks that a parent is signed in, then app.js shows it (#/parent-progress).
// It covers the last 30 days. Topic percentages come from finished rounds only, so brain puzzles, Pit Stops and the trainer never change them.
(function (root) {
  const DAYS = 30, ENOUGH = 10, TOPIC_ENOUGH = 5, WEAK = ['needs_work', 'slow'];
  // Tabassum's rules. A topic needs 5 answers. 80% or more is a strength, and under 75% needs work.
  // A fact needs work when under 7 in 10 were right. Otherwise it is fast at 3.5 seconds or less on average.
  // A Daily Mix has many topics, so it counts in the total and not as a topic.
  const summarize = ({ rounds, facts, detours, placement, puzzleStars }) => {
    const topics = {}, cells = {};
    for (const r of rounds) { const t = (topics[r.topic_id] ||= { topic_slug: r.topic_id, questions: 0, correct: 0 }); t.questions += r.total_questions; t.correct += r.correct_count; }
    const rows = Object.values(topics).filter((t) => t.topic_slug !== 'daily-mix' && t.questions >= TOPIC_ENOUGH).map((t) => ({ ...t, math_accuracy: Math.round((t.correct / t.questions) * 100) })), total = rounds.reduce((n, r) => n + r.total_questions, 0);
    for (const f of facts) { const c = (cells[MtcKey(f.factor_a, f.factor_b)] ||= { low: Math.min(f.factor_a, f.factor_b), high: Math.max(f.factor_a, f.factor_b), attempts: 0, correct: 0, ms: 0 }); c.attempts++; c.correct += f.correct ? 1 : 0; c.ms += f.response_ms; }
    const grid = Object.values(cells).map(({ ms, ...c }) => ({ ...c, avg_ms: Math.round(ms / c.attempts), status: c.correct / c.attempts < 0.7 ? 'needs_work' : ms / c.attempts <= 3500 ? 'fast' : 'slow' }));
    return { total_questions: total, low_sample: total < ENOUGH, strengths: rows.filter((t) => t.math_accuracy >= 80).sort((a, b) => b.math_accuracy - a.math_accuracy).slice(0, 4), needs_work: rows.filter((t) => t.math_accuracy < 75).sort((a, b) => a.math_accuracy - b.math_accuracy).slice(0, 4),
      facts: grid, weak_facts: grid.filter((c) => WEAK.includes(c.status)).sort((a, b) => WEAK.indexOf(a.status) - WEAK.indexOf(b.status) || b.avg_ms - a.avg_ms).slice(0, 8),
      detours: { offered: detours.length, completed: detours.filter((d) => d.completed).length, recent_prereq_slugs: [...new Set(detours.map((d) => d.prereq_slug))].slice(0, 4) }, latest_placement: placement || null, puzzle_stars_7d: puzzleStars };
  };
  const MtcKey = (a, b) => (a <= b ? `${a}x${b}` : `${b}x${a}`);
  if (typeof module !== 'undefined' && module.exports) { module.exports = { summarize, DAYS }; return; }

  let ui = null, api = null, who = null, data = null, problem = false, turn = 0;
  const STATUS = { fast: ['Quick', '★'], slow: ['Right, but slow', '✓'], needs_work: ['Needs work', '✕'] };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), many = (n, w) => `${n.toLocaleString('en-GB')} ${w}${n === 1 ? '' : 's'}`;
  const topic = (id) => { for (const y of Maths.YEARS) for (const t of y.topics) if (t.id === id) return `${ui.maths(t.name)} <small>Year ${y.year}</small>`; return esc(id); };
  const day = (s) => new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });

  const load = async () => {
    const mine = ++turn, k = who; data = null; problem = false; ui.render();
    try { const got = summarize(await api.cloud().progressPage(k, new Date(Date.now() - DAYS * 864e5).toISOString(), new Date(Date.now() - 7 * 864e5).toISOString())); if (mine === turn) data = got; } catch (e) { console.warn('No progress page', e.message); if (mine === turn) problem = true; }
    if (mine === turn) ui.render();
  };
  const open = () => { const k = api.kid(); who = (k || api.kids()[0])?.id || null; if (who) load(); };

  const list = (rows, none) => (rows.length ? `<ul class="skills">${rows.map((t) => `<li><span>${topic(t.topic_slug)}</span><em>${t.math_accuracy}%</em></li>`).join('')}</ul>` : `<p>${none}</p>`);
  const heat = (facts) => {
    const by = Object.fromEntries(facts.map((c) => [MtcKey(c.low, c.high), c])), n = MtcGenerator.ALL_FACTORS;
    const cell = (a, b) => { const c = by[MtcKey(a, b)]; if (!c) return '<td></td>'; const words = `${a} × ${b}: ${STATUS[c.status][0]}, ${c.correct} of ${c.attempts} right, ${(c.avg_ms / 1000).toFixed(1)} seconds on average`; return `<td class="${c.status}" title="${words}"><span class="sr">${words}</span><span aria-hidden="true">${STATUS[c.status][1]}</span></td>`; };
    return `<table class="heat"><caption class="sr">Times tables, 2 to 12</caption><tr><th aria-hidden="true">×</th>${n.map((b) => `<th scope="col">${b}</th>`).join('')}</tr>${n.map((a) => `<tr><th scope="row">${a}</th>${n.map((b) => cell(a, b)).join('')}</tr>`).join('')}</table><ul class="heatkey" aria-hidden="true">${Object.entries(STATUS).map(([k, [name, sign]]) => `<li><i class="${k}">${sign}</i>${name}</li>`).join('')}</ul>`;
  };
  const body = (k) => {
    if (problem) return '<section class="card sum"><p>We could not load this page. Please check the internet.</p><div class="row"><button class="btn quiet" data-pp="again">Try again</button></div></section>';
    if (!data) return '<p role="status">Loading…</p>';
    const d = data, p = d.latest_placement, name = esc(k.display_name);
    return `<div class="ppnums"><div class="card"><b>${d.total_questions}</b><span>maths questions in finished rounds</span></div><div class="card"><b>${d.detours.offered ? `${d.detours.completed} of ${d.detours.offered}` : 0}</b><span>Smart Detours finished</span></div><div class="card gold"><b>+${d.puzzle_stars_7d}</b><span>puzzle stars in 7 days. They are a bonus and never change the percentages.</span></div></div>
      ${d.low_sample ? `<section class="card sum"><h2>Just getting started</h2><p>${d.total_questions ? `${name} has answered ${many(d.total_questions, 'question')} so far. ` : ''}After ${ENOUGH} questions in finished rounds, this page shows what is going well and what to practise.</p></section>`
      : `<div class="pptwo"><section class="card sum"><h2>Strengths</h2>${list(d.strengths, 'Topics with 80% or more right first time will show here.')}</section><section class="card sum"><h2>Needs work</h2>${list(d.needs_work, 'Nothing stands out right now.')}</section></div>`}
      <section class="card sum"><h2>Times tables</h2>${d.facts.length ? `${d.weak_facts.length ? `<p>Slow or missed. A little practice on these will help:</p><ul class="ttfix">${d.weak_facts.map((c) => `<li>${c.low} × ${c.high}</li>`).join('')}</ul>` : '<p>No slow or missed facts so far.</p>'}${heat(d.facts)}` : `<p>No times tables yet. A 60s Sprint or Calm Practice in the Times Tables Trainer fills this in.</p>`}</section>
      <section class="card sum"><h2>Smart Detours</h2><p>${d.detours.offered ? `After two missed questions in a row, ${name} was offered 3 easier ones ${d.detours.offered === 1 ? 'once' : `${d.detours.offered} times`}. The easier topics were:` : 'None yet. When two questions in a row are missed, the buddy offers 3 easier ones.'}</p>${d.detours.offered ? `<ul class="skills">${d.detours.recent_prereq_slugs.map((s) => `<li><span>${topic(s)}</span></li>`).join('')}</ul>` : ''}</section>
      <section class="card sum"><h2>Starting Check</h2><p>${p ? `On ${day(p.completed_at)}, it suggested starting in Year ${p.recommended_year}.${p.accepted_year ? ` Year ${p.accepted_year} was chosen.` : ''}` : 'Not done yet. It takes 8 to 12 short questions and suggests a good year to start with.'}</p>${api.kid()?.id === who ? '<div class="row"><button class="btn quiet" data-pp="check">Open the Starting Check</button></div>' : ''}</section>`;
  };
  const screen = () => {
    const kids = api?.kids() || [], k = kids.find((x) => x.id === who); if (!k) return '<div class="wrap pp"><h1 tabindex="-1">Progress</h1><p>Add a child in the Parent Centre first.</p></div>';
    return `<div class="wrap pp"><h1 tabindex="-1">${esc(k.display_name)}’s progress</h1><p>Year ${k.year_group} · the last ${DAYS} days</p>${kids.length > 1 ? `<div class="switch" role="group" aria-label="Which child">${kids.map((x) => `<button data-pp="kid" data-id="${x.id}" aria-pressed="${x.id === who}">${esc(x.display_name)}</button>`).join('')}</div>` : ''}${body(k)}</div>`;
  };
  root.ParentProgress = { open, screen, ui: (x) => { ui = x; }, attach: (a) => { api = a; }, stop: () => { turn++; who = null; data = null; },
    click: (b) => { const d = b.dataset; if (!d.pp) return false; if (d.pp === 'check') { location.hash = '#/starting-check'; return true; } if (d.pp === 'kid') who = d.id; load(); document.querySelector(`[data-pp=kid][data-id="${who}"]`)?.focus(); return true; } };
})(typeof window === 'undefined' ? this : window);
