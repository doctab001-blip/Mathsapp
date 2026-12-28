// Checks Android's Back button in the phone app, with the device's own parts replaced by pretend ones.
// Needs Playwright. Run: node tests/native-back.js
const { chromium } = require('playwright'), path = require('path'), assert = require('assert'), root = path.join(__dirname, '..');

(async () => {
  const browser = await chromium.launch(), errors = [], step = (s) => console.log('  ok  ' + s);
  try {
    const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })).newPage(); p.setDefaultTimeout(6000); p.on('pageerror', (e) => errors.push(e.message));
    await p.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.MathsConfig = {};' }));
    await p.addInitScript(() => {
      window.claude = { hot: { snapshot: (f) => { window.state = f; }, data: null } }; window.leftApp = 0;
      const none = async () => ({ value: null }), App = { addListener: (name, f) => { window.androidBack = f; }, minimizeApp: () => { window.leftApp++; } };
      window.capacitorExports = { registerPlugin: (name) => (name === 'App' ? App : { stop: none, speak: none, set: none, get: none }) };
    });
    await p.goto('file://' + path.join(root, 'index.html')); await p.addScriptTag({ path: path.join(root, 'store/native.js') });
    const back = () => p.evaluate(() => androidBack()), tap = (s) => p.locator(s).first().click(), closed = () => p.evaluate(() => window.leftApp);
    const at = (view) => p.waitForFunction((v) => state().view === v, view).catch(async () => assert.fail(`wanted ${view}, got ${await p.evaluate(() => state().view)}`));

    await tap('[data-year="4"]'); await at('topics'); await tap('[data-topic="y4-area"]'); await at('picker'); await tap('[data-go^="#/lesson/"]'); await at('lesson');
    await back(); await at('picker'); await back(); await at('topics'); await back(); await at('home'); assert.equal(await closed(), 0); step('Back goes one screen at a time, also from a Short Lesson');
    await back(); assert.equal(await closed(), 1); step('Back on the home page leaves the app');

    for (const [go, view] of [['#/trainer', 'trainer'], ['#/sats', 'sats'], ['#/starting-check', 'check'], ['#/daily-mix', 'mix']]) { await tap(`[data-go="${go}"]`); await at(view); await back(); await at('home'); }
    assert.equal(await closed(), 1); step('Back works on the other new pages');

    await tap('[data-year="4"]'); await tap('[data-topic="y4-area"]'); await tap('[data-level="0"]'); await at('play');
    await p.evaluate(() => { const q = state().qs[0], $ = (s) => document.querySelector(s); if (q.options) document.querySelectorAll('.opts button')[q.options.indexOf(q.answer)].click(); else { for (const c of q.answer.replace(/,/g, '')) $(`[data-key="${c}"]`).click(); $('[data-key="go"]').click(); } });
    await p.waitForFunction(() => state().marks.length === 1);
    await back(); await p.locator('#ask[open]').waitFor(); await back(); assert.equal(await p.locator('#ask[open]').count(), 0); await at('play'); step('Back in a round asks first, and a second Back carries on with the round');
    await back(); await tap('#askyes'); await at('picker'); assert.equal(await closed(), 1); step('Saying yes goes back to the topic');
    assert.deepEqual(errors, []); console.log('all good');
  } catch (e) { console.error(e.message.slice(0, 900), errors); process.exitCode = 1; }
  await browser.close();
})();
