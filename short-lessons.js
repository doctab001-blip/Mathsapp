// Short Lessons: a quick look at one idea before the questions. Each has three cards: the big idea, an example shown one step at a time, and one go.
// The words are in questions/lessons-1-3.js, lessons-4-6.js and lessons-7-9.js. A lesson gives no stars or XP, and nothing about it is saved.
// app.js shows it at #/lesson/<topic id> and keeps its place in l:
//   topic   card 0 to 2   shown  steps showing on card 1   wrong  choices tried on card 2   done  true once it is right
(function () {
  const P = Pictures, UI = P.ui, LESSONS = window.LESSONS || {}, INK = '#1D3461', TEAL = '#0B7A75', RED = '#D9432F';
  const has = (topic) => Object.hasOwn(LESSONS, topic), address = (topic) => `#/lesson/${topic}`, at = (hash) => { const m = /^#\/lesson\/([\w-]+)$/.exec(hash); return m && has(m[1]) ? m[1] : ''; };
  const fresh = (topic) => ({ topic, card: 0, shown: 1, wrong: [], done: false });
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
  const draw = (v, maths) => { const own = { jump, box, lines }[v.t]; return own ? own(v, maths) : P.draw(v.t === 'grid2' ? { ...v, head: v.head.map(maths), rows: v.rows.map((r) => r.map(maths)) } : v); };
  const TALL = ['plane', 'coords', 'units', 'graph', 'bars', 'angles', 'array'];
  const picture = (v, maths) => (v ? `<div class="vis ${TALL.includes(v.t) ? 'tall' : ''}">${draw(v, maths)}</div>` : '');

  // ---- The three cards ----
  // The right choice comes first in the file. Here numbers go in order of size, and the rest are turned round by an amount that depends on the topic.
  const choices = (topic) => {
    const list = LESSONS[topic].turn[2], n = list.map((o) => (/^[£−]?\d[\d,]*(\.\d+)?(p|°|%| ml| (sq )?cm[²³]?|π cm³)?$/.test(o) ? parseFloat(o.replace(/[£,]/g, '').replace('−', '-')) : NaN));
    if (!n.some(Number.isNaN)) return list.map((o, i) => [o, n[i]]).sort((a, b) => a[1] - b[1]).map(([o]) => o);
    const k = [...topic].reduce((s, c) => s + c.charCodeAt(0), 0) % list.length; return [...list.slice(k), ...list.slice(0, k)];
  };
  const NAMES = ['The big idea', 'Watch one', 'Your turn'];
  const screen = (l, { year, name, maths, buddy }) => {
    // Words with a sum in them: a line can break before the equals sign, but not around the other signs.
    const say = (s) => maths(s.replace(/ ([+−×÷]) /g, '\u00a0$1\u00a0'));
    const L = LESSONS[l.topic], [question, pic, steps] = L.show, all = l.shown >= steps.length;
    const dots = `<ol class="ldots" aria-label="Card ${l.card + 1} of 3">${NAMES.map((n, i) => `<li class="${i === l.card ? 'now1' : i < l.card || l.done ? 'got' : ''}" ${i === l.card ? 'aria-current="step"' : ''}><i>${i < l.card || l.done ? UI.tick : i + 1}</i><span>${n}</span></li>`).join('')}</ol>`;
    const body = [
      () => `<p class="lidea">${say(L.idea[0])}</p>${picture(L.idea[1], maths)}`,
      () => `<h2>${maths(question)}</h2>${picture(pic, maths)}<ol class="steps lsteps" aria-live="polite">${steps.slice(0, l.shown).map((s) => `<li><span>${say(s)}</span></li>`).join('')}</ol>`,
      () => { const [q, v, [right], why] = L.turn; return `<h2>${maths(q)}</h2>${picture(v, maths)}<div class="opts ${L.turn[2].some((o) => o.length > 9) ? 'words one' : L.turn[2].length === 3 ? 'cols3' : ''}">${choices(l.topic).map((o, i) => { const yes = l.done && o === right, no = l.wrong.includes(o); return `<button data-lesson="pick:${i}" ${l.done || no ? 'disabled' : ''} class="${yes ? 'yes' : no ? 'no' : ''}"><span class="n">${yes ? UI.tick : no ? UI.cross : i + 1}</span><span>${maths(o)}</span></button>`; }).join('')}</div>
        <div class="lsay" role="status">${l.done ? `<strong>You’ve got it!</strong><p>${say(why)}</p>` : l.wrong.length ? '<strong>Not quite. Have another go!</strong><p>You can go back and look at the example again.</p>' : ''}</div>`; },
    ][l.card]();
    const tip = l.card === 2 && l.done ? `<p class="ltip">${UI.bulb}<span><b>Remember:</b> ${say(L.tip)}</span></p>` : '';
    const back = l.card && !l.done ? `<button class="btn quiet" data-lesson="back">${UI.back} Back</button>` : '';
    const on = l.card === 0 ? `<button class="btn teal" data-lesson="next">Show me ${UI.next}</button>` : l.card === 1 ? (all ? `<button class="btn teal" data-lesson="next">My turn ${UI.next}</button>` : `<button class="btn teal" data-lesson="step">Next step ${UI.next}</button>`)
      : l.done ? `<button class="btn coral" data-level="0">Start Easy ${UI.next}</button><button class="btn quiet" data-topic="${l.topic}">Choose a level</button>` : '';
    return `<div class="wrap lesson1"><header class="lhead"><img src="${buddy.hop}" width="${buddy.hopW}" height="220" alt="${buddy.name}"><div><p>Year ${year} · ${maths(name)}</p><h1 tabindex="-1">${maths(L.title)}</h1></div></header>${dots}
      <div class="stage"><section class="board lboard">${Sound.canRead ? `<button class="chip read" data-lesson="say">${UI.sound} Read to me</button>` : ''}${body}${tip}</section></div><div class="row lrow">${back}${on}</div></div>`;
  };
  // The words on the card, for the voice.
  const words = (l) => { const L = LESSONS[l.topic]; return l.card === 0 ? L.idea[0] : l.card === 1 ? [L.show[0], ...L.show[2].slice(0, l.shown)].join('. ') : l.done ? `${L.turn[3]} Remember: ${L.tip}` : L.turn[0]; };
  // One tap. Gives back what to do next: { top } goes to the top of a new card, { sound } plays a sound.
  const act = (l, what) => {
    if (what === 'next' && l.card < 2) { l.card++; return { top: true, sound: 'hop' }; }
    if (what === 'back' && l.card) { l.card--; return { top: true }; }
    if (what === 'step') { l.shown++; return { sound: 'hop', focus: '.lrow .teal' }; }
    if (what.startsWith('pick:') && !l.done) { const o = choices(l.topic)[what.slice(5)]; if (o === LESSONS[l.topic].turn[2][0]) { l.done = true; return { sound: 'right', party: true, focus: '.lrow .coral' }; } if (!l.wrong.includes(o)) l.wrong.push(o); return { sound: 'miss', focus: '.opts button:not(:disabled)' }; }
    return {};
  };
  window.ShortLessons = { has, address, at, fresh, screen, words, act, draw, choices };
})();
