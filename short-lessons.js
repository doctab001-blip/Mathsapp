// Short Lessons: each topic's lesson is a few short parts, and together they teach every kind of question the topic asks.
// A part opens with one idea. Then each kind of question has an example, shown one step at a time, and one to try.
// The words are in questions/lessons-1-3.js, lessons-4-6.js and lessons-7-9.js. A lesson gives no stars or XP, and nothing about it is saved.
// The questions to try come from the topic's own makers, always from the same seed, so each lesson keeps the same ones.
// app.js shows it at #/lesson/<topic id> and keeps its place in l:
//   topic   part -1 is the list of parts   card where in the part   got parts finished
//   shown   steps showing in an example    wrong choices tried      done true once the try is right
// app.js also shows a part under a question in play, with explain(topic, skill).
(function () {
  const P = Pictures, UI = P.ui, LESSONS = window.LESSONS || {}, INK = '#1D3461', TEAL = '#0B7A75', RED = '#D9432F';
  const has = (topic) => Object.hasOwn(LESSONS, topic), address = (topic) => `#/lesson/${topic}`, at = (hash) => { const m = /^#\/lesson\/([\w-]+)$/.exec(hash); return m && has(m[1]) ? m[1] : ''; };
  const fresh = (topic) => ({ topic, part: -1, card: 0, shown: 1, wrong: [], done: false, got: [] });
  const show = (n) => String(n).replace('-', '−'), f1 = (n) => +n.toFixed(1);

  // ---- Pictures that only lessons need ----
  // Jumps on a number line. A bigger jump is drawn longer. Going down runs from right to left.
  const jump = ({ from, by, hide }) => {
    const most = Math.max(...by.map(Math.abs)), wide = by.map((b) => 46 + (44 * Math.abs(b)) / most), W = wide.reduce((a, b) => a + b, 0) + 72, down = by[0] < 0, x = [36], stop = [from];
    by.forEach((b, i) => { x.push(x[i] + wide[i]); stop.push(stop[i] + b); });
    const X = (i) => f1(down ? W - x[i] : x[i]), text = (a, y, s, c) => `<text x="${a}" y="${y}" text-anchor="middle" font-size="17" font-weight="600" fill="${c}">${s}</text>`, line = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
    return `<svg class="pic" viewBox="0 0 ${f1(W)} 104" style="--w:${Math.round(W)}" role="img" aria-label="A number line. Start at ${show(from)}. Then jump ${by.map((b) => `${b < 0 ? 'down' : 'up'} ${Math.abs(b)}`).join(', ')}">${line(`M14 68H${f1(W - 14)}`, INK, 4)}${by.map((b, i) => { const m = (X(i) + X(i + 1)) / 2; return line(`M${X(i)} 62Q${f1(m)} 8 ${X(i + 1)} 62`, TEAL, 3.5) + text(f1(m), 24, `${b < 0 ? '−' : '+'}${Math.abs(b)}`, TEAL); }).join('')}${stop.map((n, i) => line(`M${X(i)} 60V76`, INK, 3) + (hide && i === by.length ? text(X(i), 98, '?', RED) : text(X(i), 98, show(n), INK))).join('')}</svg>`;
  };
  // A multiplying grid. The numbers along the top and down the side make the ones inside.
  const box = ({ top, side, cells }, maths) => `<table class="lbox"><tr><td>×</td>${top.map((t) => `<th scope="col">${maths(t)}</th>`).join('')}</tr>${side.map((s, i) => `<tr><th scope="row">${maths(s)}</th>${cells[i].map((c) => `<td>${maths(c)}</td>`).join('')}</tr>`).join('')}</table>`;
  const lines = ({ rows }, maths) => `<div class="llines">${rows.map((r) => `<span>${maths(r)}</span>`).join('')}</div>`;
  const solids = ({ names }) => `<div class="lsolids">${names.map((n) => `<figure>${P.option(n)}<figcaption>${n}</figcaption></figure>`).join('')}</div>`;
  const draw = (v, maths) => { const own = v.t !== 'lines' || v.rows ? { jump, box, lines, solids }[v.t] : null; return own ? own(v, maths) : P.draw(v.t === 'grid2' ? { ...v, head: v.head.map(maths), rows: v.rows.map((r) => r.map(maths)) } : v); };
  const TALL = ['plane', 'coords', 'units', 'graph', 'bars', 'angles', 'array', 'dots', 'tree', 'cum', 'circ', 'trip'];
  const picture = (v, maths) => (v ? `<div class="vis ${TALL.includes(v.t) ? 'tall' : ''}">${draw(v, maths)}</div>` : '');

  // ---- What is in a lesson ----
  // A part is [name, idea, picture, line to remember, { kind of question: [question, picture, steps] }].
  // A kind of question can give the name of another one in the part instead, and then they share its example.
  const examples = (part) => Object.entries(part[4]).filter(([, e]) => Array.isArray(e)).map(([skill, e]) => ({ skill, e, tries: Object.entries(part[4]).filter(([k, x]) => k === skill || x === skill).map(([k]) => k) }));
  const cards = (part) => [{ t: 'idea' }, ...examples(part).flatMap(({ e, tries }) => [{ t: 'show', e }, ...tries.map((skill) => ({ t: 'turn', skill }))])];
  // The part and the example for one kind of question.
  const find = (topic, skill) => { for (const part of has(topic) ? LESSONS[topic].parts : []) if (Object.hasOwn(part[4], skill)) { const e = part[4][skill]; return { part, e: Array.isArray(e) ? e : part[4][e] }; } };

  const topicOf = (id) => Maths.YEARS.flatMap((y) => y.topics).find((t) => t.id === id);
  const seeded = (text) => { let s = 7; for (const c of text) s = (s * 31 + c.charCodeAt(0)) % 2147483647; return () => (s = (s * 48271) % 2147483647) / 2147483647; };
  const tries = {};
  // One question of this kind to try, as choices. It is never the same as the example.
  const turn = (topic, skill) => {
    const key = `${topic}/${skill}`; if (tries[key]) return tries[key];
    const t = topicOf(topic), make = t.levels.find((l) => l[skill])[skill], shown = find(topic, skill).e;
    const round = Maths.makeRound({ questionCount: { easy: 6 }, year: t.year, levels: [{ [skill]: make }] }, 0, { rand: seeded(key), choose: 3 });
    const q = round.find((x) => x.prompt !== shown[0]) || round.find((x) => JSON.stringify(x.visual) !== JSON.stringify(shown[1])) || round[0];
    // Numbers go in order of size.
    const size = (o) => (/^[£−]?\d[\d,]*(\.\d+)?$/.test(o) ? parseFloat(o.replace(/[£,]/g, '').replace('−', '-')) : NaN), options = q.options.some((o) => Number.isNaN(size(o))) ? q.options : [...q.options].sort((a, b) => size(a) - size(b));
    return (tries[key] = { ...q, options });
  };
  const label = (q, o, maths) => (q.pictures ? P.option(o) : `<span>${maths(`${q.pre || ''}${/^−?\d{4,}$/.test(o) ? Maths.make.comma(+o.replace('−', '-')) : o}${q.unit ? (q.unit === '°' || q.unit === '%' ? '' : '\u00a0') + q.unit : ''}`)}</span>`);

  // ---- The screens ----
  const NAMES = { idea: 'The big idea', show: 'Watch one', turn: 'Your turn' };
  // Words with a sum in them: a line can break before the equals sign, but not around the other signs.
  const sayer = (maths) => (s) => maths(s.replace(/ ([+−×÷]) /g, '\u00a0$1\u00a0'));
  const reader = () => (Sound.canRead ? `<button class="chip read" data-lesson="say">${UI.sound} Read to me</button>` : '');
  const screen = (l, { year, name, maths, buddy }) => {
    const say = sayer(maths), { title, parts } = LESSONS[l.topic], menu = l.part < 0, part = parts[l.part];
    const head = `<div class="wrap lesson1"><header class="lhead"><img src="${buddy.hop}" width="${buddy.hopW}" height="220" alt="${buddy.name}"><div><p>Year ${year} · ${maths(menu ? name : title)}</p><h1 tabindex="-1">${maths(menu ? title : part[0])}</h1></div></header>`;
    if (menu) {
      const next = parts.findIndex((_, i) => !l.got.includes(i));
      return `${head}<div class="stage"><section class="board lboard"><p class="lidea">${parts.length} short parts. Do them all, or pick the one you need.</p><ol class="lparts">${parts.map((p, i) => `<li><button data-lesson="part:${i}" class="${l.got.includes(i) ? 'got' : ''}"><i>${l.got.includes(i) ? `${UI.tick}<span class="sr">Done</span>` : i + 1}</i><span>${maths(p[0])}</span></button></li>`).join('')}</ol></section></div>
        <div class="row lrow">${next < 0 ? `<button class="btn coral" data-level="0">Start Easy ${UI.next}</button><button class="btn quiet" data-topic="${l.topic}">Choose a level</button>` : `<button class="btn teal" data-lesson="part:${next}">${l.got.length ? 'Next part' : 'Start'} ${UI.next}</button>`}</div></div>`;
    }
    const all = cards(part), c = all[l.card], last = l.card === all.length - 1, steps = c.e?.[2];
    const dots = `<div class="lbar"><b>${NAMES[c.t]}</b><span role="img" aria-label="Card ${l.card + 1} of ${all.length}">${all.map((x, i) => `<i class="${x.t} ${i < l.card || (i === l.card && l.done) ? 'got' : i === l.card ? 'now1' : ''}"></i>`).join('')}</span></div>`;
    const body = {
      idea: () => `<p class="lidea">${say(part[1])}</p>${picture(part[2], maths)}`,
      show: () => `<h2>${maths(c.e[0])}</h2>${picture(c.e[1], maths)}<ol class="steps lsteps" aria-live="polite">${steps.slice(0, l.shown).map((s) => `<li><span>${say(s)}</span></li>`).join('')}</ol>`,
      turn: () => { const q = turn(l.topic, c.skill), long = (n) => !q.pictures && q.options.some((o) => (o + (q.unit || '')).length > n), wide = long(9); return `<h2>${maths(q.prompt)}</h2>${picture(q.visual, maths)}<div class="opts ${q.pictures ? 'pics' : wide ? 'words one' : `${q.options.length === 3 ? 'cols3' : ''} ${long(6) ? 'longer' : ''}`}">${q.options.map((o, i) => { const yes = l.done && o === q.answer, no = l.wrong.includes(o); return `<button data-lesson="pick:${i}" ${l.done || no ? 'disabled' : ''} class="${yes ? 'yes' : no ? 'no' : ''}"><span class="n">${yes ? UI.tick : no ? UI.cross : i + 1}</span>${label(q, o, maths)}</button>`; }).join('')}</div>
        <div class="lsay" role="status">${l.done ? `<strong>You’ve got it!</strong><p>${say(q.explain)}</p>` : l.wrong.length ? `<strong>Not quite. Have another go!</strong><p>${[].concat(q.hint).map(say).join(' ')}</p>` : ''}</div>`; },
    }[c.t]();
    const tip = last && l.done ? `<p class="ltip">${UI.bulb}<span><b>Remember:</b> ${say(part[3])}</span></p>` : '';
    const on = c.t === 'show' && l.shown < steps.length ? `<button class="btn teal" data-lesson="step">Next step ${UI.next}</button>` : c.t === 'turn' && !l.done ? '' : last ? `<button class="btn teal" data-lesson="end">${parts.every((_, i) => i === l.part || l.got.includes(i)) ? 'Finish' : 'Next part'} ${UI.next}</button>`
      : `<button class="btn teal" data-lesson="next">${all[l.card + 1].t === 'turn' && c.t === 'show' ? 'My turn' : all[l.card + 1].t === 'show' ? 'Show me' : 'Next'} ${UI.next}</button>`;
    return `${head}${dots}<div class="stage"><section class="board lboard">${reader()}${body}${tip}</section></div><div class="row lrow"><button class="btn quiet" data-lesson="back">${UI.back} ${l.card ? 'Back' : 'All parts'}</button>${on}</div></div>`;
  };
  // Under a question in play: the part that teaches this kind of question, with its whole example.
  const explain = (topic, skill, maths) => {
    const got = find(topic, skill); if (!got) return '';
    const say = sayer(maths), { part, e } = got;
    return `<section class="card how" id="how" aria-label="How to do it"><header><h3 tabindex="-1">${UI.bulb} ${maths(part[0])}</h3>${Sound.canRead ? `<button class="chip read" data-how="say">${UI.sound} Read to me</button>` : ''}</header><p class="lidea">${say(part[1])}</p>${e[1] ? '' : picture(part[2], maths)}
      <div class="howone"><small>Here is one like it</small><h4>${maths(e[0])}</h4>${picture(e[1], maths)}<ol class="steps lsteps">${e[2].map((s) => `<li><span>${say(s)}</span></li>`).join('')}</ol></div><p class="ltip">${UI.bulb}<span><b>Remember:</b> ${say(part[3])}</span></p></section>`;
  };
  const explains = (topic, skill) => !!find(topic, skill);
  const explainWords = (topic, skill) => { const { part, e } = find(topic, skill); return [part[1], e[0], ...e[2]]; };
  // The words on the card, for the voice, as a list of the pieces below.
  const words = (l) => {
    const { parts } = LESSONS[l.topic]; if (l.part < 0) return [];
    const part = parts[l.part], c = cards(part)[l.card]; if (c.t === 'idea') return [part[1]]; if (c.t === 'show') return [c.e[0], ...c.e[2].slice(0, l.shown)];
    const q = turn(l.topic, c.skill); return [l.done ? q.explain : q.prompt];
  };
  // Every fixed text the voice can be asked for, one short piece each, so that they can be recorded ahead (api/_voice/record.py).
  const pieces = (ids = Object.keys(LESSONS)) => [...new Set(ids.flatMap((id) => LESSONS[id].parts.flatMap((part) => [part[1], part[3], ...examples(part).flatMap(({ e, tries }) => [e[0], ...e[2], ...tries.flatMap((skill) => { const q = turn(id, skill); return [q.prompt, q.explain]; })])])))];
  // One tap. Gives back what to do next: { top } goes to the top of a new card, { sound } plays a sound.
  const act = (l, what) => {
    const to = (more) => { Object.assign(l, { shown: 1, wrong: [], done: false }, more); return { top: true, sound: 'hop' }; }, { parts } = LESSONS[l.topic];
    if (what.startsWith('part:')) return to({ part: +what.slice(5), card: 0 });
    if (l.part < 0) return {};
    const all = cards(parts[l.part]), c = all[l.card];
    if (what === 'next' && l.card < all.length - 1) return to({ card: l.card + 1 });
    if (what === 'back') return { ...(l.card ? to({ card: l.card - 1 }) : to({ part: -1 })), sound: '' };
    if (what === 'step' && l.shown < c.e?.[2].length) { l.shown++; return { sound: 'hop', focus: '.lrow .teal' }; }
    // After a part comes the next one not done yet, or the list when all are done.
    if (what === 'end' && l.done) { if (!l.got.includes(l.part)) l.got.push(l.part); const n = parts.length, next = parts.map((_, i) => (l.part + 1 + i) % n).find((i) => !l.got.includes(i)); return { ...to({ part: next ?? -1, card: 0 }), sound: next === undefined ? 'finish' : 'hop', party: next === undefined }; }
    if (what.startsWith('pick:') && c.t === 'turn' && !l.done) { const q = turn(l.topic, c.skill), o = q.options[what.slice(5)]; if (o === q.answer) { l.done = true; return { sound: 'right', party: true, focus: '.lrow .teal' }; } if (!l.wrong.includes(o)) l.wrong.push(o); return { sound: 'miss', focus: '.opts button:not(:disabled)' }; }
    return {};
  };
  window.ShortLessons = { has, address, at, fresh, screen, words, act, draw, cards, examples, turn, find, explain, explains, explainWords, pieces };
})();
