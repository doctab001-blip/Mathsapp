// The screens and the play. Questions come from questions/, pictures from pictures.js and icons.js.
{
  const { YEARS, countFor, makeRound, isRight, starsFor } = Maths, P = Pictures, UI = P.ui;
  const app = document.getElementById('app'), grown = document.getElementById('grown'), ask = document.getElementById('ask'), $ = (s) => app.querySelector(s);
  const LEVEL = [['Easy', 'Warm-up', UI.seed, '#E8F7EE', '#A9DFC2'], ['Medium', 'Explorer', UI.rocket, '#EAF3FD', '#AFCFF2'], ['Hard', 'Champion', UI.star, '#FFF6DE', '#F3D183']];
  const LENGTH = [['quick', 'Quick (10)'], ['full', 'Full Mastery (Auto)'], ['extended', 'Extended (+5)']];
  const PRAISE = ['Spot on!', 'Well done!', 'You got it!', 'Brilliant!', 'That’s right!', 'Super work!'];
  // Face, lower edge and number colour of each stepping stone.
  const STONE = [['#CFE3F9', '#8DB4DE', '#2F6399'], ['#FBD9BF', '#E5A273', '#A85213'], ['#D3EFDC', '#8FCBA4', '#2A7A4B'], ['#FBEBB4', '#E3C05A', '#8A6400'], ['#DAD0F5', '#A995DE', '#5B41A6'], ['#CDEDEA', '#84C8C1', '#1C716A'], ['#F9D3DC', '#DE95A8', '#A63C5A']];
  const TINT = ['#EAF3FD', '#FFF1E5', '#E9F7EE', '#FFF8E0', '#F2EDFD', '#E7F6F5', '#FDEEF2'];
  // Each stage of three years has a buddy, who follows the learner from screen to screen.
  // image is the full picture, hop the one that stands on the stones, face the round badge.
  const STAGES = [['frog', 'Hop the Frog', 'Foundation Stage', '#2BA88F', '#E3F5EC', '#A9DCC6', UI.seed, 388, 220], ['fox', 'Felix the Fox', 'Explorer Stage', '#E8714A', '#FFEBE2', '#F5BDA6', UI.rocket, 367, 168], ['owl', 'Ollie the Owl', 'Mastery Stage', '#3F7FB8', '#E4EFFB', '#AECBEA', UI.star, 428, 196]]
    .map(([id, name, stageLabel, accentColor, tint, edge, ico, w, hopW]) => ({ id, name, stageLabel, accentColor, tint, edge, ico, w, hopW, image: `mascots/${id}.webp`, hop: `mascots/${id}-hop.webp`, face: `mascots/${id}-face.webp` }));
  const getStageMascot = (year) => STAGES[Math.floor((year - 1) / 3)];
  const buddy = () => getStageMascot(S.year);
  const fullPic = (m, cls) => `<img class="${cls}" src="${m.image}" width="${m.w}" height="480" alt="${m.name}">`;
  const facePic = (m) => `<img src="${m.face}" width="144" height="144" alt="" decoding="sync">`;
  // Fetch the small pictures early, so the buddy is there as soon as a round starts.
  for (const m of STAGES) for (const src of [m.hop, m.face]) new Image().src = src;
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const stone = (i, text) => { const [f, e, c] = STONE[i % 7]; return `<svg class="stone" viewBox="0 0 84 54" aria-hidden="true"><path d="M13 12Q15 5 22 5H62Q69 5 71 12L80 36Q83 50 72 50H12Q1 50 4 36Z" fill="${e}"/><path d="M14 9Q16 3 22 3H62Q68 3 70 9L79 32Q82 42 72 42H12Q2 42 5 32Z" fill="${f}" stroke="${e}" stroke-width="2"/><text x="42" y="31" text-anchor="middle" font-size="24" font-weight="600" fill="${c}">${text}</text></svg>`; };

  let S = { v: 2, view: 'home' };
  const yearOf = () => YEARS[S.year - 1], topicOf = () => yearOf().topics.find((t) => t.id === S.topic);
  // Quick is only offered when it is shorter than Full Mastery at some level.
  const hasQuick = (t) => [0, 1, 2].some((l) => countFor(t, l, 'full') > countFor(t, l, 'quick'));
  const lengthOf = (t) => (Progress.length === 'quick' && !hasQuick(t) ? 'full' : Progress.length);
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  // Written maths as HTML: fractions are stacked and powers are raised.
  const maths = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/(?<![\w√.)])(\d+|\?|[a-z])\/(\d+|\?|[a-z])(?![\w√(²])/gi, '<span class="frac"><i>$1</i><span class="sr">/</span><i>$2</i></span>').replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>').replace(/\^\(([^)]+)\)/g, '<sup>$1</sup>').replace(/(goes in the gap\?) (.+) \? /, '$1<br>$2 <span class="gap"><span class="sr">?</span></span> ');
  const threeStars = (n) => [0, 1, 2].map((i) => P.star(i < n)).join('');

  // ---- Screens ----
  const pills = (year) => `<span class="chip" role="img" aria-label="${Progress.yearStars(year)} of 90 stars in Year ${year.year}">${P.star()}<span>${Progress.yearStars(year)} / 90<span class="wide"> Stars</span></span></span>${streak()}`;
  const streak = () => { const d = Progress.streak(); const face = `${UI.flame}<span>${d}<span class="wide"> ${d === 1 ? 'Day' : 'Days'}</span></span>`; return Accounts.on ? `<button class="chip" data-acc="streak" aria-label="${plural(d, 'day')} in a row. Open the calendar">${face}</button>` : `<span class="chip" role="img" aria-label="${plural(d, 'day')} in a row">${face}</span>`; };
  const avatar = () => `<button class="avatar" data-grown aria-label="For grown-ups">${facePic(buddy())}</button>`;
  const muteButton = () => `<button class="chip" data-mute aria-pressed="${Progress.muted}"><span>${Progress.muted ? 'Sound is off' : 'Mute sound'}</span>${Progress.muted ? UI.mute : UI.sound}</button>`;
  const muteIcon = () => `<button class="chip" data-mute="icon" aria-label="Mute sound" aria-pressed="${Progress.muted}">${Progress.muted ? UI.mute : UI.sound}</button>`;
  const brand = '<img class="brand" src="brand/name.webp" width="640" height="188" alt="MathsRide">';
  const top = (back, label, short, right) => `<div class="top"><div class="l"><button class="chip" ${back} aria-label="Back to ${label}">${UI.back}<span>${short}</span></button></div>${brand}<div class="r">${right}${avatar()}</div></div>`;

  const yearCard = (y) => { const n = Progress.yearStars(y); return `<button class="card" style="--b:${STONE[(y.year - 1) % 7][0]}" data-year="${y.year}"><span class="block">${stone(y.year - 1, y.year)}</span><b>Year ${y.year}</b><small>Ages ${y.ages}</small><span class="bar"><i style="--p:${(n / 90) * 100}%"></i>${n} / 90</span></button>`; };
  const home = () => {
    const all = YEARS.reduce((n, y) => n + Progress.yearStars(y), 0);
    return `<div class="top hometop"><img class="ride" src="brand/logo.webp" width="480" height="279" alt=""><h1 class="logo" tabindex="-1"><img src="brand/name.webp" width="640" height="188" alt="MathsRide"></h1><div class="r">${streak()}<span class="chip" role="img" aria-label="${plural(all, 'star')} in total">${P.star()}<span>${all}<span class="wide"> ${all === 1 ? 'Star' : 'Stars'}</span></span></span>${muteIcon()}<button class="chip" data-grown aria-label="For Grown-Ups"><span><span class="wide">For </span>Grown-Ups</span></button></div></div>${Accounts.strip()}
    <div class="wrap"><header class="hero"><p>Pick your year and learn with your buddy!</p></header>
    <nav class="bands" aria-label="School years">${STAGES.map((m, i) => `<section class="band" style="--t:${m.tint};--e:${m.edge}" aria-labelledby="band${i}">${fullPic(m, 'buddy')}<h2 id="band${i}"><span>Years ${i * 3 + 1}–${i * 3 + 3} •</span> <span>${m.stageLabel} ${m.ico}</span></h2><div class="years">${YEARS.slice(i * 3, i * 3 + 3).map(yearCard).join('')}</div><p>Buddy: ${m.name}</p></section>`).join('')}</nav></div>`;
  };

  const topics = () => `${top('data-home', 'years', 'Years', pills(yearOf()))}${Accounts.strip()}<div class="wrap"><div class="title"><span class="badge" style="--a:${buddy().accentColor};--t:${buddy().tint}">${facePic(buddy())}</span><h1 tabindex="-1">Year ${S.year}</h1><p>10 topics, all open. Pick any one.</p></div>
    <nav class="topics" aria-label="Topics">${yearOf().topics.map((t, i) => { const s = Progress.stars(t.id); return `<button class="card" style="--t:${TINT[i % 7]};--b:${STONE[i % 7][0]}" data-topic="${t.id}"><span class="pic1">${P.icon(t.id)}</span><b>${maths(t.name)}</b><small>${maths(t.sub)}</small><span class="badges">${LEVEL.map(([n, , ico], l) => `<span role="img" aria-label="${n}: ${s[l]} of 3 stars">${ico}<em>${threeStars(s[l])}</em></span>`).join('')}</span></button>`; }).join('')}</nav></div>`;

  const picker = () => {
    const t = topicOf(), s = Progress.stars(t.id), length = lengthOf(t);
    return `${top('data-topics', 'topics', 'Topics', pills(yearOf()))}<div class="wrap pick"><div class="about">${P.icon(t.id)}<div><h1 tabindex="-1">${maths(t.name)}</h1><p>Year ${S.year} · ${maths(t.sub)}</p></div>${fullPic(buddy(), 'cheer small')}</div>
      <div class="switch" role="group" aria-label="How many questions">${LENGTH.filter(([k]) => k !== 'quick' || hasQuick(t)).map(([k, name]) => `<button data-length="${k}" aria-pressed="${length === k}">${name}</button>`).join('')}</div>
      <div class="beside"><div class="levels">${LEVEL.map(([name, nick, ico, tint, edge], l) => `<section class="card level" style="--t:${tint};--b:${edge}"><header>${ico}<h2>${name}</h2><p>${nick}</p></header>
        <div class="info"><span>${countFor(t, l, length)} questions</span><span class="three" role="img" aria-label="${s[l]} of 3 stars">${threeStars(s[l])}</span></div>
        <ul class="skills" aria-label="You will practise">${Object.keys(t.levels[l]).map((k) => { const [r, n] = Progress.skill(t.id, k), pc = Math.round((r / n) * 100); return `<li><span>${maths(k)}</span>${n ? `<em class="${pc >= 80 ? 'good' : ''}">${pc}%</em>` : ''}</li>`; }).join('')}</ul>
        <button class="btn ${l === 2 ? 'coral' : 'teal'}" data-level="${l}" aria-label="Play ${name}">Play ${UI.next}</button></section>`).join('')}</div>${fullPic(buddy(), 'cheer')}</div></div>`;
  };

  const play = () => {
    const t = topicOf();
    return `<div class="top play"><div class="l"><button class="chip" data-topics aria-label="Back to topics">${UI.back}<span>Back<span class="wide"> to Topics</span></span></button>${brand}</div>
      <div class="now"><span class="tab">Year ${S.year} · ${maths(t.name)}</span><div class="switch" role="group" aria-label="Level">${LEVEL.map(([n, , ico], l) => `<button data-swap="${l}" aria-pressed="${l === S.level}">${n} ${ico}</button>`).join('')}</div><span class="count" id="count"></span></div>
      <div class="r" id="pills"></div></div>
      <div class="track" id="track" role="img"></div>
      <div class="stage"><section class="board" id="board"></section><div class="say" id="say" role="status"></div></div>
      <div class="foot"><button class="chip" data-hint>Need a hint? ${UI.bulb}</button><span id="mute">${muteButton()}</span></div>`;
  };

  const end = () => {
    const t = topicOf(), first = S.marks.filter((m) => m === 'star').length, n = S.qs.length, stars = starsFor(first, n), up = stars >= 2 && S.level < 2, by = {};
    S.qs.forEach((q, i) => { const k = (by[q.skill] ||= [0, 0]); k[1]++; if (S.marks[i] === 'star') k[0]++; });
    return `<div class="wrap end">${fullPic(buddy(), 'big')}<h1 tabindex="-1">${['Round finished!', 'Great hopping!', 'Topic champion!'][stars - 1]}</h1>
      <div class="got" role="img" aria-label="${stars} of 3 stars">${threeStars(stars)}</div><p>${first} of ${n} right first time.</p>${Accounts.result()}
      <section class="card sum"><h2>What you practised</h2><ul class="skills">${Object.entries(by).map(([k, [r, m]]) => `<li><span>${maths(k)}</span><em class="${r / m >= 0.8 ? 'good' : ''}">${r} of ${m}</em></li>`).join('')}</ul></section>
      <div class="row">${up ? `<button class="btn coral" data-level="${S.level + 1}">Try ${LEVEL[S.level + 1][0]} ${UI.next}</button>` : ''}<button class="btn ${up ? 'quiet' : 'teal'}" data-level="${S.level}">Play again</button><button class="btn quiet" data-topics>Pick another topic</button></div></div>`;
  };

  // ---- The question, its answers and the feedback ----
  const TALL = ['plane', 'coords', 'array', 'dots', 'units', 'tree', 'cum', 'circ', 'trip', 'graph', 'bars'];
  const optionButtons = (q) => {
    const done = S.phase === 'done', words = !q.pictures && q.options.some((o) => /[a-z]{3}/.test(o)), long = q.options.some((o) => o.length > 13 || o.split(' ').some((w) => w.length > 9));
    return `<div class="opts ${q.pictures ? 'pics' : ''} ${words || long ? 'words' : ''} ${long && !q.pictures ? 'one' : ''}">${q.options.map((o, i) => { const yes = done && o === q.answer, no = S.wrong.includes(o); return `<button data-opt="${i}" ${done || no ? 'disabled' : ''} class="${yes ? 'yes' : no ? 'no' : ''}"><span class="n">${yes ? UI.tick : no ? UI.cross : i + 1}</span>${q.pictures ? P.option(o) : `<span>${maths(o)}</span>`}${yes && S.marks[S.i] !== 'miss' ? `<span class="ribbon">Correct! ${P.star()}</span><svg class="sparkle" viewBox="0 0 44 30" aria-hidden="true"><path d="M12 2q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10ZM34 14q.7 6 7 7-6.300 1-7 7-.7-6-7-7 6.300-1 7-7Z" fill="currentColor"/></svg>` : ''}</button>`; }).join('')}</div>`;
  };
  const typing = (q) => {
    const done = S.phase === 'done', entry = `<div class="entry ${done ? 'yes' : S.phase === 'retry' ? 'tried' : ''}">${q.pre ? `<span>${q.pre}</span>` : ''}<output id="entry" aria-label="Your answer">${done ? q.answer : S.entry}</output>${q.unit ? `<span>${maths(q.unit)}</span>` : ''}</div>`;
    if (done) return entry;
    const extra = [...(q.point ? ['.'] : []), ...(q.minus ? ['−'] : [])];
    return `${entry}<div class="pad" style="--g:${4 - extra.length}">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => `<button data-key="${n}">${n}</button>`).join('')}${extra.map((k) => `<button class="sym" data-key="${k}" aria-label="${k === '.' ? 'point' : 'minus'}">${k}</button>`).join('')}<button class="del" data-key="del" aria-label="Delete">${UI.del}</button><button class="go" data-key="go">Check</button></div>`;
  };
  const steps = (q) => `<ol class="steps">${[].concat(q.hint).map((h) => `<li><span>${maths(h)}</span></li>`).join('')}</ol>${q.help ? P.draw(q.help) : ''}`;
  const feedback = (q) => {
    if (S.phase === 'done') {
      const miss = S.marks[S.i] === 'miss', last = S.i === S.qs.length - 1;
      return `<div class="fb"><span class="face ${miss ? 'buddyface' : ''}">${miss ? facePic(buddy()) : UI.tick}</span><div><strong>${miss ? 'Let’s look at it together' : `${PRAISE[S.i % PRAISE.length]} ${P.party}`}</strong><p>${miss && q.options && !q.pictures ? `The answer is ${maths(q.answer)}. ` : ''}${maths(q.explain)}</p></div><button class="btn coral" data-next>${last ? 'See my stars' : 'Next question'} ${UI.next}</button></div>`;
    }
    if (S.phase === 'retry') return `<div class="fb try"><span class="face buddyface">${facePic(buddy())}</span><div><strong>Not quite. Have another go!</strong>${steps(q)}</div></div>`;
    return S.hint ? `<div class="fb try"><span class="face buddyface">${facePic(buddy())}</span><div><strong>Here is a hint</strong>${steps(q)}</div></div>` : '';
  };
  const drawBoard = () => {
    const q = S.qs[S.i], sum = q.prompt.endsWith('= ?'), n = q.prompt.replace(/\^\{|\}/g, '').length, size = n > 34 ? 'long' : n > 18 ? 'mid' : '';
    $('#board').innerHTML = `${Sound.canRead ? `<button class="chip read" data-say>${UI.sound} Read question</button>` : ''}<h2 tabindex="-1" class="${size}">${maths(sum && n < 18 ? q.prompt.replace(/ /g, '\u00a0') : q.prompt)}</h2>${q.visual ? `<div class="vis ${TALL.includes(q.visual.t) ? 'tall' : ''}">${P.draw(q.visual)}</div>` : ''}${q.options ? optionButtons(q) : typing(q)}`;
    $('#say').innerHTML = feedback(q);
    $('[data-hint]').hidden = S.phase !== 'ask' || !!S.hint;
  };

  // Up to 12 questions get a stone each. Longer rounds get a bar with a star at each quarter.
  const streamers = `<svg class="party" viewBox="0 0 150 70" aria-hidden="true"><path d="${P.starD(75, 14, 13)}" fill="#FFC53D" stroke="#E9A400" stroke-width="2" stroke-linejoin="round"/><g fill="none" stroke-width="4" stroke-linecap="round"><path d="M34 18q-10 6-2 12t-4 12" stroke="#F48FB1"/><path d="M116 18q10 6 2 12t4 12" stroke="#5EC4B6"/><path d="M50 8l-6-5M22 52l-9 2M128 52l9 2" stroke="#A98BE8"/><path d="M100 8l6-5M16 34l-6-3M134 34l6-3" stroke="#FFB938"/></g></svg>`;
  const spot = (i) => (S.qs.length <= 12 ? (i / S.qs.length) * 100 : ((i + 0.5) / S.qs.length) * 100);
  const drawTrack = (from) => {
    const n = S.qs.length, el = $('#track'), done = S.phase === 'done', cheer = done && S.marks[S.i] !== 'miss';
    el.setAttribute('aria-label', `Question ${S.i + 1} of ${n}`); $('#count').textContent = `Question ${S.i + 1} of ${n}`; el.style.setProperty('--n', n);
    const m = buddy(), hopper = `<div class="hopper ${cheer ? 'glad' : S.phase === 'retry' ? 'nudge' : ''}" style="left:${spot(S.i)}%">${cheer ? streamers : ''}<img src="${m.hop}" width="${m.hopW}" height="220" alt="" decoding="sync"></div>`;
    const mark = (m) => (m ? `<span class="mark ${m}">${m === 'miss' ? UI.cross : UI.tick}</span>` : '');
    el.innerHTML = n <= 12
      ? `<div class="stones">${S.qs.map((_, i) => `<span class="stone1 ${i === S.i ? 'now1' : ''}">${stone(i, i + 1)}${mark(S.marks[i])}</span>`).join('')}</div>${hopper}`
      : `<div class="mile"><div class="segs">${S.qs.map((_, i) => `<i class="${S.marks[i] === 'star' ? 'star1' : S.marks[i] || (i === S.i ? 'now1' : '')}"></i>`).join('')}</div>${hopper}</div><div class="checks">${[25, 50, 75, 100].map((p) => `<span style="left:${p === 100 ? 98 : p}%">${P.star((S.marks.length / n) * 100 >= p)}${p}%</span>`).join('')}</div>`;
    const h = el.querySelector('.hopper');
    if (from !== undefined && !calm.matches) {
      const w = h.parentElement.clientWidth, dx = ((spot(from) - spot(S.i)) / 100) * w;
      h.animate([{ transform: `translate(${dx}px,0) scale(1,.86)` }, { transform: `translate(${dx * 0.5}px,-46px) scale(.94,1.1)`, offset: 0.5 }, { transform: 'translate(0,0) scale(1.08,.88)', offset: 0.86 }, { transform: 'none' }], { duration: 520, easing: 'ease-in-out' });
    }
  };
  const drawPills = () => { $('#pills').innerHTML = `${pills(yearOf())}${avatar()}`; };

  const confetti = (n, el) => {
    if (calm.matches) return;
    const box = document.getElementById('confetti'), r = el ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 3, width: 0, height: 0 }, x = r.left + r.width / 2, y = Math.min(innerHeight - 60, r.top + r.height / 2);
    for (let i = 0; i < n; i++) {
      const c = document.createElement('i'), a = Math.random() * Math.PI * 2, d = 70 + Math.random() * (n > 40 ? 320 : 170), dx = Math.cos(a) * d, dy = Math.sin(a) * d - 90;
      c.style.cssText = `left:${x}px;top:${y}px;background:${['#FFC53D', '#F26B5B', '#4A90E2', '#35B889', '#A98BE8', '#F48FB1'][i % 6]}`;
      box.append(c);
      c.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) rotate(${Math.random() * 500}deg)`, opacity: 1, offset: 0.55 }, { transform: `translate(${dx * 1.15}px,${dy + 220}px) rotate(${Math.random() * 900}deg)`, opacity: 0 }], { duration: 1100 + Math.random() * 600, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => c.remove();
    }
  };

  const board = () => `${top('data-home', 'years', 'Years', streak())}${Accounts.board()}`;
  const show = (focus) => {
    app.innerHTML = { home, topics, picker, play, end, board }[S.view]();
    if (S.view === 'play') { drawPills(); drawTrack(); drawBoard(); }
    if (S.view === 'board') Accounts.loadBoard();
    if (focus) { scrollTo(0, 0); $(S.view === 'play' ? '#board h2' : 'h1').focus({ preventScroll: true }); }
  };
  const go = (view, more = {}) => { S = { v: 2, view, year: S.year, topic: S.topic, level: S.level, ...more }; show(true); route(); };
  // The leaderboard has its own address, #/leaderboard, so the back button and links work.
  const BOARD = '#/leaderboard', route = () => { const want = S.view === 'board' ? BOARD : ''; if (Accounts.on && location.hash !== want && (want || location.hash === BOARD)) try { history.pushState(null, '', want || location.pathname + location.search); } catch {} };
  const follow = () => {
    if (!Accounts.on) return;
    if (location.hash === BOARD && Accounts.hasBoard) { if (S.view !== 'board') leave('Stop this round?', 'See the leaderboard', () => go('board', { year: S.year || Accounts.boardYear() })); }
    else if (S.view === 'board') go('home');
    // Links in our emails open these two. The address is cleared, so closing the dialog leaves it closed.
    const open = { '#/grown-ups': openGrown, '#/privacy': () => document.getElementById('privacy').showModal() }[location.hash];
    if (open) { try { history.replaceState(null, '', location.pathname + location.search); } catch {} if (!document.querySelector('dialog[open]')) open(); }
  };
  const openGrown = () => { Accounts.settings(); grown.showModal(); };
  const start = (level) => { if (Accounts.stopsPlay(level)) return; S.level = level; go('play', { level, i: 0, marks: [], phase: 'ask', wrong: [], entry: '', hint: false, qs: makeRound(topicOf(), level, { length: lengthOf(topicOf()) }) }); };
  const near = (el) => el?.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });

  // ---- Playing ----
  const answer = (given) => {
    const q = S.qs[S.i];
    if (S.phase === 'done' || !/[^.−]/.test(given)) return;
    const right = isRight(q, given), first = S.phase === 'ask';
    if (right) { S.marks[S.i] = first ? 'star' : 'ok'; S.phase = 'done'; }
    // With two choices, a second try would give the answer away.
    else if (first && !(q.options && q.options.length === 2)) { S.phase = 'retry'; S.wrong.push(given); }
    else { S.marks[S.i] = 'miss'; S.wrong.push(given); S.phase = 'done'; }
    if (first) Progress.answered(S.topic, q.skill, right);
    S.entry = '';
    drawTrack(); drawBoard();
    Sound.play(right ? 'right' : 'miss');
    if (right) confetti(26, $('.opts .yes') || $('.entry'));
    (S.phase === 'done' ? $('[data-next]') : $('#board h2')).focus({ preventScroll: true });
    near($('#say').firstElementChild);
  };
  const key = (k) => {
    const q = S.qs[S.i];
    if (k === 'go') return answer(S.entry);
    if (k === 'del') S.entry = S.entry.slice(0, -1);
    else if (k === '−') { if (!q.minus) return; S.entry = S.entry.startsWith('−') ? S.entry.slice(1) : '−' + S.entry; }
    else if (S.entry.length < 9 && !(k === '.' && (!q.point || S.entry.includes('.')))) S.entry += k;
    document.getElementById('entry').textContent = S.entry;
  };
  const next = () => {
    if (S.i < S.qs.length - 1) {
      const from = S.i++;
      S.phase = 'ask'; S.wrong = []; S.entry = ''; S.hint = false;
      drawTrack(from); drawBoard(); Sound.play('hop');
      $('#board h2').focus({ preventScroll: true });
      return scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
    }
    const first = S.marks.filter((m) => m === 'star').length, n = S.qs.length;
    Progress.finished(S.topic, S.level, starsFor(first, n), Math.round((first / n) * 100));
    Accounts.finished({ topic: S.topic, level: S.level, right: first, total: n });
    S.view = 'end'; show(true); Sound.play('finish'); confetti(90);
  };
  // Leaving part way through loses the round, so check first.
  const leave = (text, yes, then) => {
    if (S.view !== 'play' || !S.marks.length) return then();
    document.getElementById('asktext').textContent = text;
    const b = document.getElementById('askyes'); b.textContent = yes; b.onclick = () => { ask.close(); then(); };
    ask.showModal();
  };

  app.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (e.detail && 'key' in d) b.blur();
    if (!('say' in d) && !('key' in d) && !('hint' in d)) Sound.hush();
    if (d.year) go('topics', { year: +d.year });
    else if ('home' in d) go('home');
    else if ('topics' in d) leave('Stop this round?', 'Back to topics', () => go('topics'));
    else if (d.topic) go('picker', { topic: d.topic });
    else if (d.length) { Progress.length = d.length; show(); $(`[data-length="${d.length}"]`).focus(); }
    else if (d.level) start(+d.level);
    else if (d.swap) { if (+d.swap !== S.level) leave(`Start a new ${LEVEL[d.swap][0]} round?`, `Start ${LEVEL[d.swap][0]}`, () => start(+d.swap)); }
    else if (d.opt) answer(S.qs[S.i].options[d.opt]);
    else if (d.key) key(d.key);
    else if ('next' in d) next();
    else if ('hint' in d) { S.hint = true; drawBoard(); near($('#say').firstElementChild); $('#board h2').focus({ preventScroll: true }); }
    else if ('say' in d) Sound.read(S.qs[S.i].prompt, S.year);
    else if ('mute' in d) { Progress.muted = !Progress.muted; b.outerHTML = d.mute ? muteIcon() : muteButton(); $('[data-mute]').focus(); Sound.play('hop'); }
    else if ('grown' in d) openGrown();
    else if ('board' in d) go('board', { year: S.year || Accounts.boardYear() });
  });
  addEventListener('keydown', (e) => {
    if (S.view !== 'play' || S.phase === 'done' || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return;
    const q = S.qs[S.i];
    if (q.options) { const b = /^[1-6]$/.test(e.key) && $(`[data-opt="${e.key - 1}"]:not(:disabled)`); if (b) answer(q.options[e.key - 1]); return; }
    if (/^[\d.]$/.test(e.key)) key(e.key);
    else if (e.key === '-') key('−');
    else if (e.key === 'Backspace') { e.preventDefault(); key('del'); }
    else if (e.key === 'Enter' && !e.target.closest('button')) { e.preventDefault(); key('go'); }
  });

  const wiped = document.getElementById('wiped'), wipe = document.getElementById('wipe');
  let sure = false;
  const settle = () => { sure = false; wipe.textContent = 'Clear all progress'; };
  document.getElementById('grownclose').addEventListener('click', () => grown.close());
  grown.addEventListener('close', () => { wiped.textContent = ''; settle(); });
  wipe.addEventListener('click', () => {
    if (!sure) { sure = true; wipe.textContent = 'Yes, clear everything'; return; }
    Progress.clear(); settle(); wiped.textContent = 'All progress is cleared.';
    if (S.view === 'play') drawPills(); else show();
  });
  const privacy = document.getElementById('privacy');
  document.getElementById('privacyopen').addEventListener('click', () => privacy.showModal());
  document.getElementById('privacyclose').addEventListener('click', () => privacy.close());
  document.getElementById('askno').addEventListener('click', () => ask.close());
  document.getElementById('scenery').innerHTML = P.scenery;

  // If the page updates while a child is playing, carry on from the same question.
  const boot = (saved) => {
    if (saved?.v === 2 && saved.view) S = saved; show();
    // An account can load at any moment, so only the screens without a round on them are drawn again.
    const refresh = () => { if (['home', 'topics', 'picker', 'board'].includes(S.view)) { const y = scrollY; show(); scrollTo(0, y); } else if (S.view === 'play') drawPills(); else if (S.view === 'end') Accounts.drawResult(); if (grown.open) Accounts.settings(); };
    Accounts.start({ year: () => S.year, playing: () => S.view === 'play', play: (level) => { if (S.view === 'picker') start(level); }, render: refresh, refresh: () => { if (['home', 'topics'].includes(S.view)) refresh(); } });
    addEventListener('popstate', follow); addEventListener('hashchange', follow); follow();
  };
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => S);
  hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
