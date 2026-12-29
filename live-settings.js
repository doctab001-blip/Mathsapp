// What an admin can change while the game is running (migration 015): topics that are switched off or have a different round length,
// announcements, and whether the leaderboard is on. It needs no sign-in, and it sends nothing about anyone.
// The device remembers the last answer, so it also holds without internet. A database without migration 015 changes nothing.
(function () {
  const KEY = 'hopscotch-maths-live', CLOSED = 'hopscotch-maths-closed', NONE = { topics: [], news: [], board: true, freezes: 2 };
  const read = (k, none) => { try { return JSON.parse(localStorage.getItem(k)) ?? none; } catch { return none; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), STAGES = ['y1_3', 'y4_6', 'y7_9'];
  let now = { ...NONE, ...read(KEY, {}) };

  // Every topic keeps its own numbers in "own", so a change that is taken back leaves nothing behind.
  const apply = () => {
    const by = Object.fromEntries(now.topics.map((t) => [t.topic_id, t]));
    for (const y of Maths.YEARS) for (const t of y.topics) {
      const o = by[t.id]; t.own ||= t.questionCount; t.off = o?.is_enabled === false;
      t.questionCount = Object.fromEntries(Maths.LEVELS.map((l) => { const n = o?.[`${l}_count`]; return [l, n >= 10 && n <= 20 ? n : t.own[l]]; }));
    }
  };
  apply();

  // True if something changed, so the screen should be drawn again.
  const load = async (cloud) => {
    if (!cloud?.liveSettings) return false;
    const fresh = { ...NONE, ...await cloud.liveSettings() }, same = JSON.stringify(fresh) === JSON.stringify(now);
    now = fresh; write(KEY, now); apply(); return !same;
  };

  // The announcements for everyone, and for this school year if there is one. Closed ones stay closed on this device.
  const current = (year) => { const t = Date.now(), closed = read(CLOSED, []); return now.news.filter((n) => (n.audience === 'all' || (year && n.audience === STAGES[Math.floor((year - 1) / 3)])) && !closed.includes(n.id) && Date.parse(n.starts_at) <= t && !(n.ends_at && Date.parse(n.ends_at) <= t)); };
  const banner = (year) => current(year).slice(0, 2).map((n) => `<aside class="news" aria-label="Announcement"><div><b>${esc(n.title)}</b><p>${esc(n.body)}</p></div><button class="chip" data-news="${esc(n.id)}" aria-label="Close this announcement">${Pictures.ui.cross}</button></aside>`).join('');
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-news]'); if (!b) return; write(CLOSED, [...read(CLOSED, []), b.dataset.news].slice(-50)); b.closest('.news').remove(); document.querySelector('#app h1')?.focus({ preventScroll: true }); });

  window.LiveSettings = { load, banner, isOff: (id) => Maths.YEARS.some((y) => y.topics.some((t) => t.id === id && t.off)), get board() { return now.board; }, get freezes() { return now.freezes; } };
})();
