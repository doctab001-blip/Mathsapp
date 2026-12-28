// Checks which voice reads aloud, on the website and in the phone apps, with made-up lists of voices.
// Run: node --test tests/voice.js
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const file = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), v = (name, voiceURI = name, lang = 'en-GB', localService = true) => ({ name, voiceURI, lang, localService });
const EDDY = v('Eddy (English (UK))', 'com.apple.eloquence.en-GB.Eddy'), DANIEL = v('Daniel', 'com.apple.voice.compact.en-GB.Daniel'), GOOGLE = v('Google UK English Female', undefined, 'en-GB', false), US = v('Samantha', 'com.apple.voice.premium.en-US.Samantha', 'en-US');
const site = (voices) => {
  const said = [], speechSynthesis = { getVoices: () => voices, cancel() {}, speak: (u) => said.push(u) }, w = { speechSynthesis, SpeechSynthesisUtterance: function (text) { this.text = text; }, Progress: {} };
  w.window = w; vm.runInNewContext(file('sound.js'), w); return { w, said };
};
const best = (...voices) => site([]).w.Sound.best(voices)?.name;

test('the most natural British voice wins', () => {
  assert.equal(best(EDDY, DANIEL), 'Daniel');
  assert.equal(best(US, DANIEL, GOOGLE), 'Google UK English Female');
  assert.equal(best(DANIEL, v('Google UK English Male'), GOOGLE), 'Google UK English Female');
  assert.equal(best(DANIEL, v('Kate', 'com.apple.voice.enhanced.en-GB.Kate')), 'Kate');
  assert.equal(best(v('Kate', 'com.apple.voice.enhanced.en-GB.Kate'), v('Serena', 'com.apple.voice.premium.en-GB.Serena')), 'Serena');
  assert.equal(best(v('Microsoft Hazel - English (Great Britain)'), v('Microsoft Ryan Online (Natural) - English (United Kingdom)'), v('Microsoft Sonia Online (Natural) - English (United Kingdom)')), 'Microsoft Sonia Online (Natural) - English (United Kingdom)');
  assert.equal(best(v('Daniel', 'x', 'en_GB')), 'Daniel');
  assert.equal(best(EDDY, US), undefined);
});
test('the website: no list yet, a long text, and no internet', () => {
  const none = site([]); none.w.Sound.read('2 + 3 = ?', 3); assert.deepEqual([none.said.length, none.said[0].text, none.said[0].lang, none.said[0].voice], [1, '2 add 3 equals what?', 'en-GB', undefined]);
  const own = site([DANIEL]); own.w.Sound.read('One. Two.', 3); assert.equal(own.said.length, 1);
  const net = site([DANIEL, GOOGLE]); net.w.Sound.read('Bear has 2.5 kg. How much is left?', 3); assert.deepEqual(net.said.map((u) => u.text), ['Bear has 2.5 kg.', 'How much is left?']); assert.equal(net.said[0].voice, GOOGLE);
  net.said[0].onerror({ error: 'interrupted' }); assert.equal(net.said.length, 2); net.said[0].onerror({ error: 'network' }); assert.equal(net.said.length, 3); assert.equal(net.said[2].voice, DANIEL); assert.equal(net.said[2].text, 'Bear has 2.5 kg. How much is left?');
  const late = site([DANIEL, GOOGLE]); late.w.Sound.read('Hello', 3); late.w.Sound.hush(); late.said[0].onerror({ error: 'network' }); assert.equal(late.said.length, 1);
});
test('the phone apps name the best Apple voice and leave Android alone', async () => {
  const app = (voices) => {
    const { w } = site([]), spoken = [], plugins = { TextToSpeech: { stop: async () => {}, getSupportedVoices: async () => ({ voices }), speak: async (o) => { spoken.push(o); } }, Preferences: { get: async () => ({}), set: async () => {} }, App: { addListener() {} } };
    Object.assign(w, { capacitorExports: { registerPlugin: (n) => plugins[n] }, Storage: function () {}, localStorage: { getItem: () => 1 }, document: { addEventListener() {} } }); w.Storage.prototype.setItem = () => {};
    vm.runInNewContext(file('store/native.js'), w); return { w, spoken };
  };
  const apple = app([US, EDDY, DANIEL, v('Serena', 'com.apple.voice.premium.en-GB.Serena')]); await apple.w.Sound.read('2 + 3 = ?', 3); assert.equal(apple.spoken[0].voice, 3); assert.equal(apple.spoken[0].text, '2 add 3 equals what?');
  const android = app([v('en-gb-x-gba-network'), v('en-GB-language')]); await android.w.Sound.read('Hi', 3); assert.equal('voice' in android.spoken[0], false);
  const quick = app([DANIEL]), first = quick.w.Sound.read('One', 3), second = quick.w.Sound.read('Two', 3); await Promise.all([first, second]); assert.deepEqual(quick.spoken.map((o) => o.text), ['Two']);
  const left = app([DANIEL]), going = left.w.Sound.read('One', 3); left.w.Sound.hush(); await going; assert.equal(left.spoken.length, 0);
});
