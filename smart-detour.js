// The Smart Detour. After 2 misses in a row, the buddy offers 3 easier questions, once a round. Then the round goes on from the same place.
// app.js plays the questions. This file decides when, picks the questions from the topic in questions/detours.js, and draws the three screens.
//
// d is one round's detour, plain data that app.js keeps with the round:
//   state      'main' | 'detour_prompt' | 'detour_active' | 'detour_complete'
//   misses     questions missed in a row     offered   true once it was offered, so it is never offered twice
//   answered   detour questions answered     completed true once all 3 are done
//   pausedAt   when the round was paused
(function () {
  const MISSES = 2, QUESTIONS = 3, XP = 10;
  const fresh = (topic) => ({ state: 'main', topic, misses: 0, offered: false, answered: 0, completed: false, pausedAt: 0 });
  const only = (d, state) => { if (d.state !== state) throw new Error(`Detour is ${d.state}, not ${state}`); };
  // Back to the round. Gives back how long it was paused, in milliseconds.
  const unpause = (d, now) => { const ms = now - d.pausedAt; d.state = 'main'; d.pausedAt = 0; return ms; };

  // Call after each question of the round. missed means no right answer in either try. True when it is time to offer the detour.
  const registerMainAnswer = (d, missed, now) => {
    only(d, 'main'); d.misses = missed ? d.misses + 1 : 0;
    if (d.offered || d.misses < MISSES || !SkillDependencies[d.topic] || topicFor(d.topic)?.off) return false;
    d.offered = true; d.state = 'detour_prompt'; d.pausedAt = now; return true;
  };
  const startDetour = (d) => { only(d, 'detour_prompt'); d.state = 'detour_active'; };
  const skipDetour = (d, now) => { only(d, 'detour_prompt'); return unpause(d, now); };
  // Call after each detour question. Right or wrong, 3 answers finish it.
  const registerDetourAnswer = (d) => { only(d, 'detour_active'); if (++d.answered === QUESTIONS) { d.state = 'detour_complete'; d.completed = true; } return d.state; };
  const resumeMainQuiz = (d, now) => { only(d, 'detour_complete'); return unpause(d, now); };

  const topicFor = (id) => { const go = SkillDependencies[id]; return Maths.YEARS.flatMap((y) => y.topics).find((t) => t.id === go.prereq); };
  // Three new Easy questions from the easier topic's own makers.
  const questions = (id, rand) => {
    const { skills } = SkillDependencies[id], t = topicFor(id), easy = skills ? Object.fromEntries(skills.map((k) => [k, t.levels[0][k]])) : t.levels[0];
    return Maths.makeRound({ ...t, levels: [easy], questionCount: { easy: QUESTIONS } }, 0, { rand }).map((q) => ({ ...q, topic: t.id }));
  };

  // For the parent progress page: that a detour was offered, and that it was finished.
  const box = typeof Outbox !== 'undefined' && Outbox.make('hopscotch-maths-detours', (cloud, j) => (j.topic ? cloud.detourOffered({ id: j.id, rider_id: j.kid, topic_slug: j.topic, prereq_slug: j.prereq }) : cloud.detourDone(j.event)));
  const noteOffered = (d) => { if (d.event) return; d.event = crypto.randomUUID(); box.add([{ id: d.event, topic: d.topic, prereq: SkillDependencies[d.topic].prereq }]).catch(() => {}); };
  const noteDone = (d) => { if (d.event) box.add([{ event: d.event }]).catch(() => {}); };

  // ---- The three screens ----
  const SIGN = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.500 22.500 12 12 22.500 1.500 12Z" fill="#FFC53D" stroke="#C98A00" stroke-width="1.500" stroke-linejoin="round"/><path d="M8.500 16v-3.500q0-2 2-2H15M12.500 7.500l3 3-3 3" fill="none" stroke="#1D3461" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const modal = (id, buddy) => `<div class="detourask"><img src="${buddy.hop}" width="${buddy.hopW}" height="220" alt="${buddy.name}"><h2 id="detourtitle" tabindex="-1">Take a quick detour?</h2><p>${SkillDependencies[id].detour_prompt.replace("&", "&amp;")}</p><small>3 easy questions. Your place is saved.</small>
    <button class="btn teal" data-detour="go">Let’s go! ${Pictures.ui.next}</button><button class="btn quiet" data-detour="skip">Keep Trying Here</button>${Sound.canRead ? `<button class="chip read" data-detour="say">${Pictures.ui.sound} Read to me</button>` : ''}</div>`;
  const banner = (d, i, marks, name) => `<div class="detourbar"><b>${SIGN} Detour: ${name}</b><span class="dots">${Array.from({ length: QUESTIONS }, (_, n) => `<i class="${marks[n] ? (marks[n] === 'miss' ? 'tried' : 'got') : ''} ${n === i && d.state === 'detour_active' ? 'now1' : ''}">${marks[n] && marks[n] !== 'miss' ? Pictures.ui.tick : ''}</i>`).join('')}</span></div>`;
  // earning is true when a child is signed in, so the XP is real.
  const complete = (buddy, earning, back) => `<div class="detourdone"><img src="${buddy.hop}" width="${buddy.hopW}" height="220" alt=""><h2 tabindex="-1">Detour done!</h2><p class="boost">${Pictures.star()}<strong>${earning ? `+${XP} XP Confidence Boost` : 'Confidence Boost!'}</strong></p><p>${earning ? 'Finish the round to keep it. ' : ''}You are ready to go again.</p><button class="btn coral" data-detour="back">Back to question ${back} ${Pictures.ui.next}</button></div>`;

  window.SmartDetour = { noteOffered, noteDone, QUESTIONS, XP, fresh, registerMainAnswer, startDetour, skipDetour, registerDetourAnswer, resumeMainQuiz, topicFor, questions, modal, banner, complete };
})();
