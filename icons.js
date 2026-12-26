// One picture for each of the 90 topics, drawn in a 132 by 98 box.
(function () {
  // Each colour is [light, main, dark]. Shapes fade from light to main and have a dark edge.
  const C = { B: ['#6DB1EE', '#3F86D0', '#2A66A8'], R: ['#F98A80', '#E45555', '#B93A3F'], Y: ['#FFD36B', '#F3A62F', '#BF7612'], G: ['#7CCB7F', '#46A255', '#2D7A3D'], L: ['#B794F0', '#8659D0', '#6239A8'], T: ['#6CD0CB', '#2D9FA0', '#1B7678'], S: ['#F2F5F9', '#C6D0DC', '#7F8EA0'], O: ['#FFB26B', '#EE7F31', '#B9581A'], W: ['#FFFFFF', '#EDF3F9', '#5B7DA8'] };
  const INK = '#27497A', f = (c) => (C[c] ? `url(#pic${c})` : c), e = (c) => (C[c] ? C[c][2] : INK);
  const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(C).map(([k, [a, b]]) => `<linearGradient id="pic${k}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}</defs></svg>`;

  // ---- Building blocks ----
  const p = (d, c = INK, w = 3, fill = 'none', more = '') => `<path d="${d}" fill="${f(fill)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
  const solid = (d, c, w = 1.6) => p(d, e(c), w, c);
  const box = (x, y, w, h, c, r = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f(c)}" stroke="${e(c)}" stroke-width="1.5"/>`;
  const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f(c)}" stroke="${e(c)}" stroke-width="1.4"/>`;
  const at = (x, y, s, more = '') => `<g transform="translate(${x} ${y}) ${more}">${s}</g>`;
  // A big coloured number or sign, with a dark edge.
  const n = (s, x, y, size, c = 'B') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="700" text-anchor="middle" fill="${f(c)}" stroke="${e(c)}" stroke-width="${size > 20 ? 1.8 : 0.9}" stroke-linejoin="round" paint-order="stroke">${s}</text>`;
  const t = (s, x, y, size, c = INK) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="600" text-anchor="middle" fill="${c}">${s}</text>`;
  const row = (s, x, y, size, step, cs) => [...s].map((k, i) => n(k, x + i * step, y, size, cs[i % cs.length])).join('');
  const tile = (x, y, w, h, c, s, size = 16, turn = 0) => `<g transform="rotate(${turn} ${x + w / 2} ${y + h / 2})"><rect x="${x}" y="${y + 3}" width="${w}" height="${h}" rx="6" fill="${e(c)}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${f(c)}" stroke="${e(c)}" stroke-width="1"/><path d="M${x + 6} ${y + 2.6}h${w - 12}" stroke="#fff" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/>${t(s, x + w / 2, y + h / 2 + size * 0.36, size, '#fff')}</g>`;
  const line = (x, y, w, c = 'B') => `<rect x="${x}" y="${y}" width="${w}" height="5.5" rx="2.700" fill="${f(c)}" stroke="${e(c)}" stroke-width="1"/>`;
  const frac = (a, b, x, y, size = 22, c = 'R') => n(a, x, y - size * 0.24, size, c) + p(`M${x - size * 0.45} ${y}h${size * 0.9}`, e(c), 2.4) + n(b, x, y + size * 0.94, size, c);
  const coin = (x, y, r, s, silver) => `<circle cx="${x}" cy="${y + 1.6}" r="${r}" fill="${silver ? '#7F8EA0' : '#A66A10'}"/>` + dot(x, y, r, silver ? 'S' : 'Y') + `<circle cx="${x}" cy="${y}" r="${r * 0.8}" fill="none" stroke="${silver ? '#93A2B4' : '#C98A1E'}" stroke-width="1"/>` + t(s, x, y + r * 0.3, r * 0.82, silver ? '#4A5A6E' : '#7A4B00');
  const polar = (x, y, r, a) => `${(x + r * Math.sin((a * Math.PI) / 180)).toFixed(1)} ${(y - r * Math.cos((a * Math.PI) / 180)).toFixed(1)}`;
  const slice = (x, y, r, a, b, c) => p(`M${x} ${y}L${polar(x, y, r, a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${polar(x, y, r, b)}Z`, '#fff', 1.6, c);
  const pie = (x, y, r, parts) => { let a = 0; return `<circle cx="${x}" cy="${y}" r="${r + 1.6}" fill="${INK}"/>` + parts.map(([size, c]) => slice(x, y, r, a, (a += size), c)).join(''); };
  // Equal parts, the first few coloured.
  const parts = (x, y, r, d, k, c) => pie(x, y, r, Array.from({ length: d }, (_, i) => [360 / d, i < k ? c : 'W']));
  const clock = (x, y, r, h, m, c = 'B') => dot(x, y, r, c) + `<circle cx="${x}" cy="${y}" r="${r * 0.82}" fill="#fff"/>` + Array.from({ length: 12 }, (_, i) => p(`M${polar(x, y, r * (i % 3 ? 0.7 : 0.62), i * 30)}L${polar(x, y, r * 0.75, i * 30)}`, INK, i % 3 ? 1.1 : 2)).join('') + p(`M${x} ${y}L${polar(x, y, r * 0.4, h * 30 + m / 2)}`, INK, 3.4) + p(`M${x} ${y}L${polar(x, y, r * 0.6, m * 6)}`, INK, 2.6) + dot(x, y, 2.6, 'R');
  const axisBox = (s) => p('M20 10V84H118', INK, 2.6) + p('M16.500 14 20 9 23.500 14', INK, 2.2) + p('M114 80.500 119 84 114 87.500', INK, 2.2) + s;
  const bars = (hs, cs = ['B', 'G', 'Y', 'R'], w = 15) => axisBox(hs.map((h, i) => box(27 + i * (w + 6), 83 - h, w, h, cs[i % cs.length], 2)).join(''));
  const paper = (x, y, w, h) => { let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#fff" stroke="#9DB9D8" stroke-width="1.4"/>`; for (let i = 10; i < w; i += 10) s += p(`M${x + i} ${y}v${h}`, '#DCE8F4', 1); for (let i = 10; i < h; i += 10) s += p(`M${x} ${y + i}h${w}`, '#DCE8F4', 1); return s; };
  // Squared paper with both axes. The middle is at 66, 49.
  const axes = (s) => paper(16, 9, 100, 80) + p('M66 12V86M19 49H113', INK, 2.4) + s;
  const table = (x, y, cols, rows, cw = 14, rh = 10, c = 'B') => `<rect x="${x}" y="${y}" width="${cols * cw}" height="${rows * rh}" rx="3" fill="#fff" stroke="#6E93BF" stroke-width="1.4"/>` + box(x, y, cols * cw, rh, c, 3) + Array.from({ length: rows - 2 }, (_, i) => p(`M${x} ${y + (i + 2) * rh}h${cols * cw}`, '#A9C3DF', 1)).join('') + Array.from({ length: cols - 1 }, (_, i) => p(`M${x + (i + 1) * cw} ${y + 1}v${rows * rh - 2}`, '#A9C3DF', 1)).join('');
  const cube = (x, y, k, c = 'B') => at(x, y, `<path d="M0 10 20 0 40 10 20 20Z" fill="${C[c][0]}" stroke="${e(c)}" stroke-width="1.5" stroke-linejoin="round"/><path d="M0 10 20 20V44L0 34Z" fill="${C[c][1]}" stroke="${e(c)}" stroke-width="1.5" stroke-linejoin="round"/><path d="M40 10 20 20V44L40 34Z" fill="${C[c][1]}" stroke="${e(c)}" stroke-width="1.5" stroke-linejoin="round"/><path d="M40 10 20 20V44L40 34Z" fill="${C[c][2]}" fill-opacity=".45"/>`, `scale(${k})`);
  const cylinder = (x, y, w, h, c) => { const r = w / 2, k = w * 0.17; return solid(`M${x} ${y}v${h}a${r} ${k} 0 0 0 ${w} 0v${-h}Z`, c) + `<ellipse cx="${x + r}" cy="${y}" rx="${r}" ry="${k}" fill="${C[c][0]}" stroke="${e(c)}" stroke-width="1.5"/>`; };
  const cone = (x, y, w, h, c) => solid(`M${x + w / 2} ${y}L${x} ${y + h}a${w / 2} ${w * 0.17} 0 0 0 ${w} 0Z`, c) + p(`M${x + w / 2} ${y + 6}L${x + w * 0.28} ${y + h - 1}`, '#fff', 2.4, 'none', 'opacity=".4"');
  const ball = (x, y, r, c) => dot(x, y, r, c) + `<ellipse cx="${x - r * 0.35}" cy="${y - r * 0.42}" rx="${r * 0.28}" ry="${r * 0.18}" fill="#fff" opacity=".65" transform="rotate(-35 ${x - r * 0.35} ${y - r * 0.42})"/>`;
  const pyramid = (x, y, w, h, c) => solid(`M${x + w * 0.55} ${y}L${x} ${y + h * 0.86} ${x + w * 0.6} ${y + h}Z`, c) + `<path d="M${x + w * 0.55} ${y}L${x + w * 0.6} ${y + h} ${x + w} ${y + h * 0.78}Z" fill="${C[c][2]}" stroke="${e(c)}" stroke-width="1.5" stroke-linejoin="round"/>`;
  const ruler = (x, y, w, c = 'Y') => box(x, y, w, 15, c, 3) + Array.from({ length: Math.floor((w - 6) / 6) }, (_, i) => p(`M${x + 6 + i * 6} ${y + 1}v${i % 2 ? 4 : 7}`, e(c), 1.300)).join('');
  // A half-circle protractor whose centre is at x, y.
  const protractor = (x, y, r) => `<path d="M${x - r} ${y}A${r} ${r} 0 0 1 ${x + r} ${y}Z" fill="#DCEEFB" fill-opacity=".9" stroke="#5B8DBE" stroke-width="1.600" stroke-linejoin="round"/><path d="M${x - r * 0.5} ${y - 4}A${r * 0.5} ${r * 0.5} 0 0 1 ${x + r * 0.5} ${y - 4}Z" fill="#fff" stroke="#5B8DBE" stroke-width="1.100"/>` + Array.from({ length: 13 }, (_, i) => p(`M${polar(x, y, r * 0.95, i * 15 - 90)}L${polar(x, y, r * (i % 2 ? 0.86 : 0.78), i * 15 - 90)}`, '#3F6E9E', 1)).join('');
  const block = (x, y, cols, rows, k, c) => box(x, y, cols * k, rows * k, c, 1.5) + p(`${Array.from({ length: cols - 1 }, (_, i) => `M${x + (i + 1) * k} ${y}v${rows * k}`).join('')}${Array.from({ length: rows - 1 }, (_, i) => `M${x} ${y + (i + 1) * k}h${cols * k}`).join('')}`, C[c][2], 0.7, 'none', 'opacity=".65"');
  const grid = (x, y, cols, rows, k, gap, cs) => Array.from({ length: cols * rows }, (_, i) => box(x + (i % cols) * (k + gap), y + Math.floor(i / cols) * (k + gap), k, k, cs[(i + Math.floor(i / cols)) % cs.length], 3)).join('');
  const arrow = (d, tip, c = 'R', w = 4) => p(d, C[c][1], w) + p(tip, C[c][1], w);
  const note = (x, y, w, h, s, c = 'G') => box(x, y, w, h, c, 3) + `<circle cx="${x + w / 2}" cy="${y + h / 2}" r="${h * 0.32}" fill="#fff" opacity=".85"/>` + t(s, x + w / 2, y + h / 2 + 5, 14, e(c));
  const pig = (x, y, k = 1) => at(x, y, `<path d="M38 22q8-4 5-9" fill="none" stroke="#C9606E" stroke-width="2" stroke-linecap="round"/><path d="M8 30v9h7v-6h12v6h7v-9Z" fill="#E98A94" stroke="#B85363" stroke-width="1.400" stroke-linejoin="round"/><ellipse cx="21" cy="21" rx="19" ry="14.5" fill="#F5A3AB" stroke="#B85363" stroke-width="1.5"/><path d="M8 9 7 1l9 5Z" fill="#E98A94" stroke="#B85363" stroke-width="1.400" stroke-linejoin="round"/><ellipse cx="4" cy="23" rx="4.5" ry="5.5" fill="#F9C0C6" stroke="#B85363" stroke-width="1.300"/><circle cx="3" cy="22" r=".9" fill="#8C3646"/><circle cx="5.600" cy="24" r=".9" fill="#8C3646"/><circle cx="12" cy="17" r="1.700" fill="#4A2430"/><path d="M19 9h9" stroke="#8C3646" stroke-width="2.200" stroke-linecap="round"/>`, `scale(${k})`);
  const scales = (a, b, ca = 'B', cb = 'R') => p('M66 22V82', C.Y[2], 5) + solid('M46 88q20-14 40 0Z', 'Y') + p('M24 28H108', C.Y[2], 4) + dot(66, 22, 5.500, 'Y') + p('M24 28 12 58M24 28 36 58M108 28 96 58M108 28 120 58', '#8DA2BA', 1.500) + solid('M8 58h32q-3 11-16 11T8 58Z', 'T') + solid('M92 58h32q-3 11-16 11t-16-11Z', 'T') + tile(14, 38, 20, 18, ca, a, 13) + tile(98, 38, 20, 18, cb, b, 13);
  const right = (x, y, w, h, c) => solid(`M${x} ${y}V${y + h}H${x + w}Z`, c, 2) + p(`M${x} ${y + h - 10}h10v10`, '#fff', 2);
  const die = (x, y, k, spots, c = 'W', turn = 0) => `<g transform="rotate(${turn} ${x + k / 2} ${y + k / 2})">${box(x, y, k, k, c, 7)}${spots.map(([a, b]) => `<circle cx="${x + a * k}" cy="${y + b * k}" r="${k * 0.085}" fill="${c === 'W' ? '#E45555' : '#fff'}"/>`).join('')}</g>`;
  const FIVE = [[0.27, 0.27], [0.73, 0.27], [0.5, 0.5], [0.27, 0.73], [0.73, 0.73]], TWO = [[0.3, 0.3], [0.7, 0.7]];
  const spinner = (x, y, r) => pie(x, y, r, ['B', 'Y', 'R', 'G', 'B', 'Y', 'R', 'G'].map((c) => [45, c])) + dot(x, y, 3.500, 'S') + solid(`M${x + r * 0.35} ${y - r * 1.15}l9 3-8 8Z`, 'Y');
  const apple = (x, y, k = 1) => at(x, y, '<path d="M0-7C-4-11-13-9-12 1c1 8 7 12 12 9 5 3 11-1 12-9C13-9 4-11 0-7Z" fill="url(#picR)" stroke="#B93A3F" stroke-width="1.400"/><path d="M0-7q0-5 3-8" fill="none" stroke="#7A4B2A" stroke-width="2" stroke-linecap="round"/><path d="M2-11q3-6 10-4-3 6-10 4Z" fill="#46A255"/><ellipse cx="-6" cy="-2" rx="2" ry="3.5" fill="#fff" opacity=".5"/>', `scale(${k})`);

  // ---- The topics ----
  const icons = {
    // Year 1
    'y1-count': [1, 2, 3].map((k, i) => tile(14 + i * 37, 56 - i * 20, 30, 28, ['B', 'R', 'G'][i], k, 19)).join('') + p('M22 34Q36 16 56 18', '#9DB6D0', 2.500, 'none', 'stroke-dasharray="4 5"') + p('M51 13 57 18 51 23', '#9DB6D0', 2.500),
    'y1-add': apple(20, 40) + apple(34, 62) + n('+', 60, 60, 32, 'Y') + apple(84, 34) + apple(110, 40) + apple(97, 64),
    'y1-take': [22, 50].map((x) => ball(x, 32, 12, 'B') + ball(x, 66, 12, 'B')).join('') + ball(78, 32, 12, 'B') + ball(78, 66, 12, 'S') + p('M70 58 86 74M86 58 70 74', C.R[1], 4.500) + tile(100, 36, 22, 22, 'R', '−', 20),
    'y1-groups': [[34, 30], [98, 30], [66, 68]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="28" ry="18" fill="#fff" stroke="${C.Y[1]}" stroke-width="3" stroke-dasharray="6 4"/>` + ball(x - 11, y, 9, ['R', 'B', 'G'][i]) + ball(x + 11, y, 9, ['R', 'B', 'G'][i])).join(''),
    'y1-half': parts(36, 49, 27, 2, 1, 'B') + parts(96, 49, 27, 4, 1, 'Y'),
    'y1-shape': solid('M32 12 54 48H10Z', 'G') + box(64, 14, 32, 32, 'B', 3) + ball(110, 66, 16, 'R') + cube(56, 50, 0.9, 'Y') + solid('M28 56 45 68 38 88H18L11 68Z', 'L'),
    'y1-measure': ruler(12, 68, 78) + box(18, 46, 58, 12, 'R', 3) + solid('M76 46 90 52 76 58Z', 'Y') + p('M96 26V76q0 8 11 8t11-8V26', '#5B8DBE', 2.500, '#F3FAFF') + solid('M97.500 46h19V76q0 6.500-9.500 6.500T97.500 76Z', 'T', 0.5) + p('M97 36h7M97 56h7M97 66h7', '#5B8DBE', 1.600),
    'y1-time': clock(44, 49, 34, 3, 0) + clock(102, 58, 22, 1, 30, 'R'),
    'y1-money': note(56, 14, 62, 34, '£5', 'T') + coin(34, 38, 22, '£1') + coin(62, 68, 17, '10p', true) + coin(96, 66, 15, '2p'),
    'y1-position': tile(53, 36, 26, 24, 'Y', '★', 15) + arrow('M42 49H16', 'M25 40 16 49 25 58', 'B') + arrow('M90 49H116', 'M107 40 116 49 107 58', 'R') + arrow('M66 27V11', 'M59 17 66 10 73 17', 'G') + arrow('M66 72V88', 'M59 82 66 89 73 82', 'L'),
    // Year 2
    'y2-place': block(14, 22, 10, 10, 5.400, 'B') + block(78, 22, 1, 10, 5.400, 'G') + block(89, 22, 1, 10, 5.400, 'G') + [0, 1, 2].map((i) => box(106, 68 - i * 13, 9, 9, 'Y', 1.500)).join(''),
    'y2-addsub': row('34', 24, 44, 34, 22, ['B', 'Y']) + row('25', 24, 82, 34, 22, ['R', 'G']) + tile(82, 16, 30, 28, 'B', '+', 24) + tile(82, 54, 30, 28, 'R', '−', 24),
    'y2-tables': tile(12, 14, 34, 28, 'G', '2×', 17, -8) + tile(50, 10, 34, 28, 'R', '5×', 17, 5) + tile(88, 16, 36, 28, 'L', '10×', 16, -4) + [0, 1].map((r) => [0, 1, 2, 3, 4].map((k) => ball(26 + k * 20, 62 + r * 19, 7.500, ['B', 'Y'][r])).join('')).join(''),
    'y2-div': [18, 34, 50, 82, 98, 114].map((x) => ball(x, 18, 7, 'R')).join('') + p('M34 30V44M66 30V44M98 30V44', '#9DB6D0', 3) + p('M28 39 34 45 40 39M60 39 66 45 72 39M92 39 98 45 104 39', '#9DB6D0', 3) + [34, 66, 98].map((x, i) => ball(x - 6, 62, 6, 'R') + ball(x + 6, 62, 6, 'R') + solid(`M${x - 15} 64h30q-2 20-15 20t-15-20Z`, ['B', 'G', 'L'][i])).join('') ,
    'y2-frac': parts(34, 36, 23, 2, 1, 'B') + parts(96, 36, 23, 3, 1, 'R') + frac(1, 2, 34, 78, 13, 'B') + frac(1, 3, 96, 78, 13, 'R'),
    'y2-time': clock(48, 49, 37, 4, 20, 'R') + t('5', 100, 32, 17, C.R[2]) + t('10', 106, 54, 17, C.B[2]) + t('15', 100, 76, 17, C.G[2]),
    'y2-money': note(16, 12, 64, 34, '£5', 'T') + coin(100, 32, 18, '£2') + coin(40, 66, 18, '50p', true) + coin(76, 68, 15, '20p', true) + coin(106, 70, 13, '1p'),
    'y2-shape': solid('M36 84C-2 56 10 18 36 36 62 18 74 56 36 84Z', 'R') + p('M36 14V92', '#fff', 5) + p('M36 14V92', INK, 2, 'none', 'stroke-dasharray="5 5"') + cube(78, 10, 0.95, 'B') + pyramid(84, 56, 34, 32, 'Y'),
    'y2-measure': ruler(12, 72, 108) + dot(38, 38, 25, 'T') + '<circle cx="38" cy="38" r="19.5" fill="#fff"/>' + p('M38 38 48 28', C.R[1], 3) + dot(38, 38, 2.600, 'R') + t('kg', 38, 53, 9) + p('M76 14V54q0 6 14 6t14-6V14', '#5B8DBE', 2.500, '#F3FAFF') + solid('M77.500 34h25v20q0 4.500-12.500 4.500T77.500 54Z', 'B', 0.5) + p('M76 24h7M76 44h7', '#5B8DBE', 1.600) + t('ml', 115, 40, 12),
    'y2-data': table(14, 14, 1, 4, 104, 18) + [4, 2, 3].map((k, i) => Array.from({ length: k }, (_, j) => apple(30 + j * 17, 42 + i * 18, 0.5)).join('')).join('') + p('M100 35v12M104 35v12M108 35v12M112 35v12', C.B[2], 1.800) + p('M100 53v12M104 53v12M100 71v12M104 71v12M108 71v12', C.B[2], 1.800),
    // Year 3
    'y3-place': block(34, 12, 10, 10, 5.800, 'Y') + block(16, 26, 10, 10, 5.800, 'B') + block(100, 24, 1, 10, 6, 'G') + cube(110, 70, 0.36, 'Y'),
    'y3-addsub': row('245', 28, 42, 32, 20, ['B', 'Y', 'R']) + row('+13', 26, 74, 32, 21, ['Y', 'L', 'G']) + line(14, 82, 66) + tile(92, 18, 26, 26, 'B', '+', 22) + tile(92, 54, 26, 26, 'R', '−', 22),
    'y3-tables': tile(14, 16, 34, 32, 'G', '3×', 18, -8) + tile(56, 10, 34, 32, 'R', '4×', 18, 9) + tile(36, 54, 34, 32, 'L', '8×', 18, -3) + spinner(98, 62, 22),
    'y3-mult': grid(38, 15, 4, 4, 12, 4.500, ['R', 'B', 'Y', 'L', 'G']) + tile(8, 36, 24, 24, 'B', '×', 20) + tile(106, 36, 22, 24, 'O', '÷', 20),
    'y3-frac': pie(46, 50, 33, [[90, 'Y'], [90, 'G'], [90, 'R'], [90, 'B']]) + frac(1, 4, 104, 26, 18, 'R') + frac(3, 4, 104, 70, 18, 'G'),
    'y3-perim': box(26, 22, 74, 52, '#FFFDF6', 3) + p('M26 74V22H63', C.G[1], 7) + p('M63 22H100V48', C.R[1], 7) + p('M100 48V74H63', C.B[1], 7) + p('M63 74H26', C.Y[1], 7) + p('M30 10H96M30 10 35 6M30 10 35 14M96 10 91 6M96 10 91 14M12 26V70M12 26 8 31M12 26 16 31M12 70 8 65M12 70 16 65', INK, 1.700) + box(94, 58, 28, 26, 'Y', 9) + dot(108, 71, 8, 'S') + p('M94 82H72v6h24', C.Y[2], 1.500, 'Y'),
    'y3-time': clock(50, 46, 37, 2, 45) + `<rect x="70" y="60" width="52" height="28" rx="6" fill="#33496B" stroke="${C.B[1]}" stroke-width="3"/>` + t('14:45', 96, 79, 17, '#8CF0B0'),
    'y3-money': coin(34, 32, 21, '£1') + coin(74, 22, 14, '20p', true) + coin(48, 72, 17, '50p', true) + pig(76, 40, 1.100),
    'y3-angles': cube(12, 40, 1, 'B') + cylinder(44, 16, 30, 40, 'O') + cone(84, 12, 34, 44, 'L') + protractor(88, 88, 32),
    'y3-data': bars([24, 40, 52, 68]) + table(74, 54, 4, 4, 12, 9),
    // Year 4
    'y4-round': p('M12 62H120M14 54V70M118 54V70M66 57V67', INK, 3) + dot(88, 62, 6, 'R') + arrow('M90 48Q100 26 114 44', 'M106 43 115 46 116 36', 'B', 3.500) + n('4,870', 50, 36, 26, 'B') + t('4,000', 24, 86, 12) + t('5,000', 108, 86, 12),
    'y4-addsub': row('4826', 32, 40, 29, 18, ['B', 'Y', 'R', 'G']) + row('−153', 32, 72, 29, 18, ['O', 'L', 'B', 'T']) + line(20, 80, 78) + tile(104, 16, 20, 20, 'B', '+', 17) + tile(104, 46, 20, 20, 'R', '−', 17),
    'y4-tables': grid(12, 12, 6, 6, 10, 2.500, ['B', 'G', 'Y', 'R', 'L']) + tile(90, 12, 34, 26, 'B', '12', 18) + t('×', 107, 56, 18) + tile(90, 60, 34, 26, 'R', '12', 18),
    'y4-mult': n('6', 22, 60, 34, 'R') + p('M38 74Q50 50 40 28H116', INK, 3.500) + row('84', 64, 64, 36, 26, ['B', 'G']) + tile(100, 68, 20, 19, 'O', '÷', 16),
    'y4-frac': parts(37, 34, 24, 4, 4, 'Y') + parts(95, 34, 24, 4, 3, 'Y') + n('1', 56, 88, 26, 'O') + frac(3, 4, 76, 78, 14, 'O'),
    'y4-dec': tile(10, 30, 32, 38, 'B', '3', 26) + dot(52, 66, 5, 'Y') + tile(62, 30, 28, 38, 'R', '7', 26) + tile(94, 30, 28, 38, 'G', '5', 26),
    'y4-area': block(14, 14, 4, 5, 14, 'B') + block(70, 42, 3, 3, 14, 'Y') + p('M80 28H112M80 28 85 24M80 28 85 32M112 28 107 24M112 28 107 32', INK, 1.800),
    'y4-angles': solid('M36 14 64 82H8Z', 'G', 2) + p('M36 6V92', INK, 2, 'none', 'stroke-dasharray="5 5"') + solid('M84 14h38L108 44H70Z', 'Y', 2) + protractor(96, 88, 28),
    'y4-coords': paper(24, 8, 100, 80) + p('M24 6V88H126', INK, 3) + p('M54 88V58M24 58H54', C.B[1], 2, 'none', 'stroke-dasharray="4 4"') + dot(54, 58, 5.500, 'B') + dot(94, 28, 5.500, 'R') + arrow('M60 53 86 33', 'M76 33 87 32 84 43', 'G', 3) + t('(3, 3)', 78, 72, 12),
    'y4-sym': axisBox(p('M28 70 46 46 62 56 80 26', C.B[1], 3.500) + [[28, 70], [46, 46], [62, 56], [80, 26]].map(([x, y]) => dot(x, y, 4, 'R')).join('')) + table(82, 44, 3, 4, 13, 9, 'G'),
    // Year 5
    'y5-place': row('1000000', 12, 44, 26, 18, ['B', 'Y', 'R', 'G', 'L', 'T', 'O']) + p('M22 44q1 4-2 6M76 44q1 4-2 6', INK, 3) + p('M12 70H120M12 64V76M120 64V76M66 66V74', INK, 3) + dot(48, 70, 5.500, 'R'),
    'y5-written': row('32718', 34, 40, 26, 17, ['B', 'Y', 'R', 'G', 'L']) + row('+9046', 32, 70, 26, 17.500, ['O', 'T', 'B', 'R', 'Y']) + line(22, 79, 92),
    'y5-special': block(12, 14, 4, 4, 11, 'B') + t('4²', 34, 80, 18, C.B[2]) + tile(68, 12, 26, 25, 'R', '7', 17, -6) + tile(98, 18, 26, 25, 'G', '11', 15, 6) + cube(78, 48, 0.9, 'Y'),
    'y5-muldiv': row('347', 36, 38, 28, 19, ['B', 'Y', 'R']) + row('×26', 34, 70, 28, 20, ['O', 'G', 'L']) + line(20, 79, 68) + tile(98, 18, 26, 26, 'L', '×', 20) + tile(98, 54, 26, 26, 'O', '÷', 20),
    'y5-frac': frac(2, 3, 24, 50, 25, 'B') + n('+', 48, 58, 24, 'Y') + frac(1, 6, 72, 50, 25, 'R') + parts(108, 50, 19, 6, 5, 'G'),
    'y5-percent': block(12, 18, 10, 10, 6, 'W') + box(12, 18, 30, 60, 'B', 1.500) + p('M12 48H42M27 18V78', '#fff', 0.800) + n('50%', 98, 40, 23, 'R') + n('0.5', 98, 76, 23, 'G'),
    'y5-area': block(12, 20, 4, 3, 13, 'Y') + ruler(12, 68, 54, 'G') + [[74, 46], [94, 46], [84, 24]].map(([x, y]) => cube(x, y, 0.8, 'B')).join(''),
    'y5-angles': protractor(48, 74, 38) + p('M48 74 74 30', C.R[1], 4) + p('M14 74H88', INK, 2.600) + dot(48, 74, 3.500, 'R') + [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [1, 3]].map(([x, y], i) => box(88 + x * 12, 12 + y * 12, 12, 12, ['B', 'Y', 'G', 'R', 'L', 'T'][i], 1)).join(''),
    'y5-moves': axes(solid('M76 19 96 39H76Z', 'B') + solid('M56 19 36 39H56Z', 'R') + solid('M76 79 96 59H76Z', 'G')),
    'y5-data': axisBox(p('M28 66 44 40 60 50 78 22', C.L[1], 3.500) + [[28, 66], [44, 40], [60, 50], [78, 22]].map(([x, y]) => dot(x, y, 4, 'Y')).join('')) + clock(100, 60, 20, 9, 15, 'T'),
    // Year 6
    'y6-place': box(56, 8, 20, 72, 'W', 10) + dot(66, 80, 12, 'R') + box(62, 40, 8, 38, 'R', 3) + p('M78 20h9M78 34h9M78 48h9M78 62h9', INK, 2) + t('10', 98, 25, 14) + t('0', 95, 39, 14) + t('−10', 101, 53, 14, C.R[2]) + n('7', 30, 60, 42, 'B'),
    'y6-order': n('(', 14, 58, 42, 'L') + tile(22, 32, 24, 26, 'B', '3', 17) + n('+', 57, 55, 22, 'Y') + tile(68, 32, 24, 26, 'G', '4', 17) + n(')', 100, 58, 42, 'L') + n('²', 113, 46, 34, 'R') + t('first', 57, 82, 14, C.L[2]) + p('M34 72q23-8 46 0', C.L[1], 2.500),
    'y6-long': n('24', 22, 46, 24, 'R') + p('M40 54Q48 38 41 22H116', INK, 3.500) + row('768', 58, 46, 27, 20, ['B', 'G', 'Y']) + row('32', 78, 84, 27, 20, ['L', 'T']) + tile(12, 62, 24, 22, 'O', '÷', 17),
    'y6-frac': frac(2, 3, 30, 48, 30, 'T') + tile(53, 35, 26, 26, 'O', '÷', 20) + frac(1, 6, 102, 48, 30, 'L'),
    'y6-dec': tile(10, 14, 48, 28, 'B', '0.75', 18) + tile(74, 14, 48, 28, 'R', '75%', 18) + p('M34 52 54 64M98 52 78 64', '#9DB6D0', 3) + parts(66, 70, 19, 4, 3, 'Y'),
    'y6-algebra': tile(12, 34, 32, 32, 'L', 'n', 24) + n('+', 53, 60, 24, 'Y') + tile(62, 34, 22, 32, 'B', '5', 19) + n('=', 93, 59, 22, 'Y') + tile(102, 34, 22, 32, 'G', '9', 19) + t('n = ?', 34, 24, 15, C.L[2]),
    'y6-ratio': [0, 1].map((i) => ball(28, 34 + i * 30, 12, 'R')).join('') + dot(58, 40, 4, 'Y') + dot(58, 58, 4, 'Y') + [0, 1, 2, 3].map((i) => ball(86 + (i % 2) * 27, 34 + Math.floor(i / 2) * 30, 12, 'B')).join(''),
    'y6-area': solid('M28 14H72L54 50H10Z', 'G', 2) + p('M28 14V50', '#fff', 2.500, 'none', 'stroke-dasharray="4 3"') + right(20, 58, 46, 30, 'Y') + cube(76, 26, 1.150, 'B'),
    'y6-circle': dot(46, 49, 35, 'Y') + '<circle cx="46" cy="49" r="29" fill="#FFF7E2"/>' + p('M46 49H75', C.R[1], 4) + dot(46, 49, 4, 'R') + t('r', 60, 43, 15, C.R[2]) + solid('M106 18 122 46H90Z', 'B') + solid('M106 54l15 11-6 18H97l-6-18Z', 'G'),
    'y6-stats': pie(42, 50, 32, [[150, 'B'], [90, 'R'], [70, 'Y'], [50, 'G']]) + [30, 52, 40].map((h, i) => box(84 + i * 14, 84 - h, 11, h, ['L', 'T', 'O'][i], 2)).join('') + p('M80 85H126', INK, 2.500),
    // Year 7
    'y7-int': tile(12, 14, 42, 30, 'R', '−3', 21, -4) + tile(12, 54, 42, 30, 'G', '2³', 21, 3) + p('M66 52 73 48 83 74 94 24H122', C.B[2], 5) + p('M66 52 73 48 83 74 94 24H122', C.B[0], 2.500) + n('9', 107, 64, 34, 'B'),
    'y7-fdp': frac(1, 2, 24, 48, 28, 'B') + n('=', 46, 57, 20, 'Y') + tile(56, 14, 62, 30, 'G', '0.5', 20) + tile(56, 54, 62, 30, 'R', '50%', 20),
    'y7-algebra': tile(12, 32, 42, 34, 'B', '3x', 22) + n('+', 66, 59, 28, 'Y') + tile(78, 32, 42, 34, 'G', '2x', 22),
    'y7-equations': scales('x', '7'),
    'y7-seq': [14, 27, 40, 53].map((h, i) => block(18 + i * 26, 84 - (i + 1) * 13, 1, i + 1, 13, ['B', 'G', 'Y', 'R'][i]) + (i < 3 ? p(`M${26 + i * 26} ${62 - i * 13}q9-12 19-9`, '#9DB6D0', 2.200) : '')).join('') + t('+1', 28, 24, 15, C.L[2]),
    'y7-ratio': [0, 1, 2, 3, 4].map((i) => box(14 + i * 21, 20, 20, 24, i < 2 ? 'B' : 'Y', 3)).join('') + n('2', 34, 82, 28, 'B') + dot(66, 66, 3.500, 'R') + dot(66, 78, 3.500, 'R') + n('3', 98, 82, 28, 'Y'),
    'y7-angles': p('M10 32H122M10 68H122', INK, 3.500) + p('M42 90 92 8', C.R[1], 4) + p('M88 32A11 11 0 0 0 83 23', C.B[1], 4) + p('M66 68A11 11 0 0 0 61 59', C.B[1], 4) + p('M106 27 111 32 106 37M106 63 111 68 106 73', INK, 2.500),
    'y7-area': solid('M34 18H70L92 72H12Z', 'L', 2) + p('M34 18V72', '#fff', 2.500, 'none', 'stroke-dasharray="4 3"') + right(98, 26, 24, 46, 'Y') + ruler(12, 78, 110, 'G'),
    'y7-prob': die(14, 16, 42, FIVE, 'W', -10) + die(32, 58, 28, TWO, 'R', 8) + spinner(94, 52, 28),
    'y7-stats': bars([30, 54, 42, 64, 24], ['B', 'G', 'Y', 'R', 'L'], 12) + p('M22 41H114', C.T[2], 2.500, 'none', 'stroke-dasharray="6 5"'),
    // Year 8
    'y8-primes': tile(50, 8, 34, 24, 'B', '60', 17) + p('M58 36 38 50M76 36 92 48M34 74 26 80', '#8DA2BA', 3) + dot(32, 60, 13, 'G') + t('2', 32, 66, 17, '#fff') + tile(80, 48, 32, 23, 'B', '30', 16) + p('M88 74 82 80M104 74 110 80', '#8DA2BA', 3),
    'y8-indices': n('x', 32, 74, 54, 'B') + tile(46, 16, 24, 24, 'R', '5', 17) + n('y', 88, 74, 54, 'L') + tile(102, 16, 25, 24, 'G', '−2', 14),
    'y8-frac': frac(5, 6, 24, 48, 27, 'L') + tile(42, 37, 22, 22, 'O', '×', 17) + n('0.4', 94, 60, 32, 'T'),
    'y8-brackets': tile(12, 16, 50, 28, 'B', '(x + 1)', 14) + tile(70, 16, 50, 28, 'R', '(x + 2)', 14) + box(26, 58, 26, 26, 'L', 2) + t('x²', 39, 76, 14, '#fff') + [0, 1, 2].map((i) => box(57 + i * 12, 58, 9, 26, 'G', 2)).join('') + box(95, 58, 9, 9, 'Y', 2) + box(107, 58, 9, 9, 'Y', 2),
    'y8-equations': tile(12, 14, 34, 28, 'L', '2x', 18) + n('&gt;', 62, 38, 26, 'Y') + tile(78, 14, 34, 28, 'B', '6', 18) + p('M12 70H118M20 64V76M44 64V76M68 64V76M92 64V76', INK, 2.600) + arrow('M68 70H112', 'M104 62 113 70 104 78', 'R', 4.500) + '<circle cx="68" cy="70" r="5" fill="#fff" stroke="#E45555" stroke-width="3"/>',
    'y8-graphs': axes(p('M30 83 96 14', C.R[1], 4) + dot(63, 49, 4.500, 'Y') + dot(82, 29, 4.500, 'Y') + p('M63 49H82V29', C.B[1], 2, 'none', 'stroke-dasharray="4 3"')),
    'y8-percent': solid('M12 46 46 12H80V46L46 82Z', 'Y', 2) + '<circle cx="69" cy="23" r="4.5" fill="#fff" stroke="#BF7612" stroke-width="1.5"/>' + t('20%', 45, 52, 18, '#6B3F00') + arrow('M92 72Q108 60 110 28', 'M101 35 110.500 24 119 35', 'G', 5),
    'y8-transform': axes(solid('M26 40 46 18V40Z', 'B') + solid('M106 40 86 18V40Z', 'R') + solid('M80 82 114 82 80 56Z', 'G') + p('M34 58Q40 76 54 72M48 66 55 72 48 79', C.L[1], 3)),
    'y8-solids': cylinder(14, 26, 40, 48, 'B') + solid('M66 76 82 34 98 76Z', 'Y') + `<path d="M98 76 118 58 102 18 82 34Z" fill="${C.Y[1]}" stroke="${C.Y[2]}" stroke-width="1.600" stroke-linejoin="round"/>`,
    'y8-pythag': right(20, 20, 40, 50, 'Y') + t('a', 12, 50, 15) + t('b', 40, 86, 15) + t('c', 48, 42, 15) + p('M78 49 96 28M78 49 96 70M100 28 116 18M100 28 116 38M100 70 116 60M100 70 116 80', '#8DA2BA', 2.500) + [[78, 49, 'L'], [98, 28, 'B'], [98, 70, 'R'], [118, 18, 'G'], [118, 38, 'Y'], [118, 60, 'G'], [118, 80, 'Y']].map(([x, y, c]) => dot(x, y, 5, c)).join(''),
    // Year 9
    'y9-surds': p('M14 54 24 48 38 80 54 20H102', C.B[2], 6) + p('M14 54 24 48 38 80 54 20H102', C.B[0], 3) + row('12', 66, 66, 40, 24, ['R', 'Y']) + tile(100, 60, 26, 24, 'G', '10ⁿ', 12),
    'y9-quad': axes(p('M38 14Q66 118 94 14', C.L[1], 4) + dot(48.500, 49, 4.500, 'Y') + dot(83.500, 49, 4.500, 'Y')),
    'y9-simul': axes(p('M26 78 102 20', C.B[1], 4) + p('M28 18 106 74', C.R[1], 4) + dot(66, 47, 6, 'Y')),
    'y9-formulae': tile(12, 16, 30, 28, 'B', 'v', 19) + n('=', 54, 39, 22, 'Y') + tile(66, 16, 24, 28, 'G', 'u', 18) + tile(94, 16, 30, 28, 'R', 'at', 17) + arrow('M108 56Q70 92 30 60', 'M30 74 28 58 43 58', 'L', 4.500),
    'y9-graphs': axisBox(p('M22 82Q58 82 66 50T108 16', C.G[1], 4) + p('M22 80 48 48H76L104 78', C.O[1], 3.500)),
    'y9-percent': [1, 2, 3, 4].map((k, i) => Array.from({ length: k }, (_, j) => solid(`M${14 + i * 26} ${78 - j * 9}v5a10 4 0 0 0 20 0v-5Z`, 'Y', 1.200) + `<ellipse cx="${24 + i * 26}" cy="${78 - j * 9}" rx="10" ry="4" fill="#FFE29A" stroke="#BF7612" stroke-width="1.200"/>`).join('')).join('') + arrow('M16 56Q56 48 90 20', 'M79 18 92 18 88 31', 'G', 4) + t('%', 34, 34, 24, C.R[1]),
    'y9-trig': right(24, 14, 74, 62, 'T') + p('M80 76A20 20 0 0 1 83 63', '#fff', 3) + t('θ', 72, 72, 15, '#fff') + t('hyp', 78, 38, 13) + t('adj', 60, 92, 13) + t('opp', 11, 50, 13),
    'y9-polygons': dot(44, 49, 35, 'W') + p(`M${polar(44, 49, 34, 0)}L${[72, 144, 216, 288].map((a) => polar(44, 49, 34, a)).join('L')}Z`, C.B[2], 2.200, 'B') + solid(`M${[0, 60, 120, 180, 240, 300].map((a) => polar(104, 32, 20, a)).join('L')}Z`, 'Y') + solid(`M${[22, 67, 112, 157, 202, 247, 292, 337].map((a) => polar(104, 72, 18, a)).join('L')}Z`, 'R'),
    'y9-solids': ball(32, 56, 24, 'B') + `<ellipse cx="32" cy="56" rx="24" ry="7" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.5" stroke-dasharray="4 3"/>` + cone(56, 14, 34, 60, 'O') + pyramid(90, 36, 34, 46, 'G'),
    'y9-stats': `<circle cx="38" cy="40" r="25" fill="${C.B[0]}" fill-opacity=".65" stroke="${C.B[2]}" stroke-width="2"/><circle cx="64" cy="40" r="25" fill="${C.Y[0]}" fill-opacity=".65" stroke="${C.Y[2]}" stroke-width="2"/>` + t('4', 26, 46, 16) + t('2', 51, 46, 16) + t('7', 76, 46, 16) + p('M70 88Q86 88 94 66T106 56 118 88', C.L[1], 3.500) + p('M64 89H126', INK, 2.500),
  };
  window.Pictures.icon = (id) => `<svg viewBox="0 0 132 98" font-family="Fredoka,sans-serif" aria-hidden="true">${icons[id]}</svg>`;
  window.Pictures.icons = Object.keys(icons);
  // The colours above are shared by every picture, so they sit in the page once.
  window.Pictures.scenery += defs;
})();
