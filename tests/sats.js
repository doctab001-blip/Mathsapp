// Plays SATs Prep in a real browser, with accounts off and then with the pretend server from demo/. The page's clock is a pretend one.
// Needs Playwright. Run: node tests/sats.js [folder for pictures]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..'), OUT = process.argv[2], TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const SIZES = [[320, 640], [360, 640], [390, 844], [820, 1180], [1080, 810], [1280, 720], [1440, 900]], demo = fs.readFileSync(path.join(root, 'demo/demo-cloud.js'), 'utf8').replace(/  addEventListener\('DOMContentLoaded'.*\n/, '');
const server = http.createServer((q, r) => { const f = q.url.split('?')[0].replace(/^\/$/, '/index.html'); if (f === '/config.js') return r.writeHead(200, { 'content-type': 'text/javascript' }).end(/demo/.test(q.headers.cookie || '') ? demo : 'window.MathsConfig={}'); fs.readFile(path.join(root, path.normalize(f)), (e, d) => (e ? r.writeHead(f === '/favicon.ico' ? 204 : 404).end() : r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/plain' }).end(d))); });

(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch(), errors = [], faults = new Set(), step = (s) => console.log('  ok  ' + s);
  const open = async (cookie) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', deviceScaleFactor: OUT ? 2 : 1 }); if (cookie) await context.addCookies([{ name: cookie, value: '1', url }]);
    const page = await context.newPage(); page.setDefaultTimeout(8000); page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.addInitScript(() => { addEventListener('DOMContentLoaded', () => { const make = (f) => (...a) => (window.qs = f(...a)); SatsQuestions.paper = make(SatsQuestions.paper); SatsQuestions.quick = make(SatsQuestions.quick); }); });
    await page.clock.install(); await page.goto(url + '#/sats'); await page.evaluate(() => document.fonts.ready); await page.locator('.satspapers').waitFor(); return page;
  };
  let page = await open();
  const look = async (name, shot = true) => {
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      for (const f of await page.evaluate(() => {
        const bad = [], app = document.getElementById('app'); if (document.documentElement.scrollWidth > innerWidth) bad.push('sideways scroll');
        const seen = [...app.querySelectorAll('button,summary')].filter((b) => b.offsetParent), box = seen.map((b) => b.getBoundingClientRect());
        seen.forEach((b, i) => { const r = box[i], n = b.textContent.trim().slice(0, 24) || b.getAttribute('aria-label'); if ((r.height < 43.5 || r.width < 43.5) && !b.matches('.avatar')) bad.push(`small "${n}" ${Math.round(r.width)}x${Math.round(r.height)}`); if (b.scrollWidth > b.clientWidth + 1) bad.push(`cut off "${n}"`); if (r.left < -0.5 || r.right > innerWidth + 0.5) bad.push(`off screen "${n}"`);
          box.forEach((c, j) => { if (i < j && r.left < c.right - 1 && c.left < r.right - 1 && r.top < c.bottom - 1 && c.top < r.bottom - 1) bad.push(`"${n}" touches "${seen[j].textContent.trim().slice(0, 24)}"`); }); });
        const m = app.textContent.match(/undefined|NaN|null|\[object/); if (m) bad.push(`stray text ${m[0]}`); return bad;
      })) faults.add(`${name} ${width}x${height}: ${f}`);
      if (OUT && shot && [390, 820, 1440].includes(width)) { fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, `${name}-${width}.png`) }); }
    }
    await page.setViewportSize({ width: 390, height: 844 });
  };
  const on = (s) => page.locator(s), text = (s) => on(s).innerText(), count = (s) => on(s).count(), tap = (s) => on(s).click(), store = () => page.evaluate(() => JSON.parse(localStorage.getItem('hopscotch-maths-sats')) || {});
  // Gives the right answer, or a wrong one, through the buttons a child has.
  const give = (i, ok = true) => page.evaluate(([i, ok]) => {
    const q = qs[i], hit = (s) => document.querySelector(s).click(), keys = (t) => { for (const c of t) hit(`[data-k="${c}"]`); };
    if (q.pair) return q.options.forEach((o, k) => { if (ok ? q.pair.includes(o) : !q.pair.includes(o)) hit(`[data-sp=opt][data-i="${k}"]`); });
    if (q.frac) { const m = q.answer.match(/^(?:(\d+) )?(\d+)\/(\d+)$/); if (m[1]) { hit('[data-sp=box][data-i="0"]'); keys(m[1]); } hit('[data-sp=box][data-i="1"]'); keys(m[2]); hit('[data-sp=box][data-i="2"]'); return keys(ok ? m[3] : m[3] + '7'); }
    if (q.options) return hit(`[data-sp=opt][data-i="${q.options.findIndex((o) => (o === q.answer) === ok)}"]`);
    keys(ok ? q.answer : q.answer === '1' ? '2' : '1');
  }, [i, ok]);
  const next = async () => { await on('.satsnav [data-sp=next],.pad .go').click(); }, finish = () => tap('[data-sp=finish]');

  try {
    await look('menu'); assert.match(await text('.satsnote'), /not official/); step('the menu says the papers are not official');

    // A full paper with everything right.
    for (const [id, n, marks] of [['p1', 36, 40], ['p2', 22, 35], ['p3', 22, 35]]) {
      await tap(`[data-sp=start][data-id=${id}]`); assert.equal(await count('[data-sp=hint],.fb'), 0);
      for (let i = 0; i < n; i++) {
        assert.match(await text('.count'), new RegExp(`Question ${i + 1} of ${n}`)); await give(i);
        if (id !== 'p1' || [0, 15, 18, 32].includes(i)) await look(`${id}-q${i + 1}`, ['p1-q1', 'p1-q33', 'p2-q4', 'p2-q8', 'p2-q18', 'p3-q14', 'p3-q18'].includes(`${id}-q${i + 1}`)); await next();
      }
      assert.match(await text('.satsmap'), /answered every question/); if (id === 'p1') await look('all-questions'); await finish(); assert.match(await text('.satsgot'), new RegExp(`${marks} of ${marks} marks`)); assert.equal(await count('.satswrong'), 0); await tap('[data-sp=menu]');
      assert.match(await text(`article:has([data-id=${id}]) .best`), new RegExp(`${marks} of ${marks}`));
    }
    step('three full papers, all right, give full marks');

    // Stop in the middle, reload, carry on, leave gaps and get some wrong.
    await tap('[data-sp=start][data-id=p2]'); assert.equal(await text('#satsleft'), '40:00'); await page.clock.runFor(65000); assert.equal(await text('#satsleft'), '38:55');
    await give(0); await next(); await give(1, false); await next(); await tap('[data-home]'); await on('.bands').waitFor(); await page.clock.runFor(60000);
    const before = await page.evaluate(() => qs); await page.goto(url + '?again#/sats'); await page.evaluate((v) => { window.qs = v; }, before); await tap('[data-sp=resume]');
    assert.match(await text('.count'), /Question 3 of 22/); assert.match(await text('#satsleft'), /38:5/); await tap('[data-sp=back]'); assert.notEqual(await text('#satsentry'), ''); step('a paper waits for the child, with its answers and its clock');
    await tap('[data-sp=clock]'); assert.equal(await count('#satsleft'), 0); await tap('[data-sp=clock]'); await page.clock.runFor(39 * 60000); assert.match(await text('#satsay'), /Time is up/); await look('time-is-up');
    await tap('[data-sp=map]'); assert.match(await text('.satsmap'), /20 questions still have no answer/); await look('gaps'); await tap('.satsgrid [data-i="3"]'); await tap('[data-sp=opt][data-i="0"]'); await tap('[data-sp=map]'); assert.match(await text('.satsmap'), /only half filled in/); await finish();
    assert.match(await text('.satsgot'), /1 of 35 marks/); assert.match(await text('.satsend'), /bit longer/); assert.equal(await count('.satswrong details'), 21); await on('.satswrong summary').nth(3).click(); await look('marks'); if (OUT) await page.screenshot({ path: path.join(OUT, 'marks-whole.png'), fullPage: true });
    assert.equal((await store()).guest.best.p2, 35); assert.equal((await store()).guest.run, null); step('gaps, wrong answers and time over: the marks are right and the best score stays');
    await on('.starters button').first().click(); await on('.levels').waitFor(); step('a weak topic opens');

    // Quick practice.
    await page.goto(url + '?quick#/sats'); await tap('[data-sp=quick][data-id=reason]'); await next(); assert.match(await text('#satsay'), /answer/i); await tap('[data-sp=hint]'); assert.ok(await count('.steps li')); await look('quick-hint');
    for (let i = 0; i < 10; i++) { await give(i, i % 2 === 0); await next(); assert.equal(/That’s right/.test(await text('.fb')), i % 2 === 0); if (i < 2) await look(`quick-told-${i}`); if (i === 4) { await tap('[data-home]'); await on('#ask[open]').waitFor(); await tap('#askno'); } await tap('.fb [data-sp=next]'); }
    assert.equal(await count('.satswrong details'), 5); await tap('[data-sp=menu]'); step('quick practice says how each answer went, and asks before it is lost');
    await tap('[data-sp=quick][data-id=p1]'); await page.evaluate(() => { const i = qs.findIndex((q) => !q.options); if (i) throw new Error('the first one is typed'); }); for (const c of await page.evaluate(() => qs[0].answer)) await page.keyboard.press(c); await page.keyboard.press('Enter'); assert.match(await text('.fb'), /That’s right/); step('a keyboard works');
    await page.context().close();

    // With children: each has their own marks, misses go to the Pit Stop, and a child who is removed is forgotten.
    page = await open('demo'); await on('.sats').waitFor(); await page.evaluate(() => { window.sent = []; PitStop.missed = (q, t, l) => sent.push([q, t, l]); });
    await tap('[data-sp=start][data-id=p1]'); for (let i = 0; i < 8; i++) { await give(i, false); await next(); } await tap('[data-sp=map]'); await finish();
    const sent = await page.evaluate(() => sent); assert.equal(sent.length, 5); assert.ok(sent.every(([q, t, l]) => q.prompt && q.explain && !q.marks && l === 1 && /^y[456]-/.test(t))); const kept = await store(); assert.equal(Object.keys(kept).length, 1); assert.ok(!kept.guest);
    await page.evaluate((id) => SatsPrep.forget(id), Object.keys(kept)[0]); assert.deepEqual(await store(), {}); step('misses go to the Pit Stop, 5 at most, and marks belong to one child');
    assert.deepEqual(errors, []);
  } catch (e) { console.error(e.stack.slice(0, 1500), errors); if (OUT) await page.screenshot({ path: path.join(OUT, 'failed.png') }).catch(() => {}); process.exitCode = 1; }
  for (const f of faults) console.log('    ' + f); console.log(`${faults.size} layout faults`); if (faults.size) process.exitCode = 1; await browser.close(); server.close();
})();
