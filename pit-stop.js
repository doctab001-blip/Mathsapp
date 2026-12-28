// The Pit Stop. Questions missed in practice wait in the Repair Garage and come back a day later, 5 at most.
// accounts.js starts this, app.js plays the round, and the database (supabase/migrations/007) keeps the times and the bonus.
(function () {
  const P = Pictures, UI = P.ui, QUEUE = 'hopscotch-maths-garage';
  const read = () => { try { return JSON.parse(localStorage.getItem(QUEUE)) || []; } catch { return []; } }, write = (v) => { try { localStorage.setItem(QUEUE, JSON.stringify(v)); } catch {} };
  const WRENCH = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 6.500a5.500 5.500 0 0 1-7.300 5.200L7 18.500A2.500 2.500 0 0 1 3.500 15l6.800-6.700A5.500 5.500 0 0 1 17.500 3l-3 3 .7 2.800 2.800.7Z" fill="#FFC53D" stroke="#1D3461" stroke-width="1.600" stroke-linejoin="round"/></svg>';
  let api = null, garage = null, garageFor = null, sending = null, round = null, waiting = null;
  const kid = () => api?.kid(), cloud = () => api?.cloud(), many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  // Questions this browser has answered or sent are taken out at once, before the server says so.
  const due = () => (garage && kid() && garageFor === kid().id ? garage.items.filter((x) => new Date(x.next_review_at) <= Date.now() && !read().some((j) => j.item === x.id)) : []);

  // If the garage cannot be read, there is no banner and nothing else changes.
  const load = async () => {
    const k = kid(); if (!k || !cloud()?.garage) { garage = null; garageFor = null; return; }
    if (garageFor !== k.id) garage = null;
    try { const g = await cloud().garage(k.id); if (kid()?.id === k.id) { garage = g; garageFor = k.id; } } catch (e) { console.warn('No garage yet', e.message); }
    api.refresh();
    if (waiting && garage) { const start = waiting; waiting = null; start(); }
  };

  // Misses and fixes wait in a list until the server has them, so a lost connection loses nothing.
  const flush = () => (sending ||= (async () => {
    for (const j of read().filter((x) => api.kids().some((k) => k.id === x.kid))) {
      let got = null;
      try { got = j.item ? await cloud().fixItem(j.kid, j.item, j.right) : (await cloud().saveMiss(j.kid, j.topic, j.level, j.q), null); } catch (e) {
        if (!/^(P0|2[23]|42|PGRST202)/.test(e.code || '')) break;
        console.warn('The garage did not accept a question', e.message);
      }
      write(read().filter((x) => x.id !== j.id));
      if (!got) continue;
      if (got.bonus_stars) Riders.settled(j.kid, got, false);
      if (round?.ids.includes(j.id) && got.bonus_stars) round.got = got;
    }
  })().finally(() => { sending = null; }));
  const send = async (job) => { const id = crypto.randomUUID(); write([...read(), { id, ...job }].slice(-40)); round?.ids.push(id); await flush(); if (read().some((x) => x.id === id)) await flush(); };

  // app.js calls this for the first wrong answer to a question in practice.
  const missed = (q, topic, level) => { if (kid() && cloud()?.saveMiss) send({ kid: kid().id, topic, level: Maths.LEVELS[level], q }).then(load).catch(() => {}); };

  const banner = () => {
    const n = due().length; if (!n) return '';
    const bonus = garage.bonus_ready, need = bonus ? Math.min(n, Math.max(1, 2 - garage.fixed_today)) : n;
    return `<div class="accbar"><button class="pitstop" data-pit>${WRENCH}<span><b>Pit Stop Ready!</b> Fix ${need} tricky ${need === 1 ? 'question' : 'questions'}${bonus ? ' for <strong>+15 Bonus Stars</strong>' : ''}.</span>${UI.next}</button></div>`;
  };
  // The questions for one Fix-It round, or null if none are due. The Daily Mix takes fewer.
  const begin = (most = 5) => {
    const items = due().slice(0, most); round = { ids: [], fixed: 0, got: null, done: false };
    return items.length ? items.map((x) => ({ ...x.question_payload, item: x.id, topic: x.topic_slug, year: x.year_level, level: Maths.LEVELS.indexOf(x.difficulty) })) : null;
  };
  // For the address #/pit-stop, which can open before the garage is here.
  const open = (start) => { if (garage && kid()?.id === garageFor) start(); else waiting = start; };
  // The first try decides: right fixes the question, wrong brings it back in 2 days.
  const answered = (q, right) => { if (right) round.fixed++; send({ kid: kid().id, item: q.item, right }).then(load).catch(() => {}); };

  const resultText = (total) => {
    if (!round) return '';
    const back = total - round.fixed, g = round.got;
    return `<p>${round.fixed === total ? 'Everything is fixed. Your ride is ready!' : `You fixed ${round.fixed} of ${total}. ${back === 1 ? 'The other one comes' : `The other ${back} come`} back in 2 days.`}</p>
      ${g ? `<p class="xp stars1">${P.star()}<strong>+${g.bonus_stars}</strong><span>Bonus Stars</span></p>` : !round.done ? '<p class="xp wait">Checking your bonus…</p>' : read().some((j) => round.ids.includes(j.id)) ? '<p class="xp wait">You are offline. We will save this when you are back online.</p>' : ''}`;
  };
  const result = (total) => `<div id="pitresult" role="status" data-total="${total}">${resultText(total)}</div>`;
  const finish = async () => {
    const mine = round; await flush(); if (read().length) await flush(); mine.done = true;
    const el = document.getElementById('pitresult'); if (el && round === mine) { el.innerHTML = resultText(+el.dataset.total); if (mine.got) Riders.settled(kid()?.id, mine.got, true); }
    await load();
  };

  window.PitStop = { WRENCH, get due() { return due().length; }, load, flush, missed, banner, open, begin, answered, result, finish,
    attach: (a) => { api = a; document.addEventListener('visibilitychange', () => { if (!document.hidden && kid()) flush().then(load); }); addEventListener('online', () => { if (kid()) flush().then(load); }); },
    // Forgets what is waiting, for one child or for everyone.
    forget: (id) => write(id ? read().filter((j) => j.kid !== id) : []) };
})();
