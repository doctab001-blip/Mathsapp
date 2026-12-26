// Screens and play. Questions come from questions.js, drawings from pictures.js.
{
  const { YEARS, makeRound, isRight } = window.MathsQuestions, P = window.Pictures;
  const app = document.getElementById('app'), grown = document.getElementById('grown');
  const KEY = 'hopscotch-stars', PRAISE = ['Yes!', 'Well done!', 'You got it!', 'Super!', 'That’s right!'];
  const reading = 'speechSynthesis' in window;

  // Best score for each topic, kept in this browser only.
  let best = {};
  try { best = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(best)); } catch {} };

  let S = { view: 'home' };
  const yearOf = () => YEARS[S.year - 1], topicOf = () => yearOf().topics.find((t) => t.id === S.topic);

  const maths = (s) => s.replace(/(\d+)\/(\d+)/g, '<span class="frac"><i>$1</i><span class="sr">/</span><i>$2</i></span>');
  const speech = (s) => {
    const names = { 2: 'half', 3: 'third', 4: 'quarter', 5: 'fifth', 6: 'sixth', 7: 'seventh', 8: 'eighth', 9: 'ninth', 10: 'tenth' };
    return s.replace(/(\d+)\/(\d+)/g, (_, n, d) => (names[d] ? `${n} ${n === '1' ? names[d] : d === '2' ? 'halves' : names[d] + 's'}` : `${n} over ${d}`))
      .replace(/(\d),(?=\d{3})/g, '$1').replace(/²/g, ' squared').replace(/³/g, ' cubed').replace(/(\d)n\b/g, '$1 n').replace(/ : /g, ' to ')
      .replace(/ − /g, S.year < 3 ? ' take away ' : ' minus ').replace(/ × /g, ' times ').replace(/ ÷ /g, ' divided by ').replace(/ \+ /g, ' add ')
      .replace(/= \?/g, 'equals what?').replace(/add \? =/g, 'add what number equals').replace(/, \?/g, '.').replace(/ = /g, ' equals ');
  };
  const say = (s) => {
    if (!reading) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(speech(s)), v = speechSynthesis.getVoices().find((x) => x.lang.replace('_', '-') === 'en-GB');
    u.lang = 'en-GB'; if (v) u.voice = v; u.rate = 0.85;
    speechSynthesis.speak(u);
  };
  const hush = () => reading && speechSynthesis.cancel();

  const home = () => `<div class="home">${P.scene}
    <header><h1 tabindex="-1">Hopscotch Maths</h1><p>Pick your year</p></header>
    <nav class="court" aria-label="School years">${YEARS.map((y, i) => `<button class="y${y.year} ${[1, 2, 5].includes(i) ? 'b' : ''}" style="grid-area:${'abcdef'[i]}" data-year="${y.year}"><small>Year</small><span class="num">${y.year}</span>${i ? '' : `<span class="hop">${P.frog()}</span>`}</button>`).join('')}</nav>
    <footer><button class="link" data-grown>For grown-ups</button></footer></div>`;

  const topics = () => `<div class="bar"><button class="round" data-home>${P.ui.back}Years</button></div>
    <div class="wrap topics"><h1 tabindex="-1">Year ${S.year}</h1><nav class="tiles" aria-label="Topics">${yearOf().topics.map((t) =>
      `<button data-topic="${t.id}"><span class="icon num" aria-hidden="true">${t.shape ? P.icon(t.shape) : maths(t.icon)}</span><b>${t.name}</b><span class="best">${best[t.id] ? `${P.star()}${best[t.id]} of 8` : ''}</span></button>`).join('')}</nav></div>`;

  const track = () => `<div class="track" role="img" aria-label="Question ${Math.min(S.i + 1, 8)} of 8">${S.qs.map((_, k) =>
    `<span class="${S.marks[k] || ''}">${S.marks[k] === 'star' ? P.star() : ''}</span>`).join('')}<div class="frog ${S.phase === 'done' && S.marks[S.i] === 'star' ? 'jump' : ''}" style="left:${S.i * 12.5}%">${P.frog(S.phase === 'retry' ? 'think' : S.phase === 'done' ? 'happy' : 'calm')}</div></div>`;

  const optionClass = (o, q) => (S.wrong.includes(o) ? 'no' : S.phase === 'done' ? (o === q.answer ? 'yes' : 'dim') : '');
  const answers = (q) => {
    if (q.options) return `<div class="opts ${q.options.length === 3 ? 'three' : ''}">${q.options.map((o) =>
      `<button data-opt="${o}" ${S.phase === 'done' || S.wrong.includes(o) ? 'disabled' : ''} class="${optionClass(o, q)} ${!q.pictures && /[a-z]/.test(o) ? 'words' : ''}">${q.pictures ? P.shape(o, true) : maths(o)}</button>`).join('')}</div>`;
    const shown = S.phase === 'done' ? q.answer : S.entry;
    const entry = `<div class="entry ${S.phase === 'done' ? 'yes' : ''}"><output id="entry" aria-label="Your answer">${shown}</output>${q.unit ? `<span>${q.unit}</span>` : ''}</div>`;
    if (S.phase === 'done') return entry;
    return entry + `<div class="pad">${[7, 8, 9, 4, 5, 6, 1, 2, 3].map((n) => `<button data-key="${n}">${n}</button>`).join('')}<button data-key="0" class="zero ${q.point ? '' : 'wide'}">0</button>${q.point ? '<button data-key="." aria-label="point">.</button>' : ''}<button data-key="del" class="del" aria-label="Delete">${P.ui.del}</button><button data-key="go" class="go">Check</button></div>`;
  };
  const feedback = (q) => {
    if (S.phase === 'retry') return `<strong>Good try. Have another go.</strong><p>${maths(q.hint)}</p>${q.help ? P.draw(q.help) : ''}`;
    if (S.phase !== 'done') return '';
    const missed = S.marks[S.i] === 'miss';
    return `<strong>${missed ? 'Let’s look at it together.' : PRAISE[S.i % PRAISE.length]}</strong>${missed || S.year > 2 ? `<p>${maths(q.explain)}</p>` : ''}<button class="next" data-next>${S.i === 7 ? 'Finish' : 'Next'}</button>`;
  };
  const play = () => {
    const q = S.qs[S.i], sum = q.prompt.endsWith('= ?'), size = q.prompt.length > 34 ? 'long' : sum && q.prompt.length > 14 ? 'mid' : '';
    const words = maths(sum ? q.prompt.replace(/ /g, '\u00a0') : q.prompt);
    return `<div class="bar"><button class="round" data-topics aria-label="Back to topics">${P.ui.back}</button>${track()}</div>
      <div class="wrap play"><section class="ask"><div class="askrow"><h2 tabindex="-1" class="${size}">${words}</h2>${reading ? `<button class="round" data-say aria-label="Read it to me">${P.ui.sound}</button>` : ''}</div>
      ${q.visual ? `<div class="vis">${P.draw(q.visual)}</div>` : ''}</section>${answers(q)}<div class="say" role="status">${feedback(q)}</div></div>`;
  };
  const end = () => {
    const n = S.marks.filter((m) => m === 'star').length;
    return `<div class="wrap end"><div class="big">${P.frog('happy')}</div><h1 tabindex="-1">${n === 8 ? 'All 8 stars!' : n > 4 ? 'Great hopping!' : 'You did it!'}</h1>
      <div class="stars" role="img" aria-label="${n} of 8 stars">${S.marks.map((_, i) => P.star(i < n)).join('')}</div>
      <p>${n ? `You got ${n} right first time.` : 'You kept going to the end.'}</p>
      <button class="next" data-again>Play again</button><button class="round" data-topics>Pick another topic</button></div>`;
  };

  const show = (focus) => {
    app.innerHTML = { home, topics, play, end }[S.view]();
    if (focus) { scrollTo(0, 0); app.querySelector('h1,h2').focus({ preventScroll: true }); }
  };
  const start = () => { S = { view: 'play', year: S.year, topic: S.topic, i: 0, marks: [], phase: 'ask', wrong: [], entry: '', qs: makeRound(topicOf()) }; show(true); };

  const answer = (given) => {
    const q = S.qs[S.i];
    if (S.phase === 'done' || given === '') return;
    if (isRight(q, given)) { S.marks[S.i] = S.phase === 'retry' ? 'ok' : 'star'; S.phase = 'done'; }
    else if (S.phase === 'ask' && !(q.options && q.options.length === 2)) { S.phase = 'retry'; S.wrong.push(given); }
    else { S.marks[S.i] = 'miss'; S.wrong.push(given); S.phase = 'done'; }
    S.entry = '';
    show();
    const box = app.querySelector('.say');
    if (S.phase === 'done') app.querySelector('[data-next]').focus({ preventScroll: true });
    else app.querySelector('h2').focus({ preventScroll: true });
    box.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  };
  const key = (k) => {
    const q = S.qs[S.i];
    if (k === 'go') return answer(S.entry);
    if (k === 'del') S.entry = S.entry.slice(0, -1);
    else if (S.entry.length < 8 && !(k === '.' && (!q.point || S.entry.includes('.')))) S.entry += k;
    document.getElementById('entry').textContent = S.entry;
  };
  const next = () => {
    if (S.i < 7) { S.i++; S.phase = 'ask'; S.wrong = []; S.entry = ''; return show(true); }
    const n = S.marks.filter((m) => m === 'star').length;
    if (n > (best[S.topic] || 0)) { best[S.topic] = n; keep(); }
    S.view = 'end'; show(true);
  };

  app.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (e.detail && 'key' in d) b.blur();
    if (!('say' in d) && !('key' in d)) hush();
    if (d.year) { S = { view: 'topics', year: +d.year }; show(true); }
    else if ('home' in d) { S = { view: 'home' }; show(true); }
    else if ('topics' in d) { S = { view: 'topics', year: S.year }; show(true); }
    else if (d.topic) { S.topic = d.topic; start(); }
    else if ('again' in d) start();
    else if (d.opt) answer(d.opt);
    else if (d.key) key(d.key);
    else if ('next' in d) next();
    else if ('say' in d) say(S.qs[S.i].prompt);
    else if ('grown' in d) grown.showModal();
  });
  addEventListener('keydown', (e) => {
    if (S.view !== 'play' || S.phase === 'done' || S.qs[S.i].options || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[\d.]$/.test(e.key)) key(e.key);
    else if (e.key === 'Backspace') { e.preventDefault(); key('del'); }
    else if (e.key === 'Enter' && !e.target.closest('button')) { e.preventDefault(); key('go'); }
  });
  document.getElementById('grownclose').addEventListener('click', () => { document.getElementById('wiped').textContent = ''; grown.close(); });
  document.getElementById('wipe').addEventListener('click', () => { best = {}; keep(); document.getElementById('wiped').textContent = 'Stars cleared.'; });

  // If the page updates while a child is playing, carry on from the same question.
  const boot = (saved) => { if (saved && saved.view) S = saved; show(); };
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => S);
  hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
