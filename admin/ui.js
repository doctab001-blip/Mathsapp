// The pieces the console's pages are made of: tables, dialogs, dates, the before-and-after list and CSV files.
// Everything from the database goes through esc(), because parents can write some of it.
(function () {
  const $ = (s, el = document) => el.querySelector(s), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const num = (n) => (n == null ? '–' : Number(n).toLocaleString('en-GB'));
  const when = (t) => (t ? `<time datetime="${esc(t)}">${new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</time>` : '–');
  const day = (t) => (t ? new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '–');
  const words = (s) => { const t = String(s ?? '').replace(/_/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1); };
  const many = (n, w) => `${num(n)} ${w}${n === 1 ? '' : 's'}`;

  // The mark says it in words and shape as well, never in colour alone.
  const TONE = { flagged: 'warn', hidden: 'stop', banned: 'stop', blocked: 'stop', paused: 'stop', failed: 'stop', open: 'warn', reviewing: 'info', resolved: 'good', dismissed: '', showing: 'good', active: 'good', off: '', waiting: 'info', over: '', completed: 'good' };
  const tag = (s, text) => `<span class="tag ${TONE[s] ?? ''}">${esc(text || words(s))}</span>`;

  // cols is [[title, (row) => html, class]]
  const table = (label, cols, rows, none = 'Nothing here yet.') => (!rows.length ? `<p class="none">${none}</p>` : `<div class="scroll" tabindex="0" role="region" aria-label="${esc(label)}"><table><caption class="sr">${esc(label)}</caption><thead><tr>${cols.map(([t, , c]) => `<th scope="col" class="${c || ''}">${t || '<span class="sr">Actions</span>'}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${cols.map(([, f, c]) => `<td class="${c || ''}">${f(r) ?? '–'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
  const button = (text, act, data = {}, cls = '') => `<button type="button" class="btn ${cls}" data-do="${act}" ${Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')}>${text}</button>`;
  const options = (list, now) => list.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(now ?? '') ? 'selected' : ''}>${esc(t)}</option>`).join('');
  const field = (f) => {
    const at = `name="${f.name}" ${f.required ? 'required' : ''}`, value = esc(f.value ?? '');
    if (f.type === 'check') return `<label class="check"><input type="checkbox" name="${f.name}" ${f.value ? 'checked' : ''}><span>${f.label}</span></label>`;
    const input = f.type === 'select' ? `<select ${at}>${options(f.options, f.value)}</select>` : f.type === 'area' ? `<textarea ${at} rows="3" maxlength="${f.max || 500}">${value}</textarea>`
      : `<input ${at} type="${f.type || 'text'}" value="${value}" ${f.min !== undefined ? `min="${f.min}"` : ''} ${f.max !== undefined ? (f.type === 'number' ? `max="${f.max}"` : `maxlength="${f.max}"`) : ''} ${f.step ? `step="${f.step}"` : ''} ${f.pattern ? `pattern="${f.pattern}"` : ''} autocomplete="off">`;
    return `<label>${f.label}${input}${f.help ? `<small>${f.help}</small>` : ''}</label>`;
  };

  const box = $('#ask'), toast = $('#toast'); let timer;
  const say = (text) => { toast.textContent = text; toast.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => toast.classList.remove('on'), 4500); };
  // Opens a dialog with a form and does the job when it is sent. A problem shows inside, so nothing typed is lost. Gives back true once it is done, or false.
  const REASON = { name: 'reason', label: 'Reason', type: 'area', required: true, help: 'This goes in the audit log. Please don’t write names or emails here.' };
  const ask = ({ title, text = '', fields = [], reason = true, yes = 'Save', danger = false, job }) => new Promise((done) => {
    const from = document.activeElement; let ok = false; box.className = '';
    box.innerHTML = `<form novalidate><h2 id="asktitle" tabindex="-1">${esc(title)}</h2>${text ? `<p>${text}</p>` : ''}${[...fields, ...(reason ? [REASON] : [])].map(field).join('')}<p class="oops" role="alert"></p><div class="row end"><button type="button" class="btn quiet" data-no>Cancel</button><button class="btn ${danger ? 'danger' : ''}">${esc(yes)}</button></div></form>`;
    const form = $('form', box), oops = $('.oops', box);
    $('[data-no]', box).onclick = () => box.close();
    form.onsubmit = async (e) => {
      e.preventDefault(); const bad = [...form.elements].find((x) => !x.checkValidity() || (x.required && !x.value.trim()));
      if (bad) { oops.textContent = `${bad.closest('label').firstChild.textContent.trim()}: ${bad.validationMessage || 'please fill this in.'}`; bad.focus(); return; }
      const v = Object.fromEntries([...form.elements].filter((x) => x.name).map((x) => [x.name, x.type === 'checkbox' ? x.checked : x.value.trim()])), go = form.querySelector('.btn:not([data-no])');
      go.disabled = true; oops.textContent = '';
      try { await job(v); ok = true; box.close(); } catch (err) { oops.textContent = Guard.explain(err); } finally { go.disabled = false; }
    };
    box.onclose = () => { box.innerHTML = ''; if (from?.isConnected) from.focus(); done(ok); };
    if (!box.open) box.showModal(); ($('input,select,textarea', box) || $('h2', box)).focus();
  });
  const info = (title, html) => { const from = document.activeElement; box.className = 'big'; box.innerHTML = `<div class="wide"><div class="head"><h2 id="asktitle" tabindex="-1">${esc(title)}</h2><button type="button" class="btn quiet" data-no>Close</button></div>${html}</div>`; $('[data-no]', box).onclick = () => box.close(); box.onclose = () => { box.innerHTML = ''; if (from?.isConnected) from.focus(); }; if (!box.open) box.showModal(); $('h2', box).focus(); };

  // Before and after, one line for each part, with the changed ones marked.
  const parts = (x) => (x === null || x === undefined ? {} : typeof x === 'object' && !Array.isArray(x) ? x : { value: x });
  const diff = (before, after) => {
    const a = parts(before), b = parts(after), keys = [...new Set([...Object.keys(a), ...Object.keys(b)])], show = (x, k) => (k in x ? `<code>${esc(typeof x[k] === 'string' ? x[k] : JSON.stringify(x[k]))}</code>` : '<i>none</i>');
    return !keys.length ? '<p class="none">Nothing more was recorded.</p>' : `<table class="diff"><thead><tr><th scope="col">Part</th><th scope="col">Before</th><th scope="col">After</th></tr></thead><tbody>${keys.map((k) => { const same = JSON.stringify(a[k]) === JSON.stringify(b[k]); return `<tr class="${same ? 'same' : 'changed'}"><th scope="row">${esc(words(k))}${same ? '' : ' <span class="sr">(changed)</span>'}</th><td>${show(a, k)}</td><td>${show(b, k)}</td></tr>`; }).join('')}</tbody></table>`;
  };

  // A cell that starts like a formula would run in Excel or Google Sheets, so it gets a ' in front.
  const cell = (v) => { let s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = (rows) => { const cols = [...new Set(rows.flatMap(Object.keys))]; return [cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\r\n'); };
  const download = (name, text) => { const a = document.createElement('a'), url = URL.createObjectURL(new Blob(['\ufeff', text], { type: 'text/csv' })); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); };

  // A reported question's picture. The report came from someone's browser, so the drawing could hold anything. It is shown as an image, where no script can run,
  // and only if it holds nothing but short words and ordinary numbers.
  const tame = (v, depth = 0) => (typeof v === 'number' ? Math.abs(v) <= 1e6 : typeof v === 'string' ? v.length <= 80 && (v.length === 1 || !/[<>&]/.test(v)) : v === null || typeof v === 'boolean' ? true : depth < 5 && Object.keys(v).length <= 60 && Object.values(v).every((x) => tame(x, depth + 1)));
  // Tables and lists are not drawings, so they go in a sealed frame: no scripts, no links, nothing from the internet.
  const FRAME = '<style>body{margin:0;font:700 16px sans-serif;color:#1D3461}table{border-collapse:collapse}caption{padding:4px;text-align:left}th,td{border:1px solid #DCE8EC;padding:5px 12px;text-align:left}svg{vertical-align:middle}.eqs{display:grid;gap:8px;font-size:20px}.eqs i{margin-right:12px;font-size:14px}.key{margin:6px 0}</style>';
  const picture = (visual) => {
    if (!visual || !Pictures.kinds.includes(visual.t) || !tame(visual)) return '';
    try {
      const s = Pictures.draw(visual); if (s.length > 200000) return '';
      if (/^\s*<svg/.test(s) && s.indexOf('<svg') === s.lastIndexOf('<svg')) return `<img class="shot" alt="The picture in the question" src="data:image/svg+xml,${encodeURIComponent(s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" font-family="sans-serif"'))}">`;
      return `<iframe class="shot" sandbox="" title="The picture in the question" srcdoc="${esc(FRAME + s)}"></iframe>`;
    } catch { return ''; }
  };

  window.UI = { $, esc, num, when, day, words, many, tag, table, button, options, field, ask, info, say, diff, csv, download, picture };
})();
