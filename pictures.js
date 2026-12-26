// Every drawing in the game, as SVG text.
(function () {
  const svg = (w, h, body, label) => `<svg viewBox="0 0 ${w} ${h}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${body}</svg>`;
  const INK = 'var(--ink)', CARD = 'var(--card)', BLUE = 'var(--blue)', RED = 'var(--red)';
  const at = (cx, cy, rad, deg) => [cx + rad * Math.cos((deg * Math.PI) / 180), cy - rad * Math.sin((deg * Math.PI) / 180)];
  const starPath = (cx, cy, R) => 'M' + Array.from({ length: 10 }, (_, i) => at(cx, cy, i % 2 ? R * 0.48 : R, 90 + i * 36).map((n) => n.toFixed(1)).join(' ')).join('L') + 'Z';
  const star = (on = true) => svg(24, 24, `<path d="${starPath(12, 13, 11)}" fill="${on ? '#ffc91f' : 'none'}" stroke="${on ? '#b87900' : 'currentColor'}" stroke-width="1.4" stroke-linejoin="round"/>`);

  const frog = (mood = 'calm') => svg(120, 110, `
    <ellipse cx="60" cy="103" rx="46" ry="6" fill="#0a1433" opacity=".28"/>
    <path d="M22 98C2 96 4 66 24 62L40 92ZM98 98c20-2 18-32-2-36L80 92Z" fill="#2c8a34"/>
    <path d="M60 30c30 0 42 22 40 44-2 20-18 28-40 28S22 94 20 74C18 52 30 30 60 30Z" fill="#4cb944"/>
    <path d="M100 74c-2 20-18 28-40 28-14 0-26-3-33-11 34 6 58-8 66-42 6 7 8 16 7 25Z" fill="#2c8a34" opacity=".55"/>
    <path d="M60 66c18 0 27 9 26 19-2 12-13 16-26 16s-24-4-26-16c-1-10 8-19 26-19Z" fill="#e6f5b0"/>
    <circle cx="38" cy="28" r="17" fill="#4cb944"/><circle cx="82" cy="28" r="17" fill="#4cb944"/>
    <circle cx="38" cy="27" r="11.5" fill="#fff"/><circle cx="82" cy="27" r="11.5" fill="#fff"/>
    ${mood === 'think' ? '<circle cx="42" cy="22" r="5.5" fill="#14265c"/><circle cx="86" cy="22" r="5.5" fill="#14265c"/>' : '<circle cx="40" cy="28" r="6" fill="#14265c"/><circle cx="80" cy="28" r="6" fill="#14265c"/><circle cx="42" cy="25.500" r="2" fill="#fff"/><circle cx="82" cy="25.500" r="2" fill="#fff"/>'}
    ${mood === 'happy' ? '<path d="M38 50h44c-1 15-10 21-22 21s-21-6-22-21Z" fill="#7a1420"/><path d="M47 65c6-6 20-6 26 0-7 8-19 8-26 0Z" fill="#ff7b6b"/>' : mood === 'think' ? '<path d="M50 56q10-5 20 0" fill="none" stroke="#14532d" stroke-width="4" stroke-linecap="round"/>' : '<path d="M38 50q22 17 44 0" fill="none" stroke="#14532d" stroke-width="4" stroke-linecap="round"/>'}
    <circle cx="29" cy="52" r="5" fill="#ff8f7d" opacity=".8"/><circle cx="91" cy="52" r="5" fill="#ff8f7d" opacity=".8"/>
    <path d="M30 102c-8 0-12-4-10-8 4-4 18-4 20 1 1 4-3 7-10 7ZM90 102c8 0 12-4 10-8-4-4-18-4-20 1-1 4 3 7 10 7Z" fill="#4cb944"/>`);

  const scene = `<svg class="scene" viewBox="0 0 800 900" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <circle cx="640" cy="120" r="62" fill="var(--sun)"/>
    <path d="M0 330Q160 250 330 300T800 250V900H0Z" fill="var(--far)"/>
    <g fill="var(--mid)" opacity=".55"><path d="M60 330V230l70-46 70 46v100ZM200 330v-74h150v74ZM122 184v-40h6v14h26v-14h-26Z"/>
    <path d="M598 322v-50h12v50ZM604 176c34 0 52 26 48 52s-24 50-48 50-46-22-48-50 14-52 48-52ZM706 322v-40h10v40ZM711 206c26 0 40 20 37 41s-18 39-37 39-36-18-37-39 11-41 37-41Z"/></g>
    <g fill="var(--far)"><path d="M112 330v-44a18 18 0 0 1 36 0v44ZM82 244h22v22H82ZM156 244h22v22h-22ZM222 276h26v26h-26ZM262 276h26v26h-26ZM302 276h26v26h-26Z"/></g>
    <path d="M0 350Q400 296 800 350V900H0Z" fill="var(--bg)"/>
    <g fill="none" stroke="var(--far)" stroke-width="10"><circle cx="70" cy="760" r="120"/><path d="M800 470Q640 620 800 800"/></g></svg>`;

  const items = {
    apple: (x, y) => `<g transform="translate(${x} ${y})"><path d="M0-9c-5-5-16-3-16 8 0 10 8 17 16 14 8 3 16-4 16-14 0-11-11-13-16-8Z" fill="${RED}"/><path d="M0-8q0-6 4-9" stroke="#6b3a17" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M4-11q8-7 12-1-7 5-12 1Z" fill="#3a9a3a"/><path d="M-10-3q1-4 5-4" stroke="#fff" stroke-width="2.500" fill="none" stroke-linecap="round"/></g>`,
    ball: (x, y) => `<g transform="translate(${x} ${y})"><circle r="15" fill="${BLUE}" stroke="${CARD}"/><path d="M-14.500-4Q0 6 14.500-4L15 2Q0 13-15 2Z" fill="#fff"/><circle cx="-5" cy="-8" r="2.500" fill="#fff"/></g>`,
    star: (x, y) => `<path d="${starPath(x, y, 17)}" fill="#fff3c4" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/>`,
  };
  const rows = (n, cols, draw) => Array.from({ length: n }, (_, i) => draw(24 + (i % cols) * 42, 24 + Math.floor(i / cols) * 42, i)).join('');
  const size = (n, cols) => [Math.min(n, cols) * 42 + 6, Math.ceil(n / cols) * 42 + 6];

  const solids = {
    circle: '<circle cx="50" cy="50" r="38" fill="var(--red)"/>', triangle: '<path d="M50 12 90 84H10Z" fill="var(--red)"/>', square: '<path d="M16 16h68v68H16Z" fill="var(--red)"/>',
    rectangle: '<path d="M6 28h88v44H6Z" fill="var(--red)"/>', hexagon: '<path d="M28 14h44l22 36-22 36H28L6 50Z" fill="var(--red)"/>',
    cube: '<path d="M14 36h50v50H14Z" fill="#3d74ea"/><path d="M14 36 34 16h50L64 36Z" fill="#8fb4ff"/><path d="M64 36 84 16v50L64 86Z" fill="#153b96"/>',
    cuboid: '<path d="M4 46h72v32H4Z" fill="#3d74ea"/><path d="M4 46 22 28h72L76 46Z" fill="#8fb4ff"/><path d="M76 46 94 28v32L76 78Z" fill="#153b96"/>',
    sphere: '<defs><radialGradient id="ballg" cx=".35" cy=".3" r=".8"><stop stop-color="#a9c6ff"/><stop offset=".5" stop-color="#3d74ea"/><stop offset="1" stop-color="#153b96"/></radialGradient></defs><circle cx="50" cy="50" r="38" fill="url(#ballg)"/>',
    pyramid: '<path d="M46 10 8 74l50 14Z" fill="#3d74ea"/><path d="M46 10 58 88 92 66Z" fill="#153b96"/>',
    cylinder: '<path d="M20 24v52c0 16 60 16 60 0V24Z" fill="#3d74ea"/><path d="M62 24v63c10-2 18-6 18-11V24Z" fill="#153b96"/><ellipse cx="50" cy="24" rx="30" ry="11" fill="#8fb4ff"/>',
  };
  const about = { circle: 'round and flat', triangle: '3 sides', square: '4 equal sides', rectangle: '2 long sides and 2 short sides', hexagon: '6 sides', cube: 'solid with 6 square faces', cuboid: 'solid box shape', sphere: 'solid and round all over', pyramid: 'solid with a point at the top', cylinder: 'solid like a tin' };
  const shape = (name, labelled) => svg(100, 100, solids[name], labelled ? about[name] : '');

  const clock = (h, m, label) => {
    const [mx, my] = at(100, 100, 66, 90 - m * 6), [hx, hy] = at(100, 100, 42, 90 - (h % 12) * 30 - m * 0.5);
    const ticks = Array.from({ length: 60 }, (_, i) => { const a = at(100, 100, 90, i * 6), b = at(100, 100, i % 5 ? 87 : 83, i * 6); return `M${a}L${b}`; }).join('');
    const nums = Array.from({ length: 12 }, (_, i) => { const [x, y] = at(100, 100, 71, 60 - i * 30); return `<text x="${x}" y="${y + 6}" text-anchor="middle" font-size="17" font-weight="700" fill="#14265c">${i + 1}</text>`; }).join('');
    return svg(200, 200, `<circle cx="100" cy="100" r="94" fill="#fff" stroke="#14265c" stroke-width="7"/><path d="${ticks}" stroke="#14265c" stroke-width="2"/>${nums}<path d="M100 100L${mx} ${my}" stroke="#1c4fc4" stroke-width="6" stroke-linecap="round"/><path d="M100 100L${hx} ${hy}" stroke="#e5391f" stroke-width="9" stroke-linecap="round"/><circle cx="100" cy="100" r="7" fill="#14265c"/>`, label);
  };
  const text = (x, y, s, anchor = 'middle', n = 20) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" font-size="${n}" font-weight="700" fill="${INK}">${s}</text>`;

  const draw = {
    count: ({ n, item }) => svg(...size(n, n > 20 ? 8 : 5), rows(n, n > 20 ? 8 : 5, items[item]), `Pictures of ${item}s to count`),
    groups({ a, b, empty }) {
      const [w1, h1] = size(a, 5), [w2, h2] = size(b, 5), w = w1 + 34 + w2;
      const dot = (fill) => (x, y) => `<circle cx="${x}" cy="${y}" r="16" fill="${fill}" stroke="${INK}" stroke-width="${fill === 'none' ? 3 : 0}" ${fill === 'none' ? 'stroke-dasharray="5 4"' : ''}/>`;
      return svg(w, Math.max(h1, h2), `${rows(a, 5, dot(RED))}<g transform="translate(${w1 + 34} 0)">${rows(b, 5, dot(empty ? 'none' : BLUE))}</g>`, empty ? `${a} red counters and some empty rings` : `${a} red counters and ${b} blue counters`);
    },
    cross: ({ n, x }) => svg(...size(n, 5), rows(n, 5, (cx, cy, i) => i >= n - x
      ? `<circle cx="${cx}" cy="${cy}" r="16" fill="${BLUE}" opacity=".3"/><path d="M${cx - 13} ${cy - 13}l26 26m0-26l-26 26" stroke="${RED}" stroke-width="5" stroke-linecap="round"/>` : `<circle cx="${cx}" cy="${cy}" r="16" fill="${BLUE}"/>`), `${n} counters, ${x} crossed out`),
    clock: ({ h, m }) => clock(h, m, 'A clock. The short red hand is the hour. The long blue hand is the minutes.'),
    fraction({ n, d, shape: s }) {
      const label = `A shape in ${d} equal parts, ${n} blue`;
      if (s === 'pie') {
        const part = (i) => { const p = at(100, 100, 90, 90 - (i * 360) / d), q = at(100, 100, 90, 90 - ((i + 1) * 360) / d); return `<path d="M100 100L${p}A90 90 0 0 1 ${q}Z" fill="${i < n ? BLUE : '#fff'}" stroke="#14265c" stroke-width="4" stroke-linejoin="round"/>`; };
        return svg(200, 200, Array.from({ length: d }, (_, i) => part(i)).join(''), label);
      }
      const w = 380 / d;
      return svg(390, 90, Array.from({ length: d }, (_, i) => `<rect x="${5 + i * w}" y="5" width="${w}" height="80" fill="${i < n ? BLUE : '#fff'}" stroke="#14265c" stroke-width="4"/>`).join(''), label);
    },
    rect({ w, h }) {
      const k = Math.min(230 / w, 120 / h), W = w * k, H = h * k, x = (360 - W) / 2, y = 32;
      return svg(360, H + 64, `<rect x="${x}" y="${y}" width="${W}" height="${H}" fill="${CARD}" stroke="${INK}" stroke-width="5"/>${text(180, 22, w + ' cm')}${text(180, y + H + 25, w + ' cm')}${text(x - 10, y + H / 2 + 7, h + ' cm', 'end')}${text(x + W + 10, y + H / 2 + 7, h + ' cm', 'start')}`, `Rectangle ${w} cm by ${h} cm`);
    },
    triangle({ a, b, c }) {
      const px = (a * a + b * b - c * c) / (2 * a), py = Math.sqrt(b * b - px * px), left = Math.min(0, px), span = Math.max(a, px) - left, k = Math.min(210 / span, 130 / py);
      const x0 = (360 - span * k) / 2 - left * k, base = py * k + 14, X = x0 + a * k, tx = x0 + px * k;
      return svg(360, base + 32, `<path d="M${x0} ${base}H${X}L${tx} 14Z" fill="${CARD}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>${text((x0 + X) / 2, base + 26, a + ' cm')}${text((x0 + tx) / 2 - 14, (base + 14) / 2, b + ' cm', 'end')}${text((X + tx) / 2 + 14, (base + 14) / 2, c + ' cm', 'start')}`, `Triangle with sides ${a} cm, ${b} cm and ${c} cm`);
    },
    grid({ w, h, cw, ch }) {
      let s = '';
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!(x >= w - cw && y < ch)) s += `<rect x="${4 + x * 40}" y="${4 + y * 40}" width="40" height="40" fill="${BLUE}" stroke="#fff" stroke-width="3"/>`;
      return svg(w * 40 + 8, h * 40 + 8, s, `Shape made of blue squares. ${h} rows. The longest row has ${w}.${cw ? ` The top ${ch === 1 ? 'row is' : ch + ' rows are'} ${cw} shorter.` : ''}`);
    },
    angles({ parts }) {
      const line = parts.length === 2, H = line ? 176 : 300, cy = line ? 150 : 150;
      let a = 0, s = '', rays = '';
      const cols = [BLUE, '#ffffff', '#ffd9d1', RED];
      parts.forEach((p, i) => {
        const q = i === parts.length - 1, e = a + p, A = at(180, cy, 52, a), B = at(180, cy, 52, e), T = at(180, cy, 86, a + p / 2);
        s += `<path d="M180 ${cy}L${A}A52 52 0 0 0 ${B}Z" fill="${q ? RED : BLUE}" opacity="${q ? 1 : 0.28 + 0.12 * i}"/>${text(T[0], T[1] + 8, q ? '?' : p + '°', 'middle', q ? 30 : 21)}`;
        rays += `M180 ${cy}L${at(180, cy, 138, a)}`; a = e;
      });
      if (line) rays += `M180 ${cy}H42`;
      return svg(360, H, `${s}<path d="${rays}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`, `Angles ${line ? 'on a straight line' : 'around a point'}: ${parts.slice(0, -1).map((p) => p + ' degrees').join(', ')} and one missing`);
    },
    array: ({ rows: r, cols }) => svg(cols * 24 + 4, r * 24 + 4, Array.from({ length: r * cols }, (_, i) => `<circle cx="${14 + (i % cols) * 24}" cy="${14 + Math.floor(i / cols) * 24}" r="9" fill="${Math.floor(i / cols) % 2 ? RED : BLUE}"/>`).join(''), `${r} rows of ${cols} dots`),
    line({ low, high, n }) {
      const x = 50 + (260 * (n - low)) / (high - low), f = (v) => String(v).replace(/\B(?=(\d{3})+$)/g, ',');
      return svg(360, 92, `<path d="M50 50H310${Array.from({ length: 11 }, (_, i) => `M${50 + i * 26} ${i % 5 ? 44 : 38}V${i % 5 ? 56 : 62}`).join('')}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><circle cx="${x}" cy="50" r="9" fill="${RED}"/>${text(x, 26, f(n))}${text(50, 86, f(low))}${text(310, 86, f(high))}`, `Number line from ${low} to ${high} with ${n} marked`);
    },
  };
  const icon = (name) => ({
    clock: () => clock(4, 0, ''), area: () => svg(100, 100, Array.from({ length: 9 }, (_, i) => `<path d="M${8 + (i % 3) * 28} ${8 + Math.floor(i / 3) * 28}h28v28h-28Z" fill="#fff" fill-opacity="${i % 2 ? 0.45 : 1}" stroke="#fff" stroke-width="3"/>`).join('')),
    angle: () => svg(100, 100, '<path d="M12 84H92M12 84 70 16" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M52 84A40 40 0 0 0 38 54" stroke="#ffc91f" stroke-width="8" fill="none"/>'),
    triangle: () => svg(100, 100, '<circle cx="28" cy="70" r="24" fill="#ffc91f"/><path d="M58 8 96 76H20Z" fill="#fff"/>'),
    rectangle: () => svg(100, 100, '<path d="M10 24h80v52H10Z" fill="none" stroke="#fff" stroke-width="10" stroke-dasharray="16 8"/>'),
  })[name]();
  const ui = {
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    sound: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3Z" fill="currentColor"/><path d="M16 8.500q3 3.500 0 7M19 5.500q6 6.500 0 13" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg>',
    del: '<svg viewBox="0 0 32 24" aria-hidden="true"><path d="M10 2h20v20H10L1 12Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="m15 8 8 8m0-8-8 8" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  };
  window.Pictures = { draw: (v) => draw[v.t](v), shape, icon, star, frog, scene, ui };
})();
