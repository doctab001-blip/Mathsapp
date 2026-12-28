// Looks at the home page's pills and Quick Launch in a real browser, with the pretend server from demo/, on phones, tablets and computers.
// Needs Playwright. Run: node tests/home.js [folder for pictures]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..'), OUT = process.argv[2], TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const SIZES = [[320, 640], [360, 640], [390, 844], [640, 900], [744, 1133], [820, 1180], [1032, 1376], [1080, 810], [1280, 720], [1440, 900], [1920, 1080]];
// The pretend server knows no riders, so League, Races and Rewards get just enough of one here.
const rider = `(() => { const old = MathsConfig.cloud; MathsConfig.cloud = async () => Object.assign(await old(), { rider: async () => ({ year_level: 4, total_stars: 0 }) }); })();`;
const config = fs.readFileSync(path.join(root, 'demo/demo-cloud.js'), 'utf8').replace(/  addEventListener\('DOMContentLoaded'.*\n/, '') + rider;
const server = http.createServer((q, r) => { const f = q.url.split('?')[0].replace(/^\/$/, '/index.html'); if (f === '/config.js') return r.writeHead(200, { 'content-type': 'text/javascript' }).end(config); fs.readFile(path.join(root, path.normalize(f)), (e, d) => (e ? r.writeHead(f === '/favicon.ico' ? 204 : 404).end() : r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/plain' }).end(d))); });
// mathsride.com serves only what .vercelignore lists, and the phone apps only what store/make-www.js lists. A file missing there leaves a blank page.
const files = [...fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/<(?:script src|link rel="stylesheet" href)="([^"]+)"/g)].map((m) => m[1].split('/')[0]), site = fs.readFileSync(path.join(root, '.vercelignore'), 'utf8').split('\n'), apps = fs.readFileSync(path.join(root, 'store/make-www.js'), 'utf8');
assert.deepEqual(files.filter((f) => !site.includes(`!/${f}`)), [], 'missing from .vercelignore'); assert.deepEqual(files.filter((f) => !apps.includes(`'${f}'`)), [], 'missing from store/make-www.js');
const ALL = ['Trainer', 'StartingCheck', 'DailyMix', 'SatsPrep', 'ShortLessons'];

const look = () => {
  const bad = [], app = document.getElementById('app'); if (document.documentElement.scrollWidth > innerWidth) bad.push('sideways scroll');
  const seen = [...app.querySelectorAll('button,.top .chip,.logo img,.quick h2')].filter((e) => e.offsetParent), box = seen.map((e) => e.getBoundingClientRect()), name = (e) => e.textContent.trim().slice(0, 24) || e.tagName;
  seen.forEach((e, i) => {
    const r = box[i]; if (e.tagName === 'BUTTON' && (r.width < 43.5 || r.height < 43.5)) bad.push(`small "${name(e)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
    if (!e.matches('.bell') && e.scrollWidth > e.clientWidth + 1) bad.push(`cut off "${name(e)}"`); if (r.left < -0.5 || r.right > innerWidth + 0.5) bad.push(`off screen "${name(e)}"`);
    box.forEach((b, j) => { if (i < j && r.left < b.right - 1 && b.left < r.right - 1 && r.top < b.bottom - 1 && b.top < r.bottom - 1) bad.push(`"${name(e)}" touches "${name(seen[j])}"`); });
  });
  // The pills: how many in each row.
  const rows = {}; app.querySelectorAll('.hubbar .chip').forEach((e) => { const y = Math.round(e.getBoundingClientRect().top); rows[y] = (rows[y] || 0) + 1; });
  return { bad, rows: Object.values(rows).join('+'), years: Math.round(app.querySelector('.bands')?.getBoundingClientRect().top + scrollY) };
};

(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch(), errors = []; let faults = 0;
  const open = async (width, height, { pages = ALL, ios = false, out = false } = {}) => {
    const page = await (await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: OUT ? 2 : 1 })).newPage(); page.setDefaultTimeout(8000);
    page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.addInitScript(({ pages, ios, out }) => {
      let n = 0; crypto.randomUUID = () => `id-${n++}`; // The same children after a reload.
      for (const p of pages) window[p] = { has: () => true }; // Pages that are already part of the app replace these.
      if (ios) window.Capacitor = { getPlatform: () => 'ios' };
      let c; Object.defineProperty(window, 'MathsConfig', { get: () => c, set: (v) => { c = { ...v, iphoneRaces: false }; if (out) { const old = v.cloud; c.cloud = async () => Object.assign(await old(), { watch(f) { f(null); } }); } } });
    }, { pages, ios, out });
    await page.goto(url); await page.evaluate(() => document.fonts.ready); await page.locator(out ? '.invite' : '.hubbar [data-hub=rewards]').waitFor(); return page;
  };
  try {
    await Promise.all(SIZES.map(async ([w, h]) => { for (const [name, more] of [['all', {}], ['no-races', { ios: true }], ['now', { pages: [] }], ['signed-out', { out: true }]]) {
      const page = await open(w, h, more), r = await page.evaluate(look); faults += r.bad.length; console.log(`${w}x${h} ${name}: pills ${r.rows || 'none'}, years start at ${r.years}${r.bad.map((b) => `\n    ${b}`).join('')}`);
      if (OUT) await page.screenshot({ path: path.join(OUT, `${w}-${name}.png`) }); await page.context().close();
    } }));
    const n = (p, s) => p.locator(s).count(), now = await open(390, 844, { pages: [] });
    const has = await now.evaluate((all) => all.filter((p) => window[p]), ALL), GO = { Trainer: ['#/trainer', '#/trainer/check?calm=0'], StartingCheck: ['#/starting-check'], DailyMix: ['#/daily-mix'], SatsPrep: ['#/sats'], ShortLessons: [] };
    assert.deepEqual((await now.locator('[data-go]').evaluateAll((all) => all.map((b) => b.dataset.go))).sort(), has.flatMap((p) => GO[p]).sort()); console.log(`  ok  only pages that exist have a button: ${has.join(', ') || 'none yet'}`);
    const p = await open(390, 844), at = () => p.evaluate(() => location.hash), home = async () => { await p.goto('about:blank'); await p.goto(url); await p.locator('.hubbar [data-hub=rewards]').waitFor(); };
    // The address the button sets, noted before the page it opens changes it.
    const opens = async (to) => { await p.evaluate(() => { window.went = null; addEventListener('hashchange', (e) => { window.went ??= new URL(e.newURL).hash; }, { capture: true }); }); await p.locator(`[data-go="${to}"]`).click(); await p.waitForFunction(() => window.went); assert.equal(await p.evaluate(() => window.went), to); await home(); };
    assert.equal(await n(p, '.hubbar button'), 5); assert.equal(await n(await open(390, 844, { ios: true }), '.hubbar button'), 4);
    for (const to of ['#/starting-check', '#/trainer', '#/sats', '#/daily-mix', '#/trainer/check?calm=0']) await opens(to);
    await p.locator('[data-calm]').click(); assert.equal(await p.locator('[data-calm]').getAttribute('aria-checked'), 'true'); await p.locator('.mtc small', { hasText: 'no timer' }).waitFor(); await opens('#/trainer/check?calm=1');
    await p.locator('[data-calm][aria-checked=true]').waitFor(); console.log('  ok  each button opens its address, and Calm Mode is remembered');
    await p.locator('[data-year="4"]').click(); assert.equal(await n(p, '.lesson'), 0); await p.locator('[data-topic="y4-tables"]').click(); const r = await p.evaluate(look); faults += r.bad.length; r.bad.forEach((b) => console.log('    ' + b)); if (OUT) await p.screenshot({ path: path.join(OUT, 'lesson.png') });
    await p.locator('.lesson').click(); assert.equal(await at(), '#/lesson/y4-tables'); console.log('  ok  Short Lesson shows inside a topic only');
    assert.deepEqual(errors, []);
  } catch (e) { console.error(e.message.slice(0, 1200), errors); process.exitCode = 1; }
  console.log(`${faults} layout faults`); if (faults) process.exitCode = 1; await browser.close(); server.close();
})();
