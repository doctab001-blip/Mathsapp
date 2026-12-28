// The ways in from the home page: Starting Check, the extra pills in the strip, Today's Quick Launch, and the Short Lesson badge on a topic.
// Each one shows only when its page is part of the app. A page's own file puts one of these names on window, and its button appears by itself:
// Trainer, StartingCheck, DailyMix, SatsPrep, and ShortLessons with has(topicId). Every button only opens an address, and app.js shows the page.
(function () {
  const P = Pictures, UI = P.ui, pic = (d) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const ICON = {
    compass: pic('<circle cx="12" cy="12" r="9.500" fill="#fff" stroke="#0B7A75" stroke-width="2"/><path d="m16.500 7.500-3 6-6 3 3-6Z" fill="#FFC53D" stroke="#1D3461" stroke-width="1.300" stroke-linejoin="round"/>'),
    times: pic('<rect x="2" y="2" width="20" height="20" rx="6" fill="#4A90E2" stroke="#2A66A8" stroke-width="1.300"/><path d="m8 8 8 8m0-8-8 8" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'),
    pencil: pic('<path d="m4 16 11-11 4 4L8 20l-5 1Z" fill="#FFC53D" stroke="#1D3461" stroke-width="1.500" stroke-linejoin="round"/><path d="m15 5 1.500-1.500a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L19 9Z" fill="#F26B5B" stroke="#1D3461" stroke-width="1.500" stroke-linejoin="round"/>'),
    book: pic('<path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1Z" fill="#fff" stroke="#0B7A75" stroke-width="1.800" stroke-linejoin="round"/><path d="M12 6v14M5 9.500q2-.4 4 .3M5 13q2-.4 4 .3M15 9.800q2-.7 4-.3M15 13.300q2-.7 4-.3" fill="none" stroke="#0B7A75" stroke-width="1.500" stroke-linecap="round"/>'),
    mix: pic('<circle cx="12" cy="13" r="8.500" fill="#fff" stroke="#1D3461" stroke-width="1.800"/><path d="M12 13V4.500a8.500 8.500 0 0 1 7.400 12.700Z" fill="#FFC53D"/><path d="M12 8.500V13l3 2M9.500 1.800h5" fill="none" stroke="#1D3461" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'),
  };

  // Beside For Grown-Ups in the top bar.
  const startingCheck = () => (window.StartingCheck ? `<button class="chip check1" data-go="#/starting-check">${ICON.compass}<span>Starting Check</span></button>` : '');
  // These follow League, Races and Rewards.
  const pills = () => [
    window.Trainer && `<button class="chip" data-go="#/trainer">${ICON.times}<span>Times Tables &amp; MTC</span></button>`,
    window.SatsPrep && `<button class="chip" data-go="#/sats" aria-label="SATs Prep, Year 6">${ICON.pencil}<span>SATs Prep</span><em class="y6">Y6</em></button>`,
  ].filter(Boolean);

  const mix = () => {
    const tag = Accounts.puzzlesOn ? `<small class="logic">Logic Breaks: Q5 &amp; Q10${Accounts.earning ? ' • +Stars' : ''}</small>` : '';
    return `<button class="launch mix" data-go="#/daily-mix">${ICON.mix}<span><b>Daily 10-Min Mix</b>${tag}</span>${UI.next}</button>`;
  };
  // Calm Mode is the same 25 questions with no clock. Each child's choice is remembered.
  const mtc = () => {
    const calm = Progress.calm;
    return `<div class="launch mtc"><button data-go="#/trainer/check?calm=${calm ? 1 : 0}">${ICON.times}<span><b>Year 4 MTC Check</b><small>25 Qs • ${calm ? 'no timer' : '6s each'}</small></span></button><button class="calm" role="switch" aria-checked="${calm}" data-calm><span>Calm Mode</span><i></i></button></div>`;
  };
  const strip = () => {
    const cards = (window.DailyMix ? mix() : '') + (window.Trainer ? mtc() : '');
    return cards && `<section class="quick" aria-labelledby="quicktitle"><h2 id="quicktitle">Today’s Quick Launch</h2>${cards}</section>`;
  };
  const lesson = (topic) => (window.ShortLessons?.has(topic) ? `<button class="chip lesson" data-go="#/lesson/${topic}">${ICON.book}<span>Short Lesson</span></button>` : '');

  window.QuickLaunch = { startingCheck, pills, strip, lesson, book: ICON.book };
})();
