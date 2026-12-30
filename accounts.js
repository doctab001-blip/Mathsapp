// Parent accounts, children's profiles, the leaderboard, the streak calendar, notices and reminder settings.
// app.js calls the few functions at the end of this file. If config.js is empty, everything here stays off.
(function () {
  const config = window.MathsConfig || {}, on = !!(config.supabaseUrl || config.cloud);
  const P = Pictures, UI = P.ui, $ = (s, el = document) => el.querySelector(s), ACTIVE = 'hopscotch-maths-active', OUTBOX = 'hopscotch-maths-outbox', CACHE = 'hopscotch-maths-family', BRAIN = 'hopscotch-maths-brain', PUZZLES = 'hopscotch-maths-puzzles', PENDING = 'hopscotch-maths-signup', PIN = 'hopscotch-maths-pin';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const svg = (d) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const ICON = {
    cup: svg('<path d="M7 5H3c0 5 2 7 5 7M17 5h4c0 5-2 7-5 7" fill="none" stroke="#E9A400" stroke-width="2"/><path d="M6 3h12v6a6 6 0 0 1-12 0Z" fill="#FFC53D"/><path d="M11 14h2v4h-2Z" fill="#E9A400"/><path d="M7 18h10v3H7Z" fill="#B87B2A"/>'),
    bell: svg('<path d="M12 3a6 6 0 0 0-6 6v5l-2 3h16l-2-3V9a6 6 0 0 0-6-6Z" fill="#FFC53D" stroke="#E9A400" stroke-width="1.5" stroke-linejoin="round"/><path d="M9.500 19a2.500 2.500 0 0 0 5 0Z" fill="#B87B2A"/>'),
    snow: svg('<path d="M12 2v20M3.300 7l17.400 10M20.700 7 3.300 17M12 6 9.500 3.500M12 6l2.500-2.500M12 18l-2.500 2.500M12 18l2.500 2.500" fill="none" stroke="#2F78C4" stroke-width="2" stroke-linecap="round"/>'),
    chest: (open) => svg(open ? '<path d="M3 9 5 3h14l2 6Z" fill="#8A5A20"/><path d="M5 9h14l-2-4H7Z" fill="#FFD25E"/><path d="M3 10h18v10H3Z" fill="#C98A3A"/><path d="M10 10h4v5h-4Z" fill="#FFC53D"/>' : '<path d="M3 11c0-5 3-6 5-6h8c2 0 5 1 5 6Z" fill="#B9C6D3"/><path d="M3 12h18v8H3Z" fill="#CBD5DF"/><path d="M10 10h4v5h-4Z" fill="#8496AB"/>'),
  };
  const NAME = { frog: 'Hop', fox: 'Felix', owl: 'Ollie' }, mascotFor = (year) => (year <= 3 ? 'frog' : year <= 6 ? 'fox' : 'owl');
  const face = (m) => `<img src="mascots/${m}-face.webp" width="144" height="144" alt="">`;
  const many = (n, w) => `${n.toLocaleString('en-GB')} ${w}${n === 1 ? '' : 's'}`;
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const read = (k, none) => { try { return JSON.parse(localStorage.getItem(k)) ?? none; } catch { return none; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const zoneHere = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  let cloud = null, user = null, account = null, kids = [], kid = null, notices = [], hooks = null, last = null, email = '';
  // Apple may ask for a higher age rating because of the leaderboard, so config.js can hide it there.
  const onIphone = window.Capacitor?.getPlatform?.() === 'ios', BOARD = !(config.iphoneLeaderboard === false && onIphone), hasRaces = BOARD && !(config.iphoneRaces === false && onIphone);
  // An admin can also switch the leaderboard off everywhere (live-settings.js).
  const hasBoard = () => BOARD && LiveSettings.board;
  // Whether a grown-up must sign up before a child can start a quiz. config.js has a switch for each kind of app.
  const signUpFirst = on && !!config[{ ios: 'iphoneSignUpFirst', android: 'androidSignUpFirst' }[window.Capacitor?.getPlatform?.()] || 'webSignUpFirst'];
  const board = { all: false, week: true, timer: 0, turn: 0 };

  // What went wrong, in words a parent can use.
  const explain = (e) => {
    const m = String(e?.message || e);
    if (/already registered/i.test(m)) return 'This email already has an account. Choose “Sign in” instead.';
    if (/invalid login/i.test(m)) return 'That email and password do not match. Try again, or choose “Forgot password?”.';
    if (/not confirmed/i.test(m)) return 'Please tap the link in our email first, then come back here.';
    if (/expired|invalid.*(otp|token)|token.*invalid/i.test(m)) return 'That code is wrong or too old. Check the newest email, or ask for another.';
    if (/signups not allowed|user not found/i.test(m)) return 'We could not find an account with that email.';
    if (/different from the old/i.test(m)) return 'That is already your password. Please choose a new one.';
    if (/reauthenticat/i.test(m)) return 'Please log out, log in again, and then change it.';
    if (/password/i.test(m)) return 'Please choose a longer password, at least 8 characters.';
    if (/rate limit|security purposes|too many/i.test(m)) return 'Too many tries. Please wait a minute, then try again.';
    if (/display_name/.test(m)) return 'Please use one short first name or nickname, with no spaces, links or long numbers.';
    if (/too_many_profiles/.test(m)) return 'One account can have up to 8 children.';
    if (/fetch|network|offline|load failed/i.test(m)) return 'We could not connect. Please check the internet and try again.';
    return 'Something went wrong. Please try again.';
  };

  // ---- One dialog, used for everything here ----
  const box = document.createElement('dialog');
  box.id = 'accounts'; box.setAttribute('aria-labelledby', 'acctitle');
  const open = (title, body, cls = '') => { box.className = cls; box.innerHTML = `<div class="acchead"><h2 id="acctitle" tabindex="-1">${title}</h2><button class="chip" data-acc="close" aria-label="Close">${UI.cross}</button></div>${body}<p class="oops" role="alert"></p>`; if (!box.open) box.showModal(); box.scrollTop = 0; $('#acctitle').focus(); };
  const oops = (e) => { const p = $('.oops', box); if (box.open && p) p.textContent = explain(e); else console.warn(e); };
  // Runs one job at a time and shows any problem in the dialog.
  const busy = async (el, job) => { if (el?.disabled) return; if (el) el.disabled = true; if (box.open) $('.oops', box).textContent = ''; try { return await job(); } catch (e) { oops(e); return false; } finally { if (el) el.disabled = false; } };

  // ---- Is a grown-up there? ----
  // The settings open at once for a signed-in parent. Only what can't be undone asks for a PIN: changing the password, deleting the account and removing a child.
  // The PIN works on this device only. The first time, and when it is forgotten, the password sets it. One right answer covers the next five minutes.
  const STRICT = ['password', 'goodbye'];
  let sureUntil = 0, afterGate = null;
  const unsure = () => !!user && Date.now() > sureUntil, sure = () => { sureUntil = Date.now() + 300000; };
  const scramble = async (pin) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${user.id}:${pin}`)))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const myPin = () => { const p = read(PIN); return p?.user === user?.id ? p : null; };
  const pinBox = '<input class="pin" name="pin" inputmode="numeric" autocomplete="off" pattern="[0-9]{4}" maxlength="4" title="4 numbers" required>';
  const gate = (then) => { afterGate = then; if (myPin()) open('Is a grown-up here?', `<form data-form="pin"><label>Your 4-number PIN${pinBox}</label><button class="btn teal">Continue</button></form><div class="row small"><button class="link" data-acc="gatepass">Forgot the PIN?</button></div>`); else gatePass(); };
  const gatePass = () => open(myPin() ? 'Choose a new PIN' : 'Set a PIN', `<p>Type the password for ${esc(user.email)} once, and choose a PIN. After that, the PIN is enough on this device.</p><form data-form="gate"><label>Password<input name="password" type="password" autocomplete="current-password" required></label><label>New 4-number PIN${pinBox}<small>Keep it secret from children.</small></label><button class="btn teal">Continue</button></form><div class="row small"><button class="link" data-acc="forgot">Forgot password?</button></div>`);
  const passed = () => { sure(); const then = afterGate; afterGate = null; box.close(); return then?.(); };
  const newPassword = () => open('Change your password', '<form data-form="password"><label>New password<input name="password" type="password" autocomplete="new-password" minlength="8" required><small>At least 8 characters.</small></label><button class="btn teal">Save</button></form>');

  // ---- Signing in ----
  // The level, or the page and what to start on it, that a child wanted when we asked for sign-up. It starts by itself once the grown-up is done.
  let wanted = null;
  const resume = () => { const level = wanted; wanted = null; if (level !== null) hooks.play(level); };
  const signIn = (mode = 'up') => {
    const up = mode === 'up';
    open(up ? 'Create a parent account' : 'Welcome back', `<p>${up ? 'For a parent or guardian. It is free and takes one minute.' : 'Log in with the parent’s email.'}</p>
      <form data-form="${mode}"><label>Your email<input name="email" type="email" autocomplete="email" required value="${esc(email)}"></label>
      <label>${up ? 'Choose a password' : 'Password'}<input name="password" type="password" autocomplete="${up ? 'new' : 'current'}-password" ${up ? 'minlength="8"' : ''} required>${up ? '<small>At least 8 characters.</small>' : ''}</label>
      ${up ? '<label class="check"><input name="adult" type="checkbox" required><span>I am the child’s parent or guardian, and I agree to the <button type="button" class="link" data-acc="privacy">privacy policy</button>.</span></label>' : ''}
      <button class="btn teal">${up ? 'Create account' : 'Log in'}</button></form>
      <div class="row small">${up ? '<button class="link" data-acc="in">I already have an account</button>' : '<button class="link" data-acc="forgot">Forgot password?</button><button class="link" data-acc="up">Create an account</button>'}</div>`);
  };

  // A new parent opens a link in our email to finish. Until then children can play, but nothing about them leaves this device.
  let secret = ''; // The password just chosen, kept only while the page is open, so coming back from the email signs in by itself.
  const pending = () => (user ? null : read(PENDING)), wait = (to, password) => { write(PENDING, { email: to }); secret = password; hooks.render(); };
  const showPending = (fresh) => open(fresh ? 'You are ready to play!' : 'Finish your sign-up', `<p>We sent an email to <strong>${esc(pending().email)}</strong>. Tap the link in it to keep the stars safe for good${hasBoard() ? ' and use the leaderboard' : ''}.</p><p>You can do it later. Until then, children can play and their stars stay on this device only.</p>
    <div class="row">${fresh ? '<button class="btn teal" data-acc="playnow">Start playing</button>' : '<button class="btn teal" data-acc="tapped">I tapped the link</button>'}</div><div class="row small"><button class="link" data-acc="resend">Send the email again</button><button class="link" data-acc="up">Use another email</button></div><p id="sent" role="status"></p>`);
  const tryPending = async () => { const p = pending(); if (p && secret && cloud) await cloud.signIn(p.email, secret); };

  // Forgotten password: the only time we email a code.
  const forgot = () => open('Forgot your password?', `<p>We will email you a code, so you can choose a new password.</p><form data-form="sendcode"><label>Your email<input name="email" type="email" autocomplete="email" required value="${esc(email)}"></label><button class="btn teal">Email me a code</button></form>`);
  const resetForm = () => open('Choose a new password', `<p>We sent a code to <strong>${esc(email)}</strong>. It can take a minute to arrive.</p><form data-form="reset"><label>Code from the email<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]{6,12}" required></label><label>New password<input name="password" type="password" autocomplete="new-password" minlength="8" required><small>At least 8 characters.</small></label><button class="btn teal">Save and continue</button></form>`);
  let reset = Promise.resolve(null);

  // ---- Children ----
  const zones = (now) => { let all = []; try { all = Intl.supportedValuesOf('timeZone'); } catch {} return [...new Set([now, 'UTC', ...all])].map((z) => `<option value="${esc(z)}" ${z === now ? 'selected' : ''}>${esc(z.replace(/_/g, ' '))}</option>`).join(''); };
  const guestStars = () => Object.values(Progress.guest.stars).flat().reduce((a, b) => a + b, 0);
  // Moves what was earned on this device into one child's profile. It leaves the device only once the server has it.
  const moveGuest = async (k) => {
    const g = Progress.guest, last = g.streak.last && g.streak.last.split('-').map((x) => x.padStart(2, '0')).join('-');
    if (await cloud.importGuest(k.id, { stars: g.stars, best: g.best, days: g.streak.days, last }) === false) throw new Error('not imported');
    Progress.guestMoved();
    const skills = JSON.parse(JSON.stringify(k.skills || {}));
    for (const t in g.skills) for (const s in g.skills[t]) { const now = ((skills[t] ||= {})[s] ||= [0, 0]); g.skills[t][s].forEach((n, i) => { now[i] += n; }); }
    await cloud.saveKid(k.id, { skills }).catch(() => {});
  };
  const offerGuest = () => open('Add the stars on this device?', `<p>${many(guestStars(), 'star')} ${guestStars() === 1 ? 'was' : 'were'} earned here without an account. Who earned ${guestStars() === 1 ? 'it' : 'them'}?</p><div class="kids">${kids.map((k) => `<button class="card" data-acc="bring" data-id="${k.id}">${face(k.mascot_id)}<b>${esc(k.display_name)}</b><small>Year ${k.year_group}</small></button>`).join('')}</div><div class="row small"><button class="link" data-acc="close">Not now</button></div>`);
  const kidForm = (k) => {
    const first = !kids.length, n = guestStars(), bring = n > 0;
    open(k ? `Edit ${esc(k.display_name)}` : first ? 'Who is learning?' : 'Add a child', `<form data-form="kid" data-id="${k?.id || ''}">
      <label>First name or nickname<input name="name" required maxlength="16" autocomplete="off" value="${esc(k?.display_name || '')}"><small>One short name. Please don’t use a surname.</small></label>
      <label>School year<select name="year">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((y) => `<option value="${y}" ${y === (k?.year_group || hooks.year() || 1) ? 'selected' : ''}>Year ${y}</option>`).join('')}</select></label>
      ${!hasBoard() ? '' : `<label class="check"><input type="checkbox" name="board" ${k?.on_leaderboard ? 'checked' : ''}><span>Join the leaderboard as ${k ? `<b id="boardname">${esc(k.board_name)}</b>` : 'a made-up name, such as Speedy Otter'} (optional). Anyone can see that name, the year, buddy, XP, stars and streak, but never the nickname. Your child also joins a league${hasRaces ? ' and races' : ''} with other riders in the same year, under a second made-up name such as SwiftFox42.</span></label>`}
      ${bring ? `<label class="check"><input type="checkbox" name="bring" ${first ? 'checked' : ''}><span>Bring in the ${many(n, 'star')} earned on this device without an account.</span></label>` : ''}
      <button class="btn teal">${k ? 'Save' : 'Start'}</button></form>
      ${k ? `<div class="row small">${hasBoard() ? '<button class="link" data-acc="rename">Pick another made-up name</button>' : ''}<button class="link danger" data-acc="remove">Remove this child</button></div>` : ''}`);
  };
  const switcher = () => open('Who is playing?', `<div class="kids">${kids.map((k) => `<button class="card" data-acc="kid" data-id="${k.id}" aria-pressed="${k === kid}">${face(k.mascot_id)}<b>${esc(k.display_name)}</b><small>Year ${k.year_group}</small></button>`).join('')}</div><div class="row small"><button class="link" data-acc="add">Add a child</button>${kid ? `<button class="link" data-acc="edit" data-id="${kid.id}">Edit ${esc(kid.display_name)}</button>` : ''}</div>`);
  const swap = (k) => { const i = kids.findIndex((x) => x.id === k.id); if (i < 0) kids.push(k); else kids[i] = k; if (!kid || kid.id === k.id) kid = k; };

  // Makes one child the active one, first from this device and then from the server.
  const choose = async (k) => {
    kid = k || null; last = null; Progress.use(kid?.id); write(ACTIVE, kid?.id); hooks.render();
    const rider = Riders.load(), garage = PitStop.flush().then(PitStop.load); Outbox.flush().then(Trainer.load);
    if (kid) await sync(kid);
    await rider; await garage;
  };
  const sync = async (k) => {
    await flush();
    const [rows, fresh] = await Promise.all([cloud.progress(k.id), cloud.kids()]);
    kids = fresh; remember(); const now = kids.find((x) => x.id === k.id);
    if (kid?.id !== k.id || !now) return;
    kid = now; const stars = {}, best = {};
    for (const r of rows) { const l = Maths.LEVELS.indexOf(r.difficulty); (stars[r.topic_id] ||= [0, 0, 0])[l] = r.stars; (best[r.topic_id] ||= [0, 0, 0])[l] = r.best_percent; }
    // Rounds still waiting to be sent know more about the streak than the server does.
    Progress.merge({ stars, best, skills: now.skills, streak: read(OUTBOX, []).some((r) => r.kid === k.id) ? null : streakOf(now) });
    hooks.render();
  };
  // progress.js writes days without zeros in front, such as 2026-1-5.
  const streakOf = (k) => ({ days: k.current_streak, last: (k.last_active_date || '').split('-').map(Number).join('-'), freezes: k.streak_freezes });

  // ---- Scores ----
  // Finished rounds wait in a list until the server has them, so a lost connection loses nothing.
  let sending = null;
  const flush = () => (sending ||= (async () => {
    for (const r of read(OUTBOX, []).filter((x) => x.user === user?.id)) {
      let result;
      try { result = await cloud.submit(r); } catch (e) {
        if (!/^(P0|2[23]|42)/.test(e.code || '')) break;
        console.warn('A round was not accepted', e.message);
      }
      write(OUTBOX, read(OUTBOX, []).filter((x) => x.round !== r.round));
      if (result) settle(r, result);
    }
  })().finally(() => { sending = null; }));
  const settle = (r, got) => {
    const k = kids.find((x) => x.id === r.kid);
    if (k && got.streak_freezes > k.streak_freezes) got.freeze_earned = true;
    if (k) Object.assign(k, { total_xp: got.total_xp, weekly_xp: got.weekly_xp, current_streak: got.current_streak, longest_streak: Math.max(k.longest_streak, got.current_streak), streak_freezes: got.streak_freezes });
    if (last?.round === r.round) { last.got = got; drawResult(); }
    if (got.more?.puzzle_stars_left !== undefined) write(BRAIN, { ...read(BRAIN, {}), [r.kid]: { day: new Date().toDateString(), left: got.more.puzzle_stars_left } });
    if (got.more) Riders.settled(r.kid, got.more, last?.round === r.round);
    if (kid?.id === r.kid) Progress.merge({ stars: {}, best: {}, streak: { ...streakOf(k), last: Progress.lastDay } });
    if (got.notice) loadNotices();
  };
  const finished = async ({ topic, level, right, total, hints, detour, brain, race, seconds }) => {
    if (!on || !kid) return;
    const r = { round: crypto.randomUUID(), user: user.id, kid: kid.id, topic, level: Maths.LEVELS[level], right, total, hints, detour, puzzles: brain?.solved || 0, race, seconds }, k = kid;
    last = { round: r.round, brain }; write(OUTBOX, [...read(OUTBOX, []), r]);
    // A send may already be running with an older list, so go round once more after it.
    await flush(); if (read(OUTBOX, []).some((x) => x.round === r.round)) await flush();
    if (last?.round === r.round && !last.got) { last.got = 'later'; drawResult(); }
    cloud.saveKid(k.id, { skills: Progress.skills }).catch(() => {});
  };
  // The database says Freeze in the notices it writes. Children know it as a Streak Shield.
  const shield = (text) => text.replace(/\ba Freeze\b/gi, 'a Streak Shield');
  const resultText = () => {
    if (!kid) return invite();
    const g = last?.got;
    // The round was played before the parent signed in.
    if (!last) return '<p class="xp wait">You are logged in. Your next round earns XP!</p>';
    if (!g) return '<p class="xp wait">Adding your XP…</p>';
    if (g === 'later') return '<p class="xp wait">You are offline. We will add your XP when you are back online.</p>';
    return `<p class="xp"><b>+${g.xp} XP</b>${g.bonus ? `<span>includes ${g.bonus} for your streak</span>` : ''}${g.more && !g.xp && !g.resting ? '<span>You have all of today’s Easy XP. Try Medium for more!</span>' : ''}${g.more?.hint_xp ? `<span>${g.more.hint_xp} XP less for using hints</span>` : ''}${g.more?.detour_xp ? `<span>includes ${g.more.detour_xp} for your detour</span>` : ''}${g.resting ? '<span>Great effort! Time for a rest. XP starts again in a while.</span>' : ''}</p>
      ${g.freeze_used ? `<p class="xp ice saved">${ICON.snow}<span>${esc(shield(g.notice || 'A Freeze saved your streak!'))}</span></p>` : ''}${g.freeze_earned ? `<p class="xp ice">${ICON.snow}<span>You earned a Streak Shield!</span></p>` : ''}${Riders.result(g.more)}`;
  };
  const drawResult = () => { const el = $('#result'); if (el) el.innerHTML = resultText(); Brain.paint(last?.brain, last?.got); };
  // Puzzle stars this child can still get today. The server keeps the limit (migration 010) and says what is left.
  const puzzleStarsLeft = () => { if (!kid) return 0; const b = read(BRAIN, {})[kid.id]; return b?.day === new Date().toDateString() ? b.left : 100; };

  // The off switch for the brain puzzles. The device remembers the last answer, so it also holds without internet. An older database has no switch, and then they are on.
  const askPuzzles = () => cloud?.puzzlesOn?.().then((yes) => write(PUZZLES, yes !== false)).catch(() => {});
  const askLive = () => LiveSettings.load(cloud).then((changed) => { if (changed) hooks.render(); }).catch(() => {});
  const puzzlesOn = () => config.brainPuzzles !== false && read(PUZZLES, true) !== false;

  // ---- The bar on the home and topic screens ----
  const invite = () => pending() ? '<div class="invite"><span>Check your email to save your stars</span><button class="btn teal" data-acc="pending">Show me</button></div>' : signUpFirst ? '<div class="invite"><span>Sign up to start playing!</span><button class="btn teal" data-acc="up">Ask a grown-up</button></div>' : `<div class="invite"><span>Save your stars${hasBoard() ? ' &amp; join the leaderboard' : ' on every device'}!</span><button class="btn teal" data-acc="up">Ask a grown-up</button></div>`;
  // Called when a child presses Play. Pages with a round of their own give their name and what to start again. While a family that is known on this device is still loading, they can play.
  const stopsPlay = (level, again) => {
    if (!signUpFirst || kid || pending() || (!user && read(CACHE)?.kids?.length)) return false;
    wanted = again ? { view: level, again } : level;
    if (user) { busy(null, act.addFirst); return true; }
    const n = guestStars();
    open('Ask a grown-up to sign up', `<p>You need an account to play. It is free, and a grown-up makes it.</p>${n ? `<p>The ${many(n, 'star')} already on this device can move into it.</p>` : ''}<div class="row"><button class="btn teal" data-acc="up">Sign up</button><button class="btn quiet" data-acc="in">I have an account</button></div>`);
    return true;
  };
  const unread = () => notices.filter((n) => !n.opened_at).length;
  // The buttons for the top bar, and the invitation that sits under it while nobody is signed in.
  const chips = () => {
    if (!on) return '';
    const cup = !hasBoard() || Riders.on ? '' : `<button class="chip" data-board aria-label="Leaderboard">${ICON.cup}<span class="word">Leaderboard</span></button>`;
    if (!user) return cup;
    const n = unread();
    return `${kid ? `<button class="chip who" data-acc="who" aria-label="${esc(kid.display_name)} is playing. Change child">${face(kid.mascot_id)}<span>${esc(kid.display_name)}</span></button>` : '<button class="chip" data-acc="addFirst">Add a child</button>'}${cup}<button class="chip bell" data-acc="bell" aria-label="${n ? many(n, 'new notice') : 'Notices'}">${ICON.bell}${n ? `<em>${Math.min(n, 9)}</em>` : ''}</button>`;
  };
  // The same for the home page: planks for the side, and the buttons in the top right corner. The log in button waits until we know that nobody is signed in.
  const planks = () => ({ kid: user && kid && { name: esc(kid.display_name), face: face(kid.mascot_id) }, addKid: !!user && !kid && !!account, board: on && hasBoard() && !Riders.on });
  const corner = () => {
    if (!on) return '';
    if (!user) return read(CACHE) ? '' : '<button class="chip door" data-acc="in"><img src="icons/3d/login.svg" width="96" height="96" alt=""><span>Log in</span></button>';
    const n = unread();
    return `<button class="chip bell" data-acc="bell" aria-label="${n ? many(n, 'new notice') : 'Notices'}">${n ? `<em>${Math.min(n, 9)}</em>` : ''}</button><button class="chip door" data-acc="leave"><img src="icons/3d/logout.svg" width="96" height="96" alt=""><span>Log out</span></button>`;
  };
  const strip = () => (on && !user ? `<div class="accbar">${invite()}</div>` : '') + Riders.strip() + (user ? PitStop.banner() : '');
  // On the home page, League, Races and Rewards are planks at the side.
  const banners = () => (on && !user ? `<div class="accbar">${invite()}</div>` : '') + (user ? PitStop.banner() : '');

  // ---- Leaderboard ----
  const boardYear = () => kid?.year_group || hooks.year() || 1;
  const pick = (label, list) => `<div class="switch" role="group" aria-label="${label}">${list.map(([key, name, now]) => `<button data-acc="${key}" aria-pressed="${now}">${name}</button>`).join('')}</div>`;
  const boardView = () => `<div class="wrap lb"><div class="title"><h1 tabindex="-1">Leaderboard</h1></div>
    <div class="lbtabs">${pick('Which years', [['lbyear', `My Year (Year ${boardYear()})`, !board.all], ['lball', 'All Years (1–9)', board.all]])}${pick('Which scores', [['lbweek', 'This Week', board.week], ['lbever', 'All-Time', !board.week]])}</div>
    <div id="lbrows" aria-live="polite" aria-busy="true"><p class="note">Getting the scores…</p></div></div>`;
  const flame = (n) => (n ? `<span class="fl" role="img" aria-label="${n}-day streak">${UI.flame}${n}</span>` : '');
  const xpOf = (r) => `<span class="pts">${r.xp.toLocaleString('en-GB')} XP</span>`;
  const drawBoard = ({ rows, me, above }) => {
    const el = $('#lbrows'); if (!el) return;
    el.setAttribute('aria-busy', 'false');
    const mine = (r) => kid && r.id === kid.public_id, top = rows.slice(0, 3), gap = me && (above ? `Only ${(above.xp - me.xp).toLocaleString('en-GB')} XP behind #${above.place}!` : 'You are at the top!');
    const reset = new Date(); reset.setUTCHours(0, 0, 0, 0); reset.setUTCDate(reset.getUTCDate() + ((8 - reset.getUTCDay()) % 7 || 7));
    const line = (r, cls = '') => `<li class="${mine(r) ? 'mine' : ''} ${cls}"><b class="pl">${r.place}</b>${face(r.mascot)}<span class="nm">${esc(r.name)}${mine(r) ? ' <i>You</i>' : ''}${board.all ? `<small>Year ${r.year}</small>` : ''}</span>${flame(r.streak)}${xpOf(r)}</li>`;
    el.innerHTML = `${!rows.length ? `<div class="empty"><img src="mascots/${mascotFor(boardYear())}.webp" height="150" alt=""><p>${board.week ? 'Nobody has scored yet this week. Play a round to be first!' : 'No scores here yet. Play a round to be first!'}</p></div>` : ''}
      ${top.length ? `<ol class="podium">${top.map((r, i) => `<li class="p${i + 1} medal${Math.min(r.place, 3)} ${mine(r) ? 'mine' : ''}"><img src="mascots/${r.mascot}.webp" height="480" alt="${NAME[r.mascot]}"><b>${esc(r.name)}</b>${board.all ? `<small>Year ${r.year}</small>` : ''}${xpOf(r)}${flame(r.streak)}<span class="step"><span class="sr">Place </span>${r.place}</span></li>`).join('')}</ol>` : ''}
      ${rows.length > 3 ? `<ol class="rows">${rows.slice(3).map((r) => line(r)).join('')}</ol>` : ''}
      ${me && me.place > 10 ? `<ol class="rows pinned">${line(me)}<li class="gap1">${gap}</li></ol>` : me ? `<p class="note gapnote">${gap}</p>` : ''}
      ${!user ? invite() : !kid ? '' : !kid.on_leaderboard ? `<p class="note">${esc(kid.display_name)} is not on the board. A grown-up can turn this on. <button class="link" data-acc="edit" data-id="${kid.id}">Change</button></p>` : !me ? '<p class="note">Play a round to join this board.</p>' : ''}
      ${board.week ? `<p class="note">A new week starts ${reset.toLocaleString('en-GB', { weekday: 'long', hour: '2-digit', minute: '2-digit' })}.</p>` : ''}`;
  };
  const loadBoard = async () => {
    clearTimeout(board.timer); const turn = ++board.turn;
    if (!$('#lbrows')) return;
    try { if (!cloud) await ready; const got = await cloud.board({ year: board.all ? null : boardYear(), week: board.week, mine: kid?.on_leaderboard ? kid.public_id : null }); if (turn === board.turn) drawBoard(got); } catch (e) { const el = $('#lbrows'); if (turn === board.turn && el && el.getAttribute('aria-busy') === 'true') { el.innerHTML = `<p class="note">${explain(e)}</p><button class="btn quiet" data-acc="lbagain">Try again</button>`; } }
    // Keeps the board up to date while someone is looking at it.
    if (turn === board.turn) board.timer = setTimeout(() => (document.hidden ? (board.timer = 0) : loadBoard()), 30000);
  };

  // ---- Streak calendar ----
  let month = true, marks = {};
  const calendar = () => {
    const days = Progress.streak(), today = new Date(), start = new Date(today.getFullYear(), today.getMonth(), month ? 1 : today.getDate()), best = Math.max(kid?.longest_streak || 0, days);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    const cells = Array.from({ length: month ? 42 : 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)).filter((d, i, all) => !month || i < 28 || all.slice(i - (i % 7), i - (i % 7) + 7).some((x) => x.getMonth() === today.getMonth()));
    open(`${many(days, 'day')} in a row`, `${pick('Calendar', [['calweek', 'This week', !month], ['calmonth', 'This month', month]])}
      <h3>${today.toLocaleString('en-GB', { month: 'long', year: 'numeric' })}</h3>
      <ol class="cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<li class="hd">${d}</li>`).join('')}${cells.map((d) => { const kind = marks[iso(d)], now = iso(d) === iso(today); return `<li class="${kind || ''} ${now ? 'today' : ''} ${month && d.getMonth() !== today.getMonth() ? 'off' : ''}"><span class="sr">${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}${kind === 'played' ? ', played' : kind === 'frozen' ? ', saved by a Streak Shield' : ''}</span><span aria-hidden="true">${kind === 'frozen' ? ICON.snow : kind === 'played' ? UI.tick : d.getDate()}</span></li>`; }).join('')}</ol>
      <div class="chests">${[7, 14, 30].map((n) => `<div class="${best >= n ? 'won' : ''}">${ICON.chest(best >= n)}<b>Day ${n}</b><small>${best >= n ? 'Opened!' : `${many(n - days, 'day')} to go`}</small></div>`).join('')}</div>
      <p class="xp ice">${ICON.snow}<span>${kid ? `${many(kid.streak_freezes, 'Streak Shield')} ready. A shield saves your streak if you miss a day. Keep your streak going to earn more, up to ${LiveSettings.freezes}.` : 'With an account, a Streak Shield saves your streak if you miss a day.'}</span></p>${kid ? '' : invite()}`, 'cald');
  };
  const showCalendar = async () => {
    marks = {}; const from = new Date(); from.setDate(from.getDate() - 45);
    if (!kid) { const n = Progress.streak(), [y, m, d] = Progress.lastDay.split('-'); for (let i = 0; i < n; i++) marks[iso(new Date(y, m - 1, d - i))] = 'played'; }
    calendar();
    if (kid) try { for (const r of await cloud.days(kid.id, iso(from))) marks[r.day] = r.kind; if (box.open && box.className === 'cald') calendar(); } catch (e) { oops(e); }
  };

  // ---- Notices and reminders ----
  const loadNotices = async () => { try { notices = await cloud.notices(); hooks.refresh(); } catch {} };
  const markOpened = async (ids) => { if (!ids.length) return; notices = notices.map((n) => (ids.includes(n.id) ? { ...n, opened_at: n.opened_at || new Date().toISOString() } : n)); hooks.refresh(); await cloud.markOpened(ids).catch(() => {}); };
  const showNotices = () => { open('Notices', notices.length ? `<ul class="notices">${notices.map((n) => `<li class="${n.opened_at ? '' : 'new'}"><b>${esc(n.title)}</b><span>${esc(shield(n.body))}</span><small>${new Date(n.sent_at).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></li>`).join('')}</ul>` : '<p>Nothing new. Streak news and reminders will show here.</p>'); markOpened(notices.filter((n) => !n.opened_at).map((n) => n.id)); };

  const canPush = () => 'serviceWorker' in navigator && 'PushManager' in window && !!config.vapidPublicKey;
  const onPhone = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const pushNow = async () => (canPush() ? (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()) || null : null);
  const pushOn = async () => {
    if ((await Notification.requestPermission()) !== 'granted') { $('#pushnote').textContent = 'Notifications are blocked for this site. You can allow them in the browser’s settings.'; return; }
    await navigator.serviceWorker.register('sw.js'); const reg = await navigator.serviceWorker.ready, key = Uint8Array.from(atob(config.vapidPublicKey.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    await cloud.savePush((await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })).toJSON());
  };
  const pushOff = async () => { const s = await pushNow().catch(() => null); if (s) { await cloud.removePush(s.endpoint).catch(() => {}); await s.unsubscribe(); } };

  const hour = (h) => `${String(h).padStart(2, '0')}:00`;
  // The part of the Parent Centre that belongs to the account.
  const pic = (d) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, SIGN = {
    kids: pic('<circle cx="7.500" cy="8" r="3.700" fill="#4A90E2"/><circle cx="17" cy="9" r="3.200" fill="#F26B5B"/><path d="M1 20c0-9 13-9 13 0Z" fill="#4A90E2"/><path d="M12.500 20c.500-7.500 10.500-7.500 10.500 0Z" fill="#F26B5B"/>'),
    me: pic('<circle cx="12" cy="7.500" r="4.500" fill="#2FA79C"/><path d="M3 21.500c0-11 18-11 18 0Z" fill="#2FA79C"/>') };
  const card = (sign, title, body) => `<section class="gcard"><h3>${sign}${title}</h3>${body}</section>`;
  const settings = async () => {
    const el = $('#grownaccount'); if (!on || !el) return;
    if (pending()) { el.innerHTML = card(SIGN.me, 'Parent account', `<p>Nearly done. Tap the link we sent to ${esc(pending().email)}.</p><div class="row"><button class="btn teal" data-acc="pending">Show me</button><button class="btn quiet" data-acc="in">Log in</button></div>`); return; }
    if (!user) { el.innerHTML = card(SIGN.me, 'Parent account', `<p>An account saves progress on every device. It also adds ${hasBoard() ? 'a leaderboard and ' : ''}reminders. ${signUpFirst ? 'You need one to play.' : 'The game works without one.'}</p><div class="row"><button class="btn teal" data-acc="up">Create an account</button><button class="btn quiet" data-acc="in">Log in</button></div>`); return; }
    if (!account) { el.innerHTML = card(SIGN.me, 'Your account', '<p>We could not load your settings. Please check the internet.</p><div class="row"><button class="btn quiet" data-acc="signout">Log out</button></div>'); return; }
    const p = account.notification_prefs, tick = (k, name, more) => `<label class="check"><input type="checkbox" data-pref="${k}" ${p[k] ? 'checked' : ''}><span><b>${name}</b> <small>${more}</small></span></label>`, times = (k, now) => `<select data-pref="${k}">${Array.from({ length: 24 }, (_, h) => `<option value="${k === 'preferred_hour' ? h : hour(h)}" ${(k === 'preferred_hour' ? h === p[k] : hour(h) === now) ? 'selected' : ''}>${hour(h)}</option>`).join('')}</select>`;
    const at = p.preferred_hour, s = parseInt(p.quiet_hours_start, 10), e = parseInt(p.quiet_hours_end, 10), hush = s === e ? false : s < e ? at >= s && at < e : at >= s || at < e, sub = await pushNow().catch(() => null);
    const rewards = $('#riderset', el);
    el.innerHTML = `${card(SIGN.kids, 'Children', `<ul class="mykids">${kids.map((k) => `<li>${face(k.mascot_id)}<span><b>${esc(k.display_name)}</b><small>Year ${k.year_group}${!hasBoard() ? '' : k.on_leaderboard ? ` · ${esc(k.board_name)} on the leaderboard` : ' · Not on the leaderboard'}</small></span><button class="chip" data-acc="edit" data-id="${k.id}" aria-label="Edit ${esc(k.display_name)}">Edit</button></li>`).join('')}</ul><div class="row"><button class="btn teal" data-acc="progress">See progress</button><button class="btn quiet" data-acc="add">Add a child</button></div>`)}
      ${card(ICON.bell, 'Reminders', `<p>${p.daily_reminder || p.streak_save || p.weekly_summary ? 'No child gets more than two a day.' : 'All reminders are off. Turn on the ones you want.'}</p>
      ${tick('daily_reminder', 'Daily reminder', 'If your child has not played yet.')}${tick('streak_save', 'Streak alert', 'Two hours before quiet time, for streaks of 2 days or more.')}${tick('weekly_summary', 'Weekly summary', 'By email on Sunday evening.')}
      <div class="times"><label>Remind at${times('preferred_hour')}</label><label>Quiet from${times('quiet_hours_start', p.quiet_hours_start)}</label><label>Quiet until${times('quiet_hours_end', p.quiet_hours_end)}</label></div>${hush ? '<p class="warn">The daily reminder is inside quiet time, so it will not be sent. Please pick another hour.</p>' : ''}
      <label>Time zone<select data-zone>${zones(account.timezone)}</select></label>
      ${canPush() ? `<button class="btn quiet" data-acc="${sub ? 'pushoff' : 'pushon'}">${sub ? 'Turn off notifications on this device' : 'Turn on notifications on this device'}</button>` : ''}<p id="pushnote">${sub ? 'Reminders come to this device.' : canPush() ? 'Until you turn this on, reminders come by email.' : onPhone && config.vapidPublicKey ? 'Reminders come by email. To get them on this device, first add the game to your Home Screen from the Share menu.' : 'Reminders come by email.'}</p>`)}
      <div id="riderset"></div>${card(SIGN.me, 'Your account', `<p>Logged in as ${esc(user.email)}.</p><div class="row"><button class="btn quiet" data-acc="password">Change password</button><button class="btn quiet" data-acc="setpin">${myPin() ? 'Change PIN' : 'Set a PIN'}</button><button class="btn quiet" data-acc="signout">Log out</button></div><button class="link danger" data-acc="goodbye">Delete account</button>`)}`;
    // Keep the rewards on screen until the new ones are here, so the page does not jump.
    if (rewards) $('#riderset', el).replaceWith(rewards);
    await Riders.settings($('#riderset', el));
  };
  const goodbye = () => open('Delete your account?', `<p>This deletes your email, your children’s profiles, scores, stars and streaks, and takes them off the leaderboard. It cannot be undone.</p><form data-form="delete"><label>Type DELETE to confirm<input name="word" autocomplete="off" required pattern="[Dd][Ee][Ll][Ee][Tt][Ee]"></label><button class="btn coral">Delete everything</button></form>`);
  const grown = () => document.getElementById('grown');

  // For the address #/parent-progress, which can open before we know who is signed in. False if nobody is.
  let wantProgress = false;
  const openProgress = () => { if (!user) { wantProgress = !!read(CACHE); return wantProgress; } wantProgress = false; act.progress(); return true; };

  const removeKid = async (id) => {
    try { await cloud.removeKid(id); } catch (e) { if (!box.open) kidForm(kids.find((k) => k.id === id)); throw e; }
    Progress.forget(id); PitStop.forget(id); Outbox.forget(id); Trainer.forget(id); SatsPrep.forget(id); write(OUTBOX, read(OUTBOX, []).filter((r) => r.kid !== id)); kids = kids.filter((k) => k.id !== id); box.close();
    if (kid?.id === id) await choose(kids[0]);
  };

  // ---- Buttons and forms ----
  const act = {
    progress: () => { grown().close(); hooks.progress(); },
    close: () => { wanted = null; box.close(); }, up: () => { grown().close(); signIn('up'); }, in: () => { grown().close(); signIn('in'); }, privacy: () => document.getElementById('privacy').showModal(),
    password: () => { grown().close(); newPassword(); },
    pending: () => { grown().close(); showPending(); }, playnow: () => { box.close(); resume(); },
    async tapped() { if (!secret) { email = pending().email; return signIn('in'); } try { await tryPending(); } catch (e) { if (!/invalid login/i.test(e.message)) throw e; email = pending().email; signIn('in'); throw e; } },
    async resend() { await cloud.resendLink(pending().email); $('#sent', box).textContent = 'Sent. It can take a minute to arrive.'; },
    gatepass: gatePass, setpin: () => { grown().close(); afterGate = () => open('PIN saved', '<p>This device asks for it before changing the password, deleting the account or removing a child.</p><div class="row"><button class="btn teal" data-acc="close">Done</button></div>'); gatePass(); }, async forgot() { if (!user) return forgot(); email = user.email; await cloud.sendCode(email); resetForm(); },
    // The first child may have been added in another tab or on another device.
    async addFirst() { kids = await cloud.kids(); remember(); if (kids.length) { await choose(kids[0]); return resume(); } kidForm(); },
    async bring(d) { const k = kids.find((x) => x.id === d.id); await moveGuest(k); box.close(); await choose(k); },
    who: switcher, add: () => { grown().close(); kidForm(); }, edit: (d) => { grown().close(); kidForm(kids.find((k) => k.id === d.id)); }, kid: (d) => { box.close(); return choose(kids.find((k) => k.id === d.id)); },
    async rename() { const k = kids.find((x) => x.id === $('form', box).dataset.id); k.board_name = await cloud.newBoardName(k.id); remember(); $('#boardname').textContent = k.board_name; },
    async remove(d, b) {
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Yes, remove this child and all their stars'; return; }
      const id = $('form', box).dataset.id; if (unsure()) return gate(() => removeKid(id)); await removeKid(id);
    },
    bell: showNotices, streak: showCalendar, calweek: () => { month = false; calendar(); }, calmonth: () => { month = true; calendar(); },
    lbyear: () => tab({ all: false }), lball: () => tab({ all: true }), lbweek: () => tab({ week: true }), lbever: () => tab({ week: false }), lbagain: () => loadBoard(),
    pushon: async () => { await pushOn(); if (await pushNow()) settings(); }, pushoff: async () => { await pushOff(); settings(); },
    // A child can press this one, so it asks first.
    leave: () => open('Log out?', `<p>Stars and progress stay safe in your account. ${signUpFirst ? 'You need the parent’s email and password to play again.' : 'You need the parent’s email and password to log in again.'}</p><div class="row"><button class="btn teal" data-acc="close">Stay logged in</button><button class="btn quiet" data-acc="signout">Log out</button></div>`),
    signout: async () => { await pushOff(); await cloud.signOut(); grown().close(); }, goodbye: () => { grown().close(); goodbye(); },
  };
  const tab = (change) => { Object.assign(board, change); const key = document.activeElement?.dataset?.acc; hooks.render(); $(`[data-acc="${key}"]`)?.focus(); };
  const forms = {
    async gate(f) { await cloud.signIn(user.email, f.password.value); write(PIN, { user: user.id, pin: await scramble(f.pin.value), wrong: 0 }); settings(); return passed(); },
    async pin(f) {
      const p = myPin(); if (!p) return gatePass();
      if (p.pin === await scramble(f.pin.value)) { write(PIN, { ...p, wrong: 0 }); return passed(); }
      // After five wrong tries the PIN is gone, and only the password works.
      if (p.wrong >= 4) { write(PIN, null); gatePass(); $('.oops', box).textContent = 'Too many wrong tries. Please use the password.'; return; }
      write(PIN, { ...p, wrong: p.wrong + 1 }); f.pin.value = ''; f.pin.focus(); $('.oops', box).textContent = 'That PIN is not right.';
    },
    async password(f) {
      // The server may want a fresh sign-in, which the PIN does not give.
      try { await cloud.savePassword(f.password.value); } catch (e) { if (!/reauthenticat/i.test(e.message)) throw e; afterGate = newPassword; gatePass(); return; }
      open('Password changed', '<p>Use the new password next time you log in. Your other devices are logged out.</p><div class="row"><button class="btn teal" data-acc="close">Done</button></div>');
    },
    async up(f) { email = f.email.value.trim(); const now = await cloud.signUp(email, f.password.value, zoneHere()); if (!now) { wait(email, f.password.value); showPending(true); } },
    async in(f) { email = f.email.value.trim(); try { await cloud.signIn(email, f.password.value); } catch (e) { if (!/not confirmed/i.test(e.message)) throw e; wait(email, f.password.value); showPending(); } },
    async sendcode(f) { email = f.email.value.trim(); await cloud.sendCode(email); resetForm(); },
    async reset(f) {
      const password = f.password.value, here = !!user;
      await cloud.checkCode(email, f.code.value.replace(/\s/g, ''));
      // Typing the old password again is fine.
      const bad = await (reset = cloud.savePassword(password).then(() => null, (e) => (/different from the old/i.test(e.message) ? null : e)));
      if (bad) { newPassword(); throw bad; }
      if (here) return passed();
    },
    async kid(f) {
      const id = f.dataset.id, want = { display_name: f.elements.name.value.trim(), year_group: +f.year.value, ...(f.board && { on_leaderboard: f.board.checked }) }, bring = f.bring?.checked;
      const k = id ? await cloud.saveKid(id, want) : await cloud.addKid(want);
      swap(k);
      if (bring) await moveGuest(k);
      box.close(); await choose(kids.find((x) => x.id === k.id)); resume();
    },
    async delete() { await pushOff(); await cloud.deleteAccount(); box.close(); kids.forEach((k) => Progress.forget(k.id)); write(OUTBOX, []); write(BRAIN, {}); PitStop.forget(); Outbox.forget(); Trainer.forget(); SatsPrep.forget(); },
  };
  // Two quick changes go one after the other, so the second never undoes the first.
  let saving = Promise.resolve();
  const savePref = (el) => (saving = saving.then(async () => {
    const k = el.dataset.pref, v = el.type === 'checkbox' ? el.checked : k === 'preferred_hour' ? +el.value : el.value;
    try { account = await cloud.saveAccount(k ? { notification_prefs: { ...account.notification_prefs, [k]: v } } : { timezone: el.value }); remember(); if (el.tagName === 'SELECT') { await settings(); $(k ? `[data-pref="${k}"]` : '[data-zone]')?.focus(); } } catch (e) { await settings(); const p = $('#pushnote'); if (p) p.textContent = explain(e); }
  }));

  // ---- Starting up ----
  let ready = Promise.resolve();
  const remember = () => write(CACHE, { user: user.id, account, kids });
  const signedIn = async (who) => {
    if (who?.id === user?.id) { if (!who && read(CACHE)) { write(CACHE, null); hooks.render(); } return; }
    user = who; account = null; kids = []; notices = [];
    document.body.classList.toggle('signed', !!user);
    if (user) { write(PENDING, null); secret = ''; }
    if (!user) { sureUntil = 0; write(PIN, null); afterGate = null; kid = null; last = null; if (box.open) box.close(); write(CACHE, null); Progress.use(); Riders.load(); PitStop.load(); return hooks.render(); }
    // Show the last child at once from this device, so playing works offline too. Then check with the server.
    const id = read(ACTIVE), known = read(CACHE), fresh = known?.user !== user.id; if (fresh) sure();
    if (known?.user === user.id && known.kids.length) { ({ account, kids } = known); kid = kids.find((k) => k.id === id) || kids[0]; Progress.use(kid.id); hooks.render(); }
    try {
      const [a, list] = await Promise.all([cloud.account(), cloud.kids()]); if (user !== who) return;
      account = a; kids = list; remember(); cloud.seen().catch(() => {});
      const bad = await reset; if (box.open && !bad) box.close();
      if (!kids.length) { kid = null; Progress.use(); hooks.render(); if (fresh && !bad && !hooks.playing()) kidForm(); } else { await choose(kids.find((k) => k.id === id) || kids[0]); if (fresh && !bad && guestStars() && !hooks.playing()) offerGuest(); else resume(); }
      if (wantProgress) openProgress();
      await loadNotices();
      const seen = new URLSearchParams(location.search).get('notice'); if (seen) { markOpened([seen]); history.replaceState(null, '', location.pathname + location.hash); }
    } catch (e) { oops(e); hooks.render(); }
  };
  const start = (h) => {
    hooks = h; if (!on) return;
    Riders.attach({ cloud: () => cloud, kid: () => kid, kids: () => kids, get hasBoard() { return hasBoard(); }, hasRaces, open, closeBox: () => box.close(), explain, invite, oldBoard: boardView, loadOldBoard: () => loadBoard(), render: () => hooks.render(), show: h.show, play: h.race, confetti: h.confetti });
    PitStop.attach({ cloud: () => cloud, kid: () => kid, kids: () => kids, refresh: () => hooks.refresh() });
    Outbox.attach({ cloud: () => cloud, kid: () => kid, kids: () => kids }); ParentProgress.attach({ cloud: () => cloud, kid: () => kid, kids: () => kids });
    document.body.append(box); document.body.classList.add('cloud');
    document.addEventListener('click', (e) => { const b = e.target.closest('[data-acc]'); if (!b || b.disabled) return; const job = async () => { if (!cloud) await ready; return act[b.dataset.acc](b.dataset, b); }; busy(b, STRICT.includes(b.dataset.acc) && unsure() ? () => gate(job) : job); });
    box.addEventListener('cancel', () => { wanted = null; });
    document.addEventListener('submit', (e) => { const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault(); busy($('.btn', f), async () => { if (!cloud) await ready; return forms[f.dataset.form](f); }); });
    document.addEventListener('change', (e) => { if (e.target.matches('[data-pref],[data-zone]')) savePref(e.target); });
    addEventListener('online', () => { if (user) flush(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) return; askPuzzles(); askLive(); if ($('#lbrows') && !board.timer) loadBoard(); if (user) { flush(); loadNotices(); } else tryPending().catch(() => {}); });
    navigator.serviceWorker?.addEventListener('message', (e) => { if (e.data?.notice && user) loadNotices().then(() => markOpened([e.data.notice])); });
    // The link in our email was too old, or already used.
    if (/error_code=/.test(location.hash)) { try { history.replaceState(null, '', location.pathname + location.search); } catch {} if (pending()) { showPending(); $('.oops', box).textContent = 'That link is too old or was already used. Try “I tapped the link”, or ask for another email.'; } }
    ready = (config.cloud || makeCloud)(config).then((c) => { cloud = c; askPuzzles(); askLive(); c.watch(signedIn); }).catch((e) => { console.warn('Accounts are not available', e.message); throw e; }); ready.catch(() => {});
  };

  window.Accounts = {
    on, start, strip, banners, chips, planks, corner, finished, settings, stopsPlay, drawResult, openProgress,
    // Goes on the finish screen.
    result: () => (on ? `<div id="result" role="status">${resultText()}</div>` : ''),
    boardYear, get hasBoard() { return hasBoard(); }, hasRaces, get kidYear() { return kid?.year_group || 0; }, get canReport() { return !!kid && !!cloud?.reportQuestion; }, report: (row) => cloud.reportQuestion({ ...row, learner_id: kid.id }), get signedIn() { return !!user; },
    // Whether the next finished round earns XP.
    get earning() { return !!kid; }, get puzzleStarsLeft() { return puzzleStarsLeft(); }, get puzzlesOn() { return puzzlesOn(); }, get lastResult() { return last?.got || null; },
  };
})();
