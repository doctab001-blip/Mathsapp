// Checks the browser's Back and Forward buttons on every kind of screen, with accounts off.
// Needs Playwright, not Supabase. Run: node tests/back.js
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), root = path.join(__dirname, '..');
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => { const f = q.url.split('?')[0].replace(/^\/$/, '/index.html'); if (f === '/config.js') return r.writeHead(200, { 'content-type': 'text/javascript' }).end('window.MathsConfig = {};'); fs.readFile(path.join(root, path.normalize(f)), (e, d) => (e ? r.writeHead(f === '/favicon.ico' ? 204 : 404).end() : r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/plain' }).end(d))); });

(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch(), errors = [], step = (s) => console.log('  ok  ' + s);
  const open = async (hash = '') => {
    const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })).newPage(); p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await p.addInitScript(() => { window.claude = { hot: { snapshot: (f) => { window.state = f; }, data: null } }; }); await p.goto(url + hash); return p;
  };
  const at = async (p, view, hash = '') => { await p.waitForFunction(([v, h]) => window.state?.().view === v && location.hash === h, [view, hash]).catch(async () => assert.fail(`wanted ${view} ${hash}, got ${await p.evaluate(() => window.state?.().view + ' ' + location.href)}`)); };
  const asked = (p) => p.locator('#ask[open]').waitFor(), tap = (p, s) => p.locator(s).first().click();
  const answer = (p) => p.evaluate(() => { const app = document.getElementById('app'), s = window.state(), b = app.querySelector('[data-brain=next],[data-next]'); if (b) return b.click(); if (s.brain?.puzzle) return app.querySelector('[data-pick]').click(); const q = s.qs[s.i]; if (q.options) return app.querySelectorAll('.opts button')[q.options.indexOf(q.answer)].click(); for (const c of String(q.answer).replace(/-/g, '−')) app.querySelector(`[data-key="${c}"]`).click(); app.querySelector('[data-key=go]').click(); });
  const picker = async (p) => { await tap(p, '[data-year="4"]'); await at(p, 'topics'); await tap(p, '[data-topic="y4-area"]'); await at(p, 'picker'); };
  try {
    let p = await open(); await picker(p);
    await p.goBack(); await at(p, 'topics'); assert.equal((await p.evaluate(() => window.state().year)), 4); await p.goBack(); await at(p, 'home');
    await p.goForward(); await at(p, 'topics'); await p.goForward(); await at(p, 'picker'); step('Back and Forward go through the year and the topic');

    await tap(p, '[data-level="0"]'); await at(p, 'play'); await p.goBack(); await at(p, 'picker'); assert.equal(await p.locator('#ask[open]').count(), 0); step('Back before the first answer goes to the topic without asking');
    await tap(p, '[data-level="0"]'); await at(p, 'play'); await answer(p); const prompt = await p.evaluate(() => window.state().qs[0].prompt);
    for (let i = 0; i < 3; i++) { await p.goBack(); await asked(p); await tap(p, '#askno'); assert.deepEqual(await p.evaluate(() => [window.state().qs[0].prompt, window.state().marks.length]), [prompt, 1]); }
    await p.goBack(); await asked(p); assert.match(await p.locator('#askyes').innerText(), /topic/); await tap(p, '#askyes'); await at(p, 'picker'); await p.goBack(); await at(p, 'topics'); await p.goBack(); await at(p, 'home'); step('Back in a round asks each time, keeps the round, and then goes one screen at a time');

    await picker(p); await tap(p, '[data-level="0"]'); await at(p, 'play'); await answer(p); await tap(p, '[data-swap="1"]'); await asked(p); await tap(p, '#askyes'); await p.waitForFunction(() => window.state().level === 1);
    for (let i = 0; i < 60 && (await p.evaluate(() => window.state().view)) === 'play'; i++) await answer(p);
    await at(p, 'end'); await p.goBack(); await at(p, 'picker'); await p.goForward(); await p.waitForTimeout(300); await at(p, 'picker'); await p.goBack(); await at(p, 'topics'); step('Back from the finish screen goes to the topic, and a finished round does not come back');

    await p.goBack(); await at(p, 'home'); await tap(p, '[data-go="#/sats"]'); await at(p, 'sats', '#/sats'); await p.goBack(); await at(p, 'home'); await p.goForward(); await at(p, 'sats', '#/sats'); await tap(p, '[data-home]'); await at(p, 'home'); await p.goBack(); await at(p, 'sats', '#/sats'); step('pages with an address work with the other screens');

    p = await open('#/daily-mix'); await at(p, 'mix', '#/daily-mix'); await tap(p, '[data-mix=start]'); await at(p, 'play'); await answer(p); await p.goBack(); await asked(p); await tap(p, '#askyes'); await at(p, 'mix', '#/daily-mix');
    p = await open(); await tap(p, '[data-go="#/starting-check"]'); await at(p, 'check', '#/starting-check'); await tap(p, '[data-sc=start]'); await tap(p, '[data-sc=unsure]'); await p.goBack(); await asked(p); await tap(p, '#askno'); await at(p, 'check', '#/starting-check'); await p.goBack(); await asked(p); await tap(p, '#askyes'); await at(p, 'home'); step('a Daily Mix and a Starting Check ask too');

    p = await open('#/lesson/y4-area'); await at(p, 'lesson', '#/lesson/y4-area'); await p.locator('.top [data-topic]').click(); await at(p, 'picker'); await p.goBack(); await at(p, 'lesson', '#/lesson/y4-area'); step('a lesson opened from a link works too');
    p = await open('#/nothing-here'); await at(p, 'home', '#/nothing-here'); await picker(p); await p.goBack(); await at(p, 'topics'); step('a wrong address opens the home page');
    assert.equal(await p.locator('h1').count(), 1); await tap(p, '[data-topic]'); await tap(p, '[data-level="0"]'); await at(p, 'play'); assert.equal(await p.locator('h1').count(), 1); step('the question screen has a main heading');
    assert.deepEqual(errors, []); console.log('all good');
  } catch (e) { console.error(e.message.slice(0, 1200), errors); process.exitCode = 1; }
  await browser.close(); server.close();
})();
