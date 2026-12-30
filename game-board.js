// The home page's wooden game board: the planks down the side, the hanging sign, the three stages and the meadow behind them.
// The wood, the frames and most icons were cut from the picture Tabassum chose (2026-12-29). They are in board/ and icons/3d/.
(function () {
  const icon = (name) => `<img src="icons/3d/${name}" width="96" height="96" alt="" decoding="sync">`;
  // One plank. "how" is what goes in its tag, and a plank with nothing to open is not a button.
  const plank = (pic, words, how = '', cls = '') => { const tag = how.includes('data-') ? 'button' : 'span'; return `<${tag} class="plank ${cls}" ${how}>${icon(pic)}<span>${words}</span></${tag}>`; };
  const HUB = { rewards: 'gift.webp', board: 'cup.webp', races: 'flags.webp' };
  const sound = () => plank(Progress.muted ? 'sound-off.webp' : 'sound.webp', 'Volume', `data-mute="plank" aria-label="Mute sound" aria-pressed="${Progress.muted}"`);

  const planks = (days, stars) => {
    const me = Accounts.planks(), hub = Object.fromEntries(Riders.ways()), many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    return `<nav class="planks" aria-label="More to do">${[
      me.kid ? `<button class="plank who" data-acc="who" aria-label="${me.kid.name} is playing. Change child">${me.kid.face}<span>${me.kid.name}</span></button>` : me.addKid && plank('add-child.svg', 'Add a child', 'data-acc="addFirst"', 'who'),
      plank('flame.webp', `${days}-day streak`, Accounts.on ? `data-acc="streak" aria-label="${many(days, 'day')} in a row. Open the calendar"` : `role="img" aria-label="${many(days, 'day')} in a row"`, 'hot'),
      plank('star.webp', many(stars, 'star'), `role="img" aria-label="${many(stars, 'star')} in total"`, 'stony'),
      ...Object.keys(HUB).filter((k) => hub[k]).map((k) => plank(HUB[k], hub[k], `data-hub="${k}"`)),
      me.board && plank('cup.webp', 'Leaderboard', 'data-board'),
      window.Trainer && plank('times.webp', 'Times Tables &amp; MTC', 'data-go="#/trainer"', 'long'),
      window.SatsPrep && plank('pencil.webp', '<i>SATs</i> Prep (Y6)', 'data-go="#/sats" aria-label="SATs Prep, Year 6"'),
      window.DailyMix && plank('clock.svg', 'Daily 10-Min Mix', 'data-go="#/daily-mix"', 'long'),
      window.StartingCheck && plank('compass.svg', 'Starting Check', 'data-go="#/starting-check"'),
      sound(),
      plank('people.webp', 'Parent Centre', 'data-grown'),
    ].filter(Boolean).join('')}</nav>`;
  };

  const TOP = { frog: [581, 487], fox: [580, 500], owl: [576, 498] }, LOW = { frog: [581, 113], fox: [580, 119], owl: [576, 119] };
  const part = (id, name, [w, h], alt) => `<img src="board/${id}-${name}.webp" width="${w}" height="${h}" alt="${alt}">`;
  const stage = (m, i, cards) => `<section class="band ${m.id}" aria-labelledby="band${i}"><div class="beam">${part(m.id, 'top', TOP[m.id], m.name)}<h2 id="band${i}">Years ${i * 3 + 1}–${i * 3 + 3} • ${m.stageLabel}</h2></div><div class="years">${cards}</div>${part(m.id, 'low', LOW[m.id], '')}</section>`;
  const home = ({ days, stars, stages, card }) => {
    const corner = Accounts.corner();
    return `<div class="game"><h1 class="logo" tabindex="-1"><img src="brand/mathsride.webp" width="960" height="299" alt="MathsRide"></h1>${corner ? `<div class="me">${corner}</div>` : ''}${planks(days, stars)}
    <div class="field"><img class="sign" src="board/sign.webp" width="1050" height="276" alt="Pick your year and learn with your buddy!">${LiveSettings.banner(Accounts.kidYear)}${Accounts.banners()}
    <nav class="bands" aria-label="School years">${stages.map((m, i) => stage(m, i, [1, 2, 3].map((n) => card(i * 3 + n)).join(''))).join('')}</nav></div></div>`;
  };

  // ---- The meadow. It stays behind the home page only. ----
  const cloud = (cls) => `<svg class="puff ${cls}" viewBox="0 0 220 90"><defs><linearGradient id="puff-${cls}" x1="0" y1="0" x2="0" y2="1"><stop offset=".4" stop-color="#fff"/><stop offset="1" stop-color="#D3E9F5"/></linearGradient></defs><path d="M30 84a26 26 0 0 1 2-52 40 40 0 0 1 74-14 34 34 0 0 1 56 16 26 26 0 0 1 30 50Z" fill="url(#puff-${cls})"/></svg>`;
  const bird = (x, y, s, flip) => `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})"><path d="M-14 0q-10-14-26-13 8 10 20 17Z" fill="#6FA7C4"/><path d="M-20 4q16-12 32-4l9 3-8 4q-14 11-30 3l-14 3Z" fill="#7FB6D1"/><path d="M-4 1q2-18 18-24 2 16-8 26Z" fill="#94C6DD"/><circle cx="11" cy="3" r="1.600" fill="#2B4C63"/></g>`;
  const bush = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-60 30q-12-26 14-32 4-26 30-20 16-22 38-4 26-6 30 20 24 8 12 36Z" fill="${c}"/>`;
  const daisy = (x, y) => `<g transform="translate(${x} ${y})"><g fill="#fff">${[0, 72, 144, 216, 288].map((a) => `<ellipse rx="3.500" ry="6" cy="-6" transform="rotate(${a})"/>`).join('')}</g><circle r="3.500" fill="#FFC53D"/></g>`;
  const crate = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="#7A4A20" stroke-width="3" stroke-linejoin="round"><rect width="84" height="80" rx="4" fill="#C98C4F"/><path d="M12 25h60M12 41h60M12 56h60" stroke="#A66D36"/><path d="m14 58 48-44 9 9-48 44Z" fill="#DDA468"/><path d="M0 4q0-4 4-4h76q4 0 4 4v10H0ZM0 66h84v10q0 4-4 4H4q-4 0-4-4Z" fill="#DDA468"/><path d="M2 12h12v56H2ZM70 12h12v56H70Z" fill="#D2985B"/></g>`;
  const rock = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 50q-4-24 16-36 20-16 40-6 24 6 26 42Z" fill="#B9BFC4"/><path d="M16 14q20-16 40-6l-12 16-22 4Z" fill="#D5DADD"/><path d="M44 24 56 8q24 6 26 42H56Z" fill="#9BA3AA"/></g>`;
  const land = `<div class="land" aria-hidden="true">${['a', 'b', 'c', 'd'].map(cloud).join('')}
    <svg class="far" viewBox="0 0 1600 420" preserveAspectRatio="xMidYMin slice"><g fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M392 176h52M405 176q2 30-8 46M430 176q-3 30 8 45"/><path d="M1196 60v36M1178 78h36"/><path d="m846 196 26 26m0-26-26 26"/><path d="M1470 226h40"/><g fill="#fff" fill-opacity=".6"><circle cx="1490" cy="211" r="2"/><circle cx="1490" cy="241" r="2"/></g></g>${bird(590, 64, 0.8)}${bird(1310, 116, 1, 1)}${bird(1380, 78, 0.6, 1)}</svg>
    <svg class="near" viewBox="0 0 1600 420" preserveAspectRatio="xMidYMin slice"><defs><linearGradient id="hill1" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#C5E3B4"/><stop offset="1" stop-color="#A3D086"/></linearGradient><linearGradient id="hill2" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#B4DC8A"/><stop offset=".6" stop-color="#8CC45F"/><stop offset="1" stop-color="#74B04C"/></linearGradient></defs>
    <path d="M0 96q190-96 420-30t430-14 400 14 350-20v374H0Z" fill="#CFE8D2"/>${bush(70, 116, 1.1, '#A9D3AC')}${bush(560, 96, 0.8, '#B5DAB6')}${bush(1050, 92, 0.9, '#A9D3AC')}${bush(1540, 100, 1.1, '#A9D3AC')}
    <path d="M0 170q260-90 560-26t520-16 520 6v286H0Z" fill="url(#hill1)"/>${bush(20, 196, 1.3, '#86BE6D')}${bush(1590, 186, 1.4, '#86BE6D')}
    <path d="M0 262q300-70 700-20t900-30v208H0Z" fill="url(#hill2)"/>${crate(-28, 236, 1)}${crate(1512, 196, 1.15)}${crate(1466, 262, 0.8)}${rock(44, 292, 0.8)}${rock(1400, 296, 0.7)}${[[130, 330], [250, 372], [470, 300], [820, 340], [1130, 300], [1330, 372]].map((d) => daisy(...d)).join('')}</svg></div>`;

  window.GameBoard = { home, sound, land };
})();
