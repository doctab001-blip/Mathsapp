// Puts the console together: the sign-in page, the menu, the addresses (/admin/users and so on) and the clicks.
(function () {
  const { $, esc, say } = UI, { pages, act, forms } = Pages, root = $('#console');
  const at = () => location.pathname.replace(/^\/admin\/?/, '').replace(/\/$/, ''), query = () => Object.fromEntries(new URLSearchParams(location.search));
  const address = (page, q = {}) => { const s = new URLSearchParams(Object.entries(q).filter(([, v]) => v !== '' && v != null)).toString(); return `/admin${page && `/${page}`}${s && `?${s}`}`; };
  let turn = 0;

  const signIn = () => {
    root.className = '';
    document.title = 'Sign in · MathsRide';
    root.innerHTML = `<main class="signin"><form class="card" data-signin><img src="/brand/mathsride.webp" width="240" height="75" alt="MathsRide"><h1 tabindex="-1">Sign in</h1><label>Email<input name="email" type="email" autocomplete="username" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><p class="oops" role="alert"></p><button class="btn">Sign in</button><a href="/">Back to MathsRide</a></form></main>`;
    $('input').focus();
  };
  const frame = (now) => { root.className = 'in'; root.innerHTML = `<a class="skip" href="#main">Skip to the page</a><aside class="side"><a class="logo" href="/admin" data-link><img src="/brand/mathsride.webp" width="180" height="56" alt="MathsRide"></a><nav aria-label="Console">${Object.entries(pages).filter(([, p]) => p.may()).map(([k, p]) => `<a href="${address(k)}" data-link ${k === now ? 'aria-current="page"' : ''}>${p.name}</a>`).join('')}</nav><div class="me"><b>${Guard.ROLES[Guard.me.role]}</b><small>${esc(Guard.me.email)}</small><button type="button" class="btn quiet small" data-out>Sign out</button></div></aside><main id="main" tabindex="-1"><p class="note">Loading…</p></main>`; };

  const show = async (focus = true) => {
    const mine = ++turn; let me;
    try { me = await Guard.check(); } catch (e) { root.className = ''; root.innerHTML = `<main class="signin"><div class="card"><p>${esc(Guard.explain(e))}</p><button type="button" class="btn" data-again>Try again</button></div></main>`; return; }
    if (mine !== turn) return;
    if (!me) { if (at() !== 'login') history.replaceState(null, '', '/admin/login'); return signIn(); }
    let page = at(); if (!pages[page]?.may()) { page = ''; history.replaceState(null, '', '/admin'); }
    document.title = `${pages[page].name} · MathsRide`;
    if (focus || !$('#main')) frame(page);
    try { const q = query(), data = await pages[page].load(q); if (mine !== turn) return; const y = scrollY; $('#main').innerHTML = pages[page].draw(data, q); if (focus) { scrollTo(0, 0); $('h1')?.focus({ preventScroll: true }); } else scrollTo(0, y); }
    catch (e) { if (mine === turn) { console.warn(e); $('#main').innerHTML = `<p class="oops">${esc(Guard.explain(e))}</p><button type="button" class="btn" data-again>Try again</button>`; } }
  };
  const go = (url) => { history.pushState(null, '', url); show(); };
  // A filter changes one part of the address and starts again at the first page.
  const set = (key, value) => { const q = { ...query(), [key]: value }; if (key !== 'offset') delete q.offset; if (key !== 'before') delete q.before; if (key === 'view') { delete q.status; } history.pushState(null, '', address(at(), q)); show(false).then(() => $(`[data-set="${key}"][data-value="${CSS.escape(value)}"],[data-pick="${key}"]`)?.focus()); };

  document.addEventListener('click', async (e) => {
    const link = e.target.closest('a[data-link]'); if (link) { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); return go(link.href); }
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if ('out' in d) return Guard.leave(); if ('again' in d) return show();
    if (d.set) return set(d.set, d.value);
    if (d.do && (await act[d.do](d, b)) === true) { say('Done.'); show(false); }
  });
  document.addEventListener('change', (e) => { const k = e.target.dataset?.pick; if (k) set(k, e.target.value); });
  document.addEventListener('submit', async (e) => {
    const f = e.target; if (f.closest('dialog')) return; e.preventDefault(); const go1 = $('button.btn', f), oops = $('.oops', f) || $('.oops', f.parentElement), v = Object.fromEntries(new FormData(f)); go1.disabled = true; if (oops) oops.textContent = '';
    try {
      if ('signin' in f.dataset) { await Guard.signIn(v.email.trim(), v.password); history.replaceState(null, '', '/admin'); return show(); }
      const q = await forms[f.dataset.form](v); if (q) go(address(at(), q)); else show(false);
    } catch (err) { if (oops) oops.textContent = 'signin' in f.dataset && err.message === 'no' ? 'That email and password do not match.' : Guard.explain(err); } finally { go1.disabled = false; }
  });
  addEventListener('popstate', () => show());
  show();
})();
