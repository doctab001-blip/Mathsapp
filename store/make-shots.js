// Takes the store screenshots from the real game and draws the Google Play banner.
// Needs Playwright. Run: node store/make-shots.js [output folder]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(__dirname, 'shots');
const url = 'file://' + path.join(root, 'index.html'), NAME = JSON.parse(fs.readFileSync(path.join(root, 'capacitor.config.json'))).appName;
// Name, screen in points, pixels per point, and the scenes to take (all of them when left out).
// Google Play takes 9:16 for phones and tablets. For foldables it wants 1:1 and 4:3 unfolded, and 10:16 folded.
// Apple needs the medium iPhone (1206 x 2622). The large one is optional.
const SIZES = [['iphone', 402, 874, 3], ['iphone-large', 440, 956, 3], ['ipad', 1032, 1376, 2], ['android-phone', 432, 768, 2.5], ['android-tablet', 720, 1280, 2],
  ['foldable-open-square', 840, 840, 2, [1, 2, 3]], ['foldable-open-wide', 1024, 768, 2, [1, 2, 8]], ['foldable-closed', 440, 704, 2.5, [1, 4]]];
const SCENES = [
  { say: 'A buddy for every stage' },
  { say: '10 topics for every year', year: 4 },
  { say: 'Hop along and win stars', year: 2, topic: 'y2-tables', level: 0, skill: 'Times tables with rows', skip: 3, right: true },
  { say: 'Hints, one step at a time', year: 4, topic: 'y4-area', level: 1, skill: 'Add Rectangle A and B', skip: 5, hint: true },
  { say: 'Algebra and graphs too', year: 8, topic: 'y8-graphs', level: 0, skip: 6, visual: 'plane' },
  { say: 'Stuck? Take an easier detour', year: 5, topic: 'y5-frac', level: 1, skip: 3, miss: 2 },
  { say: 'A short lesson for every topic', go: '#/lesson/y3-time' },
  { say: 'A cheer after every round', year: 5, topic: 'y5-frac', level: 0, all: true },
];
(async () => {
  const browser = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  await Promise.all(SIZES.map(async ([name, w, h, k, only]) => {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: k, reducedMotion: 'reduce' }), frame = await context.newPage();
    await frame.goto(url); await frame.evaluate(() => document.fonts.ready);
    for (const [i, s] of SCENES.entries()) {
      if (only && !only.includes(i + 1)) continue;
      const top = Math.round(h * 0.13), side = Math.round(w * 0.055), page = await browser.newPage({ viewport: { width: w - 2 * side, height: h - top }, deviceScaleFactor: k, reducedMotion: 'reduce' });
      await page.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.MathsConfig = {};' })); // Accounts off: no sign-up prompt in the pictures, and the live accounts are never touched.
      await page.addInitScript(() => { window.claude = { hot: { snapshot: (f) => { window.state = f; }, data: null } }; });
      await page.goto(url);
      await page.evaluate(() => { let n = 5; const luck = () => (n = (n * 16807) % 2147483647) / 2147483647; Math.random = luck; for (const y of Maths.YEARS) y.topics.slice(0, 7).forEach((t) => [0, 1, 2].forEach((l) => { if (luck() < 0.75 - l * 0.25) { Progress.finished(t.id, l, 1 + Math.ceil(luck() * 2), 80); Object.keys(t.levels[l]).forEach((k) => { for (let j = 0; j < 9; j++) Progress.answered(t.id, k, luck() < 0.85); }); } })); });
      await page.reload();
      await page.evaluate(async (s) => {
        const $ = (q) => document.querySelector(q);
        if (s.go) { location.hash = s.go; await new Promise((ok) => setTimeout(ok, 500)); }
        if (s.year) $(`[data-year="${s.year}"]`).click();
        if (s.topic) $(`[data-topic="${s.topic}"]`).click();
        if (s.level !== undefined) {
          const wanted = (q) => q.visual?.rows !== 1 && (!s.skill || q.skill === s.skill) && (!s.visual || q.visual?.t === s.visual);
          for (let tries = 0; tries < 50; tries++) { $(`[data-level="${s.level}"]`).click(); if (state().qs.some(wanted)) break; $('[data-topics]').click(); $(`[data-topic="${s.topic}"]`).click(); }
          const S = state(), at = S.qs.findIndex(wanted), put = () => { const q = S.qs[S.i]; if (q.options) document.querySelectorAll('.opts button')[q.options.indexOf(q.answer)].click(); else { for (const c of q.answer.replace(/,/g, '')) $(`[data-key="${c}"]`).click(); $('[data-key=go]').click(); } };
          const past = () => { while ($('.puzzle')) $('[data-brain=next]') ? $('[data-brain=next]').click() : $('[data-pick]').click(); };
          if (!s.all) [S.qs[at], S.qs[s.skip]] = [S.qs[s.skip], S.qs[at]];
          for (let j = 0; j < (s.all ? S.qs.length : s.skip); j++) { put(); $('[data-next]').click(); past(); }
          for (let j = 0; j < (s.miss || 0); j++) { const q = state().qs[state().i], bad = q.options ? q.options.filter((o) => o !== q.answer) : ['98765', '98764']; for (const v of bad.slice(0, 2)) { if ($('[data-next]')) break; if (q.options) document.querySelectorAll('.opts button')[q.options.indexOf(v)].click(); else { for (const c of v) $(`[data-key="${c}"]`).click(); $('[data-key=go]').click(); } } $('[data-next]').click(); past(); }
          if (s.right) put();
          if (s.hint) $('[data-hint]').click();
        }
        document.activeElement?.blur(); scrollTo(0, 0);
        await document.fonts.ready;
      }, s);
      await page.waitForTimeout(300);
      const shot = (await page.screenshot()).toString('base64'); await page.close();
      await frame.evaluate(({ say, shot, top, side, tint, size }) => { document.body.innerHTML = `<div style="position:fixed;inset:0;background:${tint}"><div style="height:${top}px;display:grid;place-items:center;text-align:center;font:600 ${size}px/1.1 Fredoka;color:#1D3461">${say}</div><img src="data:image/png;base64,${shot}" style="display:block;width:calc(100% - ${2 * side}px);margin:0 ${side}px;border-radius:${side * 1.3}px ${side * 1.3}px 0 0;box-shadow:0 10px 40px #1d346133"></div>`; return document.querySelector('img').decode(); }, { say: s.say, shot, top, side, tint: ['#FFD98A', '#BFE3DB', '#CFE3F9', '#F9D3DC', '#DAD0F5', '#D3EFDC', '#CFE3F9', '#FFD98A'][i], size: Math.round(Math.min(w * 0.076, h * 0.045)) });
      await frame.screenshot({ path: path.join(OUT, `${name}-${i + 1}.png`) });
    }
  }));
  const page = await browser.newPage({ viewport: { width: 1024, height: 500 } }); await page.goto(url);
  await page.evaluate((name) => { document.body.innerHTML = `<div style="position:fixed;inset:0;background:linear-gradient(120deg,#FFF3CF,#CDEBE4);display:flex;align-items:center;justify-content:center;gap:22px"><div style="display:flex;align-items:flex-end">${['frog', 'fox', 'owl'].map((b) => `<img src="mascots/${b}.webp" style="height:${b === 'frog' ? 250 : 208}px;margin:0 -8px">`).join('')}</div><div style="font:600 58px/1.05 Fredoka;color:#1D3461;white-space:nowrap"><img src="brand/mathsride.webp" alt="${name}" style="width:360px;display:block"><p style="font:700 28px/1.3 Nunito;margin-top:12px;text-align:center">Maths for Years 1 to 9</p></div></div>`; return Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]); }, NAME);
  await page.screenshot({ path: path.join(OUT, 'google-play-banner.png') });
  await browser.close();
})();
