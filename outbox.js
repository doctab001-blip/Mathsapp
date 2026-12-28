// Keeps what a child did until the server has it, so a lost connection loses nothing. trainer.js, starting-check.js and smart-detour.js use it.
// Every job has an id of its own, and the database counts a job that is sent twice only once.
window.Outbox = (() => {
  let api = null; const boxes = [], cloud = () => api?.cloud(), kid = () => api?.kid();
  const make = (key, send) => {
    const read = () => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; } }, write = (v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch {} };
    let sending = null;
    // Jobs go one at a time, in order. The server's own "no" (a rule, or a database without the table) drops a job. Anything else keeps it for later.
    const flush = () => (sending ||= (async () => {
      for (const j of read().filter((x) => api?.kids().some((k) => k.id === x.kid))) {
        if (!cloud()) break;
        try { await send(cloud(), j); } catch (e) {
          if (!/^(P0|2[23]|42|PGRST20)/.test(e.code || '')) break;
          if (e.code !== '23505') console.warn('Not accepted', key, e.message);
        }
        write(read().filter((x) => x.id !== j.id));
      }
    })().finally(() => { sending = null; }));
    // Gives back true once these jobs are with the server, or if there is no child to keep them for.
    const add = async (jobs) => {
      const k = kid(); if (!k) return true;
      const mine = jobs.map((j) => ({ id: crypto.randomUUID(), kid: k.id, ...j })); write([...read(), ...mine].slice(-60));
      const left = () => read().some((x) => mine.some((j) => j.id === x.id)); await flush(); if (left()) await flush(); return !left();
    };
    const box = { add, flush, forget: (id) => write(id ? read().filter((j) => j.kid !== id) : []) }; boxes.push(box); return box;
  };
  const flush = () => Promise.all(boxes.map((b) => b.flush()));
  return { make, flush, cloud, kid, forget: (id) => boxes.forEach((b) => b.forget(id)),
    attach: (a) => { api = a; document.addEventListener('visibilitychange', () => { if (!document.hidden && kid()) flush(); }); addEventListener('online', () => { if (kid()) flush(); }); } };
})();
