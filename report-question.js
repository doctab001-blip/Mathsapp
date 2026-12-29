// "Report a question", at the bottom of a round. A child picks what is wrong from a list and types nothing, so nothing personal can be sent.
// The question goes to question_reports (migration 015), and an admin sees it at mathsride.com/admin.
(function () {
  const REASONS = [['wrong_answer', 'The answer is wrong'], ['confusing', 'I don’t understand it'], ['picture', 'The picture is wrong'], ['spelling', 'A word is wrong'], ['other', 'Something else']];
  const KEEP = ['prompt', 'answer', 'options', 'visual', 'hint', 'explain', 'pictures', 'pre', 'unit'], MOST = 7000;
  const FLAG = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 22V3" stroke="#5B7088" stroke-width="2.400" stroke-linecap="round"/><path d="M6 4h13l-3 4.500 3 4.500H6Z" fill="#F26B5B" stroke="#C5402F" stroke-width="1.300" stroke-linejoin="round"/></svg>';
  const box = document.createElement('dialog'); box.id = 'report'; box.setAttribute('aria-labelledby', 'reporttitle'); document.body.append(box);
  let row = null, back = null;
  const draw = (title, body) => { box.innerHTML = `<h2 id="reporttitle" tabindex="-1">${title}</h2>${body}`; if (!box.open) box.showModal(); box.querySelector('h2').focus(); };

  // What is kept about a question. tries are the answers the child gave.
  const rowFor = ({ q, topic, level, year, tries = [] }) => {
    const shot = { ...Object.fromEntries(KEEP.filter((k) => q[k] !== undefined).map((k) => [k, q[k]])), tries };
    if (new TextEncoder().encode(JSON.stringify(shot)).length > MOST) { delete shot.visual; delete shot.hint; }
    return { year_group: year, topic_id: topic, difficulty: Maths.LEVELS[level], question_key: `${topic}:${Maths.LEVELS[level]}:${q.skill || ''}`.slice(0, 200), question_snapshot: shot };
  };
  const open = (question) => { row = rowFor(question); back = document.activeElement; draw('What is wrong with this question?', `<div class="reasons">${REASONS.map(([k, name]) => `<button class="btn quiet" data-why="${k}">${name}</button>`).join('')}</div><button class="btn teal" data-why="">Keep playing</button>`); };
  box.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-why]'); if (!b) return;
    if (!b.dataset.why) return box.close();
    for (const x of box.querySelectorAll('button')) x.disabled = true;
    const done = '<button class="btn teal" data-why="">Keep playing</button>';
    try { await Accounts.report({ ...row, reason: b.dataset.why }); draw('Thank you!', `<p>We will look at this question.</p>${done}`); }
    catch (err) { draw(/too_many/.test(err.message) ? 'That is a lot of reports!' : 'That did not send', `<p>${/too_many/.test(err.message) ? 'Thank you for helping. You can send more tomorrow.' : 'Please check the internet and try again.'}</p>${done}`); }
  });
  box.addEventListener('close', () => { if (back?.isConnected) back.focus({ preventScroll: true }); });

  window.ReportQuestion = { open, rowFor, button: () => (Accounts.canReport ? `<button class="chip" data-report>${FLAG}<span>Report<span class="wide"> a question</span></span></button>` : '') };
})();
