// The Daily 10-Min Mix: 10 questions from the topics a child finds tricky, the Pit Stop and the times tables. app.js shows it at #/daily-mix and plays the round.
// The brain puzzles after questions 5 and 10 come from logic-card.js, as in any round of 10, and never count in the maths score.
// The top half only picks questions, so tests/daily-mix.js can test it alone.
(function () {
  const TOTAL = 10, MAX_PIT = 3, PER_TOPIC = 2, ENOUGH = 3, SHAKY = 0.8, TOPIC = 'daily-mix';
  // The tables each year has met, following the national curriculum. Year 1 has none yet, so it gets a number bond.
  const TABLES = { 2: [2, 5, 10], 3: [2, 3, 4, 5, 8, 10] }, ALL = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], tablesFor = (year) => (year < 2 ? [] : TABLES[year] || ALL);
  const shuffle = (list, rand) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const topicsOf = (year) => Maths.YEARS.find((y) => y.year === year).topics, findTopic = (id) => Maths.YEARS.flatMap((y) => y.topics).find((t) => t.id === id);

  // 3 Pit Stop questions at most, then 1 or 2 facts, and topics for the rest.
  const share = (year, due) => { const pit = Math.min(due, MAX_PIT), facts = year < 2 || pit === MAX_PIT ? 1 : 2; return { pit, facts, topics: TOTAL - pit - facts }; };

  // One new question on one sub-skill, made by the topic's own makers.
  const make = (t, level, skill, rand) => ({ ...Maths.makeRound({ ...t, levels: t.levels.map((l, i) => (i === level ? { [skill]: l[skill] } : l)), questionCount: { [Maths.LEVELS[level]]: 1 } }, level, { rand })[0], topic: t.id, level });

  // What to practise, the most useful first: shaky sub-skills from this year or the two before, then topics already started, then new ones.
  // p has skill(topic, name) as [right, asked], stars(topic) and best(topic, level), as in progress.js.
  const wanted = (year, p, rand) => {
    const shaky = [], started = [], fresh = [];
    for (let y = Math.max(1, year - 2); y <= year; y++) for (const t of topicsOf(y)) {
      const stars = p.stars(t.id), played = (l) => p.best(t.id, l) > 0 || stars[l] > 0;
      for (const skill of new Set(t.levels.flatMap((l) => Object.keys(l)))) {
        const [right, asked] = p.skill(t.id, skill); if (asked < ENOUGH || right / asked >= SHAKY) continue;
        // The hardest level the child has played that has this skill, or else the easiest one with it.
        const has = [0, 1, 2].filter((l) => skill in t.levels[l]); shaky.push({ t, skill, level: has.filter(played).pop() ?? has[0], weak: true, share: right / asked });
      }
      if (y < year) continue;
      const next = [0, 1, 2].find((l) => stars[l] < 3) ?? 2; (stars.some(Boolean) ? started : fresh).push({ t, level: next });
    }
    // Within a topic, any of its skills at that level.
    const any = (list) => shuffle(list, rand).map((x) => ({ ...x, skill: shuffle(Object.keys(x.t.levels[x.level]), rand)[0] }));
    return [...shaky.sort((a, b) => a.share - b.share), ...any(started), ...any(fresh)];
  };

  const factPairs = (year, weak, n, rand) => {
    const mine = tablesFor(year), known = weak.map((k) => k.split('x').map(Number)).filter((f) => f.some((x) => mine.includes(x))), got = known.slice(0, n), key = (a, b) => `${Math.min(a, b)}x${Math.max(a, b)}`;
    while (got.length < n) { const a = mine[Math.floor(rand() * mine.length)], b = ALL[Math.floor(rand() * ALL.length)]; if (!got.some((g) => key(...g) === key(a, b))) got.push([a, b]); }
    return got.map(([a, b]) => (rand() < 0.5 ? [a, b] : [b, a]));
  };

  // No two questions on the same topic next to each other, where that can be done.
  const spread = (list, rand) => {
    const left = shuffle(list, rand), out = [];
    while (left.length) { const count = (q) => left.filter((x) => x.topic === q.topic).length, last = out[out.length - 1]?.topic, free = left.filter((q) => q.topic !== last), next = (free.length ? free : left).reduce((a, b) => (count(b) > count(a) ? b : a)); out.push(next); left.splice(left.indexOf(next), 1); }
    return out;
  };

  // pit holds the Pit Stop's questions, and weak the trainer's tricky facts, such as '6x7'. Each question says where it is from: 'pit', 'fact' or 'topic'.
  const build = ({ year, progress, pit = [], weak = [], fact, rand = Math.random }) => {
    const n = share(year, pit.length), list = pit.slice(0, n.pit).map((q) => ({ ...q, from: 'pit' })), seen = new Set(), used = {}, key = (q) => q.prompt + JSON.stringify(q.visual || '');
    list.forEach((q) => seen.add(key(q)));
    const add = (q) => { if (seen.has(key(q))) return false; seen.add(key(q)); list.push(q); return true; };
    if (year < 2) for (let i = 0; i < 20 && !add({ ...make(topicsOf(1).find((t) => t.id === 'y1-add'), 0, 'Number bonds', rand), from: 'fact' }); i++);
    else for (const [a, b] of factPairs(year, weak, n.facts, rand)) add({ ...fact(a, b), topic: 'y4-tables', level: 0, from: 'fact', pair: [a, b] });
    // Each topic gives 2 questions at most, so a mix stays a mix. A second time round fills any gaps.
    const order = wanted(year, progress, rand);
    for (let turn = 0; list.length < TOTAL && turn < 20; turn++) for (const w of order) {
      if (list.length === TOTAL) break; if ((used[w.t.id] || 0) >= PER_TOPIC + (turn > 2 ? turn : 0)) continue;
      if (add({ ...make(w.t, w.level, w.skill, rand), from: 'topic', weak: !!w.weak })) used[w.t.id] = (used[w.t.id] || 0) + 1;
    }
    return spread(list, rand);
  };
  // The level most questions had, and the easier one if two are equal. The round's XP goes by it.
  const levelOf = (qs) => { const n = [0, 0, 0]; qs.forEach((q) => n[q.level]++); return n.indexOf(Math.max(...n)); };

  const api = { TOPIC, TOTAL, share, wanted, factPairs, build, levelOf, tablesFor };
  if (typeof document === 'undefined') { module.exports = api; return; }

  // ---- Before and after the round ----
  const P = Pictures, UI = P.ui, YEARS = [1, 2, 3, 4, 5, 6, 7, 8, 9], $ = (s) => document.getElementById('app').querySelector(s), many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  let ui = null;
  const TIMES = '<span class="ttx" aria-hidden="true">×</span>', BOND = '<span class="ttx" aria-hidden="true">+</span>';
  // The child's school year, until they pick another one here. The pick is kept for each child on this device.
  const year = () => Progress.mixYear || Outbox.kid()?.year_group || ui.year() || 1;
  const pieces = () => { const y = year(), n = share(y, PitStop.due), weak = wanted(y, Progress, Math.random).some((w) => w.weak); return [[UI.star, n.topics, weak ? 'from your topics, tricky ones first' : 'from your topics'], [PitStop.WRENCH, n.pit, 'from your Pit Stop'], y < 2 ? [BOND, n.facts, 'number bond'] : [TIMES, n.facts, n.facts === 1 ? 'times table' : 'times tables']].filter((x) => x[1]); };
  const start = () => {
    if (Accounts.stopsPlay('mix', start)) return;
    const y = year(), pit = PitStop.begin(MAX_PIT) || [], qs = build({ year: y, progress: Progress, pit, weak: Trainer.weak(), fact: Trainer.fact });
    ui.play({ year: y, level: levelOf(qs), qs });
  };
  const intro = () => {
    const done = Progress.mixDone, stars = Accounts.puzzlesOn ? `<p class="mixbrain">${UI.bulb}<span>Logic Breaks after questions 5 and 10${Accounts.earning ? ', for Bonus Stars' : ''}. They never change your maths score.</span></p>` : '';
    return `<div class="end mx">${ui.buddy(year(), 'big')}<h1 tabindex="-1">Daily 10-Min Mix</h1><p>${done ? 'You have done today’s mix. Well done! A new one is ready tomorrow, or play another now.' : '10 questions, picked for you.'}</p>
      <section class="card sum"><h2>In your mix</h2><ul class="mixlist">${pieces().map(([ico, n, words]) => `<li>${ico}<span><b>${n}</b> ${words}</span></li>`).join('')}</ul>${stars}</section>
      <div class="row"><button class="btn ${done ? 'quiet' : 'coral'}" data-mix="start">${done ? 'Play another mix' : 'Start my mix'} ${UI.next}</button></div>
      <section class="card sum"><h2>Questions for Year</h2><div class="yearpick" role="group" aria-label="School year">${YEARS.map((n) => `<button data-mix="year" data-y="${n}" aria-label="Year ${n}" aria-pressed="${n === year()}">${n}</button>`).join('')}</div></section></div>`;
  };
  const click = (b) => {
    const d = b.dataset; if (!d.mix) return false;
    if (d.mix === 'start') start(); else { Progress.mixYear = +d.y; const y = scrollY; ui.render(); scrollTo(0, y); $(`[data-y="${d.y}"]`).focus({ preventScroll: true }); }
    return true;
  };

  const label = (q) => (q.from === 'pit' ? `${PitStop.WRENCH} From your Pit Stop` : q.from === 'fact' ? (q.pair ? 'Times tables' : 'Number bonds') : ui.maths(findTopic(q.topic).name));
  // The finish screen. s is the round app.js played.
  const end = (s) => {
    const n = s.qs.length, first = s.marks.filter((m) => m === 'star').length, pit = s.qs.filter((q) => q.from === 'pit').length, by = {};
    s.qs.forEach((q, i) => { const k = (by[label(q).replace(PitStop.WRENCH, '').trim()] ||= [0, 0]); k[1]++; if (s.marks[i] === 'star') k[0]++; });
    return `<div class="wrap end">${ui.buddy(s.year, 'big')}<h1 tabindex="-1">${first === n ? 'Perfect mix!' : 'Mix finished!'}</h1><p>${first} of ${n} right first time.</p>${s.brain ? Brain.summary(s.brain, first, n, Accounts.earning, Accounts.lastResult) : ''}${Accounts.result()}
      ${pit ? `<section class="card sum"><h2>${PitStop.WRENCH} Pit Stop</h2>${PitStop.result(pit)}</section>` : ''}
      <section class="card sum"><h2>What you practised</h2><ul class="skills">${Object.entries(by).map(([k, [r, m]]) => `<li><span>${k}</span><em class="${r / m >= 0.8 ? 'good' : ''}">${r} of ${m}</em></li>`).join('')}</ul></section>
      <div class="row"><button class="btn teal" data-home>Done for today</button><button class="btn quiet" data-topics>Pick a topic</button></div></div>`;
  };

  window.DailyMix = { ...api, start, click, label, end, ui: (x) => { ui = x; }, screen: () => `<div class="wrap tt">${intro()}</div>` };
})();
