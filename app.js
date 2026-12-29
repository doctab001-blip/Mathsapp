// The screens and the play. Questions come from questions/, pictures from pictures.js and icons.js.
{
  const { YEARS, countFor, makeRound, isRight, starsFor } = Maths, P = Pictures, UI = P.ui;
  const app = document.getElementById('app'), grown = document.getElementById('grown'), ask = document.getElementById('ask'), $ = (s) => app.querySelector(s);
  const LEVEL = [['Easy', 'Warm-up', UI.seed, '#E8F7EE', '#A9DFC2'], ['Medium', 'Explorer', UI.rocket, '#EAF3FD', '#AFCFF2'], ['Hard', 'Champion', UI.star, '#FFF6DE', '#F3D183']];
  const LENGTH = [['quick', 'Quick (10)'], ['full', 'Full Mastery (Auto)'], ['extended', 'Extended (+5)']];
  const PRAISE = ['Spot on!', 'Well done!', 'You got it!', 'Brilliant!', 'That’s right!', 'Super work!'];
  // Face, lower edge and number colour of each stepping stone.
  const STONE = [['#CFE3F9', '#8DB4DE', '#2F6399'], ['#FBD9BF', '#E5A273', '#A85213'], ['#D3EFDC', '#8FCBA4', '#2A7A4B'], ['#FBEBB4', '#E3C05A', '#8A6400'], ['#DAD0F5', '#A995DE', '#5B41A6'], ['#CDEDEA', '#84C8C1', '#1C716A'], ['#F9D3DC', '#DE95A8', '#A63C5A']];
  // Light and dark shade of the number on each year's button, and the frame and panel of each topic card.
  const YEAR_TILE = [['#7DB8EE', '#4A8FD6'], ['#FBAE74', '#EC8038'], ['#7FD095', '#46A663'], ['#FFD36E', '#EFAE2C'], ['#BE9AEE', '#8F61D2'], ['#62CBBD', '#2D9F92'], ['#F690A5', '#DF5F7C'], ['#8AA2EB', '#5670CB'], ['#FFA45F', '#EA7728']];
  const PANEL = [['#B9D9F6', '#DAE8FA'], ['#B5DDEC', '#DBF0F5'], ['#B9E2C2', '#DFF3E3'], ['#F8DA9C', '#FFEFCB'], ['#D6C4F2', '#EAE1FB'], ['#F8DA9C', '#FFEFCB'], ['#D6C4F2', '#EAE1FB'], ['#BDD3F6', '#DCE9FC'], ['#F9C9B4', '#FFE5DA'], ['#B5E0DA', '#DCF2EE']];
  // Each stage of three years has a buddy, who follows the learner from screen to screen.
  // image is the full picture, hop the one that stands on the stones, face the round badge.
  // scene is the picture at the top of the stage's card, foot the two corners at its lower edge, and peek the buddy behind the topic cards.
  const STAGES = [
    { id: 'frog', name: 'Hop the Frog', stageLabel: 'Foundation Stage', ico: UI.seed, w: 484, hopW: 222, peekW: 351, look: '--ink:#17776B;--edge:#8FDCC6;--pale:#DDF7F0;--fill:#35A590;--rest:#C3EBE2' },
    { id: 'fox', name: 'Felix the Fox', stageLabel: 'Explorer Stage', ico: UI.rocket, w: 387, hopW: 178, peekW: 320, look: '--ink:#BA3C1C;--edge:#F9A58F;--pale:#FEE9DF;--fill:#F0835F;--rest:#FBD3C6' },
    { id: 'owl', name: 'Ollie the Owl', stageLabel: 'Mastery Stage', ico: UI.star, w: 471, hopW: 216, peekW: 384, look: '--ink:#2C4397;--edge:#93AEEC;--pale:#E4EDFE;--fill:#5B74D2;--rest:#CBD9F6' },
  ].map((m) => ({ ...m, image: `mascots/${m.id}.webp`, hop: `mascots/${m.id}-hop.webp`, face: `mascots/${m.id}-face.webp`, scene: `mascots/${m.id}-scene.webp`, peek: `mascots/${m.id}-peek.webp`, foot: (side) => `<img class="foot-${side}" src="mascots/${m.id}-foot-${side}.webp" width="242" height="168" alt="">` }));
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
  const pills = (year) => `<span class="chip gold" role="img" aria-label="${Progress.yearStars(year)} of 90 stars in Year ${year.year}">${P.star()}<span>${Progress.yearStars(year)} / 90<span class="wide"> Stars</span></span></span>${streak()}`;
  const streak = () => { const d = Progress.streak(); const face = `${UI.flame}<span>${d}<span class="wide"> ${d === 1 ? 'Day' : 'Days'}</span></span>`; return Accounts.on ? `<button class="chip warm" data-acc="streak" aria-label="${plural(d, 'day')} in a row. Open the calendar">${face}</button>` : `<span class="chip warm" role="img" aria-label="${plural(d, 'day')} in a row">${face}</span>`; };
  const avatar = () => `<button class="avatar" data-grown aria-label="For grown-ups">${facePic(buddy())}</button>`;
  const muteButton = () => `<button class="chip" data-mute aria-pressed="${Progress.muted}"><span>${Progress.muted ? 'Sound is off' : 'Mute sound'}</span>${Progress.muted ? UI.mute : UI.sound}</button>`;
  const muteIcon = () => `<button class="chip" data-mute="icon" aria-label="Mute sound" aria-pressed="${Progress.muted}">${Progress.muted ? UI.mute : UI.sound}</button>`;
  const brand = '<img class="brand" src="brand/mathsride.webp" width="960" height="299" alt="MathsRide">';
  const top = (back, label, short, right) => `<div class="top"><div class="l"><button class="chip" ${back} aria-label="Back to ${label}">${UI.back}<span>${short}</span></button></div>${brand}<div class="r">${right}${avatar()}</div></div>`;

  const yearCard = (y) => {
    const n = Progress.yearStars(y), i = y.year - 1;
    return `<button class="card" data-year="${y.year}"><span class="tile" style="--a:${YEAR_TILE[i][0]};--z:${YEAR_TILE[i][1]}" aria-hidden="true">${y.year}</span><b>Year ${y.year}</b><small>Ages ${y.ages}</small>${DOODLE[y.year] || ''}<span class="bar ${n ? 'on' : ''}"><i style="--p:${(n / 90) * 100}%">${n ? P.star() : ''}</i>${n ? P.star() : ''}<span><strong>${n}</strong> / 90</span></span></button>`;
  };
  // A small drawing on the first year of each stage.
  const doodle = (s) => `<svg class="doodle" viewBox="0 0 84 52" aria-hidden="true" font-family="Fredoka" font-weight="700">${s}</svg>`;
  const DOODLE = {
    1: doodle('<text x="4" y="22" font-size="24" fill="#4A8FD6">1</text><text x="28" y="22" font-size="24" fill="#46A663">3</text><text x="16" y="49" font-size="24" fill="#DF5F7C">2</text><g stroke="#B93A3F" fill="#E45555"><path d="M66 8c-6-4-12 0-11 7 1 6 6 9 11 6 5 3 10 0 11-6 1-7-5-11-11-7Z"/><path d="M49 34c-6-4-12 0-11 7 1 6 6 9 11 6 5 3 10 0 11-6 1-7-5-11-11-7Z"/></g><path d="M66 8q0-4 4-6M49 34q0-4 4-6" fill="none" stroke="#46A255" stroke-width="3" stroke-linecap="round"/>'),
    4: doodle('<g fill="none" stroke-linecap="round" stroke-width="7"><path d="m10 22 18 18M28 22 10 40" stroke="#8F61D2"/><path d="M40 13h18" stroke="#F0A63A" stroke-width="5"/></g><g fill="#F0A63A"><circle cx="49" cy="5" r="3.500"/><circle cx="49" cy="21" r="3.500"/></g><path d="m44 44 30-30 7 7-30 30Z" fill="#7CCB7F" stroke="#3F8F4C" stroke-width="2" stroke-linejoin="round"/><path d="m52 38 3 3m3-9 3 3m3-9 3 3" stroke="#2D7A3D" stroke-width="2" stroke-linecap="round"/>'),
    7: doodle('<g fill="none" stroke="#4A6FC0" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path d="m2 18 4-2 6 13L18 4h20"/><path d="M46 46h34M46 46 74 10"/><path d="M60 46a14 14 0 0 0-5-11"/></g><text x="21" y="27" font-size="19" fill="#4A6FC0">16</text>'),
  };
  const spark = (x, y, r) => `<path d="M${x} ${y - r}q${r * 0.18} ${r * 0.82} ${r} ${r}-${r * 0.82} ${r * 0.18}-${r} ${r}-${r * 0.18}-${r * 0.82}-${r}-${r} ${r * 0.82}-${r * 0.18} ${r}-${r}Z"/>`;
  const headline = 'Pick your year and learn with your buddy!';
  const home = () => {
    const all = YEARS.reduce((n, y) => n + Progress.yearStars(y), 0);
    return `<div class="top hometop"><h1 class="logo" tabindex="-1"><img src="brand/mathsride.webp" width="960" height="299" alt="MathsRide"></h1><div class="r">${streak()}<span class="chip gold" role="img" aria-label="${plural(all, 'star')} in total">${P.star()}<span>${all}<span class="wide"> ${all === 1 ? 'Star' : 'Stars'}</span></span></span>${muteIcon()}<button class="chip" data-grown aria-label="For Grown-Ups"><span><span class="wide">For </span>Grown-Ups</span>${UI.key}</button>${QuickLaunch.startingCheck()}${Accounts.chips()}</div></div>${LiveSettings.banner(Accounts.kidYear)}${Accounts.strip(QuickLaunch.pills())}
    <div class="wrap">${QuickLaunch.strip()}<svg class="headline" viewBox="0 0 780 92" role="img" aria-label="${headline}"><path id="curve" d="M50 80Q390 14 730 80" fill="none"/><text text-anchor="middle"><textPath href="#curve" startOffset="50%">${headline}</textPath></text><g fill="#FFC861">${spark(16, 58, 14)}${spark(40, 34, 9)}${spark(764, 58, 14)}${spark(740, 34, 9)}</g></svg>
    <nav class="bands" aria-label="School years">${STAGES.map((m, i) => `<section class="band" style="${m.look}" aria-labelledby="band${i}"><img class="scene" src="${m.scene}" width="1000" height="470" alt="${m.name}"><div class="panel"><h2 id="band${i}"><span>Years ${i * 3 + 1}–${i * 3 + 3} •</span> <span>${m.stageLabel} ${m.ico}</span></h2><div class="years">${YEARS.slice(i * 3, i * 3 + 3).map(yearCard).join('')}</div><div class="foot-bar">${m.foot('l')}${m.foot('r')}<p>Buddy: ${m.name} ${facePic(m)}</p></div></div></section>`).join('')}</nav></div>`;
  };

  const SMALL = /^(and|to|the|of|by|with|in|two|x|y|n)$/;
  const capitals = (s) => s.split(' ').map((w, i) => (i && SMALL.test(w) ? w : w[0].toUpperCase() + w.slice(1))).join(' ');
  const topics = () => { const m = buddy(); return `<div class="top yeartop"><div class="l"><button class="chip blue" data-home aria-label="Back to years">${UI.back}<span>Years</span></button></div>${brand}<div class="r">${muteIcon()}${Accounts.chips()}</div></div><div class="pills">${pills(yearOf())}</div>${LiveSettings.banner(S.year)}${Accounts.strip()}${S.year >= 2 && S.year <= 6 ? Trainer.banner() : ''}
    <div class="wrap yearwrap" style="${m.look}"><div class="title"><img class="peek" src="${m.peek}" width="${m.peekW}" height="300" alt="${m.name}"><div><h1 tabindex="-1">Year <span class="big">${S.year}</span></h1><span class="stagename">${m.stageLabel} ${m.ico}</span><p>${plural(yearOf().topics.filter((t) => !t.off).length, 'topic')}, all open. Pick any one!</p></div></div>
    <nav class="topics" aria-label="Topics">${yearOf().topics.map((t, i) => { if (t.off) return ''; const s = Progress.stars(t.id); return `<button class="card" style="--t:${PANEL[i][1]};--b:${PANEL[i][0]}" data-topic="${t.id}"><span class="pic1">${P.icon(t.id)}</span><b>${maths(capitals(t.name))}</b><small>${maths(t.sub)}</small><span class="badges">${LEVEL.map(([n, , ico], l) => `<span role="img" aria-label="${n}: ${s[l]} of 3 stars">${ico}<span>${n}</span>${s.some(Boolean) ? `<em>${threeStars(s[l])}</em>` : ''}</span>`).join('')}</span></button>`; }).join('')}</nav></div>`; };

  const picker = () => {
    const t = topicOf(), s = Progress.stars(t.id), length = lengthOf(t);
    return `${top('data-topics', 'topics', 'Topics', pills(yearOf()))}<div class="wrap pick"><div class="about">${P.icon(t.id)}<div><h1 tabindex="-1">${maths(t.name)}</h1><p>Year ${S.year} · ${maths(t.sub)}</p>${QuickLaunch.lesson(t.id)}</div>${fullPic(buddy(), 'cheer small')}</div>
      <div class="switch" role="group" aria-label="How many questions">${LENGTH.filter(([k]) => k !== 'quick' || hasQuick(t)).map(([k, name]) => `<button data-length="${k}" aria-pressed="${length === k}">${name}</button>`).join('')}</div>
      <div class="beside"><div class="levels">${LEVEL.map(([name, nick, ico, tint, edge], l) => `<section class="card level" style="--t:${tint};--b:${edge}"><header>${ico}<h2>${name}</h2><p>${nick}</p></header>
        <div class="info"><span>${countFor(t, l, length)} questions</span><span class="three" role="img" aria-label="${s[l]} of 3 stars">${threeStars(s[l])}</span></div>
        <ul class="skills" aria-label="You will practise">${Object.keys(t.levels[l]).map((k) => { const [r, n] = Progress.skill(t.id, k), pc = Math.round((r / n) * 100); return `<li><span>${maths(k)}</span>${n ? `<em class="${pc >= 80 ? 'good' : ''}">${pc}%</em>` : ''}</li>`; }).join('')}</ul>
        <button class="btn ${l === 2 ? 'coral' : 'teal'}" data-level="${l}" aria-label="Play ${name}">Play ${UI.next}</button></section>`).join('')}</div>${fullPic(buddy(), 'cheer')}</div></div>`;
  };

  const play = () => {
    const t = topicOf();
    return `<div class="top play"><div class="l"><button class="chip" data-topics aria-label="Back to topics">${UI.back}<span>Back<span class="wide"> to Topics</span></span></button>${brand}</div>
      <div class="now"><h1 class="tab">${S.pit ? 'Pit Stop' : S.mix ? 'Daily 10-Min Mix' : `Year ${S.year} · ${maths(t.name)}`}</h1>${S.pit ? `<p class="against">${PitStop.WRENCH} Fix-It: one more go at tricky questions</p>` : S.mix ? '<p class="against" id="from"></p>' : S.race ? `<p class="against">${LEVEL[S.level][2]} ${LEVEL[S.level][0]} race with ${Riders.rivalName(S.race)} ${S.race.is_bot_opponent ? Riders.BOT : ''}</p>` : `<div class="switch" role="group" aria-label="Level">${LEVEL.map(([n, , ico], l) => `<button data-swap="${l}" aria-pressed="${l === S.level}">${n} ${ico}</button>`).join('')}</div>`}<span class="count" id="count"></span></div>
      <div class="r" id="pills"></div></div>
      <div class="track" id="track" role="img" ${S.pit ? `style="max-width:${S.qs.length * 150}px"` : ''}></div>
      <div class="stage"><section class="board" id="board"></section><div class="say" id="say" role="status"></div><div id="howbox"></div></div>
      <div class="foot"><span id="mute">${muteButton()}</span>${ReportQuestion.button()}</div>`;
  };

  const pitEnd = () => {
    const n = S.qs.length, fixed = S.marks.filter((m) => m === 'star').length;
    return `<div class="wrap end">${fullPic(buddy(), 'big')}<h1 tabindex="-1">${fixed === n ? 'All fixed!' : fixed ? 'Good repair work!' : 'Good try!'}</h1>${PitStop.result(n)}
      <div class="row"><button class="btn teal" data-topics>Pick a topic</button><button class="btn quiet" data-home>Home</button></div></div>`;
  };
  const end = () => {
    if (S.pit) return pitEnd();
    if (S.mix) return DailyMix.end(S);
    const t = topicOf(), first = S.marks.filter((m) => m === 'star').length, n = S.qs.length, stars = starsFor(first, n), up = stars >= 2 && S.level < 2, by = {};
    S.qs.forEach((q, i) => { const k = (by[q.skill] ||= [0, 0]); k[1]++; if (S.marks[i] === 'star') k[0]++; });
    return `<div class="wrap end">${fullPic(buddy(), 'big')}<h1 tabindex="-1">${['Round finished!', 'Great hopping!', 'Topic champion!'][stars - 1]}</h1>
      <div class="got" role="img" aria-label="${stars} of 3 stars">${threeStars(stars)}</div><p>${first} of ${n} right first time.</p>${S.brain ? Brain.summary(S.brain, first, n, Accounts.earning, Accounts.lastResult) : ''}${Accounts.result()}
      <section class="card sum"><h2>What you practised</h2><ul class="skills">${Object.entries(by).map(([k, [r, m]]) => `<li><span>${maths(k)}</span><em class="${r / m >= 0.8 ? 'good' : ''}">${r} of ${m}</em></li>`).join('')}</ul></section>
      <div class="row">${S.race ? '<button class="btn coral" data-hub="races">More races</button><button class="btn quiet" data-topics>Pick another topic</button></div></div>' : `${up ? `<button class="btn coral" data-level="${S.level + 1}">Try ${LEVEL[S.level + 1][0]} ${UI.next}</button>` : ''}<button class="btn ${up ? 'quiet' : 'teal'}" data-level="${S.level}">Play again</button><button class="btn quiet" data-topics>Pick another topic</button></div></div>`}`;
  };

  // ---- The question, its answers and the feedback ----
  const TALL = ['plane', 'coords', 'array', 'dots', 'units', 'tree', 'cum', 'circ', 'trip', 'graph', 'bars'];
  // Looking back: S.look is the number of an earlier question while the child looks at it again, and S.tries keeps the wrong tries of each one.
  // The first try already made the score, and the question in play waits as it was.
  // A missed question can be answered again: S.redo holds the new tries, and S.fixed says which ones came right. A fixed one gets the mark of a second try, so stars, XP and the Pit Stop stay the same.
  const looking = () => S.look !== undefined;
  const shown = () => (S.redo ? { i: S.look, phase: S.redo.wrong.length ? 'retry' : 'ask', wrong: S.redo.wrong, usedHint: S.usedHint, hint: false, how: S.lookHow, entry: S.redo.entry } : looking() ? { i: S.look, phase: 'done', wrong: S.tries?.[S.look] || [], usedHint: S.usedHint, hint: false, how: S.lookHow, entry: '' } : S);
  const lookTo = (i) => { S.look = i < S.i ? i : undefined; S.lookHow = S.redo = undefined; redraw(); };
  const startRedo = () => { S.redo = { wrong: [], entry: '' }; S.lookHow = undefined; redraw(); };
  const lookButton = (i, text, pic) => `<button class="chip look" data-look="${i}">${pic ? UI.back : ''}<span>${text}</span>${pic ? '' : UI.next}</button>`;
  const optionButtons = (q) => {
    const s = shown(), done = s.phase === 'done', words = !q.pictures && q.options.some((o) => /[a-z]{3}/.test(o)), long = q.options.some((o) => o.length > 13 || o.split(' ').some((w) => w.length > 9));
    return `<div class="opts ${q.pictures ? 'pics' : ''} ${words || long ? 'words' : ''} ${long && !q.pictures ? 'one' : ''}">${q.options.map((o, i) => { const yes = done && o === q.answer, no = s.wrong.includes(o); return `<button data-opt="${i}" ${done || no ? 'disabled' : ''} class="${yes ? 'yes' : no ? 'no' : ''}"><span class="n">${yes ? UI.tick : no ? UI.cross : i + 1}</span>${q.pictures ? P.option(o) : `<span>${maths(o)}</span>`}${yes && S.marks[s.i] !== 'miss' ? `<span class="ribbon">Correct! ${P.star()}</span><svg class="sparkle" viewBox="0 0 44 30" aria-hidden="true"><path d="M12 2q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10ZM34 14q.7 6 7 7-6.300 1-7 7-.7-6-7-7 6.300-1 7-7Z" fill="currentColor"/></svg>` : ''}</button>`; }).join('')}</div>`;
  };
  const typing = (q) => {
    const s = shown(), done = s.phase === 'done', entry = `<div class="entry ${done ? 'yes' : s.phase === 'retry' ? 'tried' : ''}">${q.pre ? `<span>${q.pre}</span>` : ''}<output id="entry" aria-label="Your answer">${done ? q.answer : s.entry}</output>${q.unit ? `<span>${maths(q.unit)}</span>` : ''}</div>`;
    if (done) return entry;
    const extra = [...(q.point ? ['.'] : []), ...(q.minus ? ['−'] : [])];
    return `${entry}<div class="pad" style="--g:${4 - extra.length}">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => `<button data-key="${n}">${n}</button>`).join('')}${extra.map((k) => `<button class="sym" data-key="${k}" aria-label="${k === '.' ? 'point' : 'minus'}">${k}</button>`).join('')}<button class="del" data-key="del" aria-label="Delete">${UI.del}</button><button class="go" data-key="go">Check</button></div>`;
  };
  const steps = (q) => `<ol class="steps">${[].concat(q.hint).map((h) => `<li><span>${maths(h)}</span></li>`).join('')}</ol>${q.help && !S.hint ? P.draw(q.help) : ''}`;
  const feedback = (q) => {
    if (S.redo) {
      const again = S.redo.wrong.length, back = `<button class="btn quiet" data-look="${S.i}">Back to question ${S.i + 1}</button>`;
      return `<div class="fb redo"><span class="face buddyface">${facePic(buddy())}</span><div><strong>${again ? 'Not quite. One more go!' : 'Change your answer'}</strong>${again ? steps(q) : '<p>Fix it for practice. Your score stays the same.</p>'}</div>${back}</div>`;
    }
    if (looking()) {
      const { i, wrong } = shown(), mark = S.marks[i], tried = !q.options && wrong.length ? `You put ${wrong.map((w) => maths(w)).join(', then ')}. ` : '';
      return `<div class="fb"><span class="face ${mark === 'miss' ? 'buddyface' : ''}">${mark === 'miss' ? facePic(buddy()) : UI.tick}</span><div><strong>${{ star: 'Right first time!', ok: S.fixed?.includes(i) ? 'You fixed it!' : 'Right on your second try!' }[mark] || 'A tricky one'}</strong><p>${tried}${mark === 'miss' && q.options && !q.pictures ? `The answer is ${maths(q.answer)}. ` : ''}${maths(q.explain)}</p></div><div class="lookgo">${mark === 'miss' ? '<button class="btn teal" data-redo>Change my answer</button>' : ''}<button class="btn coral" data-look="${S.i}">Back to question ${S.i + 1} ${UI.next}</button></div></div>`;
    }
    if (S.phase === 'done') {
      const miss = S.marks[S.i] === 'miss', last = S.i === S.qs.length - 1;
      return `<div class="fb"><span class="face ${miss ? 'buddyface' : ''}">${miss ? facePic(buddy()) : UI.tick}</span><div><strong>${miss ? 'Let’s look at it together' : `${PRAISE[S.i % PRAISE.length]} ${P.party}`}</strong><p>${miss && q.options && !q.pictures ? `The answer is ${maths(q.answer)}. ` : ''}${maths(q.explain)}</p></div><button class="btn coral" data-next>${!last ? 'Next question' : inDetour() ? 'Finish detour' : 'See my stars'} ${UI.next}</button></div>`;
    }
    if (S.phase === 'retry') return `<div class="fb try"><span class="face buddyface">${facePic(buddy())}</span><div><strong>Not quite. Have another go!</strong>${steps(q)}</div></div>`;
    return '';
  };
  // The hint bulb. S.usedHint lists the questions it was opened on, and the score takes 2 XP off for each. Pit Stops earn no XP, so it is free there.
  const hintCosts = () => Accounts.earning && !S.pit && !inDetour();
  const inDetour = () => !!S.detour?.main;
  // The brain puzzles (logic-card.js) come halfway and at the end. They sit beside the round in S.brain, so they never touch S.qs or S.marks. Races, Pit Stops and detours have none, and nor does any round while the puzzles are switched off.
  const inPuzzle = () => !!S.brain?.puzzle;
  // The explanation from the Short Lesson for this kind of question. It opens by itself after two wrong tries, or from the button at any time.
  // Races have neither, so both riders get the same help. Opening it before the first try counts as a hint.
  const canExplain = (q) => !S.race && ShortLessons.explains(q.topic || S.topic, q.skill);
  const explaining = (q) => canExplain(q) && (shown().how ?? (shown().phase === 'done' && S.marks[shown().i] === 'miss'));
  const howButton = (q) => (canExplain(q) ? `<button class="chip howto" data-how="open" aria-expanded="${!!explaining(q)}" ${!looking() && S.phase === 'ask' && hintCosts() && !S.usedHint.includes(S.i) ? 'aria-label="Show me how. It takes 2 XP off"' : ''}>${QuickLaunch.book}<span>Show me how</span></button>` : '');
  const tapHow = (what) => {
    const q = S.qs[shown().i], topic = q.topic || S.topic; if (what === 'say') return Sound.read(ShortLessons.explainWords(topic, q.skill), S.year);
    const open = !explaining(q); if (looking()) S.lookHow = open; else { S.how = open; if (open && S.phase === 'ask' && !S.usedHint.includes(S.i)) S.usedHint.push(S.i); }
    drawBoard(); if (open) { $('#how h3').focus({ preventScroll: true }); $('#how').scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' }); } else $('.howto').focus({ preventScroll: true });
  };
  const drawBoard = () => {
    if (S.detour?.state === 'detour_complete') { $('#board').innerHTML = SmartDetour.complete(buddy(), Accounts.earning, S.detour.main.i + 1); $('#say').innerHTML = $('#howbox').innerHTML = ''; return; }
    if (inPuzzle()) { $('#board').innerHTML = Brain.card(S.brain, Accounts.puzzleStarsLeft); $('#say').innerHTML = Brain.aha(S.brain); $('#howbox').innerHTML = ''; Sound.ready([S.brain.puzzle.prompt], S.year); return; }
    const s = shown(), q = S.qs[s.i], sum = q.prompt.endsWith('= ?'), n = q.prompt.replace(/\^\{|\}/g, '').length, size = n > 34 ? 'long' : n > 18 ? 'mid' : '';
    $('#board').innerHTML = `${looking() ? `<p class="lookback">${S.redo ? 'Changing' : 'Looking back at'} question ${s.i + 1}</p>` : ''}<div class="tools">${s.i ? lookButton(s.i - 1, 'Previous', true) : ''}${looking() && s.i < S.i - 1 ? lookButton(s.i + 1, 'Next') : ''}${Sound.canRead ? `<button class="chip read" data-say>${UI.sound} Read question</button>` : ''}${!looking() && (S.phase === 'ask' || (S.phase === 'retry' && S.usedHint.includes(S.i))) ? HintBulb.button(S.hint, hintCosts()) : ''}${howButton(q)}</div><h2 tabindex="-1" class="${size}">${maths(sum && n < 18 ? q.prompt.replace(/ /g, '\u00a0') : q.prompt)}</h2>${q.visual ? `<div class="vis ${TALL.includes(q.visual.t) ? 'tall' : ''}">${P.draw(q.visual)}</div>` : ''}${s.hint && s.phase !== 'done' ? HintBulb.drawer(q, q.topic || S.topic, maths, hintCosts()) : ''}${q.options ? optionButtons(q) : typing(q)}`;
    $('#say').innerHTML = feedback(q); $('#howbox').innerHTML = explaining(q) ? ShortLessons.explain(q.topic || S.topic, q.skill, maths) : '';
    Sound.ready(S.qs.slice(s.i).map((x) => x.prompt), S.year);
  };

  // Up to 12 questions get a stone each. Longer rounds get a bar with a star at each quarter.
  const streamers = `<svg class="party" viewBox="0 0 150 70" aria-hidden="true"><path d="${P.starD(75, 14, 13)}" fill="#FFC53D" stroke="#E9A400" stroke-width="2" stroke-linejoin="round"/><g fill="none" stroke-width="4" stroke-linecap="round"><path d="M34 18q-10 6-2 12t-4 12" stroke="#F48FB1"/><path d="M116 18q10 6 2 12t4 12" stroke="#5EC4B6"/><path d="M50 8l-6-5M22 52l-9 2M128 52l9 2" stroke="#A98BE8"/><path d="M100 8l6-5M16 34l-6-3M134 34l6-3" stroke="#FFB938"/></g></svg>`;
  const spot = (i) => (S.qs.length <= 12 ? (i / S.qs.length) * 100 : ((i + 0.5) / S.qs.length) * 100);
  const drawTrack = (from) => {
    const { i: at, phase } = shown(), n = S.qs.length, el = $('#track'), done = phase === 'done', cheer = done && !looking() && !inPuzzle() && S.marks[at] !== 'miss';
    el.classList.toggle('indetour', inDetour()); el.classList.toggle('inpuzzle', inPuzzle());
    if (inDetour()) { const name = maths(SmartDetour.topicFor(S.topic).name); el.setAttribute('aria-label', `Detour: ${name}. Question ${at + 1} of ${n}`); $('#count').textContent = `Detour ${at + 1} of ${n}`; el.innerHTML = SmartDetour.banner(S.detour, at, S.marks, name); return; }
    el.setAttribute('aria-label', inPuzzle() ? 'Logic Break' : `Question ${at + 1} of ${n}`);
    // Where this question of a mix came from.
    if (S.mix) $('#from').innerHTML = inPuzzle() ? '' : DailyMix.label(S.qs[at]);
    if (inPuzzle()) $('#count').innerHTML = Brain.breakBadge(); else $('#count').textContent = `${S.brain ? 'Maths Q' : 'Question '}${at + 1} of ${n}`;
    el.style.setProperty('--n', n);
    const m = buddy(), hopper = `<div class="hopper ${cheer ? 'glad' : phase === 'retry' ? 'nudge' : ''}" style="left:${spot(at)}%">${cheer ? streamers : ''}<img src="${m.hop}" width="${m.hopW}" height="220" alt="" decoding="sync"></div>`;
    const mark = (m) => (m ? `<span class="mark ${m}">${m === 'miss' ? UI.cross : UI.tick}</span>` : '');
    el.innerHTML = n <= 12
      ? `<div class="stones">${S.qs.map((_, i) => `<span class="stone1 ${i === at ? 'now1' : ''}">${stone(i, i + 1)}${mark(S.marks[i])}</span>`).join('')}</div>${hopper}`
      : `<div class="mile"><div class="segs">${S.qs.map((_, i) => `<i class="${S.marks[i] === 'star' ? 'star1' : S.marks[i] || (i === at ? 'now1' : '')}"></i>`).join('')}</div>${hopper}</div><div class="checks">${[25, 50, 75, 100].map((p) => `<span style="left:${p === 100 ? 98 : p}%">${P.star((S.marks.length / n) * 100 >= p)}${p}%</span>`).join('')}</div>`;
    drawGhost();
    const h = el.querySelector('.hopper');
    if (from !== undefined && !calm.matches) {
      const w = h.parentElement.clientWidth, dx = ((spot(from) - spot(at)) / 100) * w;
      h.animate([{ transform: `translate(${dx}px,0) scale(1,.86)` }, { transform: `translate(${dx * 0.5}px,-46px) scale(.94,1.1)`, offset: 0.5 }, { transform: 'translate(0,0) scale(1.08,.88)', offset: 0.86 }, { transform: 'none' }], { duration: 520, easing: 'ease-in-out' });
    }
  };
  // In a race, the rival's face moves along the stones at the speed of their own run.
  const drawGhost = () => {
    const at = S.race && Riders.ghostAt(S.race, (Date.now() - S.began) / 1000), box = $('.stones'); if (at == null || !box) return;
    let g = $('#ghost'); if (!g) { g = document.createElement('div'); g.id = 'ghost'; g.setAttribute('aria-hidden', 'true'); g.innerHTML = Riders.rivalFace(S.race); $('#track').append(g); }
    g.style.left = `${spot(at)}%`;
  };
  setInterval(() => { if (S.view === 'play' && S.race) drawGhost(); }, 1000);
  const drawPills = () => { $('#pills').innerHTML = `${pills(yearOf())}${avatar()}`; };

  const confetti = (n, el) => {
    if (calm.matches) return;
    const box = document.getElementById('confetti'), r = el ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 3, width: 0, height: 0 }, x = r.left + r.width / 2, y = Math.min(innerHeight - 60, r.top + r.height / 2);
    for (let i = 0; i < n; i++) {
      const c = document.createElement('i'), a = Math.random() * Math.PI * 2, d = 70 + Math.random() * (n > 40 ? 320 : 170), dx = Math.cos(a) * d, dy = Math.sin(a) * d - 90;
      if (Riders.starry) c.className = 'starry';
      c.style.cssText = `left:${x}px;top:${y}px;background:${['#FFC53D', '#F26B5B', '#4A90E2', '#35B889', '#A98BE8', '#F48FB1'][i % 6]}`;
      box.append(c);
      c.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) rotate(${Math.random() * 500}deg)`, opacity: 1, offset: 0.55 }, { transform: `translate(${dx * 1.15}px,${dy + 220}px) rotate(${Math.random() * 900}deg)`, opacity: 0 }], { duration: 1100 + Math.random() * 600, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => c.remove();
    }
  };

  const hub = () => `${top('data-home', 'years', 'Years', streak())}${Riders.screen(S.view)}`;
  const trainer = () => `${top('data-home', 'years', 'Years', muteIcon())}${Trainer.screen()}`;
  const check = () => `${top('data-home', 'years', 'Years', muteIcon())}${StartingCheck.screen()}`;
  const sats = () => `${top('data-home', 'years', 'Years', muteIcon())}${SatsPrep.screen()}`;
  const mix = () => `${top('data-home', 'years', 'Years', muteIcon())}${DailyMix.screen()}`;
  const progress = () => `${top('data-home', 'years', 'Years', '')}${ParentProgress.screen()}`;
  const lesson = () => `${top(`data-topic="${S.topic}"`, 'the topic', 'Topic', muteIcon())}${ShortLessons.screen(S.lesson, { year: S.year, name: topicOf().name, maths, buddy: buddy() })}`;
  const show = (focus) => {
    app.innerHTML = { home, topics, picker, lesson, play, end, board: hub, races: hub, rewards: hub, trainer, check, sats, mix, progress }[S.view]();
    if (S.view === 'play') { drawPills(); drawTrack(); drawBoard(); }
    if (S.view === 'trainer') Trainer.fill(); else if (S.view === 'sats') SatsPrep.fill(); else if (RIDER[S.view]) Riders.fill(S.view);
    if (focus) { scrollTo(0, 0); $(S.view === 'play' ? '#board h2' : 'h1').focus({ preventScroll: true }); }
  };
  const go = (view, more = {}) => { if (['picker', 'lesson', 'play'].includes(view) && !more.race && !more.pit && !more.mix && LiveSettings.isOff(more.topic || S.topic)) view = 'topics'; Trainer.stop(); StartingCheck.stop(); SatsPrep.stop(); ParentProgress.stop(); S = { v: 2, view, year: S.year, topic: S.topic, level: S.level, ...more }; show(true); route(); };
  // These have their own addresses, so the back button and links work.
  const RIDER = { board: '#/leaderboard', races: '#/challenges', rewards: '#/rewards' }, HUB = { ...RIDER, trainer: '#/trainer', check: '#/starting-check', sats: '#/sats', mix: '#/daily-mix' }, hubAt = (hash) => Object.keys(HUB).find((v) => HUB[v] === hash && (!RIDER[v] || (Accounts.on && (v === 'rewards' || (v === 'races' ? Accounts.hasRaces : Accounts.hasBoard)))));
  const openHub = (v) => { go(v, { year: v === 'sats' ? 6 : S.year || Accounts.boardYear() }); if (v === 'trainer') Trainer.load(); };
  const address = () => (S.view === 'lesson' ? ShortLessons.address(S.topic) : HUB[S.view] || '');
  // Every screen is a step in the browser's history, so Back goes to the screen before and never straight out of the app. Each step keeps what it needs to open its screen again.
  // A round can't be opened again, so the next screen takes its step. The parents' progress page works the same way, because it asks for the PIN first.
  const ONCE = ['play', 'progress'];
  const step = () => { const { view, year, topic } = S; return ['play', 'end'].includes(view) ? { view: 'play' } : view === 'topics' ? { view, year } : ['picker', 'lesson'].includes(view) ? { view, year, topic } : { view }; };
  const sameStep = (a, b) => !!a && a.view === b.view && a.year === b.year && a.topic === b.topic;
  const route = () => {
    const at = history.state, now = step(), hash = address(), url = hash || location.pathname + location.search, here = location.hash === hash || (!hash && !hubAt(location.hash) && !ShortLessons.at(location.hash));
    if (here && sameStep(at, now) && !at.passing) return;
    // A link has already made a step of its own, and it only needs its details.
    try { history[(here && hash) || at?.passing || ONCE.includes(at?.view) ? 'replaceState' : 'pushState'](now, '', url); } catch {}
  };
  // The screens with a round of their own.
  const inside = () => ({ trainer: Trainer, check: StartingCheck, sats: SatsPrep })[S.view];
  // Back, forward, and links to an address. If a round would be lost, it stays on the screen while we ask, and then we take the step again.
  let leaving = false;
  const follow = () => {
    const [link, query] = location.hash.split('?');
    // Links in our emails and the home page's buttons open these. The address is cleared, so closing the dialog leaves it closed.
    const open = { '#/pit-stop': () => leave('Stop this round?', 'Start the Pit Stop', () => PitStop.open(() => { if (S.view !== 'play') startPit(); })), '#/grown-ups': openGrown, '#/privacy': () => document.getElementById('privacy').showModal(),
      '#/parent-progress': () => leave('Stop this round?', 'See progress', () => { if (!Accounts.openProgress()) openGrown(); }), '#/trainer/check': () => leave('Stop this round?', 'Open the trainer', () => { openHub('trainer'); Trainer.start(/calm=1/.test(query) ? 'mtc_calm' : 'mtc_check'); }) }[link];
    if (open) { try { history.replaceState({ ...step(), passing: true }, '', address() || location.pathname + location.search); } catch {} if (!document.querySelector('dialog[open]')) open(); return; }
    const lesson = ShortLessons.at(location.hash), hub = hubAt(location.hash), at = history.state;
    let same, yes, then;
    if (lesson) { same = S.view === 'lesson' && S.topic === lesson; yes = 'Open the lesson'; then = () => openLesson(lesson); }
    else if (hub) { same = S.view === hub; yes = { board: 'See the leaderboard', races: 'See the races', rewards: 'See the rewards', trainer: 'Open the trainer', check: 'Open the Starting Check', sats: 'Open SATs Prep', mix: 'Open the Daily Mix' }[hub]; then = () => openHub(hub); }
    else {
      const to = ['topics', 'picker'].includes(at?.view) ? at.view : 'home';
      same = at ? sameStep(at, step()) : S.view === 'home'; yes = { home: 'Back to years', topics: 'Back to topics', picker: 'Back to the topic' }[to]; then = () => go(to, to === 'home' ? {} : { year: at.year, topic: at.topic });
    }
    if (same) return;
    // The step of a round that is over, or of the parents' page: go past it.
    if (!lesson && !hub && ONCE.includes(at?.view)) return history.back();
    if (leaving) { leaving = false; return then(); }
    if (!risky()) return leave('', '', then);
    route(); leave('Stop this round?', yes, () => { leaving = true; history.back(); });
  };
  // The title takes the focus. Without that the browser picks the first button it finds, which can be far down the page.
  const openGrown = () => { Accounts.settings(); for (const d of grown.querySelectorAll('details')) d.open = false; grown.showModal(); document.getElementById('grownbody').scrollTop = 0; document.getElementById('growntitle').focus({ preventScroll: true }); };
  const openLesson = (id) => go('lesson', { year: YEARS.find((y) => y.topics.some((t) => t.id === id)).year, topic: id, lesson: ShortLessons.fresh(id) });
  const start = (level) => { if (Accounts.stopsPlay(level)) return; S.level = level; go('play', { level, i: 0, marks: [], phase: 'ask', wrong: [], entry: '', hint: false, usedHint: [], detour: SmartDetour.fresh(S.topic), brain: Accounts.puzzlesOn ? Brain.fresh() : null, began: Date.now(), qs: makeRound(topicOf(), level, { length: lengthOf(topicOf()) }) }); };
  // A Pit Stop is a short round of the exact questions that were missed. It may mix topics.
  const startPit = () => {
    const qs = PitStop.begin(); if (!qs) return go('home');
    go('play', { year: qs[0].year, topic: qs[0].topic, level: qs[0].level, i: 0, marks: [], phase: 'ask', wrong: [], entry: '', hint: false, usedHint: [], pit: true, began: Date.now(), qs });
  };
  // The Daily Mix (daily-mix.js) mixes topics, so it gives no topic stars. Its puzzles come after questions 5 and 10.
  const startMix = ({ year, level, qs }) => { go('play', { year, level, i: 0, marks: [], phase: 'ask', wrong: [], entry: '', hint: false, usedHint: [], mix: true, brain: Accounts.puzzlesOn ? Brain.fresh() : null, began: Date.now(), asked: Date.now(), qs }); Sound.play('hop'); };
  // A race is a normal round of 10, made from the race's own number so both riders get the same questions.
  const startRace = (race) => {
    const y = YEARS.find((x) => x.topics.some((t) => t.id === race.topic_slug)), level = Maths.LEVELS.indexOf(race.difficulty); if (!y) return;
    S.year = y.year; S.topic = race.topic_slug;
    go('play', { level, i: 0, marks: [], phase: 'ask', wrong: [], entry: '', hint: false, usedHint: [], race, began: Date.now(), qs: makeRound(topicOf(), level, { length: 'quick', rand: Riders.seeded(race.question_seed) }) });
  };
  // The question on the screen, also while looking back.
  const report = () => { const s = shown(), q = S.qs[s.i], topic = q.topic || S.topic; ReportQuestion.open({ q, topic, level: q.level ?? (inDetour() ? 0 : S.level), year: YEARS.find((y) => y.topics.some((t) => t.id === topic)).year, tries: s.wrong }); };
  const near = (el) => el?.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });

  // ---- Playing ----
  // A new answer to a missed question. Two wrong tries leave it missed, as in the round.
  const change = (given) => {
    const i = S.look, q = S.qs[i], { wrong } = S.redo, right = isRight(q, given); if (!/[^.−]/.test(given)) return;
    if (!right) wrong.push(given);
    if (right) { S.marks[i] = 'ok'; (S.fixed ||= []).push(i); S.redo = undefined; }
    else if (wrong.length > 1 || q.options?.length === 2) { S.tries[i] = wrong; S.redo = undefined; }
    else S.redo.entry = '';
    drawTrack(); drawBoard(); Sound.play(right ? 'right' : 'miss'); if (right) confetti(26, $('.opts .yes') || $('.entry'));
    (S.redo ? $('#board h2') : $('.fb .coral')).focus({ preventScroll: true }); near($('#say').firstElementChild);
  };
  const answer = (given) => {
    if (S.redo) return change(given);
    const q = S.qs[S.i];
    if (S.phase === 'done' || !/[^.−]/.test(given)) return;
    const right = isRight(q, given), first = S.phase === 'ask';
    if (right) { S.marks[S.i] = first ? 'star' : 'ok'; S.phase = 'done'; }
    // With two choices, a second try would give the answer away.
    else if (first && !(q.options && q.options.length === 2)) { S.phase = 'retry'; S.wrong.push(given); }
    else { S.marks[S.i] = 'miss'; S.wrong.push(given); S.phase = 'done'; S.how = undefined; }
    if (first) Progress.answered(q.topic || S.topic, q.skill, right);
    if (first && q.pair) Trainer.note(q.pair, right, Date.now() - S.asked);
    if (first && q.item) PitStop.answered(q, right);
    // Races are not practice, and a detour is already help, so a miss there is not kept.
    else if (first && !right && !S.race && !inDetour()) { const { topic = S.topic, level = S.level, from, weak, pair, ...plain } = q; PitStop.missed(plain, topic, level); }
    S.entry = '';
    drawTrack(); drawBoard();
    Sound.play(right ? 'right' : 'miss');
    if (right) confetti(26, $('.opts .yes') || $('.entry'));
    (S.phase === 'done' ? $('[data-next]') : $('#board h2')).focus({ preventScroll: true });
    // The explanation opens under the feedback, so both go to the top of the screen.
    if ($('#how')) $('#say').scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' }); else near($('#say').firstElementChild);
  };
  const key = (k) => {
    const q = S.qs[shown().i], at = S.redo || S;
    if (k === 'go') return answer(at.entry);
    if (k === 'del') at.entry = at.entry.slice(0, -1);
    else if (k === '−') { if (!q.minus) return; at.entry = at.entry.startsWith('−') ? at.entry.slice(1) : '−' + at.entry; }
    else if (at.entry.length < 9 && !(k === '.' && (!q.point || at.entry.includes('.')))) at.entry += k;
    document.getElementById('entry').textContent = at.entry;
  };
  // The Smart Detour (smart-detour.js). Its 3 questions take the place of the round's, which waits in S.detour.main. Races and Pit Stops have none.
  const detourBox = document.getElementById('detour'), READY = { phase: 'ask', wrong: [], entry: '', hint: false, how: undefined };
  const offerDetour = () => { SmartDetour.noteOffered(S.detour); detourBox.innerHTML = SmartDetour.modal(S.topic, buddy()); detourBox.showModal(); $$('h2').focus(); };
  const $$ = (s) => detourBox.querySelector(s);
  const redraw = () => { drawTrack(); drawBoard(); $('#board h2').focus({ preventScroll: true }); scrollTo(0, 0); };
  const takeDetour = () => {
    const { qs, i, marks, usedHint, tries, fixed } = S; detourBox.close(); SmartDetour.startDetour(S.detour); S.detour.main = { qs, i, marks, usedHint, tries, fixed };
    Object.assign(S, READY, { qs: SmartDetour.questions(S.topic), i: 0, marks: [], usedHint: [], tries: [], fixed: [], wrong: [] }); redraw(); Sound.play('hop');
  };
  // The clock moves on by the time spent away, so the detour never counts.
  const skipDetour = () => { detourBox.close(); S.began += SmartDetour.skipDetour(S.detour, Date.now()); $('#board h2').focus({ preventScroll: true }); };
  const endDetour = () => { S.began += SmartDetour.resumeMainQuiz(S.detour, Date.now()); Object.assign(S, READY, S.detour.main, { wrong: [] }); S.detour.main = null; redraw(); Sound.play('hop'); };
  detourBox.addEventListener('cancel', (e) => { e.preventDefault(); Sound.hush(); skipDetour(); });
  detourBox.addEventListener('click', (e) => { const d = e.target.closest('button')?.dataset.detour; if (d === 'say') return Sound.read($$('p').textContent, S.year); if (d) Sound.hush(); if (d === 'go') takeDetour(); if (d === 'skip') skipDetour(); });

  const next = () => {
    if (S.detour?.state === 'detour_active' && SmartDetour.registerDetourAnswer(S.detour) === 'detour_complete') { SmartDetour.noteDone(S.detour); redraw(); Sound.play('finish'); confetti(40); return; }
    // A puzzle comes first. Its Next button comes back here, and then the round goes on as usual.
    const slot = !inDetour() && Brain.slotAfter(S.brain, S.i, S.qs.length);
    if (slot) { Brain.open(S.brain, slot, S.year, Date.now()); redraw(); Sound.play('hop'); return; }
    if (S.i < S.qs.length - 1) {
      const from = S.i++; (S.tries ||= [])[from] = S.wrong;
      S.phase = 'ask'; S.wrong = []; S.entry = ''; S.hint = false; S.how = undefined; S.asked = Date.now();
      drawTrack(from); drawBoard(); Sound.play('hop');
      $('#board h2').focus({ preventScroll: true });
      scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
      if (S.detour?.state === 'main' && SmartDetour.registerMainAnswer(S.detour, S.marks[from] === 'miss', Date.now())) offerDetour();
      return;
    }
    if (S.pit) { S.view = 'end'; show(true); Sound.play('finish'); confetti(60); PitStop.finish(); return; }
    record();
    S.view = 'end'; show(true); Sound.play('finish'); confetti(90); if (S.mix) PitStop.finish();
  };
  // Saves a finished round. Only the maths questions make the score. The puzzles are sent apart from it, for the Bonus Stars.
  const record = () => {
    const first = S.marks.filter((m) => m === 'star').length, n = S.qs.length;
    if (S.mix) Progress.finishedMix(); else Progress.finished(S.topic, S.level, starsFor(first, n), Math.round((first / n) * 100));
    Accounts.finished({ topic: S.mix ? DailyMix.TOPIC : S.topic, level: S.level, right: first, total: n, hints: S.usedHint.length, detour: !!S.detour?.completed, brain: S.brain, race: S.race?.id, seconds: Math.max(1, Math.round((Date.now() - S.began) / 1000)) });
  };
  // The clock moves on by the time a puzzle took, as it does for a detour.
  const closePuzzle = () => { S.began += Brain.close(S.brain, Date.now()); };
  const pickPuzzle = (given) => {
    if (S.brain.picked !== null) return;
    const right = Brain.pick(S.brain, given); drawBoard(); Sound.play(right ? 'right' : 'hop'); if (right) confetti(26, $('.opts .yes'));
    $('[data-brain=next]').focus({ preventScroll: true }); near($('#say').firstElementChild);
  };
  const risky = () => (inside() ? !!inside().running : S.view === 'play' && !!(S.marks.length || inDetour()) && !S.pit && S.brain?.puzzle?.slot !== 'final');
  // Leaving part way through loses the round, so check first. A Pit Stop keeps every answer, so it can stop at any time.
  const leave = (text, yes, then) => {
    // At the last puzzle all the maths is done, so the round is saved, not lost.
    if (S.view === 'play' && S.brain?.puzzle?.slot === 'final') { closePuzzle(); record(); return then(); }
    if (!risky()) return then();
    document.getElementById('asktext').textContent = text;
    const b = document.getElementById('askyes'); b.textContent = yes; b.onclick = () => { ask.close(); then(); };
    if (!ask.open) ask.showModal();
  };

  const tapLesson = (what) => {
    if (what === 'say') return Sound.read(ShortLessons.words(S.lesson), S.year);
    const { top, sound, party, focus } = ShortLessons.act(S.lesson, what); show(top); if (sound) Sound.play(sound); if (party) confetti(26, $('.opts .yes'));
    if (focus) { $(focus).focus({ preventScroll: true }); near($('.lrow')); }
  };
  app.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (e.detail && 'key' in d) b.blur();
    if (!('say' in d) && !('key' in d) && !('hint' in d) && d.how !== 'say') Sound.hush();
    if (inside()?.click(b, e.detail > 0) || (S.view === 'progress' && ParentProgress.click(b)) || (S.view === 'mix' && DailyMix.click(b))) return;
    if (d.year) go('topics', { year: +d.year });
    else if ('home' in d) leave('Stop this round?', 'Back to years', () => go('home'));
    else if (d.lesson) tapLesson(d.lesson);
    else if ('topics' in d) leave('Stop this round?', 'Back to topics', () => go('topics'));
    else if (d.topic) go('picker', { topic: d.topic });
    else if (d.length) { Progress.length = d.length; show(); $(`[data-length="${d.length}"]`).focus(); }
    else if (d.level) start(+d.level);
    else if (d.swap) { if (+d.swap !== S.level) leave(`Start a new ${LEVEL[d.swap][0]} round?`, `Start ${LEVEL[d.swap][0]}`, () => start(+d.swap)); }
    else if (d.opt) answer(S.qs[shown().i].options[d.opt]);
    else if (d.key) key(d.key);
    else if (d.pick) pickPuzzle(S.brain.puzzle.options[d.pick]);
    else if (d.brain) { closePuzzle(); next(); }
    else if (d.look) lookTo(+d.look);
    else if ('redo' in d) startRedo();
    else if ('next' in d) next();
    else if (d.detour === 'back') endDetour();
    else if ('hint' in d) { S.hint = !S.hint; if (S.hint && !S.usedHint.includes(S.i)) S.usedHint.push(S.i); drawBoard(); near($('#hint')); $('[data-hint]').focus({ preventScroll: true }); }
    else if (d.how) tapHow(d.how);
    else if ('report' in d) report();
    else if ('pit' in d) startPit();
    else if ('say' in d) Sound.read((S.brain?.puzzle || S.qs[shown().i]).prompt, S.year);
    else if ('mute' in d) { Progress.muted = !Progress.muted; b.outerHTML = d.mute ? muteIcon() : muteButton(); $('[data-mute]').focus(); Sound.play('hop'); }
    else if ('grown' in d) openGrown();
    else if ('board' in d) openHub('board');
    else if (d.hub) openHub(d.hub);
    else if (d.go) location.hash = d.go;
    else if ('calm' in d) { Progress.calm = !Progress.calm; show(); $('[data-calm]').focus({ preventScroll: true }); }
  });
  addEventListener('keydown', (e) => {
    if (inside()) { if (!document.querySelector('dialog[open]') && !e.ctrlKey && !e.metaKey && !e.altKey) inside().key(e); return; }
    if (S.view === 'play' && inPuzzle() && /^[1-4]$/.test(e.key) && !document.querySelector('dialog[open]') && !e.ctrlKey && !e.metaKey && !e.altKey) return pickPuzzle(S.brain.puzzle.options[e.key - 1]);
    if (S.view !== 'play' || shown().phase === 'done' || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return;
    const q = S.qs[shown().i];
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
    Progress.clear(); Trainer.clear(); SatsPrep.clear(); settle(); wiped.textContent = 'All progress is cleared.';
    if (S.view === 'play') drawPills(); else show();
  });
  const privacy = document.getElementById('privacy');
  document.getElementById('privacyopen').addEventListener('click', () => privacy.showModal());
  document.getElementById('privacyclose').addEventListener('click', () => privacy.close());
  document.getElementById('askno').addEventListener('click', () => ask.close());
  document.getElementById('scenery').innerHTML = P.scenery;

  // If the page updates while a child is playing, carry on from the same question.
  const boot = (saved) => {
    if (saved?.v === 2 && saved.view) S = saved; show(); if (S.view === 'play' && S.detour?.state === 'detour_prompt') offerDetour();
    // An account can load at any moment, so only the screens without a round on them are drawn again.
    const refresh = () => { if (['home', 'topics', 'picker', ...Object.keys(HUB)].includes(S.view)) { const y = scrollY; show(); scrollTo(0, y); } else if (S.view === 'play') drawPills(); else if (S.view === 'end') Accounts.drawResult(); if (grown.open) Accounts.settings(); };
    Accounts.start({ progress: () => { go('progress', { year: S.year || Accounts.boardYear() }); ParentProgress.open(); }, year: () => S.year, playing: () => S.view === 'play', play: (level) => { if (level.again) { if (S.view === level.view) level.again(); } else if (['picker', 'lesson'].includes(S.view)) start(level); }, race: startRace, show: () => show(), confetti, render: refresh, refresh: () => { if (['home', 'topics', 'mix'].includes(S.view)) refresh(); } });
    try { history.replaceState(step(), '', location.href); } catch {} addEventListener('popstate', follow); addEventListener('hashchange', follow); follow();
  };
  Trainer.ui({ render: () => { if (S.view === 'trainer') show(); }, confetti, buddy: (cls) => fullPic(buddy(), cls) });
  StartingCheck.ui({ render: () => { if (S.view === 'check') show(); }, confetti, maths, year: () => S.year, buddy: (year, cls) => fullPic(getStageMascot(year), cls), buddyName: (year) => getStageMascot(year).name, openYear: (year) => go('topics', { year }), openTopic: (year, topic) => go('picker', { year, topic }) });
  DailyMix.ui({ render: () => { if (S.view === 'mix') show(); }, maths, year: () => S.year, buddy: (year, cls) => fullPic(getStageMascot(year), cls), play: startMix });
  SatsPrep.ui({ render: () => { if (S.view === 'sats') show(); }, confetti, maths, buddy: (cls) => fullPic(getStageMascot(6), cls), face: () => facePic(getStageMascot(6)), openTopic: (year, topic) => go('picker', { year, topic }) });
  ParentProgress.ui({ render: () => { if (S.view === 'progress') { const y = scrollY; show(); scrollTo(0, y); } }, maths });
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => S);
  hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
