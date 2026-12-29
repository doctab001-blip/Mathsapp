// Opens every Short Lesson in a real browser and goes through all its parts at phone, tablet and computer sizes, with accounts off.
// Then it checks the explanation that a question in play shows after two wrong tries, or from its button.
// Needs Playwright. Run: node tests/lesson-play.js [folder for pictures]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..'), OUT = process.argv[2], TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
// Only the files that mathsride.com serves, so a file missing from .vercelignore shows up here.
const served = fs.readFileSync(path.join(root, '.vercelignore'), 'utf8').split('\n').filter((l) => l.startsWith('!/')).map((l) => l.slice(1));
const server = http.createServer((q, r) => { const f = q.url.split('?')[0].replace(/^\/$/, '/index.html'); if (f === '/config.js') return r.writeHead(200, { 'content-type': 'text/javascript' }).end('window.MathsConfig = {};'); if (!served.some((s) => f === s || f.startsWith(s + '/'))) return r.writeHead(f === '/favicon.ico' ? 204 : 404).end(); fs.readFile(path.join(root, path.normalize(f)), (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/plain' }).end(d))); });
const SIZES = [[320, 640], [360, 640], [390, 844], [820, 1180], [1280, 720], [1440, 900]];

// Goes through every lesson inside the page, which is much quicker than one click at a time from here. Then it opens the explanation of every kind of question under a round.
const playAll = async () => {
  const app = document.getElementById('app'), $ = (s) => app.querySelector(s), bad = {}, long = {}, seen = { cards: 0, how: 0 };
  const later = () => new Promise((ok) => setTimeout(ok, 0)), tap = (what) => $(`[data-lesson="${what}"]`).click();
  let where = ''; const note = (w) => { bad[`${where}: ${w}`] = 1; };
  const look = (card, inside) => {
    if (document.documentElement.scrollWidth > innerWidth) note(`${card} sideways scroll ${document.documentElement.scrollWidth - innerWidth}`);
    const box = $(inside), board = box.getBoundingClientRect();
    for (const e of box.querySelectorAll('.vis>*,h2,h3,h4,.lidea,.steps,button,.ltip,.howone')) { const r = e.getBoundingClientRect(); if (r.left < board.left - 0.5 || r.right > board.right + 0.5) note(`${card} ${e.tagName}.${e.classList} wider than the card`); if (e.tagName !== 'svg' && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') note(`${card} cut off "${e.textContent.slice(0, 40)}"`); }
    for (const b of app.querySelectorAll('.lesson1 button,#how button,.tools button')) { const r = b.getBoundingClientRect(); if (r.width < 43.5 || r.height < 43.5) note(`${card} small button "${b.textContent.trim().slice(0, 20)}"`); if (r.left < -0.5 || r.right > innerWidth + 0.5) note(`${card} button off screen`); }
    for (const t of box.querySelectorAll('svg text')) { const r = t.getBoundingClientRect(), s = t.ownerSVGElement.getBoundingClientRect(); if (r.left < s.left - 2 || r.right > s.right + 2) note(`${card} picture text cut off "${t.textContent}"`); }
    const m = app.textContent.match(/undefined|NaN|null|\[object|\^\{|\$\{/); if (m) note(`${card} stray text ${m[0]}`);
  };
  const card = (name) => { seen.cards++; look(name, '.board'); const b = $('.lbar b'); if (b && b.getBoundingClientRect().right > $('.lbar span').getBoundingClientRect().left) note('bar over its label'); const low = Math.round($('.lrow').getBoundingClientRect().bottom + scrollY - innerHeight), kind = name.split(' ')[0]; if (low > (long[kind]?.[0] || 0)) long[kind] = [low, where]; };
  for (const id in LESSONS) {
    where = id; location.hash = `#/lesson/${id}`; for (let i = 0; i < 50 && !($('h1') && state().view === 'lesson' && state().lesson.topic === id); i++) await later();
    if (state().lesson?.topic !== id || state().year !== +id[1]) { note('did not open'); continue; }
    const { parts } = LESSONS[id]; card('list'); if (app.querySelectorAll('.lparts button').length !== parts.length) note('list of parts');
    tap('part:0');
    parts.forEach((part, n) => {
      where = `${id} ${part[0]}`; const all = ShortLessons.cards(part);
      if ($('h1').textContent.length < 2 || state().lesson.part !== n) note('wrong part');
      all.forEach((c, i) => {
        if (c.t === 'show') { for (let k = 1; k < c.e[2].length; k++) { if (app.querySelectorAll('.lsteps li').length !== k || $('[data-lesson=next]')) note('steps'); tap('step'); } card(`example ${c.e[0]}`); }
        else if (c.t === 'turn') {
          const q = ShortLessons.turn(id, c.skill), pick = (ok) => app.querySelectorAll('.opts button')[q.options.findIndex((o) => (o === q.answer) === ok)].click();
          if ($('.lsay').textContent || $('.lrow .teal')) note('goes on too early');
          pick(false); if (!/Not quite/.test($('.lsay').textContent) || $('.lrow .teal')) note('wrong choice'); card(`try ${c.skill}`);
          pick(true); if (!/got it/.test($('.lsay').textContent)) note('right choice'); card(`tried ${c.skill}`);
        } else card('idea');
        if (i === all.length - 1) { if (!$('.ltip')) note('no line to remember'); tap('end'); } else tap('next');
      });
    });
    where = id; card('end'); if (app.querySelectorAll('.lparts .got').length !== parts.length || !$('[data-level="0"]')) note('not finished');
  }
  // The same words under a question in play.
  $('[data-level="0"]').click(); await later(); const box = $('#howbox');
  for (const y of Maths.YEARS) for (const t of y.topics) for (const skill of new Set(t.levels.flatMap((l) => Object.keys(l)))) { where = `${t.id} ${skill}`; seen.how++; box.innerHTML = ShortLessons.explain(t.id, skill, tidyMaths); if (!$('#how .howone li')) note('no explanation'); else look('explanation', '#how'); }
  return { bad: Object.keys(bad), long, seen };
};

(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch(), errors = []; let faults = 0;
  const open = async (width, height, at = '', scale = 1) => {
    const page = await (await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: scale })).newPage(); page.setDefaultTimeout(8000);
    page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.route('**/app.js', async (r) => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace("let S = { v: 2, view: 'home' };", "let S = { v: 2, view: 'home' }; window.state = () => S; setTimeout(() => { window.tidyMaths = maths; window.race = startRace; });") }); });
    await page.goto(url + at); await page.evaluate(() => document.fonts.ready); return page;
  };
  try {
    // Three sizes at a time: quicker, without swamping a small machine.
    for (let i = 0; i < SIZES.length; i += 3) await Promise.all(SIZES.slice(i, i + 3).map(async ([w, h]) => {
      const page = await open(w, h), r = await page.evaluate(playAll); faults += r.bad.length; await page.context().close();
      console.log([`${w}x${h}: ${r.seen.cards} cards and ${r.seen.how} explanations, ${r.bad.length} faults. Furthest below the screen: ${JSON.stringify(r.long)}`, ...r.bad.slice(0, 40).map((b) => '    ' + b)].join('\n'));
    }));
    // A child's way in and out.
    const p = await open(390, 844), hash = () => p.evaluate(() => location.hash), view = () => p.evaluate(() => state().view), n = (s) => p.locator(s).count();
    await p.click('[data-year="4"]'); await p.click('[data-topic="y4-area"]'); await p.click('.lesson'); await p.locator('.lparts').waitFor(); assert.equal(await hash(), '#/lesson/y4-area');
    await p.goBack(); await p.locator('.levels').waitFor(); assert.equal(await view(), 'picker');
    await p.goForward(); await p.locator('.lparts').waitFor(); await p.click('.top [data-topic]'); await p.locator('.levels').waitFor(); assert.equal(await hash(), '');
    await p.click('.lesson'); await p.locator('.lparts button').nth(1).click(); await p.click('[data-lesson=next]'); await p.click('[data-lesson=back]'); await p.click('[data-lesson=back]'); await p.locator('.lparts').waitFor(); assert.equal(await n('.lparts .got'), 0);
    // A link opened in the middle of a round asks first.
    await p.goto(url + '#/lesson/y4-area'); await p.click('.top [data-topic]'); await p.click('[data-level="0"]'); await p.locator('#track').waitFor(); await p.evaluate(() => { state().marks.push('star'); location.hash = '#/lesson/y1-add'; }); await p.locator('#ask[open]').waitFor(); await p.click('#askno'); assert.equal(await view(), 'play'); console.log('  ok  in from the badge, back, forward, and a round is not lost');
    const q = await open(390, 844, '#/lesson/y9-trig'); await q.locator('.lparts').waitFor(); assert.equal(await q.evaluate(() => JSON.stringify(localStorage).includes('y9-trig')), false); await q.goto(url + '#/lesson/nothing'); await q.reload(); await q.locator('.bands').waitFor(); console.log('  ok  a link opens its lesson, a wrong link opens the home page, and nothing is saved');

    // The explanation on a question. put gives the right answer, or a wrong one that was not tried yet.
    const put = (right) => p.evaluate((ok) => { const $$ = (s) => document.querySelectorAll(`#app ${s}`), s = state(), q = s.qs[s.i], v = ok ? q.answer : q.options ? q.options.find((o) => o !== q.answer && !s.wrong.includes(o)) : ['98765', '98764'][s.wrong.length]; if (q.options) return $$('.opts button')[q.options.indexOf(v)].click(); for (const c of String(v).replace(/,/g, '')) $$(`[data-key="${c}"]`)[0].click(); $$('[data-key=go]')[0].click(); }, right);
    const next = async () => { await p.click('[data-next]'); while (await n('.puzzle')) { if (await n('[data-brain=next]')) await p.click('[data-brain=next]'); else await p.locator('[data-pick]').first().click(); } };
    const play = async (year, topic, level) => { await p.goto('about:blank'); await p.goto(url); await p.click(`[data-year="${year}"]`); await p.click(`[data-topic="${topic}"]`); await p.click(`[data-level="${level}"]`); await p.locator('#track').waitFor(); };
    const own = () => p.evaluate(() => { const s = state(), q = s.qs[s.i], { e } = ShortLessons.find(q.topic || s.topic, q.skill), bare = (x) => x.replace(/[^\p{L}]/gu, ''); return bare(document.querySelector('#how h4').textContent) === bare(e[0].replace(/\^\{|\}/g, '')); }), state = (f) => p.evaluate(`(${f})(window.state())`);
    const kinds = { typed: 0, tapped: 0 };
    for (const [y, t, l] of [[1, 'y1-count', 0], [3, 'y3-time', 1], [4, 'y4-area', 1], [6, 'y6-ratio', 2], [9, 'y9-trig', 1]]) {
      await play(y, t, l);
      for (let i = 0; i < 3; i++) {
        const two = await state((s) => s.qs[s.i].options?.length === 2); kinds[(await state((s) => !!s.qs[s.i].options)) ? 'tapped' : 'typed']++;
        assert.equal(await n('#how'), 0); assert.equal(await n('.howto'), 1);
        if (!two) { await put(false); assert.equal(await n('#how'), 0, 'one wrong try is not enough'); }
        if (i === 1) { await put(true); assert.equal(await n('#how'), 0, 'right on the second try'); }
        else { await put(false); assert.equal(await n('#how'), 1, `${t}: two wrong tries open it`); assert(await own(), `${t}: it teaches this kind of question`); assert.equal(await n('[data-next]'), 1); const y = await p.evaluate(() => document.querySelector('#how').getBoundingClientRect().top); assert(y > 0 && y < 600, `${t}: it can be seen without scrolling (${y})`); }
        await next(); assert.equal(await p.locator('#detour[open]').count(), 0);
      }
    }
    assert(kinds.typed > 2 && kinds.tapped > 2, JSON.stringify(kinds));
    // The button: it opens and closes, it counts as a hint only before the first try, and nothing typed is lost.
    await play(7, 'y7-int', 0); await p.click('[data-key="1"]'); const was = await state((s) => JSON.stringify([s.i, s.entry, s.qs, s.marks])); await p.click('.howto'); assert.equal(await n('#how'), 1); assert.equal(await p.evaluate(() => document.activeElement.closest('#how') !== null), true); await p.click('.howto'); assert.equal(await n('#how'), 0);
    assert.equal(await state((s) => JSON.stringify([s.i, s.entry, s.qs, s.marks])), was); assert.deepEqual(await state((s) => s.usedHint), [0]); await p.click('[data-key=del]'); await put(true); await next();
    await put(false); await p.click('.howto'); assert.equal(await n('#how'), 1); assert.deepEqual(await state((s) => s.usedHint), [0], 'free after a wrong try'); await put(false); assert.equal(await n('#how'), 1); await p.click('.howto'); assert.equal(await n('#how'), 0); await next();
    // Two missed questions in a row: the explanation comes first, then the Smart Detour, never both at once. The detour has the explanation too.
    await put(false); await put(false); assert.equal(await n('#how'), 1); assert.equal(await p.locator('#detour[open]').count(), 0); await p.click('[data-next]'); await p.locator('#detour[open]').waitFor(); assert.equal(await n('#how'), 0); await p.click('[data-detour=go]'); await put(false); await put(false); assert.equal(await n('#how'), 1); assert(await own()); console.log('  ok  two wrong tries open the explanation, the button opens and closes it, and the Smart Detour still comes after');
    // The Pit Stop and the Daily Mix have questions from many topics.
    await p.goto('about:blank'); await p.goto(url + '#/daily-mix'); await p.click('[data-mix="year"][data-y="4"]'); await p.click('[data-mix=start]'); await p.locator('#track').waitFor(); assert.equal(await state((s) => s.qs.every((q) => ShortLessons.explains(q.topic, q.skill))), true); await put(false); if (!(await n('[data-next]'))) await put(false); assert.equal(await n('#how'), 1); assert(await own());
    await play(1, 'y1-count', 0); await p.evaluate(() => { const s = state(), t = Maths.YEARS[3].topics.find((x) => x.id === 'y4-area'); Object.assign(s, { pit: true, qs: Maths.makeRound(t, 1).slice(0, 2).map((q) => ({ ...q, topic: t.id, level: 1 })) }); document.querySelector('[data-hint]').click(); }); await put(false); if (!(await n('[data-next]'))) await put(false); assert.equal(await n('#how'), 1); assert(await own()); console.log('  ok  it works in the Daily Mix and in a round of questions from another topic, as the Pit Stop has');
    // A race has neither the button nor the explanation.
    await play(4, 'y4-area', 0); await p.evaluate(() => { state().race = { id: 'x', riders: [], question_seed: 1 }; document.querySelector('[data-hint]').click(); }); assert.equal(await n('.howto'), 0); await put(false); if (!(await n('[data-next]'))) await put(false); assert.equal(await n('#how'), 0); console.log('  ok  races have no explanation');
    if (OUT) { fs.mkdirSync(OUT, { recursive: true }); for (const [name, w, h] of [['phone', 390, 844], ['tablet', 820, 1180], ['computer', 1440, 900]]) for (const id of (process.argv[3] || 'y1-count,y4-area,y8-brackets').split(',')) {
      const s = await open(w, h, `#/lesson/${id}`, 2), shot = (n) => s.screenshot({ path: path.join(OUT, `${name}-${id}-${n}.png`), fullPage: true }); await s.locator('.lparts').waitFor(); await shot('1-parts'); await s.click('[data-lesson="part:0"]'); await shot('2-idea'); await s.click('[data-lesson=next]'); while (await s.locator('[data-lesson=step]').count()) await s.click('[data-lesson=step]'); await shot('3-example'); await s.click('[data-lesson=next]'); await shot('4-try');
      await s.click('.top [data-topic]'); await s.click('[data-level="1"]'); await s.locator('#track').waitFor(); await s.evaluate(() => { const $$ = (x) => document.querySelectorAll(`#app ${x}`); for (let k = 0; k < 2 && !$$('[data-next]').length; k++) { const { qs, i, wrong } = state(), q = qs[i]; if (q.options) $$('.opts button')[q.options.findIndex((o) => o !== q.answer && !wrong.includes(o))].click(); else { $$(`[data-key="${k + 1}"]`)[0].click(); $$('[data-key=go]')[0].click(); } } }); await shot('5-after-two-wrong-tries'); await s.context().close(); } }
    assert.deepEqual(errors, []);
  } catch (e) { console.error(e.message.slice(0, 1500), errors.slice(0, 5)); process.exitCode = 1; }
  console.log(`${faults} layout faults`); if (faults) process.exitCode = 1; await browser.close(); server.close();
})();
