// The gold hint bulb on the question card. It opens a small drawing that shows how to start and never says the answer.
// HintBulb.make(question, topicId) gives { kind, picture, clue }. The clue is one line of 15 words or fewer.
//   number     a number line with jumps, or dots in equal groups
//   fraction   a fraction bar, or a hundred square for percentages
//   shape      a shape outline with its parts named
//   clue       only the line of words, for every other topic
(function () {
  const P = Pictures, INK = '#1D3461', TEAL = '#0B7A75', GOLD = '#FFC53D', DARK = '#C98A00', SOFT = '#EAF4FB', MINT = '#A5D3CB', RED = '#D9432F';
  const f1 = (n) => +(+n).toFixed(1), rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const svg = (w, h, body, label) => `<svg class="pic" viewBox="0 0 ${f1(w)} ${f1(h)}" style="--w:${Math.round(w)}" role="img" aria-label="${label}">${body}</svg>`;
  const T = (x, y, s, o = {}) => `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${o.a || 'middle'}" font-size="${o.s || 16}" font-weight="600" fill="${o.f || INK}" stroke="#FFFDF5" stroke-width="4" stroke-linejoin="round" paint-order="stroke">${s}</text>`;
  const L = (d, c = INK, w = 4, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
  const F = (d, f = SOFT) => `<path d="${d}" fill="${f}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
  const show = (n) => String(+n.toFixed(4)).replace('-', '−').replace(/^(−?\d+)/, (w) => w.replace(/\B(?=(\d{3})+(?!\d))/g, ',')), number = (s) => +s.replace(/,/g, '').replace('−', '-');

  // ---- Numbers ----
  // Jumps along a line. stops are labels under the line, jumps the labels above it.
  const line = (stops, jumps, label) => {
    const n = jumps.length, gap = Math.min(96, 330 / n), x = (i) => 30 + i * gap, W = 60 + n * gap;
    return svg(W, 104, L(`M14 66H${f1(W - 14)}`) + jumps.map((j, i) => L(`M${f1(x(i))} 60Q${f1(x(i) + gap / 2)} ${gap < 50 ? 26 : 12} ${f1(x(i + 1))} 60`, TEAL, 3.5) + (j ? T(x(i) + gap / 2, gap < 50 ? 30 : 24, j, { f: TEAL }) : '')).join('')
      + stops.map((s, i) => L(`M${f1(x(i))} 58V74`, INK, 3) + (s === '' ? '' : T(x(i), 95, s, s === '?' ? { f: RED, s: 20 } : {}))).join(''), label);
  };
  // 34 is jumped as 30, then 4. A number up to 10 is jumped in ones.
  const parts = (b) => {
    if (Number.isInteger(b) && b > 0 && b <= 10) return Array(b).fill(1);
    if (!Number.isInteger(b)) return [b];
    const p = [...String(b)].map((d, i, all) => d * 10 ** (all.length - 1 - i)).filter(Boolean); return p.length > 4 ? [b] : p;
  };
  const jumpLine = (a, op, b) => { const p = parts(b), ones = p.length > 4; return line([show(a), ...p.slice(1).map(() => ''), '?'], p.map((n) => (ones ? '' : `${op}${show(n)}`)), `A number line. Start at ${show(a)} and jump ${op === '+' ? 'forward' : 'back'} ${show(b)}`); };
  const dots = (rows, cols, say) => { const k = Math.min(28, 320 / cols), w = cols * k; return svg(w + 12, rows * k + 8, rep(rows, (r) => `<rect x="4" y="${f1(5 + r * k)}" width="${f1(w + 4)}" height="${f1(k - 3)}" rx="9" fill="${r % 2 ? '#FFF1C9' : '#DDF3EF'}"/>` + rep(cols, (c) => `<circle cx="${f1(6 + k / 2 + c * k)}" cy="${f1(3.5 + k / 2 + r * k)}" r="${f1(k * 0.3)}" fill="${r % 2 ? GOLD : TEAL}"/>`)), say || `${rows} rows of ${cols} dots`); };
  // 23 × 6 as a box cut into 20 × 6 and 3 × 6.
  const boxes = (a, b) => {
    const split = (n) => { const p = [...String(n)].map((d, i, all) => d * 10 ** (all.length - 1 - i)).filter(Boolean); return p.length ? p : [0]; }, big = Math.max(a, b), small = Math.min(a, b), X = split(big), Y = small < 13 ? [small] : split(small);
    if (X.length > 4 || Y.length > 2) return '';
    const w = 330 / X.length, h = 40; return svg(396, 34 + Y.length * h, X.map((x, i) => T(56 + i * w + w / 2, 18, show(x))).join('') + Y.map((y, j) => T(28, 52 + j * h, show(y)) + X.map((x, i) => `<rect x="${f1(56 + i * w)}" y="${26 + j * h}" width="${f1(w)}" height="${h}" fill="${(i + j) % 2 ? '#FFF1C9' : '#DDF3EF'}" stroke="${INK}" stroke-width="3"/>${T(56 + i * w + w / 2, 52 + j * h, `${show(x)} × ${show(y)}`, { s: X.length > 3 ? 13 : 15 })}`).join('')).join(''), `${show(big)} times ${show(small)}, split into easy parts`);
  };
  const arithmetic = (a, op, b) => {
    if (op === '+' || op === '−') return { picture: jumpLine(a, op, b), clue: `Start at ${show(a)}. Jump ${op === '+' ? 'forward' : 'back'} ${show(b)}.` };
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b < 1) return null;
    if (op === '×') return a <= 12 && b <= 12 ? { picture: dots(a, b), clue: `${a} rows of ${b}. Count in ${b}s.` } : { picture: boxes(a, b), clue: 'Split the big number. Multiply each part, then add.' };
    if (b < 2 || a < b * 2) return null;
    if (a % b === 0 && b <= 12 && a / b <= 12) return { picture: dots(a / b, b, `${a} dots, ${b} in each row`), clue: `${a} dots, ${b} in each row. Count the rows.` };
    // Two jumps, then a dotted stretch, because drawing all of them would take too long.
    const x = [30, 110, 190, 350]; return { picture: svg(396, 104, L('M14 66H206M334 66H382') + L('M216 66H326', '#8096B0', 4, 'stroke-dasharray="1 12"') + [0, 1].map((i) => L(`M${x[i]} 60Q${x[i] + 40} 12 ${x[i + 1]} 60`, TEAL, 3.5) + T(x[i] + 40, 24, `+${show(b)}`, { f: TEAL })).join('') + [0, b, b * 2, a].map((n, i) => L(`M${x[i]} 58V74`, INK, 3) + T(x[i], 95, show(n))).join(''), `Count up in ${show(b)}s from 0 to ${show(a)}`), clue: `How many ${show(b)}s fit into ${show(a)}?` };
  };
  const NUM = '(\\d[\\d,]*(?:\\.\\d+)?)', SUM = new RegExp(`^${NUM} ([+−×÷]) ${NUM}(?: = \\?)?$`), RUN = /^[−\d,. ]+(, [−\d,.]+)+, \?$/;
  const numbers = (q, topic) => {
    if (RUN.test(q.prompt)) { const s = q.prompt.replace(', ?', '').split(', '); return { picture: line([...s, '?'], s.map(() => '?').fill('', 1), `A number line with ${s.join(', ')} and the next number missing`), clue: 'Find the size of one jump. Then jump once more.' }; }
    // Story questions keep their sum in the hint steps.
    for (const s of [q.prompt, ...(/^y[1-6]/.test(topic) ? [].concat(q.hint) : [])]) { const m = SUM.exec(s); if (m) return arithmetic(number(m[1]), m[2], number(m[3])); }
    return null;
  };

  // ---- Fractions and percentages ----
  const bars = (list, whole) => {
    const h = 34, gap = whole ? 26 : 10; return svg(396, list.length * (h + gap) + (whole ? 6 : 0), list.map(([n, d], j) => { const y = 3 + j * (h + gap), w = 320 / d; return `${rep(d, (i) => `<rect x="${f1(6 + i * w)}" y="${y}" width="${f1(w)}" height="${h}" fill="${i < n ? GOLD : '#fff'}" stroke="${INK}" stroke-width="${d > 14 ? 2 : 3}"/>`)}${n === null ? '' : T(362, y + 15, n) + L(`M350 ${y + 19}H374`, INK, 2) + T(362, y + 34, d)}${whole ? L(`M6 ${y + h + 6}V${y + h + 11}H326V${y + h + 6}`, TEAL, 2.5) + T(166, y + h + 25, whole, { f: TEAL }) : ''}`; }).join(''), list.map(([n, d]) => `A bar in ${d} equal parts${n ? `, ${n} shaded` : ''}`).join('. '));
  };
  const hundred = (p) => svg(148, 148, rep(100, (i) => `<rect x="${4 + (i % 10) * 14}" y="${4 + Math.floor(i / 10) * 14}" width="14" height="14" fill="${i < p ? GOLD : '#fff'}" stroke="${INK}" stroke-width="1.200"/>`), `A square of 100 small squares, ${p} shaded`);
  const fractions = (q) => {
    if (q.pictures || (q.visual?.t === 'fraction' && /blue/.test(q.prompt))) { const word = /half|quarter|third/.exec(q.prompt)?.[0], d = word ? { half: 2, quarter: 4, third: 3 }[word] : q.visual?.d; return d ? { picture: bars([[null, d]]), clue: word ? `Look for ${d} equal parts.` : 'Count all the parts. Then count the blue ones.' } : null; }
    const percent = /(\d+)%/.exec(q.prompt); if (percent && +percent[1] <= 100) return { picture: hundred(+percent[1]), clue: 'Percent means out of 100.' };
    const found = [...q.prompt.matchAll(/(?<![\d,.√]|\d )(\d+)\/(\d+)(?!\d)/g)].map((m) => [+m[1], +m[2]]).filter(([n, d]) => n <= d && d > 1 && d <= 24).slice(0, 2), of = / of £?(\d+)/.exec(q.prompt);
    if (!found.length) return null;
    if (of) return { picture: bars([found[0]], of[1]), clue: `Share ${of[1]} into ${found[0][1]} equal parts first.` };
    return { picture: bars(found) };
  };

  // ---- Shapes ----
  const SHAPE = {
    perimeter: [() => svg(300, 150, F('M50 26H250V118H50Z') + L('M50 26H250V118H50Z', GOLD, 7, 'stroke-dasharray="12 11"') + T(150, 17, 'side') + T(150, 142, 'side') + T(24, 77, 'side') + T(276, 77, 'side'), 'A rectangle with its edge marked all the way round'), 'Perimeter is the whole way round the edge.'],
    area: [() => svg(300, 150, F('M70 14H270V114H70Z', '#fff') + rep(5, (x) => rep(2, (y) => `<rect x="${72 + x * 39.2}" y="${16 + y * 48}" width="39.200" height="48" fill="${(x + y) % 2 ? '#FFF1C9' : '#DDF3EF'}"/>`)) + T(170, 138, 'length') + T(38, 69, 'width'), 'A rectangle filled with squares, with its length and width named'), 'Area is the space inside: length × width.'],
    ell: [() => svg(260, 156, F('M30 10H120V70H220V140H30Z') + L('M120 70V140', RED, 4, 'stroke-dasharray="8 8"') + T(75, 84, 'A', { s: 24 }) + T(170, 114, 'B', { s: 24 }), 'An L shape cut into two rectangles, A and B'), 'Cut it into two rectangles, A and B.'],
    triangle: [() => svg(260, 156, L('M30 14H210V120H30Z', '#8096B0', 2.5, 'stroke-dasharray="7 7"') + F('M30 120H210L90 14Z') + L('M90 14V120', RED, 3, 'stroke-dasharray="7 6"') + T(120, 145, 'base') + T(96, 108, 'height', { a: 'start', f: RED, s: 15 }), 'A triangle inside a rectangle, with its base and height named'), 'A triangle is half of the rectangle around it.'],
    parallelogram: [() => svg(280, 156, F('M30 120H200L250 20H80Z') + L('M80 20V120', RED, 3, 'stroke-dasharray="7 6"') + T(115, 145, 'base') + T(92, 78, 'height', { a: 'start', f: RED }), 'A parallelogram with its base and height named'), 'Use the straight height, not the sloping side.'],
    trapezium: [() => svg(280, 160, F('M30 122H250L190 28H90Z') + L('M110 28V122', RED, 3, 'stroke-dasharray="7 6"') + T(140, 20, 'a') + T(140, 147, 'b') + T(122, 82, 'height', { a: 'start', f: RED }), 'A trapezium with its two flat sides named a and b'), 'Add a and b, the two flat sides, first.'],
    box: [() => svg(270, 168, F('M30 56H180V136H30Z') + F('M30 56 74 20H224L180 56Z', '#DDF3EF') + F('M180 56 224 20V100L180 136Z', '#FFF1C9') + T(105, 160, 'length') + T(228, 132, 'width') + L('M48 66V126', RED, 3) + T(56, 101, 'height', { a: 'start', f: RED }), 'A box with its length, width and height named'), 'Volume is length × width × height.'],
    prism: [() => svg(296, 160, F('M70 60 120 26H250L200 60Z', '#DDF3EF') + F('M70 60H200V120H70Z', '#fff') + F('M200 60 250 26V86L200 120Z', GOLD) + T(134, 146, 'length') + T(222, 142, 'end face', { a: 'start', s: 15 }), 'A prism with its end face shaded and its length named'), 'Volume is the area of the end × the length.'],
    cylinder: [() => svg(230, 170, F('M50 34V134A60 18 0 0 0 170 134V34') + `<ellipse cx="110" cy="34" rx="60" ry="18" fill="${GOLD}" stroke="${INK}" stroke-width="4"/>` + L('M110 34H170', RED, 4) + T(140, 12, 'r', { f: RED }) + T(178, 92, 'height', { a: 'start' }), 'A cylinder with its radius r and height named'), 'Find the area of the circle on top first.'],
    ball: [() => svg(200, 160, `<circle cx="100" cy="80" r="70" fill="${SOFT}" stroke="${INK}" stroke-width="4"/><ellipse cx="100" cy="80" rx="70" ry="18" fill="none" stroke="${MINT}" stroke-width="3"/>` + L('M100 80H170', RED, 4) + T(135, 70, 'r', { f: RED }), 'A sphere with its radius r named'), 'Find r first, from the middle to the edge.'],
    cone: [() => svg(230, 170, F('M50 128 110 14 170 128A60 18 0 0 1 50 128Z') + L('M110 14V128', RED, 3, 'stroke-dasharray="7 6"') + T(116, 122, 'height', { a: 'start', f: RED, s: 13 }) + T(110, 164, 'base'), 'A shape that comes to a point, with its base and height named'), 'It is one third of base area × height.'],
    pyramid: [() => svg(230, 170, F('M30 120 100 146 190 112 112 12Z') + F('M100 146 112 12 190 112Z', '#DDF3EF') + L('M30 120 112 90 190 112M112 90V12', '#8096B0', 2.5, 'stroke-dasharray="7 6"') + L('M112 14V116', RED, 3, 'stroke-dasharray="7 6"') + T(118, 84, 'height', { a: 'start', f: RED, s: 14 }) + T(60, 158, 'base'), 'A pyramid with its base and height named'), 'It is one third of base area × height.'],
    circle: [() => svg(240, 170, `<circle cx="100" cy="84" r="72" fill="${SOFT}" stroke="${GOLD}" stroke-width="7"/>` + L('M28 84H172', TEAL, 4) + L('M100 84 151 33', RED, 4) + T(66, 106, 'across', { f: TEAL, s: 15 }) + T(112, 52, 'r', { f: RED }) + T(178, 150, 'around', { f: DARK, s: 15 }), 'A circle. The line across is twice as long as r, from the middle to the edge'), 'Across is 2 × r. Around is π × across.'],
    straight: [() => svg(260, 130, L('M20 100H240') + L('M130 100 180 24', INK, 4) + L('M70 100A60 60 0 0 1 190 100', GOLD, 5) + T(130, 124, '180° in all'), 'Angles on a straight line make 180 degrees'), 'Angles on a straight line add up to 180°.'],
    point: [() => svg(200, 160, L('M100 76V10M100 76 168 112M100 76 30 106') + `<circle cx="100" cy="76" r="32" fill="none" stroke="${GOLD}" stroke-width="5"/>` + T(100, 152, '360° in all'), 'Angles around a point make 360 degrees'), 'Angles around a point add up to 360°.'],
    angles3: [() => svg(240, 156, F('M24 120H216L90 16Z') + [[52, 112], [180, 113], [94, 48]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${GOLD}"/>`).join('') + T(120, 146, '180° in all'), 'The three angles of a triangle make 180 degrees'), 'Angles in a triangle add up to 180°.'],
    angles4: [() => svg(240, 156, F('M30 118H200L180 20H60Z') + [[48, 106], [184, 106], [172, 34], [70, 34]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${GOLD}"/>`).join('') + T(118, 146, '360° in all'), 'The four angles of a shape with four sides make 360 degrees'), 'Angles in a four-sided shape add up to 360°.'],
    square: [() => svg(170, 150, L('M30 16V120H140') + L('M30 96H54V120', GOLD, 5) + T(92, 92, '90°') + T(85, 146, 'right angle', { s: 15 }), 'A right angle, like the corner of a square'), 'Compare it with a square corner, 90°.'],
    right: [() => svg(270, 160, F('M50 16V126H220Z') + L('M50 106H70V126', INK, 3) + T(38, 76, 'a', { a: 'end' }) + T(130, 150, 'b') + T(152, 62, 'c, the longest', { a: 'start', s: 15, f: RED }), 'A right-angled triangle. The longest side, c, faces the right angle'), 'Square the sides: a² + b² = c².'],
    trig: [() => svg(300, 160, F('M50 126H220V26Z') + L('M200 126V106H220', INK, 3) + L('M92 126A42 42 0 0 0 86 104', GOLD, 5) + T(230, 82, 'opposite', { a: 'start', s: 15 }) + T(135, 150, 'next to the angle', { s: 15 }) + T(116, 62, 'longest', { s: 15, f: RED }), 'A right-angled triangle with its sides named from the marked angle'), 'Name the sides from the marked angle first.'],
    solid: [() => svg(280, 160, F('M30 56H120V136H30Z') + F('M30 56 66 22H156L120 56Z', '#DDF3EF') + F('M120 56 156 22V102L120 136Z', '#FFF1C9') + `<circle cx="156" cy="22" r="7" fill="${RED}"/>` + T(170, 28, 'corner', { a: 'start', s: 15 }) + L('M156 24V100', RED, 5) + T(170, 70, 'edge', { a: 'start', s: 15 }) + T(75, 101, 'face', { s: 15 }), 'A cube with one face, one edge and one corner named'), 'Do not forget the ones hidden at the back.'],
    mirror: [() => svg(240, 140, F('M104 24V116H44Z') + L('M120 8V132', RED, 4, 'stroke-dasharray="9 8"') + L('M136 24V116H196Z', '#8096B0', 3, 'stroke-dasharray="7 7"') + T(204, 40, 'mirror', { s: 15 }), 'A shape and its reflection across a dashed mirror line'), 'Both sides must match when you fold it.'],
    grid: [() => svg(220, 160, rep(6, (i) => L(`M${30 + i * 28} 10V134M30 ${22 + i * 22.4}H180`, '#D5E2EC', 2)) + L('M30 6V134H190') + L('M30 134H114', TEAL, 6) + L('M114 134V67', GOLD, 6) + `<circle cx="114" cy="67" r="7" fill="${RED}"/>` + T(74, 154, '1. along', { f: TEAL, s: 15 }) + T(124, 106, '2. up', { a: 'start', f: DARK, s: 15 }), 'A grid. Go along first, then up'), 'Along first, then up or down.'],
  };
  const TOPIC = /perim|area|angles|shape|circle|coords|moves|transform|solids|trig|pythag|polygons|stats$|position|sym$/;
  const shapeOf = (q) => {
    const words = `${q.prompt} ${[].concat(q.hint).join(' ')}`, v = q.visual || {}, says = (r) => r.test(words), asks = (r) => r.test(q.prompt);
    if (['coords', 'plane'].includes(v.t)) return asks(/reflect/i) ? 'mirror' : v.t === 'coords' ? 'grid' : null;
    if (v.t === 'right') return says(/sin|cos|tan/) ? 'trig' : says(/square|²|√/i) ? 'right' : null;
    if (asks(/perimeter/i)) return says(/circle/i) ? null : 'perimeter';
    if (says(/faces are flat/i)) return 'solid';
    if (v.line || asks(/symmetr/i)) return v.t === 'poly' ? 'mirror' : null;
    if (asks(/volume/i) || v.t === 'cuboid') return v.t === 'cyl' || asks(/cylinder/i) ? (asks(/sphere|cone|on top/i) || !says(/circle|π/i) ? null : 'cylinder') : v.t === 'prism' || asks(/prism/i) ? (asks(/what is (its|the) volume/i) ? 'prism' : null) : v.t === 'ball' || asks(/sphere/i) ? 'ball' : v.t === 'pyr' || asks(/pyramid/i) ? 'pyramid' : v.t === 'cone' || asks(/cone/i) ? 'cone' : v.t === 'cuboid' && asks(/volume/i) ? 'box' : null;
    if (v.t === 'circle') return 'circle';
    if (asks(/area/i)) { if (v.t === 'ell' || v.split || v.cw) return 'ell'; if (v.t === 'slant') return v.kind === 'triangle' ? 'triangle' : 'parallelogram'; if (v.t === 'trap') return 'trapezium'; return ['rect', 'units', 'side'].includes(v.t) || /rug|garden|rectangle|room|field/i.test(q.prompt) ? 'area' : null; }
    if (v.t === 'angles') return v.parts?.reduce((a, b) => a + b, 0) === 180 ? 'straight' : 'point';
    if (v.t === 'tangles') return 'angles3'; if (v.t === 'qangles') return 'angles4';
    if (v.t === 'angle') return 'square';
    if (says(/straight line/i) && asks(/angle/i)) return 'straight';
    return null;
  };
  const shapes = (q) => { const s = SHAPE[shapeOf(q)]; return s && { picture: s[0](), clue: s[1] }; };

  // ---- Putting it together ----
  const FRACTION = /frac|half|percent|fdp|dec$/, count = (s) => s.split(/\s+/).length;
  // The first step of the question's own hint, kept to 15 words.
  const words = (q) => { const all = [].concat(q.hint).flatMap((h) => h.split(/(?<=[a-z)°]\.) /)); return all.find((h) => count(h) <= 15) || 'Read it again slowly. What do you know already?'; };
  const make = (q, topic) => {
    const own = q.help && { picture: P.draw(q.help) }, tries = [['shape', TOPIC.test(topic) && shapes], ['fraction', FRACTION.test(topic) && fractions], ['number', numbers]];
    if (own) return { kind: FRACTION.test(topic) ? 'fraction' : TOPIC.test(topic) ? 'shape' : 'number', ...own, clue: words(q) };
    for (const [kind, f] of tries) { const got = f && f(q, topic); if (got?.picture) return { kind, picture: got.picture, clue: got.clue || words(q) }; }
    return { kind: 'clue', picture: '', clue: words(q) };
  };

  const BULB = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-4 12.700V17h8v-2.300A7 7 0 0 0 12 2Z" fill="#FFC53D" stroke="#C98A00" stroke-width="1.500" stroke-linejoin="round"/><path d="M9 20h6M10.500 22.500h3" stroke="#1D3461" stroke-width="1.800" stroke-linecap="round"/><path d="M9.500 8a3 3 0 0 1 2.500-2.200" fill="none" stroke="#fff" stroke-width="1.600" stroke-linecap="round"/></svg>';
  // cost is true when the round earns XP, so the child is told what a hint takes off.
  const button = (open, cost) => `<button class="chip bulb" data-hint aria-expanded="${open}" aria-controls="hint" aria-label="${open ? 'Close the hint' : `Show a hint${cost ? '. It takes 2 XP off' : ''}`}">${BULB}<span>Hint</span></button>`;
  const drawer = (q, topic, maths, cost) => { const h = make(q, topic); return `<div class="hintbox" id="hint" role="status" data-kind="${h.kind}">${h.picture}<p>${maths(h.clue)}</p>${cost ? '<small>A hint takes 2 XP off. Your stars stay the same.</small>' : ''}</div>`; };
  window.HintBulb = { make, button, drawer };
})();
