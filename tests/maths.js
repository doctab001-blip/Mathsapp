// Works out the value of a written expression such as "2(x + 3)²", "3√5/2" or "2 1/3".
// It shares no code with the question makers, so it can be used to check them.
const evaluate = (text, vars = {}) => {
  const s = String(text).replace(/[£,]/g, '').replace(/(\d) (?=\d+\/\d)/g, '$1&'), t = s.match(/(?<![√∛a-zA-Zπ\d.&^)])\d+\/\d+(?![\da-zA-Z(√.])|\d+(?:\.\d+)?|\^\{|sin|cos|tan|[a-zA-Zπθ]|[²³√∛()+−×÷/}&°%-]/g) || [];
  if (t.join('') !== s.replace(/\s/g, '')) throw new Error(`cannot read "${text}"`);
  let i = 0;
  const eat = (x) => t[i] === x && ++i;
  const atom = () => {
    const c = t[i++] || '';
    if (/^\d+\//.test(c)) { const [n, d] = c.split('/'); return n / d; }
    if (/^\d/.test(c)) { if (eat('&')) { const n = +t[i++]; i++; return +c + n / +t[i++]; } return eat('%') ? c / 100 : +c; }
    if (c === '(') { const v = sum(); if (!eat(')')) throw new Error(`bracket in "${text}"`); return v; }
    if (c === '√') return Math.sqrt(atom());
    if (c === '∛') return Math.cbrt(atom());
    if (c === 'π') return Math.PI;
    if (Math[c]) { const v = atom(); eat('°'); return Math[c]((v * Math.PI) / 180); }
    if (c in vars) return vars[c];
    throw new Error(`"${c}" in "${text}"`);
  };
  const power = () => { let v = atom(); for (;;) { if (eat('²')) v **= 2; else if (eat('³')) v **= 3; else if (eat('^{')) { v **= sum(); eat('}'); } else return v; } };
  // Letters written side by side are multiplied first, so V/lw is V ÷ (l × w).
  const product = () => { let v = power(); while (i < t.length && /^[\da-zA-Zπθ(√∛]/.test(t[i])) v *= power(); return v; };
  const signed = () => (eat('−') || eat('-') ? -signed() : product());
  const term = () => { let v = signed(); for (;;) { if (eat('×')) v *= signed(); else if (eat('÷') || eat('/')) v /= signed(); else return v; } };
  const sum = () => { let v = term(); for (;;) { if (eat('+')) v += term(); else if (eat('−') || eat('-')) v -= term(); else return v; } };
  const v = sum();
  if (i < t.length) throw new Error(`left over in "${text}"`);
  return v;
};
const near = (a, b) => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
// True when two expressions agree for several values of every letter.
const same = (a, b) => [1.7, 2.3, 3.9, 5.1].every((k) => {
  const vars = Object.fromEntries([...'abcdefghiklmnpqrstuvwxyzABCDEPSTV'].map((c, i) => [c, k + ((i * 7) % 5) / 3]));
  const [p, q] = [evaluate(a, vars), evaluate(b, vars)];
  return near(p, q) || (Number.isNaN(p) && Number.isNaN(q));
});
module.exports = { evaluate, near, same };
