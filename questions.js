// Question makers for every topic. No page code in here, so the questions can be tested on their own.
// A maker takes (r, lvl): r is a random helper, lvl is 0 (easy), 1 (medium) or 2 (harder).
// It returns { prompt, answer, options?, visual?, hint, help?, explain, point?, unit?, key? }.
// With options the child taps an answer. Without options the child types a number.
(function (root) {
  const rng = (rand) => {
    const r = {
      int: (a, b) => a + Math.floor(rand() * (b - a + 1)),
      pick: (list) => list[Math.floor(rand() * list.length)],
      shuffle(list) {
        const a = [...list];
        for (let i = a.length - 1; i > 0; i--) { const j = r.int(0, i); [a[i], a[j]] = [a[j], a[i]]; }
        return a;
      },
    };
    return r;
  };

  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const lcm = (a, b) => (a * b) / gcd(a, b);
  const tidy = (n) => String(+n.toFixed(4));
  const group = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const valueOf = (s) => {
    const m = /^(\d+)\/(\d+)$/.exec(s);
    return m ? m[1] / m[2] : s;
  };

  // The right answer plus wrong ones that differ in value, so 1/2 and 2/4 never appear together.
  const choices = (r, answer, wrong, count) => {
    const out = [String(answer)];
    for (const w of wrong.map(String)) {
      if (out.length === count) break;
      if (!out.some((o) => valueOf(o) === valueOf(w))) out.push(w);
    }
    return r.shuffle(out);
  };
  const near = (r, n, count) =>
    choices(r, n, [...r.shuffle([n - 1, n + 1, n + 2, n - 2]), n + 3, n + 4].filter((x) => x > 0), count);

  const simplest = (n, d) => { const g = gcd(n, d); return d / g === 1 ? String(n / g) : `${n / g}/${d / g}`; };

  // ---------- Year 1 ----------
  const counting = (r, lvl) => {
    const n = r.int(...[[3, 7], [8, 12], [13, 20]][lvl]);
    return { prompt: 'How many?', key: 'n' + n, visual: { t: 'count', n, item: r.pick(['apple', 'ball', 'star']) },
      answer: String(n), options: near(r, n, 3), hint: 'Touch each one and count.', explain: `There are ${n}.` };
  };
  const add20 = (r, lvl) => {
    if (lvl === 2) {
      const total = r.pick([10, 10, 20]), a = r.int(total === 10 ? 1 : 10, total - 1), b = total - a;
      return { prompt: `${a} + ? = ${total}`, visual: { t: 'groups', a, b, empty: true }, answer: String(b), options: near(r, b, 3),
        hint: 'Count the empty rings.', explain: `${a} + ${b} = ${total}` };
    }
    const a = lvl ? r.int(6, 12) : r.int(1, 5), b = lvl ? r.int(2, 8) : r.int(1, 5);
    return { prompt: `${a} + ${b} = ?`, visual: { t: 'groups', a, b }, answer: String(a + b), options: near(r, a + b, 3),
      hint: 'Count them all.', explain: `${a} + ${b} = ${a + b}` };
  };
  const take20 = (r, lvl) => {
    const n = r.int(...[[3, 8], [9, 13], [14, 20]][lvl]), x = r.int(1, Math.min(n - 1, 9));
    return { prompt: `${n} − ${x} = ?`, visual: { t: 'cross', n, x }, answer: String(n - x), options: near(r, n - x, 3),
      hint: 'Count the ones with no cross.', explain: `${n} − ${x} = ${n - x}` };
  };
  // A square is also a rectangle and a cube is also a cuboid, so each pair is never shown together.
  const shapes = (r, lvl) => {
    const flat = lvl === 0 || r.int(0, 1);
    const target = r.pick(flat ? ['circle', 'triangle', 'square', 'rectangle'] : ['cube', 'cuboid', 'sphere', 'pyramid']);
    const clash = { square: 'rectangle', rectangle: 'square', cube: 'cuboid', cuboid: 'cube' };
    const others = r.shuffle(flat ? ['circle', 'triangle', 'hexagon', r.pick(['square', 'rectangle'])] : ['sphere', 'pyramid', 'cylinder', r.pick(['cube', 'cuboid'])])
      .filter((s) => s !== target && s !== clash[target]);
    const about = { circle: 'It is round.', triangle: 'It has 3 sides.', square: 'It has 4 sides, all the same.', rectangle: 'It has 2 long sides and 2 short sides.',
      cube: 'Every face is a square.', cuboid: 'It looks like a box.', sphere: 'It looks like a ball.', pyramid: 'It has a point at the top.' };
    return { prompt: `Tap the ${target}`, answer: target, options: choices(r, target, others, 3), pictures: true, hint: about[target], explain: `This is the ${target}. ${about[target]}` };
  };

  // ---------- Year 2 ----------
  const within100 = (r, lvl) => {
    const plus = r.int(0, 1);
    let a, b;
    if (lvl === 0) { a = r.int(21, 69); b = r.int(1, 3) * 10; if (!plus) a += 10; }
    else if (lvl === 1) { a = r.int(23, 88); b = r.int(3, 9); }
    else { a = plus ? r.int(24, 58) : r.int(52, 96); b = r.int(13, 39); }
    const ans = plus ? a + b : a - b, tens = Math.floor(b / 10) * 10, ones = b % 10, sign = plus ? '+' : '−', mid = plus ? a + tens : a - tens;
    return { prompt: `${a} ${sign} ${b} = ?`, answer: String(ans),
      options: choices(r, ans, [...r.shuffle([ans + 10, ans - 10, ans + 1, ans - 1]), ans + 2, ans + 3].filter((x) => x > 0), 4),
      hint: tens && ones ? `Do ${sign} ${tens} first. Then ${sign} ${ones}.` : plus ? `Start at ${a}. Count on.` : `Start at ${a}. Count back.`,
      explain: tens && ones ? `${a} ${sign} ${tens} = ${mid}. Then ${mid} ${sign} ${ones} = ${ans}.` : `${a} ${sign} ${b} = ${ans}` };
  };
  const tableQuestion = (r, table, k, divide, typed) => {
    const p = table * k;
    const q = divide
      ? { prompt: `${p} ÷ ${table} = ?`, answer: String(k), hint: `How many ${table}s make ${p}?`, explain: `${k} × ${table} = ${p}, so ${p} ÷ ${table} = ${k}.` }
      : { prompt: `${k} × ${table} = ?`, answer: String(p), hint: `${k} rows of ${table}.`, help: { t: 'array', rows: k, cols: table }, explain: `${k} × ${table} = ${p}` };
    if (!typed) {
      const n = +q.answer, step = divide ? 1 : table;
      q.options = choices(r, n, [...r.shuffle([n + step, n - step, n + 1]), n + 2 * step, n + 3].filter((x) => x > 0), 4);
    }
    return q;
  };
  const tables2510 = (r, lvl) => tableQuestion(r, r.pick([2, 5, 10]), lvl ? r.int(4, 12) : r.int(2, 6), lvl === 2);
  const timeWords = (h, m) => {
    const next = (h % 12) + 1;
    if (m === 0) return `${h} o’clock`;
    if (m === 15) return `quarter past ${h}`;
    if (m === 30) return `half past ${h}`;
    if (m === 45) return `quarter to ${next}`;
    return m < 30 ? `${m} past ${h}` : `${60 - m} to ${next}`;
  };
  const clock = (r, lvl) => {
    const h = r.int(1, 12), m = r.pick([[0, 30], [15, 45], [5, 10, 20, 25, 35, 40, 50, 55]][lvl]);
    const next = (h % 12) + 1, prev = ((h + 10) % 12) + 1, ans = timeWords(h, m);
    const wrong = r.shuffle([timeWords(next, m), timeWords(prev, m), timeWords(h, (60 - m) % 60), timeWords(h, (m + 30) % 60)]);
    return { prompt: 'What time is it?', visual: { t: 'clock', h, m }, answer: ans, options: choices(r, ans, wrong, 4),
      hint: 'The short hand shows the hour. The long hand shows the minutes.', explain: `It is ${ans}.` };
  };
  const fractions2 = (r, lvl) => {
    if (lvl === 0 || (lvl === 1 && r.int(0, 1))) {
      const [n, d] = r.pick([[1, 2], [1, 3], [1, 4], [2, 4], [3, 4], [2, 3]]);
      return { prompt: 'How much is blue?', visual: { t: 'fraction', n, d, shape: r.pick(['bar', 'pie']) }, answer: `${n}/${d}`,
        options: choices(r, `${n}/${d}`, r.shuffle(['1/2', '1/3', '1/4', '3/4', '2/3']), 4),
        hint: 'Count all the parts. Then count the blue parts.', explain: `${n} of the ${d} parts ${n === 1 ? 'is' : 'are'} blue. That is ${n}/${d}.` };
    }
    const [n, d] = r.pick(lvl === 1 ? [[1, 2], [1, 4], [1, 3]] : [[1, 3], [1, 4], [2, 4], [3, 4]]);
    const one = r.int(2, 5), total = one * d, ans = one * n;
    return { prompt: `What is ${n}/${d} of ${total}?`, visual: { t: 'count', n: total, item: 'ball' }, answer: String(ans), options: near(r, ans, 4),
      hint: `Share ${total} into ${d} equal groups.`, explain: `${total} shared into ${d} groups is ${one} in each.${n > 1 ? ` ${n} groups make ${ans}.` : ''}` };
  };

  // ---------- Year 3 ----------
  const tables348 = (r, lvl) => tableQuestion(r, r.pick([3, 4, 8]), lvl ? r.int(4, 12) : r.int(2, 6), lvl > 0 && r.int(0, 1), true);
  const within1000 = (r, lvl) => {
    const plus = r.int(0, 1);
    let a, b;
    if (lvl === 0) { b = r.pick([r.int(2, 9), r.int(2, 9) * 10, r.int(1, 4) * 100]); a = plus ? r.int(120, 580) : r.int(420, 980); }
    else if (lvl === 1) { b = r.int(21, 98); a = plus ? r.int(120, 880) : r.int(210, 980); }
    else { b = r.int(115, 389); a = plus ? r.int(125, 595) : r.int(405, 980); }
    const sign = plus ? '+' : '−', ans = plus ? a + b : a - b;
    const parts = [Math.floor(b / 100) * 100, Math.floor((b % 100) / 10) * 10, b % 10].filter(Boolean);
    let run = a;
    const steps = parts.map((p) => { const was = run; run = plus ? run + p : run - p; return `${was} ${sign} ${p} = ${run}`; });
    return { prompt: `${a} ${sign} ${b} = ?`, answer: String(ans), explain: steps.join('. ') + '.',
      hint: parts.length > 1 ? `Do it in parts: ${parts.map((p) => `${sign} ${p}`).join(', then ')}.` : plus ? `Start at ${a} and count on.` : `Start at ${a} and count back.` };
  };
  const fractions3 = (r, lvl) => {
    if (lvl === 0) {
      const d = r.pick([2, 3, 4, 5, 8, 10]), k = r.int(2, 8);
      return { prompt: `What is 1/${d} of ${d * k}?`, answer: String(k), hint: `Share ${d * k} into ${d} equal groups.`, explain: `${d * k} ÷ ${d} = ${k}` };
    }
    if (lvl === 1) {
      const d = r.pick([3, 4, 5, 6, 8]), n = r.int(2, d - 1), k = r.int(2, 6);
      return { prompt: `What is ${n}/${d} of ${d * k}?`, answer: String(n * k), hint: `First find 1/${d} of ${d * k}. Then times it by ${n}.`,
        explain: `1/${d} of ${d * k} is ${k}. ${n} × ${k} = ${n * k}.` };
    }
    const d = r.pick([5, 6, 7, 8, 9, 10]), plus = r.int(0, 1);
    const a = plus ? r.int(1, d - 3) : r.int(3, d - 1), b = plus ? r.int(1, d - 1 - a) : r.int(1, a - 1), s = plus ? a + b : a - b;
    return { prompt: `${a}/${d} ${plus ? '+' : '−'} ${b}/${d} = ?`, visual: { t: 'fraction', n: a, d, shape: 'bar' }, answer: `${s}/${d}`,
      options: choices(r, `${s}/${d}`, [`${s}/${2 * d}`, `${s + 1}/${d}`, `${s - 1 || s + 2}/${d}`, `${s}/${d + 1}`, `${s + 2}/${d}`], 4),
      hint: `The parts are the same size, so the bottom number stays ${d}.`, explain: `${a} ${plus ? '+' : '−'} ${b} = ${s}, so the answer is ${s}/${d}.` };
  };
  const perimeter = (r, lvl) => {
    if (lvl === 1) {
      const a = r.int(5, 12), b = r.int(5, 12), c = r.int(Math.abs(a - b) + 3, Math.min(a + b - 3, 14));
      return { prompt: 'What is the perimeter?', visual: { t: 'triangle', a, b, c }, unit: 'cm', answer: String(a + b + c),
        hint: 'Perimeter is all the way round. Add the 3 sides.', explain: `${a} + ${b} + ${c} = ${a + b + c} cm` };
    }
    const w = lvl ? r.int(11, 25) : r.int(4, 10), h = lvl ? r.int(6, 14) : r.int(2, 6);
    return { prompt: 'What is the perimeter?', visual: { t: 'rect', w, h }, unit: 'cm', answer: String(2 * (w + h)),
      hint: 'Perimeter is all the way round. Add the 4 sides.', explain: `${w} + ${h} + ${w} + ${h} = ${2 * (w + h)} cm` };
  };

  // ---------- Year 4 ----------
  const tables12 = (r, lvl) => tableQuestion(r, lvl === 0 ? r.int(3, 9) : r.int(6, 12), lvl === 0 ? r.int(2, 9) : r.int(3, 12), lvl > 0 && r.int(0, 1), true);
  const rounding = (r, lvl) => {
    const to = [10, 100, 1000][lvl];
    let n;
    do n = r.int(...[[12, 998], [120, 4980], [1200, 9400]][lvl]); while (n % to === 0);
    const low = Math.floor(n / to) * to, high = low + to, ans = n - low >= to / 2 ? high : low;
    return { prompt: `Round ${group(n)} to the nearest ${group(to)}`, answer: String(ans), hint: `Is it closer to ${group(low)} or ${group(high)}?`,
      help: { t: 'line', low, high, n }, explain: n - low === to / 2 ? `${group(n)} is exactly halfway, so we round up to ${group(ans)}.` : `${group(n)} is closer to ${group(ans)}.` };
  };
  const decimals4 = (r, lvl) => {
    const kind = r.int(0, 2);
    if (kind === 0) {
      const [n, d] = lvl === 2 ? r.pick([[1, 4], [1, 2], [3, 4], [r.int(11, 99), 100]]) : lvl === 1 ? [r.int(11, 99), 100] : [r.int(1, 9), 10];
      return { prompt: `Write ${n}/${d} as a decimal`, answer: tidy(n / d), point: true,
        hint: d === 10 ? 'The first place after the point is tenths.' : d === 100 ? 'The second place after the point is hundredths.' : `Turn it into hundredths first.`,
        explain: d < 10 ? `${n}/${d} = ${(n * 100) / d}/100 = ${tidy(n / d)}` : `${n}/${d} = ${tidy(n / d)}` };
    }
    if (kind === 1) {
      const by = lvl ? r.pick([10, 100]) : 10, n = r.int(3, 99);
      return { prompt: `${n} ÷ ${by} = ?`, answer: tidy(n / by), point: true, hint: `Each digit moves ${by === 10 ? '1 place' : '2 places'} to the right.`, explain: `${n} ÷ ${by} = ${tidy(n / by)}` };
    }
    let a, b;
    do { a = r.int(1, 9) / 10; b = r.int(11, 99) / 100; } while (a === b || Math.abs(a - b) > 0.4);
    const big = Math.max(a, b);
    return { prompt: 'Which is bigger?', key: `big${a},${b}`, answer: tidy(big), options: r.shuffle([tidy(a), tidy(b)]), hint: 'Compare the tenths first. Then the hundredths.',
      explain: `${a.toFixed(2)} and ${b.toFixed(2)}: ${big.toFixed(2)} is bigger.` };
  };
  const area = (r, lvl) => {
    const w = r.int(3, lvl ? 8 : 6), h = r.int(lvl ? 3 : 2, lvl ? 6 : 4);
    const cw = lvl === 2 ? r.int(1, w - 2) : 0, ch = lvl === 2 ? r.int(1, h - 1) : 0, ans = w * h - cw * ch;
    return { prompt: 'What is the area?', visual: { t: 'grid', w, h, cw, ch }, unit: 'squares', answer: String(ans),
      hint: cw ? 'Count the blue squares. Try one row at a time.' : 'How many in a row? How many rows?',
      explain: cw ? `A full ${w} by ${h} block is ${w * h}. ${cw * ch} missing leaves ${ans}.` : `${h} rows of ${w} is ${ans}.` };
  };

  // ---------- Year 5 ----------
  const isPrime = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
  const special = (r, lvl) => {
    const kind = r.int(0, 2);
    if (kind === 0) {
      const max = [19, 40, 97][lvl], all = Array.from({ length: max - 1 }, (_, i) => i + 2);
      const p = r.pick(all.filter((n) => isPrime(n) && n > 2)), not = r.shuffle(all.filter((n) => !isPrime(n) && n % 2)), even = r.shuffle(all.filter((n) => n > 2 && n % 2 === 0));
      return { prompt: 'Which number is prime?', key: 'p' + p, answer: String(p), options: choices(r, p, [...not.slice(0, 2), ...even], 4),
        hint: 'A prime number has just 2 factors: 1 and itself.', explain: `${p} can only be divided by 1 and ${p}.` };
    }
    if (kind === 1) {
      const cube = lvl > 0 && r.int(0, 1), n = cube ? r.int(2, 5) : r.int(lvl ? 6 : 2, 12);
      return cube ? { prompt: `${n}³ = ?`, answer: String(n ** 3), hint: `${n}³ means ${n} × ${n} × ${n}.`, explain: `${n} × ${n} × ${n} = ${n ** 3}` }
        : { prompt: `${n}² = ?`, answer: String(n * n), hint: `${n}² means ${n} × ${n}.`, help: { t: 'array', rows: n, cols: n }, explain: `${n} × ${n} = ${n * n}` };
    }
    const n = r.pick([[12, 16, 18, 20], [24, 28, 30, 36], [42, 48, 60, 72]][lvl]);
    const mid = Array.from({ length: n - 4 }, (_, i) => i + 3).filter((x) => x <= n / 2 + 3);
    const f = r.pick(mid.filter((x) => n % x === 0));
    return { prompt: `Which number is a factor of ${n}?`, answer: String(f), options: choices(r, f, r.shuffle(mid.filter((x) => n % x)), 4),
      hint: `Which one divides into ${n} with nothing left over?`, explain: `${f} × ${n / f} = ${n}` };
  };
  const percent = (r, lvl) => {
    if (lvl === 0) {
      const [n, d] = r.pick([[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 10], [3, 10], [7, 10], [9, 10]]);
      return { prompt: `Write ${n}/${d} as a percentage`, unit: '%', answer: String((100 * n) / d), hint: `Per cent means out of 100. ${d} × ${100 / d} = 100.`,
        explain: `${n}/${d} = ${(100 * n) / d}/100 = ${(100 * n) / d}%` };
    }
    if (lvl === 1 && r.int(0, 1)) {
      const p = r.int(2, 99);
      return { prompt: `Write ${p}% as a decimal`, point: true, answer: tidy(p / 100), hint: `${p}% means ${p} out of 100.`, explain: `${p}% = ${p}/100 = ${tidy(p / 100)}` };
    }
    const p = r.pick(lvl === 1 ? [10, 25, 50] : [20, 30, 40, 60, 75, 80]), n = r.int(2, 12) * 20, unit = p === 75 ? 25 : p < 25 || p % 10 === 0 ? 10 : 25;
    return { prompt: `What is ${p}% of ${n}?`, answer: String((n * p) / 100),
      hint: p === 50 ? '50% is a half.' : p === 25 ? '25% is a quarter.' : p === 10 ? '10% is a tenth.' : `Find ${unit}% first.`,
      explain: p === 50 ? `Half of ${n} is ${n / 2}.` : p === unit ? `${n} ÷ ${100 / p} = ${(n * p) / 100}` : `${unit}% is ${(n * unit) / 100}. ${p / unit} × ${(n * unit) / 100} = ${(n * p) / 100}.` };
  };
  const powers = (r, lvl) => {
    const times = r.int(0, 1), by = r.pick([[10, 100], [10, 100, 1000], [100, 1000]][lvl]);
    const n = times ? (lvl ? r.int(11, 999) / r.pick([10, 100]) : r.int(12, 99) / 10) : lvl ? r.int(12, 990) : r.int(2, 99) * 10;
    const ans = times ? n * by : n / by, places = { 10: '1 place', 100: '2 places', 1000: '3 places' }[by];
    return { prompt: `${tidy(n)} ${times ? '×' : '÷'} ${group(by)} = ?`, answer: tidy(ans), point: true,
      hint: `Each digit moves ${places} to the ${times ? 'left, so the number gets bigger' : 'right, so the number gets smaller'}.`, explain: `${tidy(n)} ${times ? '×' : '÷'} ${group(by)} = ${tidy(ans)}` };
  };
  const angles = (r, lvl) => {
    const total = lvl === 0 ? 180 : 360;
    let parts;
    do {
      parts = Array.from({ length: lvl === 2 ? 3 : lvl + 1 }, () => r.int(8, 30) * 5);
      parts.push(total - parts.reduce((a, b) => a + b, 0));
    } while (parts[parts.length - 1] < 40 || parts[parts.length - 1] > 170);
    const x = parts[parts.length - 1], known = parts.slice(0, -1);
    return { prompt: 'What is the missing angle?', visual: { t: 'angles', parts }, unit: '°', answer: String(x),
      hint: lvl === 0 ? 'Angles on a straight line add up to 180°.' : 'Angles around a point add up to 360°.', explain: `${total} − ${known.join(' − ')} = ${x}°` };
  };

  // ---------- Year 6 ----------
  const order = (r, lvl) => {
    const a = r.int(2, 12), b = r.int(2, 9), c = r.int(2, 9);
    if (lvl === 0) return { prompt: `${a} + ${b} × ${c} = ?`, answer: String(a + b * c), hint: 'Multiply before you add.', explain: `${b} × ${c} = ${b * c}. Then ${a} + ${b * c} = ${a + b * c}.` };
    if (lvl === 1) {
      if (r.int(0, 1)) return { prompt: `(${a} + ${b}) × ${c} = ?`, answer: String((a + b) * c), hint: 'Do the brackets first.', explain: `${a} + ${b} = ${a + b}. Then ${a + b} × ${c} = ${(a + b) * c}.` };
      const n = b * c + a;
      return { prompt: `${n} − ${b} × ${c} = ?`, answer: String(a), hint: 'Multiply before you subtract.', explain: `${b} × ${c} = ${b * c}. Then ${n} − ${b * c} = ${a}.` };
    }
    if (r.int(0, 1)) return { prompt: `${a} × ${b} + ${c * b} ÷ ${c} = ?`, answer: String(a * b + b), hint: 'Do × and ÷ first. Then add.', explain: `${a} × ${b} = ${a * b} and ${c * b} ÷ ${c} = ${b}. Then ${a * b} + ${b} = ${a * b + b}.` };
    const d = r.int(1, b * c - 1);
    return { prompt: `${a} × (${b * c} − ${d}) + ${b} = ?`, answer: String(a * (b * c - d) + b), hint: 'Brackets first. Then ×. Then +.',
      explain: `${b * c} − ${d} = ${b * c - d}. ${a} × ${b * c - d} = ${a * (b * c - d)}. Then ${a * (b * c - d)} + ${b} = ${a * (b * c - d) + b}.` };
  };
  const proper = (r, dens) => { const d = r.pick(dens); let n; do n = r.int(1, d - 1); while (gcd(n, d) > 1); return [n, d]; };
  const fractions6 = (r, lvl) => {
    if (lvl === 2 && r.int(0, 1)) {
      const [n, d] = proper(r, [2, 3, 4, 5]), k = r.int(2, 5), ans = simplest(n, d * k);
      return { prompt: `${n}/${d} ÷ ${k} = ?`, answer: ans, options: choices(r, ans, [simplest(n * k, d), simplest(n, d + k), simplest(n + 1, d * k), simplest(n, d * (k + 1)), simplest(n, d)], 4),
        hint: `Dividing by ${k} makes the parts ${k} times smaller.`, explain: `${n}/${d} ÷ ${k} = ${n}/${d * k}${ans === `${n}/${d * k}` ? '' : ` = ${ans}`}` };
    }
    if (lvl > 0 && r.int(0, 1)) {
      const [a, b] = proper(r, [2, 3, 4, 5]), [c, d] = proper(r, [2, 3, 4, 5, 6]), ans = simplest(a * c, b * d);
      return { prompt: `${a}/${b} × ${c}/${d} = ?`, answer: ans, options: choices(r, ans, [simplest(a + c, b + d), simplest(a * c, b + d), simplest(a * c + 1, b * d), simplest(a * d, b * c), simplest(a * c, b * d + 1)], 4),
        hint: 'Multiply the tops. Multiply the bottoms.', explain: `${a} × ${c} = ${a * c} and ${b} × ${d} = ${b * d}. That is ${a * c}/${b * d}${ans === `${a * c}/${b * d}` ? '' : ` = ${ans}`}.` };
    }
    let a, b, c, d;
    do { [a, b] = proper(r, lvl ? [3, 4, 5, 6] : [2, 3, 4]); [c, d] = proper(r, lvl ? [4, 5, 6, 8] : [4, 6, 8]); } while (b === d || a / b + c / d >= 1);
    const m = lcm(b, d), x = (a * m) / b, y = (c * m) / d, ans = simplest(x + y, m);
    return { prompt: `${a}/${b} + ${c}/${d} = ?`, answer: ans, options: choices(r, ans, [simplest(a + c, b + d), simplest(x + y + 1, m), simplest(x + y - 1, m), simplest(a + c, m), simplest(x + y, m + 1)], 4),
      hint: `Make both bottom numbers ${m} first.`, explain: `${x}/${m} + ${y}/${m} = ${x + y}/${m}${ans === `${x + y}/${m}` ? '' : ` = ${ans}`}` };
  };
  const algebra = (r, lvl) => {
    const a = r.int(2, 9), n = r.int(2, 12), b = r.int(1, 15), kind = lvl === 0 ? r.int(0, 1) : lvl === 1 ? r.int(1, 2) : 2;
    if (kind === 0) {
      const s = Array.from({ length: 4 }, (_, i) => b + i * a);
      return { prompt: `${s.join(', ')}, ? What comes next?`, answer: String(b + 4 * a), hint: 'How much does it go up each time?', explain: `It goes up by ${a} each time. ${s[3]} + ${a} = ${b + 4 * a}.` };
    }
    if (kind === 1) return { prompt: `If n = ${n}, what is ${a}n + ${b}?`, answer: String(a * n + b), hint: `${a}n means ${a} × n.`, explain: `${a} × ${n} = ${a * n}. Then ${a * n} + ${b} = ${a * n + b}.` };
    const minus = b < a * n && r.int(0, 1), t = minus ? a * n - b : a * n + b;
    return { prompt: `${a}n ${minus ? '−' : '+'} ${b} = ${t}. What is n?`, answer: String(n), hint: `Undo it. First ${minus ? 'add' : 'take away'} ${b}. Then divide by ${a}.`,
      explain: `${t} ${minus ? '+' : '−'} ${b} = ${a * n}. Then ${a * n} ÷ ${a} = ${n}.` };
  };
  const ratio = (r, lvl) => {
    let a, b;
    do { a = r.int(1, 5); b = r.int(2, 7); } while (a >= b || gcd(a, b) > 1);
    const k = r.int(2, 9);
    if (lvl === 0) return { prompt: `For every ${a} red ${a === 1 ? 'bead' : 'beads'} there are ${b} blue beads. There are ${a * k} red beads. How many blue beads?`, answer: String(b * k),
      hint: `How many times bigger than ${a} is ${a * k}?`, explain: `${a * k} ÷ ${a} = ${k}. Then ${b} × ${k} = ${b * k}.` };
    if (lvl === 1) {
      const p = r.int(2, 6), each = r.pick([20, 25, 30, 40, 50]);
      let q; do q = r.int(3, 12); while (q === p);
      return { prompt: `A recipe for ${p} people uses ${p * each} g of flour. How much flour for ${q} people?`, unit: 'g', answer: String(q * each), hint: 'Find out how much 1 person needs.',
        explain: `${p * each} ÷ ${p} = ${each} g each. Then ${each} × ${q} = ${each * q} g.` };
    }
    return { prompt: `Share ${(a + b) * k} stickers in the ratio ${a} : ${b}. How many are in the bigger share?`, answer: String(b * k), hint: `There are ${a} + ${b} = ${a + b} equal parts.`,
      explain: `${(a + b) * k} ÷ ${a + b} = ${k} in each part. Then ${b} × ${k} = ${b * k}.` };
  };

  const YEARS = [
    { year: 1, ages: '5 to 6', topics: [
      { id: 'y1-count', name: 'Counting', icon: '123', make: counting }, { id: 'y1-add', name: 'Adding', icon: '+', make: add20 },
      { id: 'y1-take', name: 'Taking away', icon: '−', make: take20 }, { id: 'y1-shape', name: 'Shapes', shape: 'triangle', make: shapes }] },
    { year: 2, ages: '6 to 7', topics: [
      { id: 'y2-addsub', name: 'Add and take away', icon: '+ −', make: within100 }, { id: 'y2-tables', name: '2, 5 and 10 times tables', icon: '×', make: tables2510 },
      { id: 'y2-time', name: 'Telling the time', shape: 'clock', make: clock }, { id: 'y2-frac', name: 'Fractions', icon: '1/2', make: fractions2 }] },
    { year: 3, ages: '7 to 8', topics: [
      { id: 'y3-tables', name: '3, 4 and 8 times tables', icon: '×', make: tables348 }, { id: 'y3-addsub', name: 'Add and subtract to 1,000', icon: '+ −', make: within1000 },
      { id: 'y3-frac', name: 'Fractions', icon: '3/4', make: fractions3 }, { id: 'y3-perim', name: 'Perimeter', shape: 'rectangle', make: perimeter }] },
    { year: 4, ages: '8 to 9', topics: [
      { id: 'y4-tables', name: 'Times tables to 12 × 12', icon: '×', make: tables12 }, { id: 'y4-round', name: 'Rounding', icon: '≈', make: rounding },
      { id: 'y4-dec', name: 'Decimals', icon: '0.5', make: decimals4 }, { id: 'y4-area', name: 'Area', shape: 'area', make: area }] },
    { year: 5, ages: '9 to 10', topics: [
      { id: 'y5-special', name: 'Primes, squares and factors', icon: '5²', make: special }, { id: 'y5-percent', name: 'Percentages', icon: '%', make: percent },
      { id: 'y5-powers', name: 'Multiply and divide by 10, 100, 1,000', icon: '×10', make: powers }, { id: 'y5-angles', name: 'Angles', shape: 'angle', make: angles }] },
    { year: 6, ages: '10 to 11', topics: [
      { id: 'y6-order', name: 'Order of operations', icon: '( )', make: order }, { id: 'y6-frac', name: 'Fractions', icon: '2/3', make: fractions6 },
      { id: 'y6-algebra', name: 'Algebra', icon: 'n', make: algebra }, { id: 'y6-ratio', name: 'Ratio', icon: '2 : 3', make: ratio }] },
  ];

  const LEVELS = [0, 0, 0, 1, 1, 1, 2, 2];
  // One round: eight different questions that get a little harder.
  const makeRound = (topic, rand = Math.random) => {
    const r = rng(rand), seen = new Set();
    return LEVELS.map((lvl) => {
      let q, key, tries = 0;
      do { q = topic.make(r, lvl); key = q.key || q.prompt + JSON.stringify(q.visual || ''); } while (seen.has(key) && ++tries < 500);
      seen.add(key);
      return q;
    });
  };
  // "0.50" and "0.5" are the same answer.
  const isRight = (q, given) => (q.options ? given === q.answer : given !== '' && given !== '.' && Math.abs(Number(given) - Number(q.answer)) < 1e-9);

  root.MathsQuestions = { YEARS, makeRound, isRight, timeWords };
  if (typeof module !== 'undefined') module.exports = root.MathsQuestions;
})(typeof window !== 'undefined' ? window : globalThis);
