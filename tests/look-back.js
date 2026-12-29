// Goes back to earlier questions in a real browser, with accounts off: in a round, a Smart Detour, a race and SATs quick practice.
// Looking back must never change the score, the tries or what is typed. Needs Playwright. Run: node tests/look-back.js [folder for pictures]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), root = path.join(__dirname, '..'), OUT = process.argv[2];
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => q.url === '/config.js' ? r.writeHead(200, { 'content-type': 'text/javascript' }).end('window.MathsConfig = {};') : fs.readFile(path.join(root, path.normalize(q.url === '/' ? '/index.html' : q.url)), (e, d) => (e ? r.writeHead(q.url === '/favicon.ico' ? 204 : 404).end() : r.writeHead(200, { 'content-type': TYPE[path.extname(q.url)] || 'text/html' }).end(d))));

(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch();
  try {
    for (const [width, height] of [[320, 640], [390, 844], [820, 1180], [1280, 720], [1440, 900]]) {
      const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: OUT ? 2 : 1 }), errors = []; page.setDefaultTimeout(6000);
      page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      await page.addInitScript(() => { window.claude = { hot: { snapshot: (f) => { window.state = f; }, data: null } }; });
      await page.route('**/app.js', async (r) => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace("let S = { v: 2, view: 'home' };", "let S = { v: 2, view: 'home' }; setTimeout(() => { window.race = startRace; });") }); });
      const S = (f) => page.evaluate(`(${f})(window.state())`), text = (s) => page.locator(s).first().innerText(), n = (s) => page.locator(s).count(), tap = (s) => page.locator(s).first().click();
      const prev = '.look:first-child', forward = '.tools .look:nth-child(2)', now = '.fb [data-look]';
      const look = async (name) => {
        const bad = await page.evaluate(() => { const out = []; if (document.documentElement.scrollWidth > innerWidth) out.push('sideways scroll'); for (const b of document.querySelectorAll('#app button,.lookback')) { if (!b.offsetParent) continue; const r = b.getBoundingClientRect(); if (b.tagName === 'BUTTON' && (r.height < 43.5 || r.width < 43.5) && b.closest('.board,.say')) out.push(`small ${b.textContent}`); if (r.left < -0.5 || r.right > innerWidth + 0.5) out.push(`off the screen ${b.textContent}`); } return out; });
        assert.deepEqual(bad, [], `${name} at ${width}`); if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, `${name}-${width}.png`), fullPage: true }); }
      };
      // Tries an answer: wrong ones first, then the right one if asked. It does not go on.
      const put = (wrong, right = true) => page.evaluate(([w, ok]) => {
        const app = document.getElementById('app'), s = window.state(), q = s.qs[s.i], one = (v) => { if (q.options) return app.querySelectorAll('.opts button')[q.options.indexOf(v)].click(); for (const c of String(v).replace(/,/g, '')) app.querySelector(`[data-key="${c}"]`).click(); app.querySelector('[data-key=go]').click(); };
        const bad = q.options ? q.options.filter((o) => o !== q.answer) : ['98765', '98764']; for (let k = 0; k < w && !app.querySelector('[data-next]'); k++) one(bad[k]); if (ok && !app.querySelector('[data-next]')) one(q.answer);
      }, [wrong, right]);
      const next = async () => { await tap('[data-next]'); while (await n('.puzzle')) { assert.equal(await n('.look'), 0); await ((await n('[data-brain=next]')) ? tap('[data-brain=next]') : tap('[data-pick]')); } };
      const start = async (year, topic, level) => { await page.goto('about:blank'); await page.goto(url); await tap(`[data-year="${year}"]`); await tap(`[data-topic="${topic}"]`); await tap(`[data-level="${level}"]`); await page.locator('#track').waitFor(); };
      const kept = () => S((s) => JSON.stringify([s.i, s.marks, s.phase, s.wrong, s.entry, s.hint, s.usedHint, s.qs, s.began])), saved = () => page.evaluate(() => JSON.stringify(localStorage));

      // A typed round: right first time, right second time, and missed.
      await start(4, 'y4-area', 1); assert.equal(await n('.look'), 0, 'nothing to go back to yet');
      await S((s) => { s.qs.forEach((q) => { delete q.options; delete q.pictures; q.answer = '12'; }); }); await page.evaluate(() => document.querySelector('.howto').click()); await page.evaluate(() => document.querySelector('.howto').click());
      await put(0); await next(); await put(1); await next(); await put(2); await next();
      // Half an answer and one wrong try wait on question 4.
      await put(1, false); await tap('[data-key="7"]'); await look('in-play'); const before = await kept(), store = await saved();
      await tap(prev); assert.match(await text('.lookback'), /question 3/); assert.match(await text('#count'), /3 of 10/); assert.match(await text('.fb'), /A tricky one[\s\S]*You put 98765, then 98764/); assert.equal(await n('.pad'), 0, 'no keys'); assert.equal(await n('[data-hint]'), 0); assert.equal(await n('#how'), 1, 'its explanation is there'); await look('missed');
      await tap('.howto'); assert.equal(await n('#how'), 0); await tap('.howto'); assert.equal(await n('#how'), 1);
      await page.keyboard.press('5'); await page.keyboard.press('Enter'); assert.equal(await S((s) => s.entry), '7', 'keys do nothing');
      await tap(prev); assert.match(await text('.fb'), /second try[\s\S]*You put 98765\./); assert.equal(await n('#how'), 0);
      await tap(prev); assert.match(await text('.fb'), /Right first time/); assert.equal(await text('.lookback'), 'Looking back at question 1'); assert.equal(await n(".look"), 1, 'only forward from question 1'); await look('first');
      await tap('.tools .look'); assert.match(await text('#count'), /2 of 10/); await tap(forward); assert.match(await text('#count'), /3 of 10/); assert.equal(await n('.tools .look'), 1);
      await tap(now); assert.equal(await n('.lookback'), 0); assert.equal(await kept(), before, 'the question in play is as it was'); assert.equal(await saved(), store, 'nothing is saved'); assert.equal(await text('#entry'), '7'); assert.match(await text('.fb'), /have another go/i);
      // Leaving while looking back still asks first.
      await tap(prev); await tap('[data-topics]'); await page.locator('#ask[open]').waitFor(); await tap('#askno'); await tap(now);
      // From a finished question too, and past the puzzle, to the end.
      await tap('[data-key=del]'); for (const c of '12') await tap(`[data-key="${c}"]`); await tap('[data-key=go]'); await tap(prev); await tap(now); assert.equal(await n('[data-next]'), 1); await next();
      for (let i = 4; i < 9; i++) { await put(0); await next(); } await tap(prev); await tap(now); await put(0); await tap(prev); await tap(now); await next(); assert.match(await text('.end'), /7 of 10 right first time/);

      // Choices, some of them pictures.
      for (const [y, t] of [[1, 'y1-shape'], [9, 'y9-trig'], [6, 'y6-ratio']]) { await start(y, t, 0); for (let i = 0; i < 3; i++) { await put(i % 2 ? 0 : 2); await next(); await tap(prev); const opts = await n('.opts button'); assert.equal(await n('.opts button:not(:disabled)'), 0); if (opts) assert.equal(await n('.opts .yes'), 1); if (opts && i % 2 === 0) assert(await n('.opts .no'), 'the wrong try is marked'); await look(`${t}-${i}`); await tap(now); } }

      // A detour has its own three questions, and the round's come back after it.
      await start(4, 'y4-area', 1); await put(0); await next(); await put(2); await next(); await put(2); await tap('[data-next]'); await page.locator('#detour[open]').waitFor(); await tap('[data-detour=go]'); assert.equal(await n('.look'), 0);
      await put(0); await tap('[data-next]'); await tap(prev); await look('detour'); assert.match(await text('#count'), /Detour 1 of 3/); await tap(now); await put(0); await tap('[data-next]'); await put(0); await tap('[data-next]'); assert.equal(await n('.look'), 0); await tap('[data-detour=back]');
      await tap(prev); assert.equal(await S((s) => s.tries[2].length > 0), true); assert.match(await text('.fb'), /A tricky one/); await tap(now);

      // A race gives no explanation, in play or looking back.
      await page.evaluate(() => window.race({ id: 'r', topic_slug: 'y4-area', difficulty: 'easy', question_seed: 7, is_bot_opponent: true })); await put(2); await next(); await tap(prev); assert.equal(await n('.howto'), 0); await tap(now);

      // SATs quick practice.
      await page.goto('about:blank'); await page.goto(`${url}#/sats`); await tap('[data-sp=quick]'); await page.locator('#board').waitFor(); assert.equal(await n('.look'), 0);
      const fill = async () => { if (await n('.fracbox')) { await tap('[data-sp=box][data-i="1"]'); await tap('[data-k="1"]'); await tap('[data-sp=box][data-i="2"]'); await tap('[data-k="9"]'); } else if (await n('.pad')) await tap('[data-k="9"]'); else { await page.locator('.opts button').nth(0).click(); if (/two/i.test(await text('#board h2'))) await page.locator('.opts button').nth(1).click(); } };
      const on = async () => { await fill(); await tap('[data-sp=next]'); await page.locator('.fb').waitFor(); };
      await on(); await tap('.fb [data-sp=next]'); await on(); await tap('.fb [data-sp=next]'); await tap('[data-sp=hint]'); await fill(); const box = await page.locator('.board').innerHTML();
      await tap(prev); await tap(prev); assert.match(await text('.count'), /Question 1 /); assert.equal(await n('.look'), 0); assert.equal(await n('.pad'), 0); assert.equal(await n('.fb'), 1); await look('sats');
      await tap('.fb [data-sp=next]'); assert.equal(await n('.fb'), 1); await tap('.fb [data-sp=next]'); assert.match(await text('.count'), /Question 3 /); assert.equal(await n('.fb'), 0); assert.equal((await page.locator('.board').innerHTML()).replace(/aria-pressed="\w+"/g, ''), box.replace(/aria-pressed="\w+"/g, ''), 'as it was left');
      await tap(`.satsnav [data-sp=next], .pad [data-sp=next]`); for (let i = 3; i < 10; i++) { await tap('.fb [data-sp=next]'); await on(); } await tap(prev); await tap('.fb [data-sp=next]'); await tap('.fb [data-sp=next]'); await page.locator('.satsend').waitFor();
      assert.deepEqual(errors, []); await page.close(); console.log(`${width}x${height}: fine`);
    }
  } finally { await browser.close(); server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
