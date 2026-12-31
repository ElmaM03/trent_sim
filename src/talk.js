// A choice whose answer starts with @ closes the box and does something instead: '@row steady' (see `acts` in main.js).
// talk.js: the "Talk to" button and the conversation box. Keys: E to start and carry on, 1-4 to answer, Esc to leave. On a phone, tap.
const $ = id => document.getElementById(id);
export function createTalk({ crowd, player, canvas, busy, acts = {}, onMeet }) {
  const box = $('talk'), ask = $('ask'); let who = null, left = 0;
  const show = (text, choices) => { $('says').textContent = text; const list = $('answers'); list.replaceChildren(...choices.map(([label, fn], i) => { const b = document.createElement('button'), k = document.createElement('kbd'); k.textContent = i + 1; b.append(k, label); b.addEventListener('click', fn); return b; })); if (!document.body.classList.contains('touch')) list.firstElementChild?.focus({ preventScroll: true }); };
  const end = () => { if (!who) return; who = null; crowd.talking = null; box.hidden = true; document.body.classList.remove('talking'); player.pause(false); canvas.focus({ preventScroll: true }); };
  const step = (text, list) => show(text, list?.length ? list.map(([say, reply, more]) => [say, () => { if (reply[0] !== '@') return step(reply, more); const [act, arg] = reply.slice(1).split(' '); end(); acts[act]?.(arg); }]) : [['Bye!', end]]);
  const again = p => { const s = p.who; step(p.met ? 'Hey, you again!' : s.hi, s.talk); p.met = true; onMeet?.(p.name); };
  function start() { const p = crowd.near; if (!p || who || busy()) return; who = p; crowd.talking = p; player.pause(true); document.exitPointerLock?.(); ask.hidden = true; box.hidden = false; document.body.classList.add('talking'); player.face(p.x, p.z);
    $('who').textContent = p.name || 'Student'; if (p.who) again(p); else show(crowd.hello(p), [['See you!', end]]); }
  ask.addEventListener('click', start);
  addEventListener('keydown', e => { if (e.repeat || e.metaKey || e.ctrlKey) return; if (!who) { if (e.code === 'KeyE') start(); return; }
    const b = $('answers').children, n = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 }[e.code]; if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); end(); } else if (b[n]) { e.preventDefault(); b[n].click(); } else if (e.code === 'KeyE' && b.length === 1) b[0].click();
    else if (/^Arrow/.test(e.code)) { e.preventDefault(); const i = [...b].indexOf(document.activeElement), d = e.code === 'ArrowDown' || e.code === 'ArrowRight' ? 1 : -1; b[(i + d + b.length) % b.length].focus(); } }, true);
  return { get on() { return !!who; }, start, end, update() { const p = !who && !busy() && crowd.near; if (!!p === ask.hidden) ask.hidden = !p; if (p !== left) { left = p; if (p) ask.lastElementChild.textContent = p.name ? `Talk to ${p.name}` : 'Say hi'; } } };
}
