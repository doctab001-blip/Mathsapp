// Leagues, races, rewards and team goals. accounts.js starts this, and app.js shows its screens.
// Every number here is worked out in the database (supabase/migrations/005 and 006). This file only shows it.
(function () {
  const P = Pictures, UI = P.ui, $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), num = (n) => n.toLocaleString('en-GB'), many = (n, w) => `${num(n)} ${w}${n === 1 ? '' : 's'}`;
  const pic = (box, d, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 ${box} ${box}" aria-hidden="true">${d}</svg>`;
  const starD = P.starD, GOLD = 'fill="#FFC53D" stroke="#E9A400" stroke-width="1.500" stroke-linejoin="round"';
  const ICON = {
    shield: pic(24, '<path d="M12 2 21 5v7c0 5-4 8-9 10-5-2-9-5-9-10V5Z" fill="#2FA79C" stroke="#075953" stroke-width="1.500" stroke-linejoin="round"/><path d="M12 6v12M7 9l10 6M17 9 7 15" stroke="#fff" stroke-width="1.800" stroke-linecap="round"/>'),
    flag: pic(24, '<path d="M5 22V3" stroke="#1D3461" stroke-width="2.400" stroke-linecap="round"/><path d="M6 4h14l-3 5 3 5H6Z" fill="#fff" stroke="#1D3461" stroke-width="1.500" stroke-linejoin="round"/><path d="M6 4h4v3.300H6Zm8 0h5l-1.500 3.300H14Zm-4 3.300h4v3.300h-4Zm-4 3.400h4V14H6Zm8 0h4L19 14h-5Z" fill="#1D3461"/>'),
    gift: pic(24, '<path d="M4 11h16v10H4Z" fill="#D03E2B"/><path d="M3 7h18v5H3Z" fill="#F26B5B"/><path d="M10 7h4v14h-4Z" fill="#FFC53D"/><path d="M12 7C6 7 6 2 9 2c2 0 3 3 3 5Zm0 0c6 0 6-5 3-5-2 0-3 3-3 5Z" fill="none" stroke="#E9A400" stroke-width="2"/>'),
    trophy: pic(24, `<path d="M7 5H3c0 5 2 7 5 7M17 5h4c0 5-2 7-5 7" fill="none" stroke="#E9A400" stroke-width="2"/><path d="M6 3h12v6a6 6 0 0 1-12 0Z" ${GOLD}/><path d="M11 14h2v4h-2Z" fill="#E9A400"/><path d="M7 18h10v3H7Z" fill="#B87B2A"/>`),
    team: pic(24, '<circle cx="7" cy="8" r="3.500" fill="#4A90E2"/><circle cx="17" cy="8" r="3.500" fill="#F26B5B"/><path d="M1 20c0-9 12-9 12 0Z" fill="#4A90E2"/><path d="M11 20c0-9 12-9 12 0Z" fill="#F26B5B"/><circle cx="12" cy="10" r="3.500" fill="#FFC53D"/><path d="M5.500 22c0-10 13-10 13 0Z" fill="#FFC53D"/>'),
    lock: pic(24, '<path d="M8 11V7a4 4 0 0 1 8 0v4" fill="none" stroke="#5A6E8A" stroke-width="2.200"/><rect x="5" y="11" width="14" height="10" rx="3" fill="#5A6E8A"/>'),
  };
  // One picture for each reward. Locked ones are shown as a grey shape by the style sheet.
  const PRIZE = {
    racing_goggles: '<path d="M4 26h56" stroke="#075953" stroke-width="8"/><circle cx="20" cy="32" r="14" fill="#BFE6F7" stroke="#0B7A75" stroke-width="5"/><circle cx="44" cy="32" r="14" fill="#BFE6F7" stroke="#0B7A75" stroke-width="5"/><path d="m13 32 8-8M37 32l8-8" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
    neon_space_track: `<rect x="4" y="8" width="56" height="48" rx="12" fill="#1D3461"/><path d="M10 50C22 50 18 30 32 30S44 14 56 14" fill="none" stroke="#35E0CF" stroke-width="6" stroke-linecap="round"/><path d="M10 50C22 50 18 30 32 30S44 14 56 14" fill="none" stroke="#fff" stroke-width="1.500" stroke-dasharray="4 5"/><path d="${starD(18, 20, 6)}${starD(48, 42, 5)}" fill="#FFC53D"/>`,
    fraction_flyer: '<path d="M6 34c8-14 16-10 20-2M58 34c-8-14-16-10-20-2" fill="#D3E8FB" stroke="#4A90E2" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="32" r="18" fill="#fff" stroke="#1D3461" stroke-width="3"/><path d="M24 32h16" stroke="#1D3461" stroke-width="3" stroke-linecap="round"/><g font-family="Fredoka" font-weight="700" font-size="14" fill="#0B7A75" text-anchor="middle"><text x="32" y="28">3</text><text x="32" y="46">4</text></g>',
    starburst_celebration: `<g stroke-width="5" stroke-linecap="round"><path d="M32 6v8M32 50v8" stroke="#F26B5B"/><path d="M6 32h8M50 32h8" stroke="#4A90E2"/><path d="m14 14 6 6M44 44l6 6" stroke="#35B889"/><path d="m50 14-6 6M20 44l-6 6" stroke="#A98BE8"/></g><path d="${starD(32, 33, 15)}" ${GOLD}/>`,
    lucky_rider_chest: '<path d="M8 28c0-12 7-16 14-16h20c7 0 14 4 14 16Z" fill="#C98A3A"/><path d="M8 30h48v22H8Z" fill="#B87B2A"/><path d="M8 27h48v5H8Z" fill="#FFC53D"/><rect x="26" y="25" width="12" height="13" rx="3" fill="#FFE08A" stroke="#E9A400" stroke-width="2"/>',
    race_champion: `<path d="M18 14H6c0 14 6 20 14 20M46 14h12c0 14-6 20-14 20" fill="none" stroke="#E9A400" stroke-width="5"/><path d="M16 8h32v17a16 16 0 0 1-32 0Z" ${GOLD}/><path d="M29 40h6v9h-6Z" fill="#E9A400"/><path d="M19 48h26v9H19Z" fill="#B87B2A"/><path d="${starD(32, 23, 9)}" fill="#fff"/>`,
    golden_edition: `<circle cx="32" cy="32" r="26" ${GOLD}/><circle cx="32" cy="32" r="20" fill="#FFE08A"/><path d="${starD(32, 33, 15)}" fill="#E9A400"/>`,
    gift: '<path d="M8 30h48v26H8Z" fill="#D03E2B"/><path d="M5 20h54v12H5Z" fill="#F26B5B"/><path d="M27 20h10v36H27Z" fill="#FFC53D"/><path d="M32 20C16 20 16 6 24 6c5 0 8 8 8 14Zm0 0c16 0 16-14 8-14-5 0-8 8-8 14Z" fill="none" stroke="#E9A400" stroke-width="5"/>',
  };
  const prize = (slug) => pic(64, PRIZE[slug] || PRIZE.gift, 'prize');
  const STICKER = {
    good_race: ['Good Race!', '<path d="M14 58V8" stroke="#1D3461" stroke-width="6" stroke-linecap="round"/><path d="M16 10h38l-8 13 8 13H16Z" fill="#fff" stroke="#1D3461" stroke-width="4" stroke-linejoin="round"/><path d="M18 12h11v8H18Zm20 0h11l-5 8h-6Zm-9 8h9v8h-9Zm-11 8h11v7H18Zm20 0h8l4 7H38Z" fill="#1D3461"/>'],
    rematch: ['Rematch?', '<g fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"><path d="M14 28a19 19 0 0 1 34-7M50 36a19 19 0 0 1-34 7"/></g><path d="M52 8v18H34ZM12 56V38h18Z" fill="#fff"/>'],
    whoa_fast: ['Whoa, fast!', '<path d="M36 4 12 36h16l-6 24 30-36H34Z" fill="#FFE08A" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>'],
    high_five: ['High Five!', '<path d="M20 36V16a4 4 0 0 1 8 0v12-18a4 4 0 0 1 8 0v18-14a4 4 0 0 1 8 0v24c0 12-5 20-15 20-8 0-12-6-19-19-3-6 4-9 7-4Z" fill="#FFD9B8" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>'],
  };
  const sticker = (slug) => pic(64, STICKER[slug][1], 'stk');

  // A buddy's face with what the rider is wearing.
  const MASCOT = { hop_frog: 'frog', felix_fox: 'fox', ollie_owl: 'owl' }, EYES = { frog: [83, 92, 222, 82, 45], fox: [87, 187, 184, 193, 36], owl: [102, 147, 222, 147, 52] };
  const goggles = (m) => { const [a, b, c, d, r] = EYES[m]; return `<svg class="goggles" viewBox="0 0 300 300" aria-hidden="true"><path d="M0 ${b}L${a} ${b}L${c} ${d}L300 ${d}" fill="none" stroke="#075953" stroke-width="18"/><g fill="#BFE6F766" stroke="#0B7A75" stroke-width="15"><circle cx="${a}" cy="${b}" r="${r}"/><circle cx="${c}" cy="${d}" r="${r}"/></g></svg>`; };
  const SKINS = { racing_goggles: 'gog', golden_edition: 'golden', lucky_rider_chest: 'lucky' };
  const rider1 = (r, cls = '') => { const m = MASCOT[r.active_mascot] || 'frog'; return `<span class="rider ${SKINS[r.equipped_skin] || ''} ${cls}"><img src="mascots/${m}-face.webp" width="144" height="144" alt="">${r.equipped_skin === 'racing_goggles' ? goggles(m) : ''}</span>`; };
  // Bots are called TurboTurtle_Bot_Y3 in the database. Children see TurboTurtle.
  const nameOf = (r) => esc(r.display_handle.replace(/_Bot_Y\d$/, '')), BOT = '<em class="botpill">Bot Rival</em>';

  let api = null, me = null, meFor = null, league = true, level = 1, timer = 0;
  const cloud = () => api.cloud(), kid = () => api.kid(), ready = () => !!(api && cloud()?.rider && kid() && me && meFor === kid().id);
  // The Monday (UTC) that started this week, as the database writes it.
  const week = () => { const d = new Date(); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
  const left = () => {
    const m = Math.max(1, Math.ceil((new Date(`${week()}T00:00:00Z`).getTime() + 7 * 864e5 - Date.now()) / 6e4)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
    return [d && many(d, 'day'), h && many(h, 'hour'), !d && m % 60 && many(m % 60, 'minute')].filter(Boolean).join(' ');
  };
  const topicOf = (slug) => { for (const y of Maths.YEARS) for (const t of y.topics) if (t.id === slug) return { year: y.year, name: t.name[0].toUpperCase() + t.name.slice(1) }; return { year: 1, name: 'Mystery topic' }; };
  const clock = (s) => (s == null ? '' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);

  // What the child is wearing changes the page a little: a neon track, a golden buddy, star confetti.
  const dress = () => { const c = document.body.classList; c.toggle('neon', ready() && me.equipped_track === 'neon_space_track'); c.toggle('goldbuddy', ready() && me.equipped_skin === 'golden_edition'); };
  // Reads the child's rider. Until it is here, and if it cannot be read, the new screens stay hidden.
  const load = async () => {
    const k = kid(); if (!k || !cloud()?.rider) { me = null; meFor = null; dress(); return; }
    try { const r = await cloud().rider(k.id); if (kid()?.id !== k.id) return; me = r; meFor = k.id; } catch (e) { console.warn('No rider yet', e.message); if (meFor !== k.id) me = null; }
    dress(); api.render();
  };

  // ---- The way in, on the topic screen. On the home page they are planks (game-board.js). ----
  const TABS = () => [...(api.hasBoard ? [['board', 'League', ICON.trophy]] : []), ...(api.hasRaces ? [['races', 'Races', ICON.flag]] : []), ['rewards', 'Rewards', ICON.gift]];
  const strip = () => {
    const all = ready() ? TABS().map(([k, name, ico]) => `<button class="chip" data-hub="${k}">${ico}<span>${name}</span></button>`) : [];
    return all.length ? `<nav class="accbar hubbar" data-n="${all.length}" aria-label="More to do">${all.join('')}</nav>` : '';
  };
  const tabs = (now) => `<nav class="hubtabs switch" aria-label="League, races and rewards">${TABS().map(([k, name, ico]) => `<button data-hub="${k}" aria-pressed="${k === now}">${ico} ${name}</button>`).join('')}</nav>`;
  const pick = (label, list) => `<div class="switch" role="group" aria-label="${label}">${list.map(([k, name, now]) => `<button data-rd="${k}" aria-pressed="${now}">${name}</button>`).join('')}</div>`;
  const levels = () => pick('How hard', [['level0', 'Easy', level === 0], ['level1', 'Medium', level === 1], ['level2', 'Hard', level === 2]]);
  const shields = () => `<span class="chip shield" role="img" aria-label="${kid().streak_freezes} of 2 Streak Shields. A shield saves your streak if you miss a day">${ICON.shield}<span>Streak Shields: ${kid().streak_freezes}/2</span></span>`;
  const starChip = () => `<span class="chip gold">${P.star()}<span>${many(me.total_stars, 'Reward Star')}</span></span>`;

  // ---- Screens ----
  const screen = (view) => {
    if (!ready()) return view === 'board' && api.hasBoard ? api.oldBoard() : `<div class="wrap hub"><div class="title"><h1 tabindex="-1">${view === 'races' ? 'Races' : 'Rewards'}</h1></div>${kid() ? '<p class="note">Just a moment…</p>' : api.invite()}</div>`;
    if (view === 'board') {
      const scope = pick('Which board', [['mine', 'My League', league], ['everyone', 'Everyone', !league]]);
      if (!league) return `<div class="wrap hubtop">${tabs(view)}${scope}</div>${api.oldBoard()}`;
      return `<div class="wrap hub">${tabs(view)}${scope}<div class="title"><h1 tabindex="-1">Year ${me.year_level} League</h1></div><div class="hubpills">${shields()}<span class="chip">New week in <span id="weekleft">${left()}</span></span></div><div id="hub" aria-live="polite"><p class="note">Getting your league…</p></div></div>`;
    }
    if (view === 'races') return `<div class="wrap hub">${tabs(view)}<div class="title"><h1 tabindex="-1">Races</h1><p>10 questions each. Most right answers wins, and speed only settles a tie.</p></div>
      ${levels()}<div class="racepick"><section class="card"><h2>Quick Match</h2><p>${kid().on_leaderboard ? 'Race a rider in your year, or a bot if nobody is waiting.' : 'Race a friendly bot from your year.'}</p><button class="btn coral" data-rd="quick">${ICON.flag} Quick Match (Same Year)</button></section>
      <section class="card"><h2>Play with a Friend</h2><p>Make a code and tell your friend, or type theirs.</p><button class="btn teal" data-rd="room">Make a code</button><form data-rdform="join"><label for="roomcode" class="sr">Your friend’s code</label><input id="roomcode" name="code" required minlength="6" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="CODE" pattern="[A-Za-z0-9]{6}"><button class="btn quiet">Join</button></form></section></div>
      <p class="oops" id="raceoops" role="alert"></p><div id="hub"><p class="note">Getting your races…</p></div></div>`;
    return `<div class="wrap hub">${tabs(view)}<div class="title"><h1 tabindex="-1">Rewards</h1><p>Every right answer is 1 Reward Star. A perfect round gives 5 more.</p></div><div class="hubpills">${starChip()}<span class="chip">${UI.flame}<span>${many(kid().current_streak, 'day')} in a row</span></span>${api.hasRaces ? `<span class="chip">${ICON.trophy}<span>${many(me.total_trophies, 'race')} won</span></span>` : ''}</div><div id="hub"><p class="note">Getting your rewards…</p></div></div>`;
  };

  let turn = 0;
  const fill = async (view) => {
    clearInterval(timer);
    if (view === 'board') timer = setInterval(() => { const w = $('#weekleft'); if (w) w.textContent = left(); else clearInterval(timer); }, 15000);
    if (view === 'board' && (!ready() || !league)) return api.loadOldBoard();
    if (!ready()) return;
    const t = ++turn, k = kid().id, here = () => t === turn && $('#hub') && kid()?.id === k;
    try {
      if (view === 'board') { const [rows, goals] = await Promise.all([cloud().league(k, week()), cloud().goals(me.year_level, week())]); if (here()) $('#hub').innerHTML = leagueView(rows, goals); }
      else if (view === 'races') { const [races, goals] = await Promise.all([cloud().races(k), cloud().goals(me.year_level, week())]); if (here()) { api.races = races; $('#hub').innerHTML = goalCard(goals) + racesView(races); } }
      else { const r = await cloud().rewards(k); if (here()) $('#hub').innerHTML = rewardsView(r); }
    } catch (e) { if (here()) $('#hub').innerHTML = `<p class="note">${explain(e)}</p><button class="btn quiet again" data-rd="again">Try again</button>`; }
    api.view = view;
  };
  const explain = (e) => ({ room_not_found: 'We could not find that code. Check it with your friend.', room_full: 'Two riders are already in that race.', too_many_rooms: 'You have 10 codes waiting already. Play or share those first.' }[e.message] || api.explain(e));

  // ---- Team goal ----
  let goalTab = 'year', goalsNow = null;
  const goalCard = (goals) => {
    goalsNow = goals; const g = goalTab === 'family' && goals.family ? goals.family : goals.year || goals.family; if (!g) return '';
    const done = g.status === 'completed', now = Math.min(g.current_questions, g.target_questions);
    return `<section class="card goal" id="goal"><header>${ICON.team}<h2>${g.scope === 'family_vault' ? 'Family Vault' : `Year ${g.year_level} team goal`}</h2>${goals.family && goals.year ? pick('Which goal', [['goalyear', 'My Year', g === goals.year], ['goalfamily', 'My Family', g === goals.family]]) : ''}</header>
      <p>${esc(g.title)}</p><div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="${g.target_questions}" aria-valuenow="${now}" aria-label="${esc(g.title)}"><i style="width:${(now / g.target_questions) * 100}%"></i></div><p class="tally"><b>${num(now)} / ${num(g.target_questions)}</b> questions${done ? ` <em class="done">${P.star()} ${g.scope === 'family_vault' ? 'You did it together!' : 'Bonus Sticker unlocked!'}</em>` : ''}</p></section>`;
  };

  // ---- League ----
  // Prize places count real riders only. A bot keeps its spot in the list, with no place number.
  const leagueView = (rows, goals) => {
    const real = rows.filter((r) => !r.is_bot), place = (r) => 1 + real.filter((o) => o.weekly_xp > r.weekly_xp).length, mine = real.find((r) => r.display_handle === me.display_handle);
    const xp = (r) => `<span class="pts">${num(r.weekly_xp)} XP</span>`, isMe = (r) => r === mine, title = (r) => (r.equipped_title && !r.is_bot && r.equipped_title !== 'Rookie Rider' ? `<small>${esc(r.equipped_title)}</small>` : '');
    const ahead = mine && real.filter((r) => r.weekly_xp > mine.weekly_xp).pop();
    const off = !kid().on_leaderboard ? `<p class="note">Only your family can see you here. A grown-up can let you join a league with other riders. <button class="link" data-acc="edit" data-id="${kid().id}">Change</button></p>` : '';
    if (!mine) return `${goalCard(goals)}<div class="empty"><img src="mascots/${MASCOT[me.active_mascot]}.webp" height="150" alt=""><p>Play a round to join this week’s league!</p></div>${off}`;
    return `${goalCard(goals)}<ol class="podium">${real.slice(0, 3).map((r, i) => `<li class="p${i + 1} medal${Math.min(place(r), 3)} ${isMe(r) ? 'mine' : ''}">${rider1(r, 'big')}<b>${nameOf(r)}</b>${title(r)}${xp(r)}<span class="step"><span class="sr">Place </span>${place(r)}</span></li>`).join('')}</ol>
      <ol class="rows">${rows.map((r) => `<li class="${isMe(r) ? 'mine' : ''} ${r.is_bot ? 'bot' : ''}"><b class="pl">${r.is_bot ? '<span class="sr">No place</span>–' : place(r)}</b>${rider1(r)}<span class="nm">${nameOf(r)}${isMe(r) ? ' <i>You</i>' : ''}${r.is_bot ? ` ${BOT}` : ''}${title(r)}</span>${xp(r)}</li>`).join('')}</ol>${off}
      <p class="note">Up to 20 riders share a league. Bots are here for fun and never take a prize place.</p>
      <div class="myplace"><b>#${place(mine)}</b><span>You have ${num(mine.weekly_xp)} XP</span><strong>${ahead ? `${num(ahead.weekly_xp - mine.weekly_xp + 1)} XP to pass ${nameOf(ahead)}` : real.length > 1 ? 'You are at the top!' : 'First one here this week!'}</strong></div>`;
  };

  // ---- Races ----
  const LEVEL = ['Easy', 'Medium', 'Hard'], SAY = { won: 'You won!', lost: 'Not this time', draw: 'It’s a draw!', waiting: 'Waiting for your rival' };
  const versus = (c) => {
    const side = (r, name, score, time, more = '') => `<div>${r ? rider1(r) : `<span class="rider ask">?</span>`}<b>${name}</b>${more}<span class="score">${score == null ? '–' : `${score}/10`}</span><small>${score == null ? 'Not raced yet' : clock(time)}</small></div>`;
    return `<div class="versus">${side(me, 'You', c.my_score, c.my_time_sec)}<span class="vs">vs</span>${side(c.rival, c.rival ? nameOf(c.rival) : 'Your friend', c.rival_score, c.rival_time_sec, c.is_bot_opponent ? BOT : '')}</div>`;
  };
  const stickers = (c) => (c.status !== 'completed' ? '' : `${c.rival_reaction ? `<p class="theirs">${sticker(c.rival_reaction)} ${nameOf(c.rival)} says “${STICKER[c.rival_reaction][0]}”</p>` : ''}<div class="stickers" role="group" aria-label="Send a sticker">${Object.entries(STICKER).map(([k, [name]]) => `<button class="s-${k}" data-rd="react" data-race="${c.id}" data-sticker="${k}" aria-pressed="${c.my_reaction === k}">${sticker(k)}<span>${name}</span></button>`).join('')}</div>`);
  const raceCard = (c) => {
    const t = topicOf(c.topic_slug), can = c.my_score == null && c.status !== 'expired', over = c.status === 'completed';
    return `<li class="card race ${over ? c.outcome : ''}"><header><b>${over ? SAY[c.outcome] : c.status === 'expired' ? 'Out of time' : can ? 'Your turn!' : SAY.waiting}</b><small>${esc(t.name)} · ${LEVEL[Maths.LEVELS.indexOf(c.difficulty)]}</small></header>${versus(c)}${c.room_code && !c.rival ? `<p class="code">Code <b>${c.room_code}</b></p>` : ''}${can ? `<button class="btn coral" data-rd="go" data-race="${c.id}">Race now ${UI.next}</button>` : ''}${stickers(c)}</li>`;
  };
  const racesView = (all) => {
    const on = all.filter((c) => c.status === 'open' || c.status === 'pending_opponent').filter((c) => c.my_score == null || c.room_code || c.rival), done = all.filter((c) => c.status === 'completed');
    return `${on.length ? `<h2 class="hubhead">Active races</h2><ul class="races">${on.map(raceCard).join('')}</ul>` : ''}${done.length ? `<h2 class="hubhead">Finished races</h2><ul class="races">${done.slice(0, 12).map(raceCard).join('')}</ul>` : ''}${!on.length && !done.length ? '<p class="note">No races yet. Tap Quick Match to start one!</p>' : ''}`;
  };
  // Shows who the rival is before the race begins.
  const meet = (c) => {
    const t = topicOf(c.topic_slug); ask = c;
    api.open(c.rival ? 'Your rival is ready!' : 'Your race is ready!', `${c.rival ? `<div class="meet">${rider1(c.rival, 'big')}<b>${nameOf(c.rival)}</b>${c.is_bot_opponent ? BOT : ''}</div>` : `<p>Tell your friend this code. It works for 7 days.</p><p class="code big"><b>${c.room_code}</b></p>`}
      <p>${esc(t.name)} · ${LEVEL[Maths.LEVELS.indexOf(c.difficulty)]} · 10 questions. You both get the same ones.</p><div class="row"><button class="btn coral" data-rd="start">Start race ${UI.next}</button><button class="btn quiet" data-acc="close">Later</button></div>`, 'racemeet');
  };
  let ask = null;
  // The app's game calls this for the race it is playing: how far the rival had got after this many seconds.
  const ghostAt = (c, seconds) => (c.rival_time_sec ? Math.min(9, Math.floor((seconds / c.rival_time_sec) * 10)) : null);
  // The same number always gives the same list of random numbers, so both riders get the same questions.
  const seeded = (n) => () => { n = (n + 0x6d2b79f5) | 0; let x = Math.imul(n ^ (n >>> 15), 1 | n); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };

  // ---- Rewards ----
  const KIND = { accessory: 'Accessory', track_theme: 'Track theme', title: 'Title', confetti: 'Confetti', mascot_skin: 'Buddy look' };
  const NEED = { stars: ['Reward Star', () => me.total_stars], streak: ['day', () => kid().current_streak], challenges_won: ['race won', () => me.total_trophies] };
  const need = (unit, n) => (unit === 'challenges_won' ? `${n} ${n === 1 ? 'race' : 'races'} won` : unit === 'streak' ? `${n}-day streak` : many(n, 'Reward Star'));
  const wearing = (r) => (r.category === 'title' ? me.equipped_title === r.name : [me.equipped_skin, me.equipped_track, me.equipped_confetti].includes(r.slug));
  const equipButton = (r) => `<button class="btn ${wearing(r) ? 'teal' : 'quiet'}" data-rd="equip" data-reward="${r.id}" aria-pressed="${wearing(r)}">${wearing(r) ? `${UI.tick} Equipped` : 'Equip'}</button>`;
  let shelf = null;
  const rewardsView = (r) => {
    shelf = r;
    const bar = (now, target) => `<div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="${target}" aria-valuenow="${Math.min(now, target)}"><i style="width:${Math.min(100, (now / target) * 100)}%"></i></div>`;
    const list = [...r.catalog.filter((x) => api.hasRaces || x.won || x.unlock_type !== 'challenges_won').map((x) => ({ x, unit: x.unlock_type, target: x.threshold, won: x.won })), ...r.own.map((x) => ({ x, own: true, unit: 'stars', target: x.star_threshold, won: x.status !== 'active' }))];
    const near = (a) => a.target - NEED[a.unit][1](), order = [...list].sort((a, b) => b.won - a.won || (a.unit === 'stars' ? 0 : 1) - (b.unit === 'stars' ? 0 : 1) || a.target - b.target || near(a) - near(b));
    return `<ol class="shelf">${order.map(({ x, own, unit, target, won }) => { const now = NEED[unit][1](); return `<li class="card ${won ? 'won' : 'locked'} ${own ? 'own' : ''}">${prize(own ? 'gift' : x.slug)}<div><b>${esc(own ? x.title : x.name)}</b><small>${own ? `${ICON.gift} From your grown-up` : KIND[x.category]} · ${need(unit, target)}</small>
      ${won ? own ? `<p class="got1">${x.status === 'redeemed' ? 'Enjoyed!' : 'You earned it! Tell your grown-up.'}</p>` : '' : `${bar(now, target)}<p class="tally"><b>${num(Math.min(now, target))} / ${num(target)}</b></p>`}</div>${won && !own ? equipButton(x) : ''}${won ? '' : `<span class="locked1">${ICON.lock}<span class="sr">Locked</span></span>`}</li>`; }).join('')}</ol>`;
  };

  // ---- The finish screen ----
  const ring = (p) => {
    const share = Math.min(1, p.current / p.target), c = 2 * Math.PI * 42, more = p.target - p.current, unit = p.unit === 'streak' ? `more ${more === 1 ? 'day' : 'days'} in a row` : p.unit === 'challenges_won' ? `more race ${more === 1 ? 'win' : 'wins'}` : `more Reward ${more === 1 ? 'Star' : 'Stars'}`;
    return `<div class="ring"><svg viewBox="0 0 100 100" role="img" aria-label="${p.current} of ${p.target}"><circle cx="50" cy="50" r="42" fill="none" stroke="#DCEBEC" stroke-width="11"/><circle class="arc" cx="50" cy="50" r="42" fill="none" stroke="#0B7A75" stroke-width="11" stroke-linecap="round" stroke-dasharray="${c}" style="--from:${c};stroke-dashoffset:${c * (1 - share)}" transform="rotate(-90 50 50)"/><text x="50" y="48" text-anchor="middle">${num(p.current)}</text><text class="of" x="50" y="66" text-anchor="middle">of ${num(p.target)}</text></svg><p>${p.is_parent_reward ? ICON.gift : ''}<b>${num(more)} ${unit}</b> to unlock ${esc(p.name)}!</p></div>`;
  };
  const showable = (p) => p && (api.hasRaces || p.unit !== 'challenges_won');
  // What the round gave, under the XP. m is the "more" from cloud.js.
  const result = (m) => {
    if (!m) return '';
    const c = m.challenge_result;
    return `${m.earned_stars ? `<p class="xp stars1">${P.star()}<strong>+${m.earned_stars}</strong><span>Reward ${m.earned_stars === 1 ? 'Star' : 'Stars'}</span></p>` : ''}${c ? (c.outcome === 'not_counted' ? '<p class="xp wait">This race was already over, so only your XP counts.</p>' : `<section class="card race now ${c.outcome}"><header><b>${SAY[c.outcome]}</b>${c.outcome === 'won' ? `<span class="tro">${ICON.trophy} +1</span>` : ''}</header>${versus(c)}${stickers(c)}</section>`) : ''}
      ${showable(m.next_reward_preview) ? ring(m.next_reward_preview) : ''}`;
  };
  const cheer = document.createElement('dialog'); cheer.id = 'cheer'; cheer.setAttribute('aria-labelledby', 'cheertitle');
  // Opens by itself when a round unlocked something.
  const celebrate = (m) => {
    const got = m.newly_unlocked_rewards, own = m.newly_earned_parent_rewards;
    if (!got.length && !own.length) return;
    cheer.innerHTML = `<h2 id="cheertitle" tabindex="-1">${got.length + own.length > 1 ? 'New rewards!' : 'New reward!'}</h2><ul>${got.map((r) => `<li>${prize(r.slug)}<b>${esc(r.name)}</b><small>${KIND[r.category]}</small>${equipButton(r)}</li>`).join('')}${own.map((r) => `<li>${prize('gift')}<b>${esc(r.title)}</b><small>You earned it! Tell your grown-up.</small></li>`).join('')}</ul><button class="btn coral" data-rd="cheered">Hooray!</button>`;
    if (document.querySelector('dialog[open]')) return;
    cheer.showModal(); $('#cheertitle', cheer).focus(); api.confetti(90);
  };
  // accounts.js calls this when the server has counted a round.
  const settled = (id, m, isLast) => {
    if (me && meFor === id) { me = { ...me, total_stars: m.new_total_stars, total_trophies: me.total_trophies + (m.challenge_result?.outcome === 'won' ? 1 : 0) }; }
    if (isLast && !m.repeat) celebrate(m);
  };

  // ---- For grown-ups ----
  const DISCLAIMER = 'Custom rewards are managed and fulfilled by parents—not MathsRide.';
  const settings = async (el) => {
    if (!el || !cloud()?.rider) return;
    const kids = api.kids(); if (!kids.length) return;
    let all, goals; try { [all, goals] = await Promise.all([Promise.all(kids.map(async (k) => ({ k, r: await cloud().rider(k.id), own: (await cloud().rewards(k.id)).own }))), cloud().goals(kids[0].year_group, week())]); } catch (e) { console.warn('Rewards settings', e.message); return; }
    if (!el.isConnected) return;
    const f = goals.family, state = (w) => (w.status === 'earned' ? `<button class="btn teal" data-rd="redeem" data-id="${w.id}">Mark as Redeemed</button>` : w.status === 'redeemed' ? '<em>Redeemed</em>' : `<button class="link danger" data-rd="unreward" data-id="${w.id}">Remove</button>`);
    el.innerHTML = `<section class="gcard"><h3>${ICON.gift}${api.hasRaces ? 'Races and rewards' : 'Rewards'}</h3>${all.map(({ k, r, own }) => `<section class="kidset"><h4>${esc(k.display_name)} <small>${many(r.total_stars, 'Reward Star')}${api.hasBoard ? ` · ${api.hasRaces ? 'races' : 'rides'} as ${esc(r.display_handle)}` : ''}</small></h4>
        ${api.hasRaces ? `<label class="check"><input type="checkbox" data-rdpref="${k.id}" ${r.notifications_enabled ? 'checked' : ''}><span><b>Race news</b> <small>When a rival finishes a race. It shows under the bell, and on devices where you turned notifications on. Never sent after 8:00 PM.</small></span></label>` : ''}
        ${own.length ? `<ul class="ownlist">${own.map((w) => `<li class="${w.status}">${ICON.gift}<span><b>${esc(w.title)}</b><small>${many(w.star_threshold, 'Reward Star')}${w.status === 'earned' ? ' · Earned!' : ''}</small></span>${state(w)}</li>`).join('')}</ul>` : ''}
        <div class="row">${[300, 1000].map((n) => `<button class="btn quiet" data-rd="certificate" data-id="${k.id}" data-n="${n}" data-has="${r.total_stars}">${num(n)}-star certificate</button>`).join('')}</div></section>`).join('')}
      <div class="rdforms"><form data-rdform="reward" class="rdform"><h4>Add your own reward</h4>${kids.length > 1 ? `<label>For<select name="kid">${kids.map((k) => `<option value="${k.id}">${esc(k.display_name)}</option>`).join('')}</select></label>` : `<input type="hidden" name="kid" value="${kids[0].id}">`}<label>Reward<input name="title" required maxlength="60" placeholder="Movie Night" autocomplete="off"></label><label>Reward Stars needed<input name="stars" type="number" inputmode="numeric" required min="1" max="100000" value="300"></label><button class="btn teal">Add reward</button><p class="small1">${DISCLAIMER}</p></form>
      <form data-rdform="vault" class="rdform"><h4>Family Vault</h4>${f && f.status === 'active' ? `<p>${esc(f.title)} So far: ${num(f.current_questions)}.</p><button type="button" class="link danger" data-rd="unvault" data-id="${f.id}">Remove this goal</button>` : `<p>A goal your children reach together.${f ? ' The last one is done!' : ''}</p><label>Questions to answer<input name="target" type="number" inputmode="numeric" required min="10" max="10000" value="200"></label><button class="btn teal">Start goal</button>`}</form></div><p class="oops" id="rdoops" role="alert"></p></section>`;
  };
  const paper = document.createElement('dialog'); paper.id = 'certificate'; paper.setAttribute('aria-label', 'Certificate');
  const certificate = (d) => {
    const k = api.kids().find((x) => x.id === d.id), n = +d.n, has = +d.has >= n, app = window.Capacitor?.isNativePlatform?.();
    paper.innerHTML = `<div class="paper ${has ? '' : 'soon'}"><img src="brand/mathsride.webp" width="960" height="299" alt="MathsRide"><h2 tabindex="-1" autofocus>Certificate of Achievement</h2><p>This is awarded to</p><p class="who1">${esc(k.display_name)}</p><p>for earning <b>${num(n)} Reward Stars</b></p><div class="paperfoot">${prize(n >= 1000 ? 'golden_edition' : 'race_champion')}<img src="mascots/${k.mascot_id}.webp" height="480" alt=""></div><p>${has ? new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : `Preview. ${esc(k.display_name)} has ${num(+d.has)} so far.`}</p></div>
      <div class="row noprint">${has && !app ? '<button class="btn teal" data-rd="print">Print</button>' : ''}<button class="btn quiet" data-rd="paperclose">Close</button></div>${has && app ? '<p class="noprint">To print it, open mathsride.com on a computer.</p>' : ''}`;
    paper.showModal();
  };

  // ---- Buttons and forms ----
  const race = (id) => (api.races || []).find((c) => c.id === id);
  const again = () => settings($('#riderset'));
  const act = {
    mine() { league = true; api.show(); }, everyone() { league = false; api.show(); }, again: () => fill(api.view),
    goalyear() { goalTab = 'year'; $('#goal').outerHTML = goalCard(goalsNow); }, goalfamily() { goalTab = 'family'; $('#goal').outerHTML = goalCard(goalsNow); },
    async quick() { meet(await cloud().quickMatch(kid().id, Maths.LEVELS[level])); fill('races'); }, async room() { meet(await cloud().makeRoom(kid().id, Maths.LEVELS[level])); fill('races'); },
    go: (d) => meet(race(d.race)), start() { const c = ask; ask = null; api.closeBox(); api.play(c); },
    async react(d, b) { await cloud().react(kid().id, d.race, d.sticker); for (const x of $$('button', b.parentElement)) x.setAttribute('aria-pressed', x === b); api.confetti(16, b); },
    async equip(d, b) {
      Object.assign(me, await cloud().equip(kid().id, d.reward)); dress();
      if (cheer.open) { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); b.innerHTML = on ? `${UI.tick} Equipped` : 'Equip'; return; }
      if (shelf && $('.shelf')) { $('#hub').innerHTML = rewardsView(shelf); $(`[data-reward="${d.reward}"]`)?.focus(); }
    },
    cheered: () => cheer.close(), certificate, paperclose: () => paper.close(),
    print() { document.body.classList.add('printing'); addEventListener('afterprint', () => document.body.classList.remove('printing'), { once: true }); print(); },
    async redeem(d) { await cloud().redeem(d.id); await again(); },
    async unreward(d, b) { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Yes, remove'; return; } await cloud().removeReward(d.id); await again(); },
    async unvault(d, b) { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Yes, remove'; return; } await cloud().removeVault(d.id); await again(); },
  };
  for (const n of [0, 1, 2]) act[`level${n}`] = (d, b) => { level = n; for (const x of $$('button', b.parentElement)) x.setAttribute('aria-pressed', x === b); };
  const forms = {
    async join(f) { meet(await cloud().joinRoom(kid().id, f.code.value)); f.reset(); fill('races'); },
    async reward(f) { await cloud().addReward(f.kid.value, f.title.value.trim(), +f.stars.value); await again(); },
    async vault(f) { await cloud().addVault(+f.target.value); await again(); },
  };
  const run = async (el, job) => {
    if (el?.disabled) return; if (el) el.disabled = true; for (const p of $$('#raceoops,#rdoops')) p.textContent = '';
    try { await job(); } catch (e) { const p = $('#rdoops') && $('#grown').open ? $('#rdoops') : $('#raceoops'); if (p) p.textContent = explain(e); else console.warn(e.message); } finally { if (el) el.disabled = false; }
  };

  window.Riders = {
    attach(a) {
      api = a; document.body.append(cheer, paper);
      document.addEventListener('click', (e) => { const b = e.target.closest('[data-rd]'); if (b) run(b, () => act[b.dataset.rd](b.dataset, b)); });
      document.addEventListener('submit', (e) => { const f = e.target.closest('[data-rdform]'); if (!f) return; e.preventDefault(); run($('.btn', f), () => forms[f.dataset.rdform](f)); });
      document.addEventListener('change', (e) => { const id = e.target.dataset?.rdpref; if (id) run(null, async () => { try { await cloud().saveRider(id, { notifications_enabled: e.target.checked }); } catch (x) { e.target.checked = !e.target.checked; throw x; } }); });
    },
    load, strip, ways: () => (ready() ? TABS().map(([k, name]) => [k, name]) : []), screen, fill, result, settled, settings, seeded, ghostAt,
    get on() { return ready(); }, get starry() { return ready() && me.equipped_confetti === 'starburst_celebration'; },
    rivalFace: (c) => (c.rival ? rider1(c.rival) : ''), rivalName: (c) => (c.rival ? nameOf(c.rival) : 'your friend'), BOT,
  };
})();
