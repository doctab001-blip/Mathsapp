// The Short Lesson badge on a topic. It shows only when short-lessons.js is part of the app and has a lesson for that topic. The home page's ways in are in game-board.js.
(function () {
  const pic = (d) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const book = pic('<path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1Z" fill="#fff" stroke="#0B7A75" stroke-width="1.800" stroke-linejoin="round"/><path d="M12 6v14M5 9.500q2-.4 4 .3M5 13q2-.4 4 .3M15 9.800q2-.7 4-.3M15 13.300q2-.7 4-.3" fill="none" stroke="#0B7A75" stroke-width="1.500" stroke-linecap="round"/>');
  const lesson = (topic) => (window.ShortLessons?.has(topic) ? `<button class="chip lesson" data-go="#/lesson/${topic}">${book}<span>Short Lesson</span></button>` : '');

  window.QuickLaunch = { lesson, book };
})();
