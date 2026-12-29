// Opens the admin console in WebKit, the engine inside Safari, and measures where things are on every page: right after signing in, after moving between pages,
// and after a reload. Playwright's Chromium does not show Safari's faults. Needs "npx supabase start", and on Ubuntu: apt install webkit2gtk-driver xvfb.
// Run: xvfb-run -s "-screen 0 2200x1400x24" node tests/admin-safari.js [folder for pictures]
const { spawn, execFileSync } = require('child_process'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..'), OUT = process.argv[2], DB = 'postgresql://postgres:postgres@127.0.0.1:55322/postgres', bin = process.env.SUPABASE_BIN, PASS = 'correct horse 9', email = `safari-${Date.now().toString(36)}@example.com`;
const env = JSON.parse(execFileSync(bin || 'npx', [...(bin ? [] : ['supabase']), 'status', '-o', 'json'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })), sql = (q) => execFileSync('psql', [DB, '-qtAX', '-v', 'ON_ERROR_STOP=1', '-c', q], { encoding: 'utf8' }).trim();
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png' }, SIZES = [[2000, 1200], [1440, 900], [1000, 800], [600, 800]], wait = (ms) => new Promise((r) => setTimeout(r, ms));
const HEADERS = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8')).headers.find((h) => h.source === '/admin(.*)').headers.map((h) => [h.key, h.value.replace(/https:\/\/\w+\.supabase\.co/, env.API_URL)]));
const PORT = 4460, api = async (method, at, body) => { const r = await (await fetch(`http://127.0.0.1:${PORT}${at}`, { method, body: body && JSON.stringify(body) })).json(); if (r.value?.error) throw new Error(r.value.message || r.value.error); return r.value; };

(async () => {
  const server = http.createServer((q, r) => {
    const f = q.url.split('?')[0].replace(/^\/admin(\/[a-z]+)?$/, '/admin/index.html');
    if (f === '/config.js') return r.writeHead(200, { 'content-type': 'text/javascript' }).end(`window.MathsConfig=${JSON.stringify({ supabaseUrl: env.API_URL, supabaseKey: env.PUBLISHABLE_KEY })}`);
    fs.readFile(path.join(root, path.normalize(f)), (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/plain', ...(f.startsWith('/admin') ? HEADERS : {}) }).end(d)));
  });
  // Safari on a Mac kept a :has() rule after its element was gone, so the menu filled the window. This WebKit does not do that, so the rule itself is checked.
  assert(!/:has\(/.test(fs.readFileSync(path.join(root, 'admin/admin.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')), 'admin.css uses :has()');
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${server.address().port}`, admin = { apikey: env.SECRET_KEY, authorization: `Bearer ${env.SECRET_KEY}`, 'content-type': 'application/json' };
  const { id } = await (await fetch(`${env.API_URL}/auth/v1/admin/users`, { method: 'POST', headers: admin, body: JSON.stringify({ email, password: PASS, email_confirm: true }) })).json(); sql(`insert into admin_users (user_id, role) values ('${id}', 'super_admin')`);
  for (let i = 0; i < 4; i++) sql(`insert into learner_profiles (parent_id, display_name, year_group, on_leaderboard) values ('${id}', 'Kid${'abcd'[i]}', 4, true)`);
  const driver = spawn('WebKitWebDriver', [`--port=${PORT}`], { stdio: 'ignore' }), faults = []; let s, n = 0;
  try {
    for (let i = 0; ; i++) try { await api('GET', '/status'); break; } catch (e) { if (i > 30) throw e; await wait(200); }
    const made = await api('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: process.env.MINIBROWSER || '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } }); s = `/session/${made.sessionId}`;
    const run = (script, ...args) => api('POST', `${s}/execute/sync`, { script, args }), until = async (script, ...args) => { for (let i = 0; i < 80; i++) { if (await run(`return !!(${script})`, ...args)) return; await wait(100); } throw new Error('waited too long for ' + script); };
    const look = async (name) => {
      for (const [width, height] of SIZES) {
        await api('POST', `${s}/window/rect`, { width, height }); await wait(150);
        const bad = await run(`const bad = [], wide = innerWidth > 860, box = (q) => document.querySelector(q).getBoundingClientRect(); scrollTo(0, 0); const side = box('.side'), main = box('#main'), h = box('#main h1');
          if (wide && Math.round(side.width) !== 236) bad.push('menu is ' + Math.round(side.width) + ' wide'); if (wide && main.left < side.right - 1) bad.push('page lies under the menu'); if (!wide && main.top < side.bottom - 1) bad.push('page lies under the menu');
          if (h.top > innerHeight / 2) bad.push('heading starts at ' + Math.round(h.top)); if (document.documentElement.scrollWidth > innerWidth) bad.push('sideways scroll');
          scrollTo(0, 400); if (wide) { const a = box('.side'); for (const c of document.querySelectorAll('.card,.kpi')) if (c.getBoundingClientRect().left < a.right) { bad.push('cards lie on the menu after scrolling'); break; } } scrollTo(0, 0); return bad;`);
        for (const b of bad) faults.push(`${name} ${width}: ${b}`); n++;
        if (OUT && width >= 1440) { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, `${name.replace(/\W+/g, '-')}-${width}.png`), Buffer.from(await api('GET', `${s}/screenshot`), 'base64')); }
      }
    };
    await api('POST', `${s}/url`, { url: `${url}/admin` }); await until(`document.querySelector('[data-signin]')`);
    const card = await run(`const c = document.querySelector('.signin .card').getBoundingClientRect(); return Math.abs(c.left + c.width / 2 - innerWidth / 2)`); if (card > 2) faults.push('the sign-in is not in the middle');
    const el = async (q) => Object.values(await api('POST', `${s}/element`, { using: 'css selector', value: q }))[0];
    await api('POST', `${s}/element/${await el('[name=email]')}/value`, { text: email }); await api('POST', `${s}/element/${await el('[name=password]')}/value`, { text: PASS + '\uE007' }); await until(`document.querySelector('#main h1')`); await look('signed in');
    const names = await run(`return [...document.querySelectorAll('.side nav a')].map((a) => a.textContent)`); assert.equal(names.length, 7);
    for (const name of names) { await run(`[...document.querySelectorAll('.side nav a')].find((a) => a.textContent === arguments[0]).click()`, name); await until(`document.querySelector('#main h1') && document.querySelector('[aria-current=page]').textContent === arguments[0]`, name); await look(name); }
    await api('POST', `${s}/url`, { url: `${url}/admin/leaderboard` }); await until(`document.querySelector('#main h1')`); await look('after a reload');
    // The dialogs: a normal one, and the wide one for an audit line.
    await run(`document.querySelector('[data-do=xp]').click()`); await wait(200); const d = await run(`const r = document.querySelector('#ask').getBoundingClientRect(); return [r.width, r.left + r.width / 2 - innerWidth / 2]`); if (d[0] > 561 || Math.abs(d[1]) > 2) faults.push(`the dialog is ${d}`); await run(`document.querySelector('[data-no]').click()`);
    await run(`document.querySelector('[data-out]').click()`); await until(`document.querySelector('[data-signin]')`);
  } finally { if (s) await api('DELETE', s).catch(() => {}); driver.kill(); server.close(); await fetch(`${env.API_URL}/auth/v1/admin/users/${id}`, { method: 'DELETE', headers: admin }); }
  assert.deepEqual(faults, []); console.log(`All good: ${n} looks in WebKit.`);
})().catch((e) => { console.error(e); process.exit(1); });
