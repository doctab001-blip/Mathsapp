// The card for a brain puzzle, the badges around it and the three totals on the finish screen. logic-puzzles.js makes the puzzles and app.js plays them.
//
// app.js keeps b = Brain.fresh() with the round, as plain data:
//   puzzle   the puzzle on the screen, or null      picked   the option the child tapped, or null
//   solved   puzzles answered right                 seen     'checkpoint' and 'final', once each was shown
//   since    when the puzzle opened, so its time does not count
(function () {
  const P = Pictures, UI = P.ui, STARS = 10, PUZZLES = 2, INK = '#1D3461', TEAL = '#0B7A75', GOLD = '#FFC53D', DARK = '#C98A00', PALE = '#E6F4F2';
  const f1 = (n) => +n.toFixed(1), at = (cx, cy, r, deg) => [f1(cx + r * Math.cos((deg * Math.PI) / 180)), f1(cy - r * Math.sin((deg * Math.PI) / 180))], path = (pts) => `M${pts.map((p) => p.join(' ')).join('L')}Z`, regular = (n, r, tilt = 0, c = 50) => Array.from({ length: n }, (_, i) => at(c, c, r, 90 + tilt + (i * 360) / n));
  const svg = (w, h, body, label) => `<svg class="pic" viewBox="0 0 ${f1(w)} ${f1(h)}" style="--w:${Math.round(w)}" role="img" aria-label="${label}">${body}</svg>`;
  const text = (x, y, s, size, fill = INK) => `<text x="${f1(x)}" y="${f1(y)}" text-anchor="middle" font-size="${size}" font-weight="700" fill="${fill}">${s}</text>`;
  const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  // ---- The big picture ----
  const DOT = { teal: TEAL, coral: '#D9583F', lilac: '#7F5FC9' };
  const matrix = ({ cols, look, colour, cells }) => {
    const w = cols === 2 ? 112 : 86, h = cols === 2 ? 84 : 58, rows = cells.length / cols;
    const dots = (n, x, y) => { const per = n > 6 ? 4 : 3, lines = Math.ceil(n / per); return Array.from({ length: n }, (_, i) => { const line = Math.floor(i / per), inLine = Math.min(per, n - line * per); return `<circle cx="${f1(x + ((i % per) - (inLine - 1) / 2) * 23)}" cy="${f1(y + (line - (lines - 1) / 2) * 23)}" r="9" fill="${DOT[colour]}"/>`; }).join(''); };
    // Blocks stand side by side in rows of 4, touching, so a child can count them like cubes.
    const blocks = (n, x, y) => { const k = 21, lines = Math.ceil(n / 4); return Array.from({ length: n }, (_, i) => { const line = Math.floor(i / 4), inLine = Math.min(4, n - line * 4); return `<rect x="${f1(x + ((i % 4) - inLine / 2) * k)}" y="${f1(y + (line - lines / 2) * k)}" width="${k - 1}" height="${k - 1}" rx="3" fill="${DOT[colour]}" stroke="#fff" stroke-width="1.500"/>`; }).join(''); };
    return svg(cols * w + 8, rows * h + 8, cells.map((n, i) => { const x = 4 + (i % cols) * w, y = 4 + Math.floor(i / cols) * h, none = n === null; return `<rect x="${x + 3}" y="${y + 3}" width="${w - 6}" height="${h - 6}" rx="13" fill="${none ? '#FFF6DA' : PALE}" stroke="${none ? DARK : '#8CC9C2'}" stroke-width="3" ${none ? 'stroke-dasharray="8 6"' : ''}/>${none ? text(x + w / 2, y + h / 2 + 11, '?', 32, '#7A5200') : look === 'dots' || look === 'blocks' ? (look === 'dots' ? dots : blocks)(n, x + w / 2, y + h / 2) : text(x + w / 2, y + h / 2 + 9, n, 26)}`; }).join(''),
      `A grid. ${Array.from({ length: rows }, (_, r) => `Row ${r + 1}: ${cells.slice(r * cols, r * cols + cols).map((n) => n ?? 'missing').join(', ')}`).join('. ')}`);
  };

  const ICON = {
    star: (x, y, r) => `<path d="${P.starD(x, y + r * 0.08, r * 1.12)}" fill="${GOLD}" stroke="${DARK}" stroke-width="2.500" stroke-linejoin="round"/>`,
    triangle: (x, y, r) => `<path d="M${x} ${f1(y - r)}L${f1(x + r)} ${f1(y + r * 0.8)}H${f1(x - r)}Z" fill="#35A590" stroke="#075953" stroke-width="2.500" stroke-linejoin="round"/>`,
    circle: (x, y, r) => `<circle cx="${x}" cy="${y}" r="${f1(r * 0.92)}" fill="#F0835F" stroke="#A8401A" stroke-width="2.500"/>`,
    square: (x, y, r) => `<rect x="${f1(x - r * 0.85)}" y="${f1(y - r * 0.85)}" width="${f1(r * 1.7)}" height="${f1(r * 1.7)}" rx="3" fill="#4A6FC0" stroke="${INK}" stroke-width="2.500"/>`,
  };
  // A number in place of a shape is a weight.
  const weight = (x, y, r, n) => `<rect x="${f1(x - r)}" y="${f1(y - r * 0.9)}" width="${2 * r}" height="${f1(r * 1.8)}" rx="5" fill="#FFF1C4" stroke="${DARK}" stroke-width="2.500"/>${text(x, y + r * 0.42, n, f1(r * 1.25))}`, put = (icon, x, y, r) => (ICON[icon] ? ICON[icon](x, y, r) : weight(x, y, r, icon));
  const spread = (left) => left.flatMap(([icon, n, sign]) => Array(n).fill([icon, sign])), read = ({ left, right }) => `${left.map(([icon, n, sign], i) => `${i ? { '+': 'and', '−': 'take away', '×': 'times' }[sign] : ''} ${!ICON[icon] ? `a weight of ${icon}` : sign === '×' ? icon : many(n, icon)}`).join(' ').trim()} ${left.some((l) => l[2] !== '+') ? 'is' : 'make'} ${right}`;
  const balance = ({ scales, lines }) => {
    const label = lines.map(read).join('. ');
    if (!scales) {
      const w = Math.max(...lines.map((l) => spread(l.left).length)) * 56 + 84;
      return svg(w, lines.length * 54 + 4, lines.map((l, k) => { const icons = spread(l.left), y = k * 54 + 28, from = (w - icons.length * 56 - 72) / 2; return `<rect x="2" y="${y - 24}" width="${w - 4}" height="48" rx="15" fill="${k % 2 ? '#F1F7FC' : PALE}"/>${icons.map(([icon, sign], i) => put(icon, from + 24 + i * 56, y, 16) + text(from + 52 + i * 56, y + 8, i < icons.length - 1 ? icons[i + 1][1] : '=', 23)).join('')}${text(from + icons.length * 56 + 38, y + 10, l.right, 29)}`; }).join(''), label);
    }
    const one = (l, x) => { const icons = spread(l.left), pan = (cx) => `<path d="M${cx} 50 ${cx - 32} 88M${cx} 50 ${cx + 32} 88" stroke="${INK}" stroke-width="2"/><path d="M${cx - 37} 88h74q-6 18-37 18t-37-18Z" fill="${TEAL}"/>`;
      return `<g transform="translate(${x} 0)"><path d="M83 48V146M50 148h66" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M40 50h86" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><circle cx="83" cy="48" r="8" fill="${GOLD}" stroke="${DARK}" stroke-width="2.500"/>${pan(40)}${pan(126)}${icons.map(([icon], i) => put(icon, 40 + (i - (icons.length - 1) / 2) * (icons.length > 2 ? 25 : 32), icons.length > 2 ? 76 : 73, icons.length > 2 ? 12 : 14)).join('')}<rect x="106" y="58" width="40" height="30" rx="6" fill="#FFF1C4" stroke="${DARK}" stroke-width="2.500"/>${text(126, 80, l.right, 21)}</g>`; };
    return svg(lines.length * 170, 156, lines.map((l, i) => one(l, i * 170 + 2)).join(''), `Balanced scales. ${label}`);
  };

  const cells = (code, k, x0 = 0, y0 = 0) => code.split('|').map((row, y) => [...row].map((c, x) => (c === '.' ? '' : `<rect x="${x0 + x * k + 1}" y="${y0 + y * k + 1}" width="${k - 2}" height="${k - 2}" rx="${k / 7}" fill="${c === 'O' ? GOLD : TEAL}" stroke="${c === 'O' ? DARK : '#075953'}" stroke-width="2.500"/>`)).join('')).join('');
  const sizeOf = (code) => { const g = code.split('|'); return [g[0].length, g.length]; };
  const inWords = (code) => code.split('|').map((row, i) => `row ${i + 1}: ${[...row].map((c) => ({ '.': 'gap', X: 'teal', O: 'gold' }[c])).join(', ')}`).join('; ');
  // The mirror line is labelled, and an arrow shows which way to turn.
  const ROUND = { 1: 'quarter turn', 2: 'half turn', 3: 'quarter turn' };
  const arrow = (cx, cy, n) => { const back = n === 3, r = 17, [x0, y0] = at(cx, cy, r, back ? 20 : 160), end = n === 2 ? (back ? 0 : -20) : back ? 160 : 20, [x1, y1] = at(cx, cy, r, end), dir = back ? 1 : -1, tip = at(x1, y1, 11, end + dir * 90), wing = [at(x1, y1, 8, end), at(x1, y1, 8, end + 180)]; return `<path d="M${x0} ${y0}A${r} ${r} 0 ${n === 2 ? 1 : 0} ${back ? 0 : 1} ${x1} ${y1}" fill="none" stroke="#D03E2B" stroke-width="4.500" stroke-linecap="round"/><path d="${path([wing[0], tip, wing[1]])}" fill="#D03E2B"/>`; };
  const RED = 'stroke="#D03E2B" stroke-width="4" stroke-dasharray="9 7" stroke-linecap="round"', ghost = (x, y, w, h) => `<rect x="${f1(x)}" y="${f1(y)}" width="${w}" height="${h}" rx="8" fill="#F1F7FC" stroke="#8DB4DE" stroke-width="2.500" stroke-dasharray="6 6"/>${text(x + w / 2, y + h / 2 + 10, '?', 30, '#5E94D1')}`, tag = (x, y, s, side = 'middle') => `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${side}" font-size="15" font-weight="700" fill="#A92E1D">${s}</text>`;
  const spatial = ({ shape, mirror, turn }) => {
    const k = shape.length < 7 ? 42 : 34, [w, h] = sizeOf(shape), W = w * k, H = h * k, label = `A shape on squares. ${inWords(shape)}${mirror ? `. The mirror line is ${mirror === 'flat' ? 'under it' : 'on its right'}` : ''}${turn ? `. An arrow shows a ${ROUND[turn]}${turn === 2 ? '' : turn === 3 ? ' anticlockwise' : ' clockwise'}` : ''}`;
    if (mirror === 'flat') { const full = Math.max(W, 40) + 180, x = (full - W) / 2; return svg(full, H * 2 + 52, `${cells(shape, k, x, 4)}<path d="M8 ${H + 26}H${full - 96}" ${RED}/>${tag(full - 4, H + 31, 'mirror line', 'end')}${ghost(x, H + 46, W, H)}`, label); }
    if (mirror && !turn) { const side = Math.max(W + 26, 50), full = side * 2; return svg(full, H + 40, `${cells(shape, k, side - 22 - W, 26)}<path d="M${side} 24V${H + 34}" ${RED}/>${tag(side, 15, 'mirror line')}${ghost(side + 22, 26, W, H)}`, label); }
    if (mirror) { const line = W + 26; return svg(line + 150, H + 40, `${cells(shape, k, 4, 26)}<path d="M${line} 24V${H + 34}" ${RED}/>${tag(line, 15, 'mirror line')}${arrow(line + 82, H / 2 + 22, turn)}${tag(line + 82, H / 2 + 58, ROUND[turn])}`, label); }
    return svg(W + (turn ? 136 : 20), H + 20, `${cells(shape, k, 10, 10)}${turn ? arrow(W + 78, H / 2 + 6, turn) + tag(W + 78, H / 2 + 42, ROUND[turn]) : ''}`, label);
  };
  const visual = (v) => (v ? { matrix, balance, spatial }[v.t](v) : '');

  // ---- One option ----
  const NAMED = { isosceles: [[50, 12], [78, 86], [22, 86]], scalene: [[24, 14], [92, 72], [10, 86]], rectangle: [[10, 28], [90, 28], [90, 72], [10, 72]], rhombus: [[50, 8], [80, 50], [50, 92], [20, 50]], parallelogram: [[32, 26], [94, 26], [68, 74], [6, 74]], trapezium: [[32, 26], [68, 26], [92, 74], [8, 74]], kite: [[50, 6], [80, 36], [50, 94], [20, 36]], arrowhead: [[50, 10], [88, 88], [50, 66], [12, 88]], square: [[18, 18], [82, 18], [82, 82], [18, 82]], hexagon: regular(6, 42), octagon: regular(8, 42, 22.5) };
  const blockAt = (x, y, k) => `<rect x="${f1(x)}" y="${f1(y)}" width="${k}" height="${k}" rx="3" fill="#35A590" stroke="#075953" stroke-width="2.500"/>`;
  const flat = (pts, label) => svg(100, 100, `<path d="${path(pts)}" fill="#BFE5DF" stroke="${TEAL}" stroke-width="5" stroke-linejoin="round"/>`, label);
  const isPicture = (code) => /^(grid|poly|dots|frac|shape|pairs|groups|net):/.test(code);
  const option = (code) => {
    const [kind, a, b, c] = code.split(':');
    if (kind === 'num') return `<span>${a}</span>`;
    if (kind === 'poly') return flat(regular(+a, +c, +b), `A shape with ${a} sides`);
    if (kind === 'shape') return flat(NAMED[a], a);
    if (kind === 'dots') return svg(100, 100, `<rect x="4" y="4" width="92" height="92" rx="16" fill="#fff" stroke="${INK}" stroke-width="4"/>${a.split(',').map((i) => `<circle cx="${24 + (i % 3) * 26}" cy="${24 + Math.floor(i / 3) * 26}" r="9" fill="${TEAL}"/>`).join('')}`, `A card with ${a.split(',').length} dots`);
    if (kind === 'pairs') { const n = +a, k = 17, tall = Math.ceil(n / 2); return svg(100, 100, Array.from({ length: n }, (_, i) => blockAt(31 + (i % 2) * 21, 50 - (tall * 19) / 2 + Math.floor(i / 2) * 19, k)).join(''), `${n} blocks in twos`); }
    if (kind === 'groups') { const g = a.split(',').map(Number), w = 150 / g.length; return svg(150, 84, g.map((n, j) => `<rect x="${f1(j * w + 3)}" y="8" width="${f1(w - 6)}" height="68" rx="13" fill="#fff" stroke="${INK}" stroke-width="3"/>${Array.from({ length: n }, (_, i) => { const two = Math.min(2, n - Math.floor(i / 2) * 2), lines = Math.ceil(n / 2); return blockAt(j * w + w / 2 + ((i % 2) - two / 2) * 18 + 1, 42 + (Math.floor(i / 2) - lines / 2) * 18 + 1, 15); }).join('')}`).join(''), `Groups of ${g.join(' and ')} blocks`); }
    if (kind === 'net') { const spots = regular(+a, 38), joins = b.split(',').map((j) => j.split('-')); return svg(100, 100, joins.map(([p, q]) => `<path d="M${spots[p].join(' ')}L${spots[q].join(' ')}" stroke="${INK}" stroke-width="4"/>`).join('') + spots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="${GOLD}" stroke="${DARK}" stroke-width="2.500"/>`).join(''), `${a} dots joined by ${many(joins.length, 'line')}`); }
    if (kind === 'grid') { const [w, h] = sizeOf(a), k = Math.min(38, Math.floor(92 / Math.max(w, h))); return svg(100, 100, cells(a, k, (100 - w * k) / 2, (100 - h * k) / 2), inWords(a)); }
    if (kind === 'frac') {
      const [n, d] = a.split('/').map(Number), label = `${n} of ${d} parts shaded`, look = (i) => `fill="${i < n ? TEAL : '#fff'}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"`;
      if (b === 'bar') return svg(150, 60, Array.from({ length: d }, (_, i) => `<rect x="${f1(3 + (i * 144) / d)}" y="6" width="${f1(144 / d)}" height="48" ${look(i)}/>`).join(''), label);
      return svg(100, 100, Array.from({ length: d }, (_, i) => { const p = at(50, 50, 44, 90 - (i * 360) / d), q = at(50, 50, 44, 90 - ((i + 1) * 360) / d); return `<path d="M50 50L${p}A44 44 0 0 1 ${q}Z" ${look(i)}/>`; }).join(''), label);
    }
    return `<span>${code}</span>`;
  };

  // ---- The card ----
  const fresh = () => ({ puzzle: null, picked: null, solved: 0, seen: [], since: 0 });
  // The puzzle that comes after question i of n, if any: one halfway (after question 5 of 10) and one after the last question.
  const slotAfter = (b, i, n) => { const slot = i === n - 1 ? 'final' : i === Math.floor(n / 2) - 1 ? 'checkpoint' : null; return b && !b.seen.includes(slot) ? slot : null; };
  const open = (b, slot, year, now) => { b.puzzle = LogicPuzzles.generateLogicPuzzle(year, slot); b.picked = null; b.seen.push(slot); b.since = now; };
  const pick = (b, given) => { b.picked = given; const right = given === b.puzzle.answer; if (right) b.solved++; return right; };
  // Gives back how long the puzzle was on the screen, in milliseconds.
  const close = (b, now) => { const ms = now - b.since; b.puzzle = b.picked = null; b.since = 0; return ms; };

  const NAME = { checkpoint: 'Mid-Ride Brain Break', final: 'Final Boss Puzzle' }, YES = ['Brain power!', 'Clever thinking!', 'You cracked it!'];
  const pill = (body) => `<span class="brainpill">${P.star()}<span>${body}</span></span>`;
  const breakBadge = () => pill('Logic Break');
  // left is how many puzzle stars the child can still get today, before this round. It is 0 without an account, so stars are only promised when they are real.
  const card = (b, left) => {
    const p = b.puzzle, done = b.picked !== null, pics = isPicture(p.options[0]), before = b.solved - (b.picked === p.answer ? 1 : 0), earning = left > before * STARS;
    return `<div class="puzzle">${pill(`${NAME[p.slot]}${earning ? ` • +${STARS} Bonus Stars` : ''}`)}${Sound.canRead ? `<div class="tools"><button class="chip read" data-say>${UI.sound} Read puzzle</button></div>` : ''}<h2 tabindex="-1" class="${p.prompt.length > 34 ? 'long' : 'mid'}">${p.prompt}</h2>${p.visual ? `<div class="vis">${visual(p.visual)}</div>` : ''}
      <div class="opts ${pics ? 'pics' : ''}">${p.options.map((o, i) => { const yes = done && o === p.answer, no = done && o === b.picked && !yes; return `<button data-pick="${i}" ${done ? 'disabled' : ''} class="${yes ? 'yes' : no ? 'no' : ''}"><span class="n">${yes ? UI.tick : i + 1}</span>${option(o)}</button>`; }).join('')}</div>${p.slot === 'final' && !done ? '<button class="skip" data-brain="skip">Skip</button>' : ''}</div>`;
  };
  const aha = (b) => { if (!b.puzzle || b.picked === null) return ''; const p = b.puzzle, right = b.picked === p.answer; return `<div class="fb aha"><span class="face">${UI.bulb}</span><div><strong>${right ? `Aha! ${YES[b.solved % YES.length]}` : 'Aha! Now you know the trick.'}</strong><p>${p.explanation}</p></div><button class="btn teal" data-brain="next">Next ${UI.next}</button></div>`; };

  // ---- The finish screen ----
  // got is the server's reply, 'later' when offline, or null while waiting. The stars are the server's number, because it keeps the day's limit.
  const starText = (b, got) => (!b.solved ? '0' : got === 'later' ? 'Saved for later' : !got ? '…' : got.more?.puzzle_stars_left === 0 && !got.more.puzzle_stars ? 'All earned today' : `+${got.more?.puzzle_stars || 0}`);
  const summary = (b, right, total, saved, got) => `<dl class="card brainsum"><div><dt>Maths Accuracy</dt><dd>${right} / ${total}</dd></div><div><dt>Brain Puzzles Solved</dt><dd>${b.solved} / ${PUZZLES}</dd></div>${saved ? `<div class="gold1"><dt>Total Bonus Stars Earned</dt><dd id="brainstars" role="status">${starText(b, got)}</dd></div>` : ''}</dl>`;
  const paint = (b, got) => { const el = document.getElementById('brainstars'); if (el && b) el.textContent = starText(b, got); };

  window.Brain = { STARS, PUZZLES, fresh, slotAfter, open, pick, close, card, aha, breakBadge, summary, paint, visual, option };
})();
