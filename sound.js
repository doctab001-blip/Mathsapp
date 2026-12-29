// Short, soft sounds made in the browser, and the "Read question" voice.
(function () {
  let ctx;
  const note = (freq, at, long, loud = 0.09, type = 'sine') => {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + long + 0.02);
  };
  const tunes = { right: [[523, 0], [659, 0.09], [784, 0.18]], miss: [[330, 0], [262, 0.14]], hop: [[440, 0], [587, 0.06]], finish: [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.38]] };
  const play = (name) => {
    if (Progress.muted) return;
    try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); tunes[name].forEach(([f, t]) => note(f, t, name === 'finish' ? 0.5 : 0.28, 0.08, name === 'miss' ? 'sine' : 'triangle')); } catch {}
  };

  const PARTS = { 2: 'half', 3: 'third', 4: 'quarter', 5: 'fifth', 6: 'sixth', 7: 'seventh', 8: 'eighth', 9: 'ninth', 10: 'tenth', 12: 'twelfth', 100: 'hundredth' };
  const fraction = (n, d) => (!PARTS[d] || n === '?' ? `${n} over ${d}` : `${n} ${n === '1' ? PARTS[d] : d === '2' ? 'halves' : PARTS[d] + 's'}`);
  // Maths signs as words, first tidied so that nothing is run together: "2√5", "?/8", "= 2as", "£4.95", "3 kg", "09:05".
  const ALGEBRA = /simplify|expand|factorise|solve|subject|\bn\b|(^|[^a-z£])\d*[a-z]²|\b[a-z] = |\d[a-z] [+−=]|\b[xy]\b/i, UNITS = { kg: 'kilogram', g: 'gram', km: 'kilometre', m: 'metre', cm: 'centimetre', mm: 'millimetre', ml: 'millilitre', l: 'litre' }, UNIT = '(kg|km|cm|mm|ml|g|m|l)(?![\\w²³])';
  const clock = (_, h, m) => `${+h} ${m === '00' ? (+h > 12 || +h === 0 ? 'hundred' : "o'clock") : +m < 10 ? `oh ${+m}` : m}`;
  const money = (_, p, d) => `${p} ${p === '1' ? 'pound' : 'pounds'}${+d ? ` ${+d}` : ''}`;
  const tidy = (s) => {
    s = s.replace(/([.?!])\.(?=\s|$)/g, '$1').replace(/(\d),(?=\d{3})/g, '$1').replace(/£(\d+)(?:\.(\d\d))?/g, money).replace(/\b(\d\d?):(\d\d)\b/g, clock)
      .replace(/\b(2|3|4|5|10|100)s\b/g, (_, n) => ({ 2: 'twos', 3: 'threes', 4: 'fours', 5: 'fives', 10: 'tens', 100: 'hundreds' })[n]).replace(/= \? ([a-z]{3,})$/, '= how many $1?').replace(/ −(?=[.,]| [a-z]{2})/g, ' minus').replace(/\?\/(\d+)/g, 'what over $1').replace(/(\d+)\/\?/g, '$1 over what').replace(/\b(\d+) (\d+)\/(\d+)/g, (_, w, n, d) => `${w} and ${fraction(n, d)}`)
      .replace(/([+=−] ?\d*)([a-z]{2,3}|[A-Z]{2})(?![A-Za-z])/g, (all, a, l) => (/^(and|the|or|to|of|is|cm|mm|km|kg|ml|sq)$/.test(l) ? all : a + [...l].join(' ')));
    // In algebra a letter is a number, not a unit, and "a" is the letter A.
    if (ALGEBRA.test(s) && !/^[\d.]+ (kg|g|km|m|cm|mm|ml|l)( [\d.]+ (kg|g|km|m|cm|mm|ml|l))? = \?/.test(s)) return s.replace(/\bax\b/g, 'A x').replace('Make a the', 'Make A the').replace(/(^|[^A-Za-z])a(?=[²³)^]|( [+−=×÷] )|\()/g, '$1A').replace(/([+−=×÷] |\d|\()a(?![a-z])/g, '$1A');
    return s.replace(new RegExp(`= \\? ?${UNIT}`, 'g'), (_, u) => `= how many ${UNITS[u]}s?`).replace(new RegExp(`(\\d) ?${UNIT}`, 'g'), (all, n, u, at, t) => `${n} ${UNITS[u]}${n === '1' && !/[\d.]/.test(t[at - 1] || ' ') ? '' : 's'}`).replace(/\b(kg|km|cm|mm|ml)\b(?![²³])/g, (u) => `${UNITS[u]}s`);
  };
  const words = (raw, year) => tidy(raw).replace(/goes in the gap\? (.+) \? (.+)/, 'goes between $1 and $2?').replace(/(\d+)\/(\d+)/g, (_, n, d) => fraction(n, d))
    .replace(/sq cm\b/g, 'square centimetres').replace(/sq m\b/g, 'square metres').replace(/cm²/g, 'square centimetres').replace(/cm³/g, 'cubic centimetres').replace(/\bm²/g, 'square metres').replace(/\bm³/g, 'cubic metres').replace(/(\d) cm\b/g, '$1 centimetres').replace(/²/g, ' squared ').replace(/³/g, ' cubed ')
    .replace(/\^\{([^}]+)\}/g, ' to the power $1').replace(/∛/g, ' the cube root of ').replace(/√/g, ' the square root of ').replace(/π/g, ' pi ').replace(/θ/g, 'theta').replace(/°C/g, ' degrees Celsius').replace(/°/g, ' degrees')
    .replace(/\)\(/g, ') times (').replace(/(\d)([a-zA])(?![a-z])/g, '$1 $2').replace(/ : /g, ' to ').replace(/≤/g, 'is less than or equal to').replace(/≥/g, 'is greater than or equal to').replace(/ < /g, ' is less than ').replace(/ > /g, ' is greater than ')
    .replace(/ − /g, year < 3 ? ' take away ' : ' minus ').replace(/−/g, 'negative ').replace(/ × /g, ' times ').replace(/ ÷ /g, ' divided by ').replace(/ \+ /g, ' add ')
    .replace(/= \?/g, 'equals what?').replace(/(add|minus|times|take away|divided by) \? =/g, '$1 what number equals').replace(/^\? /, 'What number ').replace(/\(\? /g, '(what ').replace(/, \?(?=,)/g, ', what').replace(/, \?/g, '. What comes next?').replace(/ = /g, ' equals ')
    .replace(/\b(add|minus|times|take away|divided by|equals) \?/g, '$1 what').replace(/([\w)]) ?\/ ?([\w(])/g, '$1 over $2').replace(/×/g, 'times').replace(/÷/g, 'divide').replace(/\+/g, 'add').replace(/ +/g, ' ').replace(/ (?=[.,?!)])/g, '').trim();

  // Picks the most natural British voice on the device. The first one listed is often the most mechanical.
  // Order: online neural voices (Edge), voices a family has downloaded (Apple's Premium and Enhanced), Google's, then the clearest basic ones.
  // Apple's Eloquence voices (Eddy, Grandma and others) are left out: they sound like an old computer.
  const NOVELTY = /eloquence|^(Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley)\b/i, BASIC = ['Serena', 'Kate', 'Stephanie', 'Martha', 'Jamie', 'Oliver', 'Daniel', 'Arthur', 'Microsoft Hazel', 'Microsoft Susan', 'Microsoft George'];
  const score = ({ name, voiceURI = '' }) => {
    const all = `${name} ${voiceURI}`, basic = BASIC.findIndex((n) => name.startsWith(n));
    const kind = /\bnatural\b/i.test(all) ? 500 : /premium/i.test(all) ? 400 : /enhanced/i.test(all) ? 300 : /^Google/.test(name) ? 200 : 0;
    return kind + (/Sonia|Libby|English Female/.test(name) ? 50 : 0) + (basic < 0 ? 0 : 20 - basic) - (/super-compact/.test(voiceURI) ? 15 : 0);
  };
  const best = (voices) => voices.filter((v) => v.lang.replace('_', '-') === 'en-GB' && !NOVELTY.test(v.name) && !NOVELTY.test(v.voiceURI || '')).reduce((top, v) => (!top || score(v) > score(top) ? v : top), null);

  const canRead = 'speechSynthesis' in window;
  if (canRead) speechSynthesis.getVoices(); // Chrome fills the list only after it is first asked for.
  let turn = 0;
  const hush = () => { turn++; if (canRead) speechSynthesis.cancel(); };
  const read = (text) => {
    if (!canRead) return;
    hush();
    const mine = turn, voices = speechSynthesis.getVoices();
    const say = (v) => {
      // Chrome's online voices stop after about 15 seconds, so they get one sentence at a time.
      const parts = v && v.localService === false ? text.match(/\S[^]*?(?:[.?!](?=\s|$)|$)/g) || [text] : [text];
      parts.forEach((part, i) => {
        const u = new SpeechSynthesisUtterance(part);
        u.lang = 'en-GB'; if (v) u.voice = v; u.rate = v && score(v) >= 200 ? 0.95 : 0.88;
        // An online voice needs the internet. Without it, the device's own voice reads instead.
        if (v && v.localService === false && i === 0) u.onerror = (e) => { if (mine !== turn || /canceled|interrupted|not-allowed/.test(e.error)) return; speechSynthesis.cancel(); say(best(voices.filter((x) => x.localService !== false))); };
        speechSynthesis.speak(u);
      });
    };
    say(best(voices));
  };

  // The device's own voice. The phone apps put their own in its place (store/native.js).
  const device = { read, hush };
  // "Emma", a free open voice (Kokoro). She has already read the lessons and the most common question sentences (api/_voice/record.py), so those
  // play at once and cost nothing. api/voice.py on our own website reads the rest. It gets the words being read and nothing else.
  // The device reads instead when there is no internet, when Emma is slow, or when the month's free allowance is used up.
  const WAIT = 3000, MOST = 150, kept = new Map(), usable = (text) => text && text.length <= MOST && window.MathsConfig?.voiceUrl && navigator.onLine !== false;
  // Emma makes one reading at a time. Asking for two at once starts a second Emma, which takes three times as long.
  let busy = Promise.resolve();
  // Asks for a reading once, and keeps it. It goes on after the child has moved away or the device has read, so it is ready the next time.
  const fetched = (text) => {
    if (kept.has(text)) return kept.get(text);
    let late;
    const start = () => { const stop = new AbortController(); late = setTimeout(() => stop.abort(), 25000); return stop.signal; };
    // The voice's name is only there so that a browser never plays an older voice that it has kept.
    const got = busy.then(() => fetch(`${window.MathsConfig.voiceUrl}?voice=emma-1&text=${encodeURIComponent(text)}`, { signal: start(), credentials: 'omit', referrerPolicy: 'no-referrer' }))
      .then((answer) => { if (!answer.ok) throw new Error('no voice'); return answer.arrayBuffer(); }).finally(() => clearTimeout(late));
    busy = got.catch(() => {}); kept.set(text, got); if (kept.size > 20) kept.delete(kept.keys().next().value);
    got.catch(() => { kept.delete(text); unheard = ENOUGH; });
    return got;
  };
  // Making a reading takes several seconds, so for a child who uses the voice the question on the screen and the next two are ready before the tap.
  // After 4 screens in a row that nobody listened to, it stops until the next tap, to save the free allowance.
  const AHEAD = 3, ENOUGH = 4, USES = 'hopscotch-maths-listens';
  let uses = false, unheard = 0, lap = 0, coming = [], shown;
  try { uses = !!localStorage.getItem(USES); } catch {}
  const listens = (yes) => { if (yes === uses) return; uses = yes; try { if (yes) localStorage.setItem(USES, '1'); else localStorage.removeItem(USES); } catch {} };
  const prepare = async () => {
    const mine = ++lap;
    if (!window.MathsConfig?.voiceUrl || navigator.onLine === false) return;
    for (const text of coming.flatMap(sentences)) {
      await busy;
      if (mine !== lap || !uses || unheard >= ENOUGH) return;
      try { await taped(text); } catch { if (unheard >= ENOUGH) return; }
    }
  };
  // The first in the list is on the screen now.
  const ready = (list, year) => {
    coming = list.filter(Boolean).slice(0, AHEAD).map((s) => words(s, year));
    if (coming[0] !== shown && uses && unheard < ENOUGH && ++unheard >= ENOUGH) listens(false);
    shown = coming[0]; return prepare();
  };
  let ask = 0, playing;
  const quiet = () => { ask++; try { playing?.stop(); } catch {} playing = null; return device.hush(); };
  // A recording's name is made from its words. Words without a recording are read live.
  const code = (text, n) => { for (const c of text) n = Math.imul(n ^ c.codePointAt(0), 16777619); return (n >>> 0).toString(16).padStart(8, '0'); };
  const recording = (text) => `voice/emma-1/${code(text, 2166136261)}${code(text, 84696351)}.mp3`;
  const sentences = (text) => text.match(/\S[^]*?(?:[.?!](?=\s|$)|$)/g) || [text];
  const tapes = new Map(), taped = (text) => {
    if (tapes.has(text)) return tapes.get(text);
    const got = fetch(new URL(`/${recording(text)}`, window.MathsConfig.voiceUrl), { credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then((answer) => { if (!answer.ok) throw new Error('no recording'); return answer.arrayBuffer(); }).catch((e) => { if (usable(text)) return fetched(text); throw e; });
    tapes.set(text, got); if (tapes.size > 60) tapes.delete(tapes.keys().next().value);
    got.catch(() => tapes.delete(text));
    return got;
  };
  // Reads a question sentence by sentence, or a list of a lesson's texts, one after the other.
  const readAloud = async (s, year) => {
    const lesson = Array.isArray(s), texts = lesson ? s.map((t) => words(t, year)) : sentences(words(s, year));
    quiet(); listens(true); unheard = 0;
    const mine = ask, after = coming;
    // The device reads what is left, with a rest after each text.
    const rest = (i) => device.read(i === texts.length - 1 ? texts[i] : texts.slice(i).map((t) => (/[.?!]$/.test(t) ? t : `${t}.`)).join(' '));
    if (!window.MathsConfig?.voiceUrl || navigator.onLine === false) return rest(0);
    let late, i = 0;
    try {
      // The sound must be opened during the tap itself, or iPhones keep it silent.
      ctx ||= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume();
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      if (canRead) speechSynthesis.speak(new SpeechSynthesisUtterance(''));
      // A question is short, so all of it is fetched at once: a sentence without a recording is then being made while the first ones play.
      if (!lesson) texts.forEach((t) => taped(t).catch(() => {}));
      for (; i < texts.length; i++) {
        const mp3 = await Promise.race([taped(texts[i]), new Promise((_, no) => { late = setTimeout(() => no(new Error('too slow')), WAIT); })]);
        clearTimeout(late);
        const sound = await ctx.decodeAudioData(mp3.slice(0));
        if (mine !== ask) return;
        const now = playing = ctx.createBufferSource(); now.buffer = sound; now.connect(ctx.destination);
        const over = new Promise((done) => { now.onended = done; }); now.start();
        if (i === texts.length - 1) return;
        taped(texts[i + 1]).catch(() => {}); await over;
        if (mine !== ask) return;
      }
    } catch { if (mine === ask) return rest(i); } finally { clearTimeout(late); if (!lesson && after === coming) prepare(); }
  };
  window.Sound = { play, read: readAloud, ready, hush: quiet, words, recording, sentences, best, canRead, device };
})();
