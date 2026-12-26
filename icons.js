// One small picture for each of the 90 topics, drawn in a 64 by 64 box.
(function () {
  const INK = '#1D3461', B = '#4A90E2', R = '#F26B5B', Y = '#FFC53D', G = '#35B889', L = '#A98BE8', K = '#F48FB1', TEAL = '#0B7A75', S = '#EAF4FB', O = '#F2994A';
  const t = (s, x, y, n = 22, f = INK) => `<text x="${x}" y="${y}" font-size="${n}" font-weight="700" text-anchor="middle" fill="${f}">${s}</text>`;
  const p = (d, c = INK, w = 4, f = 'none') => `<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const box = (x, y, w, h, f, r = 5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
  const dot = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const ring = (x, y, r, f, c = INK, w = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${c}" stroke-width="${w}"/>`;
  // A lettered block, like a toy brick, with a darker lower edge.
  const DARK = { [B]: '#2F6FC4', [R]: '#CF4637', [Y]: '#D99A00', [G]: '#1F8C64', [L]: '#7F5FC9', [K]: '#D4608A', [O]: '#CC7420', [TEAL]: '#075450' };
  const tile = (x, y, w, h, f, s, n = 18) => box(x, y + 4, w, h, DARK[f], 7) + box(x, y, w, h, f, 7) + t(s, x + w / 2, y + h / 2 + n * 0.36, n, f === Y ? INK : '#fff');
  const two = (a, b, ca = B, cb = R) => tile(4, 16, 27, 30, ca, a) + tile(34, 16, 27, 30, cb, b);
  const clock = (h = '18V32', c = B) => ring(32, 32, 25, '#fff', c, 6) + p(`M32 ${h}M32 32 42 38`, INK, 4) + dot(32, 32, 3, INK);
  const coin = (x, y, r, s, c = Y, e = '#C98A00') => ring(x, y, r, c, e, 3) + t(s, x, y + r * 0.36, r, '#5A3D00');
  const bars = (h, c = [B, R, G, Y]) => p('M8 8V56H58', INK, 4) + h.map((v, i) => box(14 + i * 11, 54 - v, 9, v, c[i], 2)).join('');
  const pie = (a, c = B) => { const q = (a * Math.PI) / 180; return ring(32, 32, 24, '#fff') + `<path d="M32 32V8A24 24 0 ${a > 180 ? 1 : 0} 1 ${(32 + 24 * Math.sin(q)).toFixed(1)} ${(32 - 24 * Math.cos(q)).toFixed(1)}Z" fill="${c}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`; };
  const strip = (n, d, y, c = B) => Array.from({ length: d }, (_, i) => `<rect x="${6 + (i * 52) / d}" y="${y}" width="${52 / d}" height="18" fill="${i < n ? c : '#fff'}" stroke="${INK}" stroke-width="3"/>`).join('');
  const cube = (x, y, k, c = [Y, '#E9A400', '#C98A00']) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 8 16 0 32 8 16 16Z" fill="${c[0]}"/><path d="M0 8 16 16V34L0 26Z" fill="${c[1]}"/><path d="M32 8 16 16V34L32 26Z" fill="${c[2]}"/></g>`;
  const grid = (c = '#C8D8E4') => p('M8 20H56M8 32H56M8 44H56M20 8V56M32 8V56M44 8V56', c, 1.5);
  const axes = grid() + p('M32 6V58M6 32H58', INK, 3.5);
  const dots = (rows, cols, f) => { let s = ''; for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) s += dot(12 + (j * 40) / (cols - 1), 12 + (i * 40) / (rows - 1), 4.6, f[i % f.length]); return s; };
  const angle = (d, arc) => p(arc, Y, 6) + p(d, INK, 5);
  const frac = (a, b, x, c) => t(a, x, 27, 22, c) + p(`M${x - 10} 33H${x + 10}`, c, 3.5) + t(b, x, 54, 22, c);
  const scales = (l, r) => p('M12 24H52M32 14V52M20 54H44', INK, 4) + p('M4 38H24Q22 46 14 46T4 38ZM40 38H60Q58 46 50 46T40 38Z', '#C98A00', 2, Y) + p('M12 24 5 37M12 24 23 37M52 24 41 37M52 24 59 37', '#8096B0', 1.8) + t(l, 14, 35, 14, B) + t(r, 50, 35, 14, R);
  const tri = (f = S) => p('M10 54H54V12Z', INK, 4.5, f) + p('M44 54V44H54', INK, 2.5);

  const icons = {
    // Year 1
    'y1-count': [1, 2, 3].map((n, i) => tile(4 + i * 19, 30 - i * 9, 17, 22, [B, R, G][i], n, 14)).join(''),
    'y1-add': dot(17, 20, 9, R) + dot(17, 44, 9, R) + p('M32 24V40M24 32H40', INK, 5) + dot(50, 32, 9, B),
    'y1-take': dot(14, 32, 9, B) + p('M27 32H39', INK, 5) + `<circle cx="52" cy="32" r="9" fill="${B}" opacity=".3"/>` + p('M45 25 59 39M59 25 45 39', R, 4),
    'y1-groups': [[18, 20], [46, 20], [32, 46]].map(([x, y]) => ring(x, y, 13, '#FFF6E0', Y, 3) + dot(x - 5, y, 4, R) + dot(x + 5, y, 4, R)).join(''),
    'y1-half': pie(180),
    'y1-shape': p('M20 6 34 30H6Z', G, 2, G) + box(38, 8, 20, 20, B, 3) + dot(19, 46, 12, R) + p('M48 34 58 41 54 54H42L38 41Z', L, 2, L),
    'y1-measure': box(4, 34, 56, 18, Y, 4) + p('M12 35V42M20 35V46M28 35V42M36 35V46M44 35V42M52 35V46', INK, 2.5) + box(8, 16, 34, 10, R, 5) + p('M42 16 52 21 42 26Z', R, 1, '#FFE0C2'),
    'y1-time': clock(),
    'y1-money': coin(23, 25, 17, '1p', '#E3A06B', '#8F4E1E') + coin(43, 42, 17, '5p', '#DCE3EA', '#5C6B7A'),
    'y1-position': p('M32 12V52M12 32H52', TEAL, 6) + p('M25 17 32 9 39 17M25 47 32 55 39 47M17 25 9 32 17 39M47 25 55 32 47 39', TEAL, 6),
    // Year 2
    'y2-place': [0, 1].map((i) => box(8 + i * 13, 8, 9, 48, B, 2) + p(`M${8 + i * 13} 18h9m-9 9.500h9m-9 9.500h9m-9 9.500h9`, '#fff', 1.5)).join('') + [0, 1, 2].map((i) => box(38, 44 - i * 14, 12, 12, Y, 2)).join(''),
    'y2-addsub': two('+', '−', G, R),
    'y2-tables': dots(3, 5, [R, B, Y]),
    'y2-div': dot(20, 14, 6, R) + dot(32, 14, 6, R) + dot(44, 14, 6, R) + p('M20 24V40M32 24V40M44 24V40', '#8096B0', 3) + p('M10 46h16q-1 10-8 10t-8-10ZM24 46h16q-1 10-8 10t-8-10ZM38 46h16q-1 10-8 10t-8-10Z', TEAL, 2, '#BFE6DC'),
    'y2-frac': pie(120, R) + p('M32 32 53 44M32 32 11 44', INK, 4),
    'y2-time': clock('14V32', R),
    'y2-money': coin(20, 40, 15, '50') + coin(44, 40, 15, '£1', '#F1CC66') + `<rect x="10" y="6" width="44" height="22" rx="4" fill="#8ED1C4" stroke="#1F7A6B" stroke-width="3"/>` + t('£5', 32, 23, 16, '#1F7A6B'),
    'y2-shape': cube(6, 18, 1.05) + p('M50 14 60 34H40Z', G, 2, G) + dot(50, 49, 9, R),
    'y2-measure': `<rect x="26" y="6" width="12" height="42" rx="6" fill="#fff" stroke="${INK}" stroke-width="3.500"/>` + dot(32, 50, 9, R) + box(29.5, 26, 5, 24, R, 2) + p('M43 14h7M43 24h7M43 34h7', INK, 3),
    'y2-data': bars([18, 34, 26, 42]),
    // Year 3
    'y3-place': tile(3, 18, 18, 26, R, 3) + tile(23, 18, 18, 26, B, 4) + tile(43, 18, 18, 26, Y, 5),
    'y3-addsub': t('2 4 5', 36, 24, 17) + t('+ 1 3', 29, 43, 17, R) + p('M8 50H56', INK, 3.5),
    'y3-tables': tile(4, 6, 26, 24, O, '3×', 15) + tile(34, 6, 26, 24, TEAL, '4×', 15) + tile(19, 34, 26, 24, L, '8×', 15),
    'y3-mult': [0, 1, 2, 3].map((i) => box(7 + (i % 2) * 27, 9 + Math.floor(i / 2) * 25, 24, 21, [B, G, G, B][i], 4)).join('') + t('×', 32, 40, 26, '#fff'),
    'y3-frac': strip(1, 3, 12, G) + strip(2, 6, 36, G),
    'y3-perim': `<rect x="10" y="15" width="44" height="34" rx="2" fill="#FFF3D6"/>` + `<rect x="10" y="15" width="44" height="34" rx="2" fill="none" stroke="${R}" stroke-width="5" stroke-dasharray="9 6"/>`,
    'y3-time': clock() + t('XII', 32, 20, 9),
    'y3-money': coin(18, 24, 14, '£1', '#F1CC66') + coin(42, 24, 14, '20', '#DCE3EA', '#5C6B7A') + `<path d="M8 44h48l-5 14H13Z" fill="${L}"/>`,
    'y3-angles': angle('M12 52H54M12 52V12', 'M30 52A18 18 0 0 0 12 34'),
    'y3-data': [B, R, G].map((c, i) => [...Array([4, 2, 3][i])].map((_, k) => dot(14 + k * 12, 16 + i * 17, 5.2, c)).join('')).join(''),
    // Year 4
    'y4-round': p('M6 42H58M8 34V50M56 34V50M32 37V47', INK, 4) + p('M40 34Q48 14 55 28', R, 4) + p('M48 27 55 30 58 22', R, 4) + dot(39, 42, 5, B),
    'y4-addsub': t('4 8 2 6', 32, 22, 15) + t('− 1 5 3', 27, 40, 15, R) + p('M8 47H56', INK, 3.5),
    'y4-tables': t('12', 20, 28, 22, B) + t('×', 32, 45, 18) + t('12', 45, 57, 22, R),
    'y4-mult': t('6', 12, 44, 22, R) + p('M20 50Q27 34 20 20H56', INK, 4) + t('84', 41, 45, 22, B),
    'y4-frac': pie(359, Y) + p('M32 32V8M32 32 53 44M32 32 11 44', INK, 3.5),
    'y4-dec': tile(5, 18, 20, 28, B, 3) + dot(32, 45, 4.5, INK) + tile(39, 18, 20, 28, R, 7),
    'y4-area': [...Array(9)].map((_, i) => box(8 + (i % 3) * 17, 8 + Math.floor(i / 3) * 17, 15, 15, i % 2 ? '#BFE0F7' : B, 3)).join(''),
    'y4-angles': p('M12 50 32 10 52 50Z', INK, 4.5, '#DDF3EA') + p('M32 4V60', R, 3.5),
    'y4-coords': grid() + p('M9 8V55H57', INK, 4) + dot(32, 32, 6, R) + dot(44, 20, 6, B),
    'y4-sym': p('M8 8V56H58', INK, 4) + p('M12 46 24 30 36 38 54 14', B, 4) + [[24, 30], [36, 38], [54, 14]].map(([x, y]) => dot(x, y, 4, R)).join(''),
    // Year 5
    'y5-place': t('1,000', 32, 24, 18, B) + t('−7', 32, 50, 24, R),
    'y5-written': t('32,718', 34, 22, 14) + t('+ 9,046', 31, 40, 14, R) + p('M8 47H56M8 57H56', INK, 3),
    'y5-muldiv': two('×', '÷', L, O),
    'y5-special': tile(3, 12, 27, 34, G, '5²', 17) + tile(34, 12, 27, 34, L, '2³', 17),
    'y5-frac': frac('3', '4', 16, B) + t('+', 32, 40, 20) + frac('1', '8', 48, R),
    'y5-percent': ring(32, 32, 26, '#FFF3D6', Y, 5) + t('%', 32, 42, 28, INK),
    'y5-area': cube(4, 24, 0.95, ['#C8DFF8', '#8DBDF0', '#4F86CF']) + cube(28, 24, 0.95, ['#C8DFF8', '#8DBDF0', '#4F86CF']) + cube(16, 4, 0.95, ['#FFE3A3', Y, '#E9A400']),
    'y5-angles': p('M6 48A26 26 0 0 1 58 48Z', INK, 4, '#F3F9FE') + p('M32 48 46 26', R, 5) + dot(32, 48, 4, INK),
    'y5-moves': axes + p('M38 14 52 26H38Z', B, 2, B) + p('M26 14 12 26H26Z', R, 2, R),
    'y5-data': `<rect x="7" y="10" width="50" height="44" rx="5" fill="#fff" stroke="${INK}" stroke-width="4"/>` + box(9, 12, 46, 11, Y, 2) + p('M7 24H57M7 39H57M26 12V54', INK, 2.5),
    // Year 6
    'y6-place': t('10', 26, 46, 30, B) + t('6', 50, 28, 18, R),
    'y6-order': t('( )', 32, 30, 26, L) + t('+ × −', 32, 54, 18, INK),
    'y6-long': t('3 4 7', 36, 22, 16) + t('× 2 6', 29, 40, 16, R) + p('M8 46H56M8 56H56', INK, 3),
    'y6-frac': frac('2', '3', 18, TEAL) + t('÷', 46, 41, 28, R),
    'y6-dec': t('0.75', 32, 26, 20, B) + p('M20 34 32 42 44 34', '#8096B0', 3.5) + t('75%', 32, 60, 18, R),
    'y6-algebra': tile(12, 10, 40, 38, L, 'n', 28),
    'y6-ratio': [0, 1].map((i) => dot(14, 20 + i * 24, 8, R)).join('') + t(':', 30, 40, 28) + [0, 1, 2].map((i) => dot(48, 13 + i * 19, 8, B)).join(''),
    'y6-area': p('M20 14H58L44 50H6Z', INK, 4.5, '#DDF3EA') + p('M20 14V50', R, 3.5),
    'y6-circle': ring(32, 32, 25, '#FFF3D6') + p('M32 32H56', R, 4.5) + dot(32, 32, 4, INK),
    'y6-stats': pie(130, R) + p('M32 32V56', INK, 4),
    // Year 7
    'y7-int': t('−3', 22, 28, 24, R) + t('√9', 42, 54, 22, B),
    'y7-fdp': frac('1', '2', 14, B) + t('.5', 34, 30, 18, G) + t('50%', 44, 54, 16, R),
    'y7-algebra': tile(4, 16, 27, 30, B, '3x', 17) + tile(34, 16, 27, 30, G, '+ 2', 14),
    'y7-equations': scales('x', '7'),
    'y7-seq': [10, 20, 30, 42].map((h, i) => box(7 + i * 13, 56 - h, 10, h, [B, G, Y, R][i], 3)).join(''),
    'y7-ratio': `<rect x="6" y="22" width="52" height="20" rx="6" fill="${B}"/><path d="M26 22h26a6 6 0 0 1 6 6v8a6 6 0 0 1-6 6H26Z" fill="${Y}"/>` + p('M26 22V42M16 22V42M37 22V42M47 22V42', '#fff', 2.5),
    'y7-angles': p('M6 20H58M6 46H58M16 60 48 6', INK, 4.5) + dot(40, 20, 6, R) + dot(24, 46, 6, B),
    'y7-area': p('M20 14H44L58 50H6Z', INK, 4.5, '#E9E0FB') + p('M20 14V50', R, 3.5),
    'y7-prob': `<rect x="10" y="10" width="44" height="44" rx="10" fill="#fff" stroke="${INK}" stroke-width="4"/>` + [[21, 21], [43, 21], [32, 32], [21, 43], [43, 43]].map(([x, y]) => dot(x, y, 4.6, R)).join(''),
    'y7-stats': bars([14, 28, 40, 22]) + p('M10 30H58', L, 3),
    // Year 8
    'y8-primes': t('60', 32, 20, 18, INK) + p('M28 25 18 36M36 25 46 36', '#8096B0', 3.5) + dot(16, 46, 11, G) + t('2', 16, 52, 16, '#fff') + dot(48, 46, 11, G) + t('5', 48, 52, 16, '#fff'),
    'y8-indices': t('x', 24, 50, 38, B) + t('5', 46, 28, 22, R),
    'y8-frac': frac('5', '6', 16, L) + t('×', 32, 40, 18) + t('0.4', 49, 40, 17, O),
    'y8-brackets': t('(x + 1)', 32, 27, 17, B) + t('(x + 2)', 32, 50, 17, R),
    'y8-equations': t('2x > 6', 32, 26, 17, INK) + p('M8 44H54M46 36 55 44 46 52', TEAL, 4.5) + ring(14, 44, 5, '#fff', TEAL, 3.5),
    'y8-graphs': axes + p('M12 54 50 10', R, 5),
    'y8-percent': `<path d="M8 30 30 8h24v24L32 54Z" fill="${Y}" stroke="#C98A00" stroke-width="3" stroke-linejoin="round"/>` + ring(45, 17, 3.5, '#fff', '#C98A00', 2) + t('%', 31, 40, 20),
    'y8-transform': p('M8 28 24 8V28Z', B, 2, B) + p('M56 36 40 56V36Z', R, 2, R) + p('M34 12Q54 12 54 28M48 24 54 30 60 24', INK, 3.5),
    'y8-solids': `<path d="M12 18v30c0 10 40 10 40 0V18Z" fill="#6FA8EC"/><ellipse cx="32" cy="18" rx="20" ry="8" fill="#C8DFF8" stroke="${INK}" stroke-width="3"/>` + p('M12 18v30c0 10 40 10 40 0V18', INK, 3),
    'y8-pythag': tri('#FFE9E5') + t('a²+b²', 24, 22, 13, B),
    // Year 9
    'y9-surds': p('M6 36 13 33 22 54 32 14H58', INK, 5) + t('12', 45, 46, 22, R),
    'y9-quad': axes + p('M14 10Q32 82 50 10', L, 5),
    'y9-simul': axes + p('M10 48 54 16M10 14 54 50', B, 4) + p('M10 14 54 50', R, 4) + dot(32, 32, 5.5, Y),
    'y9-formulae': t('v = u', 32, 26, 18, B) + p('M18 38Q32 56 46 38M39 38 47 36 49 44', R, 4),
    'y9-graphs': p('M8 8V56H58', INK, 4) + p('M10 52 24 30H36L54 12', G, 5),
    'y9-percent': coin(18, 44, 12, '£') + coin(32, 34, 12, '£') + coin(46, 24, 12, '£') + p('M10 24 30 8M22 7 31 7 30 16', G, 4),
    'y9-trig': tri('#DDF3EA') + p('M24 54A14 14 0 0 0 20 45', R, 4) + t('θ', 33, 50, 13, R),
    'y9-polygons': ring(32, 32, 26, S, TEAL, 3.5) + p('M32 6 56.700 24 47.300 53H16.700L7.300 24Z', INK, 4),
    'y9-solids': p('M22 8 6 46Q22 58 38 46Z', INK, 3.5, O) + ring(46, 42, 14, '#8DBDF0', INK, 3.5) + p('M32 42Q46 50 60 42', INK, 2.5),
    'y9-stats': `<circle cx="23" cy="32" r="18" fill="${B}" opacity=".45"/><circle cx="41" cy="32" r="18" fill="${Y}" opacity=".6"/>` + ring(23, 32, 18, 'none', '#2F6FC4', 3.5) + ring(41, 32, 18, 'none', '#C98A00', 3.5),
  };
  window.Pictures.icon = (id) => `<svg viewBox="0 0 64 64" aria-hidden="true">${icons[id]}</svg>`;
  window.Pictures.icons = Object.keys(icons);
})();
