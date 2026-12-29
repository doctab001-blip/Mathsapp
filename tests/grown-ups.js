// Opens For Grown-Ups in every state against a real local Supabase and checks that it always starts at the top, and that nothing is cut off.
// Needs Playwright and "npx supabase start". Run: node tests/grown-ups.js [folder for pictures]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), OUT = process.argv[2], bin = process.env.SUPABASE_BIN;
const env = JSON.parse(execFileSync(bin || 'npx', [...(bin ? [] : ['supabase']), 'status', '-o', 'json'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let accounts = true;
const server = http.createServer((q, r) => { const f = q.url.split('?')[0].replace(/^\/$/, '/index.html'); if (f === '/config.js') return r.writeHead(200, { 'content-type': 'text/javascript' }).end(`window.MathsConfig=${JSON.stringify(accounts ? { supabaseUrl: env.API_URL, supabaseKey: env.PUBLISHABLE_KEY } : {})}`); fs.readFile(path.join(root, path.normalize(f)), (e, d) => (e ? r.writeHead(f === '/favicon.ico' ? 204 : 404).end() : r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/plain' }).end(d))); });
const SIZES = { phone: [390, 844], small: [360, 640], tablet: [820, 1180], computer: [1440, 900] }, EMAIL = `grown-${Date.now().toString(36)}@example.com`, PASS = 'correct horse 9';

(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch(), faults = [], errors = [];
  const made = await fetch(`${env.API_URL}/auth/v1/admin/users`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: env.SERVICE_ROLE_KEY, authorization: `Bearer ${env.SERVICE_ROLE_KEY}` }, body: JSON.stringify({ email: EMAIL, password: PASS, email_confirm: true }) }); assert(made.ok, await made.text());
  const visit = async (size) => { const [width, height] = SIZES[size], p = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, reducedMotion: 'reduce' })).newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => errors.push(e.message)); await p.goto(url); return p; };
  const grown = (p) => p.locator('.hometop [data-grown]').click(), shut = (p) => p.locator('#grownclose').click();
  // The title is on screen, nothing has scrolled, and nothing is too small or cut off.
  const check = async (p, what, size) => {
    await p.waitForTimeout(500);
    for (const f of await p.evaluate(() => {
      const d = document.getElementById('grown'), bad = [], t = document.getElementById('growntitle').getBoundingClientRect(), s = [d, ...d.querySelectorAll('*')].filter((e) => e.scrollTop > 0);
      if (s.length) bad.push(`starts ${Math.round(s[0].scrollTop)} px down`); if (t.top < 0 || t.bottom > innerHeight) bad.push('the title is off screen'); if (document.activeElement?.id !== 'growntitle') bad.push(`focus is on ${document.activeElement?.textContent.trim().slice(0, 20)}`);
      if (d.scrollWidth > d.clientWidth + 1) bad.push('scrolls sideways');
      for (const b of d.querySelectorAll('button,summary,select,input:not([type=checkbox],[type=hidden])')) { if (!b.offsetParent) continue; const r = b.getBoundingClientRect(), n = (b.textContent || b.name).trim().slice(0, 24); if (r.height < 43.5 || r.width < 43.5) bad.push(`small "${n}" ${Math.round(r.width)}x${Math.round(r.height)}`); if (b.scrollWidth > b.clientWidth + 1 && b.tagName === 'BUTTON') bad.push(`cut off "${n}"`); if (r.left < -0.5 || r.right > innerWidth + 0.5) bad.push(`off screen "${n}"`); }
      return bad;
    })) faults.push(`${what}, ${size}: ${f}`);
    if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await p.screenshot({ path: path.join(OUT, `${what}-${size}.png`) }); }
  };
  const one = async (size) => {
    const p = await visit(size); await p.locator('.invite').waitFor(); await grown(p); await check(p, 'signed-out', size); await shut(p);
    await p.locator('.invite [data-acc=up]').click(); await p.locator('#accounts [data-acc=in]').click(); await p.fill('[name=email]', EMAIL); await p.fill('[name=password]', PASS); await p.locator('[data-form=in] .btn').click(); await p.locator('.who').waitFor();
    // Just signed in: the settings are open already.
    await grown(p); await p.locator('.mykids').waitFor(); await p.locator('[data-rdform=reward]').waitFor(); await check(p, 'signed-in', size);
    // A change low down must not move the page.
    await p.locator('[data-pref=preferred_hour]').scrollIntoViewIfNeeded(); const y = () => p.evaluate(() => Math.round(document.querySelector('[data-pref=preferred_hour]').getBoundingClientRect().top)), was = await y(); await p.selectOption('[data-pref=preferred_hour]', size === 'phone' ? '17' : '18'); await p.waitForTimeout(700); const now = await y(); if (Math.abs(now - was) > 60) faults.push(`changing the hour, ${size}: the page moves ${now - was} px`);
    if (OUT) { await p.evaluate(() => { const d = document.getElementById('grown'); for (const e of [d, ...d.querySelectorAll('*')]) if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) e.scrollTop = 1e6; }); await p.waitForTimeout(200); await p.screenshot({ path: path.join(OUT, `end-${size}.png`) }); }
    if (OUT) { await p.evaluate(() => document.querySelector('#riderset').scrollIntoView()); await p.waitForTimeout(200); await p.screenshot({ path: path.join(OUT, `rewards-${size}.png`) }); }
    // After a reload it asks for the password first.
    await p.reload(); await p.locator('.who').waitFor(); await grown(p); await p.locator('[data-acc=unlock]').waitFor(); await check(p, 'locked', size); await p.locator('[data-acc=unlock]').click(); await p.fill('[data-form=gate] [name=password]', PASS); await p.locator('[data-form=gate] .btn').click(); await p.locator('[data-rdform=reward]').waitFor(); await check(p, 'unlocked', size);
    await p.locator('#privacyopen').click(); await p.waitForTimeout(300); const down = await p.evaluate(() => document.getElementById('privacy').scrollTop); if (down) faults.push(`privacy policy, ${size}: starts ${down} px down`); await p.locator('#privacyclose').click();
    if (OUT) { for (const x of await p.locator('#grown summary').all()) await x.click(); await p.waitForTimeout(200); await p.screenshot({ path: path.join(OUT, `how-${size}.png`) }); }
    await shut(p); await grown(p); await p.locator('[data-rdform=reward]').waitFor(); await check(p, 'opened-again', size); await p.context().close();
  };
  try {
    // The first size adds the child, so it goes before the others.
    const p = await visit('phone'); await p.locator('.invite [data-acc=up]').click(); await p.locator('#accounts [data-acc=in]').click(); await p.fill('[name=email]', EMAIL); await p.fill('[name=password]', PASS); await p.locator('[data-form=in] .btn').click();
    for (const [name, year] of [['Sam', '4'], ['Lily', '7']]) { if (name === 'Lily') { await p.locator('.who').click(); await p.locator('[data-acc=add]').click(); } await p.fill('[data-form=kid] [name=name]', name); await p.selectOption('[data-form=kid] [name=year]', year); await p.locator('[data-form=kid] .btn').click(); await p.locator('.who', { hasText: name }).waitFor(); } await p.context().close();
    await Promise.all(Object.keys(SIZES).map(one));
    accounts = false; const g = await visit('phone'); await grown(g); await check(g, 'no-accounts', 'phone'); await g.locator('#wipe').click(); await g.locator('#wipe', { hasText: 'Yes, clear everything' }).click(); await g.getByText('All progress is cleared.').waitFor();
  } finally { await browser.close(); server.close(); }
  console.log(faults.length ? faults.join('\n') : 'ok: For Grown-Ups starts at the top in every state and size'); assert.deepEqual(errors, []); process.exitCode = faults.length ? 1 : 0;
})().catch((e) => { console.error(e); process.exit(1); });
