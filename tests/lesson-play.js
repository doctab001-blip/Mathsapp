// Opens every Short Lesson in a real browser and goes through its three cards at phone, tablet and computer sizes, with accounts off.
// Needs Playwright. Run: node tests/lesson-play.js [folder for pictures]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..'), OUT = process.argv[2], TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
// Only the files that mathsride.com serves, so a file missing from .vercelignore shows up here.
const served = fs.readFileSync(path.join(root, '.vercelignore'), 'utf8').split('\n').filter((l) => l.startsWith('!/')).map((l) => l.slice(1));
const server = http.createServer((q, r) => { const f = q.url.split('?')[0].replace(/^\/$/, '/index.html'); if (f === '/config.js') return r.writeHead(200, { 'content-type': 'text/javascript' }).end('window.MathsConfig = {};'); if (!served.some((s) => f === s || f.startsWith(s + '/'))) return r.writeHead(f === '/favicon.ico' ? 204 : 404).end(); fs.readFile(path.join(root, path.normalize(f)), (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/plain' }).end(d))); });
const SIZES = [[320, 640], [360, 640], [390, 844], [820, 1180], [1280, 720], [1440, 900]];

// Goes through every lesson inside the page, which is much quicker than one click at a time from here.
const playAll = async () => {
  const app = document.getElementById('app'), $ = (s) => app.querySelector(s), bad = {}, long = {};
  const later = () => new Promise((ok) => setTimeout(ok, 0));
  for (const id in LESSONS) {
    const note = (w) => { bad[`${id}: ${w}`] = 1; };
    const look = (card) => {
      if (document.documentElement.scrollWidth > innerWidth) note(`${card} sideways scroll ${document.documentElement.scrollWidth - innerWidth}`);
      const board = $('.board').getBoundingClientRect();
      for (const e of app.querySelectorAll('.board .vis>*,.board h2,.lidea,.steps,.opts button,.ltip,.lhead h1')) { const r = e.getBoundingClientRect(); if (e.closest('.board') && (r.left < board.left - 0.5 || r.right > board.right + 0.5)) note(`${card} ${e.tagName}.${e.classList} wider than the card`); if (e.tagName === 'BUTTON' && e.scrollWidth > e.clientWidth + 1) note(`${card} cut off "${e.textContent}"`); }
      for (const b of app.querySelectorAll('.lesson1 button')) { const r = b.getBoundingClientRect(); if (r.width < 43.5 || r.height < 43.5) note(`${card} small button "${b.textContent.trim().slice(0, 20)}"`); if (r.left < -0.5 || r.right > innerWidth + 0.5) note(`${card} button off screen`); }
      for (const t of app.querySelectorAll('.board svg text')) { const r = t.getBoundingClientRect(), s = t.ownerSVGElement.getBoundingClientRect(); if (r.left < s.left - 2 || r.right > s.right + 2) note(`${card} picture text cut off "${t.textContent}"`); }
      const m = app.textContent.match(/undefined|NaN|null|\[object|\^\{|\$\{/); if (m) note(`${card} stray text ${m[0]}`);
      const low = Math.round($('.lrow').getBoundingClientRect().bottom + scrollY - innerHeight); if (low > 0) long[card] = Math.max(long[card] || 0, low);
    };
    location.hash = `#/lesson/${id}`; for (let i = 0; i < 50 && !($('h1') && window.state().view === 'lesson' && window.state().topic === id); i++) await later();
    if (window.state().topic !== id || window.state().year !== +id[1]) { note('did not open'); continue; }
    const [, , steps] = LESSONS[id].show, [, , options] = LESSONS[id].turn;
    look('idea'); $('[data-lesson=next]').click();
    for (let i = 1; i < steps.length; i++) { if (app.querySelectorAll('.lsteps li').length !== i || $('[data-lesson=next]')) note('steps'); $('[data-lesson=step]').click(); }
    look('example'); $('[data-lesson=next]').click(); look('turn');
    const order = ShortLessons.choices(id), pick = (o) => app.querySelectorAll('.opts button')[order.indexOf(o)].click();
    if ($('.lsay').textContent) note('speaks too early');
    pick(options[1]); if (!/Not quite/.test($('.lsay').textContent) || $('[data-level]')) note('wrong choice'); look('wrong');
    pick(options[0]); if (!/got it/.test($('.lsay').textContent) || !$('.ltip') || !$('[data-level="0"]')) note('right choice'); look('done');
  }
  return { bad: Object.keys(bad), long };
};

(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch(), errors = []; let faults = 0;
  const open = async (width, height, at = '', scale = 1) => {
    const page = await (await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: scale })).newPage(); page.setDefaultTimeout(8000);
    page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.route('**/app.js', async (r) => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace("let S = { v: 2, view: 'home' };", "let S = { v: 2, view: 'home' }; window.state = () => S;") }); });
    await page.goto(url + at); await page.evaluate(() => document.fonts.ready); return page;
  };
  try {
    // Three sizes at a time: quicker, without swamping a small machine.
    for (let i = 0; i < SIZES.length; i += 3) await Promise.all(SIZES.slice(i, i + 3).map(async ([w, h]) => {
      const page = await open(w, h), r = await page.evaluate(playAll); faults += r.bad.length; await page.context().close();
      console.log([`${w}x${h}: ${r.bad.length} faults. Most that a card goes below the screen: ${JSON.stringify(r.long)}`, ...r.bad.slice(0, 25).map((b) => '    ' + b)].join('\n'));
    }));
    // A child's way in and out.
    const p = await open(390, 844), hash = () => p.evaluate(() => location.hash), view = () => p.evaluate(() => state().view);
    await p.click('[data-year="4"]'); await p.click('[data-topic="y4-area"]'); await p.click('.lesson'); await p.locator('.lesson1 h1').waitFor(); assert.equal(await hash(), '#/lesson/y4-area');
    await p.goBack(); await p.locator('.levels').waitFor(); assert.equal(await view(), 'picker');
    await p.goForward(); await p.locator('.lesson1 h1').waitFor(); await p.click('.top [data-topic]'); await p.locator('.levels').waitFor(); assert.equal(await hash(), '');
    await p.click('.lesson'); await p.click('[data-lesson=next]'); while (await p.locator('[data-lesson=step]').count()) await p.click('[data-lesson=step]'); await p.click('[data-lesson=back]'); await p.locator('.lidea').waitFor(); await p.click('[data-lesson=next]'); await p.click('[data-lesson=next]');
    await p.locator('.opts button', { hasText: '15 sq cm' }).click(); await p.click('[data-level="0"]'); await p.locator('.stones').waitFor(); assert.equal(await hash(), ''); assert.equal(await p.evaluate(() => state().qs.length), 10);
    // A link opened in the middle of a round asks first.
    await p.locator('.opts button,.pad button').first().click(); await p.evaluate(() => { state().marks.push('star'); location.hash = '#/lesson/y1-add'; }); await p.locator('#ask[open]').waitFor(); await p.click('#askno'); assert.equal(await view(), 'play'); console.log('  ok  in from the badge, back, forward, on to Easy, and a round is not lost');
    const q = await open(390, 844, '#/lesson/y9-trig'); await q.locator('.lesson1 h1', { hasText: 'Choose sin' }).waitFor(); assert.equal(await q.evaluate(() => JSON.stringify(localStorage).includes('y9-trig')), false); await q.goto(url + '#/lesson/nothing'); await q.reload(); await q.locator('.bands').waitFor(); console.log('  ok  a link opens its lesson, a wrong link opens the home page, and nothing is saved');
    if (OUT) { fs.mkdirSync(OUT, { recursive: true }); for (const [name, w, h] of [['phone', 390, 844], ['tablet', 820, 1180], ['computer', 1440, 900]]) for (const id of (process.argv[3] || 'y1-count,y4-area,y8-brackets').split(',')) {
      const s = await open(w, h, `#/lesson/${id}`, 2), shot = (n) => s.screenshot({ path: path.join(OUT, `${name}-${id}-${n}.png`), fullPage: true }); await s.locator('.lesson1').waitFor(); await shot(1); await s.click('[data-lesson=next]'); while (await s.locator('[data-lesson=step]').count()) await s.click('[data-lesson=step]'); await shot(2); await s.click('[data-lesson=next]'); await shot(3);
      await s.evaluate((id) => document.querySelectorAll('.opts button')[ShortLessons.choices(id).indexOf(LESSONS[id].turn[2][0])].click(), id); await shot(4); await s.context().close(); } }
    assert.deepEqual(errors, []);
  } catch (e) { console.error(e.message.slice(0, 1500), errors.slice(0, 5)); process.exitCode = 1; }
  console.log(`${faults} layout faults`); if (faults) process.exitCode = 1; await browser.close(); server.close();
})();
