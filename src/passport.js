// passport.js: a stamp for every named place you walk to, and a few for things you do. Kept in this browser only.
const $ = id => document.getElementById(id), KEY = 'trentsim.stamps';
const DEEDS = [['met', 'Met everyone', 'Talk to all the people who have a name'], ['finish', 'First race', 'Finish a rowing race'], ['win', 'First across', 'Win a rowing race'], ['perfect', 'In rhythm', 'Row ten perfect strokes in a row']];
export function createPassport({ places, people, banner, onAll, onToggle }) {
  let got = {}; try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && typeof v === 'object') got = v; } catch { /* private window */ }
  const total = places.length + DEEDS.length, has = k => got[k] === 1, count = () => places.filter(p => has('at:' + p.name)).length + DEEDS.filter(d => has(d[0])).length, full = () => places.every(p => has('at:' + p.name));
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(got)); } catch { /* private window */ } }, label = () => { $('stamps').lastElementChild.textContent = `${count()} of ${total}`; };
  const card = (name, note, on) => { const e = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'); e.className = on ? 'got' : ''; b.textContent = name; s.textContent = on ? 'Stamped' : note; e.append(b, s); return e; };
  const draw = () => { $('passCount').textContent = `${count()} of ${total} stamps. ${full() ? 'You have been everywhere, so the golden toque is yours.' : 'Visit every place to earn a golden toque and scarf.'}`; $('passList').replaceChildren(...DEEDS.map(d => card(d[1], d[2], has(d[0]))), ...places.map(p => card(p.name, p.bank, has('at:' + p.name)))); };
  const api = { open: false, count, total, show(on) { if (on === api.open) return; api.open = on; if (on) draw(); $('passport').hidden = !on; onToggle(on); if (on) $('passClose').focus({ preventScroll: true }); },
    give(k, title) { if (has(k)) return false; got[k] = 1; save(); label(); banner(title || DEEDS.find(d => d[0] === k)?.[1], `New stamp, ${count()} of ${total}`); return true; },
    visit(p) { const was = full(), fresh = api.give('at:' + p.name, p.name); if (fresh && !was && full()) { onAll(); setTimeout(() => banner('You have been everywhere!', 'Enjoy the golden toque and scarf'), 4000); } return fresh; },
    met(name) { if (!name || has('met:' + name)) return; got['met:' + name] = 1; save(); if (people.every(n => has('met:' + n))) api.give('met'); } };
  $('stamps').addEventListener('click', () => api.show(true)); $('passClose').addEventListener('click', () => api.show(false)); $('passport').addEventListener('click', e => { if (e.target === $('passport')) api.show(false); });
  label(); if (full()) onAll(); return api;
}
