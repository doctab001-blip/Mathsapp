// Plays the Smart Detour in a real browser, with accounts off, on a phone, a tablet and a laptop.
// Needs Playwright. Run: node tests/detour-play.js [folder for pictures]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), root = path.join(__dirname, '..'), OUT = process.argv[2];
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => q.url === '/config.js' ? r.writeHead(200, { 'content-type': 'text/javascript' }).end('window.MathsConfig = {};') : fs.readFile(path.join(root, path.normalize(q.url === '/' ? '/index.html' : q.url)), (e, d) => (e ? r.writeHead(q.url === '/favicon.ico' ? 204 : 404).end() : r.writeHead(200, { 'content-type': TYPE[path.extname(q.url)] || 'text/html' }).end(d))));

(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch();
  try {
    for (const [width, height] of [[360, 640], [390, 844], [820, 1180], [1440, 900]]) {
      const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: 2 }), errors = []; page.setDefaultTimeout(6000);
      page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      await page.addInitScript(() => { window.claude = { hot: { snapshot: (f) => { window.state = f; }, data: null } }; });
      const S = (f) => page.evaluate(`(${f})(window.state())`), text = (s) => page.locator(s).innerText();
      const look = async (name) => {
        const bad = await page.evaluate(() => { const out = [], box = document.querySelector('dialog[open]') || document.getElementById('app'); if (document.documentElement.scrollWidth > innerWidth) out.push('sideways scroll'); for (const b of box.querySelectorAll('button,.detourbar,.boost')) { if (!b.offsetParent) continue; const r = b.getBoundingClientRect(); if (b.tagName === 'BUTTON' && (r.height < 43.5 || r.width < 43.5)) out.push(`small ${b.textContent}`); if (b.scrollWidth > b.clientWidth + 1 || r.left < 0 || r.right > innerWidth) out.push(`does not fit: ${b.textContent}`); } if (/undefined|NaN|null|\[object/.test(box.textContent)) out.push('stray text'); return out; });
        assert.deepEqual(bad, [], `${name} at ${width}`); if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, `${name}-${width}.png`) }); }
      };
      // Answers one question and goes on. wrong is how many wrong tries come first.
      const reply = (wrong = 0) => page.evaluate((w) => {
        const app = document.getElementById('app'), $ = (s) => app.querySelector(s), s = window.state(), q = s.qs[s.i], put = (v) => { if (q.options) return app.querySelectorAll('.opts button')[q.options.indexOf(v)].click(); for (const c of String(v).replace(/,/g, '')) $(`[data-key="${c}"]`).click(); $('[data-key=go]').click(); };
        const bad = q.options ? q.options.filter((o) => o !== q.answer) : ['98765', '98764']; for (let k = 0; k < w && !$('[data-next]'); k++) put(bad[k]); if (!$('[data-next]')) put(q.answer); $('[data-next]').click(); while ($('.puzzle')) $('[data-brain=next]') ? $('[data-brain=next]').click() : $('[data-pick]').click();
      }, wrong);
      const start = async (year, topic, level) => { await page.goto('about:blank'); await page.goto(url); await page.locator(`[data-year="${year}"]`).click(); await page.locator(`[data-topic="${topic}"]`).click(); await page.locator(`[data-level="${level}"]`).click(); await page.locator('#track').waitFor(); }, asked = () => page.locator('#detour[open]').count();

      await start(4, 'y4-area', 1); await reply(); await reply(2); await reply(1); await reply(2); assert.equal(await asked(), 0, 'a right second try starts the count again');
      const before = await S((s) => ({ began: s.began, qs: JSON.stringify(s.qs) })), t0 = Date.now(); await reply(2);
      assert.equal(await asked(), 1); assert.match(await text('#detour'), /Area is rows times columns[\s\S]*Keep Trying Here/); await look('ask');
      await page.waitForTimeout(700); await page.locator('[data-detour=go]').click(); assert.equal(await asked(), 0); assert.equal(await S((s) => s.qs.length), 3); assert.equal(await page.locator('.dots i').count(), 3); await look('question');
      // Leaving part way through still asks first.
      await page.locator('#app [data-topics]').click(); await page.locator('#ask[open]').waitFor(); await page.locator('#askno').click();
      await reply(); assert.equal(await page.locator('.dots .got').count(), 1); await reply(2); await look('dots'); await reply();
      assert.match(await text('.detourdone'), /Confidence Boost!/); assert(!/XP/.test(await text('.detourdone')), 'no XP is promised without an account'); await look('done');
      await page.waitForTimeout(400); await page.locator('[data-detour=back]').click();
      const after = await S((s) => ({ i: s.i, began: s.began, qs: JSON.stringify(s.qs), marks: s.marks, phase: s.phase })), away = after.began - before.began;
      assert.equal(after.i, 5); assert.equal(after.qs, before.qs); assert.deepEqual(after.marks, ['star', 'miss', 'ok', 'miss', 'miss']); assert.equal(after.phase, 'ask'); assert(away >= 1100 && away <= Date.now() - t0, `paused for ${away} ms`); assert.match(await text('#count'), /Maths Q6 of 10/);
      await reply(2); await reply(2); await reply(2); assert.equal(await asked(), 0, 'only once a round'); await reply(); await reply(); assert.match(await text('.end'), /3 of 10 right first time/);

      // Skipping, with the button and with Escape. The next round can offer it again.
      for (const skip of [() => page.locator('[data-detour=skip]').click(), () => page.keyboard.press('Escape')]) { await start(9, 'y9-trig', 0); await reply(2); await reply(2); assert.equal(await asked(), 1); await skip(); assert.equal(await asked(), 0); assert.deepEqual(await S((s) => [s.i, s.detour.state, s.qs.length > 3]), [2, 'main', true]); await reply(2); await reply(2); assert.equal(await asked(), 0); }
      // Two misses at the very end go to the finish screen.
      await start(1, 'y1-count', 0); for (let i = 0; i < 10; i++) await reply(i > 7 ? 2 : 0); assert.equal(await asked(), 0); await page.locator('.end').waitFor();
      // The first topic of all, and the longest names.
      await start(1, 'y1-count', 0); await reply(2); await reply(2); await look('ask-year1'); await page.locator('[data-detour=go]').click(); await look('question-year1');
      await start(9, 'y9-stats', 2); await reply(2); await reply(2); await page.locator('[data-detour=go]').click(); await look('question-year9');
      assert.deepEqual(errors, []); console.log(`  ok  ${width}x${height}`); await page.close();
    }
  } catch (e) { console.error(e.message); process.exitCode = 1; }
  await browser.close(); server.close();
})();
