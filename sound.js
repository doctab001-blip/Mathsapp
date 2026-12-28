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
  // Maths signs as words.
  const words = (s, year) => s.replace(/goes in the gap\? (.+) \? (.+)/, 'goes between $1 and $2?').replace(/(\d+)\/(\d+)/g, (_, n, d) => fraction(n, d)).replace(/(\d),(?=\d{3})/g, '$1')
    .replace(/cm²/g, 'square centimetres').replace(/cm³/g, 'cubic centimetres').replace(/(\d) cm\b/g, '$1 centimetres').replace(/²/g, ' squared').replace(/³/g, ' cubed')
    .replace(/\^\{([^}]+)\}/g, ' to the power $1').replace(/∛/g, 'the cube root of ').replace(/√/g, 'the square root of ').replace(/π/g, ' pi').replace(/θ/g, 'theta').replace(/°C/g, ' degrees Celsius').replace(/°/g, ' degrees')
    .replace(/\)\(/g, ') times (').replace(/(\d)([a-z])(?![a-z])/g, '$1 $2').replace(/ : /g, ' to ').replace(/≤/g, 'is less than or equal to').replace(/≥/g, 'is greater than or equal to').replace(/ < /g, ' is less than ').replace(/ > /g, ' is greater than ')
    .replace(/ − /g, year < 3 ? ' take away ' : ' minus ').replace(/−/g, 'negative ').replace(/ × /g, ' times ').replace(/ ÷ /g, ' divided by ').replace(/ \+ /g, ' add ')
    .replace(/= \?/g, 'equals what?').replace(/(add|minus|times|take away|divided by) \? =/g, '$1 what number equals').replace(/^\? /, 'What number ').replace(/, \?/g, '. What comes next?').replace(/ = /g, ' equals ');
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
  const read = (s, year) => {
    if (!canRead) return;
    hush();
    const mine = turn, text = words(s, year), voices = speechSynthesis.getVoices();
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
  window.Sound = { play, read, hush, words, best, canRead };
})();
