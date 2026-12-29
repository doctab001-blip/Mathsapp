// Plays every topic and level in a real browser at several screen sizes.
// It answers each question, some of them wrongly first, and looks for layout faults.
// Needs Playwright. Run: node tests/screens.js [year]
const { chromium } = require('playwright'), path = require('path');
const http = require('http'), fs = require('fs'), root = path.join(__dirname, '..'), TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
// Accounts are off here, so the test never touches the real project. tests/accounts.js covers them.
const server = http.createServer((q, r) => q.url === '/favicon.ico' ? r.writeHead(204).end() : q.url === '/config.js' ? r.writeHead(200, { 'content-type': 'text/javascript' }).end('window.MathsConfig = {};') : fs.readFile(path.join(root, path.normalize(q.url)), (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': TYPE[path.extname(q.url)] || 'text/plain' }).end(d))));
const ONLY = +process.argv[2] || 0;
const SIZES = [[360, 640], [390, 844], [820, 1180], [1032, 1376], [1440, 900], [1280, 720]];

const playAll = (years) => {
  const app = document.getElementById('app'), $ = (s) => app.querySelector(s), bad = {}, tall = {}, S = () => window.state();
  let asked = 0;
  const note = (what) => { const k = `${S().topic || S().view} L${S().level ?? '-'}: ${what}`; bad[k] = (bad[k] || 0) + 1; };
  const look = () => {
    if (document.documentElement.scrollWidth > innerWidth) note(`sideways scroll ${document.documentElement.scrollWidth - innerWidth}`);
    for (const b of app.querySelectorAll('button')) {
      if (!b.offsetParent) continue;
      const r = b.getBoundingClientRect();
      if (r.width < 43.5 || r.height < 43.5) note(`small button "${b.textContent.slice(0, 20)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
      if (!b.querySelector('.ribbon') && b.scrollWidth > b.clientWidth + 1) note(`text cut off in button "${b.textContent.slice(0, 30)}"`);
      if (!b.closest('.planks') && (r.left < -0.5 || r.right > innerWidth + 0.5)) note(`button off screen "${b.textContent.slice(0, 20)}"`);
    }
    // Things in the top bar must not touch each other.
    const top = [...app.querySelectorAll('.top .chip,.top .avatar,.top .brand,.logo img,.top .switch,.top .tab')].filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect());
    if (top.some((a, i) => top.some((b, j) => i < j && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1))) note('top bar overlaps');
    const board = $('.board');
    if (board) for (const el of board.querySelectorAll('h2,.vis>*,.entry')) { const a = el.getBoundingClientRect(), b = board.getBoundingClientRect(); if (a.left < b.left || a.right > b.right) note(`${el.tagName} wider than the card`); }
    const m = app.textContent.match(/undefined|NaN|null|\[object|\^\{|\^\(|\$\{/); if (m) note(`stray text ${m[0]}`);
  };
  for (const y of years) {
    $(`[data-year="${y.year}"]`).click(); look();
    for (const t of y.topics) for (let l = 0; l < 3; l++) {
      $(`[data-topic="${t.id}"]`).click(); look();
      const quick = $('[data-length=quick]'), long = [0, 1, 2].some((k) => Maths.YEARS[y.year - 1].topics.find((x) => x.id === t.id).questionCount[Maths.LEVELS[k]] > 10);
      if (!!quick !== long) note('Quick shown or hidden wrongly');
      (l === 2 && quick ? quick : $(`[data-length="${l === 1 ? 'extended' : 'full'}"]`)).click(); $(`[data-level="${l}"]`).click();
      const n = S().qs.length;
      for (let i = 0; i < n; i++) {
        const q = S().qs[i], miss = i % 3 === 2 ? (i % 2 ? 2 : 1) : 0;
        if ($('.track').getAttribute('aria-label') !== `Question ${i + 1} of ${n}`) note('wrong question number');
        if ((n <= 12 ? app.querySelectorAll('.stone1') : app.querySelectorAll('.segs i')).length !== n) note('wrong number of steps on the track');
        look();
        const low = Math.max(...[...app.querySelectorAll('.opts button,.pad button')].map((b) => b.getBoundingClientRect().bottom + scrollY)) - innerHeight;
        if (low > 0) tall[t.id] = Math.max(tall[t.id] || 0, Math.round(low));
        const put = (v) => {
          if (q.options) return app.querySelectorAll('.opts button')[q.options.indexOf(v)].click();
          for (const c of String(v).replace('-', '−').replace(/,/g, '')) { const k = $(`[data-key="${c}"]`); if (!k) return note(`no key for "${c}"`); k.click(); }
          $('[data-key=go]').click();
        };
        const wrong = q.options ? q.options.filter((o) => o !== q.answer) : ['9876', '9875'];
        if (i % 4 === 1) { $('[data-hint]').click(); look(); if (!$('#hint p')?.textContent.trim()) note('empty hint'); if ($('#hint p').textContent.split(/\s+/).length > 15) note('long hint'); }
        for (let k = 0; k < miss && !$('[data-next]'); k++) { put(wrong[k % wrong.length]); look(); }
        if (!$('[data-next]')) put(q.answer);
        look();
        const want = miss === 0 ? 'star' : miss === 1 && !(q.options && q.options.length === 2) ? 'ok' : 'miss';
        if (S().marks[i] !== want) note(`marked ${S().marks[i]}, expected ${want}: ${q.prompt} [${q.answer}]`);
        asked++;
        if (!$('[data-next]')) { note('no next button'); return { bad, asked, tall }; }
        $('[data-next]').click();
        // The brain puzzles, halfway and at the end. They change nothing about the maths.
        if (!!$('.puzzle') !== (i === n - 1 || i === Math.floor(n / 2) - 1)) note(`puzzle missing or unexpected after question ${i + 1}`);
        if ($('.puzzle')) {
          const p = S().brain.puzzle, before = JSON.stringify([S().qs, S().marks, S().detour]), right = (l + i) % 2 === 0; look(); if ($('#count').textContent !== 'Logic Break') note('no Logic Break badge'); if (!!$('.skip') !== (i === n - 1)) note('Skip shown or hidden wrongly');
          const deep = Math.max(...[...app.querySelectorAll('.puzzle [data-pick]')].map((b) => b.getBoundingClientRect().bottom + scrollY)) - innerHeight; if (deep > 0) tall[`puzzle-${p.domain}`] = Math.max(tall[`puzzle-${p.domain}`] || 0, Math.round(deep));
          app.querySelectorAll('[data-pick]')[p.options.indexOf(right ? p.answer : p.options.find((o) => o !== p.answer))].click(); look(); if (!$('.aha p')?.textContent) note('no Aha'); if ($('.opts .yes') !== app.querySelectorAll('[data-pick]')[p.options.indexOf(p.answer)]) note('right answer not shown');
          if (JSON.stringify([S().qs, S().marks, S().detour]) !== before) note('a puzzle changed the round'); $('[data-brain=next]').click(); if ($('.puzzle')) note('puzzle did not close');
        }
      }
      look();
      if (S().view !== 'end') note('no end screen'); if ($('.brainsum dd').textContent !== `${S().marks.filter((m) => m === 'star').length} / ${n}`) note('wrong Maths Accuracy'); if ($('#brainstars')) note('stars promised without an account');
      app.querySelector('.end [data-topics]').click();
    }
    $('[data-home]').click(); look();
  }
  return { bad, asked, tall };
};

(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${server.address().port}/index.html`, browser = await chromium.launch(); let faults = 0;
  await Promise.all(SIZES.map(async ([width, height]) => {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' }), errors = [];
    page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.addInitScript(() => { window.claude = { hot: { snapshot: (f) => { window.state = f; }, data: null } }; });
    await page.goto(url); await page.evaluate(() => document.fonts.ready);
    const years = await page.evaluate(() => Maths.YEARS.map((y) => ({ year: y.year, topics: y.topics.map((t) => ({ id: t.id })) })));
    let asked = 0; const bad = {}, tall = {};
    for (const y of years.filter((k) => !ONLY || k.year === ONLY)) { const r = await page.evaluate(`(${playAll})(${JSON.stringify([y])})`); asked += r.asked; Object.assign(bad, r.bad); Object.assign(tall, r.tall); }
    const list = [...errors, ...Object.entries(bad).map(([k, n]) => `${k} (${n})`)]; faults += list.length;
    console.log(`${width}x${height}: ${asked} questions played, ${list.length} faults, ${Object.keys(tall).length} topics where a child scrolls to reach the last answer`);
    list.slice(0, 25).forEach((x) => console.log('  ' + x));
    if (process.argv[3]) console.log('  ', Object.entries(tall).sort((a, b) => b[1] - a[1]).map((x) => x.join(' ')).join(', '));
  }));
  await browser.close(); process.exit(faults ? 1 : 0);
})();
