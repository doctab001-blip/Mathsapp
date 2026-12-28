// Added only to the iPhone, iPad and Android apps (see make-www.js). It uses the device's own
// voice, keeps a safe copy of the stars, and makes Android's back button work.
{
  const { registerPlugin } = capacitorExports, Voice = registerPlugin('TextToSpeech'), Store = registerPlugin('Preferences'), App = registerPlugin('App'), KEY = 'hopscotch-maths-v2';

  Sound.canRead = true;
  Sound.hush = () => Voice.stop().catch(() => {});
  Sound.read = (text, year) => Voice.stop().catch(() => {}).then(() => Voice.speak({ text: Sound.words(text, year), lang: 'en-GB', rate: 0.9, category: 'playback' })).catch(() => {});

  // A phone that is short of space can clear a web page's storage, so progress is copied to the app's own storage.
  const write = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) { write.call(this, key, value); if (key === KEY) Store.set({ key, value }).catch(() => {}); };
  if (!localStorage.getItem(KEY)) Store.get({ key: KEY }).then(({ value }) => { if (value) { write.call(localStorage, KEY, value); location.reload(); } }).catch(() => {});

  App.addListener('backButton', () => {
    const open = [...document.querySelectorAll('dialog[open]')].pop();
    if (open) return open.close();
    // Every screen is a step in the page's history (see app.js), so this goes to the screen before, and asks first if a round would be lost.
    if ((history.state?.view || 'home') === 'home') App.minimizeApp(); else history.back();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) Sound.hush(); });
}
