// What a child has done so far, kept in this browser only.
(function () {
  const KEY = 'hopscotch-maths-v2', OLD = 'hopscotch-stars';
  const fresh = () => ({ stars: {}, best: {}, skills: {}, streak: { last: '', days: 0 }, muted: false, length: 'full' });
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  let data = Object.assign(fresh(), read(KEY));
  // The first version kept one score out of 8 for each topic. Count it as the Easy level.
  if (!read(KEY)) for (const [id, n] of Object.entries(read(OLD) || {})) data.stars[id] = [n >= 8 ? 3 : n >= 5 ? 2 : n > 0 ? 1 : 0, 0, 0];
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {} };
  const day = (back = 0) => { const d = new Date(); d.setDate(d.getDate() - back); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

  window.Progress = {
    get muted() { return data.muted; }, set muted(v) { data.muted = v; keep(); },
    get length() { return data.length; }, set length(v) { data.length = v; keep(); },
    stars: (id) => data.stars[id] || [0, 0, 0],
    // Best share right first time at one level, as a percentage.
    best: (id, level) => (data.best[id] || [])[level],
    yearStars: (year) => year.topics.reduce((n, t) => n + (data.stars[t.id] || []).reduce((a, b) => a + b, 0), 0),
    // How often a sub-skill was right first time: [right, asked].
    skill: (id, name) => (data.skills[id] || {})[name] || [0, 0],
    streak: () => ([day(), day(1)].includes(data.streak.last) ? data.streak.days : 0),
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
      if (data.streak.last !== day()) data.streak = { days: this.streak() + 1, last: day() };
      keep();
    },
    clear() { const { muted, length } = data; data = { ...fresh(), muted, length }; keep(); try { localStorage.removeItem(OLD); } catch {} },
  };
})();
