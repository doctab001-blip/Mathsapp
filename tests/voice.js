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
  const net = site([DANIEL, GOOGLE]); net.w.Sound.read('Bear has 2.5 kg. How much is left?', 3); assert.deepEqual(net.said.map((u) => u.text), ['Bear has 2.5 kilograms.', 'How much is left?']); assert.equal(net.said[0].voice, GOOGLE);
  net.said[0].onerror({ error: 'interrupted' }); assert.equal(net.said.length, 2); net.said[0].onerror({ error: 'network' }); assert.equal(net.said.length, 3); assert.equal(net.said[2].voice, DANIEL); assert.equal(net.said[2].text, 'Bear has 2.5 kilograms. How much is left?');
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

// Cori, the voice from our own website.
const cori = (answer, { online = true } = {}) => {
  const asked = [], heard = [], said = [], speechSynthesis = { getVoices: () => [DANIEL], cancel() {}, speak: (u) => u.text && said.push(u.text) };
  const w = { speechSynthesis, SpeechSynthesisUtterance: function (text) { this.text = text; }, Progress: {}, navigator: { onLine: online }, MathsConfig: { voiceUrl: 'https://voice.test/api/voice' }, AbortController, setTimeout: (f, ms) => setTimeout(f, ms / 100), clearTimeout, encodeURIComponent,
    fetch: async (url, o) => { const text = String(url).split('text=')[1]; asked.push(text ? decodeURIComponent(text) : new URL(url).pathname); return answer(o, String(url)); }, URL,
    AudioContext: function () { return { resume() {}, decodeAudioData: async (b) => b, createBufferSource: () => { const n = { connect() {}, start: () => { heard.push(n.buffer); setTimeout(() => n.onended?.(), 2); }, stop: () => heard.push('stop') }; return n; } }; } };
  w.window = w; vm.runInNewContext(file('sound.js'), w); return { read: w.Sound.read, ready: w.Sound.ready, hush: w.Sound.hush, recording: w.Sound.recording, asked, heard, said };
};
const good = async () => ({ ok: true, arrayBuffer: async () => 'mp3' }), slow = ({ signal }) => new Promise((_, no) => signal.addEventListener('abort', () => no(new Error('stopped'))));
test('Cori reads, and is asked only once for the same words', async () => {
  const e = cori(good); await e.read('2 + 3 = ?', 3); await e.read('2 + 3 = ?', 3); assert.deepEqual(e.asked, ['2 add 3 equals what?']); assert.deepEqual(e.heard, ['mp3', 'stop', 'mp3']); assert.deepEqual(e.said, []);
});
test('the device reads when Cori cannot', async () => {
  const full = cori(async () => ({ ok: false })); await full.read('Hello', 3); assert.deepEqual(full.said, ['Hello']);
  const late = cori(slow); await late.read('Hello', 3); assert.deepEqual([late.said, late.heard], [['Hello'], []]);
  const off = cori(good, { online: false }); await off.read('Hello', 3); assert.deepEqual([off.asked, off.said], [[], ['Hello']]);
  const long = cori(good); await long.read('word '.repeat(90), 3); assert.deepEqual([long.asked.length, long.said.length], [0, 1]);
});
test('leaving the question stops a voice that has not started', async () => {
  const e = cori(slow), going = e.read('Hello', 3); e.hush(); await going; assert.deepEqual([e.heard, e.said], [[], []]);
});
test('the next readings are made before the tap, only for a child who uses the voice', async () => {
  const e = cori(good); await e.ready(['One', 'Two'], 3); assert.deepEqual(e.asked, []);
  await e.read('One', 3); await e.ready(['One', 'Two'], 3); assert.deepEqual(e.asked, ['One', 'Two']);
  await e.read('Two', 3); assert.deepEqual([e.asked.length, e.heard.at(-1), e.said], [2, 'mp3', []]);
  for (const n of ['A1', 'A2', 'A3', 'A4', 'A5', 'A6']) await e.ready([n], 3);
  assert.deepEqual(e.asked.slice(2), ['A1', 'A2', 'A3']);
  const off = cori(async () => ({ ok: false })); await off.read('One', 3); await off.ready(['Two', 'Three'], 3); assert.deepEqual(off.asked, ['One']);
});
test('Cori makes one reading at a time, the one on the screen first, and the rest follow the first tap', async () => {
  let now = 0, most = 0;
  const e = cori(async () => { most = Math.max(most, ++now); await new Promise((f) => setTimeout(f, 5)); now--; return good(); });
  await e.ready(['One', 'Two', 'Three'], 3); assert.deepEqual(e.asked, []);
  await e.read('One', 3); await new Promise((f) => setTimeout(f, 40)); assert.deepEqual(e.asked, ['One', 'Two']);
  e.ready(['Four', 'Five', 'Six'], 3); await new Promise((f) => setTimeout(f, 2)); await e.ready(['Six', 'Seven'], 3);
  assert.deepEqual(e.asked.slice(2), ['Four', 'Six', 'Seven']); assert.equal(most, 1);
  await e.ready(['word '.repeat(40), 'Eight'], 3); assert.equal(e.asked.at(-1), 'Eight');
});
test('a slow reading is kept for the next tap', async () => {
  const e = cori(() => new Promise((yes) => setTimeout(() => yes({ ok: true, arrayBuffer: async () => 'mp3' }), 60)));
  await e.read('Hello', 3); assert.deepEqual([e.said, e.heard], [['Hello'], []]);
  await new Promise((f) => setTimeout(f, 60)); await e.read('Hello', 3); assert.deepEqual([e.asked, e.said, e.heard], [['Hello'], ['Hello'], ['mp3']]);
});
test('a lesson plays its recordings one after the other, and never needs the server', async () => {
  const e = cori(good), texts = ['Add them.', '2 + 3 = ?', 'So it is 5.']; await e.read(texts, 3);
  assert.deepEqual(e.asked, ['Add them.', '2 add 3 equals what?', 'So it is 5.'].map((t) => `/${e.recording(t)}`)); assert.deepEqual([e.heard, e.said], [['mp3', 'mp3', 'mp3'], []]);
  assert.match(e.asked[0], /^\/voice\/cori-2\/[0-9a-f]{8}\.mp3$/);
});
test('a lesson text with no recording is read by Cori, and what Cori cannot read by the device', async () => {
  const none = (path) => path.includes('/voice/cori-2/');
  const e = cori(async (o, url) => (none(url) ? { ok: false } : good())); await e.read(['One', 'Two'], 3); assert.deepEqual([e.heard, e.said], [['mp3', 'mp3'], []]); assert.deepEqual(e.asked.filter((t) => !t.startsWith('/')), ['One', 'Two']);
  let n = 0; const half = cori(async () => (n++ ? { ok: false } : good())); await half.read(['One', 'What is 2 + 3?', 'Three'], 3); assert.deepEqual([half.heard, half.said], [['mp3'], ['What is 2 add 3? Three.']]);
  const off = cori(good, { online: false }); await off.read(['One', 'Two'], 3); assert.deepEqual([off.asked, off.said], [[], ['One. Two.']]);
});
test('leaving a lesson stops it between two recordings', async () => {
  const e = cori(good), going = e.read(['One', 'Two', 'Three'], 3); while (!e.heard.length) await new Promise((f) => setTimeout(f, 1)); e.hush(); await going; assert.deepEqual([e.heard, e.said], [['mp3', 'stop'], []]);
});
test('maths is said the way a teacher says it', () => {
  const say = (s, year = 6) => site([]).w.Sound.words(s, year);
  for (const [s, want] of [['£7.95 + £1.05 = ?', '7 pounds 95 add 1 pound 5 equals what?'], ['1/2 = ?/6', '1 half equals what over 6'], ['2 × 3 = 3 × ?', '2 times 3 equals 3 times what'], ['A blue bag is 38 kg.', 'A blue bag is 38 kilograms.'], ['4.6 m = ? cm', '4.6 metres equals how many centimetres?'], ['A lesson starts at 09:05.', 'A lesson starts at 9 oh 5.'], ['Simplify 9a + 9b', 'Simplify 9 A add 9 b'], ['Solve 5x = 10', 'Solve 5 x equals 10'], ['Make r the subject of V = πr²h', 'Make r the subject of V equals pi r squared h'], ['Simplify 2√5', 'Simplify 2 the square root of 5'], ['What is the missing number? 0, 9, ?, 27', 'What is the missing number? 0, 9, what, 27'], ['2, 4, ?', '2, 4. What comes next?'], ['Which sign goes in the gap? 3 m ? 5 m', 'Which sign goes between 3 metres and 5 metres?']]) assert.equal(say(s), want);
});
test('every question can be read by Cori, and api/voice.py uses the same project as the app', () => {
  const py = file('api/voice.py'), config = file('config.js'); for (const k of ['supabaseUrl', 'supabaseKey']) assert(py.includes(new RegExp(`${k}: '([^']+)'`).exec(config)[1]), k);
  globalThis.window = globalThis; require('../questions/core.js'); for (let y = 1; y <= 9; y++) require(`../questions/year${y}.js`);
  const { words } = site([]).w.Sound, allowed = /^[\p{L}\p{N}_\s.,;:?!%£€'’‘“”"()[\]&*=+/<>-]+$/u, bad = new Set();
  for (const { year, topics } of Maths.YEARS) for (const t of topics) for (let l = 0; l < 3; l++) for (let k = 0; k < 6; k++) for (const q of Maths.makeRound(t, l, { length: 'full' })) { const s = words(q.prompt, year); if (!allowed.test(s) || s.length > 200 || /undefined|NaN|\d(the|squared)|[a-z]squared/.test(s)) bad.add(s); }
  assert.deepEqual([...bad].slice(0, 5), []);
});

// The voice's model is 64 MB. If anyone could download it from the site, that would soon use up the free plan's traffic.
test('the voice files cannot be downloaded from the website', () => {
  const fs = require('node:fs'), path = require('node:path'), root = path.join(__dirname, '..');
  const { buildCommand, outputDirectory } = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  // Runs the website's build on a small pretend copy.
  const copy = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'site-'));
  const add = (file, text) => { fs.mkdirSync(path.dirname(path.join(copy, file)), { recursive: true }); fs.writeFileSync(path.join(copy, file), text); };
  for (const file of ['types/a.ts', 'store/privacy.html', 'index.html', 'vercel.json', 'requirements.txt']) add(file, '');
  for (const file of ['config.js', 'api/_build.sh']) add(file, fs.readFileSync(path.join(root, file)));
  add('api/_voice/get.sh', 'touch api/_voice/model.onnx');
  require('node:child_process').execSync(buildCommand, { cwd: copy });
  assert.deepEqual(fs.readdirSync(path.join(copy, outputDirectory)).sort(), ['config.js', 'index.html', 'store']);
  assert.ok(fs.existsSync(path.join(copy, 'api/_voice/model.onnx')));
  fs.rmSync(copy, { recursive: true });
});
