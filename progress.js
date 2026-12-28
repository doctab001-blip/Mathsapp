// What a child has done so far, kept in this browser. With an account, each child has a separate copy
// here, and accounts.js keeps it in step with the server.
(function () {
  const KEY = 'hopscotch-maths-v2', OLD = 'hopscotch-stars';
  const fresh = () => ({ stars: {}, best: {}, skills: {}, streak: { last: '', days: 0 }, muted: false, length: 'full', calm: false, mix: { day: '', year: 0 } });
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  let key = KEY, data = Object.assign(fresh(), read(KEY));
  // The first version kept one score out of 8 for each topic. Count it as the Easy level.
  if (!read(KEY)) for (const [id, n] of Object.entries(read(OLD) || {})) data.stars[id] = [n >= 8 ? 3 : n >= 5 ? 2 : n > 0 ? 1 : 0, 0, 0];
  const keep = () => { try { localStorage.setItem(key, JSON.stringify(data)); } catch {} };
  const day = (back = 0) => { const d = new Date(); d.setDate(d.getDate() - back); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

  window.Progress = {
    get muted() { return data.muted; }, set muted(v) { data.muted = v; keep(); },
    get length() { return data.length; }, set length(v) { data.length = v; keep(); },
    get calm() { return data.calm; }, set calm(v) { data.calm = v; keep(); },
    stars: (id) => data.stars[id] || [0, 0, 0],
    // Best share right first time at one level, as a percentage.
    best: (id, level) => (data.best[id] || [])[level],
    yearStars: (year) => year.topics.reduce((n, t) => n + (data.stars[t.id] || []).reduce((a, b) => a + b, 0), 0),
    // How often a sub-skill was right first time: [right, asked].
    skill: (id, name) => (data.skills[id] || {})[name] || [0, 0],
    streak: () => ([day(), day(1), ...(data.streak.freezes ? [day(2)] : [])].includes(data.streak.last) ? data.streak.days : 0),
    get lastDay() { return data.streak.last; },
    answered(id, skill, first) {
      const s = ((data.skills[id] ||= {})[skill] ||= [0, 0]);
      s[0] += first ? 1 : 0; s[1]++;
      // Older answers slowly count for less, so the figure follows how the child is doing now.
      if (s[1] > 40) { s[0] /= 2; s[1] /= 2; }
      keep();
    },
    finished(id, level, stars, percent) {
      const s = [...this.stars(id)], b = data.best[id] || [];
      s[level] = Math.max(s[level], stars); b[level] = Math.max(b[level] || 0, percent);
      data.stars[id] = s; data.best[id] = b;
      this.played();
    },
    // Any finished round keeps the streak going.
    played() { if (data.streak.last !== day()) data.streak = { ...data.streak, days: this.streak() + 1, last: day() }; keep(); },
    // The Daily Mix: whether today's is done, and the year picked for it (0 until one is picked). It has no topic, so it gives no topic stars.
    get mixDone() { return data.mix.day === day(); }, get mixYear() { return data.mix.year; }, set mixYear(year) { data.mix = { ...data.mix, year }; keep(); },
    finishedMix() { data.mix = { ...data.mix, day: day() }; this.played(); },
    // Switches to one child's copy, or back to the copy for playing without an account.
    use(id) { const { muted, length } = data; key = id ? `${KEY}:${id}` : KEY; data = { ...Object.assign(fresh(), read(key)), muted, length }; },
    // Takes in what the server knows. The better score wins, so a round played offline is not lost.
    merge({ stars, best, skills, streak }) {
      for (const [mine, theirs] of [[data.stars, stars], [data.best, best]]) for (const id in theirs) mine[id] = [0, 1, 2].map((l) => Math.max((mine[id] || [])[l] || 0, theirs[id][l] || 0));
      if (skills && Object.keys(skills).length) data.skills = skills;
      if (streak) data.streak = streak;
      keep();
    },
    get skills() { return data.skills; },
    // What was earned on this device without an account.
    get guest() { const g = key === KEY ? data : read(KEY) || fresh(); return { stars: g.stars, best: g.best, skills: g.skills, streak: g.streak }; },
    // Those stars now belong to a child, so playing without an account starts from nothing again.
    guestMoved() { const none = { ...fresh(), muted: data.muted, length: data.length }; if (key === KEY) { data = none; keep(); } else { try { localStorage.setItem(KEY, JSON.stringify(none)); } catch {} } },
    forget(id) { try { localStorage.removeItem(`${KEY}:${id}`); } catch {} },
    clear() { const { muted, length } = data; data = { ...fresh(), muted, length }; keep(); try { localStorage.removeItem(OLD); } catch {} },
  };
})();
